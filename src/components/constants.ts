import { ALL_PAKISTAN_CITIES } from './pakistanCities';
import { cleanGlobalNumber, getCountryByNameOrCode } from './global';

export interface CategoryItem {
  id: string;
  name: string; // Canonical key stored in Firestore/Sheets
  shortName: string; // Stylish display title
  subtitle: string; // Short classy descriptor
  emoji: string;
}

export interface Listing {
  id: string;
  category: string;
  name: string;
  shopName: string;
  number: string; // Cleaned digits (03XXXXXXXXX for PK or 7-15 international digits)
  country?: string;
  city: string;
  address: string;
  locationUrl?: string;
  description: string;
  rank: number;
  verified: boolean;
  source: 'firestore' | 'sheet' | 'local';
  ownerId?: string;
  slot?: string;
  vipPromotedAtMs?: number;
  vipExpiresAtMs?: number;
  createdAt?: string;
}

export const VIP_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export function isListingVipActive(item: Pick<Listing, 'vipPromotedAtMs'>): boolean {
  return typeof item.vipPromotedAtMs === 'number' && Number.isFinite(item.vipPromotedAtMs) && item.vipPromotedAtMs > 0;
}

export function getVipCooldownRemainingMs(
  item: Pick<Listing, 'vipPromotedAtMs'>,
  nowMs: number = Date.now()
): number {
  if (!isListingVipActive(item)) return 0;
  return Math.max(0, (item.vipPromotedAtMs as number) + VIP_COOLDOWN_MS - nowMs);
}

export function formatVipCooldown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  const seconds = totalSeconds % 60;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export const MAX_LISTINGS_PER_USER = 3;

export const STORAGE_KEYS = {
  SHEET_ID: 'plx_sheet_id',
  SCRIPT_URL: 'plx_script_url',
  HIDDEN_SHEET_NUMBERS: 'plx_hidden_sheet_numbers',
  OVERRIDE_LISTINGS: 'plx_override_listings',
  CACHED_LISTINGS: 'plx_cached_listings',
  CACHED_DOWNLOADS: 'plx_cached_unique_downloads',
  CACHED_VISITS: 'wsw_cached_visits',
  VISIT_DAY_KEY: 'wsw_visit_day_key',
  CACHED_BANNER_AD: 'plx_cached_banner_ad',
  DEVICE_ID: 'plx_device_id',
  DOWNLOAD_RECORDED: 'plx_download_recorded',
  LANGUAGE: 'wsc_language',
  SELECTED_COUNTRY: 'wsc_country',
  DETECTED_COUNTRY: 'wsc_detected_country',
  COUNTRY_MANUAL: 'wsc_country_manual',
} as const;

export const CATEGORIES: CategoryItem[] = [
  { id: 'shadi-hall', name: 'Shadi Hall / Marquee', shortName: 'Shadi Hall & Marquee', subtitle: 'Royal Banquet', emoji: '🏛️' },
  { id: 'dhol-wala', name: 'Dhol Wala', shortName: 'Dhol & Bhangra', subtitle: 'Live Beat', emoji: '🥁' },
  { id: 'qawwali-night', name: 'Qawwali Night', shortName: 'Qawwali & Mehfil', subtitle: 'Live Night', emoji: '🎤' },
  { id: 'band-baja', name: 'Band Baja', shortName: 'Band Baja Party', subtitle: 'Baraat Brass', emoji: '🎺' },
  { id: 'rent-a-car', name: 'Rent A Car', shortName: 'Bridal Rent A Car', subtitle: 'Luxury Fleet', emoji: '🚗' },
  { id: 'movie-maker', name: 'Movie Maker / Photographer', shortName: 'Photo & Cinema', subtitle: 'HD Coverage', emoji: '📸' },
  { id: 'mehndi-wali', name: 'Mehndi Wali', shortName: 'Bridal Mehndi Art', subtitle: 'Henna Artist', emoji: '💅' },
  { id: 'beauty-parlour', name: 'Beauty Parlour', shortName: 'Bridal Beauty Parlour', subtitle: 'Makeup Studio', emoji: '💄' },
  { id: 'tent-service', name: 'Tent Service', shortName: 'Tent & Catering', subtitle: 'Marquee Setup', emoji: '⛺' },
  { id: 'dj-sound', name: 'DJ Sound System', shortName: 'DJ & Sound System', subtitle: 'Party Lights', emoji: '🎧' },
  { id: 'shadi-card', name: 'Shadi Card Printing', shortName: 'Shadi Card Press', subtitle: 'Royal Prints', emoji: '💌' },
  { id: 'decoration', name: 'Decoration Center', shortName: 'Stage Decoration', subtitle: 'Floral Design', emoji: '💐' },
  { id: 'atishbazi', name: 'Atishbazi / Fireworks', shortName: 'Atishbazi Fireworks', subtitle: 'Sky Show', emoji: '🎆' },
  { id: 'waiter-service', name: 'Waiter Service', shortName: 'Royal Waiter Team', subtitle: 'Event Staff', emoji: '🍽️' },
  { id: 'dance-group', name: 'Dance Group', shortName: 'Dance & Stage Show', subtitle: 'Mehndi Events', emoji: '💃' },
  { id: 'safai-wala', name: 'Safai Wala', shortName: 'Event Cleaning', subtitle: 'Safai Service', emoji: '🧹' },
  { id: 'dancing-ghoray', name: 'Dancing Ghoray', shortName: 'Dancing Ghoray', subtitle: 'Royal Baraat', emoji: '🐎' },
  { id: 'bagi', name: 'Bagi', shortName: 'Shahi Bagi', subtitle: 'Horse Carriage', emoji: '🐴' },
  { id: 'limousine-car', name: 'Limousine Car', shortName: 'Limousine & VIP Car', subtitle: 'Grand Entry', emoji: '🚙' },
  { id: 'salon', name: 'Salon', shortName: "Groom Men's Salon", subtitle: 'Hair & Beard', emoji: '✂️' },
];

export const PAKISTAN_CITIES: string[] = ALL_PAKISTAN_CITIES;

export function cleanPakNumber(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length === 12) {
    return '0' + digits.slice(2);
  }
  if (digits.startsWith('0092') && digits.length === 14) {
    return '0' + digits.slice(4);
  }
  if (digits.length === 10 && digits.startsWith('3')) {
    return '0' + digits;
  }
  return digits.slice(0, 11);
}

export function isValidPakNumber(cleaned: string): boolean {
  return /^03\d{9}$/.test(cleaned);
}

export function formatPakNumber(raw: string): string {
  const c = cleanPakNumber(raw);
  if (c.length <= 4) return c;
  return `${c.slice(0, 4)}-${c.slice(4, 11)}`;
}

export function toWhatsAppNumber(raw: string): string {
  const c = cleanPakNumber(raw);
  if (c.startsWith('0') && c.length === 11) {
    return '92' + c.slice(1);
  }
  return c;
}

export function sanitizeMapUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  // Raw coordinates like "31.5204, 74.3587"
  const coordMatch = trimmed.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return `https://www.google.com/maps?q=${lat},${lng}`;
    }
  }
  let candidate = trimmed;
  if (/^(www\.)?(google\.com\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeCategory(raw: string): string {
  const val = (raw || '').trim().toLowerCase();
  if (!val) return CATEGORIES[0].name;
  const exact = CATEGORIES.find((c) => c.name.toLowerCase() === val || c.shortName.toLowerCase() === val);
  if (exact) return exact.name;
  const partial = CATEGORIES.find(
    (c) =>
      val.includes(c.shortName.toLowerCase()) ||
      c.name.toLowerCase().includes(val) ||
      (val.includes('hall') && c.id === 'shadi-hall') ||
      (val.includes('marquee') && c.id === 'shadi-hall') ||
      (val.includes('photo') && c.id === 'movie-maker') ||
      (val.includes('movie') && c.id === 'movie-maker') ||
      (val.includes('dj') && c.id === 'dj-sound') ||
      (val.includes('firework') && c.id === 'atishbazi') ||
      (val.includes('ghora') && c.id === 'dancing-ghoray') ||
      (val.includes('limo') && c.id === 'limousine-car')
  );
  return partial ? partial.name : raw.trim();
}

export function getCategoryEmoji(categoryName: string): string {
  const found = CATEGORIES.find((c) => c.name.toLowerCase() === categoryName.toLowerCase());
  return found ? found.emoji : '✨';
}

export function getShopLabel(categoryName: string): string {
  return categoryName === 'Shadi Hall / Marquee' ? 'Marriage Hall Name' : 'Shop / Business Name';
}

export function parseGvizResponse(text: string): Listing[] {
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?/);
  if (!match || !match[1]) {
    throw new Error('Invalid Google Sheet JSON response');
  }
  const json = JSON.parse(match[1]);
  const cols: Array<{ label?: string }> = json?.table?.cols || [];
  const rows: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }> = json?.table?.rows || [];

  const getCell = (row: { c?: Array<{ v?: unknown; f?: string } | null> }, idx: number): string => {
    const cell = row?.c?.[idx];
    if (!cell) return '';
    if (cell.f !== undefined && cell.f !== null) return String(cell.f).trim();
    if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
    return '';
  };

  // Detect column mapping by header labels if available
  const labels = cols.map((c) => (c.label || '').toLowerCase().trim());
  const hasHeaders = labels.some((l) => l.length > 0);

  const findCol = (keywords: string[], fallback: number): number => {
    if (!hasHeaders) return fallback;
    const idx = labels.findIndex((l) => keywords.some((k) => l.includes(k)));
    return idx >= 0 ? idx : fallback;
  };

  const colCategory = findCol(['category', 'service', 'type'], 0);
  const colName = findCol(['person', 'owner', 'name'], 1);
  const colShop = findCol(['shop', 'hall', 'business', 'marquee'], 2);
  const colNumber = findCol(['number', 'phone', 'mobile', 'whatsapp'], 3);
  const colCity = findCol(['city', 'shehar'], 4);
  const colAddress = findCol(['address', 'location', 'area'], 5);
  const colDesc = findCol(['desc', 'detail', 'info', 'about'], 6);
  const colRank = findCol(['rank', 'order', 'sort', 'priority'], 7);
  const colVerified = findCol(['verified', 'verify'], 8);

  const parsed: Listing[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.c) continue;
    const rawNum = getCell(row, colNumber);
    const cleaned = cleanPakNumber(rawNum);
    if (!cleaned || cleaned.length < 10) continue;

    // Skip possible header row repeated inside data
    if (rawNum.toLowerCase().includes('number') || rawNum.toLowerCase().includes('phone')) continue;

    const rankRaw = Number(getCell(row, colRank));
    const rank = Number.isFinite(rankRaw) && rankRaw > 0 ? rankRaw : 9999 + i;
    const verRaw = getCell(row, colVerified).toLowerCase();
    const verified = verRaw === 'true' || verRaw === 'yes' || verRaw === 'verified' || verRaw === '1';

    parsed.push({
      id: `sheet-${cleaned}`,
      category: normalizeCategory(getCell(row, colCategory)),
      name: getCell(row, colName) || 'Maalik',
      shopName: getCell(row, colShop) || getCell(row, colName) || 'Business',
      number: cleaned,
      city: getCell(row, colCity) || 'Pakistan',
      address: getCell(row, colAddress),
      description: getCell(row, colDesc),
      rank,
      verified,
      source: 'sheet',
    });
  }

  return dedupeAndSort(parsed);
}

export function dedupeAndSort(items: Listing[]): Listing[] {
  const seen = new Set<string>();
  const unique: Listing[] = [];
  const sorted = [...items].sort((a, b) => {
    const aVip = isListingVipActive(a);
    const bVip = isListingVipActive(b);
    if (aVip !== bVip) return aVip ? -1 : 1;
    if (aVip && bVip) {
      const aProm = a.vipPromotedAtMs || 0;
      const bProm = b.vipPromotedAtMs || 0;
      if (aProm !== bProm) return bProm - aProm;
    }
    const ra = Number.isFinite(a.rank) ? a.rank : 9999;
    const rb = Number.isFinite(b.rank) ? b.rank : 9999;
    if (ra !== rb) return ra - rb;
    return a.shopName.localeCompare(b.shopName);
  });
  for (const item of sorted) {
    const code = getCountryByNameOrCode(item.country).code;
    const key = cleanGlobalNumber(item.number, code);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push({ ...item, number: key });
  }
  return unique;
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}
