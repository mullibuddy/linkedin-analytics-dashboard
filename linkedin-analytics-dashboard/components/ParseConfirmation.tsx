'use client';

import { CheckCircle, AlertTriangle } from 'lucide-react';
import type { LinkedInPost, ExportFormat } from '@/types/analytics';

interface ParseConfirmationProps {
  posts: LinkedInPost[];
  format: ExportFormat;
  warnings: string[];
  onContinue: () => void;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ParseConfirmation({
  posts,
  format,
  warnings,
  onContinue,
}: ParseConfirmationProps) {
  const validDates = posts
    .map(p => new Date(p.date))
    .filter(d => !isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());

  const earliest = validDates[0];
  const latest = validDates[validDates.length - 1];

  const formatLabel = format === 'creator' ? 'Creator Analytics' : 'Standard Post Analytics';

  const dateRange =
    earliest && latest
      ? `${formatDate(earliest)} to ${formatDate(latest)}`
      : 'unknown date range';

  return (
    <div className="space-y-4">
      {/* Main confirmation banner */}
      <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
        <CheckCircle className="w-5 h-5 text-positive mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="font-medium text-green-800">
            Found {posts.length} posts from {dateRange}. Ready to analyze.
          </p>
          <p className="text-sm text-green-700 mt-0.5">
            Format detected: {formatLabel}
          </p>
        </div>
      </div>

      {/* Non-blocking warnings */}
      {warnings.map((warning, i) => (
        <div key={i} className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-800">{warning}</p>
        </div>
      ))}

      {/* Continue button */}
      <button
        onClick={onContinue}
        className="w-full py-3 px-6 bg-primary text-white font-medium rounded-xl hover:bg-blue-600 transition-colors duration-200"
      >
        Continue to Dashboard
      </button>
    </div>
  );
}
