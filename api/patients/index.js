import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Patient from '../_lib/models/Patient.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { userId } = requireAuth(req);

    if (req.method === 'GET') {
      const { search, status } = req.query;

      const filter = { clinicianId: userId };

      if (status) {
        filter.status = status;
      }

      if (search) {
        const searchRegex = new RegExp(search, 'i');
        filter.$or = [
          { firstName: searchRegex },
          { lastName: searchRegex },
        ];
      }

      const patients = await Patient.find(filter).sort({ createdAt: -1 });

      return res.status(200).json(patients);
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

      const patient = await Patient.create({
        clinicianId: userId,
        firstName,
        lastName,
        dateOfBirth,
        gender,
        contactEmail,
        contactPhone,
        referralSource,
        presentingConcerns,
        status,
      });

      return res.status(201).json(patient);
    }
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
