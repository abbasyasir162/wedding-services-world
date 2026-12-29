import { type LanguageCode, TRANSLATIONS } from './global';

interface LocalizedSubtitle {
  text: string;
  dir: 'ltr' | 'rtl';
}

const SUBTITLES = {
  ur: {
    text: 'شادی ہالز، مارکی، فوٹوگرافر، ڈی جے، میک اپ آرٹسٹ، کیٹرنگ اور تمام ویڈنگ سروسز — سیدھا کال یا واٹس ایپ کریں!',
    dir: 'rtl' as const,
  },
  ar: {
    text: 'ابحث عن قاعات الأفراح، المصورين، الدي جي، التجميل، الضيافة وجميع خدمات الزفاف — اتصل أو راسل عبر واتساب مباشرة!',
    dir: 'rtl' as const,
  },
  hi: {
    text: 'मैरिज हॉल, मार्की, फोटोग्राफर, डीजे, मेकअप आर्टिस्ट, कैटरिंग और सभी शादी सेवाएं — सीधे कॉल या व्हाट्सएप करें!',
    dir: 'ltr' as const,
  },
  bn: {
    text: 'ওয়েডিং হল, ফটোগ্রাফার, ডিজে, মেকআপ আর্টিস্ট, ক্যাটারিং ও সকল বিয়ের সার্ভিস — সরাসরি কল বা হোয়াটসঅ্যাপ করুন!',
    dir: 'ltr' as const,
  },
  fa: {
    text: 'تالار عروسی، عکاس، دی‌جی، آرایشگاه، کترینگ و تمام خدمات عروسی — مستقیم تماس بگیرید یا واتساپ بفرستید!',
    dir: 'rtl' as const,
  },
  ps: {
    text: 'د ودونو تالارونه، عکاسان، ډي جی، سینګار، کیټرینګ او د ودونو ټول خدمات — نېغ په نېغه زنګ یا واټساپ وکړئ!',
    dir: 'rtl' as const,
  },
  tr: {
    text: 'Düğün salonları, fotoğrafçılar, DJ, makyaj, ikram ve tüm düğün hizmetleri — Doğrudan arayın veya WhatsApp yazın!',
    dir: 'ltr' as const,
  },
  es: {
    text: 'Encuentra salones de bodas, fotógrafos, DJs, maquillaje, catering y todos los servicios de boda — ¡Llama o envía WhatsApp directamente!',
    dir: 'ltr' as const,
  },
  fr: {
    text: 'Trouvez salles de mariage, photographes, DJ, maquillage, traiteurs et tous services de mariage — Appelez ou envoyez un WhatsApp directement !',
    dir: 'ltr' as const,
  },
  pt: {
    text: 'Encontre salões de casamento, fotógrafos, DJs, maquiagem, buffet e todos os serviços de casamento — Ligue ou chame no WhatsApp!',
    dir: 'ltr' as const,
  },
  de: {
    text: 'Finde Hochzeitssäle, Fotografen, DJs, Make-up-Artists, Catering & alle Hochzeitsservices — direkt anrufen oder per WhatsApp!',
    dir: 'ltr' as const,
  },
  it: {
    text: 'Trova sale ricevimenti, fotografi, DJ, make-up artist, catering e tutti i servizi per matrimoni — chiama o scrivi su WhatsApp!',
    dir: 'ltr' as const,
  },
  nl: {
    text: 'Vind trouwzalen, fotografen, DJ’s, visagisten, catering en alle trouwdiensten — bel of stuur direct een WhatsApp!',
    dir: 'ltr' as const,
  },
  ru: {
    text: 'Найдите банкетные залы, фотографов, диджеев, визажистов, кейтеринг и все свадебные услуги — звоните или пишите в WhatsApp!',
    dir: 'ltr' as const,
  },
  uk: {
    text: 'Знайдіть банкетні зали, фотографів, діджеїв, візажистів, кейтеринг та всі весільні послуги — телефонуйте або пишіть у WhatsApp!',
    dir: 'ltr' as const,
  },
  pl: {
    text: 'Znajdź sale weselne, fotografów, DJ-ów, wizażystki, catering i wszystkie usługi ślubne — zadzwoń lub napisz na WhatsApp!',
    dir: 'ltr' as const,
  },
  ro: {
    text: 'Găsește săli de nuntă, fotografi, DJ, make-up artiști, catering și toate serviciile de nuntă — sună sau scrie direct pe WhatsApp!',
    dir: 'ltr' as const,
  },
  el: {
    text: 'Βρείτε αίθουσες γάμου, φωτογράφους, DJ, μακιγιάζ, catering και όλες τις υπηρεσίες γάμου — καλέστε ή στείλτε WhatsApp!',
    dir: 'ltr' as const,
  },
  cs: {
    text: 'Najděte svatební sály, fotografy, DJ, vizážistky, catering a všechny svatební služby — zavolejte nebo napište na WhatsApp!',
    dir: 'ltr' as const,
  },
  sk: {
    text: 'Nájdite svadobné sály, fotografov, DJ, vizážistky, catering a všetky svadobné služby — zavolajte alebo napíšte na WhatsApp!',
    dir: 'ltr' as const,
  },
  hu: {
    text: 'Találj esküvői helyszíneket, fotósokat, DJ-ket, sminkeseket, cateringet és minden esküvői szolgáltatást — hívj vagy írj WhatsAppon!',
    dir: 'ltr' as const,
  },
  bg: {
    text: 'Открийте сватбени зали, фотографи, диджеи, грим, кетъринг и всички сватбени услуги — обадете се или пишете в WhatsApp!',
    dir: 'ltr' as const,
  },
  sv: {
    text: 'Hitta bröllopslokaler, fotografer, DJ:ar, makeupartister, catering och alla bröllopstjänster — ring eller WhatsAppa direkt!',
    dir: 'ltr' as const,
  },
  no: {
    text: 'Finn bryllupslokaler, fotografer, DJ-er, makeupartister, catering og alle bryllupstjenester — ring eller send WhatsApp direkte!',
    dir: 'ltr' as const,
  },
  da: {
    text: 'Find festlokaler, fotografer, DJs, makeupartister, catering og alle bryllupstjenester — ring eller skriv direkte på WhatsApp!',
    dir: 'ltr' as const,
  },
  fi: {
    text: 'Löydä hääpaikat, valokuvaajat, DJ:t, meikkaajat, pitopalvelut ja kaikki hääpalvelut — soita tai lähetä WhatsApp-viesti!',
    dir: 'ltr' as const,
  },
  he: {
    text: 'מצאו אולמות אירועים, צלמים, דיג׳יי, איפור, קייטרינג וכל שירותי החתונה — התקשרו או שלחו וואטסאפ ישירות!',
    dir: 'rtl' as const,
  },
  zh: {
    text: '查找婚宴大厅、摄影师、DJ、化妆师、餐饮及所有婚礼服务 — 直接致电或发送 WhatsApp！',
    dir: 'ltr' as const,
  },
  zhTW: {
    text: '尋找婚宴會館、攝影師、DJ、新娘秘書、外燴及所有婚禮服務 — 直接來電或傳送 WhatsApp！',
    dir: 'ltr' as const,
  },
  ja: {
    text: '結婚式場、カメラマン、DJ、メイク、ケータリングなど全てのブライダルサービス — 直接お電話またはWhatsAppで！',
    dir: 'ltr' as const,
  },
  ko: {
    text: '웨딩홀, 포토그래퍼, DJ, 메이크업, 케이터링 및 모든 웨딩 서비스 — 직접 전화하거나 WhatsApp으로 문의하세요!',
    dir: 'ltr' as const,
  },
  id: {
    text: 'Temukan gedung pernikahan, fotografer, DJ, perias pengantin, katering & semua layanan pernikahan — Hubungi atau WhatsApp langsung!',
    dir: 'ltr' as const,
  },
  ms: {
    text: 'Cari dewan perkahwinan, jurugambar, DJ, jurusolek, katering & semua perkhidmatan perkahwinan — Hubungi atau WhatsApp terus!',
    dir: 'ltr' as const,
  },
  th: {
    text: 'ค้นหาสถานที่จัดงานแต่ง ช่างภาพ ดีเจ ช่างแต่งหน้า จัดเลี้ยง และบริการงานแต่งทั้งหมด — โทรหรือส่ง WhatsApp ได้โดยตรง!',
    dir: 'ltr' as const,
  },
  vi: {
    text: 'Tìm sảnh cưới, nhiếp ảnh gia, DJ, trang điểm, tiệc cưới & mọi dịch vụ cưới hỏi — Gọi hoặc nhắn WhatsApp trực tiếp!',
    dir: 'ltr' as const,
  },
  tl: {
    text: 'Maghanap ng wedding halls, photographers, DJs, makeup artists, catering at lahat ng wedding services — Tumawag o mag-WhatsApp diretso!',
    dir: 'ltr' as const,
  },
  ne: {
    text: 'पार्टी प्यालेस, फोटोग्राफर, डीजे, मेकअप आर्टिस्ट, क्याटरिङ र सबै विवाह सेवाहरू — सिधै कल वा व्हाट्सएप गर्नुहोस्!',
    dir: 'ltr' as const,
  },
  si: {
    text: 'මංගල ශාලා, ඡායාරූප ශිල්පීන්, DJ, වේශ නිරූපණ, කේටරින් සහ සියලුම මංගල සේවා — කෙලින්ම අමතන්න හෝ WhatsApp කරන්න!',
    dir: 'ltr' as const,
  },
  my: {
    text: 'မင်္ဂလာခန်းမ၊ ဓာတ်ပုံဆရာ၊ DJ၊ မိတ်ကပ်၊ အစားအသောက်နှင့် မင်္ဂလာဝန်ဆောင်မှုအားလုံး — တိုက်ရိုက်ဖုန်းဆက် သို့မဟုတ် WhatsApp ပို့ပါ!',
    dir: 'ltr' as const,
  },
  kk: {
    text: 'Тойхана, фотограф, диджей, визажист, кейтеринг және барлық той қызметтері — тікелей қоңырау шалыңыз немесе WhatsApp жазыңыз!',
    dir: 'ltr' as const,
  },
  uz: {
    text: 'To‘yxona, fotograf, DJ, vizajist, keytering va barcha to‘y xizmatlari — to‘g‘ridan-to‘g‘ri qo‘ng‘iroq qiling yoki WhatsApp yozing!',
    dir: 'ltr' as const,
  },
  az: {
    text: 'Şadlıq sarayları, fotoqraflar, DJ, makiyaj, keyterinq və bütün toy xidmətləri — birbaşa zəng edin və ya WhatsApp yazın!',
    dir: 'ltr' as const,
  },
  sw: {
    text: 'Pata kumbi za harusi, wapiga picha, DJ, wataalamu wa urembo, upishi na huduma zote za harusi — Piga simu au WhatsApp moja kwa moja!',
    dir: 'ltr' as const,
  },
  am: {
    text: 'የሠርግ አዳራሾችን፣ ፎቶግራፍ አንሺዎችን፣ ዲጄ፣ ሜካፕ፣ ምግብ እና ሁሉንም የሠርግ አገልግሎቶች ያግኙ — በቀጥታ ይደውሉ ወይም በWhatsApp ይላኩ!',
    dir: 'ltr' as const,
  },
  so: {
    text: 'Ka hel hoolalka arooska, sawir-qaadayaasha, DJ, qurxinta, cuntada iyo dhammaan adeegyada arooska — Wac ama WhatsApp toos ah u dir!',
    dir: 'ltr' as const,
  },
  sq: {
    text: 'Gjeni salla dasmash, fotografë, DJ, grim, catering dhe të gjitha shërbimet e dasmave — Telefononi ose shkruani direkt në WhatsApp!',
    dir: 'ltr' as const,
  },
  sr: {
    text: 'Pronađite svadbene sale, fotografe, DJ-eve, šminkere, ketering i sve svadbene usluge — pozovite ili pišite direktno na WhatsApp!',
    dir: 'ltr' as const,
  },
  ka: {
    text: 'იპოვეთ საქორწილო დარბაზები, ფოტოგრაფები, DJ, მაკიაჟი, ქეითერინგი და ყველა საქორწილო სერვისი — დარეკეთ ან მოგვწერეთ WhatsApp-ზე!',
    dir: 'ltr' as const,
  },
  hy: {
    text: 'Գտեք հարսանյաց սրահներ, լուսանկարիչներ, DJ, դիմահարդարում, քեյթերինգ և բոլոր հարսանյաց ծառայությունները — զանգահարեք կամ գրեք WhatsApp-ով:',
    dir: 'ltr' as const,
  },
  km: {
    text: 'ស្វែងរកសាលអាពាហ៍ពិពាហ៍ អ្នកថតរូប DJ អ្នកផាត់មុខ អាហារ និងសេវាកម្មអាពាហ៍ពិពាហ៍ទាំងអស់ — ទូរស័ព្ទ ឬផ្ញើ WhatsApp ដោយផ្ទាល់!',
    dir: 'ltr' as const,
  },
  lo: {
    text: 'ຊອກຫາຫ້ອງງານແຕ່ງ, ຊ່າງພາບ, DJ, ຊ່າງແຕ່ງໜ້າ, ອາຫານ ແລະ ບໍລິການງານແຕ່ງທັງໝົດ — ໂທ ຫຼື ສົ່ງ WhatsApp ໂດຍກົງ!',
    dir: 'ltr' as const,
  },
  mn: {
    text: 'Хуримын танхим, гэрэл зурагчин, DJ, нүүр будалт, катеринг болон бүх хуримын үйлчилгээ — шууд залгах эсвэл WhatsApp бичээрэй!',
    dir: 'ltr' as const,
  },
} satisfies Record<string, LocalizedSubtitle>;

const COUNTRY_SUBTITLE_MAP: Record<string, LocalizedSubtitle> = {
  // South Asia
  PK: SUBTITLES.ur,
  IN: SUBTITLES.hi,
  BD: SUBTITLES.bn,
  AF: SUBTITLES.ps,
  IR: SUBTITLES.fa,
  TJ: SUBTITLES.fa,
  NP: SUBTITLES.ne,
  LK: SUBTITLES.si,

  // Arabic-speaking countries
  SA: SUBTITLES.ar,
  AE: SUBTITLES.ar,
  EG: SUBTITLES.ar,
  QA: SUBTITLES.ar,
  KW: SUBTITLES.ar,
  OM: SUBTITLES.ar,
  BH: SUBTITLES.ar,
  JO: SUBTITLES.ar,
  LB: SUBTITLES.ar,
  IQ: SUBTITLES.ar,
  SY: SUBTITLES.ar,
  YE: SUBTITLES.ar,
  PS: SUBTITLES.ar,
  LY: SUBTITLES.ar,
  TN: SUBTITLES.ar,
  DZ: SUBTITLES.ar,
  MA: SUBTITLES.ar,
  SD: SUBTITLES.ar,
  MR: SUBTITLES.ar,
  KM: SUBTITLES.ar,
  DJ: SUBTITLES.ar,

  // Turkish & Central Asia / Caucasus
  TR: SUBTITLES.tr,
  AZ: SUBTITLES.az,
  KZ: SUBTITLES.kk,
  UZ: SUBTITLES.uz,
  KG: SUBTITLES.ru,
  TM: SUBTITLES.ru,
  GE: SUBTITLES.ka,
  AM: SUBTITLES.hy,

  // Europe
  FR: SUBTITLES.fr,
  BE: SUBTITLES.fr,
  MC: SUBTITLES.fr,
  LU: SUBTITLES.fr,
  SN: SUBTITLES.fr,
  CI: SUBTITLES.fr,
  CM: SUBTITLES.fr,
  ML: SUBTITLES.fr,
  BF: SUBTITLES.fr,
  NE: SUBTITLES.fr,
  TG: SUBTITLES.fr,
  BJ: SUBTITLES.fr,
  GN: SUBTITLES.fr,
  CD: SUBTITLES.fr,
  CG: SUBTITLES.fr,
  GA: SUBTITLES.fr,
  TD: SUBTITLES.fr,
  HT: SUBTITLES.fr,
  MG: SUBTITLES.fr,

  ES: SUBTITLES.es,
  MX: SUBTITLES.es,
  AR: SUBTITLES.es,
  CO: SUBTITLES.es,
  PE: SUBTITLES.es,
  CL: SUBTITLES.es,
  EC: SUBTITLES.es,
  VE: SUBTITLES.es,
  GT: SUBTITLES.es,
  CU: SUBTITLES.es,
  BO: SUBTITLES.es,
  DO: SUBTITLES.es,
  HN: SUBTITLES.es,
  PY: SUBTITLES.es,
  SV: SUBTITLES.es,
  NI: SUBTITLES.es,
  CR: SUBTITLES.es,
  PA: SUBTITLES.es,
  UY: SUBTITLES.es,
  PR: SUBTITLES.es,
  GQ: SUBTITLES.es,

  PT: SUBTITLES.pt,
  BR: SUBTITLES.pt,
  AO: SUBTITLES.pt,
  MZ: SUBTITLES.pt,
  CV: SUBTITLES.pt,
  GW: SUBTITLES.pt,
  ST: SUBTITLES.pt,

  DE: SUBTITLES.de,
  AT: SUBTITLES.de,
  CH: SUBTITLES.de,
  LI: SUBTITLES.de,
  IT: SUBTITLES.it,
  SM: SUBTITLES.it,
  VA: SUBTITLES.it,
  NL: SUBTITLES.nl,
  SR: SUBTITLES.nl,
  RU: SUBTITLES.ru,
  BY: SUBTITLES.ru,
  UA: SUBTITLES.uk,
  PL: SUBTITLES.pl,
  RO: SUBTITLES.ro,
  MD: SUBTITLES.ro,
  GR: SUBTITLES.el,
  CY: SUBTITLES.el,
  CZ: SUBTITLES.cs,
  SK: SUBTITLES.sk,
  HU: SUBTITLES.hu,
  BG: SUBTITLES.bg,
  SE: SUBTITLES.sv,
  NO: SUBTITLES.no,
  DK: SUBTITLES.da,
  FI: SUBTITLES.fi,
  AL: SUBTITLES.sq,
  XK: SUBTITLES.sq,
  RS: SUBTITLES.sr,
  BA: SUBTITLES.sr,
  HR: SUBTITLES.sr,
  ME: SUBTITLES.sr,
  IL: SUBTITLES.he,

  // East & Southeast Asia
  CN: SUBTITLES.zh,
  TW: SUBTITLES.zhTW,
  HK: SUBTITLES.zhTW,
  MO: SUBTITLES.zhTW,
  JP: SUBTITLES.ja,
  KR: SUBTITLES.ko,
  ID: SUBTITLES.id,
  MY: SUBTITLES.ms,
  BN: SUBTITLES.ms,
  TH: SUBTITLES.th,
  VN: SUBTITLES.vi,
  PH: SUBTITLES.tl,
  MM: SUBTITLES.my,
  KH: SUBTITLES.km,
  LA: SUBTITLES.lo,
  MN: SUBTITLES.mn,

  // Africa
  KE: SUBTITLES.sw,
  TZ: SUBTITLES.sw,
  ET: SUBTITLES.am,
  SO: SUBTITLES.so,
};

export function getHeroSubtitleForCountry(
  countryCode: string,
  language: LanguageCode
): LocalizedSubtitle {
  if (language !== 'en') {
    const dir: 'ltr' | 'rtl' = language === 'ur' || language === 'ar' ? 'rtl' : 'ltr';
    return { text: TRANSLATIONS[language].heroSubtitle, dir };
  }
  const code = (countryCode || '').trim().toUpperCase();
  if (code && COUNTRY_SUBTITLE_MAP[code]) {
    return COUNTRY_SUBTITLE_MAP[code];
  }
  return { text: TRANSLATIONS.en.heroSubtitle, dir: 'ltr' };
}
