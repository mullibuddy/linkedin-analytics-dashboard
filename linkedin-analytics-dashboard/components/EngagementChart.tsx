'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import type { LinkedInPost } from '@/types/analytics';

interface EngagementChartProps {
  posts: LinkedInPost[];
}

export default function EngagementChart({ posts }: EngagementChartProps) {
  const chartData = posts.map((p) => ({
    name:
      p.content.length > 20
        ? p.content.slice(0, 20) + '...'
        : p.content,
    likes: p.likes,
    comments: p.comments,
    shares: p.shares,
    clicks: p.clicks,
  }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart
        data={chartData}
        margin={{ top: 5, right: 20, bottom: 60, left: 10 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, angle: -35, textAnchor: 'end' }}
          interval={0}
        />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend verticalAlign="top" height={36} />
        <Bar dataKey="likes" fill="var(--color-chart-blue)" name="Likes" />
        <Bar dataKey="comments" fill="var(--color-chart-green)" name="Comments" />
        <Bar dataKey="shares" fill="var(--color-chart-amber)" name="Shares" />
        <Bar dataKey="clicks" fill="var(--color-chart-rose)" name="Clicks" />
      </BarChart>
    </ResponsiveContainer>
  );
}
