// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
  OrderProcessingLimits,
} from '../domain/models/order-batch.models';
import type { OrderEventEnvelope } from '../domain/models/order-event.models';
import type { OrderBatchHandler } from '../domain/ports/order-batch.ports';
import type { OrderEventHandler } from '../domain/ports/order-event-handler.port';

export type PartitionedOrderEventProcessorContract = OrderBatchHandler;

/**
 * Forma minima que necesita el procesador para confirmar offsets. Se declara
 * de forma estructural y amplia para aceptar cualquier adaptador de commit.
 */
export interface OffsetCommitterLike {
  commit(...args: unknown[]): unknown;
}

export const ORDER_EVENT_HANDLER_TOKEN = 'ORDER_EVENT_HANDLER';
export const ORDER_OFFSET_COMMITTER_TOKEN = 'ORDER_OFFSET_COMMITTER';
export const ORDER_PROCESSING_LIMITS_TOKEN = 'ORDER_PROCESSING_LIMITS';

@Injectable()
export class PartitionedOrderEventProcessor {
  constructor(
    @Optional()
    @Inject(ORDER_EVENT_HANDLER_TOKEN)
    private readonly orderEventHandler?: OrderEventHandler,
    @Optional()
    @Inject(ORDER_OFFSET_COMMITTER_TOKEN)
    private readonly offsetCommitter?: OffsetCommitterLike,
    @Optional()
    @Inject(ORDER_PROCESSING_LIMITS_TOKEN)
    private readonly processingLimits?: OrderProcessingLimits,
  ) {}

  async process<TResult = OrderEventBatchResult>(
    _batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    // TODO(reto): particionar por orderId, ordenar por offset, limitar la
    // concurrencia y confirmar unicamente los lotes procesados con exito.
    throw new Error('PartitionedOrderEventProcessor.process is not implemented');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async handle<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handle');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleBatch');
  }

  async processPartition<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processPartition');
  }
}

export {
  PartitionedOrderEventProcessor as OrderEventBatchProcessor,
  PartitionedOrderEventProcessor as PartitionedOrderEventBatchProcessor,
  PartitionedOrderEventProcessor as OrderEventBatchHandler,
};
export default PartitionedOrderEventProcessor;