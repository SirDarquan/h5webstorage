import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { TodoApp } from './app/app';

bootstrapApplication(TodoApp, appConfig).catch((err) => {
  console.error(err);
  const root = document.querySelector('todo-app');
  if (root) {
    root.textContent = `Bootstrap error: ${err instanceof Error ? err.message : String(err)}`;
  }
});
