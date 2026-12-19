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

// Vietnamese Text-to-Speech (Web Speech API)
export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakVietnamese(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const clean = (text || '').replace(/[*#•▪]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'vi-VN';
    utterance.rate = options?.rate ?? 1.0;
    utterance.pitch = options?.pitch ?? 1.08;

    const voices = window.speechSynthesis.getVoices();
    const viVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('vi') && /female|linh|an|hoai|google/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}
