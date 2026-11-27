import { useState } from 'react';
import { HiOutlineInformationCircle, HiXMark } from 'react-icons/hi2';

export default function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl px-4 py-2.5">
      <div className="flex items-center gap-3">
        <HiOutlineInformationCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <p className="text-xs text-amber-900/90 flex-1 leading-relaxed">
          <span className="font-semibold">Clinical Support Tool</span> — Provisional
          scoring only; does not replace licensed clinical judgment or diagnosis.
        </p>
        <button
          onClick={() => setDismissed(true)}
          className="flex-shrink-0 p-1 rounded-lg text-amber-600 hover:text-amber-800 hover:bg-amber-100/60 transition-colors"
          aria-label="Dismiss disclaimer"
        >
          <HiXMark className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
