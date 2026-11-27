import getDb from '../../_lib/db.js';
import { ensureSchema } from '../../_lib/schema.js';
import { requireAuth } from '../../_lib/auth.js';
import { formatClinicalReport } from '../../_lib/formatters.js';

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

    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    const rows = await sql`
      SELECT * FROM clinical_reports
      WHERE patient_id = ${patientId}
      ORDER BY created_at DESC
    `;

    res.status(200).json(rows.map(formatClinicalReport));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
