'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';
import { parseLinkedInCSV } from '@/lib/csvParser';
import { cn } from '@/lib/utils';
import type { LinkedInPost, ExportFormat } from '@/types/analytics';

interface UploadZoneProps {
  onParsed: (posts: LinkedInPost[], format: ExportFormat, warnings: string[]) => void;
  onError: (message: string) => void;
  isLoading?: boolean;
}

export default function UploadZone({ onParsed, onError, isLoading = false }: UploadZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result;
        if (typeof text !== 'string') {
          onError('Could not read file contents. Please try again.');
          return;
        }

        const result = parseLinkedInCSV(text);
        if (result.success) {
          onParsed(result.posts, result.format, result.warnings);
        } else {
          onError(result.error);
        }
      };
      reader.onerror = () => {
        onError('Could not read file contents. Please try again.');
      };
      reader.readAsText(file, 'UTF-8');
    },
    [onParsed, onError]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    // Three MIME types required for cross-platform CSV support:
    // text/csv = standard; text/plain = macOS Finder; application/vnd.ms-excel = Windows Explorer
    accept: {
      'text/csv': ['.csv'],
      'text/plain': ['.csv'],
      'application/vnd.ms-excel': ['.csv'],
    },
    multiple: false,
    disabled: isLoading,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors duration-200',
        'flex flex-col items-center justify-center gap-4',
        isDragActive
          ? 'border-primary bg-blue-50'
          : 'border-gray-300 hover:border-primary hover:bg-gray-50',
        isLoading && 'opacity-50 cursor-not-allowed'
      )}
    >
      <input {...getInputProps()} />
      <Upload
        className={cn(
          'w-10 h-10 transition-colors duration-200',
          isDragActive ? 'text-primary' : 'text-gray-400'
        )}
      />
      <div>
        <p className="text-lg font-medium text-gray-700">
          {isDragActive ? 'Drop your CSV here' : 'Drop your LinkedIn analytics CSV here'}
        </p>
        <p className="text-sm text-gray-500 mt-1">or click to browse</p>
      </div>
      <div className="text-xs text-gray-400 space-y-1 mt-2">
        <p>
          <strong>Creator Analytics:</strong> linkedin.com/analytics/creator → Export
        </p>
        <p>
          <strong>Standard:</strong> Profile → Analytics → Posts → Export
        </p>
      </div>
    </div>
  );
}
