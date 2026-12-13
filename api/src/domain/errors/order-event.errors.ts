export type OrderEventErrorContext = Readonly<Record<string, unknown>>;

export interface OrderEventErrorOptions {
  retryable?: boolean;
  context?: OrderEventErrorContext;
  cause?: unknown;
}

/**
 * Error base serializable: la capa HTTP puede informar el codigo sin filtrar
 * stack traces ni detalles internos de Kafka.
 */
export class OrderEventError extends Error {
  public readonly code: string;
  public readonly retryable: boolean;
  public readonly context: OrderEventErrorContext;
  public readonly occurredAt: string;
  public readonly cause?: unknown;

  constructor(
    code: string,
    message: string,
    options: OrderEventErrorOptions = {},
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);

    this.name = new.target.name;
    this.code = code;
    this.retryable = options.retryable ?? false;
    this.context = options.context ?? {};
    this.occurredAt = new Date().toISOString();
    this.cause = options.cause;
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      retryable: this.retryable,
      context: this.context,
      occurredAt: this.occurredAt,
    };
  }
}

export interface OrderEventPublicationErrorOptions
  extends OrderEventErrorOptions {
  topic?: string;
  eventId?: string;
  orderId?: string;
}

export class OrderEventPublicationError extends OrderEventError {
  public readonly topic?: string;
  public readonly eventId?: string;
  public readonly orderId?: string;

  constructor(
    message = 'No fue posible publicar el evento de la orden',
    options: OrderEventPublicationErrorOptions = {},
  ) {
    super('ORDER_EVENT_PUBLICATION_FAILED', message, {
      ...options,
      retryable: options.retryable ?? true,
      context: {
        ...options.context,
        ...(options.topic ? { topic: options.topic } : {}),
        ...(options.eventId ? { eventId: options.eventId } : {}),
        ...(options.orderId ? { orderId: options.orderId } : {}),
      },
    });

    this.topic = options.topic;
    this.eventId = options.eventId;
    this.orderId = options.orderId;
  }
}

export class OrderEventPublishError extends OrderEventPublicationError {}

export interface OrderEventConsumerConnectionErrorOptions
  extends OrderEventErrorOptions {
  groupId?: string;
  brokers?: readonly string[];
  attempts?: number;
}

export class OrderEventConsumerConnectionError extends OrderEventError {
  public readonly groupId?: string;
  public readonly brokers: readonly string[];
  public readonly attempts?: number;

  constructor(
    message = 'No fue posible conectar el consumidor de eventos',
    options: OrderEventConsumerConnectionErrorOptions = {},
  ) {
    super('ORDER_EVENT_CONSUMER_CONNECTION_FAILED', message, {
      ...options,
      retryable: options.retryable ?? true,
      context: {
        ...options.context,
        ...(options.groupId ? { groupId: options.groupId } : {}),
        ...(options.brokers ? { brokers: options.brokers } : {}),
        ...(options.attempts !== undefined
          ? { attempts: options.attempts }
          : {}),
      },
    });

    this.groupId = options.groupId;
    this.brokers = options.brokers ?? [];
    this.attempts = options.attempts;
  }
}

export interface OrderEventProcessingCapacityErrorOptions
  extends OrderEventErrorOptions {
  limit?: number;
  observed?: number;
  partition?: number;
}

export class OrderEventProcessingCapacityError extends OrderEventError {
  public readonly limit?: number;
  public readonly observed?: number;
  public readonly partition?: number;

  constructor(
    message = 'Se supero la capacidad de procesamiento del lote',
    options: OrderEventProcessingCapacityErrorOptions = {},
  ) {
    super('ORDER_EVENT_PROCESSING_CAPACITY_EXCEEDED', message, {
      ...options,
      retryable: options.retryable ?? false,
      context: {
        ...options.context,
        ...(options.limit !== undefined ? { limit: options.limit } : {}),
        ...(options.observed !== undefined
          ? { observed: options.observed }
          : {}),
        ...(options.partition !== undefined
          ? { partition: options.partition }
          : {}),
      },
    });

    this.limit = options.limit;
    this.observed = options.observed;
    this.partition = options.partition;
  }
}

export interface MalformedOrderEventErrorOptions
  extends OrderEventErrorOptions {
  topic?: string;
  partition?: number;
  offset?: string;
}

export class MalformedOrderEventError extends OrderEventError {
  public readonly topic?: string;
  public readonly partition?: number;
  public readonly offset?: string;

  constructor(
    message = 'El evento de la orden no cumple el contrato esperado',
    options: MalformedOrderEventErrorOptions = {},
  ) {
    super('ORDER_EVENT_MALFORMED', message, {
      ...options,
      retryable: false,
      context: {
        ...options.context,
        ...(options.topic ? { topic: options.topic } : {}),
        ...(options.partition !== undefined
          ? { partition: options.partition }
          : {}),
        ...(options.offset ? { offset: options.offset } : {}),
      },
    });

    this.topic = options.topic;
    this.partition = options.partition;
    this.offset = options.offset;
  }
}

export interface OrderEventCommitErrorOptions extends OrderEventErrorOptions {
  groupId?: string;
  topic?: string;
  partition?: number;
  offset?: string;
}

export class OrderEventCommitError extends OrderEventError {
  constructor(
    message = 'No fue posible confirmar el offset procesado',
    options: OrderEventCommitErrorOptions = {},
  ) {
    super('ORDER_EVENT_COMMIT_FAILED', message, {
      ...options,
      retryable: options.retryable ?? true,
      context: {
        ...options.context,
        ...(options.groupId ? { groupId: options.groupId } : {}),
        ...(options.topic ? { topic: options.topic } : {}),
        ...(options.partition !== undefined
          ? { partition: options.partition }
          : {}),
        ...(options.offset ? { offset: options.offset } : {}),
      },
    });
  }
}

export function isRetryableOrderEventError(error: unknown): boolean {
  return error instanceof OrderEventError && error.retryable;
}

export function toOrderEventError(
  error: unknown,
  fallbackMessage = 'Ocurrio un error inesperado al procesar eventos',
): OrderEventError {
  if (error instanceof OrderEventError) {
    return error;
  }

  if (error instanceof Error) {
    return new OrderEventError('ORDER_EVENT_UNEXPECTED_ERROR', error.message, {
      cause: error,
    });
  }

  return new OrderEventError('ORDER_EVENT_UNEXPECTED_ERROR', fallbackMessage, {
    context: { received: error },
  });
}

export {
  OrderEventPublicationError as KafkaPublishError,
  OrderEventPublicationError as KafkaProducerError,
  OrderEventConsumerConnectionError as KafkaConnectionError,
  OrderEventConsumerConnectionError as KafkaConsumerConnectionError,
  OrderEventProcessingCapacityError as ProcessingCapacityError,
};