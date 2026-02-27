import { useState, useMemo } from 'react';

const PCL5_CLUSTERS = {
  B: { name: 'Cluster B: Intrusion', range: [0, 4] },
  C: { name: 'Cluster C: Avoidance', range: [5, 6] },
  D: { name: 'Cluster D: Negative Cognitions & Mood', range: [7, 13] },
  E: { name: 'Cluster E: Arousal & Reactivity', range: [14, 19] },
};

export default function AssessmentForm({ type, questions, options, onSubmit, onCancel }) {
  const [answers, setAnswers] = useState({});

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const progress = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
  const allAnswered = answeredCount === totalQuestions;

  const handleSelect = (questionIndex, value) => {
    setAnswers((prev) => ({ ...prev, [questionIndex]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!allAnswered) return;

    const answersArray = questions.map((_, idx) => answers[idx]);
    const totalScore = answersArray.reduce((sum, val) => sum + val, 0);

    onSubmit({
      type,
      answers: answersArray,
      totalScore,
    });
  };

  // Determine cluster header positions for PCL-5
  const clusterHeaders = useMemo(() => {
    if (type !== 'PCL-5') return {};
    const headers = {};
    Object.entries(PCL5_CLUSTERS).forEach(([key, cluster]) => {
      headers[cluster.range[0]] = cluster.name;
    });
    return headers;
  }, [type]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Progress bar */}
      <div className="sticky top-0 z-10 bg-white pb-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900">{type} Assessment</h3>
          <span className="text-sm text-gray-500">
            {answeredCount} of {totalQuestions} answered
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-6">
        {questions.map((question, qIdx) => (
          <div key={qIdx}>
            {/* PCL-5 cluster headers */}
            {clusterHeaders[qIdx] && (
              <div className="mb-4 mt-2 px-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-lg">
                <h4 className="text-sm font-semibold text-indigo-800">
                  {clusterHeaders[qIdx]}
                </h4>
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
              <p className="text-sm font-medium text-gray-900 mb-4">
                <span className="text-indigo-600 font-semibold mr-2">
                  Q{qIdx + 1}.
                </span>
                {question}
              </p>

              <div className="space-y-2">
                {options.map((option, oIdx) => (
                  <label
                    key={oIdx}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border cursor-pointer transition-all ${
                      answers[qIdx] === option.value
                        ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${qIdx}`}
                      value={option.value}
                      checked={answers[qIdx] === option.value}
                      onChange={() => handleSelect(qIdx, option.value)}
                      className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-700">
                      <span className="font-medium">{option.value}</span> — {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!allAnswered}
          className={`px-6 py-2 text-sm font-medium rounded-lg transition-colors ${
            allAnswered
              ? 'bg-indigo-600 text-white hover:bg-indigo-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          Submit Assessment
        </button>
      </div>
    </form>
  );
}
