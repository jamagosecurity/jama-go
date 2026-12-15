import { ChangeDetectionStrategy, Component, OnDestroy, input, output, signal } from '@angular/core';

export interface VoiceNote { blob: Blob; fileName: string; seconds: number; }

/**
 * Tap to record, tap to stop. The recording is uploaded as it is, and the server writes it out as text
 * (English or Arabic). Phones cannot record and run their own speech recognition at the same time, so the text
 * always comes from the server.
 */
@Component({
  selector: 'app-site-visit-voice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (recording()) {
      <div class="vr vr--live">
        <button type="button" class="vr-stop" (click)="stop()" aria-label="Stop recording">
          <span></span>
        </button>
        <div class="vr-live">
          <strong><i></i> Recording {{ clock() }}</strong>
          <p>Speak in English or Arabic. Tap stop when done — the text is written for you.</p>
        </div>
      </div>
    } @else {
      <button type="button" class="vr-mic" (click)="start()" [disabled]="busy()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        {{ busy() ? 'Saving…' : 'Voice note' }}
      </button>
    }
    @if (error()) { <p class="vr-err">{{ error() }}</p> }
  `,
  styles: [`
    :host { display: block; }
    .vr-mic { display: inline-flex; align-items: center; gap: 7px; min-height: 46px; padding: 0 18px; border: 1.5px solid #325aa0;
      border-radius: 999px; background: #fff; color: #1a3263; font: 800 .9rem Inter, sans-serif; cursor: pointer; }
    .vr-mic svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
    .vr-mic:disabled { opacity: .6; }
    .vr { display: flex; align-items: center; gap: 10px; }
    .vr--live { padding: 10px 12px; border-radius: 16px; background: #fff4e6; border: 1.5px solid #f39a2b; }
    .vr-stop { flex: none; width: 50px; height: 50px; border: 0; border-radius: 50%; background: #d33a3a; display: grid; place-items: center; cursor: pointer;
      box-shadow: 0 0 0 6px rgba(211, 58, 58, .18); animation: vr-pulse 1.4s ease-in-out infinite; }
    .vr-stop span { width: 17px; height: 17px; border-radius: 3px; background: #fff; }
    .vr-live { min-width: 0; flex: 1; }
    .vr-live strong { display: flex; align-items: center; gap: 6px; color: #b4231f; font: 800 .86rem Inter, sans-serif; }
    .vr-live strong i { width: 8px; height: 8px; border-radius: 50%; background: #d33a3a; }
    .vr-live p { margin: 3px 0 0; color: #5a4220; font-size: .84rem; line-height: 1.35; }
    .vr-err { margin: 6px 0 0; color: #b4231f; font-size: .82rem; }
    @keyframes vr-pulse { 50% { box-shadow: 0 0 0 10px rgba(211, 58, 58, .08); } }
    @media (prefers-reduced-motion: reduce) { .vr-stop { animation: none; } }
  `],
})
export class SiteVisitVoiceComponent implements OnDestroy {
  readonly busy = input(false);
  readonly recorded = output<VoiceNote>();

  protected readonly recording = signal(false);
  protected readonly clock = signal('0:00');
  protected readonly error = signal('');

  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  async start(): Promise<void> {
    this.error.set('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      this.error.set('This browser cannot record. Use Chrome or Safari on the phone.');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      this.error.set('Allow the microphone for this site, then try again.');
      return;
    }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
      .find((t) => MediaRecorder.isTypeSupported?.(t));
    // 48 kbps is clear speech and keeps a 20-minute note near 7 MB on site mobile data.
    this.recorder = new MediaRecorder(this.stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
    this.chunks = [];
    this.recorder.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
    this.recorder.onstop = () => this.finish();
    this.recorder.start(1000);
    this.startedAt = Date.now();
    this.clock.set('0:00');
    this.timer = setInterval(() => {
      const s = Math.floor((Date.now() - this.startedAt) / 1000);
      this.clock.set(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
      if (s >= 1200) this.stop(); // twenty minutes per note
    }, 500);
    this.recording.set(true);
  }

  stop(): void {
    if (this.recorder?.state === 'recording') this.recorder.stop();
  }

  ngOnDestroy(): void {
    if (this.recorder?.state === 'recording') { this.recorder.onstop = null; this.recorder.stop(); }
    this.release();
  }

  private finish(): void {
    const seconds = (Date.now() - this.startedAt) / 1000;
    const type = this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.chunks, { type });
    const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
    this.release();
    this.recording.set(false);
    if (blob.size < 800 || seconds < 0.8) {
      this.error.set('That was too short — hold on a moment longer.');
      return;
    }
    this.recorded.emit({ blob, fileName: `voice-${Date.now()}.${ext}`, seconds });
  }

  private release(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
