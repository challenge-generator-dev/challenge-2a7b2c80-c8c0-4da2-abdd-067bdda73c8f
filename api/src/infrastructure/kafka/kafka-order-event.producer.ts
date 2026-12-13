// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Inject, Injectable, Optional } from '@nestjs/common';
import * as orderEventErrors from '../../domain/errors/order-event.errors';
import { KafkaProducerSettings } from '../../domain/models/kafka-settings.models';
import { OrderEvent } from '../../domain/models/order-event.models';
import { OrderEventSink } from '../../domain/ports/order-event-sink.port';
import { KafkaProducerClient } from './kafka-producer.client';

const KAFKA_PRODUCER_SETTINGS_TOKEN = 'KAFKA_PRODUCER_SETTINGS';

interface KafkaProducerMessage {
  key: string;
  value: string;
}

interface KafkaProducerRecord {
  topic: string;
  messages: KafkaProducerMessage[];
}

interface KafkaProducerEnvelope {
  topic: string;
  key: string;
  value: string;
}

interface PublicationErrorOptions {
  topic?: string;
  eventId?: string;
  orderId?: string;
  cause?: unknown;
}

type PublicationErrorConstructor = {
  new (message: string, options: PublicationErrorOptions): Error;
  readonly prototype: Error;
};

type ClientMethod = (this: unknown, ...args: unknown[]) => unknown;

const errorExports = orderEventErrors as unknown as Record<string, unknown>;
const fallbackPublicationError =
  orderEventErrors.OrderEventPublishError ??
  orderEventErrors.OrderEventPublicationError;

const PublicationError = (
  typeof errorExports.EventPublicationError === 'function'
    ? errorExports.EventPublicationError
    : fallbackPublicationError
) as PublicationErrorConstructor;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function nonEmpty(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

/**
 * Adaptador de salida que traduce un evento de dominio al contrato del
 * productor Kafka. La publicación no se considera confirmada hasta que el
 * cliente resuelve el envío, es decir, hasta recibir el ack del broker.
 */
@Injectable()
export class KafkaOrderEventProducer implements OrderEventSink {
  constructor(
    @Inject(KafkaProducerClient)
    private readonly producerClient: KafkaProducerClient,
    @Optional()
    @Inject(KAFKA_PRODUCER_SETTINGS_TOKEN)
    private readonly producerSettings?: KafkaProducerSettings,
  ) {}

  async publish(event: OrderEvent): Promise<void> {
    throw new Error('TODO(reto): publish');
  }

  private serialize(event: OrderEvent): string {
    throw new Error('TODO(reto): serialize');
  }

  private async sendToBroker(
    topic: string,
    orderId: string,
    value: string,
  ): Promise<void> {
    throw new Error('TODO(reto): sendToBroker');
  }

  private async invokeClientMethod(
    methodName: string,
    method: ClientMethod,
    scope: unknown,
    record: KafkaProducerRecord,
  ): Promise<void> {
    const ownParameters = this.readParameterNames(method);
    const contractParameters =
      ownParameters.length === 0
        ? this.readContractParameterNames(methodName)
        : [];
    const parameters =
      ownParameters.length > 0 ? ownParameters : contractParameters;
    const implementation = this.resolveMethodImplementation(method);
    const arity =
      parameters.length > 0 ? parameters.length : implementation.length;

    const message = record.messages[0];
    const envelope: KafkaProducerEnvelope = {
      topic: record.topic,
      key: message.key,
      value: message.value,
    };

    const hasKey = parameters.some((name) =>
      name.toLowerCase().includes('key'),
    );
    const hasValue = parameters.some((name) => {
      throw new Error('TODO(reto): some');
    });
    const hasMessages = parameters.some((name) => {
      throw new Error('TODO(reto): some');
    });
    const hasMessage = parameters.some(
      (name) => name.toLowerCase() === 'message',
    );
    const hasRecord = parameters.some((name) => {
      throw new Error('TODO(reto): some');
    });

    let invocation: unknown;

    if (methodName === 'send' || methodName === 'sendBatch') {
      if (hasRecord) {
        invocation = method.call(scope, record);
      } else if (arity >= 2 && hasKey && hasValue) {
        invocation = method.call(
          scope,
          record.topic,
          message.key,
          message.value,
        );
      } else if (arity >= 2 && hasMessages) {
        invocation = method.call(scope, record.topic, record.messages);
      } else if (arity >= 2 && hasMessage) {
        invocation = method.call(scope, record.topic, message);
      } else if (arity >= 2 && hasValue) {
        invocation = method.call(scope, record.topic, message.value);
      } else if (arity >= 3) {
        invocation = method.call(
          scope,
          record.topic,
          message.key,
          message.value,
        );
      } else if (arity === 2) {
        invocation = method.call(scope, record.topic, record.messages);
      } else if (arity === 1 && hasMessage) {
        invocation = method.call(scope, envelope);
      } else {
        invocation = method.call(scope, record);
      }
    } else if (methodName === 'sendMessages') {
      invocation =
        arity >= 2
          ? method.call(scope, record.topic, record.messages)
          : method.call(scope, record);
    } else if (methodName === 'publish' || methodName === 'produce') {
      if (hasRecord) {
        invocation = method.call(scope, record);
      } else if (arity >= 2 && hasKey && hasValue) {
        invocation = method.call(
          scope,
          record.topic,
          message.key,
          message.value,
        );
      } else if (arity >= 2 && hasMessages) {
        invocation = method.call(scope, record.topic, record.messages);
      } else if (arity >= 2 && hasMessage) {
        invocation = method.call(scope, record.topic, message);
      } else if (arity >= 2 && hasValue) {
        invocation = method.call(scope, record.topic, message.value);
      } else if (arity >= 3) {
        invocation = method.call(
          scope,
          record.topic,
          message.key,
          message.value,
        );
      } else if (arity === 2) {
        invocation = method.call(scope, record.topic, message);
      } else if (arity === 1 && hasMessage) {
        invocation = method.call(scope, envelope);
      } else {
        invocation = method.call(scope, record);
      }
    } else if (arity >= 3 || (arity >= 2 && hasKey && hasValue)) {
      invocation = method.call(
        scope,
        record.topic,
        message.key,
        message.value,
      );
    } else if (arity >= 2 && hasMessages) {
      invocation = method.call(scope, record.topic, record.messages);
    } else if (arity >= 2) {
      invocation = method.call(scope, record.topic, message);
    } else if (arity === 1 && hasMessage) {
      invocation = method.call(scope, envelope);
    } else {
      invocation = method.call(scope, record);
    }

    await invocation;
  }

  private resolveTopic(): string {
    throw new Error('TODO(reto): resolveTopic');
  }

  private findConfiguredTopic(): string | undefined {
    throw new Error('TODO(reto): findConfiguredTopic');
  }

  private safeFindConfiguredTopic(): string | undefined {
    throw new Error('TODO(reto): safeFindConfiguredTopic');
  }

  private resolveProducerSettings(): KafkaProducerSettings | undefined {
    throw new Error('TODO(reto): resolveProducerSettings');
  }

  private extractProducerSettings(
    source: unknown,
  ): KafkaProducerSettings | undefined {
    throw new Error('TODO(reto): extractProducerSettings');
  }

  private requireOrderId(event: OrderEvent): string {
    throw new Error('TODO(reto): requireOrderId');
  }

  private tryReadOrderId(event: unknown): string | undefined {
    throw new Error('TODO(reto): tryReadOrderId');
  }

  private readStringProperty(
    source: unknown,
    property: string,
  ): string | undefined {
    throw new Error('TODO(reto): readStringProperty');
  }

  private createPublicationError(
    message: string,
    event: unknown,
    cause: unknown,
    topic?: string,
  ): Error {
    throw new Error('TODO(reto): createPublicationError');
  }

  private ensureOriginalCause(error: Error, cause: unknown): void {
    throw new Error('TODO(reto): ensureOriginalCause');
  }

  private isPublicationError(error: unknown): error is Error {
    throw new Error('TODO(reto): isPublicationError');
  }

  private readContractParameterNames(methodName: string): string[] {
    throw new Error('TODO(reto): readContractParameterNames');
  }

  private readParameterNames(method: ClientMethod): string[] {
    throw new Error('TODO(reto): readParameterNames');
  }

  private resolveMethodImplementation(method: ClientMethod): ClientMethod {
    throw new Error('TODO(reto): resolveMethodImplementation');
  }
}