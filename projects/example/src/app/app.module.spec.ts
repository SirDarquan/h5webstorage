import { TestBed } from '@angular/core/testing';
import { AppModuleZoneless, NgModuleTodoApp } from './app.module';

describe('AppModuleZoneless & NgModuleTodoApp', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [AppModuleZoneless],
    });
  });

  it('should render TodoApp via WebStorageModule.forRoot() with NgModule · Zoneless active in switcher', async () => {
    const fixture = TestBed.createComponent(NgModuleTodoApp);
    await fixture.whenStable();

    expect(fixture.componentInstance).toBeTruthy();
    const modeLinks: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll(
      '.mode-switcher .mode-pill',
    );
    expect(modeLinks).toHaveLength(4);
    expect(modeLinks[2].classList.contains('active')).toBe(true);
    expect(modeLinks[2].getAttribute('aria-current')).toBe('page');
    expect(modeLinks[2].textContent?.trim()).toBe('NgModule · Zoneless');
    expect(Array.from(modeLinks).map((a) => a.getAttribute('href'))).toEqual([
      '../',
      '../standalone-zone/',
      '../ngmodule-zoneless/',
      '../ngmodule-zone/',
    ]);
    expect(fixture.nativeElement.querySelector('app-local-todo-section')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('/todolist') ?? '[]')).toHaveLength(3);
  });
});
