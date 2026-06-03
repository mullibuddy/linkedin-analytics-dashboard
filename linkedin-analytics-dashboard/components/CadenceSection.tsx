'use client';

import type { CadenceStats } from '@/types/analytics';

interface CadenceSectionProps {
  stats: CadenceStats;
}

export default function CadenceSection({ stats }: CadenceSectionProps) {
  return (
    <>
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Posting Cadence</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500">Posts / Week</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {stats.postsPerWeek.toFixed(1)}
          </p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500">Best Day</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.bestDay}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500">Avg Days Between Posts</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {stats.avgDaysBetweenPosts.toFixed(1)}
          </p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500">Consistency Score</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {stats.consistencyScore}/100
          </p>
        </div>
      </div>
      <p className="text-gray-600 text-sm">{stats.summary}</p>
    </>
  );
}
