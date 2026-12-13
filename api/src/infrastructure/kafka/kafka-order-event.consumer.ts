// TODO(reto): archivo stubbeado; implementa los cuerpos.
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
} from '../../domain/models/order-batch.models';
import type { OrderEventEnvelope } from '../../domain/models/order-event.models';
import { OrderEventConsumerConnectionError } from '../../domain/errors/order-event.errors';
import {
  ORDER_OFFSET_COMMITTER_TOKEN,
  OffsetCommitterLike,
  PartitionedOrderEventProcessor,
} from '../../application/partitioned-order-event-processor';
import { KafkaConsumerClient } from './kafka-consumer.client';

@Injectable()
export class KafkaOrderEventConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaOrderEventConsumer.name);
  private running = false;

  constructor(
    @Optional() private readonly consumerClient?: KafkaConsumerClient,
    @Optional() private readonly batchProcessor?: PartitionedOrderEventProcessor,
    @Optional()
    @Inject(ORDER_OFFSET_COMMITTER_TOKEN)
    private readonly offsetCommitter?: OffsetCommitterLike,
  ) {}

  onModuleInit(): void {
    void this.start().catch((error: unknown) => {
      const connectionError = new OrderEventConsumerConnectionError(
        'Kafka consumer failed to start',
        { cause: error },
      );
      this.logger.error(connectionError.message);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.stop();
  }

  onApplicationBootstrap(): void {
    this.onModuleInit();
  }

  onApplicationShutdown(): Promise<void> {
    throw new Error('TODO(reto): onApplicationShutdown');
  }

  async start<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): start');
  }

  async startConsuming<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): startConsuming');
  }

  async consume<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): consume');
  }

  async run<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): run');
  }

  async connect<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): connect');
  }

  async stop<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): stop');
  }

  async disconnect<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): disconnect');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleBatch');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async consumeBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): consumeBatch');
  }

  isRunning(): boolean {
    return this.running;
  }
}

export {
  KafkaOrderEventConsumer as KafkaOrderEventsConsumer,
  KafkaOrderEventConsumer as OrderEventConsumer,
};
export default KafkaOrderEventConsumer;