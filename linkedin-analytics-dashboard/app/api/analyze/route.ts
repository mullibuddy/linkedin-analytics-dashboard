import Anthropic from '@anthropic-ai/sdk';
import { extractJSON } from '@/lib/extractJSON';
import type { LinkedInPost, SummaryStats } from '@/types/analytics';

export const maxDuration = 60;

const client = new Anthropic();

function buildPrompt(posts: LinkedInPost[], summaryStats: SummaryStats): string {
  const postsData = posts.map((p) => ({
    date: p.date,
    impressions: p.impressions,
    engagementRate: (p.engagementRate < 1 ? p.engagementRate * 100 : p.engagementRate).toFixed(1) + '%',
    likes: p.likes,
    comments: p.comments,
    shares: p.shares,
    content: p.content.slice(0, 150),
  }));

  return `You are a LinkedIn content strategist. Analyze the following post performance data and return a JSON analysis.

SUMMARY STATS:
- Total posts: ${summaryStats.postCount}
- Total impressions: ${summaryStats.totalImpressions.toLocaleString()}
- Average engagement rate: ${summaryStats.avgEngagementRate.toFixed(1)}%
- Top post: "${summaryStats.topPost.content.slice(0, 80)}"

POSTS DATA:
${JSON.stringify(postsData, null, 2)}

Return ONLY a valid JSON object — no markdown, no explanation, no code fences. The JSON must exactly match this structure:

{
  "performanceAnalysis": {
    "topThemes": [
      {
        "theme": "theme name",
        "insight": "why this theme performs well",
        "supportingData": "cite specific post: date and impressions count"
      }
    ],
    "engagementPatterns": "describe patterns in what drives engagement",
    "whatFellFlat": "describe content that underperformed and why",
    "hiddenWins": [
      {
        "postContent": "excerpt of an underrated post",
        "whyItMatters": "why this post deserves more attention"
      }
    ]
  },
  "recommendations": {
    "nextThreePosts": [
      {
        "hook": "write the actual first sentence of the post, not a description of it",
        "angle": "the unique angle or framing",
        "whyItWillWork": "data-backed reason this will perform well"
      }
    ],
    "optimalSchedule": {
      "bestDays": ["Monday", "Wednesday"],
      "recommendedFrequency": "3x per week",
      "increaseOrMaintain": "increase"
    },
    "oneThingToStop": "one specific behavior to stop immediately",
    "formatTip": "one actionable format or structure recommendation"
  }
}`;
}

export async function POST(request: Request) {
  try {
    const { posts, summaryStats } = await request.json();
    const trimmedPosts = (posts as LinkedInPost[]).slice(0, 50);

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: buildPrompt(trimmedPosts, summaryStats) }],
    });

    const rawText = message.content[0].type === 'text' ? message.content[0].text : '';
    if (!rawText) throw new Error('Unexpected response format from Claude');

    const parsed = JSON.parse(extractJSON(rawText));
    return Response.json(parsed);
  } catch (error) {
    console.error('[analyze] Error:', error);
    return Response.json(
      { error: 'Analysis failed. Please try again.' },
      { status: 500 }
    );
  }
}
