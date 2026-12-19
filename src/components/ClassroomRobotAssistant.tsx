import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Square,
  Sparkles,
  Hand,
  Users,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from 'lucide-react';
import { playApplause, playBellStart, speakVietnamese, stopSpeaking } from '../utils/classroomAudio';

export type RobotMood = 'happy' | 'speaking' | 'celebrating' | 'thinking' | 'encouraging';

interface ClassroomRobotAssistantProps {
  lessonTitle: string;
  subjectName: string;
  grade: number;
  currentSlideTitle: string;
  currentSlideScript: string;
  moodOverride?: RobotMood;
  externalMessage?: string | null;
  onTriggerStudentPicker?: () => void;
  onTriggerApplause?: () => void;
  compact?: boolean;
}

export const ClassroomRobotAssistant: React.FC<ClassroomRobotAssistantProps> = ({
  lessonTitle,
  subjectName,
  grade,
  currentSlideTitle,
  currentSlideScript,
  moodOverride,
  externalMessage,
  onTriggerStudentPicker,
  onTriggerApplause,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(!compact);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [customBubble, setCustomBubble] = useState<string>('');
  const [localMood, setLocalMood] = useState<RobotMood>('happy');
  const [isBlinking, setIsBlinking] = useState(false);

  // Subtle natural eye blink every ~4 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 160);
    }, 3900);
    return () => window.clearInterval(id);
  }, []);

  // Sync external announcements (e.g., quiz answer or random student called)
  useEffect(() => {
    if (externalMessage) {
      setCustomBubble(externalMessage);
      if (voiceEnabled) {
        speakVietnamese(externalMessage, {
          rate: speechRate,
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
        });
      }
    }
  }, [externalMessage]);

  // Reset bubble when slide changes
  useEffect(() => {
    setCustomBubble('');
    stopSpeaking();
    setIsSpeaking(false);
  }, [currentSlideTitle, currentSlideScript]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const activeMood: RobotMood = isSpeaking
    ? 'speaking'
    : moodOverride || localMood;

  const bubbleText = customBubble || currentSlideScript || `Xin chào lớp ${grade}! Hôm nay chúng mình cùng học bài "${lessonTitle}".`;

  const speakNow = (text: string, mood: RobotMood = 'speaking') => {
    setCustomBubble(text);
    setLocalMood(mood);
    if (!voiceEnabled) return;
    speakVietnamese(text, {
      rate: speechRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        setLocalMood('happy');
      },
    });
  };

  const handleIntroLesson = () => {
    playBellStart();
    speakNow(
      `Xin chào quý thầy cô và các bạn học sinh lớp ${grade} thân mến! Mình là Rô-bốt MiMi. Chào mừng các bạn đến với tiết học môn ${subjectName}, bài học hôm nay là: ${lessonTitle}. Chúng mình cùng học thật vui và giơ tay thật nhiều nhé!`,
      'happy'
    );
  };

  const handlePraiseClass = () => {
    playApplause();
    onTriggerApplause?.();
    const praises = [
      'Hoan hô! Câu trả lời vô cùng xuất sắc! Rô-bốt MiMi tặng bạn một tràng pháo tay thật giòn và một ngôi sao vàng nhé!',
      'Tuyệt vời quá! Các bạn lớp mình hôm nay vừa thông minh vừa tự tin. Cả lớp vỗ tay khen bạn nào!',
      'Quá giỏi luôn! Thầy cô và MiMi rất tự hào về tinh thần học tập sôi nổi của các bạn!',
    ];
    const picked = praises[Math.floor(Math.random() * praises.length)];
    speakNow(picked, 'celebrating');
  };

  const handleEncourage = () => {
    speakNow(
      'Cố lên các bạn nhỏ ơi! Không sao cả, suy nghĩ thêm một chút nữa hoặc nhờ đồng đội trong tổ trợ giúp nhé. MiMi tin các bạn chắc chắn làm được!',
      'encouraging'
    );
  };

  const handleStopVoice = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  // Expressive Vector Robot Character (Rô-bốt MiMi)
  const RobotAvatarSvg = ({ size = 72 }: { size?: number }) => {
    const faceGlow =
      activeMood === 'celebrating'
        ? '#f59e0b'
        : activeMood === 'encouraging'
        ? '#0ea5e9'
        : activeMood === 'speaking'
        ? '#10b981'
        : '#14b8a6';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 transition-transform duration-300 ${
          activeMood === 'celebrating' ? 'scale-105 -rotate-3' : activeMood === 'speaking' ? 'scale-[1.03]' : ''
        }`}
        aria-label="Trợ lý Rô-bốt MiMi"
      >
        {/* Antenna */}
        <line x1="48" y1="10" x2="48" y2="22" stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="48" cy="9" r="5" fill={faceGlow} />
        <circle cx="48" cy="9" r="2.2" fill="#ffffff" />

        {/* Ears / Headphones */}
        <rect x="12" y="34" width="9" height="22" rx="4.5" fill="#0d9488" />
        <rect x="75" y="34" width="9" height="22" rx="4.5" fill="#0d9488" />

        {/* Head shell */}
        <rect x="20" y="21" width="56" height="44" rx="16" fill="#f8fafc" stroke="#0f766e" strokeWidth="3" />

        {/* Visor screen */}
        <rect x="27" y="28" width="42" height="28" rx="10" fill="#0f172a" />

        {/* Eyes */}
        {activeMood === 'celebrating' ? (
          <>
            <path d="M34 40 Q38 34 42 40" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M54 40 Q58 34 62 40" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </>
        ) : isBlinking ? (
          <>
            <line x1="34" y1="39" x2="42" y2="39" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <line x1="54" y1="39" x2="62" y2="39" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="38" cy="39" r="4.3" fill="#38bdf8" />
            <circle cx="39.5" cy="37.5" r="1.5" fill="#ffffff" />
            <circle cx="58" cy="39" r="4.3" fill="#38bdf8" />
            <circle cx="59.5" cy="37.5" r="1.5" fill="#ffffff" />
          </>
        )}

        {/* Cheeks */}
        <circle cx="32" cy="45.5" r="2.2" fill="#fb7185" opacity="0.65" />
        <circle cx="64" cy="45.5" r="2.2" fill="#fb7185" opacity="0.65" />

        {/* Mouth */}
        {activeMood === 'speaking' ? (
          <ellipse cx="48" cy="48" rx="6" ry="4" fill="#34d399" />
        ) : activeMood === 'thinking' ? (
          <line x1="43" y1="48" x2="53" y2="48" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
        ) : (
          <path d="M41 46.5 Q48 53 55 46.5" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        )}

        {/* Neck & Torso */}
        <rect x="42" y="65" width="12" height="5" rx="2" fill="#0f766e" />
        <rect x="27" y="69" width="42" height="20" rx="10" fill="#0d9488" />
        <rect x="38" y="74" width="20" height="9" rx="4.5" fill="#ccfbf1" />
        <circle cx="48" cy="78.5" r="2.6" fill={faceGlow} />

        {/* Waving Left/Right Arms */}
        <path
          d={activeMood === 'celebrating' ? 'M26 75 Q14 66 15 55' : 'M26 75 Q17 78 16 85'}
          stroke="#0f766e"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={activeMood === 'speaking' || activeMood === 'celebrating' ? 'M70 75 Q82 65 81 54' : 'M70 75 Q79 78 80 85'}
          stroke="#0f766e"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    );
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/95 border border-emerald-300 shadow-lg hover:bg-emerald-50 transition cursor-pointer"
        title="Mở Trợ lý Rô-bốt MiMi"
      >
        <RobotAvatarSvg size={42} />
        <div className="text-left pr-1">
          <p className="text-xs font-extrabold text-emerald-950 leading-tight">Rô-bốt MiMi</p>
          <p className="text-[11px] text-emerald-700 font-semibold leading-tight">Mở trợ lý lên lớp</p>
        </div>
        <ChevronUp className="w-4 h-4 text-emerald-700" />
      </button>
    );
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-sm border border-emerald-200 shadow-xl overflow-hidden text-slate-800">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="text-xs font-extrabold truncate">
            Trợ Lý Rô-bốt MiMi · Đồng Hành Lên Lớp
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (!next) handleStopVoice();
            }}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer"
            title={voiceEnabled ? 'Tắt giọng đọc tiếng Việt' : 'Bật giọng đọc tiếng Việt'}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setSpeechRate((r) => (r === 1 ? 1.15 : r === 1.15 ? 0.9 : 1))}
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold tabular-nums cursor-pointer"
            title="Chỉnh tốc độ đọc của Rô-bốt"
          >
            {speechRate}x
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition cursor-pointer"
            title="Thu gọn Rô-bốt"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Robot + Speech Bubble */}
      <div className="p-3.5 flex items-start gap-3">
        <div className="flex flex-col items-center gap-1">
          <RobotAvatarSvg size={72} />
          <span className="text-[10px] font-bold text-emerald-700">
            {isSpeaking ? 'Đang nói...' : activeMood === 'celebrating' ? 'Chúc mừng!' : 'Sẵn sàng'}
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs sm:text-sm text-slate-800 leading-relaxed max-h-28 overflow-y-auto">
            {bubbleText}
          </div>

          {/* 1-Click Classroom Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {isSpeaking ? (
              <button
                type="button"
                onClick={handleStopVoice}
                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3" /> Dừng đọc
              </button>
            ) : (
              <button
                type="button"
                onClick={() => speakNow(currentSlideScript || bubbleText, 'speaking')}
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3" /> Đọc slide
              </button>
            )}

            <button
              type="button"
              onClick={handleIntroLesson}
              className="px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Hand className="w-3 h-3 text-teal-600" /> Chào lớp
            </button>

            <button
              type="button"
              onClick={handlePraiseClass}
              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-amber-600" /> Khen thưởng
            </button>

            <button
              type="button"
              onClick={handleEncourage}
              className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded-lg text-xs font-bold cursor-pointer"
            >
              Cổ vũ
            </button>

            {onTriggerStudentPicker && (
              <button
                type="button"
                onClick={onTriggerStudentPicker}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Users className="w-3 h-3" /> Gọi tên HS
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
