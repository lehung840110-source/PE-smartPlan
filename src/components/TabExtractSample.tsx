import React, { useState } from 'react';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import {
  PrimaryGrade,
  SchoolSettings,
  SgkImageItem,
  SubjectId,
  LessonRow,
  LessonTableConfig
} from '../types/gdtc';
import { SUBJECTS_MAP, buildSubjectMasterPlan } from '../data/multiSubjectData';
import { ColumnLayoutSelector } from './ColumnLayoutSelector';
import { FileText, ArrowRight, Edit3, Check, BookOpen } from 'lucide-react';

interface TabExtractSampleProps {
  activeSubject: SubjectId;
  schoolSettings: SchoolSettings;
  currentMasterPlan: MasterPlanItem;
  setCurrentMasterPlan: (plan: MasterPlanItem) => void;
  userImages: SgkImageItem[];
  tableConfig: LessonTableConfig;
  onChangeTableConfig: (next: LessonTableConfig) => void;
  onApplyMasterToGenerator: (plan: MasterPlanItem) => void;
  showToast: (msg: string) => void;
  canCustomizeColumns?: boolean;
}

function formatActivityHeading(row: LessonRow, includeDurationInHeading: boolean): { title: string; subtitle: string } {
  const lines = (row.content || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const rawTitle = lines[0] || 'Hoạt động dạy học';
  const extraLines = lines.slice(1).join('\n');
  const hasDurationAlready = /\(\s*\d+.*\)/.test(rawTitle);
  const title =
    includeDurationInHeading && row.lvd && !hasDurationAlready
      ? `${rawTitle} (${row.lvd})`
      : rawTitle;
  return { title, subtitle: extraLines };
}

export const TabExtractSample: React.FC<TabExtractSampleProps> = ({
  activeSubject,
  schoolSettings,
  currentMasterPlan,
  setCurrentMasterPlan,
  tableConfig,
  onChangeTableConfig,
  onApplyMasterToGenerator,
  showToast,
  canCustomizeColumns = true,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const [isEditing, setIsEditing] = useState(false);

  const totalCols =
    2 + (tableConfig.showContentCol ? 1 : 0) + (tableConfig.showDurationCol ? 1 : 0);

  const handleSelectGradeSample = (g: PrimaryGrade) => {
    const sample = buildSubjectMasterPlan(
      activeSubject,
      g,
      currentMasterPlan.week || 10,
      schoolSettings,
      currentMasterPlan.signatures?.locationDate || 'Ngày ...... tháng ...... năm 202...'
    );
    setCurrentMasterPlan(sample);
    showToast(`Đã nạp Giáo án mẫu chuẩn ${subjectCfg.name} Khối ${g} (CV 2345)!`);
  };

  const handleUpdateRow = (idx: number, field: keyof LessonRow, value: string) => {
    const updatedRows = [...currentMasterPlan.rows];
    updatedRows[idx] = { ...updatedRows[idx], [field]: value };
    setCurrentMasterPlan({
      ...currentMasterPlan,
      rows: updatedRows
    });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className={`w-5 h-5 shrink-0 ${subjectCfg.accentText}`} />
            <span>3. Giáo Án Mẫu & Sửa Trực Tiếp · {subjectCfg.name} (CV 2345 / GDPT 2018)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mặc định theo mẫu 2 cột chuẩn (Hoạt động của giáo viên | Hoạt động của học sinh). Giáo viên có thể bật/tắt linh hoạt từng cột theo nhu cầu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border whitespace-nowrap ${
              isEditing
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
          >
            {isEditing ? <Check className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            {isEditing ? 'Xong Chỉnh Sửa' : 'Sửa Trực Tiếp'}
          </button>

          <button
            onClick={() => onApplyMasterToGenerator(currentMasterPlan)}
            className={`px-4 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap`}
          >
            <span>Chuyển sang Sinh Giáo Án Tuần Mới</span>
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

      {/* Grade Sample Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 flex items-center gap-1">
          <BookOpen className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} /> Chọn Mẫu Theo Khối:
        </span>
        {subjectCfg.grades.map((g) => (
          <button
            key={g}
            onClick={() => handleSelectGradeSample(g)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              currentMasterPlan.grade === g
                ? `${subjectCfg.accentBg} text-white shadow-xs`
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Mẫu Khối {g}
          </button>
        ))}
      </div>

      {/* Plan Details Preview */}
      <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="border-b pb-4">
          <span className={`inline-block px-2.5 py-1 ${subjectCfg.accentSoftBg} ${subjectCfg.accentText} border ${subjectCfg.accentBorder} rounded-lg text-[11px] sm:text-xs font-bold uppercase`}>
            {subjectCfg.name} · Khối {currentMasterPlan.grade} · Tiết {currentMasterPlan.lessonNum} · Tuần {currentMasterPlan.week}
          </span>
          <h3 className="font-extrabold text-base text-slate-900 mt-2">{currentMasterPlan.title}</h3>
          <p className="text-xs text-slate-500">{currentMasterPlan.topic}</p>
        </div>

        {/* Dynamic 2 / 3 / 4-Column Table */}
        <p className="sm:hidden text-[11px] text-slate-500 font-medium text-right">
          ← Vuốt ngang bảng để xem đầy đủ các cột →
        </p>
        <div className="overflow-x-auto touch-scroll-x border border-slate-300 rounded-xl">
          <table className="w-full min-w-[580px] text-xs text-left border-collapse">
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
                    !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[55%]' : 'w-1/3'
                  }`}
                >
                  Hoạt động của giáo viên
                </th>
                <th
                  className={`p-3 ${
                    !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[45%]' : 'w-1/3'
                  }`}
                >
                  {tableConfig.showDiagramInHs
                    ? 'Hoạt động của học sinh / Sơ đồ'
                    : 'Hoạt động của học sinh'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {currentMasterPlan.rows.map((row, idx) => {
                const { title: headingTitle, subtitle: headingSubtitle } = formatActivityHeading(
                  row,
                  !tableConfig.showDurationCol
                );

                return (
                  <React.Fragment key={idx}>
                    {/* Merged full-width Activity Header Row when in 2-Column Mode (!showContentCol) */}
                    {!tableConfig.showContentCol && (
                      <tr className="bg-slate-50/90">
                        <td colSpan={totalCols} className="p-3 border-b border-slate-300 text-slate-900">
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap gap-2">
                                <input
                                  type="text"
                                  value={row.content.split('\n')[0] || ''}
                                  onChange={(e) => {
                                    const rest = row.content.split('\n').slice(1).join('\n');
                                    handleUpdateRow(
                                      idx,
                                      'content',
                                      rest ? `${e.target.value}\n${rest}` : e.target.value
                                    );
                                  }}
                                  placeholder="Tên hoạt động (VD: 1. KHỞI ĐỘNG)"
                                  className="flex-1 min-w-[220px] px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                                />
                                {!tableConfig.showDurationCol && (
                                  <input
                                    type="text"
                                    value={row.lvd}
                                    onChange={(e) => handleUpdateRow(idx, 'lvd', e.target.value)}
                                    placeholder="VD: 5 phút"
                                    className="w-28 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-center font-semibold bg-white"
                                  />
                                )}
                              </div>
                              <textarea
                                rows={2}
                                value={row.objective || headingSubtitle}
                                onChange={(e) => handleUpdateRow(idx, 'objective', e.target.value)}
                                placeholder="- Mục tiêu hoạt động..."
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                              />
                            </div>
                          ) : (
                            <div className="space-y-0.5 leading-relaxed">
                              <p className="font-bold text-slate-900">{headingTitle}</p>
                              {(row.objective || headingSubtitle) && (
                                <p className="text-slate-700 whitespace-pre-line">
                                  - Mục tiêu: {row.objective || headingSubtitle}
                                </p>
                              )}
                              <p className="font-semibold text-slate-800">- Cách tiến hành:</p>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}

                    {/* Main Content Row */}
                    <tr className="hover:bg-slate-50/40">
                      {tableConfig.showContentCol && (
                        <td className="p-3 border-r border-slate-300 align-top whitespace-pre-line font-medium text-slate-800">
                          {isEditing ? (
                            <textarea
                              rows={4}
                              value={row.content}
                              onChange={(e) => handleUpdateRow(idx, 'content', e.target.value)}
                              className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                            />
                          ) : (
                            row.content
                          )}
                          {tableConfig.showSgkImageInGv && row.contentImgUrl && (
                            <div className="mt-2 p-1.5 bg-white border border-slate-200 rounded-lg inline-block">
                              <img
                                src={row.contentImgUrl}
                                alt={row.contentImgTitle || ''}
                                referrerPolicy="no-referrer"
                                className="max-h-24 object-contain rounded"
                              />
                              {row.contentImgTitle && (
                                <span className="text-[10px] text-slate-600 italic block text-center mt-0.5">
                                  {row.contentImgTitle}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                      )}

                      {tableConfig.showDurationCol && (
                        <td className="p-3 border-r border-slate-300 align-top text-center text-slate-700 font-semibold whitespace-pre-line">
                          {isEditing ? (
                            <input
                              type="text"
                              value={row.lvd}
                              onChange={(e) => handleUpdateRow(idx, 'lvd', e.target.value)}
                              className="w-full p-1 border border-slate-300 rounded text-center text-xs bg-white"
                            />
                          ) : (
                            row.lvd
                          )}
                        </td>
                      )}

                      {/* Cột Hoạt động của giáo viên */}
                      <td className="p-3 border-r border-slate-300 align-top text-slate-800 leading-relaxed whitespace-pre-line">
                        {isEditing ? (
                          <textarea
                            rows={6}
                            value={row.gv}
                            onChange={(e) => handleUpdateRow(idx, 'gv', e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                          />
                        ) : (
                          row.gv
                        )}
                        {!tableConfig.showContentCol && tableConfig.showSgkImageInGv && row.contentImgUrl && (
                          <div className="mt-2.5 p-2 bg-white border border-slate-200 rounded-lg text-center">
                            {row.contentImgTitle && (
                              <p className="text-[11px] italic font-medium text-slate-700 mb-1.5">
                                {row.contentImgTitle}
                              </p>
                            )}
                            <img
                              src={row.contentImgUrl}
                              alt={row.contentImgTitle || ''}
                              referrerPolicy="no-referrer"
                              className="max-h-32 mx-auto object-contain rounded"
                            />
                          </div>
                        )}
                      </td>

                      {/* Cột Hoạt động của học sinh */}
                      <td className="p-3 align-top text-slate-800 leading-relaxed whitespace-pre-line">
                        {isEditing ? (
                          <textarea
                            rows={6}
                            value={row.hs}
                            onChange={(e) => handleUpdateRow(idx, 'hs', e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                          />
                        ) : (
                          row.hs
                        )}
                        {tableConfig.showDiagramInHs && row.hsImgUrl && (
                          <div className="mt-2.5 p-1.5 bg-white border border-slate-200 rounded-lg inline-block">
                            <img
                              src={row.hsImgUrl}
                              alt={row.hsImgTitle || ''}
                              referrerPolicy="no-referrer"
                              className="max-h-24 object-contain rounded"
                            />
                            {row.hsImgTitle && (
                              <span className="text-[10px] text-slate-500 block text-center mt-0.5">
                                {row.hsImgTitle}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
