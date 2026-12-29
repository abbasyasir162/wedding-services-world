import { WORLD_COUNTRIES } from './worldCountries';

export type LanguageCode = 'en' | 'ur-Latn' | 'ur' | 'ar' | 'hi' | 'es' | 'fr' | 'tr';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  flag: string;
  dir: 'ltr' | 'rtl';
}

export interface CountryOption {
  code: string; // ISO 2-letter
  name: string;
  dialCode: string; // digits only, no '+'
  flag: string;
  cities: string[];
  placeholder: string;
  cityCount?: number;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'ur-Latn', label: 'Roman Urdu', nativeLabel: 'Roman Urdu', flag: '🇵🇰', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', flag: '🇵🇰', dir: 'rtl' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', flag: '🇪🇸', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
];

const OTHER_COUNTRY: CountryOption = {
  code: 'OTHER',
  name: 'Other Country',
  dialCode: '',
  flag: '🌍',
  placeholder: '+1234567890',
  cities: [],
  cityCount: 0,
};

export const COUNTRIES: CountryOption[] = [
  ...WORLD_COUNTRIES.map((c) => ({ ...c, cities: [] as string[] })),
  OTHER_COUNTRY,
];

const COUNTRY_BY_CODE = new Map<string, CountryOption>();
const COUNTRY_BY_NAME = new Map<string, CountryOption>();
for (const c of COUNTRIES) {
  COUNTRY_BY_CODE.set(c.code.toLowerCase(), c);
  COUNTRY_BY_NAME.set(c.name.toLowerCase(), c);
}

const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'us',
  'united states of america': 'us',
  uk: 'gb',
  'great britain': 'gb',
  england: 'gb',
  uae: 'ae',
  ksa: 'sa',
  turkiye: 'tr',
  'türkiye': 'tr',
  bahamas: 'bs',
  gambia: 'gm',
  korea: 'kr',
  'south korea': 'kr',
  russia: 'ru',
  'russian federation': 'ru',
  'czech republic': 'cz',
  czechia: 'cz',
  palestine: 'ps',
  'palestinian territory occupied': 'ps',
  holland: 'nl',
};

const DEFAULT_PK_COUNTRY: CountryOption =
  COUNTRY_BY_CODE.get('pk') || {
    code: 'PK',
    name: 'Pakistan',
    dialCode: '92',
    flag: '🇵🇰',
    placeholder: '0300-1234567',
    cities: [],
    cityCount: 457,
  };

export function getCountryByNameOrCode(val?: string): CountryOption {
  const clean = (val || '').trim().toLowerCase();
  if (!clean) return DEFAULT_PK_COUNTRY; // default Pakistan for legacy records without country field
  const byCode = COUNTRY_BY_CODE.get(clean);
  if (byCode) return byCode;
  const byName = COUNTRY_BY_NAME.get(clean);
  if (byName) return byName;
  const aliasCode = COUNTRY_ALIASES[clean];
  if (aliasCode) {
    const aliased = COUNTRY_BY_CODE.get(aliasCode);
    if (aliased) return aliased;
  }
  return {
    code: 'OTHER',
    name: val || 'Other Country',
    dialCode: '',
    flag: '🌍',
    placeholder: '+1234567890',
    cities: [],
    cityCount: 0,
  };
}

const CITY_CACHE = new Map<string, string[]>();
const CITY_INFLIGHT = new Map<string, Promise<string[]>>();

export function getCachedCountryCities(countryCode: string): string[] | undefined {
  return CITY_CACHE.get(countryCode.toUpperCase());
}

export async function loadCountryCities(countryCode: string): Promise<string[]> {
  const code = (countryCode || '').trim().toUpperCase();
  if (!code || code === 'OTHER') return [];
  const cached = CITY_CACHE.get(code);
  if (cached) return cached;
  const pending = CITY_INFLIGHT.get(code);
  if (pending) return pending;

  const task = fetch(`/data/cities/${code}.json`)
    .then((res) => {
      if (!res.ok) throw new Error('City list fetch failed');
      return res.json();
    })
    .then((data) => {
      const list = Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [];
      CITY_CACHE.set(code, list);
      CITY_INFLIGHT.delete(code);
      return list;
    })
    .catch(() => {
      CITY_INFLIGHT.delete(code);
      return [];
    });

  CITY_INFLIGHT.set(code, task);
  return task;
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export interface TranslationStrings {
  appName: string;
  heroSubtitle: string;
  downloadApp: string;
  share: string;
  chats: string;
  loginGoogle: string;
  logout: string;
  realDownloads: string;
  liveViewers: string;
  searchPlaceholder: string;
  allCountries: string;
  allCities: string;
  cityPlaceholder: string;
  categoriesHeading: string;
  allNumbersTitle: string;
  allNumbersSubtitle: string;
  addBusinessTitle: string;
  addBusinessSubtitle: string;
  callBtn: string;
  whatsappBtn: string;
  chatBtn: string;
  directionsBtn: string;
  commentsBtn: string;
  editBtn: string;
  deleteBtn: string;
  backHome: string;
  noListings: string;
  loginRequiredAdd: string;
  submitListing: string;
  downloadPromoTitle: string;
  downloadPromoDesc: string;
  downloadFreeBtn: string;
  shareFriendsBtn: string;
  footerOwner: string;
  footerNote: string;
  helpLabel: string;
  offlineNotice: string;
  topPlacementTitle: string;
  topPlacementDesc: string;
  countryLabel: string;
  cityLabel: string;
  categoryLabel: string;
  personNameLabel: string;
  phoneLabel: string;
  addressLabel: string;
  descLabel: string;
  useCurrentLocation: string;
  shareModalTitle: string;
  shareModalDesc: string;
  copyLink: string;
  copiedLink: string;
  close: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appName: 'Wed Contact',
    heroSubtitle:
      'Find Wedding Halls, Marquees, Photographers, DJs, Makeup Artists, Catering & all Wedding Services worldwide — Call or WhatsApp directly!',
    downloadApp: '⬇️ Download App',
    share: '🔗 Share',
    chats: '💬 Chats',
    loginGoogle: 'Login',
    logout: 'Logout',
    realDownloads: 'Real Downloads',
    liveViewers: 'Live Viewers',
    searchPlaceholder: 'Search wedding hall, service, person, city, or phone...',
    allCountries: 'All Countries',
    allCities: 'All Cities',
    cityPlaceholder: 'Select city...',
    categoriesHeading: '✨ Choose a Wedding Category',
    allNumbersTitle: 'All Contacts List',
    allNumbersSubtitle: 'Browse all wedding businesses worldwide in one place',
    addBusinessTitle: 'Add Your Business for FREE',
    addBusinessSubtitle: 'List your wedding hall or service so customers worldwide can call or WhatsApp you directly.',
    callBtn: 'Call',
    whatsappBtn: 'WhatsApp',
    chatBtn: 'Chat',
    directionsBtn: 'Directions',
    commentsBtn: 'Reviews',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    backHome: '← Back to Home',
    noListings: 'No contacts found matching your filter.',
    loginRequiredAdd: 'Sign in with Google to add your business contact for FREE.',
    submitListing: '✅ Submit Listing FREE',
    downloadPromoTitle: '📲 Download Wed Contact App',
    downloadPromoDesc: 'Save the lightweight web app on your phone or computer and open it anytime with one tap.',
    downloadFreeBtn: '⬇️ Download Free App (HTML)',
    shareFriendsBtn: '🔗 Share With Friends',
    footerOwner: 'Wed Contact · Owner: Yasir Abbas',
    footerNote: 'Verify availability and pricing directly with the service provider before booking.',
    helpLabel: 'Help',
    offlineNotice: 'Offline Mode — Showing saved contacts',
    topPlacementTitle: '⭐ Want your contact pinned at the TOP?',
    topPlacementDesc: 'Contact us to feature your business above other listings.',
    countryLabel: 'Country',
    cityLabel: 'City',
    categoryLabel: 'Category',
    personNameLabel: 'Contact Person Name',
    phoneLabel: 'Phone / WhatsApp Number',
    addressLabel: 'Address or Google Maps Link (Optional)',
    descLabel: 'About Your Service (Optional)',
    useCurrentLocation: '🎯 Current Location',
    shareModalTitle: '🔗 Share This App',
    shareModalDesc: 'Share Wed Contact via WhatsApp, Facebook, or direct link:',
    copyLink: 'Copy Link',
    copiedLink: 'Copied!',
    close: 'Close',
  },
  'ur-Latn': {
    appName: 'Wed Contact',
    heroSubtitle:
      'Duniya bhar ke Shadi Halls, Marquees, Dhol, Photographer, Mehndi aur tamam Wedding Services — Seedha Call aur WhatsApp karein!',
    downloadApp: '⬇️ Download App',
    share: '🔗 Share',
    chats: '💬 Chats',
    loginGoogle: 'Login',
    logout: 'Logout',
    realDownloads: 'Real Downloads',
    liveViewers: 'Live Viewers',
    searchPlaceholder: 'Naam, hall, service, shehar ya number likhein...',
    allCountries: 'Tamam Mulk (All Countries)',
    allCities: 'Tamam Shehar (All Cities)',
    cityPlaceholder: 'Shehar select karein...',
    categoriesHeading: '✨ Apni Service Category Chunein',
    allNumbersTitle: 'Tamam Naam & Numbers',
    allNumbersSubtitle: 'Poore mulk aur duniya ke sab numbers ek list mein',
    addBusinessTitle: 'Apna Business FREE Add Karein',
    addBusinessSubtitle: 'Apna Shadi Hall ya service FREE lagayein taa ke customers seedha Call aur WhatsApp karein.',
    callBtn: 'Call',
    whatsappBtn: 'WhatsApp',
    chatBtn: 'Chat',
    directionsBtn: 'Rasta',
    commentsBtn: 'Comments',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    backHome: '← Wapis Home',
    noListings: 'Is filter mein abhi koi number nahi mila.',
    loginRequiredAdd: 'Apna business number FREE add karne ke liye Google se login karein.',
    submitListing: '✅ Listing FREE Submit Karein',
    downloadPromoTitle: '📲 Wed Contact App Download Karein',
    downloadPromoDesc: 'Apne mobile ya computer mein single-file app save karein aur jab chahein aik click mein kholein!',
    downloadFreeBtn: '⬇️ Download Free App (HTML)',
    shareFriendsBtn: '🔗 Doston Ko Share Karein',
    footerOwner: 'Wed Contact · Owner: Yasir Abbas',
    footerNote: 'Booking se pehle service provider se direct maloomat aur rate confirm karein.',
    helpLabel: 'Madad',
    offlineNotice: 'Offline Mode — Internet band hai, saved numbers chal rahe hain',
    topPlacementTitle: '⭐ Top par lagwana hai?',
    topPlacementDesc: 'Apna number sab se upar show karwane ke liye rabta karein.',
    countryLabel: 'Mulk (Country)',
    cityLabel: 'Shehar (City)',
    categoryLabel: 'Category',
    personNameLabel: 'Maalik / Person ka Naam',
    phoneLabel: 'Phone / WhatsApp Number',
    addressLabel: 'Address ya Google Location (Optional)',
    descLabel: 'Kaam ki Tafseel (Optional)',
    useCurrentLocation: '🎯 Current Location',
    shareModalTitle: '🔗 App Share Karein',
    shareModalDesc: 'Wed Contact ko WhatsApp, Facebook ya Link ke zariye share karein:',
    copyLink: 'Link Copy Karein',
    copiedLink: 'Copy Ho Gaya!',
    close: 'Band Karein',
  },
  ur: {
    appName: 'Wed Contact',
    heroSubtitle:
      'پوری دنیا کے شادی ہالز، مارکی، فوٹوگرافر، ڈھول، مہندی، بیوٹی پارلر اور تمام ویڈنگ سروسز — سیدھا کال اور واٹس ایپ کریں!',
    downloadApp: '⬇️ ایپ ڈاؤنلوڈ',
    share: '🔗 شیئر',
    chats: '💬 چیٹس',
    loginGoogle: 'لاگ ان',
    logout: 'لاگ آؤٹ',
    realDownloads: 'اصل ڈاؤنلوڈز',
    liveViewers: 'لائیو ناظرین',
    searchPlaceholder: 'شادی ہال، سروس، نام، شہر یا نمبر تلاش کریں...',
    allCountries: 'تمام ممالک',
    allCities: 'تمام شہر',
    cityPlaceholder: 'شہر منتخب کریں...',
    categoriesHeading: '✨ شادی کی سروس منتخب کریں',
    allNumbersTitle: 'تمام نام اور نمبرز',
    allNumbersSubtitle: 'تمام کاروبار اور رابطہ نمبرز ایک جگہ',
    addBusinessTitle: 'اپنا کاروبار بالکل مفت شامل کریں',
    addBusinessSubtitle: 'اپنا شادی ہال یا سروس مفت شامل کریں تاکہ گاہک آپ سے براہ راست رابطہ کر سکیں۔',
    callBtn: 'کال',
    whatsappBtn: 'واٹس ایپ',
    chatBtn: 'چیٹ',
    directionsBtn: 'لوکیشن',
    commentsBtn: 'ریویوز',
    editBtn: 'ایڈٹ',
    deleteBtn: 'ڈیلیٹ',
    backHome: '← واپس ہوم',
    noListings: 'اس تلاش کے مطابق کوئی نمبر نہیں ملا۔',
    loginRequiredAdd: 'اپنا کاروبار مفت شامل کرنے کے لیے گوگل سے لاگ ان کریں۔',
    submitListing: '✅ لسٹنگ مفت جمع کروائیں',
    downloadPromoTitle: '📲 Wed Contact ایپ ڈاؤنلوڈ کریں',
    downloadPromoDesc: 'اپنے موبائل یا کمپیوٹر میں ایپ محفوظ کریں اور ایک کلک میں کھولیں۔',
    downloadFreeBtn: '⬇️ مفت ایپ ڈاؤنلوڈ کریں',
    shareFriendsBtn: '🔗 دوستوں کو شیئر کریں',
    footerOwner: 'Wed Contact · مالک: یاسر عباس',
    footerNote: 'بکنگ سے پہلے ریٹ اور تفصیلات براہ راست تصدیق کر لیں۔',
    helpLabel: 'مدد',
    offlineNotice: 'آف لائن موڈ — محفوظ نمبرز دکھائے جا رہے ہیں',
    topPlacementTitle: '⭐ کیا آپ اپنا نمبر سب سے اوپر لگوانا چاہتے ہیں؟',
    topPlacementDesc: 'اپنا کاروبار سب سے اوپر دکھانے کے لیے ہم سے رابطہ کریں۔',
    countryLabel: 'ملک',
    cityLabel: 'شہر',
    categoryLabel: 'کیٹیگری',
    personNameLabel: 'نام',
    phoneLabel: 'فون / واٹس ایپ نمبر',
    addressLabel: 'پتہ یا گوگل میپس لنک (اختیاری)',
    descLabel: 'کام کی تفصیل (اختیاری)',
    useCurrentLocation: '🎯 موجودہ لوکیشن',
    shareModalTitle: '🔗 ایپ شیئر کریں',
    shareModalDesc: 'Wed Contact کو واٹس ایپ یا لنک کے ذریعے شیئر کریں:',
    copyLink: 'لنک کاپی کریں',
    copiedLink: 'کاپی ہو گیا!',
    close: 'بند کریں',
  },
  ar: {
    appName: 'Wed Contact',
    heroSubtitle:
      'ابحث عن قاعات الأفراح، التصوير، الدي جي، التجميل، الضيافة وجميع خدمات الزفاف حول العالم — اتصل أو راسل عبر واتساب مباشرة!',
    downloadApp: '⬇️ تحميل التطبيق',
    share: '🔗 مشاركة',
    chats: '💬 الدردشات',
    loginGoogle: 'دخول',
    logout: 'خروج',
    realDownloads: 'التحميلات الحقيقية',
    liveViewers: 'المشاهدون الآن',
    searchPlaceholder: 'ابحث عن قاعة أفراح، خدمة، مدينة أو رقم...',
    allCountries: 'كل الدول',
    allCities: 'كل المدن',
    cityPlaceholder: 'اختر المدينة...',
    categoriesHeading: '✨ اختر قسم خدمة الزفاف',
    allNumbersTitle: 'قائمة جميع الأرقام',
    allNumbersSubtitle: 'تصفح جميع مزودي خدمات الزفاف في مكان واحد',
    addBusinessTitle: 'أضف عملك مجانًا',
    addBusinessSubtitle: 'سجل قاعة الأفراح أو خدمتك ليتمكن العملاء من الاتصال بك مباشرة.',
    callBtn: 'اتصال',
    whatsappBtn: 'واتساب',
    chatBtn: 'دردشة',
    directionsBtn: 'الموقع',
    commentsBtn: 'التقييمات',
    editBtn: 'تعديل',
    deleteBtn: 'حذف',
    backHome: '← العودة للرئيسية',
    noListings: 'لم يتم العثور على أرقام مطابقة.',
    loginRequiredAdd: 'سجل الدخول عبر جوجل لإضافة عملك مجانًا.',
    submitListing: '✅ نشر الإعلان مجانًا',
    downloadPromoTitle: '📲 حمل تطبيق Wed Contact',
    downloadPromoDesc: 'احفظ التطبيق على هاتفك أو جهازك وافتحه بنقرة واحدة في أي وقت.',
    downloadFreeBtn: '⬇️ تحميل التطبيق مجانًا',
    shareFriendsBtn: '🔗 شارك مع الأصدقاء',
    footerOwner: 'Wed Contact · المالك: ياسر عباس',
    footerNote: 'يرجى التأكد من الأسعار والتوفر مباشرة مع مزود الخدمة قبل الحجز.',
    helpLabel: 'مساعدة',
    offlineNotice: 'وضع عدم الاتصال — عرض الأرقام المحفوظة',
    topPlacementTitle: '⭐ هل تريد تثبيت إعلانك في الأعلى؟',
    topPlacementDesc: 'تواصل معنا لإبراز عملك في مقدمة القائمة.',
    countryLabel: 'الدولة',
    cityLabel: 'المدينة',
    categoryLabel: 'القسم',
    personNameLabel: 'اسم الشخص المسؤول',
    phoneLabel: 'رقم الهاتف / واتساب',
    addressLabel: 'العنوان أو رابط خرائط جوجل (اختياري)',
    descLabel: 'تفاصيل الخدمة (اختياري)',
    useCurrentLocation: '🎯 موقعي الحالي',
    shareModalTitle: '🔗 شارك التطبيق',
    shareModalDesc: 'شارك Wed Contact عبر واتساب أو رابط مباشر:',
    copyLink: 'نسخ الرابط',
    copiedLink: 'تم النسخ!',
    close: 'إغلاق',
  },
  hi: {
    appName: 'Wed Contact',
    heroSubtitle:
      'दुनिया भर के मैरिज हॉल, फोटोग्राफर, डीजे, मेहंदी, ब्यूटी पार्लर और सभी शादी सेवाएं — सीधे कॉल या व्हाट्सएप करें!',
    downloadApp: '⬇️ ऐप डाउनलोड',
    share: '🔗 शेयर',
    chats: '💬 चैट',
    loginGoogle: 'लॉगिन',
    logout: 'लॉगआउट',
    realDownloads: 'असली डाउनलोड',
    liveViewers: 'लाइव व्यूअर्स',
    searchPlaceholder: 'मैरिज हॉल, सेवा, शहर या नंबर खोजें...',
    allCountries: 'सभी देश',
    allCities: 'सभी शहर',
    cityPlaceholder: 'शहर चुनें...',
    categoriesHeading: '✨ शादी की सेवा चुनें',
    allNumbersTitle: 'सभी नाम और नंबर',
    allNumbersSubtitle: 'सभी वेडिंग बिज़नेस एक ही सूची में',
    addBusinessTitle: 'अपना बिज़नेस मुफ़्त जोड़ें',
    addBusinessSubtitle: 'अपना मैरिज हॉल या सेवा जोड़ें ताकि ग्राहक आपसे सीधे संपर्क कर सकें।',
    callBtn: 'कॉल',
    whatsappBtn: 'व्हाट्सएप',
    chatBtn: 'चैट',
    directionsBtn: 'लोकेशन',
    commentsBtn: 'रिव्यू',
    editBtn: 'एडिट',
    deleteBtn: 'डिलीट',
    backHome: '← होम पर वापस',
    noListings: 'इस फ़िल्टर के लिए कोई नंबर नहीं मिला।',
    loginRequiredAdd: 'अपना बिज़नेस मुफ़्त जोड़ने के लिए Google से लॉगिन करें।',
    submitListing: '✅ मुफ़्त सबमिट करें',
    downloadPromoTitle: '📲 Wed Contact ऐप डाउनलोड करें',
    downloadPromoDesc: 'अपने फ़ोन या कंप्यूटर में ऐप सेव करें और एक क्लिक में खोलें।',
    downloadFreeBtn: '⬇️ मुफ़्त ऐप डाउनलोड करें',
    shareFriendsBtn: '🔗 दोस्तों को शेयर करें',
    footerOwner: 'Wed Contact · Owner: Yasir Abbas',
    footerNote: 'बुकिंग से पहले सेवा प्रदाता से कीमत और उपलब्धता की पुष्टि करें।',
    helpLabel: 'मदद',
    offlineNotice: 'ऑफ़लाइन मोड — सेव किए गए नंबर दिख रहे हैं',
    topPlacementTitle: '⭐ अपना नंबर सबसे ऊपर दिखाना है?',
    topPlacementDesc: 'अपने बिज़नेस को टॉप पर पिन कराने के लिए संपर्क करें।',
    countryLabel: 'देश',
    cityLabel: 'शहर',
    categoryLabel: 'कैटेगरी',
    personNameLabel: 'संपर्क व्यक्ति का नाम',
    phoneLabel: 'फ़ोन / व्हाट्सएप नंबर',
    addressLabel: 'पता या गूगल मैप्स लिंक (वैकल्पिक)',
    descLabel: 'सेवा का विवरण (वैकल्पिक)',
    useCurrentLocation: '🎯 वर्तमान लोकेशन',
    shareModalTitle: '🔗 ऐप शेयर करें',
    shareModalDesc: 'Wed Contact को व्हाट्सएप या लिंक से शेयर करें:',
    copyLink: 'लिंक कॉपी करें',
    copiedLink: 'कॉपी हो गया!',
    close: 'बंद करें',
  },
  es: {
    appName: 'Wed Contact',
    heroSubtitle:
      'Encuentra salones de bodas, fotógrafos, DJs, maquillaje y servicios de boda en todo el mundo — ¡Llama o envía WhatsApp!',
    downloadApp: '⬇️ Descargar App',
    share: '🔗 Compartir',
    chats: '💬 Chats',
    loginGoogle: 'Entrar',
    logout: 'Salir',
    realDownloads: 'Descargas Reales',
    liveViewers: 'En Vivo',
    searchPlaceholder: 'Buscar salón, servicio, ciudad o teléfono...',
    allCountries: 'Todos los países',
    allCities: 'Todas las ciudades',
    cityPlaceholder: 'Elegir ciudad...',
    categoriesHeading: '✨ Elige una categoría de boda',
    allNumbersTitle: 'Todos los contactos',
    allNumbersSubtitle: 'Todos los servicios de boda en un solo lugar',
    addBusinessTitle: 'Agrega tu negocio GRATIS',
    addBusinessSubtitle: 'Publica tu salón o servicio para recibir llamadas y mensajes directos.',
    callBtn: 'Llamar',
    whatsappBtn: 'WhatsApp',
    chatBtn: 'Chat',
    directionsBtn: 'Mapa',
    commentsBtn: 'Reseñas',
    editBtn: 'Editar',
    deleteBtn: 'Borrar',
    backHome: '← Volver al inicio',
    noListings: 'No se encontraron contactos con este filtro.',
    loginRequiredAdd: 'Inicia sesión con Google para publicar gratis.',
    submitListing: '✅ Publicar GRATIS',
    downloadPromoTitle: '📲 Descarga Wed Contact',
    downloadPromoDesc: 'Guarda la app en tu móvil o PC y ábrela con un solo toque.',
    downloadFreeBtn: '⬇️ Descargar Gratis (HTML)',
    shareFriendsBtn: '🔗 Compartir con amigos',
    footerOwner: 'Wed Contact · Propietario: Yasir Abbas',
    footerNote: 'Confirma precios y disponibilidad directamente antes de reservar.',
    helpLabel: 'Ayuda',
    offlineNotice: 'Modo sin conexión — Mostrando contactos guardados',
    topPlacementTitle: '⭐ ¿Quieres aparecer PRIMERO?',
    topPlacementDesc: 'Contáctanos para destacar tu negocio arriba de la lista.',
    countryLabel: 'País',
    cityLabel: 'Ciudad',
    categoryLabel: 'Categoría',
    personNameLabel: 'Nombre de contacto',
    phoneLabel: 'Teléfono / WhatsApp',
    addressLabel: 'Dirección o enlace de Google Maps (Opcional)',
    descLabel: 'Detalles del servicio (Opcional)',
    useCurrentLocation: '🎯 Ubicación actual',
    shareModalTitle: '🔗 Compartir App',
    shareModalDesc: 'Comparte Wed Contact por WhatsApp o enlace:',
    copyLink: 'Copiar enlace',
    copiedLink: '¡Copiado!',
    close: 'Cerrar',
  },
  fr: {
    appName: 'Wed Contact',
    heroSubtitle:
      'Trouvez salles de mariage, photographes, DJ, maquillage et services dans le monde entier — Appelez ou WhatsApp direct !',
    downloadApp: '⬇️ Télécharger',
    share: '🔗 Partager',
    chats: '💬 Discussions',
    loginGoogle: 'Connexion',
    logout: 'Déconnexion',
    realDownloads: 'Téléchargements',
    liveViewers: 'En ligne',
    searchPlaceholder: 'Rechercher salle, service, ville ou téléphone...',
    allCountries: 'Tous les pays',
    allCities: 'Toutes les villes',
    cityPlaceholder: 'Choisir une ville...',
    categoriesHeading: '✨ Choisissez une catégorie',
    allNumbersTitle: 'Tous les contacts',
    allNumbersSubtitle: 'Tous les services de mariage réunis en un lieu',
    addBusinessTitle: 'Ajoutez votre service GRATUITEMENT',
    addBusinessSubtitle: 'Présentez votre salle ou service afin que les clients vous contactent directement.',
    callBtn: 'Appeler',
    whatsappBtn: 'WhatsApp',
    chatBtn: 'Chat',
    directionsBtn: 'Itinéraire',
    commentsBtn: 'Avis',
    editBtn: 'Modifier',
    deleteBtn: 'Supprimer',
    backHome: '← Retour à l’accueil',
    noListings: 'Aucun contact trouvé pour ce filtre.',
    loginRequiredAdd: 'Connectez-vous avec Google pour publier gratuitement.',
    submitListing: '✅ Publier GRATUITEMENT',
    downloadPromoTitle: '📲 Téléchargez Wed Contact',
    downloadPromoDesc: 'Enregistrez l’application et ouvrez-la en un clic à tout moment.',
    downloadFreeBtn: '⬇️ Télécharger (HTML)',
    shareFriendsBtn: '🔗 Partager',
    footerOwner: 'Wed Contact · Propriétaire : Yasir Abbas',
    footerNote: 'Vérifiez les tarifs et disponibilités directement avant réservation.',
    helpLabel: 'Aide',
    offlineNotice: 'Mode hors ligne — Contacts enregistrés affichés',
    topPlacementTitle: '⭐ Épingler votre contact EN HAUT ?',
    topPlacementDesc: 'Contactez-nous pour mettre votre annonce en avant.',
    countryLabel: 'Pays',
    cityLabel: 'Ville',
    categoryLabel: 'Catégorie',
    personNameLabel: 'Nom du contact',
    phoneLabel: 'Téléphone / WhatsApp',
    addressLabel: 'Adresse ou lien Google Maps (Optionnel)',
    descLabel: 'Description du service (Optionnel)',
    useCurrentLocation: '🎯 Ma position',
    shareModalTitle: '🔗 Partager l’application',
    shareModalDesc: 'Partagez Wed Contact via WhatsApp ou lien direct :',
    copyLink: 'Copier le lien',
    copiedLink: 'Copié !',
    close: 'Fermer',
  },
  tr: {
    appName: 'Wed Contact',
    heroSubtitle:
      'Dünya genelinde düğün salonları, fotoğrafçılar, DJ, kuaför ve tüm düğün hizmetleri — Doğrudan Ara veya WhatsApp!',
    downloadApp: '⬇️ Uygulamayı İndir',
    share: '🔗 Paylaş',
    chats: '💬 Sohbetler',
    loginGoogle: 'Giriş',
    logout: 'Çıkış',
    realDownloads: 'Gerçek İndirme',
    liveViewers: 'Canlı İzleyici',
    searchPlaceholder: 'Salon, hizmet, şehir veya telefon ara...',
    allCountries: 'Tüm Ülkeler',
    allCities: 'Tüm Şehirler',
    cityPlaceholder: 'Şehir seçin...',
    categoriesHeading: '✨ Düğün Hizmeti Seçin',
    allNumbersTitle: 'Tüm Rehber',
    allNumbersSubtitle: 'Dünya çapında tüm düğün hizmetleri tek listede',
    addBusinessTitle: 'İşletmenizi ÜCRETSİZ Ekleyin',
    addBusinessSubtitle: 'Müşterilerin size doğrudan ulaşması için işletmenizi ücretsiz yayınlayın.',
    callBtn: 'Ara',
    whatsappBtn: 'WhatsApp',
    chatBtn: 'Sohbet',
    directionsBtn: 'Yol Tarifi',
    commentsBtn: 'Yorumlar',
    editBtn: 'Düzenle',
    deleteBtn: 'Sil',
    backHome: '← Ana Sayfaya Dön',
    noListings: 'Bu filtrede kayıt bulunamadı.',
    loginRequiredAdd: 'İşletmenizi ücretsiz eklemek için Google ile giriş yapın.',
    submitListing: '✅ ÜCRETSİZ Kaydet',
    downloadPromoTitle: '📲 Wed Contact Uygulamasını İndirin',
    downloadPromoDesc: 'Telefonunuza veya bilgisayarınıza kaydedip tek tıkla açın.',
    downloadFreeBtn: '⬇️ Ücretsiz İndir (HTML)',
    shareFriendsBtn: '🔗 Arkadaşlarla Paylaş',
    footerOwner: 'Wed Contact · Sahibi: Yasir Abbas',
    footerNote: 'Rezervasyon öncesi fiyat ve uygunluğu doğrudan teyit edin.',
    helpLabel: 'Yardım',
    offlineNotice: 'Çevrimdışı Mod — Kayıtlı numaralar gösteriliyor',
    topPlacementTitle: '⭐ Listenin EN ÜSTÜNDE olmak ister misiniz?',
    topPlacementDesc: 'İşletmenizi öne çıkarmak için bizimle iletişime geçin.',
    countryLabel: 'Ülke',
    cityLabel: 'Şehir',
    categoryLabel: 'Kategori',
    personNameLabel: 'Yetkili Adı',
    phoneLabel: 'Telefon / WhatsApp',
    addressLabel: 'Adres veya Google Maps Linki (İsteğe bağlı)',
    descLabel: 'Hizmet Açıklaması (İsteğe bağlı)',
    useCurrentLocation: '🎯 Mevcut Konum',
    shareModalTitle: '🔗 Uygulamayı Paylaş',
    shareModalDesc: 'Wed Contact uygulamasını WhatsApp veya bağlantı ile paylaşın:',
    copyLink: 'Linki Kopyala',
    copiedLink: 'Kopyalandı!',
    close: 'Kapat',
  },
};

export const CATEGORY_LABELS: Partial<Record<LanguageCode, Record<string, string>>> = {
  en: {
    'shadi-hall': 'Wedding Hall & Marquee',
    'dhol-wala': 'Dhol & Drummers',
    'qawwali-night': 'Qawwali & Live Music',
    'band-baja': 'Brass Band Party',
    'rent-a-car': 'Bridal Car Rental',
    'movie-maker': 'Photo & Video',
    'mehndi-wali': 'Henna / Mehndi Artist',
    'beauty-parlour': 'Bridal Beauty Salon',
    'tent-service': 'Tent & Catering',
    'dj-sound': 'DJ & Sound System',
    'shadi-card': 'Wedding Card Printing',
    decoration: 'Stage Decoration',
    atishbazi: 'Fireworks Show',
    'waiter-service': 'Waiter & Event Staff',
    'dance-group': 'Dance & Stage Show',
    'safai-wala': 'Event Cleaning',
    'dancing-ghoray': 'Wedding Horses',
    bagi: 'Horse Carriage',
    'limousine-car': 'Limousine & VIP Car',
    salon: "Groom Men's Salon",
  },
  ur: {
    'shadi-hall': 'شادی ہال اور مارکی',
    'dhol-wala': 'ڈھول اور بھنگڑا',
    'qawwali-night': 'قوالی نائٹ',
    'band-baja': 'بینڈ باجا پارٹی',
    'rent-a-car': 'رینٹ اے کار',
    'movie-maker': 'فوٹوگرافر اور مووی',
    'mehndi-wali': 'مہندی والی',
    'beauty-parlour': 'بیوٹی پارلر',
    'tent-service': 'ٹینٹ سروس اور کیٹرنگ',
    'dj-sound': 'ڈی جے ساؤنڈ سسٹم',
    'shadi-card': 'شادی کارڈ پرنٹنگ',
    decoration: 'اسٹیج ڈیکوریشن',
    atishbazi: 'آتش بازی',
    'waiter-service': 'ویٹر سروس',
    'dance-group': 'ڈانس گروپ',
    'safai-wala': 'صفائی والا',
    'dancing-ghoray': 'ڈانسنگ گھوڑے',
    bagi: 'شاہی بگھی',
    'limousine-car': 'لیموزین کار',
    salon: 'مینز سیلون',
  },
  ar: {
    'shadi-hall': 'قاعات الأفراح',
    'dhol-wala': 'طبول واستعراض',
    'qawwali-night': 'حفلات وموسيقى حية',
    'band-baja': 'فرقة موسيقية',
    'rent-a-car': 'تأجير سيارات زفاف',
    'movie-maker': 'تصوير وفيديو',
    'mehndi-wali': 'نقش الحناء',
    'beauty-parlour': 'صالون تجميل عرائس',
    'tent-service': 'خيام وضيافة',
    'dj-sound': 'دي جي وصوتيات',
    'shadi-card': 'طباعة بطاقات زفاف',
    decoration: 'تزيين وكوشة',
    atishbazi: 'ألعاب نارية',
    'waiter-service': 'ضيافة ومباشرين',
    'dance-group': 'فرقة رقص',
    'safai-wala': 'خدمات تنظيف',
    'dancing-ghoray': 'خيول استعراضية',
    bagi: 'عربة خيول ملكية',
    'limousine-car': 'ليموزين و VIP',
    salon: 'صالون حلاقة رجالي',
  },
  hi: {
    'shadi-hall': 'मैरिज हॉल और मंडप',
    'dhol-wala': 'ढोल और भांगड़ा',
    'qawwali-night': 'कव्वाली और लाइव म्यूजिक',
    'band-baja': 'बैंड बाजा पार्टी',
    'rent-a-car': 'कार रेंटल',
    'movie-maker': 'फोटो और वीडियो',
    'mehndi-wali': 'मेहंदी आर्टिस्ट',
    'beauty-parlour': 'ब्यूटी पार्लर',
    'tent-service': 'टेंट और कैटरिंग',
    'dj-sound': 'डीजे साउंड सिस्टम',
    'shadi-card': 'शादी कार्ड प्रिंटिंग',
    decoration: 'स्टेज डेकोरेशन',
    atishbazi: 'आतिशबाज़ी',
    'waiter-service': 'वेटर सर्विस',
    'dance-group': 'डांस ग्रुप',
    'safai-wala': 'सफाई सेवा',
    'dancing-ghoray': 'शादी के घोड़े',
    bagi: 'शाही बग्गी',
    'limousine-car': 'लिमोसिन और VIP कार',
    salon: 'मेंस सैलून',
  },
  es: {
    'shadi-hall': 'Salón de Bodas',
    'dhol-wala': 'Tambores en Vivo',
    'qawwali-night': 'Música en Vivo',
    'band-baja': 'Banda Musical',
    'rent-a-car': 'Alquiler de Autos',
    'movie-maker': 'Foto y Video',
    'mehndi-wali': 'Arte Henna',
    'beauty-parlour': 'Salón de Belleza',
    'tent-service': 'Carpas y Catering',
    'dj-sound': 'DJ y Sonido',
    'shadi-card': 'Invitaciones',
    decoration: 'Decoración',
    atishbazi: 'Fuegos Artificiales',
    'waiter-service': 'Meseros',
    'dance-group': 'Grupo de Baile',
    'safai-wala': 'Limpieza',
    'dancing-ghoray': 'Caballos de Gala',
    bagi: 'Carruaje Real',
    'limousine-car': 'Limusina VIP',
    salon: 'Barbería Novio',
  },
  fr: {
    'shadi-hall': 'Salle de Mariage',
    'dhol-wala': 'Percussions Live',
    'qawwali-night': 'Musique Live',
    'band-baja': 'Fanfare Festive',
    'rent-a-car': 'Location Voiture',
    'movie-maker': 'Photo & Vidéo',
    'mehndi-wali': 'Henné Artistique',
    'beauty-parlour': 'Salon de Beauté',
    'tent-service': 'Tente & Traiteur',
    'dj-sound': 'DJ & Sonorisation',
    'shadi-card': 'Faire-Part',
    decoration: 'Décoration Scène',
    atishbazi: 'Feux d’Artifice',
    'waiter-service': 'Serveurs',
    'dance-group': 'Groupe de Danse',
    'safai-wala': 'Nettoyage',
    'dancing-ghoray': 'Chevaux de Parade',
    bagi: 'Calèche Royale',
    'limousine-car': 'Limousine VIP',
    salon: 'Barbier Marié',
  },
  tr: {
    'shadi-hall': 'Düğün Salonu',
    'dhol-wala': 'Davul & Show',
    'qawwali-night': 'Canlı Müzik',
    'band-baja': 'Bando Ekibi',
    'rent-a-car': 'Gelin Arabası',
    'movie-maker': 'Fotoğraf & Video',
    'mehndi-wali': 'Kına & Henna',
    'beauty-parlour': 'Gelin Kuaförü',
    'tent-service': 'Çadır & Catering',
    'dj-sound': 'DJ & Ses Sistemi',
    'shadi-card': 'Davetiye Baskı',
    decoration: 'Sahne Süsleme',
    atishbazi: 'Havai Fişek',
    'waiter-service': 'Garson Ekibi',
    'dance-group': 'Dans Grubu',
    'safai-wala': 'Temizlik Ekibi',
    'dancing-ghoray': 'Gösteri Atları',
    bagi: 'Fayton',
    'limousine-car': 'Limuzin & VIP',
    salon: 'Damat Berberi',
  },
};

export function cleanGlobalNumber(raw: string, countryCode = 'PK'): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (countryCode === 'PK') {
    if (digits.startsWith('92') && digits.length === 12) return '0' + digits.slice(2);
    if (digits.startsWith('0092') && digits.length === 14) return '0' + digits.slice(4);
    if (digits.length === 10 && digits.startsWith('3')) return '0' + digits;
    if (digits.startsWith('03')) return digits.slice(0, 11);
  }
  return digits.slice(0, 15);
}

export function isValidGlobalNumber(cleaned: string, countryCode = 'PK'): boolean {
  if (countryCode === 'PK' && cleaned.startsWith('03')) {
    return /^03\d{9}$/.test(cleaned);
  }
  return /^\d{7,15}$/.test(cleaned);
}

export function formatGlobalNumber(raw: string, countryCode = 'PK'): string {
  const c = cleanGlobalNumber(raw, countryCode);
  if (!c) return '';
  if (c.startsWith('03') && c.length <= 11 && countryCode === 'PK') {
    if (c.length <= 4) return c;
    return `${c.slice(0, 4)}-${c.slice(4, 11)}`;
  }
  const country = getCountryByNameOrCode(countryCode);
  if (country.dialCode && c.startsWith(country.dialCode) && c.length > country.dialCode.length + 4) {
    return `+${country.dialCode} ${c.slice(country.dialCode.length)}`;
  }
  return country.dialCode ? `+${country.dialCode} ${c}` : c;
}

export function toGlobalWhatsAppNumber(raw: string, countryCode = 'PK'): string {
  const c = cleanGlobalNumber(raw, countryCode);
  if (!c) return '';
  if (c.startsWith('03') && c.length === 11) {
    return '92' + c.slice(1);
  }
  const country = getCountryByNameOrCode(countryCode);
  if (country.dialCode && !c.startsWith(country.dialCode)) {
    const trimmedZero = c.startsWith('0') ? c.slice(1) : c;
    return `${country.dialCode}${trimmedZero}`;
  }
  return c;
}

export function toGlobalTelHref(raw: string, countryCode = 'PK'): string {
  const c = cleanGlobalNumber(raw, countryCode);
  if (!c) return 'tel:';
  if (c.startsWith('03') && c.length === 11) {
    return `tel:${c}`;
  }
  const wa = toGlobalWhatsAppNumber(raw, countryCode);
  return wa ? `tel:+${wa}` : `tel:${c}`;
}
