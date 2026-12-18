import React, { useEffect, useRef, useState } from 'react';
import { Languages, Mic, Square, Trash2, Volume2 } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface LiveTranslateViewProps {
  t: TranslationDictionary;
}

const TARGET_LANGUAGES = [
  { code: 'uz', label: "O'zbek (Uzbek)" },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский (Russian)' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ko', label: '한국어 (Korean)' },
  { code: 'ja', label: '日本語 (Japanese)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
];

const PRESET_VOICES = ['Zephyr', 'Kore', 'Puck', 'Fenrir', 'Charon'];

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const LiveTranslateView: React.FC<LiveTranslateViewProps> = ({ t }) => {
  const [targetLang, setTargetLang] = useState('uz');
  const [voice, setVoice] = useState('mirror');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [inputTranscript, setInputTranscript] = useState('');
  const [outputTranscript, setOutputTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isActiveRef = useRef<boolean>(false);

  const stopSession = () => {
    isActiveRef.current = false;

    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const playPcm24kChunk = (base64: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const sampleCount = Math.floor(bytes.byteLength / 2);
    if (sampleCount === 0) return;

    const view = new DataView(bytes.buffer);
    const floatData = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      floatData[i] = view.getInt16(i * 2, true) / 32768;
    }

    const audioBuffer = outCtx.createBuffer(1, sampleCount, 24000);
    audioBuffer.copyToChannel(floatData, 0);

    const bufferSource = outCtx.createBufferSource();
    bufferSource.buffer = audioBuffer;
    bufferSource.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    bufferSource.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(bufferSource);
    bufferSource.onended = () => {
      activeSourcesRef.current.delete(bufferSource);
    };
  };

  const startSession = async () => {
    setErrorMsg(null);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      // 16kHz input context for mic capture, 24kHz output context for Gemini playback
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live-translate?targetLang=${encodeURIComponent(
        targetLang
      )}&voice=${encodeURIComponent(voice)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        isActiveRef.current = true;
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = inputCtx.createGain();
        silentGain.gain.value = 0;
        sourceRef.current = source;
        processorRef.current = processor;

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);

        processor.onaudioprocess = (event) => {
          if (!isActiveRef.current || wsRef.current?.readyState !== WebSocket.OPEN) {
            return;
          }
          const channelData = event.inputBuffer.getChannelData(0);
          const base64Pcm = float32ToPcm16Base64(channelData);
          wsRef.current.send(JSON.stringify({ audio: base64Pcm }));
        };
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type: string;
            text?: string;
            data?: string;
            message?: string;
          };
          if (msg.type === 'ready') {
            setStatus('connected');
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setInputTranscript((prev) => (prev ? `${prev} ${msg.text}` : msg.text!));
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setOutputTranscript((prev) => (prev ? `${prev} ${msg.text}` : msg.text!));
          } else if (msg.type === 'audio' && msg.data) {
            playPcm24kChunk(msg.data);
          } else if (msg.type === 'interrupted') {
            activeSourcesRef.current.forEach((src) => {
              try {
                src.stop();
              } catch {
                // Ignore
              }
            });
            activeSourcesRef.current.clear();
            nextStartTimeRef.current = 0;
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || t.liveTranslate.errorConnection);
            stopSession();
          } else if (msg.type === 'closed') {
            stopSession();
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setErrorMsg(t.liveTranslate.errorConnection);
        stopSession();
      };

      ws.onclose = () => {
        if (isActiveRef.current) {
          stopSession();
        }
      };
    } catch {
      setErrorMsg(t.liveTranslate.errorMic);
      stopSession();
    }
  };

  return (
    <section aria-label={t.liveTranslate.title} className="glass-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <Languages className="w-6 h-6 text-indigo-600 dark:text-indigo-300 shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {t.liveTranslate.title}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.liveTranslate.subtitle}
          </p>
        </div>

        {/* Real WebSocket connection state */}
        <div className="inline-flex items-center gap-2 text-xs font-semibold">
          {status === 'connected' && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
          )}
          <span
            className={
              status === 'connected'
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-slate-500 dark:text-slate-400'
            }
          >
            {status === 'connected'
              ? t.liveTranslate.connected
              : status === 'connecting'
                ? t.liveTranslate.connecting
                : t.liveTranslate.disconnected}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200 text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Configuration controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="translate-target-lang"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2"
          >
            {t.liveTranslate.targetLangLabel}
          </label>
          <select
            id="translate-target-lang"
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            disabled={status !== 'idle'}
            className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
          >
            {TARGET_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="translate-voice"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2"
          >
            {t.liveTranslate.voiceLabel}
          </label>
          <select
            id="translate-voice"
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            disabled={status !== 'idle'}
            className="w-full px-4 py-3 min-h-[46px] rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-300/80 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
          >
            <option value="mirror">{t.liveTranslate.voiceMirror}</option>
            {PRESET_VOICES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Start / Stop controls */}
      <div className="flex flex-wrap items-center gap-3">
        {status === 'idle' ? (
          <button
            type="button"
            onClick={startSession}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Mic className="w-5 h-5" />
            <span>{t.liveTranslate.startBtn}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSession}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] rounded-2xl text-sm sm:text-base font-semibold text-white bg-rose-600 hover:bg-rose-500 shadow-md transition-colors cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>{t.liveTranslate.stopBtn}</span>
          </button>
        )}

        {(inputTranscript || outputTranscript) && (
          <button
            type="button"
            onClick={() => {
              setInputTranscript('');
              setOutputTranscript('');
            }}
            className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-2xl text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.liveTranslate.clearTranscripts}</span>
          </button>
        )}
      </div>

      {/* Live dual transcript panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-subtle p-5 space-y-2 min-h-[160px] flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Mic className="w-3.5 h-3.5" />
            <span>{t.liveTranslate.inputTranscriptTitle}</span>
          </div>
          <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed flex-1">
            {inputTranscript || (
              <span className="text-slate-400 dark:text-slate-500">{t.liveTranslate.emptyInput}</span>
            )}
          </p>
        </div>

        <div className="glass-subtle p-5 space-y-2 min-h-[160px] flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Volume2 className="w-3.5 h-3.5" />
            <span>{t.liveTranslate.outputTranscriptTitle}</span>
          </div>
          <p className="text-sm sm:text-base text-slate-900 dark:text-white leading-relaxed flex-1">
            {outputTranscript || (
              <span className="text-slate-400 dark:text-slate-500">{t.liveTranslate.emptyOutput}</span>
            )}
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t.liveTranslate.micHint}
      </p>
    </section>
  );
};
