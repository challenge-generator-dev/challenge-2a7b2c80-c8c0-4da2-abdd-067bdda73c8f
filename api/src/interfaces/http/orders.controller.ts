// TODO(reto): archivo stubbeado; implementa los cuerpos.
import {
  BadRequestException,
  Body,
  Controller,
  HttpException,
  Optional,
  Param,
  Patch,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';

import { OrderEventPublisher } from '../../application/order-event-publisher';
import {
  OrderState,
  PublishOrderEventCommand,
} from '../../domain/models/order-event.models';
import {
  CreateOrderRequest,
  UpdateOrderStatusRequest,
} from './dto/order-http.dto';

/** Cuerpo minimo para cancelar una orden; la version evita cancelaciones obsoletas. */
export interface CancelOrderHttpRequest {
  version: number;
  occurredAt?: string;
  reason?: string;
}

type UnknownRecord = Record<string, unknown>;

const CREATED_STATUS = 'CREATED';
const CANCELLED_STATUS = 'CANCELLED';
const DEFAULT_CURRENCY = 'USD';

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function readVersion(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
  }
  return undefined;
}

function readAmount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  }
  return undefined;
}

function normalizeIsoTimestamp(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  const text = readString(value);
  if (!text) {
    return undefined;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * Adaptador de entrada HTTP. Traduce cada operacion al comando de aplicacion
 * que publica el evento; no conoce Kafka ni la proyeccion.
 */
@Controller('orders')
export class OrdersController {
  constructor(
    @Optional()
    private readonly orderEventPublisher?: OrderEventPublisher,
  ) {}

  @Post()
  async createOrder(@Body() body: CreateOrderRequest): Promise<OrderState> {
    const input = this.asRecord(body);
    const customerName = this.requireText(
      input.customerName,
      'customerName',
      'Customer name is required',
    );
    const totalAmount = this.requireAmount(input.totalAmount);
    const currency = (
      readString(input.currency) ?? DEFAULT_CURRENCY
    ).toUpperCase();
    const occurredAt =
      this.readOccurredAt(input.occurredAt) ?? new Date().toISOString();
    const orderId = randomUUID();
    const version = 1;
    const status = CREATED_STATUS;

    await this.publish(
      this.buildPublishCommand({
        eventType: 'OrderCreated',
        orderId,
        status,
        version,
        occurredAt,
        customerName,
        totalAmount,
        currency,
      }),
    );

    return {
      orderId,
      status,
      version,
      updatedAt: occurredAt,
      customerName,
      totalAmount,
      currency,
    };
  }

  @Patch(':orderId/status')
  async updateOrderStatus(
    @Param('orderId') orderId: string,
    @Body() body: UpdateOrderStatusRequest,
  ): Promise<OrderState> {
    const normalizedOrderId = this.requireOrderId(orderId);
    const input = this.asRecord(body);
    const status = this.requireText(
      input.status,
      'status',
      'Order status is required',
    ).toUpperCase();
    const version = this.requireVersion(input.version);
    const occurredAt =
      this.readOccurredAt(input.occurredAt) ?? new Date().toISOString();
    const reason = readString(input.reason);

    await this.publish(
      this.buildPublishCommand({
        eventType: /CANCEL/.test(status)
          ? 'OrderCancelled'
          : 'OrderUpdated',
        orderId: normalizedOrderId,
        status,
        version,
        occurredAt,
        reason,
      }),
    );

    return {
      orderId: normalizedOrderId,
      status,
      version,
      updatedAt: occurredAt,
    };
  }

  @Post(':orderId/cancel')
  async cancelOrder(
    @Param('orderId') orderId: string,
    @Body() body: CancelOrderHttpRequest,
  ): Promise<OrderState> {
    const normalizedOrderId = this.requireOrderId(orderId);
    const input = this.asRecord(body);
    const version = this.requireVersion(input.version);
    const occurredAt =
      this.readOccurredAt(input.occurredAt) ?? new Date().toISOString();
    const reason = readString(input.reason);

    await this.publish(
      this.buildPublishCommand({
        eventType: 'OrderCancelled',
        orderId: normalizedOrderId,
        status: CANCELLED_STATUS,
        version,
        occurredAt,
        reason,
      }),
    );

    return {
      orderId: normalizedOrderId,
      status: CANCELLED_STATUS,
      version,
      updatedAt: occurredAt,
    };
  }

  /**
   * El comando se entrega como una estructura amplia: la aplicacion extrae
   * los campos que necesita y normaliza el evento. Asi el controlador no
   * queda acoplado a la forma interna del envelope publicado en Kafka.
   */
  private buildPublishCommand(input: {
    eventType: string;
    orderId: string;
    status: string;
    version: number;
    occurredAt: string;
    customerName?: string;
    totalAmount?: number;
    currency?: string;
    reason?: string;
  }): PublishOrderEventCommand {
    const payload: UnknownRecord = {
      orderId: input.orderId,
      status: input.status,
      version: input.version,
      occurredAt: input.occurredAt,
    };

    if (input.customerName !== undefined) {
      payload.customerName = input.customerName;
    }
    if (input.totalAmount !== undefined) {
      payload.totalAmount = input.totalAmount;
    }
    if (input.currency !== undefined) {
      payload.currency = input.currency;
    }
    if (input.reason !== undefined) {
      payload.reason = input.reason;
      payload.cancellationReason = input.reason;
    }

    const command: UnknownRecord = {
      eventId: randomUUID(),
      eventType: input.eventType,
      type: input.eventType,
      orderId: input.orderId,
      status: input.status,
      version: input.version,
      occurredAt: input.occurredAt,
      payload,
      data: payload,
    };

    if (input.customerName !== undefined) {
      command.customerName = input.customerName;
    }
    if (input.totalAmount !== undefined) {
      command.totalAmount = input.totalAmount;
    }
    if (input.currency !== undefined) {
      command.currency = input.currency;
    }
    if (input.reason !== undefined) {
      command.reason = input.reason;
    }

    return command as unknown as PublishOrderEventCommand;
  }

  private async publish(command: PublishOrderEventCommand): Promise<void> {
    throw new Error('TODO(reto): publish');
  }

  private translatePublishError(error: unknown): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    const code =
      isRecord(error) && typeof error.code === 'string' ? error.code : '';
    const message =
      error instanceof Error ? error.message : 'Unable to publish the event';

    if (/INVALID|VALIDATION|MALFORMED|REQUIRED/i.test(code)) {
      return new BadRequestException(message);
    }

    const retryable =
      isRecord(error) && typeof error.retryable === 'boolean'
        ? error.retryable
        : true;

    if (retryable) {
      return new ServiceUnavailableException(
        'The event could not be published; retry later',
      );
    }

    return new BadRequestException(message);
  }

  private asRecord(body: unknown): UnknownRecord {
    if (!isRecord(body)) {
      throw new BadRequestException('A JSON request body is required');
    }
    return body;
  }

  private requireText(
    value: unknown,
    field: string,
    message: string,
  ): string {
    const text = readString(value);
    if (!text) {
      throw new BadRequestException(`${message}: ${field}`);
    }
    return text;
  }

  private requireOrderId(orderId: string): string {
    const normalized = readString(orderId);
    if (!normalized) {
      throw new BadRequestException('orderId is required');
    }
    return normalized;
  }

  private requireAmount(value: unknown): number {
    const amount = readAmount(value);
    if (amount === undefined) {
      throw new BadRequestException(
        'totalAmount must be a finite non-negative number',
      );
    }
    return amount;
  }

  private requireVersion(value: unknown): number {
    const version = readVersion(value);
    if (version === undefined) {
      throw new BadRequestException(
        'version must be a non-negative integer',
      );
    }
    return version;
  }

  private readOccurredAt(value: unknown): string | undefined {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const normalized = normalizeIsoTimestamp(value);
    if (!normalized) {
      throw new BadRequestException(
        'occurredAt must be a valid ISO-8601 date',
      );
    }
    return normalized;
  }
}