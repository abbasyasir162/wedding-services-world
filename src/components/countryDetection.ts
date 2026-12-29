// Privacy-friendly, multi-step automatic country detection:
// 1. Instant offline browser timezone lookup (zero network delay)
// 2. Optional Geo-IP refinement via CORS-friendly endpoints (3.5s timeout)
// 3. Browser locale region fallback (e.g. en-GB -> GB)

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  // South Asia
  'Asia/Karachi': 'PK',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Dhaka': 'BD',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Katmandu': 'NP',
  'Asia/Kabul': 'AF',
  'Asia/Thimphu': 'BT',
  'Indian/Maldives': 'MV',

  // Middle East & Gulf
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Asia/Muscat': 'OM',
  'Asia/Bahrain': 'BH',
  'Asia/Baghdad': 'IQ',
  'Asia/Amman': 'JO',
  'Asia/Beirut': 'LB',
  'Asia/Damascus': 'SY',
  'Asia/Jerusalem': 'IL',
  'Asia/Gaza': 'PS',
  'Asia/Hebron': 'PS',
  'Asia/Aden': 'YE',
  'Asia/Tehran': 'IR',

  // Turkey & Caucasus & Central Asia
  'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR',
  'Asia/Baku': 'AZ',
  'Asia/Tashkent': 'UZ',
  'Asia/Samarkand': 'UZ',
  'Asia/Almaty': 'KZ',
  'Asia/Astana': 'KZ',
  'Asia/Bishkek': 'KG',
  'Asia/Dushanbe': 'TJ',
  'Asia/Ashgabat': 'TM',
  'Asia/Tbilisi': 'GE',
  'Asia/Yerevan': 'AM',

  // North America
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'America/Detroit': 'US',
  'America/Indiana/Indianapolis': 'US',
  'America/Kentucky/Louisville': 'US',
  'America/Boise': 'US',
  'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Halifax': 'CA',
  'America/St_Johns': 'CA',
  'America/Regina': 'CA',
  'America/Montreal': 'CA',
  'America/Mexico_City': 'MX',
  'America/Monterrey': 'MX',
  'America/Cancun': 'MX',
  'America/Tijuana': 'MX',
  'America/Guadalajara': 'MX',

  // Europe
  'Europe/London': 'GB',
  'Europe/Belfast': 'GB',
  'Europe/Dublin': 'IE',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Munich': 'DE',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Lisbon': 'PT',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Zurich': 'CH',
  'Europe/Vienna': 'AT',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Athens': 'GR',
  'Europe/Moscow': 'RU',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'Europe/Belgrade': 'RS',
  'Europe/Zagreb': 'HR',
  'Europe/Ljubljana': 'SI',
  'Europe/Bratislava': 'SK',
  'Europe/Tallinn': 'EE',
  'Europe/Riga': 'LV',
  'Europe/Vilnius': 'LT',
  'Europe/Luxembourg': 'LU',
  'Europe/Malta': 'MT',
  'Asia/Nicosia': 'CY',
  'Atlantic/Reykjavik': 'IS',
  'Europe/Tirane': 'AL',
  'Europe/Sarajevo': 'BA',
  'Europe/Skopje': 'MK',
  'Europe/Podgorica': 'ME',
  'Europe/Chisinau': 'MD',
  'Europe/Minsk': 'BY',

  // Oceania
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Australia/Darwin': 'AU',
  'Australia/Hobart': 'AU',
  'Pacific/Auckland': 'NZ',
  'Pacific/Fiji': 'FJ',

  // East & Southeast Asia
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Singapore': 'SG',
  'Asia/Jakarta': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Phnom_Penh': 'KH',
  'Asia/Vientiane': 'LA',
  'Asia/Yangon': 'MM',
  'Asia/Rangoon': 'MM',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Taipei': 'TW',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Brunei': 'BN',
  'Asia/Ulaanbaatar': 'MN',

  // Africa
  'Africa/Cairo': 'EG',
  'Africa/Casablanca': 'MA',
  'Africa/Algiers': 'DZ',
  'Africa/Tunis': 'TN',
  'Africa/Tripoli': 'LY',
  'Africa/Khartoum': 'SD',
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Nairobi': 'KE',
  'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Kampala': 'UG',
  'Africa/Addis_Ababa': 'ET',
  'Africa/Johannesburg': 'ZA',
  'Africa/Harare': 'ZW',
  'Africa/Lusaka': 'ZM',
  'Africa/Dakar': 'SN',
  'Africa/Abidjan': 'CI',
  'Africa/Douala': 'CM',
  'Africa/Kinshasa': 'CD',
  'Africa/Luanda': 'AO',
  'Africa/Maputo': 'MZ',
  'Africa/Windhoek': 'NA',
  'Africa/Gaborone': 'BW',
  'Africa/Kigali': 'RW',
  'Africa/Mogadishu': 'SO',
  'Indian/Mauritius': 'MU',

  // Central & South America
  'America/Sao_Paulo': 'BR',
  'America/Rio_Branco': 'BR',
  'America/Manaus': 'BR',
  'America/Fortaleza': 'BR',
  'America/Recife': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Buenos_Aires': 'AR',
  'America/Santiago': 'CL',
  'America/Bogota': 'CO',
  'America/Lima': 'PE',
  'America/Caracas': 'VE',
  'America/Guayaquil': 'EC',
  'America/La_Paz': 'BO',
  'America/Asuncion': 'PY',
  'America/Montevideo': 'UY',
  'America/Panama': 'PA',
  'America/Costa_Rica': 'CR',
  'America/Guatemala': 'GT',
  'America/Havana': 'CU',
  'America/Santo_Domingo': 'DO',
  'America/Jamaica': 'JM',
  'America/Puerto_Rico': 'PR',
};

function isIso2(code: unknown): code is string {
  return typeof code === 'string' && /^[A-Z]{2}$/.test(code.trim().toUpperCase());
}

export function detectCountryFromTimezone(): string {
  try {
    if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return '';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return '';
    if (TIMEZONE_TO_COUNTRY[tz]) return TIMEZONE_TO_COUNTRY[tz];
    // Handle case differences or legacy zone prefixes
    const lower = tz.toLowerCase();
    for (const [key, val] of Object.entries(TIMEZONE_TO_COUNTRY)) {
      if (key.toLowerCase() === lower) return val;
    }
    return '';
  } catch {
    return '';
  }
}

export function detectCountryFromLocale(): string {
  try {
    if (typeof navigator === 'undefined') return '';
    const langs =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
        ? [navigator.language]
        : [];
    for (const lang of langs) {
      const parts = String(lang).split(/[-_]/);
      if (parts.length >= 2) {
        const region = parts[parts.length - 1].toUpperCase();
        if (isIso2(region) && region !== 'US' && region !== '001') {
          return region;
        }
      }
    }
    // Fall back to US if explicitly en-US was the only tag
    const first = String(langs[0] || '');
    if (first.toUpperCase().endsWith('-US')) return 'US';
    return '';
  } catch {
    return '';
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

export async function detectCountryByGeoIP(): Promise<string> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';
  // Primary: api.country.is (fast, tiny JSON, no API key required)
  try {
    const res = await fetchWithTimeout('https://api.country.is/', 3500);
    if (res.ok) {
      const data = await res.json();
      const code = String(data?.country || '').trim().toUpperCase();
      if (isIso2(code)) return code;
    }
  } catch {
    // try backup provider
  }
  // Backup: ipapi.co
  try {
    const res = await fetchWithTimeout('https://ipapi.co/json/', 3500);
    if (res.ok) {
      const data = await res.json();
      const code = String(data?.country_code || '').trim().toUpperCase();
      if (isIso2(code)) return code;
    }
  } catch {
    // silent fallback
  }
  return '';
}

/**
 * Returns the visitor's ISO-2 country code using Geo-IP first,
 * falling back to browser timezone and locale region.
 */
export async function detectUserCountry(): Promise<string> {
  const tzCode = detectCountryFromTimezone();
  const ipCode = await detectCountryByGeoIP();
  if (ipCode) return ipCode;
  if (tzCode) return tzCode;
  return detectCountryFromLocale();
}
