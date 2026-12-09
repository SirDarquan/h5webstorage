import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfigureStorage, LocalStorage } from 'h5webstorage';

export interface TodoSettings {
  list: string;
  hideDoneItems: boolean;
}

@Component({
  selector: 'todo-heading',
  imports: [FormsModule],
  template: `
    <h1>To Do List</h1>
    <div>
      @if (!isEditing()) {
        <select [ngModel]="options().list" (ngModelChange)="onListChange($event)">
          <option value="">New List</option>
          <optgroup label="Your lists">
            @for (list of lists(); track list) {
              <option [value]="list">{{ list }}</option>
            }
          </optgroup>
        </select>
      } @else {
        <span>
          <input #listName type="text" />
          <button type="button" (click)="createList(listName.value)">Add</button>
          <button type="button" (click)="isEditing.set(false)">Cancel</button>
        </span>
      }
      <label>
        <input type="checkbox" [(ngModel)]="options().hideDoneItems" />
        Hide Done Items
      </label>
    </div>
  `,
  /*
   * We take advantage of the injector hierarchy and create a new LocalStorage service, but this one is configured
   * to deal only with keys with the specified prefix. All todo lists begin with a '/'.
   */
  providers: [LocalStorage, ConfigureStorage({ prefix: '/' })],
})
export class TodoHeading {
  private readonly localStorage = inject(LocalStorage);

  readonly options = input.required<TodoSettings>(); // this is a reference so updating is global
  protected readonly lists = signal<string[]>(Object.keys(this.localStorage)); // the prefix is removed from the keys and can be accessed normally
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
    this.localStorage[trimmed] = [];
    this.lists.set(Object.keys(this.localStorage));
    this.options().list = trimmed;
    this.isEditing.set(false);
  }
}
