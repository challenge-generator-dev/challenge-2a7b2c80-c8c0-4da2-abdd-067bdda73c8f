/**
 * Contratos del dominio de órdenes. Este módulo no conoce Kafka, NestJS ni el
 * transporte HTTP para que productores, consumidores y pruebas hablen el mismo
 * lenguaje sin acoplarse a una infraestructura concreta.
 */
export const ORDER_EVENT_TYPES = {
  CREATED: 'order.created',
  UPDATED: 'order.updated',
  STATUS_UPDATED: 'order.status.updated',
  CANCELLED: 'order.cancelled',
} as const;

export type KnownOrderEventType =
  (typeof ORDER_EVENT_TYPES)[keyof typeof ORDER_EVENT_TYPES];

export type OrderEventType =
  | KnownOrderEventType
  | (string & Record<never, never>);

export const ORDER_STATUSES = {
  CREATED: 'CREATED',
  CONFIRMED: 'CONFIRMED',
  IN_PREPARATION: 'IN_PREPARATION',
  READY: 'READY',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatus =
  | (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES]
  | (string & Record<never, never>);

export const ORDER_STREAM_FRAME_TYPES = {
  SNAPSHOT: 'snapshot',
  ORDER_CREATED: 'order-created',
  ORDER_UPDATED: 'order-updated',
  ORDER_CANCELLED: 'order-cancelled',
  HEARTBEAT: 'heartbeat',
  NOTIFICATION: 'notification',
  ERROR: 'error',
} as const;

export type OrderStreamFrameType =
  | (typeof ORDER_STREAM_FRAME_TYPES)[keyof typeof ORDER_STREAM_FRAME_TYPES]
  | (string & Record<never, never>);

export interface CreateOrderRequest {
  customerName: string;
  totalAmount: number;
  currency: string;
  occurredAt?: string;
}

export interface UpdateOrderStatusRequest {
  status: string;
  version: number;
  occurredAt?: string;
  reason?: string;
}

export interface CreateOrderCommand extends CreateOrderRequest {
  orderId: string;
  status?: OrderStatus;
  version?: number;
}

export interface UpdateOrderStatusCommand extends UpdateOrderStatusRequest {
  orderId: string;
}

export interface CancelOrderCommand {
  orderId: string;
  version: number;
  occurredAt?: string;
  reason?: string;
}

/**
 * Comando de publicación de un evento de orden. Lo construye la capa HTTP y lo
 * consume el publicador de aplicación, que decide el envelope final.
 */
export interface PublishOrderEventCommand {
  orderId: string;
  eventType: OrderEventType;
  version: number;
  occurredAt?: string;
  payload: Record<string, unknown>;
  source?: string;
  correlationId?: string;
  partitionKey?: string;
}

export interface OrderState {
  orderId: string;
  status: string;
  version: number;
  updatedAt: string;
  customerName?: string;
  totalAmount?: number;
  currency?: string;
}

export interface OrderStreamFrame {
  type: string;
  orders?: OrderState[];
  order?: OrderState;
  message?: string;
  sentAt: string;
}

export interface OrderCreatedPayload {
  orderId: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status?: OrderStatus;
  version?: number;
  occurredAt?: string;
}

export interface OrderStatusUpdatedPayload {
  orderId: string;
  status: OrderStatus;
  version: number;
  previousStatus?: OrderStatus;
  occurredAt?: string;
  reason?: string;
  customerName?: string;
  totalAmount?: number;
  currency?: string;
}

export interface OrderCancelledPayload extends OrderStatusUpdatedPayload {
  cancelledAt?: string;
  cancellationReason?: string;
}

export type OrderEventPayload =
  | OrderCreatedPayload
  | OrderStatusUpdatedPayload
  | OrderCancelledPayload
  | Record<string, unknown>;

/**
 * Envelope estable para transportar los eventos. La clave orderId y la versión
 * permiten particionar por orden y descartar duplicados o eventos atrasados.
 */
export interface OrderEventEnvelope<
  TType extends string = OrderEventType,
  TPayload = OrderEventPayload,
> {
  eventId: string;
  eventType: TType;
  orderId: string;
  version: number;
  occurredAt: string;
  payload: TPayload;
  source?: string;
  correlationId?: string;
  schemaVersion?: number;
  partitionKey?: string;
}

export type OrderEvent<TPayload = OrderEventPayload> = OrderEventEnvelope<
  OrderEventType,
  TPayload
>;

export type OrderCreatedEvent = OrderEventEnvelope<
  typeof ORDER_EVENT_TYPES.CREATED,
  OrderCreatedPayload
>;

export type OrderUpdatedEvent = OrderEventEnvelope<
  | typeof ORDER_EVENT_TYPES.UPDATED
  | typeof ORDER_EVENT_TYPES.STATUS_UPDATED,
  OrderStatusUpdatedPayload
>;

export type OrderCancelledEvent = OrderEventEnvelope<
  typeof ORDER_EVENT_TYPES.CANCELLED,
  OrderCancelledPayload
>;

export type KnownOrderEvent =
  | OrderCreatedEvent
  | OrderUpdatedEvent
  | OrderCancelledEvent;

export interface OrderNotification {
  code: string;
  message: string;
  orderId?: string;
  retryable: boolean;
  occurredAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function isKnownOrderEventType(
  value: unknown,
): value is KnownOrderEventType {
  return (
    typeof value === 'string' &&
    Object.values(ORDER_EVENT_TYPES).includes(value as KnownOrderEventType)
  );
}

export function isOrderState(value: unknown): value is OrderState {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.orderId) &&
    isNonEmptyString(value.status) &&
    isValidVersion(value.version) &&
    isNonEmptyString(value.updatedAt)
  );
}

export function isOrderEventEnvelope(
  value: unknown,
): value is OrderEventEnvelope {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.eventId) &&
    isNonEmptyString(value.eventType) &&
    isNonEmptyString(value.orderId) &&
    isValidVersion(value.version) &&
    isNonEmptyString(value.occurredAt) &&
    isRecord(value.payload)
  );
}

export function isTerminalOrderStatus(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return ['DELIVERED', 'COMPLETED', 'CANCELLED', 'REJECTED'].includes(
    normalized,
  );
}

export function resolveOrderPartitionKey(
  event: Pick<OrderEventEnvelope, 'orderId' | 'partitionKey'>,
): string {
  const configuredKey = event.partitionKey?.trim();
  return configuredKey && configuredKey.length > 0
    ? configuredKey
    : event.orderId;
}

export function createOrderStreamFrame(
  type: OrderStreamFrameType,
  content: Omit<OrderStreamFrame, 'type' | 'sentAt'> = {},
  sentAt: string = new Date().toISOString(),
): OrderStreamFrame {
  return {
    type,
    ...(content.orders ? { orders: content.orders } : {}),
    ...(content.order ? { order: content.order } : {}),
    ...(content.message ? { message: content.message } : {}),
    sentAt,
  };
}