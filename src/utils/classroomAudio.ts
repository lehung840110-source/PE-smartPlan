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

// High-clarity Vietnamese Primary Student TTS (Male/Female student voices via Gemini 3.8 TTS + reliable browser playback)
export type StudentVoiceGender = 'female' | 'male';

const GENDER_STORAGE_KEY = 'smartplan_robot_voice_gender';

export function getSavedStudentVoiceGender(): StudentVoiceGender {
  try {
    const saved = localStorage.getItem(GENDER_STORAGE_KEY);
    if (saved === 'male' || saved === 'female') return saved;
  } catch {
    // ignore
  }
  return 'female';
}

export function saveStudentVoiceGender(gender: StudentVoiceGender): void {
  try {
    localStorage.setItem(GENDER_STORAGE_KEY, gender);
  } catch {
    // ignore
  }
}

interface CachedTtsEntry {
  blobUrl: string;
  arrayBuffer: ArrayBuffer;
}

let sharedTtsAudio: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeFetchController: AbortController | null = null;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let pendingFallbackTimer: number | null = null;
let speechGenerationSeq = 0;
const ttsAudioCache = new Map<string, CachedTtsEntry>();
const MAX_CLIENT_TTS_CACHE = 45;

// Pre-warm browser SpeechSynthesis voices so Chrome populates Vietnamese voices immediately
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // ignore
  }
}

// Tiny silent WAV used to unlock HTMLAudioElement synchronously inside user click gestures
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function unlockAudioPlaybackSynchronously(): void {
  // 1. Unlock Web Audio Context synchronously
  getAudioContext();
  // 2. Unlock persistent HTMLAudioElement synchronously inside user gesture
  if (typeof window !== 'undefined') {
    if (!sharedTtsAudio) {
      sharedTtsAudio = new Audio();
      sharedTtsAudio.preload = 'auto';
    }
    try {
      sharedTtsAudio.muted = true;
      sharedTtsAudio.src = SILENT_WAV_DATA_URI;
      const p = sharedTtsAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (sharedTtsAudio && sharedTtsAudio.src === SILENT_WAV_DATA_URI) {
            sharedTtsAudio.pause();
            sharedTtsAudio.muted = false;
          }
        }).catch(() => {
          if (sharedTtsAudio) sharedTtsAudio.muted = false;
        });
      }
    } catch {
      if (sharedTtsAudio) sharedTtsAudio.muted = false;
    }
  }
}

function base64ToCachedEntry(base64: string, mimeType: string): CachedTtsEntry {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return {
    blobUrl: URL.createObjectURL(blob),
    arrayBuffer: bytes.buffer.slice(0),
  };
}

export function stopSpeaking(): void {
  speechGenerationSeq += 1;
  if (pendingFallbackTimer !== null) {
    window.clearTimeout(pendingFallbackTimer);
    pendingFallbackTimer = null;
  }
  if (activeFetchController) {
    try {
      activeFetchController.abort();
    } catch {
      // ignore
    }
    activeFetchController = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
  if (sharedTtsAudio) {
    try {
      sharedTtsAudio.onplay = null;
      sharedTtsAudio.onended = null;
      sharedTtsAudio.onerror = null;
      sharedTtsAudio.pause();
      sharedTtsAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  activeUtteranceRef = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakBrowserFallback(
  clean: string,
  seqId: number,
  gender: StudentVoiceGender,
  options?: {
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onVoiceSource?: (source: 'ai' | 'browser' | 'error') => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onVoiceSource?.('error');
    options?.onEnd?.();
    return false;
  }

  const startUtterance = () => {
    if (seqId !== speechGenerationSeq) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));

      let chosenVoice: SpeechSynthesisVoice | undefined;
      if (gender === 'male') {
        chosenVoice =
          viVoices.find((v) => /namminh|nam|male|minh|an\b/i.test(v.name)) ||
          viVoices.find((v) => /google/i.test(v.name)) ||
          viVoices[0];
      } else {
        chosenVoice =
          viVoices.find((v) => /hoaimy|linh|my|female|google/i.test(v.name)) ||
          viVoices[0];
      }

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'vi-VN';
      utterance.rate = Math.max(0.85, Math.min(1.22, (options?.rate ?? 1.0) * 0.96));
      utterance.pitch = options?.pitch ?? (gender === 'male' ? 1.06 : 1.24);
      utterance.volume = 1.0;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      // Hold global reference to prevent Chrome GC from silently terminating utterance mid-speech
      activeUtteranceRef = utterance;

      utterance.onstart = () => {
        if (seqId === speechGenerationSeq) {
          options?.onVoiceSource?.('browser');
          options?.onStart?.();
        }
      };
      utterance.onend = () => {
        if (activeUtteranceRef === utterance) activeUtteranceRef = null;
        if (seqId === speechGenerationSeq) options?.onEnd?.();
      };
      utterance.onerror = () => {
        if (activeUtteranceRef === utterance) activeUtteranceRef = null;
        if (seqId === speechGenerationSeq) {
          options?.onVoiceSource?.('error');
          options?.onEnd?.();
        }
      };

      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    } catch {
      if (seqId === speechGenerationSeq) {
        options?.onVoiceSource?.('error');
        options?.onEnd?.();
      }
    }
  };

  // Chromium on Windows silently drops speak() if called in the exact same tick as cancel()
  const needsCancelDelay = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  if (needsCancelDelay) {
    window.speechSynthesis.cancel();
    pendingFallbackTimer = window.setTimeout(() => {
      pendingFallbackTimer = null;
      startUtterance();
    }, 70);
  } else {
    startUtterance();
  }
  return true;
}

export function speakVietnamese(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    gender?: StudentVoiceGender;
    mood?: 'happy' | 'speaking' | 'celebrating' | 'thinking' | 'encouraging';
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
    onVoiceSource?: (source: 'ai' | 'browser' | 'error') => void;
  }
): boolean {
  if (typeof window === 'undefined') return false;
  const clean = (text || '').replace(/[*#•▪]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  stopSpeaking();
  unlockAudioPlaybackSynchronously();

  const seqId = speechGenerationSeq;
  const gender: StudentVoiceGender = options?.gender || getSavedStudentVoiceGender();
  const moodKey = options?.mood || 'happy';
  const cacheKey = `${gender}::${moodKey}::${clean}`;
  const playbackRate = Math.max(0.85, Math.min(1.25, options?.rate ?? 1.0));

  const playViaWebAudio = (entry: CachedTtsEntry) => {
    const ctx = getAudioContext();
    if (!ctx || seqId !== speechGenerationSeq) {
      speakBrowserFallback(clean, seqId, gender, options);
      return;
    }
    void ctx
      .resume()
      .then(() => ctx.decodeAudioData(entry.arrayBuffer.slice(0)))
      .then((audioBuffer) => {
        if (seqId !== speechGenerationSeq) return;
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = playbackRate;
        source.connect(ctx.destination);
        activeBufferSource = source;

        source.onended = () => {
          if (activeBufferSource === source) activeBufferSource = null;
          if (seqId === speechGenerationSeq) options?.onEnd?.();
        };

        options?.onVoiceSource?.('ai');
        options?.onStart?.();
        source.start(0);
      })
      .catch(() => {
        if (seqId === speechGenerationSeq) {
          speakBrowserFallback(clean, seqId, gender, options);
        }
      });
  };

  const playCachedEntry = (entry: CachedTtsEntry) => {
    if (seqId !== speechGenerationSeq) return;
    try {
      if (!sharedTtsAudio) {
        sharedTtsAudio = new Audio();
      }
      const audio = sharedTtsAudio;
      audio.muted = false;
      audio.volume = 1.0;
      audio.src = entry.blobUrl;
      audio.playbackRate = playbackRate;
      if ('preservesPitch' in audio) {
        (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
      }

      audio.onplay = () => {
        if (seqId === speechGenerationSeq) {
          options?.onVoiceSource?.('ai');
          options?.onStart?.();
        }
      };
      audio.onended = () => {
        if (seqId === speechGenerationSeq) options?.onEnd?.();
      };
      audio.onerror = () => {
        if (seqId === speechGenerationSeq) {
          playViaWebAudio(entry);
        }
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (seqId === speechGenerationSeq) {
            playViaWebAudio(entry);
          }
        });
      }
    } catch {
      if (seqId === speechGenerationSeq) {
        playViaWebAudio(entry);
      }
    }
  };

  // Instant playback from client cache if previously synthesized
  const cachedEntry = ttsAudioCache.get(cacheKey);
  if (cachedEntry) {
    playCachedEntry(cachedEntry);
    return true;
  }

  // Request crystal-clear real Vietnamese primary student voice (male/female) from server-side Gemini TTS
  const controller = new AbortController();
  activeFetchController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), 14000);
  options?.onLoading?.();

  void fetch('/api/ai/robot-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: clean, mood: moodKey, gender }),
    signal: controller.signal,
  })
    .then(async (res) => {
      window.clearTimeout(timeoutId);
      if (seqId !== speechGenerationSeq) return;
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(`TTS HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data?.success || !data?.audioBase64) {
        throw new Error(data?.error || 'No TTS audio payload');
      }
      const entry = base64ToCachedEntry(data.audioBase64, data.mimeType || 'audio/wav');
      if (ttsAudioCache.size >= MAX_CLIENT_TTS_CACHE) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) {
          const oldEntry = ttsAudioCache.get(oldestKey);
          if (oldEntry) URL.revokeObjectURL(oldEntry.blobUrl);
          ttsAudioCache.delete(oldestKey);
        }
      }
      ttsAudioCache.set(cacheKey, entry);
      playCachedEntry(entry);
    })
    .catch(() => {
      window.clearTimeout(timeoutId);
      if (seqId !== speechGenerationSeq) return;
      // Seamless offline / no-backend fallback with tuned Vietnamese male/female child pitch
      speakBrowserFallback(clean, seqId, gender, options);
    });

  return true;
}
