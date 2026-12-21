import { DecimalPipe, LowerCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { PaginatedData } from '../../../models/api-result.model';
import { PERMISSIONS } from '../../../models/auth.model';
import { AuthService } from '../../../services/auth.service';
import {
  Camera,
  CameraSummary,
  CameraType,
  productCategoriesFor,
  PROJECT_CATEGORY_GROUPS,
  ProductCategory,
  brandInitials,
  cameraTypeLabel,
  matchCameraBrand,
} from '../../../models/camera.model';
import { CameraService } from '../../../services/camera.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { CAMERA_CATALOGUE, CAMERAS_BASE_PATH } from './cameras-base-path';

const PAGE_SIZE = 20;

/**
 * The stock list. Adding and editing live on their own pages — see
 * CameraEditorComponent — so this screen is only ever a table you can scan.
 */
@Component({
  selector: 'app-camera-list',
  standalone: true,
  imports: [DecimalPipe, LowerCasePipe, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './camera-list.component.html',
  styleUrl: './camera-list.component.css',
})
export class CameraListComponent implements OnInit {
  private readonly service = inject(CameraService);
  private readonly auth = inject(AuthService);

  /**
   * Whether this account may change the catalogue.
   *
   * camera.manage, granted per account by the super administrator — everything
   * the business quotes is priced from these rows, so it is given deliberately
   * rather than held by anyone who can reach the screens. The API refuses the
   * write either way; this only keeps a button from being offered that would
   * come back 403.
   */
  protected readonly canEditStock = computed(
    () =>
      this.auth.can(PERMISSIONS.cameraManage) ||
      (this.catalogue === 'Projects' && this.auth.can(PERMISSIONS.projectInventoryManage)),
  );
  private readonly destroyRef = inject(DestroyRef);

  /** Portal this screen is mounted under — see CAMERAS_BASE_PATH. */
  protected readonly base = inject(CAMERAS_BASE_PATH);
  /** MOI stock or the separate Non-MOI & Villa stock — see CAMERA_CATALOGUE. */
  protected readonly catalogue = inject(CAMERA_CATALOGUE);

  /** Filter options from the data, since type is free text and has no fixed
   *  list to offer. Loaded alongside the summary. */
  protected readonly cameraTypes = signal<string[]>([]);
  protected readonly categories = productCategoriesFor(this.catalogue);
  protected readonly projectGroups = PROJECT_CATEGORY_GROUPS;

  /** Simple line icon per system, for the tiles and picture-less cards. */
  private static readonly SYSTEM_ICONS: Record<string, string> = {
    Cctv: 'M3 7h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3zM16 11l5-3v8l-5-3',
    Accessory: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
    Storage: 'M4 5h16v5H4zM4 14h16v5H4zM7.5 7.5h.01M7.5 16.5h.01',
    VmsServer: 'M5 3h14v6H5zM5 15h14v6H5zM12 9v6M8 6h.01M8 18h.01',
    Monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
    Network: 'M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0M2 9.5a15 15 0 0 1 20 0M12 20h.01',
    PowerSupply: 'M13 2 4 14h7l-1 8 9-12h-7z',
    Kpoi: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    Anpr: 'M3 8h18v8H3zM7 12h2M11 12h2M15 12h2',
    Cable: 'M4 6c4 0 4 12 8 12s4-12 8-12M4 6h.01M20 6h.01',
    AccessControl: 'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18M14 12h.01',
    Telephone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z',
    Sound: 'M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
    TvSatellite: 'M2 7h20v12H2zM7 3l5 4 5-4',
    SmartHome: 'M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
    GateBarrier: 'M3 21V7M21 21V7M3 10h18M3 14h18M7 10v4M11 10v4M15 10v4M19 10v4',
    FireAlarm: 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z',
    IntrusionAlarm: 'M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5zM12 8v4M12 16h.01',
    Service: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  };

  protected systemIcon(category: string): string {
    return CameraListComponent.SYSTEM_ICONS[category] ?? CameraListComponent.SYSTEM_ICONS['Cctv'];
  }

  protected categoryLabel(category: string): string {
    return this.categories.find((c) => c.value === category)?.label ?? category;
  }

  protected readonly brandLogo = matchCameraBrand;
  protected readonly brandInitials = brandInitials;
  protected readonly typeLabel = cameraTypeLabel;

  protected readonly result = signal<PaginatedData<Camera> | null>(null);
  protected readonly loading = signal(true);
  protected readonly listError = signal('');

  /** Whole-inventory totals for the header tiles. Left alone on failure — the
   *  tiles stay hidden rather than showing 0. */
  protected readonly summary = signal<CameraSummary | null>(null);

  /**
   * Confirmation after a write. The editor navigates back here and passes what
   * it saved in the navigation state, so the confirmation lands on the screen
   * showing the result rather than on the form that has just been left.
   */
  protected readonly toast = signal<{ text: string; tone: 'ok' | 'bad' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  /** The row just written, highlighted in the table and scrolled to. */
  protected readonly justSavedId = signal<string | null>(null);
  private highlightTimer?: ReturnType<typeof setTimeout>;

  /** The row awaiting delete confirmation, so removal always takes two clicks. */
  protected readonly pendingDeleteId = signal<string | null>(null);
  protected readonly deletingId = signal<string | null>(null);

  protected readonly page = signal(1);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly typeFilterControl = new FormControl<CameraType | ''>('', { nonNullable: true });
  protected readonly categoryFilterControl = new FormControl<ProductCategory | ''>('', {
    nonNullable: true,
  });
  protected readonly lowStockFilterControl = new FormControl(false, { nonNullable: true });

  /**
   * Mirrored into signals because a computed() that reads FormControl.value
   * takes no dependency on it — the control is not a signal, so the computed
   * evaluated once and cached, and "Clear filters" never appeared.
   */
  private readonly searchValue = toSignal(this.searchControl.valueChanges, { initialValue: '' });
  private readonly typeValue = toSignal(this.typeFilterControl.valueChanges, { initialValue: '' as CameraType | '' });
  private readonly categoryValue = toSignal(this.categoryFilterControl.valueChanges, { initialValue: '' as ProductCategory | '' });
  private readonly lowStockValue = toSignal(this.lowStockFilterControl.valueChanges, { initialValue: false });

  protected readonly hasFilters = computed(
    () =>
      !!this.searchValue().trim() ||
      !!this.typeValue() ||
      !!this.categoryValue() ||
      this.lowStockValue(),
  );

  protected readonly rangeStart = computed(() => {
    const page = this.result();
    return page && page.totalCount ? (page.pageNumber - 1) * page.pageSize + 1 : 0;
  });

  protected readonly rangeEnd = computed(() => {
    const page = this.result();
    return page ? Math.min(page.pageNumber * page.pageSize, page.totalCount) : 0;
  });

  ngOnInit(): void {
    this.readSaveResult();
    this.load();
    this.loadSummary();

    // Silent on failure: the filter simply offers nothing rather than the page
    // reporting an error for a convenience.
    this.service
      .typeCounts(this.catalogue)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (counts) => this.cameraTypes.set(counts.map((c) => c.type).filter(Boolean)),
        error: () => this.cameraTypes.set([]),
      });

    // Debounced so a name typed letter by letter is one request, not eight.
    this.searchControl.valueChanges
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());

    this.typeFilterControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());

    this.categoryFilterControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());

    this.lowStockFilterControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());
  }

  /**
   * What the editor left behind, if we arrived from a save. Read from
   * history.state rather than a query parameter so the confirmation does not
   * survive a refresh — a reloaded page should not re-announce a save.
   */
  private readSaveResult(): void {
    const state = history.state as
      | { savedId?: string; savedName?: string; created?: boolean }
      | null;

    if (!state?.savedId || !state.savedName) return;

    this.markSaved(state.savedId);
    this.showToast(`${state.created ? 'Added' : 'Saved'} — ${state.savedName}`);
  }

  private resetToFirstPage(): void {
    this.page.set(1);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.listError.set('');

    this.service
      .list({
        catalogue: this.catalogue,
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        search: this.searchControl.value.trim() || undefined,
        type: this.typeFilterControl.value || undefined,
        category: this.categoryFilterControl.value || undefined,
        lowStockOnly: this.lowStockFilterControl.value || undefined,
      })
      // Cleared in the handlers rather than with finalize(): the empty-page case
      // starts a second request from inside next(), and finalize would switch
      // loading off while that one was still in flight.
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          // A delete can empty the last page; step back rather than showing a
          // blank table with a pager that says there is more.
          if (!page.items.length && page.pageNumber > 1) {
            this.page.set(page.pageNumber - 1);
            this.load();
            return;
          }

          this.result.set(page);
          this.loading.set(false);
          this.revealSaved();
        },
        error: (err: unknown) => {
          this.listError.set(getApiErrorMessage(err, 'Unable to load the inventory.'));
          this.loading.set(false);
        },
      });
  }

  /** Fire-and-forget: the tiles are a nicety and must not surface as a page error. */
  private loadSummary(): void {
    this.service
      .summary(this.catalogue)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (value) => this.summary.set(value), error: () => {} });
  }

  // ===== Confirmation =====

  private showToast(text: string, tone: 'ok' | 'bad' = 'ok'): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ text, tone });
    // Long enough to read, short enough not to sit over the table.
    this.toastTimer = setTimeout(() => this.toast.set(null), 4500);
  }

  protected dismissToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  private markSaved(id: string): void {
    clearTimeout(this.highlightTimer);
    this.justSavedId.set(id);
    this.highlightTimer = setTimeout(() => this.justSavedId.set(null), 6000);
  }

  /** Brings the highlighted row into view once the list has rendered with it. */
  private revealSaved(): void {
    if (!this.justSavedId()) return;
    setTimeout(() => {
      document
        .querySelector('.camera-table tbody tr.is-saved')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }

  // ===== Filters =====

  protected clearFilters(): void {
    this.searchControl.setValue('');
    this.typeFilterControl.setValue('');
    this.categoryFilterControl.setValue('');
    this.lowStockFilterControl.setValue(false);
  }

  protected goToPage(page: number): void {
    const total = this.result()?.totalPages ?? 1;
    if (page < 1 || page > total || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  // ===== Delete =====

  protected askDelete(camera: Camera): void {
    this.pendingDeleteId.set(camera.id);
  }

  protected cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  protected confirmDelete(camera: Camera): void {
    this.deletingId.set(camera.id);
    this.listError.set('');

    this.service
      .delete(camera.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.deletingId.set(null);
          this.pendingDeleteId.set(null);
        }),
      )
      .subscribe({
        next: () => {
          this.showToast(`Deleted — ${camera.itemName}`, 'bad');
          this.load();
          this.loadSummary();
        },
        error: (err: unknown) =>
          this.listError.set(getApiErrorMessage(err, 'Unable to delete the item.')),
      });
  }
}
