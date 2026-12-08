import { MAP_LOCATIONS } from './mapData';
import { MapCategoryKey, MapLocationItem, SubjectId } from '../types';

export interface MapSubLayer {
  id: string;
  label: string;
  filter: (loc: MapLocationItem) => boolean;
}

export interface MapCategoryConfig {
  key: MapCategoryKey;
  subject: 'history' | 'geography' | 'mixed';
  sectionCode?: string;
  title: string;
  subtitle: string;
  chapterId: string;
  examRule: string;
  description: string;
  subLayers?: MapSubLayer[];
  getLocations: () => MapLocationItem[];
}

export interface MapSubjectCardInfo {
  id: SubjectId;
  title: string;
  bookTitle: string;
  hasPrescribedMaps: boolean;
  marksNote: string;
  summary: string;
  syllabusPolicyNote?: string;
}

export const MAP_SUBJECT_CARDS: MapSubjectCardInfo[] = [
  {
    id: 'history',
    title: 'History Maps',
    bookTitle: 'India and the Contemporary World II',
    hasPrescribedMaps: true,
    marksNote: '2 Marks · Question 9 (Board Exam)',
    summary:
      'Prescribed Chapter 2 Nationalism in India map work: Indian National Congress sessions (1920, 1927), Satyagraha movements, Jallianwala Bagh, and Dandi March.',
  },
  {
    id: 'geography',
    title: 'Geography Maps',
    bookTitle: 'Contemporary India II',
    hasPrescribedMaps: true,
    marksNote: '3 Marks · Question 19 (Board Exam)',
    summary:
      'Chapter-wise map work across Resources & Development, Water Resources, Agriculture, Minerals & Energy, Manufacturing Industries, and Lifelines of National Economy (79 items).',
  },
  {
    id: 'political-science',
    title: 'Political Science Maps',
    bookTitle: 'Democratic Politics II',
    hasPrescribedMaps: false,
    marksNote: '0 Map Marks · Theory Only',
    summary: 'No map pointing or identification is prescribed in CBSE Class 10 Code 087 (2026–27).',
    syllabusPolicyNote:
      'Official CBSE 2026–27 Curriculum strictly prescribes Political Science solely for theory and competency assessment (20 Marks). Zero map items exist—no unprescribed maps are invented.',
  },
  {
    id: 'economics',
    title: 'Economics Maps',
    bookTitle: 'Understanding Economic Development',
    hasPrescribedMaps: false,
    marksNote: '0 Map Marks · Theory Only',
    summary: 'No map pointing or identification is prescribed in CBSE Class 10 Code 087 (2026–27).',
    syllabusPolicyNote:
      'Official CBSE 2026–27 Curriculum strictly prescribes Economics solely for theory, data-interpretation, and case-based assessment (20 Marks). Zero map items exist—no unprescribed maps are invented.',
  },
];

export const MAP_CATEGORIES: MapCategoryConfig[] = [
  // ================= HISTORY (CHAPTER 2 + SUB-CATEGORIES) =================
  {
    key: 'hist-all',
    subject: 'history',
    sectionCode: 'History · Ch 2 · Combined Revision',
    title: 'Combined History Revision Map (Nationalism in India)',
    subtitle: 'All 8 Prescribed History Locations · INC Sessions + Movement Centres',
    chapterId: 'hist-2',
    examRule: 'Optional Combined History Revision · 2 Marks',
    description:
      'Optional combined revision map for History bringing together all three Congress sessions and five National Movement centres from Chapter 2 (Nationalism in India).',
    subLayers: [
      { id: 'all', label: 'All History Centres (8)', filter: () => true },
      {
        id: 'congress',
        label: 'Congress Sessions (3)',
        filter: (l) => l.category === 'INC Sessions',
      },
      {
        id: 'satyagraha',
        label: 'Satyagraha Movements (3)',
        filter: (l) =>
          l.id === 'map-h-champaran' || l.id === 'map-h-kheda' || l.id === 'map-h-ahmedabad',
      },
      {
        id: 'jallianwala',
        label: 'Jallianwala Bagh',
        filter: (l) => l.id === 'map-h-amritsar',
      },
      {
        id: 'dandi',
        label: 'Dandi March',
        filter: (l) => l.id === 'map-h-dandi',
      },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.subject === 'history'),
  },
  {
    key: 'hist-congress',
    subject: 'history',
    sectionCode: 'History · INC Sessions',
    title: 'Indian National Congress Sessions',
    subtitle: 'Calcutta (Sept 1920) · Nagpur (Dec 1920) · Madras (1927)',
    chapterId: 'hist-2',
    examRule: 'Locating & Labelling · 1–2 Marks',
    description:
      'Focused practice for the three official INC Sessions prescribed by CBSE 2026–27: Calcutta Special Session, Nagpur Annual Session, and Madras Session.',
    getLocations: () =>
      MAP_LOCATIONS.filter((l) => l.subject === 'history' && l.category === 'INC Sessions'),
  },
  {
    key: 'hist-movements',
    subject: 'history',
    sectionCode: 'History · Mass Movements',
    title: 'Satyagraha, Jallianwala Bagh & Dandi March',
    subtitle: 'Champaran · Kheda · Ahmedabad · Amritsar · Dandi',
    chapterId: 'hist-2',
    examRule: 'Locating & Labelling · 1–2 Marks (Excludes Chauri Chaura)',
    description:
      'Dedicated activity covering Mahatma Gandhi’s three early Satyagraha centres (Champaran, Kheda, Ahmedabad), Jallianwala Bagh (Amritsar), and the Dandi Salt March.',
    subLayers: [
      { id: 'all', label: 'All 5 Movement Centres', filter: () => true },
      {
        id: 'satyagraha-only',
        label: 'Satyagraha Movements (3)',
        filter: (l) =>
          l.id === 'map-h-champaran' || l.id === 'map-h-kheda' || l.id === 'map-h-ahmedabad',
      },
      {
        id: 'jallianwala',
        label: 'Jallianwala Bagh (Amritsar)',
        filter: (l) => l.id === 'map-h-amritsar',
      },
      {
        id: 'dandi',
        label: 'Dandi March',
        filter: (l) => l.id === 'map-h-dandi',
      },
    ],
    getLocations: () =>
      MAP_LOCATIONS.filter(
        (l) => l.subject === 'history' && l.category === 'National Movement Centres'
      ),
  },

  // ================= GEOGRAPHY (SEPARATED CHAPTER BY CHAPTER + OPTIONAL COMBINED) =================
  {
    key: 'geo-1',
    subject: 'geography',
    sectionCode: 'Ch 1 · Resources & Development',
    title: 'Major Soil Types of India',
    subtitle: 'Alluvial · Black · Red & Yellow · Laterite · Arid · Forest & Mountainous',
    chapterId: 'geo-1',
    examRule: 'Identification Only',
    description:
      'Identify the six NCERT soil distribution regions clipped accurately onto India’s official physical map: Alluvial, Black (Regur), Red & Yellow, Laterite, Arid, and Forest & Mountainous soils.',
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-1'),
  },
  {
    key: 'geo-3',
    subject: 'geography',
    sectionCode: 'Ch 3 · Water Resources',
    title: 'Major Dams & Multipurpose Projects',
    subtitle: 'Salal · Bhakra Nangal · Tehri · Rana Pratap Sagar · Sardar Sarovar · Hirakud · Nagarjuna Sagar · Tungabhadra',
    chapterId: 'geo-3',
    examRule: 'Locating & Labelling',
    description:
      'Master all eight prescribed multipurpose river-valley dams aligned with Survey of India’s official river network.',
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-3'),
  },
  {
    key: 'geo-4',
    subject: 'geography',
    sectionCode: 'Ch 4 · Agriculture',
    title: 'Major Rice, Wheat & Crop Producing States',
    subtitle: 'Rice & Wheat Areas · Sugarcane · Tea · Coffee · Rubber · Cotton · Jute',
    chapterId: 'geo-4',
    examRule: 'Identification Only',
    description:
      'Separate layers for Major Rice and Wheat growing zones and India’s largest/major producing states for Sugarcane, Tea, Coffee, Rubber, Cotton, and Jute.',
    subLayers: [
      { id: 'all', label: 'All Agriculture Maps (8)', filter: () => true },
      {
        id: 'rice-wheat',
        label: 'Rice & Wheat Areas (2)',
        filter: (l) => l.category === 'Major Rice & Wheat Areas',
      },
      {
        id: 'crop-states',
        label: 'Crop Producing States (6)',
        filter: (l) => l.category === 'Major Crop Producer States',
      },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-4'),
  },
  {
    key: 'geo-5',
    subject: 'geography',
    sectionCode: 'Ch 5 · Minerals & Energy Resources',
    title: 'Mines, Oil Fields & Power Plants',
    subtitle: 'Iron Ore (5) · Coal (4) · Oil Fields (6) · Thermal (3) · Nuclear (4)',
    chapterId: 'geo-5',
    examRule: 'Mines/Oil: Identification Only · Power Plants: Locating & Labelling',
    description:
      'Practice every prescribed mineral and energy site across five dedicated category sub-layers: Iron Ore mines, Coal mines, Oil fields, Thermal plants, and Nuclear power stations.',
    subLayers: [
      { id: 'all', label: 'All Energy & Mineral Sites (22)', filter: () => true },
      { id: 'iron', label: 'Iron Ore Mines (5)', filter: (l) => l.category === 'Iron Ore Mines' },
      { id: 'coal', label: 'Coal Mines (4)', filter: (l) => l.category === 'Coal Mines' },
      { id: 'oil', label: 'Oil Fields (6)', filter: (l) => l.category === 'Oil Fields' },
      { id: 'thermal', label: 'Thermal Power Plants (3)', filter: (l) => l.category === 'Thermal Power Plants' },
      { id: 'nuclear', label: 'Nuclear Power Plants (4)', filter: (l) => l.category === 'Nuclear Power Plants' },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-5'),
  },
  {
    key: 'geo-6',
    subject: 'geography',
    sectionCode: 'Ch 6 · Manufacturing Industries',
    title: 'Cotton Textiles, Steel Plants & Software Parks',
    subtitle: 'Cotton (5) · Iron & Steel (6) · Software Technology Parks (8)',
    chapterId: 'geo-6',
    examRule: 'Locating & Labelling',
    description:
      'Industrial geography practice covering all 5 Cotton Textile hubs, 6 integrated Iron & Steel plants, and 8 Software Technology Parks across India.',
    subLayers: [
      { id: 'all', label: 'All Industrial Centres (19)', filter: () => true },
      { id: 'cotton', label: 'Cotton Textile Centres (5)', filter: (l) => l.category === 'Cotton Textile Industries' },
      { id: 'steel', label: 'Iron & Steel Plants (6)', filter: (l) => l.category === 'Iron & Steel Plants' },
      { id: 'stpi', label: 'Software Technology Parks (8)', filter: (l) => l.category === 'Software Technology Parks' },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-6'),
  },
  {
    key: 'geo-7',
    subject: 'geography',
    sectionCode: 'Ch 7 · Lifelines of National Economy',
    title: 'Major Sea Ports & International Airports',
    subtitle: '10 Major Sea Ports · 6 International Airports (Theory Excluded)',
    chapterId: 'geo-7',
    examRule: 'Locating & Labelling ONLY (Chapter Theory Excluded)',
    description:
      'Complete CBSE 2026–27 Lifelines map list: 10 coastal Sea Ports from Kandla to Haldia and 6 prescribed International Airports.',
    subLayers: [
      { id: 'all', label: 'All Ports & Airports (16)', filter: () => true },
      { id: 'ports', label: 'Major Sea Ports (10)', filter: (l) => l.category === 'Major Sea Ports' },
      { id: 'airports', label: 'International Airports (6)', filter: (l) => l.category === 'International Airports' },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.chapterId === 'geo-7'),
  },
  {
    key: 'geo-all',
    subject: 'geography',
    sectionCode: 'Optional · Combined Geography Revision',
    title: 'Combined Geography Revision Map (Ch 1, 3, 4, 5, 6 & 7)',
    subtitle: 'All 79 Prescribed Geography Map Locations · Optional Subject-Wide Drill',
    chapterId: 'geo-all',
    examRule: 'Optional Combined Geography Revision · 3 Marks',
    description:
      'Optional combined revision map uniting all six map-eligible Geography chapters (Soil Types, Dams, Agriculture, Minerals & Energy, Manufacturing Industries, and Lifelines) for final subject revision.',
    subLayers: [
      { id: 'all', label: 'All Geography Items (79)', filter: () => true },
      { id: 'geo-1', label: 'Ch 1 Soils (6)', filter: (l) => l.chapterId === 'geo-1' },
      { id: 'geo-3', label: 'Ch 3 Dams (8)', filter: (l) => l.chapterId === 'geo-3' },
      { id: 'geo-4', label: 'Ch 4 Agriculture (8)', filter: (l) => l.chapterId === 'geo-4' },
      { id: 'geo-5', label: 'Ch 5 Minerals & Energy (22)', filter: (l) => l.chapterId === 'geo-5' },
      { id: 'geo-6', label: 'Ch 6 Industries (19)', filter: (l) => l.chapterId === 'geo-6' },
      { id: 'geo-7', label: 'Ch 7 Lifelines (16)', filter: (l) => l.chapterId === 'geo-7' },
    ],
    getLocations: () => MAP_LOCATIONS.filter((l) => l.subject === 'geography'),
  },

  // ================= OPTIONAL COMBINED REVISION MAP =================
  {
    key: 'combined',
    subject: 'mixed',
    sectionCode: 'Optional · Full 5-Mark Revision',
    title: 'Combined History & Geography Revision Map',
    subtitle: 'All 87 Prescribed CBSE 2026–27 Map Locations',
    chapterId: 'all',
    examRule: 'Optional Full-Syllabus Revision (Q9 History 2M + Q19 Geography 3M)',
    description:
      'Optional cross-subject revision map bringing together History (8 items) and Geography (79 items) for full board-paper map simulation.',
    subLayers: [
      { id: 'all', label: 'All Board Items (87)', filter: () => true },
      { id: 'history', label: 'History Layer (8)', filter: (l) => l.subject === 'history' },
      { id: 'geography', label: 'Geography Layer (79)', filter: (l) => l.subject === 'geography' },
    ],
    getLocations: () => MAP_LOCATIONS,
  },
];

export function getMapCategoryConfig(key: MapCategoryKey): MapCategoryConfig {
  return MAP_CATEGORIES.find((c) => c.key === key) ?? MAP_CATEGORIES[0];
}

export function getLocationsForCategory(key: MapCategoryKey, subLayerId = 'all'): MapLocationItem[] {
  const cfg = getMapCategoryConfig(key);
  const all = cfg.getLocations();
  if (!cfg.subLayers || subLayerId === 'all') return all;
  const sub = cfg.subLayers.find((s) => s.id === subLayerId);
  return sub ? all.filter(sub.filter) : all;
}

const LOCATION_ALIASES: Record<string, string[]> = {
  'map-h-calcutta': ['calcutta', 'kolkata'],
  'map-h-madras': ['madras', 'chennai'],
  'map-h-amritsar': ['amritsar', 'jallianwala', 'jallianwala bagh'],
  'map-g-kandla': ['kandla', 'deendayal', 'deendayal port'],
  'map-g-tuticorin': ['tuticorin', 'thoothukudi', 'chidambaranar'],
  'map-g-iron-bellary': ['bellary', 'ballari'],
  'map-g-oil-bassien': ['bassien', 'bassein'],
  'map-g-soil-black': ['black', 'black soil', 'regur'],
  'map-g-soil-alluvial': ['alluvial', 'alluvial soil'],
  'map-g-soil-red-yellow': ['red and yellow', 'red & yellow', 'red soil', 'red yellow'],
  'map-g-soil-laterite': ['laterite', 'laterite soil'],
  'map-g-soil-arid': ['arid', 'arid soil', 'desert soil'],
  'map-g-soil-forest': ['forest', 'mountain', 'mountainous', 'forest and mountainous'],
  'map-g-crop-rice-wb': ['rice', 'major rice', 'rice area'],
  'map-g-crop-wheat-punjab': ['wheat', 'major wheat', 'wheat area'],
  'map-g-crop-sugarcane-up': ['uttar pradesh', 'sugarcane', 'up'],
  'map-g-crop-tea-assam': ['assam', 'tea'],
  'map-g-crop-coffee-karnataka': ['karnataka', 'coffee'],
  'map-g-crop-rubber-kerala': ['kerala', 'rubber'],
  'map-g-crop-cotton-gujarat': ['gujarat', 'cotton'],
  'map-g-crop-jute-wb': ['west bengal', 'jute'],
  'map-g-air-amritsar': ['amritsar', 'raja sansi', 'guru ram dass'],
  'map-g-air-delhi': ['delhi', 'indira gandhi', 'igi', 'new delhi'],
  'map-g-air-mumbai': ['mumbai', 'chhatrapati shivaji', 'sahar'],
  'map-g-air-chennai': ['chennai', 'meenambakkam'],
  'map-g-air-hyderabad': ['hyderabad', 'rajiv gandhi'],
  'map-g-air-kolkata': ['kolkata', 'netaji subhas', 'subhas chandra bose', 'dum dum'],
  'map-g-bhakra': ['bhakra', 'bhakra nangal', 'nangal'],
  'map-g-rana': ['rana pratap', 'rana pratap sagar'],
  'map-g-sardar': ['sardar sarovar'],
  'map-g-nagarjuna': ['nagarjuna', 'nagarjuna sagar'],
  'map-g-cotton-mumbai': ['mumbai', 'mumbai cotton'],
  'map-g-stpi-mumbai': ['mumbai', 'mumbai stpi'],
  'map-g-stpi-hyderabad': ['hyderabad', 'hyderabad stpi'],
  'map-g-stpi-chennai': ['chennai', 'chennai stpi'],
  'map-g-coal-bokaro': ['bokaro', 'bokaro coalfield'],
};

function normalizePlaceName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(dam|port|coalfield|soil|international airport|airport|stpi)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesBlankLabelInput(rawInput: string, loc: MapLocationItem): boolean {
  const cleanInput = rawInput
    .toLowerCase()
    .replace(/[^a-z0-9\s&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanInput.length < 2) return false;

  const normalizedInput = normalizePlaceName(rawInput);
  const normalizedTarget = normalizePlaceName(loc.name);
  const fullLower = loc.name.toLowerCase();

  if (
    fullLower === cleanInput ||
    normalizedTarget === cleanInput ||
    (normalizedInput.length >= 3 && normalizedTarget === normalizedInput) ||
    (normalizedInput.length >= 4 && normalizedTarget.includes(normalizedInput))
  ) {
    return true;
  }

  const aliases = LOCATION_ALIASES[loc.id];
  if (aliases) {
    return aliases.some(
      (a) => cleanInput === a || cleanInput.includes(a) || (normalizedInput.length >= 3 && a.includes(normalizedInput))
    );
  }
  return false;
}
