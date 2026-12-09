import { Component, inject, signal } from '@angular/core';
import { ConfigureStorage, LOCAL_STORAGE_OBJECT, LocalStorage } from 'h5webstorage';

const LEGACY_DEFAULT_KEY = 'legacy-default/rawMessage';
const LEGACY_RECOVER_KEY = 'legacy-recover/rawMessage';
const LEGACY_VALUE = 'Plain text from legacy app (not JSON)';

@Component({
  selector: 'app-legacy-default-reader',
  providers: [
    LocalStorage,
    ConfigureStorage({ prefix: 'legacy-default/', serializeOnException: false }),
  ],
  template: `
    <div class="comparison-box">
      <strong><code>serializeOnException: false</code> (default)</strong>
      <code>{{ value }}</code>
    </div>
  `,
})
export class LegacyDefaultReader {
  private readonly storage = inject(LocalStorage);

  get value(): string {
    return JSON.stringify(this.storage.getItem('rawMessage') ?? null);
  }
}

@Component({
  selector: 'app-legacy-recovery-reader',
  providers: [
    LocalStorage,
    ConfigureStorage({ prefix: 'legacy-recover/', serializeOnException: true }),
  ],
  template: `
    <div class="comparison-box">
      <strong><code>serializeOnException: true</code></strong>
      <code>{{ value }}</code>
    </div>
  `,
})
export class LegacyRecoveryReader {
  private readonly storage = inject(LocalStorage);

  get value(): string {
    return JSON.stringify(this.storage.getItem('rawMessage') ?? null);
  }
}

@Component({
  selector: 'app-legacy-storage-demo',
  imports: [LegacyDefaultReader, LegacyRecoveryReader],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-accent">serializeOnException</span>
        <span class="badge badge-prefix">legacy-default/ &amp; legacy-recover/</span>
      </div>
      <h3>Legacy Non-JSON Data Handling</h3>
      <p class="demo-desc">
        Write an unquoted string directly into <code>window.localStorage</code> and compare how
        <code>serializeOnException: false</code> (returns <code>null</code>) vs
        <code>serializeOnException: true</code> (recovers &amp; serializes the raw string) behaves.
      </p>

      <div class="action-row">
        <button type="button" (click)="writeLegacyValue()">Write Raw Non-JSON String</button>
        <button type="button" class="secondary" (click)="clearLegacyValue()">
          Clear Legacy Keys
        </button>
      </div>

      <p class="raw-indicator">
        Raw <code>localStorage.getItem('{{ recoverKey }}')</code>:
        <code>{{ rawValue }}</code>
      </p>

      @if (revision() % 2 === 0) {
        <div class="comparison-row">
          <app-legacy-default-reader />
          <app-legacy-recovery-reader />
        </div>
      } @else {
        <div class="comparison-row">
          <app-legacy-default-reader />
          <app-legacy-recovery-reader />
        </div>
      }
    </section>
  `,
})
export class LegacyStorageDemo {
  private readonly nativeStorage = inject(LOCAL_STORAGE_OBJECT);

  protected readonly recoverKey = LEGACY_RECOVER_KEY;
  protected readonly revision = signal(0);

  get rawValue(): string {
    return this.nativeStorage.getItem(LEGACY_RECOVER_KEY) ?? '(not set)';
  }

  writeLegacyValue(): void {
    this.nativeStorage.setItem(LEGACY_DEFAULT_KEY, LEGACY_VALUE);
    this.nativeStorage.setItem(LEGACY_RECOVER_KEY, LEGACY_VALUE);
    this.revision.update((r) => r + 1);
  }

  clearLegacyValue(): void {
    this.nativeStorage.removeItem(LEGACY_DEFAULT_KEY);
    this.nativeStorage.removeItem(LEGACY_RECOVER_KEY);
    this.revision.update((r) => r + 1);
  }
}
