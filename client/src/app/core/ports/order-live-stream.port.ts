import { Observable, map } from 'rxjs';

import {
  OrderConnectionSnapshot,
  OrderLiveStreamState,
  OrderState,
} from '../models/order-stream.models';

export interface OrderLiveStreamQuery {
  readonly orderId: string;
}

/**
 * Puerto de salida para consultar y observar el stream en vivo de un pedido.
 * Expone la proyección confirmada y su estado de conexión sin filtrar detalles
 * de EventSource ni de la estrategia de reconexión.
 */
export abstract class OrderLiveStreamPort {
  abstract readonly state$: Observable<OrderLiveStreamState>;

  abstract getOrder(orderId: string): OrderState | undefined;

  abstract watchOrder(orderId: string): Observable<OrderState | undefined>;

  getOrderSnapshot(orderId: string): OrderState | undefined {
    return this.getOrder(orderId);
  }

  queryOrder(query: OrderLiveStreamQuery): OrderState | undefined {
    return this.getOrder(query.orderId);
  }

  observeOrder(orderId: string): Observable<OrderState | undefined> {
    return this.watchOrder(orderId);
  }

  streamOrder(orderId: string): Observable<OrderState | undefined> {
    return this.watchOrder(orderId);
  }

  watchOrders(): Observable<readonly OrderState[]> {
    return this.state$.pipe(map((state) => state.orders));
  }

  watchConnectionState(): Observable<OrderConnectionSnapshot> {
    return this.state$.pipe(map((state) => state.connection));
  }
}