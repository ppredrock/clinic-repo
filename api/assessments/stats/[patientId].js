import getDb from '../../_lib/db.js';
import { ensureSchema } from '../../_lib/schema.js';
import { requireAuth } from '../../_lib/auth.js';

function formatAssessment(row) {
  return {
    _id: row.id, id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    type: row.type,
    responses: row.responses,
    totalScore: row.total_score,
    severity: row.severity,
    severityLevel: row.severity_level,
    clusterScores: row.cluster_scores,
    clustersMet: row.clusters_met,
    diagnosis: row.diagnosis,
    clinicalFlags: row.clinical_flags,
    recommendations: row.recommendations,
    notes: row.notes,
    administeredAt: row.administered_at,
  };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);
    const { patientId } = req.query;

    // Verify patient ownership
    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    // All assessments sorted by date ascending (for chart display)
    const assessmentRows = await sql`SELECT * FROM assessments WHERE patient_id = ${patientId} ORDER BY administered_at ASC`;
    const assessments = assessmentRows.map(formatAssessment);

    // Count of each severity level across all assessments
    const severityCounts = {};
    for (const assessment of assessments) {
      const severity = assessment.severity || 'Unknown';
      severityCounts[severity] = (severityCounts[severity] || 0) + 1;
    }

    // Most recent assessment of each type
    const latestByType = {};
    const types = ['PHQ-9', 'GAD-7', 'PCL-5'];

    for (const type of types) {
      const rows = await sql`SELECT * FROM assessments WHERE patient_id = ${patientId} AND type = ${type} ORDER BY administered_at DESC LIMIT 1`;
      if (rows.length > 0) {
        latestByType[type] = formatAssessment(rows[0]);
      }
    }

    // Mood trend from sessions
    const moodRows = await sql`SELECT session_date, mood_rating FROM sessions WHERE patient_id = ${patientId} AND mood_rating IS NOT NULL ORDER BY session_date ASC`;
    const moodTrend = moodRows.map((s) => ({
      sessionDate: s.session_date,
      moodRating: s.mood_rating,
    }));

    res.status(200).json({
      assessments,
      severityCounts,
      latestByType,
      moodTrend,
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
