import { describe, expect, it } from 'vitest';
import { ALL_COMPANIES as COMPANIES } from '../data/loadCompanies';
import { searchCompanies, findSimilarCompanies } from './searchEngine';
import type { SearchFilters } from '../types/company';

const DEFAULT_FILTERS: SearchFilters = {
  state: '',
  status: '',
  sort: 'relevance',
};

describe('Dataset integrity', () => {
  it('loads all 600 companies with unique CINs', () => {
    expect(COMPANIES.length).toBe(600);
    const uniqueCins = new Set(COMPANIES.map((c) => c.companyNumber));
    expect(uniqueCins.size).toBe(600);
  });

  it('decodes CIN fields accurately', () => {
    const sample = COMPANIES.find((c) => c.companyNumber === 'U16488TG1997PTC100685');
    expect(sample).toBeDefined();
    expect(sample?.cinDecoded).toEqual({
      raw: 'U16488TG1997PTC100685',
      listingStatus: 'U',
      listingLabel: 'Unlisted',
      nicCode: '16488',
      stateCode: 'TG',
      incorporationYear: '1997',
      entityTypeCode: 'PTC',
      entityTypeLabel: 'Private Limited',
      registrationNumber: '100685',
    });
  });
});

describe('CIN lookup', () => {
  it('finds exact CIN ignoring case and spaces/hyphens', () => {
    const res = searchCompanies(COMPANIES, 'u 16488 tg-1997 ptc 100685', DEFAULT_FILTERS);
    expect(res.queryMode).toBe('cin');
    expect(res.results.length).toBe(1);
    expect(res.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
    expect(res.results[0].matchKind).toBe('exact_cin');
  });

  it('finds company by partial CIN prefix, state+year, or trailing serial', () => {
    const bySerial = searchCompanies(COMPANIES, '100685', DEFAULT_FILTERS);
    expect(bySerial.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');

    const byPrefix = searchCompanies(COMPANIES, 'U16488', DEFAULT_FILTERS);
    expect(byPrefix.results.some((r) => r.company.companyNumber === 'U16488TG1997PTC100685')).toBe(true);

    const byStateYear = searchCompanies(COMPANIES, 'TG1997', DEFAULT_FILTERS);
    expect(byStateYear.results.length).toBeGreaterThan(0);
    expect(byStateYear.results.every((r) => r.company.state === 'Telangana')).toBe(true);
  });
});

describe('Normalization & near-twins', () => {
  it('normalizes Pvt Ltd to Private Limited and ranks exact matches top', () => {
    const res = searchCompanies(COMPANIES, 'Kaveriya Trading Pvt Ltd', DEFAULT_FILTERS);
    expect(res.results.length).toBeGreaterThanOrEqual(5);
    expect(res.results[0].matchKind).toBe('exact_name');
    expect(res.results[0].company.name).toBe('Kaveriya Trading Private Limited');
  });

  it('handles (India) parentheses invariance and boosts India matches', () => {
    const res = searchCompanies(COMPANIES, 'Orchidale Electricals India', DEFAULT_FILTERS);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].company.name).toContain('Orchidale Electricals');
    expect(res.results[0].company.name).toContain('India');
  });

  it('surfaces all 7 Manthan Logistics near-twins with twin metadata', () => {
    const res = searchCompanies(COMPANIES, 'Manthan Logistics', DEFAULT_FILTERS);
    const stemHits = res.results.filter(
      (r) => r.company.nameNorm.coreStem === 'manthan logistics'
    );
    expect(stemHits.length).toBe(7);
    expect(res.hasNearTwins).toBe(true);
    expect(stemHits[0].twinCountInResultSet).toBe(7);
    const telanganaTwins = stemHits.filter((r) => r.company.state === 'Telangana');
    expect(telanganaTwins.length).toBe(2);
    expect(telanganaTwins[0].sameNameInStateCount).toBe(2);
  });
});

describe('Former name (old_name) search & collision ordering', () => {
  it('ranks current name matches ABOVE former-name collisions and labels provenance', () => {
    const res = searchCompanies(COMPANIES, 'Harbourly Electricals Pvt Ltd', DEFAULT_FILTERS);
    const currentHit = res.results.find((r) => r.company.companyNumber === 'U78609RJ2019PTC145210');
    const renamedHit = res.results.find((r) => r.company.companyNumber === 'U16488TG1997PTC100685');

    expect(currentHit).toBeDefined();
    expect(renamedHit).toBeDefined();
    expect(currentHit!.matchField).toBe('name');
    expect(renamedHit!.matchField).toBe('old_name');
    expect(renamedHit!.matchKind).toBe('exact_old_name');
    expect(res.results.indexOf(currentHit!)).toBeLessThan(res.results.indexOf(renamedHit!));
  });

  it('surfaces renamed Westbrooke Foods when searching its former name Vasundhra Healthcare', () => {
    const res = searchCompanies(COMPANIES, 'Vasundhra Healthcare Private Limited', DEFAULT_FILTERS);
    const renamed = res.results.find((r) => r.company.companyNumber === 'U42723KL2017PTC114385');
    expect(renamed).toBeDefined();
    expect(renamed!.matchField).toBe('old_name');
    expect(res.results[0].matchField).toBe('name');
  });
});

describe('Spelling mistakes & false-positive guards', () => {
  it.each([
    ['Vasundhara', 'vasundhra', true],
    ['Harborly', 'harbourly', true],
    ['Westbrook', 'westbrooke', false], // prefix match ("westbrooke".startsWith("westbrook"))
    ['bulepeak', 'bluepeak', true],
    ['kaveriya trding', 'kaveriya', true],
    ['quilon stels', 'quillon', true],
  ])('recovers from misspelling "%s" -> matches containing "%s"', (query, expectedSubstring, expectsCorrectionBanner) => {
    const res = searchCompanies(COMPANIES, query, DEFAULT_FILTERS);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].company.name.toLowerCase()).toContain(expectedSubstring);
    if (expectsCorrectionBanner) {
      expect(res.correctionsSummary.length).toBeGreaterThan(0);
    }
  });

  it('does NOT pollute "manthn" typo with "Aarohan" (Levenshtein distance guard)', () => {
    const res = searchCompanies(COMPANIES, 'manthn', DEFAULT_FILTERS);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results.every((r) => r.company.name.toLowerCase().includes('manthan') || (r.company.oldName?.toLowerCase().includes('manthan') ?? false))).toBe(true);
  });

  it('falls back to labeled partial matches when no all-token match exists', () => {
    const res = searchCompanies(COMPANIES, 'kaveriya nonexistent', DEFAULT_FILTERS);
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].matchKind).toMatch(/^partial_/);
  });

  it('finds similar entities for a twin company in Detail Drawer helper', () => {
    const target = COMPANIES.find((c) => c.companyNumber === 'U16488TG1997PTC100685')!;
    const similar = findSimilarCompanies(COMPANIES, target);
    expect(similar.length).toBe(6);
  });
});

describe('Filters & facet calculations', () => {
  it('composes query + state + status filters cleanly', () => {
    const res = searchCompanies(COMPANIES, 'Manthan Logistics', {
      state: 'Telangana',
      status: 'Active',
      sort: 'relevance',
    });
    expect(res.results.length).toBe(2);
    expect(res.totalBeforeFilters).toBeGreaterThanOrEqual(7);
  });

  it('reports filter-blocked state with helpful state suggestions', () => {
    const res = searchCompanies(COMPANIES, 'Kaveriya Trading', {
      state: 'Kerala',
      status: 'Strike Off',
      sort: 'relevance',
    });
    expect(res.totalBeforeFilters).toBeGreaterThan(0);
    expect(res.results.length).toBe(0);
    expect(res.filterBlockedSuggestions.length).toBeGreaterThan(0);
  });
});

describe('Edge & adversarial inputs', () => {
  it('handles empty and whitespace-only input', () => {
    const res = searchCompanies(COMPANIES, '   ', DEFAULT_FILTERS);
    expect(res.queryMode).toBe('empty');
    expect(res.results.length).toBe(600);
  });

  it('handles symbol-only input as invalid', () => {
    const res = searchCompanies(COMPANIES, '!!!@@@###', DEFAULT_FILTERS);
    expect(res.queryMode).toBe('invalid');
    expect(res.results.length).toBe(0);
  });

  it('handles XSS-like input safely with zero matches', () => {
    const res = searchCompanies(COMPANIES, '<script>alert(1)</script>', DEFAULT_FILTERS);
    expect(res.results.length).toBe(0);
  });

  it('returns zero results for nonsense query', () => {
    const res = searchCompanies(COMPANIES, 'zzznotacompanyxyz', DEFAULT_FILTERS);
    expect(res.results.length).toBe(0);
    expect(res.totalBeforeFilters).toBe(0);
  });

  it('truncates very long queries safely without slowing down', () => {
    const huge = 'Manthan Logistics ' + 'very long pasted text '.repeat(80);
    const res = searchCompanies(COMPANIES, huge, DEFAULT_FILTERS);
    expect(res.wasTruncated).toBe(true);
    expect(res.originalLength).toBeGreaterThan(1000);
    expect(res.executionMs).toBeLessThan(100);
  });
});
