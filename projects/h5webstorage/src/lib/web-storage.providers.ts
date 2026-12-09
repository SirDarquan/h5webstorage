import { EnvironmentProviders, makeEnvironmentProviders, Provider } from '@angular/core';
import { SERDES_OBJECT, STORAGE_OPTIONS, StorageOptions } from './base-storage.service';
import { LOCAL_STORAGE_OBJECT, LocalStorageService } from './local-storage.service';
import { SESSION_STORAGE_OBJECT, SessionStorageService } from './session-storage.service';

/**
 * Creates a provider for the {@link StorageOptions}.
 * Can be passed in a component's `providers` array alongside `LocalStorage` or `SessionStorage`
 * to create a prefix-scoped storage instance.
 *
 * @param options - A {@link StorageOptions} object
 */
export function ConfigureStorage(options: StorageOptions): Provider {
  return { provide: STORAGE_OPTIONS, useValue: options };
}

/**
 * Registers `LocalStorage`, `SessionStorage`, and their backing storage/serializer providers
 * for standalone Angular applications (e.g. inside `app.config.ts`).
 *
 * @param options - Optional root {@link StorageOptions} (defaults to `{ prefix: '' }`)
 */
export function provideWebStorage(options?: StorageOptions): EnvironmentProviders {
  return makeEnvironmentProviders([
    LocalStorageService,
    SessionStorageService,
    { provide: LOCAL_STORAGE_OBJECT, useFactory: () => globalThis.localStorage },
    { provide: SESSION_STORAGE_OBJECT, useFactory: () => globalThis.sessionStorage },
    { provide: SERDES_OBJECT, useValue: { stringify: JSON.stringify, parse: JSON.parse } },
    ConfigureStorage(options ?? { prefix: '' }),
  ]);
}
