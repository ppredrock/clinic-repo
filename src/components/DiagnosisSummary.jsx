import {
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiMinusSmall,
  HiExclamationTriangle,
  HiShieldExclamation,
} from 'react-icons/hi2';
import SeverityBadge from './SeverityBadge';

function getTrend(assessments) {
  if (assessments.length < 2) return 'insufficient';
  const recent = assessments[assessments.length - 1].totalScore;
  const previous = assessments[assessments.length - 2].totalScore;
  const diff = recent - previous;
  if (diff <= -2) return 'improving';
  if (diff >= 2) return 'worsening';
  return 'stable';
}

function TrendIndicator({ trend }) {
  switch (trend) {
    case 'improving':
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
          <HiArrowTrendingDown className="w-4 h-4" />
          Improving
        </span>
      );
    case 'worsening':
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
          <HiArrowTrendingUp className="w-4 h-4" />
          Worsening
        </span>
      );
    case 'stable':
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600">
          <HiMinusSmall className="w-4 h-4" />
          Stable
        </span>
      );
    default:
      return (
        <span className="text-xs text-gray-400">Insufficient data for trend</span>
      );
  }
}

export default function DiagnosisSummary({ assessments }) {
  if (!assessments || assessments.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <p className="text-gray-400 text-sm">No assessments completed yet.</p>
      </div>
    );
  }

  // Group by type and sort by date
  const grouped = {};
  assessments.forEach((a) => {
    if (!grouped[a.type]) grouped[a.type] = [];
    grouped[a.type].push(a);
  });
  Object.values(grouped).forEach((arr) =>
    arr.sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date))
  );

  // Get latest of each type
  const latest = {};
  Object.entries(grouped).forEach(([type, arr]) => {
    latest[type] = arr[arr.length - 1];
  });

  // Risk alerts
  const riskAlerts = [];

  // PHQ-9 Q9 suicidality check (from clinical flags or responses)
  if (latest['PHQ-9']) {
    const hasSuicidalFlag = latest['PHQ-9'].clinicalFlags?.some(
      (f) => f.flag === 'SUICIDAL_IDEATION'
    );
    if (hasSuicidalFlag) {
      riskAlerts.push({
        level: 'critical',
        message: 'PHQ-9 Item 9 (suicidal ideation) endorsed. Immediate risk assessment recommended.',
      });
    } else if (latest['PHQ-9'].responses) {
      const q9 = latest['PHQ-9'].responses.find((r) => r.questionIndex === 8);
      if (q9 && q9.score > 0) {
        riskAlerts.push({
          level: 'critical',
          message: `PHQ-9 Item 9 (suicidal ideation) score: ${q9.score}. Immediate risk assessment recommended.`,
        });
      }
    }
  }

  // High PCL-5
  if (latest['PCL-5']?.totalScore >= 33) {
    riskAlerts.push({
      level: 'high',
      message: `PCL-5 score (${latest['PCL-5'].totalScore}) exceeds clinical threshold of 33. PTSD screening positive.`,
    });
  }

  // Co-morbidity alerts
  const comorbidityAlerts = [];
  if (
    latest['PHQ-9']?.totalScore >= 10 &&
    latest['GAD-7']?.totalScore >= 10
  ) {
    comorbidityAlerts.push(
      'Elevated scores on both PHQ-9 and GAD-7 suggest co-morbid depression and anxiety. Consider integrated treatment approach.'
    );
  }
  if (
    latest['PHQ-9']?.totalScore >= 10 &&
    latest['PCL-5']?.totalScore >= 33
  ) {
    comorbidityAlerts.push(
      'Elevated PHQ-9 with positive PCL-5 screening. Depression may be secondary to PTSD. Consider trauma-focused assessment.'
    );
  }

  return (
    <div className="space-y-4">
      {/* Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
        <p className="text-xs text-amber-800 font-medium">
          PROVISIONAL - Clinical Support Only. All results require interpretation by a licensed clinician.
        </p>
      </div>

      {/* Latest scores */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {['PHQ-9', 'GAD-7', 'PCL-5'].map((type) => {
          const assessment = latest[type];
          if (!assessment) return null;
          const trend = getTrend(grouped[type]);

          return (
            <div
              key={type}
              className="bg-white border border-gray-200 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-900">{type}</h4>
                <SeverityBadge severity={assessment.severity || assessment.diagnosis?.severity || 'N/A'} />
              </div>
              <p className="text-2xl font-bold text-gray-900 mb-1">
                {assessment.totalScore}
                <span className="text-sm font-normal text-gray-400 ml-1">
                  / {type === 'PCL-5' ? 80 : type === 'PHQ-9' ? 27 : 21}
                </span>
              </p>
              <TrendIndicator trend={trend} />
            </div>
          );
        })}
      </div>

      {/* Risk alerts */}
      {riskAlerts.length > 0 && (
        <div className="space-y-2">
          {riskAlerts.map((alert, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 p-4 rounded-lg border ${
                alert.level === 'critical'
                  ? 'bg-red-50 border-red-300'
                  : 'bg-orange-50 border-orange-300'
              }`}
            >
              <HiShieldExclamation
                className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                  alert.level === 'critical' ? 'text-red-600' : 'text-orange-600'
                }`}
              />
              <p
                className={`text-sm font-medium ${
                  alert.level === 'critical' ? 'text-red-800' : 'text-orange-800'
                }`}
              >
                {alert.message}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Co-morbidity alerts */}
      {comorbidityAlerts.length > 0 && (
        <div className="space-y-2">
          {comorbidityAlerts.map((alert, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 p-4 rounded-lg border bg-blue-50 border-blue-200"
            >
              <HiExclamationTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">{alert}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
