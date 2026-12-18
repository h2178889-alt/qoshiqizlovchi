import React from 'react';
import { AppView } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface HeaderProps {
  t: TranslationDictionary;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onNewSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  activeView,
  onSelectView,
  onNewSearch,
}) => {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'finder', label: t.nav.finder },
    { id: 'translate', label: t.nav.translate },
    { id: 'history', label: t.nav.history },
    { id: 'favorites', label: t.nav.favorites },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800/70 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectView('finder');
            onNewSearch();
          }}
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 rounded-md cursor-pointer"
        >
          {t.brandName}
        </button>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 rounded ${
                  isActive
                    ? 'text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectView('finder');
              onNewSearch();
            }}
            className="px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-sm shadow-indigo-500/25 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            {t.nav.newSearch}
          </button>
        </div>
      </div>

      {/* Mobile horizontal navigation bar (non-sticky extra height only when on small viewports, kept compact) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-200/60 dark:border-slate-800/60 px-4 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-indigo-600/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200 font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
