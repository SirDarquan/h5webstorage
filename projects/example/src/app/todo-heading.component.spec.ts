import { TestBed } from '@angular/core/testing';
import { ConfigureStorage, LocalStorage, provideWebStorage } from 'h5webstorage';
import { TodoHeading, TodoSettings } from './todo-heading.component';
import { SCOPED_STORAGE } from './storage-tokens';

describe('TodoHeading', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('/todolist', '[]');
    localStorage.setItem('/work', '[]');

    TestBed.configureTestingModule({
      imports: [TodoHeading],
      providers: [
        provideWebStorage(),
        LocalStorage,
        ConfigureStorage({ prefix: '/' }),
        { provide: SCOPED_STORAGE, useExisting: LocalStorage },
      ],
    });
  });

  it('switches lists, toggles hideDoneItems, and creates a new list via scoped storage', async () => {
    const fixture = TestBed.createComponent(TodoHeading);
    const options: TodoSettings = { list: 'todolist', hideDoneItems: false };
    fixture.componentRef.setInput('options', options);
    await fixture.whenStable();

    const checkbox: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="checkbox"]');
    checkbox.click();
    await fixture.whenStable();
    expect(options.hideDoneItems).toBe(true);

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');

    // Switching to an existing list
    select.value = 'work';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(options.list).toBe('work');

    // Selecting empty option enters editing mode
    select.value = '';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    // Blank list name is ignored
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    const formEl: HTMLFormElement = fixture.nativeElement.querySelector('form');
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(options.list).toBe('work');

    // Creating a valid new list updates options and storage
    input.value = 'groceries';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(options.list).toBe('groceries');
    expect(localStorage.getItem('/groceries')).toBe('[]');
  });

  it('cancels creating a new list', async () => {
    const fixture = TestBed.createComponent(TodoHeading);
    fixture.componentRef.setInput('options', { list: 'todolist', hideDoneItems: true });
    await fixture.whenStable();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    select.value = '';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button');
    buttons[1].click(); // Cancel button
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('select')).toBeTruthy();
  });
});
