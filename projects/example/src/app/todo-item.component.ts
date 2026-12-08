import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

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
  imports: [FormsModule],
  host: {
    '[class.completed]': 'data().completed',
    '[class.editing]': 'isEditing()',
  },
  template: `
    @if (!isEditing()) {
      <div class="item-status">
        <input
          type="checkbox"
          [(ngModel)]="data().completed"
          (ngModelChange)="onCompletedChange()"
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
      <label [for]="'name-' + data().id">Name</label>
      <input
        [id]="'name-' + data().id"
        type="text"
        [(ngModel)]="data().name"
        class="form-control"
      />
      <label [for]="'desc-' + data().id">Description</label>
      <textarea
        [id]="'desc-' + data().id"
        [(ngModel)]="data().description"
        class="form-control"
      ></textarea>
      <div>
        <button type="button" (click)="switchMode(true)">Update</button>
        <button type="button" (click)="switchMode(false)">Cancel</button>
      </div>
    }
  `,
})
export class TodoItem {
  readonly data = input.required<TodoItemModel>();
  readonly changed = output<TodoItemModel>();
  readonly removed = output<TodoItemModel>();
  readonly selected = output<TodoItemModel>();

  readonly isEditing = signal(false);
  private oldValue: Partial<TodoItemModel> = {};

  onCompletedChange(): void {
    const item = this.data();
    item.modified = Date.now();
    this.changed.emit(item);
  }

  removeItem(): void {
    this.removed.emit(this.data());
  }

  editItem(): void {
    this.isEditing.set(true);
    Object.assign(this.oldValue, this.data());
  }

  switchMode(updateItem: boolean): void {
    this.isEditing.set(false);
    const item = this.data();
    if (updateItem) {
      item.modified = Date.now();
      this.changed.emit(item);
    } else {
      Object.assign(item, this.oldValue);
      this.oldValue = {};
    }
  }
}
