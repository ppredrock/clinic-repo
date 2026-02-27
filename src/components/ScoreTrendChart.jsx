import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

const ASSESSMENT_COLORS = {
  'PHQ-9': '#4F46E5',
  'GAD-7': '#059669',
  'PCL-5': '#EA580C',
};

export default function ScoreTrendChart({ assessments }) {
  if (!assessments || assessments.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-gray-400 text-sm">No assessment data available</p>
      </div>
    );
  }

  // Sort by date and build chart data
  const sorted = [...assessments].sort(
    (a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date)
  );

  const chartData = sorted.map((a) => ({
    date: format(new Date(a.createdAt || a.date), 'MMM d'),
    fullDate: format(new Date(a.createdAt || a.date), 'MMM d, yyyy'),
    ...(a.type === 'PHQ-9' ? { 'PHQ-9': a.totalScore } : {}),
    ...(a.type === 'GAD-7' ? { 'GAD-7': a.totalScore } : {}),
    ...(a.type === 'PCL-5' ? { 'PCL-5': a.totalScore } : {}),
    type: a.type,
  }));

  // Determine if PCL-5 data exists (needs secondary Y axis)
  const hasPCL5 = assessments.some((a) => a.type === 'PCL-5');
  const hasPHQ9 = assessments.some((a) => a.type === 'PHQ-9');
  const hasGAD7 = assessments.some((a) => a.type === 'GAD-7');

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
        <YAxis
          yAxisId="left"
          domain={[0, 27]}
          tick={{ fontSize: 12 }}
          stroke="#9CA3AF"
          label={{ value: 'PHQ-9 / GAD-7', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
        />
        {hasPCL5 && (
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 80]}
            tick={{ fontSize: 12 }}
            stroke="#9CA3AF"
            label={{ value: 'PCL-5', angle: 90, position: 'insideRight', style: { fontSize: 11 } }}
          />
        )}
        <Tooltip
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            fontSize: '13px',
          }}
        />
        <Legend />

        {/* Clinical threshold reference lines */}
        {hasPHQ9 && (
          <ReferenceLine
            yAxisId="left"
            y={10}
            stroke="#4F46E5"
            strokeDasharray="5 5"
            strokeOpacity={0.5}
            label={{ value: 'PHQ-9 Moderate', position: 'right', fontSize: 10 }}
          />
        )}
        {hasGAD7 && (
          <ReferenceLine
            yAxisId="left"
            y={10}
            stroke="#059669"
            strokeDasharray="5 5"
            strokeOpacity={0.5}
          />
        )}

        {hasPHQ9 && (
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="PHQ-9"
            stroke={ASSESSMENT_COLORS['PHQ-9']}
            strokeWidth={2}
            dot={{ fill: ASSESSMENT_COLORS['PHQ-9'], r: 4 }}
            connectNulls
          />
        )}
        {hasGAD7 && (
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="GAD-7"
            stroke={ASSESSMENT_COLORS['GAD-7']}
            strokeWidth={2}
            dot={{ fill: ASSESSMENT_COLORS['GAD-7'], r: 4 }}
            connectNulls
          />
        )}
        {hasPCL5 && (
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="PCL-5"
            stroke={ASSESSMENT_COLORS['PCL-5']}
            strokeWidth={2}
            dot={{ fill: ASSESSMENT_COLORS['PCL-5'], r: 4 }}
            connectNulls
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
