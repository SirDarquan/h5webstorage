import { Component, inject, Injectable, signal } from '@angular/core';
import { LocalStorage, SessionStorage, StorageProperty } from 'h5webstorage';

/**
 * Strongly-typed storage service demonstrating the recommended `@StorageProperty()` pattern:
 * default LocalStorage key, custom `storageKey`, `storage: 'Session'`, and `readOnly: true`.
 */
@Injectable({ providedIn: 'root' })
export class ProfileStorageService {
  public readonly localStorage = inject(LocalStorage);
  public readonly sessionStorage = inject(SessionStorage);

  @StorageProperty()
  public displayName: string | null = 'Angular Dev';

  @StorageProperty({ storageKey: 'profile_theme', storage: 'Local' })
  public theme: 'light' | 'dark' = 'light';

  @StorageProperty({ storageKey: 'session_scratchpad', storage: 'Session' })
  public scratchpad: string | null = 'Temporary session note...';

  @StorageProperty({ storageKey: 'profile_theme', readOnly: true })
  public readonly currentTheme!: string;
}

@Component({
  selector: 'app-storage-property-demo',
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-accent">&#64;StorageProperty()</span>
        <span class="badge badge-local">Typed Service</span>
      </div>
      <h3>Strongly-Typed Storage Service</h3>
      <p class="demo-desc">
        Encapsulate <code>LocalStorage</code> and <code>SessionStorage</code> behind an
        <code>&#64;Injectable()</code> service using <code>&#64;StorageProperty()</code>.
      </p>

      <div class="form-grid">
        <label>
          <span><code>displayName</code> (LocalStorage, default key)</span>
          <input
            type="text"
            [value]="profile.displayName ?? ''"
            (input)="onDisplayNameInput($event)"
          />
        </label>

        <label>
          <span><code>theme</code> (LocalStorage, <code>storageKey: 'profile_theme'</code>)</span>
          <select [value]="profile.theme" (change)="onThemeChange($event)">
            <option value="light" [selected]="profile.theme === 'light'">light</option>
            <option value="dark" [selected]="profile.theme === 'dark'">dark</option>
          </select>
        </label>

        <label>
          <span><code>scratchpad</code> (SessionStorage, <code>storage: 'Session'</code>)</span>
          <input
            type="text"
            [value]="profile.scratchpad ?? ''"
            (input)="onScratchpadInput($event)"
          />
        </label>

        <div class="readonly-box">
          <div>
            <strong><code>currentTheme</code> (<code>readOnly: true</code>):</strong>
            <span class="code-pill">{{ profile.currentTheme }}</span>
          </div>
          <button type="button" class="secondary" (click)="testReadOnlyWrite()">
            Test readOnly Write
          </button>
          @if (readOnlyError()) {
            <p class="error-msg" role="alert">{{ readOnlyError() }}</p>
          }
        </div>
      </div>
    </section>
  `,
})
export class StoragePropertyDemo {
  protected readonly profile = inject(ProfileStorageService);
  protected readonly readOnlyError = signal<string | null>(null);

  onDisplayNameInput(event: Event): void {
    this.profile.displayName = (event.target as HTMLInputElement).value;
  }

  onThemeChange(event: Event): void {
    this.profile.theme = (event.target as HTMLSelectElement).value as 'light' | 'dark';
  }

  onScratchpadInput(event: Event): void {
    this.profile.scratchpad = (event.target as HTMLInputElement).value;
  }

  testReadOnlyWrite(): void {
    try {
      (this.profile as { currentTheme: string }).currentTheme = 'neon';
      this.readOnlyError.set(null);
    } catch (err) {
      this.readOnlyError.set(err instanceof Error ? `${err.name}: ${err.message}` : String(err));
    }
  }
}
