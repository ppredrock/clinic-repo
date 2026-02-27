import { useNavigate } from 'react-router-dom';
import { differenceInYears } from 'date-fns';
import { HiChevronRight } from 'react-icons/hi2';

const statusColors = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-800',
  discharged: 'bg-blue-100 text-blue-800',
  'on-hold': 'bg-yellow-100 text-yellow-800',
};

export default function PatientCard({ patient }) {
  const navigate = useNavigate();

  const age = patient.dateOfBirth
    ? differenceInYears(new Date(), new Date(patient.dateOfBirth))
    : null;

  const status = patient.status || 'active';
  const fullName = `${patient.firstName} ${patient.lastName}`;

  return (
    <button
      onClick={() => navigate(`/patients/${patient._id}`)}
      className="w-full text-left bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md hover:border-indigo-200 transition-all group"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-base font-semibold text-gray-900 truncate">
              {fullName}
            </h3>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                statusColors[status] || statusColors.active
              }`}
            >
              {status}
            </span>
          </div>

          {age !== null && (
            <p className="text-sm text-gray-500 mb-3">Age: {age}</p>
          )}

          {patient.presentingConcerns && patient.presentingConcerns.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {patient.presentingConcerns.map((concern, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {concern}
                </span>
              ))}
            </div>
          )}
        </div>

        <HiChevronRight className="w-5 h-5 text-gray-400 group-hover:text-indigo-500 mt-1 flex-shrink-0 transition-colors" />
      </div>
    </button>
  );
}
