import React from 'react';
import { User } from 'firebase/auth';
import {
  ActivityLogRecord,
  FeatureFlagsConfig,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_DOMAIN,
  UserProfileRecord,
  isUserAdmin,
  getTodayDateKey,
} from '../lib/firebase';
import {
  Pin,
  PinOff,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Megaphone,
  Cloud,
  RefreshCw,
  LogOut,
  LogIn,
  Sparkles,
  HardDrive,
  ScanLine,
  Images,
  FileText,
  Library,
  Wand2,
  Printer,
  Shield,
  Activity,
  Award,
  Presentation,
  ClipboardCheck,
  Users,
  X,
  Info,
  BookOpen,
  Star,
} from 'lucide-react';

interface SidebarMenuProps {
  isOpen: boolean;
  isPinned: boolean;
  onToggleOpen: () => void;
  onTogglePin: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User | null;
  currentUserProfile: UserProfileRecord | null;
  featureFlags: FeatureFlagsConfig;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  savedPlansCount: number;
  imageCount: number;
  onOpenResources: () => void;
  onOpenMediaStudio: (mode: 'image' | 'video') => void;
  onOpenBackupDrive: () => void;
  onOpenMediaComms: () => void;
  onOpenAdmin: () => void;
  onOpenStudentPicker: () => void;
  onOpenPortalSection?: (section: 'about' | 'features' | 'guide' | 'feedback') => void;
  adminUsers: UserProfileRecord[];
  adminLogs: ActivityLogRecord[];
  isLoadingAdminStats: boolean;
  onRefreshAdminStats: () => void;
}

const STEP_LABELS: Record<string, { short: string; step: number }> = {
  'tab-scan': { short: 'Quét SGK', step: 1 },
  'tab-img-library': { short: 'Thư viện ảnh', step: 2 },
  'tab-extract': { short: 'Giáo án mẫu', step: 3 },
  'tab-library': { short: 'Kịch bản', step: 4 },
  'tab-generator': { short: 'Sinh GA', step: 5 },
  'tab-export': { short: 'Xem & In', step: 6 },
  'tab-presentation': { short: 'Chiếu 10 Slide', step: 7 },
  'tab-assessment': { short: 'Đề thi & TT27', step: 8 },
  'tab-about': { short: 'Giới thiệu & Đánh giá', step: 0 },
};

export const SidebarMenu: React.FC<SidebarMenuProps> = ({
  isOpen,
  isPinned,
  onToggleOpen,
  onTogglePin,
  activeTab,
  setActiveTab,
  user,
  currentUserProfile,
  featureFlags,
  onSignInGoogle,
  onSignOutGoogle,
  savedPlansCount,
  imageCount,
  onOpenResources,
  onOpenMediaStudio,
  onOpenBackupDrive,
  onOpenMediaComms,
  onOpenAdmin,
  onOpenStudentPicker,
  onOpenPortalSection,
  adminUsers,
  adminLogs,
  isLoadingAdminStats,
  onRefreshAdminStats,
}) => {
  if (!isOpen) return null;

  const isAdmin = isUserAdmin(user);
  const currentStep = STEP_LABELS[activeTab] || { short: 'Xem & In', step: 6 };

  // Feature gates (Admin always sees all tools)
  const canUseDrive = isAdmin || featureFlags.enableDriveSync;
  const canUseMediaStudio = isAdmin || featureFlags.enableAiMediaStudio;
  const canUseResources = isAdmin || featureFlags.enableLearningResources;
  const canUseStudentPicker = isAdmin || featureFlags.enableStudentPicker;
  const canUsePresentation = isAdmin || featureFlags.enablePresentationStudio;
  const canUseAssessment = isAdmin || featureFlags.enableAssessmentSuite;

  // Compute real stats from Firestore adminUsers & adminLogs (Admin-only)
  const todayKey = getTodayDateKey();
  const loginLogs = adminLogs.filter((l) => l.eventType === 'login');
  const todayLogins = loginLogs.filter((l) => l.dateKey === todayKey).length;
  const totalLogins = adminUsers.reduce((acc, u) => acc + (u.loginCount || 0), 0);
  const mobileCount = adminUsers.filter((u) => u.deviceType === 'mobile' || u.deviceType === 'tablet').length;
  const desktopCount = adminUsers.filter((u) => u.deviceType === 'desktop').length;
  const totalCreated = adminUsers.reduce((acc, u) => acc + (u.createdPlansCount || 0), 0);
  const totalExported = adminUsers.reduce((acc, u) => acc + (u.exportedCount || 0), 0);
  const onlineCount = adminUsers.filter((u) => u.isOnline).length;
  const nearLimitCount = adminUsers.filter(
    (u) => u.role !== 'admin' && (u.weeklyLimit || 4) < 900 && (u.weeklyLimit || 4) - (u.weeksUsed || 0) <= 1
  ).length;

  const last7Days: Array<{ key: string; label: string; count: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const count = loginLogs.filter((l) => l.dateKey === key).length;
    last7Days.push({
      key,
      label: String(d.getDate()),
      count,
    });
  }
  const last7Total = last7Days.reduce((s, d) => s + d.count, 0);
  const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count));
  const sortedUsers = [...adminUsers].sort((a, b) => (b.loginCount || 0) - (a.loginCount || 0));

  // Teacher quota display (non-admin)
  const teacherLimit = currentUserProfile?.weeklyLimit ?? featureFlags.defaultWeeklyLimit ?? 4;
  const teacherUsed = currentUserProfile?.weeksUsed ?? 0;
  const teacherRemaining = Math.max(0, teacherLimit - teacherUsed);
  const isVipUnlimited = teacherLimit >= 900;

  const closeOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onToggleOpen();
    }
  };

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    closeOnMobile();
  };

  const handleRunAction = (fn: () => void) => {
    fn();
    closeOnMobile();
  };

  return (
    <>
      {/* Mobile / Tablet Backdrop Overlay */}
      <div
        onClick={onToggleOpen}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden no-print"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[84vw] max-w-[300px] shadow-2xl pb-safe ${
          isPinned
            ? 'lg:relative lg:inset-auto lg:z-auto lg:w-[264px] lg:shrink-0 lg:shadow-none lg:pb-0'
            : 'lg:fixed lg:left-0 lg:top-[56px] lg:bottom-0 lg:z-40 lg:w-[264px] lg:shadow-2xl lg:pb-0'
        } bg-white border-r border-slate-200 flex flex-col no-print overflow-y-auto`}
      >
        {/* Top Sidebar Title + Pin/Collapse */}
        <div className="px-3.5 py-3 border-b border-slate-100 flex items-center justify-between gap-2 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 truncate">Danh Mục Phân Hệ</p>
            <p className="text-[11px] text-slate-500">
              {currentStep.step > 0 ? `Bước ${currentStep.step} · ${currentStep.short}` : currentStep.short}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? 'Bỏ ghim thanh bên' : 'Ghim thanh bên'}
              className={`hidden lg:inline-flex p-1.5 rounded-lg border text-xs transition cursor-pointer ${
                isPinned
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
              }`}
            >
              {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleOpen}
              title="Đóng menu"
              aria-label="Đóng danh mục phân hệ"
              className="min-w-[38px] min-h-[38px] lg:min-w-0 lg:min-h-0 p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4 lg:hidden" />
              <ChevronLeft className="w-3.5 h-3.5 hidden lg:block" />
            </button>
          </div>
        </div>

      {/* Content */}
      <div className="p-3 space-y-2.5 flex-1">
        {/* Account Row */}
        {user ? (
          <div className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-7 h-7 rounded-full border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {currentUserProfile?.displayName || user.displayName || user.email?.split('@')[0]}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {isAdmin ? 'Quản trị viên (Admin)' : currentUserProfile?.schoolName || 'Tài khoản giáo viên'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOutGoogle}
              title="Đăng xuất tài khoản"
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignInGoogle}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-emerald-600" />
            Đăng nhập bằng Google
          </button>
        )}

        {/* Teacher Quota Badge (for signed-in non-admin teachers when quota is active) */}
        {user && !isAdmin && featureFlags.enforceWeeklyQuota && (
          <div className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              Hạn mức sử dụng
            </span>
            {isVipUnlimited ? (
              <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-extrabold">
                Không giới hạn
              </span>
            ) : (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                  teacherRemaining <= 0
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-white text-emerald-800 border border-emerald-200'
                }`}
              >
                Còn {teacherRemaining}/{teacherLimit} tuần
              </span>
            )}
          </div>
        )}

        {/* Primary Module Links */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handleSelectTab('tab-export')}
            className="w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-emerald-600" />
              Thư viện Giáo án
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-extrabold tabular-nums">
              {savedPlansCount}
            </span>
          </button>

          {canUseDrive && (
            <button
              type="button"
              onClick={() => handleRunAction(onOpenBackupDrive)}
              className="w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-blue-600" />
                Sao lưu & Đồng bộ Drive
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}

          {canUseMediaStudio && (
            <button
              type="button"
              onClick={() => handleRunAction(() => onOpenMediaStudio('image'))}
              className="w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 text-xs font-bold text-indigo-900 flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Sản xuất Ảnh & Video AI
              </span>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-indigo-600 text-white rounded">
                AI
              </span>
            </button>
          )}

          {canUseResources && (
            <button
              type="button"
              onClick={() => handleRunAction(onOpenResources)}
              className="w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Images className="w-4 h-4 text-cyan-600" />
                Kho Học Liệu 5 Môn
              </span>
              <span className="text-[11px] font-bold text-slate-500 tabular-nums">{imageCount}</span>
            </button>
          )}

          {/* STRICT ADMIN-ONLY: Truyền thông FB [Admin] */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleRunAction(onOpenMediaComms)}
              className="w-full min-h-[42px] lg:min-h-0 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-between shadow-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-400" />
                Truyền thông FB
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-extrabold">
                Admin
              </span>
            </button>
          )}
        </div>

        {/* Công Cụ Lên Lớp Trực Tiếp (chỉ hiện các công cụ được Admin mở) */}
        {(canUsePresentation || canUseStudentPicker || canUseAssessment) && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-600">
              Công Cụ Lên Lớp Trực Tiếp
            </p>
            {canUsePresentation && (
              <button
                type="button"
                onClick={() => handleSelectTab('tab-presentation')}
                className={`w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${
                  activeTab === 'tab-presentation'
                    ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                    : 'bg-teal-50/70 hover:bg-teal-100/70 text-teal-900 border-teal-200'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Presentation className={`w-4 h-4 shrink-0 ${activeTab === 'tab-presentation' ? 'text-white' : 'text-teal-600'}`} />
                  <span className="truncate">Trình Chiếu 10 Slide</span>
                </span>
                <span
                  className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                    activeTab === 'tab-presentation' ? 'bg-white/20 text-white' : 'bg-teal-600 text-white'
                  }`}
                >
                  Rô-bốt
                </span>
              </button>
            )}

            {canUseStudentPicker && (
              <button
                type="button"
                onClick={() => handleRunAction(onOpenStudentPicker)}
                className="w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 text-xs font-extrabold text-rose-900 flex items-center justify-between transition cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Users className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="truncate">Vòng Quay Gọi Tên HS</span>
                </span>
                <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white shrink-0">
                  Vui
                </span>
              </button>
            )}

            {canUseAssessment && (
              <button
                type="button"
                onClick={() => handleSelectTab('tab-assessment')}
                className={`w-full min-h-[42px] lg:min-h-0 px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${
                  activeTab === 'tab-assessment'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-indigo-50/70 hover:bg-indigo-100/70 text-indigo-900 border-indigo-200'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <ClipboardCheck className={`w-4 h-4 shrink-0 ${activeTab === 'tab-assessment' ? 'text-white' : 'text-indigo-600'}`} />
                  <span className="truncate">Đề Thi · Ma Trận · TT27</span>
                </span>
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'tab-assessment' ? 'text-white' : 'text-indigo-400'}`} />
              </button>
            )}
          </div>
        )}

        {/* Workflow Steps Quick Navigation */}
        <div className="pt-2 border-t border-slate-100 space-y-1">
          <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Quy Trình Soạn &amp; Dạy Học
          </p>
          {[
            { id: 'tab-scan', label: '1. Quét & Bóc Tách SGK', icon: ScanLine, enabled: true },
            { id: 'tab-img-library', label: `2. Thư Viện Ảnh (${imageCount})`, icon: Images, enabled: true },
            { id: 'tab-extract', label: '3. Giáo Án Mẫu & Sửa', icon: FileText, enabled: true },
            { id: 'tab-library', label: '4. Thư Viện Kịch Bản', icon: Library, enabled: true },
            { id: 'tab-generator', label: '5. Sinh Giáo Án Tuần Mới', icon: Wand2, enabled: true },
            { id: 'tab-export', label: '6. Xem Trước & In', icon: Printer, enabled: true },
            { id: 'tab-presentation', label: '7. Trình Chiếu 10 Slide', icon: Presentation, enabled: canUsePresentation },
            { id: 'tab-assessment', label: '8. Đề Thi & Nhận Xét TT27', icon: ClipboardCheck, enabled: canUseAssessment },
          ]
            .filter((step) => step.enabled)
            .map((step) => {
            const Icon = step.icon;
            const active = activeTab === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleSelectTab(step.id)}
                className={`w-full min-h-[40px] lg:min-h-0 px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>

        {/* Thông Tin · Hướng Dẫn · Góp Ý Đánh Giá */}
        <div className="pt-2 border-t border-slate-100 space-y-1">
          <p className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Thông Tin &amp; Hỗ Trợ
          </p>
          {[
            { section: 'about' as const, label: 'Giới thiệu & Tính năng', icon: Info },
            { section: 'guide' as const, label: 'Hướng dẫn sử dụng', icon: BookOpen },
            { section: 'feedback' as const, label: 'Góp ý & Đánh giá sao', icon: Star },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.section}
                type="button"
                onClick={() => {
                  if (onOpenPortalSection) {
                    onOpenPortalSection(item.section);
                  } else {
                    setActiveTab('tab-about');
                  }
                  closeOnMobile();
                }}
                className="w-full min-h-[40px] lg:min-h-0 px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-2 transition cursor-pointer"
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    item.section === 'feedback' ? 'text-amber-500' : 'text-emerald-600'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <div className="px-2.5 pt-1.5 text-[10px] text-slate-400 leading-relaxed">
            <p className="font-semibold text-slate-500">{OFFICIAL_DOMAIN}</p>
            <p className="truncate">{OFFICIAL_ADMIN_EMAIL}</p>
          </div>
        </div>

        {/* STRICT ADMIN-ONLY: Thống kê truy cập [Cloud] Widget & Quản Trị */}
        {isAdmin && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <Activity className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-extrabold text-slate-800 truncate">Thống kê truy...</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                  <Cloud className="w-3 h-3" /> Cloud
                </span>
                <button
                  type="button"
                  onClick={onRefreshAdminStats}
                  title="Làm mới thống kê Cloud"
                  className="p-1 rounded-md hover:bg-slate-200 text-slate-500 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingAdminStats ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* 2x2 Mini KPI Grid */}
            <div className="grid grid-cols-2 gap-1.5">
              <div className="p-2 rounded-xl bg-white border border-slate-200">
                <p className="text-[10px] text-slate-500 font-semibold">Trong ngày</p>
                <p className="text-base font-extrabold text-slate-900 tabular-nums">{todayLogins}</p>
                <p className="text-[10px] text-slate-400 tabular-nums">Tổng: {totalLogins} ĐN</p>
              </div>
              <div className="p-2 rounded-xl bg-white border border-slate-200">
                <p className="text-[10px] text-slate-500 font-semibold">Thiết bị</p>
                <p className="text-base font-extrabold text-slate-900 tabular-nums">{adminUsers.length}</p>
                <p className="text-[10px] text-slate-400 tabular-nums">
                  {mobileCount} ĐT · {desktopCount} MT
                </p>
              </div>
              <div className="p-2 rounded-xl bg-white border border-slate-200">
                <p className="text-[10px] text-slate-500 font-semibold">Tạo / Tải</p>
                <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                  {totalCreated} / {totalExported}
                </p>
                <p className="text-[10px] text-slate-400 tabular-nums">{adminUsers.length} tài khoản</p>
              </div>
              <div className="p-2 rounded-xl bg-white border border-slate-200">
                <p className="text-[10px] text-slate-500 font-semibold">Hết/Sắp hết</p>
                <p className="text-sm font-extrabold text-rose-600 tabular-nums">{nearLimitCount} TK</p>
                <p className="text-[10px] text-emerald-600 font-semibold tabular-nums">
                  Online: {onlineCount}
                </p>
              </div>
            </div>

            {/* 7-Day Mini Bar Chart */}
            <div className="p-2 rounded-xl bg-white border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-600">Lượt đăng nhập 7 ngày</span>
                <span className="font-bold text-emerald-700 tabular-nums">{last7Total} lượt</span>
              </div>
              <div className="grid grid-cols-7 gap-1 items-end h-10 pt-1">
                {last7Days.map((day) => {
                  const pct = day.count > 0 ? Math.max(18, Math.round((day.count / maxDayCount) * 100)) : 8;
                  return (
                    <div key={day.key} className="flex flex-col items-center gap-0.5 h-full justify-end">
                      <div
                        className={`w-full rounded-t ${
                          day.key === todayKey ? 'bg-emerald-600' : 'bg-teal-400'
                        }`}
                        style={{ height: `${pct}%` }}
                        title={`${day.key}: ${day.count} lượt`}
                      />
                      <span className="text-[9px] text-slate-400 tabular-nums">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Compact Logged-in Accounts Preview */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] px-0.5">
                <span className="font-bold text-slate-600">Tài khoản đã đăng nhập</span>
                <span className="font-bold text-slate-500 tabular-nums">{adminUsers.length} TK</span>
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {sortedUsers.slice(0, 4).map((u) => {
                  const limitVal = u.weeklyLimit || 4;
                  const remaining = Math.max(0, limitVal - (u.weeksUsed || 0));
                  return (
                    <div
                      key={u.uid}
                      className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-1.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-800 truncate">{u.displayName}</p>
                        <p className="text-[9px] text-slate-400 tabular-nums">
                          {u.loginCount} ĐN · {u.createdPlansCount} tạo · {u.exportedCount} tải
                        </p>
                      </div>
                      {u.role === 'admin' ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold shrink-0">
                          Admin
                        </span>
                      ) : limitVal >= 900 ? (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[9px] font-extrabold shrink-0">
                          VIP
                        </span>
                      ) : (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shrink-0 tabular-nums ${
                            remaining <= 0
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          Còn {remaining}/{limitVal}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Teal CTA Button */}
            <button
              type="button"
              onClick={() => handleRunAction(onOpenAdmin)}
              className="w-full min-h-[42px] lg:min-h-0 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[11px] font-extrabold flex items-center justify-between shadow-xs transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                Xem chi tiết ({adminUsers.length} TK · Quản trị)
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        )}
      </div>
      </aside>
    </>
  );
};
