import React, { useState, useRef, useEffect } from 'react';
import { SgkImageItem, SubFolderType, ImageCategory, SubjectId, PrimaryGrade } from '../types/gdtc';
import {
  MULTI_SUBJECT_CURRICULUM_TREE,
  SUBJECTS_MAP,
  SubjectCurriculumFolder,
  SubjectLessonSubItem
} from '../data/multiSubjectData';
import {
  Upload,
  Sparkles,
  Image as ImageIcon,
  CheckCircle,
  Crop,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  BookOpen,
  Folder,
  FolderOpen,
  Check,
  Eraser,
  Layers,
  ArrowRight
} from 'lucide-react';

interface TabScanProps {
  activeSubject: SubjectId;
  onImageExtracted: (item: SgkImageItem) => void;
  onNavigateToGallery: () => void;
  onAnalyzeVision: (item: SgkImageItem) => void;
  onOpenSmartClean: (item: SgkImageItem) => void;
  existingImages?: SgkImageItem[];
  canUseAiVision?: boolean;
}

export const TabScan: React.FC<TabScanProps> = ({
  activeSubject,
  onImageExtracted,
  onNavigateToGallery,
  onAnalyzeVision,
  onOpenSmartClean,
  existingImages = [],
  canUseAiVision = false,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const subjectTree = MULTI_SUBJECT_CURRICULUM_TREE.filter((l) => l.subject === activeSubject);

  const [selectedGrade, setSelectedGrade] = useState<PrimaryGrade>(subjectCfg.defaultGrade);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(subjectTree[0]?.id || '');
  const [selectedFolder, setSelectedFolder] = useState<SubFolderType>('kyThuat');
  const [selectedSubItemName, setSelectedSubItemName] = useState<string>(subjectTree[0]?.subItems[0]?.name || '');
  const [currentPage, setCurrentPage] = useState<number>(subjectTree[0]?.startPage || 8);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const [customPageUrl, setCustomPageUrl] = useState<string | null>(null);

  const [isSelecting, setIsSelecting] = useState<boolean>(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [selectionRect, setSelectionRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cropPreviewUrl, setCropPreviewUrl] = useState<string | null>(null);

  const [itemTitle, setItemTitle] = useState<string>(
    subjectTree[0]?.subItems[0]?.name || `Học liệu SGK ${subjectCfg.name}`
  );
  const [category, setCategory] = useState<ImageCategory>('dong_tac');
  const [caption, setCaption] = useState<string>(
    subjectTree[0]?.subItems[0]?.desc || `Tranh minh họa SGK ${subjectCfg.name} chuẩn GDPT 2018.`
  );
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const imgElementRef = useRef<HTMLImageElement>(null);

  // Sync tree selection when activeSubject changes
  useEffect(() => {
    const cfg = SUBJECTS_MAP[activeSubject];
    const tree = MULTI_SUBJECT_CURRICULUM_TREE.filter((l) => l.subject === activeSubject);
    const defaultLesson = tree.find((l) => l.grade === cfg.defaultGrade) || tree[0];

    setSelectedGrade(defaultLesson?.grade || cfg.defaultGrade);
    setSelectedLessonId(defaultLesson?.id || '');
    setSelectedFolder('kyThuat');
    setCustomPageUrl(null);
    setSelectionRect(null);
    setCropPreviewUrl(null);
    setCurrentPage(defaultLesson?.startPage || 8);
    if (defaultLesson?.subItems[0]) {
      setSelectedSubItemName(defaultLesson.subItems[0].name);
      setItemTitle(`${defaultLesson.subItems[0].name} (SGK ${cfg.name} ${defaultLesson.grade})`);
      setCaption(defaultLesson.subItems[0].desc);
    } else {
      setSelectedSubItemName('');
      setItemTitle(`Minh họa SGK ${cfg.name}`);
      setCaption(`Học liệu bóc tách từ SGK ${cfg.name} (GDPT 2018).`);
    }
  }, [activeSubject]);

  const activeLesson: SubjectCurriculumFolder | undefined =
    subjectTree.find((l) => l.id === selectedLessonId) ||
    subjectTree.find((l) => l.grade === selectedGrade) ||
    subjectTree[0];

  const resolvedPageImage =
    customPageUrl ||
    (activeLesson?.defaultPageImages && activeLesson.defaultPageImages[currentPage]) ||
    (activeLesson?.defaultPageImages && Object.values(activeLesson.defaultPageImages)[0]) ||
    subjectCfg.heroImage;

  const handleSelectLesson = (lesson: SubjectCurriculumFolder) => {
    setSelectedGrade(lesson.grade);
    setSelectedLessonId(lesson.id);
    setCurrentPage(lesson.startPage);
    setCustomPageUrl(null);
    setSelectionRect(null);
    setCropPreviewUrl(null);
    if (lesson.subItems && lesson.subItems.length > 0) {
      const first = lesson.subItems[0];
      setSelectedSubItemName(first.name);
      setItemTitle(`${first.name} (SGK ${subjectCfg.name} ${lesson.grade})`);
      setCaption(first.desc);
    }
  };

  const handleSelectSubFolder = (folder: SubFolderType, pageNum?: number) => {
    setSelectedFolder(folder);
    if (pageNum) setCurrentPage(pageNum);
    if (folder === 'khoiDong' || folder === 'troChoiKhoiDong') {
      setCategory('tro_choi_khoi_dong');
      setItemTitle(`${subjectCfg.folderLabels.khoiDong} · ${activeLesson?.lessonName || subjectCfg.name}`);
      setCaption(`Hình ảnh khởi động trực quan môn ${subjectCfg.name} Khối ${selectedGrade}.`);
    } else if (folder === 'kyThuat') {
      setCategory('dong_tac');
      setItemTitle(`${subjectCfg.folderLabels.kyThuat} · ${activeLesson?.lessonName || subjectCfg.name}`);
      setCaption(`Tranh minh họa trọng tâm kiến thức SGK ${subjectCfg.name} Khối ${selectedGrade}.`);
    } else if (folder === 'luyenTap') {
      setCategory('tap_luyen');
      setItemTitle(`${subjectCfg.folderLabels.luyenTap} · Khối ${selectedGrade}`);
      setCaption(`Sơ đồ thực hành và thảo luận nhóm môn ${subjectCfg.name}.`);
    } else {
      setCategory('van_dung');
      setItemTitle(`${subjectCfg.folderLabels.vanDung} · Khối ${selectedGrade}`);
      setCaption(`Học liệu vận dụng thực tế đời sống môn ${subjectCfg.name}.`);
    }
  };

  const handleSelectSubItem = (sub: SubjectLessonSubItem) => {
    setSelectedSubItemName(sub.name);
    setCurrentPage(sub.page);
    setItemTitle(`${sub.name} (Trang ${sub.page} · Khối ${selectedGrade})`);
    setCaption(sub.desc);
    if (sub.name.toLowerCase().includes('khởi động') || sub.name.toLowerCase().includes('trò chơi')) {
      setSelectedFolder('khoiDong');
      setCategory('tro_choi_khoi_dong');
    } else if (sub.name.toLowerCase().includes('luyện tập') || sub.name.toLowerCase().includes('thực hành')) {
      setSelectedFolder('luyenTap');
      setCategory('tap_luyen');
    } else {
      setSelectedFolder('kyThuat');
      setCategory('dong_tac');
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pageContainerRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = pageContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setIsSelecting(true);
    setStartPos({ x, y });
    setSelectionRect({ x, y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSelecting || !startPos || !pageContainerRef.current) return;
    const rect = pageContainerRef.current.getBoundingClientRect();
    const currentX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const currentY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

    const x = Math.min(startPos.x, currentX);
    const y = Math.min(startPos.y, currentY);
    const w = Math.abs(currentX - startPos.x);
    const h = Math.abs(currentY - startPos.y);

    setSelectionRect({ x, y, w, h });
  };

  const handlePointerUp = () => {
    if (!isSelecting) return;
    setIsSelecting(false);

    if (selectionRect && selectionRect.w > 25 && selectionRect.h > 25 && imgElementRef.current) {
      try {
        const img = imgElementRef.current;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx && img.clientWidth > 0 && img.clientHeight > 0) {
          const naturalW = img.naturalWidth || img.width;
          const naturalH = img.naturalHeight || img.height;
          const scaleX = naturalW / img.clientWidth;
          const scaleY = naturalH / img.clientHeight;

          canvas.width = Math.max(1, selectionRect.w * scaleX);
          canvas.height = Math.max(1, selectionRect.h * scaleY);

          ctx.drawImage(
            img,
            selectionRect.x * scaleX,
            selectionRect.y * scaleY,
            selectionRect.w * scaleX,
            selectionRect.h * scaleY,
            0,
            0,
            canvas.width,
            canvas.height
          );
          setCropPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
        }
      } catch (err) {
        console.warn('Canvas crop fallback:', err);
        setCropPreviewUrl(resolvedPageImage);
      }
    }
  };

  const handleSaveToGallery = () => {
    const finalImgUrl = cropPreviewUrl || resolvedPageImage;
    const newItem: SgkImageItem = {
      id: `sgk_${activeSubject}_${Date.now()}`,
      subject: activeSubject,
      title: itemTitle || `Học liệu Trang ${currentPage} SGK ${subjectCfg.name} ${selectedGrade}`,
      grade: String(selectedGrade),
      topicId: activeLesson?.topic,
      topicTitle: activeLesson?.topic,
      lessonId: activeLesson?.id,
      lessonTitle: activeLesson?.lessonName,
      folder: selectedFolder,
      page: currentPage,
      category,
      imgUrl: finalImgUrl,
      caption: caption || `Hình ảnh bóc tách từ SGK ${subjectCfg.name} Khối ${selectedGrade} Trang ${currentPage}`,
      selected: false,
      createdAt: Date.now()
    };

    onImageExtracted(newItem);
    setSaveSuccessMsg(`Đã lưu "${newItem.title}" vào Thư Viện Ảnh (${subjectCfg.name})!`);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCustomPageUrl(reader.result as string);
      setItemTitle(`Ảnh SGK ${subjectCfg.name}: ${file.name.replace(/\.[^/.]+$/, '')}`);
    };
    reader.readAsDataURL(file);
  };

  const gradeLessons = subjectTree.filter((l) => l.grade === selectedGrade);
  const lessonImages = existingImages.filter(
    (i) =>
      String(i.grade) === String(selectedGrade) &&
      (!activeLesson ||
        i.lessonId === activeLesson.id ||
        (i.title && i.title.toLowerCase().includes(activeLesson.lessonName.toLowerCase().slice(0, 12))))
  );

  return (
    <div className="space-y-4">
      {/* Top Banner Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${subjectCfg.accentBg} text-white flex items-center justify-center shadow-xs`}>
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              1. Quét & Bóc Tách SGK {subjectCfg.name} Theo Đơn Vị Bài Học (GDPT 2018)
            </h2>
            <p className="text-xs text-slate-500">
              Duyệt cây bài học bộ sách Kết nối tri thức, rê chuột kéo chọn vùng tranh/tư liệu trực tiếp và lưu vào thư viện.
            </p>
          </div>
        </div>

        {/* Grade Selector & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            {subjectCfg.grades.map((g) => (
              <button
                key={g}
                onClick={() => {
                  setSelectedGrade(g);
                  const firstOfGrade = subjectTree.find((l) => l.grade === g);
                  if (firstOfGrade) handleSelectLesson(firstOfGrade);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  selectedGrade === g
                    ? `${subjectCfg.accentBg} text-white shadow-xs`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khối {g}
              </button>
            ))}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*,application/pdf"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-slate-300 shadow-xs whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" /> Mở File SGK
          </button>
          <button
            onClick={onNavigateToGallery}
            className={`px-3.5 py-1.5 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap`}
          >
            Thư Viện Ảnh ({existingImages.length}) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3-Column Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* COLUMN 1: CÂY THƯ MỤC SGK */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-3">
          <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wide">
              <FolderOpen className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} />
              SGK {subjectCfg.shortName} (Khối {selectedGrade})
            </h3>
            <span className="text-[10px] text-slate-600 font-bold bg-slate-100 px-2 py-0.5 rounded-md">
              KNTT
            </span>
          </div>

          <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
            {gradeLessons.map((lesson) => {
              const isLessonActive = activeLesson?.id === lesson.id;
              return (
                <div
                  key={lesson.id}
                  className={`rounded-xl border transition ${
                    isLessonActive
                      ? `${subjectCfg.accentBorder} ${subjectCfg.accentSoftBg} shadow-xs`
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="px-3 pt-2.5 pb-1">
                    <span className={`text-[10px] font-bold ${subjectCfg.accentText} tracking-wider block uppercase`}>
                      {lesson.topic}
                    </span>
                    <button
                      onClick={() => handleSelectLesson(lesson)}
                      className="text-left font-bold text-xs text-slate-900 hover:text-blue-600 mt-0.5 flex items-start gap-1"
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                      <span>{lesson.lessonName}</span>
                    </button>
                  </div>

                  {isLessonActive && (
                    <div className="px-3 pb-3 pt-1 space-y-1 text-xs">
                      <button
                        onClick={() => handleSelectSubFolder('khoiDong', lesson.startPage)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between transition ${
                          selectedFolder === 'khoiDong'
                            ? `${subjectCfg.accentBg} text-white font-bold`
                            : 'text-slate-700 hover:bg-white/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Folder className="w-3.5 h-3.5 shrink-0" /> 1. {subjectCfg.folderLabels.khoiDong}
                        </span>
                        <span className="text-[10px] opacity-80 shrink-0">P.{lesson.startPage}</span>
                      </button>

                      <div className="space-y-0.5">
                        <button
                          onClick={() => handleSelectSubFolder('kyThuat', lesson.startPage)}
                          className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between transition ${
                            selectedFolder === 'kyThuat'
                              ? `${subjectCfg.accentBg} text-white font-bold`
                              : 'text-slate-700 hover:bg-white/80'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <Folder className="w-3.5 h-3.5 shrink-0" /> 2. {subjectCfg.folderLabels.kyThuat}
                          </span>
                          <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded font-bold shrink-0">
                            ({lesson.subItems.length})
                          </span>
                        </button>

                        <div className="pl-3 pr-1 py-1 space-y-1 border-l-2 border-slate-300 ml-3">
                          {lesson.subItems.map((sub) => {
                            const isSubActive = selectedSubItemName === sub.name;
                            return (
                              <button
                                key={sub.name}
                                onClick={() => handleSelectSubItem(sub)}
                                className={`w-full text-left px-2 py-1 rounded-md text-[11px] flex items-center justify-between transition ${
                                  isSubActive
                                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                                    : 'text-slate-600 hover:bg-white/70'
                                }`}
                              >
                                <span className="truncate pr-1">• {sub.name}</span>
                                <span className="text-[10px] text-slate-400 shrink-0">P.{sub.page}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={() => handleSelectSubFolder('luyenTap', lesson.endPage - 1)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between transition ${
                          selectedFolder === 'luyenTap'
                            ? `${subjectCfg.accentBg} text-white font-bold`
                            : 'text-slate-700 hover:bg-white/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Folder className="w-3.5 h-3.5 shrink-0" /> 3. {subjectCfg.folderLabels.luyenTap}
                        </span>
                        <span className="text-[10px] opacity-80 shrink-0">P.{Math.max(lesson.startPage, lesson.endPage - 1)}</span>
                      </button>

                      <button
                        onClick={() => handleSelectSubFolder('vanDung', lesson.endPage)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between transition ${
                          selectedFolder === 'vanDung'
                            ? `${subjectCfg.accentBg} text-white font-bold`
                            : 'text-slate-700 hover:bg-white/80'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Folder className="w-3.5 h-3.5 shrink-0" /> 4. {subjectCfg.folderLabels.vanDung}
                        </span>
                        <span className="text-[10px] opacity-80 shrink-0">P.{lesson.endPage}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUMN 2: KHUNG TRANG SÁCH & BÓC TÁCH */}
        <div className="lg:col-span-6 bg-slate-900 rounded-2xl border border-slate-700 p-3 shadow-md flex flex-col">
          <div className="bg-slate-800/90 text-white px-3 py-2 rounded-xl mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-400">Trang SGK:</span>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2 py-0.5 bg-slate-700 hover:bg-slate-600 rounded text-[11px]"
              >
                ◀ Trước
              </button>
              <span className="font-extrabold text-blue-300 px-1.5">{currentPage}</span>
              <button
                onClick={() => setCurrentPage((p) => p + 1)}
                className="px-2 py-0.5 bg-slate-700 hover:bg-slate-600 rounded text-[11px]"
              >
                Sau ▶
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoomLevel((z) => Math.max(75, z - 15))}
                className="p-1 hover:bg-slate-700 rounded text-slate-300"
                title="Thu nhỏ"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-slate-400">{zoomLevel}%</span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(200, z + 15))}
                className="p-1 hover:bg-slate-700 rounded text-slate-300"
                title="Phóng to"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setSelectionRect(null);
                  setCropPreviewUrl(null);
                }}
                className="p-1 hover:bg-slate-700 rounded text-slate-300 ml-1"
                title="Hủy vùng chọn"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative bg-slate-950 rounded-xl overflow-auto flex items-center justify-center p-2.5 sm:p-3 min-h-[340px] sm:min-h-[540px]">
            <div
              ref={pageContainerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
              className="relative bg-white shadow-2xl rounded-sm cursor-crosshair select-none touch-none transition-transform duration-100 w-full max-w-[460px]"
            >
              <div className="w-full p-3.5 sm:p-5 text-slate-900 bg-[#fdfdfc] border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                  <span className={`text-[11px] font-extrabold uppercase ${subjectCfg.accentText}`}>
                    SGK {subjectCfg.name} · Lớp {selectedGrade}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {activeLesson?.weekRange || 'GDPT 2018'}
                  </span>
                </div>

                {activeLesson && (
                  <div className="mb-3">
                    <p className="text-[10px] font-bold uppercase text-slate-500">{activeLesson.topic}</p>
                    <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
                      {activeLesson.lessonName}
                    </h4>
                  </div>
                )}

                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    ref={imgElementRef}
                    src={resolvedPageImage}
                    alt={`Trang ${currentPage} SGK ${subjectCfg.name} Lớp ${selectedGrade}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-contain pointer-events-none"
                  />
                </div>

                {activeLesson && activeLesson.keyActivities.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 text-[11px] text-slate-700 space-y-1">
                    <p className="font-bold text-slate-900">Hoạt động trọng tâm trên trang sách:</p>
                    {activeLesson.keyActivities.map((act, i) => (
                      <p key={i} className="leading-snug">• {act}</p>
                    ))}
                  </div>
                )}

                <div className="flex justify-center mt-3">
                  <span className="px-3 py-0.5 bg-amber-400 text-slate-900 font-extrabold text-xs rounded-md shadow-xs">
                    Trang {currentPage}
                  </span>
                </div>
              </div>

              {selectionRect && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${selectionRect.x}px`,
                    top: `${selectionRect.y}px`,
                    width: `${selectionRect.w}px`,
                    height: `${selectionRect.h}px`,
                  }}
                  className="border-2 border-dashed border-blue-500 bg-blue-500/20 pointer-events-none z-20 flex items-start justify-end p-1"
                >
                  <span className="bg-blue-600 text-white text-[9px] font-bold px-1 rounded shadow-xs">
                    {Math.round(selectionRect.w)} × {Math.round(selectionRect.h)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 text-center mt-2 italic">
            Kéo chuột chọn vùng tranh minh họa / lược đồ / bản nhạc trên trang sách để bóc tách và phân tích bằng AI Vision.
          </p>
        </div>

        {/* COLUMN 3: THÔNG TIN BÓC TÁCH */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 border-b pb-2">
              <Crop className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} />
              Thông Tin Vùng Bóc Tách
            </h3>

            <div className="relative bg-slate-50 border border-slate-200 rounded-xl p-2 flex items-center justify-center min-h-[135px] overflow-hidden">
              {cropPreviewUrl ? (
                <img
                  src={cropPreviewUrl}
                  alt="Vùng cắt xem trước"
                  referrerPolicy="no-referrer"
                  className="max-h-32 object-contain rounded border shadow-xs"
                />
              ) : (
                <div className="text-center p-3">
                  <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-500">
                    Kéo chọn vùng tranh trên trang sách hoặc lưu nguyên trang SGK.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="font-bold text-slate-700 text-[11px] block mb-0.5">
                  Tên Hình Ảnh / Tư Liệu:
                </label>
                <input
                  type="text"
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 text-[11px] block mb-0.5">
                    Khối Lớp:
                  </label>
                  <select
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(Number(e.target.value) as PrimaryGrade)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white"
                  >
                    {subjectCfg.grades.map((g) => (
                      <option key={g} value={g}>Khối {g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 text-[11px] block mb-0.5">
                    Trang SGK:
                  </label>
                  <input
                    type="number"
                    value={currentPage}
                    onChange={(e) => setCurrentPage(Number(e.target.value))}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 text-[11px] block mb-0.5">
                  Phân Loại Học Liệu:
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ImageCategory)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white"
                >
                  <option value="tro_choi_khoi_dong">{subjectCfg.categoryLabels.tro_choi_khoi_dong}</option>
                  <option value="dong_tac">{subjectCfg.categoryLabels.dong_tac}</option>
                  <option value="tap_luyen">{subjectCfg.categoryLabels.tap_luyen}</option>
                  <option value="tro_choi">{subjectCfg.categoryLabels.tro_choi}</option>
                  <option value="van_dung">{subjectCfg.categoryLabels.van_dung}</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 text-[11px] block mb-0.5">
                  Chú Thích Sư Phạm:
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-2.5 py-1 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-[11px]"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <button
                onClick={handleSaveToGallery}
                className={`w-full py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs`}
              >
                <Check className="w-4 h-4" /> Lưu Vào Thư Viện Ảnh
              </button>

              <div className={`grid ${canUseAiVision ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                {canUseAiVision && (
                  <button
                    onClick={() => {
                      const tempItem: SgkImageItem = {
                        id: `temp_${Date.now()}`,
                        subject: activeSubject,
                        title: itemTitle,
                        grade: String(selectedGrade),
                        page: currentPage,
                        category,
                        imgUrl: cropPreviewUrl || resolvedPageImage,
                        caption
                      };
                      onAnalyzeVision(tempItem);
                    }}
                    className="py-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> AI Vision
                  </button>
                )}

                <button
                  onClick={() => {
                    const tempItem: SgkImageItem = {
                      id: `temp_${Date.now()}`,
                      subject: activeSubject,
                      title: itemTitle,
                      grade: String(selectedGrade),
                      page: currentPage,
                      category,
                      imgUrl: cropPreviewUrl || resolvedPageImage,
                      caption
                    };
                    onOpenSmartClean(tempItem);
                  }}
                  className="py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center justify-center gap-1"
                >
                  <Eraser className="w-3 h-3" /> Làm Sạch Nền
                </button>
              </div>

              {saveSuccessMsg && (
                <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] rounded-lg font-medium flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  {saveSuccessMsg}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <h4 className="font-bold text-slate-800 text-xs flex items-center justify-between border-b pb-2 mb-2">
              <span className="flex items-center gap-1.5">
                <Layers className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} />
                Học Liệu Khối {selectedGrade} ({lessonImages.length})
              </span>
            </h4>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {lessonImages.length === 0 ? (
                <p className="text-[11px] text-slate-400 text-center py-4">
                  Chưa có ảnh gắn cho bài này. Hãy chọn vùng trên trang sách và nhấn Lưu.
                </p>
              ) : (
                lessonImages.map((img) => (
                  <div
                    key={img.id}
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white flex items-center gap-2.5 transition"
                  >
                    <img
                      src={img.imgUrl}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain bg-white rounded-lg border p-0.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 text-[11px] truncate">{img.title}</p>
                      <p className="text-[10px] text-slate-500">Trang {img.page || 1} · Khối {img.grade}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
