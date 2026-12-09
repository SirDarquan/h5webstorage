import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import { ProfileStorageService, StoragePropertyDemo } from './storage-property-demo.component';

describe('StoragePropertyDemo', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [StoragePropertyDemo],
      providers: [provideWebStorage()],
    });
  });

  it('binds @StorageProperty fields across LocalStorage and SessionStorage and guards readOnly', async () => {
    const fixture = TestBed.createComponent(StoragePropertyDemo);
    const service = TestBed.inject(ProfileStorageService);
    await fixture.whenStable();

    expect(service.displayName).toBe('Angular Dev');
    expect(service.theme).toBe('light');
    expect(service.currentTheme).toBe('light');
    expect(service.scratchpad).toBe('Temporary session note...');

    const textInputs: NodeListOf<HTMLInputElement> =
      fixture.nativeElement.querySelectorAll('input[type="text"]');
    textInputs[0].value = 'Jane Doe';
    textInputs[0].dispatchEvent(new Event('input'));
    textInputs[1].value = 'Updated scratchpad';
    textInputs[1].dispatchEvent(new Event('input'));

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    select.value = 'dark';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.displayName).toBe('Jane Doe');
    expect(service.scratchpad).toBe('Updated scratchpad');
    expect(service.currentTheme).toBe('dark');
    expect(localStorage.getItem('profile_theme')).toBe('"dark"');

    const testBtn: HTMLButtonElement = fixture.nativeElement.querySelector('button.secondary');
    testBtn.click();
    await fixture.whenStable();

    const errorEl: HTMLElement | null = fixture.nativeElement.querySelector('.error-msg');
    expect(errorEl?.textContent).toContain('TypeError');
  });
});
