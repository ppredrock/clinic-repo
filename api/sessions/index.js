import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';
import { requireAuth } from '../_lib/auth.js';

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

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);
    const {
      patientId,
      sessionDate,
      sessionNumber,
      notes,
      moodRating,
      riskLevel,
      interventionsUsed,
      nextSessionGoals,
    } = req.body;

    if (!patientId) {
      throw { status: 400, message: 'patientId is required' };
    }

    // Verify patient ownership
    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    const rows = await sql`INSERT INTO sessions
      (patient_id, clinician_id, session_date, session_number, notes, mood_rating, risk_level, interventions_used, next_session_goals)
      VALUES (${patientId}, ${userId}, ${sessionDate || null}, ${sessionNumber || null}, ${notes || null},
        ${moodRating || null}, ${riskLevel || 'none'}, ${interventionsUsed || []}, ${nextSessionGoals || null})
      RETURNING *`;

    res.status(201).json(formatSession(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
