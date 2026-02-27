import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Patient from '../_lib/models/Patient.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (!['GET', 'PUT', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { userId } = requireAuth(req);
    const { id } = req.query;

    const patient = await Patient.findById(id);
    if (!patient) {
      throw { status: 404, message: 'Patient not found' };
    }

    if (patient.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to access this patient' };
    }

    if (req.method === 'GET') {
      return res.status(200).json(patient);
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

      if (firstName !== undefined) patient.firstName = firstName;
      if (lastName !== undefined) patient.lastName = lastName;
      if (dateOfBirth !== undefined) patient.dateOfBirth = dateOfBirth;
      if (gender !== undefined) patient.gender = gender;
      if (contactEmail !== undefined) patient.contactEmail = contactEmail;
      if (contactPhone !== undefined) patient.contactPhone = contactPhone;
      if (referralSource !== undefined) patient.referralSource = referralSource;
      if (presentingConcerns !== undefined) patient.presentingConcerns = presentingConcerns;
      if (status !== undefined) patient.status = status;

      await patient.save();

      return res.status(200).json(patient);
    }

    if (req.method === 'DELETE') {
      await Patient.findByIdAndDelete(id);
      return res.status(200).json({ message: 'Patient deleted successfully' });
    }
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
