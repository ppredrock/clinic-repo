import { useState } from 'react';
import { HiExclamationTriangle, HiXMark } from 'react-icons/hi2';

export default function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200">
      <div className="max-w-full mx-auto px-4 py-3">
        <div className="flex items-start gap-3">
          <HiExclamationTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800 flex-1">
            <span className="font-semibold">Clinical Support Tool Only</span> — This
            application is designed to assist clinical professionals and is NOT a
            replacement for clinical judgment, professional diagnosis, or treatment
            decisions. All assessment results are provisional and must be interpreted
            by a licensed clinician.
          </p>
          <button
            onClick={() => setDismissed(true)}
            className="flex-shrink-0 text-amber-600 hover:text-amber-800 transition-colors"
            aria-label="Dismiss disclaimer"
          >
            <HiXMark className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
