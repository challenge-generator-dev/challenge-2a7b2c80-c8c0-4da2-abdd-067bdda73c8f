// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

import { ORDER_STREAM_CONFIG, OrderStreamConfig } from '../config/order-stream.config';
import {
  ORDER_STREAM_FRAME_TYPE,
  ORDER_STREAM_NAMED_EVENTS,
  OrderConnectionState,
  OrderState,
  OrderStreamEvent,
  OrderStreamEventKind,
  OrderStreamFrame,
  OrderStreamTextMessage,
  isOrderStreamFrame,
} from '../models/order-stream.models';
import type {
  OrderEventSource,
  OrderEventSourceOptions,
  OrderEventSourceRequest,
  OrderEventSourceTarget,
} from '../ports/order-event-source.port';

export class OrderStreamConnectionError extends Error {
  override readonly name: string = 'OrderStreamConnectionError';

  constructor(message: string, readonly url: string) {
    super(message);
  }
}

export class OrderStreamPayloadError extends Error {
  override readonly name: string = 'OrderStreamPayloadError';

  constructor(message: string, readonly rawText: string) {
    super(message);
  }
}

/**
 * Adaptador de infraestructura que encapsula EventSource. Normaliza el texto
 * recibido, valida el frame y cierra el transporte ante un error para que la
 * capa de aplicación decida la reconexión acotada.
 *
 * El método connect() existe únicamente porque el puerto OrderEventSource lo
 * declara como abstracto: aquí solo se abre el transporte. La política de
 * reconexión y el ciclo de vida del flujo viven en OrderLiveStreamService.
 */
@Injectable()
export class BrowserOrderEventSource implements OrderEventSource {
  private readonly config: OrderStreamConfig = inject(ORDER_STREAM_CONFIG);
  private readonly connectionState = new BehaviorSubject<OrderConnectionState>('idle');
  private activeSource: EventSource | null = null;
  private lastEventId: string | null = null;

  readonly connectionState$: Observable<OrderConnectionState> = this.connectionState.asObservable();

  connect(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    throw new Error('TODO(reto): connect');
  }

  close(): void {
    this.closeActiveSource();
    this.connectionState.next('disconnected');
  }

  getLastEventId(): string | null {
    return this.lastEventId;
  }

  private closeActiveSource(): void {
    if (this.activeSource !== null) {
      this.activeSource.close();
      this.activeSource = null;
    }
  }

  private closeSource(source: EventSource): void {
    source.close();
    if (this.activeSource === source) {
      this.activeSource = null;
    }
  }
}

export function parseOrderStreamText(message: OrderStreamTextMessage): OrderStreamEvent {
  let payload: unknown;
  try {
    payload = JSON.parse(message.text);
  } catch {
    throw new OrderStreamPayloadError('El frame recibido no contiene JSON válido.', message.text);
  }

  const normalizedPayload = normalizePayloadType(payload, message.eventName);
  if (!isOrderStreamFrame(normalizedPayload)) {
    throw new OrderStreamPayloadError(
      'El frame recibido no cumple el contrato OrderStreamFrame.',
      message.text
    );
  }

  return normalizeOrderStreamFrame(normalizedPayload, message);
}

export function normalizeOrderStreamFrame(
  frame: OrderStreamFrame,
  message: Pick<OrderStreamTextMessage, 'receivedAt' | 'lastEventId'>
): OrderStreamEvent {
  return {
    kind: resolveOrderStreamEventKind(frame),
    type: frame.type,
    frame,
    orders: extractOrders(frame),
    order: frame.order,
    message: frame.message,
    sentAt: frame.sentAt,
    receivedAt: message.receivedAt,
    lastEventId: message.lastEventId,
  };
}

export function resolveOrderStreamEventKind(frame: OrderStreamFrame): OrderStreamEventKind {
  const normalizedType = frame.type.trim().toLowerCase();

  if (
    normalizedType === ORDER_STREAM_FRAME_TYPE.error ||
    normalizedType.endsWith('.error') ||
    normalizedType === 'stream-error'
  ) {
    return 'error';
  }

  if (
    normalizedType === ORDER_STREAM_FRAME_TYPE.heartbeat ||
    normalizedType === 'ping' ||
    normalizedType === 'keep-alive'
  ) {
    return 'heartbeat';
  }

  if (
    frame.orders !== undefined ||
    normalizedType.includes('snapshot') ||
    normalizedType.includes('initial')
  ) {
    return 'snapshot';
  }

  if (
    frame.order !== undefined ||
    normalizedType.includes('order') ||
    normalizedType.includes('created') ||
    normalizedType.includes('updated') ||
    normalizedType.includes('cancel')
  ) {
    return 'order';
  }

  return 'unknown';
}

function extractOrders(frame: OrderStreamFrame): readonly OrderState[] {
  if (frame.orders !== undefined) {
    return [...frame.orders];
  }
  if (frame.order !== undefined) {
    return [frame.order];
  }
  return [];
}

function normalizePayloadType(payload: unknown, eventName: string): unknown {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return payload;
  }

  const record = payload as Record<string, unknown>;
  if (typeof record['type'] === 'string' && record['type'].trim().length > 0) {
    return payload;
  }

  return { ...record, type: eventName };
}

function toOrderStreamTextMessage(
  event: MessageEvent<unknown>,
  eventName: string,
  receivedAt: string
): OrderStreamTextMessage {
  const rawData: unknown = event.data;
  const text = typeof rawData === 'string' ? rawData : rawData == null ? '' : String(rawData);

  return {
    text,
    eventName,
    lastEventId:
      typeof event.lastEventId === 'string' && event.lastEventId.length > 0
        ? event.lastEventId
        : null,
    origin: typeof event.origin === 'string' ? event.origin : '',
    receivedAt,
  };
}

function buildInvalidFrameEvent(
  message: OrderStreamTextMessage,
  error: unknown
): OrderStreamEvent {
  const detail =
    error instanceof Error ? error.message : 'El frame recibido no pudo ser procesado.';
  const frame: OrderStreamFrame = {
    type: 'invalid-frame',
    message: detail,
    sentAt: message.receivedAt,
  };

  return {
    kind: 'error',
    type: frame.type,
    frame,
    orders: [],
    message: detail,
    sentAt: frame.sentAt,
    receivedAt: message.receivedAt,
    lastEventId: message.lastEventId,
  };
}

function resolveOrderEventRequest(
  target: OrderEventSourceTarget | undefined,
  options: OrderEventSourceOptions | undefined,
  config: OrderStreamConfig
): { url: string; withCredentials: boolean } {
  const request: OrderEventSourceRequest | undefined =
    typeof target === 'string' ? { url: target } : target;
  const candidateUrl = request?.url?.trim();
  const url = candidateUrl && candidateUrl.length > 0 ? candidateUrl : resolveStreamUrl(config);
  const withCredentials =
    request?.withCredentials ?? options?.withCredentials ?? config.credentials.withCredentials;

  return { url, withCredentials };
}

function resolveStreamUrl(config: OrderStreamConfig): string {
  const explicitStreamUrl = config.streamUrl.trim();
  return explicitStreamUrl.length > 0 ? explicitStreamUrl : config.streamUrl;
}

function supportsEventSource(): boolean {
  return typeof EventSource !== 'undefined';
}