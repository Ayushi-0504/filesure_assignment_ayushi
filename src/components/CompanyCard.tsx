import { useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  History,
  Layers,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatIndianCapitalCompact,
  splitHighlightSegments,
} from '../lib/format';
import type { SearchResultItem } from '../types/company';
import { StatusBadge } from './StatusBadge';

interface CompanyCardProps {
  item: SearchResultItem;
  onOpenDetail: (item: SearchResultItem) => void;
}

function HighlightedText({
  text,
  terms,
  oldStyle = false,
}: {
  text: string;
  terms: string[];
  oldStyle?: boolean;
}) {
  const segments = splitHighlightSegments(text, terms);
  return (
    <>
      {segments.map((seg, i) =>
        seg.highlighted ? (
          <mark
            key={i}
            className={oldStyle ? 'fs-mark-old' : 'fs-mark'}
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

export function CompanyCard({ item, onOpenDetail }: CompanyCardProps) {
  const [copied, setCopied] = useState(false);
  const { company, matchField, matchKind, matchLabel, highlightTerms } = item;

  const isFormerMatch = matchField === 'old_name';
  const isCinMatch = matchField === 'cin';
  const isFuzzyMatch =
    matchKind === 'fuzzy_name' || matchKind === 'fuzzy_old_name';
  const isPartialMatch =
    matchKind === 'partial_name' || matchKind === 'partial_old_name';

  const handleCopyCin = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback for restricted clipboard contexts
      const el = document.createElement('textarea');
      el.value = company.companyNumber;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <article
      onClick={() => onOpenDetail(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail(item);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${company.name}, ${company.state}, ${company.status}`}
      className={`group relative cursor-pointer rounded-xl border bg-white p-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:p-5 ${
        isFormerMatch
          ? 'border-amber-200/90 hover:border-amber-300 hover:shadow-sm'
          : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
      }`}
    >
      {/* Top row: Company name + Status + Entity type */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-[#1D4ED8] sm:text-base">
              <HighlightedText
                text={company.name}
                terms={matchField === 'name' ? highlightTerms : []}
              />
            </h2>
            <span className="inline-flex shrink-0 items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              {company.cinDecoded.entityTypeCode === 'PLC' ? 'Public' : 'Private'}
            </span>
          </div>

          {/* Provenance & twin badges row */}
          {(matchLabel || item.sameNameInStateCount > 1 || item.twinCountInResultSet > 1) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {matchLabel && (
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    isFormerMatch
                      ? 'bg-amber-100 text-amber-900'
                      : isCinMatch
                        ? 'bg-indigo-50 text-indigo-800'
                        : isFuzzyMatch
                          ? 'bg-sky-50 text-sky-800'
                          : isPartialMatch
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-blue-50 text-blue-800'
                  }`}
                >
                  {matchLabel}
                </span>
              )}

              {item.sameNameInStateCount > 1 ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  <Layers className="h-3 w-3 text-slate-400" />
                  <span>
                    {item.sameNameInStateCount} identical names in {company.state}
                  </span>
                </span>
              ) : (
                item.twinCountInResultSet > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <Layers className="h-3 w-3 text-slate-400" />
                    <span>{item.twinCountInResultSet} similar names</span>
                  </span>
                )
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <StatusBadge status={company.status} />
          <ChevronRight
            className="hidden h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500 sm:block"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Former name line */}
      {company.oldName && (
        <div
          className={`mt-2.5 flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
            isFormerMatch
              ? 'border border-amber-200 bg-amber-50/90 text-amber-950'
              : 'bg-slate-50 text-slate-600'
          }`}
        >
          <History
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isFormerMatch ? 'text-amber-600' : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <span className="break-words">
            <span className="font-medium">Formerly: </span>
            <HighlightedText
              text={company.oldName}
              terms={isFormerMatch ? highlightTerms : []}
              oldStyle
            />
          </span>
        </div>
      )}

      {/* Disambiguation metadata grid: CIN, State, Incorporated, Paid-up Capital */}
      <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-slate-100 pt-3 md:grid-cols-[1.5fr_1.05fr_0.9fr_0.85fr] md:gap-x-5 md:gap-y-0">
        <div className="col-span-2 md:col-span-1">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            CIN
          </dt>
          <dd className="mt-0.5 flex items-center gap-1.5">
            <span className="whitespace-nowrap font-mono text-[12.5px] font-medium tracking-tight text-slate-800 md:text-[12px]">
              <HighlightedText
                text={company.companyNumber}
                terms={isCinMatch ? highlightTerms : []}
              />
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.companyNumber}`}
              title={copied ? 'Copied!' : 'Copy CIN'}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            State / RoC
          </dt>
          <dd className="mt-0.5 text-[13px] font-medium text-slate-800">
            {company.state}{' '}
            <span className="font-mono text-[11px] font-normal text-slate-400">
              {company.cinDecoded.stateCode}
            </span>
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Incorporated
          </dt>
          <dd className="mt-0.5 tabular-nums text-[13px] font-medium text-slate-800">
            {formatDisplayDate(company.incorporated)}
          </dd>
        </div>

        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Paid-up Capital
          </dt>
          <dd
            className="mt-0.5 tabular-nums text-[13px] font-medium text-slate-800"
            title={`₹${company.paidUpCapitalInr.toLocaleString('en-IN')}`}
          >
            {formatIndianCapitalCompact(company.paidUpCapitalInr)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
