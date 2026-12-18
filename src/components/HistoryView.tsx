import React, { useMemo, useState } from 'react';
import { Download, ExternalLink, Heart, Search, Trash2 } from 'lucide-react';
import { SavedSongEntry, UILanguage } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface HistoryViewProps {
  t: TranslationDictionary;
  language: UILanguage;
  mode: 'history' | 'favorites';
  entries: SavedSongEntry[];
  onToggleFavorite: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onOpenEntry: (entry: SavedSongEntry) => void;
}

type DateFilter = 'all' | 'today' | 'week' | 'month';

export const HistoryView: React.FC<HistoryViewProps> = ({
  t,
  language,
  mode,
  entries,
  onToggleFavorite,
  onDeleteEntry,
  onClearHistory,
  onOpenEntry,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [showClearModal, setShowClearModal] = useState(false);

  const baseList = useMemo(() => {
    return mode === 'favorites' ? entries.filter((e) => e.isFavorite) : entries;
  }, [entries, mode]);

  const filteredList = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return baseList.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchesText =
          item.title.toLowerCase().includes(q) ||
          item.artist.toLowerCase().includes(q) ||
          item.album.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (dateFilter !== 'all') {
        const itemTime = new Date(item.createdAt).getTime();
        if (dateFilter === 'today' && itemTime < startOfToday.getTime()) return false;
        if (dateFilter === 'week' && now - itemTime > 7 * 86400000) return false;
        if (dateFilter === 'month' && now - itemTime > 30 * 86400000) return false;
      }

      return true;
    });
  }, [baseList, searchQuery, dateFilter]);

  const formatDate = (iso: string) => {
    const locale = language === 'ru' ? 'ru-RU' : language === 'en' ? 'en-US' : 'uz-Latn-UZ';
    try {
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  const handleExportCsv = () => {
    const favorites = entries.filter((e) => e.isFavorite);
    if (favorites.length === 0) return;

    const escapeCsv = (val: string) => {
      const safe = String(val ?? '').replace(/"/g, '""');
      return `"${safe}"`;
    };

    const headers = [
      t.history.csvHeaders.title,
      t.history.csvHeaders.artist,
      t.history.csvHeaders.album,
      t.history.csvHeaders.year,
      t.history.csvHeaders.youtubeUrl,
      t.history.csvHeaders.date,
      t.history.csvHeaders.inputMethod,
    ];

    const rows = favorites.map((item) => [
      escapeCsv(item.title),
      escapeCsv(item.artist),
      escapeCsv(item.album || ''),
      escapeCsv(item.year || ''),
      escapeCsv(item.youtubeUrl),
      escapeCsv(item.createdAt),
      escapeCsv(t.result.inputMethodNames[item.inputMethod]),
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qoshiq-izlovchi-sevimlilar-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const dateFilterOptions: Array<{ id: DateFilter; label: string }> = [
    { id: 'all', label: t.history.dateFilters.all },
    { id: 'today', label: t.history.dateFilters.today },
    { id: 'week', label: t.history.dateFilters.week },
    { id: 'month', label: t.history.dateFilters.month },
  ];

  const favoriteCount = entries.filter((e) => e.isFavorite).length;

  return (
    <section className="glass-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          {mode === 'favorites' ? t.history.favoritesTitle : t.history.title}
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          {favoriteCount > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-200 bg-indigo-500/12 hover:bg-indigo-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{t.history.exportCsv}</span>
            </button>
          )}

          {mode === 'history' && baseList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClearModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.history.clearHistory}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Date filter toolbar */}
      {baseList.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300/80 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar">
            {dateFilterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateFilter(opt.id)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  dateFilter === opt.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* List or Empty State */}
      {filteredList.length === 0 ? (
        <div className="py-12 text-center text-sm sm:text-base text-slate-500 dark:text-slate-400">
          {mode === 'favorites' ? t.history.emptyFavorites : t.history.emptyHistory}
        </div>
      ) : (
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
          {filteredList.map((item) => (
            <div
              key={item.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <button
                  type="button"
                  onClick={() => onOpenEntry(item)}
                  className="text-left font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer block truncate max-w-full"
                >
                  {item.title} — {item.artist}
                </button>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums">{formatDate(item.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.result.inputMethodNames[item.inputMethod]}</span>
                  {item.year && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.year}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEntry(item)}
                  className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.history.openResult}
                </button>

                <a
                  href={item.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.result.openYoutube}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(item.id)}
                  aria-pressed={item.isFavorite}
                  aria-label={item.isFavorite ? t.result.removeFavorite : t.result.addFavorite}
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-xl transition-colors cursor-pointer ${
                    item.isFavorite
                      ? 'text-rose-600 dark:text-rose-400 bg-rose-500/15'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${item.isFavorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteEntry(item.id)}
                  aria-label={t.history.deleteItem}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In-page confirmation modal (never uses window.confirm) */}
      {showClearModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div className="glass-card max-w-md w-full p-6 space-y-5 bg-white dark:bg-slate-900">
            <h3
              id="clear-history-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t.history.confirmClearTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.history.confirmClearBody}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.history.confirmClearNo}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setShowClearModal(false);
                }}
                className="px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer"
              >
                {t.history.confirmClearYes}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
