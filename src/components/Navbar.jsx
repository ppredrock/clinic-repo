import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiBars3, HiArrowRightOnRectangle } from 'react-icons/hi2';

function getPageTitle(pathname) {
  if (pathname === '/' || pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/patients') return 'Patients';
  if (pathname.startsWith('/patients/')) return 'Patient Profile';
  if (pathname === '/assessments/new') return 'New Assessment';
  if (pathname.startsWith('/assessments/')) return 'Assessment Report';
  if (pathname === '/sessions/new') return 'Session Notes';
  return 'Clinical Workspace';
}

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);

  const displayName =
    user?.name ||
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
    'Clinician';

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
      <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Left: mobile menu toggle + page title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Toggle sidebar"
          >
            <HiBars3 className="w-5 h-5" />
          </button>
          <span className="font-display text-sm font-semibold text-slate-700 hidden sm:inline">
            {pageTitle}
          </span>
        </div>

        {/* Right: user pill + logout */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full bg-slate-100/80 border border-slate-200/70">
            <div className="w-7 h-7 rounded-full bg-slate-900 flex items-center justify-center">
              <span className="text-xs font-semibold text-teal-400">
                {(displayName[0] || 'C').toUpperCase()}
              </span>
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-slate-800">{displayName}</p>
              {user?.specialization && (
                <p className="text-[11px] text-slate-500">{user.specialization}</p>
              )}
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title="Logout"
          >
            <HiArrowRightOnRectangle className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
