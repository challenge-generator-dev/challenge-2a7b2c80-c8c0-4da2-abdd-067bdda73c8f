# AGENTS.md

Instrucciones para el agente de IA que abra este repositorio (Claude Code, Cursor, Codex, Copilot, Gemini). Se cargan solas: no hay que pegar nada en ningun chat.

## Que es este repositorio

Es el codigo base de un reto de aprendizaje de Pragma: **Implementación de un sistema de monitoreo de órdenes en tiempo real**.

| | |
|---|---|
| Tema | Consumo de eventos en tiempo real con Kafka |
| Nivel | advanced-l2 |
| Chapter | Frontend |
| Especialidad | Node |
| Stack | TypeScript 5.7 / NestJS 11 |
| Patron arquitectonico | Arquitectura hexagonal por puertos y adaptadores, con aplicación de casos de uso, productor y consumidor Kafka, proyección idempotente en memoria y exposición HTTP/SSE |
| Tiempo estimado | 10 horas |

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

## Receta del stack

Esqueleto obligatorio:

- `package.json y tsconfig.json en la raiz`
- `src/main.ts como bootstrap`
- `modulo raiz de Nest`
- `src/domain con entidades y puertos`
- `src/application con casos de uso`
- `src/infrastructure con repositorios y controller`

Trampas conocidas:

- No inventes versiones de npm. Usa rango con caret (`^5.7.2`) sobre una version que exista, o deja que el paquete la resuelva. Una version inexistente (ej. `@types/react-router-dom@6.19.0`) hace fallar `npm install` con ETARGET y el proyecto no instala.
- Los paquetes `@types/*` solo hacen falta para librerias que no traen sus propios tipos. React Router, NestJS y Prisma ya los traen: agregar `@types/` de esos rompe o sobra.
- El `tsconfig.json` es obligatorio: sin el, `tsc` no sabe que compilar.

Dependencias:

- @nestjs/common 10.4.22
- @nestjs/core 10.4.22
- @nestjs/platform-express 10.4.22
- class-transformer 0.5.1
- class-validator 0.15.1
- express 5.3.0
- kafkajs 2.2.4
- reflect-metadata 0.2.2
- rxjs 7.8.2
- @types/express 4.17.25
- @types/node 22.20.5
- typescript 5.7.3
- jest 29.7.0
- ts-jest 29.2.5
- @types/jest 29.5.14

## Tu tarea

Dejar este proyecto en estado **verificable**: que el comando de verificacion corra sin errores. Escribi los archivos en disco, en este repositorio. No generes ZIPs ni archivos adjuntos.

En orden:

1. Segui el orden de arranque del mapa de componentes (infraestructura local primero) y corre `(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q` desde la raiz: mira que falla.
2. Completa lo que falte de la lista de abajo: manifiesto de dependencias, punto de entrada, capa de interfaz y las capas del patron declarado.
3. Arregla SOLO los errores que impiden compilar o arrancar.
4. Volve a correr `(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q` hasta que pase.
5. Pará ahí.

## Regla dura: las fases son trabajo del humano

**PROHIBIDO implementar los entregables de las fases.** El valor del reto esta en que la persona los resuelva. Tu trabajo es que tenga un proyecto que arranca; el hueco pedagogico se queda como esta.

No resuelvas nada de esto:

- **Fase 1 — Configuración del entorno y publicación de eventos**: Entorno de desarrollo configurado y script para publicar eventos en Kafka.
- **Fase 2 — Consumo de eventos y actualización de la interfaz**: Consumidor de eventos de Kafka que actualiza la interfaz de usuario y maneja errores de conexión.
- **Fase 3 — Optimización y escalabilidad**: Procesador particionado de eventos con concurrencia acotada, orden garantizado por orden y confirmación de offsets únicamente después de aplicar correctamente el lote.

Distincion operativa:

- **Arreglar** (si): import faltante, tipo que no existe, dependencia sin declarar, error de sintaxis, archivo referenciado que no existe.
- **No tocar** (no): logica de negocio incompleta, validaciones ausentes, secretos hardcodeados, APIs deprecadas que funcionan, concurrencia insegura, patrones mejorables. Eso es lo que la persona tiene que encontrar.

## Superficie de practica (NO completes)

Estos archivos SON el ejercicio de la persona. No los implementes; deja stubs. No toques la logica que el reto pide completar.

- [ ] `api/src/application/order-event-publisher.ts` — La pieza p1 (Validación y construcción de eventos de órdenes, fase f1) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `api/src/infrastructure/kafka/kafka-order-event.producer.ts` — La pieza p2 (Adaptación de eventos de dominio al productor Kafka, fase f1) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `api/src/infrastructure/kafka/kafka-order-event.consumer.ts` — La pieza p3 (Consumo resiliente y decodificación de mensajes Kafka, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `api/src/application/order-event-stream.service.ts` — La pieza p4 (Proyección idempotente y difusión de estados de órdenes, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `api/src/application/partitioned-order-event-processor.ts` — La pieza p8 (Procesamiento particionado, concurrencia acotada y confirmación segura de offsets, fase f3) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — absorbida: fuga de la pieza p1
- [ ] `api/src/interfaces/http/orders.controller.ts` — absorbida: fuga de la pieza p1
- [ ] `client/src/app/core/services/order-live-stream.service.ts` — La pieza p6 (Consumo reactivo, reconexión y preservación de estado en Angular, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `client/src/app/orders/order-live-view.component.ts` — La pieza p7 (Presentación reactiva del estado vivo de órdenes, fase f2) vive aqui: este archivo es su unico dueno (blueprint v2).
- [ ] `client/src/app/core/services/browser-order-event-source.ts` — absorbida: fuga de la pieza p6

## Mapa de fases

La **Fase 0** es clonar el repositorio, instalar dependencias y correr las pruebas de aceptacion: todas fallan porque la logica de cada pieza esta pendiente.

| Fase | Pieza (skill) | Archivo:simbolo | Criterios | Prueba | Comando |
|------|---------------|-----------------|-----------|--------|---------|
| f1 — Configuración del entorno y publicación de eventos | Validación y construcción de eventos de órdenes | `api/src/application/order-event-publisher.ts:OrderEventPublisher` | Con el broker local disponible, un comando válido produce un único evento en el topic configurado y la publicación solo se confirma después del ack del broker.; Los eventos inválidos no llegan al cliente Kafka y los fallos de serialización o del broker se exponen como errores de publicación. | — | — |
| f1 — Configuración del entorno y publicación de eventos | Adaptación de eventos de dominio al productor Kafka | `api/src/infrastructure/kafka/kafka-order-event.producer.ts:KafkaOrderEventProducer` | Con el broker local disponible, un comando válido produce un único evento en el topic configurado y la publicación solo se confirma después del ack del broker.; Los eventos inválidos no llegan al cliente Kafka y los fallos de serialización o del broker se exponen como errores de publicación. | — | — |
| f2 — Consumo de eventos y actualización de la interfaz | Consumo resiliente y decodificación de mensajes Kafka | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | — |
| f2 — Consumo de eventos y actualización de la interfaz | Proyección idempotente y difusión de estados de órdenes | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | — |
| f2 — Consumo de eventos y actualización de la interfaz | Exposición de eventos de órdenes mediante streaming HTTP | — | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | — |
| f2 — Consumo de eventos y actualización de la interfaz | Consumo reactivo, reconexión y preservación de estado en Angular | `client/src/app/core/services/order-live-stream.service.ts:OrderLiveStreamService` | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | — |
| f2 — Consumo de eventos y actualización de la interfaz | Presentación reactiva del estado vivo de órdenes | `client/src/app/orders/order-live-view.component.ts:OrderLiveViewComponent` | Un evento consumido actualiza la proyección de la orden y aparece en la vista Angular sin recargar la página.; Los eventos duplicados o atrasados no modifican la proyección ni generan actualizaciones visuales.; Los payloads inválidos y los cortes de conexión se reportan sin corromper el último estado; el stream de interfaz puede reconectarse. | — | — |
| f3 — Optimización y escalabilidad | Procesamiento particionado, concurrencia acotada y confirmación segura de offsets | — | Un lote con eventos de órdenes distintas nunca supera la concurrencia máxima configurada.; Los eventos de una misma orden se entregan al manejador en orden de offset, aunque otras órdenes se procesen en paralelo.; Un lote con un manejador fallido o con tamaño superior al máximo no confirma offsets. | — | — |

## Pruebas de aceptacion y ubicacion de la logica

Las pruebas de aceptacion (columna "Prueba" de la tabla) son de **solo lectura**: definen que significa "listo". No las edites, no las borres y no les agregues `skip`; lo que se resuelve es el codigo de cada pieza.

La logica de cada pieza va en su archivo; no la muevas a otro.

## Lo que falta y tenes que completar

### 1. Archivos que la arquitectura declara (3 de 40)

La propuesta arquitectonica del reto los lista y no llegaron al repo. Crealos con implementacion real, respetando la capa en la que viven:

- [ ] `api/src/acceptance/f1.test.ts`
- [ ] `api/src/acceptance/f2.test.ts`
- [ ] `api/src/acceptance/f3.test.ts`

### 2. Referencias colgando (7)

Salieron de un analisis estatico del codigo que SI esta en el repo. Cada una rompe la compilacion:

- [ ] `api/src/domain/models/order-event.models.ts` — `OrderStatus.trim`
      Se invoca `trim` sobre `OrderStatus`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/infrastructure/kafka/kafka-consumer.client.ts` — `KafkaConsumerPauseApi.assignment`
      Se invoca `assignment` sobre `KafkaConsumerPauseApi`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/infrastructure/kafka/kafka-consumer.client.ts` — `KafkaConsumerPauseApi.paused`
      Se invoca `paused` sobre `KafkaConsumerPauseApi`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.next`
      Se invoca `next` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.complete`
      Se invoca `complete` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/infrastructure/streaming/in-memory-order-update.bus.ts` — `OrderSubscriber.listener`
      Se invoca `listener` sobre `OrderSubscriber`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.
- [ ] `api/src/interfaces/http/http-exception.filter.ts` — `NormalizedHttpError.slice`
      Se invoca `slice` sobre `NormalizedHttpError`, pero esa clase no declara ese metodo. Agregalo con su implementacion real, o usa uno de los que si declara.

### Presentes (48)

- `api/package.json`
- `api/tsconfig.json`
- `api/src/config/kafka.config.ts`
- `api/src/domain/models/order-event.models.ts`
- `api/src/domain/models/order-batch.models.ts`
- `api/src/domain/models/kafka-settings.models.ts`
- `api/src/domain/errors/order-event.errors.ts`
- `api/src/domain/ports/order-event-sink.port.ts`
- `api/src/application/order-event-publisher.ts`
- `api/src/infrastructure/kafka/kafka-order-event.producer.ts`
- `api/src/domain/ports/order-event-handler.port.ts`
- `api/src/domain/ports/order-projection-store.port.ts`
- `api/src/domain/ports/order-update.ports.ts`
- `api/src/domain/ports/order-batch.ports.ts`
- `api/src/infrastructure/kafka/kafka-consumer.client.ts`
- `api/src/infrastructure/persistence/in-memory-order-projection.store.ts`
- `api/src/infrastructure/streaming/in-memory-order-update.bus.ts`
- `api/src/interfaces/http/dto/order-http.dto.ts`
- `api/src/interfaces/http/orders.controller.ts`
- `api/src/interfaces/http/order-events.controller.ts`
- `api/src/infrastructure/kafka/kafka-producer.client.ts`
- `api/src/interfaces/http/http-exception.filter.ts`
- `api/src/infrastructure/kafka/kafka-order-event.consumer.ts`
- `api/src/application/order-event-stream.service.ts`
- `api/src/application/partitioned-order-event-processor.ts`
- `api/src/main.ts`
- `api/src/app.module.ts`
- `api/src/order-events.module.ts`
- `client/src/app/app.component.ts`
- `client/package.json`
- `client/angular.json`
- `client/tsconfig.json`
- `client/tsconfig.app.json`
- `client/src/index.html`
- `client/src/styles.css`
- `client/src/main.ts`
- `client/src/app/app.config.ts`
- `client/src/app/core/models/order-stream.models.ts`
- `client/src/app/core/config/order-stream.config.ts`
- `client/src/app/core/ports/order-event-source.port.ts`
- `client/src/app/core/ports/order-live-stream.port.ts`
- `client/src/app/core/services/browser-order-event-source.ts`
- `client/src/app/core/services/order-live-stream.service.ts`
- `client/src/app/orders/order-live-view.component.ts`
- `client/src/app/core/services/connection-notification.service.ts`
- `docker-compose.yml`
- `infra-local/README.md`
- `infra-local/kafka/create-topics.sh`

### Capas del patron declarado

Son las capas que la propuesta arquitectonica plantea, marcadas segun existan hoy en el repo. Orientan donde poner el codigo nuevo; no son una condicion para compilar.

- `api` (presente)
- `api/src` (presente)
- `api/src/config` (presente)
- `api/src/domain/models` (presente)
- `api/src/domain/ports` (presente)
- `api/src/domain/errors` (presente)
- `api/src/application` (presente)
- `api/src/infrastructure/kafka` (presente)
- `api/src/infrastructure/persistence` (presente)
- `api/src/infrastructure/streaming` (presente)
- `api/src/interfaces/http` (presente)
- `api/src/interfaces/http/dto` (presente)
- `client` (presente)
- `client/src/app` (presente)
- `client/src/app/core/config` (presente)
- `client/src/app/core/models` (presente)
- `client/src/app/core/ports` (presente)
- `client/src/app/core/providers` (ausente)
- `client/src/app/core/services` (presente)
- `client/src/app/orders` (presente)

## Verificacion

```bash
(cd api && npm install --no-audit --no-fund && npm run build) && (cd client && npm install --no-audit --no-fund && npm run build) && docker compose config -q
```

El comando tiene que pasar SIN implementar los archivos de la superficie de practica: solo andamiaje.

Ese comando pasando es la definicion de "terminado" para vos.

## Convenciones que tenes que respetar

- Un solo ecosistema: no declares librerias de otro lenguaje ni mezcles gestores de paquetes.
- Toda libreria que uses tiene que estar declarada en el manifiesto de dependencias.
- Todo import declarado tiene que usarse; todo tipo usado tiene que existir o venir de una dependencia declarada.
- Cada componente vive en su carpeta: instala y compila dentro de ella, y no muevas archivos entre componentes.
- Respeta los contratos entre componentes (endpoints, topics) tal como estan declarados en el mapa de componentes.
- El patron es **Arquitectura hexagonal por puertos y adaptadores, con aplicación de casos de uso, productor y consumidor Kafka, proyección idempotente en memoria y exposición HTTP/SSE**: los contratos (interfaces, puertos) los define la capa interna y los implementa la externa, nunca al revés.
- Los archivos que crees llevan implementacion real, no stubs: sin `TODO`, sin cuerpos vacios, sin `// getters y setters`.

## Contexto del candidato

Sirve para calibrar el nivel del codigo, no para resolver las fases.

- Perfil: Chapter Frontend, Especialidad Desarrollador, Tecnología Angular, Advanced L2
- Brecha que el reto ataca: Publicar y consumir eventos en un topic Kafka y mostrarlos en tiempo real (corrida e2e matriz-6)
- Mision: Mostrar en vivo el estado de las ordenes

---

*Generado por Challenge Generator — Pragma. `README.md` tiene el enunciado completo del reto para la persona. `PROMPT_MEJORA.md` es la variante para pegar en un chat, si se prefiere ese flujo.*
