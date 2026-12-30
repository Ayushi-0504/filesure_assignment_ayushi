import { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  Layers,
  MapPin,
  X,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatIndianCapitalCompact,
  formatIndianCapitalExact,
  getCompanyAgeLabel,
} from '../lib/format';
import { findSimilarCompanies } from '../lib/searchEngine';
import { ALL_COMPANIES } from '../data/loadCompanies';
import type { IndexedCompany } from '../types/company';
import { StatusBadge } from './StatusBadge';

interface CompanyDetailDrawerProps {
  company: IndexedCompany | null;
  onClose: () => void;
  onSelectCompany: (company: IndexedCompany) => void;
}

export function CompanyDetailDrawer({
  company,
  onClose,
  onSelectCompany,
}: CompanyDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [company?.companyNumber]);

  useEffect(() => {
    if (!company) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [company, onClose]);

  if (!company) return null;

  const { cinDecoded } = company;
  const similarCompanies = findSimilarCompanies(ALL_COMPANIES, company);

  const handleCopyCin = async () => {
    try {
      await navigator.clipboard.writeText(company.companyNumber);
    } catch {
      const el = document.createElement('textarea');
      el.value = company.companyNumber;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const cinSegments = [
    { value: cinDecoded.listingStatus, label: 'Listing', detail: cinDecoded.listingLabel },
    { value: cinDecoded.nicCode, label: 'Industry', detail: 'NIC code' },
    { value: cinDecoded.stateCode, label: 'State', detail: company.state },
    { value: cinDecoded.incorporationYear, label: 'Year', detail: 'Inc. year' },
    { value: cinDecoded.entityTypeCode, label: 'Type', detail: cinDecoded.entityTypeLabel },
    { value: cinDecoded.registrationNumber, label: 'Serial', detail: 'RoC number' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-company-name"
    >
      {/* Backdrop */}
      <div
        className="animate-fade-in fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel (bottom sheet on mobile, right panel on desktop) */}
      <aside className="animate-sheet-in sm:animate-drawer-in relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-full sm:max-h-full sm:max-w-lg sm:rounded-none sm:rounded-l-2xl">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={company.status} />
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {cinDecoded.entityTypeLabel}
              </span>
            </div>
            <h2
              id="drawer-company-name"
              className="mt-2 break-words text-lg font-bold leading-snug text-slate-900"
            >
              {company.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* CIN copy bar */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Corporate Identification Number (CIN)
              </p>
              <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900">
                {company.companyNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCin}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                copied
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Former name history */}
          {company.oldName && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                <History className="h-3.5 w-3.5" />
                <span>Name Change History</span>
              </div>
              <p className="mt-1.5 text-sm text-slate-800">
                <span className="text-slate-500">Formerly known as </span>
                <strong className="font-semibold text-slate-900">{company.oldName}</strong>
              </p>
            </div>
          )}

          {/* Core Master Data */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>Registered State</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{company.state}</p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Incorporated</span>
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                {formatDisplayDate(company.incorporated)}
              </p>
              <p className="text-[11px] text-slate-500">
                Age: {getCompanyAgeLabel(company.incorporated)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                <span>Paid-up Capital</span>
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                {formatIndianCapitalCompact(company.paidUpCapitalInr)}
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                {formatIndianCapitalExact(company.paidUpCapitalInr)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                <span>Classification</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {cinDecoded.listingLabel}
              </p>
              <p className="text-[11px] text-slate-500">{cinDecoded.entityTypeLabel}</p>
            </div>
          </div>

          {/* Decoded CIN Breakdown */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              CIN Breakdown
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {cinSegments.map((seg) => (
                <div
                  key={seg.label}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-2 text-center"
                >
                  <p className="font-mono text-xs font-bold text-[#1D4ED8]">{seg.value}</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {seg.label}
                  </p>
                  <p className="truncate text-[9.5px] text-slate-400" title={seg.detail}>
                    {seg.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Similar / Twin Entities */}
          {similarCompanies.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Similar-name entities ({similarCompanies.length})
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Compare CIN, state, incorporation date, and capital to confirm you have the right entity.
              </p>
              <ul className="mt-2.5 space-y-2">
                {similarCompanies.map((sib) => (
                  <li key={sib.companyNumber}>
                    <button
                      type="button"
                      onClick={() => onSelectCompany(sib)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{sib.name}</p>
                        <StatusBadge status={sib.status} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="font-mono text-slate-700">{sib.companyNumber}</span>
                        <span>{sib.state}</span>
                        <span className="tabular-nums">{formatDisplayDate(sib.incorporated)}</span>
                        <span className="tabular-nums font-medium text-slate-700">
                          {formatIndianCapitalCompact(sib.paidUpCapitalInr)}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
