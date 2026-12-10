import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { vi } from 'vitest';
import { TodoApp } from './app';

describe('TodoApp', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [TodoApp],
      providers: [provideWebStorage()],
    });
  });

  it('should render LocalStorage tab by default with its To Do, Groceries, and live inspector', async () => {
    const fixture = TestBed.createComponent(TodoApp);
    await fixture.whenStable();

    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('h5webstorage');
    const modeLinks: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll(
      '.mode-switcher .mode-pill',
    );
    expect(modeLinks).toHaveLength(4);
    expect(modeLinks[0].classList.contains('active')).toBe(true);
    expect(modeLinks[0].getAttribute('aria-current')).toBe('page');
    expect(Array.from(modeLinks).map((a) => a.getAttribute('href'))).toEqual([
      './',
      './standalone-zone/',
      './ngmodule-zoneless/',
      './ngmodule-zone/',
    ]);
    expect(fixture.nativeElement.querySelector('app-local-todo-section')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-local-groceries-section')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-session-todo-section')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-storage-inspector')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('/todolist') ?? '[]')).toHaveLength(3);
    expect(localStorage.getItem('groceries/produce')).toBeTruthy();
  });

  it('should switch across LocalStorage, SessionStorage, Advanced Features, and Setup tabs', async () => {
    const fixture = TestBed.createComponent(TodoApp);
    await fixture.whenStable();

    const tabButtons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.tab-nav button');
    expect(tabButtons).toHaveLength(4);

    // Switch to SessionStorage tab
    tabButtons[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.activeTab()).toBe('session');
    expect(fixture.nativeElement.querySelector('app-session-todo-section')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-session-groceries-section')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-local-todo-section')).toBeNull();
    expect(JSON.parse(sessionStorage.getItem('/todolist') ?? '[]')).toHaveLength(3);
    expect(sessionStorage.getItem('groceries/produce')).toBeTruthy();

    // Switch to Advanced Features tab
    tabButtons[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.activeTab()).toBe('advanced');
    expect(fixture.nativeElement.querySelector('app-storage-property-demo')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-custom-serdes-demo')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-legacy-storage-demo')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('app-storage-inspector')).toHaveLength(2);

    // Switch to Setup tab
    tabButtons[3].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.activeTab()).toBe('setup');
    expect(fixture.nativeElement.querySelector('app-setup-guide')).toBeTruthy();

    // Switch back to LocalStorage tab
    tabButtons[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.activeTab()).toBe('local');
  });

  it('should open current URL in a new tab when clicking Open in New Tab', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const fixture = TestBed.createComponent(TodoApp);
    await fixture.whenStable();

    const newTabBtn: HTMLButtonElement =
      fixture.nativeElement.querySelector('.header-links button');
    newTabBtn.click();
    expect(openSpy).toHaveBeenCalledWith(window.location.href, '_blank', 'noopener,noreferrer');
    openSpy.mockRestore();
  });
});
