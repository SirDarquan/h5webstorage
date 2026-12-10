import {
  Component,
  NgModule,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { WebStorageModule } from 'h5webstorage';
import { BOOTSTRAP_MODE, TODO_APP_IMPORTS, TODO_APP_TEMPLATE, TodoAppBase } from './app';

@Component({
  selector: 'todo-app',
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  template: TODO_APP_TEMPLATE,
})
export class NgModuleTodoApp extends TodoAppBase {}

@NgModule({
  declarations: [NgModuleTodoApp],
  imports: [BrowserModule, ...TODO_APP_IMPORTS],
  exports: [NgModuleTodoApp],
})
export class TodoAppSharedModule {}

@NgModule({
  imports: [TodoAppSharedModule, WebStorageModule.forRoot()],
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: BOOTSTRAP_MODE, useValue: 'ngmodule-zoneless' },
  ],
  bootstrap: [NgModuleTodoApp],
})
export class AppModuleZoneless {}

@NgModule({
  imports: [TodoAppSharedModule, WebStorageModule.forRoot()],
  providers: [
    provideZoneChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    { provide: BOOTSTRAP_MODE, useValue: 'ngmodule-zone' },
  ],
  bootstrap: [NgModuleTodoApp],
})
export class AppModuleZone {}
