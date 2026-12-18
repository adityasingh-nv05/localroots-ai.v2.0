export interface OpenStatus {
  isOpen: boolean;
  label: string;
  labelKn: string;
}

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

function parseClock(s: string): number | null {
  const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2] ?? '0', 10);
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function fmt12(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const min = mins % 60;
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return min === 0 ? `${h12} ${ap}` : `${h12}:${String(min).padStart(2, '0')} ${ap}`;
}

export function getOpenStatus(hours?: Record<string, string> | null, fallback?: { isOpen: boolean; label: string; labelKn: string }): OpenStatus | null {
  if (!hours || Object.keys(hours).length === 0) return fallback ?? null;
  const now = new Date();
  const key = DAY_KEYS[now.getDay()];
  const match = Object.entries(hours).find(([k]) => k.toLowerCase().slice(0, 3) === key);
  if (!match) return fallback ?? null;
  const val = match[1].trim();
  if (/closed/i.test(val)) {
    return { isOpen: false, label: 'Closed today', labelKn: 'ಇಂದು ಮುಚ್ಚಿದೆ' };
  }
  const parts = val.split(/\s*[-–—to]+\s*/i);
  if (parts.length < 2) return { isOpen: true, label: val, labelKn: val };
  const start = parseClock(parts[0]);
  const end = parseClock(parts[1]);
  if (start == null || end == null) return { isOpen: true, label: val, labelKn: val };
  const cur = now.getHours() * 60 + now.getMinutes();
  if (cur >= start && cur < end) {
    return {
      isOpen: true,
      label: `Open now, until ${fmt12(end)}`,
      labelKn: `ತೆರೆದಿದೆ, ${fmt12(end)} ವರೆಗೆ`,
    };
  }
  if (cur < start) {
    return {
      isOpen: false,
      label: `Opens at ${fmt12(start)}`,
      labelKn: `${fmt12(start)}ಕ್ಕೆ ತೆರೆಯುತ್ತದೆ`,
    };
  }
  return {
    isOpen: false,
    label: `Closed · opens ${fmt12(start)}`,
    labelKn: 'ಮುಚ್ಚಿದೆ',
  };
}
