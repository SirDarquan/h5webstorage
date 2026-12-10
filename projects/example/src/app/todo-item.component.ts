import { Component, input, output, signal } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';

export interface TodoItemModel {
  id: string;
  name: string;
  description: string;
  completed: boolean;
  created: number;
  modified: number;
}

@Component({
  selector: 'todo-item',
  imports: [FormField],
  host: {
    '[class.completed]': 'data().completed',
    '[class.editing]': 'isEditing()',
  },
  template: `
    @if (!isEditing()) {
      <div class="item-status">
        <input
          type="checkbox"
          [checked]="data().completed"
          [attr.aria-label]="'Mark ' + data().name + ' as completed'"
          (change)="onCompletedChange($event)"
        />
      </div>
      <div class="item-info">
        <h3>{{ data().name }}</h3>
        <p>{{ data().description }}</p>
      </div>
      <div class="item-actions">
        <button type="button" (click)="editItem()" aria-label="Edit item">
          <i class="material-icons md-48">edit</i>
        </button>
        <button type="button" (click)="removeItem()" aria-label="Remove item">
          <i class="material-icons md-48">clear</i>
        </button>
      </div>
    } @else {
      <form (submit)="saveEdit($event)" novalidate>
        <label [for]="'name-' + data().id">Name</label>
        <input
          [id]="'name-' + data().id"
          type="text"
          [formField]="editForm.name"
          class="form-control"
        />
        <label [for]="'desc-' + data().id">Description</label>
        <textarea
          [id]="'desc-' + data().id"
          [formField]="editForm.description"
          class="form-control"
        ></textarea>
        <div>
          <button type="submit">Update</button>
          <button type="button" (click)="cancelEdit()">Cancel</button>
        </div>
      </form>
    }
  `,
})
export class TodoItem {
  readonly data = input.required<TodoItemModel>();
  readonly changed = output<TodoItemModel>();
  readonly removed = output<TodoItemModel>();

  readonly isEditing = signal(false);
  protected readonly editModel = signal({ name: '', description: '' });
  protected readonly editForm = form(this.editModel, (s) => {
    required(s.name, { message: 'Name is required' });
  });

  onCompletedChange(event: Event): void {
    const item = this.data();
    item.completed = (event.target as HTMLInputElement).checked;
    item.modified = Date.now();
    this.changed.emit(item);
  }

  removeItem(): void {
    this.removed.emit(this.data());
  }

  editItem(): void {
    const item = this.data();
    this.editModel.set({ name: item.name, description: item.description });
    this.editForm().reset();
    this.isEditing.set(true);
  }

  cancelEdit(): void {
    this.isEditing.set(false);
  }

  saveEdit(event: Event): void {
    event.preventDefault();
    void submit(this.editForm, () => {
      const { name, description } = this.editModel();
      const item = this.data();
      item.name = name.trim();
      item.description = description.trim();
      item.modified = Date.now();
      this.isEditing.set(false);
      this.changed.emit(item);
      return Promise.resolve();
    });
  }
}
