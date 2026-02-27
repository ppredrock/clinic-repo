import mongoose from 'mongoose';

const assessmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  clinicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['PHQ-9', 'GAD-7', 'PCL-5'], required: true },
  responses: [{
    questionIndex: { type: Number, required: true },
    score: { type: Number, required: true },
  }],
  totalScore: { type: Number },
  severity: { type: String },
  severityLevel: { type: Number },
  clusterScores: {
    B: { type: Number },
    C: { type: Number },
    D: { type: Number },
    E: { type: Number },
  },
  clustersMet: {
    B: { type: Boolean },
    C: { type: Boolean },
    D: { type: Boolean },
    E: { type: Boolean },
  },
  diagnosis: { type: String },
  clinicalFlags: [{
    flag: String,
    description: String,
    severity: { type: String, enum: ['info', 'warning', 'critical'] },
  }],
  recommendations: [{ type: String }],
  notes: { type: String },
  administeredAt: { type: Date, default: Date.now },
});

export default mongoose.models.Assessment || mongoose.model('Assessment', assessmentSchema);
