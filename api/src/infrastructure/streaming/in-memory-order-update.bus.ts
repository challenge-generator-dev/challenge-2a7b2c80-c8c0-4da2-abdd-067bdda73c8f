// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Injectable, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';

import type {
  OrderState,
  OrderStreamFrame,
} from '../../domain/models/order-event.models';
import type {
  OrderUpdatePublisher,
  OrderUpdateSubscription,
} from '../../domain/ports/order-update.ports';

export type OrderUpdateListener = (frame: OrderStreamFrame) => void;

const SNAPSHOT_FRAME_TYPE = 'snapshot';
const ORDER_CREATED_FRAME_TYPE = 'order-created';
const ORDER_UPDATED_FRAME_TYPE = 'order-updated';
const ORDER_CANCELLED_FRAME_TYPE = 'order-cancelled';

interface OrderSubscriber {
  listener: OrderUpdateListener;
  ready: boolean;
  closed: boolean;
  pending: OrderStreamFrame[];
}

/**
 * Suscripcion concreta devuelta por el bus. Es idempotente: multiples llamadas
 * a unsubscribe liberan el listener una sola vez.
 */
export class InMemoryOrderUpdateSubscription implements OrderUpdateSubscription {
  private active = true;

  constructor(private readonly release: () => void) {}

  get closed(): boolean {
    return !this.active;
  }

  get isClosed(): boolean {
    return !this.active;
  }

  unsubscribe(): void {
    if (!this.active) {
      return;
    }

    this.active = false;
    this.release();
  }

  close(): void {
    this.unsubscribe();
  }
}

/**
 * Bus en memoria para la difusion de actualizaciones hacia clientes SSE.
 *
 * Cada suscriptor recibe primero un snapshot con la proyeccion conocida y
 * luego los frames en vivo. Mientras el snapshot viaja, los eventos nuevos se
 * acumulan para no invertir el orden. Los listeners que fallan o se
 * desconectan se retiran del conjunto para evitar suscripciones huerfanas.
 *
 * La publicacion de eventos de dominio no vive aqui: este bus solo difunde
 * frames a los suscriptores locales.
 */
@Injectable()
export class InMemoryOrderUpdateBus implements OrderUpdatePublisher {
  private readonly logger = new Logger(InMemoryOrderUpdateBus.name);
  private readonly subscribers = new Set<OrderSubscriber>();
  private readonly latestOrders = new Map<string, OrderState>();

  subscribe(listener: OrderUpdateListener): OrderUpdateSubscription {
    if (typeof listener !== 'function') {
      throw new TypeError('El suscriptor SSE debe proveer una funcion de escucha');
    }

    const subscriber: OrderSubscriber = {
      listener,
      ready: false,
      closed: false,
      pending: [],
    };
    const initialSnapshot = this.createSnapshotFrame();

    this.subscribers.add(subscriber);

    const subscription = new InMemoryOrderUpdateSubscription(() => {
      this.release(subscriber);
    });

    void Promise.resolve()
      .then(() => {
        if (subscriber.closed) {
          return;
        }

        this.emit(subscriber, initialSnapshot);
        subscriber.ready = true;

        const pendingFrames = subscriber.pending;
        subscriber.pending = [];

        for (const frame of pendingFrames) {
          if (subscriber.closed) {
            break;
          }
          this.emit(subscriber, frame);
        }
      })
      .catch((error: unknown) => {
        this.logger.warn(
          `No fue posible entregar el snapshot SSE: ${this.describe(error)}`,
        );
        this.release(subscriber);
      });

    return subscription;
  }

  /**
   * Acepta tanto un estado de orden como un frame ya construido. Esto permite
   * que la aplicacion publique actualizaciones simples sin conocer el formato
   * de transporte y que casos avanzados emitan frames personalizados.
   */
  publish(update: OrderState | OrderStreamFrame): void {
    throw new Error('TODO(reto): publish');
  }

  publishOrder(order: OrderState): void {
    this.publish(order);
  }

  publishOrderCreated(order: OrderState): void {
    this.rememberOrder(order);
    this.broadcast(this.createOrderFrame(ORDER_CREATED_FRAME_TYPE, order));
  }

  publishOrderCancelled(order: OrderState): void {
    this.rememberOrder(order);
    this.broadcast(this.createOrderFrame(ORDER_CANCELLED_FRAME_TYPE, order));
  }

  publishSnapshot(orders: readonly OrderState[]): void {
    this.latestOrders.clear();

    for (const order of orders) {
      this.rememberOrder(order);
    }

    this.broadcast(this.createSnapshotFrame());
  }

  broadcast(frame: OrderStreamFrame): void {
    if (!frame || typeof frame !== 'object') {
      return;
    }

    for (const subscriber of [...this.subscribers]) {
      if (subscriber.closed) {
        continue;
      }

      if (!subscriber.ready) {
        subscriber.pending.push(frame);
        continue;
      }

      this.emit(subscriber, frame);
    }
  }

  stream(): Observable<OrderStreamFrame> {
    return new Observable<OrderStreamFrame>((subscriber) => {
      const subscription = this.subscribe((frame) => subscriber.next(frame));

      return () => {
        subscription.unsubscribe();
        subscriber.complete();
      };
    });
  }

  asObservable(): Observable<OrderStreamFrame> {
    return this.stream();
  }

  currentSnapshot(): OrderState[] {
    return [...this.latestOrders.values()]
      .map((order) => ({ ...order }))
      .sort((left, right) => left.orderId.localeCompare(right.orderId));
  }

  get subscriberCount(): number {
    return this.subscribers.size;
  }

  closeAll(): void {
    for (const subscriber of [...this.subscribers]) {
      this.release(subscriber);
    }
  }

  private emit(subscriber: OrderSubscriber, frame: OrderStreamFrame): void {
    if (subscriber.closed) {
      return;
    }

    try {
      subscriber.listener(frame);
    } catch (error) {
      this.logger.warn(
        `Suscriptor SSE retirado tras un error de entrega: ${this.describe(error)}`,
      );
      this.release(subscriber);
    }
  }

  private release(subscriber: OrderSubscriber): void {
    subscriber.closed = true;
    subscriber.pending = [];
    this.subscribers.delete(subscriber);
  }

  private rememberFrame(frame: OrderStreamFrame): void {
    if (frame.order) {
      this.rememberOrder(frame.order);
    }

    for (const order of frame.orders ?? []) {
      this.rememberOrder(order);
    }
  }

  private rememberOrder(order: OrderState): void {
    if (!order || typeof order.orderId !== 'string' || order.orderId.trim().length === 0) {
      return;
    }

    this.latestOrders.set(order.orderId, { ...order });
  }

  private createSnapshotFrame(): OrderStreamFrame {
    return {
      type: SNAPSHOT_FRAME_TYPE,
      orders: this.currentSnapshot(),
      sentAt: new Date().toISOString(),
    };
  }

  private createOrderFrame(type: string, order: OrderState): OrderStreamFrame {
    return {
      type,
      order: { ...order },
      sentAt: new Date().toISOString(),
    };
  }

  private isStreamFrame(
    value: OrderState | OrderStreamFrame,
  ): value is OrderStreamFrame {
    return (
      typeof (value as OrderStreamFrame).type === 'string' &&
      typeof (value as OrderStreamFrame).sentAt === 'string'
    );
  }

  private describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}