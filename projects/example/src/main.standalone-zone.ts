import { provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideWebStorage } from 'h5webstorage';
import { BOOTSTRAP_MODE, TodoApp } from './app/app';

bootstrapApplication(TodoApp, {
  providers: [
    provideZoneChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideWebStorage(),
    { provide: BOOTSTRAP_MODE, useValue: 'standalone-zone' },
  ],
}).catch((err) => {
  console.error(err);
  const root = document.querySelector('todo-app');
  if (root) {
    root.textContent = `Bootstrap error: ${err instanceof Error ? err.message : String(err)}`;
  }
});
