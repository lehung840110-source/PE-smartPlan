import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LessonRow, SchoolSettings, SgkImageItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  DEFAULT_THEME_BY_SUBJECT,
  InteractiveSlide,
  SLIDE_KIND_LABELS,
  SLIDE_THEMES,
  SlideKind,
  SlideThemeId,
  buildDefault10SlideDeck,
  extractYouTubeVideoId,
} from '../data/slideThemes';
import {
  playApplause,
  playBellStart,
  playCorrect,
  playSlideFlip,
  playTimerBeep,
  playWrong,
  stopSpeaking,
} from '../utils/classroomAudio';
import { ClassroomRobotAssistant, RobotMood } from './ClassroomRobotAssistant';
import {
  Play,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Wand2,
  Loader2,
  Youtube,
  ExternalLink,
  Volume2,
  VolumeX,
  Users,
  Star,
  Gift,
  CheckCircle2,
  XCircle,
  Timer,
  RotateCcw,
  Images,
  Sparkles,
  Download,
  Palette,
  RefreshCw,
} from 'lucide-react';

interface TabPresentationStudioProps {
  activeSubject: SubjectId;
  grade: number;
  week: number;
  topic: string;
  title: string;
  lessonRows: LessonRow[];
  schoolSettings: SchoolSettings;
  subjectImages: SgkImageItem[];
  onOpenStudentPicker: () => void;
  lastPickedStudent?: string | null;
  canUseAiSlides?: boolean;
  canUseStudentPicker?: boolean;
  showToast: (msg: string) => void;
}

const YOUTUBE_SEARCH_PRESETS: Record<SubjectId, string[]> = {
  am_nhac: ['Bài hát mẫu karaoke thiếu nhi', 'Hướng dẫn gõ đệm thanh phách', 'Vận động theo nhịp tiểu học'],
  my_thuat: ['Hướng dẫn vẽ từng bước thiếu nhi', 'Cách phối màu sáp đẹp tiểu học', 'Thủ công xé dán sáng tạo'],
  lich_su: ['Phim tư liệu lịch sử Việt Nam tiểu học', 'Địa lí Việt Nam trực quan cho học sinh', 'Di sản văn hóa Việt Nam'],
  tnxh: ['Khoa học tự nhiên vui cho học sinh tiểu học', 'Video thế giới động thực vật thiếu nhi', 'Bảo vệ môi trường xanh sạch đẹp'],
  dao_duc: ['Phim hoạt hình kỹ năng sống đạo đức tiểu học', 'Câu chuyện quà tặng cuộc sống thiếu nhi', 'Tình huống ứng xử văn minh học đường'],
};

export const TabPresentationStudio: React.FC<TabPresentationStudioProps> = ({
  activeSubject,
  grade,
  week,
  topic,
  title,
  lessonRows,
  schoolSettings,
  subjectImages,
  onOpenStudentPicker,
  lastPickedStudent,
  canUseAiSlides = false,
  canUseStudentPicker = true,
  showToast,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const deckStorageKey = `smartplan_slides_${activeSubject}_g${grade}_w${week}`;

  const [themeId, setThemeId] = useState<SlideThemeId>(() => DEFAULT_THEME_BY_SUBJECT[activeSubject]);
  const [slides, setSlides] = useState<InteractiveSlide[]>(() => {
    try {
      const saved = localStorage.getItem(deckStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return buildDefault10SlideDeck({
      subject: activeSubject,
      grade,
      week,
      topic,
      title,
      schoolName: schoolSettings.schoolName,
      teacherName: schoolSettings.teacherName,
      lessonRows,
      subjectImages,
    });
  });

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isPresenting, setIsPresenting] = useState<boolean>(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [inspectorTab, setInspectorTab] = useState<'content' | 'media' | 'theme'>('content');

  // Interactive classroom states (live quiz, warmup, mystery boxes, timer, team stars, robot mood)
  const [warmupRevealed, setWarmupRevealed] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [openedMystery, setOpenedMystery] = useState<Record<string, boolean>>({});
  const [teamStars, setTeamStars] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [confettiBurst, setConfettiBurst] = useState<boolean>(false);
  const [robotMood, setRobotMood] = useState<RobotMood>('happy');
  const [robotAnnouncement, setRobotAnnouncement] = useState<string | null>(null);

  // Classroom countdown timer
  const [timerLeft, setTimerLeft] = useState<number>(180);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Sync deck when subject / grade / week changes
  useEffect(() => {
    setThemeId(DEFAULT_THEME_BY_SUBJECT[activeSubject]);
    try {
      const saved = localStorage.getItem(deckStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSlides(parsed);
          setCurrentIdx(0);
          return;
        }
      }
    } catch {
      // ignore
    }
    setSlides(
      buildDefault10SlideDeck({
        subject: activeSubject,
        grade,
        week,
        topic,
        title,
        schoolName: schoolSettings.schoolName,
        teacherName: schoolSettings.teacherName,
        lessonRows,
        subjectImages,
      })
    );
    setCurrentIdx(0);
  }, [deckStorageKey]);

  // Persist slides to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(deckStorageKey, JSON.stringify(slides));
    } catch {
      // ignore
    }
  }, [slides, deckStorageKey]);

  // Announce random student via Robot when picked during presentation
  useEffect(() => {
    if (lastPickedStudent && isPresenting) {
      setRobotMood('celebrating');
      setRobotAnnouncement(
        `Xin mời bạn ${lastPickedStudent} lên bảng hoặc trả lời câu hỏi cùng cả lớp nhé! Cả lớp cổ vũ cho bạn nào!`
      );
    }
  }, [lastPickedStudent, isPresenting]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (soundEnabled) playBellStart();
          setRobotAnnouncement('Hết giờ thảo luận nhóm rồi! Mời các tổ dừng bút và chuẩn bị trình bày nhé!');
          return 0;
        }
        if (prev <= 6 && soundEnabled) playTimerBeep();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, soundEnabled]);

  const activeTheme = useMemo(
    () => SLIDE_THEMES.find((t) => t.id === themeId) || SLIDE_THEMES[0],
    [themeId]
  );

  const activeSlide = slides[currentIdx] || slides[0];

  const slideScrollRef = useRef<HTMLDivElement>(null);

  // Reset per-slide timer and scroll position when changing slides
  useEffect(() => {
    setTimerRunning(false);
    setTimerLeft(activeSlide?.timerSeconds || 180);
    if (slideScrollRef.current) {
      slideScrollRef.current.scrollTop = 0;
    }
  }, [currentIdx, activeSlide?.timerSeconds]);

  // Lock background page scroll while presenting fullscreen
  useEffect(() => {
    if (!isPresenting) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPresenting]);

  // Keyboard navigation in Fullscreen Presentation Mode
  useEffect(() => {
    if (!isPresenting) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        stopSpeaking();
        setIsPresenting(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPresenting, currentIdx, slides.length, soundEnabled]);

  const triggerConfetti = () => {
    setConfettiBurst(true);
    window.setTimeout(() => setConfettiBurst(false), 1800);
  };

  const goPrev = () => {
    if (currentIdx > 0) {
      setCurrentIdx((i) => i - 1);
      if (soundEnabled) playSlideFlip();
    }
  };

  const goNext = () => {
    if (currentIdx < slides.length - 1) {
      setCurrentIdx((i) => i + 1);
      if (soundEnabled) playSlideFlip();
    }
  };

  const updateActiveSlide = (patch: Partial<InteractiveSlide>) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === currentIdx ? { ...s, ...patch } : s))
    );
  };

  const handleRebuildFromLesson = () => {
    const fresh = buildDefault10SlideDeck({
      subject: activeSubject,
      grade,
      week,
      topic,
      title,
      schoolName: schoolSettings.schoolName,
      teacherName: schoolSettings.teacherName,
      lessonRows,
      subjectImages,
    });
    setSlides(fresh);
    setCurrentIdx(0);
    setQuizAnswers({});
    setWarmupRevealed({});
    setOpenedMystery({});
    showToast(`Đã đồng bộ trọn bộ 10 slide trình chiếu từ giáo án "${title}"!`);
  };

  const handleGenerateSlidesWithAI = async () => {
    if (!canUseAiSlides) {
      showToast('Tính năng AI Thiết Kế 10 Slide hiện đang được Quản trị viên khóa để tránh tiêu tốn tài nguyên API.');
      return;
    }
    setIsGeneratingAi(true);
    try {
      const res = await fetch('/api/ai/generate-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: activeSubject,
          grade,
          week,
          topic,
          title,
          lessonRows,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.slides) && data.slides.length >= 4) {
        const img1 = subjectImages.find((im) => String(im.grade) === String(grade)) || subjectImages[0];
        const img2 = subjectImages.find((im) => im.id !== img1?.id) || img1;
        const hydrated: InteractiveSlide[] = data.slides.map((s: InteractiveSlide, idx: number) => ({
          ...s,
          id: s.id || `slide_ai_${idx + 1}`,
          order: idx + 1,
          phaseLabel: s.phaseLabel || `Trang ${idx + 1} / ${data.slides.length}`,
          imageUrl:
            s.imageUrl ||
            (idx === 0 || idx === 2 ? img1?.imgUrl : idx === 3 ? img2?.imgUrl : undefined),
          imageCaption:
            s.imageCaption ||
            (idx === 2 ? img1?.title : idx === 3 ? img2?.title : undefined),
        }));
        setSlides(hydrated);
        setCurrentIdx(0);
        setQuizAnswers({});
        setWarmupRevealed({});
        setOpenedMystery({});
        showToast(`Đã thiết kế tự động ${hydrated.length} slide tương tác cho bài "${title}"!`);
      } else {
        handleRebuildFromLesson();
      }
    } catch {
      handleRebuildFromLesson();
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleAddSlide = (kind: SlideKind) => {
    const newSlide: InteractiveSlide = {
      id: `slide_${Date.now()}`,
      order: slides.length + 1,
      kind,
      phaseLabel: `Trang ${slides.length + 1} · ${SLIDE_KIND_LABELS[kind]}`,
      title: `${SLIDE_KIND_LABELS[kind]} · ${title}`,
      subtitle: `${subjectCfg.name} · Lớp ${grade} · Tuần ${week}`,
      bullets: ['Nội dung hoạt động tương tác trên lớp...', 'Thảo luận cùng bạn và chia sẻ trước lớp.'],
      robotScript: `Các bạn cùng theo dõi trang tiếp theo cùng Rô-bốt MiMi nhé!`,
      ...(kind === 'quiz'
        ? {
            quizQuestions: [
              {
                id: `q_${Date.now()}`,
                question: `Câu hỏi ôn tập nhanh môn ${subjectCfg.name} lớp ${grade}:`,
                options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
                correctIndex: 0,
                explanation: 'Giải thích ngắn gọn giúp học sinh ghi nhớ kiến thức.',
              },
            ],
          }
        : {}),
      ...(kind === 'youtube'
        ? { youtubeSearchQuery: `${subjectCfg.name} lớp ${grade} ${title}` }
        : {}),
      ...(kind === 'practice' ? { timerSeconds: 180 } : {}),
    };
    setSlides((prev) => [...prev, newSlide]);
    setCurrentIdx(slides.length);
    showToast(`Đã thêm trang "${SLIDE_KIND_LABELS[kind]}"!`);
  };

  const handleDeleteSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setCurrentIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleQuizPick = (qId: string, optionIdx: number, correctIdx: number, explanation: string) => {
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
    if (optionIdx === correctIdx) {
      if (soundEnabled) playCorrect();
      triggerConfetti();
      setRobotMood('celebrating');
      setRobotAnnouncement(`Chính xác rồi! Hoan hô các bạn! ${explanation}`);
    } else {
      if (soundEnabled) playWrong();
      setRobotMood('encouraging');
      setRobotAnnouncement('Ôi tiếc quá, gần đúng rồi! Các bạn hãy suy nghĩ và thử chọn lại nhé!');
    }
  };

  const handleOpenYouTubeSearch = (queryStr: string) => {
    const q = encodeURIComponent(queryStr.trim() || `${subjectCfg.name} lớp ${grade} ${title}`);
    const a = document.createElement('a');
    a.href = `https://www.youtube.com/results?search_query=${q}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadOfflineHtml = () => {
    const htmlSlides = slides
      .map(
        (s, idx) => `
      <section class="slide ${idx === 0 ? 'active' : ''}">
        <div class="slide-inner">
          <div class="meta">${s.phaseLabel} · ${subjectCfg.name} Lớp ${grade}</div>
          <h1>${s.title}</h1>
          <p class="sub">${s.subtitle}</p>
          <ul>${s.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>
          ${s.robotScript ? `<div class="robot"><strong>Rô-bốt MiMi:</strong> ${s.robotScript}</div>` : ''}
        </div>
      </section>`
      )
      .join('\n');

    const doc = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - Smart Plan 2.0</title>
    <style>
      body{margin:0;font-family:system-ui,sans-serif;background:#0f172a;color:#fff;display:flex;flex-direction:column;height:100dvh;overflow:hidden}
      .slide{display:none;flex:1;min-height:0;overflow-y:auto;padding:36px 56px;box-sizing:border-box;background:linear-gradient(135deg,#064e3b,#0f172a)}
      .slide.active{display:flex;flex-direction:column}
      .slide-inner{margin:auto 0;padding:8px 0}
      .meta{color:#6ee7b7;font-weight:700;margin-bottom:12px}
      h1{font-size:clamp(26px,3.2vw,42px);line-height:1.35;margin:0 0 12px;color:#fef08a;word-break:break-word}
      .sub{font-size:clamp(16px,1.8vw,22px);line-height:1.45;color:#e2e8f0;margin:0 0 24px}
      ul{font-size:clamp(17px,1.9vw,24px);line-height:1.7}
      .robot{margin-top:24px;padding:16px 20px;border-radius:14px;background:rgba(255,255,255,.12);font-size:18px;line-height:1.5}
      .nav{display:flex;justify-content:space-between;align-items:center;padding:14px 28px;background:#020617;flex-shrink:0}
      button{padding:10px 22px;border-radius:10px;border:none;font-weight:700;cursor:pointer;background:#10b981;color:#fff}
    </style></head><body>${htmlSlides}
    <div class="nav"><button onclick="go(-1)">← Trang trước</button><span id="c">1 / ${slides.length}</span><button onclick="go(1)">Trang sau →</button></div>
    <script>let i=0,s=document.querySelectorAll('.slide');function go(d){s[i].classList.remove('active');i=Math.max(0,Math.min(s.length-1,i+d));s[i].classList.add('active');s[i].scrollTop=0;document.getElementById('c').textContent=(i+1)+' / '+s.length;}document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);});</script>
    </body></html>`;

    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TrinhChieu_${activeSubject}_Tuan${week}_Lop${grade}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống file Giáo án trình chiếu (.html) chạy mượt không cần mạng!');
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Reusable Slide Canvas Renderer (used in both Designer Stage and Fullscreen Presentation)
  const renderSlideStage = (fullscreen: boolean) => {
    if (!activeSlide) return null;
    const ytId = extractYouTubeVideoId(activeSlide.youtubeUrl || '');

    return (
      <div
        className={`relative w-full overflow-hidden flex flex-col justify-between transition-colors duration-300 ${
          activeTheme.stageBgClass
        } ${
          fullscreen
            ? 'h-full px-4 py-3 sm:px-8 sm:py-5 lg:px-10 lg:py-6'
            : 'min-h-[360px] sm:min-h-[420px] rounded-2xl border border-slate-200 shadow-md p-4 sm:p-6'
        }`}
      >
        {/* Confetti Celebration Overlay */}
        {confettiBurst && (
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            {Array.from({ length: 24 }, (_, idx) => (
              <span
                key={idx}
                className="absolute w-3 h-3 rounded-xs animate-bounce"
                style={{
                  left: `${(idx * 4.2) % 98}%`,
                  top: `${(idx * 17) % 65}%`,
                  backgroundColor: ['#f59e0b', '#10b981', '#0ea5e9', '#f43f5e', '#a855f7'][idx % 5],
                  animationDuration: `${0.6 + (idx % 4) * 0.2}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Top Slide Meta Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 sm:gap-3 z-10">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-bold leading-snug">
            <span className={activeTheme.mutedTextClass}>{activeSlide.phaseLabel}</span>
            <span className="opacity-40">·</span>
            <span className={activeTheme.bodyTextClass}>
              {subjectCfg.name} Lớp {grade} · Tuần {week}
            </span>
          </div>

          {fullscreen && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {[0, 1, 2, 3].map((teamIdx) => (
                <button
                  key={teamIdx}
                  type="button"
                  onClick={() => {
                    setTeamStars((prev) => {
                      const next = [...prev] as [number, number, number, number];
                      next[teamIdx] += 1;
                      return next;
                    });
                    if (soundEnabled) playApplause();
                    triggerConfetti();
                  }}
                  className={`px-2.5 py-1 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer transition hover:scale-105 ${activeTheme.cardBgClass} ${activeTheme.titleTextClass}`}
                  title={`Cộng 1 sao thưởng cho Tổ ${teamIdx + 1}`}
                >
                  <span>Tổ {teamIdx + 1}</span>
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="tabular-nums">{teamStars[teamIdx]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Slide Content — uses inner my-auto so vertical centering NEVER clips the top when scrolling */}
        <div ref={slideScrollRef} className="flex-1 min-h-0 overflow-y-auto my-2 sm:my-3 z-10 flex flex-col pr-1">
          <div className={`my-auto flex flex-col gap-3 sm:gap-4 ${fullscreen ? 'py-1.5 pb-14 sm:pb-12' : 'py-1'}`}>
            <div className="space-y-1.5 shrink-0">
              <h2
                className={`font-extrabold tracking-tight leading-snug break-words pt-0.5 ${activeTheme.titleTextClass} ${
                  fullscreen ? 'text-2xl sm:text-3xl lg:text-4xl xl:text-[42px]' : 'text-lg sm:text-2xl'
                }`}
              >
                {activeSlide.title}
              </h2>
              {activeSlide.subtitle && (
                <p
                  className={`font-semibold leading-normal break-words ${activeTheme.mutedTextClass} ${
                    fullscreen ? 'text-base sm:text-lg lg:text-xl' : 'text-xs sm:text-sm'
                  }`}
                >
                  {activeSlide.subtitle}
                </p>
              )}
            </div>

          {/* KIND: WARMUP TRUE/FALSE GAME */}
          {activeSlide.kind === 'warmup_game' && activeSlide.warmupStatements && (
            <div className="grid grid-cols-1 gap-3">
              {activeSlide.warmupStatements.map((st, idx) => {
                const isRev = Boolean(warmupRevealed[idx]);
                return (
                  <div
                    key={idx}
                    className={`p-3.5 sm:p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${activeTheme.cardBgClass}`}
                  >
                    <div className="flex-1 min-w-[200px] space-y-1">
                      <p className={`font-bold leading-snug break-words ${activeTheme.bodyTextClass} ${fullscreen ? 'text-lg sm:text-xl' : 'text-sm'}`}>
                        Câu {idx + 1}: {st.statement}
                      </p>
                      {isRev && (
                        <p className={`text-xs sm:text-sm font-bold ${st.isTrue ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {st.isTrue ? '✓ ĐÚNG — ' : '✕ CHƯA ĐÚNG — '}
                          {st.feedback}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setWarmupRevealed((p) => ({ ...p, [idx]: true }));
                          if (st.isTrue) {
                            if (soundEnabled) playCorrect();
                            triggerConfetti();
                          } else if (soundEnabled) {
                            playWrong();
                          }
                        }}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        Đúng ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWarmupRevealed((p) => ({ ...p, [idx]: true }));
                          if (!st.isTrue) {
                            if (soundEnabled) playCorrect();
                            triggerConfetti();
                          } else if (soundEnabled) {
                            playWrong();
                          }
                        }}
                        className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
                      >
                        Chưa đúng ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* KIND: YOUTUBE LEARNING VIDEO */}
          {activeSlide.kind === 'youtube' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-8">
                {ytId ? (
                  <div className={`aspect-video w-full rounded-2xl overflow-hidden border-2 border-white/30 shadow-lg bg-black ${fullscreen ? 'max-h-[46vh] mx-auto' : ''}`}>
                    <iframe
                      title={activeSlide.title}
                      src={`https://www.youtube.com/embed/${ytId}?rel=0`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className={`p-5 sm:p-6 rounded-2xl text-center space-y-3 ${activeTheme.cardBgClass}`}>
                    <Youtube className="w-12 h-12 text-red-600 mx-auto" />
                    <p className={`font-extrabold leading-snug break-words ${activeTheme.titleTextClass} ${fullscreen ? 'text-xl' : 'text-sm'}`}>
                      Chưa dán liên kết Video YouTube cho trang này
                    </p>
                    <p className={`text-xs sm:text-sm leading-snug break-words ${activeTheme.bodyTextClass}`}>
                      Từ khóa gợi ý: <strong>{activeSlide.youtubeSearchQuery || `${subjectCfg.name} lớp ${grade} ${title}`}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenYouTubeSearch(
                          activeSlide.youtubeSearchQuery || `${subjectCfg.name} lớp ${grade} ${title}`
                        )
                      }
                      className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Youtube className="w-4 h-4" /> Mở YouTube Tìm Video Ngay
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <div className={`lg:col-span-4 p-4 rounded-2xl space-y-2.5 ${activeTheme.cardBgClass}`}>
                <p className={`text-xs font-extrabold uppercase tracking-wider ${activeTheme.mutedTextClass}`}>
                  Nhiệm vụ khi xem video
                </p>
                <ul className={`space-y-2 leading-relaxed ${activeTheme.bodyTextClass} ${fullscreen ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'}`}>
                  {activeSlide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-extrabold shrink-0">•</span>
                      <span className="flex-1 min-w-0 break-words">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* KIND: INTERACTIVE QUIZ */}
          {activeSlide.kind === 'quiz' && activeSlide.quizQuestions && (
            <div className="space-y-4">
              {activeSlide.quizQuestions.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const hasAnswered = chosen !== undefined;
                const isCorrect = chosen === q.correctIndex;
                return (
                  <div key={q.id} className={`p-4 rounded-2xl space-y-3 ${activeTheme.cardBgClass}`}>
                    <p className={`font-extrabold leading-snug break-words ${activeTheme.titleTextClass} ${fullscreen ? 'text-lg sm:text-xl lg:text-2xl' : 'text-sm sm:text-base'}`}>
                      Câu {qIdx + 1}: {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const letter = ['A', 'B', 'C', 'D'][oIdx];
                        const isThisChosen = chosen === oIdx;
                        const isThisCorrect = oIdx === q.correctIndex;
                        let btnStyle = activeTheme.isDark
                          ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                          : 'bg-slate-50 hover:bg-emerald-50 text-slate-900 border-slate-200';
                        if (hasAnswered) {
                          if (isThisCorrect) {
                            btnStyle = 'bg-emerald-600 text-white border-emerald-500 shadow-sm';
                          } else if (isThisChosen) {
                            btnStyle = 'bg-rose-600 text-white border-rose-500';
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => handleQuizPick(q.id, oIdx, q.correctIndex, q.explanation)}
                            className={`p-3 rounded-xl border text-left font-bold flex items-center gap-2.5 transition cursor-pointer ${btnStyle} ${
                              fullscreen ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                            }`}
                          >
                            <span className="w-7 h-7 rounded-lg bg-black/15 flex items-center justify-center font-extrabold shrink-0">
                              {letter}
                            </span>
                            <span className="flex-1 min-w-0 break-words leading-snug">{opt}</span>
                            {hasAnswered && isThisCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                            {hasAnswered && isThisChosen && !isThisCorrect && <XCircle className="w-5 h-5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {hasAnswered && (
                      <p
                        className={`text-xs sm:text-sm font-bold pt-1 ${
                          isCorrect ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {isCorrect ? '★ Chính xác! ' : '✕ Chưa đúng! '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* KIND: MYSTERY GIFT BOXES MINI GAME */}
          {activeSlide.kind === 'mini_game' && activeSlide.mysteryBoxes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeSlide.mysteryBoxes.map((box, idx) => {
                const opened = Boolean(openedMystery[box.id]);
                const boxGradients = [
                  'from-emerald-600 to-teal-700',
                  'from-blue-600 to-indigo-700',
                  'from-amber-500 to-orange-600',
                  'from-rose-600 to-pink-700',
                ];
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => {
                      if (!opened) {
                        setOpenedMystery((p) => ({ ...p, [box.id]: true }));
                        if (soundEnabled) playApplause();
                        triggerConfetti();
                        setRobotMood('celebrating');
                        setRobotAnnouncement(`Mở ${box.label}! Câu hỏi là: ${box.question}`);
                      }
                    }}
                    className={`p-4 rounded-2xl text-left transition cursor-pointer ${
                      opened
                        ? `${activeTheme.cardBgClass} space-y-2`
                        : `bg-gradient-to-br ${boxGradients[idx % boxGradients.length]} text-white hover:scale-[1.02] shadow-md flex items-center gap-3.5 min-h-[112px]`
                    }`}
                  >
                    {opened ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-extrabold uppercase ${activeTheme.mutedTextClass}`}>
                            {box.label}
                          </span>
                          <span className="text-xs font-extrabold text-amber-500 flex items-center gap-1">
                            +{box.stars} <Star className="w-3.5 h-3.5 fill-amber-400" />
                          </span>
                        </div>
                        <p className={`font-extrabold leading-snug break-words ${activeTheme.titleTextClass} ${fullscreen ? 'text-lg' : 'text-sm'}`}>
                          {box.question}
                        </p>
                        <p className={`text-xs font-semibold leading-snug break-words ${activeTheme.mutedTextClass}`}>
                          Gợi ý đáp án: {box.answer}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="p-3 bg-white/15 rounded-xl shrink-0">
                          <Gift className="w-8 h-8 text-amber-200" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base sm:text-lg font-extrabold leading-snug">{box.label}</p>
                          <p className="text-xs text-white/85 leading-snug">Bấm để mở câu hỏi (+{box.stars} sao thưởng)</p>
                        </div>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* KIND: PRACTICE WITH LIVE COUNTDOWN TIMER */}
          {activeSlide.kind === 'practice' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className={`lg:col-span-7 p-4 sm:p-5 rounded-2xl space-y-2.5 ${activeTheme.cardBgClass}`}>
                <ul className={`space-y-2.5 sm:space-y-3 leading-relaxed ${activeTheme.bodyTextClass} ${fullscreen ? 'text-lg sm:text-xl' : 'text-sm'}`}>
                  {activeSlide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-extrabold shrink-0 mt-0.5 ${activeTheme.accentBgClass}`}>
                        {i + 1}
                      </span>
                      <span className="font-semibold flex-1 min-w-0 break-words">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`lg:col-span-5 p-5 rounded-2xl text-center space-y-3 ${activeTheme.cardBgClass}`}>
                <p className={`text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 ${activeTheme.mutedTextClass}`}>
                  <Timer className="w-4 h-4" /> Đồng Hồ Thảo Luận Nhóm
                </p>
                <p className={`font-mono font-extrabold tabular-nums ${activeTheme.titleTextClass} ${fullscreen ? 'text-6xl' : 'text-4xl'}`}>
                  {formatClock(timerLeft)}
                </p>
                <div className="flex items-center justify-center gap-1.5">
                  {[60, 180, 300].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerLeft(sec);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                    >
                      {sec / 60} phút
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!timerRunning && soundEnabled) playBellStart();
                      setTimerRunning((r) => !r);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer ${activeTheme.accentBgClass}`}
                  >
                    {timerRunning ? 'Tạm dừng' : 'Bắt đầu bấm giờ'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerLeft(activeSlide.timerSeconds || 180);
                    }}
                    className="p-2 rounded-xl bg-slate-200/80 hover:bg-slate-300 text-slate-800 cursor-pointer"
                    title="Đặt lại đồng hồ"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* KIND: COVER / DISCOVER / APPLY / SUMMARY */}
          {(activeSlide.kind === 'cover' ||
            activeSlide.kind === 'discover' ||
            activeSlide.kind === 'apply' ||
            activeSlide.kind === 'summary') && (
            <div
              className={`grid grid-cols-1 ${
                activeSlide.imageUrl ? 'lg:grid-cols-12' : ''
              } gap-4 sm:gap-5 items-center`}
            >
              <div
                className={`${activeSlide.imageUrl ? 'lg:col-span-7' : ''} p-4 sm:p-5 rounded-2xl space-y-3 ${
                  activeTheme.cardBgClass
                }`}
              >
                <ul className={`space-y-2.5 sm:space-y-3 leading-relaxed ${activeTheme.bodyTextClass} ${fullscreen ? 'text-lg sm:text-xl lg:text-2xl' : 'text-sm'}`}>
                  {activeSlide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${activeTheme.accentBgClass}`}>
                        {i + 1}
                      </span>
                      <span className="font-semibold flex-1 min-w-0 break-words">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {activeSlide.imageUrl && (
                <div className={`lg:col-span-5 p-3 rounded-2xl ${activeTheme.cardBgClass}`}>
                  <img
                    src={activeSlide.imageUrl}
                    alt={activeSlide.imageCaption || activeSlide.title}
                    referrerPolicy="no-referrer"
                    className={`w-full object-contain rounded-xl bg-white ${
                      fullscreen ? 'max-h-[36vh] lg:max-h-[42vh]' : 'max-h-52'
                    }`}
                  />
                  {activeSlide.imageCaption && (
                    <p className={`text-xs sm:text-sm font-semibold leading-snug break-words text-center mt-2 ${activeTheme.mutedTextClass}`}>
                      {activeSlide.imageCaption}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Bottom Progress Indicator (left-aligned with page count so Robot MiMi at bottom-right never covers text) */}
        <div className={`shrink-0 flex items-center gap-3 z-10 ${fullscreen ? 'pr-44 sm:pr-56' : 'justify-between'}`}>
          <div className="flex items-center gap-1 flex-1 max-w-md">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === currentIdx ? 'flex-[2] bg-emerald-500' : 'flex-1 bg-slate-400/40 hover:bg-slate-400/70'
                }`}
                title={`Trang ${idx + 1}: ${s.title}`}
              />
            ))}
          </div>
          <span className={`text-xs font-extrabold tabular-nums shrink-0 ${activeTheme.mutedTextClass}`}>
            Trang {currentIdx + 1} / {slides.length}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* FULLSCREEN CLASSROOM PRESENTATION OVERLAY (Portaled to document.body to avoid Tailwind space-y margin interference) */}
      {isPresenting &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[55] w-screen h-[100dvh] bg-slate-950 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 relative overflow-hidden">
              {renderSlideStage(true)}

              {/* Floating Interactive Classroom Robot Assistant (bottom-right above dock) */}
              <div className="absolute bottom-2.5 sm:bottom-3.5 right-2.5 sm:right-5 left-2.5 sm:left-auto z-40 flex justify-end pointer-events-none">
                <div className="pointer-events-auto max-w-full">
                  <ClassroomRobotAssistant
                    compact
                    lessonTitle={title}
                    subjectName={subjectCfg.name}
                    grade={grade}
                    currentSlideTitle={activeSlide?.title || ''}
                    currentSlideScript={activeSlide?.robotScript || ''}
                    moodOverride={robotMood}
                    externalMessage={robotAnnouncement}
                    onTriggerStudentPicker={canUseStudentPicker ? onOpenStudentPicker : undefined}
                    onTriggerApplause={triggerConfetti}
                  />
                </div>
              </div>
            </div>

            {/* Teacher Standing Classroom Control Dock */}
            <div className="shrink-0 min-h-[60px] py-2 px-2.5 sm:px-6 pb-safe bg-slate-950/95 border-t border-slate-800 text-white flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={currentIdx === 0}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs sm:text-sm font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> <span className="hidden xs:inline sm:inline">Trước</span>
              </button>
              <span className="px-2 sm:px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm font-extrabold tabular-nums">
                {currentIdx + 1}/{slides.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                disabled={currentIdx === slides.length - 1}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-xs sm:text-sm font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <span className="hidden xs:inline sm:inline">Tiếp</span> <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar touch-scroll-x">
              {canUseStudentPicker && (
                <button
                  type="button"
                  onClick={onOpenStudentPicker}
                  className="min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Users className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">Vòng Quay Gọi Tên</span>
                  <span className="sm:hidden">Gọi HS</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) playApplause();
                  triggerConfetti();
                  setRobotMood('celebrating');
                  setRobotAnnouncement('Hoan hô! Cả lớp cùng thưởng một tràng pháo tay thật giòn nhé!');
                }}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">Vỗ Tay Chúc Mừng</span>
                <span className="sm:hidden">Vỗ tay</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer shrink-0"
                title={soundEnabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setIsPresenting(false);
                }}
                className="min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Minimize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Thoát Trình Chiếu</span>
                <span className="sm:hidden">Thoát</span>
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* STUDIO TOP ACTION BAR */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-slate-900">
            Thiết Kế Giáo Án Trình Chiếu Tương Tác ({slides.length} Trang) · {subjectCfg.name} Lớp {grade}
          </h2>
          <p className="text-xs text-slate-600">
            Bài học: <strong>{title}</strong> · Đủ Khởi động, Khám phá, Video YouTube, Thực hành, Quiz, Trò chơi, Vận dụng & Trợ lý Rô-bốt MiMi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canUseAiSlides && (
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={() => void handleGenerateSlidesWithAI()}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              AI Thiết Kế 10 Slide
            </button>
          )}

          <button
            type="button"
            onClick={handleRebuildFromLesson}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Đồng bộ từ Giáo án
          </button>

          {canUseStudentPicker && (
            <button
              type="button"
              onClick={onOpenStudentPicker}
              className="px-3.5 py-2 bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-4 h-4" /> Gọi Tên Ngẫu Nhiên
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadOfflineHtml}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Tải Slide (.html)
          </button>

          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playBellStart();
              setIsPresenting(true);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" /> Trình Chiếu Lên Lớp
          </button>
        </div>
      </div>

      {/* STUDIO 3-COLUMN WORKSPACE: Filmstrip | Live Stage + Robot | Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 10-Slide Filmstrip */}
        <div className="lg:col-span-3 bg-white p-3.5 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">
              Danh sách {slides.length} trang slide
            </span>
            <button
              type="button"
              onClick={() => handleAddSlide('discover')}
              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm trang
            </button>
          </div>

          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
            {slides.map((s, idx) => {
              const active = idx === currentIdx;
              return (
                <div
                  key={s.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`p-2.5 rounded-xl border transition cursor-pointer flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-emerald-50 border-emerald-400 shadow-2xs'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-emerald-700 tabular-nums">
                      Trang {idx + 1} · {SLIDE_KIND_LABELS[s.kind]}
                    </p>
                    <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{s.title}</p>
                  </div>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSlide(idx);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                      title="Xóa trang này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Add Special Interactive Slides */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => handleAddSlide('quiz')}
              className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold cursor-pointer"
            >
              + Quiz
            </button>
            <button
              type="button"
              onClick={() => handleAddSlide('youtube')}
              className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[11px] font-bold cursor-pointer"
            >
              + YouTube
            </button>
            <button
              type="button"
              onClick={() => handleAddSlide('mini_game')}
              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-bold cursor-pointer"
            >
              + Trò chơi
            </button>
          </div>
        </div>

        {/* Center: Live Stage Preview + Robot Companion */}
        <div className="lg:col-span-6 space-y-4">
          {renderSlideStage(false)}

          {/* Stage Navigation + Robot Preview */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={currentIdx === 0}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Trang trước
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={currentIdx === slides.length - 1}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                Trang sau <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPresenting(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Chạy thử trang này
              </button>
            </div>
          </div>

          <ClassroomRobotAssistant
            lessonTitle={title}
            subjectName={subjectCfg.name}
            grade={grade}
            currentSlideTitle={activeSlide?.title || ''}
            currentSlideScript={activeSlide?.robotScript || ''}
            moodOverride={robotMood}
            externalMessage={robotAnnouncement}
            onTriggerStudentPicker={onOpenStudentPicker}
            onTriggerApplause={triggerConfetti}
          />
        </div>

        {/* Right: Slide Editor, YouTube Connector, Image Picker & Theme Switcher */}
        <div className="lg:col-span-3 bg-white p-4 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setInspectorTab('content')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                inspectorTab === 'content' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Nội dung
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('media')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                inspectorTab === 'media' ? 'bg-white text-red-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              YouTube & Ảnh
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('theme')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                inspectorTab === 'theme' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Theme
            </button>
          </div>

          {inspectorTab === 'content' && activeSlide && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Loại trang slide</label>
                <select
                  value={activeSlide.kind}
                  onChange={(e) => updateActiveSlide({ kind: e.target.value as SlideKind })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
                >
                  {(Object.keys(SLIDE_KIND_LABELS) as SlideKind[]).map((k) => (
                    <option key={k} value={k}>
                      {SLIDE_KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề trang</label>
                <input
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) => updateActiveSlide({ title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Dòng phụ / Gợi ý</label>
                <input
                  type="text"
                  value={activeSlide.subtitle}
                  onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Các ý chính (mỗi dòng 1 gạch đầu dòng)
                </label>
                <textarea
                  rows={4}
                  value={activeSlide.bullets.join('\n')}
                  onChange={(e) =>
                    updateActiveSlide({
                      bullets: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                    })
                  }
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-800 mb-1">
                  Lời dẫn của Trợ lý Rô-bốt MiMi
                </label>
                <textarea
                  rows={3}
                  value={activeSlide.robotScript}
                  onChange={(e) => updateActiveSlide({ robotScript: e.target.value })}
                  className="w-full p-2.5 border border-emerald-300 bg-emerald-50/40 rounded-xl text-xs leading-relaxed"
                />
              </div>
            </div>
          )}

          {inspectorTab === 'media' && activeSlide && (
            <div className="space-y-4">
              {/* YouTube Video Finder & Embedder */}
              <div className="p-3 rounded-xl bg-red-50/70 border border-red-200 space-y-2.5">
                <p className="text-xs font-extrabold text-red-900 flex items-center gap-1.5">
                  <Youtube className="w-4 h-4 text-red-600" /> Kết Nối Video Học Liệu YouTube
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={activeSlide.youtubeSearchQuery || `${subjectCfg.name} lớp ${grade} ${title}`}
                    onChange={(e) => updateActiveSlide({ youtubeSearchQuery: e.target.value })}
                    placeholder="Từ khóa tìm video bài học..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 border border-red-200 rounded-lg text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenYouTubeSearch(
                        activeSlide.youtubeSearchQuery || `${subjectCfg.name} lớp ${grade} ${title}`
                      )
                    }
                    className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Tìm YT
                  </button>
                </div>

                {/* Subject-specific quick YouTube search presets */}
                <div className="flex flex-wrap gap-1">
                  {(YOUTUBE_SEARCH_PRESETS[activeSubject] || []).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        const q = `${preset} lớp ${grade}`;
                        updateActiveSlide({ youtubeSearchQuery: q });
                        handleOpenYouTubeSearch(q);
                      }}
                      className="px-2 py-1 bg-white hover:bg-red-100 text-red-800 border border-red-200 rounded-md text-[10px] font-bold cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Dán link YouTube để phát trực tiếp trong slide:
                  </label>
                  <input
                    type="text"
                    value={activeSlide.youtubeUrl || ''}
                    onChange={(e) =>
                      updateActiveSlide({
                        youtubeUrl: e.target.value,
                        kind: e.target.value.trim() ? 'youtube' : activeSlide.kind,
                      })
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                  />
                </div>
              </div>

              {/* Pick SGK Image from Library */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Images className="w-4 h-4 text-blue-600" /> Chèn Ảnh SGK ({subjectImages.length} ảnh)
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
                  {subjectImages.map((im) => (
                    <button
                      key={im.id}
                      type="button"
                      onClick={() => {
                        updateActiveSlide({ imageUrl: im.imgUrl, imageCaption: im.title });
                        showToast(`Đã chèn ảnh "${im.title}" vào trang ${currentIdx + 1}!`);
                      }}
                      className="p-1.5 rounded-xl border border-slate-200 hover:border-emerald-500 bg-slate-50 text-left cursor-pointer"
                    >
                      <img
                        src={im.imgUrl}
                        alt={im.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-16 object-contain bg-white rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-700 truncate mt-1">{im.title}</p>
                    </button>
                  ))}
                </div>
                {activeSlide.imageUrl && (
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ imageUrl: undefined, imageCaption: undefined })}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Gỡ ảnh khỏi trang này
                  </button>
                )}
              </div>
            </div>
          )}

          {inspectorTab === 'theme' && (
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-indigo-600" /> Chọn Chủ Đề (Theme) Cho Bộ Slide
              </p>
              <div className="space-y-2">
                {SLIDE_THEMES.map((t) => {
                  const selected = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setThemeId(t.id);
                        showToast(`Đã đổi sang giao diện "${t.name}"!`);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition cursor-pointer ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70 shadow-2xs'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-lg shrink-0 border border-black/10"
                        style={{ background: t.previewSwatch }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">{t.name}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-2">{t.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
