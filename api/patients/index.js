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

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await ensureSchema();
    const sql = getDb();

    const { userId } = requireAuth(req);

    if (req.method === 'GET') {
      const { search, status } = req.query;

      let rows;

      if (search && status) {
        const pattern = `%${search}%`;
        rows = await sql`
          SELECT * FROM patients
          WHERE clinician_id = ${userId}
            AND status = ${status}
            AND (first_name ILIKE ${pattern} OR last_name ILIKE ${pattern})
          ORDER BY created_at DESC
        `;
      } else if (search) {
        const pattern = `%${search}%`;
        rows = await sql`
          SELECT * FROM patients
          WHERE clinician_id = ${userId}
            AND (first_name ILIKE ${pattern} OR last_name ILIKE ${pattern})
          ORDER BY created_at DESC
        `;
      } else if (status) {
        rows = await sql`
          SELECT * FROM patients
          WHERE clinician_id = ${userId}
            AND status = ${status}
          ORDER BY created_at DESC
        `;
      } else {
        rows = await sql`
          SELECT * FROM patients
          WHERE clinician_id = ${userId}
          ORDER BY created_at DESC
        `;
      }

      return res.status(200).json(rows.map(formatPatient));
    }

    if (req.method === 'POST') {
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

      if (!firstName || !lastName) {
        throw { status: 400, message: 'First name and last name are required' };
      }

      const rows = await sql`
        INSERT INTO patients (
          clinician_id, first_name, last_name, date_of_birth, gender,
          contact_email, contact_phone, referral_source, presenting_concerns, status
        ) VALUES (
          ${userId}, ${firstName}, ${lastName}, ${dateOfBirth || null}, ${gender || null},
          ${contactEmail || null}, ${contactPhone || null}, ${referralSource || null},
          ${presentingConcerns || null}, ${status || 'active'}
        )
        RETURNING *
      `;

      return res.status(201).json(formatPatient(rows[0]));
    }
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
