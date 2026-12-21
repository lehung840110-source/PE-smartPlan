import React, { useState, useEffect } from 'react';
import { SgkImageItem, SubjectId } from '../types/gdtc';
import { MULTI_SUBJECT_CURRICULUM_TREE, SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  Images,
  Search,
  Sparkles,
  Eraser,
  PlusCircle,
  LayoutGrid,
  ListTree,
  BookOpen,
  Folder,
  FileJson,
  RefreshCw,
  Trash2
} from 'lucide-react';

interface TabImageLibraryProps {
  activeSubject: SubjectId;
  images: SgkImageItem[];
  setImages: React.Dispatch<React.SetStateAction<SgkImageItem[]>>;
  onOpenSelectCellModal: (image: SgkImageItem) => void;
  onAnalyzeVision: (image: SgkImageItem) => void;
  onOpenSmartClean: (image: SgkImageItem) => void;
  showToast: (msg: string) => void;
  onSyncSubjectImages?: () => void;
  canUseAiVision?: boolean;
}

export const TabImageLibrary: React.FC<TabImageLibraryProps> = ({
  activeSubject,
  images,
  setImages,
  onOpenSelectCellModal,
  onAnalyzeVision,
  onOpenSmartClean,
  showToast,
  onSyncSubjectImages,
  canUseAiVision = false,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const subjectLessons = MULTI_SUBJECT_CURRICULUM_TREE.filter((l) => l.subject === activeSubject);

  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLessonFilter, setSelectedLessonFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'byLesson' | 'grid'>('grid');

  useEffect(() => {
    setSelectedGrade('all');
    setSelectedCategory('all');
    setSelectedLessonFilter('all');
    setSearchQuery('');
  }, [activeSubject]);

  const handleCleanDuplicates = () => {
    const seen = new Set<string>();
    let removed = 0;
    setImages((prev) => {
      const next: SgkImageItem[] = [];
      prev.forEach((img) => {
        if (img.subject !== activeSubject) {
          next.push(img);
          return;
        }
        const key = `${img.subject}_${img.grade}_${img.title.toLowerCase().trim()}`;
        if (!seen.has(key) && !seen.has(img.id)) {
          seen.add(key);
          seen.add(img.id);
          next.push(img);
        } else {
          removed++;
        }
      });
      return next;
    });

    if (removed > 0) {
      showToast(`Đã dọn dẹp ${removed} ảnh trùng lặp trong thư viện ${subjectCfg.name}!`);
    } else {
      showToast(`Thư viện ${subjectCfg.name} rất gọn gàng, không có ảnh trùng lặp!`);
    }
  };

  const handleDeleteImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
    showToast('Đã xóa ảnh khỏi thư viện!');
  };

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(images, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `thu_vien_sgk_${activeSubject}_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(`Đã xuất file JSON thư viện ảnh môn ${subjectCfg.name}!`);
  };

  const filteredImages = images.filter((img) => {
    if (selectedGrade !== 'all' && String(img.grade) !== selectedGrade) return false;
    if (selectedCategory !== 'all' && img.category !== selectedCategory) return false;
    if (selectedLessonFilter !== 'all') {
      const matchLesson =
        img.lessonId === selectedLessonFilter ||
        (img.lessonTitle && img.lessonTitle.toLowerCase().includes(selectedLessonFilter.toLowerCase())) ||
        (img.title && img.title.toLowerCase().includes(selectedLessonFilter.toLowerCase()));
      if (!matchLesson) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (img.title || '').toLowerCase().includes(q) ||
        (img.caption || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const lessonsToDisplay = subjectLessons.filter((l) => {
    if (selectedGrade !== 'all' && String(l.grade) !== selectedGrade) return false;
    if (selectedLessonFilter !== 'all' && l.id !== selectedLessonFilter) return false;
    return true;
  });

  const matchedIdsInLessons = new Set<string>();
  const lessonGroups = lessonsToDisplay.map((lesson) => {
    const lessonImgs = filteredImages.filter((img) => {
      const matches =
        img.lessonId === lesson.id ||
        (String(img.grade) === String(lesson.grade) &&
          img.title?.toLowerCase().includes(lesson.lessonName.toLowerCase().slice(0, 12)));
      if (matches) matchedIdsInLessons.add(img.id);
      return matches;
    });
    return { lesson, lessonImgs };
  });

  const ungroupedImages = filteredImages.filter((img) => !matchedIdsInLessons.has(img.id));

  return (
    <div className="space-y-5">
      {/* Top Banner Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Images className={`w-5 h-5 ${subjectCfg.accentText}`} />
            2. Thư Viện Học Liệu Hình Ảnh · {subjectCfg.name} ({filteredImages.length}/{images.length} ảnh)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Phân loại theo cây chương trình GDPT 2018: <strong className="text-slate-700">Khối lớp · Chủ đề · Bài học · Tranh SGK · Sơ đồ tổ chức</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSyncSubjectImages && (
            <button
              onClick={onSyncSubjectImages}
              className={`px-3 py-1.5 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Nạp Bộ Học Liệu Chuẩn ({subjectCfg.shortName})
            </button>
          )}

          <button
            onClick={handleExportJson}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-slate-200 whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-blue-600" />
            Xuất JSON
          </button>

          <button
            onClick={handleCleanDuplicates}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-slate-200 whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5 text-amber-600" />
            Dọn Trùng Lặp
          </button>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'grid'
                  ? `${subjectCfg.accentBg} text-white shadow-xs`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Lưới Toàn Bộ
            </button>
            <button
              onClick={() => setViewMode('byLesson')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'byLesson'
                  ? `${subjectCfg.accentBg} text-white shadow-xs`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListTree className="w-3.5 h-3.5" /> Theo Đơn Vị Bài
            </button>
          </div>
        </div>
      </div>

      {/* Grade Quick Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1">
          <BookOpen className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} /> Chọn Khối Lớp:
        </span>
        <button
          onClick={() => { setSelectedGrade('all'); setSelectedLessonFilter('all'); }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
            selectedGrade === 'all'
              ? `${subjectCfg.accentBg} text-white shadow-xs`
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          Tất Cả Khối ({images.length})
        </button>
        {subjectCfg.grades.map((g) => {
          const gCount = images.filter((i) => String(i.grade) === String(g)).length;
          return (
            <button
              key={g}
              onClick={() => { setSelectedGrade(String(g)); setSelectedLessonFilter('all'); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                selectedGrade === String(g)
                  ? `${subjectCfg.accentBg} text-white shadow-xs`
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Khối {g} ({gCount})
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Tìm tranh SGK, sơ đồ lớp học môn ${subjectCfg.name}...`}
            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold text-slate-500">Đơn vị bài:</span>
          <select
            value={selectedLessonFilter}
            onChange={(e) => setSelectedLessonFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs bg-white font-medium max-w-[260px] truncate"
          >
            <option value="all">Tất cả Bài học</option>
            {subjectLessons
              .filter((l) => selectedGrade === 'all' || String(l.grade) === selectedGrade)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  Khối {l.grade}: {l.lessonName}
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold text-slate-500">Thể loại:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs bg-white font-medium"
          >
            <option value="all">Tất cả Thể loại</option>
            <option value="tro_choi_khoi_dong">{subjectCfg.categoryLabels.tro_choi_khoi_dong}</option>
            <option value="dong_tac">{subjectCfg.categoryLabels.dong_tac}</option>
            <option value="tap_luyen">{subjectCfg.categoryLabels.tap_luyen}</option>
            <option value="tro_choi">{subjectCfg.categoryLabels.tro_choi}</option>
            <option value="van_dung">{subjectCfg.categoryLabels.van_dung}</option>
          </select>
        </div>
      </div>

      {/* VIEW MODE 1: THEO ĐƠN VỊ BÀI */}
      {viewMode === 'byLesson' ? (
        <div className="space-y-6">
          {lessonGroups.map(({ lesson, lessonImgs }) => (
            <div key={lesson.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className={`w-8 h-8 rounded-xl ${subjectCfg.accentBg} text-white font-black text-xs flex items-center justify-center shadow-xs`}>
                    K{lesson.grade}
                  </span>
                  <div>
                    <span className={`text-[10px] font-bold ${subjectCfg.accentText} uppercase tracking-wider block`}>
                      {lesson.topic} · {lesson.weekRange}
                    </span>
                    <h3 className="font-extrabold text-slate-900 text-sm">{lesson.lessonName}</h3>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]">
                  {lessonImgs.length} học liệu hình ảnh
                </span>
              </div>

              <div className="p-5">
                {lessonImgs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    Chưa có ảnh gắn trực tiếp cho đơn vị bài này. Bạn có thể bóc tách thêm từ Tab 1.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {lessonImgs.map((img) => renderImageCard(img))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {ungroupedImages.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Folder className="w-4 h-4 text-amber-500" />
                  Học Liệu Dùng Chung & Ảnh Mới Bóc Tách ({ungroupedImages.length})
                </h3>
              </div>
              <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {ungroupedImages.map((img) => renderImageCard(img))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* VIEW MODE 2: LƯỚI TOÀN BỘ */
        filteredImages.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs">
            Không tìm thấy hình ảnh nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredImages.map((img) => renderImageCard(img))}
          </div>
        )
      )}
    </div>
  );

  function renderImageCard(img: SgkImageItem) {
    return (
      <div
        key={img.id}
        className="bg-white border border-slate-200 rounded-2xl p-2.5 shadow-xs hover:shadow-md transition flex flex-col justify-between group"
      >
        <div>
          <div className="relative bg-slate-50 rounded-xl p-2 mb-2 flex items-center justify-center min-h-[130px] border border-slate-100 overflow-hidden">
            <img
              src={img.imgUrl}
              alt={img.title}
              referrerPolicy="no-referrer"
              className="max-h-28 object-contain transition duration-200 group-hover:scale-105 rounded"
            />
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-slate-900/75 text-white text-[9px] font-bold rounded-md">
              K{img.grade}
            </span>
            {img.page && (
              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-amber-500 text-white text-[9px] font-bold rounded-md">
                P.{img.page}
              </span>
            )}
          </div>
          <h4 className="font-bold text-slate-800 text-[11px] line-clamp-2 leading-tight mb-1" title={img.title}>
            {img.title}
          </h4>
          <p className="text-[10px] text-slate-500 line-clamp-1">{img.caption}</p>
        </div>

        <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-col gap-1">
          <button
            onClick={() => onOpenSelectCellModal(img)}
            className="w-full py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg text-[10px] font-semibold transition flex items-center justify-center gap-1"
          >
            <PlusCircle className="w-3 h-3" /> Chèn Vào Kế Hoạch
          </button>
          <div className={`grid ${canUseAiVision ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
            {canUseAiVision && (
              <button
                onClick={() => onAnalyzeVision(img)}
                className="py-1 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg text-[9px] font-medium transition flex items-center justify-center gap-0.5"
                title="Phân tích bằng Gemini Vision"
              >
                <Sparkles className="w-2.5 h-2.5" /> Vision
              </button>
            )}
            <button
              onClick={() => onOpenSmartClean(img)}
              className="py-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-lg text-[9px] font-medium transition flex items-center justify-center gap-0.5"
              title="Làm sạch nền ảnh"
            >
              <Eraser className="w-2.5 h-2.5" /> Sạch
            </button>
            <button
              onClick={() => handleDeleteImage(img.id)}
              className="py-1 bg-slate-100 hover:bg-red-600 text-slate-500 hover:text-white rounded-lg text-[9px] font-medium transition flex items-center justify-center"
              title="Xóa ảnh"
            >
              <Trash2 className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }
};
