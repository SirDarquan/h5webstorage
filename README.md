# h5webstorage [![npm version][]][nvl]
#### HTML5 WebStorage API for Angular

- [Use](#use)
- [Overview](#overview)
  - [LocalStorage](#localstorage) (service)
  - [SessionStorage](#sessionstorage) (service)
  - [@StorageProperty](#storageproperty) (decorator)
  - [ConfigureStorage](#configurestorage) (function)
  - [Providers](#providers)
- [Testing](#testing)

## Use

1. Install the library:

   ```bash
   npm install h5webstorage
   ```

2. Register the providers in your application:

   **Standalone applications (Angular 15+ / v22 recommended):**
   ```typescript
   import { ApplicationConfig } from '@angular/core';
   import { provideWebStorage } from 'h5webstorage';

   export const appConfig: ApplicationConfig = {
     providers: [provideWebStorage()],
   };
   ```

   **or with NgModule applications:**
   ```typescript
   import { NgModule } from '@angular/core';
   import { WebStorageModule } from 'h5webstorage';

   @NgModule({
     imports: [WebStorageModule.forRoot()],
   })
   export class AppModule {}
   ```

3. Inject the service into your class and use:

   ```typescript
   import { Component, inject } from '@angular/core';
   import { LocalStorage, StorageProperty } from 'h5webstorage';

   @Component({
     selector: 'my-component',
     template: `{{ someValue }}`,
   })
   export class MyComponent {
     @StorageProperty() public someValue: string | null = null; // Exposes a specific value in localStorage as a property of this class

     readonly localStorage = inject(LocalStorage);
   }
   ```

   > **TypeScript note:** If you use `@StorageProperty()` with class field initializers (e.g. `= 'default'`), ensure `"useDefineForClassFields": false` is set in your `tsconfig.json` so initializers invoke the decorator's setter instead of overwriting it.

## Overview

The [angular2-localStorage][] project is what inspired this project with its use of a decorator to access the values in the storage area. Unfortunately, the implementation was difficult to test due to the use of hard references to static classes. The intention of this project was to determine if a highly testable version of webstorage access was possible.

There is an example application (`projects/example`) that shows the various ways to use the webstorage APIs, but overall the classes were designed to work just like the native storage objects. In fact, `BaseStorageService` implements the native `Storage` interface to give it nearly one-to-one compatibility. The `LocalStorage` and `SessionStorage` services were meant to be used as you would the native `localStorage` / `sessionStorage` objects. Here's a quick example:

```typescript
private localStorage = inject(LocalStorage);
constructor() {
  this.localStorage['firstKey'] = 'This value will appear in storage';
  this.localStorage.setItem('secondKey', 'This will also');
  const retrieved = this.localStorage['storedKey']; // if there is a value in storage it will be retrieved
  console.log(retrieved);
}
```

There is one minor exception: Native storage objects can use a number index while the wrappers can't.

Finally, the storage objects are bound both ways (supporting both **zoneless** Angular change detection and **Zone.js**), so if a change occurs in storage (for example from another tab or DevTools), the WebStorage service receives the change and the application is immediately updated.

### LocalStorage

The `LocalStorage` service uses the native [localStorage][] object as its backing. To keep the library testable, the native `localStorage` object is injected via `LOCAL_STORAGE_OBJECT`. Both `provideWebStorage()` and `WebStorageModule.forRoot()` register the default providers for you.

### SessionStorage

The `SessionStorage` service is just like `LocalStorage` except it uses the native [sessionStorage][] object via `SESSION_STORAGE_OBJECT`.

### @StorageProperty

`StorageProperty` is a decorator used to simplify access to stored values. It accepts an options object with the following properties:
- **`storageKey` (`string`)**: an alternate name for the key in storage.
- **`storage` (`'Local' | 'Session'`)**: determines which backing to associate the field with (`'Local'` is the default).
- **`readOnly` (`boolean`)**: specifies if the property allows writes (`false` by default).

**Note**: In order to use the `@StorageProperty` decorator, you **MUST** inject the storage service and make it a field of the class. Here is an example showing the scenario this library was best designed for: creating a strongly typed representation of your storage.

```typescript
import { Injectable, inject } from '@angular/core';
import { LocalStorage, SessionStorage, StorageProperty } from 'h5webstorage';

@Injectable()
export class MyStorageService {
  @StorageProperty() public someValue: string | null = null;
  @StorageProperty({ storageKey: 'storageName', storage: 'Session' }) public friendlyName: string | null = null;
  @StorageProperty({ readOnly: true }) public manager!: string | null;

  private localStorage = inject(LocalStorage);
  private sessionStorage = inject(SessionStorage);
}
```

The `@StorageProperty` decorator syncs the stored value automatically and will even be updated if the value in storage is changed by another source (like DevTools or the same app in a different tab). Be aware that in essence, the property **IS** the value in storage.

### ConfigureStorage

The `ConfigureStorage` function creates a provider which allows you to inject configuration options for the storage object(s) to be used. Because Angular has a hierarchical injector, a component can provide a new `LocalStorage` instance alongside `ConfigureStorage({ prefix: '...' })` to scope that instance to a subset of keys:

```typescript
import { Component, inject } from '@angular/core';
import { ConfigureStorage, LocalStorage } from 'h5webstorage';

@Component({
  selector: 'my-scoped-component',
  template: '',
  providers: [LocalStorage, ConfigureStorage({ prefix: 'myPrefix-' })],
})
export class MyScopedComponent {
  private localStorage = inject(LocalStorage);
}
```

#### `prefix`
The storage key prefix scopes a `LocalStorage` / `SessionStorage` instance to keys that begin with the specified prefix. The example app (`projects/example`) uses this technique in `TodoHeading` to manage multiple todo lists under the `'/'` prefix.

#### `serializeOnException`
The `h5webstorage` library expects values in storage to be serialized by its configured serializer (`JSON` by default). If legacy values exist in storage that cannot be deserialized, they default to `null` unless `serializeOnException: true` is set, in which case the raw value is serialized instead.

### Providers

#### `LOCAL_STORAGE_OBJECT` and `SESSION_STORAGE_OBJECT`
These are the `InjectionToken<Storage>` tokens used to inject the backing storage objects into `LocalStorage` and `SessionStorage`. You can override them in tests or provide a custom fallback storage backend.

#### `SERDES_OBJECT`
This is the `InjectionToken<SerdesObject>` serializer/deserializer used to transform values between storage and memory. By default it uses `{ stringify: JSON.stringify, parse: JSON.parse }`, and can be replaced with any object implementing `stringify` and `parse` (e.g. for transparent encryption).

## Testing

Testability was the reason this library was built in the first place. Override `LOCAL_STORAGE_OBJECT` (or `SESSION_STORAGE_OBJECT`) with an in-memory mock in `TestBed`:

```typescript
import { TestBed } from '@angular/core/testing';
import { LOCAL_STORAGE_OBJECT, LocalStorage, provideWebStorage } from 'h5webstorage';

describe('My test suite', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideWebStorage(),
        { provide: LOCAL_STORAGE_OBJECT, useValue: mockStore },
        MyClass,
      ],
    });
  });

  it('should read and update storage', () => {
    const ls = TestBed.inject(LocalStorage);
    const sut = TestBed.inject(MyClass);
    expect(ls['myVariable']).toBe('something');
    sut.doSomething();
    expect(ls['myVariable']).toBe('something else');
  });
});
```

[angular2-localStorage]: https://github.com/marcj/angular2-localStorage
[localStorage]: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
[sessionStorage]: https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
[nvl]: https://www.npmjs.com/package/h5webstorage
[npm version]: https://badge.fury.io/js/h5webstorage.svg