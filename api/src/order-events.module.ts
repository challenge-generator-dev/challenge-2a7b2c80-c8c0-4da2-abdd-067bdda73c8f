import { Module, type Provider } from '@nestjs/common';

import { OrderEventPublisher } from './application/order-event-publisher';
import { OrderEventStreamService } from './application/order-event-stream.service';
import { PartitionedOrderEventProcessor } from './application/partitioned-order-event-processor';
import type { OrderProcessingLimits } from './domain/models/order-batch.models';
import { ORDER_EVENT_SINK_PORT } from './domain/ports/order-event-sink.port';
import * as orderProjectionStorePort from './domain/ports/order-projection-store.port';
import * as orderUpdatePort from './domain/ports/order-update.ports';
import { KafkaConsumerClient } from './infrastructure/kafka/kafka-consumer.client';
import { KafkaOrderEventConsumer } from './infrastructure/kafka/kafka-order-event.consumer';
import { KafkaOrderEventProducer } from './infrastructure/kafka/kafka-order-event.producer';
import { KafkaProducerClient } from './infrastructure/kafka/kafka-producer.client';
import { InMemoryOrderProjectionStore } from './infrastructure/persistence/in-memory-order-projection.store';
import { InMemoryOrderUpdateBus } from './infrastructure/streaming/in-memory-order-update.bus';
import { OrderEventsController } from './interfaces/http/order-events.controller';
import { OrdersController } from './interfaces/http/orders.controller';

type InjectionToken = string | symbol;
type StreamServiceParams = ConstructorParameters<typeof OrderEventStreamService>;

/**
 * Tokens propios del modulo. Los alias dinamicos permiten enlazar los mismos
 * adaptadores si los puertos publican sus tokens con otra convencion.
 */
export const ORDER_PROJECTION_STORE_PROVIDER = Symbol('ORDER_PROJECTION_STORE_PROVIDER');
export const ORDER_UPDATE_STREAM_PROVIDER = Symbol('ORDER_UPDATE_STREAM_PROVIDER');

function readPositiveInteger(rawValue: string | undefined, fallback: number): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Limites de procesamiento con valores locales por defecto. Se leen al construir
 * el modulo y nunca lanzan: una variable ausente o invalida usa el fallback.
 */
function buildProcessingLimits(): OrderProcessingLimits {
  return {
    maxBatchSize: readPositiveInteger(process.env.KAFKA_MAX_BATCH_SIZE, 100),
    maxConcurrentPartitions: readPositiveInteger(
      process.env.KAFKA_MAX_CONCURRENT_PARTITIONS,
      3,
    ),
    maxConcurrentBatches: readPositiveInteger(
      process.env.KAFKA_MAX_CONCURRENT_BATCHES,
      1,
    ),
    maxRetries: readPositiveInteger(process.env.KAFKA_CONSUMER_RETRIES, 5),
  };
}

function findExportedToken(
  moduleExports: object,
  candidateNames: readonly string[],
): InjectionToken | undefined {
  const exportsRecord = moduleExports as Record<string, unknown>;

  for (const name of candidateNames) {
    const value = exportsRecord[name];
    if (typeof value === 'string' || typeof value === 'symbol') {
      return value;
    }
  }

  return undefined;
}

function uniqueTokens(
  tokens: readonly (InjectionToken | undefined)[],
): InjectionToken[] {
  const defined = tokens.filter(
    (token): token is InjectionToken => token !== undefined,
  );
  return [...new Set(defined)];
}

/**
 * Registra alias sin acoplar el modulo a un nombre de token especifico. Si el
 * puerto no publica token, los proveedores por clase y los tokens propios siguen
 * dejando disponible la misma instancia para controladores y casos de uso.
 */
function aliasProviders(
  tokens: readonly InjectionToken[],
  target: unknown,
): Provider[] {
  return tokens.map((token) => ({ provide: token, useExisting: target }) as Provider);
}

const projectionTokens = uniqueTokens([
  findExportedToken(orderProjectionStorePort, [
    'ORDER_PROJECTION_STORE_TOKEN',
    'ORDER_PROJECTION_STORE',
    'ORDER_PROJECTION_STORE_PORT',
    'ORDER_PROJECTION_REPOSITORY',
  ]),
  'ORDER_PROJECTION_STORE_TOKEN',
  Symbol.for('ORDER_PROJECTION_STORE_TOKEN'),
]);

const updateTokens = uniqueTokens([
  findExportedToken(orderUpdatePort, [
    'ORDER_UPDATE_SUBSCRIPTION_TOKEN',
    'ORDER_UPDATE_SUBSCRIBER_TOKEN',
    'ORDER_UPDATE_CHANNEL_TOKEN',
    'ORDER_UPDATE_STREAM_TOKEN',
    'ORDER_UPDATE_PUBLISHER_TOKEN',
    'ORDER_UPDATE_SUBSCRIPTION',
  ]),
  'ORDER_UPDATE_SUBSCRIPTION_TOKEN',
  Symbol.for('ORDER_UPDATE_SUBSCRIPTION_TOKEN'),
]);

const providers: Provider[] = [
  InMemoryOrderProjectionStore,
  InMemoryOrderUpdateBus,
  KafkaProducerClient,
  KafkaConsumerClient,
  KafkaOrderEventProducer,
  {
    provide: ORDER_EVENT_SINK_PORT,
    useExisting: KafkaOrderEventProducer,
  },
  OrderEventPublisher,
  {
    provide: OrderEventStreamService,
    useFactory: (
      projectionStore: InMemoryOrderProjectionStore,
      updatePublisher: InMemoryOrderUpdateBus,
    ) =>
      new OrderEventStreamService(
        projectionStore as unknown as StreamServiceParams[0],
        updatePublisher as unknown as StreamServiceParams[1],
      ),
    inject: [InMemoryOrderProjectionStore, InMemoryOrderUpdateBus],
  },
  {
    provide: PartitionedOrderEventProcessor,
    useFactory: (
      eventHandler: OrderEventStreamService,
      offsetCommitter: KafkaConsumerClient,
    ) =>
      new PartitionedOrderEventProcessor(
        eventHandler,
        offsetCommitter,
        buildProcessingLimits(),
      ),
    inject: [OrderEventStreamService, KafkaConsumerClient],
  },
  {
    provide: KafkaOrderEventConsumer,
    useFactory: (
      consumerClient: KafkaConsumerClient,
      batchProcessor: PartitionedOrderEventProcessor,
    ) => new KafkaOrderEventConsumer(consumerClient, batchProcessor, consumerClient),
    inject: [KafkaConsumerClient, PartitionedOrderEventProcessor],
  },
  {
    provide: ORDER_PROJECTION_STORE_PROVIDER,
    useExisting: InMemoryOrderProjectionStore,
  },
  {
    provide: ORDER_UPDATE_STREAM_PROVIDER,
    useExisting: InMemoryOrderUpdateBus,
  },
  ...aliasProviders(projectionTokens, InMemoryOrderProjectionStore),
  ...aliasProviders(updateTokens, InMemoryOrderUpdateBus),
];

/**
 * Modulo funcional del monitor de ordenes.
 *
 * Conecta los controladores HTTP y SSE con los casos de uso mediante los puertos
 * del dominio. El productor publica con orderId como clave, el consumidor procesa
 * lotes con confirmacion de offsets y la proyeccion en memoria alimenta el stream.
 * Ningun proveedor de este modulo espera una conexion externa durante el arranque:
 * los clientes Kafka conectan en segundo plano y reintentan por su cuenta.
 */
@Module({
  controllers: [OrdersController, OrderEventsController],
  providers,
  exports: [
    OrderEventPublisher,
    ORDER_EVENT_SINK_PORT,
    OrderEventStreamService,
    PartitionedOrderEventProcessor,
    InMemoryOrderProjectionStore,
    InMemoryOrderUpdateBus,
    KafkaProducerClient,
    KafkaConsumerClient,
    KafkaOrderEventProducer,
    ORDER_PROJECTION_STORE_PROVIDER,
    ORDER_UPDATE_STREAM_PROVIDER,
  ],
})
export class OrderEventsModule {}