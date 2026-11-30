import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  PLATFORM_ID,
  WritableSignal,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DestroyRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { Meta } from '@angular/platform-browser';
import { siteImage } from '../../utils/site-image';
import { I18nDirective } from '../../directives/i18n.directive';
import { SIFEDDINE_TEXT_AR } from './sifeddine-landing.ar';

interface ExperienceItem {
  role: string;
  company: string;
  type: string;
  period: string;
  location: string;
  accent: string;
}

interface FocusItem {
  title: string;
  desc: string;
  accent: string;
  icon: string;
}

/** Not in lib.dom yet, and only Chromium ships it — hence every field optional. */
interface NetworkInformation {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

/** Effective types where a 3.4 MB decorative download is not defensible. */
const METERED_CONNECTIONS = new Set(['slow-2g', '2g', '3g']);

/** Below this the 16:9 clip crops down to a strip; the poster reads better. */
const HERO_VIDEO_MIN_WIDTH = 900;

@Component({
  selector: 'app-sifeddine-landing',
  standalone: true,
  imports: [RouterLink, RevealDirective, I18nDirective, CountUpDirective],
  templateUrl: './sifeddine-landing.component.html',
  styleUrl: './sifeddine-landing.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SifeddineLandingComponent implements OnInit {
  protected readonly translations = SIFEDDINE_TEXT_AR;
  protected readonly img = siteImage;

  /** What he does for clients — the page is about his role, not his CV. */
  protected readonly helps = [
    {
      title: 'Client consultation', tone: 'jg-c-blue',
      text: 'I meet you at the site or our Salwa Road showroom, listen to what the building needs and explain the options in plain terms.',
      icon: ['M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.2-5.2A8.5 8.5 0 1 1 21 11.5Z', 'M8 11h8M8 14h5'],
    },
    {
      title: 'The best deal', tone: 'jg-c-red',
      text: 'Clear, itemised quotations with the right balance of price and performance — and honest advice on where you can save.',
      icon: ['M20.5 13.5 13.5 20.5a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.7 7.7a2 2 0 0 1 0 2.8Z', 'M7.5 7.5h.01'],
    },
    {
      title: 'MOI coordination', tone: 'jg-c-maroon',
      text: 'With our certified engineers I manage the DSA design submission, installation and DIA inspection until your building is approved.',
      icon: ['M12 2.5 20 5.5v6c0 5-3.4 8.4-8 9.9-4.6-1.5-8-4.9-8-9.9v-6Z', 'm8.5 12 2.5 2.5 4.5-5'],
    },
    {
      title: 'One point of contact', tone: 'jg-c-green',
      text: 'One number from the first meeting to handover — no chasing between suppliers, no repeating yourself.',
      icon: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z'],
    },
  ];

  protected readonly ticker = [
    'MOI-SSD approved', '500+ MOI projects', 'DSA submission', 'DIA inspection', 'Best-value deals',
    'Itemised quotations', 'Free site survey', 'Certified engineers', 'One direct contact',
  ];

  protected readonly sectors = [
    { image: 'villa-night', tag: 'Residential', tone: 'jg-c-red', title: 'Villas & residential buildings', text: 'Cameras, intercoms and MOI-approved CCTV for homes and apartment buildings across Doha.', alt: 'Modern villa lit at night' },
    { image: 'glass-towers', tag: 'Commercial', tone: 'jg-c-blue', title: 'Offices & towers', text: '', alt: 'Glass office towers' },
    { image: 'grand-lobby', tag: 'Hospitality', tone: 'jg-c-teal', title: 'Hotels & lobbies', text: '', alt: 'Hotel lobby' },
    { image: 'parking-modern', tag: 'Compounds', tone: 'jg-c-amber', title: 'Compounds & car parks', text: '', alt: 'Underground car park' },
    { image: 'west-bay-skyline', tag: 'MOI-SSD', tone: 'jg-c-maroon', title: 'MOI-regulated buildings', text: '', alt: 'West Bay skyline' },
  ];

  /** The deal timeline: the centrepiece of the page. The active card cycles on its own until a visitor points at one. */
  protected readonly dealSteps = [
    {
      title: 'Call or WhatsApp', chip: 'You call', tone: 'jg-c-green',
      text: 'Tell me about the building — the type, the floors, what you need to see and whether MOI-SSD approval is required. I answer personally, in Arabic or English.',
      gets: ['A direct line to me', 'First advice on the phone', 'Site visit booked'],
      icon: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z'],
    },
    {
      title: 'Site meeting', chip: 'We visit', tone: 'jg-c-blue',
      text: 'I visit with one of our certified engineers. We walk the building, mark the camera positions, check the cable routes and confirm what the MOI-SSD standard asks for.',
      gets: ['Free site survey', 'Certified engineer on site', 'MOI requirements confirmed'],
      icon: ['M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z', 'M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'],
    },
    {
      title: 'Best-value quotation', chip: 'You compare', tone: 'jg-c-red',
      text: 'You receive an itemised quotation — brand, model, quantity and price on every line — with options to balance price and performance. I walk you through it and negotiate the best package.',
      gets: ['Itemised, nothing hidden', 'Options explained', 'Best deal negotiated'],
      icon: ['M20.5 13.5 13.5 20.5a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.7 7.7a2 2 0 0 1 0 2.8Z', 'M7.5 7.5h.01'],
    },
    {
      title: 'Agreement & schedule', chip: 'We deliver', tone: 'jg-c-amber',
      text: 'Once we agree, I schedule the installation with our own technicians and manage the DSA submission and the DIA inspection until approval — one contact all the way.',
      gets: ['Installation scheduled', 'DSA and DIA managed', 'One contact to approval'],
      icon: ['M8 3v3M16 3v3', 'M4 6h16v15H4z', 'M4 10h16', 'm9 15 2 2 4-4'],
    },
  ];

  protected readonly activeStep = signal(0);
  private dealPaused = false;
  private readonly destroyRef = inject(DestroyRef);

  protected pickStep(index: number): void {
    this.dealPaused = true;
    this.activeStep.set(index);
  }

  protected resumeSteps(): void {
    this.dealPaused = false;
  }

  protected readonly faqs = [
    { question: 'Can Sifeddine visit our site?', answer: 'Yes. He arranges a free site survey with one of our engineers, anywhere in Qatar, and explains the options on the spot.' },
    { question: 'We already have a quotation. Can you review it?', answer: 'Send it over. Sifeddine will review the scope and models line by line and show you where a better-value option is possible.' },
    { question: 'Do you handle the full MOI-SSD process?', answer: 'Yes — DSA design submission, installation and DIA inspection through to approval, with our certified engineers. More than 500 MOI projects completed.' },
    { question: 'Which languages can we talk in?', answer: 'Arabic and English. Call or WhatsApp in whichever you prefer.' },
  ];

  protected readonly moiSteps = [
    { title: 'Meeting and site survey', text: 'We meet, walk the building and agree what the MOI-SSD standard requires.' },
    { title: 'Quotation and DSA submission', text: 'An itemised quotation, then the drawings and storage calculation submitted for approval.' },
    { title: 'Installation', text: 'Our own technicians install exactly what was approved.' },
    { title: 'DIA inspection and approval', text: 'I coordinate the inspection and follow every comment through to approval.' },
  ];
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly years = signal(0);
  protected readonly connections = signal(0);
  protected readonly roles = signal(0);
  protected readonly countries = signal(0);

  /** Whether the hero clip has been attached to the DOM at all. */
  protected readonly heroVideo = signal(false);
  /** Flips on the first decoded frame, which is what fades the clip in. */
  protected readonly heroVideoPlaying = signal(false);

  private readonly heroVideoEl = viewChild<ElementRef<HTMLVideoElement>>('heroVideoEl');

  /**
   * Starts the clip the moment @if puts it in the DOM.
   *
   * The `muted` in the template is not enough on its own: Angular applies it
   * with setAttribute, and the muted IDL property is only seeded from that
   * attribute by the HTML parser — never for an element built at runtime. The
   * element therefore counts as unmuted, autoplay policy refuses it, and the
   * poster is all anyone ever sees. Setting the property directly is the fix;
   * play() is then called explicitly rather than trusting the attribute.
   */
  private readonly startHeroVideo = effect(() => {
    const video = this.heroVideoEl()?.nativeElement;
    if (!video) return;

    video.muted = true;
    // A refusal here is a valid outcome, not a failure: the poster is already
    // the designed fallback, so there is nothing to recover or report.
    void video.play().catch(() => undefined);
  });

  protected readonly skills: string[] = [
    'Business Development',
    'National Sales Management',
    'Business Marketing',
    'Client Relations',
    'Negotiation',
    'Market Expansion',
    'Lead Generation',
    'Account Management',
    'Team Leadership',
    'Strategic Partnerships',
  ];

  protected readonly focus: FocusItem[] = [
    {
      title: 'Security Solutions Consulting',
      desc: 'Advising businesses on tailored surveillance, access-control and safety equipment that fit their real-world risk.',
      accent: '#325aa0',
      icon: 'shield',
    },
    {
      title: 'Client Partnerships',
      desc: 'Building trusted, long-term relationships with organisations across Qatar and the wider Gulf.',
      accent: '#a3a190',
      icon: 'handshake',
    },
    {
      title: 'Market Growth',
      desc: 'Spotting new opportunities and expanding Jama Go’s footprint through sharp, data-led outreach.',
      accent: '#16a34a',
      icon: 'trend',
    },
    {
      title: 'Tenders & Proposals',
      desc: 'Preparing competitive commercial proposals and guiding deals from first contact to signature.',
      accent: '#7c3aed',
      icon: 'doc',
    },
    {
      title: 'Sales Strategy',
      desc: 'National sales management and go-to-market planning that turns pipelines into predictable revenue.',
      accent: '#0d9488',
      icon: 'target',
    },
    {
      title: 'Cross-Border Experience',
      desc: 'Bridging markets and cultures across Qatar and Türkiye with a genuinely international perspective.',
      accent: '#e11d24',
      icon: 'globe',
    },
  ];

  protected readonly experience: ExperienceItem[] = [
    {
      role: 'Business Development Specialist',
      company: 'Jama Go Security Equipment',
      type: 'Full-time',
      period: 'Sep 2024 — Present',
      location: 'Doha, Qatar',
      accent: '#325aa0',
    },
    {
      role: 'General Manager',
      company: 'Espoir Clinic',
      type: 'Self-employed',
      period: 'Oct 2021 — Aug 2024',
      location: 'Istanbul, Türkiye',
      accent: '#7c3aed',
    },
    {
      role: 'Sales Manager',
      company: 'DR Bayer Clinics',
      type: 'Contract',
      period: 'Jan 2018 — Jul 2021',
      location: '3 yrs 7 mos',
      accent: '#a3a190',
    },
  ];

  private readonly meta = inject(Meta);

  ngOnInit(): void {
    // The deal steps light up one after another, every 3.2 s, while nobody is pointing at them.
    if (this.isBrowser && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setInterval(() => {
        if (!this.dealPaused) this.activeStep.update((i) => (i + 1) % this.dealSteps.length);
      }, 3200);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    }
    this.meta.updateTag({
      name: 'description',
      content: 'Sifeddine Taghelabet, MOI project manager at Jama Go Security in Doha — your direct contact for MOI-SSD approved CCTV projects, the best deals and itemised quotations. 500+ MOI projects.',
    });
    this.countTo(this.years, 7, 1400);
    this.countTo(this.roles, 3, 1200);
    this.countTo(this.countries, 2, 1000);
    this.countTo(this.connections, 128, 1700);
    this.attachHeroVideo();
  }

  protected onHeroVideoPlaying(): void {
    this.heroVideoPlaying.set(true);
  }

  /**
   * The hero clip is ~3.4 MB, so it never belongs in the initial page load:
   * the markup ships without it and it is attached once the browser is idle,
   * past LCP. Even then it is only worth the bytes where all three hold —
   * motion is welcome, the viewport is wide enough for a 16:9 crop to survive,
   * and the connection is neither metered nor slow. Everywhere else the poster
   * still stays put and nothing is downloaded.
   */
  private attachHeroVideo(): void {
    if (!this.isBrowser) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth < HERO_VIDEO_MIN_WIDTH) return;

    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    if (connection?.saveData) return;
    if (connection?.effectiveType && METERED_CONNECTIONS.has(connection.effectiveType)) return;

    const attach = (): void => this.heroVideo.set(true);
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(attach, { timeout: 3000 });
    } else {
      // Older Safari has no idle callback; a fixed delay clears LCP well enough.
      window.setTimeout(attach, 1200);
    }
  }

  private countTo(target: WritableSignal<number>, end: number, duration: number): void {
    // Prerendering has no requestAnimationFrame. Land on the final figure so
    // the static HTML shows the real number rather than a zero that only the
    // animation would have corrected.
    if (!this.isBrowser) {
      target.set(end);
      return;
    }

    const start = performance.now();
    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      // ease-in-out for a premium feel
      const eased = 0.5 - Math.cos(progress * Math.PI) / 2;
      target.set(Math.round(end * eased));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}
