import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';
import { requireAuth } from '../_lib/auth.js';
import { formatAssessment } from '../_lib/formatters.js';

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
    const { id } = req.query;

    const rows = await sql`SELECT * FROM assessments WHERE id = ${id} AND clinician_id = ${userId}`;
    if (rows.length === 0) {
      throw { status: 404, message: 'Assessment not found' };
    }

    res.status(200).json(formatAssessment(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
