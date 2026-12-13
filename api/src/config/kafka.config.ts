import type {
  KafkaConsumerSettings,
  KafkaProcessingLimits,
  KafkaProducerSettings,
  KafkaRetrySettings,
  KafkaRuntimeSettings,
  KafkaSaslMechanism,
  KafkaSaslSettings,
} from '../domain/models/kafka-settings.models';

/**
 * La configuración se resuelve desde el entorno sin fallar durante el arranque:
 * una variable ausente siempre tiene un valor local seguro.
 */
export const KAFKA_CONFIG_TOKEN = Symbol('KAFKA_CONFIG_TOKEN');
export const KAFKA_SETTINGS_TOKEN = KAFKA_CONFIG_TOKEN;

export type KafkaEnvironment = Readonly<Record<string, string | undefined>>;

export const DEFAULT_KAFKA_BROKERS = ['127.0.0.1:9092'] as const;

export const DEFAULT_KAFKA_ENVIRONMENT = {
  clientId: 'order-events-api',
  topic: 'order-events',
  consumerGroupId: 'order-events-monitor',
  partitions: 3,
  replicationFactor: 1,
  connectionTimeoutMs: 10_000,
  requestTimeoutMs: 30_000,
  producerRetries: 5,
  consumerRetries: 8,
  sessionTimeoutMs: 30_000,
  heartbeatIntervalMs: 3_000,
  rebalanceTimeoutMs: 60_000,
  maxBatchSize: 100,
  maxConcurrentPartitions: 3,
  maxConcurrentBatches: 1,
} as const;

function firstDefined(
  environment: KafkaEnvironment,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = environment[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

export function readPositiveInteger(
  rawValue: string | undefined,
  fallback: number,
): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function readNonNegativeInteger(
  rawValue: string | undefined,
  fallback: number,
): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export function readBoolean(
  rawValue: string | undefined,
  fallback: boolean,
): boolean {
  if (rawValue === undefined) {
    return fallback;
  }

  const normalized = rawValue.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['false', '0', 'no', 'off'].includes(normalized)) {
    return false;
  }
  return fallback;
}

export function parseKafkaBrokers(rawValue?: string): string[] {
  const candidates = (rawValue ?? '')
    .split(',')
    .map((broker) => broker.trim())
    .filter((broker) => broker.length > 0);

  const uniqueBrokers = [...new Set(candidates)];
  return uniqueBrokers.length > 0
    ? uniqueBrokers
    : [...DEFAULT_KAFKA_BROKERS];
}

function readAcks(rawValue: string | undefined): -1 | 0 | 1 {
  const parsed = Number(rawValue);
  return parsed === 0 || parsed === 1 ? parsed : -1;
}

function isSaslMechanism(value: string): value is KafkaSaslMechanism {
  return ['plain', 'scram-sha-256', 'scram-sha-512'].includes(value);
}

function resolveSaslSettings(
  environment: KafkaEnvironment,
): KafkaSaslSettings | undefined {
  const mechanism = firstDefined(environment, ['KAFKA_SASL_MECHANISM']);
  const username = firstDefined(environment, ['KAFKA_SASL_USERNAME']);
  const password = firstDefined(environment, ['KAFKA_SASL_PASSWORD']);

  if (!mechanism && !username && !password) {
    return undefined;
  }

  if (!mechanism || !isSaslMechanism(mechanism) || !username || !password) {
    return undefined;
  }

  return { mechanism, username, password };
}

function createRetrySettings(
  retries: number,
  initialRetryTimeMs: number,
  maxRetryTimeMs: number,
): KafkaRetrySettings {
  return {
    retries,
    initialRetryTimeMs,
    maxRetryTimeMs,
    factor: 0.2,
  };
}

/**
 * Construye una vista inmutable de la configuración efectiva. Ningún secreto se
 * registra ni se expone mediante los valores predeterminados.
 */
export function resolveKafkaSettings(
  environment: KafkaEnvironment = process.env,
): KafkaRuntimeSettings {
  const clientId =
    firstDefined(environment, ['KAFKA_CLIENT_ID']) ??
    DEFAULT_KAFKA_ENVIRONMENT.clientId;
  const topic =
    firstDefined(environment, ['KAFKA_ORDER_TOPIC', 'KAFKA_TOPIC']) ??
    DEFAULT_KAFKA_ENVIRONMENT.topic;
  const consumerGroupId =
    firstDefined(environment, [
      'KAFKA_CONSUMER_GROUP_ID',
      'KAFKA_GROUP_ID',
    ]) ?? DEFAULT_KAFKA_ENVIRONMENT.consumerGroupId;
  const brokers = parseKafkaBrokers(
    firstDefined(environment, ['KAFKA_BROKERS', 'KAFKA_BROKER']),
  );

  const partitions = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_TOPIC_PARTITIONS',
      'KAFKA_PARTITIONS',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.partitions,
  );
  const replicationFactor = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_TOPIC_REPLICATION_FACTOR',
      'KAFKA_REPLICATION_FACTOR',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.replicationFactor,
  );

  const connectionTimeoutMs = readPositiveInteger(
    firstDefined(environment, ['KAFKA_CONNECTION_TIMEOUT_MS']),
    DEFAULT_KAFKA_ENVIRONMENT.connectionTimeoutMs,
  );
  const requestTimeoutMs = readPositiveInteger(
    firstDefined(environment, ['KAFKA_REQUEST_TIMEOUT_MS']),
    DEFAULT_KAFKA_ENVIRONMENT.requestTimeoutMs,
  );
  const ssl = readBoolean(
    firstDefined(environment, ['KAFKA_SSL']),
    false,
  );
  const sasl = resolveSaslSettings(environment);

  const maxBatchSize = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_MAX_BATCH_SIZE',
      'KAFKA_CONSUMER_MAX_BATCH_SIZE',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.maxBatchSize,
  );
  const maxConcurrentPartitions = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_MAX_CONCURRENT_PARTITIONS',
      'KAFKA_PARTITIONS_CONSUMED_CONCURRENTLY',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.maxConcurrentPartitions,
  );
  const maxConcurrentBatches = readPositiveInteger(
    firstDefined(environment, ['KAFKA_MAX_CONCURRENT_BATCHES']),
    DEFAULT_KAFKA_ENVIRONMENT.maxConcurrentBatches,
  );

  const producerRetry = createRetrySettings(
    readNonNegativeInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRIES']),
      DEFAULT_KAFKA_ENVIRONMENT.producerRetries,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRY_INITIAL_MS']),
      300,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRY_MAX_MS']),
      10_000,
    ),
  );

  const consumerRetry = createRetrySettings(
    readNonNegativeInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRIES']),
      DEFAULT_KAFKA_ENVIRONMENT.consumerRetries,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRY_INITIAL_MS']),
      500,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRY_MAX_MS']),
      30_000,
    ),
  );

  const connection = {
    clientId,
    brokers,
    connectionTimeoutMs,
    requestTimeoutMs,
    ssl,
    ...(sasl ? { sasl } : {}),
  };

  const producer: KafkaProducerSettings = {
    ...connection,
    topic,
    acks: readAcks(firstDefined(environment, ['KAFKA_PRODUCER_ACKS'])),
    idempotent: readBoolean(
      firstDefined(environment, ['KAFKA_PRODUCER_IDEMPOTENT']),
      true,
    ),
    maxInFlightRequests: readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_MAX_IN_FLIGHT']),
      5,
    ),
    retry: producerRetry,
  };

  const consumer: KafkaConsumerSettings = {
    ...connection,
    groupId: consumerGroupId,
    topic,
    fromBeginning: readBoolean(
      firstDefined(environment, ['KAFKA_CONSUMER_FROM_BEGINNING']),
      false,
    ),
    autoCommit: false,
    sessionTimeoutMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_SESSION_TIMEOUT_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.sessionTimeoutMs,
    ),
    heartbeatIntervalMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_HEARTBEAT_INTERVAL_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.heartbeatIntervalMs,
    ),
    rebalanceTimeoutMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_REBALANCE_TIMEOUT_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.rebalanceTimeoutMs,
    ),
    maxWaitTimeMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_MAX_WAIT_TIME_MS']),
      5_000,
    ),
    retry: consumerRetry,
    maxBatchSize,
    maxConcurrentPartitions,
  };

  const processing: KafkaProcessingLimits = {
    maxBatchSize,
    maxConcurrentPartitions,
    maxConcurrentBatches,
    commitAfterBatch: readBoolean(
      firstDefined(environment, ['KAFKA_COMMIT_AFTER_BATCH']),
      true,
    ),
  };

  return {
    clientId,
    brokers,
    topic,
    consumerGroupId,
    partitions,
    replicationFactor,
    producer,
    consumer,
    processing,
  };
}

export const loadKafkaConfig = resolveKafkaSettings;
export const getKafkaSettings = resolveKafkaSettings;
export const kafkaConfig = resolveKafkaSettings;

export default resolveKafkaSettings;