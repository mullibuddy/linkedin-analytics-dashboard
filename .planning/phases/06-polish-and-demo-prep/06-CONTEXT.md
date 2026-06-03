---
phase: 6
slug: polish-and-demo-prep
created: 2026-06-03
---

# Phase 6 Context

## Goal
The dashboard looks polished on mobile and the end-to-end demo flow works without surprises on the deployed URL.

## Requirements
- **TECH-05**: Dashboard is mobile responsive — charts full width, table collapses to cards

## Success Criteria
1. On a mobile viewport (375px), charts render full width and the top posts table is a single-column card list
2. The complete demo flow (upload CSV → confirm → dashboard → Analyze → loading → results) completes without errors on the Vercel deployment URL

## What's Already Done (Phase 1–5)
- All charts use `ResponsiveContainer width="100%"` — already full width on mobile ✓
- TopPostsTable uses `grid grid-cols-1 md:grid-cols-2` — already single column on mobile ✓
- AI cards use `md:grid-cols-3` — already collapse on mobile ✓
- HeroStats and CadenceSection use `grid-cols-2 md:grid-cols-4` — 2 columns on mobile ✓
- `.env.local` is in `.gitignore` (`.env*` pattern) ✓
- `maxDuration = 60` matches Vercel Hobby 60s limit ✓

## Only Fix Needed for Mobile
`app/dashboard/page.tsx` has `p-8` on the `<main>` element — 32px side padding makes content too narrow on 375px screens.
Fix: `px-4 py-6 md:p-8`

## Deployment Path
Vercel CLI (`npx vercel --prod`) — no GitHub required for a demo tool.
ANTHROPIC_API_KEY must be added as a Vercel environment variable after first deploy, then re-deployed.

## Plans
- **06-01**: Mobile fix + build verify (auto)
- **06-02**: Vercel deploy + env var setup + human demo flow verification (human checkpoint)
