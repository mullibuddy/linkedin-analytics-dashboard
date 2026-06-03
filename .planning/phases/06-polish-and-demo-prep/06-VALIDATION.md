---
phase: 6
slug: polish-and-demo-prep
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-06-03
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.8 with jsdom environment |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — exists (Phase 1) |
| **Full suite command** | `npm run test:run` |
| **Build verify command** | `npm run build` |
| **Estimated runtime** | ~2 seconds (unit) + ~15 seconds (build) |

---

## Sampling Rate

- **After mobile fix:** `npm run build && npm run test:run` (one-liner — both must pass)
- **Before deployment:** Same build + test gate
- **After deployment:** Manual full demo flow on live URL
- **Max feedback latency:** ~2 seconds (unit), ~15 seconds (build)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 6-01-01 | 01 | 1 | TECH-05 | build + unit | `npm run build && npm run test:run` | ✓ exists | ⬜ pending |
| 6-02-01 | 02 | 2 | TECH-05 | pre-deploy check | `npm run build && npm run test:run` | ✓ exists | ⬜ pending |
| 6-02-02 | 02 | 2 | TECH-05 | manual + checkpoint | Full demo flow on live Vercel URL | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

None — no new test files, no new types, no new packages required for Phase 6.

All existing infrastructure (Vitest, build scripts, 45 passing tests) carries forward unchanged.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Charts render full width on mobile | TECH-05 | Requires browser viewport | Open Vercel URL at 375px — confirm charts fill width, no horizontal scroll |
| Top posts table single-column on mobile | TECH-05 | Requires layout inspection | At 375px, confirm two ranked lists stack vertically (not side by side) |
| Full demo flow on live URL | TECH-05 | Requires deployed environment | Upload CSV → dashboard → Analyze → cards render (no errors on Vercel) |

---

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none needed)
- [x] No watch-mode flags
- [x] Feedback latency < 5s (unit) / 15s (build)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
