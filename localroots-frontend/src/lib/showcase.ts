import type { BusinessDetail, Review } from './types';

export interface ShowcaseBusiness extends BusinessDetail {
  local_name: string;
  local_category: string;
  local_locality: string;
  state_code: string;
  open_label: string;
  open_label_kn: string;
  is_open_now: boolean;
  owner_name: string;
  owner_quote: string;
  photo_brief: string;
  secondary_photo?: string;
  secondary_brief?: string;
  placeholder_gradient: string;
  menu_kn?: Record<string, string>;
  sample_reviews: Review[];
}

export const SHOWCASE_BUSINESSES: ShowcaseBusiness[] = [
  {
    id: 'showcase-coastal-filter-coffee',
    slug: 'coastal-filter-coffee',
    name: 'Coastal Filter Coffee',
    local_name: 'ಕೋಸ್ಟಲ್ ಫಿಲ್ಟರ್ ಕಾಫಿ',
    local_category: 'ಆಹಾರ',
    local_locality: 'ಇಂದಿರಾನಗರ',
    state_code: 'KA',
    short_description: 'A family-run filter coffee house in Indiranagar. Fresh decoction, crisp dosa and the same recipe since 1998.',
    description: 'A family-run filter coffee house on 12th Main Road in Indiranagar. Fresh Chikmagalur estate decoction, crisp ghee masala dosa and the same brass-filter recipe our grandfather brought from Kundapura in 1998.',
    category_slug: 'food-restaurants',
    category_name: 'Food and restaurants',
    address_line: '12 12th Main Road',
    pincode: '560038',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    latitude: 12.9716,
    longitude: 77.6412,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-12-13T09:00:00Z',
    created_at: '2026-01-12T08:00:00Z',
    rating_avg: 4.8,
    rating_count: 126,
    cover_image: '/images/filter-coffee.jpg',
    distance_km: 0.4,
    phone: '+91 98765 43210',
    email: 'hello@coastalfiltercoffee.in',
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '7 AM - 9 PM',
      tue: '7 AM - 9 PM',
      wed: '7 AM - 9 PM',
      thu: '7 AM - 9 PM',
      fri: '7 AM - 9 PM',
      sat: '7 AM - 10 PM',
      sun: 'Closed',
    },
    open_label: 'Open until 9 PM',
    open_label_kn: 'ತೆರೆದಿದೆ, ರಾತ್ರಿ 9 ಗಂಟೆಯವರೆಗೆ',
    is_open_now: true,
    owner_name: 'Ramesh Shetty, owner',
    owner_quote: 'My father roasted the beans on this street before there were signs. We still grind them every morning.',
    photo_brief: 'Filter coffee · Indiranagar',
    placeholder_gradient: 'linear-gradient(155deg, #c2594e 0%, #8e2d25 100%)',
    media: [
      { id: 'm1', kind: 'image', url: '/images/filter-coffee.jpg', caption: 'Brass tumbler and davara of fresh filter coffee at dawn' },
    ],
    listings: [
      { id: 'l1', kind: 'product', name: 'Filter coffee', description: 'Chikmagalur estate Peaberry decoction, frothed in brass davara', price_inr: 40 },
      { id: 'l2', kind: 'product', name: 'Masala dosa', description: 'Crisp fermented batter with red garlic chutney and potato palya', price_inr: 85 },
      { id: 'l3', kind: 'product', name: 'Ghee pongal', description: 'Whole peppercorn, roasted cashews and warm cow ghee', price_inr: 70 },
      { id: 'l4', kind: 'product', name: 'Kesari bath', description: 'Saffron-steeped rava sweet served warm every morning', price_inr: 45 },
    ],
    menu_kn: {
      'Filter coffee': 'ಫಿಲ್ಟರ್ ಕಾಫಿ',
      'Masala dosa': 'ಮಸಾಲೆ ದೋಸೆ',
      'Ghee pongal': 'ತುಪ್ಪದ ಪೊಂಗಲ್',
      'Kesari bath': 'ಕೇಸರಿ ಬಾತ್',
    },
    sample_reviews: [
      {
        id: 'rev-1',
        rating: 5,
        title: 'Superb',
        body: 'The decoction is strong and the dosa is crisp. Worth the queue on a Sunday.',
        created_at: '2026-11-28T07:30:00Z',
        author_first_name: 'Carl',
      },
      {
        id: 'rev-2',
        rating: 5,
        title: "Tastes like my grandmother's kitchen",
        body: 'Honest food, kind people, fair prices.',
        created_at: '2026-11-26T09:15:00Z',
        author_first_name: 'Anita',
      },
    ],
  },
  {
    id: 'showcase-loom-and-thread',
    slug: 'loom-and-thread-studio',
    name: 'Loom and Thread Studio',
    local_name: 'ಲೂಮ್ ಅಂಡ್ ಥ್ರೆಡ್ ಸ್ಟುಡಿಯೋ',
    local_category: 'ಬಟ್ಟೆ',
    local_locality: 'ಕೋರಮಂಗಲ',
    state_code: 'KA',
    short_description: 'Handwoven Ilkal, Molakalmuru and cotton sarees sourced directly from weaver cooperatives in North Karnataka.',
    description: 'An intimate handloom boutique in Koramangala working directly with forty family looms in Ilkal and Molakalmuru. Natural dyes, honest weaves, and alterations tailored right at the counter.',
    category_slug: 'clothing-fashion',
    category_name: 'Clothing and fashion',
    address_line: '84 4th Block, 80 Feet Road',
    pincode: '560034',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'Koramangala',
    latitude: 12.9352,
    longitude: 77.6245,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-12-09T11:00:00Z',
    created_at: '2026-02-01T08:00:00Z',
    rating_avg: 4.7,
    rating_count: 74,
    cover_image: '/images/bagru.jpg',
    distance_km: 1.3,
    phone: '+91 98450 22190',
    email: 'studio@loomandthread.in',
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '10 AM - 8 PM',
      tue: '10 AM - 8 PM',
      wed: '10 AM - 8 PM',
      thu: '10 AM - 8 PM',
      fri: '10 AM - 8 PM',
      sat: '10 AM - 8:30 PM',
      sun: '11 AM - 6 PM',
    },
    open_label: 'Opens at 10 AM',
    open_label_kn: 'ಬೆಳಿಗ್ಗೆ 10ಕ್ಕೆ ತೆರೆಯುತ್ತದೆ',
    is_open_now: false,
    owner_name: 'Kavitha Deshpande, founder',
    owner_quote: 'Every saree carries the name of the loom and the village that spun its border.',
    photo_brief: 'Folded Ilkal and handwoven silk sarees in rani pink and indigo on teak shelves',
    placeholder_gradient: 'linear-gradient(155deg, #e786b4 0%, #c0286b 100%)',
    media: [
      { id: 'm2', kind: 'image', url: '/images/bagru.jpg', caption: 'Hand-printed natural indigo and madder textiles' },
    ],
    listings: [
      { id: 'lt1', kind: 'product', name: 'Ilkal cotton saree', description: 'Traditional tope teni pallu woven by Dharwad artisans', price_inr: 2850 },
      { id: 'lt2', kind: 'product', name: 'Natural indigo dupatta', description: 'Hand-block printed in Bagru on unbleached chanderi', price_inr: 1450 },
      { id: 'lt3', kind: 'service', name: 'Blouse tailoring', description: 'Custom fitted handloom blouse stitched in 3 days', price_inr: 950 },
    ],
    menu_kn: {
      'Ilkal cotton saree': 'ಇಳಕಲ್ ಕಾಟನ್ ಸೀರೆ',
      'Natural indigo dupatta': 'ನೈಸರ್ಗಿಕ ನೀಲಿ ದುಪಟ್ಟ',
      'Blouse tailoring': 'ರವಿಕೆ ಹೊಲಿಗೆ',
    },
    sample_reviews: [
      { id: 'rev-3', rating: 5, title: 'Genuine handloom', body: 'They actually know the weavers personally. Softest cotton I own.', created_at: '2026-11-19T14:00:00Z', author_first_name: 'Meera' },
    ],
  },
  {
    id: 'showcase-quickfix-mobile',
    slug: 'quickfix-mobile-repair',
    name: 'QuickFix Mobile Repair',
    local_name: 'ಕ್ವಿಕ್‌ಫಿಕ್ಸ್ ಮೊಬೈಲ್ ರಿಪೇರಿ',
    local_category: 'ಸೇವೆಗಳು',
    local_locality: 'ಜಯನಗರ',
    state_code: 'KA',
    short_description: 'Honest screen, battery and board-level repairs done in front of you with transparent part prices.',
    description: 'Neighborhood electronics repair bench serving Jayanagar since 2014. Every repair is quoted before work begins, done transparently at the counter, and backed by a 90-day warranty.',
    category_slug: 'services',
    category_name: 'Local services',
    address_line: '27 9th Main, 4th Block',
    pincode: '560011',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'Jayanagar',
    latitude: 12.925,
    longitude: 77.5938,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-11-21T10:30:00Z',
    created_at: '2026-03-04T08:00:00Z',
    rating_avg: 4.5,
    rating_count: 58,
    cover_image: null,
    distance_km: 0.9,
    phone: '+91 99001 77421',
    email: null,
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '10 AM - 8 PM',
      tue: '10 AM - 8 PM',
      wed: '10 AM - 8 PM',
      thu: '10 AM - 8 PM',
      fri: '10 AM - 8 PM',
      sat: '10 AM - 8 PM',
      sun: 'Closed',
    },
    open_label: 'Open until 8 PM',
    open_label_kn: 'ರಾತ್ರಿ 8 ಗಂಟೆಯವರೆಗೆ ತೆರೆದಿದೆ',
    is_open_now: true,
    owner_name: 'Prakash Nair, technician',
    owner_quote: 'A phone that lasts two extra years is better than a new one every season.',
    photo_brief: 'Technician repairing a motherboard at a sunlit wooden bench',
    placeholder_gradient: 'linear-gradient(155deg, #98a0f0 0%, #5058c4 100%)',
    media: [],
    listings: [
      { id: 'qf1', kind: 'service', name: 'Original battery swap', description: 'Same-hour replacement with 90-day warranty', price_inr: 1200 },
      { id: 'qf2', kind: 'service', name: 'Screen replacement', description: 'OEM-grade display calibrated at the bench', price_inr: 3400 },
    ],
    sample_reviews: [
      { id: 'rev-4', rating: 5, title: 'Fixed in 40 minutes', body: 'Fair pricing and explained the exact charging port issue without upselling.', created_at: '2026-11-15T16:20:00Z', author_first_name: 'Rohan' },
    ],
  },
  {
    id: 'showcase-green-basket',
    slug: 'green-basket-grocers',
    name: 'Green Basket Grocers',
    local_name: 'ಗ್ರೀನ್ ಬಾಸ್ಕೆಟ್ ಗ್ರೋಸರ್ಸ್',
    local_category: 'ದಿನಸಿ',
    local_locality: 'ಎಚ್‌ಎಸ್‌ಆರ್ ಲೇಔಟ್',
    state_code: 'KA',
    short_description: 'Cold-pressed oils, Malnad pepper, unpolished millets and seasonal produce from Mandya farmers.',
    description: 'Third-generation family provision store bringing unpolished ragi, red rice, cold-pressed groundnut oil and fresh morning vegetables directly from Mandya and Hassan farms.',
    category_slug: 'groceries',
    category_name: 'Groceries and daily needs',
    address_line: '108 27th Main, Sector 1',
    pincode: '560102',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'HSR Layout',
    latitude: 12.9121,
    longitude: 77.6446,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-12-01T12:00:00Z',
    created_at: '2026-03-19T08:00:00Z',
    rating_avg: 4.6,
    rating_count: 91,
    cover_image: null,
    distance_km: 2.1,
    phone: '+91 98802 11904',
    email: null,
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '6:30 AM - 10 PM',
      tue: '6:30 AM - 10 PM',
      wed: '6:30 AM - 10 PM',
      thu: '6:30 AM - 10 PM',
      fri: '6:30 AM - 10 PM',
      sat: '6:30 AM - 10 PM',
      sun: '7 AM - 9 PM',
    },
    open_label: 'Open until 10 PM',
    open_label_kn: 'ರಾತ್ರಿ 10 ಗಂಟೆಯವರೆಗೆ ತೆರೆದಿದೆ',
    is_open_now: true,
    owner_name: 'Srinivas Rao, grocer',
    owner_quote: 'We still measure grains in brass seers and know which farm every sack arrived from.',
    photo_brief: 'Burlap sacks of turmeric, lentils and rice with brass scoops',
    placeholder_gradient: 'linear-gradient(155deg, #52c38f 0%, #157452 100%)',
    media: [],
    listings: [
      { id: 'gb1', kind: 'product', name: 'Cold-pressed groundnut oil (1L)', description: 'Wood-ghani pressed weekly in Tumakuru', price_inr: 340 },
      { id: 'gb2', kind: 'product', name: 'Unpolished finger millet (1kg)', description: 'Mandya organic ragi', price_inr: 95 },
    ],
    sample_reviews: [
      { id: 'rev-5', rating: 5, title: 'Best spices in HSR', body: 'Their Byadagi chillies and fresh filter coffee powder smell incredible.', created_at: '2026-11-12T10:00:00Z', author_first_name: 'Deepa' },
    ],
  },
  {
    id: 'showcase-channapatna-toys',
    slug: 'channapatna-toy-house',
    name: 'Channapatna Toy House',
    local_name: 'ಚನ್ನಪಟ್ಟಣ ಟಾಯ್ ಹೌಸ್',
    local_category: 'ಕರಕುಶಲ',
    local_locality: 'ಬಸವನಗುಡಿ',
    state_code: 'KA',
    short_description: 'Hand-turned ivory-wood toys coloured with vegetable lacquer by GI-certified Channapatna craftspeople.',
    description: 'Showcasing child-safe wooden tops, stacking dolls and heirloom board games crafted from sustainable hale wood and tinted purely with turmeric, indigo and kumkum lacquer.',
    category_slug: 'handicrafts',
    category_name: 'Handicrafts and artisans',
    address_line: '45 DVG Road, Gandhi Bazaar',
    pincode: '560004',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'Basavanagudi',
    latitude: 12.9438,
    longitude: 77.5712,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-12-05T15:00:00Z',
    created_at: '2026-04-02T08:00:00Z',
    rating_avg: 4.9,
    rating_count: 43,
    cover_image: '/images/channapatna.jpg',
    distance_km: 3.4,
    phone: '+91 98456 88320',
    email: null,
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '10:30 AM - 7 PM',
      tue: '10:30 AM - 7 PM',
      wed: '10:30 AM - 7 PM',
      thu: '10:30 AM - 7 PM',
      fri: '10:30 AM - 7 PM',
      sat: '10 AM - 8 PM',
      sun: '11 AM - 6 PM',
    },
    open_label: 'Open until 7 PM',
    open_label_kn: 'ಸಂಜೆ 7 ಗಂಟೆಯವರೆಗೆ ತೆರೆದಿದೆ',
    is_open_now: true,
    owner_name: 'Nagaraj Acharya, master turner',
    owner_quote: 'It is lac, not paint — heat, resin and turmeric polished on a spinning lathe.',
    photo_brief: 'Lacquered Channapatna wooden toys on a sunlit workbench',
    placeholder_gradient: 'linear-gradient(155deg, #f3c862 0%, #c18312 100%)',
    media: [
      { id: 'm3', kind: 'image', url: '/images/channapatna.jpg', caption: 'Hand-turned lacquered toys made with natural vegetable dyes' },
    ],
    listings: [
      { id: 'ct1', kind: 'product', name: 'Stacking rainbow rings', description: 'Six hand-turned ivory-wood rings with vegetable lacquer', price_inr: 480 },
      { id: 'ct2', kind: 'product', name: 'Spinning top trio', description: 'Turmeric, madder and indigo lacquered lagori tops', price_inr: 290 },
    ],
    menu_kn: {
      'Stacking rainbow rings': 'ಮರದ ಉಂಗುರ ಆಟಿಕೆ',
      'Spinning top trio': 'ಬುಗುರಿ ಜೋಡಿ',
    },
    sample_reviews: [
      { id: 'rev-6', rating: 5, title: 'Zero plastic, pure joy', body: 'Bought gifts for my niece — the lacquer finish is smooth and vibrant.', created_at: '2026-11-08T18:00:00Z', author_first_name: 'Vikram' },
    ],
  },
  {
    id: 'showcase-lakeside-wellness',
    slug: 'lakeside-wellness-clinic',
    name: 'Lakeside Wellness Clinic',
    local_name: 'ಲೇಕ್‌ಸೈಡ್ ವೆಲ್‌ನೆಸ್ ಕ್ಲಿನಿಕ್',
    local_category: 'ಆರೋಗ್ಯ',
    local_locality: 'ವೈಟ್‌ಫೀಲ್ಡ್',
    state_code: 'KA',
    short_description: 'Classical Kerala Ayurveda consultations, herbal formulations and calm therapeutic abhyanga care.',
    description: 'Led by Dr. Rekha Menon, offering unhurried Ayurvedic consultations, seasonal panchakarma programmes and freshly prepared herbal decoctions.',
    category_slug: 'health-wellness',
    category_name: 'Health and wellness',
    address_line: '61 Palm Meadows Road',
    pincode: '560066',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    locality: 'Whitefield',
    latitude: 12.9698,
    longitude: 77.7499,
    verification_status: 'verified',
    is_verified: true,
    verified_at: '2026-12-10T10:00:00Z',
    created_at: '2026-04-15T08:00:00Z',
    rating_avg: 4.4,
    rating_count: 37,
    cover_image: null,
    distance_km: 6.8,
    phone: '+91 97400 55612',
    email: null,
    website_url: null,
    social_links: {},
    opening_hours: {
      mon: '9 AM - 6 PM',
      tue: '9 AM - 6 PM',
      wed: '9 AM - 6 PM',
      thu: '9 AM - 6 PM',
      fri: '9 AM - 6 PM',
      sat: '9 AM - 2 PM',
      sun: 'Closed',
    },
    open_label: 'Opens at 9 AM',
    open_label_kn: 'ಬೆಳಿಗ್ಗೆ 9ಕ್ಕೆ ತೆರೆಯುತ್ತದೆ',
    is_open_now: false,
    owner_name: 'Dr. Rekha Menon',
    owner_quote: 'Good care listens longer than it prescribes.',
    photo_brief: 'Ayurvedic apothecary bottles, fresh neem and brass mortar',
    placeholder_gradient: 'linear-gradient(155deg, #4daaa4 0%, #1c5a6c 100%)',
    media: [],
    listings: [
      { id: 'lw1', kind: 'service', name: 'Ayurvedic consultation', description: '45-minute first consultation and seasonal plan', price_inr: 600 },
    ],
    sample_reviews: [],
  },
];

export interface StoryItem {
  slug: string;
  state: string;
  stateCode: string;
  readTime: string;
  title: string;
  excerpt: string;
  byline: string;
  image?: string;
  gradient: string;
  lead?: boolean;
  body: string[];
}

export const STORIES: StoryItem[] = [
  {
    slug: 'last-block-printers-of-bagru',
    state: 'Rajasthan',
    stateCode: 'RJ',
    readTime: '6 min read',
    title: 'The last block-printers of Bagru',
    excerpt: 'Along the dusty banks of the Sanjaria river, thirty families still boil pomegranate rinds, rust iron and indigo leaves in copper vats.',
    byline: 'Words by Meera Iyer, photographs by Arjun Rao',
    image: '/images/bagru.jpg',
    gradient: 'linear-gradient(145deg, #c77667 0%, #6e2d29 100%)',
    lead: true,
    body: [
      'Every morning before seven, the narrow courtyard behind Chippa Mohalla fills with the earthy scent of harda-soaked cotton and warm clay mud resist called dabu.',
      'Master printer Ganesh Chhipa lifts a hand-carved teak block soaked in natural indigo and presses it with a rhythmic thump of his palm. One misaligned repeat shows in a heartbeat.',
      'By documenting these workshops directly alongside verified shop locations, LocalRoots helps travellers and buyers reach the family courtyard itself rather than third-party middlemen.',
    ],
  },
  {
    slug: 'channapatna-toys-are-lac-not-paint',
    state: 'Karnataka',
    stateCode: 'KA',
    readTime: '4 min read',
    title: 'Why Channapatna toys are lac, not paint',
    excerpt: 'Inside the spinning lathe workshops halfway between Bengaluru and Mysuru.',
    byline: 'Words by Siddharth Kulkarni',
    image: '/images/channapatna.jpg',
    gradient: 'linear-gradient(145deg, #f3c862 0%, #b87b12 100%)',
    body: [
      'When you hold a Channapatna spinning top against the sun, its gloss does not come from synthetic varnish — it comes from heated natural resin pressed against spinning hale wood with a dried screw-pine leaf.',
      'Turmeric gives yellow, indigo gives deep blue, and kumkum gives festive vermilion. Generations of artisans keep the craft completely child-safe.',
    ],
  },
  {
    slug: 'breakfast-map-of-madurai',
    state: 'Tamil Nadu',
    stateCode: 'TN',
    readTime: '5 min read',
    title: 'A breakfast map of Madurai',
    excerpt: 'From 5:30 AM pillowy idlis to steaming brass tumblers of degree coffee near the East Tower.',
    byline: 'Words by Ananya Krishnan',
    image: '/images/kerala.jpg',
    gradient: 'linear-gradient(145deg, #4cb4ae 0%, #0d625e 100%)',
    body: [
      'Long before the morning jasmine garland auction winds down around Meenakshi Amman temple, granite wet-grinders hum inside tiny tiled kitchens.',
      'Follow the banana-leaf stalls in West Masi Street and you will taste four distinct chutneys paired with hot kari dosai and frothy jigarthanda by afternoon.',
    ],
  },
];

export interface ArtisanItem {
  id: string;
  name: string;
  craft: string;
  place: string;
  stateCode: string;
  actionLabel: string;
  bio: string;
  initials: string;
  ringGradient: string;
  image?: string;
}

export const ARTISANS: ArtisanItem[] = [
  {
    id: 'savitri-devi',
    name: 'Savitri Devi',
    craft: 'Ikat weaver, Pochampally',
    place: 'Bhoodan Pochampally, Telangana',
    stateCode: 'TG',
    actionLabel: 'Meet Savitri',
    bio: 'Third-generation double-ikat weaver tying resist knots by hand across silk warp and weft threads before a single shuttle passes.',
    initials: 'SD',
    ringGradient: 'linear-gradient(155deg, #f3d277 0%, #c88e1d 100%)',
  },
  {
    id: 'mohammed-rafiq',
    name: 'Mohammed Rafiq',
    craft: 'Bidriware, Bidar',
    place: 'Old City, Bidar, Karnataka',
    stateCode: 'KA',
    actionLabel: 'Meet Mohammed',
    bio: 'Master metalworker inlaying pure silver wire into blackened zinc-copper alloy vessels using the mineral-rich soil of Bidar Fort.',
    initials: 'MR',
    ringGradient: 'linear-gradient(155deg, #98a0f0 0%, #4b53b5 100%)',
  },
  {
    id: 'lakshmi-narayan',
    name: 'Lakshmi Narayan',
    craft: 'Madhubani painter, Madhubani',
    place: 'Ranti Village, Bihar',
    stateCode: 'BR',
    actionLabel: 'Meet Lakshmi',
    bio: 'Uses bamboo twigs and natural pigments from lamp soot, marigold petals and indigo to narrate Mithila folklore on handmade cotton paper.',
    initials: 'LN',
    ringGradient: 'linear-gradient(155deg, #e5998c 0%, #a53d34 100%)',
  },
  {
    id: 'gurpreet-kaur',
    name: 'Gurpreet Kaur',
    craft: 'Phulkari embroidery, Patiala',
    place: 'Tripuri Town, Punjab',
    stateCode: 'PB',
    actionLabel: 'Meet Gurpreet',
    bio: 'Leads a collective of twenty-two women embroidering dense geometric bagh patterns on hand-spun khaddar shawls.',
    initials: 'GK',
    ringGradient: 'linear-gradient(155deg, #74d1cb 0%, #107b76 100%)',
  },
];

// Realistic India-wide map dot seeds so the India map glows with category-coloured pins immediately,
// and real database records appear on top with live interactive links.
export interface MapDotPlace {
  id: string;
  slug?: string;
  name: string;
  categorySlug: string;
  stateCode: string;
  city: string;
  lat: number;
  lng: number;
  rating: number;
  verified: boolean;
  distanceKm?: number;
}

export const INDIA_MAP_SEED_DOTS: MapDotPlace[] = [
  // Karnataka (dense cluster around Bengaluru + Mysuru + Hampi + Mangaluru)
  { id: 'd-ka-1', slug: 'coastal-filter-coffee', name: 'Coastal Filter Coffee', categorySlug: 'food-restaurants', stateCode: 'KA', city: 'Bengaluru', lat: 12.9716, lng: 77.6412, rating: 4.8, verified: true, distanceKm: 0.4 },
  { id: 'd-ka-2', slug: 'loom-and-thread-studio', name: 'Loom and Thread Studio', categorySlug: 'clothing-fashion', stateCode: 'KA', city: 'Bengaluru', lat: 12.9352, lng: 77.6245, rating: 4.7, verified: true, distanceKm: 1.3 },
  { id: 'd-ka-3', slug: 'quickfix-mobile-repair', name: 'QuickFix Mobile Repair', categorySlug: 'services', stateCode: 'KA', city: 'Bengaluru', lat: 12.925, lng: 77.5938, rating: 4.5, verified: true, distanceKm: 0.9 },
  { id: 'd-ka-4', slug: 'green-basket-grocers', name: 'Green Basket Grocers', categorySlug: 'groceries', stateCode: 'KA', city: 'Bengaluru', lat: 12.9121, lng: 77.6446, rating: 4.6, verified: true, distanceKm: 2.1 },
  { id: 'd-ka-5', slug: 'channapatna-toy-house', name: 'Channapatna Toy House', categorySlug: 'handicrafts', stateCode: 'KA', city: 'Bengaluru', lat: 12.9438, lng: 77.5712, rating: 4.9, verified: true, distanceKm: 3.4 },
  { id: 'd-ka-6', slug: 'lakeside-wellness-clinic', name: 'Lakeside Wellness Clinic', categorySlug: 'health-wellness', stateCode: 'KA', city: 'Bengaluru', lat: 12.9698, lng: 77.7499, rating: 4.4, verified: true, distanceKm: 6.8 },
  { id: 'd-ka-7', name: 'Mysuru Silk Weaver Co-op', categorySlug: 'clothing-fashion', stateCode: 'KA', city: 'Mysuru', lat: 12.2958, lng: 76.6394, rating: 4.8, verified: true },
  { id: 'd-ka-8', name: 'Hampi Stone Chariot Trail', categorySlug: 'tourism-hotspots', stateCode: 'KA', city: 'Hampi', lat: 15.335, lng: 76.46, rating: 4.9, verified: true },
  { id: 'd-ka-9', name: 'Karavali Spice Depot', categorySlug: 'groceries', stateCode: 'KA', city: 'Mangaluru', lat: 12.9141, lng: 74.856, rating: 4.6, verified: true },
  { id: 'd-ka-10', name: 'Bidar Silver Craft Studio', categorySlug: 'handicrafts', stateCode: 'KA', city: 'Bidar', lat: 17.9104, lng: 77.5199, rating: 4.9, verified: true },
  { id: 'd-ka-11', name: 'Dharwad Peda House', categorySlug: 'food-restaurants', stateCode: 'KA', city: 'Hubballi', lat: 15.3647, lng: 75.124, rating: 4.7, verified: true },
  { id: 'd-ka-12', name: 'Malnad Coffee Roasters', categorySlug: 'food-restaurants', stateCode: 'KA', city: 'Chikkamagaluru', lat: 13.3161, lng: 75.772, rating: 4.8, verified: true },
  { id: 'd-ka-13', name: 'Belagavi Tech Care', categorySlug: 'electronics-repair', stateCode: 'KA', city: 'Belagavi', lat: 15.8497, lng: 74.4977, rating: 4.3, verified: false },
  { id: 'd-ka-14', name: 'Udupi Heritage Kitchen', categorySlug: 'food-restaurants', stateCode: 'KA', city: 'Udupi', lat: 13.3409, lng: 74.7421, rating: 4.8, verified: true },
  { id: 'd-ka-15', name: 'Kinnal Toy Guild', categorySlug: 'handicrafts', stateCode: 'KA', city: 'Koppal', lat: 15.3547, lng: 76.1548, rating: 4.7, verified: true },
  { id: 'd-ka-16', name: 'Coorg Honey & Spices', categorySlug: 'groceries', stateCode: 'KA', city: 'Madikeri', lat: 12.4244, lng: 75.7382, rating: 4.6, verified: true },
  { id: 'd-ka-17', name: 'Ilkal Loom Guild', categorySlug: 'clothing-fashion', stateCode: 'KA', city: 'Bagalkot', lat: 16.0772, lng: 76.1225, rating: 4.9, verified: true },
  { id: 'd-ka-18', name: 'Kalaburagi Audio & Repair', categorySlug: 'electronics-repair', stateCode: 'KA', city: 'Kalaburagi', lat: 17.3297, lng: 76.8343, rating: 4.2, verified: false },
  { id: 'd-ka-19', name: 'Shivamogga Ayurveda Care', categorySlug: 'health-wellness', stateCode: 'KA', city: 'Shivamogga', lat: 13.9299, lng: 75.5681, rating: 4.5, verified: true },
  { id: 'd-ka-20', name: 'Badami Cave Guides', categorySlug: 'tourism-hotspots', stateCode: 'KA', city: 'Badami', lat: 15.9149, lng: 75.6768, rating: 4.8, verified: true },

  // Rajasthan
  { id: 'd-rj-1', name: 'Bagru Dabu Print House', categorySlug: 'handicrafts', stateCode: 'RJ', city: 'Jaipur', lat: 26.814, lng: 75.545, rating: 4.9, verified: true },
  { id: 'd-rj-2', name: 'Johari Bazaar Blue Pottery', categorySlug: 'handicrafts', stateCode: 'RJ', city: 'Jaipur', lat: 26.922, lng: 75.826, rating: 4.8, verified: true },
  { id: 'd-rj-3', name: 'Surya Nagri Spice House', categorySlug: 'groceries', stateCode: 'RJ', city: 'Jodhpur', lat: 26.2389, lng: 73.0243, rating: 4.7, verified: true },
  { id: 'd-rj-4', name: 'Lake City Miniature Studio', categorySlug: 'handicrafts', stateCode: 'RJ', city: 'Udaipur', lat: 24.5854, lng: 73.7125, rating: 4.9, verified: true },
  { id: 'd-rj-5', name: 'Jaisalmer Desert Walks', categorySlug: 'tourism-hotspots', stateCode: 'RJ', city: 'Jaisalmer', lat: 26.9157, lng: 70.9083, rating: 4.6, verified: true },
  { id: 'd-rj-6', name: 'Bikaner Bhujia Kitchen', categorySlug: 'food-restaurants', stateCode: 'RJ', city: 'Bikaner', lat: 28.0229, lng: 73.3119, rating: 4.7, verified: true },
  { id: 'd-rj-7', name: 'Sanganer Block Cloth', categorySlug: 'clothing-fashion', stateCode: 'RJ', city: 'Jaipur', lat: 26.824, lng: 75.79, rating: 4.5, verified: true },

  // Kerala
  { id: 'd-kl-1', name: 'Fort Kochi Spice Arcade', categorySlug: 'groceries', stateCode: 'KL', city: 'Kochi', lat: 9.9658, lng: 76.2421, rating: 4.8, verified: true },
  { id: 'd-kl-2', name: 'Alleppey Country Boats', categorySlug: 'tourism-hotspots', stateCode: 'KL', city: 'Alappuzha', lat: 9.4981, lng: 76.3388, rating: 4.9, verified: true },
  { id: 'd-kl-3', name: 'Malabar Parotta Corner', categorySlug: 'food-restaurants', stateCode: 'KL', city: 'Kozhikode', lat: 11.2588, lng: 75.7804, rating: 4.8, verified: true },
  { id: 'd-kl-4', name: 'Kottakkal Herbal Care', categorySlug: 'health-wellness', stateCode: 'KL', city: 'Thrissur', lat: 10.5276, lng: 76.2144, rating: 4.7, verified: true },
  { id: 'd-kl-5', name: 'Balaramapuram Kasavu Loom', categorySlug: 'clothing-fashion', stateCode: 'KL', city: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366, rating: 4.8, verified: true },

  // Tamil Nadu
  { id: 'd-tn-1', name: 'East Tower Idli Shop', categorySlug: 'food-restaurants', stateCode: 'TN', city: 'Madurai', lat: 9.9252, lng: 78.1198, rating: 4.9, verified: true },
  { id: 'd-tn-2', name: 'Mylapore Brass & Filter', categorySlug: 'food-restaurants', stateCode: 'TN', city: 'Chennai', lat: 13.0339, lng: 80.2676, rating: 4.7, verified: true },
  { id: 'd-tn-3', name: 'Kanchi Loom House', categorySlug: 'clothing-fashion', stateCode: 'TN', city: 'Kanchipuram', lat: 12.8342, lng: 79.7036, rating: 4.9, verified: true },
  { id: 'd-tn-4', name: 'Swamimalai Bronze Works', categorySlug: 'handicrafts', stateCode: 'TN', city: 'Thanjavur', lat: 10.787, lng: 79.1378, rating: 4.8, verified: true },
  { id: 'd-tn-5', name: 'Coimbatore Cotton Repair', categorySlug: 'services', stateCode: 'TN', city: 'Coimbatore', lat: 11.0168, lng: 76.9558, rating: 4.5, verified: true },
  { id: 'd-tn-6', name: 'Nilgiri Tea Estates', categorySlug: 'groceries', stateCode: 'TN', city: 'Ooty', lat: 11.4102, lng: 76.695, rating: 4.7, verified: true },

  // West Bengal & East
  { id: 'd-wb-1', name: 'Kumartuli Clay Studio', categorySlug: 'handicrafts', stateCode: 'WB', city: 'Kolkata', lat: 22.6001, lng: 88.3627, rating: 4.9, verified: true },
  { id: 'd-wb-2', name: 'Ballygunge Sweet House', categorySlug: 'food-restaurants', stateCode: 'WB', city: 'Kolkata', lat: 22.527, lng: 88.365, rating: 4.8, verified: true },
  { id: 'd-wb-3', name: 'Shantiniketan Kantha', categorySlug: 'clothing-fashion', stateCode: 'WB', city: 'Bolpur', lat: 23.6739, lng: 87.6851, rating: 4.7, verified: true },
  { id: 'd-wb-4', name: 'Darjeeling First Flush', categorySlug: 'groceries', stateCode: 'WB', city: 'Darjeeling', lat: 27.041, lng: 88.2663, rating: 4.8, verified: true },
  { id: 'd-od-1', name: 'Raghurajpur Pattachitra', categorySlug: 'handicrafts', stateCode: 'OD', city: 'Puri', lat: 19.8135, lng: 85.8312, rating: 4.9, verified: true },
  { id: 'd-as-1', name: 'Sualkuchi Muga Silk', categorySlug: 'clothing-fashion', stateCode: 'AS', city: 'Guwahati', lat: 26.1445, lng: 91.7362, rating: 4.8, verified: true },
  { id: 'd-br-1', name: 'Mithila Folk Art Guild', categorySlug: 'handicrafts', stateCode: 'BR', city: 'Madhubani', lat: 26.3537, lng: 86.0717, rating: 4.9, verified: true },

  // West & Central
  { id: 'd-mh-1', name: 'Kala Ghoda Bookbinders', categorySlug: 'services', stateCode: 'MH', city: 'Mumbai', lat: 18.9281, lng: 72.8321, rating: 4.6, verified: true },
  { id: 'd-mh-2', name: 'Deccan Bakery & Bun', categorySlug: 'food-restaurants', stateCode: 'MH', city: 'Pune', lat: 18.5204, lng: 73.8567, rating: 4.8, verified: true },
  { id: 'd-mh-3', name: 'Kolhapur Leather Craft', categorySlug: 'clothing-fashion', stateCode: 'MH', city: 'Kolhapur', lat: 16.705, lng: 74.2433, rating: 4.7, verified: true },
  { id: 'd-mh-4', name: 'Nagpur Orange Co-op', categorySlug: 'groceries', stateCode: 'MH', city: 'Nagpur', lat: 21.1458, lng: 79.0882, rating: 4.5, verified: true },
  { id: 'd-gj-1', name: 'Ajrakhpur Block Studio', categorySlug: 'handicrafts', stateCode: 'GJ', city: 'Bhuj', lat: 23.242, lng: 69.6669, rating: 4.9, verified: true },
  { id: 'd-gj-2', name: 'Manek Chowk Night Kitchen', categorySlug: 'food-restaurants', stateCode: 'GJ', city: 'Ahmedabad', lat: 23.0225, lng: 72.5714, rating: 4.7, verified: true },
  { id: 'd-gj-3', name: 'Patan Patola House', categorySlug: 'clothing-fashion', stateCode: 'GJ', city: 'Patan', lat: 23.8493, lng: 72.1266, rating: 4.8, verified: true },
  { id: 'd-ga-1', name: 'Fontainhas Tile Works', categorySlug: 'handicrafts', stateCode: 'GA', city: 'Panaji', lat: 15.4989, lng: 73.8278, rating: 4.7, verified: true },
  { id: 'd-mp-1', name: 'Maheshwar Loom Guild', categorySlug: 'clothing-fashion', stateCode: 'MP', city: 'Indore', lat: 22.7196, lng: 75.8577, rating: 4.8, verified: true },
  { id: 'd-mp-2', name: 'Bhopal Care Electronics', categorySlug: 'electronics-repair', stateCode: 'MP', city: 'Bhopal', lat: 23.2599, lng: 77.4126, rating: 4.4, verified: true },
  { id: 'd-tg-1', name: 'Pochampally Ikat Looms', categorySlug: 'clothing-fashion', stateCode: 'TG', city: 'Hyderabad', lat: 17.385, lng: 78.4867, rating: 4.9, verified: true },
  { id: 'd-ap-1', name: 'Kondapalli Toy Makers', categorySlug: 'handicrafts', stateCode: 'AP', city: 'Vijayawada', lat: 16.5062, lng: 80.648, rating: 4.7, verified: true },
  { id: 'd-ap-2', name: 'Araku Coffee Collective', categorySlug: 'groceries', stateCode: 'AP', city: 'Visakhapatnam', lat: 17.6868, lng: 83.2185, rating: 4.8, verified: true },

  // North
  { id: 'd-dl-1', name: 'Chandni Chowk Spice Lane', categorySlug: 'groceries', stateCode: 'DL', city: 'Delhi', lat: 28.6562, lng: 77.241, rating: 4.7, verified: true },
  { id: 'd-dl-2', name: 'Hauz Khas Watch Repair', categorySlug: 'electronics-repair', stateCode: 'DL', city: 'Delhi', lat: 28.5494, lng: 77.2001, rating: 4.6, verified: true },
  { id: 'd-up-1', name: 'Banarasi Zari Looms', categorySlug: 'clothing-fashion', stateCode: 'UP', city: 'Varanasi', lat: 25.3176, lng: 82.9739, rating: 4.9, verified: true },
  { id: 'd-up-2', name: 'Chowk Chikankari House', categorySlug: 'clothing-fashion', stateCode: 'UP', city: 'Lucknow', lat: 26.8467, lng: 80.9462, rating: 4.8, verified: true },
  { id: 'd-up-3', name: 'Taj Heritage Marble', categorySlug: 'handicrafts', stateCode: 'UP', city: 'Agra', lat: 27.1767, lng: 78.0081, rating: 4.5, verified: true },
  { id: 'd-pb-1', name: 'Patiala Phulkari Circle', categorySlug: 'clothing-fashion', stateCode: 'PB', city: 'Patiala', lat: 30.3398, lng: 76.3869, rating: 4.8, verified: true },
  { id: 'd-pb-2', name: 'Amritsar Copper Bazaar', categorySlug: 'handicrafts', stateCode: 'PB', city: 'Amritsar', lat: 31.634, lng: 74.8723, rating: 4.7, verified: true },
  { id: 'd-hp-1', name: 'Kullu Shawl Co-op', categorySlug: 'clothing-fashion', stateCode: 'HP', city: 'Kullu', lat: 31.9579, lng: 77.1095, rating: 4.8, verified: true },
  { id: 'd-ut-1', name: 'Rishikesh Yoga & Herbs', categorySlug: 'health-wellness', stateCode: 'UT', city: 'Rishikesh', lat: 30.0869, lng: 78.2676, rating: 4.7, verified: true },
  { id: 'd-jk-1', name: 'Srinagar Papier-Mache', categorySlug: 'handicrafts', stateCode: 'JK', city: 'Srinagar', lat: 34.0837, lng: 74.7973, rating: 4.9, verified: true },
  { id: 'd-la-1', name: 'Leh Pashmina Guild', categorySlug: 'clothing-fashion', stateCode: 'LA', city: 'Leh', lat: 34.1526, lng: 77.5771, rating: 4.8, verified: true },
];
