'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ParsedData } from '@/types/analytics';

export default function DashboardPage() {
  const router = useRouter();
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);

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
    <main className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-500">
          {parsedData.posts.length} posts loaded ({parsedData.format} format). Dashboard charts coming in Phase 2.
        </p>
      </div>
    </main>
  );
}
