import { describe, it, expect } from 'vitest';
import { parseLinkedInCSV } from '@/lib/csvParser';

// BOM character: U+FEFF
const BOM = '﻿';

// Minimal valid Creator Analytics CSV (5 posts — exactly the minimum required)
const VALID_CREATOR_CSV = [
  'Date,Impressions,Unique impressions,Clicks,Likes,Comments,Shares,Follows,Engagement rate,Post title',
  '2024-01-15,1200,900,45,30,8,5,3,0.073,"My first post about AI"',
  '2024-01-22,850,700,20,15,3,2,1,0.047,"Lessons from building in public"',
  '2024-01-29,2100,1500,90,80,20,15,8,0.100,"Why I quit my job"',
  '2024-02-05,650,500,10,8,1,0,0,0.029,"A quick hot take"',
  '2024-02-12,1800,1200,60,55,12,10,5,0.082,"The framework I use every week"',
].join('\n');

// Standard Post Analytics CSV — no 'Unique impressions' column (5 posts)
const VALID_STANDARD_CSV = [
  'Date,Impressions,Clicks,Likes,Comments,Shares,Follows,Engagement rate,Post title',
  '2024-01-15,1200,45,30,8,5,3,0.073,"My first post about AI"',
  '2024-01-22,850,20,15,3,2,1,0.047,"Lessons from building in public"',
  '2024-01-29,2100,90,80,20,15,8,0.100,"Why I quit my job"',
  '2024-02-05,650,10,8,1,0,0,0.029,"A quick hot take"',
  '2024-02-12,1800,60,55,12,10,5,0.082,"The framework I use every week"',
].join('\n');

// Creator CSV using 'Post date' alias instead of 'Date'
const POST_DATE_ALIAS_CSV = [
  'Post date,Impressions,Unique impressions,Clicks,Likes,Comments,Shares,Follows,Engagement rate,Post title',
  '2024-01-15,1200,900,45,30,8,5,3,0.073,"My first post about AI"',
  '2024-01-22,850,700,20,15,3,2,1,0.047,"Lessons from building in public"',
  '2024-01-29,2100,1500,90,80,20,15,8,0.100,"Why I quit my job"',
  '2024-02-05,650,500,10,8,1,0,0,0.029,"A quick hot take"',
  '2024-02-12,1800,1200,60,55,12,10,5,0.082,"The framework I use every week"',
].join('\n');

// Creator CSV using 'Engagement Rate (%)' alias
const ENGAGEMENT_RATE_ALIAS_CSV = [
  'Date,Impressions,Unique impressions,Clicks,Likes,Comments,Shares,Follows,Engagement Rate (%),Post title',
  '2024-01-15,1200,900,45,30,8,5,3,7.3,"My first post about AI"',
  '2024-01-22,850,700,20,15,3,2,1,4.7,"Lessons from building in public"',
  '2024-01-29,2100,1500,90,80,20,15,8,10.0,"Why I quit my job"',
  '2024-02-05,650,500,10,8,1,0,0,2.9,"A quick hot take"',
  '2024-02-12,1800,1200,60,55,12,10,5,8.2,"The framework I use every week"',
].join('\n');

// CSV with unrelated columns (not a LinkedIn export)
const GARBAGE_CSV = 'Name,Email,Phone\nJohn,john@test.com,555-1234\nJane,jane@test.com,555-5678';

describe('parseLinkedInCSV', () => {
  it('strips UTF-8 BOM so first column header is clean and date maps correctly', () => {
    const result = parseLinkedInCSV(BOM + VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.posts[0].date).toBe('2024-01-15');
    }
  });

  it('returns success with exactly 5 valid posts', () => {
    const result = parseLinkedInCSV(VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.posts).toHaveLength(5);
    }
  });

  it('returns error if fewer than 5 posts, mentioning date range', () => {
    // header + 4 data rows = 4 posts (below threshold)
    const shortCSV = VALID_CREATOR_CSV.split('\n').slice(0, 5).join('\n');
    const result = parseLinkedInCSV(shortCSV);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toMatch(/5 posts/i);
    }
  });

  it('detects creator format when Unique impressions column is present', () => {
    const result = parseLinkedInCSV(VALID_CREATOR_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.format).toBe('creator');
    }
  });

  it('returns error for unrecognized format, mentioning linkedin.com/analytics/creator', () => {
    const result = parseLinkedInCSV(GARBAGE_CSV);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('linkedin.com/analytics/creator');
    }
  });

  it('detects standard format when Unique impressions column is absent', () => {
    const result = parseLinkedInCSV(VALID_STANDARD_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.format).toBe('standard');
    }
  });

  it('resolves date via Post date alias', () => {
    const result = parseLinkedInCSV(POST_DATE_ALIAS_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.posts[0].date).toBe('2024-01-15');
    }
  });

  it('resolves engagementRate via Engagement Rate (%) alias', () => {
    const result = parseLinkedInCSV(ENGAGEMENT_RATE_ALIAS_CSV);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(typeof result.posts[0].engagementRate).toBe('number');
      expect(result.posts[0].engagementRate).toBeGreaterThan(0);
    }
  });
});
