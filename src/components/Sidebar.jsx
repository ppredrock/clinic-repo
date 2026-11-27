import { NavLink } from 'react-router-dom';
import {
  HiOutlineHome,
  HiOutlineUserGroup,
  HiCpuChip,
  HiXMark,
} from 'react-icons/hi2';

const navItems = [
  { to: '/', label: 'Dashboard', icon: HiOutlineHome },
  { to: '/patients', label: 'Patients', icon: HiOutlineUserGroup },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full bg-white border-r border-slate-200/80
          transition-transform duration-200 ease-in-out flex flex-col
          w-64 lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Logo / App name */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-xs">
              <HiCpuChip className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <span className="font-display text-base font-bold text-slate-900 tracking-tight block leading-none">
                ClinPsych
              </span>
              <span className="text-[11px] font-medium text-slate-400 tracking-wide">
                Clinical Workspace
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <div className="px-3 pt-6 flex-1">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Practice
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom clinical note */}
        <div className="p-4 m-3 rounded-xl bg-slate-50 border border-slate-200/70">
          <p className="text-xs font-medium text-slate-700">DSM-5 Assessment Suite</p>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            PHQ-9, GAD-7 &amp; PCL-5 scoring with session tracking.
          </p>
        </div>
      </aside>
    </>
  );
}
