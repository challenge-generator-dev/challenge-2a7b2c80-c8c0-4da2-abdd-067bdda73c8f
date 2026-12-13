import {
  Controller,
  Get,
  Inject,
  Logger,
  Optional,
  Req,
  Res,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Request, Response } from 'express';

import {
  OrderState,
  OrderStreamFrame,
} from '../../domain/models/order-event.models';
import { OrderProjectionStore } from '../../domain/ports/order-projection-store.port';
import { OrderUpdateSubscription } from '../../domain/ports/order-update.ports';
import * as orderProjectionStorePort from '../../domain/ports/order-projection-store.port';
import * as orderUpdatePorts from '../../domain/ports/order-update.ports';

type UnknownRecord = Record<string, unknown>;
type Cleanup = () => void;
type UpdateListener = (payload: unknown) => void;

const HEARTBEAT_INTERVAL_MS = 15_000;
const SNAPSHOT_METHODS = [
  'snapshot',
  'getSnapshot',
  'findAll',
  'getAll',
  'getOrders',
  'listOrders',
  'list',
  'orders',
  'current',
  'currentState',
  'values',
  'all',
] as const;
const SUBSCRIBE_METHODS = [
  'subscribe',
  'subscribeToUpdates',
  'subscribeOrders',
  'onUpdate',
  'listen',
  'observe',
] as const;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function readVersion(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
  }
  return undefined;
}

function readAmount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  return undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

function noop(): void {
  return undefined;
}

function isInjectionToken(value: unknown): value is string | symbol | Function {
  return (
    typeof value === 'string' ||
    typeof value === 'symbol' ||
    typeof value === 'function'
  );
}

/**
 * Resuelve el token que el módulo usa para registrar un puerto. Las
 * constantes de inyección viajan en el mismo archivo del puerto, por lo que
 * se elige la primera exportación compatible con el nombre esperado.
 */
function discoverInjectionToken(
  moduleExports: object,
  namePattern: RegExp,
  fallback: symbol,
): string | symbol | Function {
  const exportsRecord = moduleExports as UnknownRecord;
  for (const [name, value] of Object.entries(exportsRecord)) {
    if (namePattern.test(name) && isInjectionToken(value)) {
      return value;
    }
  }
  for (const value of Object.values(exportsRecord)) {
    if (typeof value === 'symbol') {
      return value;
    }
  }
  return fallback;
}

const ORDER_UPDATE_SUBSCRIPTION_TOKEN = discoverInjectionToken(
  orderUpdatePorts,
  /(UPDATE|SUBSCRIPTION|STREAM|BUS)/i,
  Symbol('ORDER_UPDATE_SUBSCRIPTION'),
);

const ORDER_PROJECTION_STORE_TOKEN = discoverInjectionToken(
  orderProjectionStorePort,
  /(PROJECTION|STORE|REPOSITORY)/i,
  Symbol('ORDER_PROJECTION_STORE'),
);

function toCleanup(value: unknown): Cleanup | undefined {
  if (typeof value === 'function') {
    return value as Cleanup;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  if (typeof value.unsubscribe === 'function') {
    return () => {
      (value.unsubscribe as () => void).call(value);
    };
  }
  if (typeof value.close === 'function') {
    return () => {
      (value.close as () => void).call(value);
    };
  }
  if (typeof value.dispose === 'function') {
    return () => {
      (value.dispose as () => void).call(value);
    };
  }
  return undefined;
}

function toOrderState(value: unknown): OrderState | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const source = isRecord(value.state)
    ? value.state
    : isRecord(value.order)
      ? value.order
      : value;
  const orderId =
    readString(source.orderId) ??
    readString(source.id) ??
    readString(source.order_id);
  if (!orderId) {
    return undefined;
  }

  const state: OrderState = {
    orderId,
    status: readString(source.status) ?? 'UNKNOWN',
    version: readVersion(source.version) ?? 0,
    updatedAt:
      readString(source.updatedAt) ??
      readString(source.occurredAt) ??
      nowIso(),
  };

  const customerName = readString(source.customerName);
  if (customerName !== undefined) {
    state.customerName = customerName;
  }
  const totalAmount = readAmount(source.totalAmount);
  if (totalAmount !== undefined) {
    state.totalAmount = totalAmount;
  }
  const currency = readString(source.currency);
  if (currency !== undefined) {
    state.currency = currency;
  }

  return state;
}

function toOrderStateList(value: unknown): OrderState[] {
  const rawItems = Array.isArray(value)
    ? value
    : value instanceof Map
      ? Array.from(value.values())
      : isRecord(value) && Array.isArray(value.orders)
        ? value.orders
        : [];

  const states: OrderState[] = [];
  for (const item of rawItems) {
    const state = toOrderState(item);
    if (state) {
      states.push(state);
    }
  }
  return states;
}

/**
 * Adaptador de entrada SSE. Envía primero el snapshot de la proyección y
 * luego difunde cada actualización. Al cerrarse la conexión libera la
 * suscripción, el heartbeat y la respuesta HTTP.
 */
@Controller('orders')
export class OrderEventsController {
  private readonly logger = new Logger(OrderEventsController.name);
  private resolvedProjectionStore?: OrderProjectionStore;
  private resolvedUpdateSource?: OrderUpdateSubscription;

  constructor(
    @Optional()
    @Inject(ORDER_PROJECTION_STORE_TOKEN)
    private readonly projectionStore?: OrderProjectionStore,
    @Optional()
    @Inject(ORDER_UPDATE_SUBSCRIPTION_TOKEN)
    private readonly updateSource?: OrderUpdateSubscription,
    @Optional()
    private readonly moduleRef?: ModuleRef,
  ) {}

  @Get('stream')
  async streamOrders(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    response.status(200);
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    if (typeof response.flushHeaders === 'function') {
      response.flushHeaders();
    }
    response.write('retry: 3000\n\n');

    let closed = false;
    let live = false;
    const pendingFrames: OrderStreamFrame[] = [];
    let detachUpdates: Cleanup = noop;

    const cleanup = (): void => {
      if (closed) {
        return;
      }
      closed = true;
      clearInterval(heartbeat);
      detachUpdates();
      if (!response.writableEnded) {
        response.end();
      }
    };

    const heartbeat = setInterval(() => {
      if (closed || response.writableEnded || response.destroyed) {
        return;
      }
      response.write(`: keep-alive ${Date.now()}\n\n`);
    }, HEARTBEAT_INTERVAL_MS);
    if (typeof heartbeat.unref === 'function') {
      heartbeat.unref();
    }

    request.on('close', cleanup);
    request.on('aborted', cleanup);
    response.on('close', cleanup);
    response.on('error', cleanup);

    try {
      detachUpdates = await this.attachOrderUpdates((payload) => {
        if (closed) {
          return;
        }
        const frame = this.toUpdateFrame(payload);
        if (!frame) {
          return;
        }
        if (!live) {
          pendingFrames.push(frame);
          return;
        }
        this.writeFrame(response, frame, () => closed);
      });
    } catch (error) {
      this.logger.warn(
        `Order update subscription could not be opened: ${this.errorMessage(error)}`,
      );
      this.writeFrame(
        response,
        {
          type: 'error',
          message: 'Realtime updates are temporarily unavailable',
          sentAt: nowIso(),
        },
        () => closed,
      );
    }

    const snapshot = await this.readSnapshot();
    if (closed) {
      cleanup();
      return;
    }

    this.writeFrame(
      response,
      {
        type: 'snapshot',
        orders: snapshot,
        sentAt: nowIso(),
      },
      () => closed,
    );

    live = true;
    while (pendingFrames.length > 0 && !closed) {
      const frame = pendingFrames.shift();
      if (frame) {
        this.writeFrame(response, frame, () => closed);
      }
    }
  }

  private async readSnapshot(): Promise<OrderState[]> {
    const store = this.resolveProjectionStore();
    if (!store) {
      return [];
    }

    try {
      const snapshot = await this.invokeFirst(store, SNAPSHOT_METHODS);
      return toOrderStateList(snapshot);
    } catch (error) {
      this.logger.warn(
        `Order snapshot could not be read: ${this.errorMessage(error)}`,
      );
      return [];
    }
  }

  /**
   * El puerto de actualizaciones puede exponerse como Observable, EventEmitter
   * o una función de suscripción. Se adapta el contrato sin acoplar el
   * controlador a una implementación concreta.
   */
  private async attachOrderUpdates(
    listener: UpdateListener,
  ): Promise<Cleanup> {
    const source = this.resolveUpdateSource();
    if (source === undefined || source === null) {
      return noop;
    }

    if (typeof source === 'function') {
      return (await this.subscribeWith(source as unknown, listener, undefined)) ?? noop;
    }

    for (const methodName of SUBSCRIBE_METHODS) {
      const method = this.readMethod(source, methodName);
      if (!method) {
        continue;
      }
      const cleanup = await this.subscribeWith(method, listener, source);
      if (cleanup) {
        return cleanup;
      }
    }

    const eventEmitterMethod =
      this.readMethod(source, 'on') ?? this.readMethod(source, 'addListener');
    if (eventEmitterMethod) {
      for (const eventName of [
        'order.updated',
        'order',
        'orders',
        'update',
        'message',
      ]) {
        try {
          eventEmitterMethod.call(source, eventName, listener);
          const off =
            this.readMethod(source, 'off') ??
            this.readMethod(source, 'removeListener');
          return off
            ? () => {
                off.call(source, eventName, listener);
              }
            : noop;
        } catch {
          continue;
        }
      }
    }

    return noop;
  }

  private async subscribeWith(
    method: unknown,
    listener: UpdateListener,
    scope: unknown,
  ): Promise<Cleanup | undefined> {
    if (typeof method !== 'function') {
      return undefined;
    }

    try {
      const result = await (
        method as (callback: UpdateListener) => unknown
      ).call(scope, listener);
      return toCleanup(result) ?? noop;
    } catch {
      try {
        const result = await (
          method as (observer: {
            next: UpdateListener;
            error: (error: unknown) => void;
            complete: () => void;
          }) => unknown
        ).call(scope, {
          next: listener,
          error: (error: unknown) =>
            this.logger.warn(
              `Order update stream failed: ${this.errorMessage(error)}`,
            ),
          complete: noop,
        });
        return toCleanup(result) ?? noop;
      } catch {
        return undefined;
      }
    }
  }

  private toUpdateFrame(payload: unknown): OrderStreamFrame | undefined {
    if (isRecord(payload) && typeof payload.type === 'string') {
      const frame: OrderStreamFrame = {
        type: payload.type,
        sentAt: readString(payload.sentAt) ?? nowIso(),
      };
      const order = toOrderState(payload.order);
      if (order) {
        frame.order = order;
      }
      const orders = toOrderStateList(payload.orders);
      if (orders.length > 0) {
        frame.orders = orders;
      }
      const message = readString(payload.message);
      if (message !== undefined) {
        frame.message = message;
      }
      return frame;
    }

    const order = toOrderState(payload);
    if (!order) {
      return undefined;
    }

    return {
      type: 'order.updated',
      order,
      sentAt: nowIso(),
    };
  }

  private writeFrame(
    response: Response,
    frame: OrderStreamFrame,
    isClosed: () => boolean,
  ): void {
    if (isClosed() || response.writableEnded || response.destroyed) {
      return;
    }
    response.write(`data: ${JSON.stringify(frame)}\n\n`);
  }

  private resolveProjectionStore(): OrderProjectionStore | undefined {
    if (this.projectionStore) {
      return this.projectionStore;
    }
    if (this.resolvedProjectionStore) {
      return this.resolvedProjectionStore;
    }

    this.resolvedProjectionStore = this.resolveFromPortModule(
      orderProjectionStorePort,
      /(PROJECTION|STORE|REPOSITORY)/i,
    ) as OrderProjectionStore | undefined;
    return this.resolvedProjectionStore;
  }

  private resolveUpdateSource(): OrderUpdateSubscription | undefined {
    if (this.updateSource) {
      return this.updateSource;
    }
    if (this.resolvedUpdateSource) {
      return this.resolvedUpdateSource;
    }

    this.resolvedUpdateSource = this.resolveFromPortModule(
      orderUpdatePorts,
      /(UPDATE|SUBSCRIPTION|STREAM|BUS)/i,
    ) as OrderUpdateSubscription | undefined;
    return this.resolvedUpdateSource;
  }

  private resolveFromPortModule(
    moduleExports: object,
    namePattern: RegExp,
  ): unknown {
    if (!this.moduleRef) {
      return undefined;
    }

    const exportsRecord = moduleExports as UnknownRecord;
    const candidates: unknown[] = [];
    for (const [name, value] of Object.entries(exportsRecord)) {
      if (namePattern.test(name) && isInjectionToken(value)) {
        candidates.push(value);
      }
    }
    for (const value of Object.values(exportsRecord)) {
      if (isInjectionToken(value) && !candidates.includes(value)) {
        candidates.push(value);
      }
    }

    for (const token of candidates) {
      try {
        const resolved = this.moduleRef.get(
          token as string | symbol | Function,
          { strict: false },
        );
        if (resolved !== undefined && resolved !== null) {
          return resolved;
        }
      } catch {
        continue;
      }
    }
    return undefined;
  }

  private readMethod(
    target: unknown,
    methodName: string,
  ): ((...args: unknown[]) => unknown) | undefined {
    if (!isRecord(target) && typeof target !== 'function') {
      return undefined;
    }
    const candidate = (target as UnknownRecord)[methodName];
    return typeof candidate === 'function'
      ? (candidate as (...args: unknown[]) => unknown)
      : undefined;
  }

  private async invokeFirst(
    target: unknown,
    methodNames: readonly string[],
  ): Promise<unknown> {
    if (Array.isArray(target)) {
      return target;
    }

    for (const methodName of methodNames) {
      const method = this.readMethod(target, methodName);
      if (!method) {
        continue;
      }
      try {
        return await method.call(target);
      } catch {
        continue;
      }
    }
    return undefined;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}