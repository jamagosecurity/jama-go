import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { SiteVisitMedia } from '../../models/site-visit.model';
import { SiteVisitService } from '../../services/site-visit.service';
import { getApiErrorMessage } from '../../utils/api-error.util';

/**
 * A photo or voice note that has not reached the server yet.
 * - `queued`: about to be sent.
 * - `sending`: on its way.
 * - `offline`: no signal; it tries again by itself.
 * - `failed`: the server refused it (for example the report was already sent). Retry or remove by hand.
 */
export interface PendingUpload {
  key: string;
  visitId: string;
  itemId: string;
  kind: 'Photo' | 'Voice';
  blob: Blob;
  fileName: string;
  seconds: number | null;
  createdAt: number;
  /** A local blob: URL, so the photo shows and the recording plays before it is uploaded. */
  url: string;
  state: 'queued' | 'sending' | 'offline' | 'failed';
  error: string | null;
}

export interface UploadDone { visitId: string; itemId: string; media: SiteVisitMedia; }

type Stored = Pick<PendingUpload, 'key' | 'visitId' | 'itemId' | 'kind' | 'blob' | 'fileName' | 'seconds' | 'createdAt'>;

const DB_NAME = 'jamago-site-visit-uploads';
const STORE = 'queue';

/**
 * Every photo and voice note goes through here. It is kept on the phone (IndexedDB) the moment it is taken, so a
 * basement with no signal, a closed camera card or a reloaded page never loses it. Files are sent one at a time;
 * without signal they wait and go by themselves when the phone is back online.
 */
@Injectable({ providedIn: 'root' })
export class SiteVisitUploads {
  private readonly api = inject(SiteVisitService);
  private readonly list = signal<PendingUpload[]>([]);
  /** Fires for each file the server has saved, so an open report can show it. */
  readonly done$ = new Subject<UploadDone>();
  readonly all = this.list.asReadonly();
  /** Still to send, the refused ones included. */
  readonly count = computed(() => this.list().length);
  readonly failed = computed(() => this.list().filter((u) => u.state === 'failed').length);

  private sending = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private tries = 0;
  private dbOpen: Promise<IDBDatabase | null> | null = null;

  constructor() {
    void this.restore();
    window.addEventListener('online', () => this.kick());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.kick(); });
  }

  /** Files of one row of one report, oldest first. Reads a signal, so templates update by themselves. */
  of(visitId: string, itemId: string, kind: 'Photo' | 'Voice'): PendingUpload[] {
    return this.list().filter((u) => u.visitId === visitId && u.itemId === itemId && u.kind === kind);
  }

  forVisit(visitId: string): PendingUpload[] {
    return this.list().filter((u) => u.visitId === visitId);
  }

  async add(file: Omit<Stored, 'key' | 'createdAt'>): Promise<void> {
    const stored: Stored = { ...file, key: newKey(), createdAt: Date.now() };
    this.list.update((l) => [...l, { ...stored, url: URL.createObjectURL(stored.blob), state: 'queued', error: null }]);
    await this.put(stored);
    this.pump();
  }

  /** Try everything waiting again now: the phone came back online, the screen woke up, or a report was opened. */
  kick(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.tries = 0;
    this.list.update((l) => l.map((u) => (u.state === 'offline' ? { ...u, state: 'queued' } : u)));
    this.pump();
  }

  retry(key: string): void {
    this.set(key, { state: 'queued', error: null });
    this.kick();
  }

  discard(key: string): void {
    const u = this.list().find((x) => x.key === key);
    if (!u) return;
    URL.revokeObjectURL(u.url);
    this.list.update((l) => l.filter((x) => x.key !== key));
    void this.drop(key);
  }

  /** A row or a whole report was deleted: its waiting files go too. */
  discardWhere(match: (u: PendingUpload) => boolean): void {
    for (const u of this.list().filter(match)) this.discard(u.key);
  }

  private pump(): void {
    if (this.sending) return;
    const next = this.list().find((u) => u.state === 'queued');
    if (!next) return;
    this.sending = true;
    this.set(next.key, { state: 'sending', error: null });
    this.api.upload(next.visitId, next.blob, next.fileName, next.kind,
      { itemId: next.itemId, duration: next.seconds ?? undefined }).subscribe({
      next: (media) => {
        this.sending = false;
        this.tries = 0;
        this.api.seed(media.id, next.blob);
        this.discard(next.key);
        this.done$.next({ visitId: next.visitId, itemId: next.itemId, media });
        this.pump();
      },
      error: (e: unknown) => {
        this.sending = false;
        const status = e instanceof HttpErrorResponse ? e.status : 0;
        if (status === 401) {
          // Signed out: it waits on the phone and goes after the next sign-in, when a report or the list is opened.
          this.set(next.key, { state: 'offline', error: 'Sign in again — it will send after that.' });
        } else if (status === 0 || status === 408 || status === 429 || status >= 500) {
          this.set(next.key, { state: 'offline', error: 'No signal — saved on this phone, it will send by itself.' });
          this.later();
        } else {
          const message = status === 413 ? 'The file is too big.' : getApiErrorMessage(e, 'The server did not accept this file.');
          this.set(next.key, { state: 'failed', error: message });
          this.pump();
        }
      },
    });
  }

  /** Without signal: try again after 4 s, 8 s, 16 s… up to once a minute. */
  private later(): void {
    if (this.timer) return;
    const wait = Math.min(60000, 4000 * 2 ** this.tries++);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.list.update((l) => l.map((u) => (u.state === 'offline' ? { ...u, state: 'queued' } : u)));
      this.pump();
    }, wait);
  }

  private set(key: string, change: Partial<PendingUpload>): void {
    this.list.update((l) => l.map((u) => (u.key === key ? { ...u, ...change } : u)));
  }

  // ===== Kept on the phone (IndexedDB). If the browser refuses storage, the queue still works in memory. =====

  private db(): Promise<IDBDatabase | null> {
    this.dbOpen ??= new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'key' });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbOpen;
  }

  private async put(item: Stored): Promise<void> {
    const db = await this.db();
    if (!db) return;
    try { await done(db.transaction(STORE, 'readwrite').objectStore(STORE).put(item)); } catch { /* memory only */ }
  }

  private async drop(key: string): Promise<void> {
    const db = await this.db();
    if (!db) return;
    try { await done(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(key)); } catch { /* already gone */ }
  }

  private async restore(): Promise<void> {
    const db = await this.db();
    if (!db) return;
    try {
      const saved = (await done(db.transaction(STORE, 'readonly').objectStore(STORE).getAll())) as Stored[];
      const have = new Set(this.list().map((u) => u.key));
      const back = saved.filter((s) => s?.blob && !have.has(s.key)).sort((a, b) => a.createdAt - b.createdAt)
        .map((s): PendingUpload => ({ ...s, url: URL.createObjectURL(s.blob), state: 'queued', error: null }));
      if (back.length) {
        this.list.update((l) => [...back, ...l]);
        this.pump();
      }
    } catch { /* nothing kept */ }
  }
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function newKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
