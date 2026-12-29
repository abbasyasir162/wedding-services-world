import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PUBLIC_SITE_URL = 'https://wedcontact.com/';

// Load non-secret Firebase project config to verify Firebase Auth ID tokens & listing ownership server-side
interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}
let firebaseProjectId = '';
let firebaseDatabaseId = '(default)';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (typeof parsed.projectId === 'string') {
    firebaseProjectId = parsed.projectId.trim();
  }
  if (typeof parsed.firestoreDatabaseId === 'string' && parsed.firestoreDatabaseId.trim()) {
    firebaseDatabaseId = parsed.firestoreDatabaseId.trim();
  }
} catch {
  firebaseProjectId = '';
  firebaseDatabaseId = '(default)';
}

// --- Cached Google X.509 certificates for Firebase ID token verification ---
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase auth certificates');
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Math.min(86400, Number(maxAgeMatch[1]))) : 3600;

  const data = (await res.json()) as Record<string, string>;
  cachedCerts = data;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

interface VerifiedFirebaseUser {
  uid: string;
  emailVerified: boolean;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser | null> {
  if (!firebaseProjectId || !token || token.length > 8192) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email_verified?: boolean;
  };

  try {
    header = decodeBase64UrlJson(headerB64);
    payload = decodeBase64UrlJson(payloadB64);
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec - 10 ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 60 ||
    payload.aud !== firebaseProjectId ||
    payload.iss !== `https://securetoken.google.com/${firebaseProjectId}` ||
    typeof payload.sub !== 'string' ||
    payload.sub.length < 1 ||
    payload.sub.length > 128
  ) {
    return null;
  }

  try {
    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = Buffer.from(
      signatureB64.replace(/-/g, '+').replace(/_/g, '/'),
      'base64'
    );
    const valid = verifier.verify(certPem, sigBuf);
    if (!valid) return null;

    return {
      uid: payload.sub,
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

// --- In-memory rate limiting to protect WhatsApp Business quota ---
const userSendHistory = new Map<string, number[]>();
const phoneLastSent = new Map<string, number>();

const USER_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const USER_MAX_PER_WINDOW = 5;
const PHONE_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TRACKED_KEYS = 5000;

function pruneRateMaps(now: number): void {
  if (userSendHistory.size > MAX_TRACKED_KEYS) {
    for (const [k, times] of userSendHistory.entries()) {
      const fresh = times.filter((t) => now - t < USER_WINDOW_MS);
      if (fresh.length === 0) userSendHistory.delete(k);
      else userSendHistory.set(k, fresh);
    }
  }
  if (phoneLastSent.size > MAX_TRACKED_KEYS) {
    for (const [k, ts] of phoneLastSent.entries()) {
      if (now - ts >= PHONE_COOLDOWN_MS) phoneLastSent.delete(k);
    }
  }
}

function checkRateLimit(uid: string, phone: string): boolean {
  const now = Date.now();
  pruneRateMaps(now);

  const lastPhone = phoneLastSent.get(phone);
  if (typeof lastPhone === 'number' && now - lastPhone < PHONE_COOLDOWN_MS) {
    return false;
  }

  const recentUser = (userSendHistory.get(uid) || []).filter((t) => now - t < USER_WINDOW_MS);
  if (recentUser.length >= USER_MAX_PER_WINDOW) {
    return false;
  }

  return true;
}

function recordSend(uid: string, phone: string): void {
  const now = Date.now();
  const recentUser = (userSendHistory.get(uid) || []).filter((t) => now - t < USER_WINDOW_MS);
  recentUser.push(now);
  userSendHistory.set(uid, recentUser);
  phoneLastSent.set(phone, now);
}

// --- Input sanitization helpers ---
function cleanTextField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanInternationalPhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return '';
  return digits;
}

function getWhatsAppConfig(): {
  accessToken: string;
  phoneNumberId: string;
  templateName: string;
  templateLang: string;
} | null {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const rawTemplate = (process.env.WHATSAPP_TEMPLATE_NAME || '').trim();
  const rawLang = (process.env.WHATSAPP_TEMPLATE_LANG || 'en_US').trim();

  if (!accessToken || !/^\d{5,30}$/.test(phoneNumberId)) {
    return null;
  }

  const templateName = /^[a-z0-9_]{1,128}$/i.test(rawTemplate) ? rawTemplate : '';
  const templateLang = /^[a-z]{2}(?:_[A-Z]{2})?$/.test(rawLang) ? rawLang : 'en_US';

  return { accessToken, phoneNumberId, templateName, templateLang };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Auto WhatsApp Business Cloud API notification route
  app.post('/api/whatsapp-notify', async (req: Request, res: Response) => {
    try {
      // 1. Verify Firebase Auth ID token
      const authHeader = req.headers.authorization || '';
      const match = authHeader.match(/^Bearer\s+(\S+)$/);
      if (!match) {
        res.status(401).json({ sent: false, configured: false, reason: 'unauthorized' });
        return;
      }

      const verifiedUser = await verifyFirebaseIdToken(match[1]);
      if (!verifiedUser || !verifiedUser.emailVerified) {
        res.status(401).json({ sent: false, configured: false, reason: 'unauthorized' });
        return;
      }

      // 2. Validate listingId & target international WhatsApp phone
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const rawListingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
      const whatsappPhone = cleanInternationalPhone(body.whatsappPhone);

      if (!/^[a-zA-Z0-9_+-]{6,32}$/.test(rawListingId) || !whatsappPhone) {
        res.status(400).json({ sent: false, configured: false, reason: 'invalid_input' });
        return;
      }

      // 3. Check whether Meta WhatsApp Business Cloud API secrets are configured
      const config = getWhatsAppConfig();
      if (!config) {
        res.status(200).json({ sent: false, configured: false, reason: 'not_configured' });
        return;
      }

      // 4. Verify listing actually exists in Firestore and belongs to the signed-in caller
      const fsUrl =
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}` +
        `/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/listings/${encodeURIComponent(rawListingId)}`;
      const fsRes = await fetch(fsUrl, {
        headers: { Authorization: `Bearer ${match[1]}` },
        signal: AbortSignal.timeout(6000),
      });
      if (!fsRes.ok) {
        res.status(403).json({ sent: false, configured: true, reason: 'listing_not_found' });
        return;
      }

      const fsDoc = (await fsRes.json()) as {
        fields?: Record<string, { stringValue?: string } | undefined>;
      };
      const fields = fsDoc.fields || {};
      const ownerId = fields.ownerId?.stringValue || '';
      if (ownerId !== verifiedUser.uid) {
        res.status(403).json({ sent: false, configured: true, reason: 'forbidden' });
        return;
      }

      const savedNumberDigits = (fields.number?.stringValue || '').replace(/\D/g, '');
      const savedCoreDigits = savedNumberDigits.replace(/^0+/, '');
      if (savedCoreDigits.length < 6 || !whatsappPhone.endsWith(savedCoreDigits)) {
        res.status(400).json({ sent: false, configured: true, reason: 'phone_mismatch' });
        return;
      }

      const shopName = cleanTextField(fields.shopName?.stringValue, 120);
      const category = cleanTextField(fields.category?.stringValue, 60);
      const city = cleanTextField(fields.city?.stringValue, 80);
      const country = cleanTextField(fields.country?.stringValue, 80);
      if (shopName.length < 2 || !category || !city) {
        res.status(400).json({ sent: false, configured: true, reason: 'invalid_listing' });
        return;
      }

      // 5. Enforce per-user and per-phone rate limits
      if (!checkRateLimit(verifiedUser.uid, whatsappPhone)) {
        res.status(429).json({ sent: false, configured: true, reason: 'rate_limited' });
        return;
      }

      // 6. Build message strictly on the server (callers cannot supply arbitrary message body)
      const phone = whatsappPhone;
      const locationLabel = country ? `${city}, ${country}` : city;
      const endpoint = `https://graph.facebook.com/v21.0/${config.phoneNumberId}/messages`;

      const metaPayload = config.templateName
        ? {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phone,
            type: 'template',
            template: {
              name: config.templateName,
              language: { code: config.templateLang },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: shopName },
                    { type: 'text', text: category },
                    { type: 'text', text: locationLabel },
                    { type: 'text', text: PUBLIC_SITE_URL },
                  ],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phone,
            type: 'text',
            text: {
              preview_url: false,
              body:
                `Welcome to Wed Contact!\n\n` +
                `Your listing has been added FREE to our directory:\n` +
                `Business: ${shopName}\n` +
                `Category: ${category}\n` +
                `Location: ${locationLabel}\n\n` +
                `View directory: ${PUBLIC_SITE_URL}\n` +
                `Need help? +92 349 7455540`,
            },
          };

      const apiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metaPayload),
        signal: AbortSignal.timeout(8000),
      });

      if (!apiRes.ok) {
        // Record concise status code only (never log tokens or phone numbers)
        console.warn(`WhatsApp Cloud API request failed with status ${apiRes.status}`);
        res.status(200).json({
          sent: false,
          configured: true,
          reason: 'api_error',
          mode: config.templateName ? 'template' : 'text',
        });
        return;
      }

      const apiData = (await apiRes.json().catch(() => ({}))) as {
        messages?: Array<{ id?: string }>;
      };
      const messageId =
        Array.isArray(apiData.messages) && typeof apiData.messages[0]?.id === 'string'
          ? apiData.messages[0].id
          : undefined;

      recordSend(verifiedUser.uid, phone);
      res.status(200).json({
        sent: true,
        configured: true,
        mode: config.templateName ? 'template' : 'text',
        messageId,
      });
    } catch {
      res.status(200).json({ sent: false, configured: false, reason: 'server_error' });
    }
  });

  // --- Dynamic Google AdSense / AdMob ads.txt, app-ads.txt & public ad config ---
  interface PublicAdConfig {
    enabled: boolean;
    mode: string;
    adsenseClient: string;
    adsenseSlot: string;
    adsenseInFeedSlot: string;
    adsenseAutoAds: boolean;
    admobAppId: string;
    admobBannerId: string;
    admobInterstitialId: string;
  }

  let cachedAdConfig: PublicAdConfig | null = null;
  let adConfigExpiresAt = 0;

  function extractPubId(raw: string): string {
    const trimmed = (raw || '').trim();
    const match = trimmed.match(/^(?:ca-(?:app-)?)?(pub-\d{8,20})(?:[~/]\d+)?$/);
    return match ? match[1] : '';
  }

  function sanitizeAdDigits(raw: string): string {
    const trimmed = (raw || '').trim();
    return /^\d{5,20}$/.test(trimmed) ? trimmed : '';
  }

  function sanitizeAdMobAppId(raw: string): string {
    const trimmed = (raw || '').trim();
    return /^ca-app-pub-\d{8,20}~\d{6,20}$/.test(trimmed) ? trimmed : '';
  }

  function sanitizeAdMobUnitId(raw: string): string {
    const trimmed = (raw || '').trim();
    return /^ca-app-pub-\d{8,20}\/\d{6,20}$/.test(trimmed) ? trimmed : '';
  }

  async function getPublicAdConfig(): Promise<PublicAdConfig> {
    const now = Date.now();
    if (cachedAdConfig && now < adConfigExpiresAt) {
      return cachedAdConfig;
    }

    const fallback: PublicAdConfig = {
      enabled: true,
      mode: 'promo',
      adsenseClient: '',
      adsenseSlot: '',
      adsenseInFeedSlot: '',
      adsenseAutoAds: false,
      admobAppId: '',
      admobBannerId: '',
      admobInterstitialId: '',
    };

    try {
      if (firebaseProjectId) {
        const fsUrl =
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}` +
          `/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/ads/bottomBanner`;
        const fsRes = await fetch(fsUrl, { signal: AbortSignal.timeout(4000) });
        if (fsRes.ok) {
          const docJson = (await fsRes.json()) as {
            fields?: Record<string, { stringValue?: string; booleanValue?: boolean } | undefined>;
          };
          const f = docJson.fields || {};
          const rawClient = (f.adsenseClient?.stringValue || '').trim();
          const parsedClient = /^ca-pub-\d{8,20}$/.test(rawClient) ? rawClient : '';
          fallback.enabled = typeof f.enabled?.booleanValue === 'boolean' ? f.enabled.booleanValue : true;
          fallback.mode =
            f.mode?.stringValue === 'sponsor' || f.mode?.stringValue === 'adsense'
              ? f.mode.stringValue
              : 'promo';
          fallback.adsenseClient = parsedClient;
          fallback.adsenseSlot = sanitizeAdDigits(f.adsenseSlot?.stringValue || '');
          fallback.adsenseInFeedSlot = sanitizeAdDigits(f.adsenseInFeedSlot?.stringValue || '');
          fallback.adsenseAutoAds = Boolean(f.adsenseAutoAds?.booleanValue);
          fallback.admobAppId = sanitizeAdMobAppId(f.admobAppId?.stringValue || '');
          fallback.admobBannerId = sanitizeAdMobUnitId(f.admobBannerId?.stringValue || '');
          fallback.admobInterstitialId = sanitizeAdMobUnitId(f.admobInterstitialId?.stringValue || '');
        }
      }
    } catch {
      // Keep fallback defaults if Firestore is temporarily unreachable
    }

    // Optional server env var overrides (ADSENSE_PUB_ID / ADMOB_PUB_ID)
    const envAdsensePub = extractPubId(process.env.ADSENSE_PUB_ID || '');
    if (!fallback.adsenseClient && envAdsensePub) {
      fallback.adsenseClient = `ca-${envAdsensePub}`;
    }

    cachedAdConfig = fallback;
    adConfigExpiresAt = now + 60 * 1000;
    return fallback;
  }

  app.get('/ads.txt', async (_req: Request, res: Response) => {
    const cfg = await getPublicAdConfig();
    const pubId =
      extractPubId(cfg.adsenseClient) ||
      extractPubId(process.env.ADSENSE_PUB_ID || '') ||
      'pub-2963238575333859';
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.get('/app-ads.txt', async (_req: Request, res: Response) => {
    const cfg = await getPublicAdConfig();
    const pubId =
      extractPubId(cfg.admobAppId) ||
      extractPubId(process.env.ADMOB_PUB_ID || '') ||
      extractPubId(cfg.adsenseClient) ||
      extractPubId(process.env.ADSENSE_PUB_ID || '') ||
      'pub-2963238575333859';
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(__dirname, 'public', '.well-known', 'assetlinks.json'),
      path.resolve(__dirname, 'dist', '.well-known', 'assetlinks.json'),
    ];
    const targetFile = candidates.find((p) => fs.existsSync(p));
    if (!targetFile) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).sendFile(targetFile);
  });

  app.get('/api/ad-config', async (_req: Request, res: Response) => {
    const cfg = await getPublicAdConfig();
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.status(200).json(cfg);
  });

  // --- Cached live GitHub Releases APK download count ---
  let cachedApkDownloads: number | null = null;
  let apkDownloadsExpiresAt = 0;

  app.get('/api/apk-downloads', async (_req: Request, res: Response) => {
    const now = Date.now();
    if (cachedApkDownloads !== null && now < apkDownloadsExpiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.status(200).json({ count: cachedApkDownloads });
      return;
    }

    try {
      const ghRes = await fetch(
        'https://api.github.com/repos/abbasyasir162/wedding-services-world/releases',
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'wedding-services-world-app',
          },
          signal: AbortSignal.timeout(5000),
        }
      );
      if (ghRes.ok) {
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
        cachedApkDownloads = total;
        apkDownloadsExpiresAt = now + 15 * 60 * 1000;
      }
    } catch {
      // Keep last-known-good cached count if GitHub is temporarily unreachable
    }

    res.setHeader(
      'Cache-Control',
      cachedApkDownloads !== null ? 'public, max-age=120' : 'no-store'
    );
    res.status(200).json({ count: cachedApkDownloads });
  });

  // Catch-all for unknown /api routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  const isProd = process.env.NODE_ENV === 'production' || !fs.existsSync(path.resolve(__dirname, 'node_modules/vite'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      if (
        req.path.startsWith('/assets/') ||
        /\.(js|mjs|css|map|png|jpe?g|webp|svg|ico|woff2?)$/i.test(req.path)
      ) {
        res.status(404).type('text/plain').send('Not found');
        return;
      }
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        try {
          const cfg = await getPublicAdConfig();
          const html = fs.readFileSync(indexFile, 'utf8');
          const safeClient = /^ca-pub-\d{8,20}$/.test(cfg.adsenseClient) ? cfg.adsenseClient : '';
          const metaTag = safeClient
            ? `<meta name="google-adsense-account" content="${safeClient}" />`
            : '';
          res.status(200).type('html').send(html.replace('<!-- ADSENSE_META -->', metaTag));
        } catch {
          res.sendFile(indexFile);
        }
      } else {
        res.status(404).send('App build not found');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Wed Contact server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
