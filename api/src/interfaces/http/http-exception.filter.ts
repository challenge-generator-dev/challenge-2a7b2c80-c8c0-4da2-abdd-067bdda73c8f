import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  MalformedOrderEventError,
  OrderEventCommitError,
  OrderEventConsumerConnectionError,
  OrderEventError,
  OrderEventProcessingCapacityError,
  OrderEventPublicationError,
} from '../../domain/errors/order-event.errors';

interface NormalizedHttpError {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

export interface HttpErrorResponseBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
  timestamp: string;
  path: string;
}

/**
 * Última barrera HTTP del servicio.
 *
 * Convierte excepciones de validación, errores del dominio y fallos no
 * controlados en una respuesta uniforme. Los detalles internos, stacks y
 * contextos de infraestructura se registran en el servidor, nunca en el
 * cuerpo que recibe el cliente.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    if (response.headersSent) {
      return;
    }

    const normalized = this.normalize(exception);
    const path = this.resolvePath(request);
    const body: HttpErrorResponseBody = {
      statusCode: normalized.statusCode,
      code: normalized.code,
      message: normalized.message,
      timestamp: new Date().toISOString(),
      path,
    };

    if (normalized.details !== undefined) {
      body.details = normalized.details;
    }

    this.logException(exception, normalized, request.method, path);
    response.status(normalized.statusCode).json(body);
  }

  private normalize(exception: unknown): NormalizedHttpError {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }
    if (exception instanceof OrderEventError) {
      return this.fromOrderEventError(exception);
    }
    if (this.isMalformedJsonBody(exception)) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'INVALID_JSON_BODY',
        message: 'El cuerpo de la solicitud no contiene un JSON válido',
      };
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Ocurrió un error interno. Intenta nuevamente más tarde',
    };
  }

  private fromHttpException(exception: HttpException): NormalizedHttpError {
    const statusCode = exception.getStatus();
    const fallbackCode = this.codeForStatus(statusCode);

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      return {
        statusCode,
        code: fallbackCode,
        message: this.publicServerErrorMessage(statusCode),
      };
    }

    const exceptionResponse = exception.getResponse();
    if (typeof exceptionResponse === 'string') {
      return {
        statusCode,
        code: fallbackCode,
        message: this.safeMessage(exceptionResponse, exception.message),
      };
    }

    if (this.isRecord(exceptionResponse)) {
      const rawMessage = exceptionResponse.message;
      const violations = this.extractViolations(rawMessage);
      const code = this.extractCode(exceptionResponse) ??
        (statusCode === HttpStatus.BAD_REQUEST && violations.length > 0
          ? 'VALIDATION_ERROR'
          : fallbackCode);
      const message = violations.length > 0
        ? 'La solicitud contiene datos inválidos'
        : this.safeMessage(rawMessage, exception.message);
      const details = violations.length > 0
        ? { violations }
        : this.extractDetails(exceptionResponse.details ?? exceptionResponse.errors);

      return { statusCode, code, message, details };
    }

    return {
      statusCode,
      code: fallbackCode,
      message: this.safeMessage(exception.message, 'La solicitud no pudo procesarse'),
    };
  }

  private fromOrderEventError(error: OrderEventError): NormalizedHttpError {
    const statusCode = this.statusForDomainError(error);
    const normalized: NormalizedHttpError = {
      statusCode,
      code: error.code || 'ORDER_EVENT_ERROR',
      message: this.safeMessage(error.message, 'No fue posible procesar el evento'),
    };

    if (error.retryable) {
      normalized.details = { retryable: true };
    }
    return normalized;
  }

  private statusForDomainError(error: OrderEventError): number {
    if (error instanceof MalformedOrderEventError) {
      return HttpStatus.BAD_REQUEST;
    }
    if (error instanceof OrderEventProcessingCapacityError) {
      return HttpStatus.TOO_MANY_REQUESTS;
    }
    if (
      error instanceof OrderEventPublicationError ||
      error instanceof OrderEventConsumerConnectionError
    ) {
      return HttpStatus.SERVICE_UNAVAILABLE;
    }
    if (error instanceof OrderEventCommitError) {
      return HttpStatus.INTERNAL_SERVER_ERROR;
    }
    return error.retryable
      ? HttpStatus.SERVICE_UNAVAILABLE
      : HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private extractViolations(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .slice(0, 25);
  }

  private extractCode(source: Record<string, unknown>): string | undefined {
    const code = source.code ?? source.errorCode;
    return typeof code === 'string' && /^[A-Z0-9_.-]+$/i.test(code)
      ? code
      : undefined;
  }

  private extractDetails(source: unknown): unknown {
    if (source === undefined || source === null) {
      return undefined;
    }
    if (typeof source === 'string' || typeof source === 'number' || typeof source === 'boolean') {
      return source;
    }
    if (Array.isArray(source)) {
      return source.slice(0, 25).map((item) => this.safeDetail(item));
    }
    if (this.isRecord(source)) {
      return source;
    }
    return undefined;
  }

  private safeDetail(value: unknown): unknown {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      return value;
    }
    return this.safeStringify(value);
  }

  private codeForStatus(statusCode: number): string {
    const codes: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
      [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
      [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
      [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
      [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
      [HttpStatus.CONFLICT]: 'CONFLICT',
      [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_MEDIA_TYPE',
      [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
      [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
      [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_ERROR',
      [HttpStatus.BAD_GATEWAY]: 'BAD_GATEWAY',
      [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
      [HttpStatus.GATEWAY_TIMEOUT]: 'GATEWAY_TIMEOUT',
    };
    return codes[statusCode] ?? (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  }

  private publicServerErrorMessage(statusCode: number): string {
    if (
      statusCode === HttpStatus.SERVICE_UNAVAILABLE ||
      statusCode === HttpStatus.GATEWAY_TIMEOUT
    ) {
      return 'El servicio no está disponible temporalmente. Intenta nuevamente';
    }
    return 'Ocurrió un error interno. Intenta nuevamente más tarde';
  }

  private isMalformedJsonBody(exception: unknown): boolean {
    if (!(exception instanceof SyntaxError)) {
      return false;
    }
    const status = (exception as SyntaxError & { status?: unknown }).status;
    return status === HttpStatus.BAD_REQUEST;
  }

  private logException(
    exception: unknown,
    normalized: NormalizedHttpError,
    method: string,
    path: string,
  ): void {
    const summary = `${method} ${path} -> ${normalized.statusCode} ${normalized.code}`;
    if (normalized.statusCode >= 500) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(`${summary}: ${this.describe(exception)}`, stack);
      return;
    }
    this.logger.warn(`${summary}: ${normalized.message}`);
  }

  private resolvePath(request: Request): string {
    const path = request.originalUrl || request.url;
    return typeof path === 'string' && path.length > 0 ? path : '/';
  }

  private safeMessage(value: unknown, fallback: string): string {
    if (typeof value !== 'string') {
      return fallback;
    }
    const normalized = value.replace(/\s+/g, ' ').trim();
    return normalized.length > 0 ? normalized.slice(0, 300) : fallback;
  }

  private describe(exception: unknown): string {
    if (exception instanceof Error) {
      return `${exception.name}: ${exception.message}`;
    }
    return this.safeStringify(exception);
  }

  private safeStringify(value: unknown): string {
    try {
      const serialized = JSON.stringify(value);
      return serialized === undefined ? String(value) : serialized;
    } catch {
      return String(value);
    }
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}

export default HttpExceptionFilter;