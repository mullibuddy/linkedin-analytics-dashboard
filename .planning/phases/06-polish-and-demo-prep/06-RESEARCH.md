---
phase: 6
slug: polish-and-demo-prep
created: 2026-06-03
---

# Phase 6 Research — Polish and Demo Prep

## Mobile Responsive Audit

### What's already responsive
- Upload page (`app/page.tsx`): `max-w-xl mx-auto p-6` + centered layout — fine on mobile
- HeroStats: `grid grid-cols-2 md:grid-cols-4` — 2 cols on mobile ✓
- CadenceSection: `grid grid-cols-2 md:grid-cols-4` — 2 cols on mobile ✓
- TopPostsTable: `grid grid-cols-1 md:grid-cols-2` — stacks to 1 col on mobile ✓
- ImpressionsChart: `ResponsiveContainer width="100%"` ✓
- EngagementChart: `ResponsiveContainer width="100%"` ✓
- AIPerformanceCards: `grid gap-4 md:grid-cols-3` — collapses on mobile ✓
- AIRecommendationCards: `grid gap-4 md:grid-cols-3` — collapses on mobile ✓

### Fixes needed
1. **Dashboard padding**: `p-8` = 32px all sides — too aggressive on mobile. Fix: `px-4 py-6 md:p-8`
2. **Dashboard h1 text**: `text-2xl` is fine on all screens, no change needed
3. **EngagementChart X-axis**: Angled -35deg labels on top 10 posts can crowd on narrow screens. Fix: reduce `height` from 320 to 280 on mobile via dynamic prop or accept the current behavior (10 bars is borderline; test before touching)
4. **Section headings**: `text-xl` is readable on mobile. No change needed.

**Minimum fix**: Dashboard `p-8` → `px-4 py-6 md:p-8` is the one change that meaningfully improves mobile layout. Everything else is already handled by Tailwind responsive prefixes.

---

## Vercel Deployment

### Approach: Vercel CLI (no GitHub required)
The simplest path for a demo tool — no GitHub push required, deploys directly from local directory.

```bash
# In linkedin-analytics-dashboard directory:
npx vercel --prod
```

On first run, Vercel CLI walks through:
1. Link to existing project or create new
2. Detects Next.js automatically (no vercel.json needed)
3. Prompts for project name and scope

### Environment Variables
After deploy, add `ANTHROPIC_API_KEY` in Vercel dashboard:
- Project → Settings → Environment Variables
- Name: `ANTHROPIC_API_KEY`, Value: `<the key from .env.local>`
- Environment: Production (and optionally Preview)
- Then re-deploy: `npx vercel --prod`

Alternatively, set env var before first deploy:
```bash
vercel env add ANTHROPIC_API_KEY production
```

### Hobby Tier Limits (confirmed)
- Serverless function timeout: **60 seconds max** on Hobby (matches `maxDuration = 60` ✓)
- Bandwidth: 100 GB/month (way more than a demo tool needs)
- Deployments: unlimited
- Custom domains: supported on Hobby

### .gitignore check
`.env*` is already in `.gitignore` — `.env.local` will NOT be committed ✓

### vercel.json
Not required — Next.js 15 is auto-detected. No custom config needed.

### Build command
Vercel auto-detects: `npm run build` → `next build` ✓

### Demo flow hardening
- Upload: drag-drop or click-to-browse
- Parse confirmation: post count + date range
- Dashboard: all 5 sections (hero, impressions, engagement, cadence, top posts)
- AI: click Analyze → loading → cards render
- No errors on live URL

### Known risk
If the Claude API call exceeds 60s (very rare with top-50 post trim and max_tokens 2048), user will see Analysis failed error with retry. Acceptable for demo — retry almost always succeeds.
