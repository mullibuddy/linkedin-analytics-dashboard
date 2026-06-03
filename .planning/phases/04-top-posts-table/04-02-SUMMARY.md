---
phase: 04-top-posts-table
plan: "02"
subsystem: top-posts-ui
tags: [component, expand-collapse, ranked-list, dashboard-wiring]
dependency_graph:
  requires: [getTop5ByEngagementRate, getTop10ByImpressions, normalizeEngagementRate, LinkedInPost, cn]
  provides: [TopPostsTable component, top5ByImpressions useMemo, top5ByEngagement useMemo]
  affects: [dashboard/page.tsx render, Phase 5 AI Insights (reads same posts)]
tech_stack:
  added: []
  patterns: [shared expandedId toggle, MetricBadge sub-component, useMemo slicing, conditional JSX section]
key_files:
  created:
    - linkedin-analytics-dashboard/components/TopPostsTable.tsx
  modified:
    - linkedin-analytics-dashboard/app/dashboard/page.tsx
decisions:
  - "expandedId is shared across both lists — if a post appears in both columns it expands in both simultaneously (intentional: informative, not a bug)"
  - "top5ByImpressions derived from top10.slice(0,5) via useMemo — consistent sort order with existing top10 memo"
  - "content truncation at 60 chars with '...' suffix — 'No content available' fallback for empty content field"
metrics:
  duration: "~5 min"
  completed: "2026-06-02T00:00:00Z"
  tasks_completed: 3
  files_modified: 2
---

# Phase 4 Plan 02: TopPostsTable Component Summary

**One-liner:** TopPostsTable renders two ranked lists (impressions + engagement rate) with shared expand/collapse state, MetricBadge sub-components, and content truncation — wired into dashboard via two new useMemos.

## What Was Built

Created `components/TopPostsTable.tsx` with a two-column grid layout showing top 5 posts by impressions (left) and top 5 by engagement rate (right). Each PostRow displays rank badge, formatted date, truncated content (60 chars + "..."), impressions with comma formatting, engagement percentage, and metric badges for likes/comments/shares/clicks. Clicking a row toggles expanded state to reveal full post content; clicking again collapses it. A shared `expandedId` string drives both columns so a post appearing in both lists expands in both simultaneously.

Updated `app/dashboard/page.tsx` with: `getTop5ByEngagementRate` added to the dataTransforms import, `TopPostsTable` component import, two new useMemos (`top5ByImpressions` and `top5ByEngagement`), and a conditional "Top Posts" section rendered after the Cadence section.

## Tasks Completed

| Task | Description | Commit | Status |
|------|-------------|--------|--------|
| 1 | Build TopPostsTable component | 57b0e3c | Done |
| 2 | Wire TopPostsTable into dashboard/page.tsx | 42bef2f | Done |
| 3 | checkpoint:human-verify (DASH-06, DASH-07, DASH-08) | — | Human Approved |

## Decisions Made

1. **Shared expandedId across both lists** — A single `useState<string | null>` drives expand/collapse for both the impressions and engagement columns. If the same post date appears in both lists, it expands in both. This is intentional and informative — users see the post's full content regardless of which column they click.

2. **top5ByImpressions from top10.slice(0,5)** — Slices the existing `top10` memo rather than re-sorting. Consistent with the pattern established in Phase 3 (top3 from top10).

3. **Content truncation at 60 chars** — Matches the plan spec. Empty content string shows "No content available" in the collapsed row, and "No content available for this post." in the expanded panel.

## Verification

Full test suite: **41 tests passed, 0 failed** across both test files.
Production build: exits 0, all 6 static pages generated.

```
Test Files  2 passed (2)
     Tests  41 passed (41)
```

Build output:
```
Route (app)                                 Size  First Load JS
└ ○ /dashboard                            126 kB         236 kB
✓ Generating static pages (6/6)
```

## Human Verification

Verified by user on 2026-06-02:
- DASH-06: Two side-by-side columns confirmed — "TOP 5 BY IMPRESSIONS" left, "TOP 5 BY ENGAGEMENT RATE" right
- DASH-07: Each row shows rank badge (#1-#5), date, truncated content, impressions, engagement %, and metric badges (likes/comments/shares/clicks)
- DASH-08: Expand/collapse on click confirmed working

All three requirements passed. Checkpoint approved.

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check

- [x] `components/TopPostsTable.tsx` exists with `'use client'` on line 1
- [x] Exports default `TopPostsTable` accepting `byImpressions` and `byEngagement` props
- [x] `dashboard/page.tsx` imports `getTop5ByEngagementRate` and `TopPostsTable`
- [x] `top5ByImpressions` and `top5ByEngagement` useMemos present
- [x] TopPostsTable rendered conditionally in "Top Posts" section
- [x] All 41 tests green (no regressions)
- [x] Build exits 0
- [x] Task 1 commit: 57b0e3c
- [x] Task 2 commit: 42bef2f

## Self-Check: PASSED
