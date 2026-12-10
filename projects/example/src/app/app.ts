import { Component, inject, InjectionToken, signal } from '@angular/core';
import { LocalStorage, SessionStorage } from 'h5webstorage';
import { LocalTodoSection, SessionTodoSection } from './todo-section.component';
import { LocalGroceriesSection, SessionGroceriesSection } from './groceries-list.component';
import { StorageInspector } from './storage-inspector.component';
import { StoragePropertyDemo } from './storage-property-demo.component';
import { CustomSerdesDemo } from './custom-serdes-demo.component';
import { LegacyStorageDemo } from './legacy-storage-demo.component';

export type ActiveTab = 'local' | 'session' | 'advanced';

export type BootstrapModeId =
  'standalone-zoneless' | 'standalone-zone' | 'ngmodule-zoneless' | 'ngmodule-zone';

export interface BootstrapModeOption {
  readonly id: BootstrapModeId;
  readonly label: string;
  readonly subpath: string;
}

export const BOOTSTRAP_MODES: readonly BootstrapModeOption[] = [
  { id: 'standalone-zoneless', label: 'Standalone · Zoneless', subpath: '' },
  { id: 'standalone-zone', label: 'Standalone · Zone.js', subpath: 'standalone-zone' },
  { id: 'ngmodule-zoneless', label: 'NgModule · Zoneless', subpath: 'ngmodule-zoneless' },
  { id: 'ngmodule-zone', label: 'NgModule · Zone.js', subpath: 'ngmodule-zone' },
];

export const BOOTSTRAP_MODE = new InjectionToken<BootstrapModeId>('BOOTSTRAP_MODE', {
  providedIn: 'root',
  factory: () => 'standalone-zoneless',
});

export const TODO_APP_IMPORTS = [
  LocalTodoSection,
  SessionTodoSection,
  LocalGroceriesSection,
  SessionGroceriesSection,
  StorageInspector,
  StoragePropertyDemo,
  CustomSerdesDemo,
  LegacyStorageDemo,
];

export const TODO_APP_TEMPLATE = `
    <header class="app-header">
      <div class="header-main">
        <div>
          <div class="header-title-row">
            <h1>h5webstorage</h1>
            <nav class="mode-switcher" aria-label="Angular bootstrap mode">
              @for (mode of modes; track mode.id) {
                <a
                  class="mode-pill"
                  [class.active]="mode.id === bootstrapMode"
                  [attr.aria-current]="mode.id === bootstrapMode ? 'page' : null"
                  [href]="modeHref(mode)"
                >
                  {{ mode.label }}
                </a>
              }
            </nav>
          </div>
          <p class="subtitle">
            HTML5 WebStorage API for Angular — two-way bound <code>LocalStorage</code>,
            <code>SessionStorage</code>, <code>&#64;StorageProperty()</code>, and
            <code>ConfigureStorage</code>
          </p>
        </div>
        <div class="header-links">
          <button type="button" class="secondary" (click)="openNewTab()">
            Open in New Tab (Test Sync)
          </button>
          <a
            href="https://github.com/SirDarquan/h5webstorage"
            target="_blank"
            rel="noopener noreferrer"
            class="header-link"
          >
            GitHub
          </a>
          <a
            href="https://www.npmjs.com/package/h5webstorage"
            target="_blank"
            rel="noopener noreferrer"
            class="header-link"
          >
            npm
          </a>
        </div>
      </div>

      <nav class="tab-nav" role="tablist" aria-label="Example sections">
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'local'"
          [class.active]="activeTab() === 'local'"
          (click)="activeTab.set('local')"
        >
          LocalStorage
        </button>
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'session'"
          [class.active]="activeTab() === 'session'"
          (click)="activeTab.set('session')"
        >
          SessionStorage
        </button>
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeTab() === 'advanced'"
          [class.active]="activeTab() === 'advanced'"
          (click)="activeTab.set('advanced')"
        >
          Advanced Features
        </button>
      </nav>
    </header>

    <main class="app-main">
      @let tab = activeTab();
      @switch (tab) {
        @case ('local') {
          <div class="tab-workspace">
            <div class="storage-column">
              <h2 class="column-title">
                <span class="badge badge-local">localStorage</span>
                Persists across tabs &amp; browser restarts
              </h2>
              <app-local-todo-section />
              <app-local-groceries-section />
            </div>
            <div class="inspector-column">
              <app-storage-inspector
                [label]="'Live localStorage (prefix: &quot;&quot; — all keys)'"
                [storage]="localStorage"
              />
            </div>
          </div>
        }
        @case ('session') {
          <div class="tab-workspace">
            <div class="storage-column">
              <h2 class="column-title">
                <span class="badge badge-session">sessionStorage</span>
                Scoped to this browser tab
              </h2>
              <app-session-todo-section />
              <app-session-groceries-section />
            </div>
            <div class="inspector-column">
              <app-storage-inspector
                [label]="'Live sessionStorage (prefix: &quot;&quot; — all keys)'"
                [storage]="sessionStorage"
              />
            </div>
          </div>
        }
        @case ('advanced') {
          <div class="advanced-grid">
            <app-storage-property-demo />
            <app-custom-serdes-demo />
            <app-legacy-storage-demo />
            <div class="advanced-inspectors">
              <app-storage-inspector
                [label]="'Live localStorage (prefix: &quot;&quot; — all keys)'"
                [storage]="localStorage"
              />
              <app-storage-inspector
                [label]="'Live sessionStorage (prefix: &quot;&quot; — all keys)'"
                [storage]="sessionStorage"
              />
            </div>
          </div>
        }
        @default never;
      }
    </main>
  `;

export abstract class TodoAppBase {
  public readonly localStorage = inject(LocalStorage);
  public readonly sessionStorage = inject(SessionStorage);
  public readonly bootstrapMode = inject(BOOTSTRAP_MODE);
  public readonly modes = BOOTSTRAP_MODES;
  public readonly activeTab = signal<ActiveTab>('local');

  modeHref(target: BootstrapModeOption): string {
    const currentIsRoot = this.bootstrapMode === 'standalone-zoneless';
    const prefix = currentIsRoot ? './' : '../';
    return target.subpath ? `${prefix}${target.subpath}/` : prefix;
  }

  openNewTab(): void {
    window.open(window.location.href, '_blank', 'noopener,noreferrer');
  }
}

@Component({
  selector: 'todo-app',
  imports: TODO_APP_IMPORTS,
  template: TODO_APP_TEMPLATE,
})
export class TodoApp extends TodoAppBase {}
