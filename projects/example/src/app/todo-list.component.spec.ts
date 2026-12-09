import { TestBed } from '@angular/core/testing';
import { ConfigureStorage, LocalStorage, provideWebStorage } from 'h5webstorage';
import { TodoList } from './todo-list.component';
import { TodoItemModel } from './todo-item.component';
import { SCOPED_STORAGE } from './storage-tokens';

describe('TodoList', () => {
  const sampleItem = (id: string, name: string): TodoItemModel => ({
    id,
    name,
    description: 'desc',
    completed: false,
    created: 1,
    modified: 1,
  });

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('/todolist', JSON.stringify([sampleItem('1', 'First')]));

    TestBed.configureTestingModule({
      imports: [TodoList],
      providers: [
        provideWebStorage(),
        LocalStorage,
        ConfigureStorage({ prefix: '/' }),
        { provide: SCOPED_STORAGE, useExisting: LocalStorage },
      ],
    });
  });

  it('adds, updates, and deletes items via child component events', async () => {
    const fixture = TestBed.createComponent(TodoList);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('listId', 'todolist');
    await fixture.whenStable();

    // Add item via <add-item> DOM interaction
    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('#new-todo-name');
    nameInput.value = 'Second';
    nameInput.dispatchEvent(new Event('input'));
    const addBtn: HTMLButtonElement = fixture.nativeElement.querySelector('add-item button');
    addBtn.click();
    await fixture.whenStable();
    expect(component.todoItems.length).toBe(2);

    // Update item via <todo-item> checkbox click -> (changed)
    const firstCheckbox: HTMLInputElement = fixture.nativeElement.querySelector(
      'todo-item input[type="checkbox"]',
    );
    firstCheckbox.click();
    await fixture.whenStable();
    expect(component.todoItems[0].completed).toBe(true);

    // Ignore unknown item updates/deletes
    component.updateData(sampleItem('missing', 'Nope'));
    component.deleteData(sampleItem('missing', 'Nope'));

    // Delete item via <todo-item> remove button -> (removed)
    const removeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      'todo-item button[aria-label="Remove item"]',
    );
    removeBtn.click();
    await fixture.whenStable();
    expect(component.todoItems.length).toBe(1);

    // Fallback when list does not exist in storage
    fixture.componentRef.setInput('listId', 'nonexistent');
    expect(component.todoItems).toEqual([]);
  });
});
