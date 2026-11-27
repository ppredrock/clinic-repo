import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format, differenceInYears } from 'date-fns';
import api from '../api/axios';
import SeverityBadge from '../components/SeverityBadge';
import DiagnosisSummary from '../components/DiagnosisSummary';
import PatientForm from '../components/PatientForm';
import ScoreTrendChart from '../components/ScoreTrendChart';
import SeverityPieChart from '../components/SeverityPieChart';
import ClusterBarChart from '../components/ClusterBarChart';
import {
  HiPencilSquare,
  HiPlus,
  HiOutlineClipboardDocumentCheck,
  HiOutlineChatBubbleLeftRight,
  HiOutlineChartBar,
  HiOutlineInformationCircle,
  HiOutlineDocumentText,
} from 'react-icons/hi2';

const TABS = [
  { id: 'overview', label: 'Overview', icon: HiOutlineInformationCircle },
  { id: 'reports', label: 'Clinical Reports', icon: HiOutlineDocumentText },
  { id: 'assessments', label: 'Assessments', icon: HiOutlineClipboardDocumentCheck },
  { id: 'sessions', label: 'Sessions', icon: HiOutlineChatBubbleLeftRight },
  { id: 'analytics', label: 'Analytics', icon: HiOutlineChartBar },
];

export default function PatientDetail() {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [reports, setReports] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedSessionIds, setExpandedSessionIds] = useState({});
  const [expandedReportIds, setExpandedReportIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [showEditForm, setShowEditForm] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientRes, assessmentsRes, sessionsRes, reportsRes] = await Promise.all([
          api.get(`/patients/${id}`),
          api.get(`/assessments/patient/${id}`).catch(() => ({ data: [] })),
          api.get(`/sessions/patient/${id}`).catch(() => ({ data: [] })),
          api.get(`/reports/patient/${id}`).catch(() => ({ data: [] })),
        ]);
        setPatient(patientRes.data.patient || patientRes.data);
        setAssessments(assessmentsRes.data.assessments || assessmentsRes.data || []);
        setSessions(sessionsRes.data.sessions || sessionsRes.data || []);
        setReports(reportsRes.data.reports || reportsRes.data || []);
      } catch (err) {
        console.error('Failed to fetch patient:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleUpdatePatient = async (data) => {
    try {
      await api.put(`/patients/${id}`, data);
      const res = await api.get(`/patients/${id}`);
      setPatient(res.data.patient || res.data);
      setShowEditForm(false);
    } catch (err) {
      console.error('Failed to update patient:', err);
    }
  };

  const severityCounts = useMemo(() => {
    const counts = {};
    assessments.forEach((a) => {
      const sev = a.severity || a.diagnosis?.severity;
      if (sev) {
        counts[sev] = (counts[sev] || 0) + 1;
      }
    });
    return counts;
  }, [assessments]);

  const latestPCL5 = useMemo(() => {
    const pcl5s = assessments
      .filter((a) => a.type === 'PCL-5')
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
    return pcl5s[0] || null;
  }, [assessments]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 py-12 text-center">
        <p className="text-slate-500 text-sm">Patient not found.</p>
      </div>
    );
  }

  const age = patient.dateOfBirth
    ? differenceInYears(new Date(), new Date(patient.dateOfBirth))
    : null;
  const initials = `${patient.firstName?.[0] || ''}${patient.lastName?.[0] || ''}`.toUpperCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-teal-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
            {initials || 'P'}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {patient.firstName} {patient.lastName}
            </h1>
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              {age !== null && <span>Age {age}</span>}
              {patient.gender && <span>· {patient.gender}</span>}
              {patient.status && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                  {patient.status}
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowEditForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-sm font-medium text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
        >
          <HiPencilSquare className="w-4 h-4" />
          Edit Patient
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-6 -mb-px overflow-x-auto">
          {TABS.map((tab) => {
            const count =
              tab.id === 'reports'
                ? reports.length
                : tab.id === 'assessments'
                ? assessments.length
                : tab.id === 'sessions'
                ? sessions.length
                : null;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {count !== null && count > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-slate-100 text-slate-600 tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Patient Information
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Date of Birth
                </dt>
                <dd className="text-sm text-slate-900 mt-1">
                  {patient.dateOfBirth
                    ? format(new Date(patient.dateOfBirth), 'MMMM d, yyyy')
                    : '--'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Gender
                </dt>
                <dd className="text-sm text-slate-900 mt-1">{patient.gender || '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Email
                </dt>
                <dd className="text-sm text-slate-900 mt-1">{patient.contactEmail || '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Phone
                </dt>
                <dd className="text-sm text-slate-900 mt-1">{patient.contactPhone || '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Referral Source
                </dt>
                <dd className="text-sm text-slate-900 mt-1">{patient.referralSource || '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Presenting Concerns
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {patient.presentingConcerns?.length > 0 ? (
                    patient.presentingConcerns.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">--</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
              Clinical Summary
            </h3>
            <DiagnosisSummary assessments={assessments} />
          </div>
        </div>
      )}

      {/* Clinical Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/80">
              <p className="text-slate-400 text-sm">No clinical reports attached yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((r) => {
                const isExpanded = !!expandedReportIds[r._id];
                const isLong = (r.content || '').length > 600;
                const rows = Array.isArray(r.structuredData) ? r.structuredData : null;
                const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : [];

                return (
                  <div
                    key={r._id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <h4 className="font-display text-base font-semibold text-slate-900">
                          {r.title}
                        </h4>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-600/20">
                          {r.reportType}
                        </span>
                      </div>
                      {r.createdAt && (
                        <span className="text-xs text-slate-400">
                          {format(new Date(r.createdAt), 'MMM d, yyyy')}
                        </span>
                      )}
                    </div>

                    {rows && rows.length > 0 ? (
                      <div className="overflow-x-auto mt-3 rounded-xl border border-slate-200">
                        <table className="min-w-full divide-y divide-slate-200 text-xs">
                          <thead className="bg-slate-50">
                            <tr>
                              {columns.map((col) => (
                                <th
                                  key={col}
                                  className="px-3 py-2 text-left font-semibold text-slate-600 uppercase tracking-wider"
                                >
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {rows.map((row, idx) => (
                              <tr key={idx} className="hover:bg-slate-50/70">
                                {columns.map((col) => (
                                  <td key={col} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                                    {row[col] || '—'}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div>
                        <p
                          className={`text-sm text-slate-700 whitespace-pre-line leading-relaxed ${
                            !isExpanded && isLong ? 'line-clamp-6' : ''
                          }`}
                        >
                          {r.content}
                        </p>
                        {isLong && (
                          <button
                            onClick={() =>
                              setExpandedReportIds((prev) => ({
                                ...prev,
                                [r._id]: !prev[r._id],
                              }))
                            }
                            className="mt-2 text-xs font-semibold text-teal-700 hover:text-teal-800"
                          >
                            {isExpanded ? 'Show less' : 'Read full report'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Assessments */}
      {activeTab === 'assessments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              to={`/assessments/new?patientId=${id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              New Assessment
            </Link>
          </div>

          {assessments.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/80">
              <p className="text-slate-400 text-sm">No assessments yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...assessments]
                .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
                .map((a) => (
                  <Link
                    key={a._id}
                    to={`/assessments/${a._id}`}
                    className="block bg-white rounded-2xl border border-slate-200/80 p-4 hover:shadow-md hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3">
                          <h4 className="text-sm font-semibold text-slate-900">{a.type}</h4>
                          <SeverityBadge severity={a.severity || a.diagnosis?.severity || 'N/A'} />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {format(new Date(a.administeredAt || a.createdAt || a.date), 'MMMM d, yyyy')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-slate-900 tabular-nums">{a.totalScore}</p>
                        <p className="text-xs text-slate-400">score</p>
                      </div>
                    </div>
                  </Link>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Sessions */}
      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              to={`/sessions/new?patientId=${id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              New Session
            </Link>
          </div>

          {sessions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/80">
              <p className="text-slate-400 text-sm">No session notes yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...sessions]
                .sort((a, b) => new Date(b.sessionDate || b.createdAt) - new Date(a.sessionDate || a.createdAt))
                .map((s) => {
                  const isExpanded = !!expandedSessionIds[s._id];
                  const isLong = (s.notes || '').length > 260;

                  return (
                    <div
                      key={s._id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-display text-sm font-semibold text-slate-900">
                          Session {s.sessionNumber || '--'}
                        </h4>
                        <span className="text-xs text-slate-400">
                          {format(new Date(s.sessionDate || s.createdAt), 'MMMM d, yyyy')}
                        </span>
                      </div>
                      {s.notes && (
                        <div>
                          <p
                            className={`text-sm text-slate-600 whitespace-pre-line leading-relaxed ${
                              !isExpanded && isLong ? 'line-clamp-3' : ''
                            }`}
                          >
                            {s.notes}
                          </p>
                          {isLong && (
                            <button
                              onClick={() =>
                                setExpandedSessionIds((prev) => ({
                                  ...prev,
                                  [s._id]: !prev[s._id],
                                }))
                              }
                              className="mt-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                            >
                              {isExpanded ? 'Show less' : 'Read full notes'}
                            </button>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-slate-100">
                        {s.moodRating !== null && s.moodRating !== undefined && (
                          <span className="text-xs text-slate-500">
                            Mood: {s.moodRating}/10
                          </span>
                        )}
                        {s.riskLevel && (
                          <span
                            className={`text-xs font-medium capitalize ${
                              s.riskLevel === 'high'
                                ? 'text-rose-600'
                                : s.riskLevel === 'moderate'
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            Risk: {s.riskLevel}
                          </span>
                        )}
                        {s.interventionsUsed?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {s.interventionsUsed.map((int, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                              >
                                {int}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Score Trends
            </h3>
            <ScoreTrendChart assessments={assessments} />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Severity Distribution
            </h3>
            <SeverityPieChart severityCounts={severityCounts} />
          </div>

          {latestPCL5 && (latestPCL5.clusterScores || latestPCL5.diagnosis?.clusterScores) && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
                PCL-5 Cluster Analysis (Latest)
              </h3>
              <ClusterBarChart
                clusterScores={latestPCL5.clusterScores || latestPCL5.diagnosis?.clusterScores}
                clustersMet={latestPCL5.clustersMet || latestPCL5.diagnosis?.clustersMet}
              />
            </div>
          )}
        </div>
      )}

      {showEditForm && (
        <PatientForm
          patient={patient}
          onSubmit={handleUpdatePatient}
          onCancel={() => setShowEditForm(false)}
        />
      )}
    </div>
  );
}
