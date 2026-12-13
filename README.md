# Implementación de un sistema de monitoreo de órdenes en tiempo real

El sistema debe publicar y consumir eventos en un topic Kafka para mostrar el estado de las órdenes en tiempo real. Los eventos incluyen información sobre la creación, actualización y cancelación de órdenes. El sistema debe manejar errores de conexión con Kafka y mostrar notificaciones al usuario en caso de fallas.

## Informacion General

| Campo | Valor |
|-------|-------|
| **Tema** | Consumo de eventos en tiempo real con Kafka |
| **Nivel** | advanced-l2 |
| **Tipo** | practical |
| **Tiempo estimado** | 10 horas |

## Fases del Reto

### Fase 0: Configuración del Proyecto

**Objetivo:** Tener el proyecto base del reto funcionando en tu máquina: clonar el repositorio, instalar las herramientas y ejecutar el comando de verificación antes de empezar a practicar.

**Tiempo estimado:** 15-30 minutos

**Instrucciones:**

- Instala las herramientas para ejecutar el proyecto: Node.js 18+ y npm.
- Clona el repositorio del reto (el enlace viene en la entrega del reto y en la sección "Repositorio del Proyecto" del PDF) y ábrelo en tu IDE.
- Instala las dependencias y ejecuta `(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q` en la raíz del repositorio.
- Si el comando falla, revisa el mensaje: puede deberse a bloques de práctica (`TODO(reto)`) todavía vacíos; el resto del repositorio no debería romperlo.
- Ubica los archivos de práctica: son los que contienen `TODO(reto)` (búscalos en el repositorio). Lee el README.md y el AGENTS.md antes de empezar.

**Entregable:** Ejecuta `(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q`; debe terminar sin errores. Si falla, revisa el mensaje antes de tocar código.

**Comando:** `(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q`

<details>
<summary>Pistas de conocimiento</summary>

- Los archivos con `TODO(reto)` son el ejercicio: el resto del repositorio ya está resuelto y no hace falta tocarlo.
- Si el comando de verificación falla, revisa la versión de las herramientas instaladas antes de modificar código.
- AGENTS.md describe el reto, el comando de verificación y las reglas del repositorio.

</details>

### Fase 1: Configuración del entorno y publicación de eventos

**Objetivo:** Configurar el entorno de desarrollo y publicar eventos en Kafka.

**Tiempo estimado:** 3 horas

**Instrucciones:**

- Configura el entorno de desarrollo con Kafka y Angular.
- Crea un topic en Kafka para los eventos de órdenes.
- Implementa la publicación de eventos en el topic Kafka cuando se crea una nueva orden.

**Entregable:** Entorno de desarrollo configurado y script para publicar eventos en Kafka.

**Comando:** `cd api && npm run build`; si falla, revisa el mensaje y las piezas de f1 (`OrderEventPublisher` y `KafkaOrderEventProducer`).

<details>
<summary>Pistas de conocimiento</summary>

- Configuración de Kafka y Angular.
- Uso de la API de Kafka para publicar eventos.

</details>

### Fase 2: Consumo de eventos y actualización de la interfaz

**Objetivo:** Consumir eventos de Kafka y actualizar la interfaz de usuario en tiempo real.

**Tiempo estimado:** 4 horas

**Instrucciones:**

- Implementa un consumidor de eventos de Kafka que actualice la interfaz de usuario con el estado de las órdenes.
- Maneja errores de conexión con Kafka y muestra notificaciones al usuario.

**Entregable:** Consumidor de eventos de Kafka que actualiza la interfaz de usuario y maneja errores de conexión.

**Comando:** `(cd api && npm run build) && (cd client && npm run build)`; si falla, revisa el mensaje y las piezas de f2 (por ejemplo `OrderLiveStreamService` y `OrderLiveViewComponent`).

<details>
<summary>Pistas de conocimiento</summary>

- Uso de la API de Kafka para consumir eventos.
- Manejo de errores y notificaciones en Angular.

</details>

### Fase 3: Optimización y escalabilidad

**Objetivo:** Optimizar el procesamiento backend (api, Node) de los eventos consumidos y asegurar su escalabilidad mediante particionado por orden, concurrencia acotada y confirmación segura de offsets.

**Tiempo estimado:** 3 horas

**Instrucciones:**

- Reanclar la optimización genérica a la implementación de PartitionedOrderEventProcessor y a su integración con el consumidor construido en f2.
- Mantener el alcance en backend/node: particionar por orderId, limitar la concurrencia y no confirmar offsets cuando exista un fallo o el lote exceda la capacidad configurada.
- No agregar componentes ni modificar la infraestructura local; la mejora se demuestra con dobles del manejador de lotes y del confirmador de offsets, incluyendo los casos de fallo.

**Entregable:** Procesador particionado de eventos con concurrencia acotada, orden garantizado por orden y confirmación de offsets únicamente después de aplicar correctamente el lote.

**Comando:** `cd api && npm run build`; si falla, revisa el mensaje y la pieza de f3 (`PartitionedOrderEventProcessor`).

<details>
<summary>Pistas de conocimiento</summary>

- Estrategias de particionamiento y replicación de Kafka.
- Técnicas de optimización y escalabilidad en sistemas de eventos en tiempo real.

</details>

## Dimensiones Evaluadas

- **queEs**: ¿Qué es Kafka y cómo se utiliza para el consumo de eventos en tiempo real?
- **paraQueSirve**: ¿Para qué sirve publicar y consumir eventos en Kafka en un sistema de monitoreo de órdenes?
- **comoSeUsa**: ¿Cómo se implementa la publicación y consumo de eventos en Kafka usando Angular?
- **erroresComunes**: ¿Cuáles son los errores comunes al consumir eventos de Kafka y cómo se manejan en la interfaz de usuario?
- **queDecisionesImplica**: ¿Qué decisiones implica la optimización y escalabilidad del sistema de consumo de eventos de Kafka?

## Criterios de Evaluacion

- Configuración del entorno de desarrollo con Kafka y Angular.
- Publicación de eventos en Kafka cuando se crea una nueva orden.
- Consumo de eventos de Kafka y actualización de la interfaz de usuario en tiempo real.
- Manejo de errores de conexión con Kafka y notificaciones al usuario.
- Optimización del consumo de eventos para manejar un alto volumen de órdenes.
- Aseguramiento de la escalabilidad del sistema para un aumento en el número de órdenes.
- Evaluación y decisión sobre estrategias de particionamiento y replicación de Kafka.

## Mapa de fases

La **Fase 0** es clonar el repositorio, instalar dependencias y correr las pruebas de aceptacion: todas fallan porque la logica de cada pieza esta pendiente.

| Fase | Pieza (skill) | Archivo:simbolo | Criterios | Prueba | Comando |
|------|---------------|-----------------|-----------|--------|---------|
| f1 — Configuración del entorno y publicación de eventos | Validación y construcción de eventos de órdenes | `api/src/application/order-event-publisher.ts:OrderEventPublisher` | Con el broker local disponible, un comando válido produce un único evento en el topic configurado y la publicación solo se confirma después del ack del broker.; Los eventos inválidos no llegan al cliente Kafka y los fallos de serialización o del broker se exponen como errores de publicación. | — | `cd api && npm run build` |
| f1 — Configuración del entorno y publicación de eventos | Adaptación de eventos de dominio al productor Kafka | `api/src/infrastructure/kafka/kafka-order-event.producer.ts:KafkaOrderEventProducer` | Con el broker local disponible, un comando válido produce un único evento en el topic configurado y la publicación solo se confirma después del ack del broker.; Los eventos inválidos no llegan al cliente Kafka y los fallos de serialización o del broker se exponen como errores de publicación. | — | `cd api && npm run build` |
| f2 — Consumo de eventos y actualización de la interfaz | Consumo resiliente y decodificación de mensajes Kafka | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | `(cd api && npm run build) && (cd client && npm run build)` |
| f2 — Consumo de eventos y actualización de la interfaz | Proyección idempotente y difusión de estados de órdenes | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | `(cd api && npm run build) && (cd client && npm run build)` |
| f2 — Consumo de eventos y actualización de la interfaz | Exposición de eventos de órdenes mediante streaming HTTP | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | `(cd api && npm run build) && (cd client && npm run build)` |
| f2 — Consumo de eventos y actualización de la interfaz | Consumo reactivo, reconexión y preservación de estado en Angular | `client/src/app/core/services/order-live-stream.service.ts:OrderLiveStreamService` | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | `(cd api && npm run build) && (cd client && npm run build)` |
| f2 — Consumo de eventos y actualización de la interfaz | Presentación reactiva del estado vivo de órdenes | `client/src/app/orders/order-live-view.component.ts:OrderLiveViewComponent` | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | `(cd api && npm run build) && (cd client && npm run build)` |
| f3 — Optimización y escalabilidad | Procesamiento particionado, concurrencia acotada y confirmación segura de offsets | — | Un lote con eventos de órdenes distintas nunca supera la concurrencia máxima configurada.; Los eventos de una misma orden se entregan al manejador en orden de offset, aunque otras órdenes se procesen en paralelo.; Un lote con un manejador fallido o con tamaño superior al máximo no confirma offsets. | — | `cd api && npm run build` |

## Pruebas de aceptacion

Las pruebas de aceptacion (columna "Prueba" de la tabla) son de **solo lectura**: definen que significa "listo". No las edites, no las borres y no les agregues `skip`; lo que se resuelve es el codigo de cada pieza.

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

## Verificacion

Ejecuta este comando; debe terminar sin errores. Si falla, revisa el mensaje antes de tocar codigo:

```bash
(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q
```

---

*Reto generado automaticamente por Challenge Generator - Pragma*