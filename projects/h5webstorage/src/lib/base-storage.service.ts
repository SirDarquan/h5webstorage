import {
  afterEveryRender,
  AfterRenderRef,
  ApplicationRef,
  inject,
  Injectable,
  InjectionToken,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { Subscription } from 'rxjs';

/**
 * Serializer/Deserializer interface compatible with native {@link JSON}.
 */
export interface SerdesObject {
  stringify(value: unknown, ...args: unknown[]): string;
  parse(text: string, ...args: unknown[]): unknown;
}

/**
 * The token used to allow injection of the {@link StorageOptions} interface.
 */
export const STORAGE_OPTIONS = new InjectionToken<StorageOptions>('StorageOptions');

/**
 * An object that SERializes and DESerializes values for storage. The default implementation for the SerDes object is:
 * `{ provide: SERDES_OBJECT, useValue: { stringify: JSON.stringify, parse: JSON.parse } }` which is essentially the
 * `{@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON window.JSON}` object.
 * Due to the fact that the JSON object is also an interface in TypeScript, it couldn't be used as-is. This is the reason
 * the default implementation defines the `stringify` and `parse` methods individually instead of just using the JSON object
 * as the value.
 *
 * Should you want to implement customized serialization and deserialization for something like encrypted storage, simply
 * provide new methods for stringify and parse and you're good to go.
 */
export const SERDES_OBJECT = new InjectionToken<SerdesObject>('SerdesObject', {
  providedIn: 'root',
  factory: () => ({ stringify: JSON.stringify, parse: JSON.parse }),
});

/**
 * Defines options used by the storage classes to determine how they will interact. This will be injected into any Storage classes
 * created with or after creation of the options. Here is a common usage of StorageOptions:
 *
 *     import { Component } from '@angular/core';
 *     import { ConfigureStorage } from 'h5webstorage';
 *
 *     @Component({
 *       providers: [ConfigureStorage({ prefix: '' })]
 *     })
 *     export class MyComponent {}
 *
 * {@link ConfigureStorage} creates a provider for your configuration options which is injected into the next Storage class instantiated.
 * Since Angular has an injection hierarchy, multiple providers for one type can be created to scope a `LocalStorage` or `SessionStorage`
 * instance to a specific key prefix.
 */
export interface StorageOptions {
  /**
   * A string that will precede the key name in storage. By default, prefix is empty and allows all keys in storage to be accessed.
   * By setting prefix to a non-empty value, the storage class becomes scoped to values whose keys begin with the specified prefix
   * and all operations will stay within that scope.
   */
  prefix?: string;

  /**
   * Determines what to do when an exception occurs when loading from storage. Setting to true will cause the value retrieved
   * to be serialized by the loaded transformer. Otherwise, the value will be set to null (default).
   */
  serializeOnException?: boolean;
}

enum KeyDirection {
  From,
  To,
}

const storageInstances = new WeakMap<Storage, Set<BaseStorageService>>();

/**
 * BaseStorage is where all the implementation of the storage system resides. This can be used to make custom storage objects if needed
 * but more than likely, `LocalStorage` and `SessionStorage` will handle everything you need and creating services around those will
 * be easier than creating a new storage object. But for those situations where something else is needed, this is the class for you.
 */
@Injectable()
export abstract class BaseStorageService implements OnDestroy, Storage {
  /**
   * Provides the backing {@link Storage} implementation (e.g. `localStorage` or `sessionStorage`).
   * Implemented on subclasses via `inject(...)` so no own properties are added to the instance.
   */
  protected abstract getStorageBackend(): Storage;

  /**
   * Initializes the storage system by attaching to Angular's change detection system (supporting both Zone.js and zoneless
   * change detection) and the browser Storage event system. Then synchronizes the object with data from storage while
   * respecting the options set.
   */
  constructor() {
    const ngZone = inject(NgZone);
    const storage = this.getStorageBackend();
    const transformer = inject(SERDES_OBJECT);
    const options = inject(STORAGE_OPTIONS, { optional: true }) ?? undefined;

    const normalizedOptions: Required<StorageOptions> = {
      prefix: '',
      serializeOnException: false,
      ...options,
    };

    this.setProperty('options', normalizedOptions);
    this.setProperty('transformer', transformer);
    this.setProperty('storage', storage);

    let siblings = storageInstances.get(storage);
    if (!siblings) {
      siblings = new Set<BaseStorageService>();
      storageInstances.set(storage, siblings);
    }
    siblings.add(this);

    this.UpdateFromStorage();

    const subscription: Subscription = ngZone.onMicrotaskEmpty.subscribe(() => {
      this.sync();
    });

    const appRef = inject(ApplicationRef, { optional: true });
    const afterRenderRef: AfterRenderRef = afterEveryRender(() => {
      this.sync();
    });

    const listener = (event: StorageEvent) => {
      if (event.storageArea === storage) {
        this.setProperty('fromStorage', true);
        if (!NgZone.isInAngularZone()) {
          this.UpdateFromStorage();
          appRef?.tick();
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', listener);
    }

    this.setProperty('subscription', subscription);
    this.setProperty('afterRenderRef', afterRenderRef);
    this.setProperty('appRef', appRef);
    this.setProperty('listener', listener);
  }

  ngOnDestroy(): void {
    const storage = this.getProperty<Storage | undefined>('storage');
    if (storage) {
      storageInstances.get(storage)?.delete(this);
    }
    this.getProperty<Subscription | undefined>('subscription')?.unsubscribe();
    this.getProperty<AfterRenderRef | undefined>('afterRenderRef')?.destroy();
    const listener = this.getProperty<((event: StorageEvent) => void) | undefined>('listener');
    if (listener && typeof window !== 'undefined') {
      window.removeEventListener('storage', listener);
    }
  }

  /**
   * Retrieves data stored in storage.
   * @param key - The identifier used to locate data in storage.
   */
  getItem<T = string | null>(key: string): T {
    return this[key] as T;
  }

  /**
   * Stores data in storage.
   * @param key - The identifier to associate stored data with.
   * @param value - The data to place in storage.
   */
  setItem(key: string, value: unknown): void {
    if (typeof value === 'string') {
      try {
        // since the value of setItem has to be a string, the value may already be stringified JSON.
        // so we parse it to allow the WriteToStorage function to properly stringify object values.
        this[key] = this.deserialize(value);
      } catch {
        // Value is a plain string rather than JSON; store as-is.
        this[key] = value;
      }
    } else {
      this[key] = value;
    }
  }

  /**
   * Deletes data stored in storage.
   * @param key - The identifier used to locate the data to be deleted.
   */
  removeItem(key: string): void {
    delete this[key];
  }

  /**
   * Removes all keys managed by the storage object.
   */
  clear(): void {
    Object.keys(this).forEach((key) => {
      delete this[key];
    });
  }

  /**
   * Retrieves an identifier.
   * @param index - The position at which to look for an identifier. Index must be at least zero
   * and less than length.
   */
  key(index: number): string | null {
    return Object.keys(this)[index];
  }

  /**
   * The number of values this instance is managing.
   */
  get length(): number {
    return Object.keys(this).length;
  }

  /**
   * Gets or sets a value from storage. Unlike getItem and setItem, the value is not required
   * to be a string. All values will be serialized to string prior to being stored.
   */
  [key: string]: unknown;

  /**
   * Retrieves data from the object stored as a non-enumerable internal property.
   */
  protected getProperty<T>(name: string): T {
    return (name in this ? this[name] : undefined) as T;
  }

  /**
   * Stores data in a non-enumerable internal property that will not be stored in storage.
   * This is necessary because creating a normal class property results in an extra key in
   * storage.
   */
  protected setProperty(name: string, value: unknown): void {
    if (!(name in this)) {
      Object.defineProperty(this, name, { writable: true });
    }
    this[name] = value;
  }

  private sync(): void {
    const fromStorage = this.getProperty<boolean>('fromStorage');
    if (fromStorage) {
      this.UpdateFromStorage();
    } else {
      this.WriteToStorage();
    }
  }

  private normalizeStorageKey(name: string, dir: KeyDirection): string {
    const options = this.getProperty<Required<StorageOptions>>('options');
    return dir === KeyDirection.From ? name.replace(options.prefix, '') : options.prefix + name;
  }

  private serialize(value: unknown): string {
    const transformer = this.getProperty<SerdesObject>('transformer');
    return transformer.stringify(value);
  }

  private deserialize(value: string): unknown {
    const transformer = this.getProperty<SerdesObject>('transformer');
    return transformer.parse(value);
  }

  private WriteToStorage(): void {
    const prevValue = this.getProperty<string>('prevValue');
    const currValue = this.serialize(this);
    if (prevValue === currValue) {
      return;
    }
    const storage = this.getProperty<Storage>('storage');
    const prevStorage = this.deserialize(prevValue) as Record<string, unknown>;
    const changedKeys: string[] = [];
    const removedKeys: string[] = [];

    Object.keys(this).forEach((key) => {
      const _key = this.normalizeStorageKey(key, KeyDirection.To);
      const value = this[key];
      if (value !== undefined) {
        const serialized = this.serialize(value);
        const prevSerialized = key in prevStorage ? this.serialize(prevStorage[key]) : undefined;
        if (serialized !== prevSerialized) {
          storage.setItem(_key, serialized);
          changedKeys.push(_key);
        }
        delete prevStorage[key];
      }
    });

    for (const key of Object.keys(prevStorage)) {
      const _key = this.normalizeStorageKey(key, KeyDirection.To);
      storage.removeItem(_key);
      removedKeys.push(_key);
    }

    this.setProperty('prevValue', this.serialize(this));

    if (changedKeys.length > 0 || removedKeys.length > 0) {
      storageInstances.get(storage)?.forEach((sibling) => {
        if (sibling !== this) {
          sibling.syncKeysFromStorage(changedKeys, removedKeys);
        }
      });
    }
  }

  private readKeyFromStorage(
    storageKey: string,
    localKey: string,
    storage: Storage,
    options: Required<StorageOptions>,
  ): void {
    const raw = storage[storageKey];
    try {
      this[localKey] = this.deserialize(raw);
    } catch {
      // Malformed/legacy storage value: either serialize raw value or reset to null per options.
      this[localKey] = options.serializeOnException ? this.serialize(raw) : null;
    }
  }

  private syncKeysFromStorage(changedKeys: string[], removedKeys: string[]): void {
    const options = this.getProperty<Required<StorageOptions>>('options');
    const storage = this.getProperty<Storage>('storage');
    let updated = false;

    for (const key of changedKeys) {
      if (key.startsWith(options.prefix)) {
        const _key = this.normalizeStorageKey(key, KeyDirection.From);
        this.readKeyFromStorage(key, _key, storage, options);
        updated = true;
      }
    }

    for (const key of removedKeys) {
      if (key.startsWith(options.prefix)) {
        delete this[this.normalizeStorageKey(key, KeyDirection.From)];
        updated = true;
      }
    }

    if (updated) {
      this.setProperty('prevValue', this.serialize(this));
      const appRef = this.getProperty<ApplicationRef | null>('appRef');
      if (appRef && !NgZone.isInAngularZone()) {
        queueMicrotask(() => appRef.tick());
      }
    }
  }

  private UpdateFromStorage(): void {
    const options = this.getProperty<Required<StorageOptions>>('options');
    const storage = this.getProperty<Storage>('storage');
    const tmp: Record<string, unknown> = Object.assign({}, this);
    Object.keys(storage).forEach((key) => {
      if (!key.startsWith(options.prefix)) {
        return;
      }
      const _key = this.normalizeStorageKey(key, KeyDirection.From);
      delete tmp[_key];
      this.readKeyFromStorage(key, _key, storage, options);
    });
    for (const key of Object.keys(tmp)) {
      delete this[this.normalizeStorageKey(key, KeyDirection.From)];
    }

    this.setProperty('prevValue', this.serialize(this));
    this.setProperty('fromStorage', false);
  }
}
