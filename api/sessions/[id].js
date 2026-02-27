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

  if (req.method !== 'PUT') {
    res.setHeader('Allow', 'PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);
    const { id } = req.query;

    const {
      sessionDate,
      sessionNumber,
      notes,
      moodRating,
      riskLevel,
      interventionsUsed,
      nextSessionGoals,
    } = req.body;

    // Build SET clauses dynamically for only provided fields
    // First verify the session exists and belongs to this clinician
    const existing = await sql`SELECT * FROM sessions WHERE id = ${id} AND clinician_id = ${userId}`;
    if (existing.length === 0) {
      throw { status: 404, message: 'Session not found' };
    }

    const current = existing[0];

    const rows = await sql`UPDATE sessions SET
      session_date = ${sessionDate !== undefined ? sessionDate : current.session_date},
      session_number = ${sessionNumber !== undefined ? sessionNumber : current.session_number},
      notes = ${notes !== undefined ? notes : current.notes},
      mood_rating = ${moodRating !== undefined ? moodRating : current.mood_rating},
      risk_level = ${riskLevel !== undefined ? riskLevel : current.risk_level},
      interventions_used = ${interventionsUsed !== undefined ? interventionsUsed : current.interventions_used},
      next_session_goals = ${nextSessionGoals !== undefined ? nextSessionGoals : current.next_session_goals}
      WHERE id = ${id} AND clinician_id = ${userId}
      RETURNING *`;

    res.status(200).json(formatSession(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
