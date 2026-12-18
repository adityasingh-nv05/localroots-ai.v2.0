/** Only allow http(s) links to be rendered as clickable (blocks javascript: and similar). */
export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try { const p = new URL(u); return p.protocol === 'http:' || p.protocol === 'https:' ? p.toString() : null; } catch { return null; }
}
export const prettyHost = (u: string) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };

/** Run a server fetch; if the backend is down, return a fallback and a flag instead of crashing the page. */
export async function safely<T>(fn: () => Promise<T>, fallback: T): Promise<{ data: T; failed: boolean }> {
  try { return { data: await fn(), failed: false }; } catch { return { data: fallback, failed: true }; }
}
