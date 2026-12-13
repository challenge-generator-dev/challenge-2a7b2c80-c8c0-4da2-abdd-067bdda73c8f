import { Injectable } from '@angular/core';
import { Observable, distinctUntilChanged, map } from 'rxjs';

import {
  OrderConnectionState,
  OrderConnectionSnapshot,
  OrderStreamTextMessage,
} from '../models/order-stream.models';

export type ConnectionNotificationSeverity = 'info' | 'success' | 'warning' | 'error';

/** Mensaje listo para renderizar en la interfaz a partir del estado de conexión. */
export interface ConnectionNotification {
  readonly state: OrderConnectionState;
  readonly severity: ConnectionNotificationSeverity;
  readonly message: string;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly nextRetryAt: string | null;
}

/**
 * Traduce los cambios y errores de conexión del stream a textos comprensibles
 * para el usuario. La vista solo consume estas notificaciones: no conoce
 * EventSource, reintentos ni detalles de transporte.
 */
@Injectable({
  providedIn: 'root',
})
export class ConnectionNotificationService {
  private static readonly STATE_MESSAGES: Record<OrderConnectionState, string> = {
    idle: 'El stream de órdenes está inactivo.',
    connecting: 'Conectando con el stream de órdenes…',
    connected: 'Conexión establecida: las órdenes se actualizan en tiempo real.',
    reconnecting: 'Se perdió la conexión con el stream de órdenes. Reintentando…',
    disconnected: 'El stream de órdenes quedó desconectado.',
    error: 'No fue posible mantener la conexión con el stream de órdenes.',
  };

  private static readonly STATE_SEVERITIES: Record<OrderConnectionState, ConnectionNotificationSeverity> = {
    idle: 'info',
    connecting: 'info',
    connected: 'success',
    reconnecting: 'warning',
    disconnected: 'warning',
    error: 'error',
  };

  toNotification(snapshot: OrderConnectionSnapshot): ConnectionNotification {
    return {
      state: snapshot.status,
      severity: ConnectionNotificationService.STATE_SEVERITIES[snapshot.status],
      message: this.messageFor(snapshot),
      attempt: snapshot.attempt,
      maxAttempts: snapshot.maxAttempts,
      nextRetryAt: snapshot.nextRetryAt,
    };
  }

  messageFor(snapshot: OrderConnectionSnapshot): string {
    if (snapshot.status === 'reconnecting') {
      return this.reconnectMessage(snapshot);
    }

    if (snapshot.status === 'error') {
      const detail = this.normalizeText(snapshot.lastError);
      if (detail.length > 0) {
        return `No fue posible mantener la conexión con el stream de órdenes: ${detail}`;
      }
    }

    return ConnectionNotificationService.STATE_MESSAGES[snapshot.status];
  }

  describeState(state: OrderConnectionState): string {
    return ConnectionNotificationService.STATE_MESSAGES[state];
  }

  /** Normaliza el texto crudo recibido desde el adaptador de infraestructura. */
  fromTextMessage(message: OrderStreamTextMessage): string {
    const text = this.normalizeText(message.text);
    if (text.length > 0) {
      return this.extractPayloadMessage(text) ?? text;
    }

    const eventName = this.normalizeText(message.eventName);
    return eventName.length > 0
      ? `Se recibió el evento "${eventName}" sin contenido legible.`
      : 'Se recibió un evento del stream sin contenido legible.';
  }

  fromError(error: unknown): string {
    if (error instanceof Error) {
      const detail = this.normalizeText(error.message);
      if (detail.length > 0) {
        return detail;
      }
    }

    if (typeof error === 'string') {
      const detail = this.normalizeText(error);
      if (detail.length > 0) {
        return detail;
      }
    }

    if (typeof Event !== 'undefined' && error instanceof Event) {
      return 'El navegador interrumpió la conexión con el stream de órdenes.';
    }

    return ConnectionNotificationService.STATE_MESSAGES.error;
  }

  /** Proyecta un flujo de snapshots en notificaciones sin repetir mensajes iguales. */
  watch(
    connection$: Observable<OrderConnectionSnapshot>
  ): Observable<ConnectionNotification> {
    return connection$.pipe(
      map((snapshot) => this.toNotification(snapshot)),
      distinctUntilChanged(
        (previous, current) =>
          previous.state === current.state &&
          previous.message === current.message &&
          previous.attempt === current.attempt &&
          previous.nextRetryAt === current.nextRetryAt
      )
    );
  }

  private reconnectMessage(snapshot: OrderConnectionSnapshot): string {
    if (snapshot.maxAttempts > 0) {
      const attempt = Math.min(Math.max(snapshot.attempt, 1), snapshot.maxAttempts);
      return `Conexión perdida. Reintentando (${attempt}/${snapshot.maxAttempts})…`;
    }

    return ConnectionNotificationService.STATE_MESSAGES.reconnecting;
  }

  private extractPayloadMessage(text: string): string | null {
    if (!text.startsWith('{')) {
      return null;
    }

    try {
      const payload: unknown = JSON.parse(text);
      if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
        return null;
      }

      const candidate = (payload as Record<string, unknown>)['message'];
      if (typeof candidate !== 'string') {
        return null;
      }

      const normalized = this.normalizeText(candidate);
      return normalized.length > 0 ? normalized : null;
    } catch {
      return null;
    }
  }

  private normalizeText(value: string | null | undefined): string {
    if (typeof value !== 'string') {
      return '';
    }

    return value.replace(/\s+/g, ' ').trim();
  }
}