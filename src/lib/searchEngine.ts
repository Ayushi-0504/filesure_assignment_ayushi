import {
  damerauLevenshtein,
  foldSpellingVariant,
  maxAllowedEditDistance,
} from './distance';
import {
  compactCinInput,
  isCinLikeQuery,
  normalizeCompanyText,
  sanitizeRawQuery,
} from './normalize';
import type {
  CompanyStatus,
  FacetOption,
  IndexedCompany,
  MatchField,
  MatchKind,
  NormalizedText,
  SearchFilters,
  SearchResponse,
  SearchResultItem,
  SortOption,
  TokenCorrection,
} from '../types/company';

const STATUS_PRIORITY: Record<CompanyStatus, number> = {
  Active: 4,
  Amalgamated: 3,
  'Under Liquidation': 2,
  'Strike Off': 1,
};

interface FieldEval {
  score: number;
  matchKind: MatchKind;
  matchLabel: string;
  highlightTerms: string[];
  corrections: TokenCorrection[];
}

interface TokenMatch {
  targetToken: string;
  kind: 'exact' | 'prefix' | 'variant' | 'fuzzy';
  distance: number;
  strength: number;
}

function matchSingleToken(queryToken: string, targetToken: string): TokenMatch | null {
  if (queryToken === targetToken) {
    return { targetToken, kind: 'exact', distance: 0, strength: 1.0 };
  }

  // Prefix match (e.g. "chem" -> "chemicals", "log" -> "logistics")
  if (queryToken.length >= 2 && targetToken.startsWith(queryToken)) {
    const ratio = queryToken.length / targetToken.length;
    return {
      targetToken,
      kind: 'prefix',
      distance: 0,
      strength: 0.85 + 0.1 * ratio,
    };
  }

  const maxDist = maxAllowedEditDistance(queryToken, targetToken);
  if (maxDist === 0) return null;

  // Quick length difference rejection before DP matrix allocation
  if (Math.abs(queryToken.length - targetToken.length) > maxDist) {
    return null;
  }

  const dist = damerauLevenshtein(queryToken, targetToken);
  if (dist > maxDist) return null;

  // Prefer spelling/phonetic equivalents (e.g. harborly <-> harbourly, vasundhara <-> vasundhra)
  const isVariant =
    foldSpellingVariant(queryToken) === foldSpellingVariant(targetToken);
  if (isVariant) {
    return {
      targetToken,
      kind: 'variant',
      distance: dist,
      strength: 0.82 - dist * 0.04,
    };
  }

  return {
    targetToken,
    kind: 'fuzzy',
    distance: dist,
    strength: Math.max(0.45, 0.78 - dist * 0.14),
  };
}

function evaluateCinMatch(
  company: IndexedCompany,
  compactQuery: string
): FieldEval | null {
  const cin = company.cinCompact;

  if (cin === compactQuery) {
    return {
      score: 1000,
      matchKind: 'exact_cin',
      matchLabel: 'Exact CIN',
      highlightTerms: [company.companyNumber],
      corrections: [],
    };
  }

  if (cin.startsWith(compactQuery)) {
    return {
      score: 960 + Math.min(20, compactQuery.length),
      matchKind: 'partial_cin',
      matchLabel: 'CIN prefix match',
      highlightTerms: [compactQuery],
      corrections: [],
    };
  }

  if (/^\d{4,6}$/.test(compactQuery) && cin.endsWith(compactQuery)) {
    return {
      score: 945 + compactQuery.length,
      matchKind: 'partial_cin',
      matchLabel: 'CIN serial match',
      highlightTerms: [compactQuery],
      corrections: [],
    };
  }

  if (cin.includes(compactQuery)) {
    return {
      score: 915 + Math.min(20, compactQuery.length),
      matchKind: 'partial_cin',
      matchLabel: 'Partial CIN match',
      highlightTerms: [compactQuery],
      corrections: [],
    };
  }

  // Fallback for a typo inside a full-length 21-char CIN
  if (compactQuery.length === 21) {
    const dist = damerauLevenshtein(compactQuery, cin);
    if (dist <= 2) {
      return {
        score: 860 - dist * 25,
        matchKind: 'partial_cin',
        matchLabel: 'Closest CIN match',
        highlightTerms: [],
        corrections: [{ from: compactQuery, to: cin, distance: dist }],
      };
    }
  }

  return null;
}

function evaluateTextField(
  queryNorm: NormalizedText,
  targetNorm: NormalizedText,
  company: IndexedCompany,
  isFormerName: boolean
): FieldEval | null {
  const baseBonus = computeModifierBonus(queryNorm, targetNorm, company);

  // Case A: Exact full normalized stem match (e.g., "Kaveriya Trading Pvt Ltd" -> "Kaveriya Trading Private Limited")
  if (
    queryNorm.coreStem.length > 0 &&
    queryNorm.coreStem === targetNorm.coreStem
  ) {
    const literalFullMatch = queryNorm.normalizedFull === targetNorm.normalizedFull;
    const score =
      (isFormerName ? 730 : 835) +
      baseBonus +
      (literalFullMatch ? 12 : 0);

    return {
      score,
      matchKind: isFormerName ? 'exact_old_name' : 'exact_name',
      matchLabel: isFormerName ? 'Matched former name' : 'Exact name',
      highlightTerms: queryNorm.coreTokens.concat(
        queryNorm.hasIndia && targetNorm.hasIndia ? ['India'] : []
      ),
      corrections: [],
    };
  }

  // Case B: Token-by-token evaluation (supports prefix, spelling variants, and typos)
  const qTokens = queryNorm.coreTokens;
  const tTokens = targetNorm.coreTokens;
  if (qTokens.length === 0 || tTokens.length === 0) return null;

  const usedTargetIndices = new Set<number>();
  const matched: TokenMatch[] = [];
  const corrections: TokenCorrection[] = [];
  let exactOrPrefixCount = 0;
  let totalStrength = 0;

  for (const qt of qTokens) {
    let bestIdx = -1;
    let bestMatch: TokenMatch | null = null;

    for (let i = 0; i < tTokens.length; i++) {
      if (usedTargetIndices.has(i)) continue;
      const candidate = matchSingleToken(qt, tTokens[i]);
      if (!candidate) continue;
      if (!bestMatch || candidate.strength > bestMatch.strength) {
        bestMatch = candidate;
        bestIdx = i;
      }
    }

    if (bestMatch && bestIdx >= 0) {
      usedTargetIndices.add(bestIdx);
      matched.push(bestMatch);
      totalStrength += bestMatch.strength;
      if (bestMatch.kind === 'exact' || bestMatch.kind === 'prefix') {
        exactOrPrefixCount++;
      } else {
        corrections.push({
          from: qt,
          to: bestMatch.targetToken,
          distance: bestMatch.distance,
        });
      }
    }
  }

  if (matched.length === 0) return null;

  const coverage = matched.length / qTokens.length;
  const avgStrength = totalStrength / matched.length;
  const highlightTerms = matched.map((m) => m.targetToken);
  if (queryNorm.hasIndia && targetNorm.hasIndia) {
    highlightTerms.push('India');
  }

  // All query tokens matched
  if (matched.length === qTokens.length) {
    const exactFullPrefixBonus =
      qTokens.length >= 2 && targetNorm.coreStem.startsWith(queryNorm.coreStem)
        ? 18
        : 0;
    const isAllExactOrPrefix = exactOrPrefixCount === qTokens.length;

    if (isAllExactOrPrefix) {
      const score =
        (isFormerName ? 515 : 615) +
        Math.round(avgStrength * 55) +
        exactFullPrefixBonus +
        baseBonus;
      return {
        score,
        matchKind: isFormerName ? 'prefix_or_all_tokens_old' : 'prefix_or_all_tokens',
        matchLabel: isFormerName ? 'Former name match' : 'Name match',
        highlightTerms,
        corrections: [],
      };
    }

    // All tokens matched, with at least one fuzzy/variant correction
    const score =
      (isFormerName ? 275 : 375) +
      Math.round(avgStrength * 80) +
      exactFullPrefixBonus +
      baseBonus;
    return {
      score,
      matchKind: isFormerName ? 'fuzzy_old_name' : 'fuzzy_name',
      matchLabel: isFormerName ? 'Former name (spelling match)' : 'Spelling match',
      highlightTerms,
      corrections,
    };
  }

  // Partial multi-token match (only keep meaningful hits: exact, prefix, or distance-1)
  const hasSolidHit = matched.some(
    (m) => m.kind === 'exact' || m.kind === 'prefix' || m.distance <= 1
  );
  if (!hasSolidHit) return null;

  // Reject weak partial hits where only a very short word or < 40% matched on long queries
  if (qTokens.length >= 3 && coverage < 0.5) return null;

  const score =
    (isFormerName ? 120 : 165) +
    Math.round(coverage * 60) +
    Math.round(avgStrength * 25) +
    Math.round(baseBonus * 0.5);

  return {
    score,
    matchKind: isFormerName ? 'partial_old_name' : 'partial_name',
    matchLabel: isFormerName ? 'Partial former name match' : 'Partial match',
    highlightTerms,
    corrections,
  };
}

function computeModifierBonus(
  queryNorm: NormalizedText,
  targetNorm: NormalizedText,
  company: IndexedCompany
): number {
  let bonus = 0;
  if (queryNorm.hasIndia && targetNorm.hasIndia) {
    bonus += 24;
  }
  if (queryNorm.suffixHint === 'private' && company.cinDecoded.entityTypeCode === 'PTC') {
    bonus += 10;
  } else if (queryNorm.suffixHint === 'public' && company.cinDecoded.entityTypeCode === 'PLC') {
    bonus += 10;
  }
  return bonus;
}

function evaluateModifierOnlyQuery(
  company: IndexedCompany,
  queryNorm: NormalizedText
): FieldEval | null {
  const indiaMatch = !queryNorm.hasIndia || company.nameNorm.hasIndia;
  const suffixMatch =
    !queryNorm.suffixHint ||
    (queryNorm.suffixHint === 'private' && company.cinDecoded.entityTypeCode === 'PTC') ||
    (queryNorm.suffixHint === 'public' && company.cinDecoded.entityTypeCode === 'PLC');

  if (!indiaMatch || !suffixMatch) return null;

  const highlights: string[] = [];
  if (queryNorm.hasIndia) highlights.push('India');
  if (queryNorm.suffixHint === 'private') highlights.push('Private');
  if (queryNorm.suffixHint === 'public') highlights.push('Limited');

  return {
    score: 200,
    matchKind: 'partial_name',
    matchLabel: 'Entity filter match',
    highlightTerms: highlights,
    corrections: [],
  };
}

function compareResults(
  a: SearchResultItem,
  b: SearchResultItem,
  sort: SortOption
): number {
  if (sort === 'newest') {
    return (
      b.company.incorporated.localeCompare(a.company.incorporated) ||
      a.company.name.localeCompare(b.company.name)
    );
  }
  if (sort === 'oldest') {
    return (
      a.company.incorporated.localeCompare(b.company.incorporated) ||
      a.company.name.localeCompare(b.company.name)
    );
  }
  if (sort === 'capital_desc') {
    return (
      b.company.paidUpCapitalInr - a.company.paidUpCapitalInr ||
      a.company.name.localeCompare(b.company.name)
    );
  }
  if (sort === 'capital_asc') {
    return (
      a.company.paidUpCapitalInr - b.company.paidUpCapitalInr ||
      a.company.name.localeCompare(b.company.name)
    );
  }

  // Default: Relevance with deterministic tie-breaking
  if (b.score !== a.score) return b.score - a.score;

  // Prefer current name match over former name match on exact score tie
  const fieldRank = (f: MatchField) => (f === 'cin' ? 3 : f === 'name' ? 2 : f === 'old_name' ? 1 : 0);
  if (fieldRank(b.matchField) !== fieldRank(a.matchField)) {
    return fieldRank(b.matchField) - fieldRank(a.matchField);
  }

  // Prefer Active entities over inactive ones within the same relevance tier
  if (STATUS_PRIORITY[b.company.status] !== STATUS_PRIORITY[a.company.status]) {
    return STATUS_PRIORITY[b.company.status] - STATUS_PRIORITY[a.company.status];
  }

  return (
    a.company.name.localeCompare(b.company.name) ||
    b.company.incorporated.localeCompare(a.company.incorporated) ||
    a.company.companyNumber.localeCompare(b.company.companyNumber)
  );
}

function emptyStatusCounts(): Record<CompanyStatus, number> {
  return {
    Active: 0,
    Amalgamated: 0,
    'Under Liquidation': 0,
    'Strike Off': 0,
  };
}

function annotateTwinCounts(items: SearchResultItem[]): {
  hasNearTwins: boolean;
  duplicateClusterCount: number;
} {
  const stemCounts = new Map<string, number>();
  const nameStateCounts = new Map<string, number>();

  for (const item of items) {
    const stem = item.company.nameNorm.coreStem;
    stemCounts.set(stem, (stemCounts.get(stem) ?? 0) + 1);
    const nsKey = `${item.company.name.toLowerCase()}||${item.company.state}`;
    nameStateCounts.set(nsKey, (nameStateCounts.get(nsKey) ?? 0) + 1);
  }

  let duplicateClusterCount = 0;
  for (const count of stemCounts.values()) {
    if (count > 1) duplicateClusterCount++;
  }

  for (const item of items) {
    item.twinCountInResultSet = stemCounts.get(item.company.nameNorm.coreStem) ?? 1;
    const nsKey = `${item.company.name.toLowerCase()}||${item.company.state}`;
    item.sameNameInStateCount = nameStateCounts.get(nsKey) ?? 1;
  }

  return {
    hasNearTwins: duplicateClusterCount > 0,
    duplicateClusterCount,
  };
}

function collectCorrectionsSummary(items: SearchResultItem[]): TokenCorrection[] {
  const seen = new Map<string, TokenCorrection>();
  // Only summarize corrections when top hits actually relied on fuzzy matching
  const topSlice = items.slice(0, 10);
  const hasExactHit = topSlice.some(
    (item) =>
      item.matchKind === 'exact_cin' ||
      item.matchKind === 'partial_cin' ||
      item.matchKind === 'exact_name' ||
      item.matchKind === 'exact_old_name' ||
      item.matchKind === 'prefix_or_all_tokens' ||
      item.matchKind === 'prefix_or_all_tokens_old'
  );
  if (hasExactHit) return [];

  for (const item of topSlice) {
    for (const c of item.corrections) {
      const key = `${c.from}->${c.to}`;
      if (!seen.has(key)) {
        seen.set(key, c);
      }
    }
  }
  return Array.from(seen.values());
}

/**
 * Pure, deterministic client-side company search engine.
 * Computes all query matches BEFORE applying state/status filters so the UI can:
 *  - display accurate live facet counts
 *  - distinguish true zero-match queries from filter-blocked queries
 */
export function searchCompanies(
  companies: IndexedCompany[],
  rawQuery: string,
  filters: SearchFilters
): SearchResponse {
  const started = performance.now();
  const { query, wasTruncated, originalLength } = sanitizeRawQuery(rawQuery);

  let queryMode: SearchResponse['queryMode'] = 'empty';
  let matchedAll: SearchResultItem[] = [];

  if (query.length === 0) {
    queryMode = 'empty';
    matchedAll = companies.map((company) => ({
      company,
      score: STATUS_PRIORITY[company.status],
      matchField: 'none',
      matchKind: 'browse',
      matchLabel: '',
      highlightTerms: [],
      corrections: [],
      twinCountInResultSet: 1,
      sameNameInStateCount: 1,
    }));
  } else if (isCinLikeQuery(query)) {
    queryMode = 'cin';
    const compact = compactCinInput(query);
    for (const company of companies) {
      const cinEval = evaluateCinMatch(company, compact);
      if (cinEval) {
        matchedAll.push({
          company,
          score: cinEval.score,
          matchField: 'cin',
          matchKind: cinEval.matchKind,
          matchLabel: cinEval.matchLabel,
          highlightTerms: cinEval.highlightTerms,
          corrections: cinEval.corrections,
          twinCountInResultSet: 1,
          sameNameInStateCount: 1,
        });
      }
    }
  } else {
    const queryNorm = normalizeCompanyText(query);
    const hasSearchableTerm =
      queryNorm.coreTokens.length > 0 ||
      queryNorm.hasIndia ||
      queryNorm.suffixHint !== null;

    if (!hasSearchableTerm) {
      queryMode = 'invalid';
      matchedAll = [];
    } else if (queryNorm.coreTokens.length === 0) {
      queryMode = 'name';
      for (const company of companies) {
        const modEval = evaluateModifierOnlyQuery(company, queryNorm);
        if (modEval) {
          matchedAll.push({
            company,
            score: modEval.score,
            matchField: 'name',
            matchKind: modEval.matchKind,
            matchLabel: modEval.matchLabel,
            highlightTerms: modEval.highlightTerms,
            corrections: [],
            twinCountInResultSet: 1,
            sameNameInStateCount: 1,
          });
        }
      }
    } else {
      queryMode = 'name';
      for (const company of companies) {
        const nameEval = evaluateTextField(queryNorm, company.nameNorm, company, false);
        const oldEval = company.oldNameNorm
          ? evaluateTextField(queryNorm, company.oldNameNorm, company, true)
          : null;

        let chosen: FieldEval | null = null;
        let matchField: MatchField = 'none';

        if (nameEval && oldEval) {
          if (oldEval.score > nameEval.score) {
            chosen = oldEval;
            matchField = 'old_name';
          } else {
            chosen = nameEval;
            matchField = 'name';
          }
        } else if (nameEval) {
          chosen = nameEval;
          matchField = 'name';
        } else if (oldEval) {
          chosen = oldEval;
          matchField = 'old_name';
        }

        if (chosen) {
          matchedAll.push({
            company,
            score: chosen.score,
            matchField,
            matchKind: chosen.matchKind,
            matchLabel: chosen.matchLabel,
            highlightTerms: chosen.highlightTerms,
            corrections: chosen.corrections,
            twinCountInResultSet: 1,
            sameNameInStateCount: 1,
          });
        }
      }

      // Suppress weak single-token partial fallbacks whenever full all-token
      // matches (exact, prefix, or fuzzy) exist, keeping twin sets focused.
      const hasStrongMatch = matchedAll.some(
        (item) =>
          item.matchKind !== 'partial_name' && item.matchKind !== 'partial_old_name'
      );
      if (hasStrongMatch) {
        matchedAll = matchedAll.filter(
          (item) =>
            item.matchKind !== 'partial_name' && item.matchKind !== 'partial_old_name'
        );
      }
    }
  }

  // Facets: state counts honor selected status; status counts honor selected state
  const stateCountMap = new Map<string, number>();
  const statusFacets = emptyStatusCounts();
  const overallStateCountMap = new Map<string, number>();

  for (const item of matchedAll) {
    overallStateCountMap.set(
      item.company.state,
      (overallStateCountMap.get(item.company.state) ?? 0) + 1
    );

    if (!filters.status || item.company.status === filters.status) {
      stateCountMap.set(
        item.company.state,
        (stateCountMap.get(item.company.state) ?? 0) + 1
      );
    }

    if (!filters.state || item.company.state === filters.state) {
      statusFacets[item.company.status]++;
    }
  }

  const stateFacets: FacetOption[] = Array.from(stateCountMap.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));

  // Apply active filters
  const filtered = matchedAll.filter((item) => {
    if (filters.state && item.company.state !== filters.state) return false;
    if (filters.status && item.company.status !== filters.status) return false;
    return true;
  });

  // Sort deterministically
  const effectiveSort: SortOption =
    queryMode === 'empty' && filters.sort === 'relevance' ? 'newest' : filters.sort;
  filtered.sort((a, b) => compareResults(a, b, effectiveSort));

  // Annotate near-twin counts only for actual search queries (not browse-all empty state)
  const twinMeta =
    queryMode === 'empty'
      ? { hasNearTwins: false, duplicateClusterCount: 0 }
      : annotateTwinCounts(filtered);

  const filterBlockedSuggestions: FacetOption[] =
    matchedAll.length > 0 && filtered.length === 0
      ? Array.from(overallStateCountMap.entries())
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
          .slice(0, 5)
      : [];

  const correctionsSummary =
    queryMode === 'name' ? collectCorrectionsSummary(filtered) : [];

  return {
    results: filtered,
    totalBeforeFilters: matchedAll.length,
    queryMode,
    sanitizedQuery: query,
    wasTruncated,
    originalLength,
    stateFacets,
    statusFacets,
    correctionsSummary,
    filterBlockedSuggestions,
    hasNearTwins: twinMeta.hasNearTwins,
    duplicateClusterCount: twinMeta.duplicateClusterCount,
    executionMs: Number((performance.now() - started).toFixed(2)),
  };
}

/**
 * Returns other companies sharing the same normalized brand+sector stem
 * (used inside the Detail Drawer for one-click twin comparison).
 */
export function findSimilarCompanies(
  companies: IndexedCompany[],
  target: IndexedCompany
): IndexedCompany[] {
  return companies
    .filter(
      (c) =>
        c.companyNumber !== target.companyNumber &&
        c.nameNorm.coreStem === target.nameNorm.coreStem
    )
    .sort(
      (a, b) =>
        STATUS_PRIORITY[b.status] - STATUS_PRIORITY[a.status] ||
        a.state.localeCompare(b.state) ||
        a.incorporated.localeCompare(b.incorporated)
    );
}
