import type { CategoryItem } from './constants';
import { CATEGORY_LABELS, type LanguageCode } from './global';

export type WeddingProfileId =
  | 'south-asia'
  | 'india'
  | 'middle-east'
  | 'turkey'
  | 'western'
  | 'global';

export interface WeddingProfile {
  id: WeddingProfileId;
  regionLabel: string;
  /** Ordered list of category IDs tailored to this country/region's wedding culture */
  categoryIds: string[];
  /** Culturally authentic English display titles (used when language === 'en') */
  labels: Partial<Record<string, string>>;
  /** Short classy subtitles tailored to the region */
  subtitles: Partial<Record<string, string>>;
}

const SOUTH_ASIA_COUNTRIES = new Set(['PK', 'BD', 'AF', 'NP', 'LK', 'BT', 'MV']);
const INDIA_COUNTRIES = new Set(['IN']);
const MIDDLE_EAST_COUNTRIES = new Set([
  'SA', 'AE', 'QA', 'KW', 'OM', 'BH', 'JO', 'EG', 'IQ', 'LB', 'SY', 'YE', 'PS',
  'MA', 'TN', 'DZ', 'LY', 'SD', 'IR',
]);
const TURKEY_COUNTRIES = new Set(['TR', 'AZ', 'CY']);
const WESTERN_COUNTRIES = new Set([
  'US', 'CA', 'GB', 'IE', 'AU', 'NZ',
  'DE', 'FR', 'IT', 'ES', 'PT', 'NL', 'BE', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'IS', 'PL', 'CZ', 'HU', 'RO', 'BG', 'GR', 'HR', 'SI',
  'SK', 'EE', 'LV', 'LT', 'LU', 'MT', 'RS', 'BA', 'MK', 'ME', 'AL', 'UA', 'BY', 'MD', 'RU',
]);

export const WEDDING_PROFILES: Record<WeddingProfileId, WeddingProfile> = {
  'south-asia': {
    id: 'south-asia',
    regionLabel: 'South Asian Wedding Services',
    categoryIds: [
      'shadi-hall',
      'dhol-wala',
      'qawwali-night',
      'band-baja',
      'rent-a-car',
      'movie-maker',
      'mehndi-wali',
      'beauty-parlour',
      'tent-service',
      'dj-sound',
      'shadi-card',
      'decoration',
      'atishbazi',
      'waiter-service',
      'dance-group',
      'safai-wala',
      'dancing-ghoray',
      'bagi',
      'limousine-car',
      'salon',
    ],
    labels: {},
    subtitles: {},
  },
  india: {
    id: 'india',
    regionLabel: 'Indian Wedding Services',
    categoryIds: [
      'shadi-hall',
      'dhol-wala',
      'band-baja',
      'mehndi-wali',
      'beauty-parlour',
      'movie-maker',
      'decoration',
      'tent-service',
      'dj-sound',
      'qawwali-night',
      'rent-a-car',
      'shadi-card',
      'atishbazi',
      'dancing-ghoray',
      'bagi',
      'waiter-service',
      'dance-group',
      'limousine-car',
      'salon',
      'safai-wala',
    ],
    labels: {
      'shadi-hall': 'Banquet & Marriage Lawn',
      'dhol-wala': 'Dhol & Bhangra',
      'qawwali-night': 'Sufi & Live Music',
      'band-baja': 'Baraat Brass Band',
      'rent-a-car': 'Bridal Car Rental',
      'movie-maker': 'Photo & Cinematic Video',
      'mehndi-wali': 'Bridal Mehendi Artist',
      'beauty-parlour': 'Bridal Makeup Studio',
      'tent-service': 'Tent & Catering',
      'dj-sound': 'DJ & Sangeet Sound',
      'shadi-card': 'Wedding Card Printing',
      decoration: 'Mandap & Stage Decor',
      atishbazi: 'Fireworks & Cold Pyro',
      'waiter-service': 'Catering & Server Team',
      'dance-group': 'Sangeet Dance Group',
      'safai-wala': 'Venue Cleaning Crew',
      'dancing-ghoray': 'Wedding Ghodi & Horse',
      bagi: 'Royal Horse Baggi',
      'limousine-car': 'Luxury & Vintage Cars',
      salon: "Groom Men's Salon",
    },
    subtitles: {
      'shadi-hall': 'Hall & Garden',
      decoration: 'Mandap Design',
      'dancing-ghoray': 'Royal Baraat',
      bagi: 'Shahi Baggi',
    },
  },
  'middle-east': {
    id: 'middle-east',
    regionLabel: 'Middle East Wedding Services',
    categoryIds: [
      'shadi-hall',
      'dhol-wala',
      'qawwali-night',
      'movie-maker',
      'beauty-parlour',
      'mehndi-wali',
      'decoration',
      'tent-service',
      'dj-sound',
      'rent-a-car',
      'limousine-car',
      'shadi-card',
      'waiter-service',
      'atishbazi',
      'salon',
      'safai-wala',
    ],
    labels: {
      'shadi-hall': 'Wedding Ballroom & Hall',
      'dhol-wala': 'Zaffa & Live Drummers',
      'qawwali-night': 'Arabic Music & Oud Night',
      'movie-maker': 'Photo & Film Studio',
      'mehndi-wali': 'Henna Artist',
      'beauty-parlour': 'Bridal Beauty Lounge',
      'tent-service': 'Majlis Tent & Catering',
      'dj-sound': 'DJ & Lighting',
      'shadi-card': 'Wedding Invitations',
      decoration: 'Kosha & Floral Decor',
      atishbazi: 'Fireworks Display',
      'waiter-service': 'Hospitality & Waiters',
      'rent-a-car': 'Luxury Bridal Car',
      'limousine-car': 'VIP Limousine',
      salon: "Groom Barber & Spa",
      'safai-wala': 'Event Cleaning Team',
    },
    subtitles: {
      'shadi-hall': 'Grand Ballroom',
      'dhol-wala': 'Zaffa Show',
      'qawwali-night': 'Live Tarab',
      decoration: 'Kosha Design',
      'tent-service': 'VIP Majlis',
      'waiter-service': 'Qahwa & Staff',
    },
  },
  turkey: {
    id: 'turkey',
    regionLabel: 'Turkish Wedding Services',
    categoryIds: [
      'shadi-hall',
      'dhol-wala',
      'movie-maker',
      'beauty-parlour',
      'mehndi-wali',
      'decoration',
      'dj-sound',
      'qawwali-night',
      'rent-a-car',
      'limousine-car',
      'tent-service',
      'waiter-service',
      'shadi-card',
      'atishbazi',
      'salon',
    ],
    labels: {
      'shadi-hall': 'Wedding Hall (Düğün Salonu)',
      'dhol-wala': 'Davul & Zurna Drummers',
      'qawwali-night': 'Live Folk & Music Band',
      'movie-maker': 'Photo & Cinema Studio',
      'mehndi-wali': 'Henna (Kına) Artist',
      'beauty-parlour': 'Bridal Hair & Makeup',
      'tent-service': 'Catering & Outdoor Tent',
      'dj-sound': 'DJ & Sound System',
      'shadi-card': 'Wedding Invitations',
      decoration: 'Stage & Floral Decor',
      atishbazi: 'Fireworks Show',
      'waiter-service': 'Waiters & Event Staff',
      'rent-a-car': 'Bridal Car Rental',
      'limousine-car': 'VIP Limousine',
      salon: "Groom Men's Salon",
    },
    subtitles: {
      'shadi-hall': 'Düğün Venue',
      'dhol-wala': 'Davul Zurna',
      'mehndi-wali': 'Kına Night',
    },
  },
  western: {
    id: 'western',
    regionLabel: 'Wedding Services',
    categoryIds: [
      'shadi-hall',
      'movie-maker',
      'dj-sound',
      'beauty-parlour',
      'decoration',
      'tent-service',
      'waiter-service',
      'rent-a-car',
      'limousine-car',
      'shadi-card',
      'qawwali-night',
      'atishbazi',
      'dance-group',
      'salon',
    ],
    labels: {
      'shadi-hall': 'Wedding Venue & Banquet',
      'movie-maker': 'Photo & Videography',
      'dj-sound': 'DJ & Lighting',
      'beauty-parlour': 'Bridal Hair & Makeup',
      decoration: 'Floral & Venue Decor',
      'tent-service': 'Catering & Marquee Tent',
      'waiter-service': 'Waitstaff & Event Crew',
      'rent-a-car': 'Wedding Car Rental',
      'limousine-car': 'Limousine & Chauffeur',
      'shadi-card': 'Wedding Invitations',
      'qawwali-night': 'Live Band & Singers',
      atishbazi: 'Fireworks Display',
      'dance-group': 'Dance & Performers',
      salon: "Groom Barbershop",
    },
    subtitles: {
      'shadi-hall': 'Event Venue',
      'movie-maker': 'Wedding Film',
      'dj-sound': 'Live DJ & Audio',
      'beauty-parlour': 'Bridal Styling',
      decoration: 'Floral Design',
      'tent-service': 'Food & Tent',
      'waiter-service': 'Service Team',
      'rent-a-car': 'Classic & Luxury',
      'limousine-car': 'VIP Chauffeur',
      'shadi-card': 'Print & Design',
      'qawwali-night': 'Live Entertainment',
      atishbazi: 'Evening Show',
      'dance-group': 'Reception Show',
      salon: "Men's Grooming",
    },
  },
  global: {
    id: 'global',
    regionLabel: 'International Wedding Services',
    categoryIds: [
      'shadi-hall',
      'movie-maker',
      'dj-sound',
      'beauty-parlour',
      'decoration',
      'tent-service',
      'waiter-service',
      'rent-a-car',
      'limousine-car',
      'shadi-card',
      'qawwali-night',
      'dance-group',
      'atishbazi',
      'salon',
      'safai-wala',
    ],
    labels: {
      'shadi-hall': 'Wedding Hall & Venue',
      'movie-maker': 'Photo & Video',
      'dj-sound': 'DJ & Sound System',
      'beauty-parlour': 'Bridal Hair & Makeup',
      decoration: 'Stage & Floral Decor',
      'tent-service': 'Catering & Tent',
      'waiter-service': 'Event Staff & Waiters',
      'rent-a-car': 'Wedding Car Rental',
      'limousine-car': 'VIP Limousine',
      'shadi-card': 'Wedding Invitations',
      'qawwali-night': 'Live Music & Band',
      'dance-group': 'Dance & Entertainment',
      atishbazi: 'Fireworks Display',
      salon: "Groom Salon",
      'safai-wala': 'Venue Cleaning Crew',
    },
    subtitles: {
      'shadi-hall': 'Wedding Venue',
      'movie-maker': 'HD Coverage',
      'dj-sound': 'Sound & Lights',
      decoration: 'Floral Design',
      'tent-service': 'Food & Setup',
      'waiter-service': 'Hospitality',
    },
  },
};

export function getWeddingProfile(countryCode?: string): WeddingProfile {
  const code = (countryCode || '').trim().toUpperCase();
  if (!code) return WEDDING_PROFILES.global;
  if (INDIA_COUNTRIES.has(code)) return WEDDING_PROFILES.india;
  if (SOUTH_ASIA_COUNTRIES.has(code)) return WEDDING_PROFILES['south-asia'];
  if (MIDDLE_EAST_COUNTRIES.has(code)) return WEDDING_PROFILES['middle-east'];
  if (TURKEY_COUNTRIES.has(code)) return WEDDING_PROFILES.turkey;
  if (WESTERN_COUNTRIES.has(code)) return WEDDING_PROFILES.western;
  return WEDDING_PROFILES.global;
}

export function getOrderedCategoriesForCountry(
  allCategories: CategoryItem[],
  countryCode: string | undefined,
  showAll: boolean
): CategoryItem[] {
  const profile = getWeddingProfile(countryCode);
  const byId = new Map(allCategories.map((c) => [c.id, c]));
  const primary: CategoryItem[] = [];
  const used = new Set<string>();

  for (const id of profile.categoryIds) {
    const item = byId.get(id);
    if (item) {
      primary.push(item);
      used.add(id);
    }
  }

  if (!showAll) return primary;

  const rest = allCategories.filter((c) => !used.has(c.id));
  return [...primary, ...rest];
}

export function getRegionalCategoryLabel(
  cat: CategoryItem,
  countryCode: string | undefined,
  language: LanguageCode
): string {
  // Respect non-English languages chosen by the user first
  if (language !== 'en') {
    return CATEGORY_LABELS[language]?.[cat.id] || cat.shortName;
  }
  const profile = getWeddingProfile(countryCode);
  return profile.labels[cat.id] || CATEGORY_LABELS.en?.[cat.id] || cat.shortName;
}

export function getRegionalCategorySubtitle(
  cat: CategoryItem,
  countryCode: string | undefined
): string {
  const profile = getWeddingProfile(countryCode);
  return profile.subtitles[cat.id] || cat.subtitle;
}
