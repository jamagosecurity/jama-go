/** A person's name as stored in history fields ("Sara Ali <sara@jamago.qa>"), without the email, for display. */
export function personName(raw: string | null | undefined): string {
  return (raw ?? '').replace(/\s*<[^>]*>\s*$/, '').trim();
}
