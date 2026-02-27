import { requireAuth } from '../_lib/auth.js';
import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';

function formatPatient(row) {
  return {
    _id: row.id,
    id: row.id,
    clinicianId: row.clinician_id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    referralSource: row.referral_source,
    presentingConcerns: row.presenting_concerns || [],
    status: row.status,
    createdAt: row.created_at,
  };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (!['GET', 'PUT', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);
    const { id } = req.query;

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT * FROM patients WHERE id = ${id} AND clinician_id = ${userId}
      `;

      if (rows.length === 0) {
        throw { status: 404, message: 'Patient not found' };
      }

      return res.status(200).json(formatPatient(rows[0]));
    }

    if (req.method === 'PUT') {
      const {
        firstName,
        lastName,
        dateOfBirth,
        gender,
        contactEmail,
        contactPhone,
        referralSource,
        presentingConcerns,
        status,
      } = req.body;

      const rows = await sql`
        UPDATE patients SET
          first_name = COALESCE(${firstName || null}, first_name),
          last_name = COALESCE(${lastName || null}, last_name),
          date_of_birth = COALESCE(${dateOfBirth || null}, date_of_birth),
          gender = COALESCE(${gender || null}, gender),
          contact_email = COALESCE(${contactEmail || null}, contact_email),
          contact_phone = COALESCE(${contactPhone || null}, contact_phone),
          referral_source = COALESCE(${referralSource || null}, referral_source),
          presenting_concerns = COALESCE(${presentingConcerns || null}, presenting_concerns),
          status = COALESCE(${status || null}, status)
        WHERE id = ${id} AND clinician_id = ${userId}
        RETURNING *
      `;

      if (rows.length === 0) {
        throw { status: 404, message: 'Patient not found' };
      }

      return res.status(200).json(formatPatient(rows[0]));
    }

    if (req.method === 'DELETE') {
      const rows = await sql`
        DELETE FROM patients WHERE id = ${id} AND clinician_id = ${userId} RETURNING id
      `;

      if (rows.length === 0) {
        throw { status: 404, message: 'Patient not found' };
      }

      return res.status(200).json({ message: 'Patient deleted successfully' });
    }
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
