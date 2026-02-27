import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';
import { requireAuth } from '../_lib/auth.js';
import { scorePHQ9, scoreGAD7, scorePCL5, generateDiagnosis } from '../_lib/scoring.js';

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

  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);

    // GET: list all assessments for the clinician
    if (req.method === 'GET') {
      const rows = await sql`SELECT * FROM assessments WHERE clinician_id = ${userId} ORDER BY administered_at DESC LIMIT 100`;
      return res.status(200).json(rows.map(formatAssessment));
    }

    // POST: create new assessment
    const { patientId, type, responses, notes } = req.body;

    if (!patientId || !type || !responses) {
      throw { status: 400, message: 'patientId, type, and responses are required' };
    }

    // Verify patient ownership
    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    let scoringResults = {};
    const typeKey = type.replace('-', '');

    if (type === 'PHQ-9') {
      scoringResults = scorePHQ9(responses);
    } else if (type === 'GAD-7') {
      scoringResults = scoreGAD7(responses);
    } else if (type === 'PCL-5') {
      scoringResults = scorePCL5(responses);
    } else {
      throw { status: 400, message: 'Invalid assessment type' };
    }

    const diagnosisReport = generateDiagnosis(typeKey, scoringResults);

    // Simplify cluster scores - extract .total from each cluster object if it's an object
    const clusterScoresSimple = scoringResults.clusterScores ? {
      B: scoringResults.clusterScores.B?.total ?? scoringResults.clusterScores.B,
      C: scoringResults.clusterScores.C?.total ?? scoringResults.clusterScores.C,
      D: scoringResults.clusterScores.D?.total ?? scoringResults.clusterScores.D,
      E: scoringResults.clusterScores.E?.total ?? scoringResults.clusterScores.E,
    } : null;

    const rows = await sql`INSERT INTO assessments
      (patient_id, clinician_id, type, responses, total_score, severity, severity_level,
       cluster_scores, clusters_met, diagnosis, clinical_flags, recommendations, notes)
      VALUES (${patientId}, ${userId}, ${type},
        ${JSON.stringify(responses)}::jsonb,
        ${scoringResults.totalScore}, ${scoringResults.severity}, ${scoringResults.severityLevel},
        ${clusterScoresSimple ? JSON.stringify(clusterScoresSimple) : null}::jsonb,
        ${scoringResults.clustersMet ? JSON.stringify(scoringResults.clustersMet) : null}::jsonb,
        ${scoringResults.diagnosis},
        ${JSON.stringify(scoringResults.clinicalFlags)}::jsonb,
        ${JSON.stringify(scoringResults.recommendations)}::jsonb,
        ${notes || null})
      RETURNING *`;

    res.status(201).json(formatAssessment(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
