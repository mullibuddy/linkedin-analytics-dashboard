---
phase: 03-charts-and-cadence
plan: "01"
subsystem: data-transforms
tags: [tdd, data-transforms, charts, cadence, date-fns]
dependency_graph:
  requires: [02-02]
  provides: [ChartDataPoint, CadenceStats, prepareChartData, bucketByWeek, getTop10ByImpressions, computeCadenceStats]
  affects: [03-02, 03-03]
tech_stack:
  added: [date-fns parseISO, startOfWeek, differenceInDays, getDay, format]
  patterns: [TDD RED-GREEN, monday-anchored weekly bucketing, CV-based consistency scoring]
key_files:
  created: []
  modified:
    - linkedin-analytics-dashboard/types/analytics.ts
    - linkedin-analytics-dashboard/lib/dataTransforms.ts
    - linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts
decisions:
  - "bucketByWeek uses weekStartsOn: 1 (Monday-anchored) matching LinkedIn's publishing week convention"
  - "prepareChartData threshold is > 30 posts for weekly aggregation — avoids busy daily charts"
  - "consistencyScore derived from coefficient of variation (stdDev/mean of gaps) scaled 0-100"
  - "buildCadenceSummary is a non-exported helper — summary text generation kept internal"
  - "WeeklyBucket interface is internal-only (not exported) — encapsulates bucketing state"
metrics:
  duration: "6 min"
  completed: "2026-06-02T23:59:38Z"
  tasks_completed: 2
  files_modified: 3
  tests_added: 17
  tests_total: 35
---

# Phase 3 Plan 01: Data Transforms for Charts and Cadence Summary

**One-liner:** TDD-proven transform layer for weekly-bucketed chart data and cadence analysis using date-fns Monday-anchored weeks and CV-based consistency scoring.

## What Was Built

Four new exported functions added to `lib/dataTransforms.ts`, backed by new type contracts in `types/analytics.ts`:

- **`prepareChartData`** — Produces sorted `ChartDataPoint[]`; delegates to `bucketByWeek` for > 30 posts, otherwise maps each post to a daily data point using `format(parseISO(...), 'MMM d')`.
- **`bucketByWeek`** — Groups sorted posts into Monday-anchored weekly buckets using `startOfWeek(..., { weekStartsOn: 1 })`, summing impressions per bucket. Returns fewer points than input.
- **`getTop10ByImpressions`** — Non-mutating sort + slice returning up to 10 posts by impressions descending.
- **`computeCadenceStats`** — Full cadence analysis: `postsPerWeek` (span-based), `bestDay` (by average impressions per day-of-week), `avgDaysBetweenPosts` (mean of consecutive gaps), `consistencyScore` (0-100, CV-derived), and `summary` (plain-English via `buildCadenceSummary` helper).

## TDD Cycle

**RED commit:** `e3bcfa7` — 17 new failing tests added (10 existing pass), `ChartDataPoint` + `CadenceStats` types appended.

**GREEN commit:** `4ccdcbb` — All 27 dataTransforms tests pass; 35 total tests pass across full suite, 0 regressions.

## Test Coverage

| Describe | Tests | Status |
|---|---|---|
| normalizeEngagementRate | 5 | GREEN (pre-existing) |
| computeSummaryStats | 5 | GREEN (pre-existing) |
| prepareChartData | 4 | GREEN |
| bucketByWeek | 3 | GREEN |
| getTop10ByImpressions | 4 | GREEN |
| computeCadenceStats | 6 | GREEN |
| **Total** | **27** | **35 passing (2 files)** |

## Decisions Made

| Decision | Rationale |
|---|---|
| Monday-anchored weeks (`weekStartsOn: 1`) | LinkedIn's publishing week conventionally starts Monday |
| > 30 post threshold for weekly bucketing | Prevents overcrowded daily charts |
| CV-based consistency score | Standard deviation / mean captures posting regularity without fixed expectations |
| `buildCadenceSummary` non-exported | Summary text is an implementation detail; callers receive the `CadenceStats` object |
| `WeeklyBucket` not exported | Internal accumulator type only used within `bucketByWeek` |

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check

- [x] `types/analytics.ts` exports `ChartDataPoint` and `CadenceStats`
- [x] `lib/dataTransforms.ts` exports all 4 functions
- [x] `__tests__/dataTransforms.test.ts` has 4 new describe blocks
- [x] All 35 tests pass (`npm run test:run` exits 0)
- [x] RED commit `e3bcfa7` exists
- [x] GREEN commit `4ccdcbb` exists

## Self-Check: PASSED
