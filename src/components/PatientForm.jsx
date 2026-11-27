import { useState, useEffect } from 'react';
import { HiXMark, HiPlus } from 'react-icons/hi2';

const genderOptions = ['Male', 'Female', 'Non-binary', 'Other', 'Prefer not to say'];
const statusOptions = ['active', 'inactive', 'discharged', 'on-hold'];

export default function PatientForm({ patient, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    contactEmail: '',
    contactPhone: '',
    referralSource: '',
    presentingConcerns: [],
    status: 'active',
  });
  const [concernInput, setConcernInput] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (patient) {
      setForm({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        dateOfBirth: patient.dateOfBirth
          ? new Date(patient.dateOfBirth).toISOString().split('T')[0]
          : '',
        gender: patient.gender || '',
        contactEmail: patient.contactEmail || '',
        contactPhone: patient.contactPhone || '',
        referralSource: patient.referralSource || '',
        presentingConcerns: patient.presentingConcerns || [],
        status: patient.status || 'active',
      });
    }
  }, [patient]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleConcernKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = concernInput.trim();
      if (trimmed && !form.presentingConcerns.includes(trimmed)) {
        setForm((prev) => ({
          ...prev,
          presentingConcerns: [...prev.presentingConcerns, trimmed],
        }));
      }
      setConcernInput('');
    }
  };

  const addConcern = () => {
    const trimmed = concernInput.trim();
    if (trimmed && !form.presentingConcerns.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        presentingConcerns: [...prev.presentingConcerns, trimmed],
      }));
    }
    setConcernInput('');
  };

  const removeConcern = (concern) => {
    setForm((prev) => ({
      ...prev,
      presentingConcerns: prev.presentingConcerns.filter((c) => c !== concern),
    }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!patient) {
      if (!form.lastName.trim()) newErrors.lastName = 'Last name is required';
      if (!form.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
      if (!form.gender) newErrors.gender = 'Gender is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(form);
    }
  };

  const inputClass = (field) =>
    `block w-full rounded-lg border px-3 py-2 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
      errors[field] ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {patient ? 'Edit Patient' : 'New Patient'}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Name row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                className={inputClass('firstName')}
                placeholder="John"
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                className={inputClass('lastName')}
                placeholder="Doe"
              />
              {errors.lastName && (
                <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>
              )}
            </div>
          </div>

          {/* DOB + Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={handleChange}
                className={inputClass('dateOfBirth')}
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className={inputClass('gender')}
              >
                <option value="">Select gender</option>
                {genderOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {errors.gender && (
                <p className="mt-1 text-xs text-red-600">{errors.gender}</p>
              )}
            </div>
          </div>

          {/* Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                name="contactEmail"
                value={form.contactEmail}
                onChange={handleChange}
                className={inputClass('contactEmail')}
                placeholder="john@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Phone
              </label>
              <input
                type="tel"
                name="contactPhone"
                value={form.contactPhone}
                onChange={handleChange}
                className={inputClass('contactPhone')}
                placeholder="(555) 123-4567"
              />
            </div>
          </div>

          {/* Referral Source */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Referral Source
            </label>
            <input
              type="text"
              name="referralSource"
              value={form.referralSource}
              onChange={handleChange}
              className={inputClass('referralSource')}
              placeholder="e.g., Primary Care Physician"
            />
          </div>

          {/* Presenting Concerns */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Presenting Concerns
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={concernInput}
                onChange={(e) => setConcernInput(e.target.value)}
                onKeyDown={handleConcernKeyDown}
                className="flex-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Type and press Enter to add"
              />
              <button
                type="button"
                onClick={addConcern}
                className="inline-flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <HiPlus className="w-4 h-4" />
                Add
              </button>
            </div>
            {form.presentingConcerns.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.presentingConcerns.map((concern, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                  >
                    {concern}
                    <button
                      type="button"
                      onClick={() => removeConcern(concern)}
                      className="text-indigo-400 hover:text-indigo-700"
                    >
                      <HiXMark className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className={inputClass('status')}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              {patient ? 'Update Patient' : 'Create Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
