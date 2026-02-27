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

    const rows = await sql`SELECT * FROM assessments WHERE patient_id = ${patientId} ORDER BY administered_at DESC`;

    res.status(200).json(rows.map(formatAssessment));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
