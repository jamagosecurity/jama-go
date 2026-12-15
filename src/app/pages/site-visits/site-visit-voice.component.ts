import { ChangeDetectionStrategy, Component, OnDestroy, input, output, signal } from '@angular/core';

export interface VoiceNote { blob: Blob; fileName: string; seconds: number; transcript: string; }

// The Web Speech API is not in the DOM typings everywhere; only what is used here.
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
}

/**
 * Hold-free voice note: tap to record, tap to stop. The recording is always kept; while it runs the phone's own
 * speech recognition (Chrome on Android, Safari on iPhone) writes down what is said, in English or Arabic.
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
          <p>{{ heard() || (canTranscribe ? 'Speak now — words appear here…' : 'Recording voice (no live text on this phone)') }}</p>
        </div>
      </div>
    } @else {
      <div class="vr">
        <button type="button" class="vr-mic" (click)="start()" [disabled]="busy()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          {{ busy() ? 'Saving…' : 'Voice note' }}
        </button>
        @if (canTranscribe) {
          <div class="vr-lang" role="group" aria-label="Speech language">
            <button type="button" [class.on]="lang() === 'en-US'" (click)="lang.set('en-US')">EN</button>
            <button type="button" [class.on]="lang() === 'ar-QA'" (click)="lang.set('ar-QA')">عربي</button>
          </div>
        }
      </div>
    }
    @if (error()) { <p class="vr-err">{{ error() }}</p> }
  `,
  styles: [`
    :host { display: block; }
    .vr { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .vr-mic { display: inline-flex; align-items: center; gap: 7px; min-height: 42px; padding: 0 16px; border: 1.5px solid #325aa0;
      border-radius: 999px; background: #fff; color: #1a3263; font: 800 .86rem Inter, sans-serif; cursor: pointer; }
    .vr-mic svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
    .vr-mic:disabled { opacity: .6; }
    .vr-lang { display: inline-flex; border: 1px solid #d5dced; border-radius: 999px; overflow: hidden; }
    .vr-lang button { min-height: 34px; padding: 0 12px; border: 0; background: #fff; color: #5b6b82; font: 700 .78rem Inter, sans-serif; cursor: pointer; }
    .vr-lang button.on { background: #1a3263; color: #fff; }
    .vr--live { align-items: flex-start; padding: 10px 12px; border-radius: 16px; background: #fff4e6; border: 1.5px solid #f39a2b; }
    .vr-stop { flex: none; width: 46px; height: 46px; border: 0; border-radius: 50%; background: #d33a3a; display: grid; place-items: center; cursor: pointer;
      box-shadow: 0 0 0 6px rgba(211, 58, 58, .18); animation: vr-pulse 1.4s ease-in-out infinite; }
    .vr-stop span { width: 16px; height: 16px; border-radius: 3px; background: #fff; }
    .vr-live { min-width: 0; flex: 1; }
    .vr-live strong { display: flex; align-items: center; gap: 6px; color: #b4231f; font: 800 .82rem Inter, sans-serif; }
    .vr-live strong i { width: 8px; height: 8px; border-radius: 50%; background: #d33a3a; }
    .vr-live p { margin: 4px 0 0; color: #3b2a12; font-size: .92rem; line-height: 1.4; }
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
  protected readonly heard = signal('');
  protected readonly error = signal('');
  protected readonly lang = signal<'en-US' | 'ar-QA'>('en-US');
  protected readonly canTranscribe = !!this.recognitionCtor();

  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private recognition: Recognition | null = null;
  private chunks: Blob[] = [];
  private finalText = '';
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  async start(): Promise<void> {
    this.error.set('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      this.error.set('This browser cannot record. Use Chrome or Safari on the phone.');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      this.error.set('Allow the microphone for this site, then try again.');
      return;
    }
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
      .find((t) => MediaRecorder.isTypeSupported?.(t));
    this.recorder = new MediaRecorder(this.stream, type ? { mimeType: type } : undefined);
    this.chunks = [];
    this.finalText = '';
    this.heard.set('');
    this.recorder.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
    this.recorder.onstop = () => this.finish();
    this.recorder.start(1000);
    this.startedAt = Date.now();
    this.clock.set('0:00');
    this.timer = setInterval(() => {
      const s = Math.floor((Date.now() - this.startedAt) / 1000);
      this.clock.set(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
      if (s >= 300) this.stop(); // five minutes is plenty for one camera
    }, 500);
    this.recording.set(true);
    this.listen();
  }

  stop(): void {
    this.recognition?.stop();
    if (this.recorder?.state === 'recording') this.recorder.stop();
  }

  ngOnDestroy(): void {
    this.recognition?.stop();
    if (this.recorder?.state === 'recording') { this.recorder.onstop = null; this.recorder.stop(); }
    this.release();
  }

  private listen(): void {
    const Ctor = this.recognitionCtor();
    if (!Ctor) return;
    const r: Recognition = new Ctor();
    r.lang = this.lang();
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) this.finalText = `${this.finalText} ${text}`.trim();
        else interim += text;
      }
      this.heard.set(`${this.finalText} ${interim}`.trim());
    };
    r.onerror = () => undefined; // the audio is still being kept; text is a bonus
    // Some phones end recognition after a pause; restart it while the recording runs.
    r.onend = () => { if (this.recording() && this.recognition === r) { try { r.start(); } catch { /* already running */ } } };
    this.recognition = r;
    try { r.start(); } catch { this.recognition = null; }
  }

  private finish(): void {
    const seconds = (Date.now() - this.startedAt) / 1000;
    const type = this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.chunks, { type });
    const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
    const transcript = (this.heard() || this.finalText).trim();
    this.recognition = null;
    this.release();
    this.recording.set(false);
    if (blob.size < 800 || seconds < 0.8) {
      this.error.set('That was too short — hold on a moment longer.');
      return;
    }
    this.recorded.emit({ blob, fileName: `voice-${Date.now()}.${ext}`, seconds, transcript });
  }

  private release(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  private recognitionCtor(): (new () => Recognition) | null {
    const w = globalThis as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  }
}
