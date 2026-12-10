import { TestBed } from '@angular/core/testing';
import { CreateItem } from './create-item.component';
import { TodoItemModel } from './todo-item.component';

describe('CreateItem', () => {
  it('validates required name and emits a new TodoItemModel on submit', async () => {
    TestBed.configureTestingModule({
      imports: [CreateItem],
    });

    const fixture = TestBed.createComponent(CreateItem);
    const component = fixture.componentInstance;
    const emitted: TodoItemModel[] = [];
    component.created.subscribe((item) => emitted.push(item));
    await fixture.whenStable();

    // Submitting empty form shows validation error and does not emit
    const formEl: HTMLFormElement = fixture.nativeElement.querySelector('form');
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(emitted.length).toBe(0);
    expect(fixture.nativeElement.querySelector('.error-msg')?.textContent).toContain(
      'Name is required',
    );

    // Whitespace-only name is also rejected
    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('#new-todo-name');
    nameInput.value = '   ';
    nameInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(emitted.length).toBe(0);

    // Valid submission emits and resets form
    nameInput.value = 'Buy milk';
    nameInput.dispatchEvent(new Event('input'));

    const descInput: HTMLTextAreaElement =
      fixture.nativeElement.querySelector('#new-todo-description');
    descInput.value = '2% organic';
    descInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(emitted.length).toBe(1);
    expect(emitted[0].name).toBe('Buy milk');
    expect(emitted[0].description).toBe('2% organic');
    expect(emitted[0].completed).toBe(false);
    expect(emitted[0].id).toBeTruthy();
    expect(component.model()).toEqual({ name: '', description: '' });
  });
});
