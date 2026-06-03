# Roadmap: LinkedIn Analytics Dashboard

## Overview

Six phases that build the data pipeline from the ground up, each layer verifiable before the next depends on it. Phase 1 produces clean typed post data. Phase 2 proves the numbers are right with visible hero stats. Phase 3 renders charts on those proven transforms. Phase 4 completes the dashboard with the top posts table. Phase 5 wires in the Claude AI layer — the core product moment. Phase 6 hardens everything for demo day.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: CSV Upload and Parsing** - Upload page with drag-and-drop, BOM stripping, dual-format detection, and parse confirmation (completed 2026-06-02)
- [x] **Phase 2: Hero Stats and Data Transforms** - dataTransforms.ts verified with correct numbers visible in hero stats bar (completed 2026-06-02)
- [x] **Phase 3: Charts and Cadence** - Line chart, grouped bar chart, and cadence analysis rendered from proven data (completed 2026-06-03)
- [x] **Phase 4: Top Posts Table** - Ranked tables (impressions + engagement rate) with expandable rows (completed 2026-06-02)
- [x] **Phase 5: AI Analysis Layer** - Claude API route with extractJSON, animated loading, performance cards, and recommendation cards (completed 2026-06-03)
- [x] **Phase 6: Polish and Demo Prep** - Mobile responsive layout, Vercel deployment, GitHub repo published (completed 2026-06-03)

## Phase Details

### Phase 1: CSV Upload and Parsing
**Goal**: Users can upload a LinkedIn analytics CSV and see a confirmed summary of what was parsed
**Depends on**: Nothing (first phase)
**Requirements**: INGST-01, INGST-02, INGST-03, INGST-04, INGST-05, INGST-06
**Success Criteria** (what must be TRUE):
  1. User can drag a LinkedIn CSV onto the upload zone or click to browse, and the file is accepted
  2. App correctly identifies Creator Analytics vs Standard Post Analytics format without user input
  3. A parse confirmation banner shows post count, date range, and which key columns were detected
  4. Uploading an unrecognized CSV format shows a clear error with instructions to try the other export method
  5. Uploading a CSV with fewer than 5 posts shows a clear error preventing dashboard navigation
**Plans**: 5 plans

Plans:
- [x] 01-01-PLAN.md — Scaffold Next.js app, install all dependencies, configure Tailwind v4 globals.css
- [x] 01-02-PLAN.md — Types + Vitest config + failing test suite (RED state)
- [x] 01-03-PLAN.md — Implement lib/csvParser.ts (make 8 unit tests GREEN)
- [x] 01-04-PLAN.md — Build UploadZone + ParseConfirmation components + lib/utils.ts
- [x] 01-05-PLAN.md — Wire upload page, create dashboard stub, human verification checkpoint

### Phase 2: Hero Stats and Data Transforms
**Goal**: The dashboard displays correct summary statistics drawn from clean, normalized transforms
**Depends on**: Phase 1
**Requirements**: DASH-01, TECH-01, TECH-02, TECH-03
**Success Criteria** (what must be TRUE):
  1. Hero stats bar shows total impressions, average engagement rate (formatted as a percentage, not a decimal), best performing post title, and post count
  2. Navigating directly to the dashboard URL without uploading a CSV redirects back to the upload page
  3. Engagement rate values from LinkedIn's CSV (e.g., 0.023) display as percentages (e.g., 2.3%) in all stats
**Plans**: 2 plans

Plans:
- [x] 02-01-PLAN.md — TDD: write failing dataTransforms tests (RED), implement normalizeEngagementRate + computeSummaryStats (GREEN)
- [x] 02-02-PLAN.md — Build HeroStats component + wire dashboard page with useMemo + human verification

### Phase 3: Charts and Cadence
**Goal**: Users can visually explore their impressions trend, engagement breakdown per post, and posting cadence
**Depends on**: Phase 2
**Requirements**: DASH-02, DASH-03, DASH-04, DASH-05, DASH-09, DASH-10, TECH-04
**Success Criteria** (what must be TRUE):
  1. Impressions over time line chart renders with hover tooltips showing date, impressions, and truncated post content
  2. The top 3 posts by impressions are marked with distinct dots on the impressions chart
  3. When there are more than 30 posts, the chart aggregates data to weekly buckets automatically
  4. Grouped bar chart shows likes, comments, shares, and clicks for the top 10 posts by impressions
  5. Cadence section shows posts per week, best performing day, average days between posts, consistency score, and a plain-English summary sentence
**Plans**: 2 plans

Plans:
- [x] 03-01-PLAN.md — TDD: append ChartDataPoint + CadenceStats types (RED), implement 4 new transform functions (GREEN)
- [x] 03-02-PLAN.md — Build ImpressionsChart + EngagementChart + CadenceSection components, wire dashboard, human verification

### Phase 4: Top Posts Table
**Goal**: Users can see their top posts ranked two ways and read the full content of any post
**Depends on**: Phase 3
**Requirements**: DASH-06, DASH-07, DASH-08
**Success Criteria** (what must be TRUE):
  1. Dashboard shows two ranked lists side by side: top 5 posts by impressions and top 5 by engagement rate
  2. Each post row displays rank, date, truncated content (60 chars), impressions, engagement rate, and metric badges
  3. Clicking any post row expands it to reveal the full post content
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md — TDD: append failing tests for getTop5ByEngagementRate (RED), implement function (GREEN)
- [x] 04-02-PLAN.md — Build TopPostsTable component + wire dashboard with useMemos, human verification

### Phase 5: AI Analysis Layer
**Goal**: Users can trigger a Claude analysis that returns specific, data-backed insights and three concrete post ideas
**Depends on**: Phase 4
**Requirements**: AI-01, AI-02, AI-03, AI-04, AI-05, AI-06, AI-07, AI-08
**Success Criteria** (what must be TRUE):
  1. "Analyze My Content" button appears after a successful CSV parse and does not trigger automatically
  2. Clicking Analyze plays an animated loading sequence while the Claude call is in-flight, then renders all cards at once when complete
  3. Performance analysis cards show top 3 themes with data citations, engagement patterns, content that fell flat, and hidden wins
  4. Recommendation cards show 3 next post ideas with actual hook text, optimal posting schedule, one specific thing to stop, and a format tip
  5. If the Claude API call fails, dashboard data remains fully visible and a retry button appears in the AI section only
**Plans**: 3 plans

Plans:
- [x] 05-01-PLAN.md — TDD: extractJSON unit tests (RED then GREEN) — AI-03
- [ ] 05-02-PLAN.md — API route: app/api/analyze/route.ts with maxDuration, buildPrompt, extractJSON — AI-02, AI-03, AI-04
- [ ] 05-03-PLAN.md — UI components (AnalyzeButton, AILoadingSequence, AIPerformanceCards, AIRecommendationCards) + dashboard wiring + human verification — AI-01, AI-05, AI-06, AI-07, AI-08

### Phase 6: Polish and Demo Prep
**Goal**: The dashboard looks polished on mobile and the end-to-end demo flow works without surprises on the deployed URL
**Depends on**: Phase 5
**Requirements**: TECH-05
**Success Criteria** (what must be TRUE):
  1. On a mobile viewport, charts render full width and the top posts table collapses to a card layout
  2. The complete demo flow (upload CSV, confirm parse, view dashboard, click Analyze, watch loading, see results) completes without errors on the Vercel deployment
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. CSV Upload and Parsing | 5/5 | Complete    | 2026-06-02 |
| 2. Hero Stats and Data Transforms | 2/2 | Complete    | 2026-06-02 |
| 3. Charts and Cadence | 2/2 | Complete    | 2026-06-03 |
| 4. Top Posts Table | 2/2 | Complete    | 2026-06-03 |
| 5. AI Analysis Layer | 3/3 | Complete    | 2026-06-03 |
| 6. Polish and Demo Prep | 2/2 | Complete    | 2026-06-03 |
