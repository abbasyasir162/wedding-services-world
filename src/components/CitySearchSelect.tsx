import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PAKISTAN_CITIES } from '../data/constants';
import { getCachedCountryCities, loadCountryCities } from '../data/global';

const MAX_VISIBLE_CITIES = 120;

interface CitySearchSelectProps {
  value: string;
  onChange: (city: string) => void;
  countryCode?: string;
  cities?: string[];
  flag?: string;
  placeholder?: string;
  allowAll?: boolean;
  allLabel?: string;
  searchPlaceholder?: string;
  notFoundLabel?: string;
  addPrefix?: string;
  id?: string;
  className?: string;
  buttonClassName?: string;
}

export const CitySearchSelect: React.FC<CitySearchSelectProps> = ({
  value,
  onChange,
  countryCode,
  cities,
  flag = '🌍',
  placeholder = 'Select city...',
  allowAll = false,
  allLabel = 'All Cities',
  searchPlaceholder = 'Type city name...',
  notFoundLabel = 'City not in list',
  addPrefix = 'Add',
  id,
  className = '',
  buttonClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remoteCities, setRemoteCities] = useState<string[] | null>(() =>
    countryCode ? getCachedCountryCities(countryCode) || null : null
  );
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Lazy-load full city list for the selected country (cached in memory + SW for offline use)
  useEffect(() => {
    const code = (countryCode || '').trim().toUpperCase();
    if (!code || code === 'OTHER') {
      setRemoteCities(null);
      setLoading(false);
      return;
    }
    const cached = getCachedCountryCities(code);
    if (cached) {
      setRemoteCities(cached);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    loadCountryCities(code).then((list) => {
      if (cancelled) return;
      setRemoteCities(list.length > 0 ? list : null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  const cityList = useMemo(() => {
    if (remoteCities && remoteCities.length > 0) return remoteCities;
    if (cities && cities.length > 0) return cities;
    if (!countryCode || countryCode.toUpperCase() === 'PK') return PAKISTAN_CITIES;
    return [];
  }, [remoteCities, cities, countryCode]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const { visibleCities, totalMatches } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        visibleCities: cityList.slice(0, MAX_VISIBLE_CITIES),
        totalMatches: cityList.length,
      };
    }
    const prefix: string[] = [];
    const partial: string[] = [];
    for (const c of cityList) {
      const lower = c.toLowerCase();
      if (lower.startsWith(q)) {
        prefix.push(c);
      } else if (lower.includes(q)) {
        partial.push(c);
      }
    }
    const combined = [...prefix, ...partial];
    return {
      visibleCities: combined.slice(0, MAX_VISIBLE_CITIES),
      totalMatches: combined.length,
    };
  }, [cityList, query]);

  const displayLabel = value ? value : allowAll ? allLabel : placeholder;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        id={id}
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm font-medium text-[#2A1810] shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] transition-colors ${
          buttonClassName || 'bg-white border border-[#8B0000]/30 hover:border-[#8B0000]'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={`truncate ${!value && !allowAll ? 'text-[#7A5E50]' : ''}`}>
          📍 {displayLabel}
        </span>
        <span className="shrink-0 text-xs text-[#8B0000]">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 mt-1 z-50 bg-white border-2 border-[#8B0000] rounded-xl shadow-xl overflow-hidden"
          role="listbox"
        >
          <div className="p-2 bg-[#FFF9EC] border-b border-[#8B0000]/15">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                cityList.length > 0
                  ? `${searchPlaceholder} (${cityList.length.toLocaleString()})`
                  : searchPlaceholder
              }
              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#8B0000]/30 rounded-lg focus:outline-none focus:border-[#8B0000]"
            />
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-[#8B0000]/10">
            {allowAll && !query.trim() && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 text-left text-sm font-semibold min-h-[42px] transition-colors ${
                  value === '' ? 'bg-[#FFD700]/30 text-[#8B0000]' : 'hover:bg-[#FFF9EC] text-[#2A1810]'
                }`}
              >
                {flag} {allLabel}
              </button>
            )}
            {loading && cityList.length === 0 ? (
              <div className="p-3 text-center text-xs font-semibold text-[#7A5E50]">
                Loading cities...
              </div>
            ) : visibleCities.length === 0 ? (
              <div className="p-2 text-center space-y-2">
                <div className="text-xs text-[#7A5E50]">{notFoundLabel}</div>
                {query.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(query.trim());
                      setOpen(false);
                    }}
                    className="w-full px-3 py-2 bg-[#00A651] text-white text-xs font-bold rounded-lg min-h-[40px]"
                  >
                    ➕ {addPrefix} &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
              </div>
            ) : (
              <>
                {visibleCities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      onChange(city);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 text-left text-sm min-h-[42px] flex items-center justify-between transition-colors ${
                      value === city
                        ? 'bg-[#8B0000] text-[#FFD700] font-semibold'
                        : 'hover:bg-[#FFF9EC] text-[#2A1810]'
                    }`}
                  >
                    <span>{city}</span>
                    {value === city && <span className="text-xs">✓</span>}
                  </button>
                ))}
                {totalMatches > MAX_VISIBLE_CITIES && (
                  <div className="px-3 py-2 text-center text-[11px] font-semibold text-[#7A5E50] bg-[#FFF9EC]">
                    Showing {MAX_VISIBLE_CITIES} of {totalMatches.toLocaleString()} cities — type to search all
                  </div>
                )}
                {query.trim().length >= 2 &&
                  !visibleCities.some((c) => c.toLowerCase() === query.trim().toLowerCase()) && (
                    <div className="p-2 bg-[#FFF9EC]">
                      <button
                        type="button"
                        onClick={() => {
                          onChange(query.trim());
                          setOpen(false);
                        }}
                        className="w-full px-3 py-2 bg-[#00A651] text-white text-xs font-bold rounded-lg min-h-[38px]"
                      >
                        ➕ {addPrefix} &ldquo;{query.trim()}&rdquo;
                      </button>
                    </div>
                  )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
