// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Inject, Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { OrderEventError } from '../domain/errors/order-event.errors';
import {
  ORDER_EVENT_TYPES,
  ORDER_STATUSES,
} from '../domain/models/order-event.models';
import type {
  OrderEventEnvelope,
  CreateOrderCommand,
  UpdateOrderStatusCommand,
  CancelOrderCommand,
} from '../domain/models/order-event.models';
import { ORDER_EVENT_SINK_PORT } from '../domain/ports/order-event-sink.port';
import type { OrderEventSink } from '../domain/ports/order-event-sink.port';

export type OrderEventPublisherClock = () => Date | string | number;

export interface OrderEventPublisherOptions {
  now?: OrderEventPublisherClock;
  clock?: OrderEventPublisherClock;
  nowProvider?: OrderEventPublisherClock;
  eventIdFactory?: () => string;
  idGenerator?: () => string;
  idFactory?: () => string;
  generateEventId?: () => string;
}

type PublishableCommand = CreateOrderCommand | UpdateOrderStatusCommand | CancelOrderCommand;

/**
 * Caso de uso de publicacion. Valida el comando antes de construir el evento y
 * deja que el puerto de salida decida como entregarlo a la infraestructura.
 */
@Injectable()
export class OrderEventPublisher {
  private readonly now: OrderEventPublisherClock;
  private readonly nextEventId: () => string;

  constructor(
    @Inject(ORDER_EVENT_SINK_PORT)
    private readonly orderEventSink: OrderEventSink,
    @Optional()
    options: OrderEventPublisherOptions | OrderEventPublisherClock = {},
    @Optional() eventIdFactory?: () => string,
  ) {
    const normalizedOptions: OrderEventPublisherOptions =
      typeof options === 'function' ? { clock: options } : (options ?? {});

    this.now =
      normalizedOptions.now ??
      normalizedOptions.clock ??
      normalizedOptions.nowProvider ??
      (() => new Date());

    this.nextEventId =
      eventIdFactory ??
      normalizedOptions.eventIdFactory ??
      normalizedOptions.idGenerator ??
      normalizedOptions.idFactory ??
      normalizedOptions.generateEventId ??
      (() => randomUUID());
  }

  async publish(command: PublishableCommand): Promise<void> {
    throw new Error('TODO(reto): publish');
  }

  private currentIsoTimestamp(): string {
    throw new Error('TODO(reto): currentIsoTimestamp');
  }

  private generateEventId(): string {
    throw new Error('TODO(reto): generateEventId');
  }
}

export default OrderEventPublisher;