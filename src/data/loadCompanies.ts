import rawCsv from './companies.csv?raw';
import { compactCinInput, normalizeCompanyText, parseCin } from '../lib/normalize';
import type { CompanyStatus, IndexedCompany } from '../types/company';

const VALID_STATUSES = new Set<CompanyStatus>([
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
]);

/**
 * Minimal RFC-4180 CSV line parser that handles quoted fields safely.
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export function parseCompaniesCsv(csvText: string): IndexedCompany[] {
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  const idx = {
    companyNumber: header.indexOf('company_number'),
    name: header.indexOf('name'),
    oldName: header.indexOf('old_name'),
    state: header.indexOf('state'),
    incorporated: header.indexOf('incorporated'),
    status: header.indexOf('status'),
    capital: header.indexOf('paid_up_capital_inr'),
  };

  const companies: IndexedCompany[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 7) continue;

    const companyNumber = cols[idx.companyNumber].trim();
    const name = cols[idx.name].trim();
    const oldNameRaw = cols[idx.oldName].trim();
    const oldName = oldNameRaw.length > 0 ? oldNameRaw : null;
    const state = cols[idx.state].trim();
    const incorporated = cols[idx.incorporated].trim();
    const statusRaw = cols[idx.status].trim() as CompanyStatus;
    const status: CompanyStatus = VALID_STATUSES.has(statusRaw) ? statusRaw : 'Active';
    const paidUpCapitalInr = Number.parseInt(cols[idx.capital].trim(), 10) || 0;

    companies.push({
      companyNumber,
      name,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalInr,
      cinDecoded: parseCin(companyNumber),
      cinUpper: companyNumber.toUpperCase(),
      cinCompact: compactCinInput(companyNumber),
      nameNorm: normalizeCompanyText(name),
      oldNameNorm: oldName ? normalizeCompanyText(oldName) : null,
    });
  }

  return companies;
}

export const ALL_COMPANIES: IndexedCompany[] = parseCompaniesCsv(rawCsv);

export const ALL_STATES: string[] = Array.from(
  new Set(ALL_COMPANIES.map((c) => c.state))
).sort((a, b) => a.localeCompare(b));

export const ALL_STATUSES: CompanyStatus[] = [
  'Active',
  'Amalgamated',
  'Under Liquidation',
  'Strike Off',
];

export const REGISTRY_STATS = {
  total: ALL_COMPANIES.length,
  active: ALL_COMPANIES.filter((c) => c.status === 'Active').length,
  states: ALL_STATES.length,
  withFormerName: ALL_COMPANIES.filter((c) => c.oldName !== null).length,
};
