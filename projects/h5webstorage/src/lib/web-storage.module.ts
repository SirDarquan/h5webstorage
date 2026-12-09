import { ModuleWithProviders, NgModule } from '@angular/core';
import { SERDES_OBJECT, StorageOptions } from './base-storage.service';
import { LOCAL_STORAGE_OBJECT, LocalStorageService } from './local-storage.service';
import { SESSION_STORAGE_OBJECT, SessionStorageService } from './session-storage.service';
import { ConfigureStorage } from './web-storage.providers';

/**
 * Makes the LocalStorage and SessionStorage objects available throughout the application.
 * For NgModule-based applications, add `WebStorageModule.forRoot()` to your root module's `imports`.
 * For standalone applications, prefer `provideWebStorage()` in your `ApplicationConfig`.
 */
@NgModule({
  providers: [LocalStorageService, SessionStorageService],
})
export class WebStorageModule {
  static forRoot(options?: StorageOptions): ModuleWithProviders<WebStorageModule> {
    return {
      ngModule: WebStorageModule,
      providers: [
        { provide: LOCAL_STORAGE_OBJECT, useFactory: () => globalThis.localStorage },
        { provide: SESSION_STORAGE_OBJECT, useFactory: () => globalThis.sessionStorage },
        { provide: SERDES_OBJECT, useValue: { stringify: JSON.stringify, parse: JSON.parse } },
        ConfigureStorage(options ?? { prefix: '' }),
      ],
    };
  }
}
