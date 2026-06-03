import { describe, it, expect } from 'vitest';
import { normalizeEngagementRate, computeSummaryStats, prepareChartData, bucketByWeek, getTop10ByImpressions, computeCadenceStats, getTop5ByEngagementRate } from '@/lib/dataTransforms';
import type { LinkedInPost } from '@/types/analytics';

const FIXTURE_POSTS: LinkedInPost[] = [
  { date: '2024-01-15', impressions: 1200, uniqueImpressions: 900, clicks: 45, likes: 30, comments: 8, shares: 5, follows: 3, engagementRate: 0.073, content: 'My first post about AI' },
  { date: '2024-01-22', impressions: 850, uniqueImpressions: 700, clicks: 20, likes: 15, comments: 3, shares: 2, follows: 1, engagementRate: 0.047, content: 'Lessons from building in public' },
  { date: '2024-01-29', impressions: 2100, uniqueImpressions: 1500, clicks: 90, likes: 80, comments: 20, shares: 15, follows: 8, engagementRate: 0.100, content: 'Why I quit my job' },
  { date: '2024-02-05', impressions: 650, uniqueImpressions: 500, clicks: 10, likes: 8, comments: 1, shares: 0, follows: 0, engagementRate: 0.029, content: 'A quick hot take' },
  { date: '2024-02-12', impressions: 1800, uniqueImpressions: 1200, clicks: 60, likes: 55, comments: 12, shares: 10, follows: 5, engagementRate: 0.082, content: 'The framework I use every week' },
];

describe('normalizeEngagementRate', () => {
  it('converts decimal input (0.023) to percentage (~2.3)', () => {
    expect(normalizeEngagementRate(0.023)).toBeCloseTo(2.3, 1);
  });

  it('leaves already-percentage input (7.3) unchanged', () => {
    expect(normalizeEngagementRate(7.3)).toBeCloseTo(7.3, 1);
  });

  it('returns 0 for NaN input', () => {
    expect(normalizeEngagementRate(NaN)).toBe(0);
  });

  it('returns 0 for negative input', () => {
    expect(normalizeEngagementRate(-0.5)).toBe(0);
  });

  it('returns 0 for zero input', () => {
    expect(normalizeEngagementRate(0)).toBe(0);
  });
});

describe('computeSummaryStats', () => {
  it('returns correct totalImpressions (6600) for fixture posts', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.totalImpressions).toBe(6600);
  });

  it('returns correct postCount (5) for fixture posts', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.postCount).toBe(5);
  });

  it('identifies "Why I quit my job" as topPost (highest impressions: 2100)', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    expect(stats.topPost.content).toBe('Why I quit my job');
    expect(stats.topPost.impressions).toBe(2100);
  });

  it('returns avgEngagementRate as a percentage > 1 (not a raw decimal)', () => {
    const stats = computeSummaryStats(FIXTURE_POSTS);
    // Normalized rates: 7.3 + 4.7 + 10.0 + 2.9 + 8.2 = 33.1 / 5 = 6.62
    expect(stats.avgEngagementRate).toBeGreaterThan(1);
    expect(stats.avgEngagementRate).toBeCloseTo(6.62, 1);
  });

  it('returns zero-state without throwing for empty array', () => {
    expect(() => computeSummaryStats([])).not.toThrow();
    const stats = computeSummaryStats([]);
    expect(stats.totalImpressions).toBe(0);
    expect(stats.postCount).toBe(0);
    expect(stats.avgEngagementRate).toBe(0);
  });
});

// Large fixture: 31 posts spanning 8 weeks (one every 2 days, 2024-01-01 start)
const LARGE_FIXTURE_POSTS: LinkedInPost[] = Array.from({ length: 31 }, (_, i) => {
  const date = new Date(2024, 0, 1 + i * 2); // 2024-01-01 + 2 days each
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return {
    date: dateStr,
    impressions: 100 + (i * 61) % 1901, // vary 100–2000
    uniqueImpressions: 80,
    clicks: 5,
    likes: 3,
    comments: 1,
    shares: 0,
    follows: 0,
    engagementRate: 0.05,
    content: `Post number ${i + 1}`,
  };
});

// 11 posts fixture (FIXTURE_POSTS 5 + 6 synthetic)
const ELEVEN_POSTS: LinkedInPost[] = [
  ...FIXTURE_POSTS,
  { date: '2024-03-01', impressions: 500, uniqueImpressions: 400, clicks: 10, likes: 8, comments: 2, shares: 1, follows: 0, engagementRate: 0.04, content: 'Post 6' },
  { date: '2024-03-08', impressions: 300, uniqueImpressions: 250, clicks: 5, likes: 4, comments: 1, shares: 0, follows: 0, engagementRate: 0.03, content: 'Post 7' },
  { date: '2024-03-15', impressions: 1500, uniqueImpressions: 1100, clicks: 50, likes: 40, comments: 10, shares: 8, follows: 4, engagementRate: 0.07, content: 'Post 8' },
  { date: '2024-03-22', impressions: 750, uniqueImpressions: 600, clicks: 15, likes: 12, comments: 3, shares: 2, follows: 1, engagementRate: 0.05, content: 'Post 9' },
  { date: '2024-03-29', impressions: 2500, uniqueImpressions: 1800, clicks: 100, likes: 90, comments: 25, shares: 20, follows: 10, engagementRate: 0.11, content: 'Post 10' },
  { date: '2024-04-05', impressions: 400, uniqueImpressions: 320, clicks: 8, likes: 6, comments: 1, shares: 0, follows: 0, engagementRate: 0.03, content: 'Post 11' },
];

describe('prepareChartData', () => {
  it('returns [] for empty posts array', () => {
    expect(prepareChartData([])).toEqual([]);
  });

  it('returns ChartDataPoint[] sorted by date ascending for <= 30 posts', () => {
    const result = prepareChartData(FIXTURE_POSTS);
    expect(result.length).toBe(5);
    // Check ascending order
    for (let i = 1; i < result.length; i++) {
      expect(result[i].dateISO >= result[i - 1].dateISO).toBe(true);
    }
  });

  it('each point has correct dateLabel, dateISO, impressions, content for <= 30 posts', () => {
    const result = prepareChartData(FIXTURE_POSTS);
    // First post: 2024-01-15 -> 'Jan 15'
    expect(result[0].dateISO).toBe('2024-01-15');
    expect(result[0].dateLabel).toBe('Jan 15');
    expect(result[0].impressions).toBe(1200);
    expect(result[0].content).toBe('My first post about AI');
  });

  it('uses bucketByWeek path (fewer points than 31 inputs) when posts.length > 30', () => {
    const result = prepareChartData(LARGE_FIXTURE_POSTS);
    expect(result.length).toBeLessThan(LARGE_FIXTURE_POSTS.length);
  });
});

describe('bucketByWeek', () => {
  it('31-post fixture spanning 8 weeks returns fewer ChartDataPoints than input posts', () => {
    const result = bucketByWeek(LARGE_FIXTURE_POSTS);
    expect(result.length).toBeLessThan(LARGE_FIXTURE_POSTS.length);
  });

  it('each dateISO in a weekly bucket is a Monday (getDay === 1)', () => {
    const { parseISO, getDay } = require('date-fns');
    const result = bucketByWeek(LARGE_FIXTURE_POSTS);
    for (const point of result) {
      expect(getDay(parseISO(point.dateISO))).toBe(1);
    }
  });

  it('impressions for a bucket equals sum of all posts in that week', () => {
    const { parseISO, startOfWeek, format } = require('date-fns');
    const result = bucketByWeek(LARGE_FIXTURE_POSTS);
    // Manually bucket the first week and compare
    const firstBucketISO = result[0].dateISO;
    const weekTotal = LARGE_FIXTURE_POSTS.filter((p) => {
      const ws = startOfWeek(parseISO(p.date), { weekStartsOn: 1 });
      return format(ws, 'yyyy-MM-dd') === firstBucketISO;
    }).reduce((sum, p) => sum + p.impressions, 0);
    expect(result[0].impressions).toBe(weekTotal);
  });
});

describe('getTop10ByImpressions', () => {
  it('returns exactly 10 posts when given > 10 posts', () => {
    const result = getTop10ByImpressions(ELEVEN_POSTS);
    expect(result.length).toBe(10);
  });

  it('returned posts are sorted by impressions descending', () => {
    const result = getTop10ByImpressions(ELEVEN_POSTS);
    expect(result[0].impressions).toBeGreaterThanOrEqual(result[1].impressions);
  });

  it('returns all posts when given < 10 posts (FIXTURE_POSTS has 5)', () => {
    const result = getTop10ByImpressions(FIXTURE_POSTS);
    expect(result.length).toBe(5);
  });

  it('does not mutate the original array', () => {
    const copy = [...ELEVEN_POSTS];
    getTop10ByImpressions(ELEVEN_POSTS);
    expect(ELEVEN_POSTS[0].impressions).toBe(copy[0].impressions);
  });
});

describe('computeCadenceStats', () => {
  it('does not throw and returns consistencyScore 0 and non-empty summary for a single post', () => {
    const result = computeCadenceStats([FIXTURE_POSTS[0]]);
    expect(() => computeCadenceStats([FIXTURE_POSTS[0]])).not.toThrow();
    expect(result.consistencyScore).toBe(0);
    expect(result.summary.length).toBeGreaterThan(0);
  });

  it('does not throw for empty array', () => {
    expect(() => computeCadenceStats([])).not.toThrow();
  });

  it('computes correct postsPerWeek for FIXTURE_POSTS (5 posts, 28-day span = 1.3)', () => {
    const result = computeCadenceStats(FIXTURE_POSTS);
    // 5 posts / 28 days * 7 = 1.25 -> toFixed(1) = 1.3
    expect(result.postsPerWeek).toBe(parseFloat(((5 / 28) * 7).toFixed(1)));
  });

  it('returns a valid day name as bestDay for FIXTURE_POSTS', () => {
    const validDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const result = computeCadenceStats(FIXTURE_POSTS);
    expect(validDays).toContain(result.bestDay);
  });

  it('computes avgDaysBetweenPosts = 7.0 for FIXTURE_POSTS (4 gaps of 7 days each)', () => {
    const result = computeCadenceStats(FIXTURE_POSTS);
    expect(result.avgDaysBetweenPosts).toBe(7.0);
  });

  it('summary string contains bestDay value', () => {
    const result = computeCadenceStats(FIXTURE_POSTS);
    expect(result.summary).toContain(result.bestDay);
  });
});

describe('getTop5ByEngagementRate', () => {
  it('returns exactly 5 posts when given > 5 posts (ELEVEN_POSTS)', () => {
    const result = getTop5ByEngagementRate(ELEVEN_POSTS);
    expect(result.length).toBe(5);
  });

  it('returned posts are sorted by normalized engagement rate descending', () => {
    const result = getTop5ByEngagementRate(ELEVEN_POSTS);
    for (let i = 1; i < result.length; i++) {
      expect(normalizeEngagementRate(result[i - 1].engagementRate))
        .toBeGreaterThanOrEqual(normalizeEngagementRate(result[i].engagementRate));
    }
  });

  it('returns all 5 posts when given exactly 5 posts (FIXTURE_POSTS)', () => {
    const result = getTop5ByEngagementRate(FIXTURE_POSTS);
    expect(result.length).toBe(5);
  });

  it('returns all posts when given fewer than 5 posts', () => {
    const result = getTop5ByEngagementRate(FIXTURE_POSTS.slice(0, 3));
    expect(result.length).toBe(3);
  });

  it('does not mutate the original array', () => {
    const firstDateBefore = ELEVEN_POSTS[0].date;
    getTop5ByEngagementRate(ELEVEN_POSTS);
    expect(ELEVEN_POSTS[0].date).toBe(firstDateBefore);
  });

  it('sorts mixed decimal and percentage engagement rates correctly', () => {
    const mixedPosts: LinkedInPost[] = [
      { ...FIXTURE_POSTS[0], engagementRate: 0.05 },  // normalizes to 5.0
      { ...FIXTURE_POSTS[1], engagementRate: 8.0 },   // already a percentage: 8.0
      { ...FIXTURE_POSTS[2], engagementRate: 0.03 },  // normalizes to 3.0
    ];
    const result = getTop5ByEngagementRate(mixedPosts);
    expect(result[0].engagementRate).toBe(8.0);
    expect(result[1].engagementRate).toBe(0.05);
    expect(result[2].engagementRate).toBe(0.03);
  });
});
