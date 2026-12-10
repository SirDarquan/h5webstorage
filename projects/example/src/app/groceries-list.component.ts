import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { BaseStorageService, ConfigureStorage, LocalStorage, SessionStorage } from 'h5webstorage';
import { SCOPED_STORAGE } from './storage-tokens';
import { StorageInspector } from './storage-inspector.component';

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  inCart: boolean;
}

const DEFAULT_CATEGORIES = ['produce', 'dairy', 'pantry'] as const;

let nextGroceryId = 0;

function createGroceryId(): string {
  return typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${++nextGroceryId}`;
}

function seedGroceries(storage: BaseStorageService, isSession: boolean): void {
  if (Object.keys(storage).length > 0) {
    return;
  }

  if (isSession) {
    storage['produce'] = [
      { id: createGroceryId(), name: 'Bananas', quantity: '1 bunch', inCart: false },
      { id: createGroceryId(), name: 'Avocados', quantity: '2', inCart: true },
    ] satisfies GroceryItem[];
    storage['dairy'] = [
      { id: createGroceryId(), name: 'Oat Milk', quantity: '1 carton', inCart: false },
    ] satisfies GroceryItem[];
    storage['pantry'] = [
      { id: createGroceryId(), name: 'Sourdough Bread', quantity: '1 loaf', inCart: false },
    ] satisfies GroceryItem[];
  } else {
    storage['produce'] = [
      { id: createGroceryId(), name: 'Honeycrisp Apples', quantity: '4', inCart: false },
      { id: createGroceryId(), name: 'Baby Spinach', quantity: '1 bag', inCart: true },
    ] satisfies GroceryItem[];
    storage['dairy'] = [
      { id: createGroceryId(), name: 'Eggs', quantity: '1 dozen', inCart: false },
      { id: createGroceryId(), name: 'Greek Yogurt', quantity: '1 tub', inCart: false },
    ] satisfies GroceryItem[];
    storage['pantry'] = [
      { id: createGroceryId(), name: 'Coffee Beans', quantity: '1 lb', inCart: false },
    ] satisfies GroceryItem[];
  }
}

@Component({
  selector: 'app-groceries-list',
  imports: [FormField],
  template: `
    <div class="groceries-header">
      <h3>Groceries</h3>
      <div class="groceries-controls">
        <select
          aria-label="Select grocery aisle"
          [value]="activeCategory()"
          (change)="onCategoryChange($event)"
        >
          @for (cat of categories(); track cat) {
            <option [value]="cat">{{ cat }}</option>
          }
        </select>
        <button type="button" class="secondary" (click)="clearChecked()">Clear Checked</button>
      </div>
    </div>

    <ul class="grocery-items">
      @for (item of currentItems; track item.id) {
        <li class="grocery-row" [class.in-cart]="item.inCart">
          <label class="grocery-label">
            <input type="checkbox" [checked]="item.inCart" (change)="toggleItem(item, $event)" />
            <span class="grocery-name">{{ item.name }}</span>
            @if (item.quantity) {
              <span class="grocery-qty">({{ item.quantity }})</span>
            }
          </label>
          <button
            type="button"
            class="icon-btn"
            (click)="removeItem(item)"
            aria-label="Remove grocery item"
          >
            <i class="material-icons">clear</i>
          </button>
        </li>
      } @empty {
        <li class="empty-state">No items in groceries/{{ activeCategory() }}</li>
      }
    </ul>

    <form class="grocery-add-form" (submit)="addItem($event)" novalidate>
      <input
        type="text"
        placeholder="Item (e.g. Tomatoes)"
        aria-label="Grocery item name"
        [formField]="newItemForm.name"
      />
      <input
        type="text"
        placeholder="Qty (e.g. 3)"
        aria-label="Grocery item quantity"
        class="qty-input"
        [formField]="newItemForm.quantity"
      />
      <button type="submit">Add</button>
    </form>
  `,
})
export class GroceriesList {
  private readonly storage = inject(SCOPED_STORAGE, { optional: true }) ?? inject(LocalStorage);

  protected readonly categories = signal<string[]>([...DEFAULT_CATEGORIES]);
  protected readonly activeCategory = signal<string>('produce');
  protected readonly newItemModel = signal({ name: '', quantity: '' });
  protected readonly newItemForm = form(this.newItemModel, (s) => {
    required(s.name, { message: 'Item name is required' });
    validate(s.name, ({ value }) => {
      if (value().length > 0 && value().trim().length === 0) {
        return { kind: 'whitespace', message: 'Item name cannot be blank' };
      }
      return undefined;
    });
  });

  constructor() {
    const keys = Object.keys(this.storage);
    if (keys.length > 0) {
      this.categories.set(keys);
      this.activeCategory.set(keys[0]);
    }
  }

  get currentItems(): GroceryItem[] {
    return this.storage.getItem<GroceryItem[] | undefined>(this.activeCategory()) ?? [];
  }

  onCategoryChange(event: Event): void {
    this.activeCategory.set((event.target as HTMLSelectElement).value);
  }

  toggleItem(item: GroceryItem, event: Event): void {
    item.inCart = (event.target as HTMLInputElement).checked;
  }

  addItem(event: Event): void {
    event.preventDefault();
    void submit(this.newItemForm, () => {
      const { name, quantity } = this.newItemModel();
      const category = this.activeCategory();
      if (!this.storage[category]) {
        this.storage[category] = [];
      }
      this.currentItems.push({
        id: createGroceryId(),
        name: name.trim(),
        quantity: quantity.trim(),
        inCart: false,
      });
      this.newItemModel.set({ name: '', quantity: '' });
      this.newItemForm().reset();
      return Promise.resolve();
    });
  }

  removeItem(item: GroceryItem): void {
    const items = this.currentItems;
    const index = items.indexOf(item);
    if (index >= 0) {
      items.splice(index, 1);
    }
  }

  clearChecked(): void {
    const remaining = this.currentItems.filter((item) => !item.inCart);
    this.storage[this.activeCategory()] = remaining;
  }
}

@Component({
  selector: 'app-local-groceries-section',
  imports: [GroceriesList, StorageInspector],
  providers: [
    LocalStorage,
    ConfigureStorage({ prefix: 'groceries/' }),
    { provide: SCOPED_STORAGE, useExisting: LocalStorage },
  ],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-local">LocalStorage</span>
        <span class="badge badge-prefix">prefix: "groceries/"</span>
      </div>
      <app-groceries-list />
      <app-storage-inspector
        [label]="'Scoped LocalStorage (prefix: &quot;groceries/&quot;)'"
        [storage]="scopedStorage"
        [compact]="true"
      />
    </section>
  `,
})
export class LocalGroceriesSection {
  protected readonly scopedStorage = inject(SCOPED_STORAGE);

  constructor() {
    seedGroceries(this.scopedStorage, false);
  }
}

@Component({
  selector: 'app-session-groceries-section',
  imports: [GroceriesList, StorageInspector],
  providers: [
    SessionStorage,
    ConfigureStorage({ prefix: 'groceries/' }),
    { provide: SCOPED_STORAGE, useExisting: SessionStorage },
  ],
  template: `
    <section class="demo-card">
      <div class="card-header">
        <span class="badge badge-session">SessionStorage</span>
        <span class="badge badge-prefix">prefix: "groceries/"</span>
      </div>
      <app-groceries-list />
      <app-storage-inspector
        [label]="'Scoped SessionStorage (prefix: &quot;groceries/&quot;)'"
        [storage]="scopedStorage"
        [compact]="true"
      />
    </section>
  `,
})
export class SessionGroceriesSection {
  protected readonly scopedStorage = inject(SCOPED_STORAGE);

  constructor() {
    seedGroceries(this.scopedStorage, true);
  }
}
