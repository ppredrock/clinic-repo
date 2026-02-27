import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Assessment from '../_lib/models/Assessment.js';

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
    const { id } = req.query;

    const assessment = await Assessment.findById(id);
    if (!assessment) {
      throw { status: 404, message: 'Assessment not found' };
    }

    if (assessment.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to access this assessment' };
    }

    res.status(200).json(assessment);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
