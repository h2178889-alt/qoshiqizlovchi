import React, { useEffect, useState } from 'react';
import { TranslationDictionary } from '../i18n/translations';

interface LoadingEqualizerProps {
  t: TranslationDictionary;
  onCancel?: () => void;
}

export const LoadingEqualizer: React.FC<LoadingEqualizerProps> = ({ t, onCancel }) => {
  const [messageIdx, setMessageIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessageIdx((prev) => (prev + 1) % t.loading.messages.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [t.loading.messages.length]);

  const bars = [42, 76, 54, 96, 68, 88, 48, 82, 58, 92, 46, 70];

  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-card p-8 sm:p-12 text-center flex flex-col items-center justify-center gap-6"
    >
      <div className="flex items-end justify-center gap-2 h-16" aria-hidden="true">
        {bars.map((heightPct, i) => (
          <span
            key={i}
            className="eq-bar w-2 rounded-full bg-gradient-to-t from-violet-600 via-indigo-500 to-blue-500"
            style={{
              height: `${Math.round((heightPct / 100) * 56)}px`,
              animationDelay: `${i * 0.09}s`,
              animationDuration: '0.85s',
            }}
          />
        ))}
      </div>

      <div className="space-y-2 max-w-md">
        <p className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
          {t.loading.messages[messageIdx]}
        </p>
      </div>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {t.loading.cancel}
        </button>
      )}
    </div>
  );
};
