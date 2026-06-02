import type { LinkedInPost, SummaryStats } from '@/types/analytics';

/**
 * Normalizes an engagement rate value to a human-readable percentage.
 *
 * LinkedIn exports engagement rate as a decimal (e.g. 0.023 means 2.3%).
 * This function detects the format and returns the percentage form.
 *
 * Rules:
 *   - Invalid / negative inputs → 0
 *   - value < 1  → multiply by 100 (decimal → percent)
 *   - value >= 1 → already a percentage, return as-is
 */
export function normalizeEngagementRate(value: number): number {
  if (!isFinite(value) || value < 0) return 0;
  return value < 1 ? value * 100 : value;
}

/**
 * Computes aggregate summary statistics from an array of LinkedIn posts.
 *
 * Engagement rates are normalized (via normalizeEngagementRate) before
 * averaging so the result is always a human-readable percentage (e.g. 6.62,
 * not 0.0662).
 */
export function computeSummaryStats(posts: LinkedInPost[]): SummaryStats {
  if (posts.length === 0) {
    return {
      totalImpressions: 0,
      avgEngagementRate: 0,
      topPost: {
        date: '',
        impressions: 0,
        uniqueImpressions: 0,
        clicks: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        follows: 0,
        engagementRate: 0,
        content: '',
      },
      postCount: 0,
    };
  }

  const totalImpressions = posts.reduce((sum, p) => sum + p.impressions, 0);

  const normalizedRates = posts.map((p) => normalizeEngagementRate(p.engagementRate));
  const avgEngagementRate =
    normalizedRates.reduce((sum, r) => sum + r, 0) / posts.length;

  const topPost = posts.reduce(
    (best, p) => (p.impressions > best.impressions ? p : best),
    posts[0],
  );

  return {
    totalImpressions,
    avgEngagementRate,
    topPost,
    postCount: posts.length,
  };
}
