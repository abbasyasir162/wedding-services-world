import React, { useEffect, useRef, useState } from 'react';

export type BannerAdMode = 'promo' | 'sponsor' | 'adsense';

export interface BannerAdConfig {
  enabled: boolean;
  mode: BannerAdMode;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  adsenseClient: string;
  adsenseSlot: string;
  adsenseInFeedSlot: string;
  adsenseAutoAds: boolean;
  admobAppId: string;
  admobBannerId: string;
  admobInterstitialId: string;
}

export const DEFAULT_BANNER_AD: BannerAdConfig = {
  enabled: true,
  mode: 'adsense',
  title: 'Advertise Your Business Here',
  subtitle: 'Promote your Wedding Hall, Boutique, Jewellery or Event service — WhatsApp us',
  imageUrl: '',
  linkUrl:
    'https://wa.me/923497455540?text=Hello%2C%20I%20would%20like%20to%20place%20a%20banner%20ad%20on%20Wedding%20Services%20World.',
  adsenseClient: 'ca-pub-2963238575333859',
  adsenseSlot: '8574392801',
  adsenseInFeedSlot: '',
  adsenseAutoAds: true,
  admobAppId: '',
  admobBannerId: '',
  admobInterstitialId: '',
};

export function isValidAdSenseClient(raw: string): boolean {
  return /^ca-pub-\d{8,20}$/.test((raw || '').trim());
}

export function isValidAdSenseSlot(raw: string): boolean {
  return /^\d{5,20}$/.test((raw || '').trim());
}

export function isValidAdMobAppId(raw: string): boolean {
  return /^ca-app-pub-\d{8,20}~\d{6,20}$/.test((raw || '').trim());
}

export function isValidAdMobUnitId(raw: string): boolean {
  return /^ca-app-pub-\d{8,20}\/\d{6,20}$/.test((raw || '').trim());
}

function sanitizeSafeUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '#';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed;
  }
  return '#';
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function ensureAdSenseHead(clientRaw: string, loadScript: boolean): void {
  const client = (clientRaw || '').trim();
  if (!isValidAdSenseClient(client)) return;

  // Site verification meta tag
  let meta = document.querySelector('meta[name="google-adsense-account"]') as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'google-adsense-account';
    document.head.appendChild(meta);
  }
  if (meta.content !== client) {
    meta.content = client;
  }

  if (!loadScript) return;

  const existingScript = document.querySelector(`script[data-adsense-client="${client}"]`);
  if (!existingScript) {
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    s.setAttribute('data-adsense-client', client);
    document.head.appendChild(s);
  }
}

/**
 * Ensures the Google AdSense account verification meta tag (and optional Auto Ads script)
 * is mounted cleanly in <head> when a real ca-pub-... ID is configured.
 */
export function useAdSenseHead(config: BannerAdConfig): void {
  const validClient = isValidAdSenseClient(config.adsenseClient);
  const shouldLoadScript = validClient && (config.adsenseAutoAds || (config.enabled && config.mode === 'adsense'));

  useEffect(() => {
    if (!validClient) return;
    ensureAdSenseHead(config.adsenseClient, shouldLoadScript);
  }, [validClient, shouldLoadScript, config.adsenseClient]);
}

interface BottomBannerAdProps {
  config: BannerAdConfig;
}

export const BottomBannerAd: React.FC<BottomBannerAdProps> = ({ config }) => {
  const [dismissed, setDismissed] = useState(false);
  const [imgError, setImgError] = useState(false);
  const adPushedRef = useRef<string>('');

  const isAdsenseReady =
    config.mode === 'adsense' &&
    isValidAdSenseClient(config.adsenseClient) &&
    isValidAdSenseSlot(config.adsenseSlot);

  useEffect(() => {
    setImgError(false);
  }, [config.imageUrl]);

  useEffect(() => {
    if (!config.enabled || dismissed || !isAdsenseReady) return;
    const client = config.adsenseClient.trim();
    const slot = config.adsenseSlot.trim();
    const key = `${client}:${slot}`;
    if (adPushedRef.current === key) return;

    ensureAdSenseHead(client, true);

    const timer = window.setTimeout(() => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        adPushedRef.current = key;
      } catch {
        // Ad blockers or preview sandbox may ignore push
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [config.enabled, dismissed, isAdsenseReady, config.adsenseClient, config.adsenseSlot]);

  if (!config.enabled || dismissed) return null;

  const safeLink = sanitizeSafeUrl(config.linkUrl || DEFAULT_BANNER_AD.linkUrl);
  const safeImg =
    config.imageUrl.trim().startsWith('https://') || config.imageUrl.trim().startsWith('http://')
      ? config.imageUrl.trim()
      : '';

  return (
    <aside
      aria-label="Advertisement Banner"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#FFF9EC] border-t-2 border-[#FFD700] shadow-[0_-4px_16px_rgba(0,0,0,0.18)]"
    >
      <div className="max-w-5xl mx-auto px-2 py-1.5 relative flex items-center justify-center min-h-[58px] max-h-[76px]">
        <span className="absolute top-0.5 left-2 text-[9px] font-extrabold uppercase tracking-wider text-[#7A5E50]">
          Ad
        </span>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ad band karein"
          className="absolute top-1 right-1.5 w-6 h-6 rounded-full bg-[#8B0000]/10 hover:bg-[#8B0000]/20 text-[#8B0000] text-[11px] font-black flex items-center justify-center z-10"
        >
          ✕
        </button>

        {isAdsenseReady ? (
          <div className="w-full max-w-[728px] overflow-hidden flex items-center justify-center pt-2">
            <ins
              className="adsbygoogle"
              style={{ display: 'inline-block', width: '100%', height: '50px' }}
              data-ad-client={config.adsenseClient.trim()}
              data-ad-slot={config.adsenseSlot.trim()}
            />
          </div>
        ) : config.mode === 'sponsor' && safeImg && !imgError ? (
          <a
            href={safeLink}
            target={safeLink.startsWith('http') ? '_blank' : undefined}
            rel={safeLink.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="w-full max-w-[728px] h-[54px] mt-1 flex items-center justify-center overflow-hidden rounded-md"
          >
            <img
              src={safeImg}
              alt={config.title || 'Sponsored Banner'}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover rounded-md"
            />
          </a>
        ) : (
          <a
            href={safeLink}
            target={safeLink.startsWith('http') ? '_blank' : undefined}
            rel={safeLink.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="w-full max-w-[780px] pr-7 pl-5 flex items-center justify-between gap-2 bg-gradient-to-r from-[#8B0000] via-[#6A0000] to-[#8B0000] text-[#FFD700] rounded-lg px-3 py-1.5 min-h-[48px] shadow-xs"
          >
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black truncate leading-tight">
                📢 {config.title || DEFAULT_BANNER_AD.title}
              </div>
              <div className="text-[10px] sm:text-xs text-[#FFF9EC] truncate leading-tight">
                {config.subtitle || DEFAULT_BANNER_AD.subtitle}
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 bg-[#00A651] text-white text-[10px] sm:text-xs font-extrabold rounded-md whitespace-nowrap">
              Book Ad
            </span>
          </a>
        )}
      </div>
    </aside>
  );
};

interface InFeedAdProps {
  config: BannerAdConfig;
}

/**
 * Optional responsive in-feed Google AdSense display slot rendered on the home page
 * only when AdSense mode is active and both Client ID and In-Feed Slot ID are valid.
 */
export const InFeedAd: React.FC<InFeedAdProps> = ({ config }) => {
  const adPushedRef = useRef<string>('');

  const isReady =
    config.enabled &&
    config.mode === 'adsense' &&
    isValidAdSenseClient(config.adsenseClient) &&
    isValidAdSenseSlot(config.adsenseInFeedSlot);

  useEffect(() => {
    if (!isReady) return;
    const client = config.adsenseClient.trim();
    const slot = config.adsenseInFeedSlot.trim();
    const key = `${client}:${slot}`;
    if (adPushedRef.current === key) return;

    ensureAdSenseHead(client, true);

    const timer = window.setTimeout(() => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        adPushedRef.current = key;
      } catch {
        // Ignore in preview/ad-blocked environments
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [isReady, config.adsenseClient, config.adsenseInFeedSlot]);

  if (!isReady) return null;

  return (
    <div
      aria-label="Sponsored Display Ad"
      className="bg-white/90 border border-[#8B0000]/12 rounded-2xl p-2 sm:p-3 shadow-xs text-center overflow-hidden"
    >
      <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#7A5E50] mb-1">
        Advertisement
      </span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={config.adsenseClient.trim()}
        data-ad-slot={config.adsenseInFeedSlot.trim()}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
