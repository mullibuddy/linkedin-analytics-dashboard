# Architecture Research

**Domain:** Next.js App Router analytics dashboard (single-user, no auth, no DB)
**Researched:** 2026-06-01
**Confidence:** HIGH — patterns are based on well-established Next.js App Router conventions for this exact type of app

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                              │
├──────────────────────────────┬──────────────────────────────────────┤
│  app/page.tsx (Server)       │  app/dashboard/page.tsx (Server)     │
│  └─ UploadZone ('use client')│  └─ DashboardShell ('use client')    │
│     - PapaParse CSV          │     - reads sessionStorage on mount  │
│     - writes sessionStorage  │     - owns all chart/AI state        │
│     - router.push('/dash')   │                                      │
├──────────────────────────────┴──────────────────────────────────────┤
│                     sessionStorage boundary                          │
│   KEY: 'linkedin_parsed_data' → JSON string of LinkedInPost[]        │
└─────────────────────────────────────────────────────────────────────┘
         │ fetch('/api/analyze', { method: 'POST', body: JSON })
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     NEXT.JS SERVER                                   │
│  app/api/analyze/route.ts                                            │
│  - receives parsed post data + summary stats                         │
│  - calls Anthropic SDK (claude-3-5-sonnet or claude-opus-4)          │
│  - returns JSON analysis                                             │
│  - maxDuration config set to avoid Vercel timeout                    │
└─────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     ANTHROPIC API                                    │
│  Returns structured JSON (non-streamed)                              │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Server or Client |
|-----------|----------------|-----------------|
| `app/page.tsx` | Page shell, metadata | Server component |
| `UploadZone.tsx` | File input, drag-drop, PapaParse, sessionStorage write, navigation | `'use client'` |
| `ParseConfirmation.tsx` | Shows post count + date range after parse | `'use client'` (receives parsed data as prop) |
| `app/dashboard/page.tsx` | Page shell, metadata | Server component |
| `DashboardShell.tsx` | Reads sessionStorage on mount, owns all dashboard state, orchestrates child components | `'use client'` |
| `HeroStats.tsx` | Four summary stat cards | `'use client'` (receives stats as props) — could be server if data passed as props, but simpler as client child of DashboardShell |
| `ImpressionsChart.tsx` | Recharts line chart | `'use client'` — required by Recharts |
| `EngagementBreakdown.tsx` | Recharts grouped bar chart | `'use client'` — required by Recharts |
| `CadenceAnalysis.tsx` | Frequency bar chart + plain English summary | `'use client'` — required by Recharts |
| `TopPostsTable.tsx` | Ranked posts table, expand on click | `'use client'` (expand interaction) |
| `AIAnalysis.tsx` | Performance analysis cards | `'use client'` (receives analysis JSON as prop) |
| `AIRecommendations.tsx` | Recommendation cards | `'use client'` (receives recommendations JSON as prop) |
| `AIStreamLoader.tsx` | Animated loading sequence while Claude call is in-flight | `'use client'` |
| `DashboardSkeleton.tsx` | Skeleton placeholders while data loads | `'use client'` |
| `app/api/analyze/route.ts` | Next.js API Route — receives POST, calls Claude, returns JSON | Server (API route) |
| `lib/csvParser.ts` | PapaParse wrapper, column alias mapper, format detection | Pure TS — runs in browser via UploadZone |
| `lib/dataTransforms.ts` | Calculations: totals, averages, top posts, cadence stats | Pure TS — runs in browser |
| `lib/anthropic.ts` | Anthropic SDK client instance | Server-only (imported only by API route) |
| `types/analytics.ts` | `LinkedInPost`, `ParsedData`, `SummaryStats` TypeScript types | Shared (no runtime) |
| `types/analysis.ts` | AI response schema types | Shared (no runtime) |

## Recommended Project Structure

```
linkedin-analytics-dashboard/
├── app/
│   ├── page.tsx                    # Upload page — server shell, renders UploadZone
│   ├── layout.tsx                  # Root layout, fonts, global metadata
│   ├── globals.css                 # Tailwind base + CSS variables for color system
│   ├── dashboard/
│   │   └── page.tsx                # Dashboard page — server shell, renders DashboardShell
│   └── api/
│       └── analyze/
│           └── route.ts            # POST handler — Claude API call
├── components/
│   ├── UploadZone.tsx              # 'use client' — file input + PapaParse + sessionStorage
│   ├── ParseConfirmation.tsx       # 'use client' — confirmation banner after parse
│   ├── HeroStats.tsx               # 'use client' — four stat cards
│   ├── ImpressionsChart.tsx        # 'use client' — Recharts line chart
│   ├── EngagementBreakdown.tsx     # 'use client' — Recharts grouped bar chart
│   ├── TopPostsTable.tsx           # 'use client' — ranked table with expand
│   ├── CadenceAnalysis.tsx         # 'use client' — frequency bars + summary text
│   ├── AIAnalysis.tsx              # 'use client' — performance analysis cards
│   ├── AIRecommendations.tsx       # 'use client' — recommendation cards
│   ├── DashboardShell.tsx          # 'use client' — orchestrator, owns state
│   └── LoadingStates/
│       ├── DashboardSkeleton.tsx   # 'use client' — skeleton loaders
│       └── AIStreamLoader.tsx      # 'use client' — animated status messages
├── lib/
│   ├── csvParser.ts                # PapaParse wrapper + column alias mapper
│   ├── dataTransforms.ts           # All calculations from parsed data
│   └── anthropic.ts                # Anthropic SDK client (server-only import)
├── types/
│   ├── analytics.ts                # LinkedInPost, ParsedData, SummaryStats
│   └── analysis.ts                 # PerformanceAnalysis, Recommendations (matches Claude schema)
├── .env.local                      # ANTHROPIC_API_KEY
└── package.json
```

### Structure Rationale

- **`app/page.tsx` and `app/dashboard/page.tsx` as server components:** These are thin shells. They render no interactive UI themselves — they just mount the `'use client'` orchestrator components. This keeps Next.js metadata and layout benefits while satisfying Recharts' client requirement.
- **`DashboardShell.tsx` as the single client orchestrator:** All sessionStorage reads, API calls, and dashboard state live here. Child components receive data as props — they don't independently fetch or read sessionStorage. This makes each chart component pure and testable.
- **`lib/` as pure TypeScript:** No React, no `'use client'`. `csvParser.ts` and `dataTransforms.ts` run in the browser (imported by `UploadZone` and `DashboardShell`). `anthropic.ts` is imported only by the API route, ensuring the Anthropic SDK never ships to the client bundle.
- **`types/` shared between client and server:** TypeScript types have no runtime cost. The AI response types in `analysis.ts` should exactly mirror the JSON schema sent to Claude — this makes `JSON.parse()` of Claude's response immediately type-safe.

## Architectural Patterns

### Pattern 1: Server Shell + Client Orchestrator

**What:** The Next.js page file (`page.tsx`) is a server component that simply renders a single `'use client'` component that owns all state and interactions for that page.

**When to use:** Any time a page has interactive elements or third-party libraries (like Recharts) that require client rendering. This is the correct pattern for the App Router.

**Trade-offs:** You lose the granular server-component caching benefits for UI sections, but this app has no server-side data to cache — all data flows from the browser's sessionStorage. The tradeoff is zero cost here.

**Example:**
```typescript
// app/dashboard/page.tsx — Server Component (no 'use client')
import DashboardShell from '@/components/DashboardShell';

export default function DashboardPage() {
  return <DashboardShell />;
}

// components/DashboardShell.tsx — Client Orchestrator
'use client';
import { useState, useEffect } from 'react';
import type { ParsedData } from '@/types/analytics';

export default function DashboardShell() {
  const [data, setData] = useState<ParsedData | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('linkedin_parsed_data');
    if (raw) setData(JSON.parse(raw));
  }, []);

  if (!data) return <DashboardSkeleton />;
  return (/* all chart components as children */);
}
```

### Pattern 2: sessionStorage as Page-Transition State

**What:** Parsed CSV data is JSON-serialized into `sessionStorage` on the upload page, then read back on the dashboard page. This avoids URL params (too large), query state libraries (unnecessary complexity), and server-side storage (no backend).

**When to use:** Single-user tools where data is transient (lasts only the browser session), the payload is reasonably sized (< ~5MB for typical LinkedIn CSVs), and no persistence between sessions is needed.

**Trade-offs:** Data is lost on tab close (acceptable — user can re-upload). Direct navigation to `/dashboard` without an upload shows a "no data" state, which needs a redirect guard. sessionStorage is synchronous, so the `useEffect` read is fast.

**Example:**
```typescript
// In UploadZone.tsx after successful parse
const handleParsed = (data: ParsedData) => {
  sessionStorage.setItem('linkedin_parsed_data', JSON.stringify(data));
  router.push('/dashboard');
};

// In DashboardShell.tsx guard
useEffect(() => {
  const raw = sessionStorage.getItem('linkedin_parsed_data');
  if (!raw) {
    router.replace('/'); // no data — send back to upload
    return;
  }
  setData(JSON.parse(raw));
}, []);
```

### Pattern 3: API Route with Explicit Timeout Config

**What:** Next.js App Router API routes (`route.ts`) default to a 10-second Vercel serverless timeout. Claude analysis of a full post dataset can easily take 15-30 seconds. Set `export const maxDuration = 60` in the route file to extend this limit.

**When to use:** Any API route that calls an LLM or performs long-running operations. Required for Claude calls.

**Trade-offs:** Longer timeouts increase Vercel usage on paid plans but are necessary for LLM calls. The alternative (streaming) adds significant complexity and the spec explicitly chose non-streamed JSON (Option A).

**Example:**
```typescript
// app/api/analyze/route.ts
import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60; // seconds — critical for LLM calls

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

export async function POST(req: NextRequest) {
  try {
    const { posts, summaryStats } = await req.json();

    const message = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 4096,
      messages: [{ role: 'user', content: buildPrompt(posts, summaryStats) }],
    });

    const responseText = message.content[0].type === 'text'
      ? message.content[0].text
      : '';

    const analysis = JSON.parse(responseText);
    return NextResponse.json(analysis);
  } catch (error) {
    return NextResponse.json(
      { error: 'Analysis failed. Try again.' },
      { status: 500 }
    );
  }
}
```

### Pattern 4: Props-Down Data Flow (No Global State)

**What:** `DashboardShell` reads sessionStorage once, computes derived data via `dataTransforms.ts`, then passes the results down as props to each chart and section component. No Redux, no Zustand, no React Context needed.

**When to use:** Single-page dashboards where one parent component owns all the data and children are pure display components. Correct for this app's scale.

**Trade-offs:** If the component tree becomes deeply nested, prop drilling becomes painful. For this app (2 levels deep max), it's the right call — no state library overhead, easier to trace data flow.

## Data Flow

### Full End-to-End Data Flow

```
User drops CSV file
    ↓
UploadZone.tsx (browser)
    → FileReader.readAsText()
    → Papa.parse(csvText, { header: true, dynamicTyping: true })
    → lib/csvParser.ts: mapColumns(rawRows) → LinkedInPost[]
    → lib/csvParser.ts: detectFormat() → 'creator' | 'standard' | 'unknown'
    → if unknown → show error, stop
    → if < 5 posts → show error, stop
    → if valid → ParsedData { posts: LinkedInPost[], format, postCount, dateRange }
    ↓
ParseConfirmation.tsx renders: "Found 47 posts from Jan 15 to May 27"
"Analyze My Content" button appears
    ↓
User navigates to /dashboard
    → sessionStorage.setItem('linkedin_parsed_data', JSON.stringify(parsedData))
    → router.push('/dashboard')
    ↓
DashboardShell.tsx mounts (browser)
    → useEffect: sessionStorage.getItem('linkedin_parsed_data')
    → JSON.parse() → ParsedData
    → lib/dataTransforms.ts:
        computeSummaryStats(posts) → SummaryStats
        getTopPostsByImpressions(posts, 10) → LinkedInPost[]
        getTopPostsByEngagement(posts, 5) → LinkedInPost[]
        getCadenceMetrics(posts) → CadenceMetrics
        getImpressionsTimeSeries(posts) → ChartPoint[]
        getEngagementBreakdown(posts, 10) → EngagementChartRow[]
    ↓
Chart components receive transformed data as props:
    HeroStats receives: SummaryStats
    ImpressionsChart receives: ChartPoint[] (date + impressions + content)
    EngagementBreakdown receives: EngagementChartRow[]
    TopPostsTable receives: LinkedInPost[] (top by impressions + top by engagement)
    CadenceAnalysis receives: CadenceMetrics
    ↓
User clicks "Analyze My Content"
    → DashboardShell: setAnalysisState('loading')
    → AIStreamLoader shows animated status messages
    → fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: sortedPosts, summaryStats })
      })
    ↓
app/api/analyze/route.ts (Next.js server)
    → receives POST body
    → builds prompt string with summaryStats + JSON.stringify(sortedPosts)
    → Anthropic SDK: client.messages.create({ model, max_tokens, messages })
    → Anthropic API: returns message with JSON string in content[0].text
    → JSON.parse(responseText) → ClaudeAnalysis
    → NextResponse.json(analysis)
    ↓
DashboardShell receives response JSON
    → setAnalysisState('complete')
    → setAnalysis(data)
    → AIAnalysis receives: data.performanceAnalysis
    → AIRecommendations receives: data.recommendations
    → components render analysis cards
```

### State Machine in DashboardShell

```
type AnalysisState = 'idle' | 'loading' | 'complete' | 'error'

idle     → (user clicks Analyze)  → loading
loading  → (fetch resolves OK)    → complete
loading  → (fetch resolves error) → error
error    → (user clicks Retry)    → loading
complete → (final state — no transitions)
```

## Scaling Considerations

This is a personal single-user tool. Scaling is not a concern. Notes are included only for awareness:

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Single user (current) | Current architecture is correct. No changes needed. |
| Multi-user (v2 hypothetical) | Add auth (NextAuth or Clerk), move sessionStorage to server-side session or DB, add rate limiting on API route |
| High concurrency | Anthropic API has rate limits; add queue or per-user debounce. Current single-user setup is unaffected. |

## Anti-Patterns

### Anti-Pattern 1: Importing Recharts in a Server Component

**What people do:** Forget `'use client'` on a component that imports from `recharts`.

**Why it's wrong:** Recharts uses browser APIs (`window`, `ResizeObserver`) and React hooks internally. Next.js will throw a build error or runtime error if it attempts to render Recharts on the server.

**Do this instead:** Every component that imports from `recharts` (`LineChart`, `BarChart`, etc.) must have `'use client'` as its first line. The server-component page files (`app/dashboard/page.tsx`) must not import Recharts directly — delegate to a client component.

### Anti-Pattern 2: Reading sessionStorage During SSR

**What people do:** Read `sessionStorage` at the top level of a component or outside `useEffect`.

**Why it's wrong:** `sessionStorage` is a browser API. Server-side rendering will throw `ReferenceError: sessionStorage is not defined`.

**Do this instead:** Always read sessionStorage inside `useEffect` (which only runs in the browser, after hydration). Use a `null` initial state and render a skeleton or redirect until the effect runs.

```typescript
// WRONG — runs during SSR
const raw = sessionStorage.getItem('linkedin_parsed_data'); // ReferenceError

// CORRECT — runs only in browser after mount
const [data, setData] = useState<ParsedData | null>(null);
useEffect(() => {
  const raw = sessionStorage.getItem('linkedin_parsed_data');
  if (!raw) { router.replace('/'); return; }
  setData(JSON.parse(raw));
}, []);
```

### Anti-Pattern 3: Importing `anthropic.ts` in Client Components

**What people do:** Import the Anthropic SDK client in a component file to call Claude directly from the browser.

**Why it's wrong:** Exposes `ANTHROPIC_API_KEY` in the client bundle. The API key ships to every browser that loads the page.

**Do this instead:** `lib/anthropic.ts` is imported exclusively by `app/api/analyze/route.ts`. Client components call `fetch('/api/analyze')` — they never touch the SDK directly. Next.js environment variables prefixed without `NEXT_PUBLIC_` are server-only by design, but the import must also stay server-side.

### Anti-Pattern 4: Sending Raw CSV Text to the API Route

**What people do:** POST the raw CSV string to the API route and parse it server-side.

**Why it's wrong:** CSV parsing with PapaParse is fast and cheap in the browser. Sending a full CSV text payload (potentially 100KB+) over a POST request and re-parsing it on the server wastes bandwidth, adds latency, and duplicates work. The browser already has the parsed data.

**Do this instead:** Parse client-side, store in sessionStorage, send only the compact JSON array of `LinkedInPost` objects plus the pre-computed `SummaryStats` to the API route. This minimizes payload size and reuses the parse work already done.

### Anti-Pattern 5: Putting All Dashboard Logic in `app/dashboard/page.tsx`

**What people do:** Mark `app/dashboard/page.tsx` itself as `'use client'` and put all component logic there.

**Why it's wrong:** Loses the ability to set server-side metadata (`generateMetadata`), and creates a god-component. Harder to test chart components in isolation.

**Do this instead:** Keep `page.tsx` as a server component with metadata. Create `DashboardShell.tsx` as the `'use client'` orchestrator that contains all state and event handlers. Chart components are `'use client'` but stateless — they receive data as props.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Anthropic API | Called via Anthropic SDK in Next.js API route. POST to `/api/analyze` from browser. | `ANTHROPIC_API_KEY` in `.env.local`. Never expose to client. Set `maxDuration = 60` on route. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Upload page → Dashboard page | `sessionStorage` write on upload, `useEffect` read on dashboard mount | No URL params, no server-side state needed |
| `DashboardShell` → Chart components | Props (data objects) | Chart components are pure display — no fetching, no sessionStorage reads |
| `DashboardShell` → API route | `fetch('/api/analyze', { method: 'POST' })` | JSON body: `{ posts, summaryStats }`. Response: `ClaudeAnalysis` JSON |
| `lib/csvParser.ts` → `UploadZone` | Import + function call | No React dependency — pure TypeScript, testable in isolation |
| `lib/dataTransforms.ts` → `DashboardShell` | Import + function calls | No React dependency — pure TypeScript, testable in isolation |
| `lib/anthropic.ts` → API route | Import (server-only) | Must never be imported by any client component |

## Build Order Implications

The data flow creates a strict dependency chain. Each phase must be complete before the next can be validated with real data:

```
1. Types (analytics.ts, analysis.ts)
   ↓ — everything depends on shared types
2. lib/csvParser.ts + UploadZone.tsx + ParseConfirmation.tsx
   ↓ — must produce valid LinkedInPost[] before transforms can run
3. lib/dataTransforms.ts + sessionStorage handoff + DashboardShell skeleton
   ↓ — must produce SummaryStats and chart data before charts can render
4. Chart components (HeroStats, ImpressionsChart, EngagementBreakdown, CadenceAnalysis, TopPostsTable)
   ↓ — charts must render before we can verify data shape is correct
5. app/api/analyze/route.ts + AIStreamLoader + AIAnalysis + AIRecommendations
   ↓ — final layer: depends on parsed data being available in DashboardShell
6. Polish: skeletons, error states, mobile layout, empty state redirects
```

This matches the spec's Phase 1-6 ordering exactly — each phase is unblockable once the prior phase's checkpoint is verified.

## Sources

- Next.js App Router documentation — `'use client'` directive and component rendering model (HIGH confidence — well-established App Router pattern)
- Recharts requires `'use client'` because it uses browser DOM APIs and React hooks internally (HIGH confidence — Recharts README explicitly states this)
- Next.js `maxDuration` route segment config for API routes (HIGH confidence — official Next.js docs)
- `sessionStorage` is browser-only; `useEffect` guard pattern for SSR safety (HIGH confidence — fundamental web platform behavior)
- Anthropic SDK server-side-only usage pattern (HIGH confidence — API key exposure is a fundamental security constraint)

---
*Architecture research for: LinkedIn Analytics Dashboard (Next.js App Router)*
*Researched: 2026-06-01*
