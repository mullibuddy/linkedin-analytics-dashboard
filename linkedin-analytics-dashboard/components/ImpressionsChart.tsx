'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
} from 'recharts';
import type { ChartDataPoint, LinkedInPost } from '@/types/analytics';

interface TooltipPayloadItem {
  value: number;
  payload: ChartDataPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const truncated =
    point.content.length > 80
      ? point.content.slice(0, 80) + '...'
      : point.content;
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm max-w-xs">
      <p className="text-sm font-semibold text-gray-900">{label}</p>
      <p className="text-sm text-gray-700">
        {payload[0].value.toLocaleString()} impressions
      </p>
      <p className="text-xs text-gray-500 mt-1">{truncated}</p>
    </div>
  );
}

interface ImpressionsChartProps {
  data: ChartDataPoint[];
  top3: LinkedInPost[];
}

export default function ImpressionsChart({ data, top3 }: ImpressionsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
        <XAxis dataKey="dateLabel" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="impressions"
          stroke="var(--color-chart-blue)"
          strokeWidth={2}
          dot={{ r: 3, fill: 'var(--color-chart-blue)' }}
          activeDot={{ r: 5 }}
        />
        {top3.map((post) => {
          const point = data.find((d) => d.dateISO === post.date);
          if (!point) return null;
          return (
            <ReferenceDot
              key={post.date}
              x={point.dateLabel}
              y={post.impressions}
              r={8}
              fill="var(--color-chart-amber)"
              stroke="white"
              strokeWidth={2}
            />
          );
        })}
      </LineChart>
    </ResponsiveContainer>
  );
}
