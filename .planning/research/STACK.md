# Stack Research

**Domain:** Personal analytics dashboard — CSV ingestion, charting, AI analysis
**Researched:** 2026-06-01
**Confidence:** HIGH (all versions verified via npm registry)

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 15.3.9 (`next-15-3` tag) | React framework, App Router, API routes | Next 16 is `latest` on npm but `beta` for create-next-app — its RC status in the dist-tags and the beta flag on `create-next-app` make 15.x the safer production choice for a demo-critical build. 15.3.9 is the current stable patch of the Next 15 line. App Router is the standard for new projects; Pages Router is legacy. |
| React | 19.2.7 | UI rendering | React 19 is required by Next 15+ in practice and is now stable. Concurrent features, `use()` hook, and improved Suspense are available. |
| TypeScript | 6.0.3 | Static typing | Current stable. Next.js project scaffolding enables TypeScript by default. Use strict mode. |
| Tailwind CSS | 4.3.0 | Styling | v4 is the current stable release (confirmed via dist-tags). v4 drops the `tailwind.config.js` file — configuration is now done in CSS via `@theme` directives. Requires `@tailwindcss/postcss` (4.3.0) instead of the old `tailwindcss` PostCSS plugin pattern. |

### Feature Libraries

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| PapaParse | 5.5.3 | CSV parsing | Battle-tested, handles auto-delimiter detection, header normalization, `dynamicTyping`, and encoding issues. The spec's column-alias mapper pattern is a standard PapaParse usage pattern. Ships as UMD + ESM; works client-side without Node.js. |
| @types/papaparse | 5.5.2 | TypeScript types for PapaParse | PapaParse does not ship its own types; DefinitelyTyped types are maintained and current. Required for typed `ParseResult<T>` access. |
| Recharts | 3.8.1 | Charts (line, bar) | React-native (not a D3 wrapper pretending to be React). Composable component API makes `<LineChart>`, `<BarChart>`, `<Tooltip>`, `<ReferenceDot>` (for top-3 markers) work declaratively. React 19 compatible per peer dep range. **MUST be in a `'use client'` component** — Recharts uses browser DOM and will throw on the server. |
| @anthropic-ai/sdk | 0.100.1 | Claude API calls | Official Anthropic SDK, TypeScript-first. Used server-side only in the `/api/analyze` route handler. Never import or expose this client-side — the `ANTHROPIC_API_KEY` would leak to the browser. |
| react-dropzone | 15.0.0 | File drag-and-drop | Headless, hook-based (`useDropzone`), handles file type filtering (`.csv` only), drag-over states, and programmatic open. Peer dep covers React 18+. **Requires `'use client'`** — it uses browser File API and event listeners. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| clsx | 2.1.1 | Conditional className construction | Everywhere you conditionally apply Tailwind classes. Tiny (239B). |
| tailwind-merge | 3.6.0 | Merge Tailwind classes without conflicts | Used alongside clsx when props can override base classes. Pair them as `cn(clsx(...), twMerge(...))` in a `lib/utils.ts` helper. |
| date-fns | 4.4.0 | Date formatting and manipulation | X-axis labels (`format(date, 'MMM d')`), date range calculation, `differenceInDays` for cadence analysis. Lighter than moment.js; tree-shakeable. |
| lucide-react | 1.17.0 | Icons | Current stable. Clean SVG icons for upload zone, stat cards, error states. React 19 compatible. |
| @tanstack/react-table | 8.21.3 | Headless table logic | Optional but recommended for the Top Posts Table if you want sortable columns, pagination, or row expansion state. Headless — you own the markup and Tailwind styles. **Requires `'use client'`**. If the table stays purely presentational and static, skip this and build a simple `<table>` component instead. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint (bundled with Next.js) | Linting | `next lint` runs the built-in ESLint config. No extra install needed. |
| Prettier | Code formatting | Install separately if desired; not required for build. |
| @tailwindcss/postcss | Tailwind v4 PostCSS integration | **Required for Tailwind v4 with Next.js.** v4 no longer uses the old `tailwindcss` PostCSS plugin. Install as `@tailwindcss/postcss@4.3.0`. |

---

## Installation

```bash
# Scaffold the project (in the parent directory, not inside it)
npx create-next-app@15.3.9 linkedin-analytics-dashboard \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*"

cd linkedin-analytics-dashboard

# Core feature libraries
npm install papaparse @types/papaparse recharts @anthropic-ai/sdk react-dropzone

# Supporting utilities
npm install clsx tailwind-merge date-fns lucide-react

# Optional: TanStack Table (only if Top Posts Table needs sort/expand state management)
npm install @tanstack/react-table
```

Note: `create-next-app@15.3.9` will install Tailwind and configure `@tailwindcss/postcss` automatically when `--tailwind` is passed for Next.js 15+.

---

## Alternatives Considered

| Recommended | Alternative | Why Not / When to Use Alternative |
|-------------|-------------|-----------------------------------|
| Recharts 3.x | Chart.js + react-chartjs-2 | Chart.js is imperative/canvas-based. Recharts is native React and easier to compose with state. Use Chart.js if you need canvas export or very large datasets (10k+ points). |
| Recharts 3.x | Victory Charts | Victory has smaller community, less activity in 2024-2025. Recharts is higher npm downloads. |
| Recharts 3.x | Tremor | Tremor is a pre-styled component library that wraps Recharts — adds opinionated design that conflicts with the spec's custom color palette. Use Tremor if you want zero design work; skip it here since spec defines exact colors. |
| react-dropzone | Native `<input type="file">` | The spec explicitly calls for drag-and-drop. A plain input is fine as a fallback but can't satisfy the drag-and-drop requirement without react-dropzone or custom event handling. |
| date-fns | dayjs | Both are valid. date-fns 4.x is fully tree-shakeable and has better TypeScript types. Use dayjs if bundle size is critical and you only need a few methods. |
| @tanstack/react-table | Build a plain `<table>` | Valid for a purely static table. TanStack adds ~13KB for expand-on-click state management. If row expansion is the only dynamic need, a simple `useState` + `<table>` is sufficient and simpler. |
| clsx + tailwind-merge | shadcn/ui `cn()` util | shadcn ships a `cn()` that does exactly `twMerge(clsx(...))`. You can copy that one function into `lib/utils.ts` instead of pulling the full shadcn component set. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Next.js 16.x (`latest` tag) | `create-next-app` still tags it as `beta`. For a demo build where stability matters, 15.3.9 is the proven stable line. 16 introduced React Compiler as default — more moving parts. | `next@15.3.9` (use `next-15-3` dist-tag) |
| Tailwind CSS v3 (`v3-lts` tag) | v4 is the current stable. v3 is in LTS-only mode. New projects should start on v4 to avoid a migration later. v4 config syntax is entirely different (CSS `@theme` instead of `tailwind.config.js`). | `tailwindcss@4.3.0` + `@tailwindcss/postcss@4.3.0` |
| Streaming Claude responses (SSE/stream) | The spec explicitly chooses Option A: full JSON response with animated loader. Streaming JSON produces garbled partial output that can't be parsed incrementally as structured JSON. The loading sequence provides the "watching it work" feel without stream parsing complexity. | `anthropic.messages.create()` without `stream: true` — await the full response |
| Direct Anthropic SDK in client components | `ANTHROPIC_API_KEY` would be exposed in the browser bundle. Next.js will not prevent this automatically — only server-side env vars (without `NEXT_PUBLIC_` prefix) are protected. | Import `@anthropic-ai/sdk` only in `app/api/analyze/route.ts` (a Route Handler — runs server-side only) |
| CSV parsing in a Server Component or Route Handler | PapaParse is designed for browser use. The spec correctly places CSV parsing client-side — the user's file never leaves their browser, which is a privacy feature. | `'use client'` component + PapaParse running in the browser |
| `NEXT_PUBLIC_ANTHROPIC_API_KEY` | The `NEXT_PUBLIC_` prefix exposes env vars to the browser bundle. The API key must be `ANTHROPIC_API_KEY` (no prefix) so it only exists server-side. | `ANTHROPIC_API_KEY` without prefix, accessed only in route handlers |
| Moment.js | 67KB, not tree-shakeable, considered legacy. The ecosystem has moved to date-fns and dayjs. | `date-fns@4.4.0` |

---

## Next.js App Router Patterns — Critical for This Project

### Server vs Client Component Boundary

The App Router defaults to Server Components. Several libraries in this stack **cannot run on the server** and require explicit `'use client'` at the top of the file:

| Component/File | Must Be | Reason |
|----------------|---------|--------|
| `UploadZone.tsx` | `'use client'` | react-dropzone uses browser File API and DOM events |
| `ImpressionsChart.tsx` | `'use client'` | Recharts uses `window`, `ResizeObserver` |
| `EngagementBreakdown.tsx` | `'use client'` | Same — all Recharts components |
| `CadenceAnalysis.tsx` | `'use client'` | Same |
| `TopPostsTable.tsx` | `'use client'` | Expand/collapse state (`useState`) + optional TanStack |
| `AIAnalysis.tsx` | `'use client'` | Animated loading states (`useState`, `useEffect`) |
| `AIRecommendations.tsx` | `'use client'` | Same |
| `app/dashboard/page.tsx` | `'use client'` | Reads from `sessionStorage` on mount; sessionStorage is browser-only |
| `app/api/analyze/route.ts` | Server (Route Handler) | Never add `'use client'` — this is where Anthropic SDK lives |
| `lib/anthropic.ts` | Server-only | Import only from route handlers; add `import 'server-only'` guard |

### Route Handler for Claude API

Use a [Route Handler](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) at `app/api/analyze/route.ts`, not the old Pages Router `pages/api/` pattern. Route Handlers use Web API `Request`/`Response`:

```typescript
// app/api/analyze/route.ts
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY from process.env automatically

export async function POST(request: Request) {
  const body = await request.json();
  // ...call anthropic.messages.create(...)
  return Response.json({ analysis });
}
```

### Environment Variable Exposure

- `ANTHROPIC_API_KEY` — no prefix, server-side only, never in client code
- No `NEXT_PUBLIC_` prefix for any secret
- Next.js will throw a build error if you try to access a non-`NEXT_PUBLIC_` env var in a Client Component

### sessionStorage Hydration Gotcha

Reading `sessionStorage` in a component that renders server-side will throw. Two safe patterns:

1. Mark `app/dashboard/page.tsx` as `'use client'` and read sessionStorage in a `useEffect`
2. Use `typeof window !== 'undefined'` guard before reading

The spec's architecture (CSV parsed client-side → stored in sessionStorage → dashboard reads it) requires option 1.

### Tailwind v4 Config Change

v4 has no `tailwind.config.js`. The spec's color system (`#3B82F6`, `#10B981`, etc.) must be defined in `app/globals.css`:

```css
@import "tailwindcss";

@theme {
  --color-primary: #3B82F6;
  --color-positive: #10B981;
  /* etc. */
}
```

---

## Version Compatibility

| Package | Version | Compatible With | Notes |
|---------|---------|-----------------|-------|
| recharts@3.8.1 | react@19.x | Peer dep allows `^19.0.0` | Verified |
| react-dropzone@15.0.0 | react@19.x | Peer dep `>= 16.8` | Verified |
| @tanstack/react-table@8.21.3 | react@19.x | Peer dep `>=16.8` | Verified |
| papaparse@5.5.3 | Any | Browser or Node; no React peer dep | No issues |
| @anthropic-ai/sdk@0.100.1 | Node 18+ | Server-side only in this project | Route Handler environment |
| tailwindcss@4.3.0 | Next.js 15.x | Requires `@tailwindcss/postcss@4.3.0` | v4 breaks v3 config syntax entirely |
| tailwind-merge@3.6.0 | tailwindcss@4.x | v3 of tailwind-merge supports Tailwind v4 class names | Use v3, not v2 |
| date-fns@4.4.0 | Any | No React peer dep | Pure functions, tree-shakeable |

---

## Sources

- npm registry (`npm view [package] dist-tags`) — versions verified 2026-06-01 (HIGH confidence)
- Next.js dist-tags and peer dependencies — `next@16.2.7` allows React 18/19; `create-next-app` beta tag on v16 confirmed via npm (HIGH confidence)
- Tailwind CSS v4 configuration model — `@tailwindcss/postcss` package existence and version confirmed via npm (HIGH confidence)
- Recharts peer dependencies — React 19 support confirmed via `npm view recharts@3.8.1 peerDependencies` (HIGH confidence)
- react-dropzone peer dep range confirmed via npm (HIGH confidence)
- `@anthropic-ai/sdk` version 0.100.1 confirmed current stable (HIGH confidence)
- `@types/papaparse` 5.5.2 confirmed latest (HIGH confidence)
- Next.js App Router server/client boundary behavior — based on Next.js 14/15 documentation patterns and training data (MEDIUM confidence — verify against https://nextjs.org/docs/app/building-your-application/rendering/client-components for any 15/16 changes)

---

*Stack research for: LinkedIn Analytics Dashboard*
*Researched: 2026-06-01*
