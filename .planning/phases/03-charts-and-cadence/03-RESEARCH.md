# Phase 3: Charts and Cadence - Research

**Researched:** 2026-06-02
**Domain:** Recharts 3.x (LineChart, BarChart, ReferenceDot, custom Tooltip), date-fns 4.x weekly bucketing, cadence math, dataTransforms.ts extension
**Confidence:** HIGH — Recharts API verified from official docs; date-fns functions verified from docs; math/algorithm design derived from existing type contracts and source code

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-02 | Impressions over time as a line chart with hover tooltip (date + impressions + truncated content) | Recharts `<LineChart>` + `<Tooltip content={...}>` pattern; `prepareChartData()` in dataTransforms.ts maps posts to `{ date, impressions, content }` |
| DASH-03 | Top 3 posts by impressions marked with a distinct dot on the impressions chart | Two approaches: `<ReferenceDot x={} y={}>` per top-3 post, OR `dot` render-prop on `<Line>` that conditionally returns a larger SVG circle. ReferenceDot is cleaner. |
| DASH-04 | If > 30 posts, chart aggregates by week automatically | `bucketByWeek()` in dataTransforms.ts uses date-fns `startOfWeek` + `format`; plumbed in `ImpressionsChart` via conditional branch on `posts.length > 30` |
| DASH-05 | Grouped bar chart — likes, comments, shares, clicks for top 10 posts by impressions | `getTop10ByImpressions()` + `<BarChart>` with four `<Bar>` components (no stackId = side-by-side grouped) |
| DASH-09 | Cadence section: posts/week, best performing day, avg days between posts, consistency score | `computeCadenceStats()` in dataTransforms.ts; all pure math on `LinkedInPost[]`; no chart required — stat cards |
| DASH-10 | Cadence section includes plain-English summary sentence | `cadenceSummary` string field on `CadenceStats` type; generated in `computeCadenceStats()` from the stat values |
| TECH-04 | All chart and interactive components use `'use client'` directive | Every file importing Recharts must have `'use client'` as line 1; dashboard/page.tsx is already `'use client'` |
</phase_requirements>

---

## Summary

Phase 3 adds three visual sections to the dashboard: (1) a line chart of impressions over time with top-3 post markers and rich tooltips, (2) a grouped bar chart of engagement metrics for the top 10 posts, and (3) a cadence analysis section with stat cards and a generated summary sentence.

All data computation belongs in `dataTransforms.ts` as pure functions with no React or browser dependencies — exactly the pattern established in Phase 2. Three new functions are needed: `prepareChartData()` (optionally bucketed), `getTop10ByImpressions()`, and `computeCadenceStats()`. The components are thin consumers of these functions.

The Recharts API (v3.8.1) confirms `<ReferenceDot>` is the right tool for marking the top-3 posts on the line chart. Grouped (side-by-side) bars in `<BarChart>` require multiple `<Bar>` components with no `stackId`. Custom tooltips use the `content` prop with a typed render function. The `'use client'` directive is mandatory on every file that imports Recharts — the single most common Phase 3 failure mode.

**Primary recommendation:** Write and test all transform functions first (RED/GREEN TDD), then build chart components as thin wrappers. Never put data math inside a component.

---

## Standard Stack

### Core (all already installed — no new installs needed)

| Library | Version | Purpose | Role in Phase 3 |
|---------|---------|---------|-----------------|
| recharts | ^3.8.1 | React charting | `LineChart`, `BarChart`, `ReferenceDot`, `Tooltip`, `ResponsiveContainer` |
| date-fns | ^4.4.0 | Date math | `startOfWeek`, `differenceInDays`, `getDay`, `format`, `parseISO` |
| TypeScript | ^5 | Type safety | New interfaces: `ChartDataPoint`, `WeeklyBucket`, `CadenceStats` |
| Vitest + jsdom | ^4.1.8 | Unit testing | TDD for all new dataTransforms.ts functions |
| Tailwind v4 | ^4 | Styling | Existing tokens `--color-chart-blue/green/amber/rose` map directly to bar fill colors |
| clsx + tailwind-merge | installed | Class utilities | `cn()` from `lib/utils.ts` for chart container classes |

**No new packages to install.** Everything is in `package.json`.

### Recharts Components Used

| Component | Import | Purpose |
|-----------|--------|---------|
| `ResponsiveContainer` | recharts | Makes charts fill parent width; required for all charts |
| `LineChart` | recharts | Impressions over time |
| `Line` | recharts | The data series line; dot prop for custom markers |
| `BarChart` | recharts | Engagement breakdown |
| `Bar` | recharts | One Bar per metric (likes, comments, shares, clicks) |
| `XAxis` | recharts | Date labels (impressions) or post labels (bar chart) |
| `YAxis` | recharts | Numeric scale |
| `Tooltip` | recharts | Hover info; custom content via `content` prop |
| `ReferenceDot` | recharts | Marks top-3 posts with a distinct dot overlay |
| `CartesianGrid` | recharts | Background grid lines (optional, improves readability) |
| `Legend` | recharts | Bar chart legend (likes / comments / shares / clicks) |

---

## Architecture Patterns

### Recommended File Structure for Phase 3

```
lib/
└── dataTransforms.ts     MODIFY — add prepareChartData, bucketByWeek, getTop10ByImpressions, computeCadenceStats

types/
└── analytics.ts          MODIFY — add ChartDataPoint, WeeklyBucket, CadenceStats interfaces

components/
├── ImpressionsChart.tsx  NEW — 'use client', line chart + ReferenceDot markers
├── EngagementChart.tsx   NEW — 'use client', grouped bar chart top 10
└── CadenceSection.tsx    NEW — 'use client' (uses state for any interactivity), stat cards + summary

__tests__/
└── dataTransforms.test.ts  MODIFY — add tests for the 4 new functions

app/dashboard/
└── page.tsx              MODIFY — import and render 3 new sections, add useMemo for chart data
```

### Pattern 1: prepareChartData() — Posts to Chart-Ready Points

**What:** Sorts posts by date, returns `ChartDataPoint[]` with a formatted date label. If `posts.length > 30`, calls `bucketByWeek()` instead.

**Why in dataTransforms.ts:** Pure function, testable in Node, no browser/React dependency.

```typescript
// types/analytics.ts additions
export interface ChartDataPoint {
  dateLabel: string;       // Formatted: 'Mar 15' (daily) or 'Mar 10–16' (weekly bucket)
  dateISO: string;         // ISO string of the actual date or week start — used as ReferenceDot x-key
  impressions: number;
  content: string;         // Full content for tooltip; truncate at display time
}

export interface WeeklyBucket {
  weekStart: Date;         // Monday of that week (date-fns startOfWeek with weekStartsOn: 1)
  posts: LinkedInPost[];
  totalImpressions: number;
}

export interface CadenceStats {
  postsPerWeek: number;       // Average posts per 7-day period across the data range
  bestDay: string;            // Day name with highest average impressions: 'Monday', 'Tuesday', etc.
  avgDaysBetweenPosts: number; // Mean of gaps between consecutive post dates
  consistencyScore: number;   // 0–100 integer; see formula below
  summary: string;            // Plain-English sentence generated from above stats
}
```

**Implementation pattern:**

```typescript
// lib/dataTransforms.ts additions
import { parseISO, startOfWeek, differenceInDays, getDay, format } from 'date-fns';

export function prepareChartData(posts: LinkedInPost[]): ChartDataPoint[] {
  if (posts.length === 0) return [];
  const sorted = [...posts].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
  );
  if (sorted.length > 30) {
    return bucketByWeek(sorted);
  }
  return sorted.map(p => ({
    dateLabel: format(parseISO(p.date), 'MMM d'),
    dateISO: p.date,
    impressions: p.impressions,
    content: p.content,
  }));
}
```

### Pattern 2: bucketByWeek() — Weekly Aggregation

**What:** Groups posts into ISO weeks (Monday start), sums impressions, uses week start date as label. Called only when `posts.length > 30`.

**Key date-fns functions:**
- `startOfWeek(date, { weekStartsOn: 1 })` — Monday-anchored week start
- `format(weekStart, 'MMM d')` — label like 'Mar 10'
- `format(weekEnd, 'MMM d')` — for the range label 'Mar 10–16'

```typescript
export function bucketByWeek(sortedPosts: LinkedInPost[]): ChartDataPoint[] {
  const buckets = new Map<string, WeeklyBucket>();

  for (const post of sortedPosts) {
    const postDate = parseISO(post.date);
    const weekStart = startOfWeek(postDate, { weekStartsOn: 1 });
    const key = format(weekStart, 'yyyy-MM-dd'); // stable map key

    if (!buckets.has(key)) {
      buckets.set(key, { weekStart, posts: [], totalImpressions: 0 });
    }
    const bucket = buckets.get(key)!;
    bucket.posts.push(post);
    bucket.totalImpressions += post.impressions;
  }

  return Array.from(buckets.values()).map(bucket => ({
    dateLabel: format(bucket.weekStart, 'MMM d'),
    dateISO: format(bucket.weekStart, 'yyyy-MM-dd'),
    impressions: bucket.totalImpressions,
    content: `${bucket.posts.length} posts this week`,  // tooltip summary for weekly view
  }));
}
```

**Note on current dataset:** The synthetic CSV has 9 posts (Mar–May 2026). The `> 30` threshold will NOT trigger for this dataset — `prepareChartData` will use the daily path. The bucketing logic still needs tests and must be correct for demo credibility when the user uploads a real 60–90 post CSV.

### Pattern 3: getTop10ByImpressions() — Bar Chart Prep

**What:** Sorts by impressions descending, takes the first 10, returns with a short label for the x-axis.

```typescript
export function getTop10ByImpressions(posts: LinkedInPost[]): LinkedInPost[] {
  return [...posts]
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 10);
}
```

**Note:** The bar chart renders the full `LinkedInPost` directly — no separate ChartDataPoint type needed here. The XAxis `dataKey` will be a truncated content string. Truncation for XAxis labels is handled in the component (angle the labels or truncate to 20 chars).

### Pattern 4: computeCadenceStats() — Cadence Math

**What:** Pure function computing 4 metrics and one summary sentence from `LinkedInPost[]`.

**Formulas:**

```typescript
export function computeCadenceStats(posts: LinkedInPost[]): CadenceStats {
  if (posts.length < 2) {
    return {
      postsPerWeek: posts.length,
      bestDay: 'Unknown',
      avgDaysBetweenPosts: 0,
      consistencyScore: 0,
      summary: 'Not enough data to analyze cadence.',
    };
  }

  const sorted = [...posts].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
  );

  // 1. Posts per week
  const firstDate = parseISO(sorted[0].date);
  const lastDate = parseISO(sorted[sorted.length - 1].date);
  const totalDays = Math.max(differenceInDays(lastDate, firstDate), 1);
  const postsPerWeek = parseFloat(((posts.length / totalDays) * 7).toFixed(1));

  // 2. Best performing day (day-of-week with highest total impressions)
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const impressionsByDay = new Array(7).fill(0);
  const countByDay = new Array(7).fill(0);
  for (const post of sorted) {
    const day = getDay(parseISO(post.date)); // 0=Sun, 6=Sat
    impressionsByDay[day] += post.impressions;
    countByDay[day]++;
  }
  // Use average impressions per day (not total) to avoid bias from posting more on one day
  const avgByDay = impressionsByDay.map((total, i) =>
    countByDay[i] > 0 ? total / countByDay[i] : 0
  );
  const bestDayIndex = avgByDay.indexOf(Math.max(...avgByDay));
  const bestDay = DAY_NAMES[bestDayIndex];

  // 3. Average days between posts
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push(differenceInDays(parseISO(sorted[i].date), parseISO(sorted[i - 1].date)));
  }
  const avgDaysBetweenPosts = parseFloat(
    (gaps.reduce((sum, g) => sum + g, 0) / gaps.length).toFixed(1)
  );

  // 4. Consistency score (0–100)
  // Formula: based on coefficient of variation of gaps (lower CV = more consistent = higher score)
  // CV = stdDev / mean; score = clamp(100 - CV * 100, 0, 100)
  // A perfectly regular poster (gaps are all equal) scores 100.
  // A highly erratic poster (gaps vary widely) scores near 0.
  const mean = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
  const variance = gaps.reduce((sum, g) => sum + Math.pow(g - mean, 2), 0) / gaps.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 1;
  const consistencyScore = Math.round(Math.max(0, Math.min(100, 100 - cv * 100)));

  // 5. Plain-English summary
  const summary = buildCadenceSummary({ postsPerWeek, bestDay, avgDaysBetweenPosts, consistencyScore });

  return { postsPerWeek, bestDay, avgDaysBetweenPosts, consistencyScore, summary };
}

function buildCadenceSummary(s: Omit<CadenceStats, 'summary'>): string {
  const freq = s.postsPerWeek >= 2
    ? `You post about ${s.postsPerWeek}x per week`
    : `You post about once every ${Math.round(s.avgDaysBetweenPosts)} days`;
  const consistency = s.consistencyScore >= 70
    ? 'with strong consistency'
    : s.consistencyScore >= 40
    ? 'with moderate consistency'
    : 'but with irregular spacing';
  return `${freq} ${consistency} — ${s.bestDay}s tend to be your best day to publish.`;
}
```

**Note:** The CV-based consistency score is a sensible, self-contained formula with no external dependency. It is defensible as "data-backed" in a LinkedIn demo context. No existing standard formula found — this is the recommended approach.

### Pattern 5: ImpressionsChart Component

**What:** `'use client'` component. Renders `ResponsiveContainer > LineChart` with `ReferenceDot` for each top-3 post.

```typescript
// components/ImpressionsChart.tsx
'use client';

import {
  ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceDot
} from 'recharts';
import type { ChartDataPoint } from '@/types/analytics';
import type { LinkedInPost } from '@/types/analytics';

interface ImpressionsChartProps {
  data: ChartDataPoint[];
  top3: LinkedInPost[];  // passed from parent's useMemo
}

// Custom tooltip typed to avoid 'any' in strict mode
interface TooltipPayloadItem {
  value: number;
  payload: ChartDataPoint;
}
interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const truncated = point.content.length > 80
    ? point.content.slice(0, 80) + '...'
    : point.content;
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm max-w-xs">
      <p className="font-semibold text-gray-900">{label}</p>
      <p className="text-primary font-medium">{point.impressions.toLocaleString()} impressions</p>
      {truncated && <p className="text-gray-500 text-sm mt-1">{truncated}</p>}
    </div>
  );
}

export default function ImpressionsChart({ data, top3 }: ImpressionsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
        <XAxis dataKey="dateLabel" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="impressions"
          stroke="var(--color-chart-blue)"
          strokeWidth={2}
          dot={{ r: 3, fill: 'var(--color-chart-blue)' }}
          activeDot={{ r: 5 }}
        />
        {top3.map((post) => {
          const point = data.find(d => d.dateISO === post.date);
          if (!point) return null;
          return (
            <ReferenceDot
              key={post.date}
              x={point.dateLabel}
              y={post.impressions}
              r={8}
              fill="var(--color-chart-amber)"
              stroke="white"
              strokeWidth={2}
            />
          );
        })}
      </LineChart>
    </ResponsiveContainer>
  );
}
```

**Critical:** `ReferenceDot` uses `x` matching the `XAxis dataKey` value (i.e., `dateLabel` string), not the raw ISO date. The `data.find()` lookup bridges the two.

### Pattern 6: EngagementChart Component

**What:** `'use client'` grouped bar chart. Four `<Bar>` components, no `stackId`, side-by-side.

```typescript
// components/EngagementChart.tsx
'use client';

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import type { LinkedInPost } from '@/types/analytics';

interface EngagementChartProps {
  posts: LinkedInPost[];  // already top-10, sorted descending by impressions
}

export default function EngagementChart({ posts }: EngagementChartProps) {
  const data = posts.map(p => ({
    name: p.content.slice(0, 20) + (p.content.length > 20 ? '…' : ''),
    likes: p.likes,
    comments: p.comments,
    shares: p.shares,
    clicks: p.clicks,
  }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 10, right: 20, bottom: 60, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
        <XAxis dataKey="name" tick={{ fontSize: 11, angle: -35, textAnchor: 'end' }} interval={0} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar dataKey="likes"    fill="var(--color-chart-blue)"  name="Likes" />
        <Bar dataKey="comments" fill="var(--color-chart-green)" name="Comments" />
        <Bar dataKey="shares"   fill="var(--color-chart-amber)" name="Shares" />
        <Bar dataKey="clicks"   fill="var(--color-chart-rose)"  name="Clicks" />
      </BarChart>
    </ResponsiveContainer>
  );
}
```

**Note:** Bottom margin of 60px accommodates the angled XAxis labels. The 4 CSS custom properties map to the existing Tailwind v4 tokens in `globals.css`.

### Pattern 7: Dashboard Page — useMemo for New Data

```typescript
// app/dashboard/page.tsx — additions to existing useMemo pattern
import { prepareChartData, getTop10ByImpressions, computeCadenceStats } from '@/lib/dataTransforms';

// Inside the component, after existing stats useMemo:
const chartData = useMemo(
  () => parsedData ? prepareChartData(parsedData.posts) : [],
  [parsedData]
);

const top3 = useMemo(
  () => parsedData ? getTop10ByImpressions(parsedData.posts).slice(0, 3) : [],
  [parsedData]
);

const top10 = useMemo(
  () => parsedData ? getTop10ByImpressions(parsedData.posts) : [],
  [parsedData]
);

const cadenceStats = useMemo(
  () => parsedData ? computeCadenceStats(parsedData.posts) : null,
  [parsedData]
);
```

**Note:** `top3` and `top10` both call `getTop10ByImpressions()` — either call it once and slice, or memoize the top10 array once and derive top3 from it. Memoize top10 once, then `top3 = top10.slice(0, 3)` is fine since that's O(1) on a 10-element array.

### Anti-Patterns to Avoid

- **Missing `'use client'` on chart components:** The `next build` will fail with `window is not defined`. Every file that imports ANY Recharts component needs `'use client'` as its first line.
- **ReferenceDot x-value mismatch:** `ReferenceDot x` must match the XAxis `dataKey` value exactly. If XAxis uses `dateLabel` ('Mar 15'), then `x` must be 'Mar 15' — not the raw ISO date.
- **Data transforms inside the component:** No `sort()`, `filter()`, or math inside JSX or component body outside `useMemo`. All computation belongs in `dataTransforms.ts` and is memoized in `page.tsx`.
- **Angled XAxis labels without bottom margin:** The BarChart XAxis labels will be clipped if `margin.bottom` is not set. Use at least `60` for angled labels.
- **Using the `Tooltip` default content for the impressions chart:** The default tooltip does not know about `content` field. Always pass `content={<CustomTooltip />}` for the impressions chart.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Responsive chart container | Manual CSS/resize listener | `<ResponsiveContainer width="100%" height={N}>` | Recharts handles ResizeObserver internally; manual resize is brittle |
| Custom marker dots for top-3 | SVG overlaid manually on DOM | `<ReferenceDot x={} y={} r={8}>` | ReferenceDot uses chart coordinate system — no pixel math needed |
| Grouped bars | CSS tricks or SVG | Multiple `<Bar>` components without `stackId` | Native Recharts behavior; zero custom logic |
| Date parsing | Custom string manipulation | `date-fns parseISO()` | Handles UTC/local timezone edge cases; already installed |
| Weekly grouping bucket key | Rolling 7-day window | `startOfWeek(date, { weekStartsOn: 1 })` | Stable Monday-anchored weeks align with LinkedIn weekly reports |
| Tooltip HTML | Manual `dangerouslySetInnerHTML` | Custom `content` render function with typed props | Full control, no XSS risk, TypeScript-safe |

---

## Common Pitfalls

### Pitfall 1: `'use client'` Missing on Chart Component — Fails in Production

**What goes wrong:** `next build` throws `ReferenceError: window is not defined`. Works in `next dev` (where SSR differences are masked). Charts render in development then crash on Vercel deploy.

**Why it happens:** Recharts uses `window` and `ResizeObserver` internally. App Router defaults every file to a Server Component unless explicitly marked client-side.

**How to avoid:** `'use client'` must be the **first line** of every component file that imports anything from `recharts`. Not the first meaningful line — the absolute first line, before even `import` statements.

**Verification:** Run `npm run build` (not just `npm run dev`) after building the first chart component. If it passes, the pattern is correct.

### Pitfall 2: ReferenceDot x-Value Does Not Match XAxis dataKey

**What goes wrong:** ReferenceDot renders at the wrong position or disappears entirely. No error is thrown — the dot just silently misses.

**Why it happens:** `ReferenceDot x` must be the same string/value as the corresponding entry in the chart `data` array for the property used as `XAxis dataKey`. If XAxis has `dataKey="dateLabel"` and `dateLabel` is `'Mar 15'`, then `ReferenceDot x` must be `'Mar 15'` — NOT `'2026-03-15'`.

**How to avoid:** Use `data.find(d => d.dateISO === post.date)?.dateLabel` to get the correct x-value. Tested by visual confirmation that the amber dot appears over the correct line chart peak.

### Pitfall 3: Weekly Bucketing Not Triggered for Small Datasets

**What goes wrong:** The `> 30` threshold is correct, but the synthetic dataset has only 9 posts. The bucketByWeek code path is never executed in dev, but real users may have 60–90 posts. The bucket logic can have silent bugs (week boundary off-by-one, wrong day for week start) that are only discovered after demo.

**How to avoid:** Write unit tests specifically for `bucketByWeek()` with a fixture of 31+ posts (can be synthetic — just dates and impression values). Verify week boundaries fall on Mondays.

### Pitfall 4: Angled XAxis Labels Clipped

**What goes wrong:** On the BarChart, if `angle: -35` is set on XAxis tick but `margin.bottom` is not increased, the labels render below the chart border and get clipped. Looks broken but throws no error.

**How to avoid:** Set `margin={{ bottom: 60 }}` on `<BarChart>` when using angled tick labels. Verify visually with the real 10-post dataset.

### Pitfall 5: computeCadenceStats with Single Post

**What goes wrong:** `differenceInDays` is called on consecutive posts — but with 1 post there are no gaps. `gaps` array is empty, division-by-zero produces `NaN`, which propagates into the summary string.

**How to avoid:** Guard at the top of `computeCadenceStats`: `if (posts.length < 2) return earlyReturn`. Unit test this case explicitly.

### Pitfall 6: date-fns parseISO vs new Date() for LinkedIn Date Strings

**What goes wrong:** `new Date('2026-03-15')` is parsed as UTC midnight, which shifts to the previous day in negative UTC offset timezones (US). The chart label shows 'Mar 14' instead of 'Mar 15'.

**How to avoid:** Use `parseISO('2026-03-15')` from date-fns, which correctly handles the string as a local date. This is consistent with what `format()` expects.

---

## Code Examples

### Verified Pattern: Grouped BarChart (no stackId = side-by-side)

```typescript
// Source: Recharts official API docs — recharts.github.io/en-US/api/Bar/
// Multiple Bar components with no stackId renders grouped (side-by-side) bars
<BarChart data={data}>
  <Bar dataKey="likes"    fill="#3B82F6" name="Likes" />
  <Bar dataKey="comments" fill="#6B8F71" name="Comments" />
  <Bar dataKey="shares"   fill="#F59E0B" name="Shares" />
  <Bar dataKey="clicks"   fill="#F43F5E" name="Clicks" />
</BarChart>
```

### Verified Pattern: ReferenceDot on LineChart

```typescript
// Source: Recharts official API docs — recharts.github.io/en-US/api/ReferenceDot/
// x must match XAxis dataKey value exactly; y must be a value within the chart domain
<ReferenceDot
  x="Mar 15"          // Must match the dateLabel string in chart data
  y={1251}            // Must match the impressions value
  r={8}               // radius in pixels
  fill="#F59E0B"      // amber — distinct from line color
  stroke="white"
  strokeWidth={2}
/>
```

### Verified Pattern: Custom Tooltip with TypeScript

```typescript
// Source: Recharts official API docs + TypeScript integration guide
// Always type the payload to avoid implicit 'any' in strict mode
interface TooltipPayloadItem {
  value: number;
  payload: ChartDataPoint;  // The full data point object
}
interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  // payload[0].payload gives access to the full ChartDataPoint object
  return <div>...</div>;
}

// Usage: <Tooltip content={<CustomTooltip />} />
```

### Verified Pattern: date-fns for Weekly Bucketing

```typescript
// Source: date-fns 4.x official documentation
import { parseISO, startOfWeek, differenceInDays, getDay, format } from 'date-fns';

// Monday-anchored week start:
const weekStart = startOfWeek(parseISO('2026-03-15'), { weekStartsOn: 1 });
// => Mon Mar 09 2026 (Monday of that week)

// Day of week (0=Sun, 6=Sat):
const day = getDay(parseISO('2026-03-15')); // => 0 (Sunday)

// Days between two dates:
const gap = differenceInDays(parseISO('2026-03-22'), parseISO('2026-03-15')); // => 7

// Formatted label:
format(weekStart, 'MMM d');  // => 'Mar 9'
format(parseISO('2026-03-15'), 'MMM d');  // => 'Mar 15'
```

---

## New Types to Add to analytics.ts

```typescript
// types/analytics.ts — additions (do not modify existing interfaces)

export interface ChartDataPoint {
  dateLabel: string;   // 'Mar 15' (daily) or 'Mar 9' (week start label for weekly bucket)
  dateISO: string;     // 'YYYY-MM-DD' — used to match ReferenceDot to top-3 posts
  impressions: number;
  content: string;     // Full content; truncate at display time in tooltip
}

export interface CadenceStats {
  postsPerWeek: number;
  bestDay: string;           // 'Monday', 'Tuesday', etc.
  avgDaysBetweenPosts: number;
  consistencyScore: number;  // 0–100 integer
  summary: string;           // Plain-English sentence
}
```

No `WeeklyBucket` interface export needed — it's an internal type used only within `bucketByWeek()`.

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `dynamic(() => import(...), { ssr: false })` for charts | `'use client'` on the chart component file itself | Both work; `'use client'` is simpler and is the v13+ idiomatic pattern; dynamic import with ssr:false is a valid fallback if hydration mismatches appear |
| Recharts 2.x `<Line dot={false}>` with manual SVG markers | Recharts 3.x `<ReferenceDot>` component | ReferenceDot is the documented standard; deprecated `alwaysShow` prop removed in 3.0 |
| `moment.js` for date grouping | `date-fns 4.x` tree-shakeable functions | date-fns is now the ecosystem standard; Moment is in maintenance mode |
| Custom tick renderer for XAxis | `tick` prop object `{ fontSize, angle, textAnchor }` | Inline tick styling is sufficient for this use case; custom SVG tick renderer adds complexity with minimal benefit |

**Deprecated/outdated in Recharts 3.x:**
- `ReferenceDot` `alwaysShow` prop: removed — do not use
- `ReferenceDot` `isFront` prop: removed — render order controls z-index instead (put ReferenceDot after Line in JSX)
- `ResponsiveContainer` `ref.current.current`: simplified to `ref.current` in v3

---

## Open Questions

1. **Consistency score formula feels arbitrary**
   - What we know: CV-based score (coefficient of variation) is mathematically sound and self-consistent
   - What's unclear: Whether the 0–100 scaling produces intuitive numbers for LinkedIn posting patterns (e.g., weekly posters may score 60–70 rather than 90 due to weekday variation)
   - Recommendation: Implement the CV formula and tune the scaling multiplier after testing with the real 9-post dataset; if the score feels wrong, adjust the multiplier (e.g., `100 - cv * 80` instead of `100 - cv * 100`)

2. **Best performing day calculation: total vs average impressions**
   - What we know: The requirement says "best performing day" — likely means day-of-week with highest engagement, not most frequent posting day
   - What's unclear: Whether to use total impressions on that day or average per-post impressions
   - Recommendation: Use **average impressions per post on that day** (divides by count) — avoids the case where posting 5 times on Monday with mediocre results beats posting 1 excellent post on Wednesday

3. **Bar chart XAxis labels with long post content**
   - What we know: Truncating content to 20 chars + angling to -35 degrees + 60px bottom margin is a workable pattern
   - What's unclear: How the 9-post synthetic CSV labels look at the actual rendered width
   - Recommendation: Implement as specified; verify visually; if labels still overlap, reduce to 15 chars or increase angle to -45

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
| DASH-02 | `prepareChartData` returns sorted array with `dateLabel`, `dateISO`, `impressions`, `content` | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-03 | Top 3 posts by impressions identified correctly (use `getTop10ByImpressions().slice(0,3)`) | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-03 | ImpressionsChart renders ReferenceDot markers | manual | Visual check — amber dots on top 3 peaks | N/A |
| DASH-04 | `bucketByWeek` groups 31+ posts into Monday-anchored week buckets | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-04 | `prepareChartData` invokes `bucketByWeek` when `posts.length > 30` | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-05 | `getTop10ByImpressions` returns exactly 10 posts sorted descending | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-05 | EngagementChart renders 4 grouped bars per post | manual | Visual check — 4 color-coded bars side by side | N/A |
| DASH-09 | `computeCadenceStats` returns correct `postsPerWeek` for known fixture | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-09 | `computeCadenceStats` identifies correct best day (day with highest avg impressions) | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-09 | `computeCadenceStats` calculates `avgDaysBetweenPosts` correctly | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-09 | `computeCadenceStats` returns 0 consistency score for 1-post input (no crash) | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-10 | `computeCadenceStats` returns non-empty `summary` string | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| DASH-10 | Summary sentence mentions the best day | unit | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ Wave 0 |
| TECH-04 | No `window is not defined` error in `next build` | build | `npm run build` — zero build errors | N/A |
| TECH-04 | Charts render in browser after `next dev` | manual | Open /dashboard after CSV upload | N/A |

**Manual-only justifications:**
- Chart rendering (DASH-03, DASH-05, TECH-04 visual) requires a browser. The transform logic that feeds the charts is fully unit-tested.
- `next build` pass/fail is the automated proxy for TECH-04 correctness.

### Sampling Rate

- **Per task commit:** `npm run test:run -- __tests__/dataTransforms.test.ts`
- **Per wave merge:** `npm run test:run`
- **Phase gate:** Full test suite green + `npm run build` succeeds before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts` — add new test cases for `prepareChartData`, `bucketByWeek`, `getTop10ByImpressions`, `computeCadenceStats` (file exists; append new `describe` blocks)
- [ ] `linkedin-analytics-dashboard/types/analytics.ts` — add `ChartDataPoint` and `CadenceStats` interfaces

*(No new test files needed — append to the existing `dataTransforms.test.ts`. The vitest config and jsdom environment are already correct.)*

---

## Sources

### Primary (HIGH confidence)
- `recharts.github.io/en-US/api/ReferenceDot/` — ReferenceDot props: `x`, `y`, `r`, `fill`, `stroke`, `strokeWidth`, `shape` confirmed
- `recharts.github.io/en-US/api/Line/` — `dot` and `activeDot` prop types and function signatures confirmed
- `recharts.github.io/en-US/api/Bar/` — `stackId` behavior for grouped vs stacked bars confirmed
- `github.com/recharts/recharts/wiki/3.0-migration-guide` — `alwaysShow` and `isFront` removal confirmed; `ref.current.current` simplification confirmed
- `linkedin-analytics-dashboard/lib/dataTransforms.ts` — Existing function signatures, import patterns, code style
- `linkedin-analytics-dashboard/types/analytics.ts` — `LinkedInPost` fields confirmed (date, impressions, likes, comments, shares, clicks, content, engagementRate)
- `linkedin-analytics-dashboard/app/globals.css` — Color tokens `--color-chart-blue/green/amber/rose` confirmed
- `linkedin-analytics-dashboard/package.json` — `recharts ^3.8.1`, `date-fns ^4.4.0` confirmed installed
- `.planning/research/PITFALLS.md` — Pitfall 1 (Recharts SSR), Pitfall 8 (Tooltip mobile overflow) directly applicable

### Secondary (MEDIUM confidence)
- `date-fns.org` — `startOfWeek`, `differenceInDays`, `getDay`, `parseISO`, `format` function existence confirmed; exact v4 signatures inferred from v3 docs and training knowledge (API is stable across v3/v4 for these functions)
- WebSearch: grouped BarChart pattern (no stackId = side-by-side) — confirmed by multiple sources including Recharts official docs reference

### Tertiary (LOW confidence — verify if issues arise)
- Consistency score CV formula — derived from first principles; no external authoritative source for social media posting consistency specifically. Formula is mathematically sound but scaling may need tuning.
- `parseISO` vs `new Date()` timezone behavior — documented widely in date-fns community; no official v4-specific source fetched.

---

## Metadata

**Confidence breakdown:**
- Recharts API (ReferenceDot, Bar grouping, custom Tooltip): HIGH — verified from official docs
- date-fns functions (startOfWeek, getDay, differenceInDays, format, parseISO): HIGH — well-established API stable across v3/v4
- CadenceStats formulas: MEDIUM — math is sound, scaling values are estimates pending real-data testing
- Consistency score formula: MEDIUM — CV-based approach is principled; exact output range needs validation against real LinkedIn post data

**Research date:** 2026-06-02
**Valid until:** 2026-09-01 (Recharts 3.x API is stable; date-fns 4.x is stable; no imminent breaking changes expected)
