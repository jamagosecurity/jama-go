/**
 * The people shown on the About Us page (/about/company).
 *
 * HOW TO ADD SOMEONE
 *   1. Put their photo in  public/img/team/  — a square or portrait JPG/WEBP, e.g. public/img/team/ahmed.webp
 *   2. Fill in one line below: name, role, team, and photo: '/img/team/ahmed.webp'
 *   No photo yet? Leave photo out — the card shows their initials instead.
 *   Lines with an empty name show as "coming soon" cards; delete the ones you do not need.
 *
 * `featured: true` puts the person in the large "Leadership" cards at the top of the team section.
 * The order here is the order on the page.
 */
export const TEAM_GROUPS = [
  { key: 'management', en: 'Management', ar: 'الإدارة' },
  { key: 'moi', en: 'MOI Projects', ar: 'مشاريع وزارة الداخلية' },
  { key: 'sales', en: 'Sales & Quotations', ar: 'المبيعات وعروض الأسعار' },
  { key: 'engineering', en: 'Engineering & Design', ar: 'الهندسة والتصميم' },
  { key: 'installation', en: 'Installation & Service', ar: 'التركيب والصيانة' },
  { key: 'office', en: 'Accounts & Office', ar: 'الحسابات والمكتب' },
] as const;

export type TeamGroup = (typeof TEAM_GROUPS)[number]['key'];

export interface TeamMember {
  name: string;
  role: string;
  team: TeamGroup;
  /** e.g. '/img/team/ahmed.webp' */
  photo?: string;
  featured?: boolean;
  email?: string;
  /** A page about this person, e.g. '/sifeddine'. */
  link?: string;
}

/** Empty slot for a person still to be added. */
const slot = (team: TeamGroup): TeamMember => ({ name: '', role: '', team });

export const TEAM: TeamMember[] = [
  // ----- Management -----
  slot('management'),
  slot('management'),
  slot('management'),

  // ----- MOI Projects -----
  { name: 'Sifeddine', role: 'MOI Project Manager', team: 'moi', featured: true, email: 'sifeddine@jamago.qa', link: '/sifeddine' },
  slot('moi'),
  slot('moi'),
  slot('moi'),
  slot('moi'),
  slot('moi'),

  // ----- Sales & Quotations -----
  slot('sales'),
  slot('sales'),
  slot('sales'),
  slot('sales'),
  slot('sales'),
  slot('sales'),

  // ----- Engineering & Design -----
  slot('engineering'),
  slot('engineering'),
  slot('engineering'),
  slot('engineering'),
  slot('engineering'),
  slot('engineering'),
  slot('engineering'),

  // ----- Installation & Service -----
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),
  slot('installation'),

  // ----- Accounts & Office -----
  slot('office'),
  slot('office'),
  slot('office'),
  slot('office'),
];
