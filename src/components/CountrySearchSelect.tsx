import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CountryOption } from '../data/global';

interface CountrySearchSelectProps {
  countries: CountryOption[];
  value: string; // ISO2 code, or '' when allowAll
  onChange: (countryCode: string) => void;
  allowAll?: boolean;
  allLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  notFoundLabel?: string;
  showDialCode?: boolean;
  id?: string;
  className?: string;
  buttonClassName?: string;
}

export const CountrySearchSelect: React.FC<CountrySearchSelectProps> = ({
  countries,
  value,
  onChange,
  allowAll = false,
  allLabel = 'All Countries',
  placeholder = 'Select country...',
  searchPlaceholder = 'Search country or code...',
  notFoundLabel = 'No matching country found',
  showDialCode = false,
  id,
  className = '',
  buttonClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const selected = useMemo(
    () => (value ? countries.find((c) => c.code === value) : undefined),
    [countries, value]
  );

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, '');
    if (!q) return countries;
    const prefixMatches: CountryOption[] = [];
    const partialMatches: CountryOption[] = [];
    for (const c of countries) {
      const nameLower = c.name.toLowerCase();
      const codeLower = c.code.toLowerCase();
      const dial = c.dialCode || '';
      // Helpful aliases for quick search
      const isAliasMatch =
        (q === 'uk' && c.code === 'GB') ||
        (q === 'usa' && c.code === 'US') ||
        (q === 'uae' && c.code === 'AE') ||
        (q === 'ksa' && c.code === 'SA') ||
        (q === 'pak' && c.code === 'PK');
      if (nameLower.startsWith(q) || codeLower === q || dial === q || isAliasMatch) {
        prefixMatches.push(c);
      } else if (nameLower.includes(q) || codeLower.includes(q) || (dial && dial.includes(q))) {
        partialMatches.push(c);
      }
    }
    return [...prefixMatches, ...partialMatches];
  }, [countries, query]);

  const displayLabel = selected
    ? `${selected.flag} ${selected.name}${showDialCode && selected.dialCode ? ` (+${selected.dialCode})` : ''}`
    : allowAll
    ? `🌍 ${allLabel}`
    : `🌍 ${placeholder}`;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        id={id}
        onClick={() => {
          setOpen((prev) => !prev);
          setQuery('');
        }}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm font-semibold text-[#2A1810] shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] transition-colors ${
          buttonClassName || 'bg-white border border-[#8B0000]/30 hover:border-[#8B0000]'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={`truncate ${!selected && !allowAll ? 'text-[#7A5E50]' : ''}`}>
          {displayLabel}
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
              placeholder={`${searchPlaceholder} (${countries.length})`}
              className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#8B0000]/30 rounded-lg focus:outline-none focus:border-[#8B0000]"
            />
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-[#8B0000]/10">
            {allowAll && !query.trim() && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 text-left text-sm font-semibold min-h-[42px] flex items-center justify-between transition-colors ${
                  value === '' ? 'bg-[#FFD700]/30 text-[#8B0000]' : 'hover:bg-[#FFF9EC] text-[#2A1810]'
                }`}
              >
                <span>🌍 {allLabel}</span>
                {value === '' && <span className="text-xs">✓</span>}
              </button>
            )}
            {filteredCountries.length === 0 ? (
              <div className="p-3 text-center text-xs text-[#7A5E50]">{notFoundLabel}</div>
            ) : (
              filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    onChange(c.code);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 text-left text-sm min-h-[42px] flex items-center justify-between gap-2 transition-colors ${
                    value === c.code
                      ? 'bg-[#8B0000] text-[#FFD700] font-semibold'
                      : 'hover:bg-[#FFF9EC] text-[#2A1810]'
                  }`}
                >
                  <span className="truncate">
                    {c.flag} {c.name}
                    {showDialCode && c.dialCode ? (
                      <span className={`ml-1.5 text-xs ${value === c.code ? 'text-[#FFD700]/90' : 'text-[#7A5E50]'}`}>
                        +{c.dialCode}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 flex items-center gap-1.5">
                    {c.cityCount ? (
                      <span className={`text-[10px] font-bold ${value === c.code ? 'text-[#FFD700]/80' : 'text-[#7A5E50]'}`}>
                        {c.cityCount.toLocaleString()}
                      </span>
                    ) : null}
                    {value === c.code && <span className="text-xs">✓</span>}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
