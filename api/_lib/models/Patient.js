import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  clinicianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['male', 'female', 'non-binary', 'other', 'prefer-not-to-say'] },
  contactEmail: { type: String, trim: true },
  contactPhone: { type: String, trim: true },
  referralSource: { type: String, trim: true },
  presentingConcerns: [{ type: String }],
  status: { type: String, enum: ['active', 'discharged', 'on-hold'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Patient || mongoose.model('Patient', patientSchema);
