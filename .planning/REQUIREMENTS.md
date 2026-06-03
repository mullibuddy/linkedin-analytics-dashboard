# Requirements: LinkedIn Analytics Dashboard

**Defined:** 2026-06-01
**Core Value:** The moment Claude calls out a specific, data-backed pattern from the user's own posts — and gives them a concrete hook to write next — is what this tool exists to deliver.

## v1 Requirements

### Data Ingestion

- [x] **INGST-01**: User can upload a LinkedIn analytics CSV via drag-and-drop or file browse
- [x] **INGST-02**: App detects Creator Analytics and Standard Post Analytics export formats automatically via column alias mapping
- [x] **INGST-03**: App strips UTF-8 BOM from CSV before parsing to prevent first-column corruption
- [x] **INGST-04**: Parse confirmation shows post count, date range covered, and key columns detected
- [x] **INGST-05**: Clear error shown if CSV format is unrecognized, with instructions to try the other export method
- [x] **INGST-06**: Clear error shown if fewer than 5 posts are detected

### Dashboard — Stats & Charts

- [x] **DASH-01**: Hero stats bar shows total impressions, average engagement rate (%), best performing post, and post count
- [x] **DASH-02**: Impressions over time displayed as a line chart with hover tooltip (date + impressions + truncated content)
- [x] **DASH-03**: Top 3 performing posts marked with a distinct dot on the impressions chart
- [x] **DASH-04**: If more than 30 posts, chart aggregates by week for readability
- [x] **DASH-05**: Engagement breakdown displayed as a grouped bar chart for top 10 posts (likes, comments, shares, clicks)
- [x] **DASH-06**: Top posts table shows top 5 by impressions and top 5 by engagement rate as two side-by-side ranked lists
- [x] **DASH-07**: Each post row in the table shows rank, date, truncated content (60 chars), impressions, engagement rate, and metric badges
- [x] **DASH-08**: Clicking a post in the table expands it to show full content
- [x] **DASH-09**: Cadence analysis shows posts per week bar chart, best performing day, avg days between posts, and consistency score
- [x] **DASH-10**: Cadence section includes a plain-English summary sentence

### AI Analysis

- [ ] **AI-01**: "Analyze My Content" button appears after successful CSV parse — does not auto-trigger
- [ ] **AI-02**: Clicking Analyze sends parsed data (top 50 posts) and summary stats to Claude via a Next.js API route
- [ ] **AI-03**: API route includes extractJSON() wrapper to handle markdown-fenced Claude responses
- [ ] **AI-04**: API route sets maxDuration = 60 to handle Claude latency
- [ ] **AI-05**: Animated loading sequence plays while Claude call is in-flight
- [ ] **AI-06**: Performance analysis renders as cards: top themes (3), engagement patterns, what fell flat, hidden wins
- [ ] **AI-07**: Recommendations render as cards: next 3 posts with hook + angle + rationale, optimal schedule, one thing to stop, format tip
- [ ] **AI-08**: If Claude API fails, dashboard data remains visible and a retry button appears for the AI section only

### Technical Foundation

- [x] **TECH-01**: Engagement rate normalized from decimal to percentage in dataTransforms.ts
- [x] **TECH-02**: Parsed CSV data passed from upload page to dashboard via sessionStorage
- [x] **TECH-03**: Dashboard page redirects to upload if sessionStorage data is missing
- [x] **TECH-04**: All chart and interactive components use 'use client' directive; Anthropic SDK is server-only
- [ ] **TECH-05**: Dashboard is mobile responsive — charts full width, table collapses to cards

## v2 Requirements

### Future Features

- **V2-01**: Competitor benchmarking against industry averages
- **V2-02**: Content calendar generator from AI recommendations
- **V2-03**: Multi-platform CSV support (Instagram, TikTok)
- **V2-04**: Follower growth chart overlay
- **V2-05**: Weekly email digest
- **V2-06**: Save and compare two date ranges side-by-side

## Out of Scope

| Feature | Reason |
|---------|--------|
| LinkedIn OAuth / Live API | No API key needed — CSV export is the data source; avoids OAuth complexity |
| Auth / multi-user accounts | Personal single-user tool; login adds friction with no benefit for this use case |
| Database persistence | sessionStorage is sufficient; no server-side storage needed for a demo tool |
| Streaming JSON from Claude | Partial JSON causes parse errors; loading animation achieves the same demo feel without the complexity |
| PDF / image export | Out of scope for v1; copy-to-clipboard is the stretch goal if time allows |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| INGST-01 | Phase 1 | Complete |
| INGST-02 | Phase 1 | Complete |
| INGST-03 | Phase 1 | Complete |
| INGST-04 | Phase 1 | Complete |
| INGST-05 | Phase 1 | Complete |
| INGST-06 | Phase 1 | Complete |
| TECH-01 | Phase 2 | Complete |
| TECH-02 | Phase 2 | Complete |
| TECH-03 | Phase 2 | Complete |
| DASH-01 | Phase 2 | Complete |
| DASH-02 | Phase 3 | Complete |
| DASH-03 | Phase 3 | Complete |
| DASH-04 | Phase 3 | Complete |
| DASH-05 | Phase 3 | Complete |
| DASH-09 | Phase 3 | Complete |
| DASH-10 | Phase 3 | Complete |
| TECH-04 | Phase 3 | Complete |
| DASH-06 | Phase 4 | Complete |
| DASH-07 | Phase 4 | Complete |
| DASH-08 | Phase 4 | Complete |
| AI-01 | Phase 5 | Pending |
| AI-02 | Phase 5 | Pending |
| AI-03 | Phase 5 | Pending |
| AI-04 | Phase 5 | Pending |
| AI-05 | Phase 5 | Pending |
| AI-06 | Phase 5 | Pending |
| AI-07 | Phase 5 | Pending |
| AI-08 | Phase 5 | Pending |
| TECH-05 | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 29 total
- Mapped to phases: 29
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-01*
*Last updated: 2026-06-01 after roadmap creation (traceability confirmed)*
