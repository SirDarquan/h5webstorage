import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideWebStorage } from 'h5webstorage';

export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideWebStorage()],
};
