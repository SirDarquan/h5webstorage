import { inject, Injectable, NgZone } from '@angular/core';
import { BaseStorageService, SerdesObject, StorageOptions } from '../base-storage.service';

export class MockStore implements Storage {
  constructor(initData: Record<string, string> = {}) {
    Object.assign(this, initData);
  }

  getItem(key: string): string | null {
    return (this[key] as string | undefined) ?? null;
  }

  setItem(key: string, value: string): void {
    this[key] = value;
  }

  removeItem(key: string): void {
    delete this[key];
  }

  clear(): void {
    Object.keys(this).forEach((key) => {
      delete this[key];
    });
  }

  key(index: number): string | null {
    return Object.keys(this)[index];
  }

  get length(): number {
    return Object.keys(this).length;
  }

  [key: string]: unknown;
}

export class MockOptions implements StorageOptions {
  prefix?: string;
  serializeOnException?: boolean;
}

@Injectable()
export class MockSerdes implements SerdesObject {
  stringify = (value: unknown): string => JSON.stringify(value);
  parse = (text: string): unknown => JSON.parse(text);
}

@Injectable()
export class MockStorage extends BaseStorageService {
  protected override getStorageBackend(): Storage {
    return inject(MockStore);
  }

  constructor() {
    super();
    // we don't use private ngZone because that will add an extra key in the class
    this.setProperty('zone', inject(NgZone));
  }

  detectChanges(): this {
    const zone = this.getProperty<NgZone>('zone');
    zone.run(() => undefined);
    // In zoneless Angular 22 tests, NoopNgZone.run() does not emit onMicrotaskEmpty automatically
    if (!NgZone.isInAngularZone()) {
      zone.onMicrotaskEmpty.emit(null);
    }
    return this;
  }

  createStorageEvent(): this {
    this.setProperty('fromStorage', true);
    return this;
  }
}

export class MockObject {
  public TestProperty: unknown;
  public SessionKey: unknown;
  public NewProperty = 'default value';
  public NewerProperty = 'another default value';
  public _b: boolean | undefined;
  public _c = true;

  constructor(private storage: Storage) {}
}
