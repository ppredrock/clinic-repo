const severityConfig = {
  'Minimal': {
    bg: 'bg-green-100',
    text: 'text-green-800',
    ring: 'ring-green-600/20',
  },
  'Mild': {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    ring: 'ring-yellow-600/20',
  },
  'Moderate': {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    ring: 'ring-orange-600/20',
  },
  'Moderately Severe': {
    bg: 'bg-red-100',
    text: 'text-red-700',
    ring: 'ring-red-600/20',
  },
  'Severe': {
    bg: 'bg-red-200',
    text: 'text-red-900',
    ring: 'ring-red-700/20',
  },
  'Probable PTSD': {
    bg: 'bg-red-100',
    text: 'text-red-800',
    ring: 'ring-red-600/20',
  },
  'Below threshold': {
    bg: 'bg-green-100',
    text: 'text-green-800',
    ring: 'ring-green-600/20',
  },
};

export default function SeverityBadge({ severity }) {
  const config = severityConfig[severity] || {
    bg: 'bg-gray-100',
    text: 'text-gray-800',
    ring: 'ring-gray-600/20',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.bg} ${config.text} ${config.ring}`}
    >
      {severity}
    </span>
  );
}
