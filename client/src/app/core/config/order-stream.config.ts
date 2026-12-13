import { InjectionToken } from '@angular/core';
import type { Provider } from '@angular/core';

/**
 * Configuración del canal de órdenes. No contiene secretos: la única opción de
 * credenciales es withCredentials, que delega la autenticación en cookies del
 * navegador. Las API keys o tokens privados nunca deben vivir en el bundle.
 */

export const ORDER_STREAM_API_BASE_URL = 'http://localhost:3000/api';
export const ORDER_STREAM_ORDERS_PATH = '/orders';
export const ORDER_STREAM_EVENTS_PATH = '/orders/stream';

export interface OrderStreamCredentials {
  readonly withCredentials: boolean;
}

export interface OrderStreamReconnectPolicy {
  /** Cantidad máxima de reintentos; 0 deshabilita la reconexión automática. */
  readonly maxAttempts: number;
  readonly initialDelayMs: number;
  readonly maxDelayMs: number;
  readonly backoffFactor: number;
  /** Fracción del delay aplicada como jitter para evitar reconexiones sincronizadas. */
  readonly jitterRatio: number;
}

export interface OrderStreamConfig {
  readonly apiBaseUrl: string;
  readonly ordersPath: string;
  readonly streamPath: string;
  readonly streamUrl: string;
  readonly credentials: OrderStreamCredentials;
  readonly reconnect: OrderStreamReconnectPolicy;
}

export interface OrderStreamConfigOverrides {
  readonly apiBaseUrl?: string;
  readonly ordersPath?: string;
  readonly streamPath?: string;
  readonly streamUrl?: string;
  readonly credentials?: Partial<OrderStreamCredentials>;
  readonly reconnect?: Partial<OrderStreamReconnectPolicy>;
}

export const DEFAULT_ORDER_STREAM_RECONNECT_POLICY: OrderStreamReconnectPolicy = {
  maxAttempts: 8,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffFactor: 2,
  jitterRatio: 0.2,
};

export const DEFAULT_ORDER_STREAM_CONFIG: OrderStreamConfig = {
  apiBaseUrl: ORDER_STREAM_API_BASE_URL,
  ordersPath: ORDER_STREAM_ORDERS_PATH,
  streamPath: ORDER_STREAM_EVENTS_PATH,
  streamUrl: joinUrl(ORDER_STREAM_API_BASE_URL, ORDER_STREAM_EVENTS_PATH),
  credentials: { withCredentials: false },
  reconnect: DEFAULT_ORDER_STREAM_RECONNECT_POLICY,
};

export const ORDER_STREAM_CONFIG = new InjectionToken<OrderStreamConfig>('ORDER_STREAM_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_ORDER_STREAM_CONFIG,
});

export function provideOrderStreamConfig(overrides: OrderStreamConfigOverrides = {}): Provider {
  return {
    provide: ORDER_STREAM_CONFIG,
    useValue: createOrderStreamConfig(overrides),
  };
}

export function createOrderStreamConfig(
  overrides: OrderStreamConfigOverrides = {}
): OrderStreamConfig {
  const apiBaseUrl = normalizeBaseUrl(
    overrides.apiBaseUrl ?? DEFAULT_ORDER_STREAM_CONFIG.apiBaseUrl
  );
  const ordersPath = normalizePath(overrides.ordersPath ?? DEFAULT_ORDER_STREAM_CONFIG.ordersPath);
  const streamPath = normalizePath(overrides.streamPath ?? DEFAULT_ORDER_STREAM_CONFIG.streamPath);
  const explicitStreamUrl = overrides.streamUrl?.trim();

  return {
    apiBaseUrl,
    ordersPath,
    streamPath,
    streamUrl:
      explicitStreamUrl && explicitStreamUrl.length > 0
        ? explicitStreamUrl
        : joinUrl(apiBaseUrl, streamPath),
    credentials: {
      withCredentials:
        overrides.credentials?.withCredentials ??
        DEFAULT_ORDER_STREAM_CONFIG.credentials.withCredentials,
    },
    reconnect: mergeReconnectPolicy(overrides.reconnect),
  };
}

export function resolveOrderStreamUrl(
  config: OrderStreamConfig = DEFAULT_ORDER_STREAM_CONFIG
): string {
  const explicitStreamUrl = config.streamUrl.trim();
  return explicitStreamUrl.length > 0
    ? explicitStreamUrl
    : joinUrl(config.apiBaseUrl, config.streamPath);
}

export function resolveOrdersUrl(
  config: OrderStreamConfig = DEFAULT_ORDER_STREAM_CONFIG
): string {
  return joinUrl(config.apiBaseUrl, config.ordersPath);
}

/**
 * Calcula una espera progresiva y acotada para el intento indicado.
 * El primer reintento usa initialDelayMs; los siguientes aplican backoffFactor.
 */
export function computeReconnectDelay(
  attempt: number,
  policy: Partial<OrderStreamReconnectPolicy> = {},
  random: () => number = Math.random
): number {
  if (attempt < 1) {
    return 0;
  }

  const normalized = mergeReconnectPolicy(policy);
  const exponent = Math.max(0, Math.floor(attempt) - 1);
  const exponentialDelay = normalized.initialDelayMs * Math.pow(normalized.backoffFactor, exponent);
  const cappedDelay = Math.min(normalized.maxDelayMs, exponentialDelay);
  const jitterAmplitude = cappedDelay * normalized.jitterRatio;
  const jitter = (random() * 2 - 1) * jitterAmplitude;

  return Math.max(0, Math.round(cappedDelay + jitter));
}

export function joinUrl(baseUrl: string, path: string): string {
  const normalizedBase = normalizeBaseUrl(baseUrl);
  const normalizedPath = normalizePath(path);
  return `${normalizedBase}${normalizedPath}`;
}

function mergeReconnectPolicy(
  overrides: Partial<OrderStreamReconnectPolicy> = {}
): OrderStreamReconnectPolicy {
  return normalizeReconnectPolicy({
    maxAttempts: overrides.maxAttempts ?? DEFAULT_ORDER_STREAM_RECONNECT_POLICY.maxAttempts,
    initialDelayMs:
      overrides.initialDelayMs ?? DEFAULT_ORDER_STREAM_RECONNECT_POLICY.initialDelayMs,
    maxDelayMs: overrides.maxDelayMs ?? DEFAULT_ORDER_STREAM_RECONNECT_POLICY.maxDelayMs,
    backoffFactor:
      overrides.backoffFactor ?? DEFAULT_ORDER_STREAM_RECONNECT_POLICY.backoffFactor,
    jitterRatio: overrides.jitterRatio ?? DEFAULT_ORDER_STREAM_RECONNECT_POLICY.jitterRatio,
  });
}

function normalizeReconnectPolicy(
  policy: OrderStreamReconnectPolicy
): OrderStreamReconnectPolicy {
  const initialDelayMs = clampNumber(policy.initialDelayMs, 0, 300000, 1000);
  const maxDelayMs = Math.max(
    initialDelayMs,
    clampNumber(policy.maxDelayMs, 0, 600000, 30000)
  );

  return {
    maxAttempts: Math.round(clampNumber(policy.maxAttempts, 0, 100, 8)),
    initialDelayMs,
    maxDelayMs,
    backoffFactor: clampNumber(policy.backoffFactor, 1, 10, 2),
    jitterRatio: clampNumber(policy.jitterRatio, 0, 1, 0.2),
  };
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function normalizeBaseUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return ORDER_STREAM_API_BASE_URL;
  }
  return trimmed.replace(/\/+$/, '');
}

function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (trimmed.length === 0) {
    return '';
  }
  return `/${trimmed.replace(/^\/+/, '').replace(/\/+$/, '')}`;
}