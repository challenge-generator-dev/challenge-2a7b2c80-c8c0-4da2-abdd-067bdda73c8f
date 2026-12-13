import type {
  OrderEventEnvelope,
  OrderState,
} from '../models/order-event.models';

export type OrderProjectionApplyStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'ignored';

export interface OrderProjectionApplyResult {
  readonly status: OrderProjectionApplyStatus;
  readonly order?: OrderState;
  readonly previousOrder?: OrderState;
  readonly eventId?: string;
  readonly orderId?: string;
  readonly version?: number;
  readonly reason?: string;
}

/**
 * Lecturas de la proyeccion. Los consumidores obtienen copias del estado para
 * que una modificacion externa no altere la version almacenada.
 */
export interface OrderProjectionReader {
  findByOrderId(orderId: string): Promise<OrderState | undefined>;
  findAll(): Promise<OrderState[]>;
}

/**
 * Escritura atomica del evento. La implementacion debe validar la version,
 * descartar duplicados y actualizar el estado en una sola operacion.
 */
export interface OrderProjectionWriter {
  apply(event: OrderEventEnvelope): Promise<OrderProjectionApplyResult>;
}

export interface OrderProjectionStore
  extends OrderProjectionReader,
    OrderProjectionWriter {}

export type OrderProjectionStorePort = OrderProjectionStore;
export type OrderProjectionRepository = OrderProjectionStore;

export const ORDER_PROJECTION_STORE_PORT = Symbol(
  'ORDER_PROJECTION_STORE_PORT',
);
export const ORDER_PROJECTION_STORE = ORDER_PROJECTION_STORE_PORT;
export const ORDER_PROJECTION_REPOSITORY = ORDER_PROJECTION_STORE_PORT;