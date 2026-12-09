import { Component, inject, input } from '@angular/core';
import {
  BaseStorageService,
  ConfigureStorage,
  LocalStorage,
  SessionStorage,
  StorageProperty,
} from 'h5webstorage';
import { TodoHeading, TodoSettings } from './todo-heading.component';
import { TodoList } from './todo-list.component';
import { TodoItemModel } from './todo-item.component';
import { SCOPED_STORAGE } from './storage-tokens';
import { StorageInspector } from './storage-inspector.component';

function createItemId(): string {
  return typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function seedTodoList(
  storage: BaseStorageService,
  items: { name: string; description: string; completed: boolean }[],
): void {
  if (storage['todolist'] === undefined) {
    const now = Date.now();
    storage['todolist'] = items.map<TodoItemModel>((item) => ({
      ...item,
      created: now,
      modified: now,
      id: createItemId(),
    }));
  }
}

@Component({
  selector: 'app-local-todo-body',
  imports: [TodoHeading, TodoList, StorageInspector],
  providers: [
    LocalStorage,
    ConfigureStorage({ prefix: '/' }),
    { provide: SCOPED_STORAGE, useExisting: LocalStorage },
  ],
  template: `
    <todo-heading [title]="'To Do List'" [options]="settings()" />
    <todo-list [listId]="settings().list" [class.do-not-show]="settings().hideDoneItems" />
    <app-storage-inspector
      [label]="'Scoped LocalStorage (prefix: &quot;/&quot;)'"
      [storage]="scopedStorage"
      [compact]="true"
    />
  `,
})
export class LocalTodoBody {
  readonly settings = input.required<TodoSettings>();
  protected readonly scopedStorage = inject(SCOPED_STORAGE);

  constructor() {
    seedTodoList(this.scopedStorage, [
      { name: 'Step 1', description: 'Collect underpants', completed: true },
      { name: 'Step 2', description: '?', completed: false },
      { name: 'Step 3', description: 'Profit', completed: false },
    ]);
  }
}

@Component({
  selector: 'app-local-todo-section',
  imports: [LocalTodoBody],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-local">LocalStorage</span>
        <span class="badge badge-prefix">prefix: "/"</span>
      </div>
      <app-local-todo-body [settings]="settings" />
    </section>
  `,
})
export class LocalTodoSection {
  public readonly localStorage = inject(LocalStorage);

  // Uses root (unprefixed) LocalStorage so settings doesn't appear as a '/' prefixed list
  @StorageProperty() public settings: TodoSettings = { list: 'todolist', hideDoneItems: true };

  constructor() {
    if (!this.settings || typeof this.settings !== 'object' || !this.settings.list) {
      this.settings = { list: 'todolist', hideDoneItems: true };
    }
  }
}

@Component({
  selector: 'app-session-todo-body',
  imports: [TodoHeading, TodoList, StorageInspector],
  providers: [
    SessionStorage,
    ConfigureStorage({ prefix: '/' }),
    { provide: SCOPED_STORAGE, useExisting: SessionStorage },
  ],
  template: `
    <todo-heading [title]="'To Do List'" [options]="settings()" />
    <todo-list [listId]="settings().list" [class.do-not-show]="settings().hideDoneItems" />
    <app-storage-inspector
      [label]="'Scoped SessionStorage (prefix: &quot;/&quot;)'"
      [storage]="scopedStorage"
      [compact]="true"
    />
  `,
})
export class SessionTodoBody {
  readonly settings = input.required<TodoSettings>();
  protected readonly scopedStorage = inject(SCOPED_STORAGE);

  constructor() {
    seedTodoList(this.scopedStorage, [
      {
        name: 'Edit me',
        description: 'Stored in sessionStorage under /todolist',
        completed: false,
      },
      {
        name: 'Refresh this tab',
        description: 'Session data persists across reloads in the same tab',
        completed: false,
      },
      {
        name: 'Open a new tab',
        description: 'New tabs start with a fresh sessionStorage',
        completed: true,
      },
    ]);
  }
}

@Component({
  selector: 'app-session-todo-section',
  imports: [SessionTodoBody],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-session">SessionStorage</span>
        <span class="badge badge-prefix">prefix: "/"</span>
      </div>
      <app-session-todo-body [settings]="settings" />
    </section>
  `,
})
export class SessionTodoSection {
  public readonly sessionStorage = inject(SessionStorage);

  // Uses root (unprefixed) SessionStorage via @StorageProperty({ storage: 'Session' })
  @StorageProperty({ storage: 'Session' }) public settings: TodoSettings = {
    list: 'todolist',
    hideDoneItems: false,
  };

  constructor() {
    if (!this.settings || typeof this.settings !== 'object' || !this.settings.list) {
      this.settings = { list: 'todolist', hideDoneItems: false };
    }
  }
}
