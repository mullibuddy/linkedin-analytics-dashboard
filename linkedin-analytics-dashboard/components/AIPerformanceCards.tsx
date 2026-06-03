'use client';

import type { PerformanceAnalysis } from '@/types/analysis';

interface AIPerformanceCardsProps {
  analysis: PerformanceAnalysis;
}

export default function AIPerformanceCards({ analysis }: AIPerformanceCardsProps) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Performance Analysis</h2>

      <div className="grid gap-4 md:grid-cols-3">
        {analysis.topThemes.map((theme) => (
          <div
            key={theme.theme}
            className="bg-white rounded-xl border border-gray-100 shadow-sm p-5"
          >
            <p className="font-semibold text-gray-900 mb-1">{theme.theme}</p>
            <p className="text-sm text-gray-600 mb-3">{theme.insight}</p>
            <span className="inline-block bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full">
              {theme.supportingData}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 mt-4">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
            Engagement Patterns
          </p>
          <p className="text-sm text-gray-700">{analysis.engagementPatterns}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
            What Fell Flat
          </p>
          <p className="text-sm text-gray-700">{analysis.whatFellFlat}</p>
        </div>

        {analysis.hiddenWins.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              Hidden Wins
            </p>
            <div className="flex flex-col gap-3">
              {analysis.hiddenWins.map((win, i) => (
                <div key={i}>
                  <p className="text-sm text-gray-500 italic mb-1">&ldquo;{win.postContent}&rdquo;</p>
                  <p className="text-sm text-gray-700">{win.whyItMatters}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
