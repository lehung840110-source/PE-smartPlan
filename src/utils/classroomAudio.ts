// Web Audio API Sound Effects & Vietnamese Web Speech TTS for Classroom Presentation
// 100% browser-native, zero broken external MP3 links, works offline in classrooms.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.2,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSlideFlip(): void {
  playTone(520, 0.08, 'sine', 0.1, 0);
  playTone(680, 0.09, 'triangle', 0.08, 0.04);
}

export function playCorrect(): void {
  playTone(523.25, 0.14, 'triangle', 0.22, 0);
  playTone(659.25, 0.14, 'triangle', 0.22, 0.09);
  playTone(783.99, 0.22, 'triangle', 0.24, 0.18);
  playTone(1046.5, 0.35, 'sine', 0.22, 0.28);
}

export function playWrong(): void {
  playTone(280, 0.18, 'sawtooth', 0.12, 0);
  playTone(220, 0.28, 'sawtooth', 0.12, 0.14);
}

export function playSpinTick(): void {
  playTone(880, 0.035, 'square', 0.09, 0);
}

export function playTimerBeep(): void {
  playTone(740, 0.1, 'sine', 0.18, 0);
}

export function playBellStart(): void {
  playTone(880, 0.45, 'sine', 0.22, 0);
  playTone(1318.5, 0.55, 'sine', 0.18, 0.12);
}

export function playWinnerFanfare(): void {
  const notes = [
    { f: 523.25, d: 0.12, t: 0 },
    { f: 659.25, d: 0.12, t: 0.1 },
    { f: 783.99, d: 0.12, t: 0.2 },
    { f: 1046.5, d: 0.32, t: 0.3 },
    { f: 783.99, d: 0.12, t: 0.52 },
    { f: 1046.5, d: 0.55, t: 0.64 },
  ];
  notes.forEach((n) => playTone(n.f, n.d, 'triangle', 0.22, n.t));
}

export function playApplause(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Synthesize lively classroom clapping bursts using filtered noise + cheerful chime
  const burstCount = 14;
  for (let i = 0; i < burstCount; i++) {
    const startOffset = i * 0.095 + Math.random() * 0.04;
    const bufferSize = Math.floor(ctx.sampleRate * 0.075);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let j = 0; j < bufferSize; j++) {
      const env = Math.exp(-j / (bufferSize * 0.28));
      data[j] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100 + Math.random() * 700;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.26;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(ctx.currentTime + startOffset);
  }
  playTone(659.25, 0.16, 'triangle', 0.14, 0.05);
  playTone(1046.5, 0.3, 'triangle', 0.14, 0.18);
}

// High-clarity Vietnamese Child Student TTS (Gemini 3.8 TTS via /api/ai/robot-tts + browser fallback)
let activeAudioEl: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let speechGenerationSeq = 0;
const ttsBlobCache = new Map<string, string>();
const MAX_CLIENT_TTS_CACHE = 40;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function stopSpeaking(): void {
  speechGenerationSeq += 1;
  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // ignore
    }
    activeFetchController = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakBrowserFallback(
  clean: string,
  seqId: number,
  options?: {
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'vi-VN';
    // Slightly clearer, brighter child-like cadence for Vietnamese fallback
    utterance.rate = Math.max(0.85, Math.min(1.25, (options?.rate ?? 1.0) * 0.96));
    utterance.pitch = options?.pitch ?? 1.26;
    utterance.volume = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const viVoice =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('vi') &&
          /hoaimy|linh|google|female|an\b|my/i.test(v.name)
      ) || voices.find((v) => v.lang.toLowerCase().startsWith('vi'));

    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => {
      if (seqId === speechGenerationSeq) options?.onStart?.();
    };
    utterance.onend = () => {
      if (seqId === speechGenerationSeq) options?.onEnd?.();
    };
    utterance.onerror = () => {
      if (seqId === speechGenerationSeq) options?.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    if (seqId === speechGenerationSeq) options?.onEnd?.();
    return false;
  }
}

export function speakVietnamese(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    mood?: 'happy' | 'speaking' | 'celebrating' | 'thinking' | 'encouraging';
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === 'undefined') return false;
  const clean = (text || '').replace(/[*#•▪]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  stopSpeaking();
  const seqId = speechGenerationSeq;
  const moodKey = options?.mood || 'happy';
  const cacheKey = `${moodKey}::${clean}`;

  const playBlobUrl = (blobUrl: string) => {
    if (seqId !== speechGenerationSeq) return;
    try {
      const audio = new Audio(blobUrl);
      audio.playbackRate = Math.max(0.85, Math.min(1.3, options?.rate ?? 1.0));
      if ('preservesPitch' in audio) {
        (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
      }
      activeAudioEl = audio;

      audio.onplay = () => {
        if (seqId === speechGenerationSeq) options?.onStart?.();
      };
      audio.onended = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        if (seqId === speechGenerationSeq) options?.onEnd?.();
      };
      audio.onerror = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        if (seqId === speechGenerationSeq) {
          speakBrowserFallback(clean, seqId, options);
        }
      };

      void audio.play().catch(() => {
        if (activeAudioEl === audio) activeAudioEl = null;
        if (seqId === speechGenerationSeq) {
          speakBrowserFallback(clean, seqId, options);
        }
      });
    } catch {
      if (seqId === speechGenerationSeq) {
        speakBrowserFallback(clean, seqId, options);
      }
    }
  };

  // Instant playback from client cache if previously synthesized
  const cachedUrl = ttsBlobCache.get(cacheKey);
  if (cachedUrl) {
    playBlobUrl(cachedUrl);
    return true;
  }

  // Request crystal-clear Vietnamese child student voice from server-side Gemini TTS
  const controller = new AbortController();
  activeFetchController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), 9000);
  options?.onLoading?.();

  void fetch('/api/ai/robot-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: clean, mood: moodKey }),
    signal: controller.signal,
  })
    .then(async (res) => {
      window.clearTimeout(timeoutId);
      if (seqId !== speechGenerationSeq) return;
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const data = await res.json();
      if (!data?.success || !data?.audioBase64) {
        throw new Error('No TTS audio payload');
      }
      const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      if (ttsBlobCache.size >= MAX_CLIENT_TTS_CACHE) {
        const oldestKey = ttsBlobCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = ttsBlobCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          ttsBlobCache.delete(oldestKey);
        }
      }
      ttsBlobCache.set(cacheKey, blobUrl);
      playBlobUrl(blobUrl);
    })
    .catch(() => {
      window.clearTimeout(timeoutId);
      if (seqId !== speechGenerationSeq) return;
      // Seamless offline / no-backend fallback with tuned Vietnamese child pitch
      speakBrowserFallback(clean, seqId, options);
    });

  return true;
}
