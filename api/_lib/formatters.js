export function parseJson(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function serializeJson(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export function formatPatient(row) {
  return {
    _id: row.id,
    id: row.id,
    clinicianId: row.clinician_id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    referralSource: row.referral_source,
    presentingConcerns: parseJson(row.presenting_concerns, []),
    status: row.status,
    createdAt: row.created_at,
  };
}

export function formatAssessment(row) {
  return {
    _id: row.id,
    id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    type: row.type,
    responses: parseJson(row.responses, []),
    totalScore: row.total_score,
    severity: row.severity,
    severityLevel: row.severity_level,
    clusterScores: parseJson(row.cluster_scores, null),
    clustersMet: parseJson(row.clusters_met, null),
    diagnosis: row.diagnosis,
    clinicalFlags: parseJson(row.clinical_flags, []),
    recommendations: parseJson(row.recommendations, []),
    notes: row.notes,
    administeredAt: row.administered_at,
  };
}

export function formatSession(row) {
  return {
    _id: row.id,
    id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    sessionDate: row.session_date,
    sessionNumber: row.session_number,
    notes: row.notes,
    moodRating: row.mood_rating,
    riskLevel: row.risk_level,
    interventionsUsed: parseJson(row.interventions_used, []),
    nextSessionGoals: row.next_session_goals,
    createdAt: row.created_at,
  };
}

export function formatClinicalReport(row) {
  return {
    _id: row.id,
    id: row.id,
    patientId: row.patient_id,
    clinicianId: row.clinician_id,
    title: row.title,
    reportType: row.report_type,
    content: row.content,
    structuredData: parseJson(row.structured_data, null),
    sourceFile: row.source_file,
    createdAt: row.created_at,
  };
}
