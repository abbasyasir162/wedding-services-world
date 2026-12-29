import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BottomBannerAd,
  type BannerAdConfig,
  type BannerAdMode,
  DEFAULT_BANNER_AD,
  InFeedAd,
  isValidAdMobAppId,
  isValidAdMobUnitId,
  isValidAdSenseClient,
  isValidAdSenseSlot,
  useAdSenseHead,
} from './components/BottomBannerAd';
import { CategoryVisual } from './components/CategoryVisual';
import { CitySearchSelect } from './components/CitySearchSelect';
import { CountrySearchSelect } from './components/CountrySearchSelect';
import CommentsModal from './components/CommentsModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { Volume2, VolumeX } from 'lucide-react';
import { isSoundEnabled, playSound, setSoundEnabled } from './utils/sounds';
import {
  CATEGORIES,
  cleanPakNumber,
  dedupeAndSort,
  formatVipCooldown,
  getCategoryEmoji,
  getShopLabel,
  getVipCooldownRemainingMs,
  type Listing,
  MAX_LISTINGS_PER_USER,
  PAKISTAN_CITIES,
  parseGvizResponse,
  readStorage,
  sanitizeMapUrl,
  STORAGE_KEYS,
  writeStorage,
} from './data/constants';
import {
  cleanGlobalNumber,
  COUNTRIES,
  formatGlobalNumber,
  getCountryByNameOrCode,
  getLanguageOption,
  isValidGlobalNumber,
  type LanguageCode,
  LANGUAGES,
  toGlobalTelHref,
  toGlobalWhatsAppNumber,
  TRANSLATIONS,
} from './data/global';
import {
  getOrderedCategoriesForCountry,
  getRegionalCategoryLabel,
  getRegionalCategorySubtitle,
  getWeddingProfile,
} from './data/countryCategories';
import {
  detectCountryFromLocale,
  detectCountryFromTimezone,
  detectUserCountry,
} from './data/countryDetection';
import { getHeroSubtitleForCountry } from './data/countryHeroSubtitle';
import {
  buildOwnerVipWhatsAppMsg,
  type CongratsListingInfo,
  getCongratsCopyForCountry,
  PUBLIC_APP_SHARE_URL,
} from './data/congratsLocalization';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleOAuthClientId,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';

type GoogleIdGlobal = {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        use_fedcm_for_prompt?: boolean;
      }) => void;
      prompt: () => void;
      cancel: () => void;
      disableAutoSelect: () => void;
    };
  };
};

function isInAppWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat|MicroMessenger|wv\)/i.test(
    navigator.userAgent || ''
  );
}

const APK_DOWNLOAD_URL =
  'https://github.com/abbasyasir162/wedding-services-world/releases/download/v1.0/WSW.apk';

type ViewMode = 'home' | 'category' | 'all-names' | 'add';

interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface WhatsAppConfirmState {
  shopName: string;
  category: string;
  city: string;
  country: string;
  displayNumber: string;
  whatsappPhone: string;
  status: 'sending' | 'sent' | 'fallback';
  reason?: string;
}

const APPS_SCRIPT_SAMPLE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var data = JSON.parse(e.postData.contents);
  var rows = sheet.getDataRange().getValues();
  if (data.action === 'add') {
    sheet.appendRow([data.category, data.name, data.shopName, data.number, data.city, data.address, data.description, data.rank || 999, data.verified ? 'YES' : 'NO']);
  } else if (data.action === 'delete') {
    for (var i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][3]).replace(/\\D/g,'') === String(data.number).replace(/\\D/g,'')) sheet.deleteRow(i + 1);
    }
  } else if (data.action === 'edit' || data.action === 'order') {
    var target = String(data.oldNumber || data.number).replace(/\\D/g,'');
    for (var j = 1; j < rows.length; j++) {
      if (String(rows[j][3]).replace(/\\D/g,'') === target) {
        sheet.getRange(j + 1, 1, 1, 9).setValues([[data.category, data.name, data.shopName, data.number, data.city, data.address, data.description, data.rank || 999, data.verified ? 'YES' : 'NO']]);
        break;
      }
    }
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`;

export default function App() {
  // Auth State
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);

  // Navigation State with history.pushState
  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [allNamesCountry, setAllNamesCountry] = useState<string>('');

  // Language & Global Country Filter State (Default: English worldwide)
  const [language, setLanguage] = useState<LanguageCode>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.LANGUAGE, 'en');
    return LANGUAGES.some((l) => l.code === saved) ? (saved as LanguageCode) : 'en';
  });
  const t = TRANSLATIONS[language];
  const langMeta = getLanguageOption(language);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      return next;
    });
  }, []);
  // Search & Filter State + Automatic Country Detection
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCountryManual, setIsCountryManual] = useState<boolean>(() => {
    const manual = readStorage<string>(STORAGE_KEYS.COUNTRY_MANUAL, '') === '1';
    const savedSelected = readStorage<string>(STORAGE_KEYS.SELECTED_COUNTRY, '');
    return manual && Boolean(savedSelected);
  });
  const [detectedCountry, setDetectedCountry] = useState<string>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.DETECTED_COUNTRY, '');
    if (saved) return saved;
    return detectCountryFromTimezone() || detectCountryFromLocale();
  });
  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    const manual = readStorage<string>(STORAGE_KEYS.COUNTRY_MANUAL, '') === '1';
    const savedSelected = readStorage<string>(STORAGE_KEYS.SELECTED_COUNTRY, '');
    if (manual && savedSelected) return savedSelected;
    const savedDetected = readStorage<string>(STORAGE_KEYS.DETECTED_COUNTRY, '');
    return savedDetected || detectCountryFromTimezone() || detectCountryFromLocale();
  });
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [showAllCategories, setShowAllCategories] = useState<boolean>(false);

  const activeProfileCountry = isCountryManual
    ? selectedCountry
    : selectedCountry || detectedCountry || '';
  const activeProfile = useMemo(
    () => getWeddingProfile(activeProfileCountry),
    [activeProfileCountry]
  );
  const visibleCategories = useMemo(
    () => getOrderedCategoriesForCountry(CATEGORIES, activeProfileCountry, showAllCategories),
    [activeProfileCountry, showAllCategories]
  );
  const primaryCategoryCount = activeProfile.categoryIds.length;
  const hasMoreCategories = primaryCategoryCount < CATEGORIES.length;

  const getCatLabel = useCallback(
    (catIdOrName: string, fallback?: string) => {
      const cat =
        CATEGORIES.find((c) => c.id === catIdOrName || c.name === catIdOrName) || null;
      if (!cat) return fallback || catIdOrName;
      return getRegionalCategoryLabel(cat, activeProfileCountry, language);
    },
    [activeProfileCountry, language]
  );

  const handleManualCountryChange = useCallback((code: string) => {
    playSound('select');
    setSelectedCountry(code);
    setSelectedCity('');
    setShowAllCategories(false);
    if (code) {
      setIsCountryManual(true);
      writeStorage(STORAGE_KEYS.COUNTRY_MANUAL, '1');
      writeStorage(STORAGE_KEYS.SELECTED_COUNTRY, code);
    } else {
      setIsCountryManual(false);
      writeStorage(STORAGE_KEYS.COUNTRY_MANUAL, '');
      writeStorage(STORAGE_KEYS.SELECTED_COUNTRY, '');
    }
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LANGUAGE, language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = langMeta.dir;
    }
  }, [language, langMeta.dir]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.SELECTED_COUNTRY, selectedCountry);
  }, [selectedCountry]);

  useEffect(() => {
    if (detectedCountry) {
      writeStorage(STORAGE_KEYS.DETECTED_COUNTRY, detectedCountry);
    }
  }, [detectedCountry]);

  // Run automatic Geo-IP + timezone + locale detection in background on first load
  useEffect(() => {
    let cancelled = false;
    detectUserCountry().then((code) => {
      if (cancelled || !code) return;
      setDetectedCountry(code);
      const hasManualCountry =
        readStorage<string>(STORAGE_KEYS.COUNTRY_MANUAL, '') === '1' &&
        Boolean(readStorage<string>(STORAGE_KEYS.SELECTED_COUNTRY, ''));
      if (!hasManualCountry) {
        setSelectedCountry((prev) => prev || code);
        setFormCountry((prev) => (prev === 'PK' && code !== 'PK' ? code : prev));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listings Data State (Firestore + optional Google Sheet)
  const [firestoreListings, setFirestoreListings] = useState<Listing[]>(() => {
    const cached = readStorage<Listing[]>(STORAGE_KEYS.CACHED_LISTINGS, []);
    return Array.isArray(cached) ? cached : [];
  });
  const [loadingListings, setLoadingListings] = useState<boolean>(() => {
    const cached = readStorage<Listing[]>(STORAGE_KEYS.CACHED_LISTINGS, []);
    return !Array.isArray(cached) || cached.length === 0;
  });
  const [sheetListings, setSheetListings] = useState<Listing[]>([]);
  const [overrideMap, setOverrideMap] = useState<Record<string, Listing>>(() =>
    readStorage<Record<string, Listing>>(STORAGE_KEYS.OVERRIDE_LISTINGS, {})
  );
  const [hiddenSheetNumbers, setHiddenSheetNumbers] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.HIDDEN_SHEET_NUMBERS, [])
  );

  // Google Sheets Config State (Admin only)
  const [sheetId, setSheetId] = useState<string>(() => readStorage<string>(STORAGE_KEYS.SHEET_ID, ''));
  const [scriptUrl, setScriptUrl] = useState<string>(() => readStorage<string>(STORAGE_KEYS.SCRIPT_URL, ''));
  const [sheetIdInput, setSheetIdInput] = useState<string>(() => readStorage<string>(STORAGE_KEYS.SHEET_ID, ''));
  const [scriptUrlInput, setScriptUrlInput] = useState<string>(() => readStorage<string>(STORAGE_KEYS.SCRIPT_URL, ''));
  const [loadingSheet, setLoadingSheet] = useState<boolean>(false);
  const [sheetError, setSheetError] = useState<string>('');
  const [showSheetSettings, setShowSheetSettings] = useState<boolean>(false);

  // Bottom Banner Ad State (public read, Admin write via /ads/bottomBanner)
  const [bannerAd, setBannerAd] = useState<BannerAdConfig>(() => {
    const cached = readStorage<BannerAdConfig | null>(STORAGE_KEYS.CACHED_BANNER_AD, null);
    return cached && typeof cached === 'object' ? { ...DEFAULT_BANNER_AD, ...cached } : DEFAULT_BANNER_AD;
  });
  const [adDraft, setAdDraft] = useState<BannerAdConfig>(DEFAULT_BANNER_AD);
  const [showAdSettings, setShowAdSettings] = useState<boolean>(false);
  const [savingAd, setSavingAd] = useState<boolean>(false);

  // Add Listing Form State
  const [formCategory, setFormCategory] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formNumber, setFormNumber] = useState<string>('');
  const [formShopName, setFormShopName] = useState<string>('');
  const [formCountry, setFormCountry] = useState<string>(() => {
    const manual = readStorage<string>(STORAGE_KEYS.COUNTRY_MANUAL, '') === '1';
    if (manual) return readStorage<string>(STORAGE_KEYS.SELECTED_COUNTRY, '') || 'PK';
    return readStorage<string>(STORAGE_KEYS.DETECTED_COUNTRY, '') || detectCountryFromTimezone() || 'PK';
  });
  const [formCity, setFormCity] = useState<string>('');
  const [formAddress, setFormAddress] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // UI Popups / Modals State
  const [toast, setToast] = useState<ToastState | null>(null);
  const [whatsappConfirm, setWhatsappConfirm] = useState<WhatsAppConfirmState | null>(null);
  const [showCongratsPage, setShowCongratsPage] = useState<boolean>(false);
  const [congratsShareCount, setCongratsShareCount] = useState<number>(0);
  const [vipAutoActivated, setVipAutoActivated] = useState<boolean>(false);
  const [congratsInfo, setCongratsInfo] = useState<CongratsListingInfo | null>(null);
  const [highlightedListingId, setHighlightedListingId] = useState<string>('');
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [commentTarget, setCommentTarget] = useState<Listing | null>(null);
  const [locatingTarget, setLocatingTarget] = useState<'add' | 'edit' | null>(null);
  const [editTarget, setEditTarget] = useState<Listing | null>(null);
  const [editCategory, setEditCategory] = useState<string>('');
  const [editName, setEditName] = useState<string>('');
  const [editShopName, setEditShopName] = useState<string>('');
  const [editNumber, setEditNumber] = useState<string>('');
  const [editCountry, setEditCountry] = useState<string>('PK');
  const [editCity, setEditCity] = useState<string>('');
  const [editAddress, setEditAddress] = useState<string>('');
  const [editLocationUrl, setEditLocationUrl] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editRank, setEditRank] = useState<string>('999');

  // Pull-to-refresh State
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const touchStartY = useRef<number | null>(null);

  const addFormRef = useRef<HTMLElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);
  const lastHomeScrollYRef = useRef<number>(0);
  const viewModeRef = useRef<ViewMode>('home');
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  // App Download / Install Progress Indicator State
  const [downloadState, setDownloadState] = useState<{
    active: boolean;
    percent: number;
    loadedKB: number;
    totalKB: number | null;
    title: string;
    done: boolean;
    error: boolean;
  } | null>(null);
  const downloadDismissTimer = useRef<number | null>(null);
  const installProgressTimer = useRef<number | null>(null);
  const downloadRecordingRef = useRef<boolean>(false);

  // Live App Stats (Downloads, Live Viewers & Online/Offline Presence)
  const ONLINE_TIMEOUT_MS = 2 * 60 * 1000;
  const isSelfOnline = useOnlineStatus();
  const [totalDownloads, setTotalDownloads] = useState<number>(() => {
    const cached = readStorage<number>(STORAGE_KEYS.CACHED_DOWNLOADS, 0);
    return typeof cached === 'number' && Number.isFinite(cached) && cached >= 0 ? cached : 0;
  });
  const [totalVisits, setTotalVisits] = useState<number | null>(() => {
    const cached = readStorage<number | null>(STORAGE_KEYS.CACHED_VISITS, null);
    return typeof cached === 'number' && Number.isFinite(cached) && cached >= 0 ? cached : null;
  });
  const visitRecordedRef = useRef<boolean>(false);
  const [apkDownloads, setApkDownloads] = useState<number | null>(() => {
    const cached = readStorage<number | null>('wsw_cached_apk_downloads', null);
    return typeof cached === 'number' && Number.isFinite(cached) && cached >= 0 ? cached : null;
  });
  const [viewerDocs, setViewerDocs] = useState<Array<{ id: string; online: boolean; lastSeenMs: number }>>([]);
  const [presenceMap, setPresenceMap] = useState<
    Record<string, { uid: string; displayName: string; online: boolean; lastSeenMs: number }>
  >({});
  const [showUsersModal, setShowUsersModal] = useState<boolean>(false);
  const [showDownloadsModal, setShowDownloadsModal] = useState<boolean>(false);
  const [loadingDownloadsList, setLoadingDownloadsList] = useState<boolean>(false);
  const [downloadsList, setDownloadsList] = useState<
    Array<{
      id: string;
      uid: string;
      type: 'install' | 'file';
      name: string;
      email: string;
      isGuest: boolean;
      createdAtMs: number;
    }>
  >([]);
  const [ownerInspectUser, setOwnerInspectUser] = useState<{
    uid: string;
    name: string;
    email: string;
  } | null>(null);
  const [isCurrentUserBlocked, setIsCurrentUserBlocked] = useState<boolean>(false);
  const [blockedUsersMap, setBlockedUsersMap] = useState<
    Record<
      string,
      {
        uid: string;
        displayName: string;
        email: string;
        reason: string;
        createdAtMs: number;
      }
    >
  >({});
  const [showBlockedModal, setShowBlockedModal] = useState<boolean>(false);
  const [blockEmailInput, setBlockEmailInput] = useState<string>('');
  const [blockReasonInput, setBlockReasonInput] = useState<string>('');
  const [blockingActionUid, setBlockingActionUid] = useState<string | null>(null);
  const [blockingByEmail, setBlockingByEmail] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const applyCount = (value: number) => {
      if (!cancelled && Number.isFinite(value) && value >= 0) {
        setApkDownloads(value);
        writeStorage('wsw_cached_apk_downloads', value);
      }
    };
    const fetchDirectFromGitHub = async (): Promise<number | null> => {
      try {
        const ghRes = await fetch(
          'https://api.github.com/repos/abbasyasir162/wedding-services-world/releases',
          { headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!ghRes.ok) return null;
        const releases = (await ghRes.json()) as Array<{
          assets?: Array<{ name?: string; download_count?: number }>;
        }>;
        let total = 0;
        if (Array.isArray(releases)) {
          for (const rel of releases) {
            if (!Array.isArray(rel.assets)) continue;
            for (const asset of rel.assets) {
              if (
                typeof asset.name === 'string' &&
                asset.name.toLowerCase().endsWith('.apk') &&
                typeof asset.download_count === 'number' &&
                Number.isFinite(asset.download_count)
              ) {
                total += asset.download_count;
              }
            }
          }
        }
        return total;
      } catch {
        return null;
      }
    };
    const loadApkCount = async () => {
      try {
        const res = await fetch('/api/apk-downloads');
        if (res.ok) {
          const data = (await res.json()) as { count?: unknown };
          if (typeof data.count === 'number' && Number.isFinite(data.count) && data.count >= 0) {
            applyCount(data.count);
            return;
          }
        }
      } catch {
        // Fallback to direct browser GitHub request below
      }
      const direct = await fetchDirectFromGitHub();
      if (direct !== null) {
        applyCount(direct);
      }
    };
    void loadApkCount();
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadApkCount();
    }, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (downloadDismissTimer.current) window.clearTimeout(downloadDismissTimer.current);
      if (installProgressTimer.current) window.clearInterval(installProgressTimer.current);
    };
  }, []);

  const saveHomeScrollIfNeeded = useCallback(() => {
    if (viewModeRef.current === 'home') {
      lastHomeScrollYRef.current = window.scrollY;
    }
  }, []);

  const restoreHomeScroll = useCallback(() => {
    const savedY = lastHomeScrollYRef.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
    });
  }, []);

  const openAndScrollToAddForm = useCallback((preselectedCategory?: unknown) => {
    playSound('modal');
    saveHomeScrollIfNeeded();
    if (typeof preselectedCategory === 'string' && preselectedCategory.trim()) {
      setFormCategory(preselectedCategory.trim());
    }
    window.history.pushState(
      { view: 'add' },
      '',
      `${window.location.pathname}?view=add`
    );
    setViewMode('add');
    setActiveCategory('');
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }, [saveHomeScrollIfNeeded]);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'info') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist optional Sheet settings locally for convenience
  useEffect(() => writeStorage(STORAGE_KEYS.OVERRIDE_LISTINGS, overrideMap), [overrideMap]);
  useEffect(() => writeStorage(STORAGE_KEYS.HIDDEN_SHEET_NUMBERS, hiddenSheetNumbers), [hiddenSheetNumbers]);
  useEffect(() => writeStorage(STORAGE_KEYS.SHEET_ID, sheetId), [sheetId]);
  useEffect(() => writeStorage(STORAGE_KEYS.SCRIPT_URL, scriptUrl), [scriptUrl]);

  // Load Firestore listings (public directory, bounded to 500 docs)
  const fetchFirestoreListings = useCallback(
    async (silent = true) => {
      const path = 'listings';
      setLoadingListings(true);
      try {
        const q = query(collection(db, path), limit(500));
        const snap = await getDocs(q);
        const rows: Listing[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const rowCountry = String(data.country || 'Pakistan');
          const rowCountryCode = getCountryByNameOrCode(rowCountry).code;
          const cleaned = cleanGlobalNumber(String(data.number || docSnap.id), rowCountryCode);
          if (!cleaned) return;
          rows.push({
            id: docSnap.id,
            category: String(data.category || CATEGORIES[0].name),
            name: String(data.name || ''),
            shopName: String(data.shopName || ''),
            number: cleaned,
            country: rowCountry,
            city: String(data.city || ''),
            address: String(data.address || ''),
            locationUrl: sanitizeMapUrl(String(data.locationUrl || '')),
            description: String(data.description || ''),
            rank: Number(data.rank) || 999,
            verified: Boolean(data.verified),
            ownerId: String(data.ownerId || ''),
            slot: data.slot ? String(data.slot) : undefined,
            vipPromotedAtMs:
              data.vipPromotedAt &&
              typeof (data.vipPromotedAt as { toMillis?: () => number }).toMillis === 'function'
                ? (data.vipPromotedAt as { toMillis: () => number }).toMillis()
                : undefined,
            vipExpiresAtMs:
              data.vipExpiresAt &&
              typeof (data.vipExpiresAt as { toMillis?: () => number }).toMillis === 'function'
                ? (data.vipExpiresAt as { toMillis: () => number }).toMillis()
                : undefined,
            source: 'firestore',
          });
        });
        const sorted = dedupeAndSort(rows);
        if (sorted.length > 0 || navigator.onLine) {
          setFirestoreListings(sorted);
          writeStorage(STORAGE_KEYS.CACHED_LISTINGS, sorted);
        }
        if (!silent) showToast('Listings refresh ho gayin!', 'success');
      } catch (error) {
        if (!silent) showToast('Data load karne mein masla aya.', 'error');
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Logged with structured FirestoreErrorInfo
        }
      } finally {
        setLoadingListings(false);
        setIsRefreshing(false);
      }
    },
    [showToast]
  );

  // Firebase Auth listener + profile sync + admin role check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setIsAdmin(false);
        return;
      }

      // Check admin status: verified bootstrapped owner email OR /admins/{uid} doc
      let adminFlag =
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
          if (adminDoc.exists()) adminFlag = true;
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);

      // Sync private user profile in /users/{uid}
      if (currentUser.emailVerified && currentUser.email) {
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const existingSnap = await getDoc(userRef);
          if (!existingSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email.slice(0, 180),
              displayName: (currentUser.displayName || '').slice(0, 120),
              photoURL: (currentUser.photoURL || '').slice(0, 500),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName: (currentUser.displayName || '').slice(0, 120),
              photoURL: (currentUser.photoURL || '').slice(0, 500),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          try {
            handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
          } catch {
            // Non-blocking log
          }
        }
      }

      // Load Admin Sheet Settings from Firestore if Admin
      if (adminFlag) {
        try {
          const cfgSnap = await getDoc(doc(db, 'settings', 'googleSheet'));
          if (cfgSnap.exists()) {
            const d = cfgSnap.data();
            const sid = String(d.sheetId || '');
            const surl = String(d.scriptUrl || '');
            if (sid) {
              setSheetId(sid);
              setSheetIdInput(sid);
            }
            if (surl) {
              setScriptUrl(surl);
              setScriptUrlInput(surl);
            }
          }
        } catch {
          // Optional config
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Check if the current signed-in user is blocked (read-own-doc allowed by Firestore rules)
  useEffect(() => {
    if (!authReady || !user || isAdmin) {
      setIsCurrentUserBlocked(false);
      return;
    }
    const unsubscribe = onSnapshot(
      doc(db, 'blockedUsers', user.uid),
      (snap) => {
        setIsCurrentUserBlocked(snap.exists());
      },
      () => {
        setIsCurrentUserBlocked(false);
      }
    );
    return () => unsubscribe();
  }, [authReady, user, isAdmin]);

  // Owner-only real-time listener for blocked users list
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setBlockedUsersMap({});
      return;
    }
    const q = query(collection(db, 'blockedUsers'), limit(200));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const next: Record<
          string,
          { uid: string; displayName: string; email: string; reason: string; createdAtMs: number }
        > = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const uid = typeof d.uid === 'string' && d.uid ? d.uid : docSnap.id;
          const createdAtMs =
            d.createdAt && typeof (d.createdAt as { toMillis?: () => number }).toMillis === 'function'
              ? (d.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          next[uid] = {
            uid,
            displayName: typeof d.displayName === 'string' ? d.displayName.trim() : 'User',
            email: typeof d.email === 'string' ? d.email.trim() : '',
            reason: typeof d.reason === 'string' ? d.reason.trim() : '',
            createdAtMs,
          };
        });
        setBlockedUsersMap(next);
      },
      () => {
        // Non-blocking
      }
    );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  // Real-time public listener: every added number is instantly visible to EVERYONE
  useEffect(() => {
    const path = 'listings';
    setLoadingListings(true);
    const liveQuery = query(collection(db, path), limit(500));
    const unsubscribe = onSnapshot(
      liveQuery,
      (snap) => {
        const rows: Listing[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const rowCountry = String(data.country || 'Pakistan');
          const rowCountryCode = getCountryByNameOrCode(rowCountry).code;
          const cleaned = cleanGlobalNumber(String(data.number || docSnap.id), rowCountryCode);
          if (!cleaned) return;
          rows.push({
            id: docSnap.id,
            category: String(data.category || CATEGORIES[0].name),
            name: String(data.name || ''),
            shopName: String(data.shopName || ''),
            number: cleaned,
            country: rowCountry,
            city: String(data.city || ''),
            address: String(data.address || ''),
            locationUrl: sanitizeMapUrl(String(data.locationUrl || '')),
            description: String(data.description || ''),
            rank: Number(data.rank) || 999,
            verified: Boolean(data.verified),
            ownerId: String(data.ownerId || ''),
            slot: data.slot ? String(data.slot) : undefined,
            vipPromotedAtMs:
              data.vipPromotedAt &&
              typeof (data.vipPromotedAt as { toMillis?: () => number }).toMillis === 'function'
                ? (data.vipPromotedAt as { toMillis: () => number }).toMillis()
                : undefined,
            vipExpiresAtMs:
              data.vipExpiresAt &&
              typeof (data.vipExpiresAt as { toMillis?: () => number }).toMillis === 'function'
                ? (data.vipExpiresAt as { toMillis: () => number }).toMillis()
                : undefined,
            source: 'firestore',
          });
        });
        const sorted = dedupeAndSort(rows);
        if (sorted.length > 0 || navigator.onLine) {
          setFirestoreListings(sorted);
          writeStorage(STORAGE_KEYS.CACHED_LISTINGS, sorted);
        }
        setLoadingListings(false);
        setIsRefreshing(false);
      },
      (error) => {
        setLoadingListings(false);
        setIsRefreshing(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Logged with structured FirestoreErrorInfo
        }
      }
    );
    return unsubscribe;
  }, []);

  // Real-time public listener for bottom banner ad config
  useEffect(() => {
    const adRef = doc(db, 'ads', 'bottomBanner');
    const unsubscribe = onSnapshot(
      adRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const modeVal: BannerAdMode =
            d.mode === 'sponsor' || d.mode === 'adsense' ? d.mode : 'promo';
          const loaded: BannerAdConfig = {
            enabled: Boolean(d.enabled),
            mode: modeVal,
            title: String(d.title || DEFAULT_BANNER_AD.title),
            subtitle: String(d.subtitle || DEFAULT_BANNER_AD.subtitle),
            imageUrl: String(d.imageUrl || ''),
            linkUrl: String(d.linkUrl || DEFAULT_BANNER_AD.linkUrl),
            adsenseClient: String(d.adsenseClient || ''),
            adsenseSlot: String(d.adsenseSlot || ''),
            adsenseInFeedSlot: String(d.adsenseInFeedSlot || ''),
            adsenseAutoAds: Boolean(d.adsenseAutoAds),
            admobAppId: String(d.admobAppId || ''),
            admobBannerId: String(d.admobBannerId || ''),
            admobInterstitialId: String(d.admobInterstitialId || ''),
          };
          setBannerAd(loaded);
          setAdDraft(loaded);
          writeStorage(STORAGE_KEYS.CACHED_BANNER_AD, loaded);
        }
      },
      () => {
        // Keep default Day-1 promo ad on any read failure
      }
    );
    return unsubscribe;
  }, []);

  // Dynamically inject Google AdSense account verification meta & optional Auto Ads script
  useAdSenseHead(bannerAd);

  // Real-time owner-only listener for unique verified app downloads counter
  useEffect(() => {
    if (!isAdmin) return;
    const unsubscribe = onSnapshot(
      doc(db, 'stats', 'unique'),
      (snap) => {
        if (snap.exists()) {
          const val = Number(snap.data().downloads);
          if (Number.isFinite(val) && val >= 0) {
            setTotalDownloads(val);
            writeStorage(STORAGE_KEYS.CACHED_DOWNLOADS, val);
          }
        } else if (navigator.onLine) {
          setTotalDownloads(0);
          writeStorage(STORAGE_KEYS.CACHED_DOWNLOADS, 0);
        }
      },
      () => {
        // Non-blocking fallback
      }
    );
    return unsubscribe;
  }, [isAdmin]);

  // Real-time public listener + once-per-day atomic increment for Total Visitors
  useEffect(() => {
    const statsRef = doc(db, 'stats', 'visits');
    const unsubscribe = onSnapshot(
      statsRef,
      (snap) => {
        if (snap.exists()) {
          const val = Number(snap.data().visits);
          if (Number.isFinite(val) && val >= 0) {
            setTotalVisits(val);
            writeStorage(STORAGE_KEYS.CACHED_VISITS, val);
          }
        } else if (navigator.onLine) {
          setTotalVisits(0);
          writeStorage(STORAGE_KEYS.CACHED_VISITS, 0);
        }
      },
      () => {
        // Non-blocking fallback
      }
    );

    if (!visitRecordedRef.current && navigator.onLine) {
      visitRecordedRef.current = true;
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const lastVisitDay = readStorage<string>(STORAGE_KEYS.VISIT_DAY_KEY, '');
      if (lastVisitDay !== todayKey) {
        const visitId = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        const visitRef = doc(db, 'visits', visitId);
        void runTransaction(db, async (tx) => {
          const statsSnap = await tx.get(statsRef);
          tx.set(visitRef, { createdAt: serverTimestamp() });
          if (!statsSnap.exists()) {
            tx.set(statsRef, {
              visits: 1,
              lastVisitId: visitId,
              updatedAt: serverTimestamp(),
            });
          } else {
            const current = Number(statsSnap.data().visits) || 0;
            tx.update(statsRef, {
              visits: current + 1,
              lastVisitId: visitId,
              updatedAt: serverTimestamp(),
            });
          }
        })
          .then(() => {
            writeStorage(STORAGE_KEYS.VISIT_DAY_KEY, todayKey);
          })
          .catch(() => {
            // Non-blocking: ignore transient offline or rules propagation errors
          });
      }
    }

    return unsubscribe;
  }, []);

  // Real-time anonymous live viewer heartbeat + listener
  useEffect(() => {
    let viewerId = '';
    try {
      viewerId = sessionStorage.getItem('shadi_viewer_id') || '';
      if (!viewerId || !/^[a-zA-Z0-9_-]{4,64}$/.test(viewerId)) {
        viewerId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('shadi_viewer_id', viewerId);
      }
    } catch {
      viewerId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }

    const viewerRef = doc(db, 'viewers', viewerId);
    const pushViewerStatus = (online: boolean) => {
      setDoc(viewerRef, { online, lastSeen: serverTimestamp() }).catch(() => {});
    };

    pushViewerStatus(!document.hidden);
    const heartbeat = window.setInterval(() => {
      if (!document.hidden && navigator.onLine) pushViewerStatus(true);
    }, 60000);

    const onVisibility = () => {
      pushViewerStatus(!document.hidden && navigator.onLine);
    };
    const onOffline = () => pushViewerStatus(false);
    const onOnline = () => pushViewerStatus(!document.hidden);
    const onPageHide = () => pushViewerStatus(false);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pagehide', onPageHide);
      pushViewerStatus(false);
    };
  }, []);

  // Real-time owner-only listener for live viewers count
  useEffect(() => {
    if (!isAdmin) {
      setViewerDocs([]);
      return;
    }
    const unsubscribe = onSnapshot(
      query(collection(db, 'viewers'), limit(200)),
      (snap) => {
        const list: Array<{ id: string; online: boolean; lastSeenMs: number }> = [];
        snap.forEach((d) => {
          const data = d.data();
          const ts = data.lastSeen as { toMillis?: () => number } | undefined;
          const ms = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
          list.push({ id: d.id, online: Boolean(data.online), lastSeenMs: ms });
        });
        setViewerDocs(list);
      },
      () => {
        // Non-blocking
      }
    );
    return unsubscribe;
  }, [isAdmin]);

  // Real-time signed-in user presence heartbeat + public presence listener (no email PII)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'presence'), limit(200)),
      (snap) => {
        const next: Record<string, { uid: string; displayName: string; online: boolean; lastSeenMs: number }> = {};
        snap.forEach((d) => {
          const data = d.data();
          const uid = String(data.uid || d.id);
          const ts = data.lastSeen as { toMillis?: () => number } | undefined;
          const ms = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
          next[uid] = {
            uid,
            displayName: String(data.displayName || 'User').slice(0, 80),
            online: Boolean(data.online),
            lastSeenMs: ms,
          };
        });
        setPresenceMap(next);
      },
      () => {
        // Non-blocking
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const presenceRef = doc(db, 'presence', user.uid);
    const displayLabel = (user.displayName || 'User').trim().slice(0, 80) || 'User';

    const pushPresence = (online: boolean) => {
      setDoc(presenceRef, {
        uid: user.uid,
        displayName: displayLabel,
        online,
        lastSeen: serverTimestamp(),
      }).catch(() => {});
    };

    pushPresence(!document.hidden && navigator.onLine);
    const heartbeat = window.setInterval(() => {
      if (!document.hidden && navigator.onLine) pushPresence(true);
    }, 60000);

    const onVisibility = () => pushPresence(!document.hidden && navigator.onLine);
    const onOffline = () => pushPresence(false);
    const onOnline = () => pushPresence(!document.hidden);
    const onPageHide = () => pushPresence(false);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [user]);

  const liveViewersCount = useMemo(() => {
    const active = viewerDocs.filter(
      (v) => v.online && nowTick - v.lastSeenMs < ONLINE_TIMEOUT_MS
    ).length;
    return isSelfOnline ? Math.max(1, active) : active;
  }, [viewerDocs, nowTick, isSelfOnline, ONLINE_TIMEOUT_MS]);

  const isOwnerOnline = useCallback(
    (ownerId?: string): boolean => {
      if (!ownerId) return false;
      if (user && ownerId === user.uid) return isSelfOnline;
      const entry = presenceMap[ownerId];
      if (!entry) return false;
      return entry.online && nowTick - entry.lastSeenMs < ONLINE_TIMEOUT_MS;
    },
    [user, isSelfOnline, presenceMap, nowTick, ONLINE_TIMEOUT_MS]
  );

  const presenceList = useMemo(() => {
    const entries = Object.values(presenceMap).map((p) => ({
      ...p,
      isOnline:
        user && p.uid === user.uid
          ? isSelfOnline
          : p.online && nowTick - p.lastSeenMs < ONLINE_TIMEOUT_MS,
    }));
    // Ensure signed-in user appears even before first snapshot sync
    if (user && user.emailVerified && !entries.some((e) => e.uid === user.uid)) {
      entries.push({
        uid: user.uid,
        displayName: (user.displayName || 'User').slice(0, 80),
        online: isSelfOnline,
        lastSeenMs: nowTick,
        isOnline: isSelfOnline,
      });
    }
    return entries.sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || b.lastSeenMs - a.lastSeenMs);
  }, [presenceMap, user, isSelfOnline, nowTick, ONLINE_TIMEOUT_MS]);

  const onlineUsersCount = useMemo(
    () => presenceList.filter((u) => u.isOnline).length,
    [presenceList]
  );

  // Record each real app install or completed file download strictly once per device/account
  const recordUniqueDownload = useCallback(
    async (type: 'install' | 'file'): Promise<'counted' | 'already' | 'offline' | 'error'> => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return 'offline';
      }

      try {
        if (localStorage.getItem(STORAGE_KEYS.DOWNLOAD_RECORDED) === '1') {
          return 'already';
        }
      } catch {
        // Continue to Firestore check if storage is blocked
      }

      if (downloadRecordingRef.current) {
        return 'already';
      }

      let deviceId = '';
      try {
        deviceId = localStorage.getItem(STORAGE_KEYS.DEVICE_ID) || '';
        if (!deviceId || !/^d_[a-zA-Z0-9_-]{6,48}$/.test(deviceId)) {
          deviceId = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
        }
      } catch {
        // Without persistent storage or signed-in UID, avoid inflating the counter repeatedly
        if (!user || !user.emailVerified) {
          return 'already';
        }
      }

      const recordId = user && user.emailVerified ? `u_${user.uid}` : deviceId;
      if (!recordId || recordId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(recordId)) {
        return 'error';
      }

      downloadRecordingRef.current = true;
      try {
        const downloadRef = doc(db, 'downloads', recordId);
        const statsRef = doc(db, 'stats', 'unique');

        const result = await runTransaction(db, async (tx) => {
          const existingRecord = await tx.get(downloadRef);
          if (existingRecord.exists()) {
            return 'already' as const;
          }
          const statsSnap = await tx.get(statsRef);
          const isVerified = Boolean(user && user.emailVerified);
          if (isVerified && user) {
            const rawName = (user.displayName || user.email?.split('@')[0] || 'User')
              .trim()
              .slice(0, 80);
            tx.set(downloadRef, {
              type,
              uid: user.uid,
              userName: rawName.length >= 1 ? rawName : 'User',
              createdAt: serverTimestamp(),
            });
          } else {
            tx.set(downloadRef, { type, createdAt: serverTimestamp() });
          }
          if (!statsSnap.exists()) {
            tx.set(statsRef, {
              downloads: 1,
              lastDeviceId: recordId,
              updatedAt: serverTimestamp(),
            });
          } else {
            const current = Number(statsSnap.data().downloads) || 0;
            tx.update(statsRef, {
              downloads: current + 1,
              lastDeviceId: recordId,
              updatedAt: serverTimestamp(),
            });
          }
          return 'counted' as const;
        });

        try {
          localStorage.setItem(STORAGE_KEYS.DOWNLOAD_RECORDED, '1');
        } catch {
          // Ignore storage quota issues
        }
        return result;
      } catch {
        return 'error';
      } finally {
        downloadRecordingRef.current = false;
      }
    },
    [user]
  );

  // Owner-only: load list of unique downloaders (resolving past signed-in UIDs from /users and presence)
  const openOwnerDownloadsModal = useCallback(async () => {
    if (!isAdmin) return;
    playSound('modal');
    setShowDownloadsModal(true);
    setLoadingDownloadsList(true);
    try {
      const [downloadsSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, 'downloads'), limit(200))),
        getDocs(query(collection(db, 'users'), limit(200))).catch(() => null),
      ]);

      const userDirectory = new Map<string, { displayName: string; email: string }>();
      if (usersSnap) {
        usersSnap.forEach((docSnap) => {
          const data = docSnap.data();
          const uid = typeof data.uid === 'string' ? data.uid : docSnap.id;
          userDirectory.set(uid, {
            displayName: typeof data.displayName === 'string' ? data.displayName.trim() : '',
            email: typeof data.email === 'string' ? data.email.trim() : '',
          });
        });
      }

      const items: Array<{
        id: string;
        uid: string;
        type: 'install' | 'file';
        name: string;
        email: string;
        isGuest: boolean;
        createdAtMs: number;
      }> = [];

      downloadsSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const id = docSnap.id;
        const rawType = d.type === 'file' ? 'file' : 'install';
        const uidFromDoc =
          typeof d.uid === 'string' && d.uid
            ? d.uid
            : id.startsWith('u_')
              ? id.slice(2)
              : '';
        const userRec = uidFromDoc ? userDirectory.get(uidFromDoc) : undefined;
        const presenceRec = uidFromDoc ? presenceMap[uidFromDoc] : undefined;
        const storedName = typeof d.userName === 'string' ? d.userName.trim() : '';
        const resolvedName =
          storedName ||
          userRec?.displayName ||
          presenceRec?.displayName ||
          (uidFromDoc ? 'Signed-in User' : 'Guest Device (Not signed in)');
        const createdAtMs =
          d.createdAt && typeof (d.createdAt as { toMillis?: () => number }).toMillis === 'function'
            ? (d.createdAt as { toMillis: () => number }).toMillis()
            : 0;

        items.push({
          id,
          uid: uidFromDoc,
          type: rawType,
          name: resolvedName,
          email: userRec?.email || '',
          isGuest: !uidFromDoc,
          createdAtMs,
        });
      });

      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setDownloadsList(items);
    } catch (error) {
      showToast('Could not load download history.', 'error');
      try {
        handleFirestoreError(error, OperationType.LIST, 'downloads');
      } catch {
        // Logged
      }
    } finally {
      setLoadingDownloadsList(false);
    }
  }, [isAdmin, presenceMap, showToast]);

  const blockedUsersList = useMemo(
    () => Object.values(blockedUsersMap).sort((a, b) => b.createdAtMs - a.createdAtMs),
    [blockedUsersMap]
  );

  // Owner-only: block a user account so they cannot add/edit listings or post comments
  const handleBlockUser = useCallback(
    async ({
      uid,
      displayName,
      email,
      reason,
    }: {
      uid: string;
      displayName?: string;
      email?: string;
      reason?: string;
    }) => {
      if (!isAdmin) return;
      const cleanUid = uid.trim();
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanUid) {
        showToast('Could not identify this user account.', 'error');
        return;
      }
      if (cleanUid === user?.uid || cleanEmail === ADMIN_EMAIL.toLowerCase()) {
        showToast('You cannot block the owner account.', 'error');
        return;
      }
      setBlockingActionUid(cleanUid);
      try {
        let finalDisplayName = (displayName || '').trim();
        let finalEmail = (email || '').trim();
        if (!finalEmail || !finalDisplayName) {
          const userSnap = await getDoc(doc(db, 'users', cleanUid)).catch(() => null);
          if (userSnap && userSnap.exists()) {
            const u = userSnap.data();
            if (!finalEmail && typeof u.email === 'string') finalEmail = u.email.trim();
            if (!finalDisplayName && typeof u.displayName === 'string') {
              finalDisplayName = u.displayName.trim();
            }
          }
        }
        if (finalEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          showToast('You cannot block the owner account.', 'error');
          return;
        }
        await setDoc(doc(db, 'blockedUsers', cleanUid), {
          uid: cleanUid,
          displayName: (finalDisplayName || finalEmail.split('@')[0] || 'User').slice(0, 120),
          email: finalEmail.slice(0, 180),
          reason: (reason?.trim() || 'Blocked by owner').slice(0, 200),
          createdAt: serverTimestamp(),
        });
        playSound('delete');
        showToast(
          `${finalEmail || finalDisplayName || 'User'} has been blocked from adding numbers.`,
          'success'
        );
      } catch (error) {
        showToast('Could not block this account. Please try again.', 'error');
        try {
          handleFirestoreError(error, OperationType.WRITE, `blockedUsers/${cleanUid}`);
        } catch {
          // Logged
        }
      } finally {
        setBlockingActionUid(null);
      }
    },
    [isAdmin, user, showToast]
  );

  // Owner-only: unblock a previously blocked account
  const handleUnblockUser = useCallback(
    async (uid: string) => {
      if (!isAdmin || !uid) return;
      setBlockingActionUid(uid);
      try {
        await deleteDoc(doc(db, 'blockedUsers', uid));
        playSound('submit');
        showToast('User has been unblocked.', 'success');
      } catch (error) {
        showToast('Could not unblock this account. Please try again.', 'error');
        try {
          handleFirestoreError(error, OperationType.DELETE, `blockedUsers/${uid}`);
        } catch {
          // Logged
        }
      } finally {
        setBlockingActionUid(null);
      }
    },
    [isAdmin, showToast]
  );

  // Owner-only: block a signed-in user by typing their Gmail address
  const handleBlockByEmail = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!isAdmin) return;
      const targetEmail = blockEmailInput.trim().toLowerCase();
      if (!targetEmail || !targetEmail.includes('@')) {
        showToast('Please enter a valid Gmail address.', 'error');
        return;
      }
      if (targetEmail === ADMIN_EMAIL.toLowerCase()) {
        showToast('You cannot block the owner account.', 'error');
        return;
      }
      setBlockingByEmail(true);
      try {
        const usersSnap = await getDocs(query(collection(db, 'users'), limit(500)));
        let matched: { uid: string; displayName: string; email: string } | null = null;
        usersSnap.forEach((docSnap) => {
          const u = docSnap.data();
          const emailVal = typeof u.email === 'string' ? u.email.trim().toLowerCase() : '';
          if (emailVal === targetEmail) {
            matched = {
              uid: typeof u.uid === 'string' && u.uid ? u.uid : docSnap.id,
              displayName: typeof u.displayName === 'string' ? u.displayName.trim() : '',
              email: typeof u.email === 'string' ? u.email.trim() : targetEmail,
            };
          }
        });
        if (!matched) {
          showToast('No signed-in account found with that Gmail yet.', 'info');
          return;
        }
        await handleBlockUser({
          uid: (matched as { uid: string; displayName: string; email: string }).uid,
          displayName: (matched as { uid: string; displayName: string; email: string }).displayName,
          email: (matched as { uid: string; displayName: string; email: string }).email,
          reason: blockReasonInput,
        });
        setBlockEmailInput('');
        setBlockReasonInput('');
      } catch (error) {
        showToast('Could not search users right now. Please try again.', 'error');
        try {
          handleFirestoreError(error, OperationType.LIST, 'users');
        } catch {
          // Logged
        }
      } finally {
        setBlockingByEmail(false);
      }
    },
    [isAdmin, blockEmailInput, blockReasonInput, handleBlockUser, showToast]
  );

  // Count real PWA installs (including browser menu installs & already-installed standalone launches) once
  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      void recordUniqueDownload('install');
    }

    const onAppInstalled = () => {
      void recordUniqueDownload('install');
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => {
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    };
  }, [authReady, recordUniqueDownload]);

  // Leave Person Name empty so users can type or erase any name freely without auto-refill

  // History API & URL query routing (?category=slug&city=City) for Google indexing
  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {
      // Ignore in restricted environments
    }
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category')?.trim();
      const cityParam = params.get('city')?.trim();
      const viewParam = params.get('view')?.trim();
      const hash = window.location.hash || '';

      if (cityParam) {
        setSelectedCity(cityParam);
      }

      if (catParam) {
        const matched = CATEGORIES.find(
          (c) =>
            c.id.toLowerCase() === catParam.toLowerCase() ||
            c.name.toLowerCase() === catParam.toLowerCase() ||
            c.shortName.toLowerCase() === catParam.toLowerCase()
        );
        if (matched) {
          setViewMode('category');
          setActiveCategory(matched.name);
          return;
        }
      }

      if (viewParam === 'all-names' || hash === '#all-names') {
        setViewMode('all-names');
        setActiveCategory('');
        return;
      }

      if (viewParam === 'add' || hash === '#add' || hash === '#add-number-section') {
        setViewMode('add');
        setActiveCategory('');
        return;
      }

      if (hash.startsWith('#cat-')) {
        const decoded = decodeURIComponent(hash.slice(5));
        const matched = CATEGORIES.find((c) => c.name.toLowerCase() === decoded.toLowerCase());
        if (matched) {
          setViewMode('category');
          setActiveCategory(matched.name);
          return;
        }
      }
    };

    syncFromUrl();

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as { view?: ViewMode; category?: string } | null;
      if (state && state.view === 'category' && state.category) {
        setViewMode('category');
        setActiveCategory(state.category);
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      } else if (state && state.view === 'all-names') {
        setViewMode('all-names');
        setActiveCategory('');
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      } else if (state && state.view === 'add') {
        setViewMode('add');
        setActiveCategory('');
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      } else {
        setViewMode('home');
        setActiveCategory('');
        syncFromUrl();
        restoreHomeScroll();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [restoreHomeScroll]);

  const scrollPageToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  useEffect(() => {
    if (viewMode === 'category' || viewMode === 'all-names' || viewMode === 'add') {
      scrollPageToTop();
      const raf = window.requestAnimationFrame(scrollPageToTop);
      const timer = window.setTimeout(scrollPageToTop, 80);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }
    return undefined;
  }, [viewMode, activeCategory, scrollPageToTop]);

  const openCategoryPage = (categoryName: string) => {
    const matched = CATEGORIES.find((c) => c.name === categoryName);
    playSound('category', matched ? matched.id : categoryName);
    saveHomeScrollIfNeeded();
    const params = new URLSearchParams();
    params.set('category', matched ? matched.id : encodeURIComponent(categoryName));
    if (selectedCity) params.set('city', selectedCity);
    window.history.pushState(
      { view: 'category', category: categoryName },
      '',
      `${window.location.pathname}?${params.toString()}`
    );
    setViewMode('category');
    setActiveCategory(categoryName);
    scrollPageToTop();
  };

  const openAllNamesPage = () => {
    playSound('nav');
    saveHomeScrollIfNeeded();
    window.history.pushState(
      { view: 'all-names' },
      '',
      `${window.location.pathname}?view=all-names`
    );
    setAllNamesCountry('');
    setViewMode('all-names');
    setActiveCategory('');
    scrollPageToTop();
  };

  const goBackHome = () => {
    playSound('nav');
    if (
      window.history.state &&
      (window.history.state.view === 'category' ||
        window.history.state.view === 'all-names' ||
        window.history.state.view === 'add')
    ) {
      window.history.back();
    } else {
      setViewMode('home');
      setActiveCategory('');
      const params = new URLSearchParams();
      if (selectedCity) params.set('city', selectedCity);
      const nextUrl = params.toString()
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
      window.history.replaceState({ view: 'home' }, '', nextUrl);
      restoreHomeScroll();
    }
  };

  // Handle redirect result if mobile browser fell back from popup sign-in
  useEffect(() => {
    let isEmbedded = false;
    try {
      isEmbedded = window.self !== window.top;
    } catch {
      isEmbedded = true;
    }
    if (isEmbedded) return;

    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          const userName = result.user.displayName || result.user.email || '';
          showToast(`Welcome ${userName}!`, 'success');
        }
      })
      .catch(() => {
        // Ignore empty redirect results
      });
  }, [showToast]);

  // App-style 1-Tap Google Sign-In (Google Identity Services) on normal top-level browsers
  useEffect(() => {
    if (!authReady || user || !googleOAuthClientId || isInAppWebView()) return;
    let isEmbedded = false;
    try {
      isEmbedded = window.self !== window.top;
    } catch {
      isEmbedded = true;
    }
    if (isEmbedded) return;

    let cancelled = false;
    let attempts = 0;
    let timerId: number | undefined;

    const tryInitOneTap = () => {
      if (cancelled) return;
      const g = (window as unknown as { google?: GoogleIdGlobal }).google;
      if (!g?.accounts?.id) {
        if (attempts < 12) {
          attempts += 1;
          timerId = window.setTimeout(tryInitOneTap, 500);
        }
        return;
      }
      try {
        g.accounts.id.initialize({
          client_id: googleOAuthClientId,
          auto_select: true,
          cancel_on_tap_outside: false,
          use_fedcm_for_prompt: true,
          callback: (response) => {
            if (!response?.credential || cancelled) return;
            setAuthBusy(true);
            const cred = GoogleAuthProvider.credential(response.credential);
            signInWithCredential(auth, cred)
              .then((res) => {
                playSound('login');
                const userName = res.user.displayName || res.user.email || '';
                showToast(`Welcome ${userName}!`, 'success');
              })
              .catch(() => {
                // Silent fallback to button login
              })
              .finally(() => {
                setAuthBusy(false);
              });
          },
        });
        g.accounts.id.prompt();
      } catch {
        // Ignore if origin is not yet authorized for One Tap
      }
    };

    tryInitOneTap();
    return () => {
      cancelled = true;
      if (timerId) window.clearTimeout(timerId);
      try {
        (window as unknown as { google?: GoogleIdGlobal }).google?.accounts?.id?.cancel();
      } catch {
        // Ignore
      }
    };
  }, [authReady, user, showToast]);

  // Google Sign-In / Sign-Out handlers
  const handleGoogleLogin = async () => {
    playSound('login');
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userName = result.user.displayName || result.user.email || '';
      if (!isCountryManual) {
        detectUserCountry().then((code) => {
          if (!code) return;
          setDetectedCountry(code);
          if (readStorage<string>(STORAGE_KEYS.COUNTRY_MANUAL, '') !== '1') {
            setSelectedCountry(code);
            setFormCountry(code);
            setShowAllCategories(false);
            const c = getCountryByNameOrCode(code);
            showToast(
              `Welcome ${userName}! ${c.flag} Showing wedding services for ${c.name}.`,
              'success'
            );
          }
        });
      } else {
        showToast(`Welcome ${userName}!`, 'success');
      }
    } catch (error) {
      const errCode =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      const msg = error instanceof Error ? error.message : '';
      if (
        errCode === 'auth/popup-blocked' ||
        errCode === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          showToast('Please open this page in Chrome for 1-tap Google login.', 'info');
        }
      } else if (errCode === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        showToast('Sign-in window was closed.', 'info');
      } else {
        showToast('Could not sign in. Please try again or open in Chrome.', 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    playSound('logout');
    setAuthBusy(true);
    try {
      try {
        (window as unknown as { google?: GoogleIdGlobal }).google?.accounts?.id?.disableAutoSelect();
      } catch {
        // Ignore
      }
      if (user && user.emailVerified) {
        await setDoc(doc(db, 'presence', user.uid), {
          uid: user.uid,
          displayName: (user.displayName || 'User').trim().slice(0, 80) || 'User',
          online: false,
          lastSeen: serverTimestamp(),
        }).catch(() => {});
      }
      await signOut(auth);
      setIsAdmin(false);
      setShowSheetSettings(false);
      showToast('Signed out successfully.', 'info');
    } catch {
      showToast('Could not sign out. Please try again.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  // Optional Google Sheet Fetch via gviz/tq?tqx=out:json
  const fetchSheetData = useCallback(
    async (idOverride?: string, silent = false) => {
      const targetId = (idOverride ?? sheetId).trim();
      if (!targetId) {
        setSheetListings([]);
        setSheetError('');
        return;
      }
      setLoadingSheet(true);
      setSheetError('');
      try {
        const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
          targetId
        )}/gviz/tq?tqx=out:json&_=${Date.now()}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Sheet load nahi hui. Sheet ID aur public access check karein.');
        const text = await res.text();
        const rows = parseGvizResponse(text);
        setSheetListings(rows);
        if (!silent) showToast(`${rows.length} numbers Google Sheet se load ho gaye!`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google Sheet fetch error';
        setSheetError(msg);
        if (!silent)
          showToast('Google Sheet load nahi ho saki. Sheet public share check karein.', 'error');
      } finally {
        setLoadingSheet(false);
        setIsRefreshing(false);
      }
    },
    [sheetId, showToast]
  );

  useEffect(() => {
    if (sheetId.trim()) {
      void fetchSheetData(sheetId, true);
    }
  }, [sheetId, fetchSheetData]);

  // Pull-to-refresh handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 2 && e.touches.length === 1) {
      touchStartY.current = e.touches[0].clientY;
    } else {
      touchStartY.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null || isRefreshing) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta > 0 && window.scrollY <= 2) {
      setPullDistance(Math.min(delta * 0.55, 88));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 58 && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(0);
      touchStartY.current = null;
      void fetchFirestoreListings(false);
      if (sheetId.trim()) {
        void fetchSheetData(sheetId, true);
      }
    } else {
      setPullDistance(0);
      touchStartY.current = null;
    }
  };

  // POST action to optional Google Apps Script URL
  const postToAppsScript = async (payload: Record<string, unknown>): Promise<boolean> => {
    const url = scriptUrl.trim();
    if (!url) return false;
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      return true;
    } catch {
      return false;
    }
  };

  // Combined, deduplicated, sorted listings (Firestore takes priority over Sheet)
  const allListings = useMemo(() => {
    const hiddenSet = new Set(hiddenSheetNumbers.map(cleanPakNumber));
    const merged: Listing[] = [...firestoreListings];

    for (const item of sheetListings) {
      if (hiddenSet.has(item.number)) continue;
      if (overrideMap[item.number]) {
        merged.push(overrideMap[item.number]);
      } else {
        merged.push(item);
      }
    }

    return dedupeAndSort(merged);
  }, [firestoreListings, sheetListings, overrideMap, hiddenSheetNumbers]);

  // Current #1 promoted listing globally (stays #1 until someone else promotes more recently)
  const topVipId = useMemo(() => {
    let bestId = '';
    let bestMs = 0;
    for (const item of allListings) {
      if (typeof item.vipPromotedAtMs === 'number' && item.vipPromotedAtMs > bestMs) {
        bestMs = item.vipPromotedAtMs;
        bestId = item.id;
      }
    }
    return bestId;
  }, [allListings]);

  const navigateToListingOnHome = useCallback((targetId?: string) => {
    setShowCongratsPage(false);
    setViewMode('home');
    setActiveCategory('');
    setSearchQuery('');
    setSelectedCity('');
    if (targetId) {
      const targetItem = allListings.find((item) => item.id === targetId);
      if (targetItem) {
        const targetCode = getCountryByNameOrCode(targetItem.country).code;
        setSelectedCountry((prev) => (prev && prev !== targetCode ? '' : prev || targetCode));
      }
    }
    if (!targetId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setHighlightedListingId(targetId);
    let attempts = 0;
    const tryScroll = () => {
      attempts += 1;
      const el = document.getElementById(`listing-card-${targetId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (attempts < 14) {
        window.setTimeout(tryScroll, 150);
      }
    };
    window.setTimeout(tryScroll, 120);
    window.setTimeout(() => {
      setHighlightedListingId((prev) => (prev === targetId ? '' : prev));
    }, 6000);
  }, [allListings]);

  // Country & City-filtered listings
  const cityFilteredListings = useMemo(() => {
    return allListings.filter((item) => {
      if (selectedCountry) {
        const itemCountry = getCountryByNameOrCode(item.country).code;
        if (itemCountry !== selectedCountry) return false;
      }
      if (selectedCity && item.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [allListings, selectedCountry, selectedCity]);

  // Live Category Counts
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of CATEGORIES) map[cat.name] = 0;
    for (const item of cityFilteredListings) {
      map[item.category] = (map[item.category] || 0) + 1;
    }
    return map;
  }, [cityFilteredListings]);

  // Filtered Listings by Search + Country + City + Active Category
  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    return cityFilteredListings.filter((item) => {
      if (viewMode === 'category' && activeCategory && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const itemCountryObj = getCountryByNameOrCode(item.country);
      const matchText =
        item.name.toLowerCase().includes(q) ||
        item.shopName.toLowerCase().includes(q) ||
        itemCountryObj.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        formatGlobalNumber(item.number, itemCountryObj.code).toLowerCase().includes(q);
      const matchDigits = qDigits.length >= 3 && item.number.includes(qDigits);
      return matchText || matchDigits;
    });
  }, [cityFilteredListings, searchQuery, viewMode, activeCategory]);

  // All Contacts List: always worldwide by default, with live per-country counts
  const allNamesCountryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allListings) {
      const code = getCountryByNameOrCode(item.country).code;
      counts.set(code, (counts.get(code) || 0) + 1);
    }
    return counts;
  }, [allListings]);

  const allNamesFilteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    return allListings.filter((item) => {
      const itemCountryObj = getCountryByNameOrCode(item.country);
      if (allNamesCountry && itemCountryObj.code !== allNamesCountry) return false;
      if (!q) return true;
      const matchText =
        item.name.toLowerCase().includes(q) ||
        item.shopName.toLowerCase().includes(q) ||
        itemCountryObj.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        formatGlobalNumber(item.number, itemCountryObj.code).toLowerCase().includes(q);
      const matchDigits = qDigits.length >= 3 && item.number.includes(qDigits);
      return matchText || matchDigits;
    });
  }, [allListings, allNamesCountry, searchQuery]);

  // Dynamic SEO title, meta tags, canonical URL & Schema.org ItemList for real public listings
  useEffect(() => {
    const activeCatObj = CATEGORIES.find((c) => c.name === activeCategory);
    const activeCountryObj = selectedCountry ? getCountryByNameOrCode(selectedCountry) : null;
    const regionLabel = selectedCity
      ? activeCountryObj
        ? `${selectedCity}, ${activeCountryObj.name}`
        : selectedCity
      : activeCountryObj
        ? activeCountryObj.name
        : 'Worldwide';

    let pageTitle = 'Wed Contact – Global Wedding Directory';
    let pageDesc =
      'Find Wedding Halls, Marquees, Photographers, DJs, Makeup Artists, Henna, Catering & all Wedding Services worldwide. Call or WhatsApp directly.';

    if (viewMode === 'category' && activeCatObj) {
      const catTitle = getCatLabel(activeCatObj.id, activeCatObj.shortName);
      pageTitle = `${catTitle} in ${regionLabel} | Wed Contact`;
      pageDesc = `Best ${catTitle} contacts in ${regionLabel}. Call or WhatsApp directly, or add your business for FREE.`;
    } else if (viewMode === 'all-names') {
      pageTitle = `All Wedding Contacts in ${regionLabel} | Wed Contact`;
      pageDesc = `Complete list of wedding halls, venues and service providers in ${regionLabel}.`;
    } else if (viewMode === 'add') {
      pageTitle = 'Add Your Business Free | Wed Contact';
      pageDesc = 'List your wedding hall, marquee, photography, DJ, catering or wedding service contact for FREE.';
    } else if (selectedCity || activeCountryObj) {
      pageTitle = `Wedding Services in ${regionLabel} | Wed Contact`;
      pageDesc = `Find Wedding Halls, Photographers, DJs, Catering & more in ${regionLabel}.`;
    }

    document.title = pageTitle;

    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.head.querySelector(selector) as HTMLElement | null;
      if (!el) {
        el = document.createElement('meta');
        if (selector.includes('property=')) {
          const prop = selector.match(/property="([^"]+)"/)?.[1];
          if (prop) el.setAttribute('property', prop);
        } else {
          const name = selector.match(/name="([^"]+)"/)?.[1];
          if (name) el.setAttribute('name', name);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    const params = new URLSearchParams();
    if (viewMode === 'category' && activeCatObj) params.set('category', activeCatObj.id);
    if (viewMode === 'all-names') params.set('view', 'all-names');
    if (viewMode === 'add') params.set('view', 'add');
    if (selectedCity && viewMode !== 'add') params.set('city', selectedCity);
    const canonicalUrl = `${window.location.origin}${window.location.pathname}${
      params.toString() ? `?${params.toString()}` : ''
    }`;

    setMeta('meta[name="description"]', 'content', pageDesc);
    setMeta('meta[property="og:title"]', 'content', pageTitle);
    setMeta('meta[property="og:description"]', 'content', pageDesc);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'content', pageTitle);
    setMeta('meta[name="twitter:description"]', 'content', pageDesc);

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // Expose up to 50 real public listings (never private emails) to Google via JSON-LD
    const scriptId = 'dynamic-listings-jsonld';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }

    const schemaItems = filteredListings.slice(0, 50).map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'LocalBusiness',
        name: item.shopName,
        description: item.description || `${item.category} in ${item.city}`,
        telephone: `+92${item.number.startsWith('0') ? item.number.slice(1) : item.number}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: item.address || undefined,
          addressLocality: item.city,
          addressCountry: 'PK',
        },
        areaServed: item.city,
        serviceType: item.category,
      },
    }));

    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: pageTitle,
      numberOfItems: filteredListings.length,
      itemListElement: schemaItems,
    });
  }, [viewMode, activeCategory, selectedCity, filteredListings]);

  // Owner-only helper: open Google Maps search for the active category, search query, city, and country
  const ownerGoogleMapsUrl = useMemo(() => {
    const keyword =
      searchQuery.trim() ||
      (viewMode === 'category' && activeCategory ? activeCategory : 'wedding services');
    const locationParts: string[] = [];
    if (selectedCity.trim()) locationParts.push(selectedCity.trim());
    if (selectedCountry.trim()) {
      const cName = getCountryByNameOrCode(selectedCountry).name;
      if (cName) locationParts.push(cName);
    }
    const queryText =
      locationParts.length > 0 ? `${keyword} in ${locationParts.join(', ')}` : keyword;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`;
  }, [searchQuery, viewMode, activeCategory, selectedCity, selectedCountry]);

  // Ownership check: Admin can manage all; signed-in user manages only their own listings
  const canManageListing = (item: Listing): boolean => {
    if (!user) return false;
    if (isAdmin) return true;
    return Boolean(item.ownerId && item.ownerId === user.uid);
  };

  // Per-user quota: regular users can keep up to MAX_LISTINGS_PER_USER active numbers; Owner is unlimited
  const myListingsCount = useMemo(() => {
    if (!user) return 0;
    return firestoreListings.filter((item) => item.ownerId === user.uid).length;
  }, [firestoreListings, user]);
  const isAtListingLimit = Boolean(user && !isAdmin && myListingsCount >= MAX_LISTINGS_PER_USER);

  // Add Listing Form Validation (Supports Pakistan & international numbers)
  const formCountryMeta = getCountryByNameOrCode(formCountry);
  const cleanedFormNumber = cleanGlobalNumber(formNumber, formCountry);
  const isFormNumberValid = isValidGlobalNumber(cleanedFormNumber, formCountry);
  const isFormDuplicate =
    isFormNumberValid &&
    allListings.some((l) => cleanGlobalNumber(l.number, getCountryByNameOrCode(l.country).code) === cleanedFormNumber);

  const isCategoryValid = Boolean(formCategory);
  const isNameValid = formName.trim().length >= 2;
  const isShopValid = formShopName.trim().length >= 2;
  const isPhoneReady = isFormNumberValid && !isFormDuplicate;
  const isCountryValid = Boolean(formCountry);
  const isCityValid = Boolean(formCity.trim());

  const canSubmitForm =
    Boolean(user && user.emailVerified) &&
    (isAdmin || !isCurrentUserBlocked) &&
    !isAtListingLimit &&
    isCategoryValid &&
    isNameValid &&
    isShopValid &&
    isPhoneReady &&
    isCountryValid &&
    isCityValid &&
    !submitting;

  const handleAddListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Pehlay Google Account se Login karein!', 'error');
      return;
    }
    if (!isAdmin && isCurrentUserBlocked) {
      showToast('Your account has been restricted from adding or editing listings.', 'error');
      return;
    }
    if (!navigator.onLine) {
      showToast('Internet band hai! Purane numbers dekh aur call kar sakte hain — naya add karne ke liye internet on karein.', 'info');
      return;
    }
    if (isAtListingLimit) {
      showToast(
        `Aap apni ${MAX_LISTINGS_PER_USER} numbers ki limit poori kar chuke hain. Naya add karne ke liye pehlay koi purana delete karein.`,
        'error'
      );
      return;
    }
    if (!canSubmitForm) {
      if (isFormDuplicate) showToast('Yeh contact number pehlay se directory mein mojood hai!', 'error');
      else showToast('Baraye meharbani tamam zaroori khane sahih pur karein.', 'error');
      return;
    }

    const detectedLocationUrl = sanitizeMapUrl(formAddress);
    const savedAddress = detectedLocationUrl ? '' : formAddress.trim().slice(0, 250);
    const savedLocationUrl = detectedLocationUrl;

    setSubmitting(true);
    const docId = cleanedFormNumber;
    const path = `listings/${docId}`;

    const basePayload = {
      category: formCategory.slice(0, 60),
      name: formName.trim().slice(0, 100),
      shopName: formShopName.trim().slice(0, 120),
      number: cleanedFormNumber,
      country: formCountryMeta.name.slice(0, 80),
      city: formCity.slice(0, 80),
      address: savedAddress,
      locationUrl: savedLocationUrl,
      description: formDescription.trim().slice(0, 600),
      rank: 500 + firestoreListings.length,
      verified: true,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (isAdmin) {
        // Owner account has unlimited listings (no quota slot consumed)
        await setDoc(doc(db, 'listings', docId), basePayload);
      } else {
        // Atomically reserve one of the 3 quota slots ('1', '2', '3') with the listing
        const slotsSnap = await getDocs(query(collection(db, 'users', user.uid, 'slots'), limit(10)));
        const usedSlots = new Set<string>();
        slotsSnap.forEach((s) => usedSlots.add(s.id));
        firestoreListings.forEach((item) => {
          if (item.ownerId === user.uid && item.slot) usedSlots.add(item.slot);
        });
        const freeSlot = ['1', '2', '3'].find((s) => !usedSlots.has(s));
        if (!freeSlot) {
          showToast(
            `Aap apni ${MAX_LISTINGS_PER_USER} numbers ki limit poori kar chuke hain. Naya add karne ke liye pehlay koi purana delete karein.`,
            'error'
          );
          return;
        }
        const batch = writeBatch(db);
        batch.set(doc(db, 'listings', docId), { ...basePayload, slot: freeSlot });
        batch.set(doc(db, 'users', user.uid, 'slots', freeSlot), {
          listingId: docId,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }

      await postToAppsScript({
        action: 'add',
        category: basePayload.category,
        name: basePayload.name,
        shopName: basePayload.shopName,
        number: basePayload.number,
        city: basePayload.city,
        address: basePayload.address,
        description: basePayload.description,
        rank: basePayload.rank,
        verified: true,
      });

      const savedWhatsAppPhone = toGlobalWhatsAppNumber(cleanedFormNumber, formCountryMeta.code);
      const savedDisplayNumber = formatGlobalNumber(cleanedFormNumber, formCountryMeta.code);
      const savedSnapshot = {
        shopName: basePayload.shopName,
        category: basePayload.category,
        city: basePayload.city,
        country: basePayload.country,
        displayNumber: savedDisplayNumber,
        whatsappPhone: savedWhatsAppPhone,
      };

      setFormCategory('');
      setFormName('');
      setFormNumber('');
      setFormShopName('');
      setFormCity('');
      setFormAddress('');
      setFormDescription('');
      await fetchFirestoreListings(true);
      showToast('Mubarak! Aapki listing kamyabi se FREE add ho gayi!', 'success');

      // Immediately open the full-page Congratulations screen
      setCongratsInfo({
        listingId: docId,
        personName: basePayload.name,
        shopName: savedSnapshot.shopName,
        category: savedSnapshot.category,
        displayNumber: savedSnapshot.displayNumber,
        city: savedSnapshot.city,
        country: savedSnapshot.country,
      });
      setCongratsShareCount(0);
      setVipAutoActivated(false);
      setShowCongratsPage(true);
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
      });

      // Optionally trigger automatic WhatsApp Business Cloud API notification silently in background
      if (savedWhatsAppPhone) {
        void (async () => {
          try {
            const idToken = await user.getIdToken();
            await fetch('/api/whatsapp-notify', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${idToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                listingId: docId,
                whatsappPhone: savedWhatsAppPhone,
              }),
            });
          } catch {
            // Silent background fallback
          }
        })();
      }
    } catch (error) {
      showToast('Listing save nahi ho saki. Dobara koshish karein.', 'error');
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch {
        // Logged
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Capture current device GPS coordinates as a Google Maps pin URL (optional)
  const handleUseCurrentLocation = (target: 'add' | 'edit') => {
    if (!navigator.geolocation) {
      showToast('Aapke device par GPS location support nahi hai. Maps link paste karein.', 'error');
      return;
    }
    setLocatingTarget(target);

    const applyPosition = (pos: GeolocationPosition) => {
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      const url = `https://www.google.com/maps?q=${lat},${lng}`;
      if (target === 'add') {
        setFormAddress(url);
      } else {
        setEditAddress(url);
        setEditLocationUrl('');
      }
      setLocatingTarget(null);
      showToast('Google Location set ho gayi! Save/Submit kar dein.', 'success');
    };

    const handleFailure = (err: GeolocationPositionError) => {
      setLocatingTarget(null);
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('permissions policy') || msg.includes('disabled in this document')) {
        showToast(
          'Is window mein location band hai — page refresh karein ya Publish ki hui live app par kholein.',
          'info'
        );
      } else if (err.code === err.PERMISSION_DENIED) {
        showToast(
          'Location permission band hai. Browser address bar ke lock/settings icon se Location Allow karein, ya Google Maps link paste karein.',
          'info'
        );
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        showToast('GPS signal nahi mila. Mobile ki Location / GPS on kar ke dobara koshish karein.', 'info');
      } else {
        showToast('Location lene mein waqt lag gaya. Dobara koshish karein ya Maps link paste karein.', 'info');
      }
    };

    navigator.geolocation.getCurrentPosition(
      applyPosition,
      (err) => {
        // Retry once with faster network/Wi-Fi accuracy if GPS timed out or was unavailable indoors
        if (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE) {
          navigator.geolocation.getCurrentPosition(
            applyPosition,
            handleFailure,
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
          );
        } else {
          handleFailure(err);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  // Edit Listing handlers
  const openEditModal = (item: Listing) => {
    playSound('edit');
    const cMeta = getCountryByNameOrCode(item.country);
    setEditTarget(item);
    setEditCategory(item.category);
    setEditName(item.name);
    setEditShopName(item.shopName);
    setEditCountry(cMeta.code);
    setEditNumber(formatGlobalNumber(item.number, cMeta.code));
    setEditCity(item.city);
    setEditAddress(item.address || item.locationUrl || '');
    setEditLocationUrl(item.address && item.locationUrl ? item.locationUrl : '');
    setEditDescription(item.description);
    setEditRank(String(item.rank || 999));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !user) return;
    if (!isAdmin && isCurrentUserBlocked) {
      showToast('Your account has been restricted from adding or editing listings.', 'error');
      return;
    }
    if (editTarget.source === 'firestore' && !navigator.onLine) {
      showToast('No internet connection. Please go online to save changes.', 'info');
      return;
    }
    const oldCode = getCountryByNameOrCode(editTarget.country).code;
    const oldNum = cleanGlobalNumber(editTarget.number, oldCode);
    const editCountryMeta = getCountryByNameOrCode(editCountry);
    const newNum = isAdmin ? cleanGlobalNumber(editNumber, editCountry) : oldNum;

    if (!isValidGlobalNumber(newNum, editCountry)) {
      showToast('Please enter a valid phone number (7–15 digits).', 'error');
      return;
    }
    if (
      newNum !== oldNum &&
      allListings.some((l) => cleanGlobalNumber(l.number, getCountryByNameOrCode(l.country).code) === newNum)
    ) {
      showToast('This phone number already exists in the directory!', 'error');
      return;
    }
    if (editName.trim().length < 2 || editShopName.trim().length < 2 || !editCity) {
      showToast('Person Name, Business Name and City are required.', 'error');
      return;
    }

    const detectedEditLoc = sanitizeMapUrl(editAddress);
    const savedEditAddress = detectedEditLoc ? '' : editAddress.trim().slice(0, 250);
    const savedEditLoc = detectedEditLoc || sanitizeMapUrl(editLocationUrl);

    const updatedFields = {
      category: editCategory.slice(0, 60),
      name: editName.trim().slice(0, 100),
      shopName: editShopName.trim().slice(0, 120),
      country: editCountryMeta.name.slice(0, 80),
      city: editCity.slice(0, 80),
      address: savedEditAddress,
      locationUrl: savedEditLoc,
      description: editDescription.trim().slice(0, 600),
      rank: Math.min(100000, Math.max(1, Number(editRank) || editTarget.rank || 999)),
    };

    try {
      if (editTarget.source === 'firestore') {
        if (isAdmin && newNum !== oldNum) {
          // Admin changed document ID (number): create new doc, remove old doc and stale quota slot
          const batch = writeBatch(db);
          batch.set(doc(db, 'listings', newNum), {
            ...updatedFields,
            number: newNum,
            verified: editTarget.verified,
            ownerId: editTarget.ownerId || user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.delete(doc(db, 'listings', oldNum));
          if (editTarget.ownerId && editTarget.slot && ['1', '2', '3'].includes(editTarget.slot)) {
            const slotRef = doc(db, 'users', editTarget.ownerId, 'slots', editTarget.slot);
            const slotSnap = await getDoc(slotRef);
            if (slotSnap.exists() && slotSnap.data()?.listingId === oldNum) {
              batch.delete(slotRef);
            }
          }
          await batch.commit();
        } else if (isAdmin) {
          await updateDoc(doc(db, 'listings', oldNum), {
            ...updatedFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'listings', oldNum), {
            category: updatedFields.category,
            name: updatedFields.name,
            shopName: updatedFields.shopName,
            country: updatedFields.country,
            city: updatedFields.city,
            address: updatedFields.address,
            locationUrl: updatedFields.locationUrl,
            description: updatedFields.description,
            updatedAt: serverTimestamp(),
          });
        }
        await fetchFirestoreListings(true);
      } else {
        const updatedItem: Listing = { ...editTarget, ...updatedFields, number: newNum };
        setOverrideMap((prev) => {
          const next = { ...prev };
          delete next[oldNum];
          next[newNum] = updatedItem;
          return next;
        });
        if (oldNum !== newNum) {
          setHiddenSheetNumbers((prev) => (prev.includes(oldNum) ? prev : [...prev, oldNum]));
        }
      }

      await postToAppsScript({
        action: 'edit',
        oldNumber: oldNum,
        number: newNum,
        ...updatedFields,
        verified: editTarget.verified,
      });
      setEditTarget(null);
      showToast('Listing kamyabi se update ho gayi!', 'success');
    } catch (error) {
      showToast('Update karne mein masla aya.', 'error');
      try {
        handleFirestoreError(error, OperationType.UPDATE, `listings/${oldNum}`);
      } catch {
        // Logged
      }
    }
  };

  // Delete Listing handler
  const handleConfirmDelete = async () => {
    if (!deleteTarget || !user) return;
    if (deleteTarget.source === 'firestore' && !navigator.onLine) {
      showToast('Internet band hai! Listing delete karne ke liye internet on karein.', 'info');
      return;
    }
    const num = cleanGlobalNumber(deleteTarget.number, getCountryByNameOrCode(deleteTarget.country).code);
    try {
      if (deleteTarget.source === 'firestore') {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'listings', num));
        if (deleteTarget.ownerId && deleteTarget.slot && ['1', '2', '3'].includes(deleteTarget.slot)) {
          const slotRef = doc(db, 'users', deleteTarget.ownerId, 'slots', deleteTarget.slot);
          try {
            const slotSnap = await getDoc(slotRef);
            if (slotSnap.exists() && slotSnap.data()?.listingId === num) {
              batch.delete(slotRef);
            }
          } catch {
            // If slot lookup is unavailable, still allow deleting the listing document
          }
        }
        await batch.commit();
        await fetchFirestoreListings(true);
      } else {
        setHiddenSheetNumbers((prev) => (prev.includes(num) ? prev : [...prev, num]));
        setOverrideMap((prev) => {
          const next = { ...prev };
          delete next[num];
          return next;
        });
      }
      await postToAppsScript({ action: 'delete', number: num });
      setDeleteTarget(null);
      showToast('Listing delete kar di gayi!', 'success');
    } catch (error) {
      showToast('Delete karne mein masla aya.', 'error');
      try {
        handleFirestoreError(error, OperationType.DELETE, `listings/${num}`);
      } catch {
        // Logged
      }
    }
  };

  // Admin Rank Move Up / Down
  const handleMoveRank = async (item: Listing, delta: number) => {
    if (!isAdmin) return;
    const newRank = Math.min(100000, Math.max(1, (Number.isFinite(item.rank) ? item.rank : 500) + delta));
    try {
      if (item.source === 'firestore') {
        await updateDoc(doc(db, 'listings', item.number), {
          rank: newRank,
          updatedAt: serverTimestamp(),
        });
        await fetchFirestoreListings(true);
      } else {
        setOverrideMap((prev) => ({ ...prev, [item.number]: { ...item, rank: newRank } }));
      }
      await postToAppsScript({ action: 'order', ...item, rank: newRank });
      showToast(`Rank ${newRank} set ho gaya!`, 'info');
    } catch (error) {
      showToast('Rank update nahi ho saka.', 'error');
      try {
        handleFirestoreError(error, OperationType.UPDATE, `listings/${item.number}`);
      } catch {
        // Logged
      }
    }
  };

  // Save Google Sheets Settings (Admin only — persisted to Firestore + localStorage)
  const handleSaveSheetSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = sheetIdInput.trim().slice(0, 160);
    const cleanedUrl = scriptUrlInput.trim().slice(0, 400);
    setSheetId(cleanedId);
    setScriptUrl(cleanedUrl);
    if (isAdmin) {
      try {
        await setDoc(doc(db, 'settings', 'googleSheet'), {
          sheetId: cleanedId,
          scriptUrl: cleanedUrl,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, 'settings/googleSheet');
        } catch {
          // Logged
        }
      }
    }
    if (cleanedId) {
      void fetchSheetData(cleanedId, false);
    } else {
      setSheetListings([]);
      showToast('Google Sheet settings save ho gayin.', 'info');
    }
  };

  const scheduleDownloadDismiss = (delayMs = 2800) => {
    if (downloadDismissTimer.current) window.clearTimeout(downloadDismissTimer.current);
    downloadDismissTimer.current = window.setTimeout(() => {
      setDownloadState(null);
    }, delayMs);
  };

  // Download standalone single-file HTML app with live percentage progress bar
  const handleDownloadApp = async () => {
    if (downloadState?.active) return;
    playSound('download');
    if (downloadDismissTimer.current) window.clearTimeout(downloadDismissTimer.current);
    if (installProgressTimer.current) window.clearInterval(installProgressTimer.current);

    setDownloadState({
      active: true,
      percent: 0,
      loadedKB: 0,
      totalKB: null,
      title: '📥 App Download Ho Rahi Hai...',
      done: false,
      error: false,
    });

    try {
      const res = await fetch('/wedding-services-world.html');
      if (!res.ok) throw new Error('File fetch error');

      const headerLen = res.headers.get('content-length');
      const totalBytes = headerLen ? parseInt(headerLen, 10) : 0;
      const totalKB = totalBytes > 0 ? Math.max(1, Math.round(totalBytes / 1024)) : null;

      let blob: Blob;
      if (res.body) {
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        let lastShown = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            const loadedKB = Math.max(1, Math.round(received / 1024));
            const rawPercent =
              totalBytes > 0
                ? Math.min(99, Math.round((received / totalBytes) * 100))
                : Math.min(92, Math.max(lastShown + 8, Math.round((received / 51200) * 90)));
            lastShown = Math.max(lastShown, rawPercent);
            setDownloadState({
              active: true,
              percent: lastShown,
              loadedKB,
              totalKB,
              title: '📥 App Download Ho Rahi Hai...',
              done: false,
              error: false,
            });
          }
        }
        blob = new Blob(chunks, { type: 'text/html;charset=utf-8' });
      } else {
        blob = await res.blob();
      }

      const finalKB = Math.max(1, Math.round(blob.size / 1024));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wedding-services-world.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const countResult = blob.size > 0 ? await recordUniqueDownload('file') : 'error';

      // Step cleanly to 100% so the user clearly sees completion even on fast connections
      setDownloadState({
        active: false,
        percent: 100,
        loadedKB: finalKB,
        totalKB: finalKB,
        title:
          countResult === 'already'
            ? '✅ File Save Ho Gayi (Pehle se count hai)'
            : countResult === 'offline'
              ? '✅ Offline File Save Ho Gayi'
              : '✅ App Download Mukammal Ho Gayi!',
        done: true,
        error: false,
      });
      scheduleDownloadDismiss(3000);
    } catch {
      setDownloadState({
        active: false,
        percent: 0,
        loadedKB: 0,
        totalKB: null,
        title: '❌ Download mein masla aya, dobara koshish karein.',
        done: false,
        error: true,
      });
      scheduleDownloadDismiss(3200);
    }
  };

  const copyText = async (text: string, successMsg: string) => {
    playSound('share');
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg, 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(successMsg, 'success');
    }
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = `Wed Contact — Find Wedding Halls, Marquees, Photographers, DJs, Catering & all Wedding Services worldwide! Add your business FREE: ${shareUrl}`;
  const marqueeItems = visibleCategories.map((c) => `${c.emoji} ${getCatLabel(c.id, c.shortName)}`);

  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FFF9EC] text-[#2A1810]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh Indicator */}
      {(pullDistance > 6 || isRefreshing) && (
        <div
          className="flex items-center justify-center bg-[#8B0000] text-[#FFD700] text-xs font-semibold transition-all duration-150"
          style={{ height: isRefreshing ? 44 : Math.max(28, pullDistance) }}
        >
          {isRefreshing
            ? '🔄 Refresh ho raha hai...'
            : pullDistance >= 58
              ? '↑ Chhorein aur refresh karein'
              : '↓ Refresh karne ke liye neechay kheinchein'}
        </div>
      )}

      {/* Private Controls Bar (invisible to visitors; Google silently detects owner account) */}
      {isAdmin && (
        <div className="bg-[#FFD700] text-[#5C0000] border-b-2 border-[#8B0000] px-3 py-2">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide">
              <span>⚙️ Owner Tools</span>
              <span className="font-normal text-[#2A1810] truncate max-w-[200px]">
                (Only visible to you)
              </span>
            </div>
            <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdSettings((prev) => !prev);
                  setShowSheetSettings(false);
                }}
                className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-[#00A651] text-white rounded-lg hover:bg-[#008C44] whitespace-nowrap"
              >
                {showAdSettings ? '✕ Close Ads' : '📢 Ad Settings'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSheetSettings((prev) => !prev);
                  setShowAdSettings(false);
                }}
                className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-[#8B0000] text-[#FFD700] rounded-lg hover:bg-[#6A0000] whitespace-nowrap"
              >
                {showSheetSettings ? '✕ Close' : '📊 Sheet Settings'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('modal');
                  setShowBlockedModal(true);
                }}
                className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-red-700 text-white rounded-lg hover:bg-red-800 whitespace-nowrap"
              >
                🚫 Blocked ({blockedUsersList.length})
              </button>
              <a
                href={ownerGoogleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSound('location')}
                className="inline-flex items-center justify-center px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-[#1A73E8] text-white rounded-lg hover:bg-[#1558B0] whitespace-nowrap"
              >
                🗺️ Google Maps
              </a>
              <button
                type="button"
                onClick={() => void fetchSheetData(sheetId, false)}
                disabled={!sheetId.trim() || loadingSheet}
                className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-white text-[#00A651] border border-[#00A651] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                {loadingSheet ? 'Syncing...' : '🔄 Sync Sheet'}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="px-2.5 py-1.5 min-h-[38px] text-xs font-bold bg-white text-[#8B0000] border border-[#8B0000] rounded-lg whitespace-nowrap"
              >
                Logout
              </button>
            </div>
          </div>

          {showSheetSettings && (
            <form
              onSubmit={handleSaveSheetSettings}
              className="max-w-5xl mx-auto mt-3 p-3 bg-[#FFF9EC] rounded-xl border border-[#8B0000]/30 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#8B0000] mb-1">
                    Google Sheet ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={sheetIdInput}
                    onChange={(e) => setSheetIdInput(e.target.value)}
                    placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#8B0000] mb-1">
                    Google Apps Script Web App URL (POST)
                  </label>
                  <input
                    type="url"
                    value={scriptUrlInput}
                    onChange={(e) => setScriptUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 justify-between">
                <p className="text-[11px] text-[#5C3A21]">
                  Columns: Category, Name, ShopName, Number, City, Address, Description, Rank, Verified
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText(APPS_SCRIPT_SAMPLE, 'Apps Script code copy ho gaya!')}
                    className="px-3 py-1.5 text-xs font-bold bg-white text-[#8B0000] border border-[#8B0000]/40 rounded-lg"
                  >
                    Copy Apps Script Code
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold bg-[#00A651] text-white rounded-lg"
                  >
                    Save &amp; Sync Sheet
                  </button>
                </div>
              </div>
            </form>
          )}

          {showAdSettings && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingAd(true);
                const cleanClient = adDraft.adsenseClient.trim();
                const cleanSlot = adDraft.adsenseSlot.trim();
                const cleanInFeed = adDraft.adsenseInFeedSlot.trim();
                const cleanAdMobApp = adDraft.admobAppId.trim();
                const cleanAdMobBanner = adDraft.admobBannerId.trim();
                const cleanAdMobInter = adDraft.admobInterstitialId.trim();

                if (cleanClient && !isValidAdSenseClient(cleanClient)) {
                  setSavingAd(false);
                  showToast('AdSense Client ID sahih nahi (example: ca-pub-1234567890123456).', 'error');
                  return;
                }
                if (cleanSlot && !isValidAdSenseSlot(cleanSlot)) {
                  setSavingAd(false);
                  showToast('AdSense Banner Slot ID sirf numbers mein hona chahiye.', 'error');
                  return;
                }
                if (cleanInFeed && !isValidAdSenseSlot(cleanInFeed)) {
                  setSavingAd(false);
                  showToast('AdSense In-Feed Slot ID sirf numbers mein hona chahiye.', 'error');
                  return;
                }
                if (cleanAdMobApp && !isValidAdMobAppId(cleanAdMobApp)) {
                  setSavingAd(false);
                  showToast('AdMob App ID sahih nahi (example: ca-app-pub-1234567890123456~1234567890).', 'error');
                  return;
                }
                if (cleanAdMobBanner && !isValidAdMobUnitId(cleanAdMobBanner)) {
                  setSavingAd(false);
                  showToast('AdMob Banner Unit ID sahih nahi (example: ca-app-pub-.../1234567890).', 'error');
                  return;
                }
                if (cleanAdMobInter && !isValidAdMobUnitId(cleanAdMobInter)) {
                  setSavingAd(false);
                  showToast('AdMob Interstitial ID sahih nahi (example: ca-app-pub-.../1234567890).', 'error');
                  return;
                }

                const payload = {
                  enabled: adDraft.enabled,
                  mode: adDraft.mode,
                  title: adDraft.title.trim().slice(0, 120),
                  subtitle: adDraft.subtitle.trim().slice(0, 180),
                  imageUrl: adDraft.imageUrl.trim().slice(0, 500),
                  linkUrl: adDraft.linkUrl.trim().slice(0, 500),
                  adsenseClient: cleanClient.slice(0, 60),
                  adsenseSlot: cleanSlot.slice(0, 40),
                  adsenseInFeedSlot: cleanInFeed.slice(0, 40),
                  adsenseAutoAds: Boolean(adDraft.adsenseAutoAds),
                  admobAppId: cleanAdMobApp.slice(0, 60),
                  admobBannerId: cleanAdMobBanner.slice(0, 60),
                  admobInterstitialId: cleanAdMobInter.slice(0, 60),
                  updatedAt: serverTimestamp(),
                };
                try {
                  await setDoc(doc(db, 'ads', 'bottomBanner'), payload);
                  setShowAdSettings(false);
                  showToast('AdSense & AdMob settings save ho gayin!', 'success');
                } catch (error) {
                  showToast('Ad settings save karne mein masla aya.', 'error');
                  try {
                    handleFirestoreError(error, OperationType.WRITE, 'ads/bottomBanner');
                  } catch {
                    // Logged
                  }
                } finally {
                  setSavingAd(false);
                }
              }}
              className="max-w-5xl mx-auto mt-3 p-3 bg-[#FFF9EC] rounded-xl border border-[#8B0000]/30 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-[#8B0000]">
                  📢 Google AdSense & AdMob Settings (Kamai ke liye)
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#2A1810] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adDraft.enabled}
                    onChange={(e) => setAdDraft((p) => ({ ...p, enabled: e.target.checked }))}
                    className="w-4 h-4 accent-[#00A651]"
                  />
                  Banner Ad ON
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setAdDraft((p) => ({ ...p, mode: 'promo' }))}
                  className={`min-h-[38px] px-3 text-xs font-bold rounded-lg border ${
                    adDraft.mode === 'promo'
                      ? 'bg-[#8B0000] text-[#FFD700] border-[#8B0000]'
                      : 'bg-white text-[#2A1810] border-[#8B0000]/30'
                  }`}
                >
                  WhatsApp Ad Promo
                </button>
                <button
                  type="button"
                  onClick={() => setAdDraft((p) => ({ ...p, mode: 'sponsor' }))}
                  className={`min-h-[38px] px-3 text-xs font-bold rounded-lg border ${
                    adDraft.mode === 'sponsor'
                      ? 'bg-[#8B0000] text-[#FFD700] border-[#8B0000]'
                      : 'bg-white text-[#2A1810] border-[#8B0000]/30'
                  }`}
                >
                  Paid Sponsor Banner
                </button>
                <button
                  type="button"
                  onClick={() => setAdDraft((p) => ({ ...p, mode: 'adsense' }))}
                  className={`min-h-[38px] px-3 text-xs font-bold rounded-lg border ${
                    adDraft.mode === 'adsense'
                      ? 'bg-[#8B0000] text-[#FFD700] border-[#8B0000]'
                      : 'bg-white text-[#2A1810] border-[#8B0000]/30'
                  }`}
                >
                  Google AdSense
                </button>
              </div>

              {adDraft.mode === 'adsense' ? (
                <div className="space-y-3 bg-white/80 p-3 rounded-lg border border-[#8B0000]/15">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-[#8B0000] uppercase">
                      Website Ads — Google AdSense
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2A1810] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adDraft.adsenseAutoAds}
                        onChange={(e) => setAdDraft((p) => ({ ...p, adsenseAutoAds: e.target.checked }))}
                        className="w-3.5 h-3.5 accent-[#00A651]"
                      />
                      Auto Ads ON
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                        AdSense Client ID
                      </label>
                      <input
                        type="text"
                        value={adDraft.adsenseClient}
                        onChange={(e) => setAdDraft((p) => ({ ...p, adsenseClient: e.target.value }))}
                        placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                        className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                        Bottom Banner Slot ID
                      </label>
                      <input
                        type="text"
                        value={adDraft.adsenseSlot}
                        onChange={(e) => setAdDraft((p) => ({ ...p, adsenseSlot: e.target.value }))}
                        placeholder="1234567890"
                        className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                        In-Feed Slot ID (Optional)
                      </label>
                      <input
                        type="text"
                        value={adDraft.adsenseInFeedSlot}
                        onChange={(e) => setAdDraft((p) => ({ ...p, adsenseInFeedSlot: e.target.value }))}
                        placeholder="0987654321"
                        className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#8B0000] mb-1">
                      Ad Title
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={adDraft.title}
                      onChange={(e) => setAdDraft((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Yahan Apna Business Ad Lagwayein"
                      className="w-full min-h-[40px] px-3 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#8B0000] mb-1">
                      Ad Subtitle
                    </label>
                    <input
                      type="text"
                      maxLength={180}
                      value={adDraft.subtitle}
                      onChange={(e) => setAdDraft((p) => ({ ...p, subtitle: e.target.value }))}
                      placeholder="Book karne ke liye WhatsApp karein"
                      className="w-full min-h-[40px] px-3 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                  {adDraft.mode === 'sponsor' && (
                    <div>
                      <label className="block text-xs font-bold text-[#8B0000] mb-1">
                        Banner Image URL (https://...)
                      </label>
                      <input
                        type="url"
                        maxLength={500}
                        value={adDraft.imageUrl}
                        onChange={(e) => setAdDraft((p) => ({ ...p, imageUrl: e.target.value }))}
                        placeholder="https://example.com/banner.jpg"
                        className="w-full min-h-[40px] px-3 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                      />
                    </div>
                  )}
                  <div className={adDraft.mode === 'sponsor' ? '' : 'sm:col-span-2'}>
                    <label className="block text-xs font-bold text-[#8B0000] mb-1">
                      Click Link (WhatsApp / Website / tel:)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={adDraft.linkUrl}
                      onChange={(e) => setAdDraft((p) => ({ ...p, linkUrl: e.target.value }))}
                      placeholder="https://wa.me/923497455540"
                      className="w-full min-h-[40px] px-3 text-sm bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* AdMob Unit IDs for Android APK Builds + auto ads.txt / app-ads.txt verification */}
              <div className="space-y-2 bg-white/80 p-3 rounded-lg border border-[#8B0000]/15">
                <span className="block text-[11px] font-black text-[#8B0000] uppercase">
                  Android APK Ads — Google AdMob (Optional)
                </span>
                <p className="text-[11px] text-[#6B4E3D]">
                  AdSense website par chalta hai; AdMob native Android APK ke liye hai. IDs save karte hi <code className="font-bold">/ads.txt</code> aur <code className="font-bold">/app-ads.txt</code> khud update ho jate hain.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                      AdMob App ID
                    </label>
                    <input
                      type="text"
                      value={adDraft.admobAppId}
                      onChange={(e) => setAdDraft((p) => ({ ...p, admobAppId: e.target.value }))}
                      placeholder="ca-app-pub-XXXX~XXXX"
                      className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                      AdMob Banner Unit ID
                    </label>
                    <input
                      type="text"
                      value={adDraft.admobBannerId}
                      onChange={(e) => setAdDraft((p) => ({ ...p, admobBannerId: e.target.value }))}
                      placeholder="ca-app-pub-XXXX/XXXX"
                      className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#8B0000] mb-1">
                      AdMob Interstitial ID
                    </label>
                    <input
                      type="text"
                      value={adDraft.admobInterstitialId}
                      onChange={(e) => setAdDraft((p) => ({ ...p, admobInterstitialId: e.target.value }))}
                      placeholder="ca-app-pub-XXXX/XXXX"
                      className="w-full min-h-[38px] px-2.5 text-xs bg-white border border-[#8B0000]/30 rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold">
                  <a
                    href="/ads.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#00A651] underline"
                  >
                    Open /ads.txt
                  </a>
                  <a
                    href="/app-ads.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#00A651] underline"
                  >
                    Open /app-ads.txt
                  </a>
                  <a
                    href="/api/ad-config"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8B0000] underline"
                  >
                    APK Config JSON
                  </a>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAd}
                  className="px-4 py-2 text-xs font-bold bg-[#00A651] text-white rounded-lg disabled:opacity-50"
                >
                  {savingAd ? 'Saving...' : 'Save Ad Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Clean Single-Zone Top Bar */}
      <nav
        aria-label="Primary"
        className="w-full bg-white/95 border-b border-[#8B0000]/12 px-3 sm:px-5 py-2.5"
      >
        <div className="max-w-6xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
            <button
              type="button"
              onClick={goBackHome}
              className="text-left min-w-0 flex items-center gap-1.5 sm:gap-2 group focus:outline-none shrink-0"
            >
              <img
                src="/pwa-192x192.png?v=5"
                alt=""
                className="w-8 h-8 rounded-lg shrink-0 shadow-xs"
              />
              <span className="font-display text-sm sm:text-lg font-bold text-[#7C0A0A] group-hover:text-[#5C0000] whitespace-nowrap">
                <span className="sm:hidden">Wed Contact</span>
                <span className="hidden sm:inline">{t.appName}</span>
              </span>
            </button>

            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                playSound('download');
                void recordUniqueDownload('file');
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 min-h-[42px] px-3 sm:px-5 py-2 bg-[#FFD700] hover:bg-[#F0C800] border border-[#D49B00] text-[#4D0404] text-xs sm:text-sm font-black rounded-xl shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
            >
              📥 Download App
            </a>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto">
            <select
              aria-label="Language"
              value={language}
              onChange={(e) => {
                playSound('select');
                setLanguage(e.target.value as LanguageCode);
              }}
              className="min-h-[38px] sm:min-h-[40px] px-1.5 sm:px-2 py-1 bg-[#FFFAF2] border border-[#8B0000]/20 text-[#5C0000] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#8B0000] max-w-[98px] sm:max-w-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.nativeLabel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute tap sounds' : 'Enable tap sounds'}
              title={soundOn ? 'Sound ON' : 'Sound OFF'}
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-[#8B0000]/20 bg-[#FFFAF2] hover:bg-[#FFD700]/25 text-[#7C0A0A] transition-colors shrink-0"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('share');
                setShowShareModal(true);
              }}
              className="inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-[42px] px-3.5 sm:px-5 py-2 bg-[#00A651] hover:bg-[#008C44] text-white text-sm font-black rounded-xl shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              📤 Share
            </button>

            {!authReady ? (
              <span className="text-xs font-semibold text-[#6B4E3D] px-2">...</span>
            ) : user ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={authBusy}
                className="shrink-0 min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 bg-white hover:bg-red-50 border border-[#8B0000]/20 text-[#7C0A0A] text-xs font-semibold rounded-lg whitespace-nowrap disabled:opacity-60"
              >
                {t.logout}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={authBusy}
                className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 bg-[#7C0A0A] hover:bg-[#5C0000] text-[#FFD700] text-xs sm:text-sm font-bold rounded-lg shadow-xs active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-60"
              >
                {authBusy ? '...' : t.loginGoogle}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Clear, Friendly Hero Box (Home only so sub-pages open right in view) */}
      {viewMode === 'home' && (
      <header className="w-full px-3 sm:px-5 pt-4 pb-2 max-w-6xl mx-auto">
        <div className="w-full max-w-full hero-gradient border border-[#FFD700]/50 rounded-2xl shadow-md overflow-hidden">
          <div className="px-4 sm:px-8 py-6 sm:py-9 text-center">
            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#FFD700] gold-title-shadow leading-tight text-balance">
              {t.appName}
            </h1>
            {(() => {
              const heroSub = getHeroSubtitleForCountry(activeProfileCountry, language);
              return (
                <p
                  dir={heroSub.dir}
                  className="mt-2.5 text-sm sm:text-base text-[#FFF9EC]/95 font-medium max-w-2xl mx-auto leading-relaxed"
                >
                  {heroSub.text}
                </p>
              );
            })()}

            {/* Primary Clear Action */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openAndScrollToAddForm}
                className="min-h-[44px] px-5 py-2.5 bg-[#00A651] hover:bg-[#008C44] text-white text-sm font-extrabold rounded-xl shadow-xs active:scale-[0.98] transition-all whitespace-nowrap"
              >
                + Add Your Business Free
              </button>
            </div>
          </div>

          {/* Quiet Inline Stats Bar: Owner-only top row (Real Downloads · Live Viewers); Public bottom row (App Downloads · Total Visitors) */}
          <div className="bg-[#3D0000]/75 border-t border-[#FFD700]/25 px-4 py-2 flex flex-col items-center justify-center gap-y-1.5 text-xs font-semibold text-[#FFF9EC]/90">
            {isAdmin && (
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={() => void openOwnerDownloadsModal()}
                  className="tabular-nums underline decoration-[#FFD700]/45 underline-offset-2 hover:text-[#FFD700] transition-colors whitespace-nowrap"
                  title="View who downloaded the app (only visible to you)"
                >
                  {t.realDownloads}: <strong className="text-[#FFD700]">{totalDownloads.toLocaleString()}</strong>
                </button>
                <span aria-hidden="true" className="text-[#FFD700]/40">·</span>
                <button
                  type="button"
                  onClick={() => {
                    playSound('modal');
                    setShowUsersModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#FFD700] transition-colors tabular-nums whitespace-nowrap"
                  title="Only visible to you"
                >
                  <span className="w-2 h-2 rounded-full bg-[#00E676] animate-pulse" aria-hidden="true" />
                  <span>
                    {t.liveViewers}: <strong className="text-[#FFD700]">{liveViewersCount}</strong>
                  </span>
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="tabular-nums select-none pointer-events-none cursor-default whitespace-nowrap">
                App Downloads:{' '}
                <strong className="text-[#FFD700]">
                  {(apkDownloads ?? totalDownloads).toLocaleString()}
                </strong>
              </span>
              {totalVisits !== null && (
                <>
                  <span aria-hidden="true" className="text-[#FFD700]/40">·</span>
                  <span className="tabular-nums select-none pointer-events-none cursor-default whitespace-nowrap">
                    Total Visitors: <strong className="text-[#FFD700]">{totalVisits.toLocaleString()}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Moving Yellow Marquee Bar */}
          <div className="w-full max-w-full bg-[#FFD700] text-[#4D0404] py-2 overflow-hidden marquee-wrap">
            <div className="marquee-track text-xs sm:text-sm font-bold">
              {[...marqueeItems, ...marqueeItems].map((item, idx) => (
                <span key={idx} className="inline-flex items-center px-4 whitespace-nowrap">
                  {item}
                  <span className="ml-4 text-[#7C0A0A]/60" aria-hidden="true">
                    ·
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>
      )}

      {/* Sticky Search, Country & City Filter Bar */}
      {viewMode !== 'add' && (
      <div className="sticky top-0 z-30 w-full bg-[#FFFAF2]/95 backdrop-blur-md border-b border-[#8B0000]/12 px-3 sm:px-5 py-2.5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-12 gap-2 min-w-0">
          <div className="sm:col-span-5 relative min-w-0">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label="Global search"
              className="w-full min-h-[44px] pl-9 pr-8 py-2 bg-white border border-[#8B0000]/30 rounded-lg text-sm text-[#2A1810] placeholder:text-[#7A5E50] focus:outline-none focus:border-[#8B0000] focus-visible:ring-2 focus-visible:ring-[#FFD700]"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm pointer-events-none" aria-hidden="true">
              🔍
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold text-[#8B0000] hover:bg-[#8B0000]/10"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:col-span-7 gap-2 min-w-0">
            <CountrySearchSelect
              countries={COUNTRIES.filter((c) => c.code !== 'OTHER')}
              value={selectedCountry}
              onChange={handleManualCountryChange}
              allowAll
              allLabel={t.allCountries}
              searchPlaceholder="Search country or code"
            />
            <CitySearchSelect
              value={selectedCity}
              onChange={(city) => {
                playSound('select');
                setSelectedCity(city);
              }}
              countryCode={selectedCountry || undefined}
              cities={selectedCountry ? undefined : PAKISTAN_CITIES}
              flag={selectedCountry ? getCountryByNameOrCode(selectedCountry).flag : '🌍'}
              allowAll
              allLabel={t.allCities}
              placeholder={t.cityPlaceholder}
              searchPlaceholder={t.cityPlaceholder}
            />
          </div>
        </div>
      </div>
      )}

      {/* Main Content */}
      <main ref={mainContentRef} className="w-full max-w-6xl mx-auto px-3 sm:px-5 py-5 space-y-6">
        {/* Back Header for Category, All Names, or Add Number Page */}
        {(viewMode === 'category' || viewMode === 'all-names' || viewMode === 'add') && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#8B0000]/15 rounded-2xl shadow-sm px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={goBackHome}
                className="min-h-[42px] px-4 py-2 bg-[#7C0A0A] text-[#FFD700] font-bold text-sm rounded-xl hover:bg-[#5C0000] whitespace-nowrap shrink-0"
              >
                ← Back
              </button>
              {viewMode === 'category' && (
                <CategoryVisual
                  categoryId={
                    CATEGORIES.find((c) => c.name === activeCategory)?.id || 'shadi-hall'
                  }
                  name={activeCategory}
                  size="sm"
                />
              )}
              <div className="min-w-0">
                <h2 className="text-base sm:text-xl font-bold text-[#7C0A0A] truncate">
                  {viewMode === 'category'
                    ? getCatLabel(
                        CATEGORIES.find((c) => c.name === activeCategory)?.id || activeCategory,
                        activeCategory
                      )
                    : viewMode === 'add'
                      ? `➕ ${t.addBusinessTitle}`
                      : t.allNumbersTitle}
                </h2>
                <p className="text-xs text-[#6B4E3D] tabular-nums">
                  {viewMode === 'add'
                    ? t.addBusinessSubtitle
                    : viewMode === 'all-names'
                      ? `${allNamesCountry ? `${getCountryByNameOrCode(allNamesCountry).flag} ${getCountryByNameOrCode(allNamesCountry).name}` : 'Worldwide (All Countries)'} · ${allNamesFilteredListings.length} contacts`
                      : `${selectedCity ? `${selectedCity} · ` : ''}${selectedCountry ? `${getCountryByNameOrCode(selectedCountry).flag} ${getCountryByNameOrCode(selectedCountry).name} · ` : `${t.allCountries} · `}${filteredListings.length} results`}
                </p>
              </div>
            </div>
            {viewMode === 'add' ? (
              <span className="text-xs font-extrabold text-white bg-[#00A651] px-2.5 py-1 rounded-md shrink-0">
                100% FREE
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openAndScrollToAddForm(viewMode === 'category' ? activeCategory : undefined)
                  }
                  className="inline-flex items-center min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-white bg-[#00A651] hover:bg-[#008C44] rounded-lg shadow-xs active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  + Add Your Business Free
                </button>
                {isAdmin && (
                  <a
                    href={ownerGoogleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSound('location')}
                    className="inline-flex items-center min-h-[38px] px-3 py-1.5 text-xs font-bold text-white bg-[#1A73E8] hover:bg-[#1558B0] rounded-lg transition-colors whitespace-nowrap"
                    title="Only visible to you"
                  >
                    🗺️ Search on Google Maps
                  </a>
                )}
                {(searchQuery || selectedCountry || selectedCity) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleManualCountryChange('');
                    }}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-bold text-[#7C0A0A] bg-[#FFD700]/30 hover:bg-[#FFD700]/50 rounded-lg transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Home View: 3-Step Guide + Action Cards + Country-Matched Categories */}
        {viewMode === 'home' && (
          <>
            {/* Simple 3-Step Guide so every visitor instantly understands the app */}
            <section
              aria-label="How it works"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-[#8B0000]/12 rounded-2xl p-4 sm:p-5 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-[#7C0A0A] text-[#FFD700] text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                  1
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#2A1810]">Pick your country &amp; city</p>
                  <p className="text-xs text-[#6B4E3D] mt-0.5">Works in 250 countries and 134,500+ cities.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-[#7C0A0A] text-[#FFD700] text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                  2
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#2A1810]">Choose a wedding service</p>
                  <p className="text-xs text-[#6B4E3D] mt-0.5">Categories adapt automatically to your country.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-[#00A651] text-white text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                  3
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#2A1810]">Call or WhatsApp directly</p>
                  <p className="text-xs text-[#6B4E3D] mt-0.5">Direct contact with providers — 100% free.</p>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={openAllNamesPage}
                className="w-full text-left bg-white border border-[#8B0000]/15 rounded-2xl shadow-sm p-4 sm:p-5 flex items-center justify-between gap-3 hover:shadow-md hover:border-[#8B0000]/30 transition-all active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#6B4E3D]">
                    {t.allNumbersTitle}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#2A1810] tabular-nums leading-tight mt-0.5">
                    {allListings.length}
                  </p>
                  <p className="text-xs text-[#7C0A0A] font-semibold mt-1">
                    {t.allNumbersSubtitle} →
                  </p>
                </div>
                <span className="w-11 h-11 rounded-xl bg-[#FFD700]/25 text-[#7C0A0A] flex items-center justify-center text-xl shrink-0" aria-hidden="true">
                  📋
                </span>
              </button>

              <button
                type="button"
                onClick={openAndScrollToAddForm}
                className="w-full text-left bg-[#00A651] text-white rounded-2xl shadow-sm p-4 sm:p-5 flex items-center justify-between gap-3 hover:bg-[#008C44] transition-colors active:scale-[0.99] min-w-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white/85">
                    List your wedding business
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold leading-tight mt-0.5">
                    {t.addBusinessTitle}
                  </p>
                  <p className="text-xs text-[#FFD700] font-semibold mt-1">
                    {user ? 'Open free form →' : `${t.loginGoogle} to add free →`}
                  </p>
                </div>
                <span className="w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center text-xl font-bold shrink-0" aria-hidden="true">
                  +
                </span>
              </button>
            </div>

            {/* Clean Categories Grid */}
            <section id="categories-section" aria-label="Categories" className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-2 mb-3.5">
                <div className="min-w-0">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#7C0A0A]">
                    {t.categoriesHeading}
                  </h2>
                  {activeProfileCountry && (
                    <p className="text-xs font-medium text-[#6B4E3D] mt-0.5 truncate">
                      {getCountryByNameOrCode(activeProfileCountry).flag}{' '}
                      {selectedCity
                        ? `${selectedCity}, ${getCountryByNameOrCode(activeProfileCountry).name}`
                        : getCountryByNameOrCode(activeProfileCountry).name}
                      {!isCountryManual && detectedCountry === activeProfileCountry
                        ? ' · Auto-detected'
                        : ''}{' '}
                      · {activeProfile.regionLabel}
                    </p>
                  )}
                </div>
                {hasMoreCategories && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap');
                      setShowAllCategories((prev) => !prev);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 bg-white border border-[#8B0000]/20 hover:border-[#8B0000]/50 text-[#7C0A0A] text-xs font-bold rounded-xl shadow-xs shrink-0 transition-colors"
                  >
                    {showAllCategories
                      ? `Local Only (${primaryCategoryCount})`
                      : `Show All (${CATEGORIES.length})`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 w-full">
                {visibleCategories.map((cat) => {
                  const count = categoryCounts[cat.name] || 0;
                  const localizedCat = getCatLabel(cat.id, cat.shortName);
                  const localizedSub = getRegionalCategorySubtitle(cat, activeProfileCountry);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => openCategoryPage(cat.name)}
                      className="group w-full min-w-0 overflow-hidden bg-white rounded-2xl shadow-xs border border-[#8B0000]/12 px-2.5 py-3.5 sm:p-4 flex flex-col items-center text-center hover:shadow-md hover:border-[#8B0000]/30 hover:-translate-y-0.5 active:scale-[0.98] transition-all min-h-[132px] sm:min-h-[158px]"
                    >
                      <CategoryVisual categoryId={cat.id} name={localizedCat} size="md" />
                      <span className="mt-2.5 w-full text-xs sm:text-sm font-bold text-[#7C0A0A] group-hover:text-[#4D0404] leading-snug line-clamp-2 break-words">
                        {localizedCat}
                      </span>
                      <span className="hidden sm:block text-[11px] font-medium text-[#7A5E50] leading-tight mt-0.5">
                        {localizedSub}
                      </span>
                      <span className="mt-auto pt-2 text-[11px] font-semibold text-[#00A651] tabular-nums">
                        {count} {count === 1 ? 'contact' : 'contacts'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* Sheet Error Notice */}
        {sheetError && (
          <div className="bg-red-50 border-l-4 border-[#8B0000] rounded-xl p-3 text-xs sm:text-sm text-[#8B0000] font-semibold">
            ⚠️ {sheetError}
          </div>
        )}

        {/* Show All Names View (Worldwide by default + in-page Country filter with live counts) */}
        {viewMode === 'all-names' && (
          <section className="space-y-3">
            <div className="bg-white border border-[#8B0000]/15 rounded-2xl shadow-sm p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="all-names-country-select" className="sr-only">
                  Filter contacts by country
                </label>
                <select
                  id="all-names-country-select"
                  value={allNamesCountry}
                  onChange={(e) => setAllNamesCountry(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-[#FFF9EC] border border-[#8B0000]/30 rounded-xl text-sm font-bold text-[#2A1810] focus:outline-none focus:border-[#8B0000]"
                >
                  <option value="">🌍 All Countries ({allListings.length})</option>
                  {[...COUNTRIES]
                    .sort((a, b) => {
                      const diff = (allNamesCountryCounts.get(b.code) || 0) - (allNamesCountryCounts.get(a.code) || 0);
                      return diff !== 0 ? diff : a.name.localeCompare(b.name);
                    })
                    .map((c) => {
                      const cnt = allNamesCountryCounts.get(c.code) || 0;
                      return (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.name} ({cnt})
                        </option>
                      );
                    })}
                </select>
              </div>
              {allNamesCountry && (
                <button
                  type="button"
                  onClick={() => setAllNamesCountry('')}
                  className="min-h-[42px] px-3.5 py-2 bg-[#FFD700]/40 hover:bg-[#FFD700]/60 text-[#5C0000] text-xs font-extrabold rounded-xl whitespace-nowrap"
                >
                  Show All ({allListings.length})
                </button>
              )}
            </div>

            {allNamesFilteredListings.length === 0 ? (
              <div className="bg-white border-l-4 border-[#8B0000] rounded-xl shadow-md p-6 text-center">
                <div className="text-3xl mb-2">🔍</div>
                <p className="font-extrabold text-[#8B0000] text-base">
                  No contacts found
                  {allNamesCountry ? ` in ${getCountryByNameOrCode(allNamesCountry).name}` : ''}
                </p>
                <p className="text-xs sm:text-sm text-[#6B4E3D] mt-1">
                  Select another country or tap &ldquo;Show All&rdquo; to view all worldwide contacts.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                  {allNamesCountry && (
                    <button
                      type="button"
                      onClick={() => setAllNamesCountry('')}
                      className="min-h-[40px] px-4 py-2 bg-[#FFD700] text-[#5C0000] text-xs font-extrabold rounded-lg"
                    >
                      🌍 Show All ({allListings.length})
                    </button>
                  )}
                  {isAdmin && (
                    <a
                      href={ownerGoogleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playSound('location')}
                      className="inline-flex items-center min-h-[40px] px-4 py-2 bg-[#1A73E8] hover:bg-[#1558B0] text-white text-xs font-bold rounded-lg"
                      title="Only visible to you"
                    >
                      🗺️ Search on Google Maps
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border-l-4 border-[#8B0000] rounded-xl shadow-md divide-y divide-[#8B0000]/10 overflow-hidden">
                {allNamesFilteredListings.map((item, idx) => {
                  const rowCountryMeta = getCountryByNameOrCode(item.country);
                  return (
                  <div
                    key={item.id}
                    className="p-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 hover:bg-[#FFF9EC]/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#8B0000] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="font-extrabold text-sm sm:text-base text-[#2A1810]">
                          {item.shopName}
                        </span>
                        {item.id === topVipId && (
                          <span className="text-[10px] font-black text-[#4D0404] bg-[#FFD700] px-1.5 py-0.5 rounded whitespace-nowrap">
                            👑 VIP TOP
                          </span>
                        )}
                        {user && item.ownerId === user.uid && getVipCooldownRemainingMs(item, nowTick) > 0 && (
                          <span className="text-[10px] font-bold text-[#8B0000] bg-[#FFD700]/30 border border-[#D49B00]/40 px-1.5 py-0.5 rounded whitespace-nowrap tabular-nums">
                            ⏳ {formatVipCooldown(getVipCooldownRemainingMs(item, nowTick))}
                          </span>
                        )}
                        {item.verified && (
                          <span className="text-[10px] font-bold text-[#00A651] bg-[#00A651]/10 px-1.5 py-0.5 rounded">
                            ✓ Verified
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#6B4E3D] mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                        <span>{getCategoryEmoji(item.category)} {item.category} · {rowCountryMeta.flag} {item.city}, {rowCountryMeta.name} · 👤 {item.name}</span>
                        {item.ownerId && (
                          <span
                            className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${
                              isOwnerOnline(item.ownerId)
                                ? 'bg-[#00C853] ring-2 ring-[#00C853]/30 animate-pulse'
                                : 'bg-red-500 ring-2 ring-red-500/25'
                            }`}
                            title={isOwnerOnline(item.ownerId) ? 'Online — App dekh rahe hain' : 'Offline'}
                            aria-label={isOwnerOnline(item.ownerId) ? 'Online' : 'Offline'}
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={toGlobalTelHref(item.number, getCountryByNameOrCode(item.country).code)}
                        className="px-3 py-1.5 min-h-[38px] inline-flex items-center justify-center bg-[#8B0000] text-[#FFD700] text-xs font-bold rounded-lg"
                      >
                        📞 {t.callBtn}
                      </a>
                      <a
                        href={`https://wa.me/${toGlobalWhatsAppNumber(item.number, getCountryByNameOrCode(item.country).code)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 min-h-[38px] inline-flex items-center justify-center bg-[#00A651] text-white text-xs font-bold rounded-lg"
                      >
                        {t.whatsappBtn}
                      </a>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Listings Cards Section */}
        {viewMode !== 'all-names' && viewMode !== 'add' && (
          <section aria-label="Listings" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black text-[#8B0000]">
                {viewMode === 'category'
                  ? `${activeCategory} Listings`
                  : searchQuery || selectedCity
                    ? 'Search Results'
                    : 'Tamam Numbers & Listings'}
              </h2>
              <span className="text-xs font-bold text-[#6B4E3D] tabular-nums">
                {loadingListings || loadingSheet
                  ? 'Loading...'
                  : `${filteredListings.length} listings`}
              </span>
            </div>

            {loadingListings && filteredListings.length === 0 ? (
              <div className="bg-white border-l-4 border-[#8B0000] rounded-xl shadow-md p-6 text-center text-sm font-bold text-[#6B4E3D]">
                Loading listings...
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white border-l-4 border-[#8B0000] rounded-xl shadow-md p-6 text-center space-y-3">
                <div className="text-4xl">{searchQuery || selectedCity || selectedCountry ? '🔍' : '📋'}</div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#8B0000]">
                  {searchQuery || selectedCity || selectedCountry
                    ? t.noListings
                    : 'No businesses added yet'}
                </h3>
                <p className="text-xs sm:text-sm text-[#6B4E3D] max-w-md mx-auto">
                  {searchQuery || selectedCity || selectedCountry
                    ? 'Try another country, city, or search keyword — or add your business for FREE.'
                    : t.loginRequiredAdd}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {(searchQuery || selectedCity || selectedCountry) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCity('');
                        setSelectedCountry('');
                      }}
                      className="min-h-[42px] px-4 py-2 bg-[#FFD700] text-[#5C0000] text-sm font-bold rounded-lg"
                    >
                      Clear Filter
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAndScrollToAddForm}
                    className="min-h-[42px] px-4 py-2 bg-[#00A651] text-white text-sm font-bold rounded-lg"
                  >
                    ➕ Apna Business FREE Add Karein
                  </button>
                  {isAdmin && (
                    <a
                      href={ownerGoogleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playSound('location')}
                      className="inline-flex items-center min-h-[42px] px-4 py-2 bg-[#1A73E8] hover:bg-[#1558B0] text-white text-sm font-bold rounded-lg"
                      title="Only visible to you"
                    >
                      🗺️ Search on Google Maps
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredListings.map((item) => {
                  const canEdit = canManageListing(item);
                  const isMine = Boolean(user && item.ownerId && item.ownerId === user.uid);
                  return (
                    <article
                      key={item.id}
                      id={`listing-card-${item.id}`}
                      className={`w-full min-w-0 overflow-hidden bg-white border-l-4 border-[#8B0000] rounded-xl shadow-md p-3.5 sm:p-4 flex flex-col gap-2.5 transition-all duration-500 ${
                        highlightedListingId === item.id
                          ? 'ring-4 ring-[#FFD700] shadow-xl bg-[#FFFDF2]'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-[#8B0000] truncate">
                            {getCategoryEmoji(item.category)} {item.category}
                            {isAdmin && (
                              <span className="ml-2 text-[#6B4E3D] tabular-nums">
                                Rank #{item.rank}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base sm:text-lg font-black text-[#2A1810] leading-snug mt-0.5 break-words">
                            {item.shopName}
                          </h3>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {item.id === topVipId && (
                            <span className="text-[11px] font-black text-[#4D0404] bg-[#FFD700] px-2 py-0.5 rounded-md whitespace-nowrap">
                              👑 VIP TOP
                            </span>
                          )}
                          {item.verified && (
                            <span className="text-[11px] font-bold text-[#00A651] bg-[#00A651]/10 px-2 py-0.5 rounded-md whitespace-nowrap">
                              ✓ Verified
                            </span>
                          )}
                          {isMine && !isAdmin && (
                            <span className="text-[10px] font-bold text-[#8B0000] bg-[#FFD700]/40 px-1.5 py-0.5 rounded whitespace-nowrap">
                              Aapki Listing
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-xs sm:text-sm text-[#3F2A1D] space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[#8B0000]">Naam:</span>
                          <span>{item.name}</span>
                          {item.ownerId && (
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                                isOwnerOnline(item.ownerId)
                                  ? 'bg-[#00C853]/15 text-[#007037]'
                                  : 'bg-red-500/10 text-red-700'
                              }`}
                              title={isOwnerOnline(item.ownerId) ? 'Online — App dekh rahe hain' : 'Offline'}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isOwnerOnline(item.ownerId) ? 'bg-[#00C853] animate-pulse' : 'bg-red-500'
                                }`}
                              />
                              {isOwnerOnline(item.ownerId) ? 'Online' : 'Offline'}
                            </span>
                          )}
                        </div>
                        <div className="tabular-nums">
                          <span className="font-bold text-[#8B0000]">Contact:</span>{' '}
                          <span className="font-bold">
                            {formatGlobalNumber(item.number, getCountryByNameOrCode(item.country).code)}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-[#8B0000]">{t.cityLabel}:</span>{' '}
                          {getCountryByNameOrCode(item.country).flag} {item.city},{' '}
                          {getCountryByNameOrCode(item.country).name}
                        </div>
                        {item.address && (
                          <div>
                            <span className="font-bold text-[#8B0000]">Address:</span> {item.address}
                          </div>
                        )}
                        {item.description && (
                          <p className="text-xs text-[#5C3A21] pt-0.5 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Call & WhatsApp Buttons for Customers */}
                      <div className="grid grid-cols-2 gap-2 pt-1 mt-auto">
                        <a
                          href={toGlobalTelHref(item.number, getCountryByNameOrCode(item.country).code)}
                          onClick={() => playSound('call')}
                          className="min-h-[44px] flex items-center justify-center gap-1.5 bg-[#8B0000] hover:bg-[#6E0000] text-[#FFD700] font-extrabold text-sm rounded-lg shadow-xs active:scale-[0.98] transition-all"
                        >
                          📞 {t.callBtn}
                        </a>
                        <a
                          href={`https://wa.me/${toGlobalWhatsAppNumber(
                            item.number,
                            getCountryByNameOrCode(item.country).code
                          )}?text=${encodeURIComponent(
                            `Hello ${item.shopName}, I found your contact on Wed Contact.`
                          )}`}
                          onClick={() => playSound('whatsapp')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] flex items-center justify-center gap-1.5 bg-[#00A651] hover:bg-[#008C44] text-white font-extrabold text-sm rounded-lg shadow-xs active:scale-[0.98] transition-all"
                        >
                          💬 {t.whatsappBtn}
                        </a>
                      </div>

                      {/* Secondary Actions: Comments & Optional Google Maps Location */}
                      <div
                        className={`grid gap-2 ${
                          sanitizeMapUrl(item.locationUrl || '') ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playSound('modal');
                            setCommentTarget(item);
                          }}
                          className="min-h-[38px] px-3 flex items-center justify-center gap-1.5 bg-[#FFF9EC] hover:bg-[#FFD700]/30 border border-[#8B0000]/25 text-[#8B0000] font-bold text-xs rounded-lg transition-colors"
                        >
                          💬 {t.commentsBtn}
                        </button>
                        {sanitizeMapUrl(item.locationUrl || '') && (
                          <a
                            href={sanitizeMapUrl(item.locationUrl || '')}
                            onClick={() => playSound('location')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3 flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-300 text-blue-800 font-bold text-xs rounded-lg transition-colors"
                          >
                            📍 Google Location
                          </a>
                        )}
                      </div>

                      {/* Edit / Delete / Top Placement Contact / Admin Order Buttons */}
                      {canEdit && (
                        <div className="space-y-2 pt-2 border-t border-[#8B0000]/15">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="min-h-[36px] px-3 py-1 bg-[#FFD700]/40 hover:bg-[#FFD700]/70 text-[#5C0000] text-xs font-bold rounded-lg"
                              >
                                ✏️ Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playSound('delete');
                                  setDeleteTarget(item);
                                }}
                                className="min-h-[36px] px-3 py-1 bg-red-100 hover:bg-red-200 text-[#8B0000] text-xs font-bold rounded-lg"
                              >
                                🗑️ Delete
                              </button>
                            </div>
                            {isAdmin && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleMoveRank(item, -10)}
                                  className="min-h-[34px] px-2.5 bg-[#FFF9EC] border border-[#8B0000]/30 text-[#8B0000] text-xs font-bold rounded"
                                  title="Upar layen"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleMoveRank(item, 10)}
                                  className="min-h-[34px] px-2.5 bg-[#FFF9EC] border border-[#8B0000]/30 text-[#8B0000] text-xs font-bold rounded"
                                  title="Neechay layen"
                                >
                                  ↓
                                </button>
                              </div>
                            )}
                          </div>
                          {isMine && (() => {
                            const cooldownMs = getVipCooldownRemainingMs(item, nowTick);
                            const isTopNow = item.id === topVipId;
                            const itemCountryObj = getCountryByNameOrCode(item.country);
                            if (cooldownMs > 0) {
                              return (
                                <div className="bg-[#FFD700]/20 border border-[#D49B00]/50 rounded-lg px-2.5 py-2 text-[11px]">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-[#5C0000]">
                                      {isTopNow
                                        ? '👑 Aapka number abhi VIP TOP par hai!'
                                        : '⏳ Free share se dobara TOP ke liye waqt:'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#D49B00]/60 text-[#8B0000] font-black tabular-nums">
                                      ⏳ {formatVipCooldown(cooldownMs)}
                                    </span>
                                  </div>
                                </div>
                              );
                            }
                            return (
                              <div className="bg-[#FFD700]/20 border border-[#D49B00]/50 rounded-lg px-2.5 py-2 text-[11px]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-[#5C0000]">
                                    {isTopNow
                                      ? '👑 Abhi VIP TOP par hai'
                                      : '🚀 Dobara VIP TOP par lane ke liye share karein'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playSound('modal');
                                      setCongratsInfo({
                                        listingId: item.id,
                                        personName: item.name,
                                        shopName: item.shopName,
                                        category: item.category,
                                        displayNumber: formatGlobalNumber(item.number, itemCountryObj.code),
                                        city: item.city,
                                        country: itemCountryObj.name,
                                      });
                                      setCongratsShareCount(0);
                                      setVipAutoActivated(false);
                                      setShowCongratsPage(true);
                                    }}
                                    className="min-h-[32px] px-3 inline-flex items-center bg-[#00A651] hover:bg-[#008C44] text-white font-extrabold rounded-md transition-colors"
                                  >
                                    📲 Share &amp; Go TOP
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Dedicated FREE Add Business Page (Protected by Google Login — NO OTP needed!) */}
        {viewMode === 'add' && (
        <section
          ref={addFormRef}
          id="add-number-section"
          className="bg-white border-l-4 border-[#8B0000] rounded-2xl shadow-lg p-4 sm:p-6 max-w-3xl mx-auto"
        >
          {(!user ? (
            <div className="bg-[#FFF9EC] border-2 border-dashed border-[#8B0000]/40 rounded-xl p-6 text-center space-y-3">
              <div className="text-4xl">🔐</div>
              <h3 className="text-base sm:text-lg font-black text-[#8B0000]">
                Sign in with Google to add your business
              </h3>
              <p className="text-xs sm:text-sm text-[#5C3A21] max-w-md mx-auto">
                No OTP or password required! Tap once to sign in automatically with your Google account and list your service for FREE.
              </p>
              {isInAppWebView() && (
                <div className="max-w-md mx-auto bg-amber-50 border border-amber-400 rounded-lg px-3 py-2 text-xs font-bold text-amber-900">
                  Opening inside Facebook/Instagram? Tap the menu (⋮) and choose <strong>Open in Chrome</strong> for instant 1-tap Google login without typing a password.
                </div>
              )}
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={authBusy}
                className="min-h-[48px] px-6 py-3 bg-[#8B0000] hover:bg-[#6A0000] text-[#FFD700] font-black text-sm sm:text-base rounded-xl shadow-md disabled:opacity-60"
              >
                {authBusy ? 'Signing in...' : '🔐 Continue with Google'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleAddListing} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#00A651]/10 border border-[#00A651]/30 rounded-lg px-3 py-2 text-xs font-bold text-[#007037]">
                <div className="flex flex-wrap items-center gap-2">
                  <span>✓ Logged in as: {user.displayName || user.email}</span>
                  {isAdmin ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#8B0000] text-[#FFD700] text-[11px] font-black">
                      Unlimited
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black ${
                        isAtListingLimit
                          ? 'bg-[#8B0000] text-white'
                          : 'bg-white border border-[#00A651]/40 text-[#007037]'
                      }`}
                    >
                      Aap ke numbers: {myListingsCount} / {MAX_LISTINGS_PER_USER}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="text-[#8B0000] underline"
                >
                  Account Change Karein
                </button>
              </div>

              {!isAdmin && isCurrentUserBlocked && (
                <div className="bg-red-50 border-2 border-red-600 rounded-lg px-3 py-2.5 text-xs font-bold text-red-800">
                  🚫 Your account has been restricted from adding or editing listings. If you believe
                  this is a mistake, please contact support on +92 349 7455540.
                </div>
              )}

              {isAtListingLimit && !isCurrentUserBlocked && (
                <div className="bg-[#8B0000]/10 border border-[#8B0000]/40 rounded-lg px-3 py-2.5 text-xs font-bold text-[#8B0000]">
                  ⚠️ Limit poori ho gayi ({myListingsCount}/{MAX_LISTINGS_PER_USER}). Aap ek account se sirf{' '}
                  {MAX_LISTINGS_PER_USER} numbers add kar sakte hain. Naya number add karne ke liye pehlay apna koi
                  purana number delete karein.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="form-category"
                    className={`block text-xs font-extrabold mb-1 ${
                      isCategoryValid ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isCategoryValid ? '✅' : '❌'} Category Select *
                  </label>
                  <select
                    id="form-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    required
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium focus:outline-none transition-colors border-2 ${
                      isCategoryValid
                        ? 'bg-green-50/70 border-[#00A651] focus:border-[#00A651]'
                        : 'bg-red-50/70 border-red-600 focus:border-red-600'
                    }`}
                  >
                    <option value="">-- Category select karein --</option>
                    {getOrderedCategoriesForCountry(CATEGORIES, formCountry, true).map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.emoji} {getRegionalCategoryLabel(c, formCountry, language)} —{' '}
                        {getRegionalCategorySubtitle(c, formCountry)}
                      </option>
                    ))}
                  </select>
                  {!isCategoryValid && (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      Category select karein.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-name"
                    className={`block text-xs font-extrabold mb-1 ${
                      isNameValid ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isNameValid ? '✅' : '❌'} Aapka Naam (Person Name) *
                  </label>
                  <input
                    id="form-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    maxLength={100}
                    required
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm focus:outline-none transition-colors border-2 ${
                      isNameValid
                        ? 'bg-green-50/70 border-[#00A651] focus:border-[#00A651]'
                        : 'bg-red-50/70 border-red-600 focus:border-red-600'
                    }`}
                  />
                  {!isNameValid && (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      Kam az kam 2 haroof ka naam likhein.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="form-shop"
                    className={`block text-xs font-extrabold mb-1 ${
                      isShopValid ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isShopValid ? '✅' : '❌'} {getShopLabel(formCategory)} *
                  </label>
                  <input
                    id="form-shop"
                    type="text"
                    value={formShopName}
                    onChange={(e) => setFormShopName(e.target.value)}
                    maxLength={120}
                    required
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm focus:outline-none transition-colors border-2 ${
                      isShopValid
                        ? 'bg-green-50/70 border-[#00A651] focus:border-[#00A651]'
                        : 'bg-red-50/70 border-red-600 focus:border-red-600'
                    }`}
                  />
                  {!isShopValid && (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      Kam az kam 2 haroof ka naam likhein.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-number"
                    className={`block text-xs font-extrabold mb-1 ${
                      isPhoneReady ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isPhoneReady ? '✅' : '❌'} {t.phoneLabel} *
                  </label>
                  <input
                    id="form-number"
                    type="tel"
                    inputMode="tel"
                    value={formNumber}
                    onChange={(e) => setFormNumber(e.target.value.replace(/[^\d+\-\s]/g, '').slice(0, 18))}
                    maxLength={18}
                    required
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm font-bold tabular-nums focus:outline-none transition-colors border-2 ${
                      isPhoneReady
                        ? 'bg-green-50/70 border-[#00A651] focus:border-[#00A651]'
                        : 'bg-red-50/70 border-red-600 focus:border-red-600'
                    }`}
                  />
                  {isFormDuplicate ? (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      ⚠️ Yeh phone number pehlay se directory mein mojood hai.
                    </p>
                  ) : !isPhoneReady ? (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      {!formNumber
                        ? 'Phone number likhein.'
                        : formCountry === 'PK'
                          ? 'Sahih number likhein (maslan 0300-1234567 ya 7–15 digits).'
                          : 'Sahih phone number likhein (7–15 digits).'}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="form-country"
                    className={`block text-xs font-extrabold mb-1 ${
                      isCountryValid ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isCountryValid ? '✅' : '❌'} {t.countryLabel} *
                  </label>
                  <CountrySearchSelect
                    id="form-country"
                    countries={COUNTRIES}
                    value={formCountry}
                    onChange={(code) => {
                      setFormCountry(code);
                      setFormCity('');
                    }}
                    showDialCode
                    searchPlaceholder="Search country or +code"
                    buttonClassName={
                      isCountryValid
                        ? 'bg-green-50/70 border-2 border-[#00A651]'
                        : 'bg-red-50/70 border-2 border-red-600'
                    }
                  />
                  {!isCountryValid && (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      Country select karein.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="form-city"
                    className={`block text-xs font-extrabold mb-1 ${
                      isCityValid ? 'text-[#007A3D]' : 'text-red-700'
                    }`}
                  >
                    {isCityValid ? '✅' : '❌'} {t.cityLabel} *
                  </label>
                  <CitySearchSelect
                    id="form-city"
                    value={formCity}
                    onChange={setFormCity}
                    countryCode={formCountry}
                    cities={formCountry === 'PK' ? PAKISTAN_CITIES : undefined}
                    flag={formCountryMeta.flag}
                    placeholder="City select karein..."
                    searchPlaceholder="City search karein..."
                    buttonClassName={
                      isCityValid
                        ? 'bg-green-50/70 border-2 border-[#00A651]'
                        : 'bg-red-50/70 border-2 border-red-600'
                    }
                  />
                  {!isCityValid && (
                    <p className="text-[11px] font-bold text-red-700 mt-1">
                      City list se select karein.
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label htmlFor="form-address" className="text-xs font-bold text-[#8B0000]">
                      {t.addressLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => handleUseCurrentLocation('add')}
                      disabled={locatingTarget === 'add'}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-[11px] font-bold rounded-md shrink-0"
                    >
                      {locatingTarget === 'add' ? 'Locating...' : t.useCurrentLocation}
                    </button>
                  </div>
                  <input
                    id="form-address"
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    maxLength={500}
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#8B0000]/30 rounded-lg text-sm focus:outline-none focus:border-[#8B0000]"
                  />
                  {sanitizeMapUrl(formAddress) && (
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <a
                        href={sanitizeMapUrl(formAddress)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-blue-700 underline"
                      >
                        Check location on Google Maps →
                      </a>
                      <button
                        type="button"
                        onClick={() => setFormAddress('')}
                        className="text-[11px] font-bold text-[#8B0000] underline"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="form-desc" className="block text-xs font-bold text-[#8B0000] mb-1">
                  Tafseel (Description)
                </label>
                <textarea
                  id="form-desc"
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  maxLength={600}
                  className="w-full px-3 py-2 bg-white border border-[#8B0000]/30 rounded-lg text-sm focus:outline-none focus:border-[#8B0000]"
                />
              </div>

              <button
                type="submit"
                disabled={!canSubmitForm}
                className="w-full min-h-[48px] px-6 py-3 bg-[#00A651] hover:bg-[#008C44] disabled:bg-gray-300 text-white disabled:text-gray-600 font-black text-base rounded-xl shadow-md transition-all"
              >
                {submitting
                  ? 'Save ho raha hai...'
                  : !isAdmin && isCurrentUserBlocked
                    ? '🚫 Account Blocked'
                    : isAtListingLimit
                      ? `⚠️ Limit Poori (${myListingsCount}/${MAX_LISTINGS_PER_USER})`
                      : '✅ Listing FREE Submit Karein'}
              </button>
            </form>
          ))}
        </section>
        )}

        {/* Optional Responsive Google AdSense In-Feed Slot */}
        {viewMode !== 'add' && <InFeedAd config={bannerAd} />}

        {/* Bottom Green Promo Box for App Download */}
        {viewMode !== 'add' && (
        <>
        <section className="bg-[#00A651] text-white rounded-2xl shadow-lg p-5 sm:p-6 text-center space-y-3 border-2 border-[#FFD700]">
          <h2 className="text-lg sm:text-2xl font-black">
            {t.downloadPromoTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#FFF9EC] max-w-xl mx-auto">
            {t.downloadPromoDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                playSound('download');
                void recordUniqueDownload('file');
              }}
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 bg-[#FFD700] hover:bg-[#F0C600] text-[#5C0000] font-black text-sm sm:text-base rounded-xl shadow-md transition-colors"
            >
              📥 Download Android App
            </a>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="min-h-[48px] px-5 py-3 bg-[#8B0000] hover:bg-[#6E0000] text-[#FFD700] font-bold text-sm sm:text-base rounded-xl shadow-md"
            >
              {t.shareFriendsBtn}
            </button>
          </div>
        </section>

        {/* Crawlable Category Directory Links for Google Search */}
        <section
          aria-label="Global Wedding Service Categories"
          className="bg-white border border-[#8B0000]/15 rounded-2xl p-4 sm:p-5 shadow-sm"
        >
          <h2 className="text-sm sm:text-base font-extrabold text-[#8B0000] mb-1">
            {t.appName} — {t.categoriesHeading}
          </h2>
          <p className="text-xs text-[#6B4E3D] mb-3">
            Direct links to wedding venues, photographers, DJs, makeup artists, catering & more worldwide:
          </p>
          <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs font-semibold">
            {CATEGORIES.map((cat) => (
              <a
                key={cat.id}
                href={`?category=${cat.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  openCategoryPage(cat.name);
                }}
                className="text-[#8B0000] hover:text-[#00A651] underline decoration-[#8B0000]/35 underline-offset-2"
              >
                {getCatLabel(cat.id, cat.shortName)}
              </a>
            ))}
          </div>
        </section>
        </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#8B0000] text-[#FFD700] border-t-4 border-[#FFD700] mt-6 px-4 pt-6 pb-24 text-center space-y-2">
        <p className="text-sm sm:text-base font-extrabold">
          {t.footerOwner}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#FFF9EC]">
          <span>{t.helpLabel}:</span>
          <a href="tel:+923497455540" className="text-[#FFD700] underline tabular-nums">
            +92 349 7455540
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://wa.me/923497455540?text=Hello%2C%20I%20need%20help%20with%20Wedding%20Services%20World."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#7CFFB2] underline"
          >
            WhatsApp Help
          </a>
        </div>
        <nav
          aria-label="Site policies and information"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-1 text-xs font-bold text-[#FFD700]"
        >
          <a href="/about.html" onClick={() => playSound('nav')} className="underline hover:text-white">
            About Us
          </a>
          <span aria-hidden="true" className="text-[#FFF9EC]/50">·</span>
          <a href="/contact.html" onClick={() => playSound('nav')} className="underline hover:text-white">
            Contact Us
          </a>
          <span aria-hidden="true" className="text-[#FFF9EC]/50">·</span>
          <a href="/privacy.html" onClick={() => playSound('nav')} className="underline hover:text-white">
            Privacy Policy
          </a>
          <span aria-hidden="true" className="text-[#FFF9EC]/50">·</span>
          <a href="/terms.html" onClick={() => playSound('nav')} className="underline hover:text-white">
            Terms of Service
          </a>
        </nav>
        <p className="text-xs text-[#FFF9EC]/85">
          {t.footerNote}
        </p>
      </footer>

      {/* Share Popup Modal */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowShareModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white border-[3px] border-[#FFD700] rounded-2xl shadow-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#8B0000]">{t.shareModalTitle}</h3>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="w-9 h-9 rounded-full bg-[#FFF9EC] text-[#8B0000] font-bold"
                aria-label={t.close}
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#6B4E3D]">
              {t.shareModalDesc}
            </p>
            <div className="space-y-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#00A651] text-white font-bold text-sm rounded-lg"
              >
                💬 WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#1877F2] text-white font-bold text-sm rounded-lg"
              >
                📘 Facebook
              </a>
              <button
                type="button"
                onClick={() => {
                  void copyText(shareUrl, t.copiedLink);
                  setShowShareModal(false);
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#8B0000] text-[#FFD700] font-bold text-sm rounded-lg"
              >
                📋 {t.copyLink}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border-l-4 border-[#8B0000] rounded-2xl shadow-2xl p-5 space-y-4">
            <h3 className="text-lg font-black text-[#8B0000]">🗑️ Delete Listing?</h3>
            <p className="text-sm text-[#2A1810]">
              Remove <strong>{deleteTarget.shopName}</strong> (
              {formatGlobalNumber(deleteTarget.number, getCountryByNameOrCode(deleteTarget.country).code)})?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] bg-gray-100 text-[#2A1810] font-bold text-sm rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="min-h-[44px] bg-[#8B0000] text-[#FFD700] font-bold text-sm rounded-lg"
              >
                Haan, Delete Karein
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-white border-[3px] border-[#FFD700] rounded-2xl shadow-2xl p-4 sm:p-5 space-y-3 my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#8B0000]/15 pb-2">
              <h3 className="text-lg font-black text-[#8B0000]">✏️ {t.editBtn} Listing</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="w-9 h-9 rounded-full bg-[#FFF9EC] text-[#8B0000] font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 bg-white border border-[#8B0000]/30 rounded-lg text-sm"
                >
                  {getOrderedCategoriesForCountry(CATEGORIES, editCountry, true).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.emoji} {getRegionalCategoryLabel(c, editCountry, language)} —{' '}
                      {getRegionalCategorySubtitle(c, editCountry)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">
                  {t.phoneLabel} {!isAdmin && '(Fixed)'}
                </label>
                <input
                  type="tel"
                  value={editNumber}
                  onChange={(e) => setEditNumber(e.target.value.replace(/[^\d+\-\s]/g, '').slice(0, 18))}
                  disabled={!isAdmin}
                  maxLength={18}
                  className="w-full min-h-[42px] px-3 bg-white disabled:bg-gray-100 border border-[#8B0000]/30 rounded-lg text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">{t.personNameLabel}</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={100}
                  className="w-full min-h-[42px] px-3 bg-white border border-[#8B0000]/30 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">
                  {getShopLabel(editCategory)}
                </label>
                <input
                  type="text"
                  value={editShopName}
                  onChange={(e) => setEditShopName(e.target.value)}
                  maxLength={120}
                  className="w-full min-h-[42px] px-3 bg-white border border-[#8B0000]/30 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">{t.countryLabel}</label>
                <CountrySearchSelect
                  countries={COUNTRIES}
                  value={editCountry}
                  onChange={(code) => {
                    setEditCountry(code);
                    setEditCity('');
                  }}
                  showDialCode
                  searchPlaceholder="Search country or +code"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8B0000] mb-1">{t.cityLabel}</label>
                <CitySearchSelect
                  value={editCity}
                  onChange={setEditCity}
                  countryCode={editCountry}
                  cities={editCountry === 'PK' ? PAKISTAN_CITIES : undefined}
                  flag={getCountryByNameOrCode(editCountry).flag}
                  placeholder={t.cityPlaceholder}
                  searchPlaceholder={t.cityPlaceholder}
                />
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-xs font-bold text-[#8B0000] mb-1">Rank (Order)</label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={editRank}
                    onChange={(e) => setEditRank(e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-white border border-[#8B0000]/30 rounded-lg text-sm tabular-nums"
                  />
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label className="text-xs font-bold text-[#8B0000]">
                  📍 Address ya Google Location (Optional)
                </label>
                <button
                  type="button"
                  onClick={() => handleUseCurrentLocation('edit')}
                  disabled={locatingTarget === 'edit'}
                  className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-[11px] font-bold rounded shrink-0"
                >
                  {locatingTarget === 'edit' ? 'Wait...' : '🎯 Current Location'}
                </button>
              </div>
              <input
                type="text"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="Address likhein ya Google Maps link paste karein..."
                maxLength={500}
                className="w-full min-h-[42px] px-3 bg-white border border-[#8B0000]/30 rounded-lg text-sm"
              />
              {sanitizeMapUrl(editAddress) ? (
                <a
                  href={sanitizeMapUrl(editAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-1 text-xs font-bold text-blue-700 underline"
                >
                  🗺️ Google Maps par location check karein →
                </a>
              ) : (
                sanitizeMapUrl(editLocationUrl) && (
                  <div className="flex items-center justify-between gap-2 mt-1 bg-blue-50 border border-blue-200 rounded px-2.5 py-1 text-[11px]">
                    <a
                      href={sanitizeMapUrl(editLocationUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-blue-700 underline truncate"
                    >
                      📍 Purani Google Location saved hai
                    </a>
                    <button
                      type="button"
                      onClick={() => setEditLocationUrl('')}
                      className="font-bold text-[#8B0000] shrink-0"
                    >
                      ✕ Hata dein
                    </button>
                  </div>
                )
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8B0000] mb-1">Description</label>
              <textarea
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                maxLength={600}
                className="w-full px-3 py-2 bg-white border border-[#8B0000]/30 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="min-h-[44px] bg-gray-100 text-[#2A1810] font-bold text-sm rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] bg-[#00A651] text-white font-bold text-sm rounded-lg"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comments & Reviews Modal */}
      {commentTarget && (
        <CommentsModal
          listing={commentTarget}
          user={user}
          isAdmin={isAdmin}
          isBlocked={Boolean(user && !isAdmin && isCurrentUserBlocked)}
          onClose={() => setCommentTarget(null)}
          onRequestLogin={() => {
            setCommentTarget(null);
            void handleGoogleLogin();
          }}
          onNotify={showToast}
        />
      )}

      {/* Live Download / Install Progress Indicator */}
      {downloadState && (
        <div
          role="progressbar"
          aria-valuenow={downloadState.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={downloadState.title}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm bg-[#3D0000] border-2 border-[#FFD700] rounded-2xl p-3.5 shadow-2xl text-white space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#FFD700] truncate">
              {downloadState.title}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {!downloadState.error && (
                <span className="text-sm sm:text-base font-black text-white tabular-nums">
                  {downloadState.percent}%
                </span>
              )}
              <button
                type="button"
                onClick={() => setDownloadState(null)}
                aria-label="Progress band karein"
                className="text-xs font-bold text-[#FFD700]/80 hover:text-white px-1"
              >
                ✕
              </button>
            </div>
          </div>
          {!downloadState.error && (
            <>
              <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden border border-[#FFD700]/40">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    downloadState.done
                      ? 'bg-[#00A651]'
                      : 'bg-gradient-to-r from-[#00A651] via-[#FFD700] to-[#00C853]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, downloadState.percent))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-[#FFF9EC]/90 tabular-nums">
                <span>
                  {downloadState.done
                    ? 'Mobile mein save ho gayi!'
                    : 'Baraye meharbani intezar karein...'}
                </span>
                {downloadState.loadedKB > 0 && (
                  <span>
                    {downloadState.totalKB
                      ? `${downloadState.loadedKB} KB / ${downloadState.totalKB} KB`
                      : `${downloadState.loadedKB} KB`}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toast && !downloadState && (
        <div
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-3 rounded-xl shadow-xl text-sm font-bold text-center border-2 ${
            toast.type === 'success'
              ? 'bg-[#00A651] text-white border-[#FFD700]'
              : toast.type === 'error'
                ? 'bg-[#8B0000] text-[#FFD700] border-[#FFD700]'
                : 'bg-[#2A1810] text-[#FFD700] border-[#FFD700]'
          }`}
          role="status"
        >
          {toast.message}
        </div>
      )}

      {/* Live Online / Offline Users Modal (Owner only) */}
      {showUsersModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3"
          onClick={() => setShowUsersModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black">👥 Live Viewers & Users</h3>
                <p className="text-[11px] text-[#FFF9EC]/90 tabular-nums">
                  {liveViewersCount} Live Viewers · {onlineUsersCount} Online · {totalDownloads.toLocaleString()} Real Downloads
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUsersModal(false)}
                className="text-sm font-black px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="p-3 max-h-[60vh] overflow-y-auto space-y-1.5">
              {presenceList.length === 0 ? (
                <p className="text-xs text-center text-[#6B4E3D] py-4">
                  No signed-in users yet. Live viewers: {liveViewersCount}
                </p>
              ) : (
                presenceList.map((entry) => (
                  <div
                    key={entry.uid}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#8B0000]/15 bg-[#FFF9EC]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          entry.isOnline
                            ? 'bg-[#00C853] ring-2 ring-[#00C853]/30 animate-pulse'
                            : 'bg-red-500 ring-2 ring-red-500/25'
                        }`}
                      />
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('modal');
                            setShowUsersModal(false);
                            setOwnerInspectUser({
                              uid: entry.uid,
                              name: entry.displayName,
                              email: '',
                            });
                            void getDoc(doc(db, 'users', entry.uid))
                              .then((snap) => {
                                if (snap.exists()) {
                                  const mail = String(snap.data().email || '').trim();
                                  if (mail) {
                                    setOwnerInspectUser((prev) =>
                                      prev && prev.uid === entry.uid ? { ...prev, email: mail } : prev
                                    );
                                  }
                                }
                              })
                              .catch(() => {});
                          }}
                          className="text-left text-xs sm:text-sm font-bold text-[#8B0000] underline decoration-[#8B0000]/35 underline-offset-2 truncate hover:text-[#00A651]"
                          title="View numbers added by this user"
                        >
                          {entry.displayName}{' '}
                          <span className="text-[10px] font-black text-[#6B4E3D] no-underline">
                            ({firestoreListings.filter((l) => l.ownerId === entry.uid).length})
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs sm:text-sm font-bold text-[#2A1810] truncate">
                          {entry.displayName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAdmin && blockedUsersMap[entry.uid] && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-red-600 text-white">
                          Blocked
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          entry.isOnline
                            ? 'bg-[#00C853]/15 text-[#007037]'
                            : 'bg-red-500/10 text-red-700'
                        }`}
                      >
                        {entry.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 border-t border-[#8B0000]/15 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowUsersModal(false)}
                className="w-full min-h-[40px] bg-[#8B0000] text-[#FFD700] text-xs font-extrabold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner-only Real Downloads History Modal (invisible to visitors) */}
      {isAdmin && showDownloadsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3"
          onClick={() => setShowDownloadsModal(false)}
        >
          <div
            className="w-full max-w-md bg-white border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black">
                  📥 Real Downloads ({totalDownloads.toLocaleString()})
                </h3>
                <p className="text-[11px] text-[#FFF9EC]/90">
                  Only visible to you · Signed-in names &amp; guest devices
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setShowDownloadsModal(false);
                }}
                className="text-sm font-black px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="p-3 max-h-[60vh] overflow-y-auto space-y-2">
              {loadingDownloadsList ? (
                <p className="text-xs text-center text-[#6B4E3D] py-6 font-bold">
                  Loading downloaders...
                </p>
              ) : downloadsList.length === 0 ? (
                <p className="text-xs text-center text-[#6B4E3D] py-6">
                  No download records found yet.
                </p>
              ) : (
                downloadsList.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl border border-[#8B0000]/15 bg-[#FFF9EC]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-black text-[#8B0000] tabular-nums">
                          #{idx + 1}
                        </span>
                        {item.uid ? (
                          <button
                            type="button"
                            onClick={() => {
                              playSound('modal');
                              setShowDownloadsModal(false);
                              setOwnerInspectUser({
                                uid: item.uid,
                                name: item.name,
                                email: item.email,
                              });
                            }}
                            className="text-left text-xs sm:text-sm font-black text-[#8B0000] underline decoration-[#8B0000]/35 underline-offset-2 truncate hover:text-[#00A651]"
                            title="View numbers added by this user"
                          >
                            {item.name}
                          </button>
                        ) : (
                          <span className="text-xs sm:text-sm font-black truncate text-[#6B4E3D]">
                            {item.name}
                          </span>
                        )}
                      </div>
                      {item.email && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!item.uid) return;
                            playSound('modal');
                            setShowDownloadsModal(false);
                            setOwnerInspectUser({
                              uid: item.uid,
                              name: item.name,
                              email: item.email,
                            });
                          }}
                          className="block text-left text-[11px] font-bold text-[#007037] underline truncate mt-0.5 max-w-full"
                          title="Tap to see numbers added by this Gmail"
                        >
                          {item.email} ({firestoreListings.filter((l) => l.ownerId === item.uid).length})
                        </button>
                      )}
                      {item.createdAtMs > 0 && (
                        <p className="text-[10px] text-[#7A5E50] mt-0.5 tabular-nums">
                          {new Date(item.createdAtMs).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          item.type === 'install'
                            ? 'bg-[#00C853]/15 text-[#007037]'
                            : 'bg-[#FFD700]/35 text-[#5C0000]'
                        }`}
                      >
                        {item.type === 'install' ? 'App Install' : 'Offline File'}
                      </span>
                      {item.uid && blockedUsersMap[item.uid] && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-600 text-white">
                          Blocked
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 border-t border-[#8B0000]/15 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void openOwnerDownloadsModal()}
                disabled={loadingDownloadsList}
                className="flex-1 min-h-[40px] bg-[#00A651] disabled:opacity-60 text-white text-xs font-extrabold rounded-lg"
              >
                🔄 Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setShowDownloadsModal(false);
                }}
                className="flex-1 min-h-[40px] bg-[#8B0000] text-[#FFD700] text-xs font-extrabold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner-only Modal: Numbers added by a specific signed-in user / Gmail */}
      {isAdmin && ownerInspectUser && (() => {
        const userListings = firestoreListings.filter((item) => item.ownerId === ownerInspectUser.uid);
        const isInspectedBlocked = Boolean(blockedUsersMap[ownerInspectUser.uid]);
        const isInspectedOwner =
          ownerInspectUser.uid === user?.uid ||
          ownerInspectUser.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
        return (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3"
            onClick={() => setOwnerInspectUser(null)}
          >
            <div
              className="w-full max-w-md bg-white border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="text-sm sm:text-base font-black truncate">
                      📋 {ownerInspectUser.name}
                    </h3>
                    {isInspectedBlocked && (
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-red-600 text-white shrink-0">
                        Blocked
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#FFF9EC]/90 truncate">
                    {ownerInspectUser.email ? `${ownerInspectUser.email} · ` : ''}
                    {userListings.length} {userListings.length === 1 ? 'number' : 'numbers'} added
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap');
                    setOwnerInspectUser(null);
                  }}
                  className="text-sm font-black px-2 py-1 rounded bg-white/10 hover:bg-white/20 shrink-0"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
              <div className="p-3 max-h-[60vh] overflow-y-auto space-y-2">
                {userListings.length === 0 ? (
                  <p className="text-xs text-center text-[#6B4E3D] py-6 font-bold">
                    This user has not added any numbers yet.
                  </p>
                ) : (
                  userListings.map((item) => {
                    const cMeta = getCountryByNameOrCode(item.country);
                    return (
                      <div
                        key={item.number}
                        className="rounded-xl border border-[#8B0000]/20 bg-[#FFF9EC] p-3 space-y-2"
                      >
                        <div>
                          <p className="text-sm font-black text-[#8B0000] leading-tight">
                            {item.shopName}
                          </p>
                          <p className="text-[11px] font-bold text-[#6B4E3D] mt-0.5">
                            {item.category} · {item.city}, {cMeta.name}
                          </p>
                          <p className="text-xs font-extrabold text-[#007037] mt-0.5 tabular-nums">
                            {formatGlobalNumber(item.number, cMeta.code)}
                          </p>
                          {item.name && (
                            <p className="text-[11px] text-[#5C4033] mt-0.5">
                              Contact: {item.name}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <a
                            href={toGlobalTelHref(item.number, cMeta.code)}
                            onClick={() => playSound('call')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#8B0000] text-[#FFD700] text-[11px] font-extrabold"
                          >
                            📞 Call
                          </a>
                          <a
                            href={`https://wa.me/${toGlobalWhatsAppNumber(item.number, cMeta.code)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playSound('whatsapp')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#00A651] text-white text-[11px] font-extrabold"
                          >
                            💬 WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('edit');
                              setOwnerInspectUser(null);
                              openEditModal(item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFD700] text-[#5C0000] text-[11px] font-extrabold"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSound('delete');
                              setOwnerInspectUser(null);
                              setDeleteTarget(item);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-extrabold"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="p-3 border-t border-[#8B0000]/15 flex items-center gap-2">
                {!isInspectedOwner && (
                  <button
                    type="button"
                    disabled={blockingActionUid === ownerInspectUser.uid}
                    onClick={() => {
                      if (isInspectedBlocked) {
                        void handleUnblockUser(ownerInspectUser.uid);
                      } else {
                        void handleBlockUser({
                          uid: ownerInspectUser.uid,
                          displayName: ownerInspectUser.name,
                          email: ownerInspectUser.email,
                        });
                      }
                    }}
                    className={`flex-1 min-h-[40px] text-white text-xs font-extrabold rounded-lg disabled:opacity-60 ${
                      isInspectedBlocked ? 'bg-[#00A651] hover:bg-[#008C44]' : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {blockingActionUid === ownerInspectUser.uid
                      ? 'Saving...'
                      : isInspectedBlocked
                        ? '✓ Unblock User'
                        : '🚫 Block User'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSound('tap');
                    setOwnerInspectUser(null);
                  }}
                  className={`${isInspectedOwner ? 'w-full' : 'flex-1'} min-h-[40px] bg-[#8B0000] text-[#FFD700] text-xs font-extrabold rounded-lg`}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Owner-only Modal: Manage Blocked Gmail Accounts */}
      {isAdmin && showBlockedModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3"
          onClick={() => setShowBlockedModal(false)}
        >
          <div
            className="w-full max-w-md bg-white border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black">
                  🚫 Blocked Users ({blockedUsersList.length})
                </h3>
                <p className="text-[11px] text-[#FFF9EC]/90">
                  Only visible to you · Blocked accounts cannot add or edit numbers
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setShowBlockedModal(false);
                }}
                className="text-sm font-black px-2 py-1 rounded bg-white/10 hover:bg-white/20 shrink-0"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBlockByEmail} className="p-3 bg-[#FFF9EC] border-b border-[#8B0000]/15 space-y-2">
              <label htmlFor="block-email-input" className="block text-xs font-black text-[#8B0000]">
                Block a User by Gmail
              </label>
              <input
                id="block-email-input"
                type="email"
                value={blockEmailInput}
                onChange={(e) => setBlockEmailInput(e.target.value)}
                placeholder="example@gmail.com"
                required
                className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#8B0000]/30 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#8B0000]"
              />
              <input
                type="text"
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="Reason (optional, e.g. spam or fake number)"
                maxLength={200}
                className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-[#8B0000]/25 rounded-lg text-xs focus:outline-none focus:border-[#8B0000]"
              />
              <button
                type="submit"
                disabled={blockingByEmail || !blockEmailInput.trim()}
                className="w-full min-h-[40px] bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-extrabold rounded-lg"
              >
                {blockingByEmail ? 'Blocking...' : '🚫 Block This Gmail'}
              </button>
            </form>

            <div className="p-3 max-h-[45vh] overflow-y-auto space-y-2">
              {blockedUsersList.length === 0 ? (
                <p className="text-xs text-center text-[#6B4E3D] py-6 font-bold">
                  No users are blocked right now.
                </p>
              ) : (
                blockedUsersList.map((b) => (
                  <div
                    key={b.uid}
                    className="flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl border border-red-200 bg-red-50/70"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-black text-red-900 truncate">
                        {b.displayName || 'User'}
                      </p>
                      {b.email && (
                        <p className="text-[11px] font-bold text-red-800 truncate">{b.email}</p>
                      )}
                      {b.reason && (
                        <p className="text-[10px] text-[#5C4033] mt-0.5 break-words">{b.reason}</p>
                      )}
                      {b.createdAtMs > 0 && (
                        <p className="text-[10px] text-[#7A5E50] mt-0.5 tabular-nums">
                          {new Date(b.createdAtMs).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={blockingActionUid === b.uid}
                      onClick={() => void handleUnblockUser(b.uid)}
                      className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#00A651] hover:bg-[#008C44] disabled:opacity-60 text-white text-[11px] font-extrabold shrink-0"
                    >
                      {blockingActionUid === b.uid ? '...' : 'Unblock'}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-[#8B0000]/15">
              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setShowBlockedModal(false);
                }}
                className="w-full min-h-[40px] bg-[#8B0000] text-[#FFD700] text-xs font-extrabold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Notification Confirmation Modal after adding a listing */}
      {whatsappConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3"
          onClick={() => setWhatsappConfirm(null)}
        >
          <div
            className="w-full max-w-sm bg-white border-2 border-[#FFD700] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#8B0000] text-[#FFD700] px-4 py-3 flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-black">
                {whatsappConfirm.status === 'sent'
                  ? '✅ WhatsApp Notification Sent!'
                  : whatsappConfirm.status === 'sending'
                    ? '⏳ Sending WhatsApp...'
                    : '🎉 Listing Added!'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setWhatsappConfirm(null);
                }}
                className="text-sm font-black px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="p-4 space-y-3 text-center">
              <div className="bg-[#FFF9EC] border border-[#8B0000]/15 rounded-xl p-3 text-left space-y-1 text-xs sm:text-sm text-[#2A1810]">
                <p className="font-black text-[#8B0000]">{whatsappConfirm.shopName}</p>
                <p className="text-[#6B4E3D]">
                  {whatsappConfirm.category} · {whatsappConfirm.city}, {whatsappConfirm.country}
                </p>
                <p className="font-extrabold text-[#00A651] tabular-nums">
                  {whatsappConfirm.displayNumber}
                </p>
              </div>

              {whatsappConfirm.status === 'sending' && (
                <p className="text-xs sm:text-sm font-bold text-[#6B4E3D]">
                  Sending automatic WhatsApp confirmation...
                </p>
              )}

              {whatsappConfirm.status === 'sent' && (
                <p className="text-xs sm:text-sm font-extrabold text-[#00A651]">
                  An automatic WhatsApp Business notification has been sent to this number!
                </p>
              )}

              {whatsappConfirm.status === 'fallback' && (
                <>
                  <p className="text-xs text-[#6B4E3D] leading-relaxed">
                    {whatsappConfirm.reason === 'not_configured'
                      ? 'Auto WhatsApp API is not connected yet. Tap below to send a 1-click WhatsApp confirmation:'
                      : 'Could not send automatically right now. Tap below to send confirmation via WhatsApp:'}
                  </p>
                  <a
                    href={`https://wa.me/${whatsappConfirm.whatsappPhone}?text=${encodeURIComponent(
                      `Welcome to Wed Contact!\n\n` +
                        `Your listing has been added FREE to our directory:\n` +
                        `Business: ${whatsappConfirm.shopName}\n` +
                        `Category: ${whatsappConfirm.category}\n` +
                        `Location: ${whatsappConfirm.city}, ${whatsappConfirm.country}\n\n` +
                        `View directory: https://wedcontact.com/\n` +
                        `Need help? +92 349 7455540`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSound('whatsapp')}
                    className="flex items-center justify-center gap-2 w-full min-h-[46px] px-4 py-2.5 bg-[#00A651] hover:bg-[#008f45] text-white font-black text-sm rounded-xl shadow-md"
                  >
                    💬 Send WhatsApp Confirmation
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  playSound('tap');
                  setWhatsappConfirm(null);
                }}
                className="w-full min-h-[42px] px-4 py-2 bg-[#8B0000] hover:bg-[#6E0000] text-[#FFD700] font-extrabold text-xs sm:text-sm rounded-xl"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Page FREE VIP Offer Screen shown immediately after adding a number */}
      {showCongratsPage && (() => {
        const congratsCopy = getCongratsCopyForCountry(activeProfileCountry, language);
        const clampedCount = Math.min(3, Math.max(0, congratsShareCount));
        const unlocked = clampedCount >= 3;
        const remaining = 3 - clampedCount;
        return (
          <div
            className="fixed inset-0 z-50 bg-[#FFF9EC] overflow-y-auto flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={congratsCopy.heading}
          >
            <div
              dir={congratsCopy.dir}
              className="w-full max-w-lg bg-white border-[3px] border-[#FFD700] rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="hero-gradient px-5 py-7 sm:py-9 text-center">
                <h2 className="text-2xl sm:text-4xl font-black text-[#FFD700] gold-title-shadow tracking-wide leading-tight">
                  {congratsCopy.heading}
                </h2>
              </div>

              <div className="px-5 py-6 sm:px-7 sm:py-8 text-center space-y-5">
                <p className="text-base sm:text-lg font-bold text-[#2A1810] leading-relaxed">
                  {congratsCopy.offerText}
                </p>

                {/* 3-Step Share Progress Bar */}
                <div className="space-y-2" aria-label={`Share progress ${clampedCount} of 3`}>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-2.5 rounded-full transition-colors duration-300 ${
                          clampedCount >= step ? 'bg-[#00A651]' : 'bg-[#8B0000]/12'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-extrabold text-[#8B0000] tabular-nums">
                    {clampedCount}/3
                  </p>
                </div>

                <div className="pt-1 space-y-3">
                  {/* Button 1: Green WhatsApp 3-person Share Button (increments 0/3 -> 1/3 -> 2/3 -> 3/3) */}
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      congratsCopy.shareOfferMsg(PUBLIC_APP_SHARE_URL)
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      playSound('share');
                      setCongratsShareCount((prev) => Math.min(3, prev + 1));
                    }}
                    className={`flex items-center justify-center gap-2 w-full min-h-[54px] px-5 py-3 font-black text-sm sm:text-base rounded-xl shadow-md transition-colors ${
                      unlocked
                        ? 'bg-[#00A651]/15 border-2 border-[#00A651] text-[#007037]'
                        : 'bg-[#00A651] hover:bg-[#008C44] text-white'
                    }`}
                  >
                    {unlocked ? congratsCopy.sharedDone : congratsCopy.shareBtn(clampedCount)}
                  </a>

                  {/* Button 2: Disabled until 3/3 is completed; unlocks green WhatsApp screenshot button (always sends English message with full identity to owner) */}
                  {unlocked ? (
                    <div className="space-y-2">
                      <a
                        href={`https://wa.me/923497455540?text=${encodeURIComponent(
                          buildOwnerVipWhatsAppMsg(congratsInfo)
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          playSound('whatsapp');
                          const targetId = congratsInfo?.listingId;
                          navigateToListingOnHome(targetId);
                          if (targetId && user && !vipAutoActivated && (isAdmin || !isCurrentUserBlocked)) {
                            void updateDoc(doc(db, 'listings', targetId), {
                              vipPromotedAt: serverTimestamp(),
                              updatedAt: serverTimestamp(),
                            })
                              .then(() => {
                                setVipAutoActivated(true);
                                showToast('🎉 Your number is now at the TOP! Next boost available in 7 days.', 'success');
                                void fetchFirestoreListings(true).then(() => {
                                  window.setTimeout(() => {
                                    const el = document.getElementById(`listing-card-${targetId}`);
                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  }, 150);
                                });
                              })
                              .catch(() => {
                                showToast('You can boost this listing to the top again after 7 days.', 'info');
                              });
                          }
                        }}
                        className="flex flex-wrap items-center justify-center gap-1.5 w-full min-h-[54px] px-5 py-3 bg-[#00A651] hover:bg-[#008C44] text-white font-black text-sm sm:text-base rounded-xl shadow-md transition-colors"
                      >
                        <span>{congratsCopy.screenshotBtn}</span>
                      </a>
                      {vipAutoActivated && (
                        <p className="text-xs sm:text-sm font-extrabold text-[#007037] bg-[#00A651]/10 border border-[#00A651]/30 rounded-lg px-3 py-2">
                          ✅ Your number is now at the TOP! It stays at the TOP until someone else shares. Next boost in 7 days.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="flex flex-wrap items-center justify-center gap-1.5 w-full min-h-[54px] px-5 py-3 bg-gray-200 border border-gray-300 text-gray-500 font-bold text-sm sm:text-base rounded-xl cursor-not-allowed opacity-70"
                      >
                        <span>🔒 {congratsCopy.screenshotBtn}</span>
                      </button>
                      <p className="text-xs font-semibold text-[#6B4E3D]">
                        {congratsCopy.unlockHint(remaining)}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      playSound('tap');
                      setShowCongratsPage(false);
                    }}
                    className="w-full min-h-[46px] px-5 py-2.5 bg-[#8B0000] hover:bg-[#6E0000] text-[#FFD700] font-extrabold text-sm sm:text-base rounded-xl shadow-sm transition-colors"
                  >
                    {congratsCopy.closeBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator offlineText={t.offlineNotice} />

      {/* Bottom Sticky Banner Ad */}
      <BottomBannerAd config={bannerAd} />
    </div>
  );
}
