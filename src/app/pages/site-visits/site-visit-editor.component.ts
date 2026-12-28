import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { AsyncPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import {
  CAMERA_KINDS, CONDITIONS, FLOOR_SUGGESTIONS, SiteVisit, SiteVisitHeader, SiteVisitItem, SiteVisitItemSave, SiteVisitMedia,
  SiteVisitNote, SiteVisitSection, personName,
} from '../../models/site-visit.model';
import { SiteVisitService } from '../../services/site-visit.service';
import { getApiErrorMessage } from '../../utils/api-error.util';
import { downloadBlob } from '../../utils/download.util';
import { SiteVisitMediaPipe, compressPhoto } from './site-visit-media';
import { SiteVisitFrameComponent, SiteVisitPhotoComponent } from './site-visit-photo';
import { SiteVisitSignatureComponent } from './site-visit-signature.component';
import { PendingUpload, SiteVisitUploads, UploadDone } from './site-visit-uploads';
import { SiteVisitVoiceComponent } from './site-visit-voice.component';

type Step = { id: string; no: number; label: string; done: boolean; optional?: boolean };
type HeaderField = Exclude<keyof SiteVisitHeader, 'notes' | 'latitude' | 'longitude' | 'reportNote'>;

/** One-tap rows: what a Qatar MOI / DIA survey usually needs, so the technician taps instead of typing. */
const MATERIAL_CHIPS = [
  'CCTV Cameras', 'Dome cameras', 'Bullet cameras', 'PTZ cameras', 'ANPR cameras', 'NVRs', 'Storage (HDD)', 'PoE Switch',
  'Core / aggregation switch', 'UPS', 'Rack', 'Patch panel', 'Cat6 Cable', 'Fiber cable', 'Media converter', 'Monitor / TV',
  'Workstation / PC', 'Joystick / Keyboard', 'Camera brackets / poles', 'Conduit & trunking', 'Junction boxes', 'Accessories',
];
const ROLE_CHIPS = [
  'CCTV Technician', 'Senior Technician', 'Helper', 'Cable puller', 'Network engineer', 'Project engineer', 'Site supervisor',
  'MOI Engineer', 'Programmer', 'Electrician', 'Scaffolding / lift operator', 'Driver',
];
const EQUIPMENT_CHIPS: { name: string; kind: string }[] = [
  { name: 'Monitor', kind: 'Size' }, { name: 'Workstation / PC', kind: 'Model' }, { name: 'Joystick / Keyboard', kind: 'Model' },
  { name: 'Video wall controller', kind: 'Screens' }, { name: 'Core switch', kind: 'Ports' }, { name: 'Router', kind: 'Model' },
  { name: 'Patch panel', kind: 'Ports' }, { name: 'Fiber ODF', kind: 'Ports' }, { name: 'Media converter', kind: 'Type' },
  { name: 'Encoder / Decoder', kind: 'Channels' }, { name: 'PDU', kind: 'Sockets' }, { name: 'NVR (extra)', kind: 'Model / Ch.' },
  { name: 'UPS (extra)', kind: 'Rating (VA)' }, { name: 'Access control panel', kind: 'Doors' }, { name: 'Intercom', kind: 'Model' },
  { name: 'Alarm panel', kind: 'Zones' }, { name: 'Firewall', kind: 'Model' }, { name: 'Battery bank', kind: 'Ah' },
];
/** Where a camera usually is — one tap instead of typing it for every camera. */
const LOCATION_CHIPS = [
  'Main entrance', 'Lift lobby', 'Corridor', 'Staircase', 'Reception / Lobby', 'Parking', 'Ramp', 'Main gate', 'Exit door',
  'Perimeter', 'Roof', 'Server / CCTV room', 'Store room', 'Car park entry', 'Back door', 'Emergency exit',
];

/**
 * The Site Visit Report, filled in on site. Built for one hand on a phone: the steps of the printed form along the
 * top, each with a tick when it is done; cameras floor by floor, one open at a time, each with photos, type,
 * condition, a voice note (kept as audio, written down as text) and notes. Everything saves as it is entered;
 * photos and voice notes go through a queue that keeps them on the phone until the server has them, and a change
 * made without signal is kept and sent again once the signal is back.
 *
 * The same screen serves the office: read-only once submitted, with the PDF, Send back and Delete.
 */
@Component({
  selector: 'app-site-visit-editor',
  standalone: true,
  imports: [AsyncPipe, DatePipe, DragDropModule, NgTemplateOutlet, RouterLink, SiteVisitMediaPipe, SiteVisitVoiceComponent, SiteVisitSignatureComponent, SiteVisitPhotoComponent, SiteVisitFrameComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-visit-editor.component.html',
  styleUrl: './site-visit-editor.component.css',
})
export class SiteVisitEditorComponent implements OnInit {
  private readonly service = inject(SiteVisitService);
  protected readonly uploads = inject(SiteVisitUploads);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  /** While the server is writing a voice note out, the screen checks back every few seconds. */
  private poll: ReturnType<typeof setTimeout> | null = null;
  /** Files the queue finished before the report had loaded; added once it has. */
  private early: UploadDone[] = [];

  protected readonly kinds = CAMERA_KINDS;
  protected readonly conditions = CONDITIONS;
  protected readonly materialChips = MATERIAL_CHIPS;
  protected readonly roleChips = ROLE_CHIPS;
  protected readonly equipmentChips = EQUIPMENT_CHIPS;
  protected readonly personName = personName;
  protected readonly listUrl = this.router.url.split('?')[0].replace(/\/[^/]+$/, '');

  protected readonly visit = signal<SiteVisit | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  /** One line at the bottom of the screen: "Saved", or what went wrong. */
  protected readonly toast = signal<{ text: string; bad: boolean } | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  /** Requests in flight — the header shows "Saving…" while any are. */
  protected readonly pending = signal(0);
  /** Which button is busy: 'pdf', 'sig-Engineer', 'sig-Customer', or a row id while its photos are being prepared. */
  protected readonly busy = signal<Record<string, boolean>>({});
  /**
   * Changes that did not reach the server for want of signal, by row id ('header' for the customer part and the
   * notes). The screen keeps what was typed and sends the row again, as it is then, once the signal is back.
   */
  protected readonly unsaved = signal<Record<string, true>>({});
  protected readonly unsavedCount = computed(() => Object.keys(this.unsaved()).length);
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  /** Edit counter per row ('header' too): an answer for an older edit never overwrites a newer one. */
  private readonly rev: Record<string, number> = {};

  /** Quick-add lists show eight chips until "More" is tapped. */
  protected readonly moreChips = signal<Record<string, boolean>>({});
  protected readonly floorId = signal<string | null>(null);
  protected readonly addingFloor = signal(false);
  protected readonly customFloor = signal('');

  // ===== One part per screen (while the visit can be edited) =====
  protected readonly stepIdx = signal(0);
  /** The office reading a sent report sees every part at once; the person filling it in sees one at a time. */
  protected readonly wizard = computed(() => this.editable());
  protected shown(id: string): boolean {
    return !this.wizard() || this.steps()[this.stepIdx()]?.id === id;
  }
  protected goStep(i: number): void {
    const n = this.steps().length;
    if (!n) return;
    this.stepIdx.set(Math.max(0, Math.min(n - 1, i)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Keep the current part's chip in sight in the row of parts.
    setTimeout(() => document.querySelector('.sve-steps .is-current')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }), 50);
  }

  // ===== Floors by count =====
  protected readonly basements = signal(0);
  protected readonly upperFloors = signal(0);
  protected readonly withGround = signal(true);
  protected readonly withRoof = signal(false);
  protected readonly building = signal(false);
  /** Names the counters would create, bottom to top, leaving out ones the visit already has. */
  protected readonly plannedFloors = computed(() => {
    const names: string[] = [];
    for (let b = this.basements(); b >= 1; b--) names.push(`Basement ${b}`);
    if (this.withGround()) names.push('Ground floor');
    for (let f = 1; f <= this.upperFloors(); f++) names.push(`${f}${ordinal(f)} floor`);
    if (this.withRoof()) names.push('Terrace / Roof');
    const have = new Set(this.areas().map((a) => a.name.toLowerCase()));
    return names.filter((x) => !have.has(x.toLowerCase()));
  });
  /** Places other than numbered floors stay as one-tap chips. */
  protected readonly specialFloors = computed(() =>
    this.unusedFloors().filter((f) => !/^(basement \d+|ground floor|\d+(st|nd|rd|th) floor|terrace \/ roof)$/i.test(f)),
  );
  protected step(sig: { update: (fn: (n: number) => number) => void }, by: number, max = 99): void {
    sig.update((n) => Math.max(0, Math.min(max, n + by)));
  }
  /** Adds the planned floors one after another, so they keep their order. */
  protected buildFloors(): void {
    const v = this.visit();
    const names = this.plannedFloors();
    if (!v || !names.length || this.building()) return;
    this.building.set(true);
    const addAt = (i: number): void => {
      if (i >= names.length) {
        this.building.set(false);
        this.addingFloor.set(false);
        this.basements.set(0);
        this.upperFloors.set(0);
        const first = this.areas()[0];
        if (first) this.floorId.set(first.id);
        return;
      }
      this.run(
        this.service.addArea(v.id, names[i]),
        (fresh) => {
          this.visit.update((x) => (x ? { ...x, areas: fresh.areas } : fresh));
          addAt(i + 1);
        },
        () => this.building.set(false),
      );
    };
    addAt(0);
  }

  // ===== Compact item cards =====
  protected readonly openRow = signal<string | null>(null);
  protected rowOpen(id: string): boolean {
    return !this.editable() || this.openRow() === id;
  }
  protected rowSummary(parts: (string | number | null | undefined)[]): string {
    return parts.filter((x) => x !== null && x !== undefined && x !== '').join(' · ');
  }
  protected toggleRow(id: string): void {
    this.openRow.update((x) => (x === id ? null : id));
  }
  protected readonly renaming = signal<string | null>(null);
  /** One camera open at a time: the phone shows one camera's form, not twenty. */
  protected readonly openCam = signal<string | null>(null);
  protected readonly viewer = signal<SiteVisitMedia | null>(null);
  /** The photo open in "Adjust photo". */
  protected readonly framing = signal<SiteVisitMedia | null>(null);
  protected readonly confirmDelete = signal(false);

  protected readonly editable = computed(() => this.visit()?.canEdit === true);
  protected readonly areas = computed(() => [...(this.visit()?.areas ?? [])].sort((a, b) => a.sortOrder - b.sortOrder));
  protected readonly items = computed(() => [...(this.visit()?.items ?? [])].sort((a, b) => a.sortOrder - b.sortOrder));
  protected readonly cameras = computed(() => this.items().filter((i) => i.section === 'Camera'));
  protected readonly equipment = computed(() => this.items().filter((i) => i.section === 'Equipment'));
  protected readonly stock = computed(() => this.items().filter((i) => i.section === 'Stock'));
  protected readonly materials = computed(() => this.items().filter((i) => i.section === 'Material'));
  protected readonly manpower = computed(() => this.items().filter((i) => i.section === 'Manpower'));
  /** Photos and voice notes of this report still on the phone. */
  protected readonly waiting = computed(() => { const v = this.visit(); return v ? this.uploads.forVisit(v.id) : []; });

  /** CAM 01, 02… numbered floor by floor, as in the PDF. */
  protected readonly camNo = computed(() => {
    const map: Record<string, number> = {};
    let n = 0;
    for (const a of this.areas()) for (const c of this.cameras()) if (c.areaId === a.id) map[c.id] = ++n;
    return map;
  });
  protected readonly floor = computed(() => this.areas().find((a) => a.id === this.floorId()) ?? this.areas()[0] ?? null);
  protected readonly floorCameras = computed(() => this.cameras().filter((c) => c.areaId === this.floor()?.id));
  protected readonly unusedFloors = computed(() => {
    const have = new Set(this.areas().map((a) => a.name.toLowerCase()));
    return FLOOR_SUGGESTIONS.filter((f) => !have.has(f.toLowerCase()));
  });
  /** Quick-add chips not yet in the section, so a tap never adds the same row twice. */
  protected chips<T extends string | { name: string }>(section: SiteVisitSection, all: readonly T[]): T[] {
    const left = this.unused(section, all);
    return this.moreChips()[section] ? left : left.slice(0, 8);
  }

  protected chipsLeft(section: SiteVisitSection, all: readonly (string | { name: string })[]): number {
    return this.unused(section, all).length;
  }

  private unused<T extends string | { name: string }>(section: SiteVisitSection, all: readonly T[]): T[] {
    const have = new Set(this.items().filter((i) => i.section === section).map((i) => (i.name ?? '').toLowerCase()));
    return all.filter((c) => !have.has((typeof c === 'string' ? c : c.name).toLowerCase()));
  }

  /** Location chips for one camera: six, or all of them after "More". */
  protected locations(c: SiteVisitItem): string[] {
    const left = LOCATION_CHIPS.filter((l) => l.toLowerCase() !== (c.name ?? '').toLowerCase());
    return this.moreChips()['location'] ? left : left.slice(0, 6);
  }

  protected readonly totals = computed(() => {
    const c = this.cameras();
    return { total: c.length, working: c.filter((x) => x.condition === 'Good' || x.condition === 'Fair').length, faulty: c.filter((x) => x.condition === 'Faulty').length };
  });

  /** A new installation: proposed camera locations only — no condition, no installed items or stock. */
  protected readonly isNew = computed(() => this.visit()?.kind === 'New');

  /** Back to the list on this report's own tab. */
  protected readonly listQuery = computed(() => (this.isNew() ? { tab: 'new' } : {}));

  /** A step by its section id (its number moves when a new site leaves steps out). */
  protected stepOf(id: string): Step {
    return this.steps().find((s) => s.id === id) ?? { id, no: 0, label: '', done: false };
  }

  protected readonly steps = computed<Step[]>(() => {
    const v = this.visit();
    if (!v) return [];
    const cams = this.cameras();
    const all: Step[] = [
      { id: 'sv-customer', no: 1, label: 'Customer', done: !!(v.customerName && v.siteAddress && (v.contactPerson || v.phone)) },
      { id: 'sv-cameras', no: 2, label: 'Cameras', done: cams.length > 0 && cams.every((c) => this.cameraDone(c)) },
      { id: 'sv-installed', no: 3, label: 'Installed items', done: this.equipment().length > 0 && this.equipment().every((e) => !!e.condition) },
      { id: 'sv-stock', no: 4, label: 'Stock on site', done: this.stock().length > 0 && this.stock().every((s) => !!s.name && s.quantity != null), optional: true },
      { id: 'sv-materials', no: 5, label: 'Materials needed', done: this.materials().some((m) => m.quantity != null && m.quantity > 0) },
      { id: 'sv-manpower', no: 6, label: 'Manpower', done: this.manpower().some((m) => (m.quantity ?? 0) > 0 && (m.days ?? 0) > 0) },
      { id: 'sv-sign', no: 7, label: 'Notes & sign', done: !!v.engineerSignature && !!v.engineerName },
    ];
    if (v.kind !== 'New') return all;
    return all.filter((s) => s.id !== 'sv-installed' && s.id !== 'sv-stock')
      .map((s, i) => ({ ...s, no: i + 1, label: s.id === 'sv-cameras' ? 'Camera locations' : s.label }));
  });
  protected readonly doneCount = computed(() => this.steps().filter((s) => s.done).length);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.uploads.done$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((d) => this.uploaded(d));
    this.service.get(id).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (v) => {
        this.visit.set(v);
        this.floorId.set(this.areas()[0]?.id ?? null);
        // Back on a report: the first camera still to finish on the first floor is open, ready to carry on.
        const next = v.canEdit ? this.floorCameras().find((c) => !this.cameraDone(c)) : undefined;
        this.openCam.set(next?.id ?? null);
        for (const d of this.early.splice(0)) this.uploaded(d);
        this.watchText();
      },
      error: (e: unknown) => this.loadError.set(getApiErrorMessage(e, 'Could not open this site visit.')),
    });
    // Anything left on the phone from last time goes now.
    this.uploads.kick();
    const online = () => this.retryUnsaved();
    window.addEventListener('online', online);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('online', online);
      if (this.poll) clearTimeout(this.poll);
      if (this.retryTimer) clearTimeout(this.retryTimer);
    });
  }

  // ===== Photos and voice notes the queue has delivered =====

  private uploaded(d: UploadDone): void {
    const v = this.visit();
    if (!v) { this.early.push(d); return; }
    if (d.visitId !== v.id) return;
    const m = d.media;
    this.mutateItem(d.itemId, (i) => m.kind === 'Voice'
      ? (i.voices.some((x) => x.id === m.id) ? i : { ...i, voices: [...i.voices, m] })
      : (i.photos.some((x) => x.id === m.id) ? i : { ...i, photos: [...i.photos, m] }));
    this.say(m.kind === 'Voice' ? 'Voice note saved' : 'Photo saved');
    if (m.kind === 'Voice') this.watchText();
  }

  protected queued(item: SiteVisitItem, kind: 'Photo' | 'Voice'): PendingUpload[] {
    const v = this.visit();
    return v ? this.uploads.of(v.id, item.id, kind) : [];
  }

  protected dropQueued(u: PendingUpload): void {
    if (!confirm(u.kind === 'Photo' ? 'Remove this photo? It has not been sent yet.' : 'Remove this voice note? It has not been sent yet.')) return;
    this.uploads.discard(u.key);
  }

  // ===== Voice notes being written out on the server =====

  private readonly writing = computed(() => this.items().some((i) => i.voices.some((m) => m.transcriptStatus === 'Pending')));

  /** Checks back until every voice note has its text, then stops. Only the voice notes are refreshed. */
  private watchText(): void {
    if (this.poll || !this.writing()) return;
    this.poll = setTimeout(() => {
      this.poll = null;
      const v = this.visit();
      if (!v) return;
      this.service.get(v.id).subscribe({
        next: (fresh) => {
          const voices = new Map(fresh.items.map((i) => [i.id, i.voices]));
          this.visit.update((x) => x ? { ...x, items: x.items.map((i) => voices.has(i.id) ? { ...i, voices: voices.get(i.id)! } : i) } : x);
          this.watchText();
        },
        error: () => this.watchText(),
      });
    }, 3000);
  }

  protected rewrite(item: SiteVisitItem, media: SiteVisitMedia): void {
    if (media.transcript && !confirm('Write the text again from the recording? What is written now will be replaced.')) return;
    this.run(this.service.transcribe(media.id), (m) => {
      this.mutateItem(item.id, (i) => ({ ...i, voices: i.voices.map((x) => (x.id === m.id ? m : x)) }));
      this.watchText();
    });
  }

  // ===== Ticks =====

  protected cameraDone(c: SiteVisitItem): boolean {
    return c.photos.length > 0 && !!c.kind && (this.isNew() || !!c.condition);
  }

  protected floorCount(areaId: string): { total: number; done: number } {
    const list = this.cameras().filter((c) => c.areaId === areaId);
    return { total: list.length, done: list.filter((c) => this.cameraDone(c)).length };
  }

  protected jump(id: string): void {
    if (this.wizard()) {
      const i = this.steps().findIndex((x) => x.id === id);
      if (i >= 0) this.goStep(i);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ===== Header (customer, notes, sign-off names) =====

  protected setHeader(field: HeaderField, value: string): void {
    const v = this.visit();
    if (!v || (v[field] ?? '') === value) return;
    this.saveHeader({ ...v, [field]: value || null });
  }

  protected useLocation(): void {
    if (!navigator.geolocation) { this.say('This phone cannot share its location.', true); return; }
    this.say('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const v = this.visit();
        if (!v) return;
        const lat = +p.coords.latitude.toFixed(6), lng = +p.coords.longitude.toFixed(6);
        this.saveHeader({ ...v, latitude: lat, longitude: lng, mapPin: `https://maps.google.com/?q=${lat},${lng}` });
      },
      () => this.say('Location was not allowed. Paste the map pin instead.', true),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  protected mapLink(v: SiteVisit): string | null {
    if (v.latitude != null && v.longitude != null) return `https://maps.google.com/?q=${v.latitude},${v.longitude}`;
    return v.mapPin?.startsWith('http') ? v.mapPin : null;
  }

  /** The report's Note as its points, one per line; a typed "*", "-" or "•" in front is dropped. */
  protected readonly notePoints = computed(() =>
    (this.visit()?.reportNote ?? '').split('\n').map((l) => l.trim().replace(/^[*\-•]+\s*/, '').trim()).filter((l) => l.length > 0));

  /** Saves the points. None left is kept as empty, so the Note leaves the report. */
  private setPoints(points: string[]): void {
    const v = this.visit();
    const note = points.map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter((p) => p.length > 0).join('\n');
    if (v && v.reportNote !== note) this.saveHeader({ ...v, reportNote: note });
  }

  protected editPoint(i: number, text: string): void {
    this.setPoints(this.notePoints().map((p, k) => (k === i ? text : p)));
  }

  protected removePoint(i: number): void {
    this.setPoints(this.notePoints().filter((_, k) => k !== i));
  }

  /** Dragging a point moves it in the saved Note, so the PDF prints the points in the new order. */
  protected onPointDrop(event: CdkDragDrop<string[]>): void {
    if (!this.editable() || event.previousIndex === event.currentIndex) return;
    const points = [...this.notePoints()];
    moveItemInArray(points, event.previousIndex, event.currentIndex);
    this.setPoints(points);
  }

  protected addPoint(input: HTMLInputElement): void {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    this.setPoints([...this.notePoints(), text]);
  }

  protected setNotes(notes: SiteVisitNote[]): void {
    const v = this.visit();
    if (v) this.saveHeader({ ...v, notes });
  }

  protected addNote(input: HTMLInputElement): void {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    this.setNotes([...(this.visit()?.notes ?? []), { text, done: false }]);
  }

  protected toggleNote(i: number): void {
    this.setNotes((this.visit()?.notes ?? []).map((n, k) => (k === i ? { ...n, done: !n.done } : n)));
  }

  protected editNote(i: number, text: string): void {
    const notes = this.visit()?.notes ?? [];
    if (notes[i]?.text === text.trim()) return;
    this.setNotes(text.trim() ? notes.map((n, k) => (k === i ? { ...n, text: text.trim() } : n)) : notes.filter((_, k) => k !== i));
  }

  protected removeNote(i: number): void {
    this.setNotes((this.visit()?.notes ?? []).filter((_, k) => k !== i));
  }

  private saveHeader(v: SiteVisit): void {
    this.visit.set(v);
    this.rev['header'] = (this.rev['header'] ?? 0) + 1;
    this.sendHeader();
  }

  /** Sends the customer part as it is now. Without signal it stays on screen and goes again later. */
  private sendHeader(): void {
    const v = this.visit();
    if (!v) return;
    const body: SiteVisitHeader = {
      visitDate: v.visitDate, customerName: v.customerName, contactPerson: v.contactPerson, phone: v.phone, email: v.email,
      siteAddress: v.siteAddress, buildingFloor: v.buildingFloor, mapPin: v.mapPin, latitude: v.latitude, longitude: v.longitude,
      notes: v.notes, engineerName: v.engineerName, customerRepName: v.customerRepName, reportNote: v.reportNote,
    };
    const sent = this.rev['header'] ?? 0;
    this.run(this.service.update(v.id, body), (fresh) => {
      if ((this.rev['header'] ?? 0) !== sent) return; // something newer was typed meanwhile and is on its way
      this.saved('header');
      this.visit.update((x) => (x ? { ...fresh, items: x.items } : fresh));
    }, undefined, 'header');
  }

  // ===== Floors =====

  protected addFloor(name: string): void {
    const v = this.visit();
    const clean = name.trim();
    if (!v || !clean) return;
    this.run(this.service.addArea(v.id, clean), (fresh) => {
      const before = new Set(v.areas.map((a) => a.id));
      this.visit.update((x) => (x ? { ...x, areas: fresh.areas } : fresh));
      const added = fresh.areas.find((a) => !before.has(a.id));
      if (added) this.floorId.set(added.id);
      this.addingFloor.set(false);
      this.customFloor.set('');
    });
  }

  protected renameFloor(areaId: string, name: string): void {
    const v = this.visit();
    this.renaming.set(null);
    const area = v?.areas.find((a) => a.id === areaId);
    if (!v || !area || !name.trim() || name.trim() === area.name) return;
    this.run(this.service.renameArea(v.id, areaId, name.trim()), (fresh) => this.visit.update((x) => (x ? { ...x, areas: fresh.areas } : fresh)));
  }

  protected removeFloor(areaId: string): void {
    const v = this.visit();
    const area = v?.areas.find((a) => a.id === areaId);
    if (!v || !area) return;
    const n = this.floorCount(areaId).total;
    if (n && !confirm(`Remove “${area.name}” and its ${n} camera${n === 1 ? '' : 's'} with their photos and voice notes?`)) return;
    const gone = new Set(v.items.filter((i) => i.areaId === areaId).map((i) => i.id));
    this.run(this.service.removeArea(v.id, areaId), (fresh) => {
      this.visit.update((x) => (x ? { ...x, areas: fresh.areas, items: x.items.filter((i) => !gone.has(i.id)) } : fresh));
      this.uploads.discardWhere((u) => gone.has(u.itemId));
      this.floorId.set(fresh.areas[0]?.id ?? null);
    });
  }

  // ===== Items (cameras and every table row) =====

  protected addCamera(): void {
    const v = this.visit();
    const area = this.floor();
    if (!v || !area) return;
    // A new camera starts with the location of the camera before it (this floor first, then the last one anywhere),
    // so "Location A" carries on camera after camera until someone writes a new one.
    const named = (list: SiteVisitItem[]) => [...list].reverse().find((c) => c.name?.trim())?.name?.trim() ?? null;
    const name = named(this.floorCameras()) ?? named(this.cameras());
    this.run(this.service.addItem(v.id, { section: 'Camera', areaId: area.id, name }), (item) => {
      this.putItem(item);
      this.openCam.set(item.id);
      setTimeout(() => document.getElementById(`cam-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    });
  }

  /** Closes this camera and starts the next one on the same floor — quick for a floor of 15–20 cameras. */
  protected nextCamera(c: SiteVisitItem): void {
    this.setOpen(c, false);
    this.addCamera();
  }

  protected addRow(section: SiteVisitSection, name: string | null = null, kind: string | null = null): void {
    const v = this.visit();
    if (!v) return;
    this.run(this.service.addItem(v.id, { section, name, kind }), (item) => {
      this.putItem(item);
      this.openRow.set(item.id); // a new row opens so it can be filled in straight away
    });
  }

  /** Change one field and save the row. Text fields call this on blur, chips on tap. */
  protected patch(item: SiteVisitItem, change: SiteVisitItemSave): void {
    const merged = { ...item, ...change } as SiteVisitItem;
    const same = Object.keys(change).every((k) => (item as unknown as Record<string, unknown>)[k] === (merged as unknown as Record<string, unknown>)[k]);
    if (same) return;
    const before = Object.fromEntries(Object.keys(change).map((k) => [k, (item as unknown as Record<string, unknown>)[k]]));
    this.putItem(merged);
    this.rev[item.id] = (this.rev[item.id] ?? 0) + 1;
    // Refused by the server: put back only the fields of this change.
    this.sendItem(item.id, () => this.mutateItem(item.id, (i) => ({ ...i, ...before }) as SiteVisitItem));
  }

  /** Sends one row as it is now (so a retry later sends the latest of every field). */
  private sendItem(itemId: string, undo?: () => void): void {
    const v = this.visit();
    const row = v?.items.find((i) => i.id === itemId);
    if (!v || !row) return;
    const body: SiteVisitItemSave = {
      areaId: row.areaId, name: row.name, kind: row.kind, condition: row.condition, brandModel: row.brandModel,
      spec: row.spec, quantity: row.quantity, days: row.days, storedAt: row.storedAt, remarks: row.remarks, notes: row.notes,
    };
    const sent = this.rev[itemId] ?? 0;
    this.run(this.service.saveItem(v.id, itemId, body), (fresh) => {
      if ((this.rev[itemId] ?? 0) !== sent) return; // a newer edit of this row is on its way
      this.saved(itemId);
      // The server's copy of the fields; photos and voice notes as this screen has them (it adds and removes those itself).
      this.mutateItem(itemId, (i) => ({ ...fresh, photos: i.photos, voices: i.voices }));
    }, undo, itemId);
  }

  protected text(item: SiteVisitItem, field: 'name' | 'kind' | 'brandModel' | 'spec' | 'storedAt' | 'remarks' | 'notes', value: string): void {
    this.patch(item, { [field]: value.trim() || null });
  }

  protected num(item: SiteVisitItem, field: 'quantity' | 'days', value: string): void {
    const n = value.trim() === '' ? null : Number(value);
    if (n !== null && (!Number.isFinite(n) || n < 0)) { this.say('Write a number.', true); return; }
    this.patch(item, { [field]: n });
  }

  /** The camera whose "Other" type box is open before anything is written in it. */
  protected readonly otherKind = signal<string | null>(null);

  /** A type written in by hand (not one of the buttons). */
  protected isOtherKind(c: SiteVisitItem): boolean {
    return !!c.kind && !(this.kinds as readonly string[]).includes(c.kind);
  }

  protected pickOther(c: SiteVisitItem): void {
    if (this.isOtherKind(c)) { this.patch(c, { kind: null }); this.otherKind.set(null); return; }
    if ((this.kinds as readonly string[]).includes(c.kind ?? '')) this.patch(c, { kind: null });
    this.otherKind.set(this.otherKind() === c.id ? null : c.id);
  }

  protected toggle(item: SiteVisitItem, field: 'kind' | 'condition', value: string): void {
    this.patch(item, { [field]: item[field] === value ? null : value });
  }

  /**
   * A row of a sheet (Installed items) dragged by its number, like the quotation's lines: the new order shows at
   * once and is saved in one call; if the save fails the old order comes back.
   */
  protected onRowDrop(rows: SiteVisitItem[], event: CdkDragDrop<SiteVisitItem[]>): void {
    const v = this.visit();
    if (!v || !this.editable() || event.previousIndex === event.currentIndex) return;
    const moved = [...rows];
    moveItemInArray(moved, event.previousIndex, event.currentIndex);
    const order = new Map(moved.map((r, i) => [r.id, (i + 1) * 10]));
    const before = v.items;
    this.visit.update((x) => (x ? { ...x, items: x.items.map((i) => (order.has(i.id) ? { ...i, sortOrder: order.get(i.id)! } : i)) } : x));
    this.run(this.service.reorderItems(v.id, moved.map((r) => r.id)), () => undefined,
      () => this.visit.update((x) => (x ? { ...x, items: before } : x)));
  }

  protected removeItem(item: SiteVisitItem, what: string): void {
    const v = this.visit();
    const media = item.photos.length + item.voices.length;
    if (!v || !confirm(`Remove this ${what}${media ? ` and its ${media} photo/voice file${media === 1 ? '' : 's'}` : ''}?`)) return;
    this.run(this.service.removeItem(v.id, item.id), () => {
      this.visit.update((x) => (x ? { ...x, items: x.items.filter((i) => i.id !== item.id) } : x));
      this.uploads.discardWhere((u) => u.itemId === item.id);
      this.saved(item.id);
      if (this.openCam() === item.id) this.openCam.set(null);
    });
  }

  protected isOpen(item: SiteVisitItem): boolean {
    return this.openCam() === item.id;
  }

  protected setOpen(item: SiteVisitItem, value: boolean): void {
    if (!value) {
      if (this.openCam() === item.id) this.openCam.set(null);
      return;
    }
    const switching = this.openCam() !== null && this.openCam() !== item.id;
    this.openCam.set(item.id);
    // The card above closed and the page moved: bring the one just opened to the top.
    if (switching) setTimeout(() => document.getElementById(`cam-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  }

  private putItem(item: SiteVisitItem): void {
    this.visit.update((v) => {
      if (!v) return v;
      const has = v.items.some((i) => i.id === item.id);
      return { ...v, items: has ? v.items.map((i) => (i.id === item.id ? item : i)) : [...v.items, item] };
    });
  }

  // ===== Photos, voice, signatures =====

  /** Photos go straight into the queue, so the camera can be used again at once, signal or not. */
  protected async addPhotos(item: SiteVisitItem, input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    const v = this.visit();
    if (!v || !files.length) return;
    this.setBusy(item.id, true);
    let unreadable = 0;
    try {
      for (const file of files) {
        const blob = await compressPhoto(file);
        if (!blob) { unreadable++; continue; }
        await this.uploads.add({
          visitId: v.id, itemId: item.id, kind: 'Photo', blob, fileName: file.name.replace(/\.\w+$/, '') + '.jpg', seconds: null,
        });
      }
    } finally {
      this.setBusy(item.id, false);
    }
    if (unreadable) {
      this.say(`${unreadable === 1 ? 'This photo' : `${unreadable} photos`} could not be read (HEIC). Use “Take photo”, or set the phone camera to JPG / Most compatible.`, true);
    }
  }

  protected saveTranscript(item: SiteVisitItem, media: SiteVisitMedia, text: string): void {
    if ((media.transcript ?? '') === text.trim()) return;
    this.run(this.service.saveTranscript(media.id, text.trim()), (m) =>
      this.mutateItem(item.id, (i) => ({ ...i, voices: i.voices.map((x) => (x.id === m.id ? m : x)) })));
  }

  /** Copies what was said into the camera's notes, for the PDF. */
  protected useAsNotes(item: SiteVisitItem, media: SiteVisitMedia): void {
    const said = media.transcript?.trim();
    if (!said) return;
    const notes = item.notes?.includes(said) ? item.notes : [item.notes, said].filter(Boolean).join('\n');
    this.patch(item, { notes });
  }

  protected removeMedia(item: SiteVisitItem, media: SiteVisitMedia): void {
    if (!confirm(media.kind === 'Photo' ? 'Delete this photo?' : 'Delete this voice note?')) return;
    this.viewer.set(null);
    this.run(this.service.removeMedia(media.id), () =>
      this.mutateItem(item.id, (i) => ({ ...i, photos: i.photos.filter((x) => x.id !== media.id), voices: i.voices.filter((x) => x.id !== media.id) })));
  }

  protected saveSignature(role: 'Engineer' | 'Customer', blob: Blob): void {
    const v = this.visit();
    if (!v) return;
    this.setBusy(`sig-${role}`, true);
    this.run(this.service.upload(v.id, blob, `signature-${role.toLowerCase()}.png`, 'Signature', { role }), (m) => {
      this.service.seed(m.id, blob);
      this.visit.update((x) => (x ? { ...x, [role === 'Engineer' ? 'engineerSignature' : 'customerSignature']: m } : x));
      this.setBusy(`sig-${role}`, false);
    }, () => this.setBusy(`sig-${role}`, false));
  }

  protected removeSignature(media: SiteVisitMedia): void {
    if (!confirm('Remove this signature?')) return;
    this.run(this.service.removeMedia(media.id), () => this.visit.update((x) => x ? {
      ...x,
      engineerSignature: x.engineerSignature?.id === media.id ? null : x.engineerSignature,
      customerSignature: x.customerSignature?.id === media.id ? null : x.customerSignature,
    } : x));
  }

  /** A photo's new square from "Adjust photo": the screen shows it at once; the PDF already uses it. */
  protected frameSaved(m: SiteVisitMedia): void {
    this.framing.set(null);
    if (m.itemId) this.mutateItem(m.itemId, (i) => ({ ...i, photos: i.photos.map((x) => (x.id === m.id ? m : x)) }));
    this.say('Photo adjusted');
  }

  private mutateItem(id: string, fn: (i: SiteVisitItem) => SiteVisitItem): void {
    this.visit.update((v) => (v ? { ...v, items: v.items.map((i) => (i.id === id ? fn(i) : i)) } : v));
  }

  // ===== Submit / office actions =====

  /** Saves the field being typed in (it saves when left) and confirms once nothing is still on its way. */
  protected saveNow(): void {
    (document.activeElement as HTMLElement | null)?.blur();
    const check = (tries: number) => setTimeout(() => {
      if (this.pending() > 0 && tries > 0) { check(tries - 1); return; }
      this.say(this.pending() > 0 ? 'Still saving — check your signal.' : 'All changes saved', this.pending() > 0);
    }, 250);
    check(40);
  }

  protected submit(): void {
    const v = this.visit();
    if (!v) return;
    const files = this.waiting();
    if (files.length || this.unsavedCount()) {
      const refused = files.filter((u) => u.state === 'failed').length;
      this.say(refused
        ? `${refused} photo/voice file${refused === 1 ? '' : 's'} could not be sent — tap Retry or remove ${refused === 1 ? 'it' : 'them'} first.`
        : `Wait until everything is sent (${files.length + this.unsavedCount()} left) — it goes by itself when there is signal.`, true);
      this.retryUnsaved();
      this.uploads.kick();
      return;
    }
    const left = this.steps().filter((s) => !s.done && !s.optional).map((s) => s.label);
    const ask = left.length
      ? `Not ticked yet: ${left.join(', ')}.\n\nSend the report to the office anyway? You cannot change it after.`
      : 'Send this report to the office? You cannot change it after.';
    if (!confirm(ask)) return;
    this.run(this.service.submit(v.id), (fresh) => { this.visit.set(fresh); this.say('Sent to the office.'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  protected reopen(): void {
    const v = this.visit();
    if (!v || !confirm('Send this report back to the technician so they can change it?')) return;
    this.run(this.service.reopen(v.id), (fresh) => { this.visit.set(fresh); this.say('Sent back — the technician can edit it again.'); });
  }

  /** Downloads the full report (for staff), or with `client` the clean copy to print for the client. */
  protected pdf(client = false): void {
    const v = this.visit();
    if (!v) return;
    const key = client ? 'pdf-client' : 'pdf';
    this.setBusy(key, true);
    this.service.pdf(v.id, client).pipe(finalize(() => this.setBusy(key, false))).subscribe({
      next: (b) => downloadBlob(b, `Site-Visit-Report-${v.number}${client ? '-Client' : ''}.pdf`),
      error: (e: unknown) => this.say(getApiErrorMessage(e, 'Could not make the PDF.'), true),
    });
  }

  /** Opens the PDF in a new tab to look at before downloading. The tab is opened at the tap so pop-up blockers allow it. */
  protected previewPdf(): void {
    const v = this.visit();
    if (!v) return;
    const tab = window.open('', '_blank');
    this.setBusy('preview', true);
    this.service.pdf(v.id).pipe(finalize(() => this.setBusy('preview', false))).subscribe({
      next: (b) => {
        const url = URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
        if (tab) tab.location.href = url;
        else window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 120_000);
      },
      error: (e: unknown) => {
        tab?.close();
        this.say(getApiErrorMessage(e, 'Could not make the PDF.'), true);
      },
    });
  }

  protected remove(): void {
    const v = this.visit();
    if (!v) return;
    this.run(this.service.remove(v.id), () => {
      this.uploads.discardWhere((u) => u.visitId === v.id);
      void this.router.navigate([this.listUrl], { queryParams: this.listQuery() });
    });
  }

  // ===== Changes waiting for signal =====

  private saved(key: string): void {
    if (!this.unsaved()[key]) return;
    this.unsaved.update((u) => { const next = { ...u }; delete next[key]; return next; });
  }

  /** Sends every row that is still waiting, as it is now. */
  protected retryUnsaved(): void {
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    for (const key of Object.keys(this.unsaved())) {
      if (key === 'header') this.sendHeader();
      else this.sendItem(key);
    }
  }

  // ===== Plumbing =====

  /** `retryKey`: which row to send again later if the phone has no signal now (its change stays on screen). */
  private run<T>(req: Observable<T>, ok: (value: T) => void, failed?: () => void, retryKey?: string): void {
    this.pending.update((n) => n + 1);
    req.pipe(finalize(() => this.pending.update((n) => n - 1))).subscribe({
      next: (value) => { ok(value); this.say('Saved'); },
      error: (e: unknown) => {
        const status = e instanceof HttpErrorResponse ? e.status : -1;
        const noSignal = status === 0 || status === 408 || status === 429 || status >= 500;
        if (noSignal && retryKey) {
          this.unsaved.update((u) => ({ ...u, [retryKey]: true }));
          this.say('No signal — kept on screen, it saves by itself when the signal is back.', true);
          if (!this.retryTimer) this.retryTimer = setTimeout(() => { this.retryTimer = null; this.retryUnsaved(); }, 15000);
          return;
        }
        failed?.();
        this.say(status === 0 ? 'No signal — not saved. Try again when the phone has signal.' : getApiErrorMessage(e, 'Not saved — try again.'), true);
      },
    });
  }

  private setBusy(key: string, on: boolean): void {
    this.busy.update((b) => ({ ...b, [key]: on }));
  }

  protected say(text: string, bad = false): void {
    this.toast.set({ text, bad });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), bad ? 5000 : 1400);
  }

  protected seconds(s: number | null): string {
    const t = Math.round(s ?? 0);
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
}

function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return 'th';
  return ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
}
