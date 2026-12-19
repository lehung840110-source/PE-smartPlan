import React, { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import {
  LessonTableConfig,
  ScenarioItem,
  SchoolSettings,
  SgkImageItem,
} from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { SUBJECTS_LIST } from '../data/multiSubjectData';
import {
  ActivityLogRecord,
  UserProfileRecord,
  getTodayDateKey,
  isUserAdmin,
  updateAdminUserFlags,
} from '../lib/firebase';
import {
  Shield,
  X,
  ZoomIn,
  ZoomOut,
  Save,
  Download,
  Upload,
  RotateCcw,
  RefreshCw,
  Cloud,
  Mail,
  Send,
  Copy,
  Search,
  CheckCircle2,
  Smartphone,
  Monitor,
  Settings,
  BarChart3,
  LogIn,
} from 'lucide-react';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSignInGoogle: () => Promise<void>;
  adminUsers: UserProfileRecord[];
  adminLogs: ActivityLogRecord[];
  isLoadingAdminStats: boolean;
  onRefreshAdminStats: () => Promise<void>;
  schoolSettings: SchoolSettings;
  onSaveSchoolSettings: (next: SchoolSettings) => void;
  images: SgkImageItem[];
  scenarios: ScenarioItem[];
  allMasterPlans: Record<string, MasterPlanItem>;
  tableConfig: LessonTableConfig;
  currentWeek: number;
  onResetData: () => void;
  onImportBackup: (data: {
    schoolSettings?: SchoolSettings;
    images?: SgkImageItem[];
    scenarios?: ScenarioItem[];
    allMasterPlans?: Record<string, MasterPlanItem>;
    tableConfig?: LessonTableConfig;
  }) => void;
  showToast: (msg: string) => void;
}

type AdminFilterType = 'all' | 'unsent' | 'sent' | 'replied' | 'mobile' | 'near_limit' | 'today';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  user,
  onSignInGoogle,
  adminUsers,
  adminLogs,
  isLoadingAdminStats,
  onRefreshAdminStats,
  schoolSettings,
  onSaveSchoolSettings,
  images,
  scenarios,
  allMasterPlans,
  tableConfig,
  currentWeek,
  onResetData,
  onImportBackup,
  showToast,
}) => {
  const [zoomLevel, setZoomLevel] = useState<'normal' | 'large' | 'xlarge'>(() => {
    try {
      const saved = localStorage.getItem('smartplan_admin_zoom');
      if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {
      // ignore
    }
    return 'large';
  });

  const [activeSection, setActiveSection] = useState<'cloud_stats' | 'school_config'>('cloud_stats');
  const [filterType, setFilterType] = useState<AdminFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [gmailNotice, setGmailNotice] = useState<string | null>(null);
  const [formSettings, setFormSettings] = useState<SchoolSettings>(schoolSettings);

  useEffect(() => {
    setFormSettings(schoolSettings);
  }, [schoolSettings, isOpen]);

  useEffect(() => {
    if (isOpen && isUserAdmin(user)) {
      void onRefreshAdminStats();
    }
  }, [isOpen, user]);

  const isAdmin = isUserAdmin(user);
  const todayKey = getTodayDateKey();

  const stats = useMemo(() => {
    const loginLogs = adminLogs.filter((l) => l.eventType === 'login');
    const todayLogins = loginLogs.filter((l) => l.dateKey === todayKey).length;
    const totalLogins = adminUsers.reduce((acc, u) => acc + (u.loginCount || 0), 0);
    const mobileUsers = adminUsers.filter((u) => u.deviceType === 'mobile' || u.deviceType === 'tablet');
    const desktopUsers = adminUsers.filter((u) => u.deviceType === 'desktop');
    const totalCreated = adminUsers.reduce((acc, u) => acc + (u.createdPlansCount || 0), 0);
    const totalExported = adminUsers.reduce((acc, u) => acc + (u.exportedCount || 0), 0);
    const onlineCount = adminUsers.filter((u) => u.isOnline).length;
    const nearLimitUsers = adminUsers.filter(
      (u) => u.role !== 'admin' && (u.weeklyLimit || 4) - (u.weeksUsed || 0) <= 1
    );

    const nonAdminUsers = adminUsers.filter((u) => u.role !== 'admin');
    const sentUsers = nonAdminUsers.filter((u) => u.thankYouSent);
    const unsentUsers = nonAdminUsers.filter((u) => !u.thankYouSent);
    const repliedUsers = nonAdminUsers.filter((u) => u.hasReplied);

    const last7Days: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const count = loginLogs.filter((l) => l.dateKey === key).length;
      last7Days.push({
        key,
        label: i === 0 ? 'Hôm nay' : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        count,
        isToday: i === 0,
      });
    }
    const last7Total = last7Days.reduce((s, d) => s + d.count, 0);
    const maxDay = Math.max(1, ...last7Days.map((d) => d.count));

    const todayUids = new Set(loginLogs.filter((l) => l.dateKey === todayKey).map((l) => l.uid));

    return {
      todayLogins,
      totalLogins,
      mobileCount: mobileUsers.length,
      desktopCount: desktopUsers.length,
      totalCreated,
      totalExported,
      onlineCount,
      nearLimitCount: nearLimitUsers.length,
      nonAdminCount: nonAdminUsers.length,
      sentUsers,
      unsentUsers,
      repliedUsers,
      last7Days,
      last7Total,
      maxDay,
      todayUids,
    };
  }, [adminUsers, adminLogs, todayKey]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...adminUsers]
      .filter((u) => {
        if (filterType === 'unsent' && (u.role === 'admin' || u.thankYouSent)) return false;
        if (filterType === 'sent' && !u.thankYouSent) return false;
        if (filterType === 'replied' && !u.hasReplied) return false;
        if (filterType === 'mobile' && u.deviceType === 'desktop') return false;
        if (
          filterType === 'near_limit' &&
          (u.role === 'admin' || (u.weeklyLimit || 4) - (u.weeksUsed || 0) > 1)
        ) {
          return false;
        }
        if (filterType === 'today' && !stats.todayUids.has(u.uid)) return false;
        if (q) {
          const hay = `${u.displayName} ${u.email} ${u.schoolName || ''} ${u.lastDeviceLabel || ''}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (b.role === 'admin' && a.role !== 'admin') return 1;
        return (b.loginCount || 0) - (a.loginCount || 0);
      });
  }, [adminUsers, filterType, searchQuery, stats.todayUids]);

  if (!isOpen) return null;

  const setAndSaveZoom = (next: 'normal' | 'large' | 'xlarge') => {
    setZoomLevel(next);
    try {
      localStorage.setItem('smartplan_admin_zoom', next);
    } catch {
      // ignore
    }
  };

  const textScaleClass =
    zoomLevel === 'xlarge'
      ? 'text-lg leading-relaxed'
      : zoomLevel === 'large'
      ? 'text-base leading-relaxed'
      : 'text-sm leading-normal';

  const inputScaleClass =
    zoomLevel === 'xlarge'
      ? 'w-full px-4 py-3 border-2 border-slate-300 rounded-xl text-lg font-medium bg-white focus:border-emerald-600 focus:outline-hidden'
      : zoomLevel === 'large'
      ? 'w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-base font-medium bg-white focus:border-emerald-600 focus:outline-hidden'
      : 'w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-medium bg-white focus:border-emerald-600 focus:outline-hidden';

  const buildThankYouBody = (teacherName: string) =>
    `Kính chào thầy/cô ${teacherName},\n\nTrân trọng cảm ơn thầy/cô đã đăng nhập và trải nghiệm phần mềm Smart Plan 2.0 (Hỗ trợ soạn Kế hoạch bài dạy 5 bộ môn chuẩn GDPT 2018 - CV 2345).\n\nNếu cần hỗ trợ thêm về mẫu giáo án 2 cột, đồng bộ Google Drive hoặc mở rộng lượt sử dụng, thầy/cô cứ phản hồi lại thư này nhé.\n\nTrân trọng,\nBan Quản Trị Smart Plan 2.0`;

  const handleOpenGmailCompose = async (targetUsers: UserProfileRecord[]) => {
    if (targetUsers.length === 0) {
      showToast('Không có tài khoản nào được chọn để gửi thư cảm ơn.');
      return;
    }
    const recipients = targetUsers.map((u) => u.email).join(',');
    const first = targetUsers[0];
    const subject = encodeURIComponent('[Smart Plan 2.0] Trân trọng cảm ơn thầy/cô đã sử dụng phần mềm');
    const body = encodeURIComponent(
      targetUsers.length === 1
        ? buildThankYouBody(first.displayName)
        : buildThankYouBody('Quý thầy/cô')
    );
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      recipients
    )}&su=${subject}&body=${body}`;

    // Open Gmail Web in a new tab via anchor click (avoids window.open restriction)
    const a = document.createElement('a');
    a.href = gmailUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    const nowIso = new Date().toISOString();
    for (const u of targetUsers) {
      try {
        await updateAdminUserFlags(u.uid, { thankYouSent: true, thankYouSentAt: nowIso });
      } catch {
        // ignore single failure
      }
    }
    await onRefreshAdminStats();
    const noticeMsg =
      targetUsers.length === 1
        ? `Đã mở Gmail soạn thư cảm ơn cho ${first.displayName} (${first.email}) và đánh dấu đã gửi!`
        : `Đã mở Gmail soạn thư cảm ơn cho ${targetUsers.length} tài khoản và đánh dấu đã gửi!`;
    setGmailNotice(noticeMsg);
    showToast(noticeMsg);
  };

  const handleCopyZaloMessage = () => {
    const msg = `Trân trọng cảm ơn quý thầy/cô đã đồng hành cùng Smart Plan 2.0 (Âm nhạc · Mỹ thuật · Lịch sử & Địa lí · TN&XH · Đạo đức chuẩn GDPT 2018). Chúc quý thầy/cô soạn giảng nhẹ nhàng và hiệu quả!`;
    navigator.clipboard?.writeText(msg).then(() => {
      showToast('Đã chép mẫu tin nhắn cảm ơn Zalo vào bộ nhớ tạm!');
    });
  };

  const handleToggleUserFlag = async (
    target: UserProfileRecord,
    field: 'thankYouSent' | 'hasReplied'
  ) => {
    const nextVal = !target[field];
    await updateAdminUserFlags(target.uid, {
      [field]: nextVal,
      ...(field === 'thankYouSent' && nextVal ? { thankYouSentAt: new Date().toISOString() } : {}),
    });
    await onRefreshAdminStats();
    showToast(`Đã cập nhật trạng thái cho ${target.displayName}!`);
  };

  const handleGrantMoreWeeks = async (target: UserProfileRecord) => {
    const nextLimit = (target.weeklyLimit || 4) + 4;
    await updateAdminUserFlags(target.uid, { weeklyLimit: nextLimit });
    await onRefreshAdminStats();
    showToast(`Đã cấp thêm 4 tuần cho ${target.displayName} (Tổng giới hạn: ${nextLimit} tuần)!`);
  };

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSchoolSettings(formSettings);
    showToast('Đã lưu cấu hình Nhà trường & Ban Giám Hiệu thành công!');
  };

  const handleExportFullBackup = () => {
    const payload = {
      app: 'Smart Plan 2.0',
      exportedAt: new Date().toISOString(),
      schoolSettings: formSettings,
      tableConfig,
      images,
      scenarios,
      allMasterPlans,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartPlan2_Backup_5Mon_Tuan${currentWeek}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống bản sao lưu toàn bộ dữ liệu 5 bộ môn (.json)!');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onImportBackup(parsed);
      showToast(`Đã khôi phục dữ liệu thành công từ file "${file.name}"!`);
    } catch {
      showToast('File sao lưu không hợp lệ. Vui lòng chọn đúng file JSON của Smart Plan 2.0.');
    } finally {
      e.target.value = '';
    }
  };

  const toggleSelectAllUnsent = () => {
    const unsentIds = stats.unsentUsers.map((u) => u.uid);
    const allSelected = unsentIds.length > 0 && unsentIds.every((id) => selectedUids.includes(id));
    setSelectedUids(allSelected ? [] : unsentIds);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 no-print">
      <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh]">
        {/* EXACT PE SmartPlan 2.0 Emerald Header + Accessible Zoom Switcher */}
        <div className="px-5 py-4 bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-extrabold text-lg sm:text-xl tracking-tight">
                Thống Kê Thiết Bị, Lượt Tạo/Tải & Giới Hạn 4 Tuần (Cloud)
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 tabular-nums">
                {stats.totalLogins} lượt ĐN · {stats.mobileCount} Điện thoại/MTB · {stats.desktopCount} Máy tính · Đồng bộ Cloud trực tuyến
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Eye-friendly Zoom Switcher for nearsighted eyes */}
            <div className="flex items-center gap-1 bg-emerald-950/45 p-1 rounded-xl border border-emerald-500/60">
              <button
                type="button"
                onClick={() => setAndSaveZoom('normal')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  zoomLevel === 'normal' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <ZoomOut className="w-3.5 h-3.5" /> 100%
              </button>
              <button
                type="button"
                onClick={() => setAndSaveZoom('large')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  zoomLevel === 'large' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                115% (To rõ)
              </button>
              <button
                type="button"
                onClick={() => setAndSaveZoom('xlarge')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  zoomLevel === 'xlarge' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <ZoomIn className="w-3.5 h-3.5" /> 130% (Rất to)
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onRefreshAdminStats()}
                disabled={isLoadingAdminStats}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingAdminStats ? 'animate-spin' : ''}`} />
                Cập nhật
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 bg-white/15 hover:bg-white/25 rounded-xl text-white transition cursor-pointer"
              title="Đóng màn hình Quản trị"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Switcher Bar */}
        <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSection('cloud_stats')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeSection === 'cloud_stats'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> Thống Kê Truy Cập & Tài Khoản Cloud
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('school_config')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeSection === 'school_config'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Settings className="w-4 h-4" /> Cấu Hình Trường / BGH & 5 Bộ Môn
            </button>
          </div>

          <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
            <Cloud className="w-4 h-4 text-emerald-600" />
            Đã đồng bộ đa thiết bị (Điện thoại + Máy tính · {adminLogs.length} sự kiện Cloud)
          </span>
        </div>

        {/* Body */}
        <div className={`p-5 overflow-y-auto flex-1 space-y-5 bg-slate-50 ${textScaleClass}`}>
          {activeSection === 'cloud_stats' ? (
            !isAdmin ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-4 max-w-xl mx-auto my-6">
                <Shield className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-extrabold text-slate-900">
                  Đăng Nhập Tài Khoản Quản Trị (Admin)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Vui lòng đăng nhập bằng tài khoản Google quản trị viên (<strong>lehung840110@gmail.com</strong>) để xem thống kê thiết bị trực tuyến, biểu đồ 7 ngày và quản lý danh sách giáo viên.
                </p>
                <div className="flex justify-center gap-3">
                  {!user && (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" /> Đăng nhập bằng Google
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveSection('school_config')}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-bold cursor-pointer"
                  >
                    Mở Cấu Hình Trường / BGH
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Gmail Thank-you Toast Banner (exact match to PE SmartPlan 2.0 screenshot) */}
                {gmailNotice && (
                  <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-2 text-sm font-semibold">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      {gmailNotice}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGmailNotice(null)}
                      className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Top 4 KPI Cards (Exact PE SmartPlan 2.0 Layout) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-xs font-bold text-slate-500">Đăng nhập hôm nay</p>
                    <p className="text-3xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                      {stats.todayLogins}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      Tổng: {stats.totalLogins} lượt · 7 ngày: {stats.last7Total}
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-xs font-bold text-slate-500">Thiết bị đăng nhập</p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {adminUsers.length}{' '}
                      <span className="text-base font-bold text-slate-600">thiết bị</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      ĐT/MTB: {stats.mobileCount} · Máy tính: {stats.desktopCount}
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-xs font-bold text-slate-500">Tổng Tạo & Tải về</p>
                    <p className="text-3xl font-extrabold text-teal-700 mt-1 tabular-nums">
                      {stats.totalCreated}{' '}
                      <span className="text-slate-400 font-normal">/</span> {stats.totalExported}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {stats.totalCreated} lượt tạo · {stats.totalExported} lượt tải
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                    <p className="text-xs font-bold text-slate-500">Tài khoản & Hết lượt</p>
                    <p className="text-3xl font-extrabold text-violet-700 mt-1 tabular-nums">
                      {adminUsers.length}{' '}
                      <span className="text-sm font-bold text-emerald-600">
                        ({stats.onlineCount} online)
                      </span>
                    </p>
                    <p className="text-xs text-rose-600 font-semibold mt-1 tabular-nums">
                      Sắp/Hết 4 tuần: {stats.nearLimitCount} TK
                    </p>
                  </div>
                </div>

                {/* 7-Day Login Detail Bar Chart (Exact PE SmartPlan 2.0 Layout) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-slate-900">
                      Chi tiết lượt đăng nhập 7 ngày gần nhất
                    </h3>
                    <span className="text-xs font-bold text-emerald-700 tabular-nums">
                      Tổng 7 ngày: {stats.last7Total} lượt
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-3 items-end h-28 pt-4">
                    {stats.last7Days.map((day) => {
                      const heightPct =
                        day.count > 0 ? Math.max(16, Math.round((day.count / stats.maxDay) * 100)) : 8;
                      return (
                        <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1">
                          <span className="text-xs font-bold text-slate-700 tabular-nums">
                            {day.count}
                          </span>
                          <div
                            className={`w-10 max-w-full rounded-t-lg transition-all ${
                              day.isToday ? 'bg-teal-700' : 'bg-teal-400'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                          <span
                            className={`text-xs tabular-nums ${
                              day.isToday ? 'font-extrabold text-teal-800' : 'text-slate-500'
                            }`}
                          >
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Thank-You Email Management Section (Exact PE SmartPlan 2.0 Layout) */}
                <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-extrabold text-emerald-950 flex items-center gap-2">
                        <Mail className="w-5 h-5 text-emerald-700" />
                        Quản Lý Gửi Thư Cảm Ơn · Gửi Đồng Loạt & Kiểm Tra Phản Hồi Mail
                      </h3>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Theo dõi tài khoản đã gửi / chưa gửi thư cảm ơn và gửi đồng loạt qua Gmail Web hoặc Zalo
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRefreshAdminStats()}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Cập nhật trạng thái Mail
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenGmailCompose(stats.unsentUsers)}
                      className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Gửi đồng loạt chưa gửi ({stats.unsentUsers.length} TK)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const targets =
                          selectedUids.length > 0
                            ? adminUsers.filter((u) => selectedUids.includes(u.uid))
                            : stats.unsentUsers;
                        void handleOpenGmailCompose(targets);
                      }}
                      className="px-3.5 py-2 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" /> Soạn & Gửi Gmail Web
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyZaloMessage}
                      className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Chép Zalo
                    </button>
                  </div>

                  {/* 3 Summary Cards: Đã gửi / Chưa gửi / Đã phản hồi */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-3.5 rounded-xl border border-emerald-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800">Đã gửi thư</span>
                        <span className="text-sm font-extrabold text-emerald-700 tabular-nums">
                          {stats.sentUsers.length}/{stats.nonAdminCount} TK
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {stats.sentUsers.length > 0
                          ? stats.sentUsers.map((u) => u.displayName).join(', ')
                          : 'Chưa có tài khoản nào được đánh dấu'}
                      </p>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-amber-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-800">Chưa gửi thư</span>
                        <span className="text-sm font-extrabold text-amber-700 tabular-nums">
                          {stats.unsentUsers.length} TK
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {stats.unsentUsers.length > 0
                          ? stats.unsentUsers.map((u) => u.displayName).join(', ')
                          : 'Đã gửi đầy đủ tất cả giáo viên'}
                      </p>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-blue-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-800">Đã gửi mail / Góp ý</span>
                        <span className="text-sm font-extrabold text-blue-700 tabular-nums">
                          {stats.repliedUsers.length} TK
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {stats.repliedUsers.length > 0
                          ? stats.repliedUsers.map((u) => u.displayName).join(', ')
                          : 'Đánh dấu khi nhận được thư góp ý từ giáo viên'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Filter Tabs + Search + Real Accounts List */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'all', label: `Tất cả (${adminUsers.length})` },
                      { id: 'unsent', label: `Chưa gửi (${stats.unsentUsers.length})` },
                      { id: 'sent', label: `Đã gửi (${stats.sentUsers.length})` },
                      { id: 'replied', label: `Đã phản hồi (${stats.repliedUsers.length})` },
                      { id: 'mobile', label: `ĐT (${stats.mobileCount})` },
                      { id: 'near_limit', label: `Sắp/Hết (${stats.nearLimitCount})` },
                      { id: 'today', label: `Hôm nay (${stats.todayUids.size})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilterType(tab.id as AdminFilterType)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          filterType === tab.id
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={
                          stats.unsentUsers.length > 0 &&
                          stats.unsentUsers.every((u) => selectedUids.includes(u.uid))
                        }
                        onChange={toggleSelectAllUnsent}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      Chọn {stats.unsentUsers.length} chưa gửi
                    </label>

                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm tên, email, trường học, thiết bị..."
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                      />
                    </div>
                  </div>

                  {/* User Rows */}
                  {filteredUsers.length === 0 ? (
                    <div className="p-6 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                      Không có tài khoản nào khớp bộ lọc hiện tại.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredUsers.map((u) => {
                        const remaining = Math.max(0, (u.weeklyLimit || 4) - (u.weeksUsed || 0));
                        const isChecked = selectedUids.includes(u.uid);
                        return (
                          <div
                            key={u.uid}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white transition flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              {u.role !== 'admin' && (
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() =>
                                    setSelectedUids((prev) =>
                                      prev.includes(u.uid)
                                        ? prev.filter((id) => id !== u.uid)
                                        : [...prev, u.uid]
                                    )
                                  }
                                  className="mt-1 rounded border-slate-300 text-emerald-600"
                                />
                              )}
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full ${
                                      u.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                                    }`}
                                  />
                                  <span className="font-extrabold text-slate-900">{u.displayName}</span>
                                  {u.role === 'admin' ? (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                                      Quản trị
                                    </span>
                                  ) : (
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-xs font-extrabold tabular-nums ${
                                        remaining <= 0
                                          ? 'bg-rose-100 text-rose-700'
                                          : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      Còn {remaining}/{u.weeklyLimit || 4}
                                    </span>
                                  )}
                                  {u.isOnline && (
                                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">
                                      Đang trực tuyến
                                    </span>
                                  )}
                                  {u.thankYouSent && (
                                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold">
                                      Đã gửi thư
                                    </span>
                                  )}
                                  {u.hasReplied && (
                                    <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-xs font-bold">
                                      Đã phản hồi
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs text-slate-600 font-medium">{u.email}</p>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
                                  <span className="flex items-center gap-1">
                                    {u.deviceType === 'desktop' ? (
                                      <Monitor className="w-3.5 h-3.5" />
                                    ) : (
                                      <Smartphone className="w-3.5 h-3.5" />
                                    )}
                                    {u.lastDeviceLabel || 'Trình duyệt Web'}
                                  </span>
                                  <span>
                                    {u.loginCount} ĐN · {u.createdPlansCount} tạo · {u.exportedCount} tải
                                  </span>
                                  {u.schoolName && <span>Đơn vị: {u.schoolName}</span>}
                                  {u.currentTab && <span>Đang hoạt động: {u.currentTab}</span>}
                                </div>
                              </div>
                            </div>

                            {u.role !== 'admin' && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenGmailCompose([u])}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Mail className="w-3.5 h-3.5" /> Gửi Gmail
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserFlag(u, 'hasReplied')}
                                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  {u.hasReplied ? 'Bỏ phản hồi' : 'Đánh dấu phản hồi'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleGrantMoreWeeks(u)}
                                  className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  +4 tuần
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )
          ) : (
            /* TAB 2: SCHOOL CONFIG & 5-SUBJECT INVENTORY */
            <div className="space-y-5">
              {/* Per-Subject Breakdown Table */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <h3 className="font-extrabold text-slate-900">
                  Thống Kê Học Liệu & Kịch Bản Theo Từng Bộ Môn (Tuần {currentWeek})
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-800 font-bold">
                      <tr>
                        <th className="p-3 border-b border-slate-200">Bộ Môn</th>
                        <th className="p-3 border-b border-slate-200">Khối Lớp</th>
                        <th className="p-3 border-b border-slate-200 text-center">Ảnh SGK</th>
                        <th className="p-3 border-b border-slate-200 text-center">Kịch Bản</th>
                        <th className="p-3 border-b border-slate-200 text-center">Giáo Án Đã Lưu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {SUBJECTS_LIST.map((subj) => {
                        const subjImgCount = images.filter((i) => i.subject === subj.id).length;
                        const subjScCount = scenarios.filter((s) => s.subject === subj.id).length;
                        const subjPlanCount = Object.values(allMasterPlans).filter(
                          (p) => p.subject === subj.id
                        ).length;
                        return (
                          <tr key={subj.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-900">{subj.name}</td>
                            <td className="p-3 text-slate-700">Khối {subj.grades.join(', ')}</td>
                            <td className="p-3 text-center font-bold text-blue-700 tabular-nums">
                              {subjImgCount}
                            </td>
                            <td className="p-3 text-center font-bold text-violet-700 tabular-nums">
                              {subjScCount}
                            </td>
                            <td className="p-3 text-center font-bold text-emerald-700 tabular-nums">
                              {subjPlanCount}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* School & Approval Configuration Form */}
              <form
                onSubmit={handleSaveInfo}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4"
              >
                <h3 className="font-extrabold text-slate-900">
                  Cấu Hình Đơn Vị, BGH Duyệt & Giáo Viên Bộ Môn (In Trên Toàn Bộ 5 Môn)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Tên Trường Học</label>
                    <input
                      type="text"
                      value={formSettings.schoolName}
                      onChange={(e) => setFormSettings({ ...formSettings, schoolName: e.target.value })}
                      className={inputScaleClass}
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Năm Học</label>
                    <input
                      type="text"
                      value={formSettings.schoolYear}
                      onChange={(e) => setFormSettings({ ...formSettings, schoolYear: e.target.value })}
                      className={inputScaleClass}
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Duyệt Của BGH</label>
                    <input
                      type="text"
                      value={formSettings.approverPrincipal || ''}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, approverPrincipal: e.target.value })
                      }
                      className={inputScaleClass}
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Tổ Trưởng Chuyên Môn</label>
                    <input
                      type="text"
                      value={formSettings.approverHead || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, approverHead: e.target.value })}
                      className={inputScaleClass}
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Giáo Viên Bộ Môn (GVBM)</label>
                    <input
                      type="text"
                      value={formSettings.teacherName}
                      onChange={(e) => setFormSettings({ ...formSettings, teacherName: e.target.value })}
                      className={inputScaleClass}
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-700">Tổ Chuyên Môn</label>
                    <input
                      type="text"
                      value={formSettings.departmentName}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, departmentName: e.target.value })
                      }
                      className={inputScaleClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportFullBackup}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Sao Lưu Toàn Bộ (.json)
                    </button>

                    <label className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> Khôi Phục Từ File
                      <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
                    </label>

                    <button
                      type="button"
                      onClick={onResetData}
                      className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Đặt Lại Dữ Liệu Gốc
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> Lưu Cấu Hình Quản Trị
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
