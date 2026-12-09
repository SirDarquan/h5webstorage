import { Component, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { LocalStorage, StorageProperty } from 'h5webstorage';
import { TodoHeading, TodoSettings } from './todo-heading.component';
import { TodoList } from './todo-list.component';
import { TodoItemModel } from './todo-item.component';

@Component({
  selector: 'todo-app',
  imports: [JsonPipe, TodoHeading, TodoList],
  template: `
    <div>
      <todo-heading [options]="settings" />
      <todo-list [listId]="settings.list" [class.do-not-show]="settings.hideDoneItems" />
    </div>
    <pre>{{ localStorage | json }}</pre>
  `,
})
export class TodoApp {
  public readonly localStorage = inject(LocalStorage);

  // setup a default value. If a value is already defined, it will not be overwritten
  @StorageProperty() public settings: TodoSettings = { list: 'todolist', hideDoneItems: true };

  constructor() {
    if (!this.settings || typeof this.settings !== 'object' || !this.settings.list) {
      this.settings = { list: 'todolist', hideDoneItems: true };
    }
    /*
     * shows one possible way to initialize the storage.
     * The 'created' property allows us to show that values are stored and not recreated
     */
    if (this.localStorage['/todolist'] === undefined) {
      const list: TodoItemModel[] = (this.localStorage['/todolist'] = []);
      list.push(
        {
          name: 'Step 1',
          description: 'Collect underpants',
          completed: true,
          created: Date.now(),
          modified: Date.now(),
          id: this.generateId(),
        },
        {
          name: 'Step 2',
          description: '?',
          completed: false,
          created: Date.now(),
          modified: Date.now(),
          id: this.generateId(),
        },
        {
          name: 'Step 3',
          description: 'Profit',
          completed: false,
          created: Date.now(),
          modified: Date.now(),
          id: this.generateId(),
        },
      );
    }
  }

  private generateId(): string {
    return typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}
