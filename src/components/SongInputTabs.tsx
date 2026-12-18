import React, { useEffect, useRef, useState } from 'react';
import {
  FileAudio,
  FileVideo,
  HelpCircle,
  Link2,
  Mic,
  Search,
  Square,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { IdentifyMeta, InputMethod } from '../types';
import { TranslationDictionary } from '../i18n/translations';

interface SongInputTabsProps {
  t: TranslationDictionary;
  activeTab: InputMethod;
  onTabChange: (tab: InputMethod) => void;
  onIdentify: (meta: IdentifyMeta) => void;
  isLoading: boolean;
  uploadProgress: number | null;
  errorMessage: string | null;
  onClearError: () => void;
  onRecordingStateChange: (recording: boolean) => void;
}

const ALLOWED_EXT_REGEX = /\.(mp3|wav|m4a|mp4|mov|webm|ogg|aac)$/i;
const YOUTUBE_URL_REGEX =
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com\/(watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{6,}/i;
const SOCIAL_URL_REGEX =
  /(instagram\.com|instagr\.am|facebook\.com|fb\.watch|tiktok\.com|vm\.tiktok\.com)/i;

export const SongInputTabs: React.FC<SongInputTabsProps> = ({
  t,
  activeTab,
  onTabChange,
  onIdentify,
  isLoading,
  uploadProgress,
  errorMessage,
  onClearError,
  onRecordingStateChange,
}) => {
  // YouTube state
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [startTime, setStartTime] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [detectedSocialInYt, setDetectedSocialInYt] = useState(false);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Microphone recording state
  const [recordDuration, setRecordDuration] = useState<5 | 10 | 15 | 'unlimited'>('unlimited');
  const [isRecording, setIsRecording] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartedAtRef = useRef<number>(0);
  const cancelRecordingRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Text query state
  const [textQuery, setTextQuery] = useState('');

  // Social link checker state
  const [socialCheckUrl, setSocialCheckUrl] = useState('');

  const tabItems: Array<{ id: InputMethod; label: string; icon: React.ReactNode }> = [
    { id: 'youtube', label: t.tabs.youtube, icon: <Link2 className="w-4 h-4 shrink-0" /> },
    { id: 'file', label: t.tabs.file, icon: <Upload className="w-4 h-4 shrink-0" /> },
    { id: 'mic', label: t.tabs.mic, icon: <Mic className="w-4 h-4 shrink-0" /> },
    { id: 'text', label: t.tabs.text, icon: <Type className="w-4 h-4 shrink-0" /> },
    { id: 'social', label: t.tabs.social, icon: <HelpCircle className="w-4 h-4 shrink-0" /> },
  ];

  // Clean up object URL for file preview
  useEffect(() => {
    if (!selectedFile) {
      setFilePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  // Clean up microphone resources on unmount
  useEffect(() => {
    return () => {
      cleanupRecorder(true);
    };
  }, []);

  const cleanupRecorder = (silentCancel: boolean) => {
    if (silentCancel) {
      cancelRecordingRef.current = true;
    }
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (animFrameRef.current) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsRecording(false);
    onRecordingStateChange(false);
  };

  const handleSelectTab = (tab: InputMethod) => {
    setLocalError(null);
    onClearError();
    if (isRecording && tab !== 'mic') {
      cleanupRecorder(true);
    }
    onTabChange(tab);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = tabItems[(idx + 1) % tabItems.length];
      handleSelectTab(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = tabItems[(idx - 1 + tabItems.length) % tabItems.length];
      handleSelectTab(prev.id);
    }
  };

  // YouTube submission
  const handleYoutubeChange = (val: string) => {
    setYoutubeUrl(val);
    setLocalError(null);
    onClearError();
    setDetectedSocialInYt(SOCIAL_URL_REGEX.test(val));
  };

  const handleYoutubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    let trimmed = youtubeUrl.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    }
    if (SOCIAL_URL_REGEX.test(trimmed)) {
      setDetectedSocialInYt(true);
      return;
    }
    if (!YOUTUBE_URL_REGEX.test(trimmed)) {
      setLocalError(t.errors.invalidYoutubeUrl);
      return;
    }
    onIdentify({
      method: 'youtube',
      youtubeUrl: trimmed,
      startTime: startTime.trim() || undefined,
    });
  };

  // File validation & selection
  const validateAndSetFile = (file: File | undefined) => {
    setLocalError(null);
    onClearError();
    if (!file) return;

    const validType =
      ALLOWED_EXT_REGEX.test(file.name) ||
      file.type.startsWith('audio/') ||
      file.type.startsWith('video/');

    if (!validType) {
      setLocalError(t.errors.unsupportedFileType);
      return;
    }
    setSelectedFile(file);
  };

  const handleFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    if (!selectedFile) {
      setLocalError(t.errors.noFileSelected);
      return;
    }
    onIdentify({
      method: 'file',
      file: selectedFile,
    });
  };

  // Microphone recording (5 to 15s)
  const drawWaveform = (analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animFrameRef.current = window.requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const step = Math.max(1, Math.floor(bufferLength / barCount));
      const gap = 4;
      const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] ?? 0;
        const normalized = Math.max(0.1, value / 255);
        const barHeight = Math.max(6, normalized * (height - 8));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, '#7c3aed');
        gradient.addColorStop(1, '#2563eb');
        ctx.fillStyle = gradient;

        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, barWidth, barHeight, 4);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, barWidth, barHeight);
        }
      }
    };
    render();
  };

  const startMicRecording = async () => {
    setLocalError(null);
    onClearError();
    cancelRecordingRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setLocalError(t.micTab.unsupportedBrowser);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup Web Audio analyser for live waveform
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      recordStartedAtRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const elapsedSec = (Date.now() - recordStartedAtRef.current) / 1000;
        const wasCancelled = cancelRecordingRef.current;

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((tr) => tr.stop());
          streamRef.current = null;
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }
        if (animFrameRef.current) {
          window.cancelAnimationFrame(animFrameRef.current);
          animFrameRef.current = null;
        }
        if (countdownTimerRef.current) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setIsRecording(false);
        onRecordingStateChange(false);

        if (wasCancelled) return;

        if (elapsedSec < 2.5 || chunksRef.current.length === 0) {
          setLocalError(t.micTab.tooShort);
          return;
        }

        const chosenType = recorder.mimeType || 'audio/webm';
        const ext = chosenType.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(chunksRef.current, { type: chosenType });
        const recordedFile = new File([blob], `mic-clip-${Date.now()}.${ext}`, {
          type: chosenType,
        });
        onIdentify({
          method: 'mic',
          file: recordedFile,
        });
      };

      recorder.start(250);
      setIsRecording(true);
      onRecordingStateChange(true);

      // Start drawing waveform after canvas mounts
      window.setTimeout(() => drawWaveform(analyser), 50);

      if (recordDuration === 'unlimited') {
        setTimerSeconds(0);
        let elapsed = 0;
        countdownTimerRef.current = window.setInterval(() => {
          elapsed += 1;
          setTimerSeconds(elapsed);
        }, 1000);
      } else {
        setTimerSeconds(recordDuration);
        let remaining = recordDuration;
        countdownTimerRef.current = window.setInterval(() => {
          remaining -= 1;
          setTimerSeconds(Math.max(0, remaining));
          if (remaining <= 0) {
            if (countdownTimerRef.current) {
              window.clearInterval(countdownTimerRef.current);
              countdownTimerRef.current = null;
            }
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
        }, 1000);
      }
    } catch (err: unknown) {
      cleanupRecorder(true);
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setLocalError(t.micTab.permissionDenied);
      } else {
        setLocalError(t.micTab.permissionDenied);
      }
    }
  };

  const stopMicEarly = () => {
    cancelRecordingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  // Text query submission
  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    const trimmed = textQuery.trim();
    if (trimmed.length < 2) {
      setLocalError(t.errors.emptyTextQuery);
      return;
    }
    onIdentify({
      method: 'text',
      textQuery: trimmed,
    });
  };

  const displayedError = localError || errorMessage;
  const isVideoFile =
    selectedFile &&
    (selectedFile.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(selectedFile.name));

  return (
    <section aria-label="Song identification input" className="glass-card p-5 sm:p-8">
      {/* Horizontal scrollable tab strip on small screens */}
      <div
        role="tablist"
        aria-label="Input methods"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6 border-b border-slate-200/80 dark:border-slate-800/80"
      >
        {tabItems.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => handleSelectTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                selected
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-white/60 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Inline error banner */}
      {displayedError && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200 text-sm"
        >
          {displayedError}
        </div>
      )}

      {/* TAB 1: YouTube havola */}
      {activeTab === 'youtube' && (
        <form
          id="panel-youtube"
          role="tabpanel"
          aria-labelledby="tab-youtube"
          onSubmit={handleYoutubeSubmit}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="youtube-url-input"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2"
            >
              {t.youtubeTab.label}
            </label>
            <input
              id="youtube-url-input"
              type="text"
              inputMode="url"
              value={youtubeUrl}
              onChange={(e) => handleYoutubeChange(e.target.value)}
              placeholder={t.youtubeTab.placeholder}
              disabled={isLoading}
              className="w-full px-4 py-3.5 min-h-[48px] rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
            />
          </div>

          {detectedSocialInYt && (
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-3">
              <p className="font-semibold text-amber-900 dark:text-amber-200 text-sm">
                {t.youtubeTab.socialWarningTitle}
              </p>
              <p className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                {t.youtubeTab.socialWarningBody}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectTab('file')}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold bg-amber-600 text-white hover:bg-amber-500 transition-colors cursor-pointer"
                >
                  {t.youtubeTab.goToFileUpload}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('social')}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium border border-amber-400/70 text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
                >
                  {t.youtubeTab.goToSocialHelp}
                </button>
              </div>
            </div>
          )}

          <div className="max-w-sm">
            <label
              htmlFor="youtube-start-time"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2"
            >
              {t.youtubeTab.startTimeLabel}
            </label>
            <input
              id="youtube-start-time"
              type="number"
              min={0}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder={t.youtubeTab.startTimePlaceholder}
              disabled={isLoading}
              className="w-full px-4 py-3 min-h-[44px] rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {t.youtubeTab.startTimeHint}
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-60 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t.youtubeTab.submit}</span>
          </button>
        </form>
      )}

      {/* TAB 2: Fayl yuklash */}
      {activeTab === 'file' && (
        <form
          id="panel-file"
          role="tabpanel"
          aria-labelledby="tab-file"
          onSubmit={handleFileSubmit}
          className="space-y-5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.mp4,.mov,.webm,audio/*,video/*"
            className="hidden"
            onChange={(e) => validateAndSetFile(e.target.files?.[0])}
          />

          {!selectedFile ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                validateAndSetFile(e.dataTransfer.files?.[0]);
              }}
              className={`p-8 sm:p-12 rounded-2xl border-2 border-dashed text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                  : 'border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40 hover:border-indigo-400'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mb-4">
                <Upload className="w-6 h-6" />
              </div>
              <p className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {t.fileTab.dropTitle}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {t.fileTab.dropSubtitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                {t.fileTab.formatsHint}
              </p>
              <span className="mt-5 inline-flex items-center px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-indigo-700 dark:text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 transition-colors">
                {t.fileTab.chooseFile}
              </span>
            </div>
          ) : (
            <div className="glass-subtle p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    {isVideoFile ? (
                      <FileVideo className="w-5 h-5" />
                    ) : (
                      <FileAudio className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.fileTab.previewLabel}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} {t.fileTab.fileSizeUnit}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.fileTab.removeFile}</span>
                </button>
              </div>

              {filePreviewUrl && (
                <div className="pt-1">
                  {isVideoFile ? (
                    <video
                      src={filePreviewUrl}
                      controls
                      className="w-full max-h-64 rounded-xl bg-slate-950"
                    />
                  ) : (
                    <audio src={filePreviewUrl} controls className="w-full" />
                  )}
                </div>
              )}

              {uploadProgress !== null && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span>{t.fileTab.uploading}</span>
                    <span className="font-mono tabular-nums">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-600 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !selectedFile}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t.fileTab.submit}</span>
          </button>
        </form>
      )}

      {/* TAB 3: Mikrofon */}
      {activeTab === 'mic' && (
        <div
          id="panel-mic"
          role="tabpanel"
          aria-labelledby="tab-mic"
          className="space-y-6 py-2"
        >
          {!isRecording ? (
            <div className="flex flex-col items-center text-center space-y-5 py-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-600/15 to-blue-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
                <Mic className="w-9 h-9" />
              </div>

              <div className="space-y-2 max-w-md">
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {t.micTab.idleTitle}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t.micTab.idleSubtitle}
                </p>
              </div>

              {/* Duration selector 5 / 10 / 15s / Unlimited */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.micTab.durationLabel}
                </p>
                <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700">
                  {(['unlimited', 5, 10, 15] as const).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setRecordDuration(dur)}
                      className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                        recordDuration === dur
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {dur === 'unlimited'
                        ? t.micTab.unlimitedLabel
                        : `${dur} ${t.micTab.secondsSuffix}`}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={startMicRecording}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-2xl text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
              >
                <Mic className="w-5 h-5" />
                <span>{t.micTab.startRecord}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center space-y-5 py-4">
              <div className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-indigo-700 dark:text-indigo-300">
                {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
                {String(timerSeconds % 60).padStart(2, '0')}
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {t.micTab.recordingTitle}
              </p>

              {/* Live animated waveform canvas */}
              <div className="w-full max-w-md p-4 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                <canvas
                  ref={canvasRef}
                  width={420}
                  height={88}
                  className="w-full h-22"
                />
              </div>

              <button
                type="button"
                onClick={stopMicEarly}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-2xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-colors cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t.micTab.stopEarly}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: So'z yoki tavsif bilan */}
      {activeTab === 'text' && (
        <form
          id="panel-text"
          role="tabpanel"
          aria-labelledby="tab-text"
          onSubmit={handleTextSubmit}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="lyrics-text-input"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2"
            >
              {t.textTab.label}
            </label>
            <textarea
              id="lyrics-text-input"
              rows={4}
              value={textQuery}
              onChange={(e) => {
                setTextQuery(e.target.value);
                setLocalError(null);
                onClearError();
              }}
              placeholder={t.textTab.placeholder}
              disabled={isLoading}
              className="w-full px-4 py-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {t.textTab.hint}
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-60 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t.textTab.submit}</span>
          </button>
        </form>
      )}

      {/* TAB 5: Instagram / Facebook / TikTok help */}
      {activeTab === 'social' && (
        <div
          id="panel-social"
          role="tabpanel"
          aria-labelledby="tab-social"
          className="space-y-6"
        >
          <div className="space-y-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {t.socialTab.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {t.socialTab.subtitle}
            </p>
          </div>

          <div>
            <label
              htmlFor="social-check-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
            >
              {t.socialTab.inputLabel}
            </label>
            <input
              id="social-check-input"
              type="url"
              value={socialCheckUrl}
              onChange={(e) => setSocialCheckUrl(e.target.value)}
              placeholder={t.socialTab.inputPlaceholder}
              className="w-full px-4 py-3 min-h-[44px] rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {SOCIAL_URL_REGEX.test(socialCheckUrl) && (
              <p className="mt-2 text-sm font-medium text-indigo-700 dark:text-indigo-300">
                {t.socialTab.detectedNotice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {t.socialTab.steps.map((step) => (
              <div key={step.title} className="glass-subtle p-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleSelectTab('file')}
            className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{t.socialTab.switchToUpload}</span>
          </button>
        </div>
      )}
    </section>
  );
};
