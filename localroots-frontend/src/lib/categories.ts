export interface CategoryMeta {
  slug: string;
  label: string;
  fullLabel: string;
  kannada: string;
  color: string;
  softBg: string;
  text: string;
  defaultCount: number;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    slug: 'food-restaurants',
    label: 'Food',
    fullLabel: 'Food and restaurants',
    kannada: 'ಆಹಾರ',
    color: '#d93d33',
    softBg: '#fae8e6',
    text: '#8f2019',
    defaultCount: 128,
  },
  {
    slug: 'groceries',
    label: 'Groceries',
    fullLabel: 'Groceries and daily needs',
    kannada: 'ದಿನಸಿ',
    color: '#20a058',
    softBg: '#e4f6ec',
    text: '#136235',
    defaultCount: 96,
  },
  {
    slug: 'clothing-fashion',
    label: 'Clothing',
    fullLabel: 'Clothing and fashion',
    kannada: 'ಬಟ್ಟೆ',
    color: '#df2f7e',
    softBg: '#fce7f1',
    text: '#961650',
    defaultCount: 74,
  },
  {
    slug: 'handicrafts',
    label: 'Handicrafts',
    fullLabel: 'Handicrafts and artisans',
    kannada: 'ಕರಕುಶಲ',
    color: '#f0a61a',
    softBg: '#fef4dd',
    text: '#8a5904',
    defaultCount: 41,
  },
  {
    slug: 'services',
    label: 'Services',
    fullLabel: 'Local services',
    kannada: 'ಸೇವೆಗಳು',
    color: '#5f6df4',
    softBg: '#ebedfe',
    text: '#2d37a8',
    defaultCount: 153,
  },
  {
    slug: 'health-wellness',
    label: 'Health',
    fullLabel: 'Health and wellness',
    kannada: 'ಆರೋಗ್ಯ',
    color: '#8f63e8',
    softBg: '#f1ebfc',
    text: '#512ea0',
    defaultCount: 62,
  },
  {
    slug: 'electronics-repair',
    label: 'Electronics',
    fullLabel: 'Electronics and repair',
    kannada: 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್',
    color: '#10b4ad',
    softBg: '#e2f7f6',
    text: '#096460',
    defaultCount: 58,
  },
  {
    slug: 'tourism-hotspots',
    label: 'Tourism',
    fullLabel: 'Tourism and hotspots',
    kannada: 'ಪ್ರವಾಸೋದ್ಯಮ',
    color: '#e6c5a0',
    softBg: '#faf1e6',
    text: '#6f4e2a',
    defaultCount: 37,
  },
  {
    slug: 'education',
    label: 'Education',
    fullLabel: 'Education and coaching',
    kannada: 'ಶಿಕ್ಷಣ',
    color: '#1c7c8c',
    softBg: '#e4f2f4',
    text: '#114f59',
    defaultCount: 24,
  },
  {
    slug: 'other',
    label: 'Other',
    fullLabel: 'Other local businesses',
    kannada: 'ಇತರೆ',
    color: '#6b7280',
    softBg: '#f1f2f4',
    text: '#374151',
    defaultCount: 12,
  },
];

const BY_SLUG = new Map(CATEGORY_LIST.map((c) => [c.slug, c]));

export function getCategoryMeta(slug: string | null | undefined): CategoryMeta {
  if (!slug) return CATEGORY_LIST[CATEGORY_LIST.length - 1];
  return (
    BY_SLUG.get(slug) ??
    (slug.includes('food')
      ? CATEGORY_LIST[0]
      : slug.includes('groc')
        ? CATEGORY_LIST[1]
        : slug.includes('cloth') || slug.includes('fashion')
          ? CATEGORY_LIST[2]
          : slug.includes('craft') || slug.includes('artisan')
            ? CATEGORY_LIST[3]
            : slug.includes('serv')
              ? CATEGORY_LIST[4]
              : slug.includes('health') || slug.includes('well')
                ? CATEGORY_LIST[5]
                : slug.includes('electr') || slug.includes('repair')
                  ? CATEGORY_LIST[6]
                  : slug.includes('tour')
                    ? CATEGORY_LIST[7]
                    : CATEGORY_LIST[CATEGORY_LIST.length - 1])
  );
}

/** The 8 primary categories featured on the India map and Explore chip strip. */
export const MAP_CATEGORIES = CATEGORY_LIST.slice(0, 8);
