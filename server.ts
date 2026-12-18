import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import os from "os";
import fs from "fs";
import multer from "multer";
import crypto from "crypto";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";

const PORT = 3000;
const INLINE_THRESHOLD_BYTES = 15 * 1024 * 1024; // Files <= 15 MB sent inline; larger files use Gemini Files API

// Shared server-side Gemini Interactions client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Live API (gemini-4-live-translate)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, file, cb) => {
      const safeExt = path.extname(file.originalname || "").replace(/[^.\w]/g, "");
      cb(null, `qoshiq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
    },
  }),
});

type UILang = "uz" | "ru" | "en";
type Confidence = "high" | "medium" | "low";

interface IdentifiedSongPayload {
  found: boolean;
  title: string;
  artist: string;
  album: string;
  year: string;
  confidence: Confidence;
  youtubeUrl: string;
  reasoning: string;
  alternatives: Array<{ title: string; artist: string; confidence: Confidence }>;
  similarSongs: Array<{ title: string; artist: string }>;
  themeSummary: string;
  groundingSources?: Array<{ url: string; title?: string }>;
}

const YOUTUBE_REGEX =
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com\/(watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{6,}/i;
const SOCIAL_REGEX =
  /(instagram\.com|instagr\.am|facebook\.com|fb\.watch|tiktok\.com|vm\.tiktok\.com)/i;

const ALLOWED_EXTENSIONS = new Set([
  ".mp3",
  ".wav",
  ".m4a",
  ".mp4",
  ".mov",
  ".webm",
  ".ogg",
  ".aac",
]);

function resolveMimeType(originalName: string, reportedMime: string): {
  mimeType: string;
  contentType: "audio" | "video";
} | null {
  const ext = path.extname(originalName || "").toLowerCase();
  const mime = (reportedMime || "").toLowerCase().split(";")[0].trim();

  if (ext === ".mp3" || mime === "audio/mpeg" || mime === "audio/mp3") {
    return { mimeType: "audio/mpeg", contentType: "audio" };
  }
  if (ext === ".wav" || mime === "audio/wav" || mime === "audio/x-wav" || mime === "audio/wave") {
    return { mimeType: "audio/wav", contentType: "audio" };
  }
  if (ext === ".m4a" || mime === "audio/mp4" || mime === "audio/x-m4a" || mime === "audio/m4a") {
    return { mimeType: "audio/mp4", contentType: "audio" };
  }
  if (ext === ".ogg" || mime === "audio/ogg") {
    return { mimeType: "audio/ogg", contentType: "audio" };
  }
  if (ext === ".aac" || mime === "audio/aac") {
    return { mimeType: "audio/aac", contentType: "audio" };
  }
  if (ext === ".mp4" || mime === "video/mp4") {
    return { mimeType: "video/mp4", contentType: "video" };
  }
  if (ext === ".mov" || mime === "video/quicktime") {
    return { mimeType: "video/quicktime", contentType: "video" };
  }
  if (ext === ".webm" || mime === "video/webm") {
    return { mimeType: "video/webm", contentType: "video" };
  }
  if (mime === "audio/webm") {
    return { mimeType: "audio/webm", contentType: "audio" };
  }
  if (ALLOWED_EXTENSIONS.has(ext) && mime) {
    return {
      mimeType: mime,
      contentType: mime.startsWith("video/") ? "video" : "audio",
    };
  }
  return null;
}

function getLanguageName(lang: UILang): string {
  if (lang === "ru") return "Russian";
  if (lang === "en") return "English";
  return "Uzbek (Latin script)";
}

function buildSystemInstruction(lang: UILang): string {
  const targetLanguage = getLanguageName(lang);
  return [
    "You are an expert music identification specialist.",
    "Identify the song (title, artist, album, year) from the provided media, YouTube video, or text description, and verify every detail using Google Search.",
    "CRITICAL GROUNDING RULES:",
    "- Never fabricate a song, artist, album, year, or YouTube URL.",
    "- Only return a youtubeUrl if it appeared directly in Google Search results or was provided by the user. Otherwise leave youtubeUrl as an empty string \"\".",
    "- If you are not confident in a single exact match, set found to false, set confidence to \"medium\" or \"low\", and populate alternatives with up to 3 closest candidates (each with title, artist, and confidence).",
    "- Provide up to 4 similarSongs with title and artist.",
    "- COPYRIGHT RULE: Never reproduce full song lyrics or long verbatim lyric quotes. In themeSummary, write a concise 2-sentence summary of the song's theme and mood only.",
    `- Write 'reasoning' (one short sentence explaining how it was identified) and 'themeSummary' in ${targetLanguage}.`,
    "- Answer ONLY with a valid JSON object matching this exact structure:",
    `{
  "found": boolean,
  "title": string,
  "artist": string,
  "album": string,
  "year": string,
  "confidence": "high" | "medium" | "low",
  "youtubeUrl": string,
  "reasoning": string,
  "alternatives": [{ "title": string, "artist": string, "confidence": "high" | "medium" | "low" }],
  "similarSongs": [{ "title": string, "artist": string }],
  "themeSummary": string
}`,
  ].join("\n");
}

const SONG_RESPONSE_SCHEMA = {
  type: "object" as const,
  properties: {
    found: { type: "boolean" as const },
    title: { type: "string" as const },
    artist: { type: "string" as const },
    album: { type: "string" as const },
    year: { type: "string" as const },
    confidence: { type: "string" as const, enum: ["high", "medium", "low"] },
    youtubeUrl: { type: "string" as const },
    reasoning: { type: "string" as const },
    alternatives: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          title: { type: "string" as const },
          artist: { type: "string" as const },
          confidence: { type: "string" as const, enum: ["high", "medium", "low"] },
        },
        required: ["title", "artist", "confidence"],
      },
    },
    similarSongs: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          title: { type: "string" as const },
          artist: { type: "string" as const },
        },
        required: ["title", "artist"],
      },
    },
    themeSummary: { type: "string" as const },
  },
  required: [
    "found",
    "title",
    "artist",
    "album",
    "year",
    "confidence",
    "youtubeUrl",
    "reasoning",
    "alternatives",
    "similarSongs",
    "themeSummary",
  ],
};

function safeParseJson(rawText: string): Record<string, unknown> | null {
  if (!rawText) return null;
  let cleaned = rawText.trim();
  // Strip markdown code fences if present
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      const sliced = cleaned.slice(start, end + 1);
      try {
        return JSON.parse(sliced) as Record<string, unknown>;
      } catch {
        // Attempt minor trailing-comma cleanup
        const noTrailingCommas = sliced.replace(/,\s*([}\]])/g, "$1");
        try {
          return JSON.parse(noTrailingCommas) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
    return null;
  }
}

function normalizeConfidence(value: unknown): Confidence {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return "low";
}

function extractGroundingUrls(interaction: unknown): Array<{ url: string; title?: string }> {
  const sourcesMap = new Map<string, { url: string; title?: string }>();
  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];

  for (const step of steps) {
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block?.type === "text" && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann?.type === "url_citation" && typeof ann.url === "string" && ann.url) {
              sourcesMap.set(ann.url, {
                url: ann.url,
                title: typeof ann.title === "string" ? ann.title : undefined,
              });
            }
          }
        }
      }
    } else if (step?.type === "google_search_result" && Array.isArray(step.result)) {
      for (const item of step.result as Array<Record<string, unknown>>) {
        if (typeof item?.url === "string" && item.url) {
          sourcesMap.set(item.url, {
            url: item.url,
            title: typeof item.title === "string" ? item.title : undefined,
          });
        }
      }
    }
  }

  return Array.from(sourcesMap.values());
}

function isYoutubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtu.be"
    );
  } catch {
    return false;
  }
}

function buildYoutubeSearchUrl(artist: string, title: string): string {
  const query = [artist, title].filter(Boolean).join(" ").trim();
  if (!query) return "";
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function resolveGroundedYoutubeUrl(
  candidateUrl: string,
  sources: Array<{ url: string; title?: string }>,
  userSuppliedYoutubeUrl: string | undefined,
  artist: string,
  title: string
): string {
  const groundedYoutubeUrls = sources
    .map((s) => s.url)
    .filter((u) => isYoutubeUrl(u));

  // If the candidate URL matches any grounded YouTube URL or the user-supplied YouTube URL
  if (candidateUrl && isYoutubeUrl(candidateUrl)) {
    const normalizedCandidate = candidateUrl.trim();
    const matchesGrounding = groundedYoutubeUrls.some(
      (g) => g === normalizedCandidate || g.includes(normalizedCandidate) || normalizedCandidate.includes(g)
    );
    const matchesUser =
      Boolean(userSuppliedYoutubeUrl) &&
      (normalizedCandidate === userSuppliedYoutubeUrl?.trim() ||
        normalizedCandidate.includes(userSuppliedYoutubeUrl?.trim() ?? ""));

    if (matchesGrounding || matchesUser) {
      return normalizedCandidate;
    }
  }

  // Otherwise pick the first grounded YouTube watch/shorts/youtu.be URL if one exists
  const exactGroundedWatch = groundedYoutubeUrls.find(
    (u) => /youtube\.com\/(watch|shorts)|youtu\.be\//i.test(u)
  );
  if (exactGroundedWatch) {
    return exactGroundedWatch;
  }

  // If user supplied a YouTube link and the song was found in that video, keep user link if no other video found?
  // Better: fallback to search URL for Artist + Title if title & artist exist, so it directly opens results for the song.
  return buildYoutubeSearchUrl(artist, title);
}

type InteractionCreatePayload = Parameters<typeof ai.interactions.create>[0];

const tierCooldownUntil = new Map<string, number>();

function isTransientOrQuotaError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  const msg = String((err as Error)?.message || "");
  return (
    status === 429 ||
    status === 503 ||
    status === 502 ||
    status === 504 ||
    status === 500 ||
    /RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|quota|rate.?limit|timeout/i.test(msg)
  );
}

async function executeInteractionWithFallback(
  buildParams: (opts: { model: string; useSearch: boolean; useThinkingLow: boolean }) => InteractionCreatePayload,
  timeoutMs = 120_000
) {
  const allTiers: Array<{ key: string; model: string; useSearch: boolean; useThinkingLow: boolean }> = [
    { key: "h-search", model: "gemini-4-hydrogen", useSearch: true, useThinkingLow: true },
    { key: "l-search", model: "gemini-3.5-flash-lite", useSearch: true, useThinkingLow: false },
    { key: "h-plain", model: "gemini-4-hydrogen", useSearch: false, useThinkingLow: true },
    { key: "l-plain", model: "gemini-3.5-flash-lite", useSearch: false, useThinkingLow: false },
  ];

  const now = Date.now();
  const activeTiers = allTiers.filter(
    (t, idx) => idx === allTiers.length - 1 || (tierCooldownUntil.get(t.key) ?? 0) <= now
  );

  let lastError: unknown;
  for (let i = 0; i < activeTiers.length; i++) {
    const tier = activeTiers[i];
    const params = buildParams(tier);
    const isLast = i === activeTiers.length - 1;
    const perTierTimeout = isLast ? timeoutMs : Math.min(timeoutMs, 15_000);
    try {
      const res = await ai.interactions.create(
        { ...params, stream: false },
        { maxRetries: isLast ? 1 : 0, timeout: perTierTimeout }
      );
      return res;
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (isTransientOrQuotaError(err)) {
        if (!isLast) {
          tierCooldownUntil.set(tier.key, Date.now() + 60_000);
        }
        continue;
      }
      if (status === 400 && !isLast) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function buildRefineAppendix(refineRaw: unknown): string {
  if (!refineRaw || typeof refineRaw !== "object") return "";
  const r = refineRaw as Record<string, string | undefined>;
  const parts: string[] = [];
  if (r.startTime?.trim()) parts.push(`Focus around timestamp: ${r.startTime.trim()} seconds.`);
  if (r.lyricsHint?.trim()) parts.push(`Additional remembered lyrics hint: "${r.lyricsHint.trim()}".`);
  if (r.genre?.trim()) parts.push(`Expected genre: ${r.genre.trim()}.`);
  if (r.songLanguage?.trim()) parts.push(`Expected song language: ${r.songLanguage.trim()}.`);
  return parts.length > 0 ? `\nAdditional user hints:\n${parts.join("\n")}` : "";
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Telegram channel subscription status & verification (@humoyun1blog)
  const TELEGRAM_CHANNEL = "@humoyun1blog";
  const TELEGRAM_CHANNEL_URL = "https://t.me/humoyun1blog";
  const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

  function deriveTokenSecret(botToken: string): Buffer {
    return crypto.createHmac("sha256", "qoshiq-izlovchi-tg-token").update(botToken).digest();
  }

  function signTelegramToken(userId: string, botToken: string): string {
    const exp = Date.now() + TOKEN_TTL_MS;
    const payload = `${userId}.${exp}`;
    const sig = crypto
      .createHmac("sha256", deriveTokenSecret(botToken))
      .update(payload)
      .digest("hex");
    return `${payload}.${sig}`;
  }

  function verifyTelegramToken(token: string, botToken: string): string | null {
    const parts = token.trim().split(".");
    if (parts.length !== 3) return null;
    const [userId, expStr, sig] = parts;
    if (!/^\d{4,20}$/.test(userId)) return null;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return null;

    const payload = `${userId}.${expStr}`;
    const expectedSig = crypto
      .createHmac("sha256", deriveTokenSecret(botToken))
      .update(payload)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
    return userId;
  }

  function verifyTelegramWebAppInitData(initData: string, botToken: string): string | null {
    if (!initData || typeof initData !== "string") return null;
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return null;
    params.delete("hash");
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");

    const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
    const expectedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
    const hashBuf = Buffer.from(hash, "utf8");
    const expectedBuf = Buffer.from(expectedHash, "utf8");
    if (hashBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(hashBuf, expectedBuf)) {
      return null;
    }

    const userRaw = params.get("user");
    if (!userRaw) return null;
    try {
      const user = JSON.parse(userRaw) as { id?: number | string };
      const idStr = String(user?.id ?? "");
      return /^\d{4,20}$/.test(idStr) ? idStr : null;
    } catch {
      return null;
    }
  }

  async function checkTelegramChannelMember(
    botToken: string,
    userId: string
  ): Promise<{ subscribed: boolean; code?: string }> {
    const apiUrl = `https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${encodeURIComponent(
      TELEGRAM_CHANNEL
    )}&user_id=${encodeURIComponent(userId)}`;
    const tgRes = await fetch(apiUrl);
    const tgJson = (await tgRes.json()) as {
      ok?: boolean;
      description?: string;
      result?: { status?: string; is_member?: boolean };
    };

    if (!tgJson?.ok) {
      const desc = String(tgJson?.description || "");
      const isBotAdminIssue =
        /member list is inaccessible|chat not found|bot is not a member|not enough rights|administrator/i.test(
          desc
        );
      return {
        subscribed: false,
        code: isBotAdminIssue ? "BOT_ADMIN_REQUIRED" : "NOT_SUBSCRIBED",
      };
    }

    const status = tgJson?.result?.status || "";
    const isSubscribed =
      ["member", "administrator", "creator"].includes(status) ||
      (status === "restricted" && tgJson?.result?.is_member === true);

    return {
      subscribed: isSubscribed,
      code: isSubscribed ? undefined : "NOT_SUBSCRIBED",
    };
  }

  app.get("/api/telegram-status", async (req, res) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      res.json({
        channel: TELEGRAM_CHANNEL,
        channelUrl: TELEGRAM_CHANNEL_URL,
        botVerificationEnabled: false,
        subscribed: false,
      });
      return;
    }

    let subscribed = false;
    const rawToken = String(req.headers["x-telegram-token"] || "");
    const userId = rawToken ? verifyTelegramToken(rawToken, botToken) : null;
    if (userId) {
      try {
        const check = await checkTelegramChannelMember(botToken, userId);
        subscribed = check.subscribed;
      } catch {
        subscribed = false;
      }
    }

    res.json({
      channel: TELEGRAM_CHANNEL,
      channelUrl: TELEGRAM_CHANNEL_URL,
      botVerificationEnabled: true,
      subscribed,
    });
  });

  app.post("/api/verify-telegram", async (req, res) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      res.status(503).json({
        subscribed: false,
        verifiedByBot: false,
        code: "BOT_NOT_CONFIGURED",
      });
      return;
    }

    const initData = typeof req.body?.initData === "string" ? req.body.initData : "";
    const verifiedInitUserId = initData ? verifyTelegramWebAppInitData(initData, botToken) : null;
    const telegramUserId = verifiedInitUserId || String(req.body?.telegramUserId || "").trim();

    if (!/^\d{4,20}$/.test(telegramUserId)) {
      res.status(400).json({ subscribed: false, verifiedByBot: true, code: "INVALID_USER_ID" });
      return;
    }

    try {
      const check = await checkTelegramChannelMember(botToken, telegramUserId);
      if (!check.subscribed) {
        res.json({
          subscribed: false,
          verifiedByBot: true,
          code: check.code || "NOT_SUBSCRIBED",
        });
        return;
      }

      const verificationToken = signTelegramToken(telegramUserId, botToken);
      res.json({
        subscribed: true,
        verifiedByBot: true,
        verificationToken,
      });
    } catch {
      res.status(502).json({ subscribed: false, verifiedByBot: true, code: "TELEGRAM_API_ERROR" });
    }
  });

  // Song Identification Endpoint
  app.post(
    "/api/identify",
    async (req, res, next) => {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        res.status(403).json({
          code: "TELEGRAM_BOT_NOT_CONFIGURED",
          error: "Telegram channel verification is not configured on the server.",
        });
        return;
      }

      const rawToken = String(req.headers["x-telegram-token"] || "");
      const userId = rawToken ? verifyTelegramToken(rawToken, botToken) : null;
      if (!userId) {
        res.status(403).json({
          code: "TELEGRAM_NOT_SUBSCRIBED",
          error: `Subscription to ${TELEGRAM_CHANNEL} is required before identifying songs.`,
        });
        return;
      }

      try {
        const check = await checkTelegramChannelMember(botToken, userId);
        if (!check.subscribed) {
          res.status(403).json({
            code: check.code === "BOT_ADMIN_REQUIRED" ? "TELEGRAM_BOT_ADMIN_REQUIRED" : "TELEGRAM_NOT_SUBSCRIBED",
            error: `Subscription to ${TELEGRAM_CHANNEL} is required before identifying songs.`,
          });
          return;
        }
      } catch {
        res.status(502).json({
          code: "TELEGRAM_API_ERROR",
          error: "Failed to verify Telegram channel subscription.",
        });
        return;
      }

      next();
    },
    (req, res, next) => {
      const contentType = req.headers["content-type"] || "";
      if (contentType.includes("multipart/form-data")) {
        upload.single("file")(req, res, (err) => {
          if (err) {
            res.status(400).json({ code: "UPLOAD_ERROR", error: err.message });
            return;
          }
          next();
        });
      } else {
        next();
      }
    },
    async (req, res) => {
      let tempFilePath: string | null = req.file?.path ?? null;
      let geminiUploadedFileName: string | null = null;
      try {
        if (!process.env.GEMINI_API_KEY) {
          res.status(500).json({ code: "API_KEY_ERROR", error: "GEMINI_API_KEY is not configured." });
          return;
        }

        const langRaw = String(req.body?.lang || "uz").toLowerCase();
        const lang: UILang = langRaw === "ru" || langRaw === "en" ? langRaw : "uz";
        const method = String(req.body?.method || "").toLowerCase();
        const startTime = req.body?.startTime ? String(req.body.startTime).trim() : "";

        let refineObj: Record<string, string> | undefined;
        if (req.body?.refine) {
          if (typeof req.body.refine === "string") {
            try {
              refineObj = JSON.parse(req.body.refine);
            } catch {
              refineObj = undefined;
            }
          } else if (typeof req.body.refine === "object") {
            refineObj = req.body.refine;
          }
        }
        const refineAppendix = buildRefineAppendix(refineObj);
        const systemInstruction = buildSystemInstruction(lang);

        let interaction;
        let userSuppliedYoutubeUrl: string | undefined;

        if (method === "youtube") {
          const youtubeUrl = String(req.body?.youtubeUrl || "").trim();
          if (SOCIAL_REGEX.test(youtubeUrl)) {
            res.status(400).json({
              code: "SOCIAL_PLATFORM_UNSUPPORTED",
              error: "Instagram, Facebook, and TikTok links cannot be processed directly.",
            });
            return;
          }
          if (!YOUTUBE_REGEX.test(youtubeUrl)) {
            res.status(400).json({
              code: "INVALID_YOUTUBE_URL",
              error: "Invalid YouTube URL.",
            });
            return;
          }
          userSuppliedYoutubeUrl = youtubeUrl;
          const timeFocus = startTime
            ? `Focus specifically on the background music or featured song playing around ${startTime} seconds.`
            : "Identify the background music or featured song in this YouTube video.";

          const promptText = `${timeFocus}\nYouTube URL: ${youtubeUrl}\nVerify the song title, artist, album, year, and an official YouTube video URL via Google Search.${refineAppendix}`;

          try {
            interaction = await executeInteractionWithFallback(({ model, useSearch, useThinkingLow }) => ({
              model,
              input: [
                {
                  type: "video",
                  uri: youtubeUrl,
                },
                {
                  type: "text",
                  text: promptText,
                },
              ],
              system_instruction: systemInstruction,
              ...(useThinkingLow ? { generation_config: { thinking_level: "low" as const } } : {}),
              ...(useSearch ? { tools: [{ type: "google_search" as const }] } : {}),
              response_format: {
                type: "text",
                mime_type: "application/json",
                schema: SONG_RESPONSE_SCHEMA,
              },
              store: false,
            }));
          } catch (videoErr: unknown) {
            const msg = String((videoErr as Error)?.message || "");
            if (/400|INVALID_ARGUMENT|uri|video/i.test(msg)) {
              interaction = await executeInteractionWithFallback(({ model, useSearch, useThinkingLow }) => ({
                model,
                input: promptText,
                system_instruction: systemInstruction,
                ...(useThinkingLow ? { generation_config: { thinking_level: "low" as const } } : {}),
                ...(useSearch
                  ? { tools: [{ type: "url_context" as const }, { type: "google_search" as const }] }
                  : {}),
                response_format: {
                  type: "text",
                  mime_type: "application/json",
                  schema: SONG_RESPONSE_SCHEMA,
                },
                store: false,
              }));
            } else {
              throw videoErr;
            }
          }
        } else if (method === "file" || method === "mic") {
          const file = req.file;
          if (!file || file.size === 0) {
            res.status(400).json({ code: "NO_FILE", error: "No audio or video file uploaded." });
            return;
          }
          const mediaInfo = resolveMimeType(file.originalname, file.mimetype);
          if (!mediaInfo) {
            res.status(400).json({
              code: "UNSUPPORTED_FILE_TYPE",
              error: "Unsupported file format. Allowed: MP3, WAV, M4A, MP4, MOV, WEBM.",
            });
            return;
          }

          const fileBuffer = await fs.promises.readFile(file.path);
          const promptText =
            method === "mic"
              ? `Listen carefully to this microphone recording and identify the song (title, artist, album, year). Verify using Google Search.${refineAppendix}`
              : `Analyze this uploaded ${mediaInfo.contentType} file and identify the featured or background song (title, artist, album, year). Verify using Google Search.${refineAppendix}`;

          let mediaContent:
            | { type: "audio" | "video"; mime_type: string; data: string }
            | { type: "audio" | "video"; mime_type: string; uri: string };

          if (file.size <= INLINE_THRESHOLD_BYTES) {
            mediaContent = {
              type: mediaInfo.contentType,
              mime_type: mediaInfo.mimeType,
              data: fileBuffer.toString("base64"),
            };
          } else {
            // Upload larger media files via Gemini Files API
            const uploaded = await ai.files.upload({
              file: new Blob([new Uint8Array(fileBuffer)], { type: mediaInfo.mimeType }),
              config: { mimeType: mediaInfo.mimeType },
            });
            if (!uploaded.uri || !uploaded.name) {
              throw new Error("Large media upload failed: missing URI.");
            }
            geminiUploadedFileName = uploaded.name;

            // Wait for processing if video is still PROCESSING
            let fileState = uploaded.state;
            let checks = 0;
            while (fileState === "PROCESSING" && checks < 30) {
              await new Promise((r) => setTimeout(r, 2000));
              const current = await ai.files.get({ name: uploaded.name });
              fileState = current.state;
              checks += 1;
            }
            if (fileState === "FAILED") {
              throw new Error("Uploaded media processing failed.");
            }

            mediaContent = {
              type: mediaInfo.contentType,
              mime_type: mediaInfo.mimeType,
              uri: uploaded.uri,
            };
          }

          interaction = await executeInteractionWithFallback(
            ({ model, useSearch, useThinkingLow }) => ({
              model,
              input: [
                mediaContent,
                {
                  type: "text",
                  text: promptText,
                },
              ],
              system_instruction: systemInstruction,
              ...(useThinkingLow ? { generation_config: { thinking_level: "low" as const } } : {}),
              ...(useSearch ? { tools: [{ type: "google_search" as const }] } : {}),
              response_format: {
                type: "text",
                mime_type: "application/json",
                schema: SONG_RESPONSE_SCHEMA,
              },
              store: false,
            }),
            300_000
          );
        } else if (method === "text") {
          const textQuery = String(req.body?.textQuery || "").trim();
          if (!textQuery || textQuery.length < 2) {
            res.status(400).json({ code: "EMPTY_TEXT", error: "Please provide lyrics or a song description." });
            return;
          }

          const promptText = `Identify the song matching these lyrics or description. Use Google Search to verify the exact title, artist, album, release year, and official YouTube link.\nQuery: "${textQuery}"${refineAppendix}`;

          interaction = await executeInteractionWithFallback(({ model, useSearch, useThinkingLow }) => ({
            model,
            input: promptText,
            system_instruction: systemInstruction,
            ...(useThinkingLow ? { generation_config: { thinking_level: "low" as const } } : {}),
            ...(useSearch ? { tools: [{ type: "google_search" as const }] } : {}),
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: SONG_RESPONSE_SCHEMA,
            },
            store: false,
          }));
        } else {
          res.status(400).json({ code: "INVALID_METHOD", error: "Unsupported identification method." });
          return;
        }

        // Gather all model_output text in case output spans steps
        let rawOutput = interaction.output_text ?? "";
        if (!rawOutput && Array.isArray(interaction.steps)) {
          for (const step of interaction.steps) {
            if (step.type === "model_output" && Array.isArray(step.content)) {
              for (const c of step.content) {
                if (c.type === "text" && c.text) {
                  rawOutput += c.text;
                }
              }
            }
          }
        }

        const parsed = safeParseJson(rawOutput);
        if (!parsed) {
          res.status(502).json({
            code: "PARSE_ERROR",
            error: "Failed to parse structured JSON from AI response.",
          });
          return;
        }

        const sources = extractGroundingUrls(interaction);
        const found = Boolean(parsed.found);
        const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
        const artist = typeof parsed.artist === "string" ? parsed.artist.trim() : "";
        const album = typeof parsed.album === "string" ? parsed.album.trim() : "";
        const year = typeof parsed.year === "string" ? parsed.year.trim() : "";
        const confidence = normalizeConfidence(parsed.confidence);
        const reasoning = typeof parsed.reasoning === "string" ? parsed.reasoning.trim() : "";
        const themeSummary = typeof parsed.themeSummary === "string" ? parsed.themeSummary.trim() : "";

        const alternatives = Array.isArray(parsed.alternatives)
          ? parsed.alternatives
              .slice(0, 3)
              .map((item) => {
                const obj = item as Record<string, unknown>;
                return {
                  title: typeof obj?.title === "string" ? obj.title.trim() : "",
                  artist: typeof obj?.artist === "string" ? obj.artist.trim() : "",
                  confidence: normalizeConfidence(obj?.confidence),
                };
              })
              .filter((a) => a.title || a.artist)
          : [];

        const similarSongs = Array.isArray(parsed.similarSongs)
          ? parsed.similarSongs
              .slice(0, 4)
              .map((item) => {
                const obj = item as Record<string, unknown>;
                return {
                  title: typeof obj?.title === "string" ? obj.title.trim() : "",
                  artist: typeof obj?.artist === "string" ? obj.artist.trim() : "",
                };
              })
              .filter((s) => s.title && s.artist)
          : [];

        const rawYoutube = typeof parsed.youtubeUrl === "string" ? parsed.youtubeUrl.trim() : "";
        const resolvedYoutubeUrl = resolveGroundedYoutubeUrl(
          rawYoutube,
          sources,
          userSuppliedYoutubeUrl,
          artist || alternatives[0]?.artist || "",
          title || alternatives[0]?.title || ""
        );

        const payload: IdentifiedSongPayload = {
          found,
          title,
          artist,
          album,
          year,
          confidence,
          youtubeUrl: resolvedYoutubeUrl,
          reasoning,
          alternatives,
          similarSongs,
          themeSummary,
          groundingSources: sources,
        };

        res.json(payload);
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        const message = (err as Error)?.message || "Unexpected error";
        if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
          res.status(403).json({ code: "API_KEY_ERROR", error: message });
          return;
        }
        if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
          res.status(429).json({ code: "QUOTA_ERROR", error: message });
          return;
        }
        console.error("Identify error:", err);
        res.status(500).json({ code: "SERVER_ERROR", error: message });
      } finally {
        if (tempFilePath) {
          fs.promises.unlink(tempFilePath).catch(() => {});
          tempFilePath = null;
        }
        if (geminiUploadedFileName) {
          ai.files.delete({ name: geminiUploadedFileName }).catch(() => {});
          geminiUploadedFileName = null;
        }
      }
    }
  );

  const server = createServer(app);

  // WebSocket server for Live Speech-to-Speech Translation (gemini-4-live-translate)
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const urlPath = request.url ? request.url.split("?")[0] : "";
    if (urlPath === "/api/live-translate") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", async (clientWs: WebSocket, req) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    try {
      const url = new URL(req.url || "/api/live-translate", "http://localhost");
      const targetLanguageCode = url.searchParams.get("targetLang") || "uz";
      const voiceName = url.searchParams.get("voice") || "";

      if (!process.env.GEMINI_API_KEY) {
        clientWs.send(JSON.stringify({ type: "error", message: "API key not configured." }));
        clientWs.close();
        return;
      }

      const config: {
        responseModalities: Modality[];
        inputAudioTranscription: Record<string, never>;
        outputAudioTranscription: Record<string, never>;
        translationConfig: {
          targetLanguageCode: string;
          echoTargetLanguage: boolean;
        };
        speechConfig?: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: string };
          };
        };
      } = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
      };

      // Optional preset voice; omit to mirror each speaker's voice
      if (voiceName && voiceName !== "mirror") {
        config.speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        };
      }

      session = await liveAi.live.connect({
        model: "gemini-4-live-translate",
        config,
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: "ready" }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: "inputTranscript",
                  text: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: "outputTranscript",
                  text: content.outputTranscription.text,
                })
              );
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: "interrupted" }));
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: "audio",
                    data: part.inlineData.data,
                  })
                );
              }
            }
          },
          onerror: (err: unknown) => {
            console.error("Live translate session error:", err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: "error",
                  message: (err as Error)?.message || "Live translation stream error",
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: "closed" }));
              clientWs.close();
            }
          },
        },
      });
    } catch (err) {
      console.error("Live translate connect failed:", err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: "error",
            message: (err as Error)?.message || "Failed to start live translation",
          })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on("message", (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        }
      } catch {
        // Ignore malformed frames
      }
    });

    clientWs.on("close", () => {
      try {
        session?.close();
      } catch {
        // Ignore close error
      }
    });
  });

  // Mount Vite dev middleware in development, or serve dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`QO'SHIQ IZLOVCHI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
