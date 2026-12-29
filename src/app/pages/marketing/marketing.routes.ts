import { Route, Routes } from '@angular/router';

function marketingPage(path: string, key: string, title: string): Route {
  return {
    path,
    title: `${title} — Jama Go Security`,
    data: { marketingPage: key },
    loadComponent: () =>
      import('./marketing-page.component').then((m) => m.MarketingPageComponent),
  };
}

/** Pages whose URL is also their content key, as { key: title }. */
function pagesByKey(titles: Record<string, string>): Route[] {
  return Object.entries(titles).map(([key, title]) => marketingPage(key, key, title));
}

export const MARKETING_ROUTES: Routes = [
  {
    path: 'about',
    children: [
      marketingPage('why-us', 'why-us', 'Why Jama Go'),
      {
        // Its own page (story, values and the whole team) rather than the shared marketing layout.
        path: 'company',
        title: 'About Us — Jama Go Security',
        loadComponent: () => import('../about/about-us.component').then((m) => m.AboutUsComponent),
      },
      marketingPage('results', 'results', 'Our Results'),
      marketingPage('engineers', 'engineers', 'Certified Engineers'),
      marketingPage('quotations', 'quotations', 'Our Quotations'),
      { path: '', pathMatch: 'full', redirectTo: 'company' },
    ],
  },
  {
    path: 'services',
    children: [
      ...pagesByKey({
        'cctv-surveillance': 'CCTV Surveillance',
        'access-control': 'Access Control Systems',
        'intruder-alarms': 'Intruder Alarm Systems',
        'gate-barriers': 'Gate Barriers',
        'moi-ssd-approval': 'MOI-SSD Approval',
        'installation-maintenance': 'Installation & Maintenance',
        'amc-maintenance': 'AMC Services',
      }),
      { path: '', pathMatch: 'full', redirectTo: 'cctv-surveillance' },
    ],
  },
  {
    path: 'solutions',
    children: [
      ...pagesByKey({
        'smart-home-automation': 'Smart Home & Automation',
        'intercom-systems': 'Intercom Systems',
        'smart-door-locks': 'Smart Door Locks',
        'telephone-systems': 'Telephone Systems',
        'speed-gates-turnstiles': 'Speed Gates & Turnstiles',
        'metal-detectors': 'Metal Detectors',
        'cctv-drawings': 'CCTV Drawings',
        'ceiling-sound-systems': 'Ceiling Sound Systems',
        'internet-wifi': 'Internet & Wi-Fi',
        'central-satellite': 'Central Satellite',
        'security-accessories': 'Security Accessories',
      }),
      { path: '', pathMatch: 'full', redirectTo: 'smart-home-automation' },
    ],
  },
  {
    path: 'projects',
    children: [
      marketingPage('moi', 'moi-projects', 'MOI Projects'),
      marketingPage('non-moi', 'non-moi-projects', 'Non-MOI Projects'),
      { path: '', pathMatch: 'full', redirectTo: 'non-moi' },
    ],
  },
  {
    path: 'moi',
    children: [
      marketingPage('dsa-submission', 'moi-dsa', 'DSA Design Submission'),
      marketingPage('dia-inspection', 'moi-dia', 'DIA Inspection'),
      marketingPage('', 'moi-contractor', 'MOI-SSD Approved Contractor in Qatar'),
    ],
  },
  {
    path: 'journal',
    children: [
      marketingPage('site-survey', 'journal-site-survey', 'What a Useful Site Survey Covers'),
      marketingPage('moi-planning', 'journal-moi-planning', 'Plan MOI Approval Before Buying Equipment'),
      marketingPage('amc-value', 'journal-amc-value', 'What an AMC Actually Protects'),
      marketingPage('', 'journal', 'Security Insights & Guides'),
    ],
  },
  marketingPage('support', 'support', '24/7 Technical Support'),
];
