---
phase: 4
slug: top-posts-table
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.8 with jsdom environment |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — exists (Phase 1) |
| **Quick run command** | `npm run test:run -- __tests__/dataTransforms.test.ts` |
| **Full suite command** | `npm run test:run` |
| **Build verify command** | `npm run build` |
| **Estimated runtime** | ~4 seconds (unit) + ~15 seconds (build) |

---

## Sampling Rate

- **After every task commit:** Run `npm run test:run -- __tests__/dataTransforms.test.ts`
- **After component build:** Run `npm run build`
- **After every plan wave:** Run `npm run test:run` (full suite)
- **Before `/gsd:verify-work`:** Full suite green + `npm run build` exits 0 + manual browser smoke
- **Max feedback latency:** ~4 seconds (unit), ~15 seconds (build)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 4-01-01 | 01 | 0 | DASH-06, DASH-07 | unit RED | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 append | ⬜ pending |
| 4-01-02 | 01 | 1 | DASH-06, DASH-07 | unit GREEN | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 | ⬜ pending |
| 4-02-01 | 02 | 2 | DASH-06, DASH-07, DASH-08 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 4-02-02 | 02 | 2 | DASH-06, DASH-07, DASH-08 | manual + checkpoint | Upload CSV, verify tables in browser | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts` — append new `describe('getTop5ByEngagementRate', ...)` block with 6 test cases (file exists; append only — do NOT replace existing tests)

*No new types, no new files, no framework changes needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Two ranked lists render side by side | DASH-06 | Requires browser DOM layout | Upload CSV → /dashboard → confirm two columns visible: "Top by Impressions" and "Top by Engagement" |
| Each row shows rank, date, truncated content, impressions, engagement %, badges | DASH-07 | Requires visual inspection | Confirm row format: #1 rank badge, date, 60-char truncated content, impressions number, engagement % value |
| Clicking a row expands full content | DASH-08 | Requires click interaction | Click any post row, confirm full post content appears below; click again to collapse |
| Expand/collapse toggle works for both lists | DASH-08 | Requires browser interaction | Expand a row in list 1, confirm it collapses when same row clicked again |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s (unit) / 15s (build)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
