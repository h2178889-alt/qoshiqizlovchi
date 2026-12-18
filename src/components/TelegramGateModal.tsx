import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Send, X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface TelegramGateModalProps {
  t: TranslationDictionary;
  botVerificationEnabled: boolean;
  onVerified: (verificationToken: string) => void;
  onClose: () => void;
}

function getTelegramWebAppInitData(): string {
  try {
    const tg = (window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram;
    return tg?.WebApp?.initData || '';
  } catch {
    return '';
  }
}

export const TelegramGateModal: React.FC<TelegramGateModalProps> = ({
  t,
  botVerificationEnabled,
  onVerified,
  onClose,
}) => {
  const [telegramUserId, setTelegramUserId] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const webAppInitData = getTelegramWebAppInitData();

  const handleConfirm = async () => {
    setErrorMsg(null);

    if (!botVerificationEnabled) {
      setErrorMsg(t.telegramGate.botNotConfiguredError);
      return;
    }

    const trimmedId = telegramUserId.trim();
    if (!webAppInitData) {
      if (!trimmedId) {
        setErrorMsg(t.telegramGate.missingUserIdError);
        return;
      }
      if (!/^\d{4,20}$/.test(trimmedId)) {
        setErrorMsg(t.telegramGate.invalidUserIdError);
        return;
      }
    }

    setIsChecking(true);
    try {
      const response = await fetch('/api/verify-telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramUserId: trimmedId || undefined,
          initData: webAppInitData || undefined,
        }),
      });
      const data = (await response.json()) as {
        subscribed?: boolean;
        verifiedByBot?: boolean;
        verificationToken?: string;
        code?: string;
      };

      if (!response.ok || !data.subscribed || !data.verificationToken) {
        if (data.code === 'BOT_NOT_CONFIGURED') {
          setErrorMsg(t.telegramGate.botNotConfiguredError);
        } else if (data.code === 'BOT_ADMIN_REQUIRED') {
          setErrorMsg(t.telegramGate.botAdminRequiredError);
        } else if (data.code === 'INVALID_USER_ID') {
          setErrorMsg(t.telegramGate.invalidUserIdError);
        } else {
          setErrorMsg(t.telegramGate.notSubscribedError);
        }
        return;
      }

      onVerified(data.verificationToken);
    } catch {
      setErrorMsg(t.errors.networkError);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="telegram-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
    >
      <div className="glass-card max-w-md w-full p-6 sm:p-7 space-y-5 bg-white/95 dark:bg-slate-900/95 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.telegramGate.cancelBtn}
          className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/20">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h2
              id="telegram-gate-title"
              className="font-display text-lg font-extrabold text-slate-900 dark:text-white leading-snug"
            >
              {t.telegramGate.title}
            </h2>
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-300 mt-0.5">
              {t.telegramGate.channelHandle}
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.telegramGate.subtitle}
        </p>

        {!botVerificationEnabled ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>{t.telegramGate.botNotConfiguredError}</span>
          </div>
        ) : (
          !webAppInitData && (
            <div>
              <label
                htmlFor="telegram-user-id-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                {t.telegramGate.userIdLabel}
              </label>
              <input
                id="telegram-user-id-input"
                type="text"
                inputMode="numeric"
                value={telegramUserId}
                onChange={(e) => {
                  setTelegramUserId(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={t.telegramGate.userIdPlaceholder}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {t.telegramGate.userIdHint}
              </p>
            </div>
          )
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col gap-3 pt-1">
          <a
            href="https://t.me/humoyun1blog"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 shadow-md shadow-sky-500/20 transition-all"
          >
            <Send className="w-4 h-4" />
            <span>{t.telegramGate.subscribeBtn}</span>
            <ExternalLink className="w-4 h-4 opacity-80" />
          </a>

          <button
            type="button"
            disabled={isChecking || !botVerificationEnabled}
            onClick={handleConfirm}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-md shadow-indigo-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isChecking ? t.telegramGate.checking : t.telegramGate.confirmBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
