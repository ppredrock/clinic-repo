import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import api from '../api/axios';
import SeverityBadge from '../components/SeverityBadge';
import ClusterBarChart from '../components/ClusterBarChart';
import {
  HiArrowLeft,
  HiExclamationTriangle,
  HiShieldExclamation,
  HiLightBulb,
  HiCheckCircle,
} from 'react-icons/hi2';

export default function AssessmentResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssessment = async () => {
      try {
        const res = await api.get(`/assessments/${id}`);
        setAssessment(res.data.assessment || res.data);
      } catch (err) {
        console.error('Failed to fetch assessment:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAssessment();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Assessment not found.</p>
      </div>
    );
  }

  const severity = assessment.severity || 'N/A';
  const clinicalFlags = assessment.clinicalFlags || [];
  const recommendations = assessment.recommendations || [];
  const clusterScores = assessment.clusterScores;
  const clustersMet = assessment.clustersMet;
  const diagnosisText = typeof assessment.diagnosis === 'string' ? assessment.diagnosis : '';

  const getFlagColor = (flag) => {
    const flagStr = typeof flag === 'string' ? flag : flag.message || '';
    const lower = flagStr.toLowerCase();
    if (lower.includes('suicid') || lower.includes('critical') || lower.includes('severe')) {
      return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-500' };
    }
    if (lower.includes('moderate') || lower.includes('elevated') || lower.includes('high')) {
      return { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-800', icon: 'text-orange-500' };
    }
    return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', icon: 'text-yellow-500' };
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <HiArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Assessment Result</h1>
      </div>

      {/* Disclaimer banner */}
      <div className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-3">
        <div className="flex items-start gap-2">
          <HiExclamationTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 font-medium">
            PROVISIONAL RESULT — For clinical support only. Must be interpreted
            by a licensed clinician in the context of a comprehensive evaluation.
          </p>
        </div>
      </div>

      {/* Score overview card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-gray-900">{assessment.type}</h2>
              <SeverityBadge severity={severity} />
            </div>
            <p className="text-sm text-gray-500">
              Administered on{' '}
              {format(new Date(assessment.createdAt || assessment.date), 'MMMM d, yyyy \'at\' h:mm a')}
            </p>
          </div>
          <div className="text-center sm:text-right">
            <p className="text-4xl font-bold text-gray-900">{assessment.totalScore}</p>
            <p className="text-sm text-gray-400">
              / {assessment.type === 'PCL-5' ? 80 : assessment.type === 'PHQ-9' ? 27 : 21}
            </p>
          </div>
        </div>
      </div>

      {/* Diagnosis text */}
      {diagnosisText && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-2">Interpretation</h3>
          <p className="text-sm text-gray-700 leading-relaxed">{diagnosisText}</p>
        </div>
      )}

      {/* Clinical flags */}
      {clinicalFlags.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-gray-900">Clinical Flags</h3>
          {clinicalFlags.map((flag, idx) => {
            const flagMsg = typeof flag === 'string' ? flag : flag.message || flag.text || '';
            const colors = getFlagColor(flag);
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 p-4 rounded-lg border ${colors.bg} ${colors.border}`}
              >
                <HiShieldExclamation className={`w-5 h-5 flex-shrink-0 mt-0.5 ${colors.icon}`} />
                <p className={`text-sm font-medium ${colors.text}`}>{flagMsg}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <HiLightBulb className="w-5 h-5 text-amber-500" />
            Recommendations
          </h3>
          <ul className="space-y-2">
            {recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <HiCheckCircle className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-gray-700">{typeof rec === 'string' ? rec : rec.text || rec.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* PCL-5 Cluster scores */}
      {assessment.type === 'PCL-5' && clusterScores && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">
            PTSD Symptom Cluster Analysis
          </h3>
          <ClusterBarChart clusterScores={clusterScores} clustersMet={clustersMet} />
        </div>
      )}

      {/* Notes */}
      {assessment.notes && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-2">Clinician Notes</h3>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{assessment.notes}</p>
        </div>
      )}
    </div>
  );
}
