import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  clinicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionDate: { type: Date, default: Date.now },
  sessionNumber: { type: Number },
  notes: { type: String },
  moodRating: { type: Number, min: 1, max: 10 },
  riskLevel: { type: String, enum: ['none', 'low', 'moderate', 'high'], default: 'none' },
  interventionsUsed: [{ type: String }],
  nextSessionGoals: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Session || mongoose.model('Session', sessionSchema);
