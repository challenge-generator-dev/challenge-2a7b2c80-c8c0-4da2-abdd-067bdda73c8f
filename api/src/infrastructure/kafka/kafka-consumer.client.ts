import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { Kafka } from 'kafkajs';
import type {
  Consumer,
  ConsumerConfig,
  ConsumerRunConfig,
  EachBatchPayload,
  EachMessagePayload,
  KafkaConfig,
} from 'kafkajs';
import * as OrderEventErrors from '../../domain/errors/order-event.errors';
import type {
  KafkaConsumerSettings,
  KafkaSaslMechanism,
  KafkaSaslSettings,
} from '../../domain/models/kafka-settings.models';
import type { OffsetCommitter } from '../../domain/ports/order-batch.ports';

export const KAFKA_CONSUMER_SETTINGS = Symbol('KAFKA_CONSUMER_SETTINGS');
export const KAFKA_CONSUMER_SETTINGS_TOKEN = KAFKA_CONSUMER_SETTINGS;

type ConsumerConnectionError = OrderEventErrors.OrderEventConsumerConnectionError;

type ConsumerConnectionErrorConstructor = new (
  message?: string,
  options?: OrderEventErrors.OrderEventConsumerConnectionErrorOptions,
) => ConsumerConnectionError;

// El contrato histórico expone el error con ambos nombres según la versión del
// reto. Se resuelve en tiempo de ejecución para no acoplar el adaptador a un alias.
const ConsumerConnectionError: ConsumerConnectionErrorConstructor =
  (
    OrderEventErrors as unknown as {
      ConsumerConnectionError?: ConsumerConnectionErrorConstructor;
    }
  ).ConsumerConnectionError ?? OrderEventErrors.OrderEventConsumerConnectionError;

export interface KafkaConsumerOffset {
  topic: string;
  partition: number;
  offset: string;
  metadata?: string;
}

export interface KafkaConsumerSubscription {
  topics: string[];
  fromBeginning: boolean;
}

export interface KafkaConsumerRunRequest {
  eachMessage?: (payload: EachMessagePayload) => Promise<void>;
  eachBatch?: (payload: EachBatchPayload) => Promise<void>;
  autoCommit: boolean;
  partitionsConsumedConcurrently: number;
}

interface NormalizedRunRequest extends KafkaConsumerRunRequest {}

interface KafkaConsumerPauseTarget {
  topic: string;
  partitions: number[];
}

interface NormalizedPauseRequest {
  all: boolean;
  targets: KafkaConsumerPauseTarget[];
}

interface KafkaConsumerPauseApi {
  pause?: (topicPartitions: KafkaConsumerPauseTarget[]) => void;
  resume?: (topicPartitions: KafkaConsumerPauseTarget[]) => void;
  paused?: () => Array<{ topic: string; partition: number }>;
  assignment?: () => Array<{ topic: string; partition: number }>;
}

@Injectable()
export class KafkaConsumerClient implements OffsetCommitter, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumerClient.name);
  private readonly settings: KafkaConsumerSettings;

  private kafka?: Kafka;
  private consumer?: Consumer;
  private connecting?: Promise<Consumer>;
  private bootstrapPromise?: Promise<void>;

  private connected = false;
  private closed = false;
  private subscribed = false;
  private running = false;
  private subscriptionRequested = false;
  private runningRequested = false;
  private bootstrapAgain = false;

  private subscription?: KafkaConsumerSubscription;
  private runRequest?: NormalizedRunRequest;
  private lastConnectionError?: Error;

  private reconnectTimer?: NodeJS.Timeout;
  private reconnectAttempts = 0;

  private readonly pausedPartitions = new Map<string, Set<number>>();
  private readonly pausedAllPartitions = new Set<string>();

  constructor(
    @Optional()
    @Inject(KAFKA_CONSUMER_SETTINGS_TOKEN)
    settings?: KafkaConsumerSettings,
  ) {
    this.settings = normalizeConsumerSettings(settings);
  }

  async connect(): Promise<void> {
    await this.openConsumer();
  }

  async subscribe(...args: unknown[]): Promise<void> {
    this.closed = false;

    const nextSubscription = normalizeSubscription(args, this.settings);
    const changed =
      !this.subscription ||
      this.subscription.fromBeginning !== nextSubscription.fromBeginning ||
      !sameTopics(this.subscription.topics, nextSubscription.topics);

    this.subscription = nextSubscription;
    this.subscriptionRequested = true;

    if (changed && (this.subscribed || this.running)) {
      await this.stopConsumerRunner();
      this.subscribed = false;
    }

    await this.bootstrapSafely();
  }

  async run(...args: unknown[]): Promise<void> {
    this.closed = false;

    const request = normalizeRunRequest(args, this.settings);
    if (!request) {
      this.logger.warn('Kafka run was requested without an eachMessage or eachBatch handler');
      return;
    }

    if (this.running) {
      await this.stopConsumerRunner();
    }

    this.runRequest = request;
    this.runningRequested = true;

    if (!this.subscriptionRequested) {
      this.subscription = this.subscription ?? {
        topics: [this.settings.topic],
        fromBeginning: this.settings.fromBeginning,
      };
      this.subscriptionRequested = true;
    }

    await this.bootstrapSafely();
  }

  pause(...args: unknown[]): void {
    const defaultTopics = this.subscription?.topics ?? [this.settings.topic];
    const request = normalizePauseTargets(args, defaultTopics);

    for (const target of request.targets) {
      if (target.partitions.length === 0) {
        this.pausedAllPartitions.add(target.topic);
        continue;
      }

      const partitions = this.pausedPartitions.get(target.topic) ?? new Set<number>();
      for (const partition of target.partitions) {
        partitions.add(partition);
      }
      this.pausedPartitions.set(target.topic, partitions);
    }

    if (this.consumer && this.running) {
      this.applyPausedState(this.consumer);
    }
  }

  resume(...args: unknown[]): void {
    const defaultTopics = this.subscription?.topics ?? [this.settings.topic];
    const request = normalizePauseTargets(args, defaultTopics);

    if (request.all) {
      this.pausedPartitions.clear();
      this.pausedAllPartitions.clear();
      this.resumeAllPausedPartitions();
      return;
    }

    const targetsToResume: KafkaConsumerPauseTarget[] = [];

    for (const target of request.targets) {
      if (target.partitions.length === 0) {
        this.pausedAllPartitions.delete(target.topic);
        this.pausedPartitions.delete(target.topic);
        targetsToResume.push({ topic: target.topic, partitions: [] });
        continue;
      }

      const paused = this.pausedPartitions.get(target.topic);
      if (paused) {
        for (const partition of target.partitions) {
          paused.delete(partition);
        }
        if (paused.size === 0) {
          this.pausedPartitions.delete(target.topic);
        }
      }

      targetsToResume.push(target);
    }

    if (this.consumer && this.running) {
      this.resumeConsumerPartitions(this.consumer, targetsToResume);
    }
  }

  async commitOffsets(...args: unknown[]): Promise<void> {
    const offsets = normalizeOffsetArguments(args);
    if (offsets.length === 0) {
      return;
    }

    let consumer: Consumer;
    try {
      consumer = await this.openConsumer();
    } catch (error) {
      throw createCommitError(
        'No fue posible conectar el consumidor para confirmar offsets',
        error,
        { offsets },
      );
    }

    try {
      await consumer.commitOffsets(offsets);
    } catch (error) {
      throw createCommitError('No fue posible confirmar los offsets procesados', error, {
        offsets,
      });
    }
  }

  async commit(...args: unknown[]): Promise<void> {
    await this.commitOffsets(...args);
  }

  async commitOffset(...args: unknown[]): Promise<void> {
    await this.commitOffsets(...args);
  }

  async commitBatch(...args: unknown[]): Promise<void> {
    await this.commitOffsets(...args);
  }

  async commitBatchOffsets(...args: unknown[]): Promise<void> {
    await this.commitOffsets(...args);
  }

  async stop(): Promise<void> {
    this.runningRequested = false;
    await this.stopConsumerRunner();
  }

  async close(): Promise<void> {
    this.closed = true;
    this.runningRequested = false;
    this.subscriptionRequested = false;
    this.runRequest = undefined;

    this.clearReconnectTimer();
    await this.stopConsumerRunner();

    const consumer = this.consumer;
    this.consumer = undefined;
    this.connected = false;
    this.subscribed = false;
    this.pausedPartitions.clear();
    this.pausedAllPartitions.clear();

    if (consumer) {
      try {
        await consumer.disconnect();
      } catch (error) {
        this.logger.warn(
          `Kafka consumer disconnect completed with warnings: ${readErrorMessage(error)}`,
        );
      }
    }
  }

  async disconnect(): Promise<void> {
    await this.close();
  }

  async onModuleDestroy(): Promise<void> {
    await this.close();
  }

  isConnected(): boolean {
    return this.connected && this.consumer !== undefined;
  }

  isConsumerConnected(): boolean {
    return this.isConnected();
  }

  getLastConnectionError(): Error | undefined {
    return this.lastConnectionError;
  }

  getLastError(): Error | undefined {
    return this.lastConnectionError;
  }

  private getKafka(): Kafka {
    if (!this.kafka) {
      this.kafka = new Kafka(this.buildKafkaConfig());
    }
    return this.kafka;
  }

  private buildKafkaConfig(): KafkaConfig {
    const settings = this.settings;
    const sasl = settings.sasl
      ? ({
          mechanism: settings.sasl.mechanism,
          username: settings.sasl.username,
          password: settings.sasl.password,
        } as KafkaConfig['sasl'])
      : undefined;

    return {
      clientId: settings.clientId,
      brokers: [...settings.brokers],
      connectionTimeout: settings.connectionTimeoutMs,
      requestTimeout: settings.requestTimeoutMs,
      ssl: settings.ssl,
      ...(sasl ? { sasl } : {}),
      retry: {
        retries: Math.max(0, settings.retry.retries),
        initialRetryTime: Math.max(1, settings.retry.initialRetryTimeMs),
        maxRetryTime: Math.max(1, settings.retry.maxRetryTimeMs),
        factor: settings.retry.factor > 0 ? settings.retry.factor : 2,
      },
    };
  }

  private buildConsumerConfig(): ConsumerConfig {
    const settings = this.settings;

    return {
      groupId: settings.groupId,
      sessionTimeout: settings.sessionTimeoutMs,
      heartbeatInterval: settings.heartbeatIntervalMs,
      rebalanceTimeout: settings.rebalanceTimeoutMs,
      maxWaitTimeInMs: settings.maxWaitTimeMs,
      retry: {
        retries: Math.max(0, settings.retry.retries),
        initialRetryTime: Math.max(1, settings.retry.initialRetryTimeMs),
        maxRetryTime: Math.max(1, settings.retry.maxRetryTimeMs),
        factor: settings.retry.factor > 0 ? settings.retry.factor : 2,
      },
    };
  }

  private async openConsumer(): Promise<Consumer> {
    if (this.consumer && this.connected) {
      return this.consumer;
    }

    if (this.connecting) {
      return this.connecting;
    }

    const pending = this.createConsumerConnection();
    this.connecting = pending;

    try {
      return await pending;
    } finally {
      if (this.connecting === pending) {
        this.connecting = undefined;
      }
    }
  }

  private async createConsumerConnection(): Promise<Consumer> {
    let consumer: Consumer | undefined;

    try {
      consumer = this.getKafka().consumer(this.buildConsumerConfig());
      await consumer.connect();

      this.consumer = consumer;
      this.connected = true;
      this.lastConnectionError = undefined;
      this.reconnectAttempts = 0;

      return consumer;
    } catch (error) {
      if (consumer) {
        try {
          await consumer.disconnect();
        } catch {
          // La conexión ya falló; la desconexión es solo limpieza.
        }
      }

      this.connected = false;
      const wrapped = this.createConnectionError(
        'No fue posible conectar el consumidor de Kafka',
        error,
      );
      this.lastConnectionError = wrapped;
      throw wrapped;
    }
  }

  private async bootstrapSafely(): Promise<void> {
    if (this.closed) {
      return;
    }

    try {
      await this.bootstrapConsumer();
    } catch (error) {
      const connectionError = this.asConnectionError(error);
      this.lastConnectionError = connectionError;
      this.logger.error(connectionError.message);

      await this.resetConnection();
      this.scheduleReconnect();
    }
  }

  private async bootstrapConsumer(): Promise<void> {
    if (this.bootstrapPromise) {
      this.bootstrapAgain = true;
      await this.bootstrapPromise.catch(() => undefined);
      return;
    }

    do {
      this.bootstrapAgain = false;
      const pending = this.performBootstrap();
      this.bootstrapPromise = pending;

      try {
        await pending;
      } finally {
        if (this.bootstrapPromise === pending) {
          this.bootstrapPromise = undefined;
        }
      }
    } while (this.bootstrapAgain);
  }

  private async performBootstrap(): Promise<void> {
    if (this.closed) {
      return;
    }

    const consumer = await this.openConsumer();

    if (this.subscriptionRequested && !this.subscribed) {
      const subscription = this.subscription ?? {
        topics: [this.settings.topic],
        fromBeginning: this.settings.fromBeginning,
      };

      await consumer.subscribe({
        topics: subscription.topics,
        fromBeginning: subscription.fromBeginning,
      });

      this.subscribed = true;
    }

    if (this.runningRequested && this.runRequest && !this.running) {
      await consumer.run(this.buildRunConfig(this.runRequest));
      this.running = true;
    }

    if (this.running) {
      this.applyPausedState(consumer);
    }
  }

  private buildRunConfig(request: NormalizedRunRequest): ConsumerRunConfig {
    const config: ConsumerRunConfig = {
      autoCommit: request.autoCommit,
      eachBatchAutoResolve: request.autoCommit,
      partitionsConsumedConcurrently: positiveInteger(
        request.partitionsConsumedConcurrently,
        this.settings.maxConcurrentPartitions,
      ),
    };

    if (request.eachBatch) {
      const handler = request.eachBatch;
      config.eachBatch = async (payload: EachBatchPayload): Promise<void> => {
        try {
          await handler(payload);
        } catch (error) {
          this.logger.warn(
            `Kafka batch handler failed for ${payload.batch.topic}[${payload.batch.partition}]: ${readErrorMessage(error)}`,
          );
          throw error;
        }
      };
    } else if (request.eachMessage) {
      const handler = request.eachMessage;
      config.eachMessage = async (payload: EachMessagePayload): Promise<void> => {
        try {
          await handler(payload);
        } catch (error) {
          this.logger.warn(
            `Kafka message handler failed for ${payload.topic}[${payload.partition}]: ${readErrorMessage(error)}`,
          );
          throw error;
        }
      };
    }

    return config;
  }

  private asConnectionError(error: unknown): ConsumerConnectionError {
    if (error instanceof OrderEventErrors.OrderEventConsumerConnectionError) {
      return error;
    }

    return this.createConnectionError(
      'El consumidor de Kafka no pudo completar su arranque',
      error,
    );
  }

  private createConnectionError(message: string, cause: unknown): ConsumerConnectionError {
    return new ConsumerConnectionError(message, {
      retryable: true,
      brokers: this.settings.brokers,
      groupId: this.settings.groupId,
      attempts: this.reconnectAttempts + 1,
      cause,
      context: {
        clientId: this.settings.clientId,
        topic: this.settings.topic,
      },
    });
  }

  private async resetConnection(): Promise<void> {
    const consumer = this.consumer;

    this.consumer = undefined;
    this.connected = false;
    this.subscribed = false;
    this.running = false;

    if (consumer) {
      try {
        await consumer.disconnect();
      } catch {
        // Se descarta la conexión fallida antes de reintentar.
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.closed || this.reconnectTimer || !this.subscriptionRequested) {
      return;
    }

    const retry = this.settings.retry;
    const factor = retry.factor > 1 ? retry.factor : 2;
    const initialDelay = positiveInteger(retry.initialRetryTimeMs, 300);
    const maxDelay = positiveInteger(retry.maxRetryTimeMs, 30_000);
    const exponent = Math.min(this.reconnectAttempts, 8);
    const delay = Math.min(maxDelay, Math.round(initialDelay * Math.pow(factor, exponent)));

    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      if (!this.closed) {
        void this.bootstrapSafely();
      }
    }, delay);

    this.reconnectTimer.unref?.();
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
  }

  private async stopConsumerRunner(): Promise<void> {
    const consumer = this.consumer;

    if (consumer && this.running) {
      try {
        await consumer.stop();
      } catch (error) {
        this.logger.warn(`Kafka consumer stop reported: ${readErrorMessage(error)}`);
      }
    }

    this.running = false;
  }

  private pauseApi(consumer: Consumer): KafkaConsumerPauseApi {
    return consumer as unknown as KafkaConsumerPauseApi;
  }

  private applyPausedState(consumer: Consumer): void {
    const api = this.pauseApi(consumer);
    const assignment = this.readAssignment(api);
    const requests = new Map<string, Set<number>>();

    for (const [topic, partitions] of this.pausedPartitions.entries()) {
      if (partitions.size > 0) {
        requests.set(topic, new Set(partitions));
      }
    }

    for (const topic of this.pausedAllPartitions) {
      const partitions = assignment
        .filter((entry) => entry.topic === topic)
        .map((entry) => entry.partition);

      if (partitions.length > 0) {
        requests.set(topic, new Set(partitions));
      }
    }

    this.invokeConsumerPause(
      api,
      [...requests.entries()].map(([topic, partitions]) => ({
        topic,
        partitions: [...partitions],
      })),
    );
  }

  private resumeAllPausedPartitions(): void {
    if (!this.consumer || !this.running) {
      return;
    }

    const api = this.pauseApi(this.consumer);
    const paused = this.readPaused(api);
    const grouped = new Map<string, Set<number>>();

    for (const entry of paused) {
      const partitions = grouped.get(entry.topic) ?? new Set<number>();
      partitions.add(entry.partition);
      grouped.set(entry.topic, partitions);
    }

    this.invokeConsumerResume(
      api,
      [...grouped.entries()].map(([topic, partitions]) => ({
        topic,
        partitions: [...partitions],
      })),
    );
  }

  private resumeConsumerPartitions(
    consumer: Consumer,
    targets: KafkaConsumerPauseTarget[],
  ): void {
    const api = this.pauseApi(consumer);
    const paused = this.readPaused(api);

    const resolvedTargets = targets
      .map((target) => {
        if (target.partitions.length > 0) {
          return target;
        }

        return {
          topic: target.topic,
          partitions: paused
            .filter((entry) => entry.topic === target.topic)
            .map((entry) => entry.partition),
        };
      })
      .filter((target) => target.partitions.length > 0);

    this.invokeConsumerResume(api, resolvedTargets);
  }

  private readAssignment(api: KafkaConsumerPauseApi): Array<{ topic: string; partition: number }> {
    if (typeof api.assignment !== 'function') {
      return [];
    }

    try {
      return api.assignment();
    } catch {
      return [];
    }
  }

  private readPaused(api: KafkaConsumerPauseApi): Array<{ topic: string; partition: number }> {
    if (typeof api.paused !== 'function') {
      return [];
    }

    try {
      return api.paused();
    } catch {
      return [];
    }
  }

  private invokeConsumerPause(
    api: KafkaConsumerPauseApi,
    targets: KafkaConsumerPauseTarget[],
  ): void {
    if (typeof api.pause !== 'function' || targets.length === 0) {
      return;
    }

    try {
      api.pause(targets);
    } catch (error) {
      this.logger.warn(`Kafka pause reported: ${readErrorMessage(error)}`);
    }
  }

  private invokeConsumerResume(
    api: KafkaConsumerPauseApi,
    targets: KafkaConsumerPauseTarget[],
  ): void {
    if (typeof api.resume !== 'function' || targets.length === 0) {
      return;
    }

    try {
      api.resume(targets);
    } catch (error) {
      this.logger.warn(`Kafka resume reported: ${readErrorMessage(error)}`);
    }
  }
}

function normalizeSubscription(
  args: unknown[],
  settings: KafkaConsumerSettings,
): KafkaConsumerSubscription {
  const topics: string[] = [];
  let fromBeginning = settings.fromBeginning;

  const collect = (value: unknown): void => {
    if (typeof value === 'string') {
      if (value.trim()) {
        topics.push(value.trim());
      }
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        collect(item);
      }
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (typeof value.topic === 'string') {
      collect(value.topic);
    }

    if (Array.isArray(value.topics)) {
      collect(value.topics);
    }

    if (typeof value.fromBeginning === 'boolean') {
      fromBeginning = value.fromBeginning;
    }
  };

  for (const arg of args) {
    if (typeof arg === 'boolean') {
      fromBeginning = arg;
    } else {
      collect(arg);
    }
  }

  const uniqueTopics = [...new Set(topics)];

  return {
    topics: uniqueTopics.length > 0 ? uniqueTopics : [settings.topic],
    fromBeginning,
  };
}

function normalizeRunRequest(
  args: unknown[],
  settings: KafkaConsumerSettings,
): NormalizedRunRequest | undefined {
  const positionalHandlers: unknown[] = [];
  let eachMessage: ((payload: EachMessagePayload) => Promise<void>) | undefined;
  let eachBatch: ((payload: EachBatchPayload) => Promise<void>) | undefined;
  let autoCommit = settings.autoCommit;
  let partitionsConsumedConcurrently = settings.maxConcurrentPartitions;
  let mode: string | undefined;

  for (const arg of args) {
    if (typeof arg === 'function') {
      positionalHandlers.push(arg);
      continue;
    }

    if (!isRecord(arg)) {
      continue;
    }

    if (typeof arg.eachMessage === 'function') {
      eachMessage = arg.eachMessage as (payload: EachMessagePayload) => Promise<void>;
    }
    if (typeof arg.eachBatch === 'function') {
      eachBatch = arg.eachBatch as (payload: EachBatchPayload) => Promise<void>;
    }
    if (typeof arg.onMessage === 'function') {
      eachMessage = arg.onMessage as (payload: EachMessagePayload) => Promise<void>;
    }
    if (typeof arg.onBatch === 'function') {
      eachBatch = arg.onBatch as (payload: EachBatchPayload) => Promise<void>;
    }
    if (typeof arg.messageHandler === 'function') {
      eachMessage = arg.messageHandler as (payload: EachMessagePayload) => Promise<void>;
    }
    if (typeof arg.batchHandler === 'function') {
      eachBatch = arg.batchHandler as (payload: EachBatchPayload) => Promise<void>;
    }
    if (typeof arg.handler === 'function') {
      if (mode === 'batch') {
        eachBatch = arg.handler as (payload: EachBatchPayload) => Promise<void>;
      } else {
        eachMessage = arg.handler as (payload: EachMessagePayload) => Promise<void>;
      }
    }
    if (typeof arg.mode === 'string') {
      mode = arg.mode.toLowerCase();
    }
    if (typeof arg.autoCommit === 'boolean') {
      autoCommit = arg.autoCommit;
    }
    if (
      typeof arg.partitionsConsumedConcurrently === 'number' &&
      Number.isSafeInteger(arg.partitionsConsumedConcurrently) &&
      arg.partitionsConsumedConcurrently > 0
    ) {
      partitionsConsumedConcurrently = arg.partitionsConsumedConcurrently;
    }
  }

  if (positionalHandlers.length > 0) {
    if (mode === 'batch') {
      eachBatch = eachBatch ?? (positionalHandlers[0] as (payload: EachBatchPayload) => Promise<void>);
    } else {
      eachMessage =
        eachMessage ?? (positionalHandlers[0] as (payload: EachMessagePayload) => Promise<void>);
    }
  }

  if (positionalHandlers.length > 1) {
    eachBatch =
      eachBatch ?? (positionalHandlers[1] as (payload: EachBatchPayload) => Promise<void>);
  }

  if (eachBatch) {
    return {
      eachBatch,
      autoCommit,
      partitionsConsumedConcurrently,
    };
  }

  if (eachMessage) {
    return {
      eachMessage,
      autoCommit,
      partitionsConsumedConcurrently,
    };
  }

  return undefined;
}

function normalizePauseTargets(
  args: unknown[],
  defaultTopics: string[],
): NormalizedPauseRequest {
  const topics = defaultTopics.filter((topic) => topic.trim().length > 0);

  if (args.length === 0) {
    return {
      all: true,
      targets: topics.map((topic) => ({ topic, partitions: [] })),
    };
  }

  const targets: KafkaConsumerPauseTarget[] = [];

  if (typeof args[0] === 'string') {
    const topic = args[0].trim();
    if (topic) {
      targets.push({
        topic,
        partitions: sanitizePartitions(args.slice(1)),
      });
    }
    return { all: false, targets };
  }

  const collect = (value: unknown): void => {
    if (typeof value === 'string') {
      if (value.trim()) {
        targets.push({ topic: value.trim(), partitions: [] });
      }
      return;
    }

    if (Array.isArray(value)) {
      const numericPartitions = sanitizePartitions(value);
      if (numericPartitions.length > 0 && numericPartitions.length === value.length) {
        for (const topic of topics) {
          targets.push({ topic, partitions: [...numericPartitions] });
        }
        return;
      }

      for (const item of value) {
        collect(item);
      }
      return;
    }

    if (!isRecord(value)) {
      return;
    }

    if (Array.isArray(value.topicPartitions)) {
      collect(value.topicPartitions);
      return;
    }

    if (Array.isArray(value.topics)) {
      collect(value.topics);
      return;
    }

    if (typeof value.topic !== 'string' || !value.topic.trim()) {
      return;
    }

    let partitions: number[] = [];
    if (Array.isArray(value.partitions)) {
      partitions = sanitizePartitions(value.partitions);
    } else if (typeof value.partition === 'number') {
      partitions = sanitizePartitions([value.partition]);
    }

    targets.push({ topic: value.topic.trim(), partitions });
  };

  for (const arg of args) {
    collect(arg);
  }

  return { all: false, targets };
}

function sanitizePartitions(values: readonly unknown[]): number[] {
  const partitions = values.filter(
    (value): value is number =>
      typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
  );

  return [...new Set(partitions)];
}

function normalizeOffsetArguments(args: unknown[]): KafkaConsumerOffset[] {
  if (args.length >= 2 && typeof args[0] === 'string' && typeof args[1] === 'number') {
    return [createOffsetCommit(args[0], args[1], args[2], args[3])];
  }

  if (args.length >= 3 && typeof args[0] === 'number' && typeof args[2] === 'string') {
    return [createOffsetCommit(args[2], args[0], args[1], args[3])];
  }

  const offsets: KafkaConsumerOffset[] = [];
  for (const arg of args) {
    collectOffsetCommits(arg, offsets, 0);
  }
  return offsets;
}

function collectOffsetCommits(
  value: unknown,
  output: KafkaConsumerOffset[],
  depth: number,
): void {
  if (value === null || value === undefined || depth > 4) {
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectOffsetCommits(item, output, depth + 1);
    }
    return;
  }

  if (!isRecord(value)) {
    return;
  }

  const topic = typeof value.topic === 'string' ? value.topic : undefined;
  const partition =
    typeof value.partition === 'number' && Number.isSafeInteger(value.partition)
      ? value.partition
      : undefined;

  if (topic !== undefined && partition !== undefined) {
    if (value.offset !== undefined && value.offset !== null) {
      output.push(createOffsetCommit(topic, partition, value.offset, value.metadata));
      return;
    }

    if (value.nextOffset !== undefined && value.nextOffset !== null) {
      output.push(createOffsetCommit(topic, partition, value.nextOffset, value.metadata));
      return;
    }

    if (value.lastOffset !== undefined && value.lastOffset !== null) {
      output.push(
        createOffsetCommit(topic, partition, value.lastOffset, value.metadata, true),
      );
      return;
    }

    if (value.lastProcessedOffset !== undefined && value.lastProcessedOffset !== null) {
      output.push(
        createOffsetCommit(topic, partition, value.lastProcessedOffset, value.metadata, true),
      );
      return;
    }
  }

  for (const key of ['offsets', 'batch', 'result', 'position'] as const) {
    if (key in value) {
      collectOffsetCommits(value[key], output, depth + 1);
    }
  }
}

function createOffsetCommit(
  topic: string,
  partition: number,
  rawOffset: unknown,
  metadata?: unknown,
  incrementOffset = false,
): KafkaConsumerOffset {
  const normalizedTopic = topic.trim();

  if (!normalizedTopic) {
    throw createCommitError('El topic del offset no puede estar vacío');
  }

  if (!Number.isSafeInteger(partition) || partition < 0) {
    throw createCommitError('La partición del offset no es válida', undefined, { partition });
  }

  const commit: KafkaConsumerOffset = {
    topic: normalizedTopic,
    partition,
    offset: normalizeOffsetValue(rawOffset, incrementOffset),
  };

  if (typeof metadata === 'string' && metadata.length > 0) {
    commit.metadata = metadata;
  }

  return commit;
}

function normalizeOffsetValue(value: unknown, increment: boolean): string {
  let normalized: string;

  if (typeof value === 'string') {
    normalized = value.trim();
  } else if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    normalized = String(value);
  } else if (typeof value === 'bigint' && value >= 0n) {
    normalized = value.toString();
  } else {
    throw createCommitError('El offset recibido no tiene un formato válido', undefined, {
      offset: value,
    });
  }

  if (!/^\d+$/.test(normalized)) {
    throw createCommitError('El offset recibido no tiene un formato válido', undefined, {
      offset: value,
    });
  }

  return increment ? (BigInt(normalized) + 1n).toString() : normalized;
}

function createCommitError(
  message: string,
  cause?: unknown,
  context: Record<string, unknown> = {},
): OrderEventErrors.OrderEventCommitError {
  return new OrderEventErrors.OrderEventCommitError(message, {
    retryable: true,
    cause,
    context,
  });
}

function normalizeConsumerSettings(settings?: KafkaConsumerSettings): KafkaConsumerSettings {
  const fallback = readConsumerSettingsFromEnvironment();

  if (!settings) {
    return fallback;
  }

  const sasl = normalizeSasl(settings.sasl) ?? fallback.sasl;

  return {
    clientId: nonEmptyString(settings.clientId, fallback.clientId),
    brokers: normalizeBrokers(settings.brokers, fallback.brokers),
    connectionTimeoutMs: positiveInteger(
      settings.connectionTimeoutMs,
      fallback.connectionTimeoutMs,
    ),
    requestTimeoutMs: positiveInteger(settings.requestTimeoutMs, fallback.requestTimeoutMs),
    ssl: typeof settings.ssl === 'boolean' ? settings.ssl : fallback.ssl,
    ...(sasl ? { sasl } : {}),
    groupId: nonEmptyString(settings.groupId, fallback.groupId),
    topic: nonEmptyString(settings.topic, fallback.topic),
    fromBeginning:
      typeof settings.fromBeginning === 'boolean'
        ? settings.fromBeginning
        : fallback.fromBeginning,
    autoCommit:
      typeof settings.autoCommit === 'boolean' ? settings.autoCommit : fallback.autoCommit,
    sessionTimeoutMs: positiveInteger(settings.sessionTimeoutMs, fallback.sessionTimeoutMs),
    heartbeatIntervalMs: positiveInteger(
      settings.heartbeatIntervalMs,
      fallback.heartbeatIntervalMs,
    ),
    rebalanceTimeoutMs: positiveInteger(
      settings.rebalanceTimeoutMs,
      fallback.rebalanceTimeoutMs,
    ),
    maxWaitTimeMs: positiveInteger(settings.maxWaitTimeMs, fallback.maxWaitTimeMs),
    maxBatchSize: positiveInteger(settings.maxBatchSize, fallback.maxBatchSize),
    maxConcurrentPartitions: positiveInteger(
      settings.maxConcurrentPartitions,
      fallback.maxConcurrentPartitions,
    ),
    retry: {
      retries: nonNegativeInteger(settings.retry?.retries, fallback.retry.retries),
      initialRetryTimeMs: positiveInteger(
        settings.retry?.initialRetryTimeMs,
        fallback.retry.initialRetryTimeMs,
      ),
      maxRetryTimeMs: positiveInteger(
        settings.retry?.maxRetryTimeMs,
        fallback.retry.maxRetryTimeMs,
      ),
      factor: positiveNumber(settings.retry?.factor, fallback.retry.factor),
    },
  };
}

function readConsumerSettingsFromEnvironment(): KafkaConsumerSettings {
  const brokers = normalizeBrokers(
    (firstEnvironmentValue(['KAFKA_BROKERS', 'KAFKA_BROKER']) ?? 'localhost:9092').split(','),
    ['localhost:9092'],
  );

  const mechanism = parseSaslMechanism(
    firstEnvironmentValue(['KAFKA_SASL_MECHANISM', 'KAFKA_SASL_MECHANISM_TYPE']),
  );
  const username = firstEnvironmentValue([
    'KAFKA_SASL_USERNAME',
    'KAFKA_USERNAME',
    'KAFKA_USER',
  ]);
  const rawPassword = process.env.KAFKA_SASL_PASSWORD ?? process.env.KAFKA_PASSWORD;
  const password = rawPassword && rawPassword.length > 0 ? rawPassword : undefined;
  const sasl =
    mechanism && username && password ? { mechanism, username, password } : undefined;

  return {
    clientId:
      firstEnvironmentValue(['KAFKA_CLIENT_ID', 'KAFKA_CONSUMER_CLIENT_ID']) ??
      'order-monitoring-consumer',
    brokers,
    connectionTimeoutMs: readIntegerEnvironment(['KAFKA_CONNECTION_TIMEOUT_MS'], 10_000, 1),
    requestTimeoutMs: readIntegerEnvironment(['KAFKA_REQUEST_TIMEOUT_MS'], 30_000, 1),
    ssl: readBooleanEnvironment(['KAFKA_SSL', 'KAFKA_SSL_ENABLED'], false),
    ...(sasl ? { sasl } : {}),
    groupId:
      firstEnvironmentValue(['KAFKA_CONSUMER_GROUP_ID', 'KAFKA_GROUP_ID']) ??
      'order-monitoring-consumer-group',
    topic:
      firstEnvironmentValue(['KAFKA_ORDER_TOPIC', 'KAFKA_TOPIC']) ?? 'order-events',
    fromBeginning: readBooleanEnvironment(['KAFKA_FROM_BEGINNING'], false),
    autoCommit: false,
    sessionTimeoutMs: readIntegerEnvironment(['KAFKA_SESSION_TIMEOUT_MS'], 30_000, 1),
    heartbeatIntervalMs: readIntegerEnvironment(['KAFKA_HEARTBEAT_INTERVAL_MS'], 3_000, 1),
    rebalanceTimeoutMs: readIntegerEnvironment(['KAFKA_REBALANCE_TIMEOUT_MS'], 60_000, 1),
    maxWaitTimeMs: readIntegerEnvironment(['KAFKA_MAX_WAIT_TIME_MS'], 5_000, 1),
    maxBatchSize: readIntegerEnvironment(
      ['KAFKA_MAX_BATCH_SIZE', 'KAFKA_CONSUMER_MAX_BATCH_SIZE'],
      100,
      1,
    ),
    maxConcurrentPartitions: readIntegerEnvironment(
      ['KAFKA_MAX_CONCURRENT_PARTITIONS', 'KAFKA_PARTITIONS_CONSUMED_CONCURRENTLY'],
      3,
      1,
    ),
    retry: {
      retries: readIntegerEnvironment(['KAFKA_CONSUMER_RETRIES', 'KAFKA_RETRIES'], 5, 0),
      initialRetryTimeMs: readIntegerEnvironment(
        ['KAFKA_CONSUMER_RETRY_INITIAL_MS'],
        500,
        1,
      ),
      maxRetryTimeMs: readIntegerEnvironment(['KAFKA_CONSUMER_RETRY_MAX_MS'], 30_000, 1),
      factor: readIntegerEnvironment(['KAFKA_CONSUMER_RETRY_FACTOR'], 2, 1),
    },
  };
}

function normalizeSasl(value?: KafkaSaslSettings): KafkaSaslSettings | undefined {
  if (!value || !isSaslMechanism(value.mechanism)) {
    return undefined;
  }

  const username = typeof value.username === 'string' ? value.username.trim() : '';
  const password = typeof value.password === 'string' ? value.password : '';

  if (!username || !password) {
    return undefined;
  }

  return {
    mechanism: value.mechanism,
    username,
    password,
  };
}

function isSaslMechanism(value: unknown): value is KafkaSaslMechanism {
  return value === 'plain' || value === 'scram-sha-256' || value === 'scram-sha-512';
}

function parseSaslMechanism(value?: string): KafkaSaslMechanism | undefined {
  const normalized = value?.trim().toLowerCase();
  return isSaslMechanism(normalized) ? normalized : undefined;
}

function normalizeBrokers(
  value: readonly string[] | undefined,
  fallback: string[],
): string[] {
  if (!Array.isArray(value)) {
    return [...fallback];
  }

  const brokers = value
    .filter((broker): broker is string => typeof broker === 'string')
    .map((broker) => broker.trim())
    .filter((broker) => broker.length > 0);

  return brokers.length > 0 ? [...new Set(brokers)] : [...fallback];
}

function firstEnvironmentValue(names: readonly string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name];
    if (value !== undefined && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

function readIntegerEnvironment(
  names: readonly string[],
  fallback: number,
  minimum: number,
): number {
  const rawValue = firstEnvironmentValue(names);
  if (rawValue === undefined) {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed >= minimum ? parsed : fallback;
}

function readBooleanEnvironment(names: readonly string[], fallback: boolean): boolean {
  const rawValue = firstEnvironmentValue(names)?.toLowerCase();

  if (rawValue === undefined) {
    return fallback;
  }

  if (['true', '1', 'yes', 'on'].includes(rawValue)) {
    return true;
  }

  if (['false', '0', 'no', 'off'].includes(rawValue)) {
    return false;
  }

  return fallback;
}

function positiveInteger(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? value
    : fallback;
}

function nonNegativeInteger(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : fallback;
}

function positiveNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
}

function nonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function sameTopics(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((topic, index) => topic === right[index]);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'Unknown Kafka consumer error';
}