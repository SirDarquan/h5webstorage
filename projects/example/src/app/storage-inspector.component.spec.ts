import { TestBed } from '@angular/core/testing';
import { LocalStorage, provideWebStorage } from 'h5webstorage';
import { StorageInspector } from './storage-inspector.component';

describe('StorageInspector', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('/todolist', '[]');
    localStorage.setItem('groceries/produce', '[]');
    localStorage.setItem('settings', '{"list":"todolist"}');

    TestBed.configureTestingModule({
      imports: [StorageInspector],
      providers: [provideWebStorage()],
    });
  });

  it('filters keys by prefix and clears storage', async () => {
    const ls = TestBed.inject(LocalStorage);
    const fixture = TestBed.createComponent(StorageInspector);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('label', 'Live localStorage');
    fixture.componentRef.setInput('storage', ls);
    await fixture.whenStable();

    expect(component.keyCount()).toBe(3);

    const pills: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.filter-pills button');

    pills[1].click(); // "/"
    await fixture.whenStable();
    expect(Object.keys(component.filteredSnapshot())).toEqual(['/todolist']);

    pills[2].click(); // "groceries/"
    await fixture.whenStable();
    expect(Object.keys(component.filteredSnapshot())).toEqual(['groceries/produce']);

    pills[3].click(); // "other"
    await fixture.whenStable();
    expect(Object.keys(component.filteredSnapshot())).toEqual(['settings']);

    pills[0].click(); // "all"
    await fixture.whenStable();
    expect(component.keyCount()).toBe(3);

    const clearBtn: HTMLButtonElement =
      fixture.nativeElement.querySelector('button.danger-outline');
    clearBtn.click();
    await fixture.whenStable();
    expect(component.keyCount()).toBe(0);
  });
});
