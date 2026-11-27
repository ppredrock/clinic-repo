import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { HiArrowLeft, HiXMark, HiPlus } from 'react-icons/hi2';

export default function SessionNotes() {
  const [searchParams] = useSearchParams();
  const patientId = searchParams.get('patientId');
  const navigate = useNavigate();

  const [form, setForm] = useState({
    sessionDate: new Date().toISOString().split('T')[0],
    sessionNumber: '',
    notes: '',
    moodRating: 5,
    riskLevel: 'none',
    interventionsUsed: [],
    nextSessionGoals: '',
  });
  const [interventionInput, setInterventionInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleInterventionKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addIntervention();
    }
  };

  const addIntervention = () => {
    const trimmed = interventionInput.trim();
    if (trimmed && !form.interventionsUsed.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        interventionsUsed: [...prev.interventionsUsed, trimmed],
      }));
    }
    setInterventionInput('');
  };

  const removeIntervention = (item) => {
    setForm((prev) => ({
      ...prev,
      interventionsUsed: prev.interventionsUsed.filter((i) => i !== item),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientId) {
      setError('No patient selected.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.post('/sessions', {
        patientId,
        ...form,
        sessionNumber: form.sessionNumber ? Number(form.sessionNumber) : undefined,
        moodRating: Number(form.moodRating),
      });
      navigate(`/patients/${patientId}`);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Failed to save session notes.'
      );
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
        >
          <HiArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Session Notes</h1>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
        {/* Date + Session Number */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Session Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="sessionDate"
              value={form.sessionDate}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Session Number
            </label>
            <input
              type="number"
              name="sessionNumber"
              value={form.sessionNumber}
              onChange={handleChange}
              min="1"
              className={inputClass}
              placeholder="e.g., 1"
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Session Notes <span className="text-red-500">*</span>
          </label>
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            required
            rows={6}
            className={inputClass}
            placeholder="Document session observations, client presentation, themes discussed, progress, and clinical impressions..."
          />
        </div>

        {/* Mood Rating */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Mood Rating: <span className="font-bold text-indigo-600">{form.moodRating}</span> / 10
          </label>
          <input
            type="range"
            name="moodRating"
            min="1"
            max="10"
            value={form.moodRating}
            onChange={handleChange}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Very Low</span>
            <span>Neutral</span>
            <span>Very High</span>
          </div>
        </div>

        {/* Risk Level */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Risk Level
          </label>
          <select
            name="riskLevel"
            value={form.riskLevel}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="none">None</option>
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="high">High</option>
          </select>
        </div>

        {/* Interventions Used */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Interventions Used
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={interventionInput}
              onChange={(e) => setInterventionInput(e.target.value)}
              onKeyDown={handleInterventionKeyDown}
              className="flex-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="e.g., CBT, Exposure Therapy (press Enter)"
            />
            <button
              type="button"
              onClick={addIntervention}
              className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <HiPlus className="w-4 h-4" />
              Add
            </button>
          </div>
          {form.interventionsUsed.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {form.interventionsUsed.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeIntervention(item)}
                    className="text-indigo-400 hover:text-indigo-700"
                  >
                    <HiXMark className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Next Session Goals */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Next Session Goals
          </label>
          <textarea
            name="nextSessionGoals"
            value={form.nextSessionGoals}
            onChange={handleChange}
            rows={3}
            className={inputClass}
            placeholder="Goals and focus areas for the next session..."
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Saving...' : 'Save Session Notes'}
          </button>
        </div>
      </form>
    </div>
  );
}
