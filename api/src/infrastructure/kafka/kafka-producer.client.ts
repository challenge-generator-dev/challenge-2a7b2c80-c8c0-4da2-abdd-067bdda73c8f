import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { Kafka, logLevel } from 'kafkajs';
import type {
  Message,
  Producer,
  ProducerRecord,
  RecordMetadata,
  SASLOptions,
} from 'kafkajs';
import type {
  KafkaProducerSettings,
  KafkaRuntimeSettings,
} from '../../domain/models/kafka-settings.models';

export const KAFKA_PRODUCER_SETTINGS_TOKEN = Symbol('KAFKA_PRODUCER_SETTINGS_TOKEN');
export const KAFKA_PRODUCER_CLIENT_TOKEN = Symbol('KAFKA_PRODUCER_CLIENT_TOKEN');

export interface KafkaSendOptions {
  acks?: number;
  timeout?: number;
}

export interface KafkaProducerHealth {
  connected: boolean;
  clientId: string;
  brokers: string[];
  topic: string;
}

/**
 * Adaptador de bajo nivel del productor KafkaJS.
 *
 * Mantiene una unica instancia conectada de forma perezosa, expone operaciones
 * de envio con timeouts/acks configurables y nunca bloquea el arranque de la
 * aplicacion cuando el broker no esta disponible. El adaptador de eventos
 * decide como serializar y particionar; este cliente solo transporta mensajes.
 *
 * La publicacion de eventos de dominio pertenece a la pieza de aplicacion
 * (OrderEventPublisher) y a su adaptador de salida: este cliente no la declara.
 */
@Injectable()
export class KafkaProducerClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerClient.name);
  private producer?: Producer;
  private connecting?: Promise<Producer>;
  private resolvedSettings?: KafkaProducerSettings;

  constructor(
    @Optional()
    @Inject(KAFKA_PRODUCER_SETTINGS_TOKEN)
    private readonly producerSettings?: KafkaProducerSettings,
  ) {}

  onModuleInit(): void {
    // La conexion inicial ocurre en segundo plano: la API debe quedar
    // escuchando aunque Kafka todavia no este listo en el entorno local.
    this.connectInBackground().catch((error: unknown) => {
      this.logger.warn(
        `Fallo inesperado en la conexion de fondo: ${this.describeError(error)}`,
      );
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
  }

  async connect(): Promise<void> {
    await this.connectWithRetry();
  }

  async send(
    recordOrTopic: ProducerRecord | string,
    messages?: Message[],
    options: KafkaSendOptions = {},
  ): Promise<RecordMetadata[]> {
    const settings = this.resolveSettings();
    const record = this.normalizeRecord(recordOrTopic, messages);
    const topic = record.topic.trim() || settings.topic;
    const outgoingMessages = record.messages;

    if (!topic) {
      throw new Error('No se puede enviar un mensaje sin topic de destino');
    }
    if (!Array.isArray(outgoingMessages) || outgoingMessages.length === 0) {
      throw new Error(`El envio al topic ${topic} requiere al menos un mensaje`);
    }

    const producer = await this.ensureProducer();
    try {
      return await producer.send({
        topic,
        messages: outgoingMessages,
        acks: record.acks ?? options.acks ?? settings.acks,
        timeout: record.timeout ?? options.timeout ?? settings.requestTimeoutMs,
      });
    } catch (error) {
      this.logger.warn(
        `Fallo el envio al topic ${topic}: ${this.describeError(error)}`,
      );
      throw error;
    }
  }

  async sendRecord(
    recordOrTopic: ProducerRecord | string,
    messages?: Message[],
    options: KafkaSendOptions = {},
  ): Promise<RecordMetadata[]> {
    return this.send(recordOrTopic, messages, options);
  }

  async sendMessage(
    topicOrRecord: string | ProducerRecord,
    message?: Message,
    options: KafkaSendOptions = {},
  ): Promise<RecordMetadata[]> {
    if (typeof topicOrRecord !== 'string') {
      return this.send(topicOrRecord, undefined, options);
    }
    if (!message) {
      throw new Error('sendMessage requiere el mensaje que se publicara');
    }
    return this.send(topicOrRecord, [message], options);
  }

  async sendBatch(
    topic: string,
    messages: Message[],
    options: KafkaSendOptions = {},
  ): Promise<RecordMetadata[]> {
    return this.send(topic, messages, options);
  }

  isConnected(): boolean {
    return this.producer !== undefined;
  }

  health(): KafkaProducerHealth {
    const settings = this.resolveSettings();
    return {
      connected: this.isConnected(),
      clientId: settings.clientId,
      brokers: [...settings.brokers],
      topic: settings.topic,
    };
  }

  async disconnect(): Promise<void> {
    const producer = this.producer ?? (await this.resolvePendingProducer());
    this.producer = undefined;
    this.connecting = undefined;

    if (!producer) {
      return;
    }

    try {
      await producer.disconnect();
      this.logger.log('Productor Kafka desconectado correctamente');
    } catch (error) {
      this.logger.warn(
        `No se pudo cerrar limpiamente el productor Kafka: ${this.describeError(error)}`,
      );
    }
  }

  async close(): Promise<void> {
    await this.disconnect();
  }

  private async connectInBackground(): Promise<void> {
    try {
      await this.connectWithRetry();
    } catch (error) {
      // No se relanza: el proceso HTTP sigue activo y el proximo envio vuelve
      // a intentar la conexion de forma controlada.
      this.logger.warn(
        `Kafka no esta disponible durante el arranque. Se reintentara al publicar: ${this.describeError(error)}`,
      );
    }
  }

  private async connectWithRetry(): Promise<Producer> {
    const settings = this.resolveSettings();
    const maxAttempts = Math.max(1, Math.min(settings.retry.retries + 1, 10));
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.ensureProducer();
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts) {
          await this.delay(this.retryDelay(attempt, settings));
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('No fue posible conectar el productor Kafka');
  }

  private async ensureProducer(): Promise<Producer> {
    if (this.producer) {
      return this.producer;
    }
    if (!this.connecting) {
      this.connecting = this.createAndConnect().catch((error: unknown) => {
        this.connecting = undefined;
        throw error;
      });
    }
    return this.connecting;
  }

  private async createAndConnect(): Promise<Producer> {
    const settings = this.resolveSettings();
    const kafka = this.buildKafka(settings);
    const producer = kafka.producer({
      allowAutoTopicCreation: true,
      idempotent: settings.idempotent,
      maxInFlightRequests: settings.maxInFlightRequests,
      retry: {
        retries: settings.retry.retries,
        initialRetryTime: settings.retry.initialRetryTimeMs,
        maxRetryTime: settings.retry.maxRetryTimeMs,
      },
    });

    await producer.connect();
    this.producer = producer;
    this.logger.log(
      `Productor Kafka conectado a ${settings.brokers.join(', ')} con clientId ${settings.clientId}`,
    );
    return producer;
  }

  private buildKafka(settings: KafkaProducerSettings): Kafka {
    return new Kafka({
      clientId: settings.clientId,
      brokers: [...settings.brokers],
      connectionTimeout: settings.connectionTimeoutMs,
      requestTimeout: settings.requestTimeoutMs,
      ssl: settings.ssl,
      sasl: this.buildSasl(settings),
      logLevel: logLevel.WARN,
      retry: {
        retries: settings.retry.retries,
        initialRetryTime: settings.retry.initialRetryTimeMs,
        maxRetryTime: settings.retry.maxRetryTimeMs,
        factor: settings.retry.factor,
      },
    });
  }

  private buildSasl(settings: KafkaProducerSettings): SASLOptions | undefined {
    if (!settings.sasl) {
      return undefined;
    }
    return {
      mechanism: settings.sasl.mechanism,
      username: settings.sasl.username,
      password: settings.sasl.password,
    } as SASLOptions;
  }

  private normalizeRecord(
    recordOrTopic: ProducerRecord | string,
    messages?: Message[],
  ): ProducerRecord {
    if (typeof recordOrTopic === 'string') {
      return { topic: recordOrTopic, messages: messages ?? [] };
    }
    if (!recordOrTopic || typeof recordOrTopic !== 'object') {
      throw new Error('El registro de publicacion Kafka no es valido');
    }
    return recordOrTopic;
  }

  private resolveSettings(): KafkaProducerSettings {
    if (this.resolvedSettings) {
      return this.resolvedSettings;
    }

    const candidate: unknown = this.producerSettings;
    if (this.isProducerSettings(candidate)) {
      this.resolvedSettings = candidate;
    } else if (this.isRuntimeSettings(candidate)) {
      this.resolvedSettings = candidate.producer;
    } else {
      this.resolvedSettings = this.settingsFromEnvironment();
    }
    return this.resolvedSettings;
  }

  private settingsFromEnvironment(): KafkaProducerSettings {
    const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092')
      .split(',')
      .map((broker) => broker.trim())
      .filter((broker) => broker.length > 0);

    return {
      clientId: process.env.KAFKA_CLIENT_ID ?? 'order-events-producer',
      brokers: brokers.length > 0 ? brokers : ['localhost:9092'],
      topic: process.env.KAFKA_ORDER_TOPIC ?? 'order-events',
      connectionTimeoutMs: this.readNumber('KAFKA_CONNECTION_TIMEOUT_MS', 3_000),
      requestTimeoutMs: this.readNumber('KAFKA_REQUEST_TIMEOUT_MS', 30_000),
      ssl: this.readBoolean('KAFKA_SSL', false),
      acks: -1,
      idempotent: true,
      maxInFlightRequests: 5,
      retry: {
        retries: this.readNumber('KAFKA_PRODUCER_RETRIES', 5),
        initialRetryTimeMs: this.readNumber('KAFKA_PRODUCER_RETRY_INITIAL_MS', 300),
        maxRetryTimeMs: this.readNumber('KAFKA_PRODUCER_RETRY_MAX_MS', 10_000),
        factor: 0.2,
      },
    };
  }

  private isProducerSettings(value: unknown): value is KafkaProducerSettings {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Partial<KafkaProducerSettings>;
    return (
      Array.isArray(candidate.brokers) &&
      candidate.brokers.length > 0 &&
      typeof candidate.topic === 'string' &&
      candidate.topic.length > 0 &&
      typeof candidate.clientId === 'string' &&
      candidate.retry !== undefined
    );
  }

  private isRuntimeSettings(value: unknown): value is KafkaRuntimeSettings {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    return this.isProducerSettings((value as Partial<KafkaRuntimeSettings>).producer);
  }

  private async resolvePendingProducer(): Promise<Producer | undefined> {
    if (!this.connecting) {
      return undefined;
    }
    try {
      return await this.connecting;
    } catch {
      return undefined;
    }
  }

  private retryDelay(attempt: number, settings: KafkaProducerSettings): number {
    const exponential = settings.retry.initialRetryTimeMs * 2 ** (attempt - 1);
    return Math.min(exponential, settings.retry.maxRetryTimeMs);
  }

  private readNumber(name: string, fallback: number): number {
    const rawValue = process.env[name];
    if (rawValue === undefined || rawValue.trim() === '') {
      return fallback;
    }
    const parsed = Number(rawValue);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }

  private readBoolean(name: string, fallback: boolean): boolean {
    const rawValue = process.env[name];
    if (rawValue === undefined) {
      return fallback;
    }
    return ['true', '1', 'yes', 'on'].includes(rawValue.trim().toLowerCase());
  }

  private delay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  private describeError(error: unknown): string {
    if (error instanceof Error) {
      return `${error.name}: ${error.message}`;
    }
    return String(error);
  }
}