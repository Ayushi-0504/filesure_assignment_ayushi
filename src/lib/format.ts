const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats paid-up capital in Indian notation for fast scanning (e.g. ₹4.29 Cr, ₹6.00 L).
 */
export function formatIndianCapitalCompact(amountInr: number): string {
  if (amountInr >= 1_00_00_000) {
    return `₹${(amountInr / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (amountInr >= 1_00_000) {
    return `₹${(amountInr / 1_00_000).toFixed(2)} L`;
  }
  return formatIndianCapitalExact(amountInr);
}

/**
 * Formats paid-up capital with exact Indian digit grouping (e.g. ₹4,29,00,000).
 */
export function formatIndianCapitalExact(amountInr: number): string {
  return `₹${amountInr.toLocaleString('en-IN')}`;
}

/**
 * Formats YYYY-MM-DD unambiguously as "23 Oct 1997".
 */
export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(monthIdx) || Number.isNaN(day) || !MONTHS[monthIdx]) return isoDate;
  return `${day} ${MONTHS[monthIdx]} ${year}`;
}

/**
 * Computes approximate age in years from an ISO incorporation date.
 */
export function getCompanyAgeLabel(isoDate: string): string {
  const year = parseInt(isoDate.slice(0, 4), 10);
  if (Number.isNaN(year)) return '';
  const currentYear = new Date().getFullYear();
  const diff = Math.max(0, currentYear - year);
  if (diff === 0) return 'Less than 1 yr';
  return diff === 1 ? '1 yr' : `${diff} yrs`;
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Safely splits text into highlighted and plain segments for React rendering.
 * Never produces HTML strings (immune to XSS).
 */
export function splitHighlightSegments(
  text: string,
  terms: string[]
): HighlightSegment[] {
  const uniqueTerms = Array.from(
    new Set(terms.map((t) => t.trim()).filter((t) => t.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (uniqueTerms.length === 0 || !text) {
    return [{ text, highlighted: false }];
  }

  const escaped = uniqueTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  const lowerTerms = new Set(uniqueTerms.map((t) => t.toLowerCase()));
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      highlighted: lowerTerms.has(part.toLowerCase()),
    }));
}
