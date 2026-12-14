import { Component, input, output, signal } from '@angular/core';

export class TablePaging {
  readonly size = signal(25);
  readonly offset = signal(0);

  reset(): void {
    this.offset.set(0);
  }

  page(total: number): number {
    return Math.min(this.offset(), this.lastPage(total));
  }

  lastPage(total: number): number {
    return Math.max(0, Math.ceil(total / this.size()) - 1);
  }

  slice<T>(rows: readonly T[]): T[] {
    const start = this.page(rows.length) * this.size();
    return rows.slice(start, start + this.size());
  }

  allSelected<T extends { selected?: boolean }>(rows: readonly T[]): boolean {
    const visible = this.slice(rows);
    return visible.length > 0 && visible.every(row => row.selected);
  }

  isIndeterminate<T extends { selected?: boolean }>(rows: readonly T[]): boolean {
    const visible = this.slice(rows);
    return visible.some(row => row.selected) && visible.some(row => !row.selected);
  }

  toggleSelection<T extends { selected?: boolean }>(rows: readonly T[]): T[] {
    const visible = new Set(this.slice(rows));
    const selected = !this.allSelected(rows);
    return rows.map(row => visible.has(row) ? { ...row, selected } : row);
  }
}

export function matchesTableSearch(search: string, ...values: (string | number | null | undefined)[]): boolean {
  const word = search.trim().toLowerCase();
  return !word || values.some(value => String(value ?? '').toLowerCase().includes(word));
}

@Component({
  selector: 'app-table-pager',
  standalone: true,
  template: `
    <div class="pager" role="group" aria-label="Table pagination">
      <label>Rows
        <select [value]="paging().size()" (change)="changeSize($event)">
          <option value="10">10</option><option value="25">25</option><option value="100">100</option>
        </select>
      </label>
      <span class="range" aria-live="polite">
        {{ total() ? start() + 1 : 0 }}–{{ end() }} of {{ total() }}
      </span>
      <button type="button" aria-label="Previous page" title="Previous page"
        [disabled]="paging().page(total()) === 0" (click)="move(-1)">‹</button>
      <button type="button" aria-label="Next page" title="Next page"
        [disabled]="paging().page(total()) >= paging().lastPage(total())" (click)="move(1)">›</button>
    </div>
  `,
  styles: [`
    :host { display: inline-flex; color: #263963; }
    .pager, label { display: flex; gap: .5rem; align-items: center; }
    .pager { flex-wrap: wrap; font-size: .8rem; }
    .range { min-width: 5.2rem; text-align: center; font-variant-numeric: tabular-nums; }
    select, button { border: 1px solid #d0daea; border-radius: 9px; color: #213762; background: #fff; min-height: 36px; }
    select { font: inherit; padding: 0 .35rem; }
    button { width: 36px; font-size: 1.2rem; cursor: pointer; }
    button:hover:not(:disabled) { background: #e8eefb; }
    button:disabled { opacity: .48; cursor: default; }
    button:focus-visible, select:focus-visible { outline: 2px solid #365ab1; outline-offset: 2px; }
  `]
})
export class TablePager {
  readonly paging = input.required<TablePaging>();
  readonly total = input.required<number>();
  readonly changed = output<void>();

  start(): number {
    return this.paging().page(this.total()) * this.paging().size();
  }

  end(): number {
    return Math.min(this.start() + this.paging().size(), this.total());
  }

  changeSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if (size !== 10 && size !== 25 && size !== 100) return;
    this.paging().size.set(size);
    this.paging().reset();
    this.changed.emit();
  }

  move(direction: number): void {
    this.paging().offset.set(this.paging().page(this.total()) + direction);
    this.changed.emit();
  }
}
