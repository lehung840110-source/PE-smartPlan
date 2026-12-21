import React from 'react';
import { LessonColumnPreset, LessonTableConfig, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import { Columns2, Columns3, Columns4, SlidersHorizontal } from 'lucide-react';

interface ColumnLayoutSelectorProps {
  config: LessonTableConfig;
  onChange: (next: LessonTableConfig) => void;
  activeSubject?: SubjectId;
  compact?: boolean;
}

export const ColumnLayoutSelector: React.FC<ColumnLayoutSelectorProps> = ({
  config,
  onChange,
  activeSubject = 'dao_duc',
  compact = false,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];

  const applyPreset = (preset: LessonColumnPreset) => {
    if (preset === '2_col') {
      onChange({
        preset: '2_col',
        showContentCol: false,
        showDurationCol: false,
        showDiagramInHs: false,
        showSgkImageInGv: true,
      });
    } else if (preset === '3_col') {
      onChange({
        preset: '3_col',
        showContentCol: true,
        showDurationCol: false,
        showDiagramInHs: false,
        showSgkImageInGv: true,
      });
    } else {
      onChange({
        preset: '4_col',
        showContentCol: true,
        showDurationCol: true,
        showDiagramInHs: true,
        showSgkImageInGv: true,
      });
    }
  };

  const toggleField = (field: keyof Omit<LessonTableConfig, 'preset'>) => {
    const nextVal = !config[field];
    const nextConfig: LessonTableConfig = {
      ...config,
      [field]: nextVal,
    };

    // Derive matching preset automatically
    if (!nextConfig.showContentCol && !nextConfig.showDurationCol) {
      nextConfig.preset = '2_col';
    } else if (nextConfig.showContentCol && !nextConfig.showDurationCol) {
      nextConfig.preset = '3_col';
    } else {
      nextConfig.preset = '4_col';
    }
    onChange(nextConfig);
  };

  const activeColCount =
    2 + (config.showContentCol ? 1 : 0) + (config.showDurationCol ? 1 : 0);

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl shadow-2xs no-print ${
        compact ? 'px-3 py-2.5 sm:px-3.5' : 'px-3.5 py-3 sm:px-4'
      } flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
          <SlidersHorizontal className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} />
          Cấu Trúc Bảng Giáo Án ({activeColCount} cột):
        </span>

        {/* 3 Preset Buttons */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar touch-scroll-x max-w-full">
          <button
            type="button"
            onClick={() => applyPreset('2_col')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
              config.preset === '2_col' && !config.showContentCol && !config.showDurationCol
                ? `${subjectCfg.accentBg} text-white shadow-xs`
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Mẫu 2 Cột (Chuẩn CV 2345)
          </button>

          <button
            type="button"
            onClick={() => applyPreset('3_col')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
              config.preset === '3_col' && config.showContentCol && !config.showDurationCol
                ? `${subjectCfg.accentBg} text-white shadow-xs`
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            Mẫu 3 Cột
          </button>

          <button
            type="button"
            onClick={() => applyPreset('4_col')}
            className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
              config.preset === '4_col' && config.showContentCol && config.showDurationCol
                ? `${subjectCfg.accentBg} text-white shadow-xs`
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Columns4 className="w-3.5 h-3.5" />
            Mẫu 4 Cột
          </button>
        </div>
      </div>

      {/* Individual Flexible Toggles */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 text-xs">
        <label className="inline-flex items-center gap-1.5 min-h-[32px] sm:min-h-0 cursor-pointer select-none text-slate-700 font-medium">
          <input
            type="checkbox"
            checked={config.showContentCol}
            onChange={() => toggleField('showContentCol')}
            className="w-4 h-4 sm:w-3.5 sm:h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Cột Nội dung</span>
        </label>

        <label className="inline-flex items-center gap-1.5 min-h-[32px] sm:min-h-0 cursor-pointer select-none text-slate-700 font-medium">
          <input
            type="checkbox"
            checked={config.showDurationCol}
            onChange={() => toggleField('showDurationCol')}
            className="w-4 h-4 sm:w-3.5 sm:h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Cột Thời lượng</span>
        </label>

        <label className="inline-flex items-center gap-1.5 min-h-[32px] sm:min-h-0 cursor-pointer select-none text-slate-700 font-medium">
          <input
            type="checkbox"
            checked={config.showDiagramInHs}
            onChange={() => toggleField('showDiagramInHs')}
            className="w-4 h-4 sm:w-3.5 sm:h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Cột/Khung Sơ đồ</span>
        </label>

        <label className="inline-flex items-center gap-1.5 min-h-[32px] sm:min-h-0 cursor-pointer select-none text-slate-700 font-medium">
          <input
            type="checkbox"
            checked={config.showSgkImageInGv}
            onChange={() => toggleField('showSgkImageInGv')}
            className="w-4 h-4 sm:w-3.5 sm:h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Hình ảnh SGK</span>
        </label>
      </div>
    </div>
  );
};
