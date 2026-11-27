import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ScoreTrendChart from '../components/ScoreTrendChart';
import {
  HiOutlineUserGroup,
  HiOutlineClipboardDocumentCheck,
  HiOutlineShieldExclamation,
  HiOutlineFaceSmile,
  HiArrowRight,
  HiOutlinePlus,
} from 'react-icons/hi2';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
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

  const totalPatients = patients.length;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const assessmentsThisMonth = assessments.filter(
    (a) => new Date(a.administeredAt || a.createdAt || a.date) >= startOfMonth
  ).length;

  const highRiskPatients = assessments.filter((a) => {
    if (a.type === 'PHQ-9' && a.totalScore >= 20) return true;
    if (a.type === 'GAD-7' && a.totalScore >= 15) return true;
    if (a.type === 'PCL-5' && a.totalScore >= 33) return true;
    return false;
  }).length;

  const moodScores = assessments
    .filter((a) => a.type === 'PHQ-9')
    .map((a) => {
      const maxScore = 27;
      return Math.round(((maxScore - a.totalScore) / maxScore) * 10);
    });
  const averageMood =
    moodScores.length > 0
      ? (moodScores.reduce((s, v) => s + v, 0) / moodScores.length).toFixed(1)
      : '--';

  const recentAssessments = [...assessments]
    .sort(
      (a, b) =>
        new Date(b.administeredAt || b.createdAt || b.date) -
        new Date(a.administeredAt || a.createdAt || a.date)
    )
    .slice(0, 10);

  const recentPatients = patients.slice(0, 5);

  const statCards = [
    {
      label: 'Total Patients',
      value: totalPatients,
      sub: 'Active roster',
      icon: HiOutlineUserGroup,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'This Month',
      value: assessmentsThisMonth,
      sub: 'Assessments logged',
      icon: HiOutlineClipboardDocumentCheck,
      accent: 'text-teal-700 bg-teal-50',
    },
    {
      label: 'High-Risk Flags',
      value: highRiskPatients,
      sub: 'Above threshold',
      icon: HiOutlineShieldExclamation,
      accent: 'text-rose-700 bg-rose-50',
    },
    {
      label: 'Avg. Wellness Index',
      value: averageMood,
      sub: '0–10 derived scale',
      icon: HiOutlineFaceSmile,
      accent: 'text-amber-700 bg-amber-50',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {format(now, 'EEEE, MMMM d, yyyy')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Welcome back, {user?.name || 'Clinician'}
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/patients"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 shadow-xs transition-all"
          >
            <HiOutlinePlus className="w-4 h-4" />
            Manage Patients
          </Link>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300/80 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{stat.label}</span>
              <div className={`p-2 rounded-xl ${stat.accent}`}>
                <stat.icon className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-3xl font-bold text-slate-900 mt-3 tabular-nums">
              {stat.value}
            </p>
            <p className="text-xs text-slate-400 mt-1">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score trend chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Assessment Trends
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 10 administered PHQ-9, GAD-7 &amp; PCL-5 scores
              </p>
            </div>
          </div>
          <ScoreTrendChart assessments={recentAssessments} />
        </div>

        {/* Recent Patients quick list */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Patients
            </h2>
            <Link
              to="/patients"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              View all
              <HiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentPatients.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-sm text-slate-500">No patients added yet.</p>
              <Link
                to="/patients"
                className="mt-3 text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                + Add your first patient
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {recentPatients.map((p) => {
                const initials = `${p.firstName?.[0] || ''}${p.lastName?.[0] || ''}`.toUpperCase();
                return (
                  <button
                    key={p._id || p.id}
                    onClick={() => navigate(`/patients/${p._id || p.id}`)}
                    className="w-full flex items-center justify-between py-3 text-left hover:bg-slate-50/80 -mx-2 px-2 rounded-xl transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-xs font-semibold flex-shrink-0">
                        {initials || 'P'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-xs text-slate-400 capitalize">
                          {p.status || 'active'}
                        </p>
                      </div>
                    </div>
                    <HiArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors flex-shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
