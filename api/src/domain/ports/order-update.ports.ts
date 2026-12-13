import type { Observable } from 'rxjs';
import type { OrderState } from '../models/order-event.models';

/**
 * Puerto de salida para difundir una orden despues de confirmar su proyeccion.
 * Admite adaptadores sincronicos o basados en promesas sin acoplar el dominio.
 */
export interface OrderUpdatePublisher {
  publish(order: OrderState): void | Promise<void>;
}

/**
 * Puerto de entrada para el canal SSE. Cada suscripcion recibe las ordenes que
 * se publiquen despues de establecer el flujo; el snapshot inicial se obtiene
 * por separado desde OrderProjectionReader.
 */
export interface OrderUpdateSubscriber {
  subscribe(): Observable<OrderState>;
}

/**
 * Handle de una suscripcion activa. Permite liberar recursos cuando el cliente
 * se desconecta o el canal se cierra.
 */
export interface OrderUpdateSubscription {
  unsubscribe(): void;
}

export interface OrderUpdateChannel
  extends OrderUpdatePublisher,
    OrderUpdateSubscriber {}

export type OrderUpdatePublisherPort = OrderUpdatePublisher;
export type OrderUpdateSubscriberPort = OrderUpdateSubscriber;
export type OrderUpdateStream = OrderUpdateSubscriber;

export const ORDER_UPDATE_PUBLISHER_PORT = Symbol(
  'ORDER_UPDATE_PUBLISHER_PORT',
);
export const ORDER_UPDATE_SUBSCRIBER_PORT = Symbol(
  'ORDER_UPDATE_SUBSCRIBER_PORT',
);
export const ORDER_UPDATE_PUBLISHER = ORDER_UPDATE_PUBLISHER_PORT;
export const ORDER_UPDATE_SUBSCRIBER = ORDER_UPDATE_SUBSCRIBER_PORT;