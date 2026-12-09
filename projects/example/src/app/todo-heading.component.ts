import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LocalStorage } from 'h5webstorage';
import { SCOPED_STORAGE } from './storage-tokens';

export interface TodoSettings {
  list: string;
  hideDoneItems: boolean;
}

@Component({
  selector: 'todo-heading',
  imports: [FormsModule],
  template: `
    <div class="todo-heading-bar">
      <h3>{{ title() }}</h3>
      <div class="todo-heading-controls">
        @if (!isEditing()) {
          <select
            aria-label="Select to-do list"
            [ngModel]="options().list"
            (ngModelChange)="onListChange($event)"
          >
            <option value="">+ New List...</option>
            <optgroup label="Your lists">
              @for (list of lists(); track list) {
                <option [value]="list">{{ list }}</option>
              }
            </optgroup>
          </select>
        } @else {
          <span class="inline-create">
            <input #listName type="text" placeholder="List name" aria-label="New list name" />
            <button type="button" (click)="createList(listName.value)">Add</button>
            <button type="button" class="secondary" (click)="isEditing.set(false)">Cancel</button>
          </span>
        }
        <label class="checkbox-label">
          <input type="checkbox" [(ngModel)]="options().hideDoneItems" />
          Hide Done Items
        </label>
      </div>
    </div>
  `,
})
export class TodoHeading {
  private readonly storage = inject(SCOPED_STORAGE, { optional: true }) ?? inject(LocalStorage);

  readonly title = input<string>('To Do List');
  readonly options = input.required<TodoSettings>(); // this is a reference so updating is global
  protected readonly lists = signal<string[]>(Object.keys(this.storage)); // the prefix is removed from the keys and can be accessed normally
  protected readonly isEditing = signal(false);

  onListChange(value: string): void {
    if (value) {
      this.options().list = value;
    } else {
      this.isEditing.set(true);
    }
  }

  createList(newList: string): void {
    const trimmed = newList.trim();
    if (!trimmed) {
      return;
    }
    this.storage[trimmed] = [];
    this.lists.set(Object.keys(this.storage));
    this.options().list = trimmed;
    this.isEditing.set(false);
  }
}
