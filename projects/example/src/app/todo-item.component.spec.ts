import { TestBed } from '@angular/core/testing';
import { TodoItem, TodoItemModel } from './todo-item.component';

describe('TodoItem', () => {
  const createItem = (): TodoItemModel => ({
    id: 'item-1',
    name: 'Original Name',
    description: 'Original Description',
    completed: false,
    created: 100,
    modified: 100,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TodoItem],
    });
  });

  it('emits changed when checkbox is clicked and removed when delete is clicked', async () => {
    const fixture = TestBed.createComponent(TodoItem);
    const component = fixture.componentInstance;
    const item = createItem();
    fixture.componentRef.setInput('data', item);

    const changed: TodoItemModel[] = [];
    const removed: TodoItemModel[] = [];
    component.changed.subscribe((value) => changed.push(value));
    component.removed.subscribe((value) => removed.push(value));
    await fixture.whenStable();

    const checkbox: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="checkbox"]');
    expect(checkbox.getAttribute('aria-label')).toBe('Mark Original Name as completed');
    checkbox.click();
    await fixture.whenStable();
    expect(changed.length).toBe(1);
    expect(item.completed).toBe(true);

    const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Remove item"]',
    );
    removeBtn.click();
    expect(removed.length).toBe(1);
    expect(removed[0].id).toBe('item-1');
  });

  it('edits and saves or cancels changes without mutating input on cancel', async () => {
    const fixture = TestBed.createComponent(TodoItem);
    const component = fixture.componentInstance;
    const item = createItem();
    fixture.componentRef.setInput('data', item);

    const changed: TodoItemModel[] = [];
    component.changed.subscribe((value) => changed.push(value));
    await fixture.whenStable();

    // Enter edit mode and cancel -> original input is never mutated
    const editBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Edit item"]',
    );
    editBtn.click();
    await fixture.whenStable();

    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    nameInput.value = 'Temporary Edit';
    nameInput.dispatchEvent(new Event('input'));

    const descInput: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    descInput.value = 'Temporary Desc';
    descInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(item.name).toBe('Original Name');

    const cancelButtons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('button');
    cancelButtons[1].click(); // Cancel
    await fixture.whenStable();

    expect(component.isEditing()).toBe(false);
    expect(item.name).toBe('Original Name');
    expect(item.description).toBe('Original Description');
    expect(changed.length).toBe(0);

    // Enter edit mode and update -> emits changed
    const editBtnAgain: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Edit item"]',
    );
    editBtnAgain.click();
    await fixture.whenStable();

    const nameInput2: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    nameInput2.value = 'Updated Name';
    nameInput2.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const formEl: HTMLFormElement = fixture.nativeElement.querySelector('form');
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(component.isEditing()).toBe(false);
    expect(item.name).toBe('Updated Name');
    expect(changed.length).toBe(1);
  });
});
