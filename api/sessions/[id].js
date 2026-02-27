import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Session from '../_lib/models/Session.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'PUT') {
    res.setHeader('Allow', 'PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { userId } = requireAuth(req);
    const { id } = req.query;

    const session = await Session.findById(id);
    if (!session) {
      throw { status: 404, message: 'Session not found' };
    }

    if (session.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to update this session' };
    }

    const {
      sessionDate,
      sessionNumber,
      notes,
      moodRating,
      riskLevel,
      interventionsUsed,
      nextSessionGoals,
    } = req.body;

    if (sessionDate !== undefined) session.sessionDate = sessionDate;
    if (sessionNumber !== undefined) session.sessionNumber = sessionNumber;
    if (notes !== undefined) session.notes = notes;
    if (moodRating !== undefined) session.moodRating = moodRating;
    if (riskLevel !== undefined) session.riskLevel = riskLevel;
    if (interventionsUsed !== undefined) session.interventionsUsed = interventionsUsed;
    if (nextSessionGoals !== undefined) session.nextSessionGoals = nextSessionGoals;

    await session.save();

    res.status(200).json(session);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
