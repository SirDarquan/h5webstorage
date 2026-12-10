import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { LocalStorage } from 'h5webstorage';
import { SCOPED_STORAGE } from './storage-tokens';

export interface TodoSettings {
  list: string;
  hideDoneItems: boolean;
}

@Component({
  selector: 'todo-heading',
  imports: [FormField],
  template: `
    <div class="todo-heading-bar">
      <h3>{{ title() }}</h3>
      <div class="todo-heading-controls">
        @if (!isEditing()) {
          <select
            aria-label="Select to-do list"
            [value]="options().list"
            (change)="onListChange($event)"
          >
            <option value="">+ New List...</option>
            <optgroup label="Your lists">
              @for (list of lists(); track list) {
                <option [value]="list" [selected]="list === options().list">{{ list }}</option>
              }
            </optgroup>
          </select>
        } @else {
          <form class="inline-create" (submit)="onCreateList($event)" novalidate>
            <input
              type="text"
              placeholder="List name"
              aria-label="New list name"
              [formField]="newListForm.name"
            />
            <button type="submit">Add</button>
            <button type="button" class="secondary" (click)="cancelCreate()">Cancel</button>
          </form>
        }
        <label class="checkbox-label">
          <input
            type="checkbox"
            [checked]="options().hideDoneItems"
            (change)="onHideDoneChange($event)"
          />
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

  protected readonly newListModel = signal({ name: '' });
  protected readonly newListForm = form(this.newListModel, (s) => {
    required(s.name, { message: 'List name is required' });
    validate(s.name, ({ value }) => {
      if (value().length > 0 && value().trim().length === 0) {
        return { kind: 'whitespace', message: 'List name cannot be blank' };
      }
      return undefined;
    });
  });

  onListChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value) {
      this.options().list = value;
    } else {
      this.newListModel.set({ name: '' });
      this.newListForm().reset();
      this.isEditing.set(true);
    }
  }

  onHideDoneChange(event: Event): void {
    this.options().hideDoneItems = (event.target as HTMLInputElement).checked;
  }

  cancelCreate(): void {
    this.isEditing.set(false);
  }

  onCreateList(event: Event): void {
    event.preventDefault();
    void submit(this.newListForm, () => {
      const trimmed = this.newListModel().name.trim();
      this.storage[trimmed] = [];
      this.lists.set(Object.keys(this.storage));
      this.options().list = trimmed;
      this.newListModel.set({ name: '' });
      this.newListForm().reset();
      this.isEditing.set(false);
      return Promise.resolve();
    });
  }
}
