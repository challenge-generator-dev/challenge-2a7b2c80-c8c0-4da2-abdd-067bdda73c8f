import type {
  OrderEventEnvelope,
  OrderState,
} from '../models/order-event.models';

export type OrderEventHandlingStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'ignored';

export interface OrderEventHandlingContext {
  readonly topic?: string;
  readonly partition?: number;
  readonly offset?: string;
  readonly receivedAt?: string;
}

export interface OrderEventHandlingResult {
  readonly status: OrderEventHandlingStatus;
  readonly order?: OrderState;
  readonly eventId?: string;
  readonly orderId?: string;
  readonly version?: number;
  readonly reason?: string;
}

/**
 * Puerto de entrada para aplicar un evento ya deserializado. El adaptador de
 * mensajeria entrega el envelope y la implementacion coordina idempotencia,
 * proyeccion y notificacion sin conocer detalles del broker.
 */
export interface OrderEventHandler {
  handle(
    event: OrderEventEnvelope,
    context?: OrderEventHandlingContext,
  ): Promise<OrderEventHandlingResult>;
}

export type OrderEventHandlerPort = OrderEventHandler;
export type OrderEventApplicator = OrderEventHandler;

export const ORDER_EVENT_HANDLER_PORT = Symbol('ORDER_EVENT_HANDLER_PORT');
export const ORDER_EVENT_HANDLER = ORDER_EVENT_HANDLER_PORT;
export const ORDER_EVENT_APPLICATOR = ORDER_EVENT_HANDLER_PORT;