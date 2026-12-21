import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  RotateCcw,
  Users,
  Gift,
  Zap,
  Disc,
  Volume2,
  VolumeX,
  CheckCircle2,
  Star,
  Edit3,
  Save,
} from 'lucide-react';
import {
  playApplause,
  playSpinTick,
  playWinnerFanfare,
  speakVietnamese,
} from '../utils/classroomAudio';

interface StudentPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultClassName?: string;
  onStudentSelected?: (studentName: string, className: string) => void;
  showToast: (msg: string) => void;
}

type PickerGameMode = 'wheel' | 'boxes' | 'flash';

const DEFAULT_ROSTERS: Record<string, string[]> = {
  'Lớp 4A1': [
    'Nguyễn Minh Anh',
    'Trần Gia Bảo',
    'Lê Hoàng Phúc',
    'Phạm Ngọc Hân',
    'Võ Quốc Khánh',
    'Đặng Thùy Linh',
    'Bùi Tuấn Kiệt',
    'Hoàng Bảo Ngọc',
    'Ngô Gia Huy',
    'Đỗ Thanh Trúc',
    'Huỳnh Đăng Khoa',
    'Phan Quỳnh Như',
  ],
  'Lớp 5A1': [
    'Nguyễn Hải Đăng',
    'Trần Thảo Vy',
    'Lê Đức Anh',
    'Phạm Minh Châu',
    'Vũ Thành Đạt',
    'Đinh Khánh Ngân',
    'Bùi Nhật Minh',
    'Hồ Phương Anh',
    'Trương Gia Thịnh',
    'Đoàn Yến Nhi',
  ],
  'Lớp 3A1': [
    'Nguyễn Gia Hân',
    'Lê Quang Vinh',
    'Trần Bảo An',
    'Phạm Minh Khôi',
    'Võ Thanh Mai',
    'Đặng Thiên Ân',
    'Huỳnh Khả Hân',
    'Ngô Tiến Dũng',
  ],
  'Lớp 2A1': [
    'Nguyễn Ngọc Diệp',
    'Trần Minh Quân',
    'Lê Bảo Trâm',
    'Phạm Hoàng Nam',
    'Bùi Tú Anh',
    'Đỗ Gia Kiệt',
    'Vũ Hà My',
    'Hoàng Nhật Anh',
  ],
  'Lớp 1A1': [
    'Nguyễn An Nhiên',
    'Trần Bảo Long',
    'Lê Khánh An',
    'Phạm Gia Minh',
    'Võ Ngọc Bích',
    'Đặng Minh Nhật',
    'Bùi Thảo Nguyên',
    'Hồ Quốc Bảo',
  ],
};

const WHEEL_COLORS = [
  '#059669',
  '#0284c7',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0d9488',
  '#2563eb',
  '#ea580c',
  '#db2777',
  '#16a34a',
  '#4f46e5',
  '#ca8a04',
];

const STORAGE_KEY = 'smartplan_class_rosters_v1';

export const StudentPickerModal: React.FC<StudentPickerModalProps> = ({
  isOpen,
  onClose,
  defaultClassName = 'Lớp 4A1',
  onStudentSelected,
  showToast,
}) => {
  const [rosters, setRosters] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_ROSTERS;
  });

  const [activeClass, setActiveClass] = useState<string>(() =>
    rosters[defaultClassName] ? defaultClassName : Object.keys(rosters)[0] || 'Lớp 4A1'
  );
  const [gameMode, setGameMode] = useState<PickerGameMode>('wheel');
  const [noRepeat, setNoRepeat] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [calledNames, setCalledNames] = useState<string[]>([]);
  const [winner, setWinner] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);

  // Roster editor state
  const [isEditingRoster, setIsEditingRoster] = useState<boolean>(false);
  const [rosterText, setRosterText] = useState<string>('');
  const [newClassName, setNewClassName] = useState<string>('');

  // Wheel canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  // Flash game state
  const [flashName, setFlashName] = useState<string>('Sẵn sàng gọi tên!');

  // Mystery boxes state
  const [openedBoxes, setOpenedBoxes] = useState<Record<number, string>>({});

  const allStudents = useMemo(() => rosters[activeClass] || [], [rosters, activeClass]);
  const availableStudents = useMemo(
    () => (noRepeat ? allStudents.filter((n) => !calledNames.includes(n)) : allStudents),
    [allStudents, calledNames, noRepeat]
  );

  // Persist rosters
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rosters));
    } catch {
      // ignore
    }
  }, [rosters]);

  // Draw the spinning wheel cleanly whenever availableStudents or angle changes
  const drawWheel = (rotationRad: number, names: string[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 12;
    ctx.clearRect(0, 0, size, size);

    const list = names.length > 0 ? names : ['Đã gọi hết lớp!'];
    const sliceArc = (Math.PI * 2) / list.length;

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(rotationRad);

    list.forEach((name, idx) => {
      const startAngle = idx * sliceArc;
      const endAngle = startAngle + sliceArc;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[idx % WHEEL_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Label text
      ctx.save();
      ctx.rotate(startAngle + sliceArc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      const fontSize = list.length > 16 ? 11 : list.length > 10 ? 13 : 15;
      ctx.font = `bold ${fontSize}px sans-serif`;
      const trimmed = name.length > 18 ? `${name.slice(0, 17)}…` : name;
      ctx.fillText(trimmed, radius - 14, fontSize / 3);
      ctx.restore();
    });

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f766e';
    ctx.stroke();

    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('QUAY', 0, 1);

    ctx.restore();
  };

  useEffect(() => {
    if (isOpen && gameMode === 'wheel') {
      drawWheel(angleRef.current, availableStudents);
    }
  }, [isOpen, gameMode, availableStudents]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const announceWinner = (pickedName: string) => {
    setWinner(pickedName);
    if (noRepeat && !calledNames.includes(pickedName)) {
      setCalledNames((prev) => [...prev, pickedName]);
    }
    if (soundEnabled) {
      playWinnerFanfare();
      window.setTimeout(() => {
        speakVietnamese(
          `Xin chúc mừng bạn ${pickedName}! Mời bạn ${pickedName} tự tin trả lời câu hỏi cùng thầy cô nhé!`
        );
      }, 450);
    }
    onStudentSelected?.(pickedName, activeClass);
  };

  const handleSpinWheel = () => {
    if (isSpinning) return;
    const pool = availableStudents.length > 0 ? availableStudents : allStudents;
    if (pool.length === 0) {
      showToast('Danh sách lớp đang trống. Hãy nhập tên học sinh trước nhé!');
      return;
    }
    if (availableStudents.length === 0 && noRepeat) {
      setCalledNames([]);
    }

    setIsSpinning(true);
    setWinner(null);

    const startAngle = angleRef.current;
    const extraTurns = (5 + Math.random() * 3) * Math.PI * 2;
    const targetOffset = Math.random() * Math.PI * 2;
    const totalDelta = extraTurns + targetOffset;
    const duration = 3800;
    const startTime = performance.now();
    const sliceArc = (Math.PI * 2) / pool.length;
    let lastSliceTick = -1;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const easeOut = 1 - Math.pow(1 - t, 3);
      const current = startAngle + totalDelta * easeOut;
      angleRef.current = current;
      drawWheel(current, pool);

      // Compute which slice is at top pointer (-PI/2)
      const normalized = (((-Math.PI / 2 - current) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const currentIdx = Math.floor(normalized / sliceArc) % pool.length;
      if (currentIdx !== lastSliceTick) {
        lastSliceTick = currentIdx;
        if (soundEnabled) playSpinTick();
      }

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        setIsSpinning(false);
        const picked = pool[currentIdx] || pool[0];
        announceWinner(picked);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  };

  const handleFlashPick = () => {
    if (isSpinning) return;
    const pool = availableStudents.length > 0 ? availableStudents : allStudents;
    if (pool.length === 0) return;
    if (availableStudents.length === 0 && noRepeat) {
      setCalledNames([]);
    }

    setIsSpinning(true);
    setWinner(null);
    let ticks = 0;
    const maxTicks = 24;

    const runTick = () => {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      setFlashName(candidate);
      if (soundEnabled) playSpinTick();
      ticks++;
      if (ticks < maxTicks) {
        const delay = 55 + Math.pow(ticks / maxTicks, 2) * 230;
        window.setTimeout(runTick, delay);
      } else {
        setIsSpinning(false);
        announceWinner(candidate);
      }
    };
    runTick();
  };

  const handleOpenBox = (boxIdx: number) => {
    if (openedBoxes[boxIdx]) return;
    const pool = availableStudents.length > 0 ? availableStudents : allStudents;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setOpenedBoxes((prev) => ({ ...prev, [boxIdx]: picked }));
    announceWinner(picked);
  };

  const handleOpenRosterEditor = () => {
    setRosterText(allStudents.join('\n'));
    setNewClassName(activeClass);
    setIsEditingRoster(true);
  };

  const handleSaveRoster = () => {
    const cleanClass = newClassName.trim() || activeClass;
    const parsedNames = rosterText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (parsedNames.length === 0) {
      showToast('Vui lòng nhập ít nhất 1 tên học sinh.');
      return;
    }
    setRosters((prev) => ({ ...prev, [cleanClass]: parsedNames }));
    setActiveClass(cleanClass);
    setCalledNames([]);
    setOpenedBoxes({});
    setWinner(null);
    setIsEditingRoster(false);
    showToast(`Đã lưu danh sách ${cleanClass} (${parsedNames.length} học sinh)!`);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs z-[60] flex items-center justify-center p-2 sm:p-5 no-print">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Header */}
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 bg-gradient-to-r from-indigo-700 via-violet-700 to-teal-700 text-white flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 bg-white/15 rounded-xl shrink-0">
              <Users className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-lg truncate">
                Trò Chơi Ngẫu Nhiên Gọi Tên Học Sinh
              </h2>
              <p className="text-[11px] sm:text-xs text-indigo-100 truncate">
                {activeClass} · Còn {availableStudents.length}/{allStudents.length} bạn chưa gọi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
              title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[38px] min-h-[38px] p-2 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Control Toolbar */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeClass}
              onChange={(e) => {
                setActiveClass(e.target.value);
                setCalledNames([]);
                setOpenedBoxes({});
                setWinner(null);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-extrabold text-slate-800 cursor-pointer"
            >
              {Object.keys(rosters).map((cls) => (
                <option key={cls} value={cls}>
                  {cls} ({rosters[cls].length} HS)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleOpenRosterEditor}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-600" /> Nhập / Sửa danh sách lớp
            </button>

            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={noRepeat}
                onChange={(e) => setNoRepeat(e.target.checked)}
                className="rounded text-indigo-600 accent-indigo-600"
              />
              Không gọi lặp lại
            </label>

            {calledNames.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCalledNames([]);
                  setOpenedBoxes({});
                  setWinner(null);
                  showToast('Đã đặt lại vòng gọi tên cho cả lớp!');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Gọi lại từ đầu
              </button>
            )}
          </div>

          {/* 3 Game Mode Switcher */}
          <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setGameMode('wheel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                gameMode === 'wheel' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Disc className="w-3.5 h-3.5" /> Vòng Quay
            </button>
            <button
              type="button"
              onClick={() => setGameMode('boxes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                gameMode === 'boxes' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gift className="w-3.5 h-3.5" /> Hộp Quà
            </button>
            <button
              type="button"
              onClick={() => setGameMode('flash')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                gameMode === 'flash' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> Tia Chớp
            </button>
          </div>
        </div>

        {/* Main Stage */}
        <div className="p-5 overflow-y-auto flex-1">
          {isEditingRoster ? (
            <div className="max-w-xl mx-auto space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Tên lớp học (nhập tên lớp mới để tạo thêm lớp)
                </label>
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="VD: Lớp 4A2"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Danh sách học sinh (mỗi dòng 1 họ tên — dán trực tiếp từ Excel / SMAS)
                </label>
                <textarea
                  rows={10}
                  value={rosterText}
                  onChange={(e) => setRosterText(e.target.value)}
                  className="w-full p-3.5 border border-slate-300 rounded-xl text-sm leading-relaxed"
                  placeholder="Nguyễn Văn A&#10;Trần Thị B&#10;Lê Hoàng C"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingRoster(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveRoster}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Lưu Danh Sách Lớp
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left / Main Game Stage */}
              <div className="lg:col-span-8 flex flex-col items-center justify-center">
                {gameMode === 'wheel' && (
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative flex items-center justify-center">
                      {/* Top Pointer Triangle */}
                      <div
                        className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-0 h-0"
                        style={{
                          borderLeft: '14px solid transparent',
                          borderRight: '14px solid transparent',
                          borderTop: '24px solid #e11d48',
                          filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.3))',
                        }}
                      />
                      <canvas
                        ref={canvasRef}
                        width={350}
                        height={350}
                        onClick={handleSpinWheel}
                        className="w-[260px] h-[260px] sm:w-[350px] sm:h-[350px] max-w-full cursor-pointer rounded-full shadow-lg"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={handleSpinWheel}
                      className="px-7 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-base font-extrabold shadow-md transition active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      {isSpinning ? 'Đang quay vòng quay...' : 'Quay Vòng Quay Gọi Tên!'}
                    </button>
                  </div>
                )}

                {gameMode === 'boxes' && (
                  <div className="w-full space-y-4">
                    <p className="text-center text-sm font-bold text-slate-600">
                      Mời cả lớp chọn 1 hộp quà bí mật để xem bạn nào sẽ tỏa sáng nhé!
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {Array.from({ length: 8 }, (_, idx) => {
                        const revealed = openedBoxes[idx];
                        const boxColors = [
                          'from-emerald-500 to-teal-600',
                          'from-blue-500 to-indigo-600',
                          'from-amber-500 to-orange-600',
                          'from-rose-500 to-pink-600',
                        ];
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleOpenBox(idx)}
                            className={`h-28 rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer shadow-sm ${
                              revealed
                                ? 'bg-amber-50 border-2 border-amber-400 text-slate-900'
                                : `bg-gradient-to-br ${boxColors[idx % boxColors.length]} text-white hover:scale-[1.03]`
                            }`}
                          >
                            {revealed ? (
                              <>
                                <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                                <span className="text-xs font-extrabold text-center leading-tight">
                                  {revealed}
                                </span>
                              </>
                            ) : (
                              <>
                                <Gift className="w-7 h-7" />
                                <span className="text-xs font-extrabold">Hộp Quà #{idx + 1}</span>
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {gameMode === 'flash' && (
                  <div className="w-full max-w-lg flex flex-col items-center gap-5 py-6">
                    <div className="w-full p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-teal-950 text-center border-4 border-amber-400 shadow-xl">
                      <p className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-2">
                        Tia Chớp Gọi Tên · {activeClass}
                      </p>
                      <p className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight min-h-[48px] flex items-center justify-center">
                        {flashName}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={handleFlashPick}
                      className="px-7 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-base font-extrabold shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Zap className="w-5 h-5 text-amber-300" />
                      {isSpinning ? 'Đang chọn ngẫu nhiên...' : 'Bấm Chọn Tia Chớp!'}
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Winner Announcement + Called History */}
              <div className="lg:col-span-4 space-y-4">
                <div
                  className={`p-5 rounded-2xl border-2 text-center space-y-3 transition ${
                    winner
                      ? 'bg-amber-50 border-amber-400 shadow-md'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                    Học Sinh Được Mời
                  </p>
                  {winner ? (
                    <>
                      <p className="text-2xl font-extrabold text-emerald-900">{winner}</p>
                      <p className="text-xs text-amber-900 font-semibold">
                        Xin mời bạn tự tin đứng lên trả lời câu hỏi cùng cả lớp!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          playApplause();
                          speakVietnamese(`Hoan hô bạn ${winner} trả lời xuất sắc quá! Cả lớp vỗ tay khen bạn nào!`);
                        }}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                        Vỗ Tay Khen {winner}
                      </button>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500 py-4">
                      Bấm nút quay hoặc mở hộp quà để chọn ngẫu nhiên một bạn trả lời bài.
                    </p>
                  )}
                </div>

                {/* Called students list */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-700">
                      Đã gọi trong tiết ({calledNames.length})
                    </span>
                    <span className="text-slate-500 font-semibold tabular-nums">
                      Còn {availableStudents.length} HS
                    </span>
                  </div>
                  {calledNames.length === 0 ? (
                    <p className="text-xs text-slate-400">Chưa có bạn nào được gọi.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                      {calledNames.map((n, i) => (
                        <span
                          key={`${n}_${i}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 px-2 py-0.5 rounded-lg"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
