import type { LinkedInPost, SummaryStats, ChartDataPoint, CadenceStats } from '@/types/analytics';
import { parseISO, startOfWeek, differenceInDays, getDay, format } from 'date-fns';

// Internal type — not exported
interface WeeklyBucket {
  weekStart: Date;
  posts: LinkedInPost[];
  totalImpressions: number;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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

/**
 * Buckets a sorted array of LinkedInPost objects into Monday-anchored weekly
 * ChartDataPoints, summing impressions per week.
 *
 * Input must already be sorted ascending by date.
 */
export function bucketByWeek(sortedPosts: LinkedInPost[]): ChartDataPoint[] {
  const buckets = new Map<string, WeeklyBucket>();

  for (const post of sortedPosts) {
    const weekStart = startOfWeek(parseISO(post.date), { weekStartsOn: 1 });
    const key = format(weekStart, 'yyyy-MM-dd');
    const existing = buckets.get(key);
    if (existing) {
      existing.posts.push(post);
      existing.totalImpressions += post.impressions;
    } else {
      buckets.set(key, { weekStart, posts: [post], totalImpressions: post.impressions });
    }
  }

  return Array.from(buckets.values()).map((bucket) => ({
    dateLabel: format(bucket.weekStart, 'MMM d'),
    dateISO: format(bucket.weekStart, 'yyyy-MM-dd'),
    impressions: bucket.totalImpressions,
    content: `${bucket.posts.length} posts this week`,
  }));
}

/**
 * Prepares chart-ready data from an array of LinkedIn posts.
 *
 * - For 0 posts: returns []
 * - For <= 30 posts: maps each post to a daily ChartDataPoint sorted ascending
 * - For > 30 posts: delegates to bucketByWeek for weekly aggregation
 */
export function prepareChartData(posts: LinkedInPost[]): ChartDataPoint[] {
  if (posts.length === 0) return [];

  const sorted = [...posts].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime(),
  );

  if (sorted.length > 30) {
    return bucketByWeek(sorted);
  }

  return sorted.map((p) => ({
    dateLabel: format(parseISO(p.date), 'MMM d'),
    dateISO: p.date,
    impressions: p.impressions,
    content: p.content,
  }));
}

/**
 * Returns the top 10 posts by impressions (descending), or all posts if fewer
 * than 10. Does not mutate the original array.
 */
export function getTop10ByImpressions(posts: LinkedInPost[]): LinkedInPost[] {
  return [...posts].sort((a, b) => b.impressions - a.impressions).slice(0, 10);
}

/**
 * Returns the top 5 posts by normalized engagement rate (descending).
 * normalizeEngagementRate is applied during sort comparison — the
 * engagementRate value on LinkedInPost is NOT mutated (Phase 2 decision:
 * normalizedRates computed inline, posts remain read-only).
 * Does not mutate the input array (spread copy before sort).
 */
export function getTop5ByEngagementRate(posts: LinkedInPost[]): LinkedInPost[] {
  return [...posts]
    .sort((a, b) => normalizeEngagementRate(b.engagementRate) - normalizeEngagementRate(a.engagementRate))
    .slice(0, 5);
}

/**
 * Computes cadence statistics from an array of LinkedIn posts.
 *
 * Returns postsPerWeek, bestDay, avgDaysBetweenPosts, consistencyScore (0–100),
 * and a plain-English summary.
 */
export function computeCadenceStats(posts: LinkedInPost[]): CadenceStats {
  if (posts.length < 2) {
    return {
      postsPerWeek: posts.length,
      bestDay: 'Unknown',
      avgDaysBetweenPosts: 0,
      consistencyScore: 0,
      summary: 'Not enough data to analyze cadence.',
    };
  }

  const sorted = [...posts].sort(
    (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime(),
  );

  const firstDate = parseISO(sorted[0].date);
  const lastDate = parseISO(sorted[sorted.length - 1].date);
  const totalDays = Math.max(differenceInDays(lastDate, firstDate), 1);
  const postsPerWeek = parseFloat(((sorted.length / totalDays) * 7).toFixed(1));

  // Best day by average impressions
  const impressionsByDay = new Array(7).fill(0);
  const countByDay = new Array(7).fill(0);
  for (const post of sorted) {
    const day = getDay(parseISO(post.date));
    impressionsByDay[day] += post.impressions;
    countByDay[day]++;
  }
  const avgByDay = impressionsByDay.map((total, i) =>
    countByDay[i] > 0 ? total / countByDay[i] : 0,
  );
  const bestDayIndex = avgByDay.indexOf(Math.max(...avgByDay));
  const bestDay = DAY_NAMES[bestDayIndex];

  // Average days between consecutive posts
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push(differenceInDays(parseISO(sorted[i].date), parseISO(sorted[i - 1].date)));
  }
  const meanGap = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
  const avgDaysBetweenPosts = parseFloat(meanGap.toFixed(1));

  // Consistency score via coefficient of variation
  let consistencyScore = 0;
  if (gaps.length > 0 && meanGap > 0) {
    const variance = gaps.reduce((sum, g) => sum + Math.pow(g - meanGap, 2), 0) / gaps.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / meanGap;
    consistencyScore = Math.round(Math.max(0, Math.min(100, 100 - cv * 100)));
  }

  const stats: CadenceStats = {
    postsPerWeek,
    bestDay,
    avgDaysBetweenPosts,
    consistencyScore,
    summary: '',
  };

  stats.summary = buildCadenceSummary(stats);
  return stats;
}

function buildCadenceSummary(s: CadenceStats): string {
  let frequency: string;
  if (s.postsPerWeek >= 2) {
    frequency = `You post about ${s.postsPerWeek}x per week`;
  } else {
    const days = Math.round(s.avgDaysBetweenPosts);
    frequency = days <= 7
      ? 'You post about once per week'
      : `You post about once every ${days} days`;
  }

  let consistency: string;
  if (s.consistencyScore >= 70) {
    consistency = 'with strong consistency';
  } else if (s.consistencyScore >= 40) {
    consistency = 'with moderate consistency';
  } else {
    consistency = 'with irregular spacing';
  }

  return `${frequency} ${consistency} — ${s.bestDay}s tend to be your best day to publish.`;
}
