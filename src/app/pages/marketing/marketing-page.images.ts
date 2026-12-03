import { MarketingLayout, MarketingTheme } from './marketing-page.content';

/**
 * Each service / solution / about page has its own photos, so no two pages look alike:
 * hero — the page's main photo; detail — the "what we deliver" photo; cta — the consultation photo.
 * Files live in public/img/site (800px and 1600px WebP), see siteImage().
 */
export interface MarketingImages {
  hero: string;
  heroAlt: string;
  detail: string;
  detailAlt: string;
  cta: string;
}

export const MARKETING_IMAGES: Record<string, MarketingImages> = {
  'why-us': { hero: 'engineers-handshake', heroAlt: 'Jama Go engineers agreeing the plan on site', detail: 'authorised-installer', detailAlt: 'Jama Go installer at work on a security panel', cta: 'doha-palms-night' },
  company: { hero: 'lusail-katara', heroAlt: 'Katara Towers on the Lusail waterfront, Qatar', detail: 'reception-desk', detailAlt: 'Modern reception and showroom space', cta: 'doha-mia-night' },
  results: { hero: 'villa-dusk', heroAlt: 'Modern villa lit at dusk', detail: 'cctv-bullet-blue', detailAlt: 'Bullet security camera on a modern facade', cta: 'monitoring-room' },
  'cctv-surveillance': { hero: 'doha-security-camera', heroAlt: 'Security camera overlooking the Doha waterfront', detail: 'camera-cluster', detailAlt: 'Group of CCTV cameras covering every direction', cta: 'doha-skyline-night' },
  'access-control': { hero: 'lobby-access-reader', heroAlt: 'Contactless access reader at a glass entrance', detail: 'fingerprint-glow', detailAlt: 'Fingerprint reader for door access', cta: 'office-lobby' },
  'intruder-alarms': { hero: 'alarm-lights', heroAlt: 'Alarm status lights glowing in the dark', detail: 'alarm-beacon', detailAlt: 'Red alarm siren beacon on a building', cta: 'villa-night' },
  'gate-barriers': { hero: 'gate-barrier', heroAlt: 'Automatic boom barrier at a compound entrance', detail: 'parking-barrier', detailAlt: 'Car park barrier arm and sign', cta: 'parking-modern' },
  'moi-ssd-approval': { hero: 'moi-blueprint', heroAlt: 'Building drawing prepared for MOI-SSD approval', detail: 'engineers-site', detailAlt: 'Engineers on an MOI-regulated building site', cta: 'west-bay-skyline' },
  'installation-maintenance': { hero: 'installer-camera', heroAlt: 'Technician installing a security camera', detail: 'breaker-panel', detailAlt: 'Neatly wired electrical panel', cta: 'monitoring-room' },
  'amc-maintenance': { hero: 'technician-rack', heroAlt: 'Technician servicing a recorder and network rack', detail: 'panel-inspection', detailAlt: 'Engineer inspecting an electrical panel', cta: 'control-room' },
  'smart-home-automation': { hero: 'villa-lighting-control', heroAlt: 'Lighting control in a modern villa living room', detail: 'smart-tablet', detailAlt: 'Tablet used to control the smart home', cta: 'villa-night' },
  'intercom-systems': { hero: 'intercom-flats', heroAlt: 'Building intercom panel with apartment buttons', detail: 'gate-intercom', detailAlt: 'Gate intercom with keypad and card reader', cta: 'grand-lobby' },
  'smart-door-locks': { hero: 'smart-lock-phone', heroAlt: 'Smart door lock opened from a phone', detail: 'door-opening', detailAlt: 'Door opening into a room', cta: 'smart-home-lounge' },
  'telephone-systems': { hero: 'ip-phone-desk', heroAlt: 'IP desk phone in a modern office', detail: 'ip-phone-meeting', detailAlt: 'IP phone on a meeting room table', cta: 'office-lounge' },
  'speed-gates-turnstiles': { hero: 'turnstiles-glow', heroAlt: 'Speed gate turnstiles with status lights', detail: 'speed-gates', detailAlt: 'Speed gates at a modern building entrance', cta: 'grand-lobby' },
  'metal-detectors': { hero: 'terminal-hall', heroAlt: 'Modern airport terminal hall', detail: 'traveller-silhouette', detailAlt: 'Traveller with luggage at a terminal window', cta: 'doha-mia-night' },
  'cctv-drawings': { hero: 'drawings-spread', heroAlt: 'Building drawings spread on a table', detail: 'drawings-review', detailAlt: 'Engineer reviewing CCTV drawings', cta: 'west-bay-skyline' },
  'ceiling-sound-systems': { hero: 'ceiling-speakers', heroAlt: 'Ceiling with round speakers and lights', detail: 'speaker-grille', detailAlt: 'Close-up of a speaker grille', cta: 'grand-lobby' },
  'internet-wifi': { hero: 'network-cables', heroAlt: 'Structured network cabling in a rack', detail: 'wifi-access-point', detailAlt: 'Wi-Fi access point mounted on a cable tray', cta: 'office-lobby' },
  'central-satellite': { hero: 'satellite-night', heroAlt: 'Satellite dish against the night sky', detail: 'satellite-day', detailAlt: 'White satellite dish under a blue sky', cta: 'doha-skyline-night' },
  'security-accessories': { hero: 'patch-panel', heroAlt: 'Patch panel with network cables', detail: 'circuit-repair', detailAlt: 'Technician working on electronics', cta: 'monitoring-room' },
  'moi-projects': { hero: 'west-bay-skyline', heroAlt: 'West Bay towers on the Doha skyline', detail: 'construction-cranes', detailAlt: 'New buildings under construction in Doha', cta: 'doha-palms-night' },
  'non-moi-projects': { hero: 'modern-villa-car', heroAlt: 'Modern villa with palm trees', detail: 'office-lounge', detailAlt: 'Modern office lounge', cta: 'villa-night' },
  support: { hero: 'control-room', heroAlt: 'Control room with monitors and consoles', detail: 'support-headset', detailAlt: 'Support headset beside a laptop', cta: 'monitoring-room' },
  journal: { hero: 'doha-sunset', heroAlt: 'Doha skyline at sunset', detail: 'doha-dhows-mia', detailAlt: 'Dhows near the Museum of Islamic Art, Doha', cta: 'doha-mia-night' },
  'journal-site-survey': { hero: 'site-walk', heroAlt: 'Engineers surveying a building site', detail: 'site-survey-crew', detailAlt: 'Team surveying a site in hard hats', cta: 'doha-palms-night' },
  'journal-moi-planning': { hero: 'museum-qatar', heroAlt: 'National Museum of Qatar architecture', detail: 'lusail-boulevard', detailAlt: 'Lusail Boulevard and towers', cta: 'west-bay-skyline' },
  'moi-contractor': { hero: 'team-site', heroAlt: 'Jama Go engineers on an MOI project site', detail: 'plan-review', detailAlt: 'Engineers reviewing a CCTV plan for MOI approval', cta: 'west-bay-skyline' },
  'moi-dsa': { hero: 'plans-desk', heroAlt: 'CCTV drawings prepared for a DSA submission', detail: 'plans-calculator', detailAlt: 'Engineer checking a storage calculation on the drawings', cta: 'doha-skyline-night' },
  'moi-dia': { hero: 'site-inspection-wall', heroAlt: 'Engineers checking an installation before the DIA inspection', detail: 'checklist-tablet', detailAlt: 'Inspection checklist on a tablet', cta: 'doha-palms-night' },
  engineers: { hero: 'engineer-portrait', heroAlt: 'Certified Jama Go engineer on site', detail: 'engineers-tablet', detailAlt: 'Engineers reviewing a design on a tablet', cta: 'monitoring-room' },
  quotations: { hero: 'client-handshake', heroAlt: 'Client agreeing a quotation with the Jama Go team', detail: 'office-team', detailAlt: 'Jama Go team preparing a quotation', cta: 'grand-lobby' },
  'journal-amc-value': { hero: 'network-rack', heroAlt: 'Network rack with organised cabling', detail: 'camera-lights', detailAlt: 'Security camera against a wall of lights', cta: 'control-room' },
};

/** Each page's accent colour, from its art direction theme, in the site's own colour set. */
export const THEME_TONE: Record<MarketingTheme, string> = {
  gold: 'jg-c-amber',
  blue: 'jg-c-blue',
  teal: 'jg-c-green',
  red: 'jg-c-red',
  violet: 'jg-c-indigo',
  copper: 'jg-c-maroon',
  cyan: 'jg-c-teal',
  olive: 'jg-c-maps',
};

export const DEFAULT_LAYOUT: MarketingLayout = 'editorial';
