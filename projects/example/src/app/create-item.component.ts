import { Component, output, signal } from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { TodoItemModel } from './todo-item.component';

@Component({
  selector: 'add-item',
  imports: [FormField],
  template: `
    <form (submit)="onSubmit($event)" novalidate>
      <fieldset>
        <legend>Add To Do Item</legend>
        <label for="new-todo-name">Name</label>
        <input id="new-todo-name" type="text" [formField]="itemForm.name" />
        @if (itemForm.name().touched() && itemForm.name().errors().length) {
          <p class="error-msg" role="alert">{{ itemForm.name().errors()[0].message }}</p>
        }
        <label for="new-todo-description">Description</label>
        <textarea id="new-todo-description" [formField]="itemForm.description"></textarea>
        <button type="submit">Add</button>
      </fieldset>
    </form>
  `,
})
export class CreateItem {
  readonly model = signal({ name: '', description: '' });
  protected readonly itemForm = form(this.model, (s) => {
    required(s.name, { message: 'Name is required' });
    validate(s.name, ({ value }) => {
      if (value().length > 0 && value().trim().length === 0) {
        return { kind: 'whitespace', message: 'Name cannot be blank' };
      }
      return undefined;
    });
  });

  readonly created = output<TodoItemModel>();

  onSubmit(event: Event): void {
    event.preventDefault();
    void submit(this.itemForm, () => {
      const { name, description } = this.model();
      const id =
        typeof globalThis.crypto?.randomUUID === 'function'
          ? globalThis.crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      this.created.emit({
        id,
        name: name.trim(),
        description: description.trim(),
        created: Date.now(),
        modified: Date.now(),
        completed: false,
      });
      this.model.set({ name: '', description: '' });
      this.itemForm().reset();
      return Promise.resolve();
    });
  }
}
