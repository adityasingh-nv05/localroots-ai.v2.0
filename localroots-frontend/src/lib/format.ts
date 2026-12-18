export const inr = (n: number | null | undefined) => (n == null ? '' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n));
export const dateShort = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const dateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const km = (n: number | null | undefined) => (n == null ? '' : n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(1)} km`);
export function placeLine(b: { locality?: string | null; city: string; district: string; state: string }) {
  return [b.locality, b.city, b.district !== b.city ? b.district : null, b.state].filter(Boolean).join(', ');
}
/** Turn a filters object into a URL query string, skipping empty values. */
export function toQuery(params: Record<string, string | number | boolean | null | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== false) sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
}
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export function sortedHours(h: Record<string, string>) {
  return Object.entries(h ?? {}).sort(([a], [b]) => DAY_ORDER.indexOf(a.slice(0, 3).toLowerCase()) - DAY_ORDER.indexOf(b.slice(0, 3).toLowerCase()));
}
/** What a vendor still needs before a verification request is accepted (mirrors the backend rules). */
export function readiness(b: { description: string | null; phone: string | null; website_url: string | null; address_line: string | null; pincode: string | null; latitude: number | null }, imageCount: number) {
  return [
    { label: 'Description of at least 30 characters', done: (b.description?.length ?? 0) >= 30 },
    { label: 'Phone number or website', done: Boolean(b.phone || b.website_url) },
    { label: 'Street address', done: Boolean(b.address_line) },
    { label: 'PIN code', done: Boolean(b.pincode) },
    { label: 'Pin on the map', done: b.latitude != null },
    { label: 'At least one photo', done: imageCount >= 1 },
  ];
}
