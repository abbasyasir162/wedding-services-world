// Subtle, pleasant Web Audio API UI sound engine (zero external audio files, works offline)

export type SoundKind =
  | 'tap'
  | 'nav'
  | 'category'
  | 'call'
  | 'whatsapp'
  | 'chat'
  | 'location'
  | 'share'
  | 'download'
  | 'login'
  | 'logout'
  | 'select'
  | 'submit'
  | 'edit'
  | 'delete'
  | 'modal';

const SOUND_STORAGE_KEY = 'wsw_sound_enabled';

// Warm major pentatonic / royal scale notes (Hz) so each of the 20 wedding categories has its own gentle chime
const CATEGORY_FREQUENCIES: Record<string, number> = {
  'shadi-hall': 523.25,     // C5
  'dhol-wala': 587.33,      // D5
  'qawwali-night': 659.25,  // E5
  'band-baja': 698.46,      // F5
  'rent-a-car': 783.99,     // G5
  'movie-maker': 880.0,     // A5
  'mehndi-wali': 987.77,    // B5
  'beauty-parlour': 1046.5, // C6
  'tent-service': 440.0,    // A4
  'dj-sound': 493.88,       // B4
  'shadi-card': 554.37,     // C#5
  decoration: 622.25,       // D#5
  atishbazi: 739.99,        // F#5
  'waiter-service': 392.0,  // G4
  'dance-group': 830.61,    // G#5
  'safai-wala': 349.23,     // F4
  'dancing-ghoray': 659.25, // E5 (paired with harmonic below)
  bagi: 587.33,             // D5 (paired with harmonic)
  'limousine-car': 523.25,  // C5 (warm low-mid chord)
  salon: 466.16,            // A#4
};

let audioCtx: AudioContext | null = null;
let cachedEnabled: boolean | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (cachedEnabled !== null) return cachedEnabled;
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    cachedEnabled = saved === null ? true : saved !== '0';
  } catch {
    cachedEnabled = true;
  }
  return cachedEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  if (enabled) {
    playTone(587.33, 0.09, 'sine', 0.055, 0);
    playTone(880.0, 0.14, 'sine', 0.05, 0.055);
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.06,
  delay = 0,
  endFreq?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore autoplay / audio errors gracefully
  }
}

function hashCategoryId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 12;
  }
  const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66];
  return scale[h];
}

export function playSound(kind: SoundKind, detail?: string): void {
  if (!isSoundEnabled()) return;
  switch (kind) {
    case 'tap':
      playTone(540, 0.06, 'sine', 0.04, 0, 480);
      break;
    case 'select':
      playTone(620, 0.07, 'triangle', 0.045, 0, 720);
      break;
    case 'nav':
      playTone(440, 0.08, 'sine', 0.045, 0);
      playTone(659.25, 0.12, 'sine', 0.04, 0.045);
      break;
    case 'category': {
      const key = (detail || '').toLowerCase();
      const base = CATEGORY_FREQUENCIES[key] || hashCategoryId(key || 'cat');
      // Subtle warm harmonic variation so every single category sounds distinct
      const isSecondGroup =
        key === 'dancing-ghoray' || key === 'bagi' || key === 'limousine-car' || key === 'salon';
      playTone(base, 0.12, isSecondGroup ? 'triangle' : 'sine', 0.052, 0);
      playTone(base * (isSecondGroup ? 1.25 : 1.5), 0.14, 'sine', 0.025, 0.04);
      break;
    }
    case 'call':
      playTone(660, 0.08, 'sine', 0.05, 0);
      playTone(880, 0.1, 'sine', 0.045, 0.08);
      break;
    case 'whatsapp':
      playTone(520, 0.07, 'sine', 0.055, 0, 680);
      playTone(760, 0.11, 'sine', 0.05, 0.065, 860);
      break;
    case 'chat':
      playTone(740, 0.08, 'sine', 0.048, 0, 820);
      playTone(987.77, 0.12, 'sine', 0.038, 0.05);
      break;
    case 'location':
      playTone(580, 0.08, 'sine', 0.045, 0, 820);
      playTone(440, 0.12, 'sine', 0.032, 0.06, 392);
      break;
    case 'share':
      playTone(587.33, 0.08, 'sine', 0.042, 0);
      playTone(739.99, 0.08, 'sine', 0.04, 0.045);
      playTone(987.77, 0.14, 'sine', 0.04, 0.09);
      break;
    case 'download':
      playTone(784, 0.09, 'sine', 0.045, 0);
      playTone(659.25, 0.09, 'sine', 0.042, 0.06);
      playTone(523.25, 0.15, 'sine', 0.045, 0.12);
      break;
    case 'login':
      playTone(523.25, 0.1, 'sine', 0.048, 0);
      playTone(659.25, 0.12, 'sine', 0.048, 0.055);
      playTone(783.99, 0.16, 'sine', 0.045, 0.11);
      break;
    case 'logout':
      playTone(659.25, 0.09, 'sine', 0.04, 0);
      playTone(493.88, 0.14, 'sine', 0.04, 0.065);
      break;
    case 'submit':
      playTone(523.25, 0.09, 'triangle', 0.048, 0);
      playTone(659.25, 0.09, 'triangle', 0.048, 0.06);
      playTone(1046.5, 0.18, 'sine', 0.052, 0.12);
      break;
    case 'edit':
      playTone(600, 0.065, 'triangle', 0.045, 0, 540);
      break;
    case 'delete':
      playTone(300, 0.09, 'sine', 0.048, 0, 200);
      break;
    case 'modal':
      playTone(480, 0.075, 'sine', 0.036, 0, 620);
      break;
  }
}
