import { LocalStorageService } from './local-storage.service';
import { SessionStorageService } from './session-storage.service';
import { BaseStorageService } from './base-storage.service';

export interface StoragePropertyOptions {
  storageKey?: string | null;
  storage?: 'Local' | 'Session';
  readOnly?: boolean;
}

interface ResolvedStoragePropertyOptions {
  storageKey: string;
  storage: 'Local' | 'Session';
  readOnly: boolean;
}

/**
 * A decorator that associates a property with a key in storage.
 * @param options - An object containing properties to determine how the property behaves:
 * - `storageKey` (`string`, optional): The name of the key in storage to use. If not supplied or null, the name of the property is used.
 * - `storage` (`'Local' | 'Session'`): Chooses the type of storage to use (default: `'Local'`).
 * - `readOnly` (`boolean`): Determines if the property is read/write or read-only (default: `false`).
 */
export function StorageProperty(options: StoragePropertyOptions): PropertyDecorator;
/**
 * Associates a property with a key in storage.
 * @param storageKey - The name of the key in storage to use. If not supplied or null, the name of the property is used.
 * @param storage - Chooses the type of storage to use (default: `'Local'`).
 */
export function StorageProperty(
  storageKey?: string | null,
  storage?: 'Local' | 'Session',
): PropertyDecorator;
export function StorageProperty(...params: unknown[]): PropertyDecorator {
  return (target: object, decoratedPropertyName: string | symbol): void => {
    const propName = String(decoratedPropertyName);
    let options: ResolvedStoragePropertyOptions;
    if (params[0] && typeof params[0] === 'object') {
      const opts = params[0] as StoragePropertyOptions;
      options = {
        storageKey: opts.storageKey || propName,
        storage: opts.storage || 'Local',
        readOnly: Boolean(opts.readOnly),
      };
    } else {
      options = {
        storageKey: (params[0] as string | null | undefined) || propName,
        storage: (params[1] as 'Local' | 'Session' | undefined) || 'Local',
        readOnly: false,
      };
    }

    const propertyObj = setupProperty(options);

    // if requesting a readOnly property don't create the set
    if (options.readOnly) {
      delete propertyObj.set;
    }
    Object.defineProperty(target, decoratedPropertyName, propertyObj);
  };
}

const setupProperty = (options: ResolvedStoragePropertyOptions): PropertyDescriptor => {
  const storeCache = new WeakMap<object, BaseStorageService>();
  return {
    get: function (this: Record<string, unknown>) {
      initialize(this, options);
      const storeObject = findStore(this, options, storeCache);
      return storeObject.getItem(options.storageKey);
    },
    set: function (this: Record<string, unknown>, value: unknown) {
      const markerKey = '_' + options.storageKey;
      if (!Object.prototype.hasOwnProperty.call(this, markerKey)) {
        initialize(this, options);
        const storeObject = findStore(this, options, storeCache);
        const storedValue = storeObject.getItem(options.storageKey);
        if (storedValue !== undefined) {
          return;
        }
        storeObject.setItem(options.storageKey, value);
        return;
      }
      const storeObject = findStore(this, options, storeCache);
      storeObject.setItem(options.storageKey, value);
    },
    enumerable: false,
    configurable: true,
  };
};

/* In the current context, 'this' is the module containing the StorageProperty but what we
 * actually want is the object with the property we're defining. So we pass 'this' in
 * so we can have access to its properties, one of which should be an instance of
 * LocalStorage or SessionStorage.
 */
const findStore = (
  obj: Record<string, unknown>,
  options: ResolvedStoragePropertyOptions,
  storeCache: WeakMap<object, BaseStorageService>,
): BaseStorageService => {
  const cached = storeCache.get(obj);
  if (cached) {
    return cached;
  }

  const storeKey = Object.keys(obj).find((key) =>
    options.storage === 'Local'
      ? obj[key] instanceof LocalStorageService
      : obj[key] instanceof SessionStorageService,
  );
  const storeObject = storeKey ? (obj[storeKey] as BaseStorageService) : undefined;

  if (!storeObject) {
    throw new Error(
      'Object must have a property that is an instance of ' + options.storage + 'Storage.',
    );
  }

  storeCache.set(obj, storeObject);
  return storeObject;
};

const initialize = (
  obj: Record<string, unknown>,
  options: ResolvedStoragePropertyOptions,
): void => {
  const markerKey = '_' + options.storageKey;
  if (!Object.prototype.hasOwnProperty.call(obj, markerKey)) {
    // by adding a non-enumerable field to the object, we know if it's new or not and won't disrupt the developer's code
    Object.defineProperty(obj, markerKey, {
      enumerable: false,
      value: undefined,
      writable: true,
      configurable: true,
    });
  }
};
