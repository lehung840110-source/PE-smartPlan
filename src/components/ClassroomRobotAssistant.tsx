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
import {
  StudentVoiceGender,
  getSavedStudentVoiceGender,
  playApplause,
  playBellStart,
  saveStudentVoiceGender,
  speakVietnamese,
  stopSpeaking,
} from '../utils/classroomAudio';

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
  const [isOpen, setIsOpen] = useState(
    () => !compact && (typeof window === 'undefined' || window.innerWidth >= 768)
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceGender, setVoiceGender] = useState<StudentVoiceGender>(() => getSavedStudentVoiceGender());
  const [lastVoiceSource, setLastVoiceSource] = useState<'ai' | 'browser' | 'error' | null>(null);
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
          gender: voiceGender,
          mood: moodOverride || 'happy',
          onLoading: () => setIsLoadingVoice(true),
          onVoiceSource: (src) => setLastVoiceSource(src),
          onStart: () => {
            setIsLoadingVoice(false);
            setIsSpeaking(true);
          },
          onEnd: () => {
            setIsLoadingVoice(false);
            setIsSpeaking(false);
          },
        });
      }
    }
  }, [externalMessage]);

  // Reset bubble when slide changes
  useEffect(() => {
    setCustomBubble('');
    stopSpeaking();
    setIsLoadingVoice(false);
    setIsSpeaking(false);
  }, [currentSlideTitle, currentSlideScript]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const activeMood: RobotMood = isSpeaking
    ? 'speaking'
    : moodOverride || localMood;

  const bubbleText = customBubble || currentSlideScript || `Xin chào lớp ${grade}! Hôm nay chúng mình cùng học bài "${lessonTitle}".`;

  const speakNow = (
    text: string,
    mood: RobotMood = 'speaking',
    genderOverride?: StudentVoiceGender
  ) => {
    const targetGender = genderOverride || voiceGender;
    setCustomBubble(text);
    setLocalMood(mood);
    if (!voiceEnabled) return;
    speakVietnamese(text, {
      rate: speechRate,
      gender: targetGender,
      mood,
      onLoading: () => setIsLoadingVoice(true),
      onVoiceSource: (src) => setLastVoiceSource(src),
      onStart: () => {
        setIsLoadingVoice(false);
        setIsSpeaking(true);
      },
      onEnd: () => {
        setIsLoadingVoice(false);
        setIsSpeaking(false);
        setLocalMood('happy');
      },
    });
  };

  const handleSelectGender = (nextGender: StudentVoiceGender) => {
    setVoiceGender(nextGender);
    saveStudentVoiceGender(nextGender);
    const sample =
      nextGender === 'male'
        ? `Xin chào quý thầy cô và các bạn! Mình là bạn nam MiMi lớp ${grade}, rất vui được đồng hành cùng cả lớp!`
        : `Xin chào quý thầy cô và các bạn! Mình là bạn nữ MiMi lớp ${grade}, rất vui được đồng hành cùng cả lớp!`;
    speakNow(sample, 'happy', nextGender);
  };

  const handleIntroLesson = () => {
    playBellStart();
    speakNow(
      `Em xin kính chào quý thầy cô và chào các bạn học sinh lớp ${grade} thân mến! Mình là MiMi, bạn nhỏ đồng hành cùng lớp mình hôm nay. Chào mừng các bạn đến với tiết học môn ${subjectName}, bài học: ${lessonTitle}. Chúng mình cùng học thật vui và giơ tay phát biểu thật nhiều nhé!`,
      'happy'
    );
  };

  const handlePraiseClass = () => {
    playApplause();
    onTriggerApplause?.();
    const praises = [
      'Hoan hô! Bạn trả lời đúng và hay quá! MiMi tặng bạn một tràng pháo tay thật giòn và một ngôi sao vàng nhé!',
      'Tuyệt vời quá các bạn ơi! Lớp mình hôm nay vừa thông minh vừa tự tin. Cả lớp vỗ tay khen bạn nào!',
      'Giỏi quá đi thôi! Thầy cô và MiMi rất tự hào về tinh thần học tập sôi nổi của các bạn!',
    ];
    const picked = praises[Math.floor(Math.random() * praises.length)];
    speakNow(picked, 'celebrating');
  };

  const handleEncourage = () => {
    speakNow(
      'Cố lên các bạn ơi! Không sao đâu nhé, chúng mình suy nghĩ thêm một chút nữa hoặc nhờ các bạn trong tổ gợi ý nha. MiMi tin bạn chắc chắn làm được!',
      'encouraging'
    );
  };

  const handleStopVoice = () => {
    stopSpeaking();
    setIsLoadingVoice(false);
    setIsSpeaking(false);
  };

  // Expressive Vietnamese Primary Student Robot (Rô-bốt MiMi mặc đồng phục áo trắng & đeo khăn quàng đỏ)
  const RobotAvatarSvg = ({ size = 76 }: { size?: number }) => {
    const antennaGlow =
      activeMood === 'celebrating'
        ? '#f59e0b'
        : activeMood === 'encouraging'
        ? '#0ea5e9'
        : activeMood === 'speaking'
        ? '#10b981'
        : '#ef4444';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 110 116"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 transition-transform duration-300 ${
          activeMood === 'celebrating' ? 'scale-105 -rotate-2' : activeMood === 'speaking' ? 'scale-[1.03]' : ''
        }`}
        aria-label="Trợ lý Rô-bốt MiMi học sinh đeo khăn quàng đỏ"
      >
        {/* Cute antenna with glowing star orb */}
        <line x1="55" y1="8" x2="55" y2="20" stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="55" cy="8" r="5.5" fill={antennaGlow} />
        <circle cx="53.5" cy="6.5" r="2" fill="#ffffff" />

        {/* Friendly side ear-pods */}
        <rect x="13" y="33" width="10" height="22" rx="5" fill="#0d9488" stroke="#0f766e" strokeWidth="1.5" />
        <rect x="87" y="33" width="10" height="22" rx="5" fill="#0d9488" stroke="#0f766e" strokeWidth="1.5" />

        {/* Robot Head Shell (smooth pearl white) */}
        <rect x="22" y="19" width="66" height="47" rx="18" fill="#ffffff" stroke="#0f766e" strokeWidth="3" />
        {/* Cute little student accent: bow hairpin for HS Nữ, sporty stripe for HS Nam */}
        {voiceGender === 'female' ? (
          <g>
            <path d="M74 17 L83 13 L81 22 Z" fill="#f43f5e" stroke="#be123c" strokeWidth="1" strokeLinejoin="round" />
            <path d="M74 17 L68 11 L66 19 Z" fill="#fb7185" stroke="#be123c" strokeWidth="1" strokeLinejoin="round" />
            <circle cx="74" cy="17" r="2.6" fill="#ffe4e6" stroke="#be123c" strokeWidth="1" />
          </g>
        ) : (
          <path d="M36 23.5 H74" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        )}

        {/* Glossy Dark Visor Face */}
        <rect x="30" y="27" width="50" height="31" rx="12" fill="#0f172a" />

        {/* Expressive Eyes */}
        {activeMood === 'celebrating' ? (
          <>
            <path d="M38 41 Q43 34 48 41" stroke="#fbbf24" strokeWidth="3.4" strokeLinecap="round" fill="none" />
            <path d="M62 41 Q67 34 72 41" stroke="#fbbf24" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          </>
        ) : isBlinking ? (
          <>
            <line x1="38" y1="40" x2="48" y2="40" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="62" y1="40" x2="72" y2="40" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="43" cy="40" r="4.8" fill="#38bdf8" />
            <circle cx="44.8" cy="38.2" r="1.7" fill="#ffffff" />
            <circle cx="67" cy="40" r="4.8" fill="#38bdf8" />
            <circle cx="68.8" cy="38.2" r="1.7" fill="#ffffff" />
          </>
        )}

        {/* Rosy Student Cheeks */}
        <ellipse cx="36" cy="47.5" rx="3.2" ry="2.1" fill="#fb7185" opacity="0.75" />
        <ellipse cx="74" cy="47.5" rx="3.2" ry="2.1" fill="#fb7185" opacity="0.75" />

        {/* Mouth */}
        {activeMood === 'speaking' ? (
          <>
            <ellipse cx="55" cy="49.5" rx="6.5" ry="4.5" fill="#34d399" />
            <path d="M51 50 Q55 53 59 50" stroke="#065f46" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          </>
        ) : activeMood === 'thinking' ? (
          <line x1="49" y1="50" x2="61" y2="50" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
        ) : (
          <path d="M47 48 Q55 55.5 63 48" stroke="#34d399" strokeWidth="3" strokeLinecap="round" fill="none" />
        )}

        {/* Neck */}
        <rect x="48" y="66" width="14" height="5" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />

        {/* Waving Arms in White Short-Sleeve Uniform */}
        <g>
          {/* Left arm */}
          <path
            d={activeMood === 'celebrating' ? 'M31 76 Q17 65 18 52' : 'M31 76 Q19 81 18 91'}
            stroke="#94a3b8"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          {/* Left white uniform sleeve */}
          <path
            d={activeMood === 'celebrating' ? 'M32 76 L23 68' : 'M32 76 L23 82'}
            stroke="#ffffff"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={activeMood === 'celebrating' ? 'M32 76 L23 68' : 'M32 76 L23 82'}
            stroke="#cbd5e1"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx={activeMood === 'celebrating' ? 18 : 18} cy={activeMood === 'celebrating' ? 51 : 92} r="4.5" fill="#0d9488" />

          {/* Right arm */}
          <path
            d={activeMood === 'speaking' || activeMood === 'celebrating' ? 'M79 76 Q93 64 92 50' : 'M79 76 Q91 81 92 91'}
            stroke="#94a3b8"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          {/* Right white uniform sleeve */}
          <path
            d={activeMood === 'speaking' || activeMood === 'celebrating' ? 'M78 76 L87 67' : 'M78 76 L87 82'}
            stroke="#ffffff"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={activeMood === 'speaking' || activeMood === 'celebrating' ? 'M78 76 L87 67' : 'M78 76 L87 82'}
            stroke="#cbd5e1"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx={92} cy={activeMood === 'speaking' || activeMood === 'celebrating' ? 49 : 92} r="4.5" fill="#0d9488" />
        </g>

        {/* Vietnamese Primary School Uniform: Crisp White Collared Shirt */}
        <path
          d="M31 75 C31 70 36 69 42 69 H68 C74 69 79 70 79 75 L81 98 C81 102 77 104 72 104 H38 C33 104 29 102 29 98 Z"
          fill="#ffffff"
          stroke="#94a3b8"
          strokeWidth="2.2"
        />

        {/* Navy Blue School Uniform Skirt / Trousers Waistband */}
        <path
          d="M30 96 H80 L79 105 C79 108.5 75.5 111 71 111 H39 C34.5 111 31 108.5 31 105 Z"
          fill="#1e3a8a"
          stroke="#172554"
          strokeWidth="1.8"
        />
        {/* Crisp shirt placket & buttons */}
        <line x1="55" y1="84" x2="55" y2="96" stroke="#e2e8f0" strokeWidth="1.6" />
        <circle cx="55" cy="92" r="1.4" fill="#94a3b8" />

        {/* Golden Student Name Badge on Left Chest */}
        <rect x="64" y="81" width="10" height="6" rx="1.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.1" />
        <line x1="66" y1="84" x2="72" y2="84" stroke="#b45309" strokeWidth="1.1" strokeLinecap="round" />

        {/* White Shirt Collar Flaps */}
        <path d="M40 69 L51 77 L55 73 L46 69 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />
        <path d="M70 69 L59 77 L55 73 L64 69 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.4" />

        {/* ICONIC BRIGHT RED PIONEER NECKERCHIEF (KHĂN QUÀNG ĐỎ) */}
        {/* Scarf wrap around collar */}
        <path
          d="M36 71 Q45 79 55 81 Q65 79 74 71 L71 68.5 Q62 74.5 55 75.5 Q48 74.5 39 68.5 Z"
          fill="#dc2626"
          stroke="#991b1b"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Flowing left scarf tail */}
        <path
          d="M52 81 L44 97 L51 99 L55 84 Z"
          fill="#ef4444"
          stroke="#991b1b"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Flowing right scarf tail */}
        <path
          d="M58 81 L66 98 L59 100 L55 84 Z"
          fill="#dc2626"
          stroke="#991b1b"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Center neckerchief knot */}
        <rect x="50.5" y="76.5" width="9" height="7" rx="2.5" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" />
        {/* Subtle silk highlight on knot */}
        <path d="M52.5 78.5 H57.5" stroke="#fca5a5" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-white/95 border border-rose-200 shadow-lg hover:bg-emerald-50 transition cursor-pointer"
        title="Mở Trợ lý Rô-bốt MiMi đeo khăn quàng đỏ"
      >
        <RobotAvatarSvg size={46} />
        <div className="text-left pr-1">
          <p className="text-xs font-extrabold text-emerald-950 leading-tight">Rô-bốt MiMi</p>
          <p className="text-[11px] text-rose-600 font-bold leading-tight">Bạn nhỏ khăn quàng đỏ</p>
        </div>
        <ChevronUp className="w-4 h-4 text-emerald-700" />
      </button>
    );
  }

  return (
    <div className="w-full max-w-[calc(100vw-1.25rem)] sm:max-w-md rounded-2xl bg-white/95 backdrop-blur-sm border border-emerald-200 shadow-xl overflow-hidden text-slate-800">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="text-xs font-extrabold truncate">
            Rô-bốt MiMi · Bạn Học Sinh Khăn Quàng Đỏ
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
            title={voiceEnabled ? 'Tắt giọng đọc thiếu nhi' : 'Bật giọng đọc thiếu nhi'}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setSpeechRate((r) => (r === 1 ? 1.15 : r === 1.15 ? 0.9 : 1))}
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold tabular-nums cursor-pointer"
            title="Chỉnh tốc độ đọc của MiMi"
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
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <RobotAvatarSvg size={82} />
          <span className="text-[10px] font-extrabold text-emerald-700 text-center leading-tight">
            {isLoadingVoice
              ? 'Đang tạo giọng...'
              : isSpeaking
              ? lastVoiceSource === 'ai'
                ? 'Giọng thật AI'
                : 'Đang nói...'
              : activeMood === 'celebrating'
              ? 'Chúc mừng!'
              : voiceGender === 'male'
              ? 'HS Nam · Khăn đỏ'
              : 'HS Nữ · Khăn đỏ'}
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          {/* Student Gender Voice Selector (Học sinh Nữ / Học sinh Nam) */}
          <div className="flex items-center justify-between gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleSelectGender('female')}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                voiceGender === 'female'
                  ? 'bg-white text-rose-700 shadow-2xs border border-rose-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Chọn giọng thật học sinh nữ Tiểu học"
            >
              Giọng HS Nữ
            </button>
            <button
              type="button"
              onClick={() => handleSelectGender('male')}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                voiceGender === 'male'
                  ? 'bg-white text-sky-700 shadow-2xs border border-sky-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Chọn giọng thật học sinh nam Tiểu học"
            >
              Giọng HS Nam
            </button>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-xs sm:text-sm text-slate-800 leading-relaxed max-h-24 overflow-y-auto">
            {bubbleText}
          </div>

          {/* 1-Click Classroom Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {isSpeaking || isLoadingVoice ? (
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
