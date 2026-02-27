import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ScoreTrendChart from '../components/ScoreTrendChart';
import {
  HiUserGroup,
  HiClipboardDocumentCheck,
  HiShieldExclamation,
  HiFaceSmile,
} from 'react-icons/hi2';

export default function Dashboard() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientsRes, assessmentsRes] = await Promise.all([
          api.get('/patients'),
          api.get('/assessments').catch(() => ({ data: { assessments: [] } })),
        ]);
        setPatients(patientsRes.data.patients || patientsRes.data || []);
        setAssessments(assessmentsRes.data.assessments || assessmentsRes.data || []);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Compute stats
  const totalPatients = patients.length;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const assessmentsThisMonth = assessments.filter(
    (a) => new Date(a.createdAt || a.date) >= startOfMonth
  ).length;

  const highRiskPatients = assessments.filter((a) => {
    if (a.type === 'PHQ-9' && a.totalScore >= 20) return true;
    if (a.type === 'GAD-7' && a.totalScore >= 15) return true;
    if (a.type === 'PCL-5' && a.totalScore >= 33) return true;
    return false;
  }).length;

  // Average mood from sessions (fallback to 0)
  const moodScores = assessments
    .filter((a) => a.type === 'PHQ-9')
    .map((a) => {
      // Invert PHQ-9: lower score = better mood
      const maxScore = 27;
      return Math.round(((maxScore - a.totalScore) / maxScore) * 10);
    });
  const averageMood =
    moodScores.length > 0
      ? (moodScores.reduce((s, v) => s + v, 0) / moodScores.length).toFixed(1)
      : '--';

  const recentAssessments = [...assessments]
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
    .slice(0, 10);

  const statCards = [
    {
      label: 'Total Patients',
      value: totalPatients,
      icon: HiUserGroup,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'Assessments This Month',
      value: assessmentsThisMonth,
      icon: HiClipboardDocumentCheck,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'High-Risk Patients',
      value: highRiskPatients,
      icon: HiShieldExclamation,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      label: 'Average Mood (0-10)',
      value: averageMood,
      icon: HiFaceSmile,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name || 'Clinician'}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Here is an overview of your clinical dashboard.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-5"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Score trend chart */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Recent Assessment Trends
        </h2>
        <ScoreTrendChart assessments={recentAssessments} />
      </div>

      {/* Disclaimer */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-xs text-gray-500 text-center">
          This dashboard provides a summary view for clinical support purposes
          only. All data should be interpreted by a licensed clinician in the
          context of comprehensive clinical evaluation.
        </p>
      </div>
    </div>
  );
}
