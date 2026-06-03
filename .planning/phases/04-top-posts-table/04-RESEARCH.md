# Phase 4: Top Posts Table — Research

**Researched:** 2026-06-02
**Domain:** React expandable table, ranked list layout, data transform (getTop5ByEngagementRate)
**Confidence:** HIGH — all patterns verified against existing codebase; no new packages required

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-06 | Top posts table shows top 5 by impressions and top 5 by engagement rate as two side-by-side ranked lists | `getTop10ByImpressions` already exists and is sorted; slice(0,5) yields impressions list. New `getTop5ByEngagementRate` follows same pattern: sort by normalized engagement rate desc, slice(0,5). Two `<section>` elements in a CSS grid-cols-2 wrapper satisfies "side-by-side". |
| DASH-07 | Each post row shows rank, date, truncated content (60 chars), impressions, engagement rate, and metric badges | All fields exist on `LinkedInPost`. Rank = index+1. Date formatting via `date-fns` `format()` already imported in dataTransforms. Content truncation is the 60-char pattern already used in HeroStats. Metric badges are inline chips for likes, comments, shares, clicks — pure Tailwind spans, no library needed. |
| DASH-08 | Clicking a post in the table expands it to show full content | Single `useState<string \| null>` holding the expanded post's ID (date string works as ID since CSVs have one post per date). Click toggles: if same ID clicked again, collapse; otherwise expand. Full content renders below the row summary in a conditional div. |
</phase_requirements>

---

## Summary

Phase 4 is a pure React + Tailwind implementation — no new packages, no Recharts, no third-party table library. The decision to skip TanStack Table (documented in STACK.md) is confirmed: the only dynamic behavior is expand/collapse, which a single `useState` handles with less overhead than a full table library.

The transform layer needs one new function: `getTop5ByEngagementRate`. It follows the exact same pattern as `getTop10ByImpressions` — sort a copy, normalize the sort key, slice — and belongs in `lib/dataTransforms.ts`. The engagement rate stored on `LinkedInPost.engagementRate` is a raw decimal (e.g. 0.073); `normalizeEngagementRate()` already exists and must be applied during sort comparison, not stored back on the post object (consistent with Phase 2 decision: `normalizedRates computed inline, LinkedInPost objects remain read-only`).

The `TopPostsTable` component must carry `'use client'` because it owns `useState` for row expansion. It slots into `dashboard/page.tsx` following the existing section pattern: `<section className="mt-8">` wrapping a `bg-white rounded-xl border border-gray-100 shadow-sm p-6` card.

**Primary recommendation:** Build in three steps: (1) TDD — write failing tests for `getTop5ByEngagementRate`, implement to green; (2) build `TopPostsTable` component with expand/collapse; (3) wire into `dashboard/page.tsx` with a `top5ByEngagement` useMemo and human verify.

---

## Standard Stack

### Core (already installed — no new installs needed)

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| React useState | (built-in) | Expand/collapse row state | Single state value; no table library needed |
| Tailwind CSS v4 | 4.3.0 | Layout and badge styling | Already configured via globals.css @theme |
| date-fns | 4.4.0 | Date formatting in row display | Already imported in dataTransforms.ts |
| clsx / cn | 2.1.1 | Conditional class application | Already in lib/utils.ts |

### Not Needed

| Library | Why Skipped |
|---------|-------------|
| @tanstack/react-table | Not installed; overkill for static expand-only behavior per STACK.md decision |
| Any new icon library | lucide-react already installed; use it for expand chevron if desired |

**Installation:** None required. All dependencies are already present.

---

## Architecture Patterns

### Recommended Project Structure

No new directories needed. Add:

```
lib/
  dataTransforms.ts        # Add getTop5ByEngagementRate here
components/
  TopPostsTable.tsx        # New component — 'use client'
__tests__/
  dataTransforms.test.ts   # Append new tests for getTop5ByEngagementRate
```

### Pattern 1: getTop5ByEngagementRate Transform

**What:** Sort posts by normalized engagement rate descending, take first 5. Mirror of `getTop10ByImpressions`.

**When to use:** Called from `dashboard/page.tsx` via `useMemo`, same as `top10`.

**Example:**

```typescript
// lib/dataTransforms.ts — append after getTop10ByImpressions
/**
 * Returns the top 5 posts by normalized engagement rate (descending).
 * normalizeEngagementRate is applied during sort comparison — the
 * engagementRate value on LinkedInPost is NOT mutated.
 */
export function getTop5ByEngagementRate(posts: LinkedInPost[]): LinkedInPost[] {
  return [...posts]
    .sort((a, b) => normalizeEngagementRate(b.engagementRate) - normalizeEngagementRate(a.engagementRate))
    .slice(0, 5);
}
```

Key details:
- `[...posts]` — never mutate input (consistent with `getTop10ByImpressions`)
- `normalizeEngagementRate()` applied inline in comparator — does not write back to post
- Returns `LinkedInPost[]` — same type, no new type needed

### Pattern 2: Single Expanded-ID State

**What:** One `useState<string | null>` holds the `date` of the currently expanded row. Null = all collapsed.

**When to use:** Any time expand/collapse is the only interaction — avoids per-row state overhead.

**Example:**

```typescript
// components/TopPostsTable.tsx
'use client';

import { useState } from 'react';
import type { LinkedInPost } from '@/types/analytics';
import { normalizeEngagementRate } from '@/lib/dataTransforms';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface TopPostsTableProps {
  byImpressions: LinkedInPost[];   // top 5, pre-sorted
  byEngagement: LinkedInPost[];    // top 5, pre-sorted
}

export default function TopPostsTable({ byImpressions, byEngagement }: TopPostsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function handleRowClick(postDate: string) {
    setExpandedId(prev => prev === postDate ? null : postDate);
  }

  // ... render two ranked lists
}
```

Toggle logic: `setExpandedId(prev => prev === postDate ? null : postDate)`. Clicking the same row again collapses it.

### Pattern 3: Side-by-Side Ranked Lists Layout

**What:** Two columns in a CSS grid, each containing a ranked list of 5 rows.

**When to use:** DASH-06 requires "two side-by-side ranked lists".

**Example:**

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  <div>
    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
      Top 5 by Impressions
    </h3>
    {byImpressions.map((post, i) => (
      <PostRow key={post.date} rank={i + 1} post={post} expandedId={expandedId} onRowClick={handleRowClick} />
    ))}
  </div>
  <div>
    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
      Top 5 by Engagement Rate
    </h3>
    {byEngagement.map((post, i) => (
      <PostRow key={post.date} rank={i + 1} post={post} expandedId={expandedId} onRowClick={handleRowClick} />
    ))}
  </div>
</div>
```

Notes:
- `grid-cols-1 md:grid-cols-2` — stacks on mobile, side-by-side on md+
- Same `expandedId` state governs both lists — clicking a row in one list expands it; clicking a different row in the other list would switch expansion. This is intentional (only one row open at a time across both lists).
- `key={post.date}` is safe because LinkedIn exports have one post per date

### Pattern 4: PostRow with Expand/Collapse

**What:** A row that shows summary on click, full content when expanded.

**Example:**

```tsx
interface PostRowProps {
  rank: number;
  post: LinkedInPost;
  expandedId: string | null;
  onRowClick: (date: string) => void;
}

function PostRow({ rank, post, expandedId, onRowClick }: PostRowProps) {
  const isExpanded = expandedId === post.date;
  const truncated = post.content.length > 60
    ? post.content.slice(0, 60) + '...'
    : post.content || 'No content';
  const normalizedRate = normalizeEngagementRate(post.engagementRate);
  const formattedDate = format(parseISO(post.date), 'MMM d');

  return (
    <div
      className={cn(
        'border border-gray-100 rounded-lg mb-2 cursor-pointer hover:bg-gray-50 transition-colors',
        isExpanded && 'bg-gray-50 border-primary'
      )}
      onClick={() => onRowClick(post.date)}
    >
      {/* Summary row */}
      <div className="p-3 flex items-start gap-3">
        {/* Rank badge */}
        <span className="text-xs font-bold text-gray-400 w-5 shrink-0 pt-0.5">#{rank}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs text-gray-400">{formattedDate}</span>
            <div className="flex gap-1">
              {/* Metric badges */}
              <MetricBadge label="❤" value={post.likes} />
              <MetricBadge label="💬" value={post.comments} />
              <MetricBadge label="↗" value={post.shares} />
              <MetricBadge label="👆" value={post.clicks} />
            </div>
          </div>
          <p className="text-sm text-gray-700 truncate">{truncated}</p>
          <div className="flex gap-3 mt-1">
            <span className="text-xs text-gray-500">{post.impressions.toLocaleString()} impr.</span>
            <span className="text-xs text-gray-500">{normalizedRate.toFixed(1)}% eng.</span>
          </div>
        </div>
      </div>
      {/* Expanded full content */}
      {isExpanded && (
        <div className="px-3 pb-3 border-t border-gray-100 pt-2">
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{post.content || 'No content available.'}</p>
        </div>
      )}
    </div>
  );
}
```

### Pattern 5: Metric Badge

**What:** Small inline chip showing a metric icon + number.

**Example:**

```tsx
function MetricBadge({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
      {label} {value}
    </span>
  );
}
```

No icons library needed — emoji or simple text characters work cleanly for a demo tool. If lucide-react icons are preferred, use `Heart`, `MessageCircle`, `Share2`, `MousePointer` — all already available.

### Pattern 6: Dashboard Page Integration

**What:** Add `top5ByEngagement` useMemo and render `TopPostsTable` in the existing section pattern.

**Example diff for dashboard/page.tsx:**

```typescript
// Add import
import { computeSummaryStats, prepareChartData, getTop10ByImpressions, computeCadenceStats, getTop5ByEngagementRate } from '@/lib/dataTransforms';
import TopPostsTable from '@/components/TopPostsTable';

// Add useMemo (after existing top10 memo)
const top5ByImpressions = useMemo(() => top10.slice(0, 5), [top10]);
const top5ByEngagement = useMemo(
  () => parsedData ? getTop5ByEngagementRate(parsedData.posts) : [],
  [parsedData]
);
```

```tsx
{/* Top Posts Table — after Cadence section */}
<section className="mt-8">
  <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Posts</h2>
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
    <TopPostsTable byImpressions={top5ByImpressions} byEngagement={top5ByEngagement} />
  </div>
</section>
```

`top5ByImpressions` is derived from the existing `top10` memo — no redundant sort. `top10.slice(0,5)` is O(1) after the sort already done.

### Anti-Patterns to Avoid

- **Per-row useState:** `const [expanded, setExpanded] = useState(false)` inside each row component means N state atoms for N rows, and you can't enforce "only one open at a time" without lifting state. Use single expanded ID at parent level.
- **Sorting in render:** Calling `getTop5ByEngagementRate` inline in JSX without useMemo re-sorts on every state change (including row expand clicks), causing unnecessary CPU work and array churn.
- **Writing normalized rate back to post:** `post.engagementRate = normalizeEngagementRate(post.engagementRate)` mutates shared data — downstream functions like `computeSummaryStats` would double-normalize. The Phase 2 decision locks this: normalize inline at display time only.
- **Using post index as key in list:** If posts are re-sorted or filtered, index-based keys cause React to re-use DOM nodes incorrectly. Use `post.date` as the stable key.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Expand/collapse animation | CSS transition library | `transition-all duration-200` Tailwind class on the expanded div | For a demo tool, a simple height transition is sufficient; a full animation library adds unnecessary complexity |
| Content truncation utility | Custom truncate function | Inline slice + string concat — same pattern as HeroStats.tsx | Already established in the codebase; one line, no abstraction needed |
| Date formatting | Custom formatter | `format(parseISO(post.date), 'MMM d')` from date-fns | date-fns already imported in dataTransforms; use the same import in the component |

**Key insight:** Everything in this phase is data display. The only logic is sorting (reuse/extend existing transform pattern) and toggling (single useState). Resist introducing a table library for what is structurally a styled list.

---

## Common Pitfalls

### Pitfall 1: Engagement Rate Sort Uses Raw Decimal, Not Normalized

**What goes wrong:** Sorting by `post.engagementRate` directly when all values are < 1 (decimal format) would produce the correct relative order — but if any value is already a percentage (>= 1), the sort order breaks because a 2.3% post sorts below a 0.073 decimal post (0.073 > 0.023 is true, but 2.3 > 7.3 is false when both are normalized).

**Why it happens:** The raw field stores whatever LinkedIn exported — normalization only happens at display time. If a future CSV has mixed formats, sorting raw values gives wrong order.

**How to avoid:** Always apply `normalizeEngagementRate()` inside the sort comparator (as shown in Pattern 1 above). This is belt-and-suspenders: with the current CSV all values will be decimal, but the guard is cheap and future-proof.

**Warning signs:** Top engagement post shows a lower displayed rate than posts below it in the list.

### Pitfall 2: Two Lists Share Expanded State — Same Date Exists in Both Lists

**What goes wrong:** A post can theoretically appear in both the impressions list and the engagement rate list (e.g., the best post by impressions is also the best by engagement). When it's in both lists, clicking its row in either list expands it in both simultaneously.

**Why it happens:** `expandedId === post.date` is true for the same post regardless of which list it's in.

**How to avoid:** This is actually acceptable behavior — if a post appears in both lists, showing it expanded in both is informative, not confusing. The alternative (scoping expanded state per-list) adds complexity with no UX gain for a demo tool. Document this as intentional.

**Warning signs:** None — this is not a bug.

### Pitfall 3: Empty Content Column Shows Blank Row

**What goes wrong:** If the user uploaded a Standard export (not Creator Analytics), `post.content` is an empty string. The row renders with no text in the truncated preview, looking broken.

**Why it happens:** Pitfall 7 from PITFALLS.md — Standard exports omit post content.

**How to avoid:** Provide a fallback in the truncation logic: `post.content || 'No content available'`. The expanded view should similarly show `'No content available for this post.'` rather than blank space.

**Warning signs:** Rows render with empty text area — easy to spot in browser verification.

### Pitfall 4: 'use client' Missing on TopPostsTable

**What goes wrong:** `useState` in a Server Component throws: `Error: useState is not a function` or a hydration mismatch.

**Why it happens:** App Router defaults to Server Components. `useState` is client-only.

**How to avoid:** First line of `TopPostsTable.tsx` must be `'use client'`. This is the established project pattern (all components with state or Recharts carry it).

**Warning signs:** Build error or React hydration error in browser console.

### Pitfall 5: Sorting in JSX Without useMemo Causes Re-Sort on Every Expand Click

**What goes wrong:** Calling `getTop5ByEngagementRate(parsedData.posts)` directly in the JSX (not in a useMemo) means the sort runs every time any state in `dashboard/page.tsx` changes — including `expandedId` changes. With 9 posts this is imperceptible, but it's inconsistent with the established useMemo pattern and will cause issues if the dataset grows.

**Why it happens:** Forgetting that `expandedId` state lives in `TopPostsTable`, but `parsedData` lives in `dashboard/page.tsx`. State changes in the parent re-render the parent, which re-evaluates any inline calculations.

**How to avoid:** Compute both `top5ByImpressions` and `top5ByEngagement` in `useMemo` hooks in `dashboard/page.tsx` — pass as props. This matches how `top10`, `chartData`, and `cadenceStats` are already handled.

---

## Code Examples

Verified patterns from existing codebase:

### Content Truncation (from HeroStats.tsx — same pattern to use here)

```typescript
// Source: linkedin-analytics-dashboard/components/HeroStats.tsx lines 27-34
const truncated = post.content.length > 60
  ? post.content.slice(0, 60) + '...'
  : post.content || 'No content available';
```

### useMemo Pattern (from dashboard/page.tsx)

```typescript
// Source: linkedin-analytics-dashboard/app/dashboard/page.tsx lines 21-38
const top10 = useMemo(
  () => parsedData ? getTop10ByImpressions(parsedData.posts) : [],
  [parsedData]
);
// Phase 4 additions follow same shape:
const top5ByImpressions = useMemo(() => top10.slice(0, 5), [top10]);
const top5ByEngagement = useMemo(
  () => parsedData ? getTop5ByEngagementRate(parsedData.posts) : [],
  [parsedData]
);
```

### Section Pattern (from dashboard/page.tsx)

```tsx
// Source: linkedin-analytics-dashboard/app/dashboard/page.tsx lines 69-83
<section className="mt-8">
  <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Posts</h2>
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
    <TopPostsTable byImpressions={top5ByImpressions} byEngagement={top5ByEngagement} />
  </div>
</section>
```

### getTop10ByImpressions (reference for getTop5ByEngagementRate shape)

```typescript
// Source: linkedin-analytics-dashboard/lib/dataTransforms.ts lines 135-137
export function getTop10ByImpressions(posts: LinkedInPost[]): LinkedInPost[] {
  return [...posts].sort((a, b) => b.impressions - a.impressions).slice(0, 10);
}
// getTop5ByEngagementRate is the same shape with normalizeEngagementRate applied in comparator
```

---

## State of the Art

| Old Approach | Current Approach | Impact for Phase 4 |
|--------------|------------------|-------------------|
| TanStack Table for any table | Plain list + useState for simple expand-only | No new install; 0 extra bundle bytes for this feature |
| Accordion components from UI libraries | Single expanded ID + conditional div | Simpler, fewer dependencies, total control over styling |
| Storing normalized rate back on the post | Normalize inline at display/sort time | Consistent with Phase 2 decision; posts remain read-only |

**Not deprecated in this phase:** Everything in this phase uses stable, already-decided patterns.

---

## Open Questions

1. **Should the same post expanded in both lists be scoped per-list?**
   - What we know: A post that ranks in both lists (e.g., highest impressions AND highest engagement) would expand in both simultaneously with shared state.
   - What's unclear: Whether this is confusing or informative.
   - Recommendation: Treat as intentional — it's informative, and the engineering simplicity of shared state is worth it for a demo tool. If it causes confusion in browser verification, split into two state atoms: `expandedImprId` and `expandedEngId`.

2. **Ordering of Top Posts section on the dashboard**
   - What we know: Current page order is HeroStats → ImpressionsChart → EngagementChart → CadenceSection. DASH-06/07/08 don't specify position.
   - What's unclear: Whether Top Posts should come before or after CadenceSection.
   - Recommendation: Place after CadenceSection. This keeps the progressive complexity flow: overview stats → trends → breakdown → cadence → deep dive into individual posts.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest (configured in vitest.config.mts) |
| Config file | `linkedin-analytics-dashboard/vitest.config.mts` |
| Quick run command | `cd "linkedin-analytics-dashboard" && npx vitest run __tests__/dataTransforms.test.ts` |
| Full suite command | `cd "linkedin-analytics-dashboard" && npx vitest run` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DASH-06 | `getTop5ByEngagementRate` returns exactly 5 posts sorted by normalized engagement rate desc | unit | `npx vitest run __tests__/dataTransforms.test.ts` | ❌ Wave 0 — append tests to existing file |
| DASH-06 | `getTop5ByEngagementRate` returns all posts when fewer than 5 exist | unit | `npx vitest run __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-06 | `getTop5ByEngagementRate` does not mutate the input array | unit | `npx vitest run __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-06 | `getTop5ByEngagementRate` uses normalized rate for sort (handles decimal AND percentage inputs correctly) | unit | `npx vitest run __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-07 | Row renders rank, date, truncated content, impressions, engagement rate, metric badges | manual | Browser verification: inspect rendered DOM | N/A |
| DASH-07 | 60-char truncation with ellipsis | unit (inline in component — no separate test needed; pattern matches HeroStats which is already verified) | — | N/A |
| DASH-08 | Clicking row expands full content; clicking again collapses | manual | Browser verification: click rows | N/A |
| DASH-08 | Only one row expanded at a time | manual | Browser verification | N/A |

### Specific Test Cases for getTop5ByEngagementRate

Append to `__tests__/dataTransforms.test.ts`:

```typescript
describe('getTop5ByEngagementRate', () => {
  it('returns exactly 5 posts when given > 5 posts (ELEVEN_POSTS)', () => {
    const result = getTop5ByEngagementRate(ELEVEN_POSTS);
    expect(result.length).toBe(5);
  });

  it('returned posts are sorted by normalized engagement rate descending', () => {
    const result = getTop5ByEngagementRate(ELEVEN_POSTS);
    for (let i = 1; i < result.length; i++) {
      expect(normalizeEngagementRate(result[i - 1].engagementRate))
        .toBeGreaterThanOrEqual(normalizeEngagementRate(result[i].engagementRate));
    }
  });

  it('returns all posts when given <= 5 posts (FIXTURE_POSTS has 5)', () => {
    const result = getTop5ByEngagementRate(FIXTURE_POSTS);
    expect(result.length).toBe(5);
  });

  it('returns all posts when given fewer than 5 posts', () => {
    const result = getTop5ByEngagementRate(FIXTURE_POSTS.slice(0, 3));
    expect(result.length).toBe(3);
  });

  it('does not mutate the original array', () => {
    const copy = [...ELEVEN_POSTS];
    getTop5ByEngagementRate(ELEVEN_POSTS);
    expect(ELEVEN_POSTS[0].date).toBe(copy[0].date);
  });

  it('handles posts with mixed decimal and percentage engagement rates correctly', () => {
    const mixedPosts: LinkedInPost[] = [
      { ...FIXTURE_POSTS[0], engagementRate: 0.05 },   // 5% when normalized
      { ...FIXTURE_POSTS[1], engagementRate: 8.0 },    // already a percentage
      { ...FIXTURE_POSTS[2], engagementRate: 0.03 },   // 3% when normalized
    ];
    const result = getTop5ByEngagementRate(mixedPosts);
    // 8.0 > 5.0 > 3.0 after normalization
    expect(result[0].engagementRate).toBe(8.0);
    expect(result[1].engagementRate).toBe(0.05);
    expect(result[2].engagementRate).toBe(0.03);
  });
});
```

Note: `ELEVEN_POSTS` is already defined in the existing test file — no new fixture needed.
`normalizeEngagementRate` is already imported in the test file.

### Sampling Rate

- **Per task commit:** `cd "linkedin-analytics-dashboard" && npx vitest run __tests__/dataTransforms.test.ts`
- **Per wave merge:** `cd "linkedin-analytics-dashboard" && npx vitest run`
- **Phase gate:** Full suite green before browser verification checkpoint

### Wave 0 Gaps

- [ ] Append `describe('getTop5ByEngagementRate', ...)` block to `__tests__/dataTransforms.test.ts` — covers DASH-06 transform logic

*(No new test files required. No framework install required — Vitest already configured. DASH-07 and DASH-08 are verified manually in the browser.)*

---

## Sources

### Primary (HIGH confidence)

- Existing codebase — `lib/dataTransforms.ts`, `types/analytics.ts`, `app/dashboard/page.tsx`, `components/HeroStats.tsx`, `__tests__/dataTransforms.test.ts`, `vitest.config.mts` — read directly 2026-06-02
- `.planning/STATE.md` — all Phase 2 and Phase 3 decisions confirmed; `normalizedRates computed inline` decision locked
- `.planning/research/STACK.md` — TanStack Table decision: "If row expansion is the only dynamic need, a simple useState + table is sufficient and simpler"

### Secondary (MEDIUM confidence)

- `.planning/research/PITFALLS.md` — Pitfall 7 (empty content column) confirmed applicable to DASH-07 row rendering

### Tertiary (LOW confidence)

- None — all findings grounded in codebase reads

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; all decisions verified in STATE.md and STACK.md
- Architecture patterns: HIGH — directly derived from existing component/useMemo/transform patterns in codebase
- Transform function: HIGH — mirrors getTop10ByImpressions exactly; only change is sort key and slice count
- Pitfalls: HIGH — all identified pitfalls arise from patterns visible in the existing code
- Test cases: HIGH — written against existing test fixtures and import patterns

**Research date:** 2026-06-02
**Valid until:** Stable — no external dependencies changing; valid through Phase 4 completion
