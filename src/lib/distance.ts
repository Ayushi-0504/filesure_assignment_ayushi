/**
 * Optimal String Alignment (restricted Damerau-Levenshtein) distance.
 * Treats adjacent character transpositions (e.g. "bulepeak" -> "bluepeak")
 * as a single edit instead of two, which matches real typing errors far better.
 */
export function damerauLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const alen = a.length;
  const blen = b.length;
  if (alen === 0) return blen;
  if (blen === 0) return alen;

  const dp: number[][] = Array.from({ length: alen + 1 }, () =>
    new Array<number>(blen + 1).fill(0)
  );

  for (let i = 0; i <= alen; i++) dp[i][0] = i;
  for (let j = 0; j <= blen; j++) dp[0][j] = j;

  for (let i = 1; i <= alen; i++) {
    for (let j = 1; j <= blen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + 1); // transposition
      }

      dp[i][j] = best;
    }
  }

  return dp[alen][blen];
}

/**
 * Length-scaled edit budget.
 * Important for this dataset: "Aarohan" and "Manthan" are only Levenshtein distance 3 apart,
 * so shorter tokens (<10 chars) are strictly capped at <=2 edits to prevent false positives.
 */
export function maxAllowedEditDistance(queryToken: string, targetToken: string): number {
  const maxLen = Math.max(queryToken.length, targetToken.length);
  const minLen = Math.min(queryToken.length, targetToken.length);

  if (minLen <= 3) return 0; // exact or prefix match only for very short tokens
  if (maxLen <= 5) return 1;
  if (maxLen <= 9) return 2;
  // Tokens >= 10 chars (e.g. "vasundhara" vs "vasundhra", "sahiadriya" vs "sahyadriya")
  if (queryToken.slice(0, 2) === targetToken.slice(0, 2)) {
    return 3;
  }
  return 2;
}

/**
 * Fast phonetic-ish vowel/spelling folding used solely as a gentle tie-breaker / bonus
 * (e.g. "harborly" vs "harbourly", "vasundhara" vs "vasundhra", "westbrook" vs "westbrooke").
 */
export function foldSpellingVariant(token: string): string {
  return token
    .replace(/our/g, 'or')
    .replace(/ph/g, 'f')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
    .replace(/e$/g, '');
}
