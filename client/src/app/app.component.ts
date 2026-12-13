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