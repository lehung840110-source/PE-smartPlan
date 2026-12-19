import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  Filter,
  Layers,
  Sparkles,
  BookOpen,
  Gamepad2,
  Users2,
  Flame,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { SgkImageItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';

export type ImageClassificationCategory = 'dong_tac' | 'tro_choi_kd' | 'tro_choi_vd' | 'luyen_tap';
export type PickerGradeFilter = 'all' | '1' | '2' | '3' | '4' | '5';

export interface ClassifiedImageInfo {
  category: ImageClassificationCategory;
  categoryLabel: string;
  grade: '1' | '2' | '3' | '4' | '5' | 'chung';
  badgeBg: string;
  badgeBorder: string;
}

export function classifyImageItem(img: SgkImageItem, activeSubject?: SubjectId): ClassifiedImageInfo {
  const t = (img.title || '').toLowerCase();
  const c = (img.caption || '').toLowerCase();
  const cat = (img.category || '').toLowerCase();
  const folder = (img.folder || '').toLowerCase();
  const id = (img.id || '').toLowerCase();
  const lTitle = (img.lessonTitle || '').toLowerCase();

  const subjectCfg = activeSubject ? SUBJECTS_MAP[activeSubject] : undefined;

  // 1. Determine Grade (1–5)
  let grade: '1' | '2' | '3' | '4' | '5' | 'chung' = 'chung';
  for (const g of ['1', '2', '3', '4', '5'] as const) {
    if (
      String(img.grade) === g ||
      id.includes(`k${g}`) ||
      t.includes(`lớp ${g}`) ||
      t.includes(`khối ${g}`) ||
      lTitle.includes(`lớp ${g}`)
    ) {
      grade = g;
      break;
    }
  }

  // 2. Determine Category
  if (
    cat === 'tro_choi_khoi_dong' ||
    cat === 'khoi_dong' ||
    folder === 'trochoikhoidong' ||
    folder === 'khoidong' ||
    t.includes('khởi động')
  ) {
    return {
      category: 'tro_choi_kd',
      categoryLabel: subjectCfg?.categoryLabels.tro_choi_khoi_dong || 'Khởi động / Quan sát',
      grade,
      badgeBg: 'bg-amber-50 text-amber-800',
      badgeBorder: 'border-amber-200'
    };
  }

  if (
    cat === 'tap_luyen' ||
    folder === 'luyentap' ||
    t.includes('luyện tập') ||
    t.includes('thực hành') ||
    t.includes('sơ đồ')
  ) {
    return {
      category: 'luyen_tap',
      categoryLabel: subjectCfg?.categoryLabels.tap_luyen || 'Luyện tập / Sơ đồ nhóm',
      grade,
      badgeBg: 'bg-emerald-50 text-emerald-800',
      badgeBorder: 'border-emerald-200'
    };
  }

  if (
    cat === 'tro_choi' ||
    cat === 'van_dung' ||
    folder === 'trochoi' ||
    folder === 'vandung' ||
    t.includes('trò chơi') ||
    t.includes('vận dụng') ||
    c.includes('trò chơi')
  ) {
    return {
      category: 'tro_choi_vd',
      categoryLabel: subjectCfg?.categoryLabels.tro_choi || 'Trò chơi & Vận dụng',
      grade,
      badgeBg: 'bg-purple-50 text-purple-800',
      badgeBorder: 'border-purple-200'
    };
  }

  return {
    category: 'dong_tac',
    categoryLabel: subjectCfg?.categoryLabels.dong_tac || 'Tranh / Tư liệu SGK',
    grade,
    badgeBg: 'bg-blue-50 text-blue-800',
    badgeBorder: 'border-blue-200'
  };
}

export interface ClassifiedImagePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: SgkImageItem[];
  activeSubject?: SubjectId;
  initialGrade?: PickerGradeFilter;
  initialCategory?: 'all' | ImageClassificationCategory;
  targetInfo?: {
    grade?: number;
    lessonTitle?: string;
    rowName?: string;
    rowIndex?: number;
  };
  onSelectImage: (imgUrl: string, imgTitle: string) => void;
}

export const ClassifiedImagePickerModal: React.FC<ClassifiedImagePickerModalProps> = ({
  isOpen,
  onClose,
  images,
  activeSubject = 'am_nhac',
  initialGrade = 'all',
  initialCategory = 'all',
  targetInfo,
  onSelectImage
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const [gradeFilter, setGradeFilter] = useState<PickerGradeFilter>(initialGrade);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ImageClassificationCategory>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (initialGrade && initialGrade !== 'all') {
        setGradeFilter(initialGrade);
      } else if (targetInfo?.grade) {
        setGradeFilter(String(targetInfo.grade) as PickerGradeFilter);
      } else {
        setGradeFilter('all');
      }

      if (initialCategory && initialCategory !== 'all') {
        setCategoryFilter(initialCategory);
      } else {
        setCategoryFilter('all');
      }
      setSearchQuery('');
    }
  }, [isOpen, initialGrade, initialCategory, targetInfo]);

  const classifiedImages = useMemo(() => {
    return images.map((img) => ({
      ...img,
      meta: classifyImageItem(img, activeSubject)
    }));
  }, [images, activeSubject]);

  const counts = useMemo(() => {
    const currentGradeImages =
      gradeFilter === 'all'
        ? classifiedImages
        : classifiedImages.filter((img) => img.meta.grade === gradeFilter || img.meta.grade === 'chung');

    return {
      all: currentGradeImages.length,
      dong_tac: currentGradeImages.filter((i) => i.meta.category === 'dong_tac').length,
      tro_choi_kd: currentGradeImages.filter((i) => i.meta.category === 'tro_choi_kd').length,
      tro_choi_vd: currentGradeImages.filter((i) => i.meta.category === 'tro_choi_vd').length,
      luyen_tap: currentGradeImages.filter((i) => i.meta.category === 'luyen_tap').length,
      total: classifiedImages.length
    };
  }, [classifiedImages, gradeFilter]);

  const filteredImages = useMemo(() => {
    return classifiedImages.filter((img) => {
      if (gradeFilter !== 'all' && img.meta.grade !== gradeFilter && img.meta.grade !== 'chung') {
        return false;
      }
      if (categoryFilter !== 'all' && img.meta.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          (img.title || '').toLowerCase().includes(q) ||
          (img.caption || '').toLowerCase().includes(q) ||
          (img.lessonTitle || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [classifiedImages, gradeFilter, categoryFilter, searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-4 sm:p-5 shadow-2xl border border-slate-200 space-y-3.5 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-slate-200 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 ${subjectCfg.accentBg} text-white rounded-xl shadow-xs`}>
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                Chọn Hình Ảnh SGK & Sơ Đồ · Môn {subjectCfg.name}
              </h3>
              <p className="text-xs text-slate-500">
                {targetInfo ? (
                  <span>
                    Đang chèn cho:{' '}
                    <strong className={subjectCfg.accentText}>
                      {targetInfo.grade ? `Khối ${targetInfo.grade}` : ''}
                      {targetInfo.rowName ? ` · ${targetInfo.rowName}` : ''}
                    </strong>
                    {targetInfo.lessonTitle ? ` (${targetInfo.lessonTitle})` : ''}
                  </span>
                ) : (
                  `Chọn tranh minh họa và sơ đồ lớp học môn ${subjectCfg.name} để chèn vào giáo án`
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            title="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="space-y-2.5 shrink-0 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Khối Lớp:
              </span>
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 flex-wrap">
                <button
                  onClick={() => setGradeFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                    gradeFilter === 'all'
                      ? `${subjectCfg.accentBg} text-white shadow-xs`
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Tất cả ({counts.total})
                </button>
                {subjectCfg.grades.map((g) => {
                  const gStr = String(g) as PickerGradeFilter;
                  const gCount = classifiedImages.filter((i) => i.meta.grade === gStr).length;
                  return (
                    <button
                      key={g}
                      onClick={() => setGradeFilter(gStr)}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                        gradeFilter === gStr
                          ? `${subjectCfg.accentBg} text-white shadow-xs`
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Khối {g} ({gCount})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên tranh, sơ đồ, bài học..."
                className="w-full pl-8 pr-7 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5 text-indigo-600" /> Phân Loại:
            </span>

            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border ${
                categoryFilter === 'all'
                  ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              Tất cả ({counts.all})
            </button>

            <button
              onClick={() => setCategoryFilter('dong_tac')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 ${
                categoryFilter === 'dong_tac'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{subjectCfg.categoryLabels.dong_tac}</span>
              <span className="text-[10px] font-bold opacity-80">({counts.dong_tac})</span>
            </button>

            <button
              onClick={() => setCategoryFilter('tro_choi_kd')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 ${
                categoryFilter === 'tro_choi_kd'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white text-amber-900 border-amber-200 hover:bg-amber-50'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{subjectCfg.categoryLabels.tro_choi_khoi_dong}</span>
              <span className="text-[10px] font-bold opacity-80">({counts.tro_choi_kd})</span>
            </button>

            <button
              onClick={() => setCategoryFilter('luyen_tap')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 ${
                categoryFilter === 'luyen_tap'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              <Users2 className="w-3.5 h-3.5" />
              <span>{subjectCfg.categoryLabels.tap_luyen}</span>
              <span className="text-[10px] font-bold opacity-80">({counts.luyen_tap})</span>
            </button>

            <button
              onClick={() => setCategoryFilter('tro_choi_vd')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 ${
                categoryFilter === 'tro_choi_vd'
                  ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                  : 'bg-white text-purple-900 border-purple-200 hover:bg-purple-50'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{subjectCfg.categoryLabels.tro_choi}</span>
              <span className="text-[10px] font-bold opacity-80">({counts.tro_choi_vd})</span>
            </button>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-1 shrink-0">
          <span>
            Đang hiển thị <strong>{filteredImages.length}</strong> học liệu hình ảnh ({subjectCfg.name})
            {gradeFilter !== 'all' && <span className="font-semibold text-slate-800"> · Khối {gradeFilter}</span>}
          </span>

          {(gradeFilter !== 'all' || categoryFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setGradeFilter('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline"
            >
              <RotateCcw className="w-3 h-3" /> Xem tất cả ảnh môn này
            </button>
          )}
        </div>

        {/* Images Grid */}
        <div className="overflow-y-auto flex-1 p-1">
          {filteredImages.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredImages.map((img) => (
                <div
                  key={img.id}
                  onClick={() => {
                    onSelectImage(img.imgUrl, img.title);
                    onClose();
                  }}
                  className="border border-slate-200 hover:border-blue-500 rounded-xl p-2.5 cursor-pointer transition hover:shadow-md flex flex-col justify-between bg-white group hover:bg-blue-50/20"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-200">
                        {img.meta.grade === 'chung' ? 'Dùng chung' : `Khối ${img.meta.grade}`}
                      </span>
                      <span className={`text-[9.5px] font-medium px-1.5 py-0.5 rounded border truncate max-w-[115px] ${img.meta.badgeBg} ${img.meta.badgeBorder}`}>
                        {img.meta.categoryLabel}
                      </span>
                    </div>

                    <div className="h-32 w-full bg-slate-50 rounded-lg p-1.5 flex items-center justify-center border border-slate-100 group-hover:border-blue-200 transition">
                      <img
                        src={img.imgUrl}
                        alt={img.title}
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain rounded"
                        loading="lazy"
                      />
                    </div>

                    <p className="text-[11.5px] font-bold text-slate-800 group-hover:text-blue-600 mt-2 line-clamp-2 leading-snug">
                      {img.title}
                    </p>
                  </div>

                  <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Trang {img.page || 1} SGK</span>
                    <span className="text-blue-600 group-hover:text-blue-800 font-bold flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Chọn ảnh
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
              <Layers className="w-10 h-10 text-slate-300 mx-auto" />
              <div>
                <p className="font-bold text-sm text-slate-700">
                  Không tìm thấy hình ảnh nào phù hợp với bộ lọc hiện tại
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hãy bấm xem tất cả hình ảnh của môn {subjectCfg.name} hoặc trích xuất thêm từ SGK ở Tab 1.
                </p>
              </div>
              <button
                onClick={() => {
                  setGradeFilter('all');
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Xem Tất Cả Hình Ảnh
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
