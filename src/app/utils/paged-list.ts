import { DestroyRef, WritableSignal, computed } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl } from '@angular/forms';
import { Observable, debounceTime, distinctUntilChanged } from 'rxjs';
import { PaginatedData } from '../models/api-result.model';
import { getApiErrorMessage } from './api-error.util';

/** The signals a paged list screen keeps. */
export interface PagedListState<T> {
  readonly loading: WritableSignal<boolean>;
  readonly listError: WritableSignal<string>;
  readonly page: WritableSignal<number>;
  readonly result: WritableSignal<PaginatedData<T> | null>;
}

/**
 * Loads one page of a list. A page left empty (its last row deleted, or filtered away) steps back a page and
 * loads again through `reload`. Loading is cleared in the handlers rather than with finalize(): the empty-page
 * case starts a second request from inside next(), and finalize would switch loading off mid-flight.
 */
export function loadListPage<T>(
  state: PagedListState<T>,
  request: Observable<PaginatedData<T>>,
  destroyRef: DestroyRef,
  failure: string,
  reload: () => void,
): void {
  state.loading.set(true);
  state.listError.set('');
  request.pipe(takeUntilDestroyed(destroyRef)).subscribe({
    next: (page) => {
      if (!page.items.length && page.pageNumber > 1) {
        state.page.set(page.pageNumber - 1);
        reload();
        return;
      }
      state.result.set(page);
      state.loading.set(false);
    },
    error: (err: unknown) => {
      state.listError.set(getApiErrorMessage(err, failure));
      state.loading.set(false);
    },
  });
}

/** Calls `changed` when the search box settles (after `debounceMs`) or any other filter changes. */
export function watchFilters(
  destroyRef: DestroyRef,
  changed: () => void,
  search: FormControl<string>,
  others: AbstractControl[],
  debounceMs = 300,
): void {
  search.valueChanges
    .pipe(debounceTime(debounceMs), distinctUntilChanged(), takeUntilDestroyed(destroyRef))
    .subscribe(() => changed());
  for (const control of others) {
    (control.valueChanges as Observable<unknown>)
      .pipe(distinctUntilChanged(), takeUntilDestroyed(destroyRef))
      .subscribe(() => changed());
  }
}

/** Search, status and "only mine": the filters of the quotation and drawing lists. Create it in a field initialiser. */
export class ListFilters<S extends string> {
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl<S | ''>('', { nonNullable: true });
  readonly mine = new FormControl(false, { nonNullable: true });

  /** Mirrored into signals: a computed() reading FormControl.value never invalidates. */
  private readonly searchValue = toSignal(this.search.valueChanges, { initialValue: '' });
  private readonly statusValue = toSignal(this.status.valueChanges, { initialValue: '' as S | '' });
  private readonly mineValue = toSignal(this.mine.valueChanges, { initialValue: false });

  readonly active = computed(() => !!this.searchValue().trim() || !!this.statusValue() || this.mineValue());

  /** The filters as the list request takes them; blanks left out. */
  query(): { search?: string; status?: S; mineOnly?: boolean } {
    return {
      search: this.search.value.trim() || undefined,
      status: this.status.value || undefined,
      mineOnly: this.mine.value || undefined,
    };
  }

  /** Calls `changed` when the search box settles or the status or "only mine" filter changes. */
  watch(destroyRef: DestroyRef, changed: () => void): void {
    watchFilters(destroyRef, changed, this.search, [this.status, this.mine]);
  }

  clear(): void {
    this.search.setValue('');
    this.status.setValue('');
    this.mine.setValue(false);
  }
}
