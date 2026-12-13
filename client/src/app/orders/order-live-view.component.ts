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