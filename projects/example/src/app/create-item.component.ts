import { Component, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TodoItemModel } from './todo-item.component';

@Component({
  selector: 'add-item',
  imports: [FormsModule],
  template: `
    <fieldset>
      <legend>Add To Do Item</legend>
      <label for="new-todo-name">Name</label>
      <input id="new-todo-name" type="text" [(ngModel)]="name" />
      <label for="new-todo-description">Description</label>
      <textarea id="new-todo-description" [(ngModel)]="description"></textarea>
      <button type="button" (click)="createItem()">Add</button>
    </fieldset>
  `,
})
export class CreateItem {
  public name = '';
  public description = '';
  readonly created = output<TodoItemModel>();

  createItem(): void {
    const id =
      typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    this.created.emit({
      id,
      name: this.name,
      description: this.description,
      created: Date.now(),
      modified: Date.now(),
      completed: false,
    });
    this.name = '';
    this.description = '';
  }
}
