import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EnvironmentProviders,
  inject,
  NgModule,
  NgZone,
  Provider,
  provideZoneChangeDetection,
  Type,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ConfigureStorage,
  LOCAL_STORAGE_OBJECT,
  LocalStorage,
  provideWebStorage,
  SESSION_STORAGE_OBJECT,
  SessionStorage,
  StorageOptions,
  StorageProperty,
  WebStorageModule,
} from '../../public-api';
import { MockStore } from './mocks';

export type RegistrationMode = 'standalone' | 'ngmodule';
export type ChangeDetectionMode = 'zoneless' | 'zone';

interface HostComponentContract {
  localStorage: LocalStorage;
  sessionStorage: SessionStorage;
  settings: { theme: string };
  readonly items: string[];
  add(item: string): void;
  toggleTheme(): void;
}

interface ScopedChildContract {
  scopedStorage: LocalStorage;
}

const HOST_TEMPLATE = `<p class="summary">{{ settings.theme }}:{{ items.length }}</p>
  <p class="external">{{ localStorage['fromOtherTab'] ?? '' }}</p>
  <button class="add-btn" type="button" (click)="add('two')">Add</button>
  <button class="theme-btn" type="button" (click)="toggleTheme()">Toggle Theme</button>`;

abstract class BaseHostComponent implements HostComponentContract {
  public localStorage = inject(LocalStorage);
  public sessionStorage = inject(SessionStorage);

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

  toggleTheme(): void {
    this.settings = { theme: this.settings.theme === 'dark' ? 'light' : 'dark' };
  }
}

@Component({
  selector: 'lib-test-standalone-host',
  template: HOST_TEMPLATE,
})
class StandaloneHostComponent extends BaseHostComponent {}

@Component({
  selector: 'lib-test-standalone-eager-host',
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection
  changeDetection: ChangeDetectionStrategy.Eager,
  template: HOST_TEMPLATE,
})
class StandaloneEagerHostComponent extends BaseHostComponent {}

@Component({
  selector: 'lib-test-standalone-scoped-child',
  template: '',
  providers: [LocalStorage, ConfigureStorage({ prefix: '/' })],
})
class StandaloneScopedChildComponent implements ScopedChildContract {
  public scopedStorage = inject(LocalStorage);
}

@Component({
  selector: 'lib-test-ngmodule-host',
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  template: HOST_TEMPLATE,
})
class NgModuleHostComponent extends BaseHostComponent {}

@Component({
  selector: 'lib-test-ngmodule-eager-host',
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection
  changeDetection: ChangeDetectionStrategy.Eager,
  template: HOST_TEMPLATE,
})
class NgModuleEagerHostComponent extends BaseHostComponent {}

@Component({
  selector: 'lib-test-ngmodule-scoped-child',
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  template: '',
  providers: [LocalStorage, ConfigureStorage({ prefix: '/' })],
})
class NgModuleScopedChildComponent implements ScopedChildContract {
  public scopedStorage = inject(LocalStorage);
}

@NgModule({
  declarations: [NgModuleHostComponent, NgModuleEagerHostComponent, NgModuleScopedChildComponent],
  exports: [NgModuleHostComponent, NgModuleEagerHostComponent, NgModuleScopedChildComponent],
})
class TestWebStorageHostNgModule {}

function configureMode(
  registration: RegistrationMode,
  changeDetection: ChangeDetectionMode,
  options?: StorageOptions,
  extraProviders: (Provider | EnvironmentProviders)[] = [],
  standaloneComponents: Type<unknown>[] = [],
): void {
  const imports: unknown[] = [];
  const providers: (Provider | EnvironmentProviders)[] = [];

  if (changeDetection === 'zone') {
    providers.push(provideZoneChangeDetection());
  }

  if (registration === 'standalone') {
    imports.push(...standaloneComponents);
    providers.push(provideWebStorage(options));
  } else {
    imports.push(WebStorageModule.forRoot(options), TestWebStorageHostNgModule);
  }

  providers.push(...extraProviders);

  TestBed.configureTestingModule({
    imports,
    providers,
  });
}

async function stabilize(
  fixture: ComponentFixture<unknown>,
  changeDetection: ChangeDetectionMode,
): Promise<void> {
  if (changeDetection === 'zone') {
    fixture.detectChanges();
  }
  await fixture.whenStable();
  if (changeDetection === 'zone') {
    fixture.detectChanges();
  }
}

export function defineWebStorageIntegrationSuite(
  registration: RegistrationMode,
  changeDetection: ChangeDetectionMode,
): void {
  const regLabel =
    registration === 'standalone'
      ? 'Standalone (provideWebStorage)'
      : 'NgModule (WebStorageModule.forRoot)';
  const cdLabel = changeDetection === 'zoneless' ? 'Zoneless' : 'Zone.js';

  const HostComponent: Type<HostComponentContract> =
    registration === 'standalone' ? StandaloneHostComponent : NgModuleHostComponent;
  const EagerHostComponent: Type<HostComponentContract> =
    registration === 'standalone' ? StandaloneEagerHostComponent : NgModuleEagerHostComponent;
  const ScopedChildComponent: Type<ScopedChildContract> =
    registration === 'standalone' ? StandaloneScopedChildComponent : NgModuleScopedChildComponent;

  describe(`${regLabel} + ${cdLabel}`, () => {
    beforeEach(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    it(`runs in the expected ${cdLabel} runtime environment`, () => {
      configureMode(registration, changeDetection);
      const ngZone = TestBed.inject(NgZone);
      const hasGlobalZone = typeof (globalThis as { Zone?: unknown }).Zone !== 'undefined';

      if (changeDetection === 'zoneless') {
        expect(hasGlobalZone).toBe(false);
        expect(ngZone.run(() => NgZone.isInAngularZone())).toBe(false);
      } else {
        expect(hasGlobalZone).toBe(true);
        expect(ngZone.run(() => NgZone.isInAngularZone())).toBe(true);
      }
    });

    it('provides default native localStorage and sessionStorage', () => {
      localStorage.setItem('nativeKey', '"nativeVal"');
      sessionStorage.setItem('sessionKey', '"sessionVal"');

      configureMode(registration, changeDetection);

      const ls = TestBed.inject(LocalStorage);
      const ss = TestBed.inject(SessionStorage);

      expect(ls['nativeKey']).toBe('nativeVal');
      expect(ss['sessionKey']).toBe('sessionVal');
    });

    it('applies root StorageOptions prefix when configured', () => {
      localStorage.setItem('app:greeting', '"hello"');
      localStorage.setItem('other', '"ignored"');

      configureMode(registration, changeDetection, { prefix: 'app:' });

      const ls = TestBed.inject(LocalStorage);
      expect(ls['greeting']).toBe('hello');
      expect(ls['other']).toBeUndefined();
      expect(ls.length).toBe(1);
    });

    it('syncs @StorageProperty and in-place bracket mutations in components', async () => {
      const localBacking = new MockStore();
      const sessionBacking = new MockStore();

      configureMode(
        registration,
        changeDetection,
        undefined,
        [
          { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking },
          { provide: SESSION_STORAGE_OBJECT, useValue: sessionBacking },
        ],
        [HostComponent],
      );

      const fixture = TestBed.createComponent(HostComponent);
      await stabilize(fixture, changeDetection);

      expect(localBacking['settings']).toBe(JSON.stringify({ theme: 'dark' }));
      expect(localBacking['items']).toBe(JSON.stringify(['one']));
      expect(fixture.nativeElement.querySelector('.summary')?.textContent).toContain('dark:1');

      // Click Add button to mutate array in-place
      const addButton: HTMLButtonElement = fixture.nativeElement.querySelector('.add-btn');
      addButton.click();
      await stabilize(fixture, changeDetection);

      expect(localBacking['items']).toBe(JSON.stringify(['one', 'two']));
      expect(fixture.nativeElement.querySelector('.summary')?.textContent).toContain('dark:2');

      // Click Toggle Theme button to update @StorageProperty
      const themeButton: HTMLButtonElement = fixture.nativeElement.querySelector('.theme-btn');
      themeButton.click();
      await stabilize(fixture, changeDetection);

      expect(localBacking['settings']).toBe(JSON.stringify({ theme: 'light' }));
      expect(fixture.nativeElement.querySelector('.summary')?.textContent).toContain('light:2');
    });

    if (changeDetection === 'zone') {
      it('syncs mutations automatically via real NgZone.onMicrotaskEmpty in Eager components', async () => {
        const localBacking = new MockStore();
        const sessionBacking = new MockStore();

        configureMode(
          registration,
          changeDetection,
          undefined,
          [
            { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking },
            { provide: SESSION_STORAGE_OBJECT, useValue: sessionBacking },
          ],
          [EagerHostComponent],
        );

        const ngZone = TestBed.inject(NgZone);
        const fixture = TestBed.createComponent(EagerHostComponent);
        await stabilize(fixture, changeDetection);

        // Mutate inside ngZone.run() without manually emitting onMicrotaskEmpty
        ngZone.run(() => {
          fixture.componentInstance.localStorage['items'] = ['one', 'two', 'three'];
          fixture.componentInstance.settings = { theme: 'solarized' };
        });
        await stabilize(fixture, changeDetection);

        expect(localBacking['items']).toBe(JSON.stringify(['one', 'two', 'three']));
        expect(localBacking['settings']).toBe(JSON.stringify({ theme: 'solarized' }));
        expect(fixture.nativeElement.querySelector('.summary')?.textContent).toContain(
          'solarized:3',
        );
      });
    }

    it('syncs external additions and deletions on window storage events', async () => {
      localStorage.setItem('existing', '"v1"');

      const EventComponent = changeDetection === 'zone' ? EagerHostComponent : HostComponent;
      configureMode(registration, changeDetection, undefined, [], [EventComponent]);

      const fixture = TestBed.createComponent(EventComponent);
      await stabilize(fixture, changeDetection);

      const ls = TestBed.inject(LocalStorage);
      expect(ls['existing']).toBe('v1');

      // Simulate another tab removing 'existing' and adding 'fromOtherTab'
      localStorage.removeItem('existing');
      localStorage.setItem('fromOtherTab', '"v2"');

      window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage }));
      if (changeDetection === 'zoneless') {
        fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
      }
      await stabilize(fixture, changeDetection);

      expect(ls['existing']).toBeUndefined();
      expect(ls['fromOtherTab']).toBe('v2');
      expect(fixture.nativeElement.querySelector('.external')?.textContent).toContain('v2');

      // Storage event for a different storageArea (sessionStorage) should be ignored by LocalStorage
      localStorage.setItem('ignored', '"v3"');
      window.dispatchEvent(new StorageEvent('storage', { storageArea: sessionStorage }));
      await stabilize(fixture, changeDetection);
      expect(ls['ignored']).toBeUndefined();
    });

    it('supports hierarchical prefix scoping with ConfigureStorage()', async () => {
      const localBacking = new MockStore({
        globalKey: '"root"',
        '/listA': '["item1"]',
      });

      configureMode(
        registration,
        changeDetection,
        undefined,
        [
          { provide: LOCAL_STORAGE_OBJECT, useValue: localBacking },
          { provide: SESSION_STORAGE_OBJECT, useValue: new MockStore() },
        ],
        [ScopedChildComponent],
      );

      const rootStorage = TestBed.inject(LocalStorage);
      const fixture = TestBed.createComponent(ScopedChildComponent);
      await stabilize(fixture, changeDetection);
      const scopedStorage = fixture.componentInstance.scopedStorage;

      expect(rootStorage.length).toBe(2);
      expect(scopedStorage.length).toBe(1);
      expect(scopedStorage['listA']).toEqual(['item1']);
      expect(scopedStorage['globalKey']).toBeUndefined();

      const ngZone = TestBed.inject(NgZone);
      const flushSync = async () => {
        if (changeDetection === 'zone') {
          ngZone.run(() => undefined);
          await stabilize(fixture, changeDetection);
        } else {
          ngZone.onMicrotaskEmpty.emit(null);
          await Promise.resolve();
        }
      };

      // Simultaneous write to rootStorage (non-prefixed) and scopedStorage (prefixed) preserves both
      rootStorage['globalKey'] = 'updated';
      scopedStorage['listB'] = ['item2'];
      await flushSync();
      expect(rootStorage['globalKey']).toBe('updated');
      expect(rootStorage['/listB']).toEqual(['item2']);

      // Deleting a key in scopedStorage removes it from rootStorage, and deleting a non-prefixed key in rootStorage does not affect scopedStorage
      scopedStorage.removeItem('listB');
      rootStorage.removeItem('globalKey');
      await flushSync();
      expect(rootStorage['/listB']).toBeUndefined();
      expect(scopedStorage['listA']).toEqual(['item1']);
    });
  });
}
