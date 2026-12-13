import type { OrderEventEnvelope } from './order-event.models';

/**
 * Un lote conserva las coordenadas necesarias para confirmar offsets solamente
 * después de procesar todos sus eventos de forma segura.
 */
export interface OrderEventBatchMessage<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> {
  offset: string;
  event: TEvent;
  key?: string | null;
  timestamp?: string;
  headers?: Readonly<Record<string, string | undefined>>;
  rawValue?: unknown;
}

export type OrderEventBatchItem<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> = OrderEventBatchMessage<TEvent>;

export interface OrderEventBatch<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> {
  topic: string;
  partition: number;
  batchId?: string;
  messages?: readonly OrderEventBatchMessage<TEvent>[];
  events?: readonly OrderEventBatchMessage<TEvent>[];
  receivedAt?: string;
  highWatermark?: string;
}

export type PartitionedOrderEventBatch<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> = OrderEventBatch<TEvent>;

export interface OrderProcessingLimits {
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  maxConcurrentBatches: number;
  maxRetries: number;
}

export type OrderBatchLimits = OrderProcessingLimits;

export const DEFAULT_ORDER_PROCESSING_LIMITS: Readonly<OrderProcessingLimits> =
  {
    maxBatchSize: 100,
    maxConcurrentPartitions: 3,
    maxConcurrentBatches: 1,
    maxRetries: 3,
  };

export type OrderBatchItemStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'malformed'
  | 'failed'
  | 'skipped';

export type OrderBatchProcessingStatus =
  | 'processed'
  | 'partially-processed'
  | 'failed'
  | 'skipped';

export interface OrderEventProcessingIssue {
  code: string;
  message: string;
  retryable: boolean;
  offset?: string;
  eventId?: string;
  orderId?: string;
  cause?: unknown;
}

export interface OrderBatchItemResult {
  offset: string;
  status: OrderBatchItemStatus;
  eventId?: string;
  orderId?: string;
  version?: number;
  reason?: string;
}

export type ProcessedOrderEventResult = OrderBatchItemResult;

export interface OrderEventBatchResult {
  batchId: string;
  topic: string;
  partition: number;
  status: OrderBatchProcessingStatus;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  items: OrderBatchItemResult[];
  issues: OrderEventProcessingIssue[];
  firstOffset?: string;
  lastOffset?: string;
  nextOffset?: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
}

/**
 * Resultado agregado de procesar un lote. Lo consume el puerto de dominio para
 * decidir si el offset del lote puede confirmarse.
 */
export type BatchProcessingResult = OrderEventBatchResult;

export interface PartitionProcessingResult {
  partition: number;
  batches: number;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  results: OrderEventBatchResult[];
}

export interface OrderBatchProcessingSummary {
  status: OrderBatchProcessingStatus;
  partitions: number;
  batches: number;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  durationMs: number;
  partitionResults: PartitionProcessingResult[];
}

export function getBatchMessages<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
>(
  batch: OrderEventBatch<TEvent>,
): readonly OrderEventBatchMessage<TEvent>[] {
  return batch.messages ?? batch.events ?? [];
}

export function resolveOrderEventBatchId(
  batch: OrderEventBatch,
): string {
  if (batch.batchId && batch.batchId.trim().length > 0) {
    return batch.batchId;
  }

  const messages = getBatchMessages(batch);
  const firstOffset = messages[0]?.offset ?? '0';
  const lastOffset = messages[messages.length - 1]?.offset ?? firstOffset;
  return `${batch.topic}:${batch.partition}:${firstOffset}-${lastOffset}`;
}

/**
 * Los offsets de Kafka pueden superar el entero seguro de JavaScript; el
 * incremento se hace con BigInt y se devuelve en la representación de texto.
 */
export function nextKafkaOffset(offset: string | undefined): string | undefined {
  if (offset === undefined || !/^\d+$/.test(offset)) {
    return undefined;
  }

  try {
    return (BigInt(offset) + 1n).toString();
  } catch {
    return undefined;
  }
}

export function createEmptyOrderEventBatchResult(
  batch: OrderEventBatch,
  overrides: Partial<OrderEventBatchResult> = {},
): OrderEventBatchResult {
  const messages = getBatchMessages(batch);
  const now = new Date().toISOString();
  const firstOffset = messages[0]?.offset;
  const lastOffset = messages[messages.length - 1]?.offset;

  return {
    batchId: resolveOrderEventBatchId(batch),
    topic: batch.topic,
    partition: batch.partition,
    status: messages.length === 0 ? 'skipped' : 'processed',
    received: messages.length,
    processed: 0,
    duplicates: 0,
    stale: 0,
    malformed: 0,
    failed: 0,
    committed: false,
    items: [],
    issues: [],
    firstOffset,
    lastOffset,
    nextOffset: nextKafkaOffset(lastOffset),
    startedAt: now,
    finishedAt: now,
    durationMs: 0,
    ...overrides,
  };
}

export function summarizePartitionResults(
  partition: number,
  results: readonly OrderEventBatchResult[],
): PartitionProcessingResult {
  const totals = results.reduce(
    (accumulator, result) => ({
      received: accumulator.received + result.received,
      processed: accumulator.processed + result.processed,
      duplicates: accumulator.duplicates + result.duplicates,
      stale: accumulator.stale + result.stale,
      malformed: accumulator.malformed + result.malformed,
      failed: accumulator.failed + result.failed,
    }),
    {
      received: 0,
      processed: 0,
      duplicates: 0,
      stale: 0,
      malformed: 0,
      failed: 0,
    },
  );

  return {
    partition,
    batches: results.length,
    ...totals,
    committed:
      results.length > 0 && results.every((result) => result.committed),
    results: [...results],
  };
}

export function summarizeOrderEventBatches(
  results: readonly OrderEventBatchResult[],
): OrderBatchProcessingSummary {
  const partitions = [...new Set(results.map((result) => result.partition))];
  const partitionResults = partitions.map((partition) =>
    summarizePartitionResults(
      partition,
      results.filter((result) => result.partition === partition),
    ),
  );

  const totals = results.reduce(
    (accumulator, result) => ({
      received: accumulator.received + result.received,
      processed: accumulator.processed + result.processed,
      duplicates: accumulator.duplicates + result.duplicates,
      stale: accumulator.stale + result.stale,
      malformed: accumulator.malformed + result.malformed,
      failed: accumulator.failed + result.failed,
      durationMs: accumulator.durationMs + result.durationMs,
    }),
    {
      received: 0,
      processed: 0,
      duplicates: 0,
      stale: 0,
      malformed: 0,
      failed: 0,
      durationMs: 0,
    },
  );

  const committed =
    results.length > 0 && results.every((result) => result.committed);
  const status: OrderBatchProcessingStatus =
    results.length === 0
      ? 'skipped'
      : totals.failed > 0
        ? 'failed'
        : totals.malformed > 0 || !committed
          ? 'partially-processed'
          : 'processed';

  return {
    status,
    partitions: partitions.length,
    batches: results.length,
    ...totals,
    committed,
    partitionResults,
  };
}

export function chunkOrderEventMessages<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
>(
  messages: readonly OrderEventBatchMessage<TEvent>[],
  maxBatchSize: number,
): OrderEventBatchMessage<TEvent>[][] {
  const safeSize =
    Number.isSafeInteger(maxBatchSize) && maxBatchSize > 0
      ? maxBatchSize
      : DEFAULT_ORDER_PROCESSING_LIMITS.maxBatchSize;
  const chunks: OrderEventBatchMessage<TEvent>[][] = [];

  for (let index = 0; index < messages.length; index += safeSize) {
    chunks.push(messages.slice(index, index + safeSize));
  }

  return chunks;
}