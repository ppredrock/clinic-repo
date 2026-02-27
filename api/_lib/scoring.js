/**
 * DSM-5 Scoring Algorithms for Clinical Assessments
 *
 * Implements validated scoring for:
 *   - PHQ-9 (Patient Health Questionnaire-9) - Depression
 *   - GAD-7 (Generalized Anxiety Disorder-7) - Anxiety
 *   - PCL-5 (PTSD Checklist for DSM-5) - PTSD
 *
 * IMPORTANT: All outputs are provisional and must be reviewed by a
 * licensed clinician. These algorithms do not replace clinical judgment.
 */

// ---------------------------------------------------------------------------
// PHQ-9 Scoring
// ---------------------------------------------------------------------------

const PHQ9_SEVERITY = [
  { min: 0, max: 4, label: "Minimal", level: 0 },
  { min: 5, max: 9, label: "Mild", level: 1 },
  { min: 10, max: 14, label: "Moderate", level: 2 },
  { min: 15, max: 19, label: "Moderately Severe", level: 3 },
  { min: 20, max: 27, label: "Severe", level: 4 },
];

/**
 * Score a completed PHQ-9 assessment.
 *
 * @param {Array<{questionIndex: number, score: number}>} responses
 *   Array of 9 responses, each with questionIndex (0-8) and score (0-3).
 * @returns {object} Scoring result with totalScore, severity, severityLevel,
 *   clinicalFlags, recommendations, and diagnosis.
 */
function scorePHQ9(responses) {
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error("PHQ-9 requires an array of responses.");
  }

  // Build a score map keyed by question index
  const scoreMap = new Map();
  for (const r of responses) {
    scoreMap.set(r.questionIndex, r.score);
  }

  // Total score (0-27)
  const totalScore = responses.reduce((sum, r) => sum + r.score, 0);

  // Determine severity band
  const band = PHQ9_SEVERITY.find(
    (b) => totalScore >= b.min && totalScore <= b.max
  );
  const severity = band ? band.label : "Unknown";
  const severityLevel = band ? band.level : -1;

  // DSM-5 Major Depressive Episode provisional rule:
  //   >= 5 of the 9 items scored >= 2, AND item 1 (index 0) or item 2 (index 1) >= 2
  const itemsAtOrAboveTwo = responses.filter((r) => r.score >= 2).length;
  const coreSymptomMet =
    (scoreMap.get(0) || 0) >= 2 || (scoreMap.get(1) || 0) >= 2;
  const dsm5CriteriaMet = itemsAtOrAboveTwo >= 5 && coreSymptomMet;

  // Clinical flags
  const clinicalFlags = [];

  // Q9 (index 8) - suicidal ideation screening
  const q9Score = scoreMap.get(8) || 0;
  if (q9Score > 0) {
    clinicalFlags.push({
      flag: "SUICIDAL_IDEATION",
      severity: q9Score >= 2 ? "critical" : "warning",
      message:
        "Patient endorsed suicidal ideation (Question 9). Immediate clinical review required.",
      questionIndex: 8,
      score: q9Score,
    });
  }

  if (dsm5CriteriaMet) {
    clinicalFlags.push({
      flag: "DSM5_MDE_PROVISIONAL",
      severity: "clinical",
      message:
        "Provisional DSM-5 Major Depressive Episode criteria may be met based on symptom count and core symptom endorsement.",
    });
  }

  // Recommendations
  const recommendations = [];

  if (totalScore <= 4) {
    recommendations.push(
      "Scores suggest minimal depressive symptoms. Routine monitoring recommended."
    );
  } else if (totalScore <= 9) {
    recommendations.push(
      "Mild depressive symptoms detected. Consider watchful waiting and follow-up reassessment in 2-4 weeks."
    );
    recommendations.push(
      "Psychoeducation and self-management strategies may be appropriate."
    );
  } else if (totalScore <= 14) {
    recommendations.push(
      "Moderate depressive symptoms detected. Consider a treatment plan including psychotherapy (e.g., CBT, IPT)."
    );
    recommendations.push(
      "Pharmacotherapy consultation may be warranted depending on patient history and preference."
    );
  } else if (totalScore <= 19) {
    recommendations.push(
      "Moderately severe depressive symptoms detected. Active treatment with psychotherapy and/or pharmacotherapy is indicated."
    );
    recommendations.push(
      "Consider referral to a psychiatrist for medication evaluation."
    );
  } else {
    recommendations.push(
      "Severe depressive symptoms detected. Immediate treatment with combined psychotherapy and pharmacotherapy is strongly recommended."
    );
    recommendations.push(
      "Assess for safety risk and consider higher level of care if indicated."
    );
  }

  if (q9Score > 0) {
    recommendations.unshift(
      "IMMEDIATE: Conduct a comprehensive suicide risk assessment. Ensure patient safety before proceeding."
    );
  }

  // Provisional diagnosis string
  const diagnosis = dsm5CriteriaMet
    ? `Provisional Major Depressive Episode (PHQ-9 total: ${totalScore}, severity: ${severity}). DSM-5 symptom criteria provisionally met.`
    : `Depressive symptoms at ${severity.toLowerCase()} level (PHQ-9 total: ${totalScore}). DSM-5 Major Depressive Episode criteria not fully met at this time.`;

  return {
    totalScore,
    severity,
    severityLevel,
    clinicalFlags,
    recommendations,
    diagnosis,
  };
}

// ---------------------------------------------------------------------------
// GAD-7 Scoring
// ---------------------------------------------------------------------------

const GAD7_SEVERITY = [
  { min: 0, max: 4, label: "Minimal", level: 0 },
  { min: 5, max: 9, label: "Mild", level: 1 },
  { min: 10, max: 14, label: "Moderate", level: 2 },
  { min: 15, max: 21, label: "Severe", level: 3 },
];

/**
 * Score a completed GAD-7 assessment.
 *
 * @param {Array<{questionIndex: number, score: number}>} responses
 *   Array of 7 responses, each with questionIndex (0-6) and score (0-3).
 * @returns {object} Scoring result with totalScore, severity, severityLevel,
 *   clinicalFlags, recommendations, and diagnosis.
 */
function scoreGAD7(responses) {
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error("GAD-7 requires an array of responses.");
  }

  const totalScore = responses.reduce((sum, r) => sum + r.score, 0);

  const band = GAD7_SEVERITY.find(
    (b) => totalScore >= b.min && totalScore <= b.max
  );
  const severity = band ? band.label : "Unknown";
  const severityLevel = band ? band.level : -1;

  // Clinical significance threshold
  const clinicallySignificant = totalScore >= 10;

  const clinicalFlags = [];

  if (clinicallySignificant) {
    clinicalFlags.push({
      flag: "CLINICALLY_SIGNIFICANT_ANXIETY",
      severity: "clinical",
      message: `GAD-7 score of ${totalScore} meets or exceeds the clinical significance threshold (>= 10). Further diagnostic evaluation is recommended.`,
    });
  }

  if (totalScore >= 15) {
    clinicalFlags.push({
      flag: "SEVERE_ANXIETY",
      severity: "warning",
      message:
        "GAD-7 score indicates severe anxiety symptoms. Active treatment is strongly recommended.",
    });
  }

  const recommendations = [];

  if (totalScore <= 4) {
    recommendations.push(
      "Scores suggest minimal anxiety symptoms. Routine monitoring recommended."
    );
  } else if (totalScore <= 9) {
    recommendations.push(
      "Mild anxiety symptoms detected. Consider watchful waiting and reassessment in 2-4 weeks."
    );
    recommendations.push(
      "Psychoeducation about anxiety management and relaxation techniques may be helpful."
    );
  } else if (totalScore <= 14) {
    recommendations.push(
      "Moderate anxiety symptoms detected. Consider initiating evidence-based treatment such as CBT."
    );
    recommendations.push(
      "Pharmacotherapy (e.g., SSRI/SNRI) may be considered based on clinical presentation."
    );
  } else {
    recommendations.push(
      "Severe anxiety symptoms detected. Active treatment with psychotherapy and/or pharmacotherapy is strongly recommended."
    );
    recommendations.push(
      "Consider referral to a psychiatrist for medication evaluation and comprehensive anxiety assessment."
    );
    recommendations.push(
      "Evaluate for comorbid conditions including depression and substance use."
    );
  }

  const diagnosis = clinicallySignificant
    ? `Provisional Generalized Anxiety Disorder (GAD-7 total: ${totalScore}, severity: ${severity}). Score meets clinical significance threshold.`
    : `Anxiety symptoms at ${severity.toLowerCase()} level (GAD-7 total: ${totalScore}). Clinical significance threshold not met at this time.`;

  return {
    totalScore,
    severity,
    severityLevel,
    clinicalFlags,
    recommendations,
    diagnosis,
  };
}

// ---------------------------------------------------------------------------
// PCL-5 Scoring
// ---------------------------------------------------------------------------

const PCL5_CLUSTERS = {
  B: { name: "Intrusion", items: [0, 1, 2, 3, 4], required: 1 },
  C: { name: "Avoidance", items: [5, 6], required: 1 },
  D: { name: "Negative Cognitions and Mood", items: [7, 8, 9, 10, 11, 12, 13], required: 2 },
  E: { name: "Arousal and Reactivity", items: [14, 15, 16, 17, 18, 19], required: 2 },
};

const PCL5_CUTOFF = 33;

/**
 * Score a completed PCL-5 assessment.
 *
 * @param {Array<{questionIndex: number, score: number}>} responses
 *   Array of 20 responses, each with questionIndex (0-19) and score (0-4).
 * @returns {object} Scoring result with totalScore, severity, severityLevel,
 *   clinicalFlags, recommendations, diagnosis, clusterScores, and clustersMet.
 */
function scorePCL5(responses) {
  if (!Array.isArray(responses) || responses.length === 0) {
    throw new Error("PCL-5 requires an array of responses.");
  }

  // Build score map
  const scoreMap = new Map();
  for (const r of responses) {
    scoreMap.set(r.questionIndex, r.score);
  }

  const totalScore = responses.reduce((sum, r) => sum + r.score, 0);

  // Probable PTSD by total score
  const probablePTSD = totalScore >= PCL5_CUTOFF;

  // Cluster analysis: an item is "endorsed" if score >= 2
  const clusterScores = {};
  const clustersMet = {};
  let allClustersMet = true;

  for (const [clusterKey, cluster] of Object.entries(PCL5_CLUSTERS)) {
    const itemScores = cluster.items.map((i) => scoreMap.get(i) || 0);
    const clusterTotal = itemScores.reduce((s, v) => s + v, 0);
    const endorsedCount = itemScores.filter((s) => s >= 2).length;
    const met = endorsedCount >= cluster.required;

    clusterScores[clusterKey] = {
      name: cluster.name,
      total: clusterTotal,
      endorsedCount,
      requiredCount: cluster.required,
      items: cluster.items.map((i) => ({
        questionIndex: i,
        score: scoreMap.get(i) || 0,
        endorsed: (scoreMap.get(i) || 0) >= 2,
      })),
    };

    clustersMet[clusterKey] = met;

    if (!met) {
      allClustersMet = false;
    }
  }

  // DSM-5 PTSD: all 4 clusters met AND total >= 33
  const dsm5CriteriaMet = allClustersMet && probablePTSD;

  // Severity (descriptive, based on total score)
  let severity;
  let severityLevel;
  if (totalScore < 20) {
    severity = "Below threshold";
    severityLevel = 0;
  } else if (totalScore < 33) {
    severity = "Subthreshold";
    severityLevel = 1;
  } else if (totalScore < 50) {
    severity = "Moderate (Probable PTSD)";
    severityLevel = 2;
  } else if (totalScore < 65) {
    severity = "High";
    severityLevel = 3;
  } else {
    severity = "Very High";
    severityLevel = 4;
  }

  const clinicalFlags = [];

  if (dsm5CriteriaMet) {
    clinicalFlags.push({
      flag: "DSM5_PTSD_PROVISIONAL",
      severity: "clinical",
      message:
        "Provisional DSM-5 PTSD criteria met: total score >= 33 and all four symptom clusters endorsed at required levels.",
    });
  } else if (probablePTSD) {
    clinicalFlags.push({
      flag: "PROBABLE_PTSD",
      severity: "clinical",
      message: `PCL-5 total score of ${totalScore} meets the probable PTSD cutoff (>= 33), but not all DSM-5 cluster criteria are met.`,
    });
  }

  // Check for high re-experiencing / intrusion
  if (clusterScores.B && clusterScores.B.total >= 16) {
    clinicalFlags.push({
      flag: "HIGH_INTRUSION",
      severity: "warning",
      message:
        "Elevated intrusion/re-experiencing symptoms (Cluster B). Assess for acute distress and dissociative features.",
    });
  }

  // Check for high arousal (potential safety concern)
  if (clusterScores.E && clusterScores.E.total >= 18) {
    clinicalFlags.push({
      flag: "HIGH_AROUSAL",
      severity: "warning",
      message:
        "Elevated arousal and reactivity symptoms (Cluster E). Screen for self-destructive behavior and hypervigilance-related impairment.",
    });
  }

  const recommendations = [];

  if (totalScore < 20) {
    recommendations.push(
      "Scores are below the clinical threshold for PTSD. Routine monitoring is recommended."
    );
    recommendations.push(
      "If trauma exposure is recent, consider reassessment in 1-3 months to monitor for delayed onset."
    );
  } else if (totalScore < 33) {
    recommendations.push(
      "Subthreshold PTSD symptoms detected. Consider monitoring and supportive interventions."
    );
    recommendations.push(
      "Psychoeducation about trauma responses and coping strategies may be beneficial."
    );
  } else {
    recommendations.push(
      "Clinically significant PTSD symptoms detected. Evidence-based trauma-focused therapy is recommended (e.g., CPT, PE, EMDR)."
    );
    recommendations.push(
      "Consider a comprehensive trauma history and safety assessment."
    );
    recommendations.push(
      "Pharmacotherapy consultation (e.g., SSRI/SNRI) may be warranted as adjunct treatment."
    );

    if (dsm5CriteriaMet) {
      recommendations.push(
        "Provisional DSM-5 PTSD diagnosis is supported. Formal clinical interview (e.g., CAPS-5) is recommended to confirm diagnosis."
      );
    }
  }

  // Identify unmet clusters for targeted intervention
  const unmetClusters = Object.entries(clustersMet)
    .filter(([, met]) => !met)
    .map(([key]) => `${key} (${PCL5_CLUSTERS[key].name})`);

  if (probablePTSD && unmetClusters.length > 0) {
    recommendations.push(
      `Cluster criteria not met for: ${unmetClusters.join(", ")}. Subthreshold cluster presentation warrants continued monitoring.`
    );
  }

  const diagnosis = dsm5CriteriaMet
    ? `Provisional PTSD (PCL-5 total: ${totalScore}, severity: ${severity}). DSM-5 symptom cluster criteria provisionally met across all four clusters. Formal diagnostic interview recommended.`
    : probablePTSD
      ? `Probable PTSD indicated by total score (PCL-5 total: ${totalScore}, severity: ${severity}), but full DSM-5 cluster criteria not met. Further clinical evaluation recommended.`
      : `PTSD symptoms at ${severity.toLowerCase()} level (PCL-5 total: ${totalScore}). Current scores do not meet provisional PTSD diagnostic thresholds.`;

  return {
    totalScore,
    severity,
    severityLevel,
    clinicalFlags,
    recommendations,
    diagnosis,
    clusterScores,
    clustersMet,
  };
}

// ---------------------------------------------------------------------------
// Generate Diagnosis
// ---------------------------------------------------------------------------

/**
 * Combine scoring results and generate a provisional diagnosis string.
 *
 * @param {"PHQ9"|"GAD7"|"PCL5"} type - The assessment type.
 * @param {object} scoringResult - The result from the corresponding scoring function.
 * @returns {object} Structured diagnosis output.
 */
function generateDiagnosis(type, scoringResult) {
  if (!scoringResult) {
    throw new Error("A scoring result object is required.");
  }

  const timestamp = new Date().toISOString();

  const assessmentLabels = {
    PHQ9: "Patient Health Questionnaire-9 (PHQ-9)",
    GAD7: "Generalized Anxiety Disorder-7 (GAD-7)",
    PCL5: "PTSD Checklist for DSM-5 (PCL-5)",
  };

  const icdCodes = {
    PHQ9: { code: "F32", description: "Major depressive episode" },
    GAD7: { code: "F41.1", description: "Generalized anxiety disorder" },
    PCL5: { code: "F43.10", description: "Post-traumatic stress disorder" },
  };

  const assessmentName = assessmentLabels[type] || type;
  const icd = icdCodes[type] || { code: "N/A", description: "N/A" };

  const hasCriticalFlags = scoringResult.clinicalFlags.some(
    (f) => f.severity === "critical"
  );

  const hasClinicalFlags = scoringResult.clinicalFlags.some(
    (f) => f.severity === "clinical"
  );

  let urgency = "routine";
  if (hasCriticalFlags) {
    urgency = "immediate";
  } else if (hasClinicalFlags && scoringResult.severityLevel >= 3) {
    urgency = "urgent";
  } else if (hasClinicalFlags) {
    urgency = "priority";
  }

  const provisionalDiagnosis = {
    timestamp,
    assessmentType: type,
    assessmentName,
    provisionalDiagnosis: scoringResult.diagnosis,
    icdCode: icd.code,
    icdDescription: icd.description,
    totalScore: scoringResult.totalScore,
    severity: scoringResult.severity,
    severityLevel: scoringResult.severityLevel,
    urgency,
    clinicalFlags: scoringResult.clinicalFlags,
    recommendations: scoringResult.recommendations,
    disclaimer:
      "This is a provisional, screening-level result generated from a validated self-report instrument. " +
      "It does not constitute a formal clinical diagnosis. A comprehensive clinical evaluation by a " +
      "licensed mental health professional is required to confirm any diagnostic impressions. " +
      "Clinical judgment should always supersede algorithmic scoring.",
  };

  // Include cluster data for PCL-5
  if (type === "PCL5" && scoringResult.clusterScores) {
    provisionalDiagnosis.clusterScores = scoringResult.clusterScores;
    provisionalDiagnosis.clustersMet = scoringResult.clustersMet;
  }

  return provisionalDiagnosis;
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export { scorePHQ9, scoreGAD7, scorePCL5, generateDiagnosis };
