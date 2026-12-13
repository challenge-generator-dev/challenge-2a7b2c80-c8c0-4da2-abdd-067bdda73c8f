/**
 * Configuracion tipada para los adaptadores Kafka. Se usan propiedades del
 * dominio y no clases del cliente para poder reemplazar la infraestructura sin
 * cambiar los casos de uso.
 */
export type KafkaSaslMechanism = 'plain' | 'scram-sha-256' | 'scram-sha-512';

export interface KafkaSaslSettings {
  mechanism: KafkaSaslMechanism;
  username: string;
  password: string;
}

export interface KafkaRetrySettings {
  retries: number;
  initialRetryTimeMs: number;
  maxRetryTimeMs: number;
  factor: number;
}

export interface KafkaConnectionSettings {
  clientId: string;
  brokers: string[];
  connectionTimeoutMs: number;
  requestTimeoutMs: number;
  ssl: boolean;
  sasl?: KafkaSaslSettings;
}

export interface KafkaProducerSettings extends KafkaConnectionSettings {
  topic: string;
  acks: -1 | 0 | 1;
  idempotent: boolean;
  maxInFlightRequests: number;
  retry: KafkaRetrySettings;
}

export interface KafkaConsumerSettings extends KafkaConnectionSettings {
  groupId: string;
  topic: string;
  fromBeginning: boolean;
  autoCommit: boolean;
  sessionTimeoutMs: number;
  heartbeatIntervalMs: number;
  rebalanceTimeoutMs: number;
  maxWaitTimeMs: number;
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  retry: KafkaRetrySettings;
}

export interface KafkaProcessingLimits {
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  maxConcurrentBatches: number;
  commitAfterBatch: boolean;
}

export interface KafkaTopicSettings {
  name: string;
  partitions: number;
  replicationFactor: number;
}

export interface KafkaRuntimeSettings {
  clientId: string;
  brokers: string[];
  topic: string;
  consumerGroupId: string;
  partitions: number;
  replicationFactor: number;
  producer: KafkaProducerSettings;
  consumer: KafkaConsumerSettings;
  processing: KafkaProcessingLimits;
}

export const DEFAULT_KAFKA_RETRY_SETTINGS: Readonly<KafkaRetrySettings> = {
  retries: 5,
  initialRetryTimeMs: 300,
  maxRetryTimeMs: 10_000,
  factor: 0.2,
};

export const DEFAULT_KAFKA_PROCESSING_LIMITS: Readonly<KafkaProcessingLimits> =
  {
    maxBatchSize: 100,
    maxConcurrentPartitions: 3,
    maxConcurrentBatches: 1,
    commitAfterBatch: true,
  };

export function normalizeKafkaBrokers(
  brokers: string | readonly string[] | undefined,
  fallback: readonly string[] = ['127.0.0.1:9092'],
): string[] {
  const values =
    typeof brokers === 'string' ? brokers.split(',') : (brokers ?? []);
  const normalized = values
    .map((broker) => broker.trim())
    .filter((broker) => broker.length > 0);

  return normalized.length > 0 ? [...new Set(normalized)] : [...fallback];
}

export function createKafkaRetrySettings(
  overrides: Partial<KafkaRetrySettings> = {},
): KafkaRetrySettings {
  const retries = overrides.retries ?? DEFAULT_KAFKA_RETRY_SETTINGS.retries;
  const initialRetryTimeMs =
    overrides.initialRetryTimeMs ??
    DEFAULT_KAFKA_RETRY_SETTINGS.initialRetryTimeMs;
  const maxRetryTimeMs =
    overrides.maxRetryTimeMs ?? DEFAULT_KAFKA_RETRY_SETTINGS.maxRetryTimeMs;

  return {
    retries: Number.isSafeInteger(retries) && retries >= 0 ? retries : 0,
    initialRetryTimeMs:
      Number.isSafeInteger(initialRetryTimeMs) && initialRetryTimeMs > 0
        ? initialRetryTimeMs
        : DEFAULT_KAFKA_RETRY_SETTINGS.initialRetryTimeMs,
    maxRetryTimeMs:
      Number.isSafeInteger(maxRetryTimeMs) && maxRetryTimeMs > 0
        ? maxRetryTimeMs
        : DEFAULT_KAFKA_RETRY_SETTINGS.maxRetryTimeMs,
    factor:
      typeof overrides.factor === 'number' && overrides.factor >= 0
        ? overrides.factor
        : DEFAULT_KAFKA_RETRY_SETTINGS.factor,
  };
}

/**
 * Devuelve problemas de configuración en lugar de lanzar excepciones para que
 * el adaptador pueda decidir si reintenta, degrada o informa el fallo.
 */
export function validateKafkaRuntimeSettings(
  settings: KafkaRuntimeSettings,
): string[] {
  const issues: string[] = [];

  if (!settings.clientId.trim()) {
    issues.push('clientId es obligatorio');
  }
  if (!settings.topic.trim()) {
    issues.push('topic es obligatorio');
  }
  if (!settings.consumerGroupId.trim()) {
    issues.push('consumerGroupId es obligatorio');
  }
  if (
    settings.brokers.length === 0 ||
    settings.brokers.some((broker) => !broker.trim())
  ) {
    issues.push('debe existir al menos un broker valido');
  }
  if (!Number.isSafeInteger(settings.partitions) || settings.partitions < 1) {
    issues.push('partitions debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.replicationFactor) ||
    settings.replicationFactor < 1
  ) {
    issues.push('replicationFactor debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.processing.maxBatchSize) ||
    settings.processing.maxBatchSize < 1
  ) {
    issues.push('maxBatchSize debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.processing.maxConcurrentPartitions) ||
    settings.processing.maxConcurrentPartitions < 1
  ) {
    issues.push('maxConcurrentPartitions debe ser un entero positivo');
  }
  if (
    settings.consumer.heartbeatIntervalMs >= settings.consumer.sessionTimeoutMs
  ) {
    issues.push('heartbeatIntervalMs debe ser menor que sessionTimeoutMs');
  }
  if (settings.producer.idempotent && settings.producer.acks !== -1) {
    issues.push('el productor idempotente debe confirmar con acks=-1');
  }

  return issues;
}