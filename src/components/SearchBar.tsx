import { useEffect, useRef } from 'react';
import { AlertTriangle, Search, X } from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../lib/normalize';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  wasTruncated: boolean;
  originalLength: number;
}

export function SearchBar({
  value,
  onChange,
  wasTruncated,
  originalLength,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && value.length > 0) {
              onChange('');
            }
          }}
          placeholder="Search by company name, former name, or CIN…"
          aria-label="Search companies by name, former name, or company number"
          autoComplete="off"
          spellCheck={false}
          className="h-13 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-12 text-[15px] text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-4 focus:ring-blue-100 sm:h-14 sm:pr-16 sm:text-base"
        />

        <div className="absolute right-3 flex items-center gap-1.5">
          {value.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Clear search"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          ) : (
            <kbd
              className="hidden items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500 sm:inline-flex"
              title="Press / to focus search"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {wasTruncated && (
        <div
          role="status"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            Long input detected ({originalLength.toLocaleString('en-IN')} characters). Only the
            first {MAX_QUERY_LENGTH} characters are used for matching so search stays instant.
          </span>
        </div>
      )}
    </div>
  );
}
