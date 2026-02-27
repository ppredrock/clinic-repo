import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import AssessmentForm from '../components/AssessmentForm';
import {
  HiClipboardDocumentCheck,
  HiArrowLeft,
} from 'react-icons/hi2';

// ──────────────────────────────────────────────
// PHQ-9 (Patient Health Questionnaire-9)
// ──────────────────────────────────────────────
const PHQ9_QUESTIONS = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading the newspaper or watching television',
  'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead, or of hurting yourself in some way',
];

const PHQ9_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
];

// ──────────────────────────────────────────────
// GAD-7 (Generalized Anxiety Disorder-7)
// ──────────────────────────────────────────────
const GAD7_QUESTIONS = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
];

const GAD7_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' },
];

// ──────────────────────────────────────────────
// PCL-5 (PTSD Checklist for DSM-5)
// ──────────────────────────────────────────────
const PCL5_QUESTIONS = [
  // Cluster B: Intrusion (1-5)
  'Repeated, disturbing, and unwanted memories of the stressful experience?',
  'Repeated, disturbing dreams of the stressful experience?',
  'Suddenly feeling or acting as if the stressful experience were actually happening again (as if you were actually back there reliving it)?',
  'Feeling very upset when something reminded you of the stressful experience?',
  'Having strong physical reactions when something reminded you of the stressful experience (for example, heart pounding, trouble breathing, sweating)?',
  // Cluster C: Avoidance (6-7)
  'Avoiding memories, thoughts, or feelings related to the stressful experience?',
  'Avoiding external reminders of the stressful experience (for example, people, places, conversations, activities, objects, or situations)?',
  // Cluster D: Negative Cognitions and Mood (8-14)
  'Trouble remembering important parts of the stressful experience?',
  'Having strong negative beliefs about yourself, other people, or the world (for example, having thoughts such as: I am bad, there is something seriously wrong with me, no one can be trusted, the world is completely dangerous)?',
  'Blaming yourself or someone else for the stressful experience or what happened after it?',
  'Having strong negative feelings such as fear, horror, anger, guilt, or shame?',
  'Loss of interest in activities that you used to enjoy?',
  'Feeling distant or cut off from other people?',
  'Trouble experiencing positive feelings (for example, being unable to feel happiness or have loving feelings for people close to you)?',
  // Cluster E: Arousal and Reactivity (15-20)
  'Irritable behavior, angry outbursts, or acting aggressively?',
  'Taking too many risks or doing things that could cause you harm?',
  'Being "superalert" or watchful or on guard?',
  'Feeling jumpy or easily startled?',
  'Having difficulty concentrating?',
  'Trouble falling or staying asleep?',
];

const PCL5_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'A little bit' },
  { value: 2, label: 'Moderately' },
  { value: 3, label: 'Quite a bit' },
  { value: 4, label: 'Extremely' },
];

const ASSESSMENT_TYPES = [
  {
    type: 'PHQ-9',
    title: 'PHQ-9 — Patient Health Questionnaire',
    description:
      'A 9-item self-report measure of depression severity. Scores range from 0 to 27, with thresholds for minimal, mild, moderate, moderately severe, and severe depression.',
    questions: PHQ9_QUESTIONS,
    options: PHQ9_OPTIONS,
    items: 9,
    maxScore: 27,
  },
  {
    type: 'GAD-7',
    title: 'GAD-7 — Generalized Anxiety Disorder',
    description:
      'A 7-item self-report measure for assessing generalized anxiety disorder. Scores range from 0 to 21, with thresholds for minimal, mild, moderate, and severe anxiety.',
    questions: GAD7_QUESTIONS,
    options: GAD7_OPTIONS,
    items: 7,
    maxScore: 21,
  },
  {
    type: 'PCL-5',
    title: 'PCL-5 — PTSD Checklist for DSM-5',
    description:
      'A 20-item self-report measure for assessing PTSD symptoms aligned to DSM-5 criteria. Scores range from 0 to 80. A provisional PTSD diagnosis can be made by treating each item rated 2 or higher as a symptom endorsed, then following DSM-5 diagnostic criteria.',
    questions: PCL5_QUESTIONS,
    options: PCL5_OPTIONS,
    items: 20,
    maxScore: 80,
  },
];

export default function NewAssessment() {
  const [searchParams] = useSearchParams();
  const patientId = searchParams.get('patientId');
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const selected = ASSESSMENT_TYPES.find((a) => a.type === selectedType);

  const handleSubmit = async (data) => {
    if (!patientId) {
      alert('No patient selected.');
      return;
    }

    setSubmitting(true);
    try {
      // Transform flat answers array to {questionIndex, score} format expected by API
      const responses = data.answers.map((score, idx) => ({
        questionIndex: idx,
        score,
      }));

      const res = await api.post('/assessments', {
        patientId,
        type: data.type,
        responses,
      });
      const assessment = res.data.assessment || res.data;
      navigate(`/assessments/${assessment._id}`);
    } catch (err) {
      console.error('Failed to submit assessment:', err);
      alert('Failed to submit assessment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 1: Select assessment type
  if (!selectedType) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">New Assessment</h1>
        </div>

        <p className="text-sm text-gray-500">
          Select an assessment instrument to administer.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ASSESSMENT_TYPES.map((assessment) => (
            <button
              key={assessment.type}
              onClick={() => setSelectedType(assessment.type)}
              className="text-left bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-indigo-300 transition-all group"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-indigo-50 group-hover:bg-indigo-100 transition-colors">
                  <HiClipboardDocumentCheck className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900">
                  {assessment.type}
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-3">{assessment.description}</p>
              <div className="flex items-center gap-4 text-xs text-gray-400">
                <span>{assessment.items} items</span>
                <span>Max score: {assessment.maxScore}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Step 2: Render assessment form
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSelectedType(null)}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <HiArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{selected.title}</h1>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
        <p className="text-xs text-amber-800">
          Over the <strong>last 2 weeks</strong>, how often have you been
          bothered by any of the following problems?
          {selectedType === 'PCL-5' &&
            ' In the past month, how much were you bothered by:'}
        </p>
      </div>

      {submitting ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <AssessmentForm
          type={selected.type}
          questions={selected.questions}
          options={selected.options}
          onSubmit={handleSubmit}
          onCancel={() => setSelectedType(null)}
        />
      )}
    </div>
  );
}
