import type { OrderEventEnvelope } from '../models/order-event.models';

/**
 * Resultado opcional de una publicacion. El contrato permite que un adaptador
 * sencillo resuelva void y que otro exponga coordenadas para observabilidad.
 */
export interface OrderEventPublishReceipt {
  eventId: string;
  orderId: string;
  topic?: string;
  partition?: number;
  offset?: string;
  timestamp?: string;
}

/**
 * Opciones adicionales de publicacion. La clave de particion es orderId por
 * convencion, para conservar el orden de los eventos de una misma orden.
 */
export interface OrderEventPublishOptions {
  partitionKey?: string;
  headers?: Readonly<Record<string, string>>;
  correlationId?: string;
}

/**
 * Puerto de salida para publicar eventos. La aplicacion solo conoce el
 * envelope; la serializacion, los reintentos y el cliente Kafka pertenecen al
 * adaptador de infraestructura.
 *
 * Este archivo solo define el contrato de frontera. La logica de publicacion
 * vive en la pieza de aplicacion (OrderEventPublisher) y en el adaptador de
 * Kafka: aqui no se declara ningun helper ni token de publicacion.
 */
export interface OrderEventSink {
  publish(
    event: OrderEventEnvelope,
    partitionKeyOrOptions?: string | OrderEventPublishOptions,
  ): Promise<OrderEventPublishReceipt | void>;
}

export type OrderEventSinkPort = OrderEventSink;

export const ORDER_EVENT_SINK_PORT = Symbol('ORDER_EVENT_SINK_PORT');
export const ORDER_EVENT_SINK = ORDER_EVENT_SINK_PORT;