import { inject, Injectable, InjectionToken } from '@angular/core';
import { BaseStorageService } from './base-storage.service';

/**
 * Token used to inject an object as the storage backend of the SessionStorage object. By default, the storage
 * backend is the native sessionStorage object but can be substituted to allow for testing or customized storage
 * like to remote storage.
 */
export const SESSION_STORAGE_OBJECT = new InjectionToken<Storage>('sessionstorage', {
  providedIn: 'root',
  factory: () => globalThis.sessionStorage,
});

/**
 * Represents the native {@link https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage sessionStorage} object.
 * Can be injected into a component or service that needs access to sessionStorage.
 */
@Injectable()
export class SessionStorageService extends BaseStorageService {
  protected override getStorageBackend(): Storage {
    return inject(SESSION_STORAGE_OBJECT);
  }
}
