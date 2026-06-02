// lib/csvParser.ts
// Pure function — no React imports. Unit-testable without browser environment.
import Papa from 'papaparse';
import type { LinkedInPost, ExportFormat } from '@/types/analytics';

export type ParseResult =
  | { success: true; posts: LinkedInPost[]; format: ExportFormat; warnings: string[] }
  | { success: false; error: string };

function stripBOM(text: string): string {
  return text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
}

const COLUMN_MAP = {
  date: ['Date', 'Post date', 'Published date', 'Created date'],
  impressions: ['Impressions', 'Total impressions'],
  uniqueImpressions: ['Unique impressions'],
  clicks: ['Clicks', 'Link clicks'],
  likes: ['Likes', 'Reactions'],
  comments: ['Comments'],
  shares: ['Shares', 'Reposts'],
  follows: ['Follows', 'New followers from post'],
  engagementRate: ['Engagement rate', 'Engagement Rate (%)'],
  content: ['Post title', 'Content', 'Post content', 'Title'],
} as const;

type CanonicalKey = keyof typeof COLUMN_MAP;

function buildAliasMapper(headers: string[]): Record<CanonicalKey, string | null> {
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase());

  const result = {} as Record<CanonicalKey, string | null>;

  for (const [canonical, aliases] of Object.entries(COLUMN_MAP) as [CanonicalKey, readonly string[]][]) {
    const match = aliases.find(alias =>
      normalizedHeaders.includes(alias.trim().toLowerCase())
    );
    if (match) {
      const idx = normalizedHeaders.indexOf(match.trim().toLowerCase());
      result[canonical] = headers[idx];
    } else {
      result[canonical] = null;
    }
  }

  return result;
}

export function parseLinkedInCSV(csvText: string): ParseResult {
  const clean = stripBOM(csvText);

  const { data, errors, meta } = Papa.parse<Record<string, unknown>>(clean, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  });

  if (errors.length > 0 && data.length === 0) {
    return { success: false, error: 'Failed to parse CSV. Check that the file is not corrupted.' };
  }

  const headers = meta.fields ?? [];
  const aliasMap = buildAliasMapper(headers);

  if (!aliasMap.date || !aliasMap.impressions) {
    return {
      success: false,
      error:
        "We couldn't map this file to a LinkedIn analytics export. Try exporting from linkedin.com/analytics/creator and upload again.",
    };
  }

  if (data.length < 5) {
    return {
      success: false,
      error:
        'We need at least 5 posts to generate a meaningful analysis. Export a longer date range and try again.',
    };
  }

  const format: ExportFormat = aliasMap.uniqueImpressions ? 'creator' : 'standard';

  const warnings: string[] = [];
  const emptyContentCount = data.filter(
    row => !aliasMap.content || !row[aliasMap.content]
  ).length;
  if (emptyContentCount > data.length * 0.5) {
    warnings.push(
      'Most posts are missing content text. For AI analysis, export from linkedin.com/analytics/creator which includes full post content.'
    );
  }

  const posts: LinkedInPost[] = data.map(row => ({
    date: aliasMap.date ? String(row[aliasMap.date] ?? '') : '',
    impressions: aliasMap.impressions ? Number(row[aliasMap.impressions] ?? 0) : 0,
    uniqueImpressions: aliasMap.uniqueImpressions ? Number(row[aliasMap.uniqueImpressions] ?? 0) : 0,
    clicks: aliasMap.clicks ? Number(row[aliasMap.clicks] ?? 0) : 0,
    likes: aliasMap.likes ? Number(row[aliasMap.likes] ?? 0) : 0,
    comments: aliasMap.comments ? Number(row[aliasMap.comments] ?? 0) : 0,
    shares: aliasMap.shares ? Number(row[aliasMap.shares] ?? 0) : 0,
    follows: aliasMap.follows ? Number(row[aliasMap.follows] ?? 0) : 0,
    engagementRate: aliasMap.engagementRate ? Number(row[aliasMap.engagementRate] ?? 0) : 0,
    content: aliasMap.content ? String(row[aliasMap.content] ?? '') : '',
  }));

  return { success: true, posts, format, warnings };
}
