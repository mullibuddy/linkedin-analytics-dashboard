# Phase 5: AI Analysis Layer - Research

**Researched:** 2026-06-02
**Domain:** Anthropic SDK + Next.js App Router API route + Claude prompt engineering + animated loading UI
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AI-01 | "Analyze My Content" button appears after successful CSV parse — does not auto-trigger | Button rendered in dashboard/page.tsx conditionally on `analysisState === 'idle'`; no useEffect trigger |
| AI-02 | Clicking Analyze sends parsed data (top 50 posts) and summary stats to Claude via Next.js API route | `fetch('/api/analyze', { method: 'POST', body: JSON.stringify({ posts: top50, summaryStats }) })` from DashboardPage |
| AI-03 | API route includes `extractJSON()` wrapper to handle markdown-fenced Claude responses | Regex pattern verified from PITFALLS.md; unit-testable in Vitest |
| AI-04 | API route sets `maxDuration = 60` to handle Claude latency | Vercel Hobby supports up to 300s (confirmed); 60 is safe and appropriate |
| AI-05 | Animated loading sequence plays while Claude call is in-flight | CSS keyframe pulse + multi-step message rotation via `useEffect` interval |
| AI-06 | Performance analysis renders as cards: top themes (3), engagement patterns, what fell flat, hidden wins | `AnalysisResponse.performanceAnalysis` shape already typed in `types/analysis.ts` |
| AI-07 | Recommendations render as cards: next 3 posts with hook + angle + rationale, optimal schedule, one thing to stop, format tip | `AnalysisResponse.recommendations` shape already typed in `types/analysis.ts` |
| AI-08 | If Claude API fails, dashboard data remains visible and a retry button appears for the AI section only | Error boundary limited to AI section; `analysisState === 'error'` renders retry button |
</phase_requirements>

---

## Summary

Phase 5 wires in the Claude AI layer — the core product moment of this tool. All foundational work is done: `@anthropic-ai/sdk@0.100.1` is already installed, `ANTHROPIC_API_KEY` stub exists in `.env.local`, `types/analysis.ts` fully defines the response shape, and `dashboard/page.tsx` already owns the `'use client'` boundary with all data in scope. This phase is almost entirely additive — nothing existing needs to be modified significantly.

The three technical challenges are: (1) the API route with `extractJSON()` and correct `maxDuration`, (2) the animated loading sequence that makes the demo feel alive, and (3) the prompt that reliably returns JSON matching `AnalysisResult`. All three are well-understood and have verified solutions from prior research phases.

Key discovery: The prior concern about Vercel Hobby capping `maxDuration` at 10s is resolved. Vercel's current documentation (updated 2026-05-14) confirms Hobby supports up to **300 seconds** with Fluid Compute enabled, and at minimum **300s configurable** with standard serverless. Setting `maxDuration = 60` is safe on any current Vercel plan.

**Primary recommendation:** Build in this order — types (already done), API route with extractJSON, animated loader component, analysis card components, wire into dashboard/page.tsx. Test extractJSON with unit tests first; test the full flow manually last.

---

## Standard Stack

### Core (all already installed)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@anthropic-ai/sdk` | 0.100.1 | Claude API client — server-side only | Official Anthropic TypeScript SDK; already in package.json |
| `next` | 15.3.9 | App Router API route (`app/api/analyze/route.ts`) | Route Handlers are the correct Next.js 15 pattern for server-side API calls |
| `lucide-react` | 1.17.0 | Icons for loading state, card headers, retry button | Already installed; consistent with existing UI |
| `clsx` + `tailwind-merge` | installed | Conditional class composition for card states | Already in use via `lib/utils.ts` |

### Model Selection

| Model | API String | Cost | Latency | Recommendation |
|-------|-----------|------|---------|----------------|
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | $3/$15 per MTok | Fast | **Use this** — best speed/quality ratio for structured JSON tasks |
| Claude Opus 4.8 | `claude-opus-4-8` | $5/$25 per MTok | Moderate | Overkill for JSON extraction; more expensive |
| Claude Haiku 4.5 | `claude-haiku-4-5-20251001` | $1/$5 per MTok | Fastest | Adequate but may produce less specific insights |

**Recommended:** `claude-sonnet-4-6` — fast, high quality for structured output, current stable model. The existing architecture doc references `claude-opus-4-5` which is now a legacy model; use `claude-sonnet-4-6` instead.

**Installation:** Nothing to install — all dependencies are already in `package.json`.

---

## Architecture Patterns

### Recommended File Structure for This Phase

```
app/
└── api/
    └── analyze/
        └── route.ts          # NEW — POST handler, extractJSON, Claude call

components/
├── AIAnalysisSection.tsx     # NEW — orchestrates loading/error/results states
├── AIPerformanceCards.tsx    # NEW — renders performanceAnalysis cards
├── AIRecommendationCards.tsx # NEW — renders recommendations cards
└── AILoadingSequence.tsx     # NEW — animated multi-step loading messages

lib/
└── extractJSON.ts            # NEW — extractJSON() utility, unit-tested
```

The `dashboard/page.tsx` already has `'use client'` and owns all state. The AI section plugs in as a new block after the Top Posts section, sharing the existing `parsedData` and `stats` that are already in scope via `useMemo`.

### Pattern 1: API Route with maxDuration and extractJSON

**What:** A Next.js App Router Route Handler at `app/api/analyze/route.ts` that accepts a POST with `{ posts, summaryStats }`, calls Claude, extracts JSON from the response, and returns the parsed `AnalysisResponse`.

**When to use:** Any server-side LLM call. Must stay server-side — `ANTHROPIC_API_KEY` cannot reach the client.

**Example:**
```typescript
// app/api/analyze/route.ts
import Anthropic from '@anthropic-ai/sdk';
import { extractJSON } from '@/lib/extractJSON';

export const maxDuration = 60; // Safe on Vercel Hobby (confirmed max 300s)

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from process.env automatically

export async function POST(request: Request) {
  try {
    const { posts, summaryStats } = await request.json();

    const trimmedPosts = posts.slice(0, 50); // AI-02: top 50 only

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: buildPrompt(trimmedPosts, summaryStats) }],
    });

    const rawText = message.content[0].type === 'text' ? message.content[0].text : '';
    const parsed = JSON.parse(extractJSON(rawText));

    return Response.json(parsed);
  } catch (error) {
    return Response.json({ error: 'Analysis failed. Please try again.' }, { status: 500 });
  }
}
```

### Pattern 2: extractJSON Utility (Unit-Testable)

**What:** A pure function that strips markdown code fences from Claude's response before `JSON.parse()`. Lives in `lib/extractJSON.ts` so it can be imported by the API route and tested independently in Vitest.

**When to use:** Always wrap Claude's raw text response — even when the prompt says "return only JSON", Claude sometimes wraps in fences.

**Example:**
```typescript
// lib/extractJSON.ts
export function extractJSON(text: string): string {
  // Strip ```json ... ``` or ``` ... ``` fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();
  // Strip leading/trailing non-JSON text, extract first {...} block
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];
  return text.trim();
}
```

### Pattern 3: Analysis State Machine in dashboard/page.tsx

**What:** A `useState` state machine with four states drives the AI section rendering. This is additive to the existing `dashboard/page.tsx` — no existing logic changes.

**When to use:** Any long-running async operation with distinct UI states.

```typescript
// Add to existing dashboard/page.tsx

type AnalysisState = 'idle' | 'loading' | 'complete' | 'error';
const [analysisState, setAnalysisState] = useState<AnalysisState>('idle');
const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);

const handleAnalyze = async () => {
  setAnalysisState('loading');
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ posts: parsedData.posts, summaryStats: stats }),
    });
    if (!res.ok) throw new Error('API error');
    const data: AnalysisResponse = await res.json();
    if (data.error) throw new Error(data.error);
    setAnalysis(data);
    setAnalysisState('complete');
  } catch {
    setAnalysisState('error');
  }
};
```

### Pattern 4: Animated Loading Sequence

**What:** A component that cycles through multi-step status messages using `useEffect` + `setInterval` while the fetch is in-flight. Uses Tailwind's `animate-pulse` for a pulsing visual and message rotation for the "watching it work" feel.

**When to use:** Any LLM call where the user waits 10–30 seconds.

```typescript
// components/AILoadingSequence.tsx
'use client';
import { useState, useEffect } from 'react';

const MESSAGES = [
  'Reading your posts...',
  'Identifying content patterns...',
  'Analyzing engagement signals...',
  'Finding hidden wins...',
  'Drafting post ideas...',
  'Finalizing recommendations...',
];

export default function AILoadingSequence() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex(prev => (prev + 1) % MESSAGES.length);
    }, 2200); // rotate every ~2.2s — feels natural, doesn't loop too fast
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-12">
      <div className="w-8 h-8 rounded-full bg-primary animate-pulse" />
      <p className="text-gray-600 text-sm animate-pulse">{MESSAGES[messageIndex]}</p>
    </div>
  );
}
```

### Pattern 5: Claude Prompt Structure

**What:** A system-role-free prompt (use user message only for simplicity) that passes a compact JSON payload and requests a response matching the `AnalysisResponse` schema.

**Token budget:** `max_tokens: 2048` is sufficient for this schema with 50 posts. The full `AnalysisResponse` with 3 themes, 3 post ideas, and text fields runs ~600–900 tokens output.

**Example prompt structure:**
```typescript
function buildPrompt(posts: LinkedInPost[], summaryStats: SummaryStats): string {
  return `You are a LinkedIn content strategist. Analyze this creator's posts and return ONLY a JSON object — no markdown, no explanation, no code fences.

SUMMARY STATS:
- Total posts: ${summaryStats.postCount}
- Total impressions: ${summaryStats.totalImpressions}
- Average engagement rate: ${summaryStats.avgEngagementRate.toFixed(1)}%
- Best post: "${summaryStats.topPost.content.slice(0, 80)}"

POSTS (sorted by impressions, top ${posts.length}):
${JSON.stringify(posts.map(p => ({
  date: p.date,
  impressions: p.impressions,
  engagementRate: (p.engagementRate < 1 ? p.engagementRate * 100 : p.engagementRate).toFixed(1) + '%',
  likes: p.likes,
  comments: p.comments,
  shares: p.shares,
  content: p.content.slice(0, 150),
})), null, 0)}

Return this exact JSON structure (no other text):
{
  "performanceAnalysis": {
    "topThemes": [
      { "theme": "string", "insight": "string", "supportingData": "cite specific numbers" }
    ],
    "engagementPatterns": "2-3 sentences about when/what drives engagement",
    "whatFellFlat": "specific description of what underperformed and why",
    "hiddenWins": [
      { "postContent": "first 60 chars of post", "whyItMatters": "explanation" }
    ]
  },
  "recommendations": {
    "nextThreePosts": [
      { "hook": "actual opening line to write", "angle": "topic + unique perspective", "whyItWillWork": "based on data" }
    ],
    "optimalSchedule": {
      "bestDays": ["Monday", "Wednesday"],
      "recommendedFrequency": "X posts per week",
      "increaseOrMaintain": "one sentence"
    },
    "oneThingToStop": "specific actionable advice",
    "formatTip": "specific formatting recommendation"
  }
}`;
}
```

**Critical prompt engineering notes:**
- Pass engagement rate as a percentage string (already normalized), not raw decimal — prevents Claude misreading scale
- Trim post content to 150 chars in the JSON payload — reduces tokens while preserving theme detection
- `"cite specific numbers"` instruction in `supportingData` is what produces data-backed insights rather than generic observations
- `"actual opening line to write"` for `hook` forces a concrete result, not a description of a hook

### Anti-Patterns to Avoid

- **Auto-triggering the analysis on parse:** The button must be clicked manually (AI-01). Never call `handleAnalyze` inside `useEffect`.
- **Importing Anthropic SDK in any `'use client'` component:** The key leaks to the browser bundle. Only import in `app/api/analyze/route.ts`.
- **Calling `JSON.parse(rawText)` without `extractJSON()`:** Will fail intermittently when Claude wraps in fences.
- **Hiding chart sections while loading:** Dashboard data (charts, cadence, top posts) must remain fully visible during and after analysis (AI-08). Only the AI section shows loading/error states.
- **Using `response.content[0].text` without a type guard:** `content[0]` could be a non-text block. Always check `content[0].type === 'text'`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Claude API client | Custom fetch to api.anthropic.com | `@anthropic-ai/sdk` (installed) | Handles auth, retries, type-safe response objects |
| JSON extraction from LLM | Custom parser | `extractJSON()` from `lib/extractJSON.ts` | The regex pattern is 4 lines; unit-testable; handles both fence and no-fence cases |
| Loading animation | Canvas animation, Framer Motion | Tailwind `animate-pulse` + `setInterval` message rotation | Zero deps; sufficient for demo; matches existing Tailwind-only approach |
| Retry logic | Exponential backoff, retry library | Single `handleAnalyze` call on button click | This is a manual demo tool — user-triggered retry is exactly right |

**Key insight:** Everything needed for this phase is already installed. The only new file with logic that needs to be tested is `lib/extractJSON.ts` — everything else is UI composition and prompt text.

---

## Common Pitfalls

### Pitfall 1: Vercel Hobby maxDuration Limit (RESOLVED)

**What goes wrong:** Prior concern was that Hobby tier caps at 10s. This was outdated information.

**Current state (verified 2026-05-14):** Vercel Hobby supports up to **300 seconds** max duration (both standard and Fluid Compute). Setting `export const maxDuration = 60` is safe and leaves significant headroom. This resolves the STATE.md blocker note.

**How to avoid:** Use `maxDuration = 60` as specified. No fallback needed for payload trimming due to timeout — the top-50 trim is still good practice for token cost control.

### Pitfall 2: Claude Returns Markdown-Fenced JSON

**What goes wrong:** `JSON.parse(rawText)` throws `SyntaxError: Unexpected token \`` when Claude wraps its response in ` ```json ... ``` ` fences.

**Why it happens:** Claude's RLHF training rewards "helpful" formatting including code blocks. "Return only JSON" competes with this.

**How to avoid:** Always pass `rawText` through `extractJSON()` before `JSON.parse()`. Test `extractJSON` with both fenced and unfenced inputs in Vitest.

**Warning signs:** `SyntaxError` in Vercel function logs; analysis works sometimes but not others.

### Pitfall 3: Engagement Rate Sent as Raw Decimal to Claude

**What goes wrong:** Claude receives `engagementRate: 0.023` and comments "your engagement is unusually low at 0.023%." The whole analysis is wrong.

**Why it happens:** `LinkedInPost.engagementRate` stores the raw CSV value. Normalization is done inline in the UI, not on the object.

**How to avoid:** In `buildPrompt()`, always compute the display rate: `(p.engagementRate < 1 ? p.engagementRate * 100 : p.engagementRate).toFixed(1) + '%'`. Pass this string to Claude.

### Pitfall 4: Analysis State Covers the Entire Dashboard

**What goes wrong:** Setting a global loading state hides all charts while Claude runs. User can't see their data for 15–30 seconds.

**Why it happens:** Easy to wrap the whole `<main>` in a conditional render.

**How to avoid:** The `analysisState` only controls the AI section. Charts, hero stats, top posts table — all remain rendered unconditionally. The AI section sits below everything else, so scroll position is unaffected.

### Pitfall 5: `content[0].text` Access Without Type Guard

**What goes wrong:** `message.content[0].text` throws a TypeScript error and potential runtime error because `content[0]` could be a tool_use block.

**How to avoid:**
```typescript
const rawText = message.content[0].type === 'text' ? message.content[0].text : '';
if (!rawText) throw new Error('Unexpected response format from Claude');
```

### Pitfall 6: Prompt Token Budget Overflow

**What goes wrong:** 50 posts × full content string = potentially 15,000+ tokens input. Claude's Sonnet 4.6 can handle 1M tokens input, so input isn't the issue. The issue is that verbose post content doesn't improve analysis quality and costs more.

**How to avoid:** Trim each post's content to 150 chars in `buildPrompt()`. Include only the fields Claude needs: `date`, `impressions`, `engagementRate` (as %), `likes`, `comments`, `shares`, `content` (truncated). Omit `uniqueImpressions`, `clicks`, `follows` — not useful for theme/quality analysis.

---

## Code Examples

Verified patterns from official sources:

### Anthropic SDK — messages.create (HIGH confidence — official docs 2026-06-02)

```typescript
// Source: https://platform.claude.com/docs/en/about-claude/models/overview + SDK README
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from process.env automatically

const message = await client.messages.create({
  model: 'claude-sonnet-4-6',   // Current recommended model
  max_tokens: 2048,
  messages: [{ role: 'user', content: 'your prompt here' }],
});

// Type-safe text extraction
const text = message.content[0].type === 'text' ? message.content[0].text : '';
```

### Next.js App Router Route Handler (HIGH confidence — established pattern)

```typescript
// app/api/analyze/route.ts
export const maxDuration = 60; // Must be exported at module level

export async function POST(request: Request) {
  const body = await request.json();
  // ... handler logic
  return Response.json({ data }); // Use native Response.json(), not NextResponse
}
```

Note: Use `Response.json()` (Web API) rather than `NextResponse.json()` — both work in Next.js 15 Route Handlers but `Response.json()` is the standard Web API approach.

### Client-Side fetch Call

```typescript
// In dashboard/page.tsx
const res = await fetch('/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    posts: parsedData.posts.slice(0, 50),
    summaryStats: stats,
  }),
});

if (!res.ok) throw new Error(`HTTP ${res.status}`);
const data: AnalysisResponse = await res.json();
```

### Tailwind v4 Animate Classes (HIGH confidence — existing globals.css confirms v4)

The existing `globals.css` uses `@theme` (Tailwind v4). For the loading animation:

```css
/* Already available in Tailwind v4 — no custom keyframes needed */
/* animate-pulse: opacity oscillation (built-in) */
/* animate-spin: rotation (built-in) */
```

For multi-step message transitions, use opacity transition:
```tsx
<p className="text-gray-500 text-sm transition-opacity duration-300">
  {MESSAGES[messageIndex]}
</p>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `claude-3-5-sonnet` | `claude-sonnet-4-6` | Q1 2026 | Better instruction following, more reliable JSON output |
| `claude-opus-4-20250514` | Deprecated June 15, 2026 | 2026-06-15 | Must not use this in new code |
| Vercel Hobby 10s timeout | Hobby supports 300s | Updated 2026 | `maxDuration = 60` works on Hobby — no workarounds needed |
| Streaming JSON | Full JSON (Option A, locked) | Project decision | `extractJSON()` is the correct companion to full JSON |

**Deprecated/outdated:**
- `claude-opus-4-20250514` and `claude-sonnet-4-20250514`: Deprecated, retiring June 15, 2026. Do not use.
- `claude-3-5-sonnet-*` family: Previous generation, superseded by Claude 4.x series.
- The architecture doc's reference to `claude-opus-4-5` is a legacy model string — use `claude-sonnet-4-6` instead.

---

## Open Questions

1. **Actual Claude response quality on the demo CSV**
   - What we know: The prompt engineering pattern is sound; the schema is typed and ready
   - What's unclear: Whether `oneThingToStop` and specific `hook` fields will be concrete or generic on the first run with the real 9-post CSV
   - Recommendation: Budget 1–2 prompt iteration cycles. If hooks are generic, add more examples of what "specific" means to the prompt. The STATE.md note flags this explicitly.

2. **Minimum post count for meaningful AI analysis**
   - What we know: The demo CSV has 9 posts (confirmed in STATE.md)
   - What's unclear: Whether 9 posts produces useful theme detection
   - Recommendation: The analysis will likely work — fewer posts means Claude leans on quality signals rather than frequency patterns. Keep the prompt as-is; evaluate output quality manually.

3. **Error message specificity on API failure**
   - What we know: `{ error: string }` is returned on failure
   - What's unclear: Whether to surface Claude-specific errors vs generic "try again"
   - Recommendation: Return a generic "Analysis failed. Try again." to the client; log the actual error server-side. No user benefit from seeing raw API errors.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.8 |
| Config file | `linkedin-analytics-dashboard/vitest.config.mts` |
| Quick run command | `cd linkedin-analytics-dashboard && npm run test:run -- __tests__/extractJSON.test.ts` |
| Full suite command | `cd linkedin-analytics-dashboard && npm run test:run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AI-03 | `extractJSON()` strips ` ```json ``` ` fences | unit | `npm run test:run -- __tests__/extractJSON.test.ts` | ❌ Wave 0 |
| AI-03 | `extractJSON()` strips ` ``` ``` ` fences (no language tag) | unit | same | ❌ Wave 0 |
| AI-03 | `extractJSON()` returns bare JSON unchanged | unit | same | ❌ Wave 0 |
| AI-03 | `extractJSON()` extracts `{...}` from mixed text | unit | same | ❌ Wave 0 |
| AI-02 | Top 50 trim logic (posts.slice(0, 50)) | unit | `npm run test:run -- __tests__/analyzeRoute.test.ts` | ❌ Wave 0 |
| AI-01 | Button only shown when `analysisState === 'idle'` | manual | Load dashboard, verify button visible, verify no auto-trigger | N/A |
| AI-05 | Animated loading messages cycle correctly | manual | Click Analyze, observe message rotation | N/A |
| AI-06 | Performance cards render correct fields | manual | Verify theme cards, engagement pattern, whatFellFlat, hiddenWins | N/A |
| AI-07 | Recommendation cards render correct fields | manual | Verify 3 post ideas with hooks, schedule, oneThingToStop, formatTip | N/A |
| AI-08 | Error state shows retry button, charts remain visible | manual | Mock/force API failure, verify charts intact and retry button appears | N/A |
| AI-04 | `maxDuration = 60` is exported from route | unit | TypeScript compile check + manual inspection | N/A |

**AI-01, AI-05, AI-06, AI-07, AI-08 are manual-only** — they require a real Claude API call with a valid API key, or a live browser session. Automation would require mocking the Anthropic SDK, which adds setup cost disproportionate to a 6-phase demo project.

### Sampling Rate

- **Per task commit:** `npm run test:run -- __tests__/extractJSON.test.ts` (< 2s)
- **Per wave merge:** `npm run test:run` (full suite — all existing + new tests)
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `__tests__/extractJSON.test.ts` — covers AI-03 (4 test cases: fenced JSON, no-tag fence, bare JSON, mixed text)
- [ ] `__tests__/analyzeRoute.test.ts` — covers AI-02 payload trimming logic (can test `buildPrompt` and slice separately from the HTTP handler)

*(Existing test infrastructure — Vitest, jsdom, `__tests__/` directory — fully covers new unit test needs. No new framework setup required.)*

---

## Sources

### Primary (HIGH confidence)
- Vercel Functions Limits docs — `https://vercel.com/docs/functions/limitations` (updated 2026-05-14) — maxDuration limits confirmed: Hobby 300s max
- Anthropic Models Overview — `https://platform.claude.com/docs/en/about-claude/models/overview` (fetched 2026-06-02) — model API strings, pricing, deprecation notices
- Anthropic SDK README — `https://github.com/anthropics/anthropic-sdk-typescript/blob/main/README.md` — `messages.create` call pattern, text extraction pattern
- Project files read directly: `types/analysis.ts`, `types/analytics.ts`, `app/dashboard/page.tsx`, `package.json`, `.env.local`, `globals.css`, `vitest.config.mts`
- Prior research: `.planning/research/STACK.md`, `PITFALLS.md`, `ARCHITECTURE.md` — all HIGH confidence

### Secondary (MEDIUM confidence)
- WebSearch: Anthropic SDK 0.100.1 usage patterns with Next.js App Router — corroborated by official SDK README
- WebSearch: Vercel Hobby maxDuration — confirmed by official Vercel docs fetch

### Tertiary (LOW confidence)
- Prompt quality assessment for 9-post CSV — empirical; requires real API call to verify. Flagged in Open Questions.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed and version-confirmed
- Architecture: HIGH — established Next.js App Router patterns; matches prior phase architecture decisions
- Model name: HIGH — confirmed from official Anthropic docs fetched 2026-06-02
- Vercel maxDuration: HIGH — confirmed from official Vercel docs updated 2026-05-14
- Prompt engineering quality: LOW — empirical; depends on real API output

**Research date:** 2026-06-02
**Valid until:** 2026-07-02 (model names and Vercel limits are stable; SDK API is stable)
