# Phase 1: CSV Upload and Parsing - Research

**Researched:** 2026-06-01
**Domain:** Next.js 15 scaffold + CSV ingestion pipeline (react-dropzone, PapaParse, TypeScript type system)
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| INGST-01 | User can upload a LinkedIn analytics CSV via drag-and-drop or file browse | react-dropzone useDropzone hook with getRootProps/getInputProps pattern; accept prop for CSV MIME types |
| INGST-02 | App detects Creator Analytics and Standard Post Analytics export formats automatically via column alias mapping | columnMap from spec; flexible alias mapper tries each alias in order; format detected by which canonical columns resolve |
| INGST-03 | App strips UTF-8 BOM from CSV before parsing to prevent first-column corruption | stripBOM() before Papa.parse(); charCodeAt(0) === 0xFEFF check is the correct approach; PapaParse does NOT strip BOM automatically |
| INGST-04 | Parse confirmation shows post count, date range covered, and key columns detected | ParseConfirmation.tsx reads ParsedData type; date range derived from min/max of mapped date column |
| INGST-05 | Clear error shown if CSV format is unrecognized, with instructions to try the other export method | Unrecognized = zero required columns resolve after alias mapping; surface spec-defined error message |
| INGST-06 | Clear error shown if fewer than 5 posts are detected | Check parsedRows.length after BOM strip + parse + alias map; gate before storing or confirming |
</phase_requirements>

---

## Summary

Phase 1 is the project scaffold phase AND the data ingestion pipeline phase. It covers two distinct concerns that must both complete before Phase 2 can begin: (1) bootstrapping the Next.js 15 application with the correct stack, and (2) implementing the CSV parsing pipeline that produces typed `LinkedInPost[]` data as its output. Every subsequent phase is downstream of this typed array — if the alias mapping silently fails, all charts, transforms, and AI analysis produce garbage.

The technical surface area for this phase is well-understood and all libraries are stable. The primary risk is not in the code logic itself but in real-world LinkedIn CSV format variance — the column alias map in the spec is a strong starting point but must be verified against an actual LinkedIn export before Phase 1 is declared complete. The BOM pitfall is the single most likely cause of silent data corruption: PapaParse does not strip BOM automatically, LinkedIn CSVs consistently include it, and the symptom (all dates `undefined`) appears only at runtime when data flows downstream.

The project scaffolds as a subdirectory `linkedin-analytics-dashboard/` inside the current working directory. `create-next-app@15.3.9` with `--tailwind` generates a Tailwind v4 setup automatically — `globals.css` gets `@import "tailwindcss"` instead of the v3 directives, and no `tailwind.config.js` is created. Custom colors from the spec must be added manually via `@theme {}` directives in `globals.css` after scaffolding.

**Primary recommendation:** Build `lib/csvParser.ts` as a pure function that takes a string and returns `{ data: LinkedInPost[], format: 'creator' | 'standard' | 'unknown', warnings: string[] }`. This isolation makes it unit-testable without any React or browser dependency — run it against a real LinkedIn CSV in a test to confirm the alias map works before wiring the UI.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.3.9 | App Router framework, page routing | Stable line; v16 still beta for create-next-app |
| React | 19.2.7 | UI rendering | Required by Next 15+; concurrent features available |
| TypeScript | 6.0.3 (strict) | Type safety | Scaffolded by create-next-app; strict mode catches alias-map `any` bugs at compile time |
| Tailwind CSS | 4.3.0 | Utility CSS | v4 is current stable; v3 is LTS-only. New project = start on v4 |

### Feature Libraries (Phase 1 scope)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| PapaParse | 5.5.3 | CSV parsing | Client-side; handles delimiters, encoding, header normalization |
| @types/papaparse | 5.5.2 | TypeScript types for PapaParse | PapaParse does not ship its own types; required for typed ParseResult<T> |
| react-dropzone | 15.0.0 | Drag-and-drop file input | Headless hook; handles File API, drag-over states, file type filtering |
| clsx | 2.1.1 | Conditional className | Needed immediately in UploadZone and ParseConfirmation |
| tailwind-merge | 3.6.0 | Merge Tailwind classes | Pair with clsx in lib/utils.ts `cn()` helper |
| lucide-react | 1.17.0 | Icons | Upload icon, checkmark, error icon in Phase 1 UI |

### Supporting Libraries (install now, use later)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Recharts | 3.8.1 | Charts | Phase 3; install now to lock version |
| @anthropic-ai/sdk | 0.100.1 | Claude API | Phase 5; install now |
| date-fns | 4.4.0 | Date formatting | Phase 2+; used for date range display in ParseConfirmation |

### Dev Dependencies (test framework)

| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| vitest | latest | Unit test runner | Official Next.js recommendation; works with pure TS functions |
| @vitejs/plugin-react | latest | React support for Vitest | Required for component tests |
| jsdom | latest | DOM environment | Required for useDropzone tests |
| @testing-library/react | latest | Component testing | Used alongside Vitest |
| vite-tsconfig-paths | latest | Path alias resolution | Resolves `@/*` imports in tests |

**Installation:**

```bash
# Step 1: Scaffold (run from parent directory)
npx create-next-app@15.3.9 linkedin-analytics-dashboard \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*"

cd linkedin-analytics-dashboard

# Step 2: Feature libraries
npm install papaparse @types/papaparse react-dropzone recharts @anthropic-ai/sdk date-fns clsx tailwind-merge lucide-react

# Step 3: Test framework
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom vite-tsconfig-paths
```

---

## Architecture Patterns

### Recommended Project Structure

```
linkedin-analytics-dashboard/
├── app/
│   ├── page.tsx                    # Upload page (thin server shell — mounts UploadZone)
│   ├── layout.tsx                  # Root layout, fonts, metadata
│   ├── globals.css                 # @import "tailwindcss" + @theme { custom colors }
│   └── dashboard/
│       └── page.tsx                # Dashboard page (Phase 2+)
├── components/
│   ├── UploadZone.tsx              # 'use client' — react-dropzone + PapaParse trigger
│   └── ParseConfirmation.tsx       # 'use client' — post count, date range, key columns
├── lib/
│   ├── csvParser.ts                # Pure TS — BOM strip, Papa.parse, alias mapper
│   └── utils.ts                    # cn() helper (clsx + tailwind-merge)
├── types/
│   ├── analytics.ts                # LinkedInPost, ParsedData, SummaryStats
│   └── analysis.ts                 # AI response schema (Phase 5 — create stub now)
├── __tests__/
│   └── csvParser.test.ts           # Unit tests for stripBOM, aliasMapper, parseCSV
├── vitest.config.mts               # Vitest config with jsdom environment
└── .env.local                      # ANTHROPIC_API_KEY (stub for now)
```

### Pattern 1: Pure CSV Parser Function

**What:** `lib/csvParser.ts` exports a single `parseLinkedInCSV(csvText: string)` function with no React dependency. It strips BOM, calls Papa.parse, runs the alias mapper, validates, and returns a typed result.

**When to use:** All CSV parsing logic lives here. UploadZone calls this function with the FileReader result. This makes the parser unit-testable independently of the component.

**Example:**

```typescript
// lib/csvParser.ts
import Papa from 'papaparse';
import type { LinkedInPost } from '@/types/analytics';

export type ParseResult =
  | { success: true; posts: LinkedInPost[]; format: 'creator' | 'standard'; warnings: string[] }
  | { success: false; error: string };

function stripBOM(text: string): string {
  return text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
}

const COLUMN_MAP = {
  date: ['Date', 'Post date', 'Published date', 'Created date'],
  impressions: ['Impressions', 'Total impressions'],
  uniqueImpressions: ['Unique impressions'],
  clicks: ['Clicks', 'Link clicks'],
  likes: ['Likes', 'Reactions'],
  comments: ['Comments'],
  shares: ['Shares', 'Reposts'],
  follows: ['Follows', 'New followers from post'],
  engagementRate: ['Engagement rate', 'Engagement Rate (%)'],
  content: ['Post title', 'Content', 'Post content', 'Title'],
} as const;

type CanonicalKey = keyof typeof COLUMN_MAP;

function buildAliasMapper(headers: string[]): Record<CanonicalKey, string | null> {
  // Normalize actual headers to trimmed lowercase for comparison
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase());

  const result = {} as Record<CanonicalKey, string | null>;

  for (const [canonical, aliases] of Object.entries(COLUMN_MAP) as [CanonicalKey, readonly string[]][]) {
    const match = aliases.find(alias =>
      normalizedHeaders.includes(alias.trim().toLowerCase())
    );
    // Return the original (non-lowercased) header if found, for PapaParse row access
    if (match) {
      const idx = normalizedHeaders.indexOf(match.trim().toLowerCase());
      result[canonical] = headers[idx];
    } else {
      result[canonical] = null;
    }
  }

  return result;
}

export function parseLinkedInCSV(csvText: string): ParseResult {
  const clean = stripBOM(csvText);

  const { data, errors, meta } = Papa.parse<Record<string, unknown>>(clean, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });

  if (errors.length > 0 && data.length === 0) {
    return { success: false, error: 'Failed to parse CSV. Check that the file is not corrupted.' };
  }

  const headers = meta.fields ?? [];
  const aliasMap = buildAliasMapper(headers);

  // Require at minimum: date + impressions + engagementRate
  if (!aliasMap.date || !aliasMap.impressions) {
    return {
      success: false,
      error:
        "We couldn't map this file to a LinkedIn analytics export. Try exporting from linkedin.com/analytics/creator and upload again.",
    };
  }

  if (data.length < 5) {
    return {
      success: false,
      error: 'We need at least 5 posts to generate a meaningful analysis. Export a longer date range and try again.',
    };
  }

  // Detect format: Creator exports have 'uniqueImpressions'; Standard may not
  const format: 'creator' | 'standard' = aliasMap.uniqueImpressions ? 'creator' : 'standard';

  const warnings: string[] = [];
  const emptyContentCount = data.filter(row => !aliasMap.content || !row[aliasMap.content]).length;
  if (emptyContentCount > data.length * 0.5) {
    warnings.push(
      'Most posts are missing content text. For AI analysis, export from linkedin.com/analytics/creator which includes full post content.'
    );
  }

  const posts: LinkedInPost[] = data.map(row => ({
    date: aliasMap.date ? String(row[aliasMap.date] ?? '') : '',
    impressions: aliasMap.impressions ? Number(row[aliasMap.impressions] ?? 0) : 0,
    uniqueImpressions: aliasMap.uniqueImpressions ? Number(row[aliasMap.uniqueImpressions] ?? 0) : 0,
    clicks: aliasMap.clicks ? Number(row[aliasMap.clicks] ?? 0) : 0,
    likes: aliasMap.likes ? Number(row[aliasMap.likes] ?? 0) : 0,
    comments: aliasMap.comments ? Number(row[aliasMap.comments] ?? 0) : 0,
    shares: aliasMap.shares ? Number(row[aliasMap.shares] ?? 0) : 0,
    follows: aliasMap.follows ? Number(row[aliasMap.follows] ?? 0) : 0,
    engagementRate: aliasMap.engagementRate ? Number(row[aliasMap.engagementRate] ?? 0) : 0,
    content: aliasMap.content ? String(row[aliasMap.content] ?? '') : '',
  }));

  return { success: true, posts, format, warnings };
}
```

### Pattern 2: react-dropzone useDropzone in a 'use client' Component

**What:** UploadZone is a `'use client'` component that uses the `useDropzone` hook. It reads the file via `FileReader.readAsText()`, then calls `parseLinkedInCSV()`.

**When to use:** Any file input that needs drag-and-drop behavior. The `accept` prop uses MIME type keys with extension arrays.

**CRITICAL — CSV accept prop must cover cross-platform MIME variance:**
On macOS, CSV files report as `text/plain`. On Windows, they report as `application/vnd.ms-excel`. The `text/csv` MIME type is the correct standard but is inconsistently applied. Accept all three to prevent cross-platform rejection.

```typescript
// components/UploadZone.tsx
'use client';

import { useDropzone } from 'react-dropzone';
import { useCallback, useState } from 'react';
import { parseLinkedInCSV } from '@/lib/csvParser';
import type { LinkedInPost } from '@/types/analytics';

interface UploadZoneProps {
  onParsed: (posts: LinkedInPost[], format: 'creator' | 'standard', warnings: string[]) => void;
  onError: (message: string) => void;
}

export default function UploadZone({ onParsed, onError }: UploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text !== 'string') return;

      const result = parseLinkedInCSV(text);
      if (result.success) {
        onParsed(result.posts, result.format, result.warnings);
      } else {
        onError(result.error);
      }
    };
    reader.readAsText(file, 'UTF-8');
  }, [onParsed, onError]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'text/plain': ['.csv'],
      'application/vnd.ms-excel': ['.csv'],
    },
    multiple: false,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
  });

  return (
    <div
      {...getRootProps()}
      className={/* Tailwind classes */ ''}
    >
      <input {...getInputProps()} />
      {/* UI content */}
    </div>
  );
}
```

### Pattern 3: Tailwind v4 Color System in globals.css

**What:** Tailwind v4 has NO `tailwind.config.js`. Custom colors from the spec are declared in `globals.css` using `@theme {}` directives.

**When to use:** Always in v4. Any attempt to use a `tailwind.config.js` will be ignored.

```css
/* app/globals.css — generated by create-next-app with --tailwind */
@import "tailwindcss";

@theme {
  --color-primary: #3B82F6;       /* Slate blue — accent */
  --color-positive: #10B981;      /* Emerald green — up/positive */
  --color-background: #FAFAFA;    /* Near-white background */
  --color-chart-blue: #3B82F6;    /* Chart palette: blue */
  --color-chart-green: #6B8F71;   /* Chart palette: sage green */
  --color-chart-amber: #F59E0B;   /* Chart palette: amber */
  --color-chart-rose: #F43F5E;    /* Chart palette: rose */
}
```

After this, use `bg-primary`, `text-positive`, etc. as Tailwind utility classes.

### Pattern 4: TypeScript Types as the Single Source of Truth

**What:** Define all types in `types/analytics.ts` FIRST, before writing any parser or component code. Types are the contract between phases.

```typescript
// types/analytics.ts
export interface LinkedInPost {
  date: string;               // Raw date string from CSV — parse with new Date() downstream
  impressions: number;
  uniqueImpressions: number;
  clicks: number;
  likes: number;
  comments: number;
  shares: number;
  follows: number;
  engagementRate: number;     // Raw value from CSV — may be decimal (0.023) or percent (2.3)
  content: string;            // Empty string if not present in this export format
}

export type ExportFormat = 'creator' | 'standard';

export interface ParsedData {
  posts: LinkedInPost[];
  format: ExportFormat;
  warnings: string[];         // Non-blocking warnings (e.g., missing content column)
  parsedAt: number;           // Date.now() — for sessionStorage freshness check (Phase 2)
}

// SummaryStats defined in Phase 2 — stub the interface here so imports compile
export interface SummaryStats {
  totalImpressions: number;
  avgEngagementRate: number;
  topPost: LinkedInPost;
  postCount: number;
}
```

### Anti-Patterns to Avoid

- **Using `any` for PapaParse row type:** Type the result as `Papa.parse<Record<string, unknown>>()`. Never use `any` — TypeScript strict mode will catch downstream errors that `any` would hide.
- **Alias-mapping in the component:** All parsing logic in `lib/csvParser.ts`, not inside `UploadZone.tsx`. Components only handle UI state.
- **Storing raw PapaParse output in sessionStorage:** Only store the normalized `LinkedInPost[]` array. Raw PapaParse output includes metadata, the unparsed string, and `errors[]` that bloat the payload and may include the BOM.
- **Calling `new Date()` inside the parser:** Date strings from LinkedIn CSVs (`"2024-01-15"`) should be kept as strings in `LinkedInPost.date` and parsed with `new Date()` in `dataTransforms.ts` (Phase 2). Premature Date construction inside the parser makes it harder to test.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSV parsing | Custom string splitter | PapaParse 5.5.3 | Handles quoted fields, escaped commas, CRLF, BOM detection reference, encoding, empty lines |
| File drag-and-drop | Custom `onDrop`/`onDragOver` event handlers | react-dropzone 15 | Handles browser compatibility, File API abstractions, rejected file callbacks, programmatic open |
| Class composition | Custom class string builder | clsx + tailwind-merge | `clsx` handles conditionals; `tailwind-merge` prevents Tailwind class conflicts (e.g., two `text-*` classes) |

**Key insight:** PapaParse handles the edge cases that make CSV parsing deceptively hard — commas inside quoted fields, Windows CRLF line endings, multiple encodings. A hand-rolled CSV split on `,` will fail on LinkedIn CSVs with post content containing commas.

---

## Common Pitfalls

### Pitfall 1: LinkedIn CSV BOM Corrupts First Column Header

**What goes wrong:** LinkedIn exports UTF-8 with BOM (`﻿` prepended). PapaParse does NOT strip this automatically. The first column header becomes `"﻿Date"` instead of `"Date"`. Every alias lookup for `date` returns `undefined`. All date values across all rows are `undefined`. The failure is silent — parse "succeeds" but produces unusable data.

**Why it happens:** PapaParse documents `Papa.BYTE_ORDER_MARK` but does not strip it in the default config. The BOM is a valid Unicode character that PapaParse treats as part of the first header key.

**How to avoid:** `text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text` before calling `Papa.parse()`. This is the correct, minimal fix. Do not rely on any PapaParse option to handle this — there is no documented `stripBOM: true` option in v5.

**Warning signs:** `Object.keys(parsedRows[0])[0]` starts with `﻿` or `ï»¿`. Date column is `undefined` on all rows.

### Pitfall 2: CSV MIME Type Varies by Platform

**What goes wrong:** The `accept` prop on `useDropzone` uses MIME types as keys. If only `text/csv` is specified, the dropzone rejects all CSV files on macOS (which reports them as `text/plain`) and on some Windows configurations (which report them as `application/vnd.ms-excel`).

**How to avoid:** Accept all three MIME types for `.csv` extension. See the `useDropzone` example above.

**Warning signs:** Dropzone shows "File rejected" for a valid CSV on one platform but accepts it on another.

### Pitfall 3: dynamicTyping Parses Some Date Strings as Numbers

**What goes wrong:** PapaParse's `dynamicTyping: true` attempts to convert strings to native types. Date strings like `"2024-01-15"` may be left as strings (good), but formatted dates like `"01/15/2024"` or `"January 15, 2024"` may be converted to `NaN` or a timestamp number depending on the JavaScript engine. LinkedIn typically uses ISO-like date formats (`"2024-01-15"` or `"Jan 15, 2024"`), but this is not guaranteed.

**How to avoid:** Accept that `LinkedInPost.date` is a string. Do not expect it to be a `Date` object. Parse explicitly with `new Date(post.date)` only in `dataTransforms.ts` where dates are actually needed for calculations.

### Pitfall 4: Alias Mapper Misses on Casing or Whitespace

**What goes wrong:** LinkedIn CSV headers sometimes have leading/trailing spaces or mixed casing not accounted for in the alias list. `"Engagement Rate"` and `"Engagement rate"` are different strings. The alias list in the spec uses exact casing — if LinkedIn's actual export differs by even one character, the column silently maps to `null`.

**How to avoid:** In `buildAliasMapper`, normalize both the actual header AND the alias to trimmed lowercase before comparing. Store the original (un-normalized) header key for actual row value access.

### Pitfall 5: Scaffold Directory Confusion

**What goes wrong:** Running `create-next-app` from INSIDE the project directory creates the Next.js app at the same level as `.planning/`. Running it from the PARENT directory creates it as a subdirectory.

**How to avoid:** The project scaffolds as `linkedin-analytics-dashboard/` inside the current working directory (`/Users/briansaporito/Desktop/LinkedIn Projects/Linkedin analytics dashboard/`). This means the create-next-app command runs from `/Users/briansaporito/Desktop/LinkedIn Projects/Linkedin analytics dashboard/` and creates `/Users/briansaporito/Desktop/LinkedIn Projects/Linkedin analytics dashboard/linkedin-analytics-dashboard/`.

**Warning signs:** `package.json` appears at the same level as `.planning/` instead of inside `linkedin-analytics-dashboard/`.

---

## Code Examples

### Vitest Config for Pure TS Functions

```typescript
// vitest.config.mts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
  },
});
```

```json
// package.json scripts addition
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run"
  }
}
```

### BOM Stripping Unit Test

```typescript
// __tests__/csvParser.test.ts
import { describe, it, expect } from 'vitest';
import { parseLinkedInCSV } from '@/lib/csvParser';

const BOM = '﻿';
const VALID_CREATOR_CSV = `Date,Impressions,Unique impressions,Clicks,Likes,Comments,Shares,Follows,Engagement rate,Post title
2024-01-15,1200,900,45,30,8,5,3,0.073,"My first post about AI"
2024-01-22,850,700,20,15,3,2,1,0.047,"Lessons from building in public"
2024-01-29,2100,1500,90,80,20,15,8,0.100,"Why I quit my job"
2024-02-05,650,500,10,8,1,0,0,0.029,"A quick hot take"
2024-02-12,1800,1200,60,55,12,10,5,0.082,"The framework I use every week"`;

describe('parseLinkedInCSV', () => {
  it('strips UTF-8 BOM so first column header is clean', () => {
    const result = parseLinkedInCSV(BOM + VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.posts[0].date).toBe('2024-01-15');
    }
  });

  it('returns success with 5 valid posts', () => {
    const result = parseLinkedInCSV(VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.posts).toHaveLength(5);
    }
  });

  it('returns error if fewer than 5 posts', () => {
    const shortCSV = VALID_CREATOR_CSV.split('\n').slice(0, 4).join('\n'); // header + 3 rows
    const result = parseLinkedInCSV(shortCSV);
    expect(result.success).toBe(false);
  });

  it('detects creator format when Unique impressions column present', () => {
    const result = parseLinkedInCSV(VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.format).toBe('creator');
    }
  });

  it('returns error for unrecognized format', () => {
    const garbage = 'Name,Email,Phone\nJohn,john@test.com,555-1234';
    const result = parseLinkedInCSV(garbage);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('linkedin.com/analytics/creator');
    }
  });
});
```

### ParseConfirmation Component Structure

```typescript
// components/ParseConfirmation.tsx
'use client';

import type { LinkedInPost, ExportFormat } from '@/types/analytics';

interface ParseConfirmationProps {
  posts: LinkedInPost[];
  format: ExportFormat;
  warnings: string[];
  onContinue: () => void;
}

export default function ParseConfirmation({ posts, format, warnings, onContinue }: ParseConfirmationProps) {
  const dates = posts
    .map(p => new Date(p.date))
    .filter(d => !isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());

  const earliest = dates[0];
  const latest = dates[dates.length - 1];

  const formatDate = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="/* green confirmation banner */">
      <p>
        Found {posts.length} posts from {earliest ? formatDate(earliest) : '?'} to{' '}
        {latest ? formatDate(latest) : '?'}. Ready to analyze.
      </p>
      <p>Format detected: {format === 'creator' ? 'Creator Analytics' : 'Standard Post Analytics'}</p>
      {warnings.map((w, i) => (
        <p key={i} className="/* warning style */">{w}</p>
      ))}
      <button onClick={onContinue}>Continue to Dashboard</button>
    </div>
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `tailwind.config.js` with `theme.extend.colors` | `@theme {}` directives in `globals.css` | Tailwind v4 (Jan 2025) | Breaking — v3 config is silently ignored in v4 projects |
| `@tailwind base; @tailwind components; @tailwind utilities` | `@import "tailwindcss"` | Tailwind v4 (Jan 2025) | Required change; create-next-app handles this automatically |
| `pages/api/` route handlers (Pages Router) | `app/api/[route]/route.ts` (App Router) | Next.js 13+ | Phase 5 concern; App Router is the standard for Next 15 |
| `@tailwindcss/postcss` as separate install | Auto-configured by `create-next-app --tailwind` | Next.js 15 + Tailwind v4 | No manual PostCSS config needed when using create-next-app |
| `react-dropzone` `accept` as string array `['.csv']` | `accept` as object `{ 'text/csv': ['.csv'] }` | react-dropzone v12+ | Breaking change from older docs; object form is required |

**Deprecated/outdated:**

- `tailwind.config.js`: Does not exist in v4 projects. Any tutorial using it is for v3.
- `@tailwind base/components/utilities` directives: Replaced by `@import "tailwindcss"` in v4.
- `accept={['.csv']}` string array form in react-dropzone: Was v11 API. v12+ requires MIME type object.
- `Papa.parse(file, { ... })` with a `File` object directly: Works in some PapaParse versions but is less reliable than `FileReader.readAsText()` + `Papa.parse(text, { ... })`. Use the string form.

---

## Open Questions

1. **Real LinkedIn CSV column header verification**
   - What we know: The spec's `columnMap` covers the main aliases from training data + spec author's real exports
   - What's unclear: LinkedIn has changed export column names in the past; the actual headers in a 2026 export may differ. Critical unknown: is the date column `"Date"` or `"Post date"`? Is content `"Post title"` or `"Content"`?
   - Recommendation: Phase 1 is NOT complete until the alias mapper is tested against a real LinkedIn CSV. Add this as an explicit task checkpoint. If a column doesn't map, update `COLUMN_MAP` before proceeding to Phase 2.

2. **Standard export content column completeness**
   - What we know: Standard (non-Creator) exports often have empty content columns
   - What's unclear: Whether 2026 Standard exports now include content, or if this is still a known gap
   - Recommendation: Implement the `> 50% empty content` warning in Phase 1 regardless; it is a non-blocking advisory and costs nothing to add.

3. **`create-next-app@15.3.9` exact output**
   - What we know: `--tailwind` generates a v4 setup with `@import "tailwindcss"` in globals.css; no `tailwind.config.js` is created
   - What's unclear: Whether any example components are generated that use v3 class patterns that need to be updated
   - Recommendation: After scaffolding, check `app/globals.css` — if it contains `@tailwind base`, the scaffold used v3 configuration and needs manual correction.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest (latest) with @vitejs/plugin-react |
| Config file | `linkedin-analytics-dashboard/vitest.config.mts` — does not exist yet (Wave 0 gap) |
| Quick run command | `npm run test:run -- __tests__/csvParser.test.ts` |
| Full suite command | `npm run test:run` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INGST-01 | File is accepted by dropzone and FileReader produces a string | Manual smoke | Upload a real LinkedIn CSV, confirm ParseConfirmation renders | ❌ Wave 0 |
| INGST-02 | Creator format detected when `uniqueImpressions` column present; Standard when absent | Unit | `npm run test:run -- __tests__/csvParser.test.ts` (format detection test) | ❌ Wave 0 |
| INGST-03 | BOM-prefixed CSV produces clean first column header (`date` maps correctly) | Unit | `npm run test:run -- __tests__/csvParser.test.ts` (BOM test) | ❌ Wave 0 |
| INGST-04 | ParseConfirmation renders correct post count, date range min/max, format label | Manual smoke | Upload valid CSV, inspect rendered confirmation banner | ❌ Wave 0 |
| INGST-05 | Unrecognized CSV (no required columns) returns error with correct message text | Unit | `npm run test:run -- __tests__/csvParser.test.ts` (unrecognized format test) | ❌ Wave 0 |
| INGST-06 | CSV with fewer than 5 rows returns error | Unit | `npm run test:run -- __tests__/csvParser.test.ts` (post count test) | ❌ Wave 0 |

### What Each Validation Proves

**BOM validation (INGST-03):**
- Construct `'﻿' + validCSV` as a test fixture
- Call `parseLinkedInCSV()` and assert `result.success === true`
- Assert `result.posts[0].date !== ''` and does not start with `﻿`
- Assert `Object.keys` of parsed row[0] — the first key must not contain the BOM character

**Dual-format detection validation (INGST-02):**
- Creator fixture: CSV with `Unique impressions` column → assert `result.format === 'creator'`
- Standard fixture: CSV without `Unique impressions` column (but with `Impressions`) → assert `result.format === 'standard'`
- Both fixtures must have 5+ rows and pass the minimum post check

**Alias mapper validation (INGST-02 + INGST-05):**
- Unrecognized format: CSV with no matching columns → `result.success === false`, error includes `linkedin.com/analytics/creator`
- Date alias: fixture with `"Post date"` header instead of `"Date"` → `result.posts[0].date` must be populated
- Engagement rate alias: fixture with `"Engagement Rate (%)"` → `result.posts[0].engagementRate` must be a number

**Post count threshold (INGST-06):**
- 4-row CSV (header + 4 data rows) → `result.success === false`, error mentions "5 posts" and "longer date range"
- 5-row CSV → `result.success === true`

**Content column warning (implicit, tested in INGST-04 flow):**
- CSV with blank content column on all rows → `result.warnings.length > 0`, warning text mentions `linkedin.com/analytics/creator`

### Unit-Testable Functions vs Integration/Manual

| Function/Behavior | Testable? | Reason |
|-------------------|-----------|--------|
| `stripBOM(text)` | Unit | Pure function, no dependencies |
| `buildAliasMapper(headers)` | Unit | Pure function, takes string array |
| `parseLinkedInCSV(csvText)` | Unit | Pure function, depends only on PapaParse |
| `UploadZone` drag-and-drop acceptance | Manual smoke | Requires real browser File API and drag events |
| `FileReader.readAsText()` | Manual smoke | Browser API, impractical to mock in unit tests |
| `ParseConfirmation` date range display | Manual smoke | Requires rendered DOM with real post data |
| Dropzone MIME type cross-platform rejection | Manual smoke (per platform) | Must test on real macOS + Windows |

### Sampling Rate

- **Per task:** `npm run test:run -- __tests__/csvParser.test.ts` (runs in < 5 seconds)
- **Per wave merge:** `npm run test:run` (full suite)
- **Phase gate:** All unit tests green + manual smoke test with real LinkedIn CSV passes before Phase 1 is declared complete

### Wave 0 Gaps (must create before implementation)

- [ ] `linkedin-analytics-dashboard/vitest.config.mts` — Vitest config with jsdom environment
- [ ] `linkedin-analytics-dashboard/__tests__/csvParser.test.ts` — unit tests for all pure functions
- [ ] `linkedin-analytics-dashboard/types/analytics.ts` — LinkedInPost, ParsedData, ExportFormat types
- [ ] `linkedin-analytics-dashboard/types/analysis.ts` — stub file (AI response types for Phase 5)
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom vite-tsconfig-paths`
- [ ] Add `"test": "vitest"` and `"test:run": "vitest run"` to `package.json` scripts

---

## Sources

### Primary (HIGH confidence)

- npm registry — all package versions verified 2026-06-01
- Next.js official docs (nextjs.org/docs/app/guides/testing/vitest) — Vitest setup, config, install commands — fetched 2026-06-01
- PapaParse v5 official docs (papaparse.com/docs) — parse options, result structure, BOM behavior — fetched 2026-06-01
- Project spec `linkedin-analytics-dashboard-spec.md` — column alias map, error messages, file structure, color system
- Project research `STACK.md`, `PITFALLS.md`, `SUMMARY.md` — all loaded as primary context

### Secondary (MEDIUM confidence)

- react-dropzone official docs (react-dropzone.js.org) — accept prop MIME type object format confirmed via search; CSV cross-platform MIME variance from GitHub issue #1285 (text/plain on macOS, application/vnd.ms-excel on Windows)
- Tailwind v4 + Next.js 15 — create-next-app generates `@import "tailwindcss"` and no tailwind.config.js confirmed via WebSearch cross-reference with official Tailwind docs
- WebSearch: "vitest next.js 15 unit testing setup 2025" — confirmed manual install packages and vitest.config.mts pattern

### Tertiary (LOW confidence)

- LinkedIn CSV column name variants — spec + training data; authoritative source is a real LinkedIn CSV export (validate in Phase 1 task)

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — all versions npm-verified; create-next-app behavior confirmed via official docs and search
- Architecture: HIGH — pure function parser pattern is standard; react-dropzone hook API is well-documented; Tailwind v4 config model confirmed
- Pitfalls: HIGH for BOM (widely documented PapaParse issue, charCodeAt fix is canonical); MEDIUM for CSV MIME type variance (platform-dependent behavior from GitHub issues); MEDIUM for column alias completeness (only authoritative verification is a real LinkedIn CSV)
- Test framework: HIGH — Vitest + Next.js 15 is the official recommended approach per Next.js docs

**Research date:** 2026-06-01
**Valid until:** 2026-09-01 (stack is stable; Tailwind v4 and Next.js 15 are not in active breaking-change cycles)
