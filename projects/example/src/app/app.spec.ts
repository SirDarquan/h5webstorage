import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { TodoApp } from './app';

describe('TodoApp', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TodoApp],
      providers: [provideWebStorage()],
    });
  });

  it('should create the app and initialize default todo items in localStorage', async () => {
    const fixture = TestBed.createComponent(TodoApp);
    await fixture.whenStable();

    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.componentInstance.settings).toEqual({
      list: 'todolist',
      hideDoneItems: true,
    });
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('To Do List');
    expect(JSON.parse(localStorage.getItem('/todolist') ?? '[]').length).toBe(3);
  });

  it('should preserve existing todo items when /todolist is already in localStorage', async () => {
    localStorage.setItem(
      '/todolist',
      JSON.stringify([
        {
          id: 'existing-1',
          name: 'Saved Task',
          description: 'Already stored',
          completed: false,
          created: 1,
          modified: 1,
        },
      ]),
    );

    const fixture = TestBed.createComponent(TodoApp);
    await fixture.whenStable();

    const stored = JSON.parse(localStorage.getItem('/todolist') ?? '[]');
    expect(stored.length).toBe(1);
    expect(stored[0].name).toBe('Saved Task');
  });
});
