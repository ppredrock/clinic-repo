import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const CLUSTER_LABELS = {
  B: 'Intrusion (B)',
  C: 'Avoidance (C)',
  D: 'Cognition/Mood (D)',
  E: 'Arousal (E)',
};

const CLUSTER_MAX = {
  B: 20,
  C: 8,
  D: 28,
  E: 24,
};

export default function ClusterBarChart({ clusterScores, clustersMet }) {
  if (!clusterScores) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-gray-400 text-sm">No PCL-5 cluster data available</p>
      </div>
    );
  }

  const data = Object.keys(CLUSTER_LABELS).map((key) => ({
    cluster: CLUSTER_LABELS[key],
    score: clusterScores[key] || 0,
    max: CLUSTER_MAX[key],
    met: clustersMet?.[key] || false,
    key,
  }));

  return (
    <div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="cluster" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
          <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              fontSize: '13px',
            }}
            formatter={(value, name, props) => [
              `${value} / ${props.payload.max}`,
              props.payload.met ? 'Criteria Met' : 'Criteria Not Met',
            ]}
          />
          <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={60}>
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.met ? '#22C55E' : '#9CA3AF'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-green-500" />
          <span className="text-xs text-gray-600">Criteria Met</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gray-400" />
          <span className="text-xs text-gray-600">Criteria Not Met</span>
        </div>
      </div>
    </div>
  );
}
