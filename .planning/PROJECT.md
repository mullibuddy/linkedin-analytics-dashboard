# LinkedIn Analytics Dashboard

## What This Is

A personal LinkedIn analytics dashboard that turns a raw CSV export into a visual performance breakdown and AI-generated content strategy. Users upload their LinkedIn analytics CSV, see charts and summary stats built from their real data, then trigger a Claude-powered analysis that identifies what worked, what didn't, and gives them three specific post ideas to act on.

## Core Value

The moment Claude calls out a specific, data-backed pattern — "your posts about AI outperformed everything else by 3x" — is what this tool exists to deliver. Every other feature is scaffolding for that moment.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can upload a LinkedIn analytics CSV via drag-and-drop or file browser
- [ ] App detects Creator Analytics and standard export formats automatically
- [ ] Parse confirmation shows post count, date range, and key columns found
- [ ] Hero stats bar shows total impressions, avg engagement rate, best post, post count
- [ ] Impressions over time rendered as a line chart with hover tooltips and top-3 markers
- [ ] Engagement breakdown rendered as a grouped bar chart for top 10 posts by impressions
- [ ] Top posts table shows top 5 by impressions and top 5 by engagement rate, with expand-to-full
- [ ] Cadence analysis shows posts per week, best day, avg days between posts, consistency score
- [ ] "Analyze My Content" button triggers the Claude API call after CSV is parsed
- [ ] Claude returns structured JSON analysis covering themes, engagement patterns, hidden wins, and flat content
- [ ] Claude returns forward-looking recommendations: 3 post ideas with hooks, optimal schedule, one thing to stop, format tip
- [ ] AI analysis sections show animated loading sequence while Claude call is in-flight
- [ ] Dashboard is mobile responsive — charts full width, table collapses to cards
- [ ] Clear error states for unrecognized CSV format, too few posts, and Claude API failure

### Out of Scope

- Real-time LinkedIn API integration — CSV export is the data source, no OAuth or API keys required
- Multi-user / auth system — single user, personal tool, no login
- Database persistence — data lives in sessionStorage, nothing saved server-side
- v2 features (competitor benchmarking, content calendar, multi-platform, follower overlay, email digest, compare periods) — explicitly deferred per spec

## Context

- Part of the "Vibe Built" series — Week 4 build, demo recorded for LinkedIn. The demo flow matters: upload → confirm → click Analyze → watch AI stream. This isn't just a functional tool, it's a showcase build.
- Two LinkedIn CSV export formats exist: Creator Analytics (linkedin.com/analytics/creator, most detailed) and Standard Post Analytics. The column names differ; the parser must handle both via alias mapping.
- Claude API call returns JSON (not streamed text). Loading animation plays while waiting; full analysis renders all at once when JSON is complete (Option A).
- User has real LinkedIn analytics CSV data available for testing throughout development.
- Target audience is content creators — the AI output must be specific and honest, referencing actual post numbers and themes, not generic LinkedIn advice.

## Constraints

- **Tech Stack**: Next.js App Router (TypeScript), Recharts, PapaParse, Anthropic SDK — locked per spec
- **Package Manager**: npm
- **Project Structure**: Scaffolded as a subdirectory `linkedin-analytics-dashboard/` inside the current working directory
- **No Backend Database**: All processing is client-side (CSV parse) or server-side via Next.js API route (Claude call). No external data APIs.
- **API Key**: `ANTHROPIC_API_KEY` only — no other secrets needed
- **Demo Readiness**: Must be clean and demo-able with real data by end of build

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Option A for AI response (full JSON, no streaming) | Streaming JSON produces garbled partial output; animated loading sequence provides the "watching it work" feel without the complexity | — Pending |
| sessionStorage for CSV data between pages | Simple, no backend required, sufficient for single-user demo tool | — Pending |
| PapaParse for CSV parsing | Handles delimiter detection, header mapping, encoding — battle-tested | — Pending |
| Recharts for charts | React-native, composable, good hover/tooltip support | — Pending |
| Subdirectory scaffold (linkedin-analytics-dashboard/) | Keeps spec file separate from code in the working directory | — Pending |

---
*Last updated: 2026-06-01 after initialization*
