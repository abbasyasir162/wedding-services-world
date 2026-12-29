import { type LanguageCode } from './global';

export interface CongratsListingInfo {
  listingId?: string;
  personName?: string;
  shopName?: string;
  category?: string;
  displayNumber?: string;
  city?: string;
  country?: string;
}

export interface CongratsCopy {
  dir: 'ltr' | 'rtl';
  heading: string;
  offerText: string;
  shareBtn: (count: number) => string;
  sharedDone: string;
  screenshotBtn: string;
  unlockHint: (remaining: number) => string;
  closeBtn: string;
  shareOfferMsg: (url: string) => string;
}

const SUPPORT_NUMBER = '03497455540';
export const PUBLIC_APP_SHARE_URL = 'https://wedcontact.com/';

/**
 * Message sent to the owner (03497455540) after completing 3/3 shares.
 * Always in English with the user's full listing identity so the owner
 * can immediately find and promote the number to #1.
 */
export function buildOwnerVipWhatsAppMsg(info?: CongratsListingInfo | null): string {
  const lines: string[] = [
    'Hello! I added my wedding service on Wed Contact and shared the app with 3 people (3/3) to confirm my FREE VIP TOP offer.',
    '',
  ];

  if (info) {
    lines.push('My Details:');
    if (info.personName) lines.push(`Name: ${info.personName}`);
    if (info.shopName) lines.push(`Business: ${info.shopName}`);
    if (info.category) lines.push(`Service: ${info.category}`);
    if (info.displayNumber) lines.push(`Phone: ${info.displayNumber}`);
    const locationParts = [info.city, info.country].filter(Boolean).join(', ');
    if (locationParts) lines.push(`Location: ${locationParts}`);
    lines.push('');
  }

  lines.push('I have confirmed my 3/3 shares to move my number to VIP TOP until someone else shares. (Next boost available after 7 days.) Thank you!');
  return lines.join('\n');
}

const COPIES = {
  en: {
    dir: 'ltr',
    heading: '🎉 FREE VIP Offer 🎉',
    offerText:
      'Share with 3 people and confirm — your number will be placed at the very top as VIP Number 1.',
    shareBtn: (count) => `📲 Share on WhatsApp with 3 People (${count}/3)`,
    sharedDone: '✅ Shared with 3 People (3/3)',
    screenshotBtn: 'Confirm',
    unlockHint: (remaining) =>
      `Share ${remaining} more time${remaining === 1 ? '' : 's'} to unlock the Confirm button`,
    closeBtn: 'Close',
    shareOfferMsg: (url) =>
      `Hello, I have added my wedding service on the Wed Contact app for FREE. Add your number too so customers can call you directly: ${url}`,
  },
  ur: {
    dir: 'ltr',
    heading: '🎉 FREE VIP Offer 🎉',
    offerText:
      '3 logo ko share kar ke confirm kar dein, aap ka number sab se upar VIP Number 1 par laga diya jaye ga.',
    shareBtn: (count) => `📲 WhatsApp پر 3 لوگوں کو شیئر کریں (${count}/3)`,
    sharedDone: '✅ 3 لوگوں کو شیئر مکمل (3/3)',
    screenshotBtn: 'Confirm',
    unlockHint: (remaining) => `Confirm button kholne ke liye mazeed ${remaining} dafa share karein`,
    closeBtn: 'بند کریں',
    shareOfferMsg: (url) =>
      `السلام علیکم، میں نے اپنی شادی سروس Wed Contact ایپ پر FREE شامل کر دی ہے۔ آپ بھی اپنا نمبر شامل کر لیں، کسٹمر سیدھا کال کرے گا: ${url}`,
  },
  ar: {
    dir: 'rtl',
    heading: '🎉 عرض VIP مجاني 🎉',
    offerText:
      'شارك التطبيق مع 3 أشخاص وأرسل لقطة الشاشة — سيتم وضع رقمك في أعلى القائمة TOP حتى يشارك شخص آخر! يمكنك رفعه مجدداً بعد 7 أيام.',
    shareBtn: (count) => `📲 شارك عبر واتساب مع 3 أشخاص (${count}/3)`,
    sharedDone: '✅ تمت المشاركة مع 3 أشخاص (3/3)',
    screenshotBtn: '💬 أرسل لقطة الشاشة على واتساب',
    unlockHint: (remaining) => `شارك ${remaining} مرات إضافية لفتح زر لقطة الشاشة`,
    closeBtn: 'إغلاق',
    shareOfferMsg: (url) =>
      `السلام عليكم، لقد أضفت خدمة الزفاف الخاصة بي على تطبيق Wed Contact مجاناً. أضف رقمك أيضاً ليتصل بك العملاء مباشرة: ${url}`,
  },
  hi: {
    dir: 'ltr',
    heading: '🎉 FREE VIP Offer 🎉',
    offerText:
      '3 लोगों को शेयर करके स्क्रीनशॉट भेजें — आपका नंबर सबसे ऊपर TOP रहेगा जब तक कोई और शेयर न करे! 7 दिन बाद आप दोबारा टॉप पर ला सकते हैं।',
    shareBtn: (count) => `📲 WhatsApp पर 3 लोगों को शेयर करें (${count}/3)`,
    sharedDone: '✅ 3 लोगों को शेयर पूरा (3/3)',
    screenshotBtn: '💬 WhatsApp पर स्क्रीनशॉट भेजें',
    unlockHint: (remaining) => `स्क्रीनशॉट बटन खोलने के लिए ${remaining} बार और शेयर करें`,
    closeBtn: 'बंद करें',
    shareOfferMsg: (url) =>
      `नमस्ते, मैंने अपनी शादी की सर्विस Wed Contact ऐप पर FREE जोड़ दी है। आप भी अपना नंबर जोड़ लें, कस्टमर सीधे कॉल करेगा: ${url}`,
  },
  bn: {
    dir: 'ltr',
    heading: '🎉 FREE VIP Offer 🎉',
    offerText:
      '৩ জনকে শেয়ার করে স্ক্রিনশট পাঠান — অন্য কেউ শেয়ার না করা পর্যন্ত আপনার নম্বর সবার উপরে TOP থাকবে! ৭ দিন পর আবার টপে আনতে পারবেন।',
    shareBtn: (count) => `📲 WhatsApp-এ ৩ জনকে শেয়ার করুন (${count}/3)`,
    sharedDone: '✅ ৩ জনকে শেয়ার সম্পন্ন (3/3)',
    screenshotBtn: '💬 WhatsApp-এ স্ক্রিনশট পাঠান',
    unlockHint: (remaining) => `স্ক্রিনশট বাটন খুলতে আরও ${remaining} বার শেয়ার করুন`,
    closeBtn: 'বন্ধ করুন',
    shareOfferMsg: (url) =>
      `আসসালামু আলাইকুম, আমি আমার বিয়ের সার্ভিস Wed Contact অ্যাপে FREE যোগ করেছি। আপনিও আপনার নম্বর যোগ করুন, কাস্টমার সরাসরি কল করবে: ${url}`,
  },
  fa: {
    dir: 'rtl',
    heading: '🎉 پیشنهاد ویژه VIP رایگان 🎉',
    offerText:
      'برنامه را با ۳ نفر به اشتراک بگذارید و اسکرین‌شات بفرستید — شماره شما تا زمانی که شخص دیگری به اشتراک نگذارد در بالای لیست TOP می‌ماند! پس از ۷ روز دوباره می‌توانید آن را بالا بیاورید.',
    shareBtn: (count) => `📲 اشتراک‌گذاری با ۳ نفر در واتساپ (${count}/3)`,
    sharedDone: '✅ اشتراک‌گذاری با ۳ نفر انجام شد (3/3)',
    screenshotBtn: '💬 ارسال اسکرین‌شات در واتساپ',
    unlockHint: (remaining) => `برای باز شدن دکمه اسکرین‌شات ${remaining} بار دیگر اشتراک‌گذاری کنید`,
    closeBtn: 'بستن',
    shareOfferMsg: (url) =>
      `سلام، من خدمات عروسی خودم را به صورت رایگان در برنامه Wed Contact ثبت کردم. شما هم شماره خود را ثبت کنید تا مشتری مستقیم تماس بگیرد: ${url}`,
  },
  ps: {
    dir: 'rtl',
    heading: '🎉 وړیا VIP آفر 🎉',
    offerText:
      'له ۳ کسانو سره شریک کړئ او سکرین‌شاټ راولېږئ — ستاسو شمېره به تر هغو د لېست په سر کې TOP وي تر څو بل څوک شریک نه کړي! له ۷ ورځو وروسته یې بیا پورته راوستلی شئ.',
    shareBtn: (count) => `📲 په واټساپ کې له ۳ کسانو سره شریک کړئ (${count}/3)`,
    sharedDone: '✅ له ۳ کسانو سره شریک شو (3/3)',
    screenshotBtn: '💬 په واټساپ کې سکرین‌شاټ ولېږئ',
    unlockHint: (remaining) => `د سکرین‌شاټ تڼۍ خلاصولو لپاره ${remaining} ځله نور شریک کړئ`,
    closeBtn: 'بندول',
    shareOfferMsg: (url) =>
      `السلام علیکم، ما خپل د واده خدمتونه په Wed Contact اپلیکېشن کې FREE اضافه کړل. تاسو هم خپله شمېره اضافه کړئ، پیرودونکی به نېغ په نېغه زنګ ووهي: ${url}`,
  },
  tr: {
    dir: 'ltr',
    heading: '🎉 ÜCRETSİZ VIP Fırsatı 🎉',
    offerText:
      '3 kişiyle paylaşın ve ekran görüntüsü gönderin; başka biri paylaşana kadar numaranız en üstte TOP kalır! 7 gün sonra tekrar en üste taşıyabilirsiniz.',
    shareBtn: (count) => `📲 WhatsApp’ta 3 Kişiyle Paylaş (${count}/3)`,
    sharedDone: '✅ 3 Kişiyle Paylaşıldı (3/3)',
    screenshotBtn: '💬 WhatsApp’ta Ekran Görüntüsü Gönder',
    unlockHint: (remaining) => `Ekran görüntüsü butonunu açmak için ${remaining} kez daha paylaşın`,
    closeBtn: 'Kapat',
    shareOfferMsg: (url) =>
      `Selamünaleyküm, düğün hizmetimi Wed Contact uygulamasına ÜCRETSİZ ekledim. Siz de numaranızı ekleyin, müşteriler doğrudan arasın: ${url}`,
  },
  es: {
    dir: 'ltr',
    heading: '🎉 Oferta VIP GRATIS 🎉',
    offerText:
      'Compártelo con 3 personas y envía una captura: ¡tu número quedará TOP arriba hasta que alguien más comparta! Podrás volver a subirlo después de 7 días.',
    shareBtn: (count) => `📲 Compartir en WhatsApp con 3 personas (${count}/3)`,
    sharedDone: '✅ Compartido con 3 personas (3/3)',
    screenshotBtn: '💬 Enviar Captura por WhatsApp',
    unlockHint: (remaining) =>
      `Comparte ${remaining} vez${remaining === 1 ? '' : 'es'} más para desbloquear el botón`,
    closeBtn: 'Cerrar',
    shareOfferMsg: (url) =>
      `Hola, agregué mi servicio de bodas GRATIS en la app Wed Contact. Agrega tu número también para que los clientes te llamen directamente: ${url}`,
  },
  fr: {
    dir: 'ltr',
    heading: '🎉 Offre VIP GRATUITE 🎉',
    offerText:
      'Partagez avec 3 personnes et envoyez une capture : votre numéro reste TOP en tête jusqu’à ce que quelqu’un d’autre partage ! Vous pourrez le remonter après 7 jours.',
    shareBtn: (count) => `📲 Partager sur WhatsApp avec 3 personnes (${count}/3)`,
    sharedDone: '✅ Partagé avec 3 personnes (3/3)',
    screenshotBtn: '💬 Envoyer la capture sur WhatsApp',
    unlockHint: (remaining) => `Partagez encore ${remaining} fois pour débloquer le bouton`,
    closeBtn: 'Fermer',
    shareOfferMsg: (url) =>
      `Bonjour, j’ai ajouté mon service de mariage GRATUITEMENT sur l’application Wed Contact. Ajoutez aussi votre numéro pour que les clients vous appellent directement : ${url}`,
  },
  pt: {
    dir: 'ltr',
    heading: '🎉 Oferta VIP GRÁTIS 🎉',
    offerText:
      'Compartilhe com 3 pessoas e envie o print — seu número fica TOP no topo até outra pessoa compartilhar! Após 7 dias, você pode subir novamente.',
    shareBtn: (count) => `📲 Compartilhar no WhatsApp com 3 pessoas (${count}/3)`,
    sharedDone: '✅ Compartilhado com 3 pessoas (3/3)',
    screenshotBtn: '💬 Enviar Print no WhatsApp',
    unlockHint: (remaining) =>
      `Compartilhe mais ${remaining} vez${remaining === 1 ? '' : 'es'} para liberar o botão`,
    closeBtn: 'Fechar',
    shareOfferMsg: (url) =>
      `Olá, adicionei meu serviço de casamento GRÁTIS no app Wed Contact. Adicione seu número também para os clientes ligarem diretamente: ${url}`,
  },
  de: {
    dir: 'ltr',
    heading: '🎉 GRATIS VIP-Angebot 🎉',
    offerText:
      'Teile die App mit 3 Personen und sende einen Screenshot — deine Nummer bleibt TOP ganz oben, bis jemand anderes teilt! Nach 7 Tagen kannst du erneut nach oben rücken.',
    shareBtn: (count) => `📲 Auf WhatsApp mit 3 Personen teilen (${count}/3)`,
    sharedDone: '✅ Mit 3 Personen geteilt (3/3)',
    screenshotBtn: '💬 Screenshot per WhatsApp senden',
    unlockHint: (remaining) => `Noch ${remaining}× teilen, um den Screenshot-Button freizuschalten`,
    closeBtn: 'Schließen',
    shareOfferMsg: (url) =>
      `Hallo, ich habe meinen Hochzeitsservice KOSTENLOS in der App Wed Contact hinzugefügt. Trag deine Nummer auch ein, damit Kunden direkt anrufen können: ${url}`,
  },
  it: {
    dir: 'ltr',
    heading: '🎉 Offerta VIP GRATIS 🎉',
    offerText:
      'Condividi con 3 persone e invia uno screenshot: il tuo numero resta TOP in cima finché qualcun altro non condivide! Dopo 7 giorni puoi tornare in cima.',
    shareBtn: (count) => `📲 Condividi su WhatsApp con 3 persone (${count}/3)`,
    sharedDone: '✅ Condiviso con 3 persone (3/3)',
    screenshotBtn: '💬 Invia Screenshot su WhatsApp',
    unlockHint: (remaining) =>
      `Condividi ancora ${remaining} volt${remaining === 1 ? 'a' : 'e'} per sbloccare il pulsante`,
    closeBtn: 'Chiudi',
    shareOfferMsg: (url) =>
      `Ciao, ho aggiunto il mio servizio matrimoni GRATIS sull’app Wed Contact. Aggiungi anche il tuo numero così i clienti ti chiamano direttamente: ${url}`,
  },
  nl: {
    dir: 'ltr',
    heading: '🎉 GRATIS VIP Aanbieding 🎉',
    offerText:
      'Deel met 3 personen en stuur een screenshot — jouw nummer blijft TOP bovenaan tot iemand anders deelt! Na 7 dagen kun je opnieuw naar boven.',
    shareBtn: (count) => `📲 Deel via WhatsApp met 3 personen (${count}/3)`,
    sharedDone: '✅ Gedeeld met 3 personen (3/3)',
    screenshotBtn: '💬 Screenshot via WhatsApp sturen',
    unlockHint: (remaining) => `Deel nog ${remaining} keer om de knop te ontgrendelen`,
    closeBtn: 'Sluiten',
    shareOfferMsg: (url) =>
      `Hallo, ik heb mijn trouwdienst GRATIS toegevoegd op de app Wed Contact. Voeg ook jouw nummer toe zodat klanten je direct kunnen bellen: ${url}`,
  },
  ru: {
    dir: 'ltr',
    heading: '🎉 БЕСПЛАТНОЕ VIP-предложение 🎉',
    offerText:
      'Поделитесь с 3 людьми и отправьте скриншот — ваш номер будет TOP наверху, пока кто-то другой не поделится! Через 7 дней можно снова поднять.',
    shareBtn: (count) => `📲 Поделиться в WhatsApp с 3 людьми (${count}/3)`,
    sharedDone: '✅ Вы поделились с 3 людьми (3/3)',
    screenshotBtn: '💬 Отправить скриншот в WhatsApp',
    unlockHint: (remaining) => `Поделитесь ещё ${remaining} раз(а), чтобы открыть кнопку`,
    closeBtn: 'Закрыть',
    shareOfferMsg: (url) =>
      `Здравствуйте, я БЕСПЛАТНО добавил(а) свою свадебную услугу в приложение Wed Contact. Добавьте и свой номер, чтобы клиенты звонили напрямую: ${url}`,
  },
  uk: {
    dir: 'ltr',
    heading: '🎉 БЕЗКОШТОВНА VIP-пропозиція 🎉',
    offerText:
      'Поділіться з 3 людьми та надішліть скріншот — ваш номер буде TOP зверху, доки хтось інший не поділиться! Через 7 днів можна знову підняти.',
    shareBtn: (count) => `📲 Поділитися у WhatsApp з 3 людьми (${count}/3)`,
    sharedDone: '✅ Поділилися з 3 людьми (3/3)',
    screenshotBtn: '💬 Надіслати скріншот у WhatsApp',
    unlockHint: (remaining) => `Поділіться ще ${remaining} раз(и), щоб відкрити кнопку`,
    closeBtn: 'Закрити',
    shareOfferMsg: (url) =>
      `Вітаю, я БЕЗКОШТОВНО додав(ла) свою весільну послугу в додаток Wed Contact. Додайте і свій номер, щоб клієнти телефонували напряму: ${url}`,
  },
  pl: {
    dir: 'ltr',
    heading: '🎉 DARMOWA Oferta VIP 🎉',
    offerText:
      'Udostępnij 3 osobom i wyślij zrzut ekranu — Twój numer zostanie TOP na górze, dopóki ktoś inny nie udostępni! Po 7 dniach możesz znów go podbić.',
    shareBtn: (count) => `📲 Udostępnij na WhatsApp 3 osobom (${count}/3)`,
    sharedDone: '✅ Udostępniono 3 osobom (3/3)',
    screenshotBtn: '💬 Wyślij zrzut na WhatsApp',
    unlockHint: (remaining) => `Udostępnij jeszcze ${remaining} raz(y), aby odblokować przycisk`,
    closeBtn: 'Zamknij',
    shareOfferMsg: (url) =>
      `Cześć, dodałem/am moją usługę ślubną ZA DARMO w aplikacji Wed Contact. Dodaj też swój numer, aby klienci dzwonili bezpośrednio: ${url}`,
  },
  ro: {
    dir: 'ltr',
    heading: '🎉 Ofertă VIP GRATUITĂ 🎉',
    offerText:
      'Distribuie la 3 persoane și trimite captura — numărul tău rămâne TOP în top până când altcineva distribuie! După 7 zile îl poți urca din nou.',
    shareBtn: (count) => `📲 Distribuie pe WhatsApp la 3 persoane (${count}/3)`,
    sharedDone: '✅ Distribuit la 3 persoane (3/3)',
    screenshotBtn: '💬 Trimite Captura pe WhatsApp',
    unlockHint: (remaining) => `Distribuie încă de ${remaining} ori pentru a debloca butonul`,
    closeBtn: 'Închide',
    shareOfferMsg: (url) =>
      `Salut, mi-am adăugat serviciul de nuntă GRATUIT în aplicația Wed Contact. Adaugă și tu numărul tău ca să te sune clienții direct: ${url}`,
  },
  el: {
    dir: 'ltr',
    heading: '🎉 ΔΩΡΕΑΝ Προσφορά VIP 🎉',
    offerText:
      'Μοιραστείτε το με 3 άτομα και στείλτε screenshot — ο αριθμός σας μένει TOP στην κορυφή μέχρι να μοιραστεί κάποιος άλλος! Μετά από 7 ημέρες μπορείτε να τον ανεβάσετε ξανά.',
    shareBtn: (count) => `📲 Κοινοποίηση στο WhatsApp σε 3 άτομα (${count}/3)`,
    sharedDone: '✅ Κοινοποιήθηκε σε 3 άτομα (3/3)',
    screenshotBtn: '💬 Αποστολή Screenshot στο WhatsApp',
    unlockHint: (remaining) => `Κοινοποιήστε ${remaining} ακόμη φορές για να ξεκλειδώσετε το κουμπί`,
    closeBtn: 'Κλείσιμο',
    shareOfferMsg: (url) =>
      `Γεια σας, πρόσθεσα την υπηρεσία γάμου μου ΔΩΡΕΑΝ στην εφαρμογή Wed Contact. Προσθέστε κι εσείς τον αριθμό σας για να σας καλούν οι πελάτες απευθείας: ${url}`,
  },
  zh: {
    dir: 'ltr',
    heading: '🎉 免费 VIP 优惠 🎉',
    offerText: '分享给 3 个人并发送截图 — 您的号码将置顶 TOP，直到其他人分享为止！7 天后可再次置顶。',
    shareBtn: (count) => `📲 分享给 3 位 WhatsApp 好友 (${count}/3)`,
    sharedDone: '✅ 已分享给 3 人 (3/3)',
    screenshotBtn: '💬 通过 WhatsApp 发送截图',
    unlockHint: (remaining) => `再分享 ${remaining} 次即可解锁截图按钮`,
    closeBtn: '关闭',
    shareOfferMsg: (url) =>
      `您好，我已在 Wed Contact 应用免费添加了我的婚礼服务。您也可以添加您的号码，让客户直接致电：${url}`,
  },
  zhTW: {
    dir: 'ltr',
    heading: '🎉 免費 VIP 優惠 🎉',
    offerText: '分享給 3 個人並傳送截圖 — 您的號碼將置頂 TOP，直到其他人分享為止！7 天後可再次置頂。',
    shareBtn: (count) => `📲 分享給 3 位 WhatsApp 好友 (${count}/3)`,
    sharedDone: '✅ 已分享給 3 人 (3/3)',
    screenshotBtn: '💬 透過 WhatsApp 傳送截圖',
    unlockHint: (remaining) => `再分享 ${remaining} 次即可解鎖截圖按鈕`,
    closeBtn: '關閉',
    shareOfferMsg: (url) =>
      `您好，我已在 Wed Contact 應用免費新增了我的婚禮服務。您也可以新增您的號碼，讓客戶直接來電：${url}`,
  },
  ja: {
    dir: 'ltr',
    heading: '🎉 無料 VIP オファー 🎉',
    offerText: '3人に共有してスクリーンショットを送信すると、他の人が共有するまで最上部TOPに表示されます！7日後に再度トップへ上げられます。',
    shareBtn: (count) => `📲 WhatsAppで3人に共有する (${count}/3)`,
    sharedDone: '✅ 3人への共有完了 (3/3)',
    screenshotBtn: '💬 WhatsAppでスクリーンショットを送信',
    unlockHint: (remaining) => `あと${remaining}回共有すると送信ボタンが有効になります`,
    closeBtn: '閉じる',
    shareOfferMsg: (url) =>
      `こんにちは、Wed Contactアプリにウェディングサービスを無料で登録しました。お客様から直接電話が来るよう、あなたも番号を登録してください：${url}`,
  },
  ko: {
    dir: 'ltr',
    heading: '🎉 무료 VIP 혜택 🎉',
    offerText: '3명에게 공유하고 스크린샷을 보내면 다른 사람이 공유할 때까지 최상단 TOP에 유지됩니다! 7일 후 다시 올릴 수 있습니다.',
    shareBtn: (count) => `📲 WhatsApp으로 3명에게 공유하기 (${count}/3)`,
    sharedDone: '✅ 3명에게 공유 완료 (3/3)',
    screenshotBtn: '💬 WhatsApp으로 스크린샷 보내기',
    unlockHint: (remaining) => `버튼을 활성화하려면 ${remaining}번 더 공유해 주세요`,
    closeBtn: '닫기',
    shareOfferMsg: (url) =>
      `안녕하세요, Wed Contact 앱에 웨딩 서비스를 무료로 등록했습니다. 고객이 바로 전화할 수 있도록 번호를 등록해 보세요: ${url}`,
  },
  id: {
    dir: 'ltr',
    heading: '🎉 Promo VIP GRATIS 🎉',
    offerText:
      'Bagikan ke 3 orang dan kirim screenshot — nomor Anda akan tetap TOP di paling atas sampai orang lain ikut membagikan! Setelah 7 hari Anda bisa naikkan lagi.',
    shareBtn: (count) => `📲 Bagikan ke 3 Orang di WhatsApp (${count}/3)`,
    sharedDone: '✅ Sudah Dibagikan ke 3 Orang (3/3)',
    screenshotBtn: '💬 Kirim Screenshot ke WhatsApp',
    unlockHint: (remaining) => `Bagikan ${remaining} kali lagi untuk membuka tombol screenshot`,
    closeBtn: 'Tutup',
    shareOfferMsg: (url) =>
      `Assalamu’alaikum, saya sudah menambahkan layanan pernikahan saya GRATIS di aplikasi Wed Contact. Tambahkan juga nomor Anda agar pelanggan bisa langsung menelepon: ${url}`,
  },
  ms: {
    dir: 'ltr',
    heading: '🎉 Tawaran VIP PERCUMA 🎉',
    offerText:
      'Kongsi kepada 3 orang dan hantar screenshot — nombor anda kekal TOP di atas sehingga orang lain berkongsi! Selepas 7 hari anda boleh naikkan semula.',
    shareBtn: (count) => `📲 Kongsi di WhatsApp kepada 3 Orang (${count}/3)`,
    sharedDone: '✅ Dikongsi kepada 3 Orang (3/3)',
    screenshotBtn: '💬 Hantar Screenshot ke WhatsApp',
    unlockHint: (remaining) => `Kongsi ${remaining} kali lagi untuk membuka butang screenshot`,
    closeBtn: 'Tutup',
    shareOfferMsg: (url) =>
      `Assalamualaikum, saya telah menambah servis perkahwinan saya PERCUMA di aplikasi Wed Contact. Tambah juga nombor anda supaya pelanggan boleh terus hubungi: ${url}`,
  },
  th: {
    dir: 'ltr',
    heading: '🎉 ข้อเสนอ VIP ฟรี 🎉',
    offerText: 'แชร์ให้ 3 คนแล้วส่งภาพหน้าจอ เบอร์ของคุณจะอยู่อันดับ TOP บนสุดจนกว่าจะมีคนอื่นแชร์! หลังครบ 7 วันสามารถดันขึ้นได้อีก',
    shareBtn: (count) => `📲 แชร์ทาง WhatsApp ให้ 3 คน (${count}/3)`,
    sharedDone: '✅ แชร์ครบ 3 คนแล้ว (3/3)',
    screenshotBtn: '💬 ส่งภาพหน้าจอทาง WhatsApp',
    unlockHint: (remaining) => `แชร์อีก ${remaining} ครั้งเพื่อเปิดปุ่มส่งภาพหน้าจอ`,
    closeBtn: 'ปิด',
    shareOfferMsg: (url) =>
      `สวัสดี ฉันได้เพิ่มบริการงานแต่งงานของฉันฟรีในแอป Wed Contact แล้ว เพิ่มเบอร์ของคุณด้วยเพื่อให้ลูกค้าโทรหาได้โดยตรง: ${url}`,
  },
  vi: {
    dir: 'ltr',
    heading: '🎉 Ưu đãi VIP MIỄN PHÍ 🎉',
    offerText:
      'Chia sẻ cho 3 người và gửi ảnh chụp — số của bạn sẽ đứng TOP trên đầu cho đến khi người khác chia sẻ! Sau 7 ngày bạn có thể đẩy lên lại.',
    shareBtn: (count) => `📲 Chia sẻ WhatsApp cho 3 người (${count}/3)`,
    sharedDone: '✅ Đã chia sẻ cho 3 người (3/3)',
    screenshotBtn: '💬 Gửi ảnh chụp qua WhatsApp',
    unlockHint: (remaining) => `Chia sẻ thêm ${remaining} lần để mở nút gửi ảnh`,
    closeBtn: 'Đóng',
    shareOfferMsg: (url) =>
      `Xin chào, tôi đã thêm dịch vụ cưới MIỄN PHÍ trên ứng dụng Wed Contact. Hãy thêm số của bạn để khách hàng gọi trực tiếp: ${url}`,
  },
  tl: {
    dir: 'ltr',
    heading: '🎉 LIBRENG VIP Offer 🎉',
    offerText:
      'I-share sa 3 tao at magpadala ng screenshot — mananatiling TOP sa pinakataas ang numero mo hanggang may ibang mag-share! Pagkatapos ng 7 araw puwede mo ulit i-boost.',
    shareBtn: (count) => `📲 I-share sa WhatsApp sa 3 Tao (${count}/3)`,
    sharedDone: '✅ Na-share na sa 3 Tao (3/3)',
    screenshotBtn: '💬 Ipadala ang Screenshot sa WhatsApp',
    unlockHint: (remaining) => `Mag-share pa ng ${remaining} beses para mabuksan ang button`,
    closeBtn: 'Isara',
    shareOfferMsg: (url) =>
      `Hello, naidagdag ko na nang LIBRE ang wedding service ko sa Wed Contact app. Idagdag mo rin ang numero mo para diretso tumawag ang customer: ${url}`,
  },
  ne: {
    dir: 'ltr',
    heading: '🎉 FREE VIP Offer 🎉',
    offerText:
      '३ जनालाई शेयर गरेर स्क्रिनसट पठाउनुहोस् — अरू कसैले शेयर नगरेसम्म तपाईंको नम्बर सबैभन्दा माथि TOP रहनेछ! ७ दिनपछि फेरि माथि ल्याउन सक्नुहुन्छ।',
    shareBtn: (count) => `📲 WhatsApp मा ३ जनालाई शेयर गर्नुहोस् (${count}/3)`,
    sharedDone: '✅ ३ जनालाई शेयर पूरा (3/3)',
    screenshotBtn: '💬 WhatsApp मा स्क्रिनसट पठाउनुहोस्',
    unlockHint: (remaining) => `स्क्रिनसट बटन खोल्न थप ${remaining} पटक शेयर गर्नुहोस्`,
    closeBtn: 'बन्द गर्नुहोस्',
    shareOfferMsg: (url) =>
      `नमस्ते, मैले मेरो विवाह सेवा Wed Contact एपमा FREE थपेको छु। तपाईं पनि आफ्नो नम्बर थप्नुहोस्, ग्राहकले सिधै कल गर्नेछन्: ${url}`,
  },
  si: {
    dir: 'ltr',
    heading: '🎉 නොමිලේ VIP දීමනාව 🎉',
    offerText:
      '3 දෙනෙකුට share කර screenshot එක එවන්න — වෙනත් කෙනෙකු share කරන තුරු ඔබේ අංකය TOP ඉහළින්ම පවතී! දින 7කින් පසු නැවත ඉහළට දැමිය හැක.',
    shareBtn: (count) => `📲 WhatsApp හි 3 දෙනෙකුට Share කරන්න (${count}/3)`,
    sharedDone: '✅ 3 දෙනෙකුට Share කළා (3/3)',
    screenshotBtn: '💬 WhatsApp වෙත Screenshot එවන්න',
    unlockHint: (remaining) => `Screenshot බොත්තම අරින්න තව ${remaining} වතාවක් share කරන්න`,
    closeBtn: 'වසන්න',
    shareOfferMsg: (url) =>
      `හෙලෝ, මම මගේ මංගල සේවාව Wed Contact ඇප් එකේ නොමිලේ එකතු කළා. ඔබත් ඔබේ අංකය එකතු කරන්න, පාරිභෝගිකයින්ට කෙලින්ම ඇමතිය හැක: ${url}`,
  },
  sw: {
    dir: 'ltr',
    heading: '🎉 Ofa ya VIP BURE 🎉',
    offerText:
      'Shiriki na watu 3 na utume screenshot — namba yako itabaki TOP juu hadi mtu mwingine ashiriki! Baada ya siku 7 unaweza kuiinua tena.',
    shareBtn: (count) => `📲 Shiriki WhatsApp na Watu 3 (${count}/3)`,
    sharedDone: '✅ Imeshirikiwa na Watu 3 (3/3)',
    screenshotBtn: '💬 Tuma Screenshot kwa WhatsApp',
    unlockHint: (remaining) => `Shiriki mara ${remaining} zaidi ili kufungua kitufe`,
    closeBtn: 'Funga',
    shareOfferMsg: (url) =>
      `Habari, nimeongeza huduma yangu ya harusi BURE kwenye programu ya Wed Contact. Ongeza namba yako pia ili wateja wakupigie moja kwa moja: ${url}`,
  },
  az: {
    dir: 'ltr',
    heading: '🎉 PULSUZ VIP Təklif 🎉',
    offerText:
      '3 nəfərlə paylaşın və skrinşot göndərin — başqa biri paylaşana qədər nömrəniz TOP ən üstdə qalacaq! 7 gündən sonra yenidən yuxarı qaldıra bilərsiniz.',
    shareBtn: (count) => `📲 WhatsApp-da 3 Nəfərlə Paylaş (${count}/3)`,
    sharedDone: '✅ 3 Nəfərlə Paylaşıldı (3/3)',
    screenshotBtn: '💬 WhatsApp-da Skrinşot Göndər',
    unlockHint: (remaining) => `Düyməni açmaq üçün daha ${remaining} dəfə paylaşın`,
    closeBtn: 'Bağla',
    shareOfferMsg: (url) =>
      `Salam, toy xidmətimi Wed Contact tətbiqinə PULSUZ əlavə etdim. Siz də nömrənizi əlavə edin, müştərilər birbaşa zəng etsin: ${url}`,
  },
  kk: {
    dir: 'ltr',
    heading: '🎉 ТЕГІН VIP ұсыныс 🎉',
    offerText:
      '3 адаммен бөлісіп, скриншот жіберіңіз — басқа біреу бөліскенше нөміріңіз TOP ең баста тұрады! 7 күннен кейін қайта көтеруге болады.',
    shareBtn: (count) => `📲 WhatsApp-та 3 адаммен бөлісу (${count}/3)`,
    sharedDone: '✅ 3 адаммен бөлісілді (3/3)',
    screenshotBtn: '💬 WhatsApp-қа скриншот жіберу',
    unlockHint: (remaining) => `Батырманы ашу үшін тағы ${remaining} рет бөлісіңіз`,
    closeBtn: 'Жабу',
    shareOfferMsg: (url) =>
      `Сәлеметсіз бе, мен той қызметімді Wed Contact қолданбасына ТЕГІН қостым. Сіз де нөміріңізді қосыңыз, клиенттер тікелей қоңырау шалады: ${url}`,
  },
  uz: {
    dir: 'ltr',
    heading: '🎉 BEPUL VIP taklif 🎉',
    offerText:
      '3 kishi bilan ulashib, skrinshot yuboring — boshqa birov ulashmaguncha raqamingiz TOP eng yuqorida turadi! 7 kundan keyin yana ko‘tarishingiz mumkin.',
    shareBtn: (count) => `📲 WhatsApp’da 3 kishi bilan ulashish (${count}/3)`,
    sharedDone: '✅ 3 kishi bilan ulashildi (3/3)',
    screenshotBtn: '💬 WhatsApp orqali skrinshot yuborish',
    unlockHint: (remaining) => `Tugmani ochish uchun yana ${remaining} marta ulashing`,
    closeBtn: 'Yopish',
    shareOfferMsg: (url) =>
      `Assalomu alaykum, men to‘y xizmatimni Wed Contact ilovasiga BEPUL qo‘shdim. Siz ham raqamingizni qo‘shing, mijozlar to‘g‘ridan-to‘g‘ri qo‘ng‘iroq qiladi: ${url}`,
  },
} satisfies Record<string, CongratsCopy>;

const COUNTRY_CONGRATS_MAP: Record<string, CongratsCopy> = {
  PK: COPIES.ur,
  IN: COPIES.hi,
  BD: COPIES.bn,
  AF: COPIES.ps,
  IR: COPIES.fa,
  TJ: COPIES.fa,
  NP: COPIES.ne,
  LK: COPIES.si,
  SA: COPIES.ar,
  AE: COPIES.ar,
  EG: COPIES.ar,
  QA: COPIES.ar,
  KW: COPIES.ar,
  OM: COPIES.ar,
  BH: COPIES.ar,
  JO: COPIES.ar,
  LB: COPIES.ar,
  IQ: COPIES.ar,
  SY: COPIES.ar,
  YE: COPIES.ar,
  PS: COPIES.ar,
  LY: COPIES.ar,
  TN: COPIES.ar,
  DZ: COPIES.ar,
  MA: COPIES.ar,
  SD: COPIES.ar,
  MR: COPIES.ar,
  KM: COPIES.ar,
  DJ: COPIES.ar,
  TR: COPIES.tr,
  AZ: COPIES.az,
  KZ: COPIES.kk,
  UZ: COPIES.uz,
  KG: COPIES.ru,
  TM: COPIES.ru,
  FR: COPIES.fr,
  BE: COPIES.fr,
  MC: COPIES.fr,
  LU: COPIES.fr,
  SN: COPIES.fr,
  CI: COPIES.fr,
  CM: COPIES.fr,
  ML: COPIES.fr,
  BF: COPIES.fr,
  NE: COPIES.fr,
  TG: COPIES.fr,
  BJ: COPIES.fr,
  GN: COPIES.fr,
  CD: COPIES.fr,
  CG: COPIES.fr,
  GA: COPIES.fr,
  TD: COPIES.fr,
  HT: COPIES.fr,
  MG: COPIES.fr,
  ES: COPIES.es,
  MX: COPIES.es,
  AR: COPIES.es,
  CO: COPIES.es,
  PE: COPIES.es,
  CL: COPIES.es,
  EC: COPIES.es,
  VE: COPIES.es,
  GT: COPIES.es,
  CU: COPIES.es,
  BO: COPIES.es,
  DO: COPIES.es,
  HN: COPIES.es,
  PY: COPIES.es,
  SV: COPIES.es,
  NI: COPIES.es,
  CR: COPIES.es,
  PA: COPIES.es,
  UY: COPIES.es,
  PR: COPIES.es,
  GQ: COPIES.es,
  PT: COPIES.pt,
  BR: COPIES.pt,
  AO: COPIES.pt,
  MZ: COPIES.pt,
  CV: COPIES.pt,
  GW: COPIES.pt,
  ST: COPIES.pt,
  DE: COPIES.de,
  AT: COPIES.de,
  CH: COPIES.de,
  LI: COPIES.de,
  IT: COPIES.it,
  SM: COPIES.it,
  VA: COPIES.it,
  NL: COPIES.nl,
  SR: COPIES.nl,
  RU: COPIES.ru,
  BY: COPIES.ru,
  UA: COPIES.uk,
  PL: COPIES.pl,
  RO: COPIES.ro,
  MD: COPIES.ro,
  GR: COPIES.el,
  CY: COPIES.el,
  CN: COPIES.zh,
  TW: COPIES.zhTW,
  HK: COPIES.zhTW,
  MO: COPIES.zhTW,
  JP: COPIES.ja,
  KR: COPIES.ko,
  ID: COPIES.id,
  MY: COPIES.ms,
  BN: COPIES.ms,
  TH: COPIES.th,
  VN: COPIES.vi,
  PH: COPIES.tl,
  KE: COPIES.sw,
  TZ: COPIES.sw,
};

export function getCongratsCopyForCountry(
  countryCode: string,
  language: LanguageCode
): CongratsCopy {
  if (language !== 'en' && language in COPIES) {
    return COPIES[language as keyof typeof COPIES];
  }
  const code = (countryCode || '').trim().toUpperCase();
  if (code && COUNTRY_CONGRATS_MAP[code]) {
    return COUNTRY_CONGRATS_MAP[code];
  }
  return COPIES.en;
}

export { SUPPORT_NUMBER as CONGRATS_SUPPORT_NUMBER };
