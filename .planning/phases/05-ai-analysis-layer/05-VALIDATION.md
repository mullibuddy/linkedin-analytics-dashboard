---
phase: 5
slug: ai-analysis-layer
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-02
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.8 with jsdom environment |
| **Config file** | `linkedin-analytics-dashboard/vitest.config.mts` — exists (Phase 1) |
| **Quick run command** | `npm run test:run -- __tests__/extractJSON.test.ts` |
| **Full suite command** | `npm run test:run` |
| **Build verify command** | `npm run build` |
| **Estimated runtime** | ~3 seconds (unit) + ~15 seconds (build) |

---

## Sampling Rate

- **After extractJSON implementation:** `npm run test:run -- __tests__/extractJSON.test.ts`
- **After API route + component build:** `npm run build` (catches server/client boundary violations)
- **After every plan wave:** `npm run test:run` (full suite — 41+ tests must stay green)
- **Before `/gsd:verify-work`:** Full suite green + build clean + real API call in browser
- **Max feedback latency:** ~3 seconds (unit), ~15 seconds (build)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 5-01-01 | 01 | 0 | AI-03,04 | unit RED | `npm run test:run -- __tests__/extractJSON.test.ts` | ❌ W0 new | ⬜ pending |
| 5-01-02 | 01 | 1 | AI-03,04 | unit GREEN | `npm run test:run -- __tests__/extractJSON.test.ts` | ❌ W0 | ⬜ pending |
| 5-02-01 | 02 | 2 | AI-01,02,05,06,07,08 | build | `npm run build` | ❌ W0 | ⬜ pending |
| 5-02-02 | 02 | 2 | AI-01,02,03,04,05,06,07,08 | manual + checkpoint | Real API call in browser | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `linkedin-analytics-dashboard/__tests__/extractJSON.test.ts` — new file, 4 test cases (fenced JSON, plain JSON, invalid → throws, empty string → throws)
- [ ] `linkedin-analytics-dashboard/types/analysis.ts` — verify `AnalysisResponse` interface is complete with all required fields (file exists as stub — may need to be populated)

*No new framework installs. `@anthropic-ai/sdk` already in package.json.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| "Analyze My Content" button visible, not auto-triggered | AI-01 | Requires browser DOM | Load dashboard after CSV upload — button must be visible but not have auto-triggered a request |
| Animated loading sequence plays during API call | AI-02 | Requires browser + real API call | Click Analyze — confirm loading messages cycle ("Analyzing posts...", "Finding patterns...", "Generating recommendations...") while waiting |
| Performance cards render with data citations | AI-03 | Requires real Claude response | After analysis, confirm cards show specific post references (dates, impression numbers) not generic advice |
| Recommendation cards show hook text and actionable advice | AI-04 | Requires real Claude response | Confirm 3 post ideas have actual opening hook sentences, not vague descriptions |
| Error state shows retry button, preserves dashboard | AI-08 | Requires simulated API failure | Set invalid ANTHROPIC_API_KEY in .env.local, click Analyze, confirm error message + retry button appear, rest of dashboard still visible |
| All cards render at once after loading (not streaming in) | AI-02 | Requires browser observation | Cards should pop in together, not appear one by one |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s (unit) / 15s (build)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
