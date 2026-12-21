import React, { useState } from 'react';
import {
  LessonRow,
  LessonTableConfig,
  PrimaryGrade,
  ScenarioItem,
  SgkImageItem,
  SubjectId
} from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { MULTI_SUBJECT_CURRICULUM_TREE, SUBJECTS_MAP } from '../data/multiSubjectData';
import { ColumnLayoutSelector } from './ColumnLayoutSelector';
import {
  Wand2,
  ArrowRight,
  Upload,
  Plus,
  Trash2,
  Printer,
  AlertCircle,
  FolderOpen,
  Scissors,
  Sparkles,
  Loader2,
  Image as ImageIcon
} from 'lucide-react';
import {
  ClassifiedImagePickerModal,
  ImageClassificationCategory,
  PickerGradeFilter
} from './ClassifiedImagePickerModal';

interface TabGeneratorProps {
  activeSubject: SubjectId;
  week: number;
  setWeek: (w: number) => void;
  grade: number;
  setGrade: (g: number) => void;
  lessonNum: number;
  setLessonNum: (n: number) => void;
  topic: string;
  setTopic: (t: string) => void;
  title: string;
  setTitle: (t: string) => void;
  lessonRows: LessonRow[];
  setLessonRows: React.Dispatch<React.SetStateAction<LessonRow[]>>;
  scenarios: ScenarioItem[];
  images: SgkImageItem[];
  currentMasterPlan: MasterPlanItem;
  tableConfig: LessonTableConfig;
  onChangeTableConfig: (next: LessonTableConfig) => void;
  onSwitchToExport: () => void;
  onSwitchToMasterTemplate: () => void;
  showToast: (msg: string) => void;
  onOpenImport: () => void;
  onNavigateToScan?: () => void;
  onNavigateToLibrary?: () => void;
  canUseAiGenerator?: boolean;
  canImportLesson?: boolean;
  canCustomizeColumns?: boolean;
}

export const TabGenerator: React.FC<TabGeneratorProps> = ({
  activeSubject,
  week,
  setWeek,
  grade,
  setGrade,
  lessonNum,
  setLessonNum,
  topic,
  setTopic,
  title,
  setTitle,
  lessonRows,
  setLessonRows,
  images,
  tableConfig,
  onChangeTableConfig,
  onSwitchToExport,
  showToast,
  onOpenImport,
  onNavigateToScan,
  canUseAiGenerator = false,
  canImportLesson = false,
  canCustomizeColumns = true,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const [pickerState, setPickerState] = useState<{
    isOpen: boolean;
    rowIdx: number | null;
    column: 'content' | 'hs';
    category: 'all' | ImageClassificationCategory;
  }>({
    isOpen: false,
    rowIdx: null,
    column: 'content',
    category: 'all',
  });

  const handleOpenPickerForRow = (rowIdx: number, column: 'content' | 'hs' = 'content') => {
    const cat: 'all' | ImageClassificationCategory =
      column === 'hs' ? 'luyen_tap' : rowIdx === 0 ? 'tro_choi_kd' : rowIdx === 1 ? 'dong_tac' : 'all';
    setPickerState({
      isOpen: true,
      rowIdx,
      column,
      category: cat,
    });
  };

  const handleSelectImageForGen = (imgUrl: string, imgTitle: string) => {
    if (pickerState.rowIdx !== null) {
      if (pickerState.column === 'hs') {
        handleRowChange(pickerState.rowIdx, 'hsImgUrl', imgUrl);
        handleRowChange(pickerState.rowIdx, 'hsImgTitle', imgTitle);
      } else {
        handleRowChange(pickerState.rowIdx, 'contentImgUrl', imgUrl);
        handleRowChange(pickerState.rowIdx, 'contentImgTitle', imgTitle);
      }
      showToast(`Đã gắn học liệu "${imgTitle}" vào giáo án ${subjectCfg.name}!`);
    }
    setPickerState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleRowChange = (index: number, field: keyof LessonRow, value: string) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddRow = () => {
    setLessonRows((prev) => [
      ...prev,
      {
        content: `${prev.length + 1}. Hoạt động tiếp theo`,
        objective: 'Giúp học sinh nắm vững kiến thức và vận dụng thực hành.',
        lvd: '5 phút',
        gv: '- GV hướng dẫn HS thực hiện nhiệm vụ học tập...',
        hs: '- HS thảo luận và thực hành theo yêu cầu...'
      }
    ]);
    showToast('Đã thêm 1 hoạt động mới vào kế hoạch bài dạy!');
  };

  const handleDeleteRow = (index: number) => {
    if (lessonRows.length <= 1) {
      showToast('Cần giữ ít nhất 1 hoạt động.');
      return;
    }
    setLessonRows((prev) => prev.filter((_, idx) => idx !== index));
    showToast('Đã xóa hoạt động.');
  };

  const handleGenerateWithAI = async () => {
    if (!canUseAiGenerator) {
      showToast('Tính năng AI Sinh Giáo Án hiện đang được Quản trị viên tạm khóa để bảo vệ tài nguyên.');
      return;
    }
    setIsGeneratingAi(true);
    showToast(`Gemini AI đang soạn kế hoạch bài dạy môn ${subjectCfg.name} Lớp ${grade}...`);

    try {
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: activeSubject,
          grade,
          week,
          lessonNum,
          topic,
          title,
          focusMovement: title,
        }),
      });

      const data = await res.json();
      if (data.success && data.plan && Array.isArray(data.plan.rows) && data.plan.rows.length > 0) {
        const gradeMatchImg =
          images.find((i) => String(i.grade) === String(grade) && i.category === 'dong_tac') || images[0];
        const diagramImg = images.find((i) => i.category === 'tap_luyen') || images[1];

        const mergedRows: LessonRow[] = data.plan.rows.map((r: LessonRow, idx: number) => ({
          content: r.content || '',
          objective: r.objective || '',
          lvd: r.lvd || '10 phút',
          gv: r.gv || '',
          hs: r.hs || '',
          contentImgUrl: idx === 1 && gradeMatchImg ? gradeMatchImg.imgUrl : lessonRows[idx]?.contentImgUrl,
          contentImgTitle: idx === 1 && gradeMatchImg ? gradeMatchImg.title : lessonRows[idx]?.contentImgTitle,
          hsImgUrl: idx === 2 && diagramImg ? diagramImg.imgUrl : lessonRows[idx]?.hsImgUrl,
          hsImgTitle: idx === 2 && diagramImg ? diagramImg.title : lessonRows[idx]?.hsImgTitle,
        }));

        if (data.plan.topic) setTopic(data.plan.topic);
        if (data.plan.title) setTitle(data.plan.title);
        setLessonRows(mergedRows);
        showToast(`Đã sinh giáo án chuẩn CV 2345 môn ${subjectCfg.name} Khối ${grade} (${mergedRows.length} hoạt động)!`);
      } else {
        throw new Error(data.error || 'Không nhận được dữ liệu giáo án');
      }
    } catch (err) {
      console.warn('AI plan generation fallback notice:', err);
      showToast('Không thể kết nối AI lúc này, vui lòng thử lại sau.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const gradeLessons = MULTI_SUBJECT_CURRICULUM_TREE.filter(
    (l) => l.subject === activeSubject && l.grade === (grade as PrimaryGrade)
  );

  const totalTableCols =
    2 + (tableConfig.showContentCol ? 1 : 0) + (tableConfig.showDurationCol ? 1 : 0) + (tableConfig.showContentCol ? 1 : 0);

  const renderSgkImageAttachment = (row: LessonRow, idx: number) => {
    if (!tableConfig.showSgkImageInGv) return null;

    if (row.contentImgUrl) {
      return (
        <div className="mt-2 p-1.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <img
              src={row.contentImgUrl}
              alt={row.contentImgTitle || ''}
              referrerPolicy="no-referrer"
              className="h-11 w-11 object-contain rounded shrink-0 bg-white border border-slate-200"
            />
            <span className="text-[11px] text-slate-700 font-medium truncate">
              {row.contentImgTitle || `Hình SGK ${subjectCfg.name}`}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenPickerForRow(idx, 'content')}
              className="text-[11px] text-blue-600 hover:text-blue-800 underline font-semibold cursor-pointer"
            >
              Đổi ảnh
            </button>
            <button
              type="button"
              onClick={() => {
                handleRowChange(idx, 'contentImgUrl', '');
                handleRowChange(idx, 'contentImgTitle', '');
              }}
              className="text-[11px] text-slate-400 hover:text-red-600 cursor-pointer"
              title="Gỡ hình SGK"
            >
              Gỡ
            </button>
          </div>
        </div>
      );
    }

    if (idx === 1) {
      return (
        <div className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded-lg text-left">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-[11px] font-semibold text-amber-900 leading-tight">
                Chưa gắn hình SGK minh họa cho hoạt động này (Khối {grade})
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOpenPickerForRow(idx, 'content')}
                  className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-medium flex items-center gap-1 transition cursor-pointer"
                >
                  <FolderOpen className="w-3 h-3" />
                  Chọn từ Thư viện ({images.length})
                </button>
                {onNavigateToScan && (
                  <button
                    type="button"
                    onClick={onNavigateToScan}
                    className="px-2 py-0.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded text-[10px] font-medium flex items-center gap-1 transition cursor-pointer"
                  >
                    <Scissors className="w-3 h-3" />
                    Bóc tách SGK
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleOpenPickerForRow(idx, 'content')}
        className="mt-1.5 text-[11px] text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer"
      >
        <ImageIcon className="w-3.5 h-3.5" /> Chèn Hình SGK minh họa
      </button>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Wand2 className={`w-5 h-5 shrink-0 ${subjectCfg.accentText}`} />
            <span>5. Sinh Giáo Án Tuần Mới · {subjectCfg.name} (CV 2345)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tùy biến bài giảng theo mẫu 2 cột chuẩn hoặc bật thêm cột Nội dung / Thời lượng / Sơ đồ theo nhu cầu của giáo viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canUseAiGenerator && (
            <button
              onClick={handleGenerateWithAI}
              disabled={isGeneratingAi}
              className={`px-3.5 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-60 whitespace-nowrap cursor-pointer`}
            >
              {isGeneratingAi ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isGeneratingAi ? 'AI Đang Soạn...' : 'AI Sinh Giáo Án (Gemini)'}</span>
            </button>
          )}

          {canImportLesson && (
            <button
              onClick={onOpenImport}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4 text-blue-600" /> Nạp File Word
            </button>
          )}

          <button
            onClick={onSwitchToExport}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Xem Trước & In (Tab 6)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Flexible Column Layout Selector */}
      {canCustomizeColumns && (
        <ColumnLayoutSelector
          config={tableConfig}
          onChange={onChangeTableConfig}
          activeSubject={activeSubject}
        />
      )}

      {/* Lesson Metadata Form */}
      <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tuần Dạy</label>
            <select
              value={week}
              onChange={(e) => setWeek(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-semibold"
            >
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>Tuần {w}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Khối Lớp</label>
            <select
              value={grade}
              onChange={(e) => setGrade(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white font-semibold"
            >
              {subjectCfg.grades.map((g) => (
                <option key={g} value={g}>Khối {g}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tiết PPCT</label>
            <input
              type="number"
              value={lessonNum}
              onChange={(e) => setLessonNum(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Chủ Đề</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-medium"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Tên Bài Dạy</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
            />
          </div>

          {gradeLessons.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chọn Nhanh Từ SGK {subjectCfg.shortName} (Khối {grade})
              </label>
              <select
                value=""
                onChange={(e) => {
                  const chosen = gradeLessons.find((l) => l.id === e.target.value);
                  if (chosen) {
                    setTopic(chosen.topic);
                    setTitle(chosen.lessonName);
                    showToast(`Đã chọn bài "${chosen.lessonName}" — nhấn AI Sinh Giáo Án để soạn chi tiết!`);
                  }
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50 font-medium"
              >
                <option value="">-- Chọn bài học chuẩn KNTT --</option>
                {gradeLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Dynamic 2 / 3 / 4-Column Editable Table */}
        <p className="sm:hidden text-[11px] text-slate-500 font-medium text-right mt-2">
          ← Vuốt ngang bảng để chỉnh sửa đầy đủ các cột →
        </p>
        <div className="overflow-x-auto touch-scroll-x border border-slate-300 rounded-xl mt-2 sm:mt-4">
          <table className="w-full min-w-[620px] text-xs text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-300 text-slate-800 font-bold text-center">
              <tr>
                {tableConfig.showContentCol && (
                  <th className="p-3 w-1/4 border-r border-slate-300">{subjectCfg.col1Label}</th>
                )}
                {tableConfig.showDurationCol && (
                  <th className="p-3 w-24 text-center border-r border-slate-300">Thời lượng</th>
                )}
                <th
                  className={`p-3 border-r border-slate-300 ${
                    !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[54%]' : 'w-1/3'
                  }`}
                >
                  Hoạt động của giáo viên
                </th>
                <th
                  className={`p-3 ${
                    !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[46%]' : 'w-1/3'
                  }`}
                >
                  {tableConfig.showDiagramInHs
                    ? 'Hoạt động của học sinh / Sơ đồ'
                    : 'Hoạt động của học sinh'}
                </th>
                {tableConfig.showContentCol && (
                  <th className="p-3 w-10 text-center border-l border-slate-300">Xóa</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {lessonRows.map((row, idx) => {
                const titleLine = (row.content || '').split('\n')[0] || '';
                const restLines = (row.content || '').split('\n').slice(1).join('\n');

                return (
                  <React.Fragment key={idx}>
                    {/* Merged Editable Activity Header Bar in 2-Column Mode */}
                    {!tableConfig.showContentCol && (
                      <tr className="bg-slate-50">
                        <td colSpan={totalTableCols} className="p-2.5 border-b border-slate-200">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={titleLine}
                              onChange={(e) =>
                                handleRowChange(
                                  idx,
                                  'content',
                                  restLines ? `${e.target.value}\n${restLines}` : e.target.value
                                )
                              }
                              placeholder="Tên hoạt động (VD: 1. KHỞI ĐỘNG)"
                              className="flex-1 min-w-[220px] px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 bg-white"
                            />
                            {!tableConfig.showDurationCol && (
                              <input
                                type="text"
                                value={row.lvd}
                                onChange={(e) => handleRowChange(idx, 'lvd', e.target.value)}
                                placeholder="5 phút"
                                title="Thời lượng hiển thị trong tiêu đề hoạt động"
                                className="w-24 px-2 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-semibold bg-white"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(idx)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Xóa hoạt động này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-600 shrink-0">- Mục tiêu:</span>
                            <input
                              type="text"
                              value={row.objective ?? restLines}
                              onChange={(e) => handleRowChange(idx, 'objective', e.target.value)}
                              placeholder="Nhập mục tiêu của hoạt động..."
                              className="flex-1 px-2.5 py-1 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white"
                            />
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Main Row Cells */}
                    <tr className="hover:bg-slate-50/40">
                      {tableConfig.showContentCol && (
                        <td className="p-2 border-r border-slate-300 align-top">
                          <textarea
                            rows={4}
                            value={row.content}
                            onChange={(e) => handleRowChange(idx, 'content', e.target.value)}
                            className="w-full p-2 border border-slate-200 rounded-lg text-xs leading-relaxed"
                          />
                          {renderSgkImageAttachment(row, idx)}
                        </td>
                      )}

                      {tableConfig.showDurationCol && (
                        <td className="p-2 border-r border-slate-300 align-top">
                          <input
                            type="text"
                            value={row.lvd}
                            onChange={(e) => handleRowChange(idx, 'lvd', e.target.value)}
                            className="w-full p-2 border border-slate-200 rounded-lg text-xs text-center font-semibold"
                          />
                        </td>
                      )}

                      {/* Hoạt động của giáo viên */}
                      <td className="p-2.5 border-r border-slate-300 align-top">
                        <textarea
                          rows={6}
                          value={row.gv}
                          onChange={(e) => handleRowChange(idx, 'gv', e.target.value)}
                          className="w-full p-2 border border-slate-200 rounded-lg text-xs leading-relaxed"
                        />
                        {!tableConfig.showContentCol && renderSgkImageAttachment(row, idx)}
                      </td>

                      {/* Hoạt động của học sinh */}
                      <td className="p-2.5 align-top">
                        <textarea
                          rows={6}
                          value={row.hs}
                          onChange={(e) => handleRowChange(idx, 'hs', e.target.value)}
                          className="w-full p-2 border border-slate-200 rounded-lg text-xs leading-relaxed"
                        />
                        {tableConfig.showDiagramInHs && (
                          row.hsImgUrl ? (
                            <div className="mt-1.5 p-1.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 overflow-hidden">
                                <img
                                  src={row.hsImgUrl}
                                  alt={row.hsImgTitle || ''}
                                  referrerPolicy="no-referrer"
                                  className="h-10 w-10 object-contain rounded shrink-0 bg-white"
                                />
                                <span className="text-[10px] text-slate-500 truncate">{row.hsImgTitle}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenPickerForRow(idx, 'hs')}
                                className="text-[10px] text-blue-600 hover:text-blue-800 underline font-semibold shrink-0 cursor-pointer"
                              >
                                Đổi sơ đồ
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPickerForRow(idx, 'hs')}
                              className="mt-1.5 text-[10px] text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Chèn sơ đồ tổ chức lớp
                            </button>
                          )
                        )}
                      </td>

                      {tableConfig.showContentCol && (
                        <td className="p-2 align-middle text-center border-l border-slate-300">
                          <button
                            onClick={() => handleDeleteRow(idx)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded-lg"
                            title="Xóa dòng"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <button
            onClick={handleAddRow}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Thêm Hoạt Động Mới
          </button>
          <button
            onClick={onSwitchToExport}
            className={`px-5 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm`}
          >
            <span>Xem Trước & In Toàn Bộ Các Khối ({subjectCfg.name})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Classified Image Picker Modal */}
      {pickerState.isOpen && (
        <ClassifiedImagePickerModal
          isOpen={pickerState.isOpen}
          onClose={() => setPickerState((prev) => ({ ...prev, isOpen: false }))}
          images={images}
          activeSubject={activeSubject}
          initialGrade={grade ? (String(grade) as PickerGradeFilter) : 'all'}
          initialCategory={pickerState.category}
          targetInfo={{
            grade,
            lessonTitle: title,
            rowIndex: pickerState.rowIdx ?? undefined
          }}
          onSelectImage={handleSelectImageForGen}
        />
      )}
    </div>
  );
};
