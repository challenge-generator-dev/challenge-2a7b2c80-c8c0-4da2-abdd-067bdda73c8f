// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Injectable, Optional } from '@nestjs/common';
import type { Observable } from 'rxjs';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
} from '../domain/models/order-batch.models';
import type {
  OrderEventEnvelope,
  OrderState,
  OrderStreamFrame,
} from '../domain/models/order-event.models';
import type { OrderEventHandler } from '../domain/ports/order-event-handler.port';
import type { OrderProjectionStore } from '../domain/ports/order-projection-store.port';
import type { OrderUpdatePublisher } from '../domain/ports/order-update.ports';

export type OrderEventStreamHandlerContract = OrderEventHandler;

@Injectable()
export class OrderEventStreamService {
  constructor(
    @Optional() private readonly projectionStore?: OrderProjectionStore,
    @Optional() private readonly updatePublisher?: OrderUpdatePublisher,
  ) {}

  async handle<TResult = OrderState>(
    _event: OrderEventEnvelope,
  ): Promise<TResult> {
    // TODO(reto): validar la version, ignorar duplicados y eventos atrasados,
    // persistir primero la proyeccion y difundir despues la actualizacion.
    throw new Error('OrderEventStreamService.handle is not implemented');
  }

  async handleEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleEvent');
  }

  async applyEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): applyEvent');
  }

  async processEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): processEvent');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    _batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    // TODO(reto): procesar el lote sin duplicar actualizaciones y conservar
    // el orden por orderId antes de confirmar el resultado agregado.
    throw new Error('OrderEventStreamService.handleBatch is not implemented');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async process<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): process');
  }

  async getSnapshot<TResult = OrderState[]>(): Promise<TResult> {
    // TODO(reto): leer la proyeccion persistida para construir el snapshot SSE.
    throw new Error('OrderEventStreamService.getSnapshot is not implemented');
  }

  async getCurrentOrders<TResult = OrderState[]>(): Promise<TResult> {
    throw new Error('TODO(reto): getCurrentOrders');
  }

  stream<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    // TODO(reto): emitir primero el snapshot y luego las actualizaciones
    // publicadas, liberando recursos cuando el cliente se desconecte.
    throw new Error('OrderEventStreamService.stream is not implemented');
  }

  getOrderStream<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    throw new Error('TODO(reto): getOrderStream');
  }

  streamOrders<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    throw new Error('TODO(reto): streamOrders');
  }
}

export {
  OrderEventStreamService as OrderEventsStreamService,
  OrderEventStreamService as OrderEventStreamingService,
};
export default OrderEventStreamService;