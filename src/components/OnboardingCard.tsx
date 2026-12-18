import React from 'react';
import { X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface OnboardingCardProps {
  t: TranslationDictionary;
  onDismiss: () => void;
}

export const OnboardingCard: React.FC<OnboardingCardProps> = ({ t, onDismiss }) => {
  return (
    <aside
      aria-label={t.onboarding.title}
      className="glass-card p-5 sm:p-6 mb-6 relative"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          {t.onboarding.title}
        </h2>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.onboarding.dismiss}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{t.onboarding.dismiss}</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {t.onboarding.steps.map((step) => (
          <div key={step.title} className="space-y-1.5">
            <h3 className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              {step.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </aside>
  );
};
