# Project Research Summary

**Project:** LinkedIn Personal Content Analytics Dashboard
**Domain:** CSV-upload personal analytics dashboard with AI-powered content recommendations
**Researched:** 2026-06-01
**Confidence:** HIGH (stack verified via npm registry; architecture patterns well-established; pitfalls grounded in documented issues)

## Executive Summary

This is a single-user, no-auth personal analytics dashboard that takes a LinkedIn CSV export, computes engagement statistics, renders interactive charts, and uses Claude to produce data-grounded content recommendations. The product's competitive edge is not the charting — it's the combination of zero-friction setup (no OAuth, no account) and AI specificity (Claude with schema enforcement producing named post-hook suggestions and a single honest "stop doing X" recommendation). The closest alternatives (Shield, Taplio) require subscriptions and OAuth, making this genuinely differentiated in the free/personal space.

The recommended technical approach is Next.js 15.3 App Router with a strict server/client boundary: all chart and interaction components are `'use client'`, the Claude API call lives exclusively in a Route Handler, CSV parsing happens in the browser, and sessionStorage handles page-to-page data handoff without any backend. The data flow is linear and deterministic — CSV in the browser, parsed data serialized to sessionStorage, dashboard reads it, user triggers a single API call to Claude, structured JSON comes back, cards render. No database, no auth, no streaming. This keeps the build manageable for a demo-critical timeline.

The primary risks are not architectural — they are implementation-level traps that look fine in local dev and fail in production. The three highest-probability failures are: (1) Recharts crashing on the server because a component file is missing `'use client'`, which passes `next dev` but breaks `next build`; (2) LinkedIn's CSV BOM character corrupting the first column header so all date and engagement columns silently map to `undefined`; and (3) Claude returning markdown-wrapped JSON that `JSON.parse()` rejects, making AI analysis appear broken even though the API call succeeded. All three are well-understood and can be mitigated with specific, low-effort safeguards built in during the relevant phase.

## Key Findings

### Recommended Stack

The stack is stable and all versions are verified against the npm registry as of 2026-06-01. Next.js 15.3.9 (not 16.x, which is still in beta for `create-next-app`) with React 19.2.7 and TypeScript 6 in strict mode is the foundation. Tailwind CSS 4.3.0 replaces `tailwind.config.js` entirely — the color system must be declared via `@theme` directives in `globals.css`. This is a breaking change from v3 that will surprise anyone coming from older projects.

For features: PapaParse 5.5.3 handles CSV parsing client-side (a privacy feature — the file never leaves the browser), Recharts 3.8.1 handles all charting (verified React 19 compatible), the Anthropic SDK 0.100.1 handles Claude calls server-side only, and react-dropzone 15 handles drag-and-drop. Supporting utilities are clsx + tailwind-merge (for conditional class composition), date-fns 4 (tree-shakeable date formatting), and lucide-react 1.17 for icons.

**Core technologies:**
- Next.js 15.3.9: App Router framework, API route hosting — stable line; v16 still has create-next-app beta flag
- React 19.2.7: Required by Next 15+; concurrent features available
- TypeScript 6.0.3 (strict): Type safety; types in `types/` shared between server and client with zero runtime cost
- Tailwind CSS 4.3.0: Styling via CSS `@theme` directives — v3 config syntax is entirely incompatible
- PapaParse 5.5.3: Client-side CSV parsing; `stripBOM` and `dynamicTyping` options critical
- Recharts 3.8.1: React-native charts; every importing file must be `'use client'`
- @anthropic-ai/sdk 0.100.1: Server-side only; imported exclusively by `app/api/analyze/route.ts`
- react-dropzone 15.0.0: Headless drag-and-drop; requires `'use client'`

### Expected Features

The feature set is fully defined. The MVP covers 13 features — all are P1 and the demo fails without any one of them. The AI sections (Performance Analysis + Recommendations) are the core product, not a nice-to-have. Dual-format CSV detection is non-negotiable because roughly half of LinkedIn users export from the wrong flow and get a stripped-down CSV without full post content.

**Must have (table stakes):**
- Drag-and-drop CSV upload with parse confirmation — users expect this; the confirmation banner is the trust-building gate
- Hero stats bar (4 cards: impressions, engagement rate, best post, post count) — the "did it work?" moment
- Impressions over time line chart with top-3 markers — the visual anchor of the dashboard
- Engagement breakdown grouped bar chart (top 10 posts) — shows action vs. views
- Top posts table (expandable rows, sorted by impressions AND by engagement rate) — cross-reference layer
- Posting cadence analysis (chart + plain English summary) — expected in any content analytics tool
- Error states for bad format, too few posts, and API failure — edge cases that break demos
- Mobile responsive layout — non-negotiable in 2026

**Should have (competitive differentiators):**
- AI theme identification with supporting data citations ("your AI posts averaged 3x impressions") — the core "aha" moment
- Hidden wins detection (high engagement rate, low impressions posts) — genuine insight LinkedIn never surfaces
- One specific "stop doing" recommendation — singular, data-backed, no hedging; most quotable demo moment
- Specific post hooks (the actual first line, not a description of what the hook should say)
- Animated AI loading sequence with labeled steps — transforms wait time into a demo beat
- Dual-format CSV detection (Creator Analytics vs Standard export)

**Defer (v2+):**
- Period comparison (two CSVs, quarter-over-quarter)
- Persistent storage / saved history (requires DB, auth, user management)
- LinkedIn OAuth / API integration (weeks of approval process, rate limits)
- Export to PDF / formatted report
- Multi-platform support (Instagram, TikTok CSV exports)

### Architecture Approach

The architecture is a strict two-page App Router application with a one-directional data flow and a single server integration point. Page files (`app/page.tsx`, `app/dashboard/page.tsx`) are thin server component shells. Each mounts a single `'use client'` orchestrator component that owns all state. Chart components are stateless and receive data as props. Pure TypeScript in `lib/` (`csvParser.ts`, `dataTransforms.ts`) runs in the browser and is testable in isolation. The Anthropic SDK is isolated to `lib/anthropic.ts`, imported only by the API route. sessionStorage is the sole handoff mechanism between the upload page and the dashboard.

**Major components:**
1. `UploadZone.tsx` (`'use client'`) — file input, drag-drop via react-dropzone, PapaParse, sessionStorage write, router.push to dashboard
2. `DashboardShell.tsx` (`'use client'`) — reads sessionStorage on mount, calls `dataTransforms.ts`, owns all chart and AI state, orchestrates all child components via props
3. `app/api/analyze/route.ts` (Server Route Handler) — receives POST with posts + summary stats, calls Anthropic SDK, returns structured JSON; `export const maxDuration = 60` is required
4. `lib/csvParser.ts` (pure TS) — PapaParse wrapper, BOM stripping, column alias mapper for both LinkedIn CSV formats, format detection
5. `lib/dataTransforms.ts` (pure TS) — all calculations: totals, averages, top posts by impressions and engagement rate, cadence metrics, chart-ready data structures

### Critical Pitfalls

1. **Recharts SSR crash (`window is not defined`)** — every file importing any Recharts component must have `'use client'` as its first line; add `dynamic(..., { ssr: false })` as the safer pattern for chart imports in page files; verify with `next build`, not just `next dev`

2. **LinkedIn CSV BOM corrupts first column header** — strip BOM before PapaParse with `text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text`; normalize all column header keys to trimmed lowercase in the alias mapper; catches ~100% of "date column undefined" bugs

3. **Claude returns markdown-wrapped JSON** — build an `extractJSON()` function in the route handler that strips code fences and extracts the first `{...}` match before calling `JSON.parse()`; add this before any other parsing logic in Phase 5

4. **Vercel serverless timeout kills Claude call** — set `export const maxDuration = 60` in the route handler; trim payload to top 50 posts + summary stats (not the full dataset); test on the deployed URL before the demo, not just localhost

5. **Engagement rate is a decimal, not a percent** — LinkedIn exports `0.023` not `2.3%`; normalize in `dataTransforms.ts` with `value < 1 ? value * 100 : value`; catches the "0.02%" display bug before it surfaces in the demo

## Implications for Roadmap

Based on the strict dependency chain in ARCHITECTURE.md and the pitfall-to-phase mapping in PITFALLS.md, six phases are the correct structure. Each phase produces a verifiable checkpoint before the next phase can be validated with real data.

### Phase 1: Foundation — CSV Upload and Parsing

**Rationale:** Nothing else can be built until there is validated `LinkedInPost[]` data. The column alias mapping, BOM stripping, and dual-format detection must be correct before any calculation or display code is written on top of it. Catching data quality issues here costs 30 minutes; catching them in Phase 4 costs hours of backtracking.

**Delivers:** Working upload page with drag-and-drop, PapaParse pipeline producing typed `LinkedInPost[]`, dual-format detection, parse confirmation banner showing post count and date range, content-column quality warning for Standard (non-Creator) exports, and all three error states (bad format, too few posts, empty columns).

**Addresses:** CSV upload, parse confirmation, dual-format detection, error states for bad format/too few posts

**Avoids:** BOM corruption (Phase 1 is the only correct place to fix this), content-column empty warning, `any` type for PapaParse row output

### Phase 2: Data Foundation — Hero Stats and Transforms

**Rationale:** `dataTransforms.ts` must exist and be verified before any chart component is built. The hero stats bar is the fastest visual confirmation that transforms are producing correct numbers. Engagement rate normalization belongs here because charts and AI analysis both depend on normalized values.

**Delivers:** Complete `dataTransforms.ts` with all calculation functions, sessionStorage write in UploadZone with try/catch QuotaExceeded handling, sessionStorage read in DashboardShell with null-guard redirect, hero stats bar (4 cards with correct formatted values), and all derived data structures ready for chart components.

**Addresses:** Hero stats bar, sessionStorage handoff, all `dataTransforms.ts` outputs

**Avoids:** sessionStorage QuotaExceeded crash, engagement rate decimal vs percent display bug, re-calculating transforms on every render (use `useMemo`)

### Phase 3: Charts — Visualization Layer

**Rationale:** Charts consume the data structures produced in Phase 2. Recharts' SSR constraint makes it essential to establish the `'use client'` pattern on the first chart component and carry it forward — a pattern error that slips through on chart 1 will repeat on every subsequent chart.

**Delivers:** ImpressionsChart (line chart with top-3 marker dots), EngagementBreakdown (grouped bar chart, top 10 posts with hover tooltips), CadenceAnalysis (frequency bar chart + plain English summary), TopPostsTable (ranked by impressions and engagement rate, expandable rows).

**Addresses:** All chart-based table stakes features, mobile responsive layout for charts

**Avoids:** Recharts SSR crash (`'use client'` on every chart file), Recharts tooltip mobile overflow (`allowEscapeViewBox`), slow renders with 90+ data points (aggregate to weekly when `posts.length > 30`)

**Research flag:** Standard patterns; `'use client'` + Recharts is thoroughly documented. No additional phase research needed.

### Phase 4: Dashboard Shell Integration

**Rationale:** With individual chart components verified, DashboardShell needs to orchestrate them end-to-end: read sessionStorage, compute all transforms, pass data down as props, manage the `AnalysisState` machine (`idle | loading | complete | error`), and render the animated loading sequence.

**Delivers:** Fully integrated dashboard from upload through charts, DashboardShell managing state, DashboardSkeleton for loading, "Analyze My Content" button wired to state machine, AIStreamLoader component.

**Addresses:** Mobile responsive full-page layout, empty-state redirect when sessionStorage is null

**Avoids:** Anti-pattern of putting all logic in `page.tsx`, prop drilling beyond 2 levels

### Phase 5: AI Analysis Layer

**Rationale:** The AI layer is last because it depends on all upstream phases: parsed data must be available, summary stats must be correct, DashboardShell must own the state machine. Building the API route before the data pipeline is verified means debugging two systems simultaneously. This phase also contains the highest-stakes pitfalls — Claude JSON parsing and Vercel timeout — both requiring deliberate, specific implementations.

**Delivers:** `app/api/analyze/route.ts` with `maxDuration = 60`, `extractJSON()` wrapper, prompt with anti-hedging instructions and full post content in context, payload trimming to top 50 posts, AIAnalysis cards (themes, engagement patterns, flat content, hidden wins), AIRecommendations cards (3 post hooks as actual first lines, optimal schedule, one thing to stop, format tip), Anthropic SDK isolated to server only.

**Addresses:** AI Performance Analysis, AI Recommendations, animated loading sequence (connected to real API call), Claude API failure error state

**Avoids:** Claude markdown-wrapped JSON (extractJSON layer), Vercel timeout (maxDuration + payload trim), API key exposure in client bundle (server-only import)

**Research flag:** Prompt engineering quality is the highest uncertainty in this phase. The prompt must include full post content (not just metrics), schema-enforced output fields, explicit anti-hedging rules, and specific named-data requirements. A bad prompt produces generic output that undermines the entire product. Budget dedicated iteration for prompt refinement — test with a real LinkedIn CSV before calling Phase 5 complete.

### Phase 6: Polish and Demo Preparation

**Rationale:** Final hardening for the demo scenario. Features here are not functional blockers but are the difference between "it works" and "it's impressive."

**Delivers:** Copy-to-clipboard for AI recommendations, Recharts tooltip mobile overflow fix, `next build` verification, full end-to-end demo flow test on deployed Vercel URL, all "looks done but isn't" checklist items verified.

**Addresses:** Copy-to-clipboard (P2 feature), mobile chart tooltips, deployment verification

### Phase Ordering Rationale

- Types (`analytics.ts`, `analysis.ts`) are implicit prerequisites and should be defined at the start of Phase 1 — everything downstream depends on shared TypeScript interfaces
- Phases 1 and 2 must be sequential: no chart or AI component can produce correct output until `LinkedInPost[]` and `SummaryStats` are verified with a real LinkedIn CSV
- Phase 3 chart components can be built partially in parallel once Phase 2's `dataTransforms.ts` outputs are stable
- Phase 5 (AI) cannot be meaningfully tested until DashboardShell (Phase 4) is wired up — the API route can be scaffolded in Phase 4, but the full integration test requires Phase 4 complete
- Phase 6 runs after the demo flow is end-to-end functional; polish on a broken pipeline wastes time

### Research Flags

Phases needing deeper research during planning:
- **Phase 5 (AI Analysis):** Prompt engineering quality is the single biggest uncertainty in the project. The prompt template in the spec is a strong starting point, but it should be validated against a real LinkedIn CSV before locking in the schema. The `oneThingToStop` field is the hardest to get right — model defaults to hedged language without explicit, tested prompt constraints.

Phases with standard patterns (no additional research needed):
- **Phase 1 (CSV Parsing):** PapaParse usage is thoroughly documented; the pitfalls (BOM, dynamicTyping for dates) are known and the fixes are already specified.
- **Phase 2 (Data Transforms):** Pure TypeScript calculations; no external dependencies beyond date-fns.
- **Phase 3 (Charts):** Recharts + `'use client'` is a well-established Next.js pattern with extensive community documentation.
- **Phase 4 (Shell Integration):** sessionStorage + useEffect pattern and the DashboardShell state machine are standard React patterns.
- **Phase 6 (Polish):** Clipboard API and mobile CSS are standard web platform features.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified against npm registry on 2026-06-01; peer dependency compatibility confirmed |
| Features | MEDIUM | Spec is the primary source (HIGH confidence); LinkedIn CSV export format column names are MEDIUM — real CSV test in Phase 1 is the authoritative verification |
| Architecture | HIGH | Next.js App Router server/client boundary, sessionStorage pattern, and Route Handler patterns are well-established and heavily documented |
| Pitfalls | MEDIUM-HIGH | Recharts SSR crash and BOM corruption are HIGH confidence (widely documented issues); Claude JSON parsing behavior is HIGH for known failure modes; Vercel timeout limits and LinkedIn column name variants are MEDIUM |

**Overall confidence:** HIGH for implementation approach; MEDIUM for AI output quality (prompt engineering is empirical)

### Gaps to Address

- **Real LinkedIn CSV validation:** The column alias mapper must be tested against an actual LinkedIn export in Phase 1. The spec captures the main aliases but LinkedIn has changed export formats before. Verification: `Object.keys(parsedRows[0])[0] === 'Date'` with a real file.

- **Prompt engineering quality:** The AI analysis output quality cannot be assessed until a real Claude call is made with real post data. The schema and anti-hedging instructions need empirical validation — the `oneThingToStop` and specific `hook` fields are the quality litmus tests. Budget time in Phase 5 for prompt iteration, not just wiring.

- **Vercel tier timeout limits:** If the project deploys to Vercel Hobby (free tier), `maxDuration = 60` may not be honored (Hobby cap is 10 seconds). Verify against the actual deployment plan before Phase 5. Fallback: trim payload to top 20-30 posts, reducing latency to under 10 seconds in most cases.

- **LinkedIn Standard vs Creator export content completeness:** If the user only has a Standard export, the AI analysis degrades because post content columns are empty. The Phase 1 warning in `ParseConfirmation.tsx` is the only available mitigation without LinkedIn API access.

## Sources

### Primary (HIGH confidence)
- npm registry (`npm view [package] dist-tags`) — all versions verified 2026-06-01
- Project spec: `linkedin-analytics-dashboard-spec.md` — feature definitions, AI schema, color system, phase structure
- Project definition: `.planning/PROJECT.md` — scope and goals

### Secondary (MEDIUM confidence)
- Next.js App Router documentation — `'use client'` directive, Route Handlers, `maxDuration` config
- Recharts GitHub issues and README — SSR compatibility, `'use client'` requirement
- Anthropic Claude API documentation — output format reliability, JSON wrapping behavior
- PapaParse v5 documentation — BOM handling, `dynamicTyping` behavior
- Analytics dashboard UX conventions — Google Analytics, Mixpanel, Linear patterns

### Tertiary (LOW confidence)
- Competitor feature sets (Shield, Taplio, AuthoredUp) — training knowledge as of August 2025; product features change; treat as directional
- LinkedIn CSV export column name variants — training knowledge; real CSV testing in Phase 1 is authoritative

---
*Research completed: 2026-06-01*
*Ready for roadmap: yes*
