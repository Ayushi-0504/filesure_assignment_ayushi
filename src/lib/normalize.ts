import type { DecodedCin, EntityTypeCode, NormalizedText } from '../types/company';

const CIN_REGEX = /^([UL])(\d{5})([A-Z]{2})(\d{4})(PTC|PLC)(\d{6})$/;

export const MAX_QUERY_LENGTH = 160;
export const MAX_QUERY_TOKENS = 12;

const ABBREVIATION_MAP: Record<string, string> = {
  pvt: 'private',
  prvt: 'private',
  ltd: 'limited',
  lmtd: 'limited',
  limted: 'limited',
  co: 'company',
  ind: 'india',
  corp: 'corporation',
  llp: 'llp',
};

const LEGAL_SUFFIX_TOKENS = new Set(['private', 'limited', 'company']);

export function sanitizeRawQuery(raw: string): {
  query: string;
  wasTruncated: boolean;
  originalLength: number;
} {
  // Collapse whitespace and remove non-printable control characters
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= MAX_QUERY_LENGTH) {
    return {
      query: cleaned,
      wasTruncated: false,
      originalLength: raw.length,
    };
  }

  // Prefer cutting at a word boundary inside MAX_QUERY_LENGTH
  const slice = cleaned.slice(0, MAX_QUERY_LENGTH);
  const lastSpace = slice.lastIndexOf(' ');
  const safeSlice = lastSpace >= MAX_QUERY_LENGTH - 30 ? slice.slice(0, lastSpace) : slice;
  return {
    query: safeSlice.trim(),
    wasTruncated: true,
    originalLength: raw.length,
  };
}

export function compactCinInput(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Classifies whether a sanitized query looks like an Indian CIN (exact or partial)
 * rather than a company name.
 */
export function isCinLikeQuery(query: string): boolean {
  const compact = compactCinInput(query);
  if (compact.length < 4 || compact.length > 21) return false;

  // Exact full CIN
  if (CIN_REGEX.test(compact)) return true;

  // Contains spaces between multiple non-CIN alphabetic words (e.g. "kaveriya trading")
  const rawTokens = query
    .trim()
    .split(/\s+/)
    .filter((t) => /[a-zA-Z0-9]/.test(t));
  if (rawTokens.length >= 2 && rawTokens.every((t) => /^[a-zA-Z]+$/.test(t))) {
    return false;
  }

  // All digits >= 4 chars (e.g. "100685" registration serial or "1997")
  if (/^\d{4,6}$/.test(compact)) return true;

  // Single token mixing uppercase/lowercase letters AND digits (e.g. "U16488", "TG1997", "MH2014PLC")
  const hasDigits = /\d/.test(compact);
  const hasLetters = /[A-Z]/.test(compact);
  if (hasDigits && hasLetters && /^[UL]?[A-Z0-9]{4,21}$/.test(compact)) {
    // Reject obvious name+year queries like "manthan2020"? Wait — still valid to test CIN if it matches!
    return true;
  }

  return false;
}

export function parseCin(cin: string): DecodedCin {
  const upper = cin.trim().toUpperCase();
  const m = CIN_REGEX.exec(upper);
  if (!m) {
    return {
      raw: upper,
      listingStatus: upper.startsWith('L') ? 'L' : 'U',
      listingLabel: upper.startsWith('L') ? 'Listed' : 'Unlisted',
      nicCode: '—',
      stateCode: upper.slice(6, 8) || '—',
      incorporationYear: upper.slice(8, 12) || '—',
      entityTypeCode: upper.includes('PLC') ? 'PLC' : 'PTC',
      entityTypeLabel: upper.includes('PLC') ? 'Public Limited' : 'Private Limited',
      registrationNumber: upper.slice(-6) || '—',
    };
  }

  const listingStatus = m[1] as 'U' | 'L';
  const entityTypeCode = m[5] as EntityTypeCode;

  return {
    raw: upper,
    listingStatus,
    listingLabel: listingStatus === 'L' ? 'Listed' : 'Unlisted',
    nicCode: m[2],
    stateCode: m[3],
    incorporationYear: m[4],
    entityTypeCode,
    entityTypeLabel: entityTypeCode === 'PLC' ? 'Public Limited' : 'Private Limited',
    registrationNumber: m[6],
  };
}

/**
 * Normalizes a company name or query string for Indian corporate registry matching:
 * - lowercases, strips punctuation (keeping spaces and alphanumerics)
 * - converts '&' to 'and'
 * - expands common legal abbreviations (pvt -> private, ltd -> limited)
 * - separates 'india' and legal suffixes so stems match across '(India)', 'India', 'Pvt Ltd', 'Private Limited'
 */
export function normalizeCompanyText(input: string): NormalizedText {
  const cleaned = input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return {
      normalizedFull: '',
      coreStem: '',
      coreTokens: [],
      hasIndia: false,
      suffixHint: null,
    };
  }

  const rawTokens = cleaned.split(' ').slice(0, MAX_QUERY_TOKENS);
  const expanded = rawTokens.map((t) => ABBREVIATION_MAP[t] ?? t);

  let hasIndia = false;
  let sawPrivate = false;
  let sawLimited = false;
  const coreTokens: string[] = [];

  for (const token of expanded) {
    if (token === 'india') {
      hasIndia = true;
      continue;
    }
    if (token === 'private') {
      sawPrivate = true;
      continue;
    }
    if (token === 'limited') {
      sawLimited = true;
      continue;
    }
    if (LEGAL_SUFFIX_TOKENS.has(token)) {
      continue;
    }
    if (token.length > 0) {
      coreTokens.push(token);
    }
  }

  const suffixHint: 'private' | 'public' | null = sawPrivate
    ? 'private'
    : sawLimited
      ? 'public'
      : null;

  return {
    normalizedFull: expanded.join(' '),
    coreStem: coreTokens.join(' '),
    coreTokens,
    hasIndia,
    suffixHint,
  };
}
