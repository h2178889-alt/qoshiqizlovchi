import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { UILanguage } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface HeroVisualProps {
  t: TranslationDictionary;
  language: UILanguage;
  onChangeLanguage: (lang: UILanguage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isActiveAudio: boolean;
}

export const HeroVisual: React.FC<HeroVisualProps> = ({
  t,
  language,
  onChangeLanguage,
  isDark,
  onToggleTheme,
  isActiveAudio,
}) => {
  const languages: Array<{ code: UILanguage; label: string }> = [
    { code: 'uz', label: 'UZ' },
    { code: 'ru', label: 'RU' },
    { code: 'en', label: 'EN' },
  ];

  const eqHeights = [38, 68, 52, 92, 64, 84, 44, 72, 50];

  return (
    <section className="pt-6 pb-4 sm:pt-10 sm:pb-6">
      {/* Workspace utility controls: language switcher + light/dark toggle */}
      <div className="flex flex-wrap items-center justify-end gap-3 mb-6">
        <div
          role="group"
          aria-label={t.controls.languageLabel}
          className="inline-flex items-center p-1 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 backdrop-blur-md"
        >
          {languages.map((item) => {
            const active = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onChangeLanguage(item.code)}
                aria-pressed={active}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? t.controls.themeToLight : t.controls.themeToDark}
          title={isDark ? t.controls.themeToLight : t.controls.themeToDark}
          className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      {/* Hero Split: Headline + Animated Vinyl & Equalizer Visual */}
      <div className="glass-card p-6 sm:p-10 relative overflow-hidden">
        {/* Soft ambient gradient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-violet-500/20 via-indigo-500/15 to-blue-500/20 blur-3xl"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4">
            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]"
              style={{
                fontSize: 'clamp(1.85rem, 3.6vw, 3.1rem)',
                textWrap: 'balance',
              }}
            >
              {t.hero.headline}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>
          </div>

          {/* Animated Vinyl + Equalizer Visual */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64">
              {/* Outer soft aura */}
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-gradient-to-tr from-violet-600/25 via-indigo-500/20 to-blue-500/25 blur-2xl"
              />

              {/* Spinning vinyl SVG */}
              <div
                className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-full shadow-2xl shadow-indigo-950/30 ${
                  isActiveAudio ? 'animate-vinyl-fast' : 'animate-vinyl'
                }`}
                aria-hidden="true"
              >
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  <defs>
                    <radialGradient id="vinylGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#1e1b4b" />
                      <stop offset="45%" stopColor="#0f172a" />
                      <stop offset="100%" stopColor="#020617" />
                    </radialGradient>
                    <linearGradient id="centerLabel" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7c3aed" />
                      <stop offset="100%" stopColor="#2563eb" />
                    </linearGradient>
                  </defs>
                  <circle cx="100" cy="100" r="98" fill="url(#vinylGrad)" stroke="rgba(148,163,184,0.28)" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="82" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  <circle cx="100" cy="100" r="68" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                  <circle cx="100" cy="100" r="54" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />
                  <path d="M 30 70 A 75 75 0 0 1 70 30" fill="none" stroke="rgba(167,139,250,0.25)" strokeWidth="3" strokeLinecap="round" />
                  <path d="M 170 130 A 75 75 0 0 1 130 170" fill="none" stroke="rgba(96,165,250,0.25)" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="100" cy="100" r="34" fill="url(#centerLabel)" />
                  <circle cx="100" cy="100" r="8" fill="#f8fafc" />
                </svg>
              </div>

              {/* Equalizer bars floating cleanly at lower-right */}
              <div
                aria-hidden="true"
                className="absolute -bottom-1 right-0 sm:right-2 flex items-end gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/70 backdrop-blur-md shadow-lg"
              >
                {eqHeights.map((h, idx) => (
                  <span
                    key={idx}
                    className="eq-bar w-1.5 rounded-full bg-gradient-to-t from-violet-600 to-blue-500"
                    style={{
                      height: `${Math.round(h * 0.34)}px`,
                      animationDelay: `${idx * 0.11}s`,
                      animationDuration: isActiveAudio ? '0.65s' : '1.25s',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
