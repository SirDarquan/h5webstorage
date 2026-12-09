import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { LocalTodoSection, SessionTodoSection } from './todo-section.component';

describe('TodoSection', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [LocalTodoSection, SessionTodoSection],
      providers: [provideWebStorage()],
    });
  });

  it('seeds LocalStorage /todolist and preserves existing items', async () => {
    localStorage.setItem('settings', 'null');
    const fixture = TestBed.createComponent(LocalTodoSection);
    await fixture.whenStable();

    expect(fixture.componentInstance.settings).toEqual({ list: 'todolist', hideDoneItems: true });
    expect(JSON.parse(localStorage.getItem('/todolist') ?? '[]').length).toBe(3);

    // Existing list is preserved on subsequent creation
    localStorage.setItem(
      '/todolist',
      JSON.stringify([
        { id: '1', name: 'Saved', description: '', completed: false, created: 1, modified: 1 },
      ]),
    );
    const fixture2 = TestBed.createComponent(LocalTodoSection);
    await fixture2.whenStable();
    expect(JSON.parse(localStorage.getItem('/todolist') ?? '[]').length).toBe(1);
  });

  it('seeds SessionStorage /todolist independently from LocalStorage', async () => {
    sessionStorage.setItem('settings', 'null');
    const fixture = TestBed.createComponent(SessionTodoSection);
    await fixture.whenStable();

    expect(fixture.componentInstance.settings).toEqual({ list: 'todolist', hideDoneItems: false });
    expect(JSON.parse(sessionStorage.getItem('/todolist') ?? '[]').length).toBe(3);
    expect(localStorage.getItem('/todolist')).toBeNull();
  });
});
