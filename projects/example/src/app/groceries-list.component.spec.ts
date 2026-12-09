import { TestBed } from '@angular/core/testing';
import { provideWebStorage } from 'h5webstorage';
import {
  GroceriesList,
  LocalGroceriesSection,
  SessionGroceriesSection,
} from './groceries-list.component';

describe('GroceriesList', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [LocalGroceriesSection, SessionGroceriesSection, GroceriesList],
      providers: [provideWebStorage()],
    });
  });

  it('seeds groceries/ keys in LocalStorage and supports full DOM interactions', async () => {
    const fixture = TestBed.createComponent(LocalGroceriesSection);
    await fixture.whenStable();

    expect(localStorage.getItem('groceries/produce')).toBeTruthy();
    expect(localStorage.getItem('groceries/dairy')).toBeTruthy();
    expect(localStorage.getItem('groceries/pantry')).toBeTruthy();

    const el: HTMLElement = fixture.nativeElement;

    // Switch category via select
    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = 'dairy';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(el.textContent).toContain('Eggs');

    // Switch back to produce
    select.value = 'produce';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    // Add item via inputs + Add button
    const nameInput = el.querySelector('input[aria-label="Grocery item name"]') as HTMLInputElement;
    const qtyInput = el.querySelector(
      'input[aria-label="Grocery item quantity"]',
    ) as HTMLInputElement;
    const addBtn = el.querySelector('.grocery-add-form button') as HTMLButtonElement;

    // Blank name is ignored
    nameInput.value = '   ';
    nameInput.dispatchEvent(new Event('input'));
    addBtn.click();
    await fixture.whenStable();

    nameInput.value = 'Carrots';
    nameInput.dispatchEvent(new Event('input'));
    qtyInput.value = '1 bag';
    qtyInput.dispatchEvent(new Event('input'));
    addBtn.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Carrots');

    // Add item via Enter key on inputs
    nameInput.value = 'Celery';
    nameInput.dispatchEvent(new Event('input'));
    nameInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(el.textContent).toContain('Celery');

    nameInput.value = 'Kale';
    nameInput.dispatchEvent(new Event('input'));
    qtyInput.value = '1 bunch';
    qtyInput.dispatchEvent(new Event('input'));
    qtyInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(el.textContent).toContain('Kale');

    // Toggle checkbox on first item
    const checkbox = el.querySelector('.grocery-row input[type="checkbox"]') as HTMLInputElement;
    checkbox.click();
    await fixture.whenStable();

    // Remove an item via remove button
    const removeBtn = el.querySelector(
      'button[aria-label="Remove grocery item"]',
    ) as HTMLButtonElement;
    removeBtn.click();
    await fixture.whenStable();

    // Clear checked items via Clear Checked button
    const clearBtn = el.querySelector('.groceries-controls button') as HTMLButtonElement;
    clearBtn.click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.grocery-row.in-cart').length).toBe(0);
  });

  it('seeds groceries/ keys in SessionStorage independently from LocalStorage', async () => {
    const fixture = TestBed.createComponent(SessionGroceriesSection);
    await fixture.whenStable();

    expect(sessionStorage.getItem('groceries/produce')).toContain('Bananas');
    expect(localStorage.getItem('groceries/produce')).toBeNull();
  });
});
