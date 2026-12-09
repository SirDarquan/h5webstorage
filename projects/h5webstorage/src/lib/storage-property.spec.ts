import { NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MockObject, MockOptions, MockSerdes, MockStore } from './testing/mocks';
import { SERDES_OBJECT, STORAGE_OPTIONS } from './base-storage.service';
import { LOCAL_STORAGE_OBJECT, LocalStorageService } from './local-storage.service';
import { SESSION_STORAGE_OBJECT, SessionStorageService } from './session-storage.service';
import { StorageProperty } from './storage-property';

function createBacking(type: 'local' | 'session') {
  return (): MockStore => {
    if (type === 'local') {
      return new MockStore({
        TestProperty: '"value1"',
        baseKey2: '"value2"',
        'prefix-TestProperty': '"value3"',
        'prefix-baseKey2': '"value4"',
      });
    } else {
      return new MockStore({
        TestProperty: '"value1"',
        baseKey2: '"value2"',
        'prefix-Key1': '"value3"',
        'prefix-Key2': '"value4"',
      });
    }
  };
}

const storageTypes: ('local' | 'session')[] = ['local', 'session'];

storageTypes.forEach((type) => {
  describe(`StorageProperty (${type})`, () => {
    let mockObject: MockObject;
    let mockStore: MockStore;
    let mockStorage: LocalStorageService | SessionStorageService;
    let ngZone: NgZone;
    let transformer: MockSerdes;

    const detectChanges = () => {
      ngZone.run(() => undefined);
      if (!NgZone.isInAngularZone()) {
        ngZone.onMicrotaskEmpty.emit(null);
      }
    };

    beforeEach(() => {
      const backing = createBacking(type)();
      TestBed.configureTestingModule({
        providers: [
          type === 'local' ? LocalStorageService : SessionStorageService,
          {
            provide: type === 'local' ? LOCAL_STORAGE_OBJECT : SESSION_STORAGE_OBJECT,
            useValue: backing,
          },
          { provide: MockStore, useValue: backing },
          { provide: STORAGE_OPTIONS, useValue: { prefix: '' } satisfies MockOptions },
          MockSerdes,
          { provide: SERDES_OBJECT, useExisting: MockSerdes },
        ],
      });
      mockStore = TestBed.inject(MockStore);
      mockStorage =
        type === 'local'
          ? TestBed.inject(LocalStorageService)
          : TestBed.inject(SessionStorageService);
      ngZone = TestBed.inject(NgZone);
      transformer = TestBed.inject(MockSerdes);
    });

    it('should retrieve value from ' + type + 'Storage', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty(null, type === 'local' ? 'Local' : 'Session');
      decorator(mockObject, 'TestProperty');

      const actual = transformer.parse(mockStore.getItem('TestProperty') ?? '');
      expect(mockObject.TestProperty).toBe(actual);
    });

    it('should set value in ' + type + 'Storage', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty(null, type === 'local' ? 'Local' : 'Session');
      decorator(mockObject, 'TestProperty');

      let actual = transformer.parse(mockStore.getItem('TestProperty') ?? '');
      expect(mockObject.TestProperty).toBe(actual);
      mockObject.TestProperty = 'newValue';
      detectChanges();
      actual = transformer.stringify('newValue');
      expect(mockStore['TestProperty']).toBe(actual);
    });

    it('should set default value in ' + type + 'Storage', () => {
      class LocalMockObject extends MockObject {}
      const decorator = StorageProperty(null, type === 'local' ? 'Local' : 'Session');

      expect(mockStore['NewProperty']).toBeUndefined();
      decorator(LocalMockObject.prototype, 'NewProperty');
      mockObject = new LocalMockObject(mockStorage);
      const actual = transformer.stringify('default value');
      detectChanges();
      expect(mockStore['NewProperty']).toBe(actual);
    });

    it('should not set default value in ' + type + 'Storage', () => {
      class LocalMockObject extends MockObject {}
      const decorator = StorageProperty('baseKey2', type === 'local' ? 'Local' : 'Session');

      const actual = transformer.stringify('value2');
      expect(mockStore['baseKey2']).toBe(actual);
      decorator(LocalMockObject.prototype, 'NewerProperty');
      mockObject = new LocalMockObject(mockStorage);
      detectChanges();
      expect(mockStore['baseKey2']).toBe(actual);
    });

    it('should retrieve value from ' + type + 'Storage with alternate key name', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty('baseKey2', type === 'local' ? 'Local' : 'Session');
      decorator(mockObject, 'TestProperty');
      const actual = transformer.parse(mockStore.getItem('baseKey2') ?? '');
      expect(mockObject.TestProperty).toBe(actual);
    });

    it('should set value in ' + type + 'Storage with alternate key name', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty('baseKey2', type === 'local' ? 'Local' : 'Session');
      decorator(mockObject, 'TestProperty');

      expect(mockObject.TestProperty).toBe('value2');
      mockObject.TestProperty = 'newValue';
      detectChanges();
      const actual = transformer.stringify('newValue');
      expect(mockStore['baseKey2']).toBe(actual);
    });

    it('will throw when ' + type + 'Storage is not a property', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty(null, type === 'local' ? 'Session' : 'Local');
      const prefix = type === 'local' ? 'Session' : 'Local';
      decorator(mockObject, 'TestProperty');
      detectChanges();
      expect(() => mockObject.TestProperty).toThrowError(
        'Object must have a property that is an instance of ' + prefix + 'Storage.',
      );
    });

    it('will create a readonly property', () => {
      mockObject = new MockObject(mockStorage);
      const decorator = StorageProperty({ readOnly: true });
      decorator(mockObject, 'TestProperty');
      detectChanges();
      expect(() => {
        mockObject.TestProperty = 'disallowed action';
      }).toThrow();
    });

    it(
      "should set 'undefined' in " + type + 'Storage when property matches backing variable name',
      () => {
        class LocalMockObject extends MockObject {}
        const decorator = StorageProperty('b', type === 'local' ? 'Local' : 'Session');

        expect(mockStore['b']).toBeUndefined();
        decorator(LocalMockObject.prototype, '_b');
        mockObject = new LocalMockObject(mockStorage);
        detectChanges();
        expect(mockStore['b']).toBeUndefined();
      },
    );

    it(
      'should set default value in ' + type + 'Storage when property matches backing variable name',
      () => {
        class LocalMockObject extends MockObject {}
        const decorator = StorageProperty('c', type === 'local' ? 'Local' : 'Session');

        expect(mockStore['c']).toBeUndefined();
        decorator(LocalMockObject.prototype, '_c');
        mockObject = new LocalMockObject(mockStorage);
        detectChanges();
        const actual = transformer.stringify(true);
        expect(mockStore['c']).toBe(actual);
      },
    );
  });
});
