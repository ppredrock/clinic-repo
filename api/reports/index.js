import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';
import { requireAuth } from '../_lib/auth.js';
import { formatClinicalReport, serializeJson } from '../_lib/formatters.js';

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

      const rows = await sql`
        SELECT * FROM clinical_reports
        WHERE patient_id = ${patientId}
        ORDER BY created_at DESC
      `;
      return res.status(200).json(rows.map(formatClinicalReport));
    }

    const { patientId, title, reportType, content, structuredData, sourceFile } = req.body;

    if (!patientId || !title || !reportType || !content) {
      throw { status: 400, message: 'patientId, title, reportType, and content are required' };
    }

    const patientRows = await sql`SELECT id FROM patients WHERE id = ${patientId} AND clinician_id = ${userId}`;
    if (patientRows.length === 0) {
      throw { status: 404, message: 'Patient not found' };
    }

    const rows = await sql`
      INSERT INTO clinical_reports (
        patient_id, clinician_id, title, report_type, content, structured_data, source_file
      ) VALUES (
        ${patientId}, ${userId}, ${title}, ${reportType}, ${content},
        ${structuredData ? serializeJson(structuredData) : null}, ${sourceFile || null}
      )
      RETURNING *
    `;

    res.status(201).json(formatClinicalReport(rows[0]));
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
