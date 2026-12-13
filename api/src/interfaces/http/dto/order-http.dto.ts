import { Transform, Type } from 'class-transformer';
import type { TransformFnParams } from 'class-transformer';
import {
  IsISO8601,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

import type {
  CreateOrderCommand,
  CreateOrderRequest,
  UpdateOrderStatusCommand,
  UpdateOrderStatusRequest,
} from '../../../domain/models/order-event.models';

export type { CreateOrderRequest, UpdateOrderStatusRequest };

const ORDER_ID_MAX_LENGTH = 80;
const CUSTOMER_NAME_MAX_LENGTH = 120;
const REASON_MAX_LENGTH = 280;

function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeCurrency({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

function requireOrderId(orderId: string): string {
  const normalized = typeof orderId === 'string' ? orderId.trim() : '';

  if (!normalized) {
    throw new TypeError('orderId es obligatorio para construir el comando');
  }

  return normalized;
}

/**
 * Cuerpo HTTP para crear una orden. La validacion ocurre en el borde de la
 * aplicacion; el dominio recibe despues un comando ya normalizado.
 */
export class CreateOrderDto {
  @Transform(trimString)
  @IsString({ message: 'customerName debe ser un texto' })
  @IsNotEmpty({ message: 'customerName es obligatorio' })
  @MaxLength(CUSTOMER_NAME_MAX_LENGTH)
  customerName: string;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'totalAmount debe ser un numero con maximo dos decimales' },
  )
  @IsPositive({ message: 'totalAmount debe ser mayor que cero' })
  totalAmount: number;

  @Transform(normalizeCurrency)
  @IsString({ message: 'currency debe ser un texto' })
  @Length(3, 3, { message: 'currency debe ser un codigo ISO de tres letras' })
  @Matches(/^[A-Z]{3}$/, { message: 'currency debe usar letras mayusculas' })
  currency: string;

  @IsOptional()
  @IsISO8601(
    { strict: true, strictSeparator: true },
    { message: 'occurredAt debe ser una fecha ISO-8601 valida' },
  )
  occurredAt?: string;

  toCommand(orderId: string): CreateOrderCommand {
    return {
      orderId: requireOrderId(orderId),
      customerName: this.customerName,
      totalAmount: this.totalAmount,
      currency: this.currency,
      occurredAt: this.occurredAt,
    };
  }
}

/**
 * Cuerpo HTTP para cambiar el estado de una orden. La version viaja desde el
 * cliente para sostener control de concurrencia optimista sobre la proyeccion.
 */
export class UpdateOrderStatusDto {
  @Transform(trimString)
  @IsString({ message: 'status debe ser un texto' })
  @IsNotEmpty({ message: 'status es obligatorio' })
  @MaxLength(40)
  @Matches(/^[A-Za-z][A-Za-z0-9_-]*$/, {
    message: 'status solo puede contener letras, numeros, guion o guion bajo',
  })
  status: string;

  @Type(() => Number)
  @IsInt({ message: 'version debe ser un numero entero' })
  @Min(0, { message: 'version no puede ser negativa' })
  version: number;

  @IsOptional()
  @IsISO8601(
    { strict: true, strictSeparator: true },
    { message: 'occurredAt debe ser una fecha ISO-8601 valida' },
  )
  occurredAt?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString({ message: 'reason debe ser un texto' })
  @MaxLength(REASON_MAX_LENGTH)
  reason?: string;

  toCommand(orderId: string): UpdateOrderStatusCommand {
    return {
      orderId: requireOrderId(orderId),
      status: this.status,
      version: this.version,
      occurredAt: this.occurredAt,
      reason: this.reason,
    };
  }
}

/**
 * Parametro de ruta compartido por las operaciones sobre una orden puntual.
 */
export class OrderIdParamDto {
  @IsString({ message: 'orderId debe ser un texto' })
  @IsNotEmpty({ message: 'orderId es obligatorio' })
  @MaxLength(ORDER_ID_MAX_LENGTH)
  orderId: string;
}

export {
  CreateOrderDto as CreateOrderRequestDto,
  UpdateOrderStatusDto as UpdateOrderStatusRequestDto,
};