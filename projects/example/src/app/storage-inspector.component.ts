import { afterEveryRender, Component, computed, input, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { BaseStorageService } from 'h5webstorage';

export type InspectorFilter = 'all' | '/' | 'groceries/' | 'other';

@Component({
  selector: 'app-storage-inspector',
  imports: [JsonPipe],
  template: `
    <section [class]="compact() ? 'inspector-compact' : 'demo-card inspector-card'">
      <div class="inspector-header">
        <div>
          @if (compact()) {
            <h4>{{ label() }}</h4>
          } @else {
            <h3>{{ label() }}</h3>
          }
          <span class="key-count">{{ keyCount() }} keys</span>
        </div>
        @if (!compact()) {
          <button type="button" class="danger-outline" (click)="clearStorage()">Clear</button>
        }
      </div>

      @if (!compact()) {
        <div class="filter-pills" role="group" aria-label="Filter storage keys">
          <button type="button" [class.active]="filter() === 'all'" (click)="filter.set('all')">
            All
          </button>
          <button type="button" [class.active]="filter() === '/'" (click)="filter.set('/')">
            "/" (To Do)
          </button>
          <button
            type="button"
            [class.active]="filter() === 'groceries/'"
            (click)="filter.set('groceries/')"
          >
            "groceries/"
          </button>
          <button type="button" [class.active]="filter() === 'other'" (click)="filter.set('other')">
            Other
          </button>
        </div>
      }

      <pre class="inspector-json">{{ filteredSnapshot() | json }}</pre>
    </section>
  `,
})
export class StorageInspector {
  readonly label = input.required<string>();
  readonly storage = input.required<BaseStorageService>();
  readonly compact = input<boolean>(false);

  protected readonly filter = signal<InspectorFilter>('all');
  private readonly snapshot = signal<Record<string, unknown>>({});
  private lastSerialized = '';

  readonly filteredSnapshot = computed<Record<string, unknown>>(() => {
    const store = this.snapshot();
    const activeFilter = this.filter();
    const result: Record<string, unknown> = {};

    for (const key of Object.keys(store)) {
      if (this.matchesFilter(key, activeFilter)) {
        result[key] = store[key];
      }
    }
    return result;
  });

  readonly keyCount = computed<number>(() => Object.keys(this.filteredSnapshot()).length);

  constructor() {
    afterEveryRender(() => {
      this.refreshSnapshot();
    });
  }

  clearStorage(): void {
    this.storage().clear();
    this.refreshSnapshot();
  }

  private refreshSnapshot(): void {
    const store = this.storage();
    const current: Record<string, unknown> = {};
    for (const key of Object.keys(store)) {
      current[key] = store[key];
    }
    const serialized = JSON.stringify(current);
    if (serialized !== this.lastSerialized) {
      this.lastSerialized = serialized;
      this.snapshot.set(current);
    }
  }

  private matchesFilter(key: string, activeFilter: InspectorFilter): boolean {
    if (activeFilter === 'all') {
      return true;
    }
    if (activeFilter === '/') {
      return key.startsWith('/');
    }
    if (activeFilter === 'groceries/') {
      return key.startsWith('groceries/');
    }
    return !key.startsWith('/') && !key.startsWith('groceries/');
  }
}
