'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { ParsedData } from '@/types/analytics';
import type { AnalysisResponse } from '@/types/analysis';
import { computeSummaryStats, prepareChartData, getTop10ByImpressions, computeCadenceStats, getTop5ByEngagementRate } from '@/lib/dataTransforms';
import HeroStats from '@/components/HeroStats';
import ImpressionsChart from '@/components/ImpressionsChart';
import EngagementChart from '@/components/EngagementChart';
import CadenceSection from '@/components/CadenceSection';
import TopPostsTable from '@/components/TopPostsTable';
import AnalyzeButton from '@/components/AnalyzeButton';
import AILoadingSequence from '@/components/AILoadingSequence';
import AIPerformanceCards from '@/components/AIPerformanceCards';
import AIRecommendationCards from '@/components/AIRecommendationCards';

export default function DashboardPage() {
  const router = useRouter();
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);

  const stats = useMemo(
    () => parsedData ? computeSummaryStats(parsedData.posts) : null,
    [parsedData]
  );

  const top10 = useMemo(
    () => parsedData ? getTop10ByImpressions(parsedData.posts) : [],
    [parsedData]
  );

  const chartData = useMemo(
    () => parsedData ? prepareChartData(parsedData.posts) : [],
    [parsedData]
  );

  const top3 = useMemo(
    () => top10.slice(0, 3),
    [top10]
  );

  const cadenceStats = useMemo(
    () => parsedData ? computeCadenceStats(parsedData.posts) : null,
    [parsedData]
  );

  const top5ByImpressions = useMemo(() => top10.slice(0, 5), [top10]);
  const top5ByEngagement = useMemo(
    () => parsedData ? getTop5ByEngagementRate(parsedData.posts) : [],
    [parsedData]
  );

  type AnalysisState = 'idle' | 'loading' | 'complete' | 'error';
  const [analysisState, setAnalysisState] = useState<AnalysisState>('idle');
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);

  const handleAnalyze = async () => {
    if (!parsedData || !stats) return;
    setAnalysisState('loading');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          posts: parsedData.posts.slice(0, 50),
          summaryStats: stats,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: AnalysisResponse = await res.json();
      if ('error' in data) throw new Error(String((data as { error: string }).error));
      setAnalysis(data);
      setAnalysisState('complete');
    } catch {
      setAnalysisState('error');
    }
  };

  useEffect(() => {
    const raw = sessionStorage.getItem('linkedinData');
    if (!raw) {
      router.replace('/');
      return;
    }
    try {
      const data = JSON.parse(raw) as ParsedData;
      setParsedData(data);
    } catch {
      router.replace('/');
    }
  }, [router]);

  if (!parsedData) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h1>
        {stats && <HeroStats stats={stats} />}

        {/* Impressions Over Time */}
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Impressions Over Time</h2>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <ImpressionsChart data={chartData} top3={top3} />
          </div>
        </section>

        {/* Engagement Breakdown */}
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Engagement Breakdown (Top 10)</h2>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <EngagementChart posts={top10} />
          </div>
        </section>

        {/* Posting Cadence */}
        {cadenceStats && (
          <section className="mt-8">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <CadenceSection stats={cadenceStats} />
            </div>
          </section>
        )}

        {/* Top Posts */}
        {top5ByImpressions.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Posts</h2>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <TopPostsTable byImpressions={top5ByImpressions} byEngagement={top5ByEngagement} />
            </div>
          </section>
        )}

        {/* AI Analysis */}
        <section className="mt-10">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            {analysisState === 'idle' && (
              <div className="flex flex-col items-center gap-3 py-8">
                <p className="text-gray-500 text-sm">Get AI-powered insights from your LinkedIn data</p>
                <AnalyzeButton onClick={handleAnalyze} />
              </div>
            )}
            {analysisState === 'loading' && <AILoadingSequence />}
            {analysisState === 'error' && (
              <div className="flex flex-col items-center gap-4 py-8">
                <p className="text-red-600 font-medium">Analysis failed. Please try again.</p>
                <AnalyzeButton onClick={handleAnalyze} />
              </div>
            )}
            {analysisState === 'complete' && analysis && (
              <div className="flex flex-col gap-10">
                <AIPerformanceCards analysis={analysis.performanceAnalysis} />
                <AIRecommendationCards recommendations={analysis.recommendations} />
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
