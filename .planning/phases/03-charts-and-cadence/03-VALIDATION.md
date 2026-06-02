---
phase: 3
slug: charts-and-cadence
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.8 with jsdom environment |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — exists (Phase 1) |
| **Quick run command** | `npm run test:run -- __tests__/dataTransforms.test.ts` |
| **Full suite command** | `npm run test:run` |
| **Build verify command** | `npm run build` (TECH-04 gate — catches missing `'use client'`) |
| **Estimated runtime** | ~4 seconds (pure TS unit tests) + ~15 seconds build |

---

## Sampling Rate

- **After every task commit:** Run `npm run test:run -- __tests__/dataTransforms.test.ts`
- **After first chart component:** Run `npm run build` to catch missing `'use client'`
- **After every plan wave:** Run `npm run test:run` (full suite)
- **Before `/gsd:verify-work`:** Full suite green + `npm run build` exits 0 + manual smoke
- **Max feedback latency:** ~5 seconds (unit), ~15 seconds (build)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 3-01-01 | 01 | 0 | DASH-02,03,04,05,09,10 | unit RED | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 append | ⬜ pending |
| 3-01-02 | 01 | 1 | DASH-02,04 | unit GREEN | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 | ⬜ pending |
| 3-01-03 | 01 | 1 | DASH-03,05,09,10 | unit GREEN | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 | ⬜ pending |
| 3-02-01 | 02 | 2 | TECH-04,DASH-02,03 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 3-02-02 | 02 | 2 | TECH-04,DASH-05 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 3-02-03 | 02 | 2 | DASH-09,10 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 3-02-04 | 02 | 3 | DASH-02,03,04,05,09,10 | manual + checkpoint | Upload CSV, view dashboard in browser | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `linkedin-analytics-dashboard/types/analytics.ts` — append `ChartDataPoint` and `CadenceStats` interfaces (file exists; add to end)
- [ ] `linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts` — append new `describe` blocks for `prepareChartData`, `bucketByWeek`, `getTop10ByImpressions`, `computeCadenceStats` (file exists; do NOT replace existing tests)

*Existing test infrastructure (vitest.config.mts, jsdom env, package.json scripts) fully covers Phase 3 needs — no new packages.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Line chart renders with impressions trend | DASH-02 | Requires browser + Recharts rendering | Upload CSV → /dashboard → confirm line chart visible with labeled axes |
| Hover tooltip shows date, impressions, truncated content | DASH-02 | Requires mouse interaction in browser | Hover over a data point on the line chart, confirm tooltip shows date + impressions + content |
| Top 3 posts marked with distinct dots | DASH-03 | SVG rendering requires browser | Confirm 3 amber dots appear on the line chart's highest peaks |
| Grouped bar chart renders 4 bars per post | DASH-05 | Requires browser + Recharts rendering | Upload CSV → confirm 4 colored bars (Likes/Comments/Shares/Clicks) side-by-side for each post |
| Cadence section renders stat cards | DASH-09 | Requires browser DOM | Confirm cadence section shows postsPerWeek, bestDay, avgDaysBetweenPosts, consistencyScore |
| Summary sentence renders on dashboard | DASH-10 | Requires browser DOM | Confirm plain-English summary sentence is visible below cadence stats |
| No `window is not defined` on build | TECH-04 | `npm run build` is the gate | Run `npm run build` — must exit 0 with no SSR errors |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s (unit) / 15s (build)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
