/**
 * Contratos compartidos por la configuración, los puertos, el adaptador de
 * EventSource y la vista. Los nombres replican el contrato HTTP/SSE expuesto
 * por el componente api; el navegador no conoce Kafka ni credenciales.
 */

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

export const ORDER_STREAM_FRAME_TYPE = {
  snapshot: 'snapshot',
  orderCreated: 'order-created',
  orderUpdated: 'order-updated',
  orderCancelled: 'order-cancelled',
  heartbeat: 'heartbeat',
  error: 'error',
} as const;

/**
 * Eventos con nombre que el servidor puede emitir además del evento "message".
 * No se incluye "error" porque ese nombre está reservado por EventSource para
 * los fallos de transporte.
 */
export const ORDER_STREAM_NAMED_EVENTS: readonly string[] = [
  ORDER_STREAM_FRAME_TYPE.snapshot,
  ORDER_STREAM_FRAME_TYPE.orderCreated,
  ORDER_STREAM_FRAME_TYPE.orderUpdated,
  ORDER_STREAM_FRAME_TYPE.orderCancelled,
  ORDER_STREAM_FRAME_TYPE.heartbeat,
  'order-status-changed',
  'ping',
];

export type OrderStreamEventKind = 'snapshot' | 'order' | 'heartbeat' | 'error' | 'unknown';

/** Mensaje de texto crudo recibido desde el adaptador de infraestructura. */
export interface OrderStreamTextMessage {
  readonly text: string;
  readonly eventName: string;
  readonly lastEventId: string | null;
  readonly origin: string;
  readonly receivedAt: string;
}

/** Evento normalizado que la capa de aplicación puede consumir sin parsear texto. */
export interface OrderStreamEvent {
  readonly kind: OrderStreamEventKind;
  readonly type: string;
  readonly frame: OrderStreamFrame;
  readonly orders: readonly OrderState[];
  readonly order?: OrderState;
  readonly message?: string;
  readonly sentAt: string;
  readonly receivedAt: string;
  readonly lastEventId: string | null;
}

export type OrderConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface OrderConnectionSnapshot {
  readonly status: OrderConnectionState;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly nextRetryAt: string | null;
  readonly lastError: string | null;
}

/** Proyección confirmada que la vista renderiza; nunca se limpia por un error. */
export interface OrderLiveStreamState {
  readonly orders: readonly OrderState[];
  readonly connection: OrderConnectionSnapshot;
  readonly selectedOrderId: string | null;
  readonly lastUpdatedAt: string | null;
}

export const INITIAL_ORDER_CONNECTION_SNAPSHOT: OrderConnectionSnapshot = {
  status: 'idle',
  attempt: 0,
  maxAttempts: 0,
  nextRetryAt: null,
  lastError: null,
};

export const INITIAL_ORDER_LIVE_STREAM_STATE: OrderLiveStreamState = {
  orders: [],
  connection: INITIAL_ORDER_CONNECTION_SNAPSHOT,
  selectedOrderId: null,
  lastUpdatedAt: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

export function isOrderState(value: unknown): value is OrderState {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['orderId'] === 'string' &&
    typeof value['status'] === 'string' &&
    typeof value['version'] === 'number' &&
    Number.isFinite(value['version']) &&
    typeof value['updatedAt'] === 'string' &&
    isOptionalString(value['customerName']) &&
    isOptionalNumber(value['totalAmount']) &&
    isOptionalString(value['currency'])
  );
}

export function isOrderStreamFrame(value: unknown): value is OrderStreamFrame {
  if (!isRecord(value)) {
    return false;
  }

  if (typeof value['type'] !== 'string' || value['type'].trim().length === 0) {
    return false;
  }

  if (typeof value['sentAt'] !== 'string') {
    return false;
  }

  if (value['orders'] !== undefined) {
    const orders = value['orders'];
    if (!Array.isArray(orders) || !orders.every((order: unknown) => isOrderState(order))) {
      return false;
    }
  }

  if (value['order'] !== undefined && !isOrderState(value['order'])) {
    return false;
  }

  if (value['message'] !== undefined && typeof value['message'] !== 'string') {
    return false;
  }

  return true;
}