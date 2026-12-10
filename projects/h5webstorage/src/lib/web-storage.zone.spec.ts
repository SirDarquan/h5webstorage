import { defineWebStorageIntegrationSuite } from './testing/integration-matrix';

describe('Zone.js test environment', () => {
  it('loads real Zone.js before tests execute', () => {
    expect(typeof (globalThis as { Zone?: unknown }).Zone).not.toBe('undefined');
  });
});

defineWebStorageIntegrationSuite('standalone', 'zone');
defineWebStorageIntegrationSuite('ngmodule', 'zone');
