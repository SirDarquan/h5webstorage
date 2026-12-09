import { Component, inject, input } from '@angular/core';
import { LocalStorage } from 'h5webstorage';
import { TodoItem, TodoItemModel } from './todo-item.component';
import { CreateItem } from './create-item.component';
import { SCOPED_STORAGE } from './storage-tokens';

@Component({
  selector: 'todo-list',
  imports: [TodoItem, CreateItem],
  template: `
    @for (item of todoItems; track item.id) {
      <todo-item [data]="item" (changed)="updateData($event)" (removed)="deleteData($event)" />
    }
    <add-item (created)="addItem($event)" />
  `,
})
export class TodoList {
  private readonly storage = inject(SCOPED_STORAGE, { optional: true }) ?? inject(LocalStorage);

  readonly listId = input.required<string>();

  get todoItems(): TodoItemModel[] {
    // this is how we would have to create properties if the StorageProperty decorator didn't exist
    return this.storage.getItem<TodoItemModel[] | undefined>(this.listId()) ?? [];
  }

  updateData(newData: TodoItemModel): void {
    const currItem = this.todoItems.find((item) => item.id === newData.id);
    if (currItem) {
      // since todoItems IS the value stored in storage, updating values in this array updates storage
      Object.assign(currItem, newData);
    }
  }

  deleteData(data: TodoItemModel): void {
    const index = this.todoItems.indexOf(data);
    if (index >= 0) {
      // the two-way binding allows us to alter the property to change the stored data
      this.todoItems.splice(index, 1);
    }
  }

  addItem(newData: TodoItemModel): void {
    // adding items to the list is as easy as adding items to the array
    this.todoItems.push(newData);
  }
}
