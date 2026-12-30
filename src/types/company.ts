export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export type EntityTypeCode = 'PTC' | 'PLC';

export interface DecodedCin {
  raw: string;
  listingStatus: 'U' | 'L';
  listingLabel: 'Unlisted' | 'Listed';
  nicCode: string;
  stateCode: string;
  incorporationYear: string;
  entityTypeCode: EntityTypeCode;
  entityTypeLabel: 'Private Limited' | 'Public Limited';
  registrationNumber: string;
}

export interface Company {
  companyNumber: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string; // YYYY-MM-DD
  status: CompanyStatus;
  paidUpCapitalInr: number;
  cinDecoded: DecodedCin;
}

export interface NormalizedText {
  normalizedFull: string;       // punctuation stripped, abbreviations expanded (pvt->private, ltd->limited)
  coreStem: string;             // legal suffixes and 'india' removed for stem/twin matching
  coreTokens: string[];         // distinctive words (brand + sector + any non-noise tokens)
  hasIndia: boolean;
  suffixHint: 'private' | 'public' | null;
}

export interface IndexedCompany extends Company {
  cinUpper: string;
  cinCompact: string;           // uppercase, no spaces/hyphens
  nameNorm: NormalizedText;
  oldNameNorm: NormalizedText | null;
}

export type MatchField = 'cin' | 'name' | 'old_name' | 'none';

export type MatchKind =
  | 'browse'
  | 'exact_cin'
  | 'partial_cin'
  | 'exact_name'
  | 'exact_old_name'
  | 'prefix_or_all_tokens'
  | 'prefix_or_all_tokens_old'
  | 'fuzzy_name'
  | 'fuzzy_old_name'
  | 'partial_name'
  | 'partial_old_name';

export interface TokenCorrection {
  from: string;
  to: string;
  distance: number;
}

export interface SearchResultItem {
  company: IndexedCompany;
  score: number;
  matchField: MatchField;
  matchKind: MatchKind;
  matchLabel: string;
  highlightTerms: string[];      // canonical terms to highlight in matched field
  corrections: TokenCorrection[];
  twinCountInResultSet: number;  // count of companies in full result set with same coreStem
  sameNameInStateCount: number;  // count of companies in full result set with exact same name + state
}

export type SortOption = 'relevance' | 'newest' | 'oldest' | 'capital_desc' | 'capital_asc';

export interface SearchFilters {
  state: string;                 // '' means all states
  status: '' | CompanyStatus;    // '' means all statuses
  sort: SortOption;
}

export interface FacetOption {
  value: string;
  count: number;
}

export interface SearchResponse {
  results: SearchResultItem[];
  totalBeforeFilters: number;
  queryMode: 'empty' | 'invalid' | 'cin' | 'name';
  sanitizedQuery: string;
  wasTruncated: boolean;
  originalLength: number;
  stateFacets: FacetOption[];
  statusFacets: Record<CompanyStatus, number>;
  correctionsSummary: TokenCorrection[];
  filterBlockedSuggestions: FacetOption[]; // states where matches DO exist when filtered out
  hasNearTwins: boolean;
  duplicateClusterCount: number;
  executionMs: number;
}
