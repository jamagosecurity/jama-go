import { CEO, DEPARTMENTS, TeamMember } from '../pages/about/team.data';

/** "JALEL AOUICHAOUI" / "imane faci" → "Jalel Aouichaoui" / "Imane Faci". Single letters stay capitals ("Rahul K Balan"). */
export function properName(name: string | null | undefined): string {
  return (name ?? '')
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ');
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ').trim();

/** Staff account names that differ from the About page name. */
const ALIASES: Record<string, string> = { 'yousef kotb': 'abdelraheem yousef kotb' };

let index: Map<string, string> | null = null;

function buildIndex(): Map<string, string> {
  const people: TeamMember[] = [CEO, ...DEPARTMENTS.flatMap((d) => [...(d.head ? [d.head] : []), ...d.members])];
  const full = new Map<string, string>();
  const first = new Map<string, string | null>();
  for (const p of people) {
    if (!p.photo) continue;
    const n = norm(p.name);
    full.set(n, p.photo);
    const f = n.split(' ')[0];
    first.set(f, first.has(f) ? null : p.photo); // a first name shared by two people never matches
  }
  for (const [f, photo] of first) if (photo && !full.has(f)) full.set(f, photo);
  return full;
}

/** The About-page photo for a staff member, matched by name ("Rufath" → Rufath Ahamad), or null. */
export function teamPhotoFor(name: string | null | undefined): string | null {
  if (!name) return null;
  index ??= buildIndex();
  let n = norm(name);
  n = ALIASES[n] ?? n;
  return index.get(n) ?? index.get(n.split(' ')[0]) ?? null;
}
