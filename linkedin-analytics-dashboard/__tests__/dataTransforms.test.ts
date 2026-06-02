import { describe, it, expect } from 'vitest';
import { normalizeEngagementRate, computeSummaryStats } from '@/lib/dataTransforms';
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
