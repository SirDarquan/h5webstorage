import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { LegacyStorageDemo } from './legacy-storage-demo.component';

describe('LegacyStorageDemo', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LegacyStorageDemo],
      providers: [provideWebStorage()],
    });
  });

  it('writes raw non-JSON string and contrasts serializeOnException false vs true', async () => {
    const fixture = TestBed.createComponent(LegacyStorageDemo);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.rawValue).toBe('(not set)');

    const actionButtons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.action-row button');
    actionButtons[0].click();
    await fixture.whenStable();

    const boxes: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('.comparison-box');
    expect(boxes.length).toBe(2);
    expect(boxes[0].textContent).toContain('null');
    expect(boxes[1].textContent).toContain('Plain text from legacy app (not JSON)');

    actionButtons[1].click();
    await fixture.whenStable();
    expect(component.rawValue).toBe('(not set)');
  });
});
