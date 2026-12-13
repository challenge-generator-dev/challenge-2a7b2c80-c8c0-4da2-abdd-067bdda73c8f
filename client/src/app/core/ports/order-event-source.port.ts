import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { OrderStreamEvent } from '../models/order-stream.models';
import { BrowserOrderEventSource } from '../services/browser-order-event-source';

export interface OrderEventSourceRequest {
  readonly url: string;
  readonly withCredentials?: boolean;
}

export interface OrderEventSourceOptions {
  readonly withCredentials?: boolean;
}

export type OrderEventSourceTarget = string | OrderEventSourceRequest;

/**
 * Puerto de salida para suscribirse a los eventos de órdenes. La capa de
 * aplicación solo conoce este contrato: EventSource queda confinado al
 * adaptador de infraestructura y puede sustituirse en pruebas.
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => new BrowserOrderEventSource(),
})
export abstract class OrderEventSource {
  abstract connect(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent>;

  open(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  stream(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  events(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  subscribeToOrders(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }
}