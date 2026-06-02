'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, X } from 'lucide-react';
import UploadZone from '@/components/UploadZone';
import ParseConfirmation from '@/components/ParseConfirmation';
import type { LinkedInPost, ExportFormat, ParsedData } from '@/types/analytics';

type PageState = 'idle' | 'confirmed';

export default function Home() {
  const router = useRouter();
  const [pageState, setPageState] = useState<PageState>('idle');
  const [parsedPosts, setParsedPosts] = useState<LinkedInPost[] | null>(null);
  const [parsedFormat, setParsedFormat] = useState<ExportFormat | null>(null);
  const [parsedWarnings, setParsedWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleParsed = (posts: LinkedInPost[], format: ExportFormat, warnings: string[]) => {
    setParsedPosts(posts);
    setParsedFormat(format);
    setParsedWarnings(warnings);
    setErrorMessage(null);
    setPageState('confirmed');
  };

  const handleError = (message: string) => {
    setErrorMessage(message);
    setParsedPosts(null);
    setParsedFormat(null);
    setPageState('idle');
  };

  const handleContinue = () => {
    if (!parsedPosts || !parsedFormat) return;

    const parsedData: ParsedData = {
      posts: parsedPosts,
      format: parsedFormat,
      warnings: parsedWarnings,
      parsedAt: Date.now(),
    };

    sessionStorage.setItem('linkedinData', JSON.stringify(parsedData));
    router.push('/dashboard');
  };

  const handleReset = () => {
    setPageState('idle');
    setParsedPosts(null);
    setParsedFormat(null);
    setParsedWarnings([]);
    setErrorMessage(null);
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">LinkedIn Analytics</h1>
          <p className="text-gray-500">
            Upload your LinkedIn analytics CSV to visualize your content performance and get AI-powered recommendations.
          </p>
        </div>

        {/* Error display */}
        {errorMessage && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-800">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-red-600"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Upload zone (shown in idle state) */}
        {pageState === 'idle' && (
          <UploadZone onParsed={handleParsed} onError={handleError} />
        )}

        {/* Parse confirmation (shown after valid upload) */}
        {pageState === 'confirmed' && parsedPosts && parsedFormat && (
          <div className="space-y-3">
            <ParseConfirmation
              posts={parsedPosts}
              format={parsedFormat}
              warnings={parsedWarnings}
              onContinue={handleContinue}
            />
            <button
              onClick={handleReset}
              className="w-full py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Upload a different file
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
