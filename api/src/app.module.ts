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