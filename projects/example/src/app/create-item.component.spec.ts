import { TestBed } from '@angular/core/testing';
import { CreateItem } from './create-item.component';
import { TodoItemModel } from './todo-item.component';

describe('CreateItem', () => {
  it('emits a new TodoItemModel and resets inputs when Add is clicked', async () => {
    TestBed.configureTestingModule({
      imports: [CreateItem],
    });

    const fixture = TestBed.createComponent(CreateItem);
    const component = fixture.componentInstance;
    const emitted: TodoItemModel[] = [];
    component.created.subscribe((item) => emitted.push(item));
    await fixture.whenStable();

    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('#new-todo-name');
    nameInput.value = 'Buy milk';
    nameInput.dispatchEvent(new Event('input'));

    const descInput: HTMLTextAreaElement =
      fixture.nativeElement.querySelector('#new-todo-description');
    descInput.value = '2% organic';
    descInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.click();
    await fixture.whenStable();

    expect(emitted.length).toBe(1);
    expect(emitted[0].name).toBe('Buy milk');
    expect(emitted[0].description).toBe('2% organic');
    expect(emitted[0].completed).toBe(false);
    expect(emitted[0].id).toBeTruthy();
    expect(component.name).toBe('');
    expect(component.description).toBe('');
  });
});
