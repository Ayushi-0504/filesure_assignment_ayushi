# FileSure — Company Registry Search

A fast, client-side Indian company search experience built over FileSure's sample registry of **600 companies**. Designed for Chartered Accountants, corporate lawyers, and business owners who rarely type a company's name the exact way it is registered.

## What It Does

- **Multi-field search:** Matches current `name`, former `old_name`, and full or partial **21-character CINs** (case-, space-, and hyphen-insensitive).
- **Typo & abbreviation resilience:**
  - Expands legal abbreviations (`Pvt` → `Private`, `Ltd` → `Limited`, `Co` → `Company`).
  - Treats `India` and `(India)` consistently without excluding companies when omitted, while boosting `India` variants when typed.
  - Uses **Damerau-Levenshtein** distance (handles transpositions like `bulepeak` → `Bluepeak` as 1 edit) with a **length-scaled edit budget** so shorter brand names do not false-match (e.g., `manthn` matches `Manthan`, never `Aarohan`, which is only Levenshtein distance 3 away).
- **Clear twin disambiguation:**
  - Over half the dataset (308 / 600 companies) shares an exact duplicate name, and **8 pairs share the exact same name, state, and status**.
  - Every result card surfaces **CIN** (monospace + one-click copy), **State & RoC code**, **Incorporation date**, **Paid-up capital (`₹ Cr / L`)**, **Entity type**, **Status badge**, and **Former name**.
  - Clicking any card opens a **Company Detail Drawer** with exact INR capital, a **6-part decoded CIN breakdown**, rename history, and quick navigation across all similar-name entities.
- **Former-name collision safety:**
  - **30 of 90** former names in the dataset match another company's *current* name verbatim. Current-name matches always outrank former-name matches, and former-name hits display a distinct `"Matched former name"` callout.
- **Composable faceted filtering:**
  - Filter by **State** (10 states) and **Status** (`Active`, `Amalgamated`, `Under Liquidation`, `Strike Off`) with live counts, plus sorting by Relevance, Incorporation date, or Paid-up capital.
  - State/status facet counts are calculated *before* applying the opposite filter, and conflicts clearly explain why zero results appear with one-click recovery suggestions.
- **Thoughtful edge states & shareable URLs:**
  - Clean empty/browse state with registry stats and one-click sample chips.
  - Explicit handling for filter-blocked queries, true zero matches (with next steps), symbol-only/XSS-like input, and very long pasted queries (safely truncated at 160 chars with an inline notice).
  - Syncs `?q=&state=&status=&sort=` to the URL bar for refresh-safe and shareable links.

## Architecture Overview

```text
Raw Input
  └─▶ sanitizeRawQuery()       # whitespace cleanup, 160-char length guard
        └─▶ isCinLikeQuery()   # routes CIN/partial CIN vs name search
              └─▶ evaluate()   # tiered deterministic scoring across 600 pre-indexed rows
                    └─▶ suppress weak partial fallbacks when full matches exist
                          └─▶ compute live State/Status facets (before filtering)
                                └─▶ filter & deterministic sort + twin annotations
```

Key architectural choices:
- **Custom deterministic TS engine (`src/lib/searchEngine.ts`) over Fuse.js:** Transparent scoring tiers, exact match provenance (`Exact CIN`, `Exact name`, `Matched former name`, `Spelling match`, `Partial match`), safe `<mark>` highlight spans, and easy live modification.
- **Client-side bundled CSV (`public/data/companies.csv` via Vite `?raw` import):** Zero backend, zero runtime fetch/CORS risk, instant **< 5 ms** search latency, effortless static deployment on Vercel, Netlify, or GitHub Pages.
- **Modular separation:** Pure search/formatting logic lives in `src/lib/` (100% unit-testable in Node with Vitest); UI lives in focused components under `src/components/`.

## Dataset Insights (from all 600 rows)

| Metric | Value |
|---|---|
| Total records | 600 (100% unique, valid 21-char CINs) |
| States | 10 (UP, DL, GJ, RJ, KA, MH, WB, TN, KL, TG) |
| Statuses | Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85) |
| Entity types | Private `PTC` (506), Public `PLC` (94) — all Unlisted `U` |
| Incorporation range | `1985-01-05` to `2024-12-17` |
| Paid-up capital | `₹2.00 L` to `₹4.99 Cr` (median `₹2.33 Cr`) |
| Exact duplicate names | 132 groups covering 308 companies (51.3%) |
| Exact `(name, state, status)` twins | 8 groups |
| Renamed entities (`old_name`) | 90 (15.0%), of which 30 collide verbatim with another company's current name |

## Local Development

```bash
npm install
npm run dev       # start Vite dev server
npm test          # run Vitest search regression suite (25 tests)
npm run typecheck # run TypeScript strict check
npm run build     # production build to dist/
```

> **Windows PowerShell note:** If execution policy blocks `npm.ps1`, use `npm.cmd` instead.

## Project Structure

```text
├── public/data/companies.csv       # Verbatim 600-company dataset
├── src/
│   ├── data/loadCompanies.ts       # RFC-4180 CSV parser + pre-indexed dataset
│   ├── lib/
│   │   ├── normalize.ts            # Abbreviation expansion, stem & CIN decoder
│   │   ├── distance.ts             # Damerau-Levenshtein + length-scaled budget
│   │   ├── searchEngine.ts         # Multi-tier scoring, facets & twin metadata
│   │   ├── searchEngine.test.ts    # 25 automated regression tests
│   │   └── format.ts               # Indian ₹ Cr/L formatting & safe highlights
│   ├── hooks/useSearchState.ts     # URL-synced search/filter/sort state
│   ├── components/                 # Focused, accessible responsive components
│   └── App.tsx
├── ai-chats/                       # Unedited AI conversation exports (.md)
└── vercel.json                     # SPA rewrite config for Vercel
```

## Real Bug Caught During Verification

While running the initial Vitest suite, filtering `"Manthan Logistics"` to `Telangana` + `Active` returned **4** companies instead of **2**, and filtering `"Kaveriya Trading"` to `Kerala` + `Strike Off` returned **1** instead of triggering the filter-blocked state. Root cause: weak single-token partial fallbacks (e.g., matching only `"Logistics"` or `"Trading"`) were leaking into exact twin result sets. Fix: suppress `partial_name` / `partial_old_name` hits whenever stronger all-token matches (exact, prefix, or fuzzy) exist, while preserving them as labeled fallbacks when no all-token match exists (e.g., `"kaveriya nonexistent"`).
