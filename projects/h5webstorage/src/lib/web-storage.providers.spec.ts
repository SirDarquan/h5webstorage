import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LOCAL_STORAGE_OBJECT, LocalStorage, SERDES_OBJECT, SessionStorage } from '../public-api';
import { defineWebStorageIntegrationSuite } from './testing/integration-matrix';
import { MockStore } from './testing/mocks';

defineWebStorageIntegrationSuite('standalone', 'zoneless');
defineWebStorageIntegrationSuite('ngmodule', 'zoneless');

describe('provider & token fallback edge cases (zoneless)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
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
