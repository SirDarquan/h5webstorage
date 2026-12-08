import { inject, Injectable, InjectionToken } from '@angular/core';
import { BaseStorageService } from './base-storage.service';

/**
 * Token used to inject an object as the storage backend of the LocalStorage object. By default, the storage
 * backend is the native localStorage object but can be substituted to allow for testing or customized storage
 * like to remote storage.
 */
export const LOCAL_STORAGE_OBJECT = new InjectionToken<Storage>('localstorage', {
  providedIn: 'root',
  factory: () => globalThis.localStorage,
});

/**
 * Represents the native {@link https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage localStorage} object.
 * Can be injected into a component or service that needs access to localStorage.
 */
@Injectable()
export class LocalStorageService extends BaseStorageService {
  protected override getStorageBackend(): Storage {
    return inject(LOCAL_STORAGE_OBJECT);
  }
}
