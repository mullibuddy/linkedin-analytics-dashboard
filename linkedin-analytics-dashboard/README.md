# LinkedIn Analytics Dashboard

A personal analytics tool that turns your LinkedIn CSV export into visual performance charts and AI-powered content strategy recommendations — built as part of the [Vibe Built](https://www.linkedin.com/in/briansaporito/) series.

## What It Does

- Upload your LinkedIn analytics CSV and instantly see your content performance
- Impressions trend line chart with your top 3 posts highlighted
- Engagement breakdown bar chart (likes, comments, shares, clicks)
- Posting cadence analysis (best day, consistency score, posts per week)
- Top 5 posts ranked by impressions and engagement rate
- AI analysis via Claude that identifies your top themes, what fell flat, hidden wins, and gives you 3 ready-to-write post ideas with actual opening hooks

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/mullibuddy/linkedin-analytics-dashboard.git
cd linkedin-analytics-dashboard/linkedin-analytics-dashboard
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add your Anthropic API key

Create a `.env.local` file in the `linkedin-analytics-dashboard/` directory:

```
ANTHROPIC_API_KEY=your_key_here
```

Get a key at [console.anthropic.com](https://console.anthropic.com). The AI analysis costs a few cents per run.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Getting Your LinkedIn CSV

1. Go to LinkedIn → Analytics & tools → Export LinkedIn data
2. Request a "Creator Analytics" or "Content" export
3. Download the CSV and upload it to the app

> The app handles Creator Analytics format with columns for impressions, engagement rate, likes, comments, shares, and clicks.

## Tech Stack

- [Next.js 15](https://nextjs.org) — App Router
- [Tailwind CSS v4](https://tailwindcss.com) — styling
- [Recharts](https://recharts.org) — charts
- [PapaParse](https://www.papaparse.com) — CSV parsing
- [Anthropic SDK](https://www.npmjs.com/package/@anthropic-ai/sdk) — Claude AI analysis
- [date-fns](https://date-fns.org) — date calculations

## Running Tests

```bash
npm run test:run
```

45 unit tests covering CSV parsing, data transforms, and the JSON extraction utility.
