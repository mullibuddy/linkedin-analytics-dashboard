# Phase 2: Hero Stats and Data Transforms - Research

**Researched:** 2026-06-02
**Domain:** Data transform layer (pure TypeScript), React stat display component, sessionStorage integration, TDD with Vitest
**Confidence:** HIGH — all findings draw directly from existing Phase 1 source code, type contracts already defined in the project, and verified framework patterns

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | Hero stats bar shows total impressions, average engagement rate (%), best performing post, and post count | `SummaryStats` type stub exists in `types/analytics.ts`; `computeSummaryStats()` in `dataTransforms.ts` populates it; `HeroStats` component renders it |
| TECH-01 | Engagement rate normalized from decimal to percentage in `dataTransforms.ts` | `engagementRate` field on `LinkedInPost` is raw CSV value (may be 0.023); normalization logic and edge cases documented below |
| TECH-02 | Parsed CSV data passed from upload page to dashboard via sessionStorage | Upload page already writes `linkedinData` key with `JSON.stringify(ParsedData)`; dashboard reads it in `useEffect` |
| TECH-03 | Dashboard page redirects to upload if sessionStorage data is missing | Stub in `dashboard/page.tsx` already implements `router.replace('/')` on null; Phase 2 keeps this guard and adds loading/error states |
</phase_requirements>

---

## Summary

Phase 2 is entirely about proving the numbers before building anything visual. The implementation has three parts: (1) a pure-function `dataTransforms.ts` module that takes `LinkedInPost[]` and produces a typed `SummaryStats`, (2) a `HeroStats` client component that renders those stats in a 4-card bar, and (3) wiring the dashboard page to read `sessionStorage`, compute stats, and render the bar with correct formatting.

The good news: Phase 1 did the hard work. The `SummaryStats` interface is already defined in `types/analytics.ts` with exactly the right fields. The `ParsedData` type is already serialized to `sessionStorage` key `'linkedinData'`. The dashboard page stub already has the null-guard redirect and `useEffect` pattern. Phase 2 fills in the logic — it does not change any of this structure.

The single most important correctness requirement is engagement rate normalization. LinkedIn's CSV stores it as a decimal (e.g., `0.023`). `HeroStats` must display `2.3%`, not `0.023%`. This normalization belongs in `dataTransforms.ts` (not in the component), and must be tested with a fixture that includes the real decimal values from the test CSV.

**Primary recommendation:** Build `dataTransforms.ts` first with failing tests (RED), make them GREEN, then build `HeroStats` as a pure presentational component that receives `SummaryStats` as a prop.

---

## Standard Stack

### Core (all already installed)

| Library | Version | Purpose | Role in Phase 2 |
|---------|---------|---------|-----------------|
| TypeScript | ^5 | Static typing | `computeSummaryStats()` is fully typed; `SummaryStats` interface is the contract |
| Vitest | ^4.1.8 | Unit testing | TDD for `dataTransforms.ts`; environment is jsdom (already configured) |
| React 19 | ^19.0.0 | UI rendering | `HeroStats` component — needs `'use client'` (uses state from parent) |
| Next.js 15 App Router | 15.3.9 | Routing | `useRouter`, `useEffect` in `dashboard/page.tsx` |
| Tailwind v4 | ^4 | Styling | Custom tokens already in `globals.css`; no new tokens needed for this phase |
| clsx + tailwind-merge | ^2.1.1 / ^3.6.0 | Conditional classes | `cn()` from `lib/utils.ts` already exists |
| lucide-react | ^1.17.0 | Icons | Optional stat card icons (TrendingUp, Users, BarChart2, Star) |

No new packages to install. Everything is already in `package.json`.

---

## Architecture Patterns

### Recommended File Structure for Phase 2

```
lib/
└── dataTransforms.ts        # NEW — pure functions, no React imports

components/
└── HeroStats.tsx            # NEW — 'use client', receives SummaryStats as prop

__tests__/
└── dataTransforms.test.ts   # NEW — TDD fixtures, written RED first

app/dashboard/
└── page.tsx                 # MODIFY — add computeSummaryStats call + HeroStats render
```

### Pattern 1: Pure Transform Module (dataTransforms.ts)

**What:** A zero-React, zero-browser module of pure functions. Just TypeScript and math. Same design pattern as `lib/csvParser.ts`.

**When to use:** Any computation that takes `LinkedInPost[]` and returns derived data. This keeps the logic independently testable in Node/Vitest without jsdom.

```typescript
// lib/dataTransforms.ts
import type { LinkedInPost, SummaryStats } from '@/types/analytics';

export function normalizeEngagementRate(value: number): number {
  // LinkedIn CSV: decimal format (0.023) → display format (2.3)
  // Guard: if value >= 1, assume already in percentage form (e.g., "Engagement Rate (%)" column)
  // Guard: handle NaN and negative values defensively
  if (!isFinite(value) || value < 0) return 0;
  return value < 1 ? value * 100 : value;
}

export function computeSummaryStats(posts: LinkedInPost[]): SummaryStats {
  if (posts.length === 0) {
    // Return a zero-state rather than throwing — dashboard should never show NaN
    return { totalImpressions: 0, avgEngagementRate: 0, topPost: {} as LinkedInPost, postCount: 0 };
  }

  const totalImpressions = posts.reduce((sum, p) => sum + p.impressions, 0);

  const normalizedRates = posts.map(p => normalizeEngagementRate(p.engagementRate));
  const avgEngagementRate = normalizedRates.reduce((sum, r) => sum + r, 0) / posts.length;

  const topPost = posts.reduce((best, p) => p.impressions > best.impressions ? p : best, posts[0]);

  return {
    totalImpressions,
    avgEngagementRate,   // Already normalized — stored as percentage value (e.g., 2.3, not 0.023)
    topPost,
    postCount: posts.length,
  };
}
```

**Key decisions encoded here:**
- `normalizeEngagementRate` is exported separately so it can be unit-tested in isolation
- `computeSummaryStats` stores `avgEngagementRate` as an already-normalized percentage (e.g., 2.3) — NOT as a decimal. The `HeroStats` component calls `.toFixed(1) + '%'` for display only; no further math in the component.
- Empty array returns a zero-state, not a throw, to avoid dashboard crash on edge case

### Pattern 2: HeroStats Component

**What:** A `'use client'` presentational component. Receives `SummaryStats` as a required prop and renders 4 stat cards in a horizontal row.

**When to use:** Pure display — no internal state, no useEffect, no data fetching. All data comes from props.

```typescript
// components/HeroStats.tsx
'use client';

import type { SummaryStats } from '@/types/analytics';
import { cn } from '@/lib/utils';

interface HeroStatsProps {
  stats: SummaryStats;
}

export default function HeroStats({ stats }: HeroStatsProps) {
  const topPostTitle = stats.topPost.content
    ? stats.topPost.content.slice(0, 60) + (stats.topPost.content.length > 60 ? '...' : '')
    : 'No content available';

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <StatCard label="Total Impressions" value={stats.totalImpressions.toLocaleString()} />
      <StatCard label="Avg Engagement" value={stats.avgEngagementRate.toFixed(1) + '%'} />
      <StatCard label="Top Post" value={topPostTitle} small />
      <StatCard label="Post Count" value={stats.postCount.toString()} />
    </div>
  );
}
```

**Layout: 2-column on mobile, 4-column on md+**. Uses Tailwind v4 tokens already defined in `globals.css` (`bg-background`, `text-primary`, `text-positive`).

### Pattern 3: Dashboard Page Wiring

**What:** The existing `dashboard/page.tsx` stub is already 90% correct. Phase 2 adds one `useMemo` call after the `parsedData` state is set.

```typescript
// app/dashboard/page.tsx — additions only
import { useMemo } from 'react'; // add to existing import
import { computeSummaryStats } from '@/lib/dataTransforms';
import HeroStats from '@/components/HeroStats';

// Inside component, after useState for parsedData:
const stats = useMemo(
  () => parsedData ? computeSummaryStats(parsedData.posts) : null,
  [parsedData]
);

// In JSX, replace the stub paragraph with:
{stats && <HeroStats stats={stats} />}
```

**Why `useMemo`:** The pitfalls research calls out that recalculating transforms on every render causes chart flicker in Phase 3. Wire it correctly now.

### Anti-Patterns to Avoid

- **Normalizing engagement rate inside HeroStats:** The component should receive already-normalized values. Normalization logic in a component is untestable without rendering.
- **Calling `computeSummaryStats` in render without `useMemo`:** Will recalculate on every state update (tooltip hover, future state changes). Memo it from the start.
- **Using `topPost.content || topPost.date` without a length guard:** Content can be an empty string. Guard explicitly: `content ? content.slice(0, 60) : fallback`.
- **Storing normalized engagement rate back into the post objects:** Do not mutate `LinkedInPost`. Normalization is a display concern handled in `computeSummaryStats` return value only.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Number formatting with commas | Custom number formatter | `Number.toLocaleString()` | Native browser API, handles locale correctly |
| Class conditional logic | String concatenation | `cn()` from `lib/utils.ts` | Already exists, handles tailwind-merge conflicts |
| Percentage display math | Extra normalization in component | `stats.avgEngagementRate.toFixed(1) + '%'` | Stats already normalized in `dataTransforms.ts` |
| Engagement rate detection | Heuristic based on column name | `value < 1 ? value * 100 : value` in `normalizeEngagementRate` | Covers both export formats cleanly |

---

## Common Pitfalls

### Pitfall 1: Engagement Rate Displays as 0.02% Instead of 2.3%

**What goes wrong:** `engagementRate` on `LinkedInPost` is the raw CSV value (e.g., `0.023`). If the component does `stats.avgEngagementRate.toFixed(1) + '%'` without the normalization having happened first, it displays `0.0%`.

**Why it happens:** The transform function forgets to multiply by 100, or normalization is skipped for the average calculation.

**How to avoid:** Test this explicitly: fixture has `engagementRate: 0.073` → computed `avgEngagementRate` must be approximately `7.3`, not `0.073`.

**Warning signs:** Hero stats bar shows `0.0%` or a value less than 1% when you know your real engagement is higher.

### Pitfall 2: topPost Is Undefined When All Impressions Are Zero

**What goes wrong:** If a CSV has posts with all-zero impressions (e.g., a freshly exported CSV before LinkedIn tallies data), `posts.reduce(...)` returns `posts[0]` correctly, but if `posts[0]` itself is undefined (empty array), it throws. Even with the empty-array guard, a CSV with one post that has `content: ''` produces a blank top post card.

**How to avoid:** Guard the empty-array case before calling `computeSummaryStats`. The `computeSummaryStats` function itself also needs an early return for `posts.length === 0`. The `HeroStats` component must handle `topPost.content` being an empty string with a fallback label.

### Pitfall 3: sessionStorage Read Happens Before Hydration

**What goes wrong:** The existing stub already handles this correctly with `useEffect`. The risk in Phase 2 is accidentally moving the sessionStorage read outside the `useEffect` (e.g., into a `useMemo` at the top level of the component), which will throw `"sessionStorage is not defined"` during SSR.

**How to avoid:** All `sessionStorage` access stays inside the existing `useEffect` in `dashboard/page.tsx`. The `useMemo` for `computeSummaryStats` is keyed on `parsedData` state — it only runs after `parsedData` is set by the `useEffect`.

### Pitfall 4: The "Engagement Rate (%)" Alias Column Already Contains Percentages

**What goes wrong:** The test fixture `ENGAGEMENT_RATE_ALIAS_CSV` (in the existing `csvParser.test.ts`) uses `Engagement Rate (%)` column header with values like `7.3` — already a percentage. If `normalizeEngagementRate` blindly multiplies all values by 100, it would return `730%` for that CSV format.

**How to avoid:** The guard `value < 1 ? value * 100 : value` in `normalizeEngagementRate` handles this correctly. The unit tests for `dataTransforms.ts` must include a fixture with already-percentage values (e.g., `7.3`) to verify the guard does not double-multiply.

---

## SummaryStats Type: Existing Contract (No Changes Needed)

The `SummaryStats` interface in `types/analytics.ts` is already fully defined and correct for Phase 2:

```typescript
// types/analytics.ts (existing — DO NOT modify)
export interface SummaryStats {
  totalImpressions: number;
  avgEngagementRate: number;   // Stored as normalized percentage (e.g., 2.3, not 0.023)
  topPost: LinkedInPost;
  postCount: number;
}
```

The comment "Phase 2 (dataTransforms.ts) populates this interface" is already in the file. No type changes are needed.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest ^4.1.8 |
| Config file | `linkedin-analytics-dashboard/vitest.config.mts` |
| Quick run command | `npm run test:run -- __tests__/dataTransforms.test.ts` |
| Full suite command | `npm run test:run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TECH-01 | `normalizeEngagementRate(0.023)` returns `2.3` | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| TECH-01 | `normalizeEngagementRate(7.3)` returns `7.3` (no double-multiply) | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| TECH-01 | `computeSummaryStats` returns `avgEngagementRate` as percentage value | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| DASH-01 | `computeSummaryStats` totalImpressions = sum of all post impressions | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| DASH-01 | `computeSummaryStats` topPost = post with highest impressions | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| DASH-01 | `computeSummaryStats` postCount = posts.length | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | Wave 0 |
| DASH-01 | HeroStats renders "%" in engagement rate display | component | `npm run test:run -- __tests__/HeroStats.test.tsx` (optional) | Wave 0 optional |
| TECH-02 | `sessionStorage` key `'linkedinData'` is read on dashboard mount | manual | Navigate to /dashboard after upload | N/A — verified Phase 1 |
| TECH-03 | Direct navigation to `/dashboard` without upload redirects to `/` | manual | Open `/dashboard` URL directly in browser | N/A — already works in stub |

**Manual-only justifications:**
- TECH-02 and TECH-03 require browser + router. The redirect guard is already coded and tested manually in Phase 1. Phase 2 does not change this behavior.

### Sampling Rate

- **Per task commit:** `npm run test:run -- __tests__/dataTransforms.test.ts`
- **Per wave merge:** `npm run test:run`
- **Phase gate:** Full suite green (both `csvParser.test.ts` and `dataTransforms.test.ts` pass) before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts` — covers TECH-01, DASH-01

*(The `HeroStats` component is purely presentational with no async logic. A component render test is optional but not required for phase gate. The engagement rate display format is adequately verified by the `dataTransforms.ts` unit tests + manual browser check.)*

---

## Code Examples

### dataTransforms.ts — Complete Reference Implementation

```typescript
// lib/dataTransforms.ts
// Pure functions — no React, no browser APIs. Fully testable in Vitest/Node.
import type { LinkedInPost, SummaryStats } from '@/types/analytics';

/**
 * Normalizes LinkedIn's engagement rate to a display percentage.
 * LinkedIn exports two formats:
 *   - Decimal: 0.023  (from "Engagement rate" column)
 *   - Percent: 2.3    (from "Engagement Rate (%)" column)
 * Guard: value >= 1 is already a percentage; value < 1 is a decimal to multiply.
 * Guard: non-finite or negative values return 0.
 */
export function normalizeEngagementRate(value: number): number {
  if (!isFinite(value) || value < 0) return 0;
  return value < 1 ? value * 100 : value;
}

/**
 * Computes summary statistics from a list of posts.
 * Returns normalized values (engagement rate as percentage, not decimal).
 * Safe to call with an empty array — returns zero-state.
 */
export function computeSummaryStats(posts: LinkedInPost[]): SummaryStats {
  if (posts.length === 0) {
    return {
      totalImpressions: 0,
      avgEngagementRate: 0,
      topPost: {
        date: '',
        impressions: 0,
        uniqueImpressions: 0,
        clicks: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        follows: 0,
        engagementRate: 0,
        content: '',
      },
      postCount: 0,
    };
  }

  const totalImpressions = posts.reduce((sum, p) => sum + p.impressions, 0);

  const normalizedRates = posts.map(p => normalizeEngagementRate(p.engagementRate));
  const avgEngagementRate = normalizedRates.reduce((sum, r) => sum + r, 0) / posts.length;

  const topPost = posts.reduce(
    (best, p) => p.impressions > best.impressions ? p : best,
    posts[0]
  );

  return {
    totalImpressions,
    avgEngagementRate,
    topPost,
    postCount: posts.length,
  };
}
```

### dataTransforms.test.ts — TDD Fixture (Write First, Run RED)

```typescript
// __tests__/dataTransforms.test.ts
import { describe, it, expect } from 'vitest';
import { normalizeEngagementRate, computeSummaryStats } from '@/lib/dataTransforms';
import type { LinkedInPost } from '@/types/analytics';

// Reuse the same engagement rate values as csvParser.test.ts (0.073, 0.047, 0.100, 0.029, 0.082)
const FIXTURE_POSTS: LinkedInPost[] = [
  { date: '2024-01-15', impressions: 1200, uniqueImpressions: 900, clicks: 45, likes: 30, comments: 8, shares: 5, follows: 3, engagementRate: 0.073, content: 'My first post about AI' },
  { date: '2024-01-22', impressions: 850,  uniqueImpressions: 700, clicks: 20, likes: 15, comments: 3, shares: 2, follows: 1, engagementRate: 0.047, content: 'Lessons from building in public' },
  { date: '2024-01-29', impressions: 2100, uniqueImpressions: 1500, clicks: 90, likes: 80, comments: 20, shares: 15, follows: 8, engagementRate: 0.100, content: 'Why I quit my job' },
  { date: '2024-02-05', impressions: 650,  uniqueImpressions: 500, clicks: 10, likes: 8,  comments: 1, shares: 0, follows: 0, engagementRate: 0.029, content: 'A quick hot take' },
  { date: '2024-02-12', impressions: 1800, uniqueImpressions: 1200, clicks: 60, likes: 55, comments: 12, shares: 10, follows: 5, engagementRate: 0.082, content: 'The framework I use every week' },
];

describe('normalizeEngagementRate', () => {
  it('multiplies decimal values (< 1) by 100', () => {
    expect(normalizeEngagementRate(0.023)).toBeCloseTo(2.3);
  });

  it('returns values >= 1 unchanged (already percentage)', () => {
    expect(normalizeEngagementRate(7.3)).toBeCloseTo(7.3);
  });

  it('returns 0 for NaN', () => {
    expect(normalizeEngagementRate(NaN)).toBe(0);
  });

  it('returns 0 for negative values', () => {
    expect(normalizeEngagementRate(-0.5)).toBe(0);
  });

  it('handles edge case of exactly 0', () => {
    expect(normalizeEngagementRate(0)).toBe(0);
  });
});

describe('computeSummaryStats', () => {
  it('calculates totalImpressions as sum of all post impressions', () => {
    // 1200 + 850 + 2100 + 650 + 1800 = 6600
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.totalImpressions).toBe(6600);
  });

  it('calculates postCount correctly', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.postCount).toBe(5);
  });

  it('identifies topPost as the post with highest impressions', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.topPost.content).toBe('Why I quit my job'); // impressions: 2100
    expect(stats.topPost.impressions).toBe(2100);
  });

  it('returns avgEngagementRate as a percentage (not a decimal)', () => {
    // raw values: 0.073, 0.047, 0.100, 0.029, 0.082
    // normalized: 7.3, 4.7, 10.0, 2.9, 8.2
    // average: (7.3 + 4.7 + 10.0 + 2.9 + 8.2) / 5 = 33.1 / 5 = 6.62
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.avgEngagementRate).toBeGreaterThan(1); // NOT a decimal < 1
    expect(stats.avgEngagementRate).toBeCloseTo(6.62, 1);
  });

  it('returns zero-state without throwing when posts array is empty', () => {
    const stats = computeSummaryStats([]);
    expect(stats.totalImpressions).toBe(0);
    expect(stats.postCount).toBe(0);
    expect(stats.avgEngagementRate).toBe(0);
  });
});
```

### Dashboard Page — Minimal Additions to Existing Stub

```typescript
// app/dashboard/page.tsx — diff view (additions highlighted)
'use client';

import { useEffect, useState, useMemo } from 'react';  // add useMemo
import { useRouter } from 'next/navigation';
import type { ParsedData, SummaryStats } from '@/types/analytics';
import { computeSummaryStats } from '@/lib/dataTransforms';   // NEW
import HeroStats from '@/components/HeroStats';                // NEW

export default function DashboardPage() {
  const router = useRouter();
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);

  // Existing useEffect — unchanged
  useEffect(() => {
    const raw = sessionStorage.getItem('linkedinData');
    if (!raw) {
      router.replace('/');
      return;
    }
    try {
      const data = JSON.parse(raw) as ParsedData;
      setParsedData(data);
    } catch {
      router.replace('/');
    }
  }, [router]);

  // NEW: compute stats only once when data loads
  const stats = useMemo(
    () => parsedData ? computeSummaryStats(parsedData.posts) : null,
    [parsedData]
  );

  if (!parsedData) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>
        {stats && <HeroStats stats={stats} />}  {/* NEW */}
      </div>
    </main>
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Transforming data in component render | `useMemo` keyed on data state | No recalculation on tooltip/interaction state changes in Phase 3 |
| Calling normalization in display component | Normalize in `dataTransforms.ts`, display in component | Testable logic, pure presentational component |

---

## Open Questions

1. **Best performing post when multiple posts tie on impressions**
   - What we know: `reduce` with `>` (strict greater-than) returns the first maximum encountered
   - What's unclear: Whether tie-breaking matters for the demo
   - Recommendation: First-encountered tie-breaking is fine; document it in code comment

2. **HeroStats layout on narrow mobile**
   - What we know: Phase 6 handles mobile polish; Tailwind `grid-cols-2 md:grid-cols-4` gives acceptable 2-up layout on phone
   - What's unclear: Whether 2-col is acceptable or if stacked single-column is needed at 375px
   - Recommendation: Use `grid-cols-2 md:grid-cols-4` for Phase 2; revisit in Phase 6 if needed

---

## Sources

### Primary (HIGH confidence)

- `/linkedin-analytics-dashboard/types/analytics.ts` — `SummaryStats` interface confirmed, `LinkedInPost.engagementRate` comment confirms raw decimal storage intent
- `/linkedin-analytics-dashboard/lib/csvParser.ts` — Engagement rate raw values confirmed (0.073 in test fixture), COLUMN_MAP confirms both column name formats
- `/linkedin-analytics-dashboard/__tests__/csvParser.test.ts` — Test fixture values used directly for `dataTransforms.test.ts` consistency
- `/linkedin-analytics-dashboard/app/dashboard/page.tsx` — Confirms existing `useEffect` + `router.replace` + `sessionStorage` key `'linkedinData'` pattern
- `/linkedin-analytics-dashboard/app/globals.css` — Tailwind v4 theme tokens confirmed; no new tokens needed
- `/linkedin-analytics-dashboard/vitest.config.mts` — Test runner is `vitest` with `jsdom` environment; `tsconfigPaths` plugin active (confirms `@/` alias works in tests)
- `.planning/research/PITFALLS.md` — Engagement rate pitfall (Pitfall 6), sessionStorage null guard (Pitfall 3), useMemo recalculation trap — all verified against actual code

### Secondary (MEDIUM confidence)

- `.planning/research/STACK.md` — sessionStorage hydration gotcha pattern; `useMemo` pattern for dashboard transforms

---

## Metadata

**Confidence breakdown:**
- dataTransforms.ts math: HIGH — derived directly from fixture values in csvParser.test.ts; arithmetic is verifiable
- SummaryStats type contract: HIGH — already defined in types/analytics.ts; no ambiguity
- Engagement rate normalization: HIGH — both column formats (0.023 and 7.3) confirmed in existing test fixtures
- sessionStorage integration: HIGH — existing dashboard stub already implements the pattern correctly
- HeroStats layout: MEDIUM — 2-col mobile layout is standard Tailwind responsive pattern; exact spacing is implementation discretion

**Research date:** 2026-06-02
**Valid until:** Stable — no external dependencies to expire; all findings from local source files
