import { signal } from '@angular/core';

/**
 * The toast and the row flash a list shows after an editor saves. The editor navigates back with
 * { savedId, savedName, created } in history.state, so the confirmation does not survive a refresh.
 */
export class SaveNotice {
  readonly toast = signal<{ text: string; tone: 'ok' | 'bad' } | null>(null);
  readonly justSavedId = signal<string | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, tone: 'ok' | 'bad' = 'ok'): void {
    clearTimeout(this.timer);
    this.toast.set({ text, tone });
    this.timer = setTimeout(() => this.toast.set(null), 4500);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.toast.set(null);
  }

  /** Flashes the saved row and says what happened. Returns where the row is in `rows` (-1 if nothing was saved). */
  readSaveResult(rows: readonly { id: string }[], createdWord: string): number {
    const state = history.state as { savedId?: string; savedName?: string; created?: boolean } | null;
    if (!state?.savedId || !state.savedName) return -1;
    const savedId = state.savedId;
    this.justSavedId.set(savedId);
    setTimeout(() => this.justSavedId.set(null), 6000);
    this.show(`${state.created ? createdWord : 'Saved'} — ${state.savedName}`);
    return rows.findIndex((r) => r.id === savedId);
  }
}
