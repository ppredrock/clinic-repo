import { requireAuth } from '../_lib/auth.js';
import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';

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

    const rows = await sql`
      SELECT id, name, email, specialization, license_number, created_at
      FROM users WHERE id = ${userId}
    `;

    if (rows.length === 0) {
      throw { status: 404, message: 'User not found' };
    }

    const user = rows[0];

    res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      specialization: user.specialization,
      licenseNumber: user.license_number,
      createdAt: user.created_at,
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
