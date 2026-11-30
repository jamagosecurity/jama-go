import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../directives/reveal.directive';
import { CountUpDirective } from '../../directives/count-up.directive';
import { I18nDirective } from '../../directives/i18n.directive';
import { siteImage } from '../../utils/site-image';
import { WHATSAPP_PATH } from '../../utils/whatsapp-icon';
import { HOME_TEXT_AR } from './home.ar';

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
 * The public home page of jamago.qa — clean, photo-led, in Jama Go's own colours (navy, Jama red as the
 * lead accent, brand blue, real colours on icon tiles).
 *
 * Every claim comes from the company's own material (services, the MOI-SSD approved-contractor badge, the
 * Salwa Road showroom, phones, hours and the brands in the quotation catalogue). No invented figures.
 * English text is translated to Arabic by the i18n directive from HOME_TEXT_AR.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, RevealDirective, I18nDirective, CountUpDirective],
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

  protected readonly facts = [
    { value: '500+', count: 500, label: 'MOI projects completed', tone: 'jg-c-red', icon: ICON.shield },
    { value: 'Certified', count: 0, label: 'Engineers in-house', tone: 'jg-c-green', icon: ICON.team },
    { value: '24/7', count: 0, label: 'Support line', tone: 'jg-c-amber', icon: ICON.headset },
  ];

  protected readonly services = [
    {
      href: '/services/cctv-surveillance', image: 'ptz-bracket', tone: 'jg-c-blue', icon: ICON.camera,
      title: 'CCTV Surveillance', alt: 'PTZ dome CCTV camera on a wall bracket',
      text: 'HD and 4K IP cameras, recorders and live view on your phone — planned around every entrance and blind spot.',
    },
    {
      href: '/services/access-control', image: 'face-terminal', tone: 'jg-c-teal', icon: ICON.card,
      title: 'Access Control', alt: 'Face recognition access control terminal',
      text: 'Card, fingerprint and face readers, magnetic locks and time attendance for every door that matters.',
    },
    {
      href: '/services/intruder-alarms', image: 'alarm-beacon', tone: 'jg-c-red', icon: ICON.bell,
      title: 'Intruder Alarms', alt: 'Red alarm beacon on a building facade',
      text: 'Door, motion and glass-break sensors with sirens, strobes and instant alerts on your phone.',
    },
    {
      href: '/services/gate-barriers', image: 'turnstiles-glow', tone: 'jg-c-amber', icon: ICON.barrier,
      title: 'Gate Barriers & Speed Gates', alt: 'Speed gate turnstiles at a building entrance',
      text: 'Car-park barriers, turnstiles and speed gates for compounds, lobbies and car parks.',
    },
    {
      href: '/solutions/intercom-systems', image: 'intercom-flats', tone: 'jg-c-indigo', icon: ICON.intercom,
      title: 'Video Intercom', alt: 'Building intercom panel at an entrance',
      text: 'See who is at the gate and answer from anywhere — for villas, buildings and compounds.',
    },
    {
      href: '/solutions/smart-home-automation', image: 'smart-lock-phone', tone: 'jg-c-maps', icon: ICON.lock,
      title: 'Smart Locks & Smart Home', alt: 'Smart door lock opened from a phone',
      text: 'Smart door locks, lighting and home automation that work together — and from your phone.',
    },
    {
      href: '/services/moi-ssd-approval', image: 'moi-blueprint', tone: 'jg-c-maroon', icon: ICON.shield,
      title: 'MOI-SSD Approval', alt: 'Building drawing prepared for MOI-SSD approval',
      text: 'CCTV drawings, storage calculations and submission — we take MOI projects through to approval.',
    },
    {
      href: '/services/amc-maintenance', image: 'technician-rack', tone: 'jg-c-green', icon: ICON.wrench,
      title: 'AMC & Maintenance', alt: 'Technician servicing a recorder and network rack',
      text: 'Annual maintenance contracts with planned visits, and fast call-outs when something stops working.',
    },
    {
      href: '/solutions/internet-wifi', image: 'network-cables', tone: 'jg-c-blue', icon: ICON.wifi,
      title: 'Networks & Wi-Fi', alt: 'Structured network cabling in a rack',
      text: 'Structured cabling, switches and Wi-Fi that your cameras, phones and business run on.',
    },
  ];

  protected readonly alsoOffered = [
    { href: '/solutions/ceiling-sound-systems', label: 'Ceiling sound systems' },
    { href: '/solutions/central-satellite', label: 'Central satellite' },
    { href: '/solutions/telephone-systems', label: 'Telephone systems' },
    { href: '/solutions/metal-detectors', label: 'Metal detectors' },
    { href: '/solutions/speed-gates-turnstiles', label: 'Speed gates & turnstiles' },
    { href: '/solutions/cctv-drawings', label: 'CCTV drawings' },
    { href: '/solutions/security-accessories', label: 'Accessories' },
    { href: '/cameras', label: 'Camera catalogue' },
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

  /** The five steps: the home page's centrepiece. The active card cycles on its own until someone points at one. */
  protected readonly steps = [
    {
      title: 'Free site survey', chip: 'We visit', tone: 'jg-c-blue', icon: ICON.clipboard,
      text: 'We visit, walk the site with you and listen to what needs protecting — entrances, parking, stock rooms and blind spots — and check whether MOI-SSD approval applies.',
      gets: ['Free, no obligation', 'Engineer on site', 'Risks and needs mapped'],
    },
    {
      title: 'Design & quotation', chip: 'We design', tone: 'jg-c-indigo', icon: ICON.pencil,
      text: 'Camera positions, recording days, network and access are planned, then quoted line by line — brand, model, quantity and price — with options to balance price and performance.',
      gets: ['Itemised quotation', 'Brands you know', 'Options explained'],
    },
    {
      title: 'Installation', chip: 'We install', tone: 'jg-c-amber', icon: ICON.wrench,
      text: 'Our own technicians install, cable and configure everything neatly to the agreed design — labelled, tidy and tested as we go.',
      gets: ['Our own technicians', 'Neat, labelled cabling', 'No subcontractors'],
    },
    {
      title: 'Testing & approval', chip: 'We test', tone: 'jg-c-red', icon: ICON.shield,
      text: 'Coverage, playback, remote viewing and access are tested with you; MOI-SSD sites go through DSA submission and DIA inspection until approval.',
      gets: ['Tested with you', 'Remote viewing set up', 'MOI-SSD approval handled'],
    },
    {
      title: 'Support & AMC', chip: 'We support', tone: 'jg-c-green', icon: ICON.headset,
      text: 'One number to call afterwards — help with apps and users, planned maintenance contracts and fast call-outs, day or night.',
      gets: ['24/7 support line', 'AMC maintenance plans', 'Fast call-outs'],
    },
  ];

  protected readonly activeStep = signal(0);
  private stepsPaused = false;

  protected pickStep(index: number): void {
    this.stepsPaused = true;
    this.activeStep.set(index);
  }

  protected resumeSteps(): void {
    this.stepsPaused = false;
  }

  constructor() {
    // The steps light up one after another, every 3.2 s, while nobody is pointing at them.
    if (isPlatformBrowser(inject(PLATFORM_ID)) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = setInterval(() => {
        if (!this.stepsPaused) this.activeStep.update((i) => (i + 1) % this.steps.length);
      }, 3200);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }
  }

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
      ['pelco', 'Pelco', 29],
      ['tiandy', 'Tiandy', 37],
      ['reolink', 'Reolink', 31],
      ['cisco', 'Cisco', 48],
      ['huawei', 'Huawei', 34],
      ['aruba', 'Aruba', 35],
      ['tp-link', 'TP-Link', 46],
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
      ['apsys', 'Apsys', 39],
      ['netcon', 'Netcon', 33],
      ['norden', 'Norden', 31],
      ['wi-tek', 'Wi-Tek', 48],
      ['bolein', 'Bolein', 43],
      ['hubnetix', 'Hubnetix', 32],
      ['atnt', 'AT&T', 31],
      ['xgimi', 'XGIMI', 32],
    ] as const
  ).map(([file, name, height]) => ({ src: `/brands/${file}.webp`, name, height }));

  /** The best-known names, small, under the hero's buttons. */
  protected readonly heroBrands = ['Hikvision', 'Dahua', 'Axis Communications', 'Bosch', 'Uniview']
    .map((name) => this.brands.find((b) => b.name === name)!)
    .map((b) => ({ ...b, height: Math.round(b.height * 0.62) }));
}
