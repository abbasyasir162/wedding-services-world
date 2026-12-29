import React, { useState } from 'react';

interface CategoryVisualProps {
  categoryId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const PHOTO_MAP: Record<string, string> = {
  'shadi-hall': '/assets/categories/shadi-hall.jpg',
  'dhol-wala': '/assets/categories/dhol-wala.jpg',
  'qawwali-night': '/assets/categories/qawwali-night.jpg',
  'band-baja': '/assets/categories/band-baja.jpg',
  'rent-a-car': '/assets/categories/rent-a-car.jpg',
  'movie-maker': '/assets/categories/photographer.jpg',
  'mehndi-wali': '/assets/categories/mehndi-wali.jpg',
  'beauty-parlour': '/assets/categories/beauty-parlour.jpg',
  'tent-service': '/assets/categories/tent-service.jpg',
  'dj-sound': '/assets/categories/dj-sound.jpg',
  'shadi-card': '/assets/categories/shadi-card.jpg',
  decoration: '/assets/categories/decoration.jpg',
  atishbazi: '/assets/categories/atishbazi.jpg',
  'waiter-service': '/assets/categories/waiter-service.jpg',
  'dance-group': '/assets/categories/dance-group.jpg?v=2',
  'safai-wala': '/assets/categories/safai-wala.jpg',
  'dancing-ghoray': '/assets/categories/dancing-ghoray.jpg',
  bagi: '/assets/categories/bagi.jpg',
  'limousine-car': '/assets/categories/limousine-car.jpg',
  salon: '/assets/categories/salon.jpg',
};

const GRADIENT_MAP: Record<string, string> = {
  'shadi-hall': 'from-[#8B0000] via-[#5C0000] to-[#A52A2A]',
  'dhol-wala': 'from-[#9A1B0C] via-[#660000] to-[#C2410C]',
  'qawwali-night': 'from-[#5B0E2D] via-[#3A001E] to-[#8B0000]',
  'band-baja': 'from-[#7C2D12] via-[#8B0000] to-[#B45309]',
  'rent-a-car': 'from-[#1E293B] via-[#450A0A] to-[#8B0000]',
  'movie-maker': 'from-[#1F2937] via-[#5C0000] to-[#7F1D1D]',
  'mehndi-wali': 'from-[#7F1D1D] via-[#5C0000] to-[#065F46]',
  'beauty-parlour': 'from-[#831843] via-[#5C0000] to-[#9D174D]',
  'tent-service': 'from-[#7C2D12] via-[#8B0000] to-[#92400E]',
  'dj-sound': 'from-[#312E81] via-[#5C0000] to-[#8B0000]',
  'shadi-card': 'from-[#881337] via-[#5C0000] to-[#9F1239]',
  decoration: 'from-[#991B1B] via-[#5C0000] to-[#B91C1C]',
  atishbazi: 'from-[#1E1B4B] via-[#5C0000] to-[#7C2D12]',
  'waiter-service': 'from-[#450A0A] via-[#7F1D1D] to-[#78350F]',
  'dance-group': 'from-[#86198F] via-[#5C0000] to-[#9D174D]',
  'safai-wala': 'from-[#065F46] via-[#047857] to-[#115E59]',
  'dancing-ghoray': 'from-[#713F12] via-[#5C0000] to-[#92400E]',
  bagi: 'from-[#7C2D12] via-[#450A0A] to-[#A16207]',
  'limousine-car': 'from-[#111827] via-[#3B0A0A] to-[#7F1D1D]',
  salon: 'from-[#1E293B] via-[#5C0000] to-[#374151]',
};

function renderCustomSvg(id: string) {
  switch (id) {
    case 'qawwali-night':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <rect x="24" y="10" width="16" height="26" rx="8" fill="#FFD700" />
          <path d="M27 18h10M27 23h10M27 28h10" stroke="#5C0000" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 28c0 8.5 6.3 15 14 15s14-6.5 14-15" stroke="#FFD700" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 43v9M23 52h18" stroke="#FFD700" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="14" cy="18" r="2.5" fill="#FFF9EC" />
          <circle cx="50" cy="18" r="2.5" fill="#FFF9EC" />
        </svg>
      );
    case 'band-baja':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M12 36l24-6 14-12v28L36 34 12 38v-2z" fill="#FFD700" stroke="#FFF9EC" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="22" y="25" width="4" height="9" rx="1" fill="#FFF9EC" />
          <rect x="28" y="24" width="4" height="9" rx="1" fill="#FFF9EC" />
          <path d="M10 34v8" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" />
          <circle cx="54" cy="20" r="2.5" fill="#FFD700" />
          <circle cx="56" cy="32" r="2" fill="#FFF9EC" />
          <circle cx="54" cy="44" r="2.5" fill="#FFD700" />
        </svg>
      );
    case 'rent-a-car':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M12 36l5-12c1-2.5 3.5-4 6-4h18c2.5 0 5 1.5 6 4l5 12" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="8" y="34" width="48" height="13" rx="4" fill="#FFD700" />
          <path d="M19 32l3.5-8h19l3.5 8H19z" fill="#5C0000" />
          <circle cx="19" cy="47" r="5" fill="#FFF9EC" stroke="#5C0000" strokeWidth="2.5" />
          <circle cx="45" cy="47" r="5" fill="#FFF9EC" stroke="#5C0000" strokeWidth="2.5" />
          <rect x="13" y="38" width="6" height="3" rx="1.5" fill="#FFF9EC" />
          <rect x="45" y="38" width="6" height="3" rx="1.5" fill="#FFF9EC" />
        </svg>
      );
    case 'tent-service':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M32 10L6 48h52L32 10z" fill="#FFD700" />
          <path d="M32 10L20 48h24L32 10z" fill="#FFF9EC" />
          <path d="M32 28L25 48h14L32 28z" fill="#5C0000" />
          <path d="M32 6v6" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 6l7 3-7 3" fill="#FFD700" />
          <path d="M4 48h56" stroke="#FFF9EC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'dj-sound':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M14 34v-4c0-9.9 8.1-18 18-18s18 8.1 18 18v4" stroke="#FFD700" strokeWidth="4" strokeLinecap="round" />
          <rect x="10" y="31" width="10" height="19" rx="4" fill="#FFD700" />
          <rect x="44" y="31" width="10" height="19" rx="4" fill="#FFD700" />
          <path d="M25 44v-7M30 46V31M35 44v-9M40 42v-4" stroke="#FFF9EC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'shadi-card':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <rect x="9" y="16" width="46" height="34" rx="4" fill="#FFD700" />
          <path d="M11 19l21 17 21-17" stroke="#5C0000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 37c-3.2-2.6-6-5.2-6-8 0-1.9 1.5-3.4 3.4-3.4 1.2 0 2.1.6 2.6 1.5.5-.9 1.4-1.5 2.6-1.5 1.9 0 3.4 1.5 3.4 3.4 0 2.8-2.8 5.4-6 8z" fill="#8B0000" />
        </svg>
      );
    case 'atishbazi':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M32 8v10M32 46v10M8 32h10M46 32h10M15 15l7 7M42 42l7 7M49 15l-7 7M22 42l-7 7" stroke="#FFD700" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="32" cy="32" r="5" fill="#FFF9EC" />
          <circle cx="20" cy="12" r="2.2" fill="#FFF9EC" />
          <circle cx="46" cy="13" r="2.2" fill="#FFF9EC" />
          <circle cx="52" cy="40" r="2.2" fill="#FFF9EC" />
          <circle cx="12" cy="42" r="2.2" fill="#FFF9EC" />
        </svg>
      );
    case 'waiter-service':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <circle cx="32" cy="19" r="3.5" fill="#FFD700" />
          <path d="M12 42c0-11 9-20 20-20s20 9 20 20H12z" fill="#FFD700" />
          <path d="M22 36c1.5-5 5-8 10-8" stroke="#FFF9EC" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="7" y="43" width="50" height="5" rx="2.5" fill="#FFF9EC" />
        </svg>
      );
    case 'dance-group':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <circle cx="32" cy="15" r="5" fill="#FFD700" />
          <path d="M22 25l10 6 10-9" stroke="#FFF9EC" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32 28l-11 20h22L32 28z" fill="#FFD700" />
          <path d="M27 48l-3 7M37 48l3 7" stroke="#FFF9EC" strokeWidth="3" strokeLinecap="round" />
          <circle cx="15" cy="19" r="2.2" fill="#FFD700" />
          <circle cx="49" cy="15" r="2.2" fill="#FFD700" />
        </svg>
      );
    case 'safai-wala':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M40 10L28 36" stroke="#FFD700" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M18 35l19 8-6 11-18-8 5-11z" fill="#FFD700" />
          <path d="M17 44l10 4M22 46l-2 5M27 48l-2 5" stroke="#065F46" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M47 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#FFF9EC" />
          <path d="M16 18l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5L11 23l3.5-1.5L16 18z" fill="#FFD700" />
        </svg>
      );
    case 'dancing-ghoray':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M18 52c0-10 4-18 10-24-3-4-2-10 2-14l4 4c4-2 9-2 13 1l-3 5 4 6c-3 2-7 1-10-2-2 4-4 8-3 14l4 10H18z" fill="#FFD700" />
          <path d="M29 18l4-4 4 4" stroke="#FFF9EC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="38" cy="21" r="1.8" fill="#5C0000" />
          <path d="M14 52h36" stroke="#FFF9EC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'bagi':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M14 34c0-10 7-18 18-18s18 8 18 18v7H14v-7z" fill="#FFD700" />
          <rect x="22" y="24" width="20" height="10" rx="2" fill="#5C0000" />
          <circle cx="21" cy="46" r="7" fill="none" stroke="#FFF9EC" strokeWidth="3.5" />
          <circle cx="43" cy="46" r="7" fill="none" stroke="#FFF9EC" strokeWidth="3.5" />
          <path d="M21 46h0M43 46h0" stroke="#FFD700" strokeWidth="4" strokeLinecap="round" />
          <path d="M50 38h7" stroke="#FFD700" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'limousine-car':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M8 34l4-8h40l4 8" stroke="#FFD700" strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="4" y="34" width="56" height="11" rx="4" fill="#FFD700" />
          <rect x="16" y="28" width="9" height="5" rx="1" fill="#FFF9EC" />
          <rect x="28" y="28" width="9" height="5" rx="1" fill="#FFF9EC" />
          <rect x="40" y="28" width="9" height="5" rx="1" fill="#FFF9EC" />
          <circle cx="15" cy="46" r="4.5" fill="#FFF9EC" stroke="#5C0000" strokeWidth="2.2" />
          <circle cx="49" cy="46" r="4.5" fill="#FFF9EC" stroke="#5C0000" strokeWidth="2.2" />
        </svg>
      );
    case 'salon':
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <circle cx="18" cy="44" r="7" fill="none" stroke="#FFD700" strokeWidth="3.8" />
          <circle cx="46" cy="44" r="7" fill="none" stroke="#FFD700" strokeWidth="3.8" />
          <path d="M23 39L42 13M41 39L22 13" stroke="#FFF9EC" strokeWidth="3.8" strokeLinecap="round" />
          <circle cx="32" cy="28" r="3" fill="#FFD700" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-3/5 h-3/5" fill="none" aria-hidden="true">
          <path d="M32 10l6.5 13.5L53 25.5 42.5 36 45 50.5 32 43.5 19 50.5 21.5 36 11 25.5l14.5-2L32 10z" fill="#FFD700" />
        </svg>
      );
  }
}

export const CategoryVisual: React.FC<CategoryVisualProps> = ({
  categoryId,
  name,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = PHOTO_MAP[categoryId];
  const gradient = GRADIENT_MAP[categoryId] || 'from-[#8B0000] to-[#5C0000]';

  const sizeClasses =
    size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20'
      : size === 'sm'
        ? 'w-10 h-10'
        : 'w-12 h-12 sm:w-16 sm:h-16';

  if (photoSrc && !imgFailed) {
    return (
      <div
        className={`${sizeClasses} rounded-full p-[2px] bg-gradient-to-br from-[#FFD700] via-[#FFF3B0] to-[#D49B00] shadow-md ring-2 ring-[#8B0000]/70 shrink-0 overflow-hidden`}
      >
        <img
          src={photoSrc}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full rounded-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-full p-[2px] bg-gradient-to-br from-[#FFD700] via-[#FFF3B0] to-[#D49B00] shadow-md ring-2 ring-[#8B0000]/70 shrink-0`}
    >
      <div
        className={`w-full h-full rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center`}
      >
        {renderCustomSvg(categoryId)}
      </div>
    </div>
  );
};
