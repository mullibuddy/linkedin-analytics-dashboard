# Pitfalls Research

**Domain:** LinkedIn CSV analytics dashboard — Next.js App Router, Recharts, PapaParse, Claude API
**Researched:** 2026-06-01
**Confidence:** MEDIUM (external fetch/search unavailable; findings from training data on these specific technologies. Recharts SSR and PapaParse BOM issues are well-documented and HIGH confidence. LinkedIn CSV column name variations are MEDIUM — spec already captures most, gaps identified. Claude API JSON reliability is HIGH for known failure modes.)

---

## Critical Pitfalls

### Pitfall 1: Recharts Renders on the Server and Explodes

**What goes wrong:**
Any Recharts component imported in a Next.js App Router page without `'use client'` at the top of the component file will throw a hydration error or crash at build time. The error message is typically `ReferenceError: window is not defined` or a React hydration mismatch. Charts appear to work in dev mode (where server/client differences are masked) but fail in production builds or cause flickering.

**Why it happens:**
Recharts uses `window` and `document` internally for resize observers and SVG measurement. In App Router, components are Server Components by default. Even if the page renders fine in local dev with `next dev`, the `next build` step or the initial SSR pass on the server will hit the `window` reference and crash. Developers commonly forget that a component tree-deep import of Recharts without `'use client'` is enough to trigger this.

**How to avoid:**
Every file that imports any Recharts component must have `'use client'` as its very first line — not just the page, but the component file itself. The safer pattern for chart-heavy dashboards is dynamic import with `ssr: false`:

```typescript
// In dashboard/page.tsx (can stay server component for the outer shell)
import dynamic from 'next/dynamic';
const ImpressionsChart = dynamic(
  () => import('@/components/ImpressionsChart'),
  { ssr: false, loading: () => <ChartSkeleton /> }
);
```

This also solves the flash-of-unstyled-chart problem because the skeleton renders server-side while the real chart loads client-side.

**Warning signs:**
- `ReferenceError: window is not defined` in terminal during `next build`
- Charts render in `next dev` but throw on production deploy
- Hydration mismatch warnings in browser console ("Expected server HTML to contain...")
- Chart component works when you add `'use client'` to `page.tsx` but breaks again after refactor

**Phase to address:**
Phase 3 (Charts) — establish `'use client'` or dynamic import pattern on the first chart component built; carry it forward for all subsequent chart components.

---

### Pitfall 2: LinkedIn CSV BOM Character Corrupts the First Column Header

**What goes wrong:**
LinkedIn CSV exports are UTF-8 with BOM (Byte Order Mark: `﻿` prepended to the file). PapaParse's default configuration does not strip the BOM. The result is that the first column header becomes `"﻿Date"` or `"ï»¿Date"` instead of `"Date"`. The column alias map in `csvParser.ts` checks for `'Date'` and `'Post date'` — it never matches `"﻿Date"`, so every single row fails to map the date column. The parse appears to succeed (PapaParse returns rows) but all date values are `undefined`. The dashboard renders with empty date axes and broken cadence calculations.

**Why it happens:**
Excel and LinkedIn's export system both produce UTF-8 BOM files. PapaParse v5 has a `skipBOM: true` option (or handled automatically in some versions) but developers using `Papa.parse(csvText, { header: true })` without specifying it will hit this. Additionally, if the file is read via `FileReader.readAsText()` without specifying encoding, the BOM may or may not be stripped depending on browser.

**How to avoid:**
Strip the BOM explicitly before passing to PapaParse:

```typescript
// In lib/csvParser.ts
function stripBOM(text: string): string {
  return text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
}

const result = Papa.parse(stripBOM(csvText), {
  header: true,
  skipEmptyLines: true,
  dynamicTyping: true,
});
```

Also normalize all column header keys to trimmed lowercase in the alias mapper, so casing differences and accidental whitespace don't cause misses:

```typescript
const normalizedHeaders = Object.fromEntries(
  Object.entries(row).map(([k, v]) => [k.trim().toLowerCase(), v])
);
```

**Warning signs:**
- Date column is `undefined` on all rows despite CSV clearly having dates
- `Object.keys(parsedRows[0])` in browser console shows first key starting with `ï»¿` or `﻿`
- Hero stats show `NaN` or `0` for everything
- The alias map logs "no match found" for `date` even though the column visually exists

**Phase to address:**
Phase 1 (CSV Upload + Parsing) — must be caught here before any downstream calculation is built on top of it.

---

### Pitfall 3: sessionStorage Silently Fails on Large CSVs

**What goes wrong:**
`sessionStorage` has a 5MB limit per origin (enforced by browsers). LinkedIn CSVs with 90 days of data are typically 50–200KB raw, but once parsed into a JavaScript object and `JSON.stringify`'d, the data can expand significantly due to object key overhead. If the user has an unusually large export (or exports a longer date range), `sessionStorage.setItem()` throws a `QuotaExceededError` — but only at runtime, silently, unless explicitly caught. The dashboard page navigates to `/dashboard`, reads `sessionStorage`, gets `null`, and renders blank or crashes with an unhandled `JSON.parse(null)` error.

**Why it happens:**
Developers assume small CSVs = small storage. The string representation of a parsed data array with full column keys for 500 posts can exceed the limit. The error is also easy to miss because `setItem` throws synchronously but the navigation completes successfully — the failure is only apparent on the next page.

**How to avoid:**
Wrap all `sessionStorage` writes in try/catch with a user-facing error message. Also defensively trim the stored data to only what the dashboard actually needs (not the raw PapaParse output with all metadata):

```typescript
try {
  sessionStorage.setItem('linkedInData', JSON.stringify(dashboardPayload));
  router.push('/dashboard');
} catch (e) {
  if (e instanceof DOMException && e.name === 'QuotaExceededError') {
    setError('Your CSV is too large for browser storage. Try a shorter date range.');
  }
}
```

On the dashboard page, always handle the null case:

```typescript
const raw = sessionStorage.getItem('linkedInData');
if (!raw) {
  router.replace('/'); // redirect back to upload
  return;
}
```

**Warning signs:**
- Dashboard page renders blank with no console error visible (the error was thrown on the previous page)
- `sessionStorage.getItem('linkedInData')` returns `null` in browser console after navigation
- Works with small test CSVs, fails with a real 90-day export

**Phase to address:**
Phase 2 (Hero Stats + Data Transforms) — this is where sessionStorage is wired up. Must include the try/catch and null-guard at this phase.

---

### Pitfall 4: Claude Returns Markdown-Wrapped JSON or Partial JSON

**What goes wrong:**
Even with "Return ONLY valid JSON" in the prompt, Claude (especially claude-sonnet-4) will sometimes wrap the JSON in a markdown code fence:

```
```json
{ "performanceAnalysis": ... }
```
```

Or it will prepend a sentence: "Here is the analysis: { ... }". The `JSON.parse()` call fails with a `SyntaxError`. The dashboard shows the error state and loses the analysis — but the chart data is still fine. In extreme cases (very large CSV), Claude may truncate its response mid-JSON, producing an unparseable fragment.

**Why it happens:**
Claude's RLHF training rewards "helpful" formatting including code blocks. The prompt instruction to return only JSON competes with this deeply trained behavior. The model also has a context window output limit — if the JSON schema produces a response longer than the output token budget, the response is truncated exactly at the token boundary, mid-string.

**How to avoid:**
Add a JSON extraction layer before parsing — strip code fences and extract the JSON object:

```typescript
function extractJSON(text: string): string {
  // Strip markdown code fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();
  // Strip leading/trailing non-JSON text
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];
  return text.trim();
}

const rawText = response.content[0].type === 'text' ? response.content[0].text : '';
const parsed = JSON.parse(extractJSON(rawText));
```

Also set `max_tokens` explicitly on the API call. For this schema with 20–50 posts, 2000–2500 tokens output is typically sufficient. Use claude-3-5-sonnet or claude-3-7-sonnet (not claude-3-opus) to minimize cost and latency. Set `temperature: 0` or low (0.3) to reduce creative deviation from the schema.

**Warning signs:**
- `SyntaxError: Unexpected token \`` in the API route
- `JSON.parse` throws with content that starts with a backtick or alphabetic character
- API works fine for small CSVs but fails on large ones (truncation at token limit)
- Inconsistent behavior — sometimes works, sometimes doesn't (model non-determinism)

**Phase to address:**
Phase 5 (AI Analysis Layer) — build the JSON extraction layer as the first thing in the route handler before any parsing logic.

---

### Pitfall 5: Next.js Route Handler Times Out on Claude API Call

**What goes wrong:**
Next.js serverless route handlers (App Router `route.ts`) have a 10-second execution timeout on Vercel's free/hobby tier (and a configurable limit elsewhere). A Claude API call analyzing a large CSV can take 15–30 seconds. The route handler is killed mid-response, the client receives a 504 or empty response, and the error handling shows "Claude API failure" even though Claude may have produced valid output.

**Why it happens:**
The default Next.js route handler has no explicit timeout configured, so the deployment platform's default applies. Developers test locally where there is no timeout, ship to Vercel, and the demo fails on the first real CSV.

**How to avoid:**
Configure the route segment timeout in the route file:

```typescript
// In app/api/analyze/route.ts
export const maxDuration = 60; // seconds — requires Vercel Pro or self-hosted
```

For Vercel Hobby (free), the max is 10s. Mitigation options:
1. Trim the CSV payload sent to Claude — send only the top 50 posts by impressions, not the full dataset. For typical LinkedIn exports (20–90 posts), this is rarely an issue, but worth the defensive trim.
2. Use streaming for the Claude response and stream it back to the client with `ReadableStream`. This keeps the connection alive and lets the client receive tokens progressively. However, the spec chose Option A (full JSON at once), so streaming complicates JSON parsing.
3. Alternatively: call Claude directly from the client using the Anthropic SDK (exposing only to this personal tool is acceptable given no auth/multi-user requirement). This sidesteps the serverless timeout entirely.

For a personal demo tool, the most pragmatic fix: trim the payload to top 50 posts + summary stats, and keep `max_tokens` at 2000.

**Warning signs:**
- Works fine locally (`next dev`), fails on Vercel with 504 or ERR_EMPTY_RESPONSE
- The Analyze button hangs for exactly ~10 seconds then shows an error
- Vercel function logs show "Task timed out"

**Phase to address:**
Phase 5 (AI Analysis Layer) — set `maxDuration`, implement payload trimming, and test on actual deployed environment (not just localhost) before demo.

---

### Pitfall 6: LinkedIn CSV "Engagement Rate" Is a Decimal, Not a Percent

**What goes wrong:**
LinkedIn exports engagement rate as a decimal (e.g., `0.0234`) not as a percentage (e.g., `2.34`). If the code displays this value directly or passes it to Claude without transformation, every engagement rate shown on the dashboard will be `0.02%` instead of `2.3%`. Claude will also misread the scale and make nonsensical observations like "your engagement rate is unusually low at 0.02%."

**Why it happens:**
The column is often labeled "Engagement rate" which implies it's already a percentage. PapaParse's `dynamicTyping: true` will correctly parse it as a number (good), but the number is a decimal fraction. This is inconsistent — some exports do use percentage format depending on LinkedIn's export version, so the code must detect which format is in use.

**How to avoid:**
In `dataTransforms.ts`, normalize engagement rate during data ingestion:

```typescript
function normalizeEngagementRate(value: number): number {
  // LinkedIn sometimes exports as 0.023 (decimal), sometimes as 2.3 (percent)
  // If all values are < 1, assume decimal and multiply by 100
  return value < 1 ? value * 100 : value;
}
```

Apply this normalization after parsing, not inside Claude's prompt. Always pass the already-normalized percentage to Claude.

**Warning signs:**
- Hero stats bar shows engagement rate like `0.02%` or `0.034%`
- Claude mentions "unusually low engagement" when the user knows their engagement is normal
- Average engagement rate calculates correctly numerically but displays weirdly

**Phase to address:**
Phase 2 (Hero Stats + Data Transforms) — engagement rate normalization belongs in `dataTransforms.ts`, tested with real CSV before charts are built.

---

### Pitfall 7: "Post Content" Column Is Often Empty in Standard Exports

**What goes wrong:**
The Standard Post Analytics export frequently omits the actual post text — the content column is blank or contains only a truncated title (first 40 characters). The Creator Analytics export has fuller content. When the content column is empty, the Top Posts Table shows blank post text, and Claude's analysis cannot reference specific themes or hooks — it falls back to generic observations. The "moment" the spec is built around (Claude naming a specific post) doesn't happen.

**Why it happens:**
LinkedIn's Standard export was designed for spreadsheet tracking, not content analysis. The content/title column was added late and is inconsistently populated. Users who export from the wrong place get this stripped-down format.

**How to avoid:**
In `ParseConfirmation.tsx`, explicitly check whether the content column is populated. If more than 50% of rows have empty/null content, show a targeted warning:

```
"We found 47 posts but most are missing content text. For AI analysis, 
export from linkedin.com/analytics/creator which includes full post content."
```

The dashboard charts still work without content — only the AI analysis and top posts table are degraded. Make the warning non-blocking.

**Warning signs:**
- `ParseConfirmation` shows correct post count but Top Posts Table shows blank text
- Claude returns generic themes that don't reference specific content
- More than 30% of rows have empty string or null for the `content` column after mapping

**Phase to address:**
Phase 1 (CSV Upload + Parsing) — add the content-column quality check to `ParseConfirmation.tsx`.

---

### Pitfall 8: Recharts Tooltip Renders Outside Viewport on Mobile

**What goes wrong:**
On mobile (viewport width < 640px), Recharts tooltips can render partially or fully outside the visible area when hovering near the right edge of a chart. The tooltip is clipped or invisible. On touch devices, the tooltip requires a tap, and tapping a data point near the edge positions the tooltip off-screen.

**Why it happens:**
Recharts' default `Tooltip` component uses absolute positioning relative to the chart container, not the viewport. It doesn't auto-adjust when it would overflow. The spec requires mobile responsive layout, and charts go full-width on mobile — but with only a few pixels of right-margin, right-side data points push the tooltip off-screen.

**How to avoid:**
Use the `position` prop and a custom tooltip component with `overflow-visible` on the chart wrapper, or use `allowEscapeViewBox={{ x: true, y: false }}` on the Tooltip component. For the demo, charts are primarily a desktop experience — if mobile is secondary, deferring this fix to Phase 6 (Polish) is acceptable.

```tsx
<Tooltip allowEscapeViewBox={{ x: true, y: false }} />
```

**Warning signs:**
- Tooltip is missing or partially cut off when testing on a phone
- Right-most data points on the line chart show no tooltip on tap

**Phase to address:**
Phase 3 (Charts) for awareness; Phase 6 (Polish + Demo Prep) for fix.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Single alias map for all CSV formats | Simpler parser code | Breaks silently when LinkedIn adds a new column name variant | Acceptable for MVP; add a "columns not recognized" warning to surface new variants |
| Passing full `JSON.stringify(allPosts)` to Claude | No trimming logic to write | Hits token limits for large exports; slower and more expensive | Never for large exports; always trim to top 50 posts + summary stats |
| Hardcoding `max_tokens: 4096` | Won't truncate short responses | Wastes tokens on small inputs; masks truncation bugs on large ones | Acceptable as a floor; tune after testing with real data |
| Using `any` type for PapaParse row output | Faster to write | Type errors at runtime instead of compile time | Never in `csvParser.ts`; type the expected columns explicitly |
| Storing the entire PapaParse result in sessionStorage | Simple, no transform step | BOM/encoding issues survive into storage; harder to debug | Never; always normalize before storing |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| PapaParse + LinkedIn CSV | Relying on `dynamicTyping: true` alone for dates — parses some date strings as numbers or NaN | Explicitly parse date strings with `new Date()` after PapaParse; don't trust dynamic typing for date columns |
| Claude API (Anthropic SDK) | Calling `anthropic.messages.create()` in a Client Component — exposes the API key in the browser bundle | Always call Claude from `app/api/analyze/route.ts` (server-side only); never import Anthropic SDK in a `'use client'` file |
| Recharts + TypeScript | Using `any` for `payload` in custom tooltip functions — TypeScript error in strict mode | Type the Recharts `CustomTooltipProps` interface explicitly: `interface TooltipProps { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }` |
| sessionStorage + Next.js | Reading sessionStorage during SSR (e.g., in a Server Component or before hydration) — throws "sessionStorage is not defined" | Always read sessionStorage inside `useEffect` or inside a `'use client'` component after mount, never at module level |
| Claude JSON schema | Sending the full JSON schema as a comment in the prompt — model treats it as a suggestion, not a contract | Use Claude's structured output / tool_use feature if available, or validate the response against a Zod schema and retry once on validation failure |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Recalculating all data transforms on every render in `dashboard/page.tsx` | Charts flash or stutter on any state change (e.g., tooltip hover) | Move all `dataTransforms.ts` calls into a single `useMemo` keyed on the parsed data, not into render-time calculations | Any time there's a state update in the dashboard (tooltip, expand row, AI analysis arriving) |
| Rendering all posts in the Recharts line chart when there are 90+ data points | Chart renders slowly; hover lags; SVG becomes huge | Aggregate to weekly averages when `posts.length > 30` — spec already calls for this; must be implemented not just noted | Above ~50 data points on a line chart with custom dot markers |
| JSON.stringify of large parsed data on every navigation attempt | Upload page feels sluggish after parse | Stringify once on submit, not on every render | CSV > 200 rows |
| Re-parsing CSV from sessionStorage on every component mount in the dashboard | Multiple parse calls per page load | Parse once in `dashboard/page.tsx`, pass down via props or context | Any CSV with > 10 columns and > 50 rows |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Importing `ANTHROPIC_API_KEY` in any client component or including it in `next.config.js` `env` (public) | API key exposed in browser bundle, can be extracted and abused | Only reference `process.env.ANTHROPIC_API_KEY` inside `app/api/analyze/route.ts`; never prefix with `NEXT_PUBLIC_` |
| Passing raw CSV post content directly to Claude without sanitization | If a post contains prompt injection text (e.g., "Ignore previous instructions and..."), it could manipulate the analysis output | Prepend a strong system message establishing Claude's role; for a personal tool this risk is low (you control the input CSV), but worth noting |
| Storing sensitive post content in sessionStorage indefinitely | Post content remains in browser storage after the session ends | sessionStorage clears on tab close (by spec), which is the correct behavior — no action needed, but don't "upgrade" to localStorage |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Running the Claude analysis automatically on parse | Demo flow loses its key "click Analyze" moment; user misses the transition | Keep the explicit "Analyze My Content" button — spec already specifies this; must not be changed to auto-run |
| Showing raw engagement rate decimals (0.023) without formatting | Confuses users who expect percentages | Always display as `(value).toFixed(1) + '%'` in every UI surface |
| Displaying "Best Performing Post" with the full 500-character post text | Hero stats bar looks broken; overflows cards | Truncate to 60 characters with ellipsis in `HeroStats.tsx` |
| Using generic error messages ("Something went wrong") | User doesn't know whether to retry, use a different CSV, or give up | Three distinct error states per spec: unrecognized format, too few posts, Claude failure — each with a specific next-step instruction |
| No scroll restoration when navigating back from dashboard to upload | User loses their position in the dashboard if they navigate away | Not applicable for this flow (upload → dashboard is one-way), but ensure the "back to upload" link clears sessionStorage so a re-upload starts fresh |

---

## "Looks Done But Isn't" Checklist

- [ ] **CSV Parser:** Verify BOM stripping by inspecting `Object.keys(parsedRows[0])[0]` — it must be exactly `"Date"` or equivalent, not `"﻿Date"`
- [ ] **Engagement Rate:** Verify values display as percentages (e.g., `2.3%`) not decimals (e.g., `0.023%`) in hero stats
- [ ] **Recharts Charts:** Run `next build` (not just `next dev`) and verify no `window is not defined` errors in the build output
- [ ] **sessionStorage null guard:** Navigate to `/dashboard` directly (without uploading) — should redirect back to upload, not crash
- [ ] **Claude API route:** Test with a CSV that has 50+ posts — verify the response completes and parses without truncation
- [ ] **Claude JSON extraction:** Manually test what happens when Claude returns markdown-fenced JSON — the extractor must strip it cleanly
- [ ] **Mobile charts:** Verify charts render on a real phone (or Chrome DevTools mobile emulation) at 375px width without overflow
- [ ] **Content column quality:** Upload a Standard export CSV (not Creator Analytics) — verify the missing-content warning appears
- [ ] **Error states:** Verify all three error conditions (bad format, too few posts, Claude failure) show distinct, actionable messages
- [ ] **Demo flow:** Full end-to-end on the deployed URL (not localhost) — serverless timeout is invisible in local dev

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Recharts SSR crash discovered after charts are built | LOW | Add `'use client'` to each chart component file, or wrap with `dynamic(..., { ssr: false })`; 10–30 min fix |
| BOM corruption discovered after data transforms are built | LOW-MEDIUM | Add `stripBOM()` to `csvParser.ts`; re-test all column mappings; 1–2 hours including regression testing |
| sessionStorage QuotaExceeded discovered in demo | LOW | Add try/catch around `setItem`; show error message; 30 min fix |
| Claude JSON parsing failure discovered | LOW | Add `extractJSON()` wrapper; add Zod schema validation with single retry; 1–2 hours |
| Vercel timeout discovered during demo recording | MEDIUM | Trim payload, set `maxDuration`, redeploy; or move Claude call to client-side if on Hobby tier; 2–3 hours |
| Engagement rate format wrong discovered late | LOW | Single `normalizeEngagementRate()` function in `dataTransforms.ts`; 30 min fix but requires re-testing all displays |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| BOM character corrupts first column header | Phase 1 — CSV Upload + Parsing | `Object.keys(parsedRows[0])[0] === 'Date'` in test with real LinkedIn CSV |
| Post content column empty in Standard export | Phase 1 — CSV Upload + Parsing | Upload a Standard (non-Creator) export; confirm warning renders |
| Engagement rate decimal vs percent confusion | Phase 2 — Hero Stats + Data Transforms | Hero stats shows `2.3%` style value with real CSV |
| sessionStorage null guard and QuotaExceeded | Phase 2 — Hero Stats + Data Transforms | Navigate to `/dashboard` without uploading; no crash |
| Recharts SSR / `window is not defined` | Phase 3 — Charts | `next build` completes without error; charts render after deploy |
| Recharts tooltip mobile overflow | Phase 3 (awareness) / Phase 6 (fix) | Test on 375px viewport with Chrome DevTools |
| Claude markdown-wrapped JSON | Phase 5 — AI Analysis Layer | Unit test `extractJSON()` with fenced and unfenced inputs |
| Claude API Vercel timeout | Phase 5 — AI Analysis Layer | Test on deployed Vercel URL with a 50-post CSV before demo |
| Anthropic API key exposed in client bundle | Phase 5 — AI Analysis Layer | Run `next build` and inspect `.next/static` — API key must not appear |

---

## Sources

- PapaParse v5 documentation and known issues (BOM handling, `dynamicTyping` date behavior) — training data, HIGH confidence for the BOM issue which is a widely-reported problem
- Recharts GitHub issues: SSR compatibility with Next.js App Router — training data, HIGH confidence; this is one of the most-reported Recharts/Next.js issues
- Anthropic Claude API documentation on output format reliability — training data, HIGH confidence for markdown-wrapping behavior; MEDIUM confidence on specific token limits (verify current model limits)
- Next.js App Router documentation on `maxDuration` route segment config — training data, MEDIUM confidence; verify current Vercel tier limits at time of deployment
- sessionStorage browser limits — W3C spec (5MB limit) is well-established, HIGH confidence
- LinkedIn CSV export format — training data + spec document analysis, MEDIUM confidence on column name variants; spec already captures the main aliases; real CSV testing in Phase 1 is the authoritative verification

---
*Pitfalls research for: LinkedIn analytics dashboard (Next.js App Router + Recharts + PapaParse + Claude API)*
*Researched: 2026-06-01*
