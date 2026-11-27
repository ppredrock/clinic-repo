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

    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      throw { status: 400, message: 'Email and password are required' };
    }

    const rows = await sql`SELECT * FROM users WHERE email = ${email.toLowerCase()}`;
    if (rows.length === 0) {
      throw { status: 401, message: 'Invalid email or password' };
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw { status: 401, message: 'Invalid email or password' };
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: rememberMe ? '30d' : '1d' }
    );

    res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        specialization: user.specialization,
        licenseNumber: user.license_number,
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
