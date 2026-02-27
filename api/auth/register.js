import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import getDb from '../_lib/db.js';
import { ensureSchema } from '../_lib/schema.js';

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

    const { name, email, password, specialization, licenseNumber } = req.body;

    if (!name || !email || !password) {
      throw { status: 400, message: 'Name, email, and password are required' };
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${email.toLowerCase()}`;
    if (existing.length > 0) {
      throw { status: 409, message: 'Email already registered' };
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const rows = await sql`
      INSERT INTO users (name, email, password, specialization, license_number)
      VALUES (${name}, ${email.toLowerCase()}, ${hashedPassword}, ${specialization || null}, ${licenseNumber || null})
      RETURNING id, name, email, specialization, license_number, created_at
    `;

    const token = jwt.sign(
      { userId: rows[0].id, email: rows[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: rows[0].id,
        name: rows[0].name,
        email: rows[0].email,
        specialization: rows[0].specialization,
        licenseNumber: rows[0].license_number,
      },
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
