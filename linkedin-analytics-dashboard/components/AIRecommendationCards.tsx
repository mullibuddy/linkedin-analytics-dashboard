'use client';

import type { Recommendations } from '@/types/analysis';

interface AIRecommendationCardsProps {
  recommendations: Recommendations;
}

export default function AIRecommendationCards({ recommendations }: AIRecommendationCardsProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Recommendations</h2>

      <div className="grid gap-4 md:grid-cols-3">
        {recommendations.nextThreePosts.map((post, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-gray-100 shadow-sm p-5"
          >
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              Post Idea {i + 1}
            </p>
            <p className="font-semibold text-gray-900 text-sm mb-2">{post.hook}</p>
            <p className="text-sm text-gray-600 mb-2">{post.angle}</p>
            <p className="text-xs text-gray-400 italic">{post.whyItWillWork}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3 mt-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
            Optimal Schedule
          </p>
          <p className="text-sm text-gray-700 font-medium mb-1">
            {recommendations.optimalSchedule.bestDays.join(' + ')}
          </p>
          <p className="text-sm text-gray-700 mb-1">{recommendations.optimalSchedule.recommendedFrequency}</p>
          <p className="text-sm text-gray-600">{recommendations.optimalSchedule.increaseOrMaintain}</p>
        </div>

        <div className="bg-rose-50 rounded-xl border border-rose-100 shadow-sm p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
            One Thing To Stop
          </p>
          <p className="text-sm text-gray-700">{recommendations.oneThingToStop}</p>
        </div>

        <div className="bg-green-50 rounded-xl border border-green-100 shadow-sm p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
            Format Tip
          </p>
          <p className="text-sm text-gray-700">{recommendations.formatTip}</p>
        </div>
      </div>
    </div>
  );
}
