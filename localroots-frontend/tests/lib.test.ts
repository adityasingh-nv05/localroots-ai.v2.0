import { describe, it, expect } from 'vitest';
import { toQuery, readiness, sortedHours, placeLine, inr, km } from '@/lib/format';
import { safeNext } from '@/lib/nav';
import { safeUrl, prettyHost } from '@/lib/safe';

describe('toQuery', () => {
  it('skips empty values and encodes the rest', () => {
    expect(toQuery({ q: 'filter coffee', category: '', page: undefined, verifiedOnly: false, minRating: 4 })).toBe('?q=filter+coffee&minRating=4');
    expect(toQuery({})).toBe('');
    expect(toQuery({ q: 'a&b=c' })).toBe('?q=a%26b%3Dc');
  });
});

describe('safeNext (blocks open redirects after login)', () => {
  it('allows same-site paths only', () => {
    expect(safeNext('/dashboard/new')).toBe('/dashboard/new');
    expect(safeNext('/explore?q=tea')).toBe('/explore?q=tea');
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '', null, undefined]) expect(safeNext(bad as any)).toBe('/');
    expect(safeNext('nope', '/home')).toBe('/home');
  });
});

describe('safeUrl (blocks javascript: links)', () => {
  it('only http(s)', () => {
    expect(safeUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeUrl('http://example.com')).toBe('http://example.com/');
    for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.com', 'not a url', '', null, undefined]) expect(safeUrl(bad as any)).toBeNull();
  });
  it('prettyHost', () => expect(prettyHost('https://www.example.com/x')).toBe('example.com'));
});

describe('readiness mirrors the backend verification rules', () => {
  const full = { description: 'x'.repeat(30), phone: '+919812345678', website_url: null, address_line: '1 Road', pincode: '560001', latitude: 12.9 };
  it('all done', () => expect(readiness(full, 1).every((s) => s.done)).toBe(true));
  it('flags each gap', () => {
    const missing = (o: object, imgs = 1) => readiness({ ...full, ...o }, imgs).filter((s) => !s.done).map((s) => s.label);
    expect(missing({ description: 'short' })).toEqual(['Description of at least 30 characters']);
    expect(missing({ phone: null })).toEqual(['Phone number or website']);
    expect(missing({ phone: null, website_url: 'https://x.com' })).toEqual([]);
    expect(missing({ address_line: null })).toEqual(['Street address']);
    expect(missing({ pincode: null })).toEqual(['PIN code']);
    expect(missing({ latitude: null })).toEqual(['Pin on the map']);
    expect(missing({}, 0)).toEqual(['At least one photo']);
  });
});

describe('formatting', () => {
  it('sortedHours orders Monday first', () => expect(sortedHours({ sun: 'Closed', wed: '9-5', mon: '9-5' }).map(([d]) => d)).toEqual(['mon', 'wed', 'sun']));
  it('placeLine skips duplicates and blanks', () => {
    expect(placeLine({ locality: 'Indiranagar', city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka' })).toBe('Indiranagar, Bengaluru, Bengaluru Urban, Karnataka');
    expect(placeLine({ locality: null, city: 'Mysuru', district: 'Mysuru', state: 'Karnataka' })).toBe('Mysuru, Karnataka');
  });
  it('inr and km', () => { expect(inr(1234.5)).toContain('1,234.50'); expect(inr(null)).toBe(''); expect(km(0.4)).toBe('400 m'); expect(km(12.34)).toBe('12.3 km'); });
});
