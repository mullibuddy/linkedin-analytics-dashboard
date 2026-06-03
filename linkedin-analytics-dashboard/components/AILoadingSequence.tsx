'use client';

import { useState, useEffect } from 'react';

const MESSAGES = [
  'Reading your posts...',
  'Identifying content patterns...',
  'Analyzing engagement signals...',
  'Finding hidden wins...',
  'Drafting post ideas...',
  'Finalizing recommendations...',
];

export default function AILoadingSequence() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((i) => (i + 1) % MESSAGES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-16">
      <div className="w-10 h-10 rounded-full bg-primary animate-pulse mx-auto" />
      <p className="text-gray-500 text-sm text-center transition-opacity duration-300">
        {MESSAGES[messageIndex]}
      </p>
    </div>
  );
}
