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
  HiArrowLeft,
  HiPencilSquare,
  HiPlus,
  HiOutlineClipboardDocumentCheck,
  HiOutlineChatBubbleLeftRight,
  HiOutlineChartBar,
  HiOutlineInformationCircle,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlinePhone,
  HiOutlineCalendar,
  HiOutlineUser,
  HiOutlineBuildingOffice2,
  HiOutlineClock,
  HiOutlineShieldExclamation,
  HiArrowRight,
} from 'react-icons/hi2';

const TABS = [
  { id: 'overview', label: 'Overview', icon: HiOutlineInformationCircle },
  { id: 'reports', label: 'Clinical Reports', icon: HiOutlineDocumentText },
  { id: 'assessments', label: 'Assessments', icon: HiOutlineClipboardDocumentCheck },
  { id: 'sessions', label: 'Sessions & HOPI', icon: HiOutlineChatBubbleLeftRight },
  { id: 'analytics', label: 'Analytics', icon: HiOutlineChartBar },
];

const STATUS_BADGES = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  inactive: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  discharged: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  'on-hold': 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

const RISK_STYLES = {
  high: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  moderate: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  low: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  none: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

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
      if (sev) counts[sev] = (counts[sev] || 0) + 1;
    });
    return counts;
  }, [assessments]);

  const latestPCL5 = useMemo(() => {
    const pcl5s = assessments
      .filter((a) => a.type === 'PCL-5')
      .sort((a, b) => new Date(b.administeredAt || b.createdAt) - new Date(a.administeredAt || a.createdAt));
    return pcl5s[0] || null;
  }, [assessments]);

  const latestRisk = useMemo(() => {
    const sortedSessions = [...sessions].sort(
      (a, b) => new Date(b.sessionDate || b.createdAt) - new Date(a.sessionDate || a.createdAt)
    );
    if (sortedSessions[0]?.riskLevel) return sortedSessions[0].riskLevel;
    const hasHighAssessment = assessments.some(
      (a) =>
        (a.type === 'PHQ-9' && a.totalScore >= 20) ||
        (a.type === 'GAD-7' && a.totalScore >= 15) ||
        (a.type === 'PCL-5' && a.totalScore >= 33)
    );
    return hasHighAssessment ? 'high' : 'none';
  }, [sessions, assessments]);

  const timeline = useMemo(() => {
    const items = [
      ...reports.map((r) => ({
        id: `rep-${r._id}`,
        kind: 'Report',
        title: r.title,
        meta: r.reportType,
        date: r.createdAt,
        tab: 'reports',
      })),
      ...sessions.map((s) => ({
        id: `ses-${s._id}`,
        kind: 'Session',
        title: `Session ${s.sessionNumber || '—'}`,
        meta: s.interventionsUsed?.join(', ') || 'Clinical notes',
        date: s.sessionDate || s.createdAt,
        tab: 'sessions',
      })),
      ...assessments.map((a) => ({
        id: `ass-${a._id}`,
        kind: 'Assessment',
        title: `${a.type} (Score ${a.totalScore})`,
        meta: a.severity || 'Scored',
        date: a.administeredAt || a.createdAt,
        tab: 'assessments',
      })),
    ];
    return items
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 6);
  }, [reports, sessions, assessments]);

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

  const fullName = `${patient.firstName} ${patient.lastName || ''}`.trim();
  const age = patient.dateOfBirth
    ? differenceInYears(new Date(), new Date(patient.dateOfBirth))
    : null;
  const initials = `${patient.firstName?.[0] || ''}${patient.lastName?.[0] || ''}`.toUpperCase();
  const latestSession = sessions[0] || null;
  const latestReport = reports[0] || null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        to="/patients"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        <HiArrowLeft className="w-3.5 h-3.5" />
        Back to Patients
      </Link>

      {/* Hero Dossier Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 text-teal-400 flex items-center justify-center text-xl font-bold flex-shrink-0 shadow-xs">
              {initials || 'P'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  {fullName}
                </h1>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${
                    STATUS_BADGES[patient.status] || STATUS_BADGES.active
                  }`}
                >
                  {patient.status || 'active'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1.5">
                <span>Record #{patient.id}</span>
                {age !== null && <span>· {age} years old</span>}
                {patient.gender && <span>· {patient.gender}</span>}
                {patient.referralSource && (
                  <span>· Source: {patient.referralSource}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/assessments/new?patientId=${id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-medium rounded-xl hover:bg-slate-800 transition-colors shadow-xs"
            >
              <HiPlus className="w-4 h-4" />
              New Assessment
            </Link>
            <Link
              to={`/sessions/new?patientId=${id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-50 text-teal-800 border border-teal-200/80 text-xs font-medium rounded-xl hover:bg-teal-100/70 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              Add Session
            </Link>
            <button
              onClick={() => setShowEditForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-xs font-medium text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <HiPencilSquare className="w-4 h-4" />
              Edit
            </button>
          </div>
        </div>

        {/* 4-Tile Clinical Snapshot */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100">
          <button
            onClick={() => setActiveTab('reports')}
            className="text-left p-3.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/60 transition-colors"
          >
            <p className="text-[11px] font-medium text-slate-500">Clinical Reports</p>
            <p className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {reports.length}
            </p>
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className="text-left p-3.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/60 transition-colors"
          >
            <p className="text-[11px] font-medium text-slate-500">Sessions &amp; HOPI</p>
            <p className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {sessions.length}
            </p>
          </button>

          <button
            onClick={() => setActiveTab('assessments')}
            className="text-left p-3.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 border border-slate-200/60 transition-colors"
          >
            <p className="text-[11px] font-medium text-slate-500">Assessments</p>
            <p className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {assessments.length}
            </p>
          </button>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60">
            <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
              <HiOutlineShieldExclamation className="w-3.5 h-3.5" />
              Risk Indicator
            </p>
            <span
              className={`inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ring-1 ring-inset ${
                RISK_STYLES[latestRisk] || RISK_STYLES.none
              }`}
            >
              {latestRisk === 'none' ? 'Baseline / Low' : latestRisk}
            </span>
          </div>
        </div>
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

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Clinical Focus, Case Narrative & Summary */}
          <div className="lg:col-span-2 space-y-6">
            {/* Presenting Concerns */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Presenting Concerns &amp; Clinical Focus
                </h3>
                <button
                  onClick={() => setShowEditForm(true)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  Update tags
                </button>
              </div>
              {patient.presentingConcerns?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {patient.presentingConcerns.map((c, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center rounded-xl bg-teal-50/80 border border-teal-200/70 px-3 py-1 text-xs font-medium text-teal-900"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No presenting concerns recorded.</p>
              )}
            </div>

            {/* Latest Clinical Narrative (from Session HOPI or Clinical Report) */}
            {(latestSession || latestReport) && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {latestReport ? latestReport.title : `Latest Session / HOPI Notes`}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {latestReport
                        ? `Report Type: ${latestReport.reportType}`
                        : `Session ${latestSession.sessionNumber || 1}`}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab(latestReport ? 'reports' : 'sessions')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                  >
                    Open full view
                    <HiArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed line-clamp-6 bg-slate-50/70 rounded-xl p-4 border border-slate-100">
                  {latestReport ? latestReport.content : latestSession.notes}
                </p>
              </div>
            )}

            {/* Standardized Assessment Summary */}
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
                Standardized Assessment Summary
              </h3>
              <DiagnosisSummary assessments={assessments} />
            </div>
          </div>

          {/* Right Column: Demographics Dossier + Clinical Timeline */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
                Patient Dossier
              </h3>
              <dl className="space-y-3.5 text-sm">
                <div className="flex items-start gap-3">
                  <HiOutlineCalendar className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Date of Birth
                    </dt>
                    <dd className="text-slate-900 mt-0.5">
                      {patient.dateOfBirth
                        ? `${format(new Date(patient.dateOfBirth), 'MMM d, yyyy')} (${age} yrs)`
                        : 'Not recorded'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <HiOutlineUser className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Gender
                    </dt>
                    <dd className="text-slate-900 mt-0.5">{patient.gender || 'Not specified'}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <HiOutlineEnvelope className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Email
                    </dt>
                    <dd className="text-slate-900 mt-0.5 truncate">
                      {patient.contactEmail ? (
                        <a
                          href={`mailto:${patient.contactEmail}`}
                          className="text-teal-700 hover:underline"
                        >
                          {patient.contactEmail}
                        </a>
                      ) : (
                        'Not provided'
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <HiOutlinePhone className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Phone
                    </dt>
                    <dd className="text-slate-900 mt-0.5">
                      {patient.contactPhone ? (
                        <a
                          href={`tel:${patient.contactPhone}`}
                          className="text-teal-700 hover:underline"
                        >
                          {patient.contactPhone}
                        </a>
                      ) : (
                        'Not provided'
                      )}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <HiOutlineBuildingOffice2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Referral Source
                    </dt>
                    <dd className="text-slate-900 mt-0.5">
                      {patient.referralSource || 'Direct / Unspecified'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <HiOutlineClock className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Record Created
                    </dt>
                    <dd className="text-slate-900 mt-0.5">
                      {patient.createdAt
                        ? format(new Date(patient.createdAt), 'MMM d, yyyy')
                        : '--'}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Unified Clinical Timeline */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
                Clinical Activity
              </h3>
              {timeline.length === 0 ? (
                <p className="text-xs text-slate-400">No recorded clinical activity yet.</p>
              ) : (
                <div className="space-y-3">
                  {timeline.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.tab)}
                      className="w-full text-left flex items-start gap-3 p-2.5 -mx-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-teal-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.kind} · {item.meta}
                        </p>
                      </div>
                      {item.date && (
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">
                          {format(new Date(item.date), 'MMM d')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clinical Reports Tab */}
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

      {/* Assessments Tab */}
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

      {/* Sessions Tab */}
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
                              !isExpanded && isLong ? 'line-clamp-4' : ''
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

      {/* Analytics Tab */}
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
