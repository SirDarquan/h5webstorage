import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { base64Serdes, CustomSerdesDemo } from './custom-serdes-demo.component';

describe('CustomSerdesDemo', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CustomSerdesDemo],
      providers: [provideWebStorage()],
    });
  });

  it('encodes values as Base64 in localStorage and decodes them transparently', async () => {
    const fixture = TestBed.createComponent(CustomSerdesDemo);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.secretNote).toBe('Top secret Angular storage!');
    const rawInitial = localStorage.getItem('vault/note');
    expect(rawInitial).toBeTruthy();
    expect(rawInitial).not.toContain('Top secret');
    expect(base64Serdes.parse(rawInitial!)).toBe('Top secret Angular storage!');

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="text"]');
    input.value = 'Updated secret';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(component.secretNote).toBe('Updated secret');
    expect(base64Serdes.parse(component.rawStoredValue)).toBe('Updated secret');
  });
});
