import { Component, inject, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ConfigureStorage,
  LOCAL_STORAGE_OBJECT,
  LocalStorage,
  provideWebStorage,
  SERDES_OBJECT,
  SESSION_STORAGE_OBJECT,
  SessionStorage,
  StorageProperty,
  WebStorageModule,
} from '../public-api';
import { MockStore } from './testing/mocks';

describe('provideWebStorage & zoneless integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('provides default native localStorage and sessionStorage via provideWebStorage()', () => {
    localStorage.setItem('nativeKey', '"nativeVal"');
    sessionStorage.setItem('sessionKey', '"sessionVal"');

    TestBed.configureTestingModule({
      providers: [provideWebStorage()],
    });

    const ls = TestBed.inject(LocalStorage);
    const ss = TestBed.inject(SessionStorage);

    expect(ls['nativeKey']).toBe('nativeVal');
    expect(ss['sessionKey']).toBe('sessionVal');
  });

  it('provides default native localStorage and sessionStorage via WebStorageModule.forRoot()', () => {
    localStorage.setItem('modLocal', '"ml"');
    sessionStorage.setItem('modSession', '"ms"');

    TestBed.configureTestingModule({
      imports: [WebStorageModule.forRoot()],
    });

    const ls = TestBed.inject(LocalStorage);
    const ss = TestBed.inject(SessionStorage);

    expect(ls['modLocal']).toBe('ml');
    expect(ss['modSession']).toBe('ms');
  });

  it('syncs @StorageProperty and bracket mutations automatically in zoneless components', async () => {
    const localBacking = new MockStore();

    @Component({
      selector: 'lib-test-zoneless-host',
      template: `<p>{{ settings.theme }}:{{ items.length }}</p>
        <button (click)="add('two')">Add</button>`,
    })
    class TestZonelessHostComponent {
      public localStorage = inject(LocalStorage);

      @StorageProperty()
      public settings: { theme: string } = { theme: 'dark' };

      get items(): string[] {
        return this.localStorage.getItem<string[] | undefined>('items') ?? [];
      }

      constructor() {
        if (typeof this.localStorage['items'] === 'undefined') {
          this.localStorage['items'] = ['one'];
        }
      }

      add(item: string): void {
        this.items.push(item);
      }
    }

    TestBed.configureTestingModule({
      imports: [TestZonelessHostComponent],
      providers: [provideWebStorage(), { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking }],
    });

    const fixture = TestBed.createComponent(TestZonelessHostComponent);
    await fixture.whenStable();

    expect(localBacking['settings']).toBe(JSON.stringify({ theme: 'dark' }));
    expect(localBacking['items']).toBe(JSON.stringify(['one']));
    expect(fixture.nativeElement.textContent).toContain('dark:1');

    // Click button to mutate array in-place in a zoneless component
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.click();
    await fixture.whenStable();

    expect(localBacking['items']).toBe(JSON.stringify(['one', 'two']));
    expect(fixture.nativeElement.textContent).toContain('dark:2');
  });

  it('syncs external additions and deletions on window storage events in zoneless mode', () => {
    localStorage.setItem('existing', '"v1"');

    TestBed.configureTestingModule({
      providers: [provideWebStorage()],
    });

    const ls = TestBed.inject(LocalStorage);
    expect(ls['existing']).toBe('v1');

    // Simulate another tab removing 'existing' and adding 'fromOtherTab'
    localStorage.removeItem('existing');
    localStorage.setItem('fromOtherTab', '"v2"');

    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage }));

    expect(ls['existing']).toBeUndefined();
    expect(ls['fromOtherTab']).toBe('v2');

    // Storage event for a different storageArea (sessionStorage) should be ignored by LocalStorage
    localStorage.setItem('ignored', '"v3"');
    window.dispatchEvent(new StorageEvent('storage', { storageArea: sessionStorage }));
    expect(ls['ignored']).toBeUndefined();
  });

  it('supports hierarchical prefix scoping with ConfigureStorage()', () => {
    const localBacking = new MockStore({
      globalKey: '"root"',
      '/listA': '["item1"]',
    });

    @Component({
      selector: 'lib-test-scoped-child',
      template: '',
      providers: [LocalStorage, ConfigureStorage({ prefix: '/' })],
    })
    class ScopedChildComponent {
      public scopedStorage = inject(LocalStorage);
    }

    TestBed.configureTestingModule({
      imports: [ScopedChildComponent],
      providers: [
        provideWebStorage(),
        { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking },
        { provide: SESSION_STORAGE_OBJECT, useValue: new MockStore() },
      ],
    });

    const rootStorage = TestBed.inject(LocalStorage);
    const fixture = TestBed.createComponent(ScopedChildComponent);
    const scopedStorage = fixture.componentInstance.scopedStorage;

    expect(rootStorage.length).toBe(2);
    expect(scopedStorage.length).toBe(1);
    expect(scopedStorage['listA']).toEqual(['item1']);
    expect(scopedStorage['globalKey']).toBeUndefined();

    // Simultaneous write to rootStorage (non-prefixed) and scopedStorage (prefixed) preserves both
    rootStorage['globalKey'] = 'updated';
    scopedStorage['listB'] = ['item2'];
    TestBed.inject(NgZone).onMicrotaskEmpty.emit(null);
    expect(rootStorage['globalKey']).toBe('updated');
    expect(rootStorage['/listB']).toEqual(['item2']);

    // Deleting a key in scopedStorage removes it from rootStorage, and deleting a non-prefixed key in rootStorage does not affect scopedStorage
    scopedStorage.removeItem('listB');
    rootStorage.removeItem('globalKey');
    TestBed.inject(NgZone).onMicrotaskEmpty.emit(null);
    expect(rootStorage['/listB']).toBeUndefined();
    expect(scopedStorage['listA']).toEqual(['item1']);
  });

  it('works when STORAGE_OPTIONS is not provided and skips writing undefined values', () => {
    const localBacking = new MockStore();

    TestBed.configureTestingModule({
      providers: [
        LocalStorage,
        { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking },
        { provide: SERDES_OBJECT, useValue: { stringify: JSON.stringify, parse: JSON.parse } },
      ],
    });

    const ls = TestBed.inject(LocalStorage);
    ls['definedKey'] = 'ok';
    ls['undefKey'] = undefined;
    TestBed.inject(NgZone).onMicrotaskEmpty.emit(null);

    expect(localBacking['definedKey']).toBe('"ok"');
    expect(localBacking['undefKey']).toBeUndefined();

    ls.ngOnDestroy();
  });

  it('resolves tree-shakable InjectionToken default factories when services are provided directly', () => {
    localStorage.setItem('directLocal', '"dl"');
    sessionStorage.setItem('directSession', '"ds"');

    TestBed.configureTestingModule({
      providers: [LocalStorage, SessionStorage],
    });

    expect(TestBed.inject(LocalStorage)['directLocal']).toBe('dl');
    expect(TestBed.inject(SessionStorage)['directSession']).toBe('ds');
  });
});
