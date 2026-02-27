import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Session from '../_lib/models/Session.js';
import Patient from '../_lib/models/Patient.js';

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

    const { userId } = requireAuth(req);
    const {
      patientId,
      sessionDate,
      sessionNumber,
      notes,
      moodRating,
      riskLevel,
      interventionsUsed,
      nextSessionGoals,
    } = req.body;

    if (!patientId) {
      throw { status: 400, message: 'patientId is required' };
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw { status: 404, message: 'Patient not found' };
    }

    if (patient.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to access this patient' };
    }

    const session = await Session.create({
      patientId,
      clinicianId: userId,
      sessionDate,
      sessionNumber,
      notes,
      moodRating,
      riskLevel,
      interventionsUsed,
      nextSessionGoals,
    });

    res.status(201).json(session);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
