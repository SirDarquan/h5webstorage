import { platformBrowser } from '@angular/platform-browser';
import { AppModuleZoneless } from './app/app.module';

platformBrowser()
  .bootstrapModule(AppModuleZoneless)
  .catch((err) => {
    console.error(err);
    const root = document.querySelector('todo-app');
    if (root) {
      root.textContent = `Bootstrap error: ${err instanceof Error ? err.message : String(err)}`;
    }
  });
