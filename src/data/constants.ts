export type LISTING = any;
export const CATEGORIES: any[] = [];
export const PAKISTAN_CITIES: any[] = [];
export const MAX_LISTINGS_PER_USER = 10;
export const STORAGE_KEYS: any = new Proxy({}, { get: (_t, p) => String(p) });
export const cleanPakNumber = (v: any) => String(v ?? '').replace(/\D/g, '');
export const dedupeAdNumber = (v: any) => cleanPakNumber(v);
export const formatVipCooldown = (_v?: any) => '';
export const getCategoryEmoji = (_v?: any) => '💍';
export const getShopLabel = (v?: any) => String(v ?? '');
export const getVipCooldownRemainingMs = (_v?: any) => 0;
export const parseServiceResponse = (v: any) => v;
export const readStorage = (k: string, fallback?: any) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
};
export const writeStorage = (k: string, v: any) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};
export const sanitizeMapUrl = (v: any) => String(v ?? '');
