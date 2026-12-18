import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Heart,
  HelpCircle,
  Music2,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { ConfidenceLevel, InputMethod, RefineOptions, SongIdentificationResult } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface ResultCardProps {
  t: TranslationDictionary;
  result: SongIdentificationResult;
  inputMethod: InputMethod;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onRefine: (refine: RefineOptions) => void;
  canRefine: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  t,
  result,
  inputMethod,
  isFavorite,
  onToggleFavorite,
  onRefine,
  canRefine,
}) => {
  const [copied, setCopied] = useState(false);
  const [showRefineForm, setShowRefineForm] = useState(false);
  const [refineStartTime, setRefineStartTime] = useState('');
  const [refineLyrics, setRefineLyrics] = useState('');
  const [refineGenre, setRefineGenre] = useState('');
  const [refineLang, setRefineLang] = useState('');

  const buildSearchQuery = (artist: string, title: string) =>
    encodeURIComponent([artist, title].filter(Boolean).join(' ').trim());

  const fallbackYoutubeSearch = (artist: string, title: string) =>
    `https://www.youtube.com/results?search_query=${buildSearchQuery(artist, title)}`;

  const primaryTitle = result.title || result.alternatives[0]?.title || '—';
  const primaryArtist = result.artist || result.alternatives[0]?.artist || '—';
  const copyText = `${primaryArtist} - ${primaryTitle}`;

  const isExactYoutubeWatch =
    /youtube\.com\/(watch|shorts)|youtu\.be\//i.test(result.youtubeUrl || '');

  const primaryYoutubeUrl =
    result.youtubeUrl || fallbackYoutubeSearch(primaryArtist, primaryTitle);

  const spotifyUrl = `https://open.spotify.com/search/${buildSearchQuery(primaryArtist, primaryTitle)}`;
  const appleMusicUrl = `https://music.apple.com/search?term=${buildSearchQuery(primaryArtist, primaryTitle)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked silently ignored
    }
  };

  const handleShare = async () => {
    const sharePayload = {
      title: copyText,
      text: copyText,
      url: primaryYoutubeUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(sharePayload);
        return;
      } catch {
        // User cancelled or share unsupported for payload
      }
    }
    try {
      await navigator.clipboard.writeText(`${copyText}\n${primaryYoutubeUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const renderConfidence = (level: ConfidenceLevel) => {
    const label = t.result.confidence[level];
    if (level === 'high') {
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t.result.confidenceLabel}: {label}</span>
        </span>
      );
    }
    if (level === 'medium') {
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>{t.result.confidenceLabel}: {label}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{t.result.confidenceLabel}: {label}</span>
      </span>
    );
  };

  const handleRefineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowRefineForm(false);
    onRefine({
      startTime: refineStartTime.trim() || undefined,
      lyricsHint: refineLyrics.trim() || undefined,
      genre: refineGenre.trim() || undefined,
      songLanguage: refineLang.trim() || undefined,
    });
  };

  return (
    <article className="glass-card p-6 sm:p-8 space-y-8">
      {/* Main header block */}
      {result.found ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {t.result.foundHeading}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                {result.title}
              </h2>
              <p className="text-lg sm:text-xl font-semibold text-slate-700 dark:text-slate-200">
                {result.artist}
              </p>

              {/* Unboxed metadata with typographic separators */}
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 pt-1">
                <span>{result.album || t.result.albumUnknown}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{result.year || t.result.yearUnknown}</span>
                <span aria-hidden="true">·</span>
                <span>{t.result.inputMethodNames[inputMethod]}</span>
              </div>
            </div>

            {/* Favorite button */}
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? t.result.removeFavorite : t.result.addFavorite}
              title={isFavorite ? t.result.removeFavorite : t.result.addFavorite}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border transition-colors cursor-pointer shrink-0 ${
                isFavorite
                  ? 'bg-rose-500/12 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                  : 'bg-white/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">
                {isFavorite ? t.result.removeFavorite : t.result.addFavorite}
              </span>
            </button>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-4">
            {renderConfidence(result.confidence)}
          </div>

          {result.reasoning && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {t.result.howIdentified}:{' '}
              </span>
              {result.reasoning}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {t.result.notFoundHeading}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                {t.result.notFoundSubtitle}
              </p>
            </div>
            {renderConfidence(result.confidence)}
          </div>

          {result.reasoning && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {result.reasoning}
            </p>
          )}
        </div>
      )}

      {/* Action buttons */}
      {(result.found || primaryTitle !== '—') && (
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={primaryYoutubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-md shadow-rose-500/20 transition-all whitespace-nowrap shrink-0"
          >
            <span>{isExactYoutubeWatch ? t.result.openYoutube : t.result.searchYoutube}</span>
            <ExternalLink className="w-4 h-4" />
          </a>

          <a
            href={spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.result.searchSpotify}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          <a
            href={appleMusicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.result.searchApple}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t.result.copied : t.result.copy}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-800/75 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{t.result.share}</span>
          </button>
        </div>
      )}

      {/* Alternatives section (when not found or confidence not high) */}
      {(!result.found || result.confidence !== 'high') && result.alternatives.length > 0 && (
        <div className="pt-6 border-t border-slate-200/70 dark:border-slate-800/70 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t.result.alternativesTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {result.alternatives.slice(0, 3).map((alt, i) => (
              <div key={`${alt.title}-${i}`} className="glass-subtle p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    {alt.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {alt.artist}
                  </p>
                  <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300 pt-1">
                    {t.result.confidenceLabel}: {t.result.confidence[alt.confidence]}
                  </p>
                </div>
                <a
                  href={fallbackYoutubeSearch(alt.artist, alt.title)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                >
                  <span>{t.result.searchYoutube}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Theme summary section (never reproduces full lyrics) */}
      {result.themeSummary && (
        <div className="pt-6 border-t border-slate-200/70 dark:border-slate-800/70 space-y-2">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t.result.lyricsThemeTitle}
          </h3>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {result.themeSummary}
          </p>
        </div>
      )}

      {/* Similar songs (4 items with YouTube search links) */}
      {result.similarSongs.length > 0 && (
        <div className="pt-6 border-t border-slate-200/70 dark:border-slate-800/70 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {t.result.similarSongsTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {result.similarSongs.slice(0, 4).map((song, idx) => (
              <a
                key={`${song.title}-${idx}`}
                href={fallbackYoutubeSearch(song.artist, song.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-subtle p-4 flex items-start justify-between gap-2 hover:border-indigo-400/60 transition-colors group"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                    {song.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                    {song.artist}
                  </p>
                </div>
                <Music2 className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Grounding sources (subtle transparent citations) */}
      {result.groundingSources && result.groundingSources.length > 0 && (
        <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            {t.result.groundingSourcesTitle}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {result.groundingSources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-700 dark:text-indigo-300 hover:underline truncate max-w-xs"
              >
                {src.title || src.url}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Try again / Refine search */}
      {canRefine && (
        <div className="pt-6 border-t border-slate-200/70 dark:border-slate-800/70">
          {!showRefineForm ? (
            <button
              type="button"
              onClick={() => setShowRefineForm(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t.result.tryAgainBtn}</span>
            </button>
          ) : (
            <form onSubmit={handleRefineSubmit} className="glass-subtle p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {t.result.refineTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRefineForm(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  {t.result.refineCancel}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.result.refineStartTime}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={refineStartTime}
                    onChange={(e) => setRefineStartTime(e.target.value)}
                    placeholder="45"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.result.refineLanguage}
                  </label>
                  <input
                    type="text"
                    value={refineLang}
                    onChange={(e) => setRefineLang(e.target.value)}
                    placeholder="O'zbek / English / Русский"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.result.refineGenre}
                  </label>
                  <input
                    type="text"
                    value={refineGenre}
                    onChange={(e) => setRefineGenre(e.target.value)}
                    placeholder="Pop / Hip-hop / Milliy"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.result.refineLyrics}
                  </label>
                  <input
                    type="text"
                    value={refineLyrics}
                    onChange={(e) => setRefineLyrics(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.result.refineSubmit}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
};
