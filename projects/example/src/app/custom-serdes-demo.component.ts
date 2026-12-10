import { Component, inject } from '@angular/core';
import {
  ConfigureStorage,
  LOCAL_STORAGE_OBJECT,
  LocalStorage,
  SERDES_OBJECT,
  SerdesObject,
} from 'h5webstorage';

/**
 * Custom Base64 SerDes object demonstrating how `SERDES_OBJECT` can transparently transform
 * values between memory and browser storage (e.g. for obfuscation or encryption).
 */
export const base64Serdes: SerdesObject = {
  stringify: (value: unknown): string => {
    const json = JSON.stringify(value);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCodePoint(byte);
    }
    return btoa(binary);
  },
  parse: (text: string): unknown => {
    const binary = atob(text);
    const bytes = Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0);
    return JSON.parse(new TextDecoder().decode(bytes));
  },
};

@Component({
  selector: 'app-custom-serdes-demo',
  providers: [
    LocalStorage,
    ConfigureStorage({ prefix: 'vault/' }),
    { provide: SERDES_OBJECT, useValue: base64Serdes },
  ],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-accent">SERDES_OBJECT</span>
        <span class="badge badge-prefix">prefix: "vault/"</span>
      </div>
      <h3>Custom Serializer / Deserializer (Base64 Vault)</h3>
      <p class="demo-desc">
        Overrides <code>SERDES_OBJECT</code> in component providers so values are encoded as Base64
        in <code>localStorage</code> while remaining plain values in TypeScript.
      </p>

      <div class="form-grid">
        <label>
          <span>Decoded secret note (read/written via <code>LocalStorage</code>)</span>
          <input
            type="text"
            [value]="secretNote"
            (input)="onSecretNoteInput($event)"
            placeholder="Type a secret..."
          />
        </label>

        <div class="comparison-row">
          <div class="comparison-box">
            <strong>In-memory value (<code>vault['note']</code>)</strong>
            <code>{{ secretNote }}</code>
          </div>
          <div class="comparison-box">
            <strong>Raw <code>localStorage.getItem('vault/note')</code></strong>
            <code class="wrap-anywhere">{{ rawStoredValue }}</code>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class CustomSerdesDemo {
  private readonly vault = inject(LocalStorage);
  private readonly nativeStorage = inject(LOCAL_STORAGE_OBJECT);

  constructor() {
    if (this.vault['note'] === undefined) {
      this.vault['note'] = 'Top secret Angular storage!';
    }
  }

  get secretNote(): string {
    return this.vault.getItem<string>('note') ?? '';
  }

  set secretNote(value: string) {
    this.vault.setItem('note', value);
  }

  onSecretNoteInput(event: Event): void {
    this.secretNote = (event.target as HTMLInputElement).value;
  }

  get rawStoredValue(): string {
    return this.nativeStorage.getItem('vault/note') ?? '(empty)';
  }
}
