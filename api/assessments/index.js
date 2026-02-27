import dbConnect from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import Assessment from '../_lib/models/Assessment.js';
import Patient from '../_lib/models/Patient.js';
import { scorePHQ9, scoreGAD7, scorePCL5, generateDiagnosis } from '../_lib/scoring.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await dbConnect();

    const { userId } = requireAuth(req);

    // GET: list all assessments for the clinician
    if (req.method === 'GET') {
      const assessments = await Assessment.find({ clinicianId: userId })
        .sort({ administeredAt: -1 })
        .limit(100);
      return res.status(200).json(assessments);
    }

    // POST: create new assessment
    const { patientId, type, responses, notes } = req.body;

    if (!patientId || !type || !responses) {
      throw { status: 400, message: 'patientId, type, and responses are required' };
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw { status: 404, message: 'Patient not found' };
    }

    if (patient.clinicianId.toString() !== userId) {
      throw { status: 403, message: 'Not authorized to access this patient' };
    }

    let scoringResults = {};
    const typeKey = type.replace('-', '');

    if (type === 'PHQ-9') {
      scoringResults = scorePHQ9(responses);
    } else if (type === 'GAD-7') {
      scoringResults = scoreGAD7(responses);
    } else if (type === 'PCL-5') {
      scoringResults = scorePCL5(responses);
    } else {
      throw { status: 400, message: 'Invalid assessment type' };
    }

    const diagnosisReport = generateDiagnosis(typeKey, scoringResults);

    const assessment = await Assessment.create({
      patientId,
      clinicianId: userId,
      type,
      responses,
      notes,
      totalScore: scoringResults.totalScore,
      severity: scoringResults.severity,
      severityLevel: scoringResults.severityLevel,
      clinicalFlags: scoringResults.clinicalFlags,
      recommendations: scoringResults.recommendations,
      diagnosis: scoringResults.diagnosis,
      clusterScores: scoringResults.clusterScores
        ? {
            B: scoringResults.clusterScores.B?.total ?? scoringResults.clusterScores.B,
            C: scoringResults.clusterScores.C?.total ?? scoringResults.clusterScores.C,
            D: scoringResults.clusterScores.D?.total ?? scoringResults.clusterScores.D,
            E: scoringResults.clusterScores.E?.total ?? scoringResults.clusterScores.E,
          }
        : undefined,
      clustersMet: scoringResults.clustersMet || undefined,
    });

    res.status(201).json(assessment);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Server error' });
  }
}
