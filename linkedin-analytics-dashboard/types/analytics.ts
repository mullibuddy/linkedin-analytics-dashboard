// types/analytics.ts
// Core type contracts for LinkedIn Analytics Dashboard.
// All phases (parser, transforms, charts, AI) implement against these interfaces.

export interface LinkedInPost {
  date: string;              // Raw date string from CSV — parse with new Date() in dataTransforms.ts only
  impressions: number;
  uniqueImpressions: number;
  clicks: number;
  likes: number;
  comments: number;
  shares: number;
  follows: number;
  engagementRate: number;    // Raw value from CSV — may be 0.023 (decimal) or 2.3 (percent); normalize in Phase 2
  content: string;           // Empty string if not present in this export format
}

export type ExportFormat = 'creator' | 'standard';

export interface ParsedData {
  posts: LinkedInPost[];
  format: ExportFormat;
  warnings: string[];        // Non-blocking advisory messages (e.g., missing content column)
  parsedAt: number;          // Date.now() — for sessionStorage freshness check in Phase 2
}

// SummaryStats is defined here as a stub so Phase 1 imports compile.
// Phase 2 (dataTransforms.ts) populates this interface.
export interface SummaryStats {
  totalImpressions: number;
  avgEngagementRate: number;
  topPost: LinkedInPost;
  postCount: number;
}

// Phase 3: Chart data contracts
export interface ChartDataPoint {
  dateLabel: string;   // 'Mar 15' (daily) or 'Mar 9' (week-start label for weekly bucket)
  dateISO: string;     // 'YYYY-MM-DD' — used to match ReferenceDot to post.date
  impressions: number;
  content: string;     // Full content; truncate at display time in tooltip
}

export interface CadenceStats {
  postsPerWeek: number;
  bestDay: string;              // 'Monday', 'Tuesday', etc.
  avgDaysBetweenPosts: number;
  consistencyScore: number;     // 0–100 integer
  summary: string;              // Plain-English sentence
}
