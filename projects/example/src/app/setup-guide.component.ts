import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { BOOTSTRAP_MODE, BOOTSTRAP_MODES, BootstrapModeId, getModeHref } from './bootstrap-mode';
import { INSTALL_COMMAND, SETUP_GUIDES, TSCONFIG_SNIPPET } from './setup-examples.data';

@Component({
  selector: 'app-setup-guide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="setup-guide">
      <section class="demo-card setup-install-card">
        <div class="setup-install-row">
          <div>
            <h3>1. Install the library</h3>
            <p class="demo-desc setup-install-desc">
              Add <code>h5webstorage</code> to your Angular project, then pick your bootstrap mode
              below.
            </p>
          </div>
          <div class="setup-install-cmd">
            <code>{{ installCommand }}</code>
            <button
              type="button"
              class="secondary copy-btn"
              (click)="copySnippet('install', installCommand)"
            >
              {{ copiedKey() === 'install' ? 'Copied!' : 'Copy' }}
            </button>
          </div>
        </div>
      </section>

      <section class="demo-card">
        <div class="setup-header-row">
          <div>
            <h3>2. Configure your Angular bootstrap mode</h3>
            <p class="demo-desc setup-install-desc">
              Only the files that differ for each combination of Standalone / NgModule and Zoneless
              / Zone.js.
            </p>
          </div>
          <div class="setup-mode-tabs" role="group" aria-label="Select setup mode">
            @for (mode of modes; track mode.id) {
              <button
                type="button"
                class="setup-mode-btn"
                [class.active]="selectedMode() === mode.id"
                [attr.aria-pressed]="selectedMode() === mode.id"
                (click)="selectMode(mode.id)"
              >
                {{ mode.label }}
                @if (mode.id === currentMode) {
                  <span class="running-dot" aria-hidden="true" title="Currently running mode"
                    >•</span
                  >
                }
              </button>
            }
          </div>
        </div>

        @let guide = activeGuide();
        <div class="setup-summary">
          <div class="setup-summary-top">
            <div class="setup-summary-title">
              <h4>{{ guide.title }}</h4>
              @if (guide.id === currentMode) {
                <span class="badge badge-accent">Running now</span>
              } @else {
                <a class="switch-mode-link" [href]="selectedModeHref()">
                  Switch live app to {{ guide.title }} →
                </a>
              }
            </div>
            <p class="demo-desc">{{ guide.subtitle }}</p>
          </div>

          <dl class="setup-meta-grid">
            <div class="setup-meta-item">
              <dt>Provider Registration</dt>
              <dd>
                <code>{{ guide.providerApi }}</code>
              </dd>
            </div>
            <div class="setup-meta-item">
              <dt>Bootstrap API</dt>
              <dd>
                <code>{{ guide.bootstrapApi }}</code>
              </dd>
            </div>
            <div class="setup-meta-item">
              <dt>Change Detection</dt>
              <dd>{{ guide.changeDetection }}</dd>
            </div>
          </dl>
        </div>

        <div class="setup-files">
          @for (file of guide.files; track file.filename) {
            @let snippetKey = guide.id + ':' + file.filename;
            <article class="code-card">
              <header class="code-card-header">
                <div class="code-card-title">
                  <code class="code-filename">{{ file.filename }}</code>
                  <span class="badge badge-prefix">{{ file.role }}</span>
                </div>
                <button
                  type="button"
                  class="copy-btn copy-btn-dark"
                  (click)="copySnippet(snippetKey, file.code)"
                >
                  {{ copiedKey() === snippetKey ? 'Copied!' : 'Copy' }}
                </button>
              </header>
              <pre class="code-block"><code>{{ file.code }}</code></pre>
            </article>
          }
        </div>
      </section>

      <section class="demo-card setup-callout">
        <div class="card-header">
          <span class="badge badge-prefix">tsconfig.json</span>
          <span class="badge badge-local">TypeScript Note</span>
        </div>
        <h3>Using <code>&#64;StorageProperty()</code> with field initializers</h3>
        <p class="demo-desc">
          If you decorate class properties with initial values (for example
          <code>&#64;StorageProperty() theme = 'light'</code>), set
          <code>"useDefineForClassFields": false</code> in your <code>tsconfig.json</code> so
          TypeScript invokes the decorator setter instead of overwriting it.
        </p>
        <article class="code-card">
          <header class="code-card-header">
            <div class="code-card-title">
              <code class="code-filename">tsconfig.json</code>
              <span class="badge badge-prefix">Compiler option</span>
            </div>
            <button
              type="button"
              class="copy-btn copy-btn-dark"
              (click)="copySnippet('tsconfig', tsconfigSnippet)"
            >
              {{ copiedKey() === 'tsconfig' ? 'Copied!' : 'Copy' }}
            </button>
          </header>
          <pre class="code-block"><code>{{ tsconfigSnippet }}</code></pre>
        </article>
      </section>
    </div>
  `,
})
export class SetupGuide {
  private readonly destroyRef = inject(DestroyRef);
  private copyResetTimer: ReturnType<typeof setTimeout> | null = null;

  public readonly currentMode = inject(BOOTSTRAP_MODE);
  public readonly modes = BOOTSTRAP_MODES;
  public readonly installCommand = INSTALL_COMMAND;
  public readonly tsconfigSnippet = TSCONFIG_SNIPPET;

  public readonly selectedMode = signal<BootstrapModeId>(this.currentMode);
  public readonly copiedKey = signal<string | null>(null);

  public readonly activeGuide = computed(() => SETUP_GUIDES[this.selectedMode()]);

  public readonly selectedModeHref = computed(() => {
    const target = this.modes.find((m) => m.id === this.selectedMode()) ?? this.modes[0];
    return getModeHref(this.currentMode, target);
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copyResetTimer !== null) {
        clearTimeout(this.copyResetTimer);
      }
    });
  }

  selectMode(mode: BootstrapModeId): void {
    this.selectedMode.set(mode);
  }

  async copySnippet(key: string, text: string): Promise<void> {
    if (!navigator.clipboard?.writeText) {
      return;
    }
    await navigator.clipboard.writeText(text);
    this.copiedKey.set(key);
    if (this.copyResetTimer !== null) {
      clearTimeout(this.copyResetTimer);
    }
    this.copyResetTimer = setTimeout(() => {
      this.copiedKey.set(null);
      this.copyResetTimer = null;
    }, 1500);
  }
}
