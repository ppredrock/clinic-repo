import dbConnect from '../../_lib/db.js';
import { requireAuth } from '../../_lib/auth.js';
import Assessment from '../../_lib/models/Assessment.js';
import Patient from '../../_lib/models/Patient.js';
import Session from '../../_lib/models/Session.js';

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

    // All assessments sorted by date ascending (for chart display)
    const assessments = await Assessment.find({ patientId }).sort({ administeredAt: 1 });

    // Count of each severity level across all assessments
    const severityCounts = {};
    for (const assessment of assessments) {
      const severity = assessment.severity || 'Unknown';
      severityCounts[severity] = (severityCounts[severity] || 0) + 1;
    }

    // Most recent assessment of each type
    const latestByType = {};
    const types = ['PHQ-9', 'GAD-7', 'PCL-5'];

    for (const type of types) {
      const latest = await Assessment.findOne({ patientId, type }).sort({ administeredAt: -1 });
      if (latest) {
        latestByType[type] = latest;
      }
    }

    // Mood trend from sessions
    const sessions = await Session.find({ patientId, moodRating: { $exists: true, $ne: null } })
      .sort({ sessionDate: 1 })
      .select('sessionDate moodRating');

    const moodTrend = sessions.map((s) => ({
      sessionDate: s.sessionDate,
      moodRating: s.moodRating,
    }));

    res.status(200).json({
      assessments,
      severityCounts,
      latestByType,
      moodTrend,
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
