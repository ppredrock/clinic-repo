import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
  HiClipboardDocumentCheck,
  HiChatBubbleLeftRight,
  HiChartBar,
  HiInformationCircle,
} from 'react-icons/hi2';

const TABS = [
  { id: 'overview', label: 'Overview', icon: HiInformationCircle },
  { id: 'assessments', label: 'Assessments', icon: HiClipboardDocumentCheck },
  { id: 'sessions', label: 'Sessions', icon: HiChatBubbleLeftRight },
  { id: 'analytics', label: 'Analytics', icon: HiChartBar },
];

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [showEditForm, setShowEditForm] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientRes, assessmentsRes, sessionsRes] = await Promise.all([
          api.get(`/patients/${id}`),
          api.get(`/assessments/patient/${id}`).catch(() => ({ data: [] })),
          api.get(`/sessions/patient/${id}`).catch(() => ({ data: [] })),
        ]);
        setPatient(patientRes.data.patient || patientRes.data);
        setAssessments(assessmentsRes.data.assessments || assessmentsRes.data || []);
        setSessions(sessionsRes.data.sessions || sessionsRes.data || []);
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

  // Severity distribution for pie chart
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

  // Latest PCL-5 for cluster chart
  const latestPCL5 = useMemo(() => {
    const pcl5s = assessments
      .filter((a) => a.type === 'PCL-5')
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
    return pcl5s[0] || null;
  }, [assessments]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Patient not found.</p>
      </div>
    );
  }

  const age = patient.dateOfBirth
    ? differenceInYears(new Date(), new Date(patient.dateOfBirth))
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {patient.firstName} {patient.lastName}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {age !== null && `Age ${age}`}
            {patient.gender && ` | ${patient.gender}`}
            {patient.status && ` | Status: ${patient.status}`}
          </p>
        </div>
        <button
          onClick={() => setShowEditForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <HiPencilSquare className="w-4 h-4" />
          Edit Patient
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6 -mb-px overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Patient info card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-base font-semibold text-gray-900 mb-4">Patient Information</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Date of Birth</dt>
                <dd className="text-sm text-gray-900 mt-1">
                  {patient.dateOfBirth
                    ? format(new Date(patient.dateOfBirth), 'MMMM d, yyyy')
                    : '--'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Gender</dt>
                <dd className="text-sm text-gray-900 mt-1">{patient.gender || '--'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Email</dt>
                <dd className="text-sm text-gray-900 mt-1">{patient.contactEmail || '--'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Phone</dt>
                <dd className="text-sm text-gray-900 mt-1">{patient.contactPhone || '--'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Referral Source</dt>
                <dd className="text-sm text-gray-900 mt-1">{patient.referralSource || '--'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase">Presenting Concerns</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {patient.presentingConcerns?.length > 0
                    ? patient.presentingConcerns.map((c, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                        >
                          {c}
                        </span>
                      ))
                    : <span className="text-sm text-gray-400">--</span>}
                </dd>
              </div>
            </dl>
          </div>

          {/* Diagnosis Summary */}
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-3">Clinical Summary</h3>
            <DiagnosisSummary assessments={assessments} />
          </div>
        </div>
      )}

      {activeTab === 'assessments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              to={`/assessments/new?patientId=${id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              New Assessment
            </Link>
          </div>

          {assessments.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <p className="text-gray-400 text-sm">No assessments yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...assessments]
                .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
                .map((a) => (
                  <Link
                    key={a._id}
                    to={`/assessments/${a._id}`}
                    className="block bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md hover:border-indigo-200 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3">
                          <h4 className="text-sm font-semibold text-gray-900">
                            {a.type}
                          </h4>
                          <SeverityBadge severity={a.severity || a.diagnosis?.severity || 'N/A'} />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {format(new Date(a.createdAt || a.date), 'MMMM d, yyyy')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-gray-900">{a.totalScore}</p>
                        <p className="text-xs text-gray-400">score</p>
                      </div>
                    </div>
                  </Link>
                ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link
              to={`/sessions/new?patientId=${id}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              New Session
            </Link>
          </div>

          {sessions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <p className="text-gray-400 text-sm">No session notes yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[...sessions]
                .sort((a, b) => new Date(b.sessionDate || b.createdAt) - new Date(a.sessionDate || a.createdAt))
                .map((s) => (
                  <div
                    key={s._id}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-gray-900">
                        Session {s.sessionNumber || '--'}
                      </h4>
                      <span className="text-xs text-gray-500">
                        {format(new Date(s.sessionDate || s.createdAt), 'MMMM d, yyyy')}
                      </span>
                    </div>
                    {s.notes && (
                      <p className="text-sm text-gray-600 line-clamp-2">{s.notes}</p>
                    )}
                    <div className="flex items-center gap-4 mt-3">
                      {s.moodRating !== undefined && (
                        <span className="text-xs text-gray-500">
                          Mood: {s.moodRating}/10
                        </span>
                      )}
                      {s.riskLevel && (
                        <span className={`text-xs font-medium ${
                          s.riskLevel === 'high' ? 'text-red-600' :
                          s.riskLevel === 'moderate' ? 'text-orange-600' :
                          'text-green-600'
                        }`}>
                          Risk: {s.riskLevel}
                        </span>
                      )}
                      {s.interventionsUsed?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {s.interventionsUsed.map((int, i) => (
                            <span key={i} className="inline-flex items-center rounded-md bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                              {int}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Score trends */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-base font-semibold text-gray-900 mb-4">Score Trends</h3>
            <ScoreTrendChart assessments={assessments} />
          </div>

          {/* Severity distribution */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-base font-semibold text-gray-900 mb-4">Severity Distribution</h3>
            <SeverityPieChart severityCounts={severityCounts} />
          </div>

          {/* PCL-5 cluster chart */}
          {latestPCL5 && (latestPCL5.clusterScores || latestPCL5.diagnosis?.clusterScores) && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-base font-semibold text-gray-900 mb-4">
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

      {/* Edit form modal */}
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
