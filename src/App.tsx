import React, { useEffect, useRef, useState } from 'react';
import { TRANSLATIONS } from './i18n/translations';
import {
  AppView,
  IdentifyMeta,
  InputMethod,
  RefineOptions,
  SavedSongEntry,
  SongIdentificationResult,
  UILanguage,
} from './types';
import { Header } from './components/Header';
import { HeroVisual } from './components/HeroVisual';
import { OnboardingCard } from './components/OnboardingCard';
import { SongInputTabs } from './components/SongInputTabs';
import { LoadingEqualizer } from './components/LoadingEqualizer';
import { ResultCard } from './components/ResultCard';
import { LiveTranslateView } from './components/LiveTranslateView';
import { HistoryView } from './components/HistoryView';
import { TelegramGateModal } from './components/TelegramGateModal';
import { CheckCircle2, ExternalLink, Send } from 'lucide-react';

const STORAGE_KEYS = {
  HISTORY: 'qoshiq_izlovchi_history_v1',
  LANG: 'qoshiq_izlovchi_lang_v1',
  THEME: 'qoshiq_izlovchi_theme_v1',
  ONBOARDING_DISMISSED: 'qoshiq_izlovchi_onboarding_dismissed_v1',
  TG_TOKEN: 'qoshiq_izlovchi_tg_token_humoyun1blog_v1',
  LEGACY_TG_SUBSCRIBED: 'qoshiq_izlovchi_tg_humoyunblog1_v1',
};

function readInitialLanguage(): UILanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.LANG);
    if (saved === 'uz' || saved === 'ru' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'uz';
}

function readInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

function readInitialHistory(): SavedSongEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readOnboardingVisible(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.ONBOARDING_DISMISSED) !== 'true';
  } catch {
    return true;
  }
}

function readStoredTelegramToken(): string | null {
  try {
    localStorage.removeItem(STORAGE_KEYS.LEGACY_TG_SUBSCRIBED);
    return localStorage.getItem(STORAGE_KEYS.TG_TOKEN);
  } catch {
    return null;
  }
}

export default function App() {
  const [language, setLanguage] = useState<UILanguage>(readInitialLanguage);
  const [isDark, setIsDark] = useState<boolean>(readInitialTheme);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(readOnboardingVisible);
  const [telegramToken, setTelegramToken] = useState<string | null>(readStoredTelegramToken);
  const [isChannelSubscribed, setIsChannelSubscribed] = useState<boolean>(false);
  const [showTelegramGate, setShowTelegramGate] = useState(false);
  const [botVerificationEnabled, setBotVerificationEnabled] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('finder');
  const [activeTab, setActiveTab] = useState<InputMethod>('youtube');
  const [entries, setEntries] = useState<SavedSongEntry[]>(readInitialHistory);

  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMicRecording, setIsMicRecording] = useState(false);

  const [currentResult, setCurrentResult] = useState<SongIdentificationResult | null>(null);
  const [currentEntryId, setCurrentEntryId] = useState<string | null>(null);
  const [currentMethod, setCurrentMethod] = useState<InputMethod>('youtube');
  const lastMetaRef = useRef<IdentifyMeta | null>(null);
  const pendingIdentifyMetaRef = useRef<IdentifyMeta | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const storedToken = readStoredTelegramToken();
    fetch('/api/telegram-status', {
      headers: storedToken ? { 'x-telegram-token': storedToken } : undefined,
    })
      .then((res) => res.json())
      .then((data: { botVerificationEnabled?: boolean; subscribed?: boolean }) => {
        const botEnabled = Boolean(data.botVerificationEnabled);
        const verified = botEnabled && Boolean(data.subscribed);
        setBotVerificationEnabled(botEnabled);
        setIsChannelSubscribed(verified);
        if (!verified) {
          setTelegramToken(null);
          try {
            localStorage.removeItem(STORAGE_KEYS.TG_TOKEN);
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        setIsChannelSubscribed(false);
      });
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Persist language choice
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEYS.LANG, language);
    } catch {
      // Ignore
    }
  }, [language]);

  // Persist history & favorites
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(entries));
    } catch {
      // Ignore
    }
  }, [entries]);

  const mapServerError = (code?: string): string => {
    switch (code) {
      case 'INVALID_YOUTUBE_URL':
        return t.errors.invalidYoutubeUrl;
      case 'SOCIAL_PLATFORM_UNSUPPORTED':
        return t.youtubeTab.socialWarningBody;
      case 'FILE_TOO_LARGE':
        return t.errors.fileTooLarge;
      case 'UNSUPPORTED_FILE_TYPE':
        return t.errors.unsupportedFileType;
      case 'NO_FILE':
        return t.errors.noFileSelected;
      case 'EMPTY_TEXT':
        return t.errors.emptyTextQuery;
      case 'PARSE_ERROR':
        return t.errors.parseError;
      case 'API_KEY_ERROR':
        return t.errors.apiKeyError;
      case 'QUOTA_ERROR':
        return t.errors.quotaError;
      case 'TELEGRAM_BOT_NOT_CONFIGURED':
        return t.errors.telegramBotNotConfigured;
      case 'TELEGRAM_BOT_ADMIN_REQUIRED':
        return t.telegramGate.botAdminRequiredError;
      case 'TELEGRAM_NOT_SUBSCRIBED':
        return t.errors.telegramNotSubscribed;
      default:
        return t.errors.serverError;
    }
  };

  const cancelOngoingRequest = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setUploadProgress(null);
  };

  const requestIdentifyWithGate = (meta: IdentifyMeta) => {
    if (!isChannelSubscribed || !telegramToken) {
      pendingIdentifyMetaRef.current = meta;
      setShowTelegramGate(true);
      return;
    }
    executeIdentify(meta, telegramToken);
  };

  const handleTelegramVerified = (verifiedToken: string) => {
    setTelegramToken(verifiedToken);
    setIsChannelSubscribed(true);
    setShowTelegramGate(false);
    try {
      localStorage.setItem(STORAGE_KEYS.TG_TOKEN, verifiedToken);
    } catch {
      // Ignore
    }
    const pending = pendingIdentifyMetaRef.current;
    pendingIdentifyMetaRef.current = null;
    if (pending) {
      executeIdentify(pending, verifiedToken);
    }
  };

  const executeIdentify = async (meta: IdentifyMeta, tokenOverride?: string | null) => {
    cancelOngoingRequest();
    setErrorMessage(null);
    setCurrentResult(null);
    setIsLoading(true);
    setCurrentMethod(meta.method);
    lastMetaRef.current = meta;
    const activeToken = tokenOverride ?? telegramToken;

    try {
      let data: SongIdentificationResult;

      if ((meta.method === 'file' || meta.method === 'mic') && meta.file) {
        const formData = new FormData();
        formData.append('method', meta.method);
        formData.append('lang', language);
        formData.append('file', meta.file);
        if (meta.refine) {
          formData.append('refine', JSON.stringify(meta.refine));
        }

        data = await new Promise<SongIdentificationResult>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrRef.current = xhr;
          xhr.open('POST', '/api/identify');
          if (activeToken) {
            xhr.setRequestHeader('x-telegram-token', activeToken);
          }

          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) {
              setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
            }
          };

          xhr.onload = () => {
            setUploadProgress(null);
            xhrRef.current = null;
            try {
              const json = JSON.parse(xhr.responseText || '{}');
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve(json as SongIdentificationResult);
              } else {
                reject(new Error(json.code || 'SERVER_ERROR'));
              }
            } catch {
              reject(new Error('PARSE_ERROR'));
            }
          };

          xhr.onerror = () => {
            setUploadProgress(null);
            xhrRef.current = null;
            reject(new Error('NETWORK_ERROR'));
          };

          xhr.onabort = () => {
            setUploadProgress(null);
            xhrRef.current = null;
            reject(new Error('ABORTED'));
          };

          xhr.send(formData);
        });
      } else {
        const controller = new AbortController();
        abortControllerRef.current = controller;
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (activeToken) {
          headers['x-telegram-token'] = activeToken;
        }
        const response = await fetch('/api/identify', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            method: meta.method,
            youtubeUrl: meta.youtubeUrl,
            startTime: meta.startTime,
            textQuery: meta.textQuery,
            refine: meta.refine,
            lang: language,
          }),
          signal: controller.signal,
        });
        abortControllerRef.current = null;
        const json = await response.json();
        if (!response.ok) {
          throw new Error(json.code || 'SERVER_ERROR');
        }
        data = json as SongIdentificationResult;
      }

      setCurrentResult(data);

      // Save successful identification to localStorage history
      if (data.found && data.title) {
        const newEntry: SavedSongEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: data.title,
          artist: data.artist,
          album: data.album,
          year: data.year,
          confidence: data.confidence,
          youtubeUrl: data.youtubeUrl,
          reasoning: data.reasoning,
          themeSummary: data.themeSummary,
          similarSongs: data.similarSongs,
          alternatives: data.alternatives,
          inputMethod: meta.method,
          createdAt: new Date().toISOString(),
          isFavorite: false,
        };
        setCurrentEntryId(newEntry.id);
        setEntries((prev) => [newEntry, ...prev]);
      } else {
        setCurrentEntryId(null);
      }

      window.setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch (err: unknown) {
      const code = (err as Error)?.message;
      if (code === 'ABORTED' || (err as { name?: string })?.name === 'AbortError') {
        return;
      }
      if (
        code === 'TELEGRAM_NOT_SUBSCRIBED' ||
        code === 'TELEGRAM_BOT_NOT_CONFIGURED' ||
        code === 'TELEGRAM_BOT_ADMIN_REQUIRED'
      ) {
        setIsChannelSubscribed(false);
        setTelegramToken(null);
        try {
          localStorage.removeItem(STORAGE_KEYS.TG_TOKEN);
        } catch {
          // Ignore
        }
        pendingIdentifyMetaRef.current = meta;
        setShowTelegramGate(true);
        setErrorMessage(mapServerError(code));
      } else if (code === 'NETWORK_ERROR') {
        setErrorMessage(t.errors.networkError);
      } else {
        setErrorMessage(mapServerError(code));
      }
    } finally {
      setIsLoading(false);
      setUploadProgress(null);
    }
  };

  const handleRefine = (refine: RefineOptions) => {
    if (!lastMetaRef.current) return;
    requestIdentifyWithGate({
      ...lastMetaRef.current,
      refine,
    });
  };

  const handleToggleCurrentFavorite = () => {
    if (!currentResult) return;
    if (currentEntryId) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === currentEntryId ? { ...item, isFavorite: !item.isFavorite } : item
        )
      );
      return;
    }

    // If result wasn't saved yet (e.g., low confidence), save it now as favorite
    const entry: SavedSongEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: currentResult.title || currentResult.alternatives[0]?.title || 'Unknown',
      artist: currentResult.artist || currentResult.alternatives[0]?.artist || 'Unknown',
      album: currentResult.album,
      year: currentResult.year,
      confidence: currentResult.confidence,
      youtubeUrl: currentResult.youtubeUrl,
      reasoning: currentResult.reasoning,
      themeSummary: currentResult.themeSummary,
      similarSongs: currentResult.similarSongs,
      alternatives: currentResult.alternatives,
      inputMethod: currentMethod,
      createdAt: new Date().toISOString(),
      isFavorite: true,
    };
    setCurrentEntryId(entry.id);
    setEntries((prev) => [entry, ...prev]);
  };

  const handleDismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(STORAGE_KEYS.ONBOARDING_DISMISSED, 'true');
    } catch {
      // Ignore
    }
  };

  const handleOpenHistoryEntry = (entry: SavedSongEntry) => {
    setCurrentResult({
      found: true,
      title: entry.title,
      artist: entry.artist,
      album: entry.album,
      year: entry.year,
      confidence: entry.confidence,
      youtubeUrl: entry.youtubeUrl,
      reasoning: entry.reasoning,
      alternatives: entry.alternatives || [],
      similarSongs: entry.similarSongs || [],
      themeSummary: entry.themeSummary || '',
    });
    setCurrentEntryId(entry.id);
    setCurrentMethod(entry.inputMethod);
    lastMetaRef.current = null;
    setActiveView('finder');
    window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const currentIsFavorite = Boolean(
    currentEntryId && entries.find((e) => e.id === currentEntryId)?.isFavorite
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-indigo-50/70 to-violet-100/80 dark:from-slate-950 dark:via-indigo-950/60 dark:to-slate-900 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Header
        t={t}
        activeView={activeView}
        onSelectView={setActiveView}
        onNewSearch={() => {
          setCurrentResult(null);
          setCurrentEntryId(null);
          setErrorMessage(null);
        }}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pb-16">
        <HeroVisual
          t={t}
          language={language}
          onChangeLanguage={setLanguage}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          isActiveAudio={isLoading || isMicRecording}
        />

        {activeView === 'finder' && (
          <div className="space-y-6">
            {showOnboarding && (
              <OnboardingCard t={t} onDismiss={handleDismissOnboarding} />
            )}

            {/* Telegram channel subscription bar */}
            <div className="glass-subtle px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-3">
              {isChannelSubscribed ? (
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.telegramGate.subscribedBadge}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                  <Send className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>{t.telegramGate.bannerText}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://t.me/humoyun1blog"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 transition-all whitespace-nowrap shrink-0"
                >
                  <span>{t.telegramGate.channelHandle}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {!isChannelSubscribed && (
                  <button
                    type="button"
                    onClick={() => setShowTelegramGate(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-200 bg-indigo-500/12 hover:bg-indigo-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.telegramGate.confirmBtn}</span>
                  </button>
                )}
              </div>
            </div>

            <SongInputTabs
              t={t}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onIdentify={requestIdentifyWithGate}
              isLoading={isLoading}
              uploadProgress={uploadProgress}
              errorMessage={errorMessage}
              onClearError={() => setErrorMessage(null)}
              onRecordingStateChange={setIsMicRecording}
            />

            <div ref={resultSectionRef}>
              {isLoading && (
                <LoadingEqualizer t={t} onCancel={cancelOngoingRequest} />
              )}

              {!isLoading && currentResult && (
                <ResultCard
                  t={t}
                  result={currentResult}
                  inputMethod={currentMethod}
                  isFavorite={currentIsFavorite}
                  onToggleFavorite={handleToggleCurrentFavorite}
                  onRefine={handleRefine}
                  canRefine={Boolean(lastMetaRef.current)}
                />
              )}
            </div>
          </div>
        )}

        {activeView === 'translate' && <LiveTranslateView t={t} />}

        {(activeView === 'history' || activeView === 'favorites') && (
          <HistoryView
            t={t}
            language={language}
            mode={activeView}
            entries={entries}
            onToggleFavorite={(id) =>
              setEntries((prev) =>
                prev.map((e) => (e.id === id ? { ...e, isFavorite: !e.isFavorite } : e))
              )
            }
            onDeleteEntry={(id) => {
              setEntries((prev) => prev.filter((e) => e.id !== id));
              if (currentEntryId === id) setCurrentEntryId(null);
            }}
            onClearHistory={() => {
              setEntries((prev) => prev.filter((e) => e.isFavorite));
              setCurrentEntryId(null);
            }}
            onOpenEntry={handleOpenHistoryEntry}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/70 dark:border-slate-800/70 py-6 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        {t.footer.note}
      </footer>

      {showTelegramGate && (
        <TelegramGateModal
          t={t}
          botVerificationEnabled={botVerificationEnabled}
          onVerified={handleTelegramVerified}
          onClose={() => {
            pendingIdentifyMetaRef.current = null;
            setShowTelegramGate(false);
          }}
        />
      )}
    </div>
  );
}
