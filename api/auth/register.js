import dbConnect from '../_lib/db.js';
import jwt from 'jsonwebtoken';
import User from '../_lib/models/User.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { name, email, password, specialization, licenseNumber } = req.body;

    if (!name || !email || !password) {
      throw { status: 400, message: 'Name, email, and password are required' };
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw { status: 409, message: 'Email already registered' };
    }

    const user = await User.create({
      name,
      email,
      password,
      specialization,
      licenseNumber,
    });

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: user.toJSON() });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
