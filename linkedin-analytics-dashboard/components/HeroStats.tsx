'use client';

import type { SummaryStats } from '@/types/analytics';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string;
  small?: boolean;
}

function StatCard({ label, value, small }: StatCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className={cn('font-bold text-gray-900', small ? 'text-sm' : 'text-xl')}>{value}</p>
    </div>
  );
}

interface HeroStatsProps {
  stats: SummaryStats;
}

export default function HeroStats({ stats }: HeroStatsProps) {
  let topPostTitle: string;
  if (stats.topPost.content && stats.topPost.content.length > 0) {
    topPostTitle =
      stats.topPost.content.length > 60
        ? stats.topPost.content.slice(0, 60) + '...'
        : stats.topPost.content;
  } else {
    topPostTitle = 'No content available';
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <StatCard label="Total Impressions" value={stats.totalImpressions.toLocaleString()} />
      <StatCard label="Avg Engagement" value={stats.avgEngagementRate.toFixed(1) + '%'} />
      <StatCard label="Top Post" value={topPostTitle} small={true} />
      <StatCard label="Post Count" value={stats.postCount.toString()} />
    </div>
  );
}
