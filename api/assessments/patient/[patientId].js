import dbConnect from '../../_lib/db.js';
import { requireAuth } from '../../_lib/auth.js';
import Assessment from '../../_lib/models/Assessment.js';
import Patient from '../../_lib/models/Patient.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { userId } = requireAuth(req);
    const { patientId } = req.query;

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw { status: 404, message: 'Patient not found' };
    }

    if (patient.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to access this patient' };
    }

    const assessments = await Assessment.find({ patientId }).sort({ administeredAt: -1 });

    res.status(200).json(assessments);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
