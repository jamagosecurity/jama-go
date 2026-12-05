import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../directives/reveal.directive';
import { I18nDirective } from '../../directives/i18n.directive';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
import { HOME_TEXT_AR } from './home.ar';
import { CountUpDirective } from '../../directives/count-up.directive';
import { HeroSceneComponent } from '../../components/hero-scene/hero-scene.component';

/** Stroke paths of the 24×24 line icons used on the page. */
const ICON = {
  camera: ['M3 8.5 14.5 5l2.4 6.2L5.4 14.7Z', 'M16.9 11.2 20 10l1 3-3.2 1.2', 'M7 14.5V19H3'],
  card: ['M7 3h10v18H7z', 'M10 6.5h4', 'M12 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'],
  bell: ['M6 17v-6a6 6 0 0 1 12 0v6', 'M4 17h16', 'M12 2.5V5', 'M10 20.5h4', 'M3.5 7.5 5 9M20.5 7.5 19 9'],
  barrier: ['M4 21V8h3v13', 'M7 10.5h13.5v3H7', 'M11 10.5l2 3M15 10.5l2 3', 'M2.5 21h7'],
  intercom: ['M6 2.5h12v19H6z', 'M9 6h6v5H9z', 'M10 15.5h4', 'M10 18h4'],
  lock: ['M7 11V8a5 5 0 0 1 10 0v3', 'M5 11h14v10H5z', 'M12 14.5v3'],
  shield: ['M12 2.5 20 5.5v6c0 5-3.4 8.4-8 9.9-4.6-1.5-8-4.9-8-9.9v-6Z', 'm8.5 12 2.5 2.5 4.5-5'],
  wrench: ['M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 1 5.4-5.4l-2.6 2.6-2-2z'],
  wifi: ['M2.5 9a14 14 0 0 1 19 0', 'M5.5 12.5a9.5 9.5 0 0 1 13 0', 'M8.7 16a5 5 0 0 1 6.6 0', 'M12 19.5h.01'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z'],
  clipboard: ['M9 4h6v3H9z', 'M7 5.5H5v15h14v-15h-2', 'm9 13.5 2 2 4-4'],
  pencil: ['M4 20h16', 'M6 16 16 6l2 2L8 18H6z', 'm14 8 2 2'],
  headset: ['M4 13a8 8 0 0 1 16 0', 'M4 13v4a2 2 0 0 0 2 2h1v-6H4', 'M20 13v4a2 2 0 0 1-2 2h-1v-6h3'],
  store: ['M4 10v11h16V10', 'M3 4h18l-2 6H5Z', 'M9 21v-6h6v6'],
  pin: ['M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z', 'M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z'],
  mail: ['M3 6h18v12H3z', 'm3 7 9 6 9-6'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 7v5l3 2'],
  team: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.5a3.5 3.5 0 0 1 0 6.5', 'M18 14a6 6 0 0 1 3.5 6'],
  doc: ['M7 3h7l5 5v13H7z', 'M14 3v5h5', 'M10 13h6M10 17h6'],
} as const;

/**
 * The public home page of jamago.qa.
 *
 * Every claim comes from the company's own material (services, the MOI-SSD approved-contractor badge, the
 * Salwa Road showroom, phones, hours and the brands in the quotation catalogue). No invented figures.
 * English text is translated to Arabic by the i18n directive from HOME_TEXT_AR.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, RevealDirective, I18nDirective, CountUpDirective, HeroSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  protected readonly translations = HOME_TEXT_AR;
  protected readonly whatsappPath = WHATSAPP_PATH;
  protected readonly img = siteImage;
  protected readonly icon = ICON;

  protected readonly phone = '+974 3064 4006';
  protected readonly phoneHref = 'tel:+97430644006';
  protected readonly whatsappHref = 'https://wa.me/97430644006?text=Hello%20Jama%20Go%2C%20I%20would%20like%20a%20free%20site%20survey.';
  protected readonly directionsHref = 'https://www.google.com/maps/dir/?api=1&destination=25.244419707160755,51.46524245838021';
  protected readonly mapUrl: SafeResourceUrl = inject(DomSanitizer).bypassSecurityTrustResourceUrl(
    'https://www.google.com/maps?q=25.244419707160755,51.46524245838021&z=15&output=embed',
  );


  /**
   * The MOI approval path under the hero, in the order a project goes through it. Each step is also a stage of the
   * hero's 3D screen: `cmd` is the line its command bar shows, `run` how long (seconds) the step plays.
   */
  protected readonly moiJourney = [
    { title: 'DSA design submission', text: 'CCTV drawings and storage calculation', icon: ICON.doc, tone: 'teal',
      cmd: 'LINE · Drawing the DSA floor plan · 34.00 × 18.50', run: 6.5 },
    { title: 'Installation', text: 'Fitted by our own certified team', icon: ICON.wrench, tone: 'blue',
      cmd: 'EXTRUDE walls · INSERT CCTV_CAMERA × 7', run: 7.5 },
    { title: 'DIA inspection', text: 'We attend and close every comment', icon: ICON.clipboard, tone: 'orange',
      cmd: 'DIA · Coverage check, camera by camera', run: 6 },
    { title: 'MOI approval', text: 'Approved system, handed over to you', icon: ICON.shield, tone: 'red',
      cmd: 'QSAVE · Approved by MOI-SSD ✓', run: 6.5 },
  ];

  /** Which journey step the hero's 3D screen is playing. It moves on when that step's progress bar fills. */
  protected readonly heroScene = signal(0);
  protected readonly heroPaused = signal(false);
  /** The 3D screen has drawn its first frame (or cannot run); the steps only start playing then. */
  protected readonly heroReady = signal(false);
  /** Doha time for the status bar's clock; empty until the page is in a browser. */
  protected readonly cameraClock = signal('');

  protected showScene(index: number): void {
    this.heroScene.set(index);
  }

  protected nextScene(): void {
    this.showScene((this.heroScene() + 1) % this.moiJourney.length);
  }

  /** Small live camera feeds beside the big screen. */
  protected readonly feeds = [
    { cam: 'CAM 07', place: 'Lusail', image: 'lusail-boulevard' },
    { cam: 'CAM 12', place: 'Al Wakrah', image: 'villa-night' },
  ];

  /** The systems the terminal line types out, one after another. */
  private readonly heroWords = ['CCTV', 'Access control', 'Gate barriers', 'Intercom', 'Alarm systems', 'Smart home'];
  protected readonly heroWord = signal(this.heroWords[0]);

  private readonly stage = viewChild<ElementRef<HTMLElement>>('ccStage');

  constructor() {
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Qatar', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const timers: ReturnType<typeof setInterval>[] = [];
    let frame = 0;
    const cleanups: (() => void)[] = [];
    afterNextRender(() => {
      const tick = () => this.cameraClock.set(clock.format(new Date()));
      tick();
      timers.push(setInterval(tick, 1000));

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Terminal line: the next system name "decodes" in, letter by letter.
      let index = 0;
      timers.push(setInterval(() => {
        index = (index + 1) % this.heroWords.length;
        const word = this.heroWords[index];
        if (still || document.documentElement.dir === 'rtl') { this.heroWord.set(word); return; }
        const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#';
        const start = performance.now();
        const run = (now: number) => {
          const shown = Math.min(word.length, Math.floor((now - start) / 45));
          let text = word.slice(0, shown);
          for (let i = shown; i < word.length; i++) text += word[i] === ' ' ? ' ' : glyphs[Math.floor(Math.random() * glyphs.length)];
          this.heroWord.set(text);
          if (shown < word.length) frame = requestAnimationFrame(run);
        };
        frame = requestAnimationFrame(run);
      }, 2600));

      // The stage tilts toward the pointer. Plain listener and CSS variables: no change detection per move.
      const el = this.stage()?.nativeElement;
      if (el && !still && window.matchMedia('(pointer: fine)').matches) {
        let pending = 0;
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 2 - 1;
          const y = ((e.clientY - r.top) / r.height) * 2 - 1;
          cancelAnimationFrame(pending);
          pending = requestAnimationFrame(() => {
            el.style.setProperty('--tx', x.toFixed(3));
            el.style.setProperty('--ty', y.toFixed(3));
          });
        };
        const leave = () => { el.style.setProperty('--tx', '0'); el.style.setProperty('--ty', '0'); };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        cleanups.push(() => { cancelAnimationFrame(pending); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      timers.forEach(clearInterval);
      if (frame) cancelAnimationFrame(frame); // only ever set in the browser; the server has no cancelAnimationFrame
      cleanups.forEach((fn) => fn());
    });
  }

  protected readonly serviceCategories = ['All services', 'Security', 'Building systems', 'Project services'] as const;
  protected readonly selectedCategory = signal<typeof this.serviceCategories[number]>('All services');


  protected readonly services = [
    {
      category: 'Security',
      href: '/services/cctv-surveillance', image: 'ptz-night', tone: 'jg-c-blue', icon: ICON.camera,
      title: 'CCTV Surveillance', alt: 'PTZ dome security camera at night',
      text: 'HD and 4K IP cameras, recorders and live view on your phone — planned around every entrance and blind spot.',
    },
    {
      category: 'Security',
      href: '/services/access-control', image: 'lobby-access-reader', tone: 'jg-c-teal', icon: ICON.card,
      title: 'Access Control', alt: 'Contactless reader beside a glass entrance',
      text: 'Card, fingerprint and face readers, magnetic locks and time attendance for every door that matters.',
    },
    {
      category: 'Building systems',
      href: '/solutions/smart-home-automation', image: 'villa-lighting-control', tone: 'jg-c-maps', icon: ICON.lock,
      title: 'Smart Locks & Smart Home', alt: 'Living room with integrated smart lighting',
      text: 'Smart door locks, lighting and home automation that work together — and from your phone.',
    },
    {
      category: 'Security',
      href: '/services/intruder-alarms', image: 'alarm-beacon', tone: 'jg-c-red', icon: ICON.bell,
      title: 'Intruder Alarms', alt: 'Red alarm beacon on a building facade',
      text: 'Door, motion and glass-break sensors with sirens, strobes and instant alerts on your phone.',
    },
    {
      category: 'Building systems',
      href: '/services/gate-barriers', image: 'turnstiles-glow', tone: 'jg-c-amber', icon: ICON.barrier,
      title: 'Gate Barriers & Speed Gates', alt: 'Speed gate turnstiles at a building entrance',
      text: 'Car-park barriers, turnstiles and speed gates for compounds, lobbies and car parks.',
    },
    {
      category: 'Building systems',
      href: '/solutions/intercom-systems', image: 'intercom-flats', tone: 'jg-c-indigo', icon: ICON.intercom,
      title: 'Video Intercom', alt: 'Building intercom panel at an entrance',
      text: 'See who is at the gate and answer from anywhere — for villas, buildings and compounds.',
    },
    {
      category: 'Project services',
      href: '/services/moi-ssd-approval', image: 'moi-blueprint', tone: 'jg-c-maroon', icon: ICON.shield,
      title: 'MOI-SSD Approval', alt: 'Building drawing prepared for MOI-SSD approval',
      text: 'CCTV drawings, storage calculations and submission — we take MOI projects through to approval.',
    },
    {
      category: 'Project services',
      href: '/services/amc-maintenance', image: 'technician-rack', tone: 'jg-c-green', icon: ICON.wrench,
      title: 'AMC & Maintenance', alt: 'Technician servicing a recorder and network rack',
      text: 'Annual maintenance contracts with planned visits, and fast call-outs when something stops working.',
    },
    {
      category: 'Building systems',
      href: '/solutions/internet-wifi', image: 'network-cables', tone: 'jg-c-blue', icon: ICON.wifi,
      title: 'Networks & Wi-Fi', alt: 'Structured network cabling in a rack',
      text: 'Structured cabling, switches and Wi-Fi that your cameras, phones and business run on.',
    },
  ];


  protected readonly visibleServices = computed(() => {
    const category = this.selectedCategory();
    return category === 'All services' ? this.services : this.services.filter(service => service.category === category);
  });

  /** The smaller systems, each a card with its own icon colour. Icons are 24x24 stroke paths. */
  protected readonly alsoOffered = [
    { href: '/solutions/ceiling-sound-systems', label: 'Ceiling sound systems', text: 'Background music and paging, room by room.', tone: 'jg-c-indigo',
      icon: ['M4 9h4l5-4v14l-5-4H4z', 'M16.5 8.5a5 5 0 010 7', 'M19 6a8.5 8.5 0 010 12'] },
    { href: '/solutions/central-satellite', label: 'Central satellite', text: 'One dish, clear TV in every flat and room.', tone: 'jg-c-blue',
      icon: ['M5 19a10 10 0 0110-10', 'M5 19l7-7', 'M4 14a6 6 0 016 6', 'M15 4a5 5 0 015 5', 'M15 1.5a7.5 7.5 0 017.5 7.5'] },
    { href: '/solutions/telephone-systems', label: 'Telephone systems', text: 'IP phones and PBX for offices and hotels.', tone: 'jg-c-teal',
      icon: ['M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z'] },
    { href: '/solutions/metal-detectors', label: 'Metal detectors', text: 'Walk-through and hand-held screening.', tone: 'jg-c-red',
      icon: ['M6 21V5a2 2 0 012-2h8a2 2 0 012 2v16', 'M4 21h16', 'M10 8h4', 'M12 12v4'] },
    { href: '/solutions/speed-gates-turnstiles', label: 'Speed gates & turnstiles', text: 'Fast, controlled entry for busy lobbies.', tone: 'jg-c-maroon',
      icon: ['M4 20V8', 'M20 20V8', 'M4 12h6', 'M14 12h6', 'M2 20h20', 'M8 8V5h8v3'] },
    { href: '/solutions/cctv-drawings', label: 'CCTV drawings', text: 'Camera layouts ready for MOI approval.', tone: 'jg-c-amber',
      icon: ['M4 4h16v16H4z', 'M4 9h16', 'M9 9v11', 'M13 13l4 2-4 2z'] },
    { href: '/solutions/security-accessories', label: 'Accessories', text: 'Brackets, cables, UPS, racks and more.', tone: 'jg-c-green',
      icon: ['M14.5 6.5l3 3', 'M4 20l7.5-7.5', 'M13 5a4 4 0 015.5 5.5L16 13l-5-5z', 'M4 20l-1-1'] },
    { href: '/cameras', label: 'Camera catalogue', text: 'Browse cameras with prices and specs.', tone: 'jg-c-blue',
      icon: ['M3 7h11a2 2 0 012 2v6a2 2 0 01-2 2H3z', 'M16 11l5-3v8l-5-3z', 'M6 20h5'] },
  ];

  protected readonly moiSteps = [
    { title: 'Site survey & camera plan', text: 'We walk the building and mark every view the MOI-SSD standard asks for.' },
    { title: 'DSA design submission', text: 'CCTV drawings, camera schedule and storage calculation, prepared and submitted.' },
    { title: 'Installation to the approved design', text: 'Our own technicians install exactly what was approved.' },
    { title: 'DIA inspection & approval', text: 'We attend the DIA inspection and close every comment until approval.' },
  ];

  protected readonly teamRoles = [
    { title: 'Design engineers', text: 'Camera plans, MOI-SSD drawings, storage calculations and quotations.', tone: 'jg-c-blue', icon: ICON.pencil },
    { title: 'Installation technicians', text: 'Our own trained crews — neat cabling, correct mounting, careful testing.', tone: 'jg-c-amber', icon: ICON.wrench },
    { title: 'Support & AMC team', text: 'Planned maintenance and fast help from people who know your system.', tone: 'jg-c-green', icon: ICON.headset },
  ];

  protected readonly sectors = [
    {
      image: 'villa-pool', tag: 'Residential', tone: 'jg-c-red', title: 'Villas & homes',
      text: 'Cameras, video intercoms, smart locks and alarms shaped around family life — with live view on your phone.',
      alt: 'Modern villa with a pool in Qatar',
    },
    { image: 'glass-towers', tag: 'Commercial', tone: 'jg-c-blue', title: 'Offices & towers', text: '', alt: 'Glass office towers' },
    { image: 'grand-lobby', tag: 'Lobbies', tone: 'jg-c-teal', title: 'Hotels & building lobbies', text: '', alt: 'Grand hotel lobby with reception' },
    { image: 'parking-modern', tag: 'Compounds', tone: 'jg-c-amber', title: 'Compounds & car parks', text: '', alt: 'Modern underground car park' },
    { image: 'doha-towers', tag: 'MOI-SSD', tone: 'jg-c-maroon', title: 'MOI-regulated buildings', text: '', alt: 'Towers on the Doha skyline' },
  ];

  /** Each project stage has a corresponding site or equipment photograph. */
  protected readonly steps = [
    {
      title: 'Free site survey', image: 'site-walk',
      text: 'We visit, walk the site with you and listen to what needs protecting — entrances, parking, stock rooms and blind spots — and check whether MOI-SSD approval applies.',
      gets: ['Free, no obligation', 'Engineer on site', 'Risks and needs mapped'],
    },
    {
      title: 'Design & quotation', image: 'drawings-spread',
      text: 'Camera positions, recording days, network and access are planned, then quoted line by line — brand, model, quantity and price — with options to balance price and performance.',
      gets: ['Itemised quotation', 'Brands you know', 'Options explained'],
    },
    {
      title: 'Installation', image: 'installer-camera',
      text: 'Our own technicians install, cable and configure everything neatly to the agreed design — labelled, tidy and tested as we go.',
      gets: ['Our own technicians', 'Neat, labelled cabling', 'No subcontractors'],
    },
    {
      title: 'Testing & approval', image: 'panel-inspection',
      text: 'Coverage, playback, remote viewing and access are tested with you; MOI-SSD sites go through DSA submission and DIA inspection until approval.',
      gets: ['Tested with you', 'Remote viewing set up', 'MOI-SSD approval handled'],
    },
    {
      title: 'Support & AMC', image: 'technician-rack',
      text: 'One number to call afterwards — help with apps and users, planned maintenance contracts and fast call-outs, day or night.',
      gets: ['24/7 support line', 'AMC maintenance plans', 'Fast call-outs'],
    },
  ];

  protected readonly activeStep = signal(0);
  protected readonly areas = ['Doha', 'West Bay', 'Lusail', 'The Pearl', 'Al Wakrah', 'Al Rayyan', 'Al Khor', 'Mesaieed', 'Dukhan', 'Ras Laffan'];

  protected readonly faqs = [
    {
      question: 'How many MOI projects has Jama Go completed?',
      answer: 'More than 500 MOI projects across Qatar — residential buildings, towers, offices, retail, schools and compounds — taken through DSA design submission, installation and DIA inspection to approval by our certified engineers.',
    },
    {
      question: 'What are DSA and DIA?',
      answer: 'They are stages of MOI-SSD approval. DSA is the design submission — the CCTV drawings, camera schedule and storage calculation. DIA is the inspection of the installed system before approval. Jama Go handles both in-house.',
    },
    {
      question: 'What security systems does Jama Go install in Qatar?',
      answer: 'CCTV cameras, access control, intruder alarms, gate barriers and speed gates, video intercoms, smart door locks, smart home automation, telephone systems, ceiling sound, networks and Wi-Fi, central satellite and metal detectors — supplied, installed and maintained by our own team.',
    },
    {
      question: 'How much does CCTV installation cost in Doha?',
      answer: 'It depends on the number of cameras, the camera type, the recording days and the cabling. After a free site survey we send an itemised quotation with the brand, model and price on every line, so you can compare options clearly.',
    },
    {
      question: 'Does my building need MOI-SSD approval?',
      answer: 'Many commercial and residential buildings in Qatar need a CCTV system approved by the Ministry of Interior (MOI-SSD). Jama Go is an approved contractor: we prepare the drawings and storage calculation, install to the approved design and stay with you through inspection.',
    },
    {
      question: 'Which camera brands do you supply?',
      answer: 'Hikvision, Dahua, Axis, Bosch, Uniview, Hanwha Wisenet, Pelco and more — chosen to fit each site and budget. You can see and try equipment at our Salwa Road showroom.',
    },
    {
      question: 'Which areas of Qatar do you cover?',
      answer: 'All of Qatar — Doha, West Bay, Lusail, The Pearl, Al Wakrah, Al Rayyan, Al Khor, Mesaieed, Dukhan and Ras Laffan. Share your location and we will arrange the visit.',
    },
  ];

  /**
   * From the brand marks the quotation catalogue uses, each with the height it is shown at, so every logo has
   * the same visible weight in its original colours.
   */
  protected readonly brands = (
    [
      ['hikvision', 'Hikvision', 24],
      ['dahua', 'Dahua', 37],
      ['axis', 'Axis Communications', 42],
      ['bosch', 'Bosch', 35],
      ['uniview', 'Uniview', 48],
      ['wisenet', 'Hanwha Wisenet', 27],
      ['samsung', 'Samsung', 27],
      ['pelco', 'Pelco', 29],
      ['tiandy', 'Tiandy', 37],
      ['reolink', 'Reolink', 31],
      ['cisco', 'Cisco', 48],
      ['huawei', 'Huawei', 34],
      ['aruba', 'Aruba', 35],
      ['tp-link', 'TP-Link', 46],
      ['netgear', 'Netgear', 27],
      ['allied-telesis', 'Allied Telesis', 46],
      ['zyxel', 'ZyXEL', 35],
      ['panduit', 'Panduit', 31],
      ['seagate', 'Seagate', 45],
      ['wd', 'Western Digital', 35],
      ['toshiba', 'Toshiba', 25],
      ['dell', 'Dell', 48],
      ['lutron', 'Lutron', 26],
      ['loxone', 'Loxone', 32],
      ['aqara', 'Aqara', 39],
      ['lifesmart', 'LifeSmart', 37],
      ['orvibo', 'ORVIBO', 33],
      ['abb', 'ABB', 40],
      ['sonos', 'Sonos', 31],
      ['bose', 'Bose', 23],
      ['dsppa', 'DSPPA', 28],
      ['itc', 'ITC', 48],
      ['televes', 'Televes', 34],
      ['kstar', 'KSTAR', 29],
      ['ultima', 'Ultima', 42],
      ['apsys', 'Apsys', 39],
      ['netcon', 'Netcon', 33],
      ['norden', 'Norden', 31],
      ['wi-tek', 'Wi-Tek', 48],
      ['bolein', 'Bolein', 43],
      ['hubnetix', 'Hubnetix', 32],
      ['atnt', 'AT&T', 31],
      ['xgimi', 'XGIMI', 32],
      ['alston', 'Alston', 27],
    ] as const
  ).map(([file, name, height]) => ({ src: `/brands/${file}.webp`, name, height }));

}
