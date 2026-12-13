import { Injectable, Logger } from '@nestjs/common';

import type { OrderState } from '../../domain/models/order-event.models';
import type { OrderProjectionStore } from '../../domain/ports/order-projection-store.port';

/**
 * Adaptador en memoria del puerto OrderProjectionStore.
 *
 * La proyeccion guarda el ultimo estado conocido de cada orden y aplica
 * escrituras condicionales por version: un evento duplicado o atrasado nunca
 * pisa un estado mas reciente. Las mutaciones se serializan en una cola para
 * que dos eventos concurrentes no produzcan actualizaciones perdidas.
 *
 * Es deliberadamente local al reto. Para llevar la proyeccion a una base de
 * datos durable basta con implementar el mismo puerto sin tocar la aplicacion.
 */
@Injectable()
export class InMemoryOrderProjectionStore implements OrderProjectionStore {
  private readonly logger = new Logger(InMemoryOrderProjectionStore.name);
  private readonly projections = new Map<string, OrderState>();
  private mutationQueue: Promise<void> = Promise.resolve();

  /**
   * Aplica el estado solo si su version supera a la almacenada.
   * Retorna true cuando la proyeccion cambio y false para duplicados o
   * eventos atrasados, de modo que el consumidor no vuelva a difundirlos.
   */
  async upsert(order: OrderState): Promise<boolean> {
    return this.runExclusive(() => this.applyConditionally(order));
  }

  async apply(order: OrderState): Promise<boolean> {
    return this.upsert(order);
  }

  async compareAndSet(order: OrderState): Promise<boolean> {
    return this.upsert(order);
  }

  /**
   * Persiste respetando la misma regla de version, pero sin exponer el
   * resultado. Util para flujos que solo necesitan dejar el estado asentado.
   */
  async save(order: OrderState): Promise<void> {
    await this.runExclusive(() => {
      this.applyConditionally(order);
    });
  }

  async findByOrderId(orderId: string): Promise<OrderState | undefined> {
    const state = this.projections.get(this.normalizeOrderId(orderId));
    return state ? this.clone(state) : undefined;
  }

  async findById(orderId: string): Promise<OrderState | undefined> {
    return this.findByOrderId(orderId);
  }

  async findAll(): Promise<OrderState[]> {
    return this.currentSnapshot();
  }

  async snapshot(): Promise<OrderState[]> {
    return this.currentSnapshot();
  }

  async has(orderId: string): Promise<boolean> {
    return this.projections.has(this.normalizeOrderId(orderId));
  }

  async count(): Promise<number> {
    return this.projections.size;
  }

  get size(): number {
    return this.projections.size;
  }

  async remove(orderId: string): Promise<boolean> {
    return this.runExclusive(() => this.projections.delete(this.normalizeOrderId(orderId)));
  }

  async clear(): Promise<void> {
    await this.runExclusive(() => {
      this.projections.clear();
    });
  }

  private applyConditionally(order: OrderState): boolean {
    const candidate = this.normalize(order);
    const current = this.projections.get(candidate.orderId);

    if (current && candidate.version <= current.version) {
      this.logger.debug(
        `Evento ignorado para la orden ${candidate.orderId}: la version ` +
          `${candidate.version} no supera la version vigente ${current.version}`,
      );
      return false;
    }

    this.projections.set(candidate.orderId, this.clone(candidate));
    return true;
  }

  private normalize(order: OrderState): OrderState {
    if (!order || typeof order !== 'object') {
      throw new TypeError('La proyeccion requiere un estado de orden valido');
    }

    const orderId = this.normalizeOrderId(order.orderId);
    const status = typeof order.status === 'string' ? order.status.trim() : '';

    if (!status) {
      throw new TypeError(`La orden ${orderId} no informa un estado valido`);
    }

    if (!Number.isSafeInteger(order.version) || order.version < 0) {
      throw new TypeError(`La orden ${orderId} no informa una version valida`);
    }

    return {
      orderId,
      status,
      version: order.version,
      updatedAt: this.normalizeTimestamp(order.updatedAt),
      customerName: this.optionalText(order.customerName),
      totalAmount: this.optionalAmount(order.totalAmount),
      currency: this.optionalCurrency(order.currency),
    };
  }

  private normalizeOrderId(orderId: string): string {
    const normalized = typeof orderId === 'string' ? orderId.trim() : '';

    if (!normalized) {
      throw new TypeError('El orderId es obligatorio para operar la proyeccion');
    }

    return normalized;
  }

  private normalizeTimestamp(value: string | undefined): string {
    return typeof value === 'string' && value.trim().length > 0
      ? value
      : new Date().toISOString();
  }

  private optionalText(value: string | undefined): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }

  private optionalAmount(value: number | undefined): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }

  private optionalCurrency(value: string | undefined): string | undefined {
    const normalized = this.optionalText(value);
    return normalized ? normalized.toUpperCase() : undefined;
  }

  private currentSnapshot(): OrderState[] {
    return [...this.projections.values()]
      .map((state) => this.clone(state))
      .sort((left, right) => left.orderId.localeCompare(right.orderId));
  }

  private clone(state: OrderState): OrderState {
    return { ...state };
  }

  private runExclusive<T>(operation: () => T): Promise<T> {
    const result = this.mutationQueue.then(operation, operation);
    this.mutationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}