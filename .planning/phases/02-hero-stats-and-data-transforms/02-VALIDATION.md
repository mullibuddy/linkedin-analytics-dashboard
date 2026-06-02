---
phase: 2
slug: hero-stats-and-data-transforms
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.8 with jsdom environment |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — exists (Wave 0 complete in Phase 1) |
| **Quick run command** | `npm run test:run -- __tests__/dataTransforms.test.ts` |
| **Full suite command** | `npm run test:run` |
| **Estimated runtime** | ~3 seconds (pure TS function tests, no DOM rendering) |

---

## Sampling Rate

- **After every task commit:** Run `npm run test:run -- __tests__/dataTransforms.test.ts`
- **After every plan wave:** Run `npm run test:run` (full suite including csvParser.test.ts)
- **Before `/gsd:verify-work`:** Full suite green + manual smoke confirming hero stats bar renders with real CSV
- **Max feedback latency:** ~3 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 2-01-01 | 01 | 0 | TECH-01, DASH-01 | unit stub RED | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 | ⬜ pending |
| 2-01-02 | 01 | 1 | TECH-01, DASH-01 | unit GREEN | `npm run test:run -- __tests__/dataTransforms.test.ts` | ❌ W0 | ⬜ pending |
| 2-02-01 | 02 | 2 | DASH-01 | manual smoke | Upload CSV, confirm HeroStats renders in browser | ❌ W0 | ⬜ pending |
| 2-02-02 | 02 | 2 | TECH-02, TECH-03 | manual smoke | Navigate directly to /dashboard, confirm redirect to / | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `linkedin-analytics-dashboard/__tests__/dataTransforms.test.ts` — 10 failing unit test stubs covering TECH-01 and DASH-01

*Existing infrastructure (vitest.config.mts, package.json scripts) covers all Phase 2 needs — no new framework install required.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Hero stats bar displays with real CSV data | DASH-01 | Requires rendered browser DOM with real sessionStorage data | Upload synthetic CSV, navigate to /dashboard, confirm 4 stat cards show: total impressions (number with commas), avg engagement rate (value like "6.6%"), top post (truncated title), post count |
| Engagement rate displays as percentage (not 0.0x) | TECH-01 | Final display requires browser render | Confirm hero stats shows e.g. "6.6%" not "0.066%" for avg engagement |
| sessionStorage handoff works end-to-end | TECH-02 | Requires real browser File API + sessionStorage | Upload CSV on /, click Continue, confirm dashboard loads with data |
| Direct URL navigation redirects | TECH-03 | Requires browser router | Open /dashboard directly (no upload), confirm redirect to / upload page |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
