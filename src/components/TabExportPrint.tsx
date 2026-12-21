import React, { useState, useEffect, useMemo, useRef } from 'react';
import mammoth from 'mammoth';
import {
  SUBJECTS_MAP,
  buildSubjectMasterPlan,
  buildSubjectWeeklySchedule,
  auditSubjectCurriculumSync,
  SubjectAuditReport,
} from '../data/multiSubjectData';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import {
  SgkImageItem,
  SchoolSettings,
  LessonRow,
  LessonTableConfig,
  SubjectId,
  PrimaryGrade,
  WeeklyMasterScheduleRow
} from '../types/gdtc';
import { ColumnLayoutSelector } from './ColumnLayoutSelector';
import { setAppStateDB } from '../utils/db';
import { exportWordDocument } from '../utils/exportUtils';
import { getWeekDateInfo } from '../utils/academicCalendar';
import {
  Printer,
  ShieldCheck,
  RefreshCw,
  Calendar,
  BookOpen,
  X,
  Upload,
  FileText,
  CheckCircle,
  Edit3,
  Download
} from 'lucide-react';

interface TabExportPrintProps {
  activeSubject: SubjectId;
  week: number;
  grade: number;
  lessonNum: number;
  topic: string;
  title: string;
  lessonRows: LessonRow[];
  schoolSettings: SchoolSettings;
  onUpdateSchoolSettings?: (newSettings: SchoolSettings) => void;
  currentMasterPlan: MasterPlanItem;
  allMasterPlans?: Record<string, MasterPlanItem>;
  onUpdateMasterPlanItem?: (key: string, plan: MasterPlanItem) => void;
  images: SgkImageItem[];
  tableConfig: LessonTableConfig;
  onChangeTableConfig: (next: LessonTableConfig) => void;
  showToast: (msg: string) => void;
  onUpdateMasterPlan?: (updated: MasterPlanItem) => void;
  onNavigateToLibrary?: () => void;
  onNavigateToScan?: (targetGrade?: number, lessonTitle?: string) => void;
  onChangeWeek?: (nextWeek: number) => void;
  onChangeGrade?: (nextGrade: PrimaryGrade) => void;
  canExportWordPdf?: boolean;
  canCustomizeColumns?: boolean;
  quotaBlockedReason?: string | null;
  onRecordExport?: () => void;
}

function parseRowHeading(row: LessonRow, includeDuration: boolean): { title: string; subtitle: string } {
  const lines = (row.content || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const rawTitle = lines[0] || 'Hoạt động dạy học';
  const extraLines = lines.slice(1).join('\n');
  const hasDurationAlready = /\(\s*\d+.*\)/.test(rawTitle);
  const title =
    includeDuration && row.lvd && !hasDurationAlready
      ? `${rawTitle} (${row.lvd})`
      : rawTitle;
  return { title, subtitle: extraLines };
}

export const TabExportPrint: React.FC<TabExportPrintProps> = ({
  activeSubject,
  week: initialWeek,
  grade: initialGrade,
  schoolSettings,
  currentMasterPlan,
  onUpdateMasterPlanItem,
  tableConfig,
  onChangeTableConfig,
  showToast,
  onChangeWeek,
  onChangeGrade,
  canExportWordPdf = true,
  canCustomizeColumns = true,
  quotaBlockedReason = null,
  onRecordExport,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];

  const [selectedWeek, setSelectedWeek] = useState<number>(() => {
    if (initialWeek >= 1 && initialWeek <= 35) return initialWeek;
    return currentMasterPlan?.week || 16;
  });

  // Always stay synced to the single active week selected in the workspace
  useEffect(() => {
    if (initialWeek >= 1 && initialWeek <= 35 && initialWeek !== selectedWeek) {
      setSelectedWeek(initialWeek);
    }
  }, [initialWeek, selectedWeek]);

  const [selectedGradeTab, setSelectedGradeTab] = useState<PrimaryGrade>(() =>
    subjectCfg.grades.includes(initialGrade as PrimaryGrade)
      ? (initialGrade as PrimaryGrade)
      : subjectCfg.defaultGrade
  );

  // Sync grade tab when activeSubject or external grade changes
  useEffect(() => {
    const cfg = SUBJECTS_MAP[activeSubject];
    if (cfg.grades.includes(initialGrade as PrimaryGrade)) {
      setSelectedGradeTab(initialGrade as PrimaryGrade);
    } else if (!cfg.grades.includes(selectedGradeTab)) {
      setSelectedGradeTab(cfg.defaultGrade);
    }
  }, [activeSubject, initialGrade]);

  const weekInfo = useMemo(() => getWeekDateInfo(selectedWeek), [selectedWeek]);

  const customDateRange =
    selectedWeek === 16
      ? 'Từ ngày 21/12/2026 đến ngày 25/12/2026'
      : weekInfo.dateRangeText || `Tuần học thứ ${selectedWeek} · Năm học ${schoolSettings.schoolYear || '2026 - 2027'}`;

  const customApprovalDate = weekInfo.approvalDateText || 'Ngày ...... tháng ...... năm 202...';

  const scheduleStorageKey = `smartplan_schedule_${activeSubject}_w${selectedWeek}`;
  const plansStorageKey = `smartplan_plans_${activeSubject}_w${selectedWeek}`;

  const [weeklyScheduleRows, setWeeklyScheduleRows] = useState<WeeklyMasterScheduleRow[]>(() =>
    buildSubjectWeeklySchedule(activeSubject, selectedWeek)
  );

  const [plansByGrade, setPlansByGrade] = useState<MasterPlanItem[]>([]);

  // Modals & Direct Edit State
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isUploadPlanModalOpen, setIsUploadPlanModalOpen] = useState(false);
  const [pasteTableText, setPasteTableText] = useState('');
  const [isDirectEditMode, setIsDirectEditMode] = useState<boolean>(false);
  const filePlanInputRef = useRef<HTMLInputElement>(null);

  const totalTableCols =
    2 + (tableConfig.showContentCol ? 1 : 0) + (tableConfig.showDurationCol ? 1 : 0);

  // Load or generate schedule whenever activeSubject or selectedWeek changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(scheduleStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWeeklyScheduleRows(parsed);
          return;
        }
      }
    } catch {
      // fallback to generated schedule
    }
    setWeeklyScheduleRows(buildSubjectWeeklySchedule(activeSubject, selectedWeek));
  }, [activeSubject, selectedWeek, scheduleStorageKey]);

  // Load or build subject plans for every grade of activeSubject
  useEffect(() => {
    const cfg = SUBJECTS_MAP[activeSubject];
    const baselineList: MasterPlanItem[] = cfg.grades.map((g) =>
      buildSubjectMasterPlan(activeSubject, g, selectedWeek, schoolSettings, customApprovalDate, 0)
    );

    if (
      currentMasterPlan &&
      currentMasterPlan.subject === activeSubject &&
      Number(currentMasterPlan.week) === Number(selectedWeek)
    ) {
      const matchIdx = baselineList.findIndex((p) => Number(p.grade) === Number(currentMasterPlan.grade));
      if (matchIdx >= 0 && currentMasterPlan.rows && currentMasterPlan.rows.length > 0) {
        baselineList[matchIdx] = {
          ...baselineList[matchIdx],
          ...currentMasterPlan,
          rows: currentMasterPlan.rows,
        };
      }
    }

    try {
      const savedPlans = localStorage.getItem(plansStorageKey);
      if (savedPlans) {
        const parsed = JSON.parse(savedPlans);
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsed.forEach((sp: MasterPlanItem) => {
            const matchIdx = baselineList.findIndex((p) => p.grade === sp.grade);
            if (matchIdx >= 0 && sp.rows && sp.rows.length > 0) {
              baselineList[matchIdx] = {
                ...baselineList[matchIdx],
                ...sp,
                rows: sp.rows,
              };
            }
          });
        }
      }
    } catch {
      // ignore storage errors
    }

    setPlansByGrade(baselineList);
  }, [activeSubject, selectedWeek, plansStorageKey, schoolSettings, customApprovalDate, currentMasterPlan]);

  // Strictly separate schedule rows for the currently selected grade only
  const gradeScheduleRows = useMemo(() => {
    const filtered = weeklyScheduleRows.filter((row) => Number(row.grade) === Number(selectedGradeTab));
    if (filtered.length > 0) return filtered;
    return buildSubjectWeeklySchedule(activeSubject, selectedWeek).filter(
      (row) => Number(row.grade) === Number(selectedGradeTab)
    );
  }, [weeklyScheduleRows, selectedGradeTab, activeSubject, selectedWeek]);

  const activePlan = plansByGrade.find((p) => p.grade === selectedGradeTab) || plansByGrade[0];

  const auditReport: SubjectAuditReport = useMemo(() => {
    const scopedPlans = activePlan ? [activePlan] : plansByGrade;
    return auditSubjectCurriculumSync(activeSubject, scopedPlans, gradeScheduleRows, selectedWeek);
  }, [activeSubject, activePlan, plansByGrade, gradeScheduleRows, selectedWeek]);

  const handleAutoSyncAllCurriculum = () => {
    const cfg = SUBJECTS_MAP[activeSubject];
    const syncedSchedule = buildSubjectWeeklySchedule(activeSubject, selectedWeek);
    const syncedPlans = cfg.grades.map((g) =>
      buildSubjectMasterPlan(activeSubject, g, selectedWeek, schoolSettings, customApprovalDate, 0)
    );

    setWeeklyScheduleRows(syncedSchedule);
    setPlansByGrade(syncedPlans);

    try {
      localStorage.setItem(scheduleStorageKey, JSON.stringify(syncedSchedule));
      localStorage.setItem(plansStorageKey, JSON.stringify(syncedPlans));
      setAppStateDB(scheduleStorageKey, syncedSchedule);
      setAppStateDB(plansStorageKey, syncedPlans);
    } catch {
      // ignore
    }

    if (onUpdateMasterPlanItem) {
      syncedPlans.forEach((p) => {
        onUpdateMasterPlanItem(`${activeSubject}_k${p.grade}_t${p.lessonNum}`, p);
      });
    }

    showToast(`Đã đồng bộ 100% Lịch báo giảng & Giáo án chuẩn SGK ${cfg.name} · Khối ${selectedGradeTab} · Tuần ${selectedWeek}!`);
    setIsAuditModalOpen(false);
  };

  const handleFileUploadWeeklyPlan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      let rawText = '';
      if (file.name.toLowerCase().endsWith('.docx')) {
        const ab = await file.arrayBuffer();
        const res = await mammoth.convertToHtml({ arrayBuffer: ab });
        rawText = res.value;
      } else {
        rawText = await file.text();
      }

      parseAndApplyWeeklyPlan(rawText);
      setIsUploadPlanModalOpen(false);
      showToast(`Đã nạp kế hoạch tuần môn ${subjectCfg.name} từ file "${file.name}"!`);
    } catch (err) {
      console.error(err);
      showToast('Có lỗi khi đọc file kế hoạch. Vui lòng kiểm tra định dạng.');
    }
  };

  const parseAndApplyWeeklyPlan = (content: string) => {
    const rows: WeeklyMasterScheduleRow[] = [...weeklyScheduleRows];

    if (content.includes('<tr') || content.includes('<table')) {
      const doc = new DOMParser().parseFromString(content, 'text/html');
      const trs = doc.querySelectorAll('tr');
      let currentDay = 'Thứ 2';
      let currentSession = 'Sáng';
      let rowPointer = 0;

      trs.forEach((tr) => {
        const text = tr.textContent || '';
        if (text.toLowerCase().includes('thứ 2')) currentDay = 'Thứ 2';
        else if (text.toLowerCase().includes('thứ 3')) currentDay = 'Thứ 3';
        else if (text.toLowerCase().includes('thứ 4')) currentDay = 'Thứ 4';
        else if (text.toLowerCase().includes('thứ 5')) currentDay = 'Thứ 5';
        else if (text.toLowerCase().includes('thứ 6')) currentDay = 'Thứ 6';

        if (text.toLowerCase().includes('sáng')) currentSession = 'Sáng';
        else if (text.toLowerCase().includes('chiều')) currentSession = 'Chiều';

        const cells = Array.from(tr.querySelectorAll('td, th')).map((c) => c.textContent?.trim() || '');
        if (cells.length >= 4 && !cells[0].toLowerCase().includes('thứ') && !cells[1].toLowerCase().includes('tiết')) {
          if (rowPointer < rows.length) {
            const periodMatch = cells[1].match(/\d+/);
            const pNum = periodMatch ? parseInt(periodMatch[0], 10) : rows[rowPointer].period;
            const classText = cells[2] || rows[rowPointer].classRoom || '';
            const titleText = cells[3] || rows[rowPointer].lessonTitle;
            const ppctMatch = cells.length > 4 ? cells[4].match(/\d+/) : null;
            const ppctNum = ppctMatch ? parseInt(ppctMatch[0], 10) : rows[rowPointer].ppct;
            const integText = cells.length > 5 ? cells[5] : '';
            const equipText = cells.length > 6 ? cells[6] : rows[rowPointer].equipment;

            const gradeDigitMatch = classText.match(/[1-5]/);
            const detectedGrade = (gradeDigitMatch ? Number(gradeDigitMatch[0]) : subjectCfg.defaultGrade) as PrimaryGrade;

            rows[rowPointer] = {
              ...rows[rowPointer],
              subject: activeSubject,
              dayOfWeek: currentDay,
              session: currentSession,
              period: pNum,
              classRoom: classText,
              className: classText,
              grade: detectedGrade,
              lessonTitle: titleText,
              ppct: ppctNum,
              integrationNotes: integText || rows[rowPointer].integrationNotes,
              equipment: equipText || rows[rowPointer].equipment
            };
            rowPointer++;
          }
        }
      });
    }

    setWeeklyScheduleRows(rows);
    try {
      localStorage.setItem(scheduleStorageKey, JSON.stringify(rows));
      setAppStateDB(scheduleStorageKey, rows);
    } catch {
      // ignore
    }
  };

  const handleUpdateActiveRow = (rowIdx: number, field: keyof LessonRow, val: string) => {
    setPlansByGrade((prev) => {
      const copy = [...prev];
      const pIdx = copy.findIndex((p) => p.grade === selectedGradeTab);
      if (pIdx >= 0) {
        const rowsCopy = [...copy[pIdx].rows];
        rowsCopy[rowIdx] = {
          ...rowsCopy[rowIdx],
          [field]: val
        };
        copy[pIdx] = {
          ...copy[pIdx],
          rows: rowsCopy
        };
        try {
          localStorage.setItem(plansStorageKey, JSON.stringify(copy));
        } catch {
          // ignore
        }
      }
      return copy;
    });
  };

  const handlePrint = () => {
    if (!canExportWordPdf) {
      showToast('Quản trị viên đang tạm tắt tính năng In / Xuất PDF cho tài khoản người dùng.');
      return;
    }
    if (quotaBlockedReason) {
      showToast(quotaBlockedReason);
      return;
    }
    onRecordExport?.();
    window.print();
  };

  const handleExportWord = () => {
    if (!canExportWordPdf) {
      showToast('Quản trị viên đang tạm tắt tính năng Xuất Word cho tài khoản người dùng.');
      return;
    }
    if (quotaBlockedReason) {
      showToast(quotaBlockedReason);
      return;
    }
    const safeName = `KHDH_${activeSubject}_Tuan_${selectedWeek}_Khoi_${selectedGradeTab}.doc`;
    exportWordDocument('export-print-document-area', safeName);
    onRecordExport?.();
    showToast(`Đã xuất file Word "${safeName}" thành công!`);
  };

  return (
    <div className="space-y-5">
      {/* Top Banner & Control Center */}
      <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 sm:gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <Printer className={`w-5 h-5 shrink-0 ${subjectCfg.accentText}`} />
              <span>6. Xem Trước & In · {subjectCfg.name} · Khối {selectedGradeTab} · Tuần {selectedWeek}</span>
            </h2>
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Đồng bộ SGK: {auditReport.overallSyncRate}%
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Hiển thị tách riêng từng khối lớp cho 1 tuần của môn {subjectCfg.name} theo mẫu 2 cột chuẩn CV 2345 (tùy chọn linh hoạt 2/3/4 cột khi in hoặc xuất Word).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <Calendar className={`w-3.5 h-3.5 ${subjectCfg.accentText}`} />
            <select
              value={selectedWeek}
              onChange={(e) => {
                const w = Number(e.target.value);
                setSelectedWeek(w);
                onChangeWeek?.(w);
                try {
                  localStorage.setItem(`smartplan_week_${activeSubject}`, String(w));
                  setAppStateDB(`smartplan_week_${activeSubject}`, w);
                } catch {
                  // ignore
                }
              }}
              className="text-xs font-bold bg-transparent text-slate-800 focus:outline-hidden"
            >
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>Tuần {w}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsAuditModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" /> Rà Soát Chuẩn SGK
          </button>

          <button
            onClick={handleAutoSyncAllCurriculum}
            className={`px-3.5 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap`}
          >
            <RefreshCw className="w-4 h-4" /> Đồng Bộ Khối {selectedGradeTab}
          </button>

          {canExportWordPdf ? (
            <>
              <button
                onClick={handleExportWord}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <Download className="w-4 h-4" /> Xuất Word Khối {selectedGradeTab}
              </button>

              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <Printer className="w-4 h-4" /> In / PDF Khối {selectedGradeTab}
              </button>
            </>
          ) : (
            <span className="px-3 py-2 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl text-xs font-bold whitespace-nowrap">
              Xuất Word / PDF đang tạm khóa
            </span>
          )}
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

      {/* Grade Selector Tabs for Strictly Separated Single-Grade Weekly Plans */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5 no-print">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar touch-scroll-x pb-0.5">
          <span className="text-xs font-bold text-slate-500 mr-1 whitespace-nowrap hidden sm:inline">
            Tách riêng từng khối ({subjectCfg.name} · Tuần {selectedWeek}):
          </span>
          {subjectCfg.grades.map((g) => {
            const planForGrade = plansByGrade.find((p) => p.grade === g);
            return (
              <button
                key={g}
                onClick={() => {
                  setSelectedGradeTab(g);
                  onChangeGrade?.(g);
                }}
                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                  selectedGradeTab === g
                    ? `${subjectCfg.accentBg} text-white shadow-xs`
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Khối {g} {planForGrade ? `(Tiết ${planForGrade.lessonNum})` : ''}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          Đang xem: 1 môn ({subjectCfg.name}) · 1 tuần (Tuần {selectedWeek}) · Khối {selectedGradeTab}
        </span>
      </div>

      {/* Printable & Exportable Document Wrapper */}
      <div id="export-print-document-area" className="space-y-4 sm:space-y-6">
        {/* PAGE 1: SINGLE-GRADE WEEKLY TIMETABLE SCHEDULE */}
        <div className="bg-white p-3.5 sm:p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] sm:text-xs font-bold text-slate-800 border-b border-slate-900 pb-1.5">
            <span className="uppercase">{schoolSettings.schoolName.trim() || 'ĐƠN VỊ: ..............................'}</span>
            <span className="uppercase">
              KẾ HOẠCH BÀI DẠY {subjectCfg.fullOfficialName} · KHỐI {selectedGradeTab} · TUẦN {selectedWeek}
            </span>
          </div>

          <div className="text-center space-y-1">
            <h3 className="font-extrabold text-base text-slate-900 uppercase">
              KẾ HOẠCH GIẢNG DẠY {subjectCfg.fullOfficialName} – KHỐI {selectedGradeTab}
            </h3>
            <p className="text-xs text-slate-700 italic">({customDateRange})</p>
          </div>

          <div className={`${subjectCfg.accentSoftBg} border ${subjectCfg.accentBorder} p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 no-print`}>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${subjectCfg.accentBg}`}></span>
              <span className="font-bold text-slate-800 text-xs">
                Lịch Báo Giảng Tuần {selectedWeek} · Môn {subjectCfg.name} · Khối {selectedGradeTab} ({gradeScheduleRows.length} tiết dạy)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                ref={filePlanInputRef}
                onChange={handleFileUploadWeeklyPlan}
                accept=".docx,.pdf,.txt,.html"
                className="hidden"
              />
              <button
                onClick={() => setIsUploadPlanModalOpen(true)}
                className={`px-3.5 py-1.5 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap`}
              >
                <Upload className="w-3.5 h-3.5" /> Nạp File Kế Hoạch Tuần
              </button>
              <button
                onClick={() => setIsAuditModalOpen(true)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" /> Đối Chiếu PPCT
              </button>
            </div>
          </div>

          <p className="sm:hidden text-[11px] text-slate-500 font-medium text-right no-print">
            ← Vuốt ngang bảng để xem đầy đủ các cột →
          </p>
          <div className="overflow-x-auto touch-scroll-x border border-slate-900">
            <table className="w-full min-w-[680px] text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-900 font-bold text-center border-b border-slate-900">
                <tr>
                  <th className="p-2 border-r border-slate-900 w-24">Thứ</th>
                  <th className="p-2 border-r border-slate-900 w-14">Tiết</th>
                  <th className="p-2 border-r border-slate-900 w-16">Lớp</th>
                  <th className="p-2 border-r border-slate-900">Bài học</th>
                  <th className="p-2 border-r border-slate-900 w-16">PPCT</th>
                  <th className="p-2 border-r border-slate-900 w-1/3">ND Tích hợp/điều chỉnh</th>
                  <th className="p-2 w-36">ĐDDH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {gradeScheduleRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2 border-r border-slate-900 font-semibold text-slate-900 text-center">
                      {row.dayOfWeek} {row.session ? `Buổi ${row.session.toLowerCase()}` : ''}
                    </td>
                    <td className="p-2 border-r border-slate-900 text-center font-bold">{row.period}</td>
                    <td className="p-2 border-r border-slate-900 text-center font-bold text-slate-900">
                      {row.classRoom || row.className}
                    </td>
                    <td className="p-2 border-r border-slate-900 font-semibold text-slate-900">{row.lessonTitle}</td>
                    <td className="p-2 border-r border-slate-900 text-center font-bold text-slate-900">
                      (Tiết {row.ppct})
                    </td>
                    <td className="p-2 border-r border-slate-900 text-slate-800 whitespace-pre-line leading-relaxed">
                      {row.integrationNotes}
                    </td>
                    <td className="p-2 text-left text-slate-800 text-[11px] leading-relaxed">{row.equipment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* PAGE 2: DETAILED LESSON PLAN FOR THE SELECTED GRADE ONLY */}
        {activePlan && (
          <div className="bg-white p-3.5 sm:p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4 sm:space-y-5">
            {/* Running Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] sm:text-xs font-bold text-slate-900 border-b border-slate-900 pb-1.5">
              <span className="uppercase">{schoolSettings.schoolName.trim() || 'ĐƠN VỊ: ..............................'}</span>
              <span className="uppercase">
                KẾ HOẠCH BÀI DẠY {subjectCfg.fullOfficialName} · KHỐI {activePlan.grade} · TUẦN {selectedWeek}
              </span>
            </div>

            {/* Week + Date Row + Inline Edit Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-900">
              <span className="font-bold uppercase">TUẦN {selectedWeek}</span>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{customApprovalDate}</span>
                <button
                  onClick={() => setIsDirectEditMode(!isDirectEditMode)}
                  className={`no-print px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs ${
                    isDirectEditMode
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isDirectEditMode ? 'Đang Sửa Trực Tiếp (Tự động lưu)' : 'Sửa Trực Tiếp Giáo Án'}
                </button>
              </div>
            </div>

            {/* Centered Official Title Block */}
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-sm text-slate-900 uppercase">
                KẾ HOẠCH DẠY HỌC {subjectCfg.fullOfficialName} LỚP {activePlan.grade}
              </h3>
              <p className="text-xs font-bold text-slate-900 uppercase">{activePlan.topic}</p>
              <h4 className="text-sm font-extrabold text-slate-900 uppercase">
                {activePlan.title}
              </h4>
            </div>

            {/* I. YÊU CẦU CẦN ĐẠT */}
            <div className="space-y-1.5 text-xs text-slate-900 leading-relaxed">
              <h4 className="font-extrabold uppercase text-slate-900">I. YÊU CẦU CẦN ĐẠT:</h4>
              <div>
                <p className="font-bold">1. Năng lực đặc thù</p>
                <p>- {activePlan.specialCompetencies?.healthCare}</p>
                <p>- {activePlan.specialCompetencies?.basicMovement}</p>
                <p>- {activePlan.specialCompetencies?.sportsCompetency}</p>
                {activePlan.specialCompetencies?.disabledStudents && (
                  <p className="italic text-slate-700">
                    * Học sinh khuyết tật: {activePlan.specialCompetencies.disabledStudents}
                  </p>
                )}
              </div>
              <div>
                <p className="font-bold">2. Năng lực chung</p>
                <p>- {activePlan.generalCompetencies?.selfControl}</p>
                <p>- {activePlan.generalCompetencies?.communication}</p>
                <p>- {activePlan.generalCompetencies?.problemSolving}</p>
              </div>
              <div>
                <p className="font-bold">3. Phẩm chất</p>
                <p>- {activePlan.qualities?.responsibility}</p>
                <p>- {activePlan.qualities?.honesty}</p>
                <p>- {activePlan.qualities?.kindness}</p>
              </div>
              <div>
                <p className="font-bold">4. Tích hợp:</p>
                <p>
                  - {activePlan.integrations?.digitalSkill}: {activePlan.integrations?.digitalDescription}
                </p>
                {activePlan.integrations?.lifeSkills && <p>- {activePlan.integrations.lifeSkills}</p>}
                {activePlan.integrations?.environmentalEducation && (
                  <p>- {activePlan.integrations.environmentalEducation}</p>
                )}
              </div>
            </div>

            {/* II. ĐỒ DÙNG DẠY HỌC */}
            <div className="space-y-1 text-xs text-slate-900 leading-relaxed">
              <h4 className="font-extrabold uppercase text-slate-900">II. ĐỒ DÙNG DẠY HỌC:</h4>
              <p>- GV: {activePlan.locationEquipment?.equipmentGv || subjectCfg.defaultEquipGv}</p>
              <p>- HS: {activePlan.locationEquipment?.equipmentHs || subjectCfg.defaultEquipHs}</p>
            </div>

            {/* III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU (Flexible 2 / 3 / 4 Columns) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-extrabold uppercase text-slate-900 text-xs">
                  III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU:
                </h4>
                <span className="sm:hidden text-[11px] text-slate-500 font-medium no-print">
                  ← Vuốt ngang →
                </span>
              </div>
              <div className="overflow-x-auto touch-scroll-x border border-slate-900">
                <table className="w-full min-w-[580px] text-xs text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-900 font-bold text-center border-b border-slate-900">
                    <tr>
                      {tableConfig.showContentCol && (
                        <th className="p-2.5 w-1/4 border-r border-slate-900">{subjectCfg.col1Label}</th>
                      )}
                      {tableConfig.showDurationCol && (
                        <th className="p-2.5 w-24 text-center border-r border-slate-900">Thời lượng</th>
                      )}
                      <th
                        className={`p-2.5 border-r border-slate-900 ${
                          !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[55%]' : 'w-1/3'
                        }`}
                      >
                        Hoạt động của giáo viên
                      </th>
                      <th
                        className={`p-2.5 ${
                          !tableConfig.showContentCol && !tableConfig.showDurationCol ? 'w-[45%]' : 'w-1/3'
                        }`}
                      >
                        {tableConfig.showDiagramInHs
                          ? 'Hoạt động của học sinh / Sơ đồ'
                          : 'Hoạt động của học sinh'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900">
                    {activePlan.rows.map((row, idx) => {
                      const { title: headingTitle, subtitle: headingSubtitle } = parseRowHeading(
                        row,
                        !tableConfig.showDurationCol
                      );

                      return (
                        <React.Fragment key={idx}>
                          {/* Merged Activity Header Row when in 2-column mode (!showContentCol) */}
                          {!tableConfig.showContentCol && (
                            <tr className="bg-white">
                              <td colSpan={totalTableCols} className="p-2.5 border-b border-slate-900 text-slate-900 leading-relaxed">
                                {isDirectEditMode ? (
                                  <div className="space-y-1.5">
                                    <div className="flex flex-wrap gap-2">
                                      <input
                                        type="text"
                                        value={row.content.split('\n')[0] || ''}
                                        onChange={(e) => {
                                          const rest = row.content.split('\n').slice(1).join('\n');
                                          handleUpdateActiveRow(
                                            idx,
                                            'content',
                                            rest ? `${e.target.value}\n${rest}` : e.target.value
                                          );
                                        }}
                                        className="flex-1 min-w-[200px] px-2 py-1 border border-slate-300 rounded font-bold text-xs"
                                      />
                                      {!tableConfig.showDurationCol && (
                                        <input
                                          type="text"
                                          value={row.lvd}
                                          onChange={(e) => handleUpdateActiveRow(idx, 'lvd', e.target.value)}
                                          className="w-24 px-2 py-1 border border-slate-300 rounded text-center font-semibold text-xs"
                                        />
                                      )}
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={row.objective ?? headingSubtitle}
                                      onChange={(e) => handleUpdateActiveRow(idx, 'objective', e.target.value)}
                                      className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                                      placeholder="Mục tiêu hoạt động..."
                                    />
                                  </div>
                                ) : (
                                  <div>
                                    <p className="font-bold text-slate-900">{headingTitle}</p>
                                    {(row.objective || headingSubtitle) && (
                                      <p className="text-slate-900 whitespace-pre-line">
                                        - Mục tiêu: {row.objective || headingSubtitle}
                                      </p>
                                    )}
                                    <p className="font-bold text-slate-900">- Cách tiến hành:</p>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}

                          {/* Content Row */}
                          <tr>
                            {tableConfig.showContentCol && (
                              <td className="p-2.5 border-r border-slate-900 align-top font-medium text-slate-900 whitespace-pre-line leading-relaxed">
                                {isDirectEditMode ? (
                                  <textarea
                                    rows={4}
                                    value={row.content}
                                    onChange={(e) => handleUpdateActiveRow(idx, 'content', e.target.value)}
                                    className="w-full p-2 border border-slate-300 rounded-lg text-xs font-medium bg-white"
                                  />
                                ) : (
                                  row.content
                                )}
                                {tableConfig.showSgkImageInGv && row.contentImgUrl && (
                                  <div className="mt-2 text-center">
                                    {row.contentImgTitle && (
                                      <p className="text-[11px] italic text-slate-800 mb-1">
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
                            )}

                            {tableConfig.showDurationCol && (
                              <td className="p-2.5 border-r border-slate-900 align-top text-center font-bold text-slate-900 whitespace-pre-line">
                                {isDirectEditMode ? (
                                  <input
                                    type="text"
                                    value={row.lvd}
                                    onChange={(e) => handleUpdateActiveRow(idx, 'lvd', e.target.value)}
                                    className="w-full p-1 border border-slate-300 rounded text-center text-xs font-bold"
                                  />
                                ) : (
                                  row.lvd
                                )}
                              </td>
                            )}

                            {/* Hoạt động của giáo viên */}
                            <td className="p-2.5 border-r border-slate-900 align-top text-slate-900 whitespace-pre-line leading-relaxed">
                              {isDirectEditMode ? (
                                <textarea
                                  rows={6}
                                  value={row.gv}
                                  onChange={(e) => handleUpdateActiveRow(idx, 'gv', e.target.value)}
                                  className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                />
                              ) : (
                                row.gv
                              )}

                              {!tableConfig.showContentCol && tableConfig.showSgkImageInGv && row.contentImgUrl && (
                                <div className="mt-2.5 pt-2 border-t border-slate-200 text-center">
                                  {row.contentImgTitle && (
                                    <p className="text-[11px] italic text-slate-800 mb-1">
                                      {row.contentImgTitle}
                                    </p>
                                  )}
                                  <img
                                    src={row.contentImgUrl}
                                    alt={row.contentImgTitle || ''}
                                    referrerPolicy="no-referrer"
                                    className="max-h-36 mx-auto object-contain rounded"
                                  />
                                </div>
                              )}
                            </td>

                            {/* Hoạt động của học sinh */}
                            <td className="p-2.5 align-top text-slate-900 whitespace-pre-line leading-relaxed">
                              {isDirectEditMode ? (
                                <textarea
                                  rows={6}
                                  value={row.hs}
                                  onChange={(e) => handleUpdateActiveRow(idx, 'hs', e.target.value)}
                                  className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                />
                              ) : (
                                row.hs
                              )}

                              {tableConfig.showDiagramInHs && row.hsImgUrl && (
                                <div className="mt-2.5 p-1.5 bg-white border border-slate-200 rounded-lg text-center">
                                  <img
                                    src={row.hsImgUrl}
                                    alt={row.hsImgTitle || ''}
                                    referrerPolicy="no-referrer"
                                    className="max-h-28 mx-auto object-contain rounded"
                                  />
                                  {row.hsImgTitle && (
                                    <span className="text-[10px] text-slate-600 block text-center mt-1 font-semibold">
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

            {/* IV. ĐIỀU CHỈNH SAU BÀI DẠY (NẾU CÓ) & BORDERED SIGNATURE TABLE MATCHING PDF */}
            <div className="pt-2 space-y-5 text-xs text-slate-900">
              <div className="space-y-1.5">
                <h4 className="font-extrabold uppercase text-slate-900">
                  IV. ĐIỀU CHỈNH SAU BÀI DẠY (NẾU CÓ):
                </h4>
                {activePlan.postLessonAdjustment ? (
                  <p className="text-slate-800 italic">{activePlan.postLessonAdjustment}</p>
                ) : (
                  <div className="space-y-2 text-slate-600 tracking-widest overflow-hidden">
                    <p>....................................................................................................................................................</p>
                    <p>....................................................................................................................................................</p>
                    <p>....................................................................................................................................................</p>
                  </div>
                )}
              </div>

              {/* Bordered 3-Column Approval Box */}
              <table className="w-full border-collapse border border-slate-900 text-center">
                <tbody>
                  <tr>
                    <td className="w-1/3 border border-slate-900 p-3 align-top">
                      <p className="font-bold uppercase text-slate-900">DUYỆT CỦA BGH</p>
                      <p className="font-semibold text-slate-900 mt-14 min-h-[1.25rem]">
                        {schoolSettings.approverPrincipal.trim() || ''}
                      </p>
                    </td>
                    <td className="w-1/3 border border-slate-900 p-3 align-top">
                      <p className="font-bold uppercase text-slate-900">TỔ TRƯỞNG</p>
                      <p className="font-semibold text-slate-900 mt-14 min-h-[1.25rem]">
                        {schoolSettings.approverHead.trim() || ''}
                      </p>
                    </td>
                    <td className="w-1/3 border border-slate-900 p-3 align-top">
                      <p className="font-bold uppercase text-slate-900">GVBM</p>
                      <p className="font-semibold text-slate-900 mt-14 min-h-[1.25rem]">
                        {schoolSettings.teacherName.trim() || ''}
                      </p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: NẠP FILE KẾ HOẠCH TUẦN */}
      {isUploadPlanModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Upload className={`w-5 h-5 ${subjectCfg.accentText}`} />
                Nạp File Kế Hoạch Tuần · {subjectCfg.name} (Word / Text)
              </h3>
              <button
                onClick={() => setIsUploadPlanModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div
                onClick={() => filePlanInputRef.current?.click()}
                className="border-2 border-dashed border-blue-400 bg-blue-50/50 hover:bg-blue-50 rounded-2xl p-6 text-center cursor-pointer transition"
              >
                <FileText className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">
                  Nhấp để chọn File Kế hoạch Tuần (.docx, .txt, .html)
                </h4>
                <p className="text-slate-500 text-[11px] mt-1">
                  Hệ thống tự động đọc lịch báo giảng môn {subjectCfg.name}, phân tích nội dung tích hợp và cập nhật vào bảng kế hoạch tuần.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Hoặc Dán Trực Tiếp Bảng / Văn Bản Kế Hoạch Tuần Vào Đây:
                </label>
                <textarea
                  rows={6}
                  value={pasteTableText}
                  onChange={(e) => setPasteTableText(e.target.value)}
                  placeholder="Dán nội dung bảng Word hoặc văn bản kế hoạch tuần..."
                  className="w-full p-3 border border-slate-300 rounded-xl text-xs bg-slate-50 focus:bg-white"
                />
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
              <button
                onClick={() => setIsUploadPlanModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  if (pasteTableText.trim()) {
                    parseAndApplyWeeklyPlan(pasteTableText);
                    setIsUploadPlanModalOpen(false);
                    showToast('Đã nạp và cập nhật bảng kế hoạch tuần thành công!');
                  }
                }}
                disabled={!pasteTableText.trim()}
                className={`px-4 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white font-bold rounded-xl text-xs shadow-xs disabled:opacity-50`}
              >
                Cập Nhật Kế Hoạch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RÀ SOÁT & ĐỐI CHIẾU CHUẨN SGK */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">
                  Rà Soát & Đối Chiếu Chuẩn SGK · {subjectCfg.name} · Khối {selectedGradeTab} · Tuần {selectedWeek}
                </h3>
              </div>
              <button
                onClick={() => setIsAuditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase">Mức Độ Đồng Bộ Chuẩn SGK (Khối {selectedGradeTab}):</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl font-extrabold text-emerald-600">{auditReport.overallSyncRate}% Chuẩn</span>
                    <span className="text-xs text-slate-500">
                      ({auditReport.passedChecks}/{auditReport.totalChecks} tiêu chí đạt chuẩn CV 2345)
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleAutoSyncAllCurriculum}
                  className={`px-4 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl font-bold transition flex items-center gap-1.5 shadow-sm`}
                >
                  <RefreshCw className="w-4 h-4" /> Đồng Bộ 100% Chuẩn SGK Khối {selectedGradeTab}
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase">
                    <tr>
                      <th className="p-2.5 border-b">Khối / Tiết</th>
                      <th className="p-2.5 border-b">Bài Học Hiện Tại</th>
                      <th className="p-2.5 border-b">Tranh SGK</th>
                      <th className="p-2.5 border-b">Giảm Tải HSKT</th>
                      <th className="p-2.5 border-b text-center">Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {auditReport.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-slate-800 whitespace-nowrap">
                          Khối {item.grade} · Tiết {item.ppct}
                        </td>
                        <td className="p-2.5 text-slate-700">{item.currentTitle}</td>
                        <td className="p-2.5">
                          <span className={`font-semibold ${item.hasVisuals ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {item.hasVisuals ? 'Đầy đủ học liệu' : 'Thiếu ảnh minh họa'}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <span className={`font-semibold ${item.hasDisabledNote ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {item.hasDisabledNote ? 'Đã tích hợp' : 'Cần bổ sung'}
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              item.status === 'synced'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            <CheckCircle className="w-3 h-3" />
                            {item.status === 'synced' ? 'Chuẩn SGK' : 'Cần đồng bộ'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 flex justify-end bg-slate-50">
              <button
                onClick={() => setIsAuditModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
