'use client';

interface AnalyzeButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export default function AnalyzeButton({ onClick, disabled }: AnalyzeButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="bg-primary text-white px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Analyze My Content
    </button>
  );
}
