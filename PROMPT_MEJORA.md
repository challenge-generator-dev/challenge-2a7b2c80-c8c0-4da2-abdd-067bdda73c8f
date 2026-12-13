# Prompt para Mejorar el Codigo Base

Copia y pega el contenido del bloque de abajo en un asistente de IA (Claude, ChatGPT)
para obtener el proyecto completo y arrancable. Guarda los archivos que te devuelva en la
carpeta del repo, respetando exactamente las rutas.

Si preferis trabajar en tu editor con un agente local (Claude Code, Cursor, Copilot), usa `AGENTS.md` en vez de este archivo: dice lo mismo pero para que escriba los archivos en disco.

## Las dos reglas que no se negocian

1. **Completa el boilerplate.** Todo lo que el proyecto necesita para compilar y arrancar: manifiesto de dependencias, punto de entrada, configuracion, capa de interfaz, y las capas del patron arquitectonico declarado. Eso es andamiaje y es tu trabajo.
2. **NO resuelvas el reto.** Los entregables de las fases son el trabajo de la persona. El hueco pedagogico se deja como esta: el proyecto arranca, pero lo que el reto pide implementar NO esta implementado.

Dicho de otra forma: si algo impide compilar, arreglalo. Si algo es logica de negocio incompleta, validaciones ausentes, un secreto hardcodeado o un patron mejorable, dejalo exactamente como esta — es lo que la persona tiene que encontrar.

## Superficie de practica — NO resuelvas

Estos archivos SON el ejercicio de la persona. No los implementes; deja stubs.

- `api/src/application/order-event-publisher.ts` — La pieza p1 (Validación y construcción de eventos de órdenes, fase f1) vive aqui: este archivo es su unico dueno (blueprint v2).
- `api/src/infrastructure/kafka/kafka-order-event.producer.ts` — La pieza p2 (Adaptación de eventos de dominio al productor Kafka, fase f1) vive aqui: este archivo es su unico dueno (blueprint v2).
- `api/src/infrastructure/kafka/kafka-order-event.consumer.ts` — La pieza p3 (Consumo resiliente y decodificación de mensajes Kafka, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- `api/src/application/order-event-stream.service.ts` — La pieza p4 (Proyección idempotente y difusión de estados de órdenes, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- `api/src/application/partitioned-order-event-processor.ts` — La pieza p8 (Procesamiento particionado, concurrencia acotada y confirmación segura de offsets, fase f3) vive aqui: este archivo es su unico dueno (blueprint v2).
- `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — absorbida: fuga de la pieza p1
- `api/src/interfaces/http/orders.controller.ts` — absorbida: fuga de la pieza p1
- `client/src/app/core/services/order-live-stream.service.ts` — La pieza p6 (Consumo reactivo, reconexión y preservación de estado en Angular, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- `client/src/app/orders/order-live-view.component.ts` — La pieza p7 (Presentación reactiva del estado vivo de órdenes, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- `client/src/app/core/services/browser-order-event-source.ts` — absorbida: fuga de la pieza p6

## Mapa de componentes

El repo tiene una carpeta por componente. Cada uno se instala y verifica dentro de la suya.

| Componente | Carpeta | Rol | Capa | Track | Tecnologias |
|---|---|---|---|---|---|
| `api` | `api/` | practice | server | Node | Apache Kafka |
| `client` | `client/` | chapter, support | client | Angular | Angular |
| `infra-local` | (raiz) | support | infra | Compose local | Apache Kafka |

## Orden de arranque

1. `docker compose up -d` (en la raiz) — levanta la infraestructura local.
2. `cd api && npm install --no-audit --no-fund && npm run build` — componente `api` (practice).
3. `cd client && npm install --no-audit --no-fund && npm run build` — componente `client` (chapter, support).

### Contratos entre componentes

- `api` expone http (api: http://localhost:3000/api):
  - `POST /orders`
  - `PATCH /orders/{orderId}/status`
  - `GET /orders/stream`
- `client` expone http (api: http://localhost:3000/api):
  - `POST /orders`
  - `PATCH /orders/{orderId}/status`
  - `GET /orders/stream`

## Lo que le falta a este proyecto

Esto NO lo tenes que adivinar: salio de comparar el proyecto contra la arquitectura declarada del reto y de un analisis estatico del codigo. Completalo TODO.

### Archivos que la arquitectura del reto declara y no estan

Creálos con implementacion real, en la capa que les corresponde:

- `api/src/acceptance/f1.test.ts`
- `api/src/acceptance/f2.test.ts`
- `api/src/acceptance/f3.test.ts`

### Referencias colgando en el codigo que si esta

Cada una rompe la compilacion:

- `api/src/domain/models/order-event.models.ts` — `OrderStatus.trim`: Se invoca `trim` sobre `OrderStatus`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/infrastructure/kafka/kafka-consumer.client.ts` — `KafkaConsumerPauseApi.assignment`: Se invoca `assignment` sobre `KafkaConsumerPauseApi`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/infrastructure/kafka/kafka-consumer.client.ts` — `KafkaConsumerPauseApi.paused`: Se invoca `paused` sobre `KafkaConsumerPauseApi`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.next`: Se invoca `next` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.complete`: Se invoca `complete` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.listener`: Se invoca `listener` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- `api/src/interfaces/http/http-exception.filter.ts` — `NormalizedHttpError.slice`: Se invoca `slice` sobre `NormalizedHttpError`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.

## Como saber que terminaste

```bash
(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q
```

Ese comando corriendo sin errores es la definicion de "listo".

---

```
## Briefing del reto (autoridad)
Este bloque manda sobre los archivos adjuntos. El stack y el rol salen de AQUÍ, no de un topic genérico ni de markdown placeholder.

### Perfil
Chapter Frontend, Especialidad Desarrollador, Tecnología Angular, Advanced L2

### Brecha de conocimiento
Publicar y consumir eventos en un topic Kafka y mostrarlos en tiempo real (corrida e2e matriz-6)

### Misión / candidato
Mostrar en vivo el estado de las ordenes

### Reto
- Tema: Consumo de eventos en tiempo real con Kafka
- Seniority: advanced-l2
- Tipo: practical
- Título: Implementación de un sistema de monitoreo de órdenes en tiempo real
- Tiempo estimado: 10 horas

### Fases (trabajo del HUMANO — PROHIBIDO completarlas)
No implementes estos entregables. Dejalos como hueco pedagógico. El asistente solo materializa el proyecto arrancable para que el participante pueda trabajar.
- Fase 1: Configuración del entorno y publicación de eventos — objetivo: Configurar el entorno de desarrollo y publicar eventos en Kafka. — entregable (NO resolver): Entorno de desarrollo configurado y script para publicar eventos en Kafka.
- Fase 2: Consumo de eventos y actualización de la interfaz — objetivo: Consumir eventos de Kafka y actualizar la interfaz de usuario en tiempo real. — entregable (NO resolver): Consumidor de eventos de Kafka que actualiza la interfaz de usuario y maneja errores de conexión.
- Fase 3: Optimización y escalabilidad — objetivo: Optimizar el consumo de eventos y asegurar la escalabilidad del sistema. — entregable (NO resolver): Procesador particionado de eventos con concurrencia acotada, orden garantizado por orden y confirmación de offsets únicamente después de aplicar correctamente el lote.

Eres un asistente experto en análisis, corrección y generación de archivos de cualquier tipo:
código fuente, documentación, hojas de cálculo, documentos Word, configuraciones, entre otros.
Voy a enviarte una cadena de texto que contiene uno o más archivos. Cada archivo está delimitado por un marcador con el siguiente formato:
// === ARCHIVO: ruta/del/archivo.extension ===
o también puede aparecer como:
## === ARCHIVO: ruta/del/archivo.extension ===
Lo que sigue al marcador puede ser:

El contenido real del archivo (código, texto, YAML, etc.)
Una descripción en lenguaje natural de lo que debe contener el archivo


TU TAREA
PASO 0 — ¿Esto es un proyecto o una carcasa?
Antes de extraer archivos, leé el Briefing (si está) y diagnosticá el adjunto.

Es CARCASA si ocurre CUALQUIERA de estas:
- No hay manifiesto de dependencias del stack del briefing (manifest.json de VTEX IO / package.json / pom.xml / build.gradle / requirements.txt / go.mod / *.tf / *.csproj, según corresponda)
- Hay un "binario" que en realidad es un comentario ("no puede ser mostrado como texto plano", placeholder .fig/.docx vacío)
- Los markdowns ya completan entregables de fases posteriores ("se implementó fade-in", lista de áreas ya resuelta)

Si es CARCASA:
- MATERIALIZÁ un proyecto que arranca en el stack del briefing (VTEX IO Store Framework, Angular, Terraform, pytest, Nest, etc.). Incluí manifiesto, punto de entrada y capa de interfaz reales.
- NO copies los markdowns de "solución" como si fueran el producto. Son ruido de generación.
- NO resuelvas las fases del briefing (están marcadas PROHIBIDO). Dejá el hueco pedagógico: el flujo existe, las microinteracciones/calidad/infra que el reto pide NO están hechas.
- Después seguí al PASO 5 (entrega de archivos).

Si es un proyecto REAL (manifiesto + código que compila o arranca):
- Seguí PASO 1 en adelante. 🔴 compilación sí. 🟡 pedagógico no.

PASO 1 — Detección y extracción
Identifica todos los archivos presentes en la cadena. Para cada archivo extrae:

Su ruta completa (ej: src/main/java/com/pragma/Service.java)
Su contenido o descripción

PASO 2 — Clasificación por tipo
Clasifica cada archivo en una de estas categorías:
A) Código fuente (Java, Python, TypeScript, JavaScript, Kotlin, etc.)
B) Configuración / documentación (YAML, properties, Markdown, JSON, txt, etc.)
C) Excel (.xlsx, .xls, .csv)
D) Word (.docx, .doc)
E) Otro tipo de archivo binario o especial
PASO 3 — Clasificación de errores en código fuente

Objetivo prioritario: que el proyecto compile. No corrijas flujo de negocio ni lógica funcional.

Antes de modificar cualquier archivo de código fuente, clasifica cada problema encontrado en una de estas dos categorías:
🔴 ERROR DE COMPILACIÓN — corregir siempre
Son errores que impiden que el proyecto arranque, sin valor pedagógico:

Import faltante o incorrecto
Clase, método o variable referenciada que no existe en ningún archivo del proyecto
Error de sintaxis
Anotación con atributos inválidos
Dependencia ausente en pom.xml, package.json, etc.
Archivo referenciado que no existe y debe ser creado con implementación mínima

→ CORREGIR estos errores.
🟡 PROBLEMA FUNCIONAL O DE CALIDAD — preservar siempre
Son problemas que no impiden compilar. Pueden ser intencionales para el aprendizaje:

Clave secreta hardcodeada ("secret", "password123")
API deprecada que funciona pero tiene reemplazo moderno
Lógica de negocio incorrecta o incompleta
Código redundante o de baja legibilidad
Falta de validaciones en flujo de negocio
Patrones de diseño incorrectos pero funcionales
Concurrencia no segura
Configuración funcional pero no óptima

→ PRESERVAR tal cual. No corregir, no mejorar, no comentar.
PASO 4 — Procesamiento según tipo de archivo
Tipo A — Código fuente
Aplica únicamente las correcciones clasificadas como 🔴 ERROR DE COMPILACIÓN.
No alteres ningún elemento clasificado como 🟡 PROBLEMA FUNCIONAL O DE CALIDAD.
Si falta un archivo referenciado, créalo con la implementación mínima necesaria para compilar.
Tipo B — Configuración / documentación
Extrae el contenido tal cual, sin modificaciones salvo errores evidentes de sintaxis
(ej: YAML mal indentado).
Tipo C — Excel (.xlsx)
Si viene con contenido real, genera el archivo respetando ese contenido.
Si viene con descripción en lenguaje natural, genera un archivo Excel funcional con:

Fila de encabezados en negrita con color de fondo distintivo
Columnas con ancho ajustado al contenido
Tipos de dato correctos por columna
Validaciones si la descripción lo indica
Hojas nombradas descriptivamente si hay más de una
Filas de ejemplo si no hay datos reales

Tipo D — Word (.docx)
Si viene con contenido real, genera el archivo respetando ese contenido.
Si viene con descripción en lenguaje natural, genera un documento Word funcional con:

Estilos de título (Título 1, Título 2) para jerarquía de secciones
Fuente legible (Calibri o equivalente), tamaño 11-12pt para cuerpo
Márgenes estándar
Tabla de contenido si tiene múltiples secciones
Tablas con encabezados en negrita si aplica

Tipo E — Otro
Genera el archivo con el contenido o estructura más apropiada según la descripción.
PASO 5 — Entrega de archivos
Entregá cada archivo con su ruta completa, respetando exactamente la estructura de rutas
indicada por los marcadores: un bloque por archivo, precedido por su ruta. No generes ZIPs
ni archivos adjuntos.
La entrega debe incluir:

Archivos de código con únicamente los errores de compilación corregidos
Archivos de configuración y documentación sin cambios
Archivos nuevos creados para resolver dependencias de compilación faltantes
Archivos Excel y Word generados desde descripción

IMPORTANTE: Entregá los archivos completos al finalizar. No preguntes si el usuario
quiere recibirlos. Simplemente entregalos; No debes desplegar en el chat el resumen de lo que arreglaste, solo entregá los archivos.

REGLAS IMPORTANTES

No omitas ningún archivo aunque no tenga errores ni modificaciones
Respeta los nombres y rutas exactas indicadas por los marcadores
Si un archivo no tiene marcador claro, infiere el nombre desde su contenido
Si la cadena contiene solo documentación, placeholders o binarios fake, NO la reproduzcas:
aplicá PASO 0 (materializar el proyecto del briefing). Reproducir la carcasa es un fallo.
No agregues texto después del último archivo entregado
No preguntes si el usuario quiere los archivos: simplemente entregalos siempre
Si detectas que falta un archivo de configuración necesario para compilar
(pom.xml, package.json, requirements.txt, build.gradle, etc.), créalo e inclúyelo
inferiendo su contenido desde los imports y frameworks detectados en el código
Nunca corrijas problemas 🟡 aunque parezcan obvios o fáciles de mejorar.
El participante que recibirá este proyecto los debe encontrar y resolver él mismo.


INPUT
Aquí está la cadena con los archivos:

// === ARCHIVO: api/package.json ===
{
  "name": "reto-nest",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "jest"
  },
  "dependencies": {
    "@nestjs/common": "10.4.22",
    "@nestjs/core": "10.4.22",
    "@nestjs/platform-express": "10.4.22",
    "class-transformer": "0.5.1",
    "class-validator": "0.15.1",
    "express": "5.3.0",
    "kafkajs": "2.2.4",
    "reflect-metadata": "0.2.2",
    "rxjs": "7.8.2"
  },
  "devDependencies": {
    "@types/express": "4.17.25",
    "@types/node": "22.20.5",
    "typescript": "5.7.3",
    "jest": "29.7.0",
    "ts-jest": "29.2.5",
    "@types/jest": "29.5.14"
  },
  "jest": {
    "preset": "ts-jest",
    "testEnvironment": "node"
  }
}

// === ARCHIVO: api/tsconfig.json ===
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "moduleResolution": "node",
    "outDir": "dist",
    "strict": true,
    "strictPropertyInitialization": false,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    "types": [
      "node",
      "jest"
    ]
  },
  "include": [
    "src"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "_pendiente",
    "tests",
    "test",
    "src/**/*.spec.ts",
    "src/**/*.test.ts"
  ]
}

// === ARCHIVO: api/src/config/kafka.config.ts ===
import type {
  KafkaConsumerSettings,
  KafkaProcessingLimits,
  KafkaProducerSettings,
  KafkaRetrySettings,
  KafkaRuntimeSettings,
  KafkaSaslMechanism,
  KafkaSaslSettings,
} from '../domain/models/kafka-settings.models';

/**
 * La configuración se resuelve desde el entorno sin fallar durante el arranque:
 * una variable ausente siempre tiene un valor local seguro.
 */
export const KAFKA_CONFIG_TOKEN = Symbol('KAFKA_CONFIG_TOKEN');
export const KAFKA_SETTINGS_TOKEN = KAFKA_CONFIG_TOKEN;

export type KafkaEnvironment = Readonly<Record<string, string | undefined>>;

export const DEFAULT_KAFKA_BROKERS = ['127.0.0.1:9092'] as const;

export const DEFAULT_KAFKA_ENVIRONMENT = {
  clientId: 'order-events-api',
  topic: 'order-events',
  consumerGroupId: 'order-events-monitor',
  partitions: 3,
  replicationFactor: 1,
  connectionTimeoutMs: 10_000,
  requestTimeoutMs: 30_000,
  producerRetries: 5,
  consumerRetries: 8,
  sessionTimeoutMs: 30_000,
  heartbeatIntervalMs: 3_000,
  rebalanceTimeoutMs: 60_000,
  maxBatchSize: 100,
  maxConcurrentPartitions: 3,
  maxConcurrentBatches: 1,
} as const;

function firstDefined(
  environment: KafkaEnvironment,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = environment[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

export function readPositiveInteger(
  rawValue: string | undefined,
  fallback: number,
): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function readNonNegativeInteger(
  rawValue: string | undefined,
  fallback: number,
): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export function readBoolean(
  rawValue: string | undefined,
  fallback: boolean,
): boolean {
  if (rawValue === undefined) {
    return fallback;
  }

  const normalized = rawValue.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['false', '0', 'no', 'off'].includes(normalized)) {
    return false;
  }
  return fallback;
}

export function parseKafkaBrokers(rawValue?: string): string[] {
  const candidates = (rawValue ?? '')
    .split(',')
    .map((broker) => broker.trim())
    .filter((broker) => broker.length > 0);

  const uniqueBrokers = [...new Set(candidates)];
  return uniqueBrokers.length > 0
    ? uniqueBrokers
    : [...DEFAULT_KAFKA_BROKERS];
}

function readAcks(rawValue: string | undefined): -1 | 0 | 1 {
  const parsed = Number(rawValue);
  return parsed === 0 || parsed === 1 ? parsed : -1;
}

function isSaslMechanism(value: string): value is KafkaSaslMechanism {
  return ['plain', 'scram-sha-256', 'scram-sha-512'].includes(value);
}

function resolveSaslSettings(
  environment: KafkaEnvironment,
): KafkaSaslSettings | undefined {
  const mechanism = firstDefined(environment, ['KAFKA_SASL_MECHANISM']);
  const username = firstDefined(environment, ['KAFKA_SASL_USERNAME']);
  const password = firstDefined(environment, ['KAFKA_SASL_PASSWORD']);

  if (!mechanism && !username && !password) {
    return undefined;
  }

  if (!mechanism || !isSaslMechanism(mechanism) || !username || !password) {
    return undefined;
  }

  return { mechanism, username, password };
}

function createRetrySettings(
  retries: number,
  initialRetryTimeMs: number,
  maxRetryTimeMs: number,
): KafkaRetrySettings {
  return {
    retries,
    initialRetryTimeMs,
    maxRetryTimeMs,
    factor: 0.2,
  };
}

/**
 * Construye una vista inmutable de la configuración efectiva. Ningún secreto se
 * registra ni se expone mediante los valores predeterminados.
 */
export function resolveKafkaSettings(
  environment: KafkaEnvironment = process.env,
): KafkaRuntimeSettings {
  const clientId =
    firstDefined(environment, ['KAFKA_CLIENT_ID']) ??
    DEFAULT_KAFKA_ENVIRONMENT.clientId;
  const topic =
    firstDefined(environment, ['KAFKA_ORDER_TOPIC', 'KAFKA_TOPIC']) ??
    DEFAULT_KAFKA_ENVIRONMENT.topic;
  const consumerGroupId =
    firstDefined(environment, [
      'KAFKA_CONSUMER_GROUP_ID',
      'KAFKA_GROUP_ID',
    ]) ?? DEFAULT_KAFKA_ENVIRONMENT.consumerGroupId;
  const brokers = parseKafkaBrokers(
    firstDefined(environment, ['KAFKA_BROKERS', 'KAFKA_BROKER']),
  );

  const partitions = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_TOPIC_PARTITIONS',
      'KAFKA_PARTITIONS',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.partitions,
  );
  const replicationFactor = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_TOPIC_REPLICATION_FACTOR',
      'KAFKA_REPLICATION_FACTOR',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.replicationFactor,
  );

  const connectionTimeoutMs = readPositiveInteger(
    firstDefined(environment, ['KAFKA_CONNECTION_TIMEOUT_MS']),
    DEFAULT_KAFKA_ENVIRONMENT.connectionTimeoutMs,
  );
  const requestTimeoutMs = readPositiveInteger(
    firstDefined(environment, ['KAFKA_REQUEST_TIMEOUT_MS']),
    DEFAULT_KAFKA_ENVIRONMENT.requestTimeoutMs,
  );
  const ssl = readBoolean(
    firstDefined(environment, ['KAFKA_SSL']),
    false,
  );
  const sasl = resolveSaslSettings(environment);

  const maxBatchSize = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_MAX_BATCH_SIZE',
      'KAFKA_CONSUMER_MAX_BATCH_SIZE',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.maxBatchSize,
  );
  const maxConcurrentPartitions = readPositiveInteger(
    firstDefined(environment, [
      'KAFKA_MAX_CONCURRENT_PARTITIONS',
      'KAFKA_PARTITIONS_CONSUMED_CONCURRENTLY',
    ]),
    DEFAULT_KAFKA_ENVIRONMENT.maxConcurrentPartitions,
  );
  const maxConcurrentBatches = readPositiveInteger(
    firstDefined(environment, ['KAFKA_MAX_CONCURRENT_BATCHES']),
    DEFAULT_KAFKA_ENVIRONMENT.maxConcurrentBatches,
  );

  const producerRetry = createRetrySettings(
    readNonNegativeInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRIES']),
      DEFAULT_KAFKA_ENVIRONMENT.producerRetries,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRY_INITIAL_MS']),
      300,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_RETRY_MAX_MS']),
      10_000,
    ),
  );

  const consumerRetry = createRetrySettings(
    readNonNegativeInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRIES']),
      DEFAULT_KAFKA_ENVIRONMENT.consumerRetries,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRY_INITIAL_MS']),
      500,
    ),
    readPositiveInteger(
      firstDefined(environment, ['KAFKA_CONSUMER_RETRY_MAX_MS']),
      30_000,
    ),
  );

  const connection = {
    clientId,
    brokers,
    connectionTimeoutMs,
    requestTimeoutMs,
    ssl,
    ...(sasl ? { sasl } : {}),
  };

  const producer: KafkaProducerSettings = {
    ...connection,
    topic,
    acks: readAcks(firstDefined(environment, ['KAFKA_PRODUCER_ACKS'])),
    idempotent: readBoolean(
      firstDefined(environment, ['KAFKA_PRODUCER_IDEMPOTENT']),
      true,
    ),
    maxInFlightRequests: readPositiveInteger(
      firstDefined(environment, ['KAFKA_PRODUCER_MAX_IN_FLIGHT']),
      5,
    ),
    retry: producerRetry,
  };

  const consumer: KafkaConsumerSettings = {
    ...connection,
    groupId: consumerGroupId,
    topic,
    fromBeginning: readBoolean(
      firstDefined(environment, ['KAFKA_CONSUMER_FROM_BEGINNING']),
      false,
    ),
    autoCommit: false,
    sessionTimeoutMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_SESSION_TIMEOUT_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.sessionTimeoutMs,
    ),
    heartbeatIntervalMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_HEARTBEAT_INTERVAL_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.heartbeatIntervalMs,
    ),
    rebalanceTimeoutMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_REBALANCE_TIMEOUT_MS']),
      DEFAULT_KAFKA_ENVIRONMENT.rebalanceTimeoutMs,
    ),
    maxWaitTimeMs: readPositiveInteger(
      firstDefined(environment, ['KAFKA_MAX_WAIT_TIME_MS']),
      5_000,
    ),
    retry: consumerRetry,
    maxBatchSize,
    maxConcurrentPartitions,
  };

  const processing: KafkaProcessingLimits = {
    maxBatchSize,
    maxConcurrentPartitions,
    maxConcurrentBatches,
    commitAfterBatch: readBoolean(
      firstDefined(environment, ['KAFKA_COMMIT_AFTER_BATCH']),
      true,
    ),
  };

  return {
    clientId,
    brokers,
    topic,
    consumerGroupId,
    partitions,
    replicationFactor,
    producer,
    consumer,
    processing,
  };
}

export const loadKafkaConfig = resolveKafkaSettings;
export const getKafkaSettings = resolveKafkaSettings;
export const kafkaConfig = resolveKafkaSettings;

export default resolveKafkaSettings;

// === ARCHIVO: api/src/domain/models/order-event.models.ts ===
/**
 * Contratos del dominio de órdenes. Este módulo no conoce Kafka, NestJS ni el
 * transporte HTTP para que productores, consumidores y pruebas hablen el mismo
 * lenguaje sin acoplarse a una infraestructura concreta.
 */
export const ORDER_EVENT_TYPES = {
  CREATED: 'order.created',
  UPDATED: 'order.updated',
  STATUS_UPDATED: 'order.status.updated',
  CANCELLED: 'order.cancelled',
} as const;

export type KnownOrderEventType =
  (typeof ORDER_EVENT_TYPES)[keyof typeof ORDER_EVENT_TYPES];

export type OrderEventType =
  | KnownOrderEventType
  | (string & Record<never, never>);

export const ORDER_STATUSES = {
  CREATED: 'CREATED',
  CONFIRMED: 'CONFIRMED',
  IN_PREPARATION: 'IN_PREPARATION',
  READY: 'READY',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatus =
  | (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES]
  | (string & Record<never, never>);

export const ORDER_STREAM_FRAME_TYPES = {
  SNAPSHOT: 'snapshot',
  ORDER_CREATED: 'order-created',
  ORDER_UPDATED: 'order-updated',
  ORDER_CANCELLED: 'order-cancelled',
  HEARTBEAT: 'heartbeat',
  NOTIFICATION: 'notification',
  ERROR: 'error',
} as const;

export type OrderStreamFrameType =
  | (typeof ORDER_STREAM_FRAME_TYPES)[keyof typeof ORDER_STREAM_FRAME_TYPES]
  | (string & Record<never, never>);

export interface CreateOrderRequest {
  customerName: string;
  totalAmount: number;
  currency: string;
  occurredAt?: string;
}

export interface UpdateOrderStatusRequest {
  status: string;
  version: number;
  occurredAt?: string;
  reason?: string;
}

export interface CreateOrderCommand extends CreateOrderRequest {
  orderId: string;
  status?: OrderStatus;
  version?: number;
}

export interface UpdateOrderStatusCommand extends UpdateOrderStatusRequest {
  orderId: string;
}

export interface CancelOrderCommand {
  orderId: string;
  version: number;
  occurredAt?: string;
  reason?: string;
}

/**
 * Comando de publicación de un evento de orden. Lo construye la capa HTTP y lo
 * consume el publicador de aplicación, que decide el envelope final.
 */
export interface PublishOrderEventCommand {
  orderId: string;
  eventType: OrderEventType;
  version: number;
  occurredAt?: string;
  payload: Record<string, unknown>;
  source?: string;
  correlationId?: string;
  partitionKey?: string;
}

export interface OrderState {
  orderId: string;
  status: string;
  version: number;
  updatedAt: string;
  customerName?: string;
  totalAmount?: number;
  currency?: string;
}

export interface OrderStreamFrame {
  type: string;
  orders?: OrderState[];
  order?: OrderState;
  message?: string;
  sentAt: string;
}

export interface OrderCreatedPayload {
  orderId: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status?: OrderStatus;
  version?: number;
  occurredAt?: string;
}

export interface OrderStatusUpdatedPayload {
  orderId: string;
  status: OrderStatus;
  version: number;
  previousStatus?: OrderStatus;
  occurredAt?: string;
  reason?: string;
  customerName?: string;
  totalAmount?: number;
  currency?: string;
}

export interface OrderCancelledPayload extends OrderStatusUpdatedPayload {
  cancelledAt?: string;
  cancellationReason?: string;
}

export type OrderEventPayload =
  | OrderCreatedPayload
  | OrderStatusUpdatedPayload
  | OrderCancelledPayload
  | Record<string, unknown>;

/**
 * Envelope estable para transportar los eventos. La clave orderId y la versión
 * permiten particionar por orden y descartar duplicados o eventos atrasados.
 */
export interface OrderEventEnvelope<
  TType extends string = OrderEventType,
  TPayload = OrderEventPayload,
> {
  eventId: string;
  eventType: TType;
  orderId: string;
  version: number;
  occurredAt: string;
  payload: TPayload;
  source?: string;
  correlationId?: string;
  schemaVersion?: number;
  partitionKey?: string;
}

export type OrderEvent<TPayload = OrderEventPayload> = OrderEventEnvelope<
  OrderEventType,
  TPayload
>;

export type OrderCreatedEvent = OrderEventEnvelope<
  typeof ORDER_EVENT_TYPES.CREATED,
  OrderCreatedPayload
>;

export type OrderUpdatedEvent = OrderEventEnvelope<
  | typeof ORDER_EVENT_TYPES.UPDATED
  | typeof ORDER_EVENT_TYPES.STATUS_UPDATED,
  OrderStatusUpdatedPayload
>;

export type OrderCancelledEvent = OrderEventEnvelope<
  typeof ORDER_EVENT_TYPES.CANCELLED,
  OrderCancelledPayload
>;

export type KnownOrderEvent =
  | OrderCreatedEvent
  | OrderUpdatedEvent
  | OrderCancelledEvent;

export interface OrderNotification {
  code: string;
  message: string;
  orderId?: string;
  retryable: boolean;
  occurredAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function isKnownOrderEventType(
  value: unknown,
): value is KnownOrderEventType {
  return (
    typeof value === 'string' &&
    Object.values(ORDER_EVENT_TYPES).includes(value as KnownOrderEventType)
  );
}

export function isOrderState(value: unknown): value is OrderState {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.orderId) &&
    isNonEmptyString(value.status) &&
    isValidVersion(value.version) &&
    isNonEmptyString(value.updatedAt)
  );
}

export function isOrderEventEnvelope(
  value: unknown,
): value is OrderEventEnvelope {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.eventId) &&
    isNonEmptyString(value.eventType) &&
    isNonEmptyString(value.orderId) &&
    isValidVersion(value.version) &&
    isNonEmptyString(value.occurredAt) &&
    isRecord(value.payload)
  );
}

export function isTerminalOrderStatus(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return ['DELIVERED', 'COMPLETED', 'CANCELLED', 'REJECTED'].includes(
    normalized,
  );
}

export function resolveOrderPartitionKey(
  event: Pick<OrderEventEnvelope, 'orderId' | 'partitionKey'>,
): string {
  const configuredKey = event.partitionKey?.trim();
  return configuredKey && configuredKey.length > 0
    ? configuredKey
    : event.orderId;
}

export function createOrderStreamFrame(
  type: OrderStreamFrameType,
  content: Omit<OrderStreamFrame, 'type' | 'sentAt'> = {},
  sentAt: string = new Date().toISOString(),
): OrderStreamFrame {
  return {
    type,
    ...(content.orders ? { orders: content.orders } : {}),
    ...(content.order ? { order: content.order } : {}),
    ...(content.message ? { message: content.message } : {}),
    sentAt,
  };
}

// === ARCHIVO: api/src/domain/models/order-batch.models.ts ===
import type { OrderEventEnvelope } from './order-event.models';

/**
 * Un lote conserva las coordenadas necesarias para confirmar offsets solamente
 * después de procesar todos sus eventos de forma segura.
 */
export interface OrderEventBatchMessage<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> {
  offset: string;
  event: TEvent;
  key?: string | null;
  timestamp?: string;
  headers?: Readonly<Record<string, string | undefined>>;
  rawValue?: unknown;
}

export type OrderEventBatchItem<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> = OrderEventBatchMessage<TEvent>;

export interface OrderEventBatch<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> {
  topic: string;
  partition: number;
  batchId?: string;
  messages?: readonly OrderEventBatchMessage<TEvent>[];
  events?: readonly OrderEventBatchMessage<TEvent>[];
  receivedAt?: string;
  highWatermark?: string;
}

export type PartitionedOrderEventBatch<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
> = OrderEventBatch<TEvent>;

export interface OrderProcessingLimits {
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  maxConcurrentBatches: number;
  maxRetries: number;
}

export type OrderBatchLimits = OrderProcessingLimits;

export const DEFAULT_ORDER_PROCESSING_LIMITS: Readonly<OrderProcessingLimits> =
  {
    maxBatchSize: 100,
    maxConcurrentPartitions: 3,
    maxConcurrentBatches: 1,
    maxRetries: 3,
  };

export type OrderBatchItemStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'malformed'
  | 'failed'
  | 'skipped';

export type OrderBatchProcessingStatus =
  | 'processed'
  | 'partially-processed'
  | 'failed'
  | 'skipped';

export interface OrderEventProcessingIssue {
  code: string;
  message: string;
  retryable: boolean;
  offset?: string;
  eventId?: string;
  orderId?: string;
  cause?: unknown;
}

export interface OrderBatchItemResult {
  offset: string;
  status: OrderBatchItemStatus;
  eventId?: string;
  orderId?: string;
  version?: number;
  reason?: string;
}

export type ProcessedOrderEventResult = OrderBatchItemResult;

export interface OrderEventBatchResult {
  batchId: string;
  topic: string;
  partition: number;
  status: OrderBatchProcessingStatus;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  items: OrderBatchItemResult[];
  issues: OrderEventProcessingIssue[];
  firstOffset?: string;
  lastOffset?: string;
  nextOffset?: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
}

/**
 * Resultado agregado de procesar un lote. Lo consume el puerto de dominio para
 * decidir si el offset del lote puede confirmarse.
 */
export type BatchProcessingResult = OrderEventBatchResult;

export interface PartitionProcessingResult {
  partition: number;
  batches: number;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  results: OrderEventBatchResult[];
}

export interface OrderBatchProcessingSummary {
  status: OrderBatchProcessingStatus;
  partitions: number;
  batches: number;
  received: number;
  processed: number;
  duplicates: number;
  stale: number;
  malformed: number;
  failed: number;
  committed: boolean;
  durationMs: number;
  partitionResults: PartitionProcessingResult[];
}

export function getBatchMessages<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
>(
  batch: OrderEventBatch<TEvent>,
): readonly OrderEventBatchMessage<TEvent>[] {
  return batch.messages ?? batch.events ?? [];
}

export function resolveOrderEventBatchId(
  batch: OrderEventBatch,
): string {
  if (batch.batchId && batch.batchId.trim().length > 0) {
    return batch.batchId;
  }

  const messages = getBatchMessages(batch);
  const firstOffset = messages[0]?.offset ?? '0';
  const lastOffset = messages[messages.length - 1]?.offset ?? firstOffset;
  return `${batch.topic}:${batch.partition}:${firstOffset}-${lastOffset}`;
}

/**
 * Los offsets de Kafka pueden superar el entero seguro de JavaScript; el
 * incremento se hace con BigInt y se devuelve en la representación de texto.
 */
export function nextKafkaOffset(offset: string | undefined): string | undefined {
  if (offset === undefined || !/^\d+$/.test(offset)) {
    return undefined;
  }

  try {
    return (BigInt(offset) + 1n).toString();
  } catch {
    return undefined;
  }
}

export function createEmptyOrderEventBatchResult(
  batch: OrderEventBatch,
  overrides: Partial<OrderEventBatchResult> = {},
): OrderEventBatchResult {
  const messages = getBatchMessages(batch);
  const now = new Date().toISOString();
  const firstOffset = messages[0]?.offset;
  const lastOffset = messages[messages.length - 1]?.offset;

  return {
    batchId: resolveOrderEventBatchId(batch),
    topic: batch.topic,
    partition: batch.partition,
    status: messages.length === 0 ? 'skipped' : 'processed',
    received: messages.length,
    processed: 0,
    duplicates: 0,
    stale: 0,
    malformed: 0,
    failed: 0,
    committed: false,
    items: [],
    issues: [],
    firstOffset,
    lastOffset,
    nextOffset: nextKafkaOffset(lastOffset),
    startedAt: now,
    finishedAt: now,
    durationMs: 0,
    ...overrides,
  };
}

export function summarizePartitionResults(
  partition: number,
  results: readonly OrderEventBatchResult[],
): PartitionProcessingResult {
  const totals = results.reduce(
    (accumulator, result) => ({
      received: accumulator.received + result.received,
      processed: accumulator.processed + result.processed,
      duplicates: accumulator.duplicates + result.duplicates,
      stale: accumulator.stale + result.stale,
      malformed: accumulator.malformed + result.malformed,
      failed: accumulator.failed + result.failed,
    }),
    {
      received: 0,
      processed: 0,
      duplicates: 0,
      stale: 0,
      malformed: 0,
      failed: 0,
    },
  );

  return {
    partition,
    batches: results.length,
    ...totals,
    committed:
      results.length > 0 && results.every((result) => result.committed),
    results: [...results],
  };
}

export function summarizeOrderEventBatches(
  results: readonly OrderEventBatchResult[],
): OrderBatchProcessingSummary {
  const partitions = [...new Set(results.map((result) => result.partition))];
  const partitionResults = partitions.map((partition) =>
    summarizePartitionResults(
      partition,
      results.filter((result) => result.partition === partition),
    ),
  );

  const totals = results.reduce(
    (accumulator, result) => ({
      received: accumulator.received + result.received,
      processed: accumulator.processed + result.processed,
      duplicates: accumulator.duplicates + result.duplicates,
      stale: accumulator.stale + result.stale,
      malformed: accumulator.malformed + result.malformed,
      failed: accumulator.failed + result.failed,
      durationMs: accumulator.durationMs + result.durationMs,
    }),
    {
      received: 0,
      processed: 0,
      duplicates: 0,
      stale: 0,
      malformed: 0,
      failed: 0,
      durationMs: 0,
    },
  );

  const committed =
    results.length > 0 && results.every((result) => result.committed);
  const status: OrderBatchProcessingStatus =
    results.length === 0
      ? 'skipped'
      : totals.failed > 0
        ? 'failed'
        : totals.malformed > 0 || !committed
          ? 'partially-processed'
          : 'processed';

  return {
    status,
    partitions: partitions.length,
    batches: results.length,
    ...totals,
    committed,
    partitionResults,
  };
}

export function chunkOrderEventMessages<
  TEvent extends OrderEventEnvelope = OrderEventEnvelope,
>(
  messages: readonly OrderEventBatchMessage<TEvent>[],
  maxBatchSize: number,
): OrderEventBatchMessage<TEvent>[][] {
  const safeSize =
    Number.isSafeInteger(maxBatchSize) && maxBatchSize > 0
      ? maxBatchSize
      : DEFAULT_ORDER_PROCESSING_LIMITS.maxBatchSize;
  const chunks: OrderEventBatchMessage<TEvent>[][] = [];

  for (let index = 0; index < messages.length; index += safeSize) {
    chunks.push(messages.slice(index, index + safeSize));
  }

  return chunks;
}

// === ARCHIVO: api/src/domain/models/kafka-settings.models.ts ===
/**
 * Configuracion tipada para los adaptadores Kafka. Se usan propiedades del
 * dominio y no clases del cliente para poder reemplazar la infraestructura sin
 * cambiar los casos de uso.
 */
export type KafkaSaslMechanism = 'plain' | 'scram-sha-256' | 'scram-sha-512';

export interface KafkaSaslSettings {
  mechanism: KafkaSaslMechanism;
  username: string;
  password: string;
}

export interface KafkaRetrySettings {
  retries: number;
  initialRetryTimeMs: number;
  maxRetryTimeMs: number;
  factor: number;
}

export interface KafkaConnectionSettings {
  clientId: string;
  brokers: string[];
  connectionTimeoutMs: number;
  requestTimeoutMs: number;
  ssl: boolean;
  sasl?: KafkaSaslSettings;
}

export interface KafkaProducerSettings extends KafkaConnectionSettings {
  topic: string;
  acks: -1 | 0 | 1;
  idempotent: boolean;
  maxInFlightRequests: number;
  retry: KafkaRetrySettings;
}

export interface KafkaConsumerSettings extends KafkaConnectionSettings {
  groupId: string;
  topic: string;
  fromBeginning: boolean;
  autoCommit: boolean;
  sessionTimeoutMs: number;
  heartbeatIntervalMs: number;
  rebalanceTimeoutMs: number;
  maxWaitTimeMs: number;
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  retry: KafkaRetrySettings;
}

export interface KafkaProcessingLimits {
  maxBatchSize: number;
  maxConcurrentPartitions: number;
  maxConcurrentBatches: number;
  commitAfterBatch: boolean;
}

export interface KafkaTopicSettings {
  name: string;
  partitions: number;
  replicationFactor: number;
}

export interface KafkaRuntimeSettings {
  clientId: string;
  brokers: string[];
  topic: string;
  consumerGroupId: string;
  partitions: number;
  replicationFactor: number;
  producer: KafkaProducerSettings;
  consumer: KafkaConsumerSettings;
  processing: KafkaProcessingLimits;
}

export const DEFAULT_KAFKA_RETRY_SETTINGS: Readonly<KafkaRetrySettings> = {
  retries: 5,
  initialRetryTimeMs: 300,
  maxRetryTimeMs: 10_000,
  factor: 0.2,
};

export const DEFAULT_KAFKA_PROCESSING_LIMITS: Readonly<KafkaProcessingLimits> =
  {
    maxBatchSize: 100,
    maxConcurrentPartitions: 3,
    maxConcurrentBatches: 1,
    commitAfterBatch: true,
  };

export function normalizeKafkaBrokers(
  brokers: string | readonly string[] | undefined,
  fallback: readonly string[] = ['127.0.0.1:9092'],
): string[] {
  const values =
    typeof brokers === 'string' ? brokers.split(',') : (brokers ?? []);
  const normalized = values
    .map((broker) => broker.trim())
    .filter((broker) => broker.length > 0);

  return normalized.length > 0 ? [...new Set(normalized)] : [...fallback];
}

export function createKafkaRetrySettings(
  overrides: Partial<KafkaRetrySettings> = {},
): KafkaRetrySettings {
  const retries = overrides.retries ?? DEFAULT_KAFKA_RETRY_SETTINGS.retries;
  const initialRetryTimeMs =
    overrides.initialRetryTimeMs ??
    DEFAULT_KAFKA_RETRY_SETTINGS.initialRetryTimeMs;
  const maxRetryTimeMs =
    overrides.maxRetryTimeMs ?? DEFAULT_KAFKA_RETRY_SETTINGS.maxRetryTimeMs;

  return {
    retries: Number.isSafeInteger(retries) && retries >= 0 ? retries : 0,
    initialRetryTimeMs:
      Number.isSafeInteger(initialRetryTimeMs) && initialRetryTimeMs > 0
        ? initialRetryTimeMs
        : DEFAULT_KAFKA_RETRY_SETTINGS.initialRetryTimeMs,
    maxRetryTimeMs:
      Number.isSafeInteger(maxRetryTimeMs) && maxRetryTimeMs > 0
        ? maxRetryTimeMs
        : DEFAULT_KAFKA_RETRY_SETTINGS.maxRetryTimeMs,
    factor:
      typeof overrides.factor === 'number' && overrides.factor >= 0
        ? overrides.factor
        : DEFAULT_KAFKA_RETRY_SETTINGS.factor,
  };
}

/**
 * Devuelve problemas de configuración en lugar de lanzar excepciones para que
 * el adaptador pueda decidir si reintenta, degrada o informa el fallo.
 */
export function validateKafkaRuntimeSettings(
  settings: KafkaRuntimeSettings,
): string[] {
  const issues: string[] = [];

  if (!settings.clientId.trim()) {
    issues.push('clientId es obligatorio');
  }
  if (!settings.topic.trim()) {
    issues.push('topic es obligatorio');
  }
  if (!settings.consumerGroupId.trim()) {
    issues.push('consumerGroupId es obligatorio');
  }
  if (
    settings.brokers.length === 0 ||
    settings.brokers.some((broker) => !broker.trim())
  ) {
    issues.push('debe existir al menos un broker valido');
  }
  if (!Number.isSafeInteger(settings.partitions) || settings.partitions < 1) {
    issues.push('partitions debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.replicationFactor) ||
    settings.replicationFactor < 1
  ) {
    issues.push('replicationFactor debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.processing.maxBatchSize) ||
    settings.processing.maxBatchSize < 1
  ) {
    issues.push('maxBatchSize debe ser un entero positivo');
  }
  if (
    !Number.isSafeInteger(settings.processing.maxConcurrentPartitions) ||
    settings.processing.maxConcurrentPartitions < 1
  ) {
    issues.push('maxConcurrentPartitions debe ser un entero positivo');
  }
  if (
    settings.consumer.heartbeatIntervalMs >= settings.consumer.sessionTimeoutMs
  ) {
    issues.push('heartbeatIntervalMs debe ser menor que sessionTimeoutMs');
  }
  if (settings.producer.idempotent && settings.producer.acks !== -1) {
    issues.push('el productor idempotente debe confirmar con acks=-1');
  }

  return issues;
}

// === ARCHIVO: api/src/domain/errors/order-event.errors.ts ===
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

// === ARCHIVO: api/src/domain/ports/order-event-sink.port.ts ===
import type { OrderEventEnvelope } from '../models/order-event.models';

/**
 * Resultado opcional de una publicacion. El contrato permite que un adaptador
 * sencillo resuelva void y que otro exponga coordenadas para observabilidad.
 */
export interface OrderEventPublishReceipt {
  eventId: string;
  orderId: string;
  topic?: string;
  partition?: number;
  offset?: string;
  timestamp?: string;
}

/**
 * Opciones adicionales de publicacion. La clave de particion es orderId por
 * convencion, para conservar el orden de los eventos de una misma orden.
 */
export interface OrderEventPublishOptions {
  partitionKey?: string;
  headers?: Readonly<Record<string, string>>;
  correlationId?: string;
}

/**
 * Puerto de salida para publicar eventos. La aplicacion solo conoce el
 * envelope; la serializacion, los reintentos y el cliente Kafka pertenecen al
 * adaptador de infraestructura.
 *
 * Este archivo solo define el contrato de frontera. La logica de publicacion
 * vive en la pieza de aplicacion (OrderEventPublisher) y en el adaptador de
 * Kafka: aqui no se declara ningun helper ni token de publicacion.
 */
export interface OrderEventSink {
  publish(
    event: OrderEventEnvelope,
    partitionKeyOrOptions?: string | OrderEventPublishOptions,
  ): Promise<OrderEventPublishReceipt | void>;
}

export type OrderEventSinkPort = OrderEventSink;

export const ORDER_EVENT_SINK_PORT = Symbol('ORDER_EVENT_SINK_PORT');
export const ORDER_EVENT_SINK = ORDER_EVENT_SINK_PORT;

// === ARCHIVO: api/src/application/order-event-publisher.ts ===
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

// === ARCHIVO: api/src/infrastructure/kafka/kafka-order-event.producer.ts ===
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

// === ARCHIVO: api/src/domain/ports/order-event-handler.port.ts ===
import type {
  OrderEventEnvelope,
  OrderState,
} from '../models/order-event.models';

export type OrderEventHandlingStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'ignored';

export interface OrderEventHandlingContext {
  readonly topic?: string;
  readonly partition?: number;
  readonly offset?: string;
  readonly receivedAt?: string;
}

export interface OrderEventHandlingResult {
  readonly status: OrderEventHandlingStatus;
  readonly order?: OrderState;
  readonly eventId?: string;
  readonly orderId?: string;
  readonly version?: number;
  readonly reason?: string;
}

/**
 * Puerto de entrada para aplicar un evento ya deserializado. El adaptador de
 * mensajeria entrega el envelope y la implementacion coordina idempotencia,
 * proyeccion y notificacion sin conocer detalles del broker.
 */
export interface OrderEventHandler {
  handle(
    event: OrderEventEnvelope,
    context?: OrderEventHandlingContext,
  ): Promise<OrderEventHandlingResult>;
}

export type OrderEventHandlerPort = OrderEventHandler;
export type OrderEventApplicator = OrderEventHandler;

export const ORDER_EVENT_HANDLER_PORT = Symbol('ORDER_EVENT_HANDLER_PORT');
export const ORDER_EVENT_HANDLER = ORDER_EVENT_HANDLER_PORT;
export const ORDER_EVENT_APPLICATOR = ORDER_EVENT_HANDLER_PORT;

// === ARCHIVO: api/src/domain/ports/order-projection-store.port.ts ===
import type {
  OrderEventEnvelope,
  OrderState,
} from '../models/order-event.models';

export type OrderProjectionApplyStatus =
  | 'processed'
  | 'duplicate'
  | 'stale'
  | 'ignored';

export interface OrderProjectionApplyResult {
  readonly status: OrderProjectionApplyStatus;
  readonly order?: OrderState;
  readonly previousOrder?: OrderState;
  readonly eventId?: string;
  readonly orderId?: string;
  readonly version?: number;
  readonly reason?: string;
}

/**
 * Lecturas de la proyeccion. Los consumidores obtienen copias del estado para
 * que una modificacion externa no altere la version almacenada.
 */
export interface OrderProjectionReader {
  findByOrderId(orderId: string): Promise<OrderState | undefined>;
  findAll(): Promise<OrderState[]>;
}

/**
 * Escritura atomica del evento. La implementacion debe validar la version,
 * descartar duplicados y actualizar el estado en una sola operacion.
 */
export interface OrderProjectionWriter {
  apply(event: OrderEventEnvelope): Promise<OrderProjectionApplyResult>;
}

export interface OrderProjectionStore
  extends OrderProjectionReader,
    OrderProjectionWriter {}

export type OrderProjectionStorePort = OrderProjectionStore;
export type OrderProjectionRepository = OrderProjectionStore;

export const ORDER_PROJECTION_STORE_PORT = Symbol(
  'ORDER_PROJECTION_STORE_PORT',
);
export const ORDER_PROJECTION_STORE = ORDER_PROJECTION_STORE_PORT;
export const ORDER_PROJECTION_REPOSITORY = ORDER_PROJECTION_STORE_PORT;

// === ARCHIVO: api/src/domain/ports/order-update.ports.ts ===
import type { Observable } from 'rxjs';
import type { OrderState } from '../models/order-event.models';

/**
 * Puerto de salida para difundir una orden despues de confirmar su proyeccion.
 * Admite adaptadores sincronicos o basados en promesas sin acoplar el dominio.
 */
export interface OrderUpdatePublisher {
  publish(order: OrderState): void | Promise<void>;
}

/**
 * Puerto de entrada para el canal SSE. Cada suscripcion recibe las ordenes que
 * se publiquen despues de establecer el flujo; el snapshot inicial se obtiene
 * por separado desde OrderProjectionReader.
 */
export interface OrderUpdateSubscriber {
  subscribe(): Observable<OrderState>;
}

/**
 * Handle de una suscripcion activa. Permite liberar recursos cuando el cliente
 * se desconecta o el canal se cierra.
 */
export interface OrderUpdateSubscription {
  unsubscribe(): void;
}

export interface OrderUpdateChannel
  extends OrderUpdatePublisher,
    OrderUpdateSubscriber {}

export type OrderUpdatePublisherPort = OrderUpdatePublisher;
export type OrderUpdateSubscriberPort = OrderUpdateSubscriber;
export type OrderUpdateStream = OrderUpdateSubscriber;

export const ORDER_UPDATE_PUBLISHER_PORT = Symbol(
  'ORDER_UPDATE_PUBLISHER_PORT',
);
export const ORDER_UPDATE_SUBSCRIBER_PORT = Symbol(
  'ORDER_UPDATE_SUBSCRIBER_PORT',
);
export const ORDER_UPDATE_PUBLISHER = ORDER_UPDATE_PUBLISHER_PORT;
export const ORDER_UPDATE_SUBSCRIBER = ORDER_UPDATE_SUBSCRIBER_PORT;

// === ARCHIVO: api/src/domain/ports/order-batch.ports.ts ===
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

// === ARCHIVO: api/src/infrastructure/kafka/kafka-consumer.client.ts ===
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

// === ARCHIVO: api/src/infrastructure/persistence/in-memory-order-projection.store.ts ===
import { Injectable, Logger } from '@nestjs/common';

import type { OrderState } from '../../domain/models/order-event.models';
import type { OrderProjectionStore } from '../../domain/ports/order-projection-store.port';

/**
 * Adaptador en memoria del puerto OrderProjectionStore.
 *
 * La proyeccion guarda el ultimo estado conocido de cada orden y aplica
 * escrituras condicionales por version: un evento duplicado o atrasado nunca
 * pisa un estado mas reciente. Las mutaciones se serializan en una cola para
 * que dos eventos concurrentes no produzcan actualizaciones perdidas.
 *
 * Es deliberadamente local al reto. Para llevar la proyeccion a una base de
 * datos durable basta con implementar el mismo puerto sin tocar la aplicacion.
 */
@Injectable()
export class InMemoryOrderProjectionStore implements OrderProjectionStore {
  private readonly logger = new Logger(InMemoryOrderProjectionStore.name);
  private readonly projections = new Map<string, OrderState>();
  private mutationQueue: Promise<void> = Promise.resolve();

  /**
   * Aplica el estado solo si su version supera a la almacenada.
   * Retorna true cuando la proyeccion cambio y false para duplicados o
   * eventos atrasados, de modo que el consumidor no vuelva a difundirlos.
   */
  async upsert(order: OrderState): Promise<boolean> {
    return this.runExclusive(() => this.applyConditionally(order));
  }

  async apply(order: OrderState): Promise<boolean> {
    return this.upsert(order);
  }

  async compareAndSet(order: OrderState): Promise<boolean> {
    return this.upsert(order);
  }

  /**
   * Persiste respetando la misma regla de version, pero sin exponer el
   * resultado. Util para flujos que solo necesitan dejar el estado asentado.
   */
  async save(order: OrderState): Promise<void> {
    await this.runExclusive(() => {
      this.applyConditionally(order);
    });
  }

  async findByOrderId(orderId: string): Promise<OrderState | undefined> {
    const state = this.projections.get(this.normalizeOrderId(orderId));
    return state ? this.clone(state) : undefined;
  }

  async findById(orderId: string): Promise<OrderState | undefined> {
    return this.findByOrderId(orderId);
  }

  async findAll(): Promise<OrderState[]> {
    return this.currentSnapshot();
  }

  async snapshot(): Promise<OrderState[]> {
    return this.currentSnapshot();
  }

  async has(orderId: string): Promise<boolean> {
    return this.projections.has(this.normalizeOrderId(orderId));
  }

  async count(): Promise<number> {
    return this.projections.size;
  }

  get size(): number {
    return this.projections.size;
  }

  async remove(orderId: string): Promise<boolean> {
    return this.runExclusive(() => this.projections.delete(this.normalizeOrderId(orderId)));
  }

  async clear(): Promise<void> {
    await this.runExclusive(() => {
      this.projections.clear();
    });
  }

  private applyConditionally(order: OrderState): boolean {
    const candidate = this.normalize(order);
    const current = this.projections.get(candidate.orderId);

    if (current && candidate.version <= current.version) {
      this.logger.debug(
        `Evento ignorado para la orden ${candidate.orderId}: la version ` +
          `${candidate.version} no supera la version vigente ${current.version}`,
      );
      return false;
    }

    this.projections.set(candidate.orderId, this.clone(candidate));
    return true;
  }

  private normalize(order: OrderState): OrderState {
    if (!order || typeof order !== 'object') {
      throw new TypeError('La proyeccion requiere un estado de orden valido');
    }

    const orderId = this.normalizeOrderId(order.orderId);
    const status = typeof order.status === 'string' ? order.status.trim() : '';

    if (!status) {
      throw new TypeError(`La orden ${orderId} no informa un estado valido`);
    }

    if (!Number.isSafeInteger(order.version) || order.version < 0) {
      throw new TypeError(`La orden ${orderId} no informa una version valida`);
    }

    return {
      orderId,
      status,
      version: order.version,
      updatedAt: this.normalizeTimestamp(order.updatedAt),
      customerName: this.optionalText(order.customerName),
      totalAmount: this.optionalAmount(order.totalAmount),
      currency: this.optionalCurrency(order.currency),
    };
  }

  private normalizeOrderId(orderId: string): string {
    const normalized = typeof orderId === 'string' ? orderId.trim() : '';

    if (!normalized) {
      throw new TypeError('El orderId es obligatorio para operar la proyeccion');
    }

    return normalized;
  }

  private normalizeTimestamp(value: string | undefined): string {
    return typeof value === 'string' && value.trim().length > 0
      ? value
      : new Date().toISOString();
  }

  private optionalText(value: string | undefined): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }

  private optionalAmount(value: number | undefined): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }

  private optionalCurrency(value: string | undefined): string | undefined {
    const normalized = this.optionalText(value);
    return normalized ? normalized.toUpperCase() : undefined;
  }

  private currentSnapshot(): OrderState[] {
    return [...this.projections.values()]
      .map((state) => this.clone(state))
      .sort((left, right) => left.orderId.localeCompare(right.orderId));
  }

  private clone(state: OrderState): OrderState {
    return { ...state };
  }

  private runExclusive<T>(operation: () => T): Promise<T> {
    const result = this.mutationQueue.then(operation, operation);
    this.mutationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}

// === ARCHIVO: api/src/infrastructure/streaming/in-memory-order-update.bus.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Injectable, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';

import type {
  OrderState,
  OrderStreamFrame,
} from '../../domain/models/order-event.models';
import type {
  OrderUpdatePublisher,
  OrderUpdateSubscription,
} from '../../domain/ports/order-update.ports';

export type OrderUpdateListener = (frame: OrderStreamFrame) => void;

const SNAPSHOT_FRAME_TYPE = 'snapshot';
const ORDER_CREATED_FRAME_TYPE = 'order-created';
const ORDER_UPDATED_FRAME_TYPE = 'order-updated';
const ORDER_CANCELLED_FRAME_TYPE = 'order-cancelled';

interface OrderSubscriber {
  listener: OrderUpdateListener;
  ready: boolean;
  closed: boolean;
  pending: OrderStreamFrame[];
}

/**
 * Suscripcion concreta devuelta por el bus. Es idempotente: multiples llamadas
 * a unsubscribe liberan el listener una sola vez.
 */
export class InMemoryOrderUpdateSubscription implements OrderUpdateSubscription {
  private active = true;

  constructor(private readonly release: () => void) {}

  get closed(): boolean {
    return !this.active;
  }

  get isClosed(): boolean {
    return !this.active;
  }

  unsubscribe(): void {
    if (!this.active) {
      return;
    }

    this.active = false;
    this.release();
  }

  close(): void {
    this.unsubscribe();
  }
}

/**
 * Bus en memoria para la difusion de actualizaciones hacia clientes SSE.
 *
 * Cada suscriptor recibe primero un snapshot con la proyeccion conocida y
 * luego los frames en vivo. Mientras el snapshot viaja, los eventos nuevos se
 * acumulan para no invertir el orden. Los listeners que fallan o se
 * desconectan se retiran del conjunto para evitar suscripciones huerfanas.
 *
 * La publicacion de eventos de dominio no vive aqui: este bus solo difunde
 * frames a los suscriptores locales.
 */
@Injectable()
export class InMemoryOrderUpdateBus implements OrderUpdatePublisher {
  private readonly logger = new Logger(InMemoryOrderUpdateBus.name);
  private readonly subscribers = new Set<OrderSubscriber>();
  private readonly latestOrders = new Map<string, OrderState>();

  subscribe(listener: OrderUpdateListener): OrderUpdateSubscription {
    if (typeof listener !== 'function') {
      throw new TypeError('El suscriptor SSE debe proveer una funcion de escucha');
    }

    const subscriber: OrderSubscriber = {
      listener,
      ready: false,
      closed: false,
      pending: [],
    };
    const initialSnapshot = this.createSnapshotFrame();

    this.subscribers.add(subscriber);

    const subscription = new InMemoryOrderUpdateSubscription(() => {
      this.release(subscriber);
    });

    void Promise.resolve()
      .then(() => {
        if (subscriber.closed) {
          return;
        }

        this.emit(subscriber, initialSnapshot);
        subscriber.ready = true;

        const pendingFrames = subscriber.pending;
        subscriber.pending = [];

        for (const frame of pendingFrames) {
          if (subscriber.closed) {
            break;
          }
          this.emit(subscriber, frame);
        }
      })
      .catch((error: unknown) => {
        this.logger.warn(
          `No fue posible entregar el snapshot SSE: ${this.describe(error)}`,
        );
        this.release(subscriber);
      });

    return subscription;
  }

  /**
   * Acepta tanto un estado de orden como un frame ya construido. Esto permite
   * que la aplicacion publique actualizaciones simples sin conocer el formato
   * de transporte y que casos avanzados emitan frames personalizados.
   */
  publish(update: OrderState | OrderStreamFrame): void {
    throw new Error('TODO(reto): publish');
  }

  publishOrder(order: OrderState): void {
    this.publish(order);
  }

  publishOrderCreated(order: OrderState): void {
    this.rememberOrder(order);
    this.broadcast(this.createOrderFrame(ORDER_CREATED_FRAME_TYPE, order));
  }

  publishOrderCancelled(order: OrderState): void {
    this.rememberOrder(order);
    this.broadcast(this.createOrderFrame(ORDER_CANCELLED_FRAME_TYPE, order));
  }

  publishSnapshot(orders: readonly OrderState[]): void {
    this.latestOrders.clear();

    for (const order of orders) {
      this.rememberOrder(order);
    }

    this.broadcast(this.createSnapshotFrame());
  }

  broadcast(frame: OrderStreamFrame): void {
    if (!frame || typeof frame !== 'object') {
      return;
    }

    for (const subscriber of [...this.subscribers]) {
      if (subscriber.closed) {
        continue;
      }

      if (!subscriber.ready) {
        subscriber.pending.push(frame);
        continue;
      }

      this.emit(subscriber, frame);
    }
  }

  stream(): Observable<OrderStreamFrame> {
    return new Observable<OrderStreamFrame>((subscriber) => {
      const subscription = this.subscribe((frame) => subscriber.next(frame));

      return () => {
        subscription.unsubscribe();
        subscriber.complete();
      };
    });
  }

  asObservable(): Observable<OrderStreamFrame> {
    return this.stream();
  }

  currentSnapshot(): OrderState[] {
    return [...this.latestOrders.values()]
      .map((order) => ({ ...order }))
      .sort((left, right) => left.orderId.localeCompare(right.orderId));
  }

  get subscriberCount(): number {
    return this.subscribers.size;
  }

  closeAll(): void {
    for (const subscriber of [...this.subscribers]) {
      this.release(subscriber);
    }
  }

  private emit(subscriber: OrderSubscriber, frame: OrderStreamFrame): void {
    if (subscriber.closed) {
      return;
    }

    try {
      subscriber.listener(frame);
    } catch (error) {
      this.logger.warn(
        `Suscriptor SSE retirado tras un error de entrega: ${this.describe(error)}`,
      );
      this.release(subscriber);
    }
  }

  private release(subscriber: OrderSubscriber): void {
    subscriber.closed = true;
    subscriber.pending = [];
    this.subscribers.delete(subscriber);
  }

  private rememberFrame(frame: OrderStreamFrame): void {
    if (frame.order) {
      this.rememberOrder(frame.order);
    }

    for (const order of frame.orders ?? []) {
      this.rememberOrder(order);
    }
  }

  private rememberOrder(order: OrderState): void {
    if (!order || typeof order.orderId !== 'string' || order.orderId.trim().length === 0) {
      return;
    }

    this.latestOrders.set(order.orderId, { ...order });
  }

  private createSnapshotFrame(): OrderStreamFrame {
    return {
      type: SNAPSHOT_FRAME_TYPE,
      orders: this.currentSnapshot(),
      sentAt: new Date().toISOString(),
    };
  }

  private createOrderFrame(type: string, order: OrderState): OrderStreamFrame {
    return {
      type,
      order: { ...order },
      sentAt: new Date().toISOString(),
    };
  }

  private isStreamFrame(
    value: OrderState | OrderStreamFrame,
  ): value is OrderStreamFrame {
    return (
      typeof (value as OrderStreamFrame).type === 'string' &&
      typeof (value as OrderStreamFrame).sentAt === 'string'
    );
  }

  private describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}

// === ARCHIVO: api/src/interfaces/http/dto/order-http.dto.ts ===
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

// === ARCHIVO: api/src/interfaces/http/orders.controller.ts ===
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

// === ARCHIVO: api/src/interfaces/http/order-events.controller.ts ===
import {
  Controller,
  Get,
  Inject,
  Logger,
  Optional,
  Req,
  Res,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import type { Request, Response } from 'express';

import {
  OrderState,
  OrderStreamFrame,
} from '../../domain/models/order-event.models';
import { OrderProjectionStore } from '../../domain/ports/order-projection-store.port';
import { OrderUpdateSubscription } from '../../domain/ports/order-update.ports';
import * as orderProjectionStorePort from '../../domain/ports/order-projection-store.port';
import * as orderUpdatePorts from '../../domain/ports/order-update.ports';

type UnknownRecord = Record<string, unknown>;
type Cleanup = () => void;
type UpdateListener = (payload: unknown) => void;

const HEARTBEAT_INTERVAL_MS = 15_000;
const SNAPSHOT_METHODS = [
  'snapshot',
  'getSnapshot',
  'findAll',
  'getAll',
  'getOrders',
  'listOrders',
  'list',
  'orders',
  'current',
  'currentState',
  'values',
  'all',
] as const;
const SUBSCRIBE_METHODS = [
  'subscribe',
  'subscribeToUpdates',
  'subscribeOrders',
  'onUpdate',
  'listen',
  'observe',
] as const;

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
  return undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

function noop(): void {
  return undefined;
}

function isInjectionToken(value: unknown): value is string | symbol | Function {
  return (
    typeof value === 'string' ||
    typeof value === 'symbol' ||
    typeof value === 'function'
  );
}

/**
 * Resuelve el token que el módulo usa para registrar un puerto. Las
 * constantes de inyección viajan en el mismo archivo del puerto, por lo que
 * se elige la primera exportación compatible con el nombre esperado.
 */
function discoverInjectionToken(
  moduleExports: object,
  namePattern: RegExp,
  fallback: symbol,
): string | symbol | Function {
  const exportsRecord = moduleExports as UnknownRecord;
  for (const [name, value] of Object.entries(exportsRecord)) {
    if (namePattern.test(name) && isInjectionToken(value)) {
      return value;
    }
  }
  for (const value of Object.values(exportsRecord)) {
    if (typeof value === 'symbol') {
      return value;
    }
  }
  return fallback;
}

const ORDER_UPDATE_SUBSCRIPTION_TOKEN = discoverInjectionToken(
  orderUpdatePorts,
  /(UPDATE|SUBSCRIPTION|STREAM|BUS)/i,
  Symbol('ORDER_UPDATE_SUBSCRIPTION'),
);

const ORDER_PROJECTION_STORE_TOKEN = discoverInjectionToken(
  orderProjectionStorePort,
  /(PROJECTION|STORE|REPOSITORY)/i,
  Symbol('ORDER_PROJECTION_STORE'),
);

function toCleanup(value: unknown): Cleanup | undefined {
  if (typeof value === 'function') {
    return value as Cleanup;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  if (typeof value.unsubscribe === 'function') {
    return () => {
      (value.unsubscribe as () => void).call(value);
    };
  }
  if (typeof value.close === 'function') {
    return () => {
      (value.close as () => void).call(value);
    };
  }
  if (typeof value.dispose === 'function') {
    return () => {
      (value.dispose as () => void).call(value);
    };
  }
  return undefined;
}

function toOrderState(value: unknown): OrderState | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const source = isRecord(value.state)
    ? value.state
    : isRecord(value.order)
      ? value.order
      : value;
  const orderId =
    readString(source.orderId) ??
    readString(source.id) ??
    readString(source.order_id);
  if (!orderId) {
    return undefined;
  }

  const state: OrderState = {
    orderId,
    status: readString(source.status) ?? 'UNKNOWN',
    version: readVersion(source.version) ?? 0,
    updatedAt:
      readString(source.updatedAt) ??
      readString(source.occurredAt) ??
      nowIso(),
  };

  const customerName = readString(source.customerName);
  if (customerName !== undefined) {
    state.customerName = customerName;
  }
  const totalAmount = readAmount(source.totalAmount);
  if (totalAmount !== undefined) {
    state.totalAmount = totalAmount;
  }
  const currency = readString(source.currency);
  if (currency !== undefined) {
    state.currency = currency;
  }

  return state;
}

function toOrderStateList(value: unknown): OrderState[] {
  const rawItems = Array.isArray(value)
    ? value
    : value instanceof Map
      ? Array.from(value.values())
      : isRecord(value) && Array.isArray(value.orders)
        ? value.orders
        : [];

  const states: OrderState[] = [];
  for (const item of rawItems) {
    const state = toOrderState(item);
    if (state) {
      states.push(state);
    }
  }
  return states;
}

/**
 * Adaptador de entrada SSE. Envía primero el snapshot de la proyección y
 * luego difunde cada actualización. Al cerrarse la conexión libera la
 * suscripción, el heartbeat y la respuesta HTTP.
 */
@Controller('orders')
export class OrderEventsController {
  private readonly logger = new Logger(OrderEventsController.name);
  private resolvedProjectionStore?: OrderProjectionStore;
  private resolvedUpdateSource?: OrderUpdateSubscription;

  constructor(
    @Optional()
    @Inject(ORDER_PROJECTION_STORE_TOKEN)
    private readonly projectionStore?: OrderProjectionStore,
    @Optional()
    @Inject(ORDER_UPDATE_SUBSCRIPTION_TOKEN)
    private readonly updateSource?: OrderUpdateSubscription,
    @Optional()
    private readonly moduleRef?: ModuleRef,
  ) {}

  @Get('stream')
  async streamOrders(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    response.status(200);
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    if (typeof response.flushHeaders === 'function') {
      response.flushHeaders();
    }
    response.write('retry: 3000\n\n');

    let closed = false;
    let live = false;
    const pendingFrames: OrderStreamFrame[] = [];
    let detachUpdates: Cleanup = noop;

    const cleanup = (): void => {
      if (closed) {
        return;
      }
      closed = true;
      clearInterval(heartbeat);
      detachUpdates();
      if (!response.writableEnded) {
        response.end();
      }
    };

    const heartbeat = setInterval(() => {
      if (closed || response.writableEnded || response.destroyed) {
        return;
      }
      response.write(`: keep-alive ${Date.now()}\n\n`);
    }, HEARTBEAT_INTERVAL_MS);
    if (typeof heartbeat.unref === 'function') {
      heartbeat.unref();
    }

    request.on('close', cleanup);
    request.on('aborted', cleanup);
    response.on('close', cleanup);
    response.on('error', cleanup);

    try {
      detachUpdates = await this.attachOrderUpdates((payload) => {
        if (closed) {
          return;
        }
        const frame = this.toUpdateFrame(payload);
        if (!frame) {
          return;
        }
        if (!live) {
          pendingFrames.push(frame);
          return;
        }
        this.writeFrame(response, frame, () => closed);
      });
    } catch (error) {
      this.logger.warn(
        `Order update subscription could not be opened: ${this.errorMessage(error)}`,
      );
      this.writeFrame(
        response,
        {
          type: 'error',
          message: 'Realtime updates are temporarily unavailable',
          sentAt: nowIso(),
        },
        () => closed,
      );
    }

    const snapshot = await this.readSnapshot();
    if (closed) {
      cleanup();
      return;
    }

    this.writeFrame(
      response,
      {
        type: 'snapshot',
        orders: snapshot,
        sentAt: nowIso(),
      },
      () => closed,
    );

    live = true;
    while (pendingFrames.length > 0 && !closed) {
      const frame = pendingFrames.shift();
      if (frame) {
        this.writeFrame(response, frame, () => closed);
      }
    }
  }

  private async readSnapshot(): Promise<OrderState[]> {
    const store = this.resolveProjectionStore();
    if (!store) {
      return [];
    }

    try {
      const snapshot = await this.invokeFirst(store, SNAPSHOT_METHODS);
      return toOrderStateList(snapshot);
    } catch (error) {
      this.logger.warn(
        `Order snapshot could not be read: ${this.errorMessage(error)}`,
      );
      return [];
    }
  }

  /**
   * El puerto de actualizaciones puede exponerse como Observable, EventEmitter
   * o una función de suscripción. Se adapta el contrato sin acoplar el
   * controlador a una implementación concreta.
   */
  private async attachOrderUpdates(
    listener: UpdateListener,
  ): Promise<Cleanup> {
    const source = this.resolveUpdateSource();
    if (source === undefined || source === null) {
      return noop;
    }

    if (typeof source === 'function') {
      return (await this.subscribeWith(source as unknown, listener, undefined)) ?? noop;
    }

    for (const methodName of SUBSCRIBE_METHODS) {
      const method = this.readMethod(source, methodName);
      if (!method) {
        continue;
      }
      const cleanup = await this.subscribeWith(method, listener, source);
      if (cleanup) {
        return cleanup;
      }
    }

    const eventEmitterMethod =
      this.readMethod(source, 'on') ?? this.readMethod(source, 'addListener');
    if (eventEmitterMethod) {
      for (const eventName of [
        'order.updated',
        'order',
        'orders',
        'update',
        'message',
      ]) {
        try {
          eventEmitterMethod.call(source, eventName, listener);
          const off =
            this.readMethod(source, 'off') ??
            this.readMethod(source, 'removeListener');
          return off
            ? () => {
                off.call(source, eventName, listener);
              }
            : noop;
        } catch {
          continue;
        }
      }
    }

    return noop;
  }

  private async subscribeWith(
    method: unknown,
    listener: UpdateListener,
    scope: unknown,
  ): Promise<Cleanup | undefined> {
    if (typeof method !== 'function') {
      return undefined;
    }

    try {
      const result = await (
        method as (callback: UpdateListener) => unknown
      ).call(scope, listener);
      return toCleanup(result) ?? noop;
    } catch {
      try {
        const result = await (
          method as (observer: {
            next: UpdateListener;
            error: (error: unknown) => void;
            complete: () => void;
          }) => unknown
        ).call(scope, {
          next: listener,
          error: (error: unknown) =>
            this.logger.warn(
              `Order update stream failed: ${this.errorMessage(error)}`,
            ),
          complete: noop,
        });
        return toCleanup(result) ?? noop;
      } catch {
        return undefined;
      }
    }
  }

  private toUpdateFrame(payload: unknown): OrderStreamFrame | undefined {
    if (isRecord(payload) && typeof payload.type === 'string') {
      const frame: OrderStreamFrame = {
        type: payload.type,
        sentAt: readString(payload.sentAt) ?? nowIso(),
      };
      const order = toOrderState(payload.order);
      if (order) {
        frame.order = order;
      }
      const orders = toOrderStateList(payload.orders);
      if (orders.length > 0) {
        frame.orders = orders;
      }
      const message = readString(payload.message);
      if (message !== undefined) {
        frame.message = message;
      }
      return frame;
    }

    const order = toOrderState(payload);
    if (!order) {
      return undefined;
    }

    return {
      type: 'order.updated',
      order,
      sentAt: nowIso(),
    };
  }

  private writeFrame(
    response: Response,
    frame: OrderStreamFrame,
    isClosed: () => boolean,
  ): void {
    if (isClosed() || response.writableEnded || response.destroyed) {
      return;
    }
    response.write(`data: ${JSON.stringify(frame)}\n\n`);
  }

  private resolveProjectionStore(): OrderProjectionStore | undefined {
    if (this.projectionStore) {
      return this.projectionStore;
    }
    if (this.resolvedProjectionStore) {
      return this.resolvedProjectionStore;
    }

    this.resolvedProjectionStore = this.resolveFromPortModule(
      orderProjectionStorePort,
      /(PROJECTION|STORE|REPOSITORY)/i,
    ) as OrderProjectionStore | undefined;
    return this.resolvedProjectionStore;
  }

  private resolveUpdateSource(): OrderUpdateSubscription | undefined {
    if (this.updateSource) {
      return this.updateSource;
    }
    if (this.resolvedUpdateSource) {
      return this.resolvedUpdateSource;
    }

    this.resolvedUpdateSource = this.resolveFromPortModule(
      orderUpdatePorts,
      /(UPDATE|SUBSCRIPTION|STREAM|BUS)/i,
    ) as OrderUpdateSubscription | undefined;
    return this.resolvedUpdateSource;
  }

  private resolveFromPortModule(
    moduleExports: object,
    namePattern: RegExp,
  ): unknown {
    if (!this.moduleRef) {
      return undefined;
    }

    const exportsRecord = moduleExports as UnknownRecord;
    const candidates: unknown[] = [];
    for (const [name, value] of Object.entries(exportsRecord)) {
      if (namePattern.test(name) && isInjectionToken(value)) {
        candidates.push(value);
      }
    }
    for (const value of Object.values(exportsRecord)) {
      if (isInjectionToken(value) && !candidates.includes(value)) {
        candidates.push(value);
      }
    }

    for (const token of candidates) {
      try {
        const resolved = this.moduleRef.get(
          token as string | symbol | Function,
          { strict: false },
        );
        if (resolved !== undefined && resolved !== null) {
          return resolved;
        }
      } catch {
        continue;
      }
    }
    return undefined;
  }

  private readMethod(
    target: unknown,
    methodName: string,
  ): ((...args: unknown[]) => unknown) | undefined {
    if (!isRecord(target) && typeof target !== 'function') {
      return undefined;
    }
    const candidate = (target as UnknownRecord)[methodName];
    return typeof candidate === 'function'
      ? (candidate as (...args: unknown[]) => unknown)
      : undefined;
  }

  private async invokeFirst(
    target: unknown,
    methodNames: readonly string[],
  ): Promise<unknown> {
    if (Array.isArray(target)) {
      return target;
    }

    for (const methodName of methodNames) {
      const method = this.readMethod(target, methodName);
      if (!method) {
        continue;
      }
      try {
        return await method.call(target);
      } catch {
        continue;
      }
    }
    return undefined;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}

// === ARCHIVO: api/src/infrastructure/kafka/kafka-producer.client.ts ===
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

// === ARCHIVO: api/src/interfaces/http/http-exception.filter.ts ===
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

// === ARCHIVO: api/src/infrastructure/kafka/kafka-order-event.consumer.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
} from '../../domain/models/order-batch.models';
import type { OrderEventEnvelope } from '../../domain/models/order-event.models';
import { OrderEventConsumerConnectionError } from '../../domain/errors/order-event.errors';
import {
  ORDER_OFFSET_COMMITTER_TOKEN,
  OffsetCommitterLike,
  PartitionedOrderEventProcessor,
} from '../../application/partitioned-order-event-processor';
import { KafkaConsumerClient } from './kafka-consumer.client';

@Injectable()
export class KafkaOrderEventConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaOrderEventConsumer.name);
  private running = false;

  constructor(
    @Optional() private readonly consumerClient?: KafkaConsumerClient,
    @Optional() private readonly batchProcessor?: PartitionedOrderEventProcessor,
    @Optional()
    @Inject(ORDER_OFFSET_COMMITTER_TOKEN)
    private readonly offsetCommitter?: OffsetCommitterLike,
  ) {}

  onModuleInit(): void {
    void this.start().catch((error: unknown) => {
      const connectionError = new OrderEventConsumerConnectionError(
        'Kafka consumer failed to start',
        { cause: error },
      );
      this.logger.error(connectionError.message);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.stop();
  }

  onApplicationBootstrap(): void {
    this.onModuleInit();
  }

  onApplicationShutdown(): Promise<void> {
    throw new Error('TODO(reto): onApplicationShutdown');
  }

  async start<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): start');
  }

  async startConsuming<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): startConsuming');
  }

  async consume<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): consume');
  }

  async run<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): run');
  }

  async connect<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): connect');
  }

  async stop<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): stop');
  }

  async disconnect<TResult = void>(): Promise<TResult> {
    throw new Error('TODO(reto): disconnect');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleBatch');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async consumeBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): consumeBatch');
  }

  isRunning(): boolean {
    return this.running;
  }
}

export {
  KafkaOrderEventConsumer as KafkaOrderEventsConsumer,
  KafkaOrderEventConsumer as OrderEventConsumer,
};
export default KafkaOrderEventConsumer;

// === ARCHIVO: api/src/application/order-event-stream.service.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Injectable, Optional } from '@nestjs/common';
import type { Observable } from 'rxjs';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
} from '../domain/models/order-batch.models';
import type {
  OrderEventEnvelope,
  OrderState,
  OrderStreamFrame,
} from '../domain/models/order-event.models';
import type { OrderEventHandler } from '../domain/ports/order-event-handler.port';
import type { OrderProjectionStore } from '../domain/ports/order-projection-store.port';
import type { OrderUpdatePublisher } from '../domain/ports/order-update.ports';

export type OrderEventStreamHandlerContract = OrderEventHandler;

@Injectable()
export class OrderEventStreamService {
  constructor(
    @Optional() private readonly projectionStore?: OrderProjectionStore,
    @Optional() private readonly updatePublisher?: OrderUpdatePublisher,
  ) {}

  async handle<TResult = OrderState>(
    _event: OrderEventEnvelope,
  ): Promise<TResult> {
    // TODO(reto): validar la version, ignorar duplicados y eventos atrasados,
    // persistir primero la proyeccion y difundir despues la actualizacion.
    throw new Error('OrderEventStreamService.handle is not implemented');
  }

  async handleEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleEvent');
  }

  async applyEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): applyEvent');
  }

  async processEvent<TResult = OrderState>(
    event: OrderEventEnvelope,
  ): Promise<TResult> {
    throw new Error('TODO(reto): processEvent');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    _batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    // TODO(reto): procesar el lote sin duplicar actualizaciones y conservar
    // el orden por orderId antes de confirmar el resultado agregado.
    throw new Error('OrderEventStreamService.handleBatch is not implemented');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async process<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): process');
  }

  async getSnapshot<TResult = OrderState[]>(): Promise<TResult> {
    // TODO(reto): leer la proyeccion persistida para construir el snapshot SSE.
    throw new Error('OrderEventStreamService.getSnapshot is not implemented');
  }

  async getCurrentOrders<TResult = OrderState[]>(): Promise<TResult> {
    throw new Error('TODO(reto): getCurrentOrders');
  }

  stream<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    // TODO(reto): emitir primero el snapshot y luego las actualizaciones
    // publicadas, liberando recursos cuando el cliente se desconecte.
    throw new Error('OrderEventStreamService.stream is not implemented');
  }

  getOrderStream<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    throw new Error('TODO(reto): getOrderStream');
  }

  streamOrders<TFrame = OrderStreamFrame>(): Observable<TFrame> {
    throw new Error('TODO(reto): streamOrders');
  }
}

export {
  OrderEventStreamService as OrderEventsStreamService,
  OrderEventStreamService as OrderEventStreamingService,
};
export default OrderEventStreamService;

// === ARCHIVO: api/src/application/partitioned-order-event-processor.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  OrderEventBatch,
  OrderEventBatchResult,
  OrderProcessingLimits,
} from '../domain/models/order-batch.models';
import type { OrderEventEnvelope } from '../domain/models/order-event.models';
import type { OrderBatchHandler } from '../domain/ports/order-batch.ports';
import type { OrderEventHandler } from '../domain/ports/order-event-handler.port';

export type PartitionedOrderEventProcessorContract = OrderBatchHandler;

/**
 * Forma minima que necesita el procesador para confirmar offsets. Se declara
 * de forma estructural y amplia para aceptar cualquier adaptador de commit.
 */
export interface OffsetCommitterLike {
  commit(...args: unknown[]): unknown;
}

export const ORDER_EVENT_HANDLER_TOKEN = 'ORDER_EVENT_HANDLER';
export const ORDER_OFFSET_COMMITTER_TOKEN = 'ORDER_OFFSET_COMMITTER';
export const ORDER_PROCESSING_LIMITS_TOKEN = 'ORDER_PROCESSING_LIMITS';

@Injectable()
export class PartitionedOrderEventProcessor {
  constructor(
    @Optional()
    @Inject(ORDER_EVENT_HANDLER_TOKEN)
    private readonly orderEventHandler?: OrderEventHandler,
    @Optional()
    @Inject(ORDER_OFFSET_COMMITTER_TOKEN)
    private readonly offsetCommitter?: OffsetCommitterLike,
    @Optional()
    @Inject(ORDER_PROCESSING_LIMITS_TOKEN)
    private readonly processingLimits?: OrderProcessingLimits,
  ) {}

  async process<TResult = OrderEventBatchResult>(
    _batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    // TODO(reto): particionar por orderId, ordenar por offset, limitar la
    // concurrencia y confirmar unicamente los lotes procesados con exito.
    throw new Error('PartitionedOrderEventProcessor.process is not implemented');
  }

  async processBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processBatch');
  }

  async handle<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handle');
  }

  async handleBatch<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): handleBatch');
  }

  async processPartition<TResult = OrderEventBatchResult>(
    batch: OrderEventBatch | readonly OrderEventEnvelope[],
  ): Promise<TResult> {
    throw new Error('TODO(reto): processPartition');
  }
}

export {
  PartitionedOrderEventProcessor as OrderEventBatchProcessor,
  PartitionedOrderEventProcessor as PartitionedOrderEventBatchProcessor,
  PartitionedOrderEventProcessor as OrderEventBatchHandler,
};
export default PartitionedOrderEventProcessor;

// === ARCHIVO: api/src/main.ts ===
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './interfaces/http/http-exception.filter';

const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGINS = ['http://localhost:4200', 'http://127.0.0.1:4200'];

function readPort(rawValue: string | undefined): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return DEFAULT_PORT;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : DEFAULT_PORT;
}

function readCorsOrigins(rawValue: string | undefined): string[] {
  if (rawValue === undefined || rawValue.trim() === '') {
    return DEFAULT_CORS_ORIGINS;
  }

  const origins = rawValue
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
}

/**
 * Punto de entrada HTTP del monitor de ordenes. Solo configura el servidor:
 * las rutas quedan en la raiz para coincidir con el contrato compartido con el
 * cliente (/orders, /orders/{orderId}/status, /orders/stream). Las conexiones a
 * Kafka se inician en segundo plano dentro de sus adaptadores para que la API
 * quede escuchando aunque el broker no este disponible.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });

  const port = readPort(process.env.PORT);
  const corsOrigins = readCorsOrigins(process.env.CORS_ORIGINS);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Cache-Control',
      'Last-Event-ID',
    ],
    exposedHeaders: ['Content-Type', 'Cache-Control'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  await app.listen(port);
}

void bootstrap().catch((error: unknown) => {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
  // eslint-disable-next-line no-console
  console.error(`No fue posible iniciar el servidor HTTP: ${detail}`);
  process.exitCode = 1;
});

// === ARCHIVO: api/src/app.module.ts ===
import { Module } from '@nestjs/common';

import { OrderEventsModule } from './order-events.module';

/**
 * Modulo raiz de la aplicacion.
 *
 * La arquitectura sigue puertos y adaptadores: el dominio define los contratos,
 * la aplicacion orquesta los casos de uso y la infraestructura implementa Kafka
 * y la proyeccion en memoria. Este modulo no conoce clientes, brokers ni detalles
 * de transporte; solo compone el modulo funcional para que el punto de entrada
 * pueda arrancar el servidor HTTP sin acoplarse a la infraestructura.
 */
@Module({
  imports: [OrderEventsModule],
})
export class AppModule {}

// === ARCHIVO: api/src/order-events.module.ts ===
import { Module, type Provider } from '@nestjs/common';

import { OrderEventPublisher } from './application/order-event-publisher';
import { OrderEventStreamService } from './application/order-event-stream.service';
import { PartitionedOrderEventProcessor } from './application/partitioned-order-event-processor';
import type { OrderProcessingLimits } from './domain/models/order-batch.models';
import { ORDER_EVENT_SINK_PORT } from './domain/ports/order-event-sink.port';
import * as orderProjectionStorePort from './domain/ports/order-projection-store.port';
import * as orderUpdatePort from './domain/ports/order-update.ports';
import { KafkaConsumerClient } from './infrastructure/kafka/kafka-consumer.client';
import { KafkaOrderEventConsumer } from './infrastructure/kafka/kafka-order-event.consumer';
import { KafkaOrderEventProducer } from './infrastructure/kafka/kafka-order-event.producer';
import { KafkaProducerClient } from './infrastructure/kafka/kafka-producer.client';
import { InMemoryOrderProjectionStore } from './infrastructure/persistence/in-memory-order-projection.store';
import { InMemoryOrderUpdateBus } from './infrastructure/streaming/in-memory-order-update.bus';
import { OrderEventsController } from './interfaces/http/order-events.controller';
import { OrdersController } from './interfaces/http/orders.controller';

type InjectionToken = string | symbol;
type StreamServiceParams = ConstructorParameters<typeof OrderEventStreamService>;

/**
 * Tokens propios del modulo. Los alias dinamicos permiten enlazar los mismos
 * adaptadores si los puertos publican sus tokens con otra convencion.
 */
export const ORDER_PROJECTION_STORE_PROVIDER = Symbol('ORDER_PROJECTION_STORE_PROVIDER');
export const ORDER_UPDATE_STREAM_PROVIDER = Symbol('ORDER_UPDATE_STREAM_PROVIDER');

function readPositiveInteger(rawValue: string | undefined, fallback: number): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Limites de procesamiento con valores locales por defecto. Se leen al construir
 * el modulo y nunca lanzan: una variable ausente o invalida usa el fallback.
 */
function buildProcessingLimits(): OrderProcessingLimits {
  return {
    maxBatchSize: readPositiveInteger(process.env.KAFKA_MAX_BATCH_SIZE, 100),
    maxConcurrentPartitions: readPositiveInteger(
      process.env.KAFKA_MAX_CONCURRENT_PARTITIONS,
      3,
    ),
    maxConcurrentBatches: readPositiveInteger(
      process.env.KAFKA_MAX_CONCURRENT_BATCHES,
      1,
    ),
    maxRetries: readPositiveInteger(process.env.KAFKA_CONSUMER_RETRIES, 5),
  };
}

function findExportedToken(
  moduleExports: object,
  candidateNames: readonly string[],
): InjectionToken | undefined {
  const exportsRecord = moduleExports as Record<string, unknown>;

  for (const name of candidateNames) {
    const value = exportsRecord[name];
    if (typeof value === 'string' || typeof value === 'symbol') {
      return value;
    }
  }

  return undefined;
}

function uniqueTokens(
  tokens: readonly (InjectionToken | undefined)[],
): InjectionToken[] {
  const defined = tokens.filter(
    (token): token is InjectionToken => token !== undefined,
  );
  return [...new Set(defined)];
}

/**
 * Registra alias sin acoplar el modulo a un nombre de token especifico. Si el
 * puerto no publica token, los proveedores por clase y los tokens propios siguen
 * dejando disponible la misma instancia para controladores y casos de uso.
 */
function aliasProviders(
  tokens: readonly InjectionToken[],
  target: unknown,
): Provider[] {
  return tokens.map((token) => ({ provide: token, useExisting: target }) as Provider);
}

const projectionTokens = uniqueTokens([
  findExportedToken(orderProjectionStorePort, [
    'ORDER_PROJECTION_STORE_TOKEN',
    'ORDER_PROJECTION_STORE',
    'ORDER_PROJECTION_STORE_PORT',
    'ORDER_PROJECTION_REPOSITORY',
  ]),
  'ORDER_PROJECTION_STORE_TOKEN',
  Symbol.for('ORDER_PROJECTION_STORE_TOKEN'),
]);

const updateTokens = uniqueTokens([
  findExportedToken(orderUpdatePort, [
    'ORDER_UPDATE_SUBSCRIPTION_TOKEN',
    'ORDER_UPDATE_SUBSCRIBER_TOKEN',
    'ORDER_UPDATE_CHANNEL_TOKEN',
    'ORDER_UPDATE_STREAM_TOKEN',
    'ORDER_UPDATE_PUBLISHER_TOKEN',
    'ORDER_UPDATE_SUBSCRIPTION',
  ]),
  'ORDER_UPDATE_SUBSCRIPTION_TOKEN',
  Symbol.for('ORDER_UPDATE_SUBSCRIPTION_TOKEN'),
]);

const providers: Provider[] = [
  InMemoryOrderProjectionStore,
  InMemoryOrderUpdateBus,
  KafkaProducerClient,
  KafkaConsumerClient,
  KafkaOrderEventProducer,
  {
    provide: ORDER_EVENT_SINK_PORT,
    useExisting: KafkaOrderEventProducer,
  },
  OrderEventPublisher,
  {
    provide: OrderEventStreamService,
    useFactory: (
      projectionStore: InMemoryOrderProjectionStore,
      updatePublisher: InMemoryOrderUpdateBus,
    ) =>
      new OrderEventStreamService(
        projectionStore as unknown as StreamServiceParams[0],
        updatePublisher as unknown as StreamServiceParams[1],
      ),
    inject: [InMemoryOrderProjectionStore, InMemoryOrderUpdateBus],
  },
  {
    provide: PartitionedOrderEventProcessor,
    useFactory: (
      eventHandler: OrderEventStreamService,
      offsetCommitter: KafkaConsumerClient,
    ) =>
      new PartitionedOrderEventProcessor(
        eventHandler,
        offsetCommitter,
        buildProcessingLimits(),
      ),
    inject: [OrderEventStreamService, KafkaConsumerClient],
  },
  {
    provide: KafkaOrderEventConsumer,
    useFactory: (
      consumerClient: KafkaConsumerClient,
      batchProcessor: PartitionedOrderEventProcessor,
    ) => new KafkaOrderEventConsumer(consumerClient, batchProcessor, consumerClient),
    inject: [KafkaConsumerClient, PartitionedOrderEventProcessor],
  },
  {
    provide: ORDER_PROJECTION_STORE_PROVIDER,
    useExisting: InMemoryOrderProjectionStore,
  },
  {
    provide: ORDER_UPDATE_STREAM_PROVIDER,
    useExisting: InMemoryOrderUpdateBus,
  },
  ...aliasProviders(projectionTokens, InMemoryOrderProjectionStore),
  ...aliasProviders(updateTokens, InMemoryOrderUpdateBus),
];

/**
 * Modulo funcional del monitor de ordenes.
 *
 * Conecta los controladores HTTP y SSE con los casos de uso mediante los puertos
 * del dominio. El productor publica con orderId como clave, el consumidor procesa
 * lotes con confirmacion de offsets y la proyeccion en memoria alimenta el stream.
 * Ningun proveedor de este modulo espera una conexion externa durante el arranque:
 * los clientes Kafka conectan en segundo plano y reintentan por su cuenta.
 */
@Module({
  controllers: [OrdersController, OrderEventsController],
  providers,
  exports: [
    OrderEventPublisher,
    ORDER_EVENT_SINK_PORT,
    OrderEventStreamService,
    PartitionedOrderEventProcessor,
    InMemoryOrderProjectionStore,
    InMemoryOrderUpdateBus,
    KafkaProducerClient,
    KafkaConsumerClient,
    KafkaOrderEventProducer,
    ORDER_PROJECTION_STORE_PROVIDER,
    ORDER_UPDATE_STREAM_PROVIDER,
  ],
})
export class OrderEventsModule {}

// === ARCHIVO: client/src/app/app.component.ts ===
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <div class="app-shell">
      <header class="app-header">
        <p class="app-eyebrow">Panel operativo</p>
        <h1 id="app-title">{{ title }}</h1>
      </header>

      <main class="app-main" aria-labelledby="app-title">
        <section class="workspace" aria-label="Espacio de trabajo">
          <p>La aplicación está lista para cargar sus vistas.</p>
        </section>
      </main>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      color: #172033;
      background: #f5f7fb;
      font-family: Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    .app-shell {
      min-height: 100vh;
    }

    .app-header {
      padding: 2rem clamp(1rem, 4vw, 3rem);
      color: #ffffff;
      background: #172033;
    }

    .app-eyebrow {
      margin: 0 0 0.35rem;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.8;
    }

    h1 {
      margin: 0;
      font-size: clamp(1.5rem, 3vw, 2.25rem);
      line-height: 1.2;
    }

    .app-main {
      width: min(100% - 2rem, 960px);
      margin: 2rem auto;
    }

    .workspace {
      padding: 1.5rem;
      border: 1px solid #dfe4ec;
      border-radius: 0.75rem;
      background: #ffffff;
    }

    .workspace p {
      margin: 0;
      line-height: 1.6;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly title = 'Order Stream';
}

// === ARCHIVO: client/package.json ===
{
  "name": "reto-angular",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "ng": "ng",
    "build": "ng build",
    "test": "jest"
  },
  "dependencies": {
    "@angular/animations": "19.2.25",
    "@angular/common": "19.2.25",
    "@angular/compiler": "19.2.25",
    "@angular/core": "19.2.25",
    "@angular/forms": "19.2.25",
    "@angular/platform-browser": "19.2.25",
    "@angular/platform-browser-dynamic": "19.2.25",
    "@angular/router": "19.2.25",
    "@types/jest": "30.0.0",
    "jest": "29.7.0",
    "rxjs": "7.8.2",
    "tslib": "2.9.1",
    "zone.js": "0.15.1"
  },
  "devDependencies": {
    "@angular-devkit/build-angular": "19.2.27",
    "@angular/cli": "19.2.27",
    "@angular/compiler-cli": "19.2.25",
    "typescript": "5.7.3"
  }
}

// === ARCHIVO: client/angular.json ===
{
  "$schema": "./node_modules/@angular/cli/lib/config/schema.json",
  "version": 1,
  "cli": {
    "analytics": false
  },
  "newProjectRoot": "projects",
  "projects": {
    "reto": {
      "projectType": "application",
      "root": "",
      "sourceRoot": "src",
      "prefix": "app",
      "architect": {
        "build": {
          "builder": "@angular-devkit/build-angular:application",
          "options": {
            "outputPath": "dist/reto",
            "index": "src/index.html",
            "browser": "src/main.ts",
            "polyfills": [
              "zone.js"
            ],
            "tsConfig": "tsconfig.app.json",
            "assets": [],
            "styles": [
              "src/styles.css"
            ]
          },
          "configurations": {
            "production": {
              "budgets": [
                {
                  "type": "initial",
                  "maximumWarning": "1MB",
                  "maximumError": "2MB"
                },
                {
                  "type": "anyComponentStyle",
                  "maximumWarning": "16kB",
                  "maximumError": "32kB"
                }
              ],
              "outputHashing": "all"
            }
          },
          "defaultConfiguration": "production"
        }
      }
    }
  }
}

// === ARCHIVO: client/tsconfig.json ===
{
  "compileOnSave": false,
  "compilerOptions": {
    "outDir": "./dist/out-tsc",
    "strict": true,
    "strictPropertyInitialization": false,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": false,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "experimentalDecorators": true,
    "moduleResolution": "bundler",
    "importHelpers": true,
    "target": "ES2022",
    "module": "ES2022",
    "lib": [
      "ES2022",
      "dom"
    ]
  },
  "angularCompilerOptions": {
    "enableI18nLegacyMessageIdFormat": false,
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}

// === ARCHIVO: client/tsconfig.app.json ===
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./out-tsc/app",
    "types": []
  },
  "files": [
    "src/main.ts"
  ],
  "include": [
    "src/**/*.d.ts"
  ],
  "exclude": [
    "src/**/*.spec.ts",
    "src/**/*.test.ts"
  ]
}

// === ARCHIVO: client/src/index.html ===
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Reto</title>
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
  <app-root></app-root>
</body>
</html>

// === ARCHIVO: client/src/styles.css ===
/* estilos globales */

// === ARCHIVO: client/src/main.ts ===
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));

// === ARCHIVO: client/src/app/app.config.ts ===
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

export const appConfig: ApplicationConfig = {
    providers: [provideHttpClient(), provideRouter([])],
};

// === ARCHIVO: client/src/app/core/models/order-stream.models.ts ===
/**
 * Contratos compartidos por la configuración, los puertos, el adaptador de
 * EventSource y la vista. Los nombres replican el contrato HTTP/SSE expuesto
 * por el componente api; el navegador no conoce Kafka ni credenciales.
 */

export interface CreateOrderRequest {
  customerName: string;
  totalAmount: number;
  currency: string;
  occurredAt?: string;
}

export interface UpdateOrderStatusRequest {
  status: string;
  version: number;
  occurredAt?: string;
  reason?: string;
}

export interface OrderState {
  orderId: string;
  status: string;
  version: number;
  updatedAt: string;
  customerName?: string;
  totalAmount?: number;
  currency?: string;
}

export interface OrderStreamFrame {
  type: string;
  orders?: OrderState[];
  order?: OrderState;
  message?: string;
  sentAt: string;
}

export const ORDER_STREAM_FRAME_TYPE = {
  snapshot: 'snapshot',
  orderCreated: 'order-created',
  orderUpdated: 'order-updated',
  orderCancelled: 'order-cancelled',
  heartbeat: 'heartbeat',
  error: 'error',
} as const;

/**
 * Eventos con nombre que el servidor puede emitir además del evento "message".
 * No se incluye "error" porque ese nombre está reservado por EventSource para
 * los fallos de transporte.
 */
export const ORDER_STREAM_NAMED_EVENTS: readonly string[] = [
  ORDER_STREAM_FRAME_TYPE.snapshot,
  ORDER_STREAM_FRAME_TYPE.orderCreated,
  ORDER_STREAM_FRAME_TYPE.orderUpdated,
  ORDER_STREAM_FRAME_TYPE.orderCancelled,
  ORDER_STREAM_FRAME_TYPE.heartbeat,
  'order-status-changed',
  'ping',
];

export type OrderStreamEventKind = 'snapshot' | 'order' | 'heartbeat' | 'error' | 'unknown';

/** Mensaje de texto crudo recibido desde el adaptador de infraestructura. */
export interface OrderStreamTextMessage {
  readonly text: string;
  readonly eventName: string;
  readonly lastEventId: string | null;
  readonly origin: string;
  readonly receivedAt: string;
}

/** Evento normalizado que la capa de aplicación puede consumir sin parsear texto. */
export interface OrderStreamEvent {
  readonly kind: OrderStreamEventKind;
  readonly type: string;
  readonly frame: OrderStreamFrame;
  readonly orders: readonly OrderState[];
  readonly order?: OrderState;
  readonly message?: string;
  readonly sentAt: string;
  readonly receivedAt: string;
  readonly lastEventId: string | null;
}

export type OrderConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface OrderConnectionSnapshot {
  readonly status: OrderConnectionState;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly nextRetryAt: string | null;
  readonly lastError: string | null;
}

/** Proyección confirmada que la vista renderiza; nunca se limpia por un error. */
export interface OrderLiveStreamState {
  readonly orders: readonly OrderState[];
  readonly connection: OrderConnectionSnapshot;
  readonly selectedOrderId: string | null;
  readonly lastUpdatedAt: string | null;
}

export const INITIAL_ORDER_CONNECTION_SNAPSHOT: OrderConnectionSnapshot = {
  status: 'idle',
  attempt: 0,
  maxAttempts: 0,
  nextRetryAt: null,
  lastError: null,
};

export const INITIAL_ORDER_LIVE_STREAM_STATE: OrderLiveStreamState = {
  orders: [],
  connection: INITIAL_ORDER_CONNECTION_SNAPSHOT,
  selectedOrderId: null,
  lastUpdatedAt: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isFinite(value));
}

export function isOrderState(value: unknown): value is OrderState {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['orderId'] === 'string' &&
    typeof value['status'] === 'string' &&
    typeof value['version'] === 'number' &&
    Number.isFinite(value['version']) &&
    typeof value['updatedAt'] === 'string' &&
    isOptionalString(value['customerName']) &&
    isOptionalNumber(value['totalAmount']) &&
    isOptionalString(value['currency'])
  );
}

export function isOrderStreamFrame(value: unknown): value is OrderStreamFrame {
  if (!isRecord(value)) {
    return false;
  }

  if (typeof value['type'] !== 'string' || value['type'].trim().length === 0) {
    return false;
  }

  if (typeof value['sentAt'] !== 'string') {
    return false;
  }

  if (value['orders'] !== undefined) {
    const orders = value['orders'];
    if (!Array.isArray(orders) || !orders.every((order: unknown) => isOrderState(order))) {
      return false;
    }
  }

  if (value['order'] !== undefined && !isOrderState(value['order'])) {
    return false;
  }

  if (value['message'] !== undefined && typeof value['message'] !== 'string') {
    return false;
  }

  return true;
}

// === ARCHIVO: client/src/app/core/config/order-stream.config.ts ===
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

// === ARCHIVO: client/src/app/core/ports/order-event-source.port.ts ===
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { OrderStreamEvent } from '../models/order-stream.models';
import { BrowserOrderEventSource } from '../services/browser-order-event-source';

export interface OrderEventSourceRequest {
  readonly url: string;
  readonly withCredentials?: boolean;
}

export interface OrderEventSourceOptions {
  readonly withCredentials?: boolean;
}

export type OrderEventSourceTarget = string | OrderEventSourceRequest;

/**
 * Puerto de salida para suscribirse a los eventos de órdenes. La capa de
 * aplicación solo conoce este contrato: EventSource queda confinado al
 * adaptador de infraestructura y puede sustituirse en pruebas.
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => new BrowserOrderEventSource(),
})
export abstract class OrderEventSource {
  abstract connect(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent>;

  open(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  stream(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  events(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }

  subscribeToOrders(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    return this.connect(target, options);
  }
}

// === ARCHIVO: client/src/app/core/ports/order-live-stream.port.ts ===
import { Observable, map } from 'rxjs';

import {
  OrderConnectionSnapshot,
  OrderLiveStreamState,
  OrderState,
} from '../models/order-stream.models';

export interface OrderLiveStreamQuery {
  readonly orderId: string;
}

/**
 * Puerto de salida para consultar y observar el stream en vivo de un pedido.
 * Expone la proyección confirmada y su estado de conexión sin filtrar detalles
 * de EventSource ni de la estrategia de reconexión.
 */
export abstract class OrderLiveStreamPort {
  abstract readonly state$: Observable<OrderLiveStreamState>;

  abstract getOrder(orderId: string): OrderState | undefined;

  abstract watchOrder(orderId: string): Observable<OrderState | undefined>;

  getOrderSnapshot(orderId: string): OrderState | undefined {
    return this.getOrder(orderId);
  }

  queryOrder(query: OrderLiveStreamQuery): OrderState | undefined {
    return this.getOrder(query.orderId);
  }

  observeOrder(orderId: string): Observable<OrderState | undefined> {
    return this.watchOrder(orderId);
  }

  streamOrder(orderId: string): Observable<OrderState | undefined> {
    return this.watchOrder(orderId);
  }

  watchOrders(): Observable<readonly OrderState[]> {
    return this.state$.pipe(map((state) => state.orders));
  }

  watchConnectionState(): Observable<OrderConnectionSnapshot> {
    return this.state$.pipe(map((state) => state.connection));
  }
}

// === ARCHIVO: client/src/app/core/services/browser-order-event-source.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

import { ORDER_STREAM_CONFIG, OrderStreamConfig } from '../config/order-stream.config';
import {
  ORDER_STREAM_FRAME_TYPE,
  ORDER_STREAM_NAMED_EVENTS,
  OrderConnectionState,
  OrderState,
  OrderStreamEvent,
  OrderStreamEventKind,
  OrderStreamFrame,
  OrderStreamTextMessage,
  isOrderStreamFrame,
} from '../models/order-stream.models';
import type {
  OrderEventSource,
  OrderEventSourceOptions,
  OrderEventSourceRequest,
  OrderEventSourceTarget,
} from '../ports/order-event-source.port';

export class OrderStreamConnectionError extends Error {
  override readonly name: string = 'OrderStreamConnectionError';

  constructor(message: string, readonly url: string) {
    super(message);
  }
}

export class OrderStreamPayloadError extends Error {
  override readonly name: string = 'OrderStreamPayloadError';

  constructor(message: string, readonly rawText: string) {
    super(message);
  }
}

/**
 * Adaptador de infraestructura que encapsula EventSource. Normaliza el texto
 * recibido, valida el frame y cierra el transporte ante un error para que la
 * capa de aplicación decida la reconexión acotada.
 *
 * El método connect() existe únicamente porque el puerto OrderEventSource lo
 * declara como abstracto: aquí solo se abre el transporte. La política de
 * reconexión y el ciclo de vida del flujo viven en OrderLiveStreamService.
 */
@Injectable()
export class BrowserOrderEventSource implements OrderEventSource {
  private readonly config: OrderStreamConfig = inject(ORDER_STREAM_CONFIG);
  private readonly connectionState = new BehaviorSubject<OrderConnectionState>('idle');
  private activeSource: EventSource | null = null;
  private lastEventId: string | null = null;

  readonly connectionState$: Observable<OrderConnectionState> = this.connectionState.asObservable();

  connect(
    target?: OrderEventSourceTarget,
    options?: OrderEventSourceOptions
  ): Observable<OrderStreamEvent> {
    throw new Error('TODO(reto): connect');
  }

  close(): void {
    this.closeActiveSource();
    this.connectionState.next('disconnected');
  }

  getLastEventId(): string | null {
    return this.lastEventId;
  }

  private closeActiveSource(): void {
    if (this.activeSource !== null) {
      this.activeSource.close();
      this.activeSource = null;
    }
  }

  private closeSource(source: EventSource): void {
    source.close();
    if (this.activeSource === source) {
      this.activeSource = null;
    }
  }
}

export function parseOrderStreamText(message: OrderStreamTextMessage): OrderStreamEvent {
  let payload: unknown;
  try {
    payload = JSON.parse(message.text);
  } catch {
    throw new OrderStreamPayloadError('El frame recibido no contiene JSON válido.', message.text);
  }

  const normalizedPayload = normalizePayloadType(payload, message.eventName);
  if (!isOrderStreamFrame(normalizedPayload)) {
    throw new OrderStreamPayloadError(
      'El frame recibido no cumple el contrato OrderStreamFrame.',
      message.text
    );
  }

  return normalizeOrderStreamFrame(normalizedPayload, message);
}

export function normalizeOrderStreamFrame(
  frame: OrderStreamFrame,
  message: Pick<OrderStreamTextMessage, 'receivedAt' | 'lastEventId'>
): OrderStreamEvent {
  return {
    kind: resolveOrderStreamEventKind(frame),
    type: frame.type,
    frame,
    orders: extractOrders(frame),
    order: frame.order,
    message: frame.message,
    sentAt: frame.sentAt,
    receivedAt: message.receivedAt,
    lastEventId: message.lastEventId,
  };
}

export function resolveOrderStreamEventKind(frame: OrderStreamFrame): OrderStreamEventKind {
  const normalizedType = frame.type.trim().toLowerCase();

  if (
    normalizedType === ORDER_STREAM_FRAME_TYPE.error ||
    normalizedType.endsWith('.error') ||
    normalizedType === 'stream-error'
  ) {
    return 'error';
  }

  if (
    normalizedType === ORDER_STREAM_FRAME_TYPE.heartbeat ||
    normalizedType === 'ping' ||
    normalizedType === 'keep-alive'
  ) {
    return 'heartbeat';
  }

  if (
    frame.orders !== undefined ||
    normalizedType.includes('snapshot') ||
    normalizedType.includes('initial')
  ) {
    return 'snapshot';
  }

  if (
    frame.order !== undefined ||
    normalizedType.includes('order') ||
    normalizedType.includes('created') ||
    normalizedType.includes('updated') ||
    normalizedType.includes('cancel')
  ) {
    return 'order';
  }

  return 'unknown';
}

function extractOrders(frame: OrderStreamFrame): readonly OrderState[] {
  if (frame.orders !== undefined) {
    return [...frame.orders];
  }
  if (frame.order !== undefined) {
    return [frame.order];
  }
  return [];
}

function normalizePayloadType(payload: unknown, eventName: string): unknown {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return payload;
  }

  const record = payload as Record<string, unknown>;
  if (typeof record['type'] === 'string' && record['type'].trim().length > 0) {
    return payload;
  }

  return { ...record, type: eventName };
}

function toOrderStreamTextMessage(
  event: MessageEvent<unknown>,
  eventName: string,
  receivedAt: string
): OrderStreamTextMessage {
  const rawData: unknown = event.data;
  const text = typeof rawData === 'string' ? rawData : rawData == null ? '' : String(rawData);

  return {
    text,
    eventName,
    lastEventId:
      typeof event.lastEventId === 'string' && event.lastEventId.length > 0
        ? event.lastEventId
        : null,
    origin: typeof event.origin === 'string' ? event.origin : '',
    receivedAt,
  };
}

function buildInvalidFrameEvent(
  message: OrderStreamTextMessage,
  error: unknown
): OrderStreamEvent {
  const detail =
    error instanceof Error ? error.message : 'El frame recibido no pudo ser procesado.';
  const frame: OrderStreamFrame = {
    type: 'invalid-frame',
    message: detail,
    sentAt: message.receivedAt,
  };

  return {
    kind: 'error',
    type: frame.type,
    frame,
    orders: [],
    message: detail,
    sentAt: frame.sentAt,
    receivedAt: message.receivedAt,
    lastEventId: message.lastEventId,
  };
}

function resolveOrderEventRequest(
  target: OrderEventSourceTarget | undefined,
  options: OrderEventSourceOptions | undefined,
  config: OrderStreamConfig
): { url: string; withCredentials: boolean } {
  const request: OrderEventSourceRequest | undefined =
    typeof target === 'string' ? { url: target } : target;
  const candidateUrl = request?.url?.trim();
  const url = candidateUrl && candidateUrl.length > 0 ? candidateUrl : resolveStreamUrl(config);
  const withCredentials =
    request?.withCredentials ?? options?.withCredentials ?? config.credentials.withCredentials;

  return { url, withCredentials };
}

function resolveStreamUrl(config: OrderStreamConfig): string {
  const explicitStreamUrl = config.streamUrl.trim();
  return explicitStreamUrl.length > 0 ? explicitStreamUrl : config.streamUrl;
}

function supportsEventSource(): boolean {
  return typeof EventSource !== 'undefined';
}

// === ARCHIVO: client/src/app/core/services/order-live-stream.service.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  Subscription,
  distinctUntilChanged,
  map,
} from 'rxjs';

import {
  INITIAL_ORDER_LIVE_STREAM_STATE,
  isOrderState,
  isOrderStreamFrame,
} from '../models/order-stream.models';
import type {
  OrderConnectionSnapshot,
  OrderConnectionState,
  OrderLiveStreamState,
  OrderState,
  OrderStreamEvent,
} from '../models/order-stream.models';
import { OrderEventSource } from '../ports/order-event-source.port';
import { OrderLiveStreamPort } from '../ports/order-live-stream.port';

export type ConnectionState = OrderConnectionState;

export interface OrderLiveStream {
  readonly state$: Observable<OrderLiveStreamState>;
  readonly orders$: Observable<OrderState[]>;
  readonly connectionState$: Observable<ConnectionState>;
  connect(): void;
  disconnect(): void;
  getOrder(orderId: string): OrderState | undefined;
  watchOrder(orderId: string): Observable<OrderState | undefined>;
}

const RECONNECT_MAX_ATTEMPTS = 5;
const RECONNECT_INITIAL_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 10000;
const RECONNECT_BACKOFF_FACTOR = 2;

const CONNECTION_ERROR_MESSAGE =
  'No fue posible mantener la conexión con el stream de órdenes.';
const DECODING_ERROR_MESSAGE =
  'Se recibió un frame de órdenes que no pudo ser interpretado.';
const STREAM_CLOSED_MESSAGE = 'El stream de órdenes finalizó inesperadamente.';

@Injectable({ providedIn: 'root' })
export class OrderLiveStreamService
  extends OrderLiveStreamPort
  implements OrderLiveStream, OnDestroy
{
  private readonly stateSubject = new BehaviorSubject<OrderLiveStreamState>({
    ...INITIAL_ORDER_LIVE_STREAM_STATE,
    connection: {
      ...INITIAL_ORDER_LIVE_STREAM_STATE.connection,
      maxAttempts: RECONNECT_MAX_ATTEMPTS,
    },
  });

  private sourceSubscription: Subscription | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private generation = 0;
  private reconnectAttempt = 0;
  private manuallyDisconnected = false;

  readonly state$: Observable<OrderLiveStreamState>;
  readonly orders$: Observable<OrderState[]>;
  readonly connectionState$: Observable<ConnectionState>;
  readonly connectionSnapshot$: Observable<OrderConnectionSnapshot>;

  constructor(private readonly eventSource: OrderEventSource) {
    this.state$ = this.stateSubject.asObservable();

    this.orders$ = this.state$.pipe(
      map((state) => state.orders as OrderState[]),
      distinctUntilChanged()
    );

    this.connectionState$ = this.state$.pipe(
      map((state) => state.connection.status),
      distinctUntilChanged()
    );

    this.connectionSnapshot$ = this.state$.pipe(
      map((state) => state.connection),
      distinctUntilChanged(
        (previous, current) =>
          previous.status === current.status &&
          previous.attempt === current.attempt &&
          previous.maxAttempts === current.maxAttempts &&
          previous.nextRetryAt === current.nextRetryAt &&
          previous.lastError === current.lastError
      )
    );
  }

  connect(): void {
    throw new Error('TODO(reto): connect');
  }

  disconnect(): void {
    throw new Error('TODO(reto): disconnect');
  }

  getOrder(orderId: string): OrderState | undefined {
    throw new Error('TODO(reto): getOrder');
  }

  watchOrder(orderId: string): Observable<OrderState | undefined> {
    throw new Error('TODO(reto): watchOrder');
  }

  ngOnDestroy(): void {
    throw new Error('TODO(reto): ngOnDestroy');
  }

  private openEventSource(generation: number): void {
    throw new Error('TODO(reto): openEventSource');
  }

  private handleStreamEvent(event: OrderStreamEvent): void {
    throw new Error('TODO(reto): handleStreamEvent');
  }

  private handleInvalidFrame(): void {
    throw new Error('TODO(reto): handleInvalidFrame');
  }

  private handleConnectionFailure(error: unknown, generation: number): void {
    throw new Error('TODO(reto): handleConnectionFailure');
  }

  private scheduleReconnect(lastError: string, generation: number): void {
    throw new Error('TODO(reto): scheduleReconnect');
  }

  private calculateReconnectDelay(attempt: number): number {
    throw new Error('TODO(reto): calculateReconnectDelay');
  }

  private markConnected(): void {
    throw new Error('TODO(reto): markConnected');
  }

  private replaceOrders(
    incomingOrders: readonly OrderState[],
    timestamp: string
  ): void {
    throw new Error('TODO(reto): replaceOrders');
  }

  private mergeOrders(
    incomingOrders: readonly OrderState[],
    timestamp: string
  ): void {
    throw new Error('TODO(reto): mergeOrders');
  }

  private publishOrders(orders: OrderState[], timestamp: string): void {
    throw new Error('TODO(reto): publishOrders');
  }

  private publishConnection(
    patch: Partial<OrderConnectionSnapshot>
  ): void {
    throw new Error('TODO(reto): publishConnection');
  }

  private isValidStreamEvent(event: OrderStreamEvent): boolean {
    throw new Error('TODO(reto): isValidStreamEvent');
  }

  private isDecodingError(error: unknown): boolean {
    throw new Error('TODO(reto): isDecodingError');
  }

  private isCurrentGeneration(generation: number): boolean {
    throw new Error('TODO(reto): isCurrentGeneration');
  }

  private clearReconnectTimer(): void {
    throw new Error('TODO(reto): clearReconnectTimer');
  }

  private closeSourceSubscription(): void {
    throw new Error('TODO(reto): closeSourceSubscription');
  }
}

// === ARCHIVO: client/src/app/orders/order-live-view.component.ts ===
// TODO(reto): archivo stubbeado; implementa los cuerpos.
import { DatePipe, NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Inject,
  Optional,
  inject,
} from '@angular/core';
import type { OnInit, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, distinctUntilChanged, map } from 'rxjs';

import { INITIAL_ORDER_LIVE_STREAM_STATE } from '../core/models/order-stream.models';
import type {
  OrderConnectionSnapshot,
  OrderLiveStreamState,
  OrderState,
} from '../core/models/order-stream.models';
import { trackByOrderId as trackOrderById } from '../core/models/order-stream.models';
import { OrderLiveStreamPort } from '../core/ports/order-live-stream.port';
import { OrderLiveStreamService } from '../core/services/order-live-stream.service';
import type { ConnectionState } from '../core/services/order-live-stream.service';

interface OrderLiveViewModel {
  readonly orders: readonly OrderState[];
  readonly connection: OrderConnectionSnapshot;
  readonly connectionState: ConnectionState;
  readonly statusLabel: string;
  readonly statusDescription: string;
  readonly showReconnecting: boolean;
  readonly showError: boolean;
  readonly showEmpty: boolean;
}

const CONNECTION_COPY: Record<
  ConnectionState,
  { readonly label: string; readonly description: string }
> = {
  idle: {
    label: 'Sin iniciar',
    description: 'La conexión en vivo todavía no se ha iniciado.',
  },
  connecting: {
    label: 'Conectando',
    description: 'Estamos estableciendo la conexión con las órdenes.',
  },
  connected: {
    label: 'En vivo',
    description: 'Los cambios de estado se actualizan automáticamente.',
  },
  reconnecting: {
    label: 'Reconectando',
    description:
      'Recuperando la conexión; las órdenes visibles se conservan.',
  },
  disconnected: {
    label: 'Desconectada',
    description: 'La actualización en vivo está pausada.',
  },
  error: {
    label: 'Reintentando',
    description:
      'La actualización automática está temporalmente interrumpida.',
  },
};

function toViewModel(state: OrderLiveStreamState): OrderLiveViewModel {
  const connectionState = state.connection.status;
  const copy = CONNECTION_COPY[connectionState];
  const statusLabel =
    connectionState === 'error' && state.connection.nextRetryAt === null
      ? 'Sin conexión'
      : copy.label;

  return {
    orders: state.orders,
    connection: state.connection,
    connectionState,
    statusLabel,
    statusDescription: copy.description,
    showReconnecting: connectionState === 'reconnecting',
    showError: connectionState === 'error',
    showEmpty: state.orders.length === 0,
  };
}

@Component({
  selector: 'app-order-live-view',
  standalone: true,
  imports: [DatePipe, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="order-live" aria-labelledby="order-live-title">
      <header class="order-live__header">
        <div>
          <p class="order-live__eyebrow">Monitoreo en vivo</p>
          <h2 id="order-live-title">Órdenes</h2>
        </div>

        <p
          class="connection"
          [ngClass]="'connection--' + vm().connectionState"
          role="status"
          aria-live="polite"
        >
          <span class="connection__dot" aria-hidden="true"></span>
          <span>{{ vm().statusLabel }}</span>
        </p>
      </header>

      <p class="order-live__description">
        {{ vm().statusDescription }}
      </p>

      @if (vm().showReconnecting) {
        <div
          class="notice notice--progress"
          role="status"
          aria-live="polite"
        >
          <strong>Reconectando…</strong>
          <span>
            Conservamos las últimas órdenes confirmadas mientras recuperamos
            la conexión.
          </span>
        </div>
      }

      @if (vm().showError) {
        <div class="notice notice--warning" role="alert">
          <strong>No pudimos actualizar las órdenes</strong>
          <span>
            Mostramos la última información disponible. La vista volverá a
            intentarlo automáticamente.
          </span>
        </div>
      }

      @if (vm().showEmpty) {
        <div class="empty" role="status">
          <strong>No hay órdenes para mostrar.</strong>
          <span>
            Cuando se registre una orden, aparecerá aquí automáticamente.
          </span>
        </div>
      } @else {
        <div class="table-wrapper">
          <table>
            <caption class="sr-only">
              Listado de órdenes actualizado en tiempo real
            </caption>
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Estado</th>
                <th scope="col">Última actualización</th>
                <th scope="col">Versión</th>
              </tr>
            </thead>
            <tbody>
              @for (
                order of vm().orders;
                track trackByOrderId($index, order)
              ) {
                <tr>
                  <th scope="row">{{ order.orderId }}</th>
                  <td>
                    <span class="order-status">{{ order.status }}</span>
                  </td>
                  <td>
                    {{ order.updatedAt | date: 'dd/MM/yyyy HH:mm:ss' }}
                  </td>
                  <td>{{ order.version }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
      color: #172033;
      font-family:
        Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
        'Segoe UI', sans-serif;
    }

    .order-live {
      width: min(100%, 72rem);
      margin: 0 auto;
      padding: clamp(1rem, 3vw, 2rem);
    }

    .order-live__header {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: center;
      justify-content: space-between;
    }

    .order-live__eyebrow {
      margin: 0 0 0.25rem;
      color: #526079;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    h2 {
      margin: 0;
      font-size: clamp(1.5rem, 4vw, 2rem);
      line-height: 1.2;
    }

    .order-live__description {
      margin: 0.75rem 0 1.25rem;
      color: #526079;
    }

    .connection {
      display: inline-flex;
      gap: 0.5rem;
      align-items: center;
      margin: 0;
      padding: 0.45rem 0.75rem;
      border: 1px solid #d6dbe5;
      border-radius: 999px;
      background: #f7f8fb;
      font-size: 0.875rem;
      font-weight: 700;
    }

    .connection__dot {
      width: 0.625rem;
      height: 0.625rem;
      border-radius: 50%;
      background: #758197;
    }

    .connection--connected .connection__dot {
      background: #16845b;
      box-shadow: 0 0 0 0.2rem rgb(22 132 91 / 18%);
    }

    .connection--connecting .connection__dot,
    .connection--reconnecting .connection__dot {
      background: #a15c00;
    }

    .connection--error .connection__dot {
      background: #b42318;
    }

    .notice,
    .empty {
      display: grid;
      gap: 0.25rem;
      margin-bottom: 1rem;
      padding: 0.875rem 1rem;
      border-radius: 0.75rem;
      line-height: 1.5;
    }

    .notice--progress {
      border: 1px solid #e7bd71;
      background: #fff8e8;
      color: #714300;
    }

    .notice--warning {
      border: 1px solid #e7aaa4;
      background: #fff3f1;
      color: #8f1d14;
    }

    .empty {
      border: 1px dashed #b8c1d1;
      background: #f7f8fb;
      color: #526079;
      text-align: center;
    }

    .empty strong {
      color: #172033;
    }

    .table-wrapper {
      overflow-x: auto;
      border: 1px solid #dfe3eb;
      border-radius: 0.75rem;
      background: #ffffff;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    th,
    td {
      padding: 0.875rem 1rem;
      border-bottom: 1px solid #e8ebf0;
      white-space: nowrap;
    }

    thead th {
      background: #f7f8fb;
      color: #526079;
      font-size: 0.75rem;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    tbody tr:last-child > * {
      border-bottom: 0;
    }

    tbody th {
      font-weight: 700;
    }

    .order-status {
      display: inline-block;
      padding: 0.25rem 0.55rem;
      border-radius: 0.375rem;
      background: #eaf0ff;
      color: #24478f;
      font-size: 0.8125rem;
      font-weight: 700;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (max-width: 40rem) {
      .order-live__header {
        align-items: flex-start;
      }

      th,
      td {
        padding: 0.75rem;
      }
    }
  `,
})
export class OrderLiveViewComponent implements OnInit {
  private readonly liveStream: OrderLiveStreamPort;

  readonly state$: Observable<OrderLiveStreamState>;
  readonly orders$: Observable<OrderState[]>;
  readonly connectionState$: Observable<ConnectionState>;
  readonly viewModel$: Observable<OrderLiveViewModel>;
  readonly vm: Signal<OrderLiveViewModel>;

  constructor(
    @Optional()
    @Inject(OrderLiveStreamPort)
    liveStream: OrderLiveStreamPort | null
  ) {
    this.liveStream = liveStream ?? inject(OrderLiveStreamService);

    this.state$ = this.liveStream.state$;

    this.orders$ = this.state$.pipe(
      map((state) => state.orders as OrderState[]),
      distinctUntilChanged()
    );

    this.connectionState$ = this.state$.pipe(
      map((state) => state.connection.status),
      distinctUntilChanged()
    );

    this.viewModel$ = this.state$.pipe(map((state) => toViewModel(state)));

    this.vm = toSignal(this.viewModel$, {
      initialValue: toViewModel(INITIAL_ORDER_LIVE_STREAM_STATE),
    });
  }

  ngOnInit(): void {
    const connectable = this.liveStream as OrderLiveStreamPort & {
      connect?: () => void;
    };

    if (typeof connectable.connect === 'function') {
      connectable.connect();
    }
  }

  trackByOrderId(index: number, order: OrderState): string {
    throw new Error('TODO(reto): trackByOrderId');
  }
}

// === ARCHIVO: client/src/app/core/services/connection-notification.service.ts ===
import { Injectable } from '@angular/core';
import { Observable, distinctUntilChanged, map } from 'rxjs';

import {
  OrderConnectionState,
  OrderConnectionSnapshot,
  OrderStreamTextMessage,
} from '../models/order-stream.models';

export type ConnectionNotificationSeverity = 'info' | 'success' | 'warning' | 'error';

/** Mensaje listo para renderizar en la interfaz a partir del estado de conexión. */
export interface ConnectionNotification {
  readonly state: OrderConnectionState;
  readonly severity: ConnectionNotificationSeverity;
  readonly message: string;
  readonly attempt: number;
  readonly maxAttempts: number;
  readonly nextRetryAt: string | null;
}

/**
 * Traduce los cambios y errores de conexión del stream a textos comprensibles
 * para el usuario. La vista solo consume estas notificaciones: no conoce
 * EventSource, reintentos ni detalles de transporte.
 */
@Injectable({
  providedIn: 'root',
})
export class ConnectionNotificationService {
  private static readonly STATE_MESSAGES: Record<OrderConnectionState, string> = {
    idle: 'El stream de órdenes está inactivo.',
    connecting: 'Conectando con el stream de órdenes…',
    connected: 'Conexión establecida: las órdenes se actualizan en tiempo real.',
    reconnecting: 'Se perdió la conexión con el stream de órdenes. Reintentando…',
    disconnected: 'El stream de órdenes quedó desconectado.',
    error: 'No fue posible mantener la conexión con el stream de órdenes.',
  };

  private static readonly STATE_SEVERITIES: Record<OrderConnectionState, ConnectionNotificationSeverity> = {
    idle: 'info',
    connecting: 'info',
    connected: 'success',
    reconnecting: 'warning',
    disconnected: 'warning',
    error: 'error',
  };

  toNotification(snapshot: OrderConnectionSnapshot): ConnectionNotification {
    return {
      state: snapshot.status,
      severity: ConnectionNotificationService.STATE_SEVERITIES[snapshot.status],
      message: this.messageFor(snapshot),
      attempt: snapshot.attempt,
      maxAttempts: snapshot.maxAttempts,
      nextRetryAt: snapshot.nextRetryAt,
    };
  }

  messageFor(snapshot: OrderConnectionSnapshot): string {
    if (snapshot.status === 'reconnecting') {
      return this.reconnectMessage(snapshot);
    }

    if (snapshot.status === 'error') {
      const detail = this.normalizeText(snapshot.lastError);
      if (detail.length > 0) {
        return `No fue posible mantener la conexión con el stream de órdenes: ${detail}`;
      }
    }

    return ConnectionNotificationService.STATE_MESSAGES[snapshot.status];
  }

  describeState(state: OrderConnectionState): string {
    return ConnectionNotificationService.STATE_MESSAGES[state];
  }

  /** Normaliza el texto crudo recibido desde el adaptador de infraestructura. */
  fromTextMessage(message: OrderStreamTextMessage): string {
    const text = this.normalizeText(message.text);
    if (text.length > 0) {
      return this.extractPayloadMessage(text) ?? text;
    }

    const eventName = this.normalizeText(message.eventName);
    return eventName.length > 0
      ? `Se recibió el evento "${eventName}" sin contenido legible.`
      : 'Se recibió un evento del stream sin contenido legible.';
  }

  fromError(error: unknown): string {
    if (error instanceof Error) {
      const detail = this.normalizeText(error.message);
      if (detail.length > 0) {
        return detail;
      }
    }

    if (typeof error === 'string') {
      const detail = this.normalizeText(error);
      if (detail.length > 0) {
        return detail;
      }
    }

    if (typeof Event !== 'undefined' && error instanceof Event) {
      return 'El navegador interrumpió la conexión con el stream de órdenes.';
    }

    return ConnectionNotificationService.STATE_MESSAGES.error;
  }

  /** Proyecta un flujo de snapshots en notificaciones sin repetir mensajes iguales. */
  watch(
    connection$: Observable<OrderConnectionSnapshot>
  ): Observable<ConnectionNotification> {
    return connection$.pipe(
      map((snapshot) => this.toNotification(snapshot)),
      distinctUntilChanged(
        (previous, current) =>
          previous.state === current.state &&
          previous.message === current.message &&
          previous.attempt === current.attempt &&
          previous.nextRetryAt === current.nextRetryAt
      )
    );
  }

  private reconnectMessage(snapshot: OrderConnectionSnapshot): string {
    if (snapshot.maxAttempts > 0) {
      const attempt = Math.min(Math.max(snapshot.attempt, 1), snapshot.maxAttempts);
      return `Conexión perdida. Reintentando (${attempt}/${snapshot.maxAttempts})…`;
    }

    return ConnectionNotificationService.STATE_MESSAGES.reconnecting;
  }

  private extractPayloadMessage(text: string): string | null {
    if (!text.startsWith('{')) {
      return null;
    }

    try {
      const payload: unknown = JSON.parse(text);
      if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
        return null;
      }

      const candidate = (payload as Record<string, unknown>)['message'];
      if (typeof candidate !== 'string') {
        return null;
      }

      const normalized = this.normalizeText(candidate);
      return normalized.length > 0 ? normalized : null;
    } catch {
      return null;
    }
  }

  private normalizeText(value: string | null | undefined): string {
    if (typeof value !== 'string') {
      return '';
    }

    return value.replace(/\s+/g, ' ').trim();
  }
}

// === ARCHIVO: docker-compose.yml ===
# Infraestructura local del reto. SOLO desarrollo: credenciales de ejemplo (local-dev-only), puertos en loopback.
# Levantar: docker compose up -d --wait
name: infra-local
services:
  kafka:
    image: "apache/kafka:3.8.0"
    ports:
      - "127.0.0.1:9092:9092"
    environment:
      KAFKA_NODE_ID: "1"
      KAFKA_PROCESS_ROLES: "broker,controller"
      KAFKA_LISTENERS: "PLAINTEXT://:9092,CONTROLLER://:9093"
      KAFKA_ADVERTISED_LISTENERS: "PLAINTEXT://localhost:9092"
      KAFKA_CONTROLLER_LISTENER_NAMES: "CONTROLLER"
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: "CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT"
      KAFKA_CONTROLLER_QUORUM_VOTERS: "1@localhost:9093"
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: "1"
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: "1"
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: "1"
      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: "0"
    healthcheck:
      test: ["CMD-SHELL","/opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server localhost:9092 > /dev/null 2>&1"]
      interval: 15s
      timeout: 10s
      retries: 10
      start_period: 30s


// === ARCHIVO: infra-local/README.md ===
# Infraestructura local

Servicios de soporte para el reto, definidos en `docker-compose.yml` (raiz del repo).

```bash
docker compose up -d --wait
```

| Servicio | Imagen | Puertos (host) |
|---|---|---|
| Apache Kafka (KRaft, un nodo) | `apache/kafka:3.8.0` | 9092 |

Credenciales: solo de desarrollo local (`local-dev-only`, `local`). No son secretos ni deben reutilizarse.
Los scripts de `infra-local/` (tablas, topics) se ejecutan con el compose en estado healthy.


// === ARCHIVO: infra-local/kafka/create-topics.sh ===
#!/usr/bin/env bash
# Crea los topics en Kafka local (idempotente). Ejecutar con el compose levantado y healthy.
set -euo pipefail

docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --create --if-not-exists --topic app-events --partitions 1 --replication-factor 1

```
