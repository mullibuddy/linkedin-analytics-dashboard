'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import type { LinkedInPost } from '@/types/analytics';
import { normalizeEngagementRate } from '@/lib/dataTransforms';
import { cn } from '@/lib/utils';

interface TopPostsTableProps {
  byImpressions: LinkedInPost[];  // top 5, pre-sorted by impressions desc
  byEngagement: LinkedInPost[];   // top 5, pre-sorted by engagement rate desc
}

interface PostRowProps {
  rank: number;
  post: LinkedInPost;
  expandedId: string | null;
  onRowClick: (date: string) => void;
}

function MetricBadge({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
      {label} {value}
    </span>
  );
}

function PostRow({ rank, post, expandedId, onRowClick }: PostRowProps) {
  const isExpanded = expandedId === post.date;
  const truncated = post.content && post.content.length > 0
    ? (post.content.length > 60 ? post.content.slice(0, 60) + '...' : post.content)
    : 'No content available';
  const normalizedRate = normalizeEngagementRate(post.engagementRate);
  const formattedDate = format(parseISO(post.date), 'MMM d');

  return (
    <div
      className={cn(
        'border border-gray-100 rounded-lg mb-2 cursor-pointer hover:bg-gray-50 transition-colors',
        isExpanded && 'bg-gray-50 border-primary'
      )}
      onClick={() => onRowClick(post.date)}
    >
      <div className="p-3 flex items-start gap-3">
        <span className="text-xs font-bold text-gray-400 w-5 shrink-0 pt-0.5">#{rank}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs text-gray-400">{formattedDate}</span>
            <div className="flex gap-1 flex-wrap">
              <MetricBadge label="♥" value={post.likes} />
              <MetricBadge label="💬" value={post.comments} />
              <MetricBadge label="↗" value={post.shares} />
              <MetricBadge label="👆" value={post.clicks} />
            </div>
          </div>
          <p className="text-sm text-gray-700 truncate">{truncated}</p>
          <div className="flex gap-3 mt-1">
            <span className="text-xs text-gray-500">{post.impressions.toLocaleString()} impr.</span>
            <span className="text-xs text-gray-500">{normalizedRate.toFixed(1)}% eng.</span>
          </div>
        </div>
      </div>
      {isExpanded && (
        <div className="px-3 pb-3 border-t border-gray-100 pt-2">
          <p className="text-sm text-gray-700 whitespace-pre-wrap">
            {post.content || 'No content available for this post.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default function TopPostsTable({ byImpressions, byEngagement }: TopPostsTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function handleRowClick(postDate: string) {
    setExpandedId(prev => prev === postDate ? null : postDate);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Top 5 by Impressions
        </h3>
        {byImpressions.map((post, i) => (
          <PostRow
            key={post.date}
            rank={i + 1}
            post={post}
            expandedId={expandedId}
            onRowClick={handleRowClick}
          />
        ))}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Top 5 by Engagement Rate
        </h3>
        {byEngagement.map((post, i) => (
          <PostRow
            key={post.date}
            rank={i + 1}
            post={post}
            expandedId={expandedId}
            onRowClick={handleRowClick}
          />
        ))}
      </div>
    </div>
  );
}
