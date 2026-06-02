---
phase: 1
slug: csv-upload-and-parsing
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-01
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (latest) with @vitejs/plugin-react + jsdom |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — does not exist yet (Wave 0 creates it) |
| **Quick run command** | `npm run test:run -- __tests__/csvParser.test.ts` |
| **Full suite command** | `npm run test:run` |
| **Estimated runtime** | ~3 seconds (pure TS function tests, no DOM rendering) |

---

## Sampling Rate

- **After every task commit:** Run `npm run test:run -- __tests__/csvParser.test.ts`
- **After every plan wave:** Run `npm run test:run` (full suite)
- **Before `/gsd:verify-work`:** Full suite green + manual smoke with real LinkedIn CSV
- **Max feedback latency:** ~5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 0 | INGST-01–06 | setup | `npm install` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 0 | INGST-02, 03, 05, 06 | unit stub | `npm run test:run` | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 1 | INGST-02, 03, 05, 06 | unit | `npm run test:run -- __tests__/csvParser.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 1 | INGST-01 | manual smoke | Upload real LinkedIn CSV, confirm ParseConfirmation renders | ❌ W0 | ⬜ pending |
| 1-01-05 | 01 | 2 | INGST-04 | manual smoke | Inspect date range, post count, format label in ParseConfirmation | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `linkedin-analytics-dashboard/vitest.config.mts` — Vitest config with jsdom environment and tsconfigPaths
- [ ] `linkedin-analytics-dashboard/__tests__/csvParser.test.ts` — unit test stubs for all 5 test cases (BOM, format detection, alias mapping, post count, unrecognized format)
- [ ] `linkedin-analytics-dashboard/types/analytics.ts` — LinkedInPost, ParsedData, ExportFormat, SummaryStats types
- [ ] `linkedin-analytics-dashboard/types/analysis.ts` — stub file for AI response types (used in Phase 5)
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom vite-tsconfig-paths`
- [ ] Add `"test": "vitest"` and `"test:run": "vitest run"` to `package.json` scripts

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Drag-and-drop file acceptance | INGST-01 | Requires real browser File API and drag events — impractical to mock reliably | Open app, drag a real LinkedIn CSV onto the upload zone, confirm it is accepted and ParseConfirmation appears |
| FileReader UTF-8 text read | INGST-01 | Browser API; cannot meaningfully unit test | Upload a real CSV that contains accented characters or emoji in post content, confirm they render correctly |
| ParseConfirmation date range display | INGST-04 | Requires rendered DOM with real post data | Upload valid CSV, verify banner shows correct earliest and latest post dates |
| Cross-platform MIME acceptance | INGST-01 | Must test on real macOS + Windows environments | On macOS: drag CSV from Finder → accepted. On Windows: drag CSV from Explorer → accepted |
| Real LinkedIn CSV column mapping | INGST-02 | Only an actual 2026 LinkedIn export is authoritative | Export your real LinkedIn analytics CSV, upload it, verify `posts[0].date` is not empty in browser DevTools |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
