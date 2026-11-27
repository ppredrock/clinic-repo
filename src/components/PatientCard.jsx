import { useNavigate } from 'react-router-dom';
import { differenceInYears } from 'date-fns';
import { HiChevronRight } from 'react-icons/hi2';

const statusStyles = {
  active: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  inactive: {
    pill: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    dot: 'bg-slate-400',
  },
  discharged: {
    pill: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  'on-hold': {
    pill: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
  },
};

export default function PatientCard({ patient }) {
  const navigate = useNavigate();

  const age = patient.dateOfBirth
    ? differenceInYears(new Date(), new Date(patient.dateOfBirth))
    : null;

  const status = patient.status || 'active';
  const style = statusStyles[status] || statusStyles.active;
  const fullName = `${patient.firstName} ${patient.lastName}`;
  const initials = `${patient.firstName?.[0] || ''}${patient.lastName?.[0] || ''}`.toUpperCase();
  const concerns = patient.presentingConcerns || [];

  return (
    <button
      onClick={() => navigate(`/patients/${patient._id}`)}
      className="w-full text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300 transition-all group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-slate-900 text-teal-400 flex items-center justify-center text-xs font-bold flex-shrink-0">
            {initials || 'P'}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-slate-900 truncate">
              {fullName}
            </h3>
            <p className="text-xs text-slate-500">
              {age !== null ? `${age} yrs` : 'Age N/A'}
              {patient.gender ? ` · ${patient.gender}` : ''}
            </p>
          </div>
        </div>

        <HiChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-700 mt-1 flex-shrink-0 transition-colors" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset ${style.pill}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
          {status}
        </span>
      </div>

      {concerns.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
          {concerns.slice(0, 3).map((concern, idx) => (
            <span
              key={idx}
              className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {concern}
            </span>
          ))}
          {concerns.length > 3 && (
            <span className="inline-flex items-center rounded-lg bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-400">
              +{concerns.length - 3}
            </span>
          )}
        </div>
      )}
    </button>
  );
}
