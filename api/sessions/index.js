import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';
import { requireAuth } from '../_lib/auth.js';
import { formatSession, serializeJson } from '../_lib/formatters.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();
    const { userId } = requireAuth(req);

    if (req.method === 'GET') {
      const { patientId } = req.query;
      if (!patientId) {
        throw { status: 400, message: 'patientId is required' };
      }

      const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
      if (patientRows.length === 0) {
        throw { status: 404, message: 'Patient not found' };
      }

      const rows = await sql`SELECT * FROM sessions WHERE patient_id = ${patientId} ORDER BY session_date DESC`;
      return res.status(200).json(rows.map(formatSession));
    }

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

    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    const rows = await sql`INSERT INTO sessions
      (patient_id, clinician_id, session_date, session_number, notes, mood_rating, risk_level, interventions_used, next_session_goals)
      VALUES (${patientId}, ${userId}, ${sessionDate || null}, ${sessionNumber || null}, ${notes || null},
        ${moodRating || null}, ${riskLevel || 'none'}, ${serializeJson(interventionsUsed || [], '[]')}, ${nextSessionGoals || null})
      RETURNING *`;

    res.status(201).json(formatSession(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
