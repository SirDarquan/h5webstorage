import { platformBrowser } from '@angular/platform-browser';
import { AppModuleZone } from './app/app.module';

platformBrowser()
  .bootstrapModule(AppModuleZone)
  .catch((err) => {
    console.error(err);
    const root = document.querySelector('todo-app');
    if (root) {
      root.textContent = `Bootstrap error: ${err instanceof Error ? err.message : String(err)}`;
    }
  });
