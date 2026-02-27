import getDb from '../../_lib/db.js';
import { ensureSchema } from '../../_lib/schema.js';
import { requireAuth } from '../../_lib/auth.js';

function formatSession(row) {
  return {
    _id: row.id, id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    sessionDate: row.session_date,
    sessionNumber: row.session_number,
    notes: row.notes,
    moodRating: row.mood_rating,
    riskLevel: row.risk_level,
    interventionsUsed: row.interventions_used || [],
    nextSessionGoals: row.next_session_goals,
    createdAt: row.created_at,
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

    const rows = await sql`SELECT * FROM sessions WHERE patient_id = ${patientId} ORDER BY session_date DESC`;

    res.status(200).json(rows.map(formatSession));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
