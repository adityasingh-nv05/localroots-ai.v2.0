// Mercator projection calibrated to @svg-maps/india (viewBox: 0 0 612 696)
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const AX = 20.934;
const BX = -1427.2782;
const AY = -1203.7085;
const BY = 838.1156;

export function projectToIndiaSvg(lat: number, lng: number): [number, number] {
  return [AX * lng + BX, AY * merc(lat) + BY];
}

// @svg-maps/india ID -> ISO 3166-2:IN uppercase code
export const SVG_TO_ISO: Record<string, string> = {
  an: 'AN', ap: 'AP', ar: 'AR', as: 'AS', br: 'BR', ch: 'CH', ct: 'CG',
  dn: 'DH', dd: 'DH', dl: 'DL', ga: 'GA', gj: 'GJ', hr: 'HR', hp: 'HP',
  jk: 'JK', jh: 'JH', ka: 'KA', kl: 'KL', ld: 'LD', mp: 'MP', mh: 'MH',
  mn: 'MN', ml: 'ML', mz: 'MZ', nl: 'NL', or: 'OD', py: 'PY', pb: 'PB',
  rj: 'RJ', sk: 'SK', tn: 'TN', tg: 'TG', tr: 'TR', up: 'UP', ut: 'UT', wb: 'WB',
};

export interface StateMeta {
  code: string;
  name: string;
  localName: string;
  scriptLang: 'kn' | 'hi' | 'ml' | 'ta' | 'bn' | 'mr' | 'gu' | 'te' | 'pa' | 'en';
  summary: string;
  image?: string;
  gradient: string;
  accentColor: string;
  placesCount: number;
  artisansCount: number;
  storiesCount: number;
  topCategoriesLabel: string;
  leadCategory: string;
  leadShare: number;
  photoBrief: string;
  center: [number, number]; // [lat, lng]
  bboxSvg: { x: number; y: number; w: number; h: number };
}

export const STATE_META: Record<string, StateMeta> = {
  KA: {
    code: 'KA', name: 'Karnataka', localName: 'ಕರ್ನಾಟಕ', scriptLang: 'kn',
    summary: 'Filter coffee houses, Ilkal and Mysore silk looms, Channapatna lacquer toys and Bidriware metalcraft.',
    image: '/images/hampi.jpg',
    gradient: 'linear-gradient(155deg, #4b53b5 0%, #7d83cf 45%, #b9bde8 100%)',
    accentColor: '#5f6df4',
    placesCount: 1204, artisansCount: 143, storiesCount: 38,
    topCategoriesLabel: 'Food 21%, Services 19%, Groceries 15%',
    leadCategory: 'Food', leadShare: 21,
    photoBrief: 'Hampi stone chariot at first light, visitors small in frame',
    center: [15.3173, 75.7139],
    bboxSvg: { x: 108, y: 432, w: 124, h: 175 },
  },
  RJ: {
    code: 'RJ', name: 'Rajasthan', localName: 'राजस्थान', scriptLang: 'hi',
    summary: 'Hand block-printers of Bagru, sandstone haveli workshops, blue pottery kilns and desert spice lanes.',
    image: '/images/rajasthan.jpg',
    gradient: 'linear-gradient(155deg, #f0ab1d 0%, #e6c675 55%, #b88b33 100%)',
    accentColor: '#f0a61a',
    placesCount: 412, artisansCount: 86, storiesCount: 24,
    topCategoriesLabel: 'Handicrafts 31%, Clothing 24%, Tourism 16%',
    leadCategory: 'Handicrafts', leadShare: 31,
    photoBrief: 'Sandstone haveli courtyard arches in Jaipur at golden hour',
    center: [27.0238, 74.2179],
    bboxSvg: { x: 18, y: 162, w: 205, h: 192 },
  },
  KL: {
    code: 'KL', name: 'Kerala', localName: 'കേരളം', scriptLang: 'ml',
    summary: 'Spice merchants of Fort Kochi, Kasavu handloom villages, bell-metal artisans and quiet backwater kitchens.',
    image: '/images/kerala.jpg',
    gradient: 'linear-gradient(155deg, #0e8e88 0%, #44b5af 50%, #9ad9d5 100%)',
    accentColor: '#10b4ad',
    placesCount: 386, artisansCount: 64, storiesCount: 19,
    topCategoriesLabel: 'Food 26%, Tourism 22%, Health 18%',
    leadCategory: 'Food', leadShare: 26,
    photoBrief: 'Backwater wooden boat at dawn with coconut palms in mist',
    center: [10.8505, 76.2711],
    bboxSvg: { x: 128, y: 558, w: 78, h: 118 },
  },
  TN: {
    code: 'TN', name: 'Tamil Nadu', localName: 'தமிழ்நாடு', scriptLang: 'ta',
    summary: 'Kanchipuram silk looms, Madurai breakfast kitchens, Thanjavur bronze casters and jasmine market lanes.',
    gradient: 'linear-gradient(155deg, #b33029 0%, #d46d66 55%, #ebaca7 100%)',
    accentColor: '#d93d33',
    placesCount: 528, artisansCount: 92, storiesCount: 22,
    topCategoriesLabel: 'Food 28%, Clothing 22%, Handicrafts 14%',
    leadCategory: 'Food', leadShare: 28,
    photoBrief: 'Madurai morning flower market with temple gopuram silhouette',
    center: [11.1271, 78.6569],
    bboxSvg: { x: 158, y: 540, w: 110, h: 140 },
  },
  WB: {
    code: 'WB', name: 'West Bengal', localName: 'পশ্চিমবঙ্গ', scriptLang: 'bn',
    summary: 'Terracotta clay studios of Kumartuli, Baluchari weavers, heritage sweet makers and north Kolkata book lanes.',
    gradient: 'linear-gradient(155deg, #d62872 0%, #e577a5 55%, #f5bfd6 100%)',
    accentColor: '#df2f7e',
    placesCount: 314, artisansCount: 71, storiesCount: 17,
    topCategoriesLabel: 'Clothing 25%, Food 23%, Handicrafts 19%',
    leadCategory: 'Clothing', leadShare: 25,
    photoBrief: 'Terracotta heritage courtyard lane in afternoon light',
    center: [22.9868, 87.855],
    bboxSvg: { x: 358, y: 235, w: 110, h: 152 },
  },
  MH: {
    code: 'MH', name: 'Maharashtra', localName: 'महाराष्ट्र', scriptLang: 'mr',
    summary: 'Paithani weaving towns, Kolhapuri leather workshops, Pune bakeries and neighborhood kirana legends.',
    gradient: 'linear-gradient(155deg, #24296f 0%, #565db8 60%, #9da3df 100%)',
    accentColor: '#5f6df4',
    placesCount: 492, artisansCount: 78, storiesCount: 21,
    topCategoriesLabel: 'Services 24%, Food 22%, Clothing 16%',
    leadCategory: 'Services', leadShare: 24,
    photoBrief: 'Old Pune wada courtyard and brass craft workshop',
    center: [19.7515, 75.7139],
    bboxSvg: { x: 84, y: 354, w: 194, h: 165 },
  },
  GJ: {
    code: 'GJ', name: 'Gujarat', localName: 'ગુજરાત', scriptLang: 'gu',
    summary: 'Kutch Ajrakh & Rogan painters, Patola double-ikat looms, brass smiths and bustling night food bazaars.',
    gradient: 'linear-gradient(155deg, #d97a16 0%, #f0b860 55%, #f9dfa9 100%)',
    accentColor: '#f0a61a',
    placesCount: 356, artisansCount: 83, storiesCount: 16,
    topCategoriesLabel: 'Handicrafts 29%, Clothing 24%, Food 18%',
    leadCategory: 'Handicrafts', leadShare: 29,
    photoBrief: 'Kutch textile craftsman laying dyed fabric in desert sun',
    center: [22.2587, 71.1924],
    bboxSvg: { x: 0, y: 294, w: 145, h: 125 },
  },
  UP: {
    code: 'UP', name: 'Uttar Pradesh', localName: 'उत्तर प्रदेश', scriptLang: 'hi',
    summary: 'Banarasi brocade looms, Lucknow Chikankari lanes, Moradabad brassware and century-old chaat stalls.',
    gradient: 'linear-gradient(155deg, #8e1549 0%, #c85385 55%, #eba5c2 100%)',
    accentColor: '#df2f7e',
    placesCount: 468, artisansCount: 95, storiesCount: 20,
    topCategoriesLabel: 'Clothing 27%, Handicrafts 21%, Food 20%',
    leadCategory: 'Clothing', leadShare: 27,
    photoBrief: 'Varanasi weaver checking gold zari silk threads',
    center: [26.8467, 80.9462],
    bboxSvg: { x: 175, y: 158, w: 180, h: 175 },
  },
  TG: {
    code: 'TG', name: 'Telangana', localName: 'తెలంగాణ', scriptLang: 'te',
    summary: 'Pochampally Ikat villages, Cheriyal scroll painters, Hyderabad Irani cafes and pearl lanes.',
    gradient: 'linear-gradient(155deg, #0b7570 0%, #26a6a0 55%, #9bd9d5 100%)',
    accentColor: '#10b4ad',
    placesCount: 274, artisansCount: 54, storiesCount: 14,
    topCategoriesLabel: 'Food 25%, Clothing 20%, Services 18%',
    leadCategory: 'Food', leadShare: 25,
    photoBrief: 'Pochampally silk Ikat yarn drying in morning light',
    center: [18.1124, 79.0193],
    bboxSvg: { x: 180, y: 400, w: 118, h: 114 },
  },
  PB: {
    code: 'PB', name: 'Punjab', localName: 'ਪੰਜਾਬ', scriptLang: 'pa',
    summary: 'Phulkari embroidery circles, Amritsar copperware artisans, jutti makers and slow-cooked tandoor kitchens.',
    gradient: 'linear-gradient(155deg, #c27b08 0%, #f0ab1d 55%, #f9df9d 100%)',
    accentColor: '#f0a61a',
    placesCount: 218, artisansCount: 41, storiesCount: 11,
    topCategoriesLabel: 'Food 29%, Clothing 26%, Services 16%',
    leadCategory: 'Food', leadShare: 29,
    photoBrief: 'Phulkari embroidered shawl draped in warm daylight',
    center: [31.1471, 75.3412],
    bboxSvg: { x: 120, y: 112, w: 92, h: 92 },
  },
};

export const FEATURED_STATE_CODES = ['KA', 'RJ', 'KL', 'TN', 'WB'] as const;

export const LOCAL_SCRIPT_NAMES: Record<string, string> = {
  AP: 'ఆంధ్రప్రదేశ్', AR: 'অৰুণাচল', AS: 'অসম', BR: 'बिहार', CG: 'छत्तीसगढ़',
  GA: 'गोंय', GJ: 'ગુજરાત', HR: 'हरियाणा', HP: 'हिमाचल प्रदेश', JH: 'झारखंड',
  KA: 'ಕರ್ನಾಟಕ', KL: 'കേരളം', MP: 'मध्य प्रदेश', MH: 'महाराष्ट्र', MN: 'মণিপুর',
  ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland', OD: 'ଓଡ଼ିଶା', PB: 'ਪੰਜਾਬ',
  RJ: 'राजस्थान', SK: 'सिक्किम', TN: 'தமிழ்நாடு', TG: 'తెలంగాణ', TR: 'ত্রিপুরা',
  UP: 'उत्तर प्रदेश', UT: 'उत्तराखंड', WB: 'পশ্চিমবঙ্গ',
  AN: 'अंडमान', CH: 'ਚੰਡੀਗੜ੍ਹ', DH: 'दमन और दीव', DL: 'दिल्ली',
  JK: 'جموں و کشمیر', LA: 'ལ་དྭགས', LD: 'ലക്ഷദ്വീപ്', PY: 'புதுச்சேரி',
};

export function getStateMeta(code: string, name?: string): StateMeta {
  const upper = code.toUpperCase();
  if (STATE_META[upper]) return STATE_META[upper];
  return {
    code: upper,
    name: name ?? upper,
    localName: LOCAL_SCRIPT_NAMES[upper] ?? '',
    scriptLang: 'hi',
    summary: `Explore genuine local shops, family kitchens, workshops and verified services across ${name ?? upper}.`,
    gradient: 'linear-gradient(155deg, #24296f 0%, #4b53b5 60%, #9da3df 100%)',
    accentColor: '#5f6df4',
    placesCount: 48,
    artisansCount: 9,
    storiesCount: 3,
    topCategoriesLabel: 'Food 24%, Services 20%, Groceries 16%',
    leadCategory: 'Food',
    leadShare: 24,
    photoBrief: `Local craft and heritage street scene in ${name ?? upper}`,
    center: [22.5, 79.0],
    bboxSvg: { x: 0, y: 0, w: 612, h: 696 },
  };
}

export const ALL_INDIA_STATES: { code: string; name: string; type: 'state' | 'union_territory' }[] = [
  { code: 'AP', name: 'Andhra Pradesh', type: 'state' },
  { code: 'AR', name: 'Arunachal Pradesh', type: 'state' },
  { code: 'AS', name: 'Assam', type: 'state' },
  { code: 'BR', name: 'Bihar', type: 'state' },
  { code: 'CG', name: 'Chhattisgarh', type: 'state' },
  { code: 'GA', name: 'Goa', type: 'state' },
  { code: 'GJ', name: 'Gujarat', type: 'state' },
  { code: 'HR', name: 'Haryana', type: 'state' },
  { code: 'HP', name: 'Himachal Pradesh', type: 'state' },
  { code: 'JH', name: 'Jharkhand', type: 'state' },
  { code: 'KA', name: 'Karnataka', type: 'state' },
  { code: 'KL', name: 'Kerala', type: 'state' },
  { code: 'MP', name: 'Madhya Pradesh', type: 'state' },
  { code: 'MH', name: 'Maharashtra', type: 'state' },
  { code: 'MN', name: 'Manipur', type: 'state' },
  { code: 'ML', name: 'Meghalaya', type: 'state' },
  { code: 'MZ', name: 'Mizoram', type: 'state' },
  { code: 'NL', name: 'Nagaland', type: 'state' },
  { code: 'OD', name: 'Odisha', type: 'state' },
  { code: 'PB', name: 'Punjab', type: 'state' },
  { code: 'RJ', name: 'Rajasthan', type: 'state' },
  { code: 'SK', name: 'Sikkim', type: 'state' },
  { code: 'TN', name: 'Tamil Nadu', type: 'state' },
  { code: 'TG', name: 'Telangana', type: 'state' },
  { code: 'TR', name: 'Tripura', type: 'state' },
  { code: 'UP', name: 'Uttar Pradesh', type: 'state' },
  { code: 'UT', name: 'Uttarakhand', type: 'state' },
  { code: 'WB', name: 'West Bengal', type: 'state' },
  { code: 'AN', name: 'Andaman and Nicobar Islands', type: 'union_territory' },
  { code: 'CH', name: 'Chandigarh', type: 'union_territory' },
  { code: 'DH', name: 'Dadra and Nagar Haveli and Daman and Diu', type: 'union_territory' },
  { code: 'DL', name: 'Delhi', type: 'union_territory' },
  { code: 'JK', name: 'Jammu and Kashmir', type: 'union_territory' },
  { code: 'LA', name: 'Ladakh', type: 'union_territory' },
  { code: 'LD', name: 'Lakshadweep', type: 'union_territory' },
  { code: 'PY', name: 'Puducherry', type: 'union_territory' },
];
