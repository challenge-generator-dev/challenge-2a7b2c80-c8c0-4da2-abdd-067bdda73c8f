import type {
  BatchProcessingResult,
  OrderEventBatch,
} from '../models/order-batch.models';

/**
 * Coordenadas de un mensaje dentro de una particion. El offset solo puede
 * confirmarse cuando el lote que lo contiene fue aplicado por completo.
 */
export interface OrderBatchOffset {
  topic: string;
  partition: number;
  offset: string;
}

/**
 * Contexto opcional de ejecucion. Permite al adaptador de infraestructura
 * asociar el commit con el grupo consumidor y con el intento de reproceso.
 */
export interface OrderBatchProcessingContext {
  consumerGroupId?: string;
  attempt?: number;
  receivedAt?: string;
}

/**
 * Datos minimos para confirmar un offset. La solicitud se construye unicamente
 * despues de evaluar el resultado del lote; nunca antes de procesarlo.
 */
export interface OrderBatchCommitRequest {
  batch: OrderEventBatch;
  result: BatchProcessingResult;
  offset: OrderBatchOffset;
  consumerGroupId?: string;
}

/**
 * Evidencia de que el broker acepto la confirmacion. Si el adaptador no puede
 * confirmar, debe lanzar un error de aplicacion en lugar de devolver un recibo
 * con committed en falso.
 */
export interface OrderBatchCommitReceipt {
  committed: boolean;
  topic: string;
  partition: number;
  offset: string;
  committedAt: string;
}

/**
 * Decision de confirmacion derivada del resultado del lote. Un lote con
 * fallos reintentables no es confirmable: se reprocesa para no perder eventos.
 */
export interface OrderBatchCommitDecision {
  commit: boolean;
  reason: string;
  offset?: OrderBatchOffset;
}

/**
 * Puerto de entrada para aplicar un lote de eventos sobre la proyeccion.
 * La implementacion es responsable de la idempotencia por version y del
 * descarte controlado de payloads malformados.
 */
export interface OrderEventBatchProcessor {
  process(
    batch: OrderEventBatch,
    context?: OrderBatchProcessingContext,
  ): Promise<BatchProcessingResult>;
}

/**
 * Politica que traduce el resultado del lote a una decision de commit.
 * Mantiene la regla de negocio fuera del adaptador Kafka.
 */
export interface OrderBatchCommitPolicy {
  decide(
    batch: OrderEventBatch,
    result: BatchProcessingResult,
  ): OrderBatchCommitDecision;
}

/**
 * Puerto de salida para confirmar offsets. El adaptador Kafka implementa este
 * contrato; la aplicacion nunca conoce la API concreta del consumidor.
 */
export interface OrderBatchOffsetCommitter {
  commit(request: OrderBatchCommitRequest): Promise<OrderBatchCommitReceipt>;
}

/**
 * Alias de dominio para el puerto de confirmacion de offsets. Lo consumen los
 * adaptadores y la aplicacion sin depender del nombre técnico del committer.
 */
export type OffsetCommitter = OrderBatchOffsetCommitter;

/**
 * Manejador de lotes que el consumidor invoca por cada entrega de Kafka. Es el
 * contrato de entrada que implementa el procesador particionado de aplicación.
 */
export interface OrderBatchHandler {
  handle(
    batch: OrderEventBatch,
    context?: OrderBatchProcessingContext,
  ): Promise<BatchProcessingResult>;
}

/**
 * Fachada de aplicacion que ejecuta el lote y, solo cuando la politica lo
 * autoriza, confirma el offset. Si el commit falla, el error se propaga para
 * que el consumidor reintente sin avanzar de forma silenciosa.
 */
export interface OrderBatchProcessingPort {
  processAndCommit(
    batch: OrderEventBatch,
    context?: OrderBatchProcessingContext,
  ): Promise<BatchProcessingResult>;
}

export type OrderBatchProcessor = OrderEventBatchProcessor;
export type OrderBatchProcessorPort = OrderEventBatchProcessor;
export type OrderEventBatchProcessorPort = OrderEventBatchProcessor;
export type OrderBatchCommitPolicyPort = OrderBatchCommitPolicy;
export type OrderBatchOffsetCommitterPort = OrderBatchOffsetCommitter;
export type OrderOffsetCommitter = OrderBatchOffsetCommitter;
export type OrderOffsetCommitterPort = OrderBatchOffsetCommitter;
export type BatchOffsetCommitterPort = OrderBatchOffsetCommitter;

export const ORDER_BATCH_PROCESSOR_PORT = Symbol('ORDER_BATCH_PROCESSOR_PORT');
export const ORDER_BATCH_COMMIT_POLICY_PORT = Symbol(
  'ORDER_BATCH_COMMIT_POLICY_PORT',
);
export const ORDER_BATCH_OFFSET_COMMITTER_PORT = Symbol(
  'ORDER_BATCH_OFFSET_COMMITTER_PORT',
);
export const ORDER_BATCH_PROCESSING_PORT = Symbol(
  'ORDER_BATCH_PROCESSING_PORT',
);
export const ORDER_BATCH_OFFSET_COMMITTER =
  ORDER_BATCH_OFFSET_COMMITTER_PORT;
export const ORDER_BATCH_PROCESSOR = ORDER_BATCH_PROCESSOR_PORT;