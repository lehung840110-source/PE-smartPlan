import React, { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { SchoolSettings, SubjectId } from '../types/gdtc';
import { SUBJECTS_LIST, SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  FeatureFlagsConfig,
  OFFICIAL_DOMAIN,
  SeasonTheme,
  UiVisibilityConfig,
  isUserAdmin,
} from '../lib/firebase';
import {
  Music,
  Palette,
  Landmark,
  Leaf,
  HeartHandshake,
  RotateCcw,
  ScanLine,
  Images,
  FileText,
  Library,
  Wand2,
  Printer,
  Calendar,
  FolderOpen,
  Megaphone,
  Shield,
  Upload,
  Settings,
  Menu,
  ChevronDown,
  Wrench,
  Cloud,
  Sparkles,
  Video,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Save,
  Flower2,
  Sun,
  Wind,
  Snowflake,
  Presentation,
  ClipboardCheck,
  Users,
  Info,
  Star,
} from 'lucide-react';

interface HeaderProps {
  activeSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  imageCount: number;
  savedPlansCount: number;
  schoolSettings: SchoolSettings;
  user: User | null;
  featureFlags: FeatureFlagsConfig;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  seasonTheme: SeasonTheme;
  onChangeSeasonTheme: (season: SeasonTheme) => void;
  uiVisibility: UiVisibilityConfig;
  onUpdateUiVisibility: (patch: Partial<UiVisibilityConfig>) => void;
  onOpenSettings: () => void;
  onResetData: () => void;
  onOpenImport: () => void;
  onOpenResources: () => void;
  onOpenMediaStudio: (mode: 'image' | 'video') => void;
  onOpenBackupDrive: () => void;
  onOpenMediaComms: () => void;
  onOpenAdmin: () => void;
  onOpenStudentPicker: () => void;
  onOpenPortalSection?: (section: 'about' | 'features' | 'guide' | 'feedback') => void;
  currentWeek: number;
  onChangeWeek: (nextWeek: number) => void;
  onSaveCurrentWeek: () => Promise<void>;
}

const SUBJECT_ICON_MAP: Record<SubjectId, React.ComponentType<{ className?: string }>> = {
  am_nhac: Music,
  my_thuat: Palette,
  lich_su: Landmark,
  tnxh: Leaf,
  dao_duc: HeartHandshake,
};

const SEASON_META: Record<
  SeasonTheme,
  { label: string; icon: React.ComponentType<{ className?: string }>; pillClass: string }
> = {
  xuan: { label: 'Xuân', icon: Flower2, pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ha: { label: 'Hạ', icon: Sun, pillClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  thu: { label: 'Thu', icon: Wind, pillClass: 'bg-orange-50 text-orange-700 border-orange-200' },
  dong: { label: 'Đông', icon: Snowflake, pillClass: 'bg-sky-50 text-sky-700 border-sky-200' },
};

export const Header: React.FC<HeaderProps> = ({
  activeSubject,
  onSelectSubject,
  activeTab,
  setActiveTab,
  imageCount,
  savedPlansCount,
  user,
  featureFlags,
  onSignInGoogle,
  onSignOutGoogle,
  seasonTheme,
  onChangeSeasonTheme,
  uiVisibility,
  onUpdateUiVisibility,
  onOpenSettings,
  onResetData,
  onOpenImport,
  onOpenResources,
  onOpenMediaStudio,
  onOpenBackupDrive,
  onOpenMediaComms,
  onOpenAdmin,
  onOpenStudentPicker,
  onOpenPortalSection,
  currentWeek,
  onChangeWeek,
  onSaveCurrentWeek,
}) => {
  const [openMenu, setOpenMenu] = useState<'season' | 'tools' | 'week' | 'account' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const ActiveIcon = SUBJECT_ICON_MAP[activeSubject];
  const SeasonIcon = SEASON_META[seasonTheme].icon;
  const isAdmin = isUserAdmin(user);

  // Feature gates (Admin always sees all tools)
  const canUseMediaStudio = isAdmin || featureFlags.enableAiMediaStudio;
  const canUseDrive = isAdmin || featureFlags.enableDriveSync;
  const canUseImport = isAdmin || featureFlags.enableLessonImport;
  const canUseResources = isAdmin || featureFlags.enableLearningResources;
  const canUseStudentPicker = isAdmin || featureFlags.enableStudentPicker;
  const canUsePresentation = isAdmin || featureFlags.enablePresentationStudio;
  const canUseAssessment = isAdmin || featureFlags.enableAssessmentSuite;

  const toggleMenu = (target: 'season' | 'tools' | 'week' | 'account') => {
    setOpenMenu((prev) => (prev === target ? null : target));
  };

  return (
    <>
      <header
        ref={headerRef}
        className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30 shadow-2xs no-print"
      >
        <div className="px-2.5 sm:px-5">
          {/* Top Compact Bar (52px mobile / 56px desktop) */}
          <div className="h-[52px] sm:h-14 flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Left: Sidebar Toggle + Brand */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => onUpdateUiVisibility({ sidebarOpen: !uiVisibility.sidebarOpen })}
                title={uiVisibility.sidebarOpen ? 'Ẩn menu bên trái' : 'Hiện menu bên trái'}
                aria-label="Mở danh mục phân hệ"
                className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-2 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`${subjectCfg.accentBg} text-white w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-xs flex items-center justify-center shrink-0 transition-colors`}
                >
                  <ActiveIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h1 className="font-extrabold text-[13px] sm:text-base text-slate-900 tracking-tight truncate">
                      Smart Plan <span className="text-emerald-600">2.0</span>
                    </h1>
                    <span className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                      {subjectCfg.shortName}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                    <span className="sm:hidden">{subjectCfg.shortName} · Tuần {currentWeek}</span>
                    <span className="hidden sm:inline">{OFFICIAL_DOMAIN} · Giáo án 5 môn · GDPT 2018</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Season Theme Switcher (Desktop/Tablet; mobile has it inside Tools dropdown) */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => toggleMenu('season')}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${SEASON_META[seasonTheme].pillClass}`}
                  title="Đổi giao diện theo mùa"
                >
                  <SeasonIcon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{SEASON_META[seasonTheme].label}</span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>

                {openMenu === 'season' && (
                  <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50 space-y-1">
                    {(['xuan', 'ha', 'thu', 'dong'] as SeasonTheme[]).map((s) => {
                      const Icon = SEASON_META[s].icon;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            onChangeSeasonTheme(s);
                            setOpenMenu(null);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer ${
                            seasonTheme === s
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" /> Mùa {SEASON_META[s].label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Thư viện (N) - Hidden on xs mobile (available in Sidebar drawer) */}
              {canUseResources && (
                <button
                  type="button"
                  onClick={onOpenResources}
                  className="hidden sm:flex px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold items-center gap-1.5 transition cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                  <span className="hidden md:inline">Thư viện</span>
                  <span className="text-[11px] font-extrabold text-slate-500 tabular-nums">({savedPlansCount})</span>
                </button>
              )}

              {/* Công cụ ▾ Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu('tools')}
                  aria-label="Công cụ và hiển thị"
                  className="min-w-[38px] min-h-[38px] sm:min-w-0 sm:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Công cụ</span>
                  <ChevronDown className="w-3 h-3 opacity-70 hidden sm:inline" />
                </button>

                {openMenu === 'tools' && (
                  <div className="fixed left-3 right-3 top-[58px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-72 max-h-[80dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-2.5 z-50 space-y-1">
                    {/* Mobile-only Season quick strip */}
                    <div className="sm:hidden pb-2 mb-1 border-b border-slate-100">
                      <p className="px-2 pb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Giao Diện Theo Mùa
                      </p>
                      <div className="grid grid-cols-4 gap-1">
                        {(['xuan', 'ha', 'thu', 'dong'] as SeasonTheme[]).map((s) => {
                          const Icon = SEASON_META[s].icon;
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => onChangeSeasonTheme(s)}
                              className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                                seasonTheme === s
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <Icon className="w-3 h-3" /> {SEASON_META[s].label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Ẩn / Hiện Menu & Công Cụ Linh Hoạt
                    </p>
                    {[
                      { key: 'sidebarOpen' as const, label: 'Menu phân hệ bên trái (Sidebar)' },
                      { key: 'showBanner' as const, label: 'Banner tiêu đề đầu trang' },
                      { key: 'showSubjectBar' as const, label: 'Thanh chuyển nhanh 5 bộ môn' },
                      { key: 'showQuickTools' as const, label: 'Thanh các bước soạn giảng' },
                    ].map((item) => {
                      const visible = uiVisibility[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onUpdateUiVisibility({ [item.key]: !visible })}
                          className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            {visible ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            {item.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              visible ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {visible ? 'Hiện' : 'Ẩn'}
                          </span>
                        </button>
                      );
                    })}

                    <div className="my-1.5 border-t border-slate-100" />
                    <p className="px-2.5 pt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Sản Xuất Học Liệu & Đồng Bộ
                    </p>

                    {canUseMediaStudio && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenMediaStudio('image');
                          }}
                          className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-indigo-50 text-xs font-bold text-indigo-900 flex items-center gap-2 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-indigo-600" /> Tạo Ảnh Học Liệu AI
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenMediaStudio('video');
                          }}
                          className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-rose-50 text-xs font-bold text-rose-900 flex items-center gap-2 cursor-pointer"
                        >
                          <Video className="w-4 h-4 text-rose-600" /> Tạo Video Minh Họa AI
                        </button>
                      </>
                    )}

                    {canUseDrive && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenBackupDrive();
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-emerald-50 text-xs font-bold text-emerald-900 flex items-center gap-2 cursor-pointer"
                      >
                        <Cloud className="w-4 h-4 text-emerald-600" /> Sao lưu, Phục hồi & Đồng bộ Drive
                      </button>
                    )}

                    {canUseImport && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenImport();
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-blue-600" /> Nạp File Giáo Án (.docx / .pdf)
                      </button>
                    )}

                    {/* STRICT ADMIN-ONLY: Phòng Truyền Thông */}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenMediaComms();
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-amber-50 text-xs font-bold text-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Megaphone className="w-4 h-4 text-amber-600" /> Phòng Truyền Thông FB / Zalo
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                          Admin
                        </span>
                      </button>
                    )}

                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onResetData();
                      }}
                      className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-xs font-semibold text-red-600 flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Khôi phục dữ liệu gốc 5 môn
                    </button>
                  </div>
                )}
              </div>

              {/* Tuần X Selector + Save Current Week */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu('week')}
                  className="min-h-[38px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1 sm:gap-1.5 shadow-xs transition cursor-pointer tabular-nums whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">T.{currentWeek}</span>
                  <span className="hidden sm:inline">Tuần {currentWeek}</span>
                  <ChevronDown className="w-3 h-3 opacity-80" />
                </button>

                {openMenu === 'week' && (
                  <div className="fixed left-3 right-3 top-[58px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">Chọn Tuần Hiện Hành</span>
                      <span className="text-[11px] font-bold text-emerald-700">Tuần {currentWeek}/35</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => {
                            onChangeWeek(w);
                            setOpenMenu(null);
                          }}
                          className={`min-h-[34px] sm:min-h-0 py-1 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer ${
                            w === currentWeek
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-50 hover:bg-emerald-50 text-slate-700'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          void onSaveCurrentWeek();
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Lưu Tuần {currentWeek} Hiện Hành
                      </button>
                      {canUseDrive && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenBackupDrive();
                          }}
                          className="w-full min-h-[38px] sm:min-h-0 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Cloud className="w-3.5 h-3.5 text-emerald-600" /> Đồng bộ Tuần lên Google Drive
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Account / Google Sign-In Chip */}
              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => toggleMenu('account')}
                    className="min-h-[38px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        className="w-5 h-5 rounded-full border border-slate-200"
                      />
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center">
                        {(user.displayName || 'U').charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="max-w-[96px] truncate hidden sm:inline">
                      {user.displayName || user.email?.split('@')[0]}
                    </span>
                    {isAdmin && (
                      <span className="hidden xs:inline-block sm:inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                        Admin
                      </span>
                    )}
                  </button>

                  {openMenu === 'account' && (
                    <div className="fixed left-3 right-3 top-[58px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-60 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 space-y-1">
                      <div className="px-2.5 py-2 border-b border-slate-100">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{user.displayName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                      </div>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              onOpenAdmin();
                            }}
                            className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-emerald-50 text-xs font-bold text-emerald-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Shield className="w-4 h-4 text-emerald-600" /> Mở Màn Hình Quản Trị
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              onOpenMediaComms();
                            }}
                            className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-amber-50 text-xs font-bold text-slate-800 flex items-center gap-2 cursor-pointer"
                          >
                            <Megaphone className="w-4 h-4 text-amber-600" /> Phòng Truyền Thông FB
                          </button>
                        </>
                      )}
                      {canUseDrive && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onOpenBackupDrive();
                          }}
                          className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer"
                        >
                          <Cloud className="w-4 h-4 text-blue-600" /> Sao lưu & Đồng bộ Drive
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          void onSignOutGoogle();
                        }}
                        className="w-full min-h-[40px] sm:min-h-0 px-2.5 py-2 rounded-lg hover:bg-red-50 text-xs font-bold text-red-600 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" /> Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void onSignInGoogle()}
                  className="min-h-[38px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="hidden xs:inline sm:inline">Đăng nhập</span>
                </button>
              )}

              {/* Settings Gear */}
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Cài đặt Trường học và Giáo viên"
                className="min-w-[38px] min-h-[38px] sm:min-w-0 sm:min-h-0 p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition cursor-pointer"
                title="Cài đặt Trường học & Giáo viên"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Sub-Navigation Rows (Scroll smoothly out of view on mobile to maximize reading area) */}
      {(uiVisibility.showSubjectBar || uiVisibility.showQuickTools) && (
        <div className="bg-white border-b border-slate-200 px-2.5 sm:px-5 no-print">
          {/* Collapsible 5-Subject Switcher Row */}
          {uiVisibility.showSubjectBar && (
            <div className="py-2 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar touch-scroll-x">
              <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0">
                {SUBJECTS_LIST.map((subj) => {
                  const Icon = SUBJECT_ICON_MAP[subj.id];
                  const isActive = activeSubject === subj.id;
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => onSelectSubject(subj.id)}
                      className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isActive
                          ? `${subj.accentBg} text-white shadow-xs`
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{subj.name}</span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                          isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-500'
                        }`}
                      >
                        L{subj.grades[0]}–{subj.grades[subj.grades.length - 1]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden xl:flex items-center gap-1.5 shrink-0">
                {canUseStudentPicker && (
                  <button
                    type="button"
                    onClick={onOpenStudentPicker}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    title="Mở trò chơi ngẫu nhiên gọi tên học sinh"
                  >
                    <Users className="w-3.5 h-3.5" /> Gọi Tên HS
                  </button>
                )}
                {canUsePresentation && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('tab-presentation')}
                    className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    title="Mở trình thiết kế và trình chiếu 10 slide kèm Rô-bốt MiMi"
                  >
                    <Presentation className="w-3.5 h-3.5" /> Chiếu 10 Slide
                  </button>
                )}
                {/* STRICT ADMIN-ONLY Quick Buttons */}
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-emerald-400" /> Quản Trị
                    </button>
                    <button
                      type="button"
                      onClick={onOpenMediaComms}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Megaphone className="w-3.5 h-3.5" /> Truyền Thông
                    </button>
                  </>
                )}
                {canUseMediaStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenMediaStudio('image')}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Ảnh & Video AI
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Collapsible Step Tabs Row */}
          {uiVisibility.showQuickTools && (
            <nav className="flex space-x-4 sm:space-x-5 -mb-px overflow-x-auto no-scrollbar touch-scroll-x border-t border-slate-100 py-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('tab-scan')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-scan'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ScanLine className="w-3.5 h-3.5" /> 1. Quét & Bóc Tách SGK
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tab-img-library')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-img-library'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Images className="w-3.5 h-3.5" /> 2. Thư Viện Ảnh ({imageCount})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tab-extract')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-extract'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> 3. Giáo Án Mẫu & Sửa Trực Tiếp
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tab-library')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-library'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Library className="w-3.5 h-3.5" /> 4. Thư Viện Kịch Bản
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tab-generator')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-generator'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" /> 5. Sinh Giáo Án Tuần Mới
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tab-export')}
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-export'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Printer className="w-3.5 h-3.5" /> 6. Xem Trước & In
              </button>

              {canUsePresentation && (
                <button
                  type="button"
                  onClick={() => setActiveTab('tab-presentation')}
                  className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                    activeTab === 'tab-presentation'
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-600 hover:text-teal-700'
                  }`}
                >
                  <Presentation className="w-3.5 h-3.5" /> 7. Trình Chiếu 10 Slide + Rô-bốt
                </button>
              )}

              {canUseAssessment && (
                <button
                  type="button"
                  onClick={() => setActiveTab('tab-assessment')}
                  className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                    activeTab === 'tab-assessment'
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:text-indigo-700'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" /> 8. Đề Thi · Ma Trận · Nhận Xét TT27
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onOpenPortalSection ? onOpenPortalSection('about') : setActiveTab('tab-about')
                }
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-about'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-emerald-700'
                }`}
              >
                <Info className="w-3.5 h-3.5" /> Giới Thiệu · Hướng Dẫn
              </button>

              <button
                type="button"
                onClick={() =>
                  onOpenPortalSection ? onOpenPortalSection('feedback') : setActiveTab('tab-about')
                }
                className={`min-h-[40px] sm:min-h-0 py-2 px-1 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  activeTab === 'tab-about'
                    ? 'border-transparent text-amber-700 hover:text-amber-800'
                    : 'border-transparent text-slate-500 hover:text-amber-700'
                }`}
              >
                <Star className="w-3.5 h-3.5 text-amber-500" /> Góp Ý &amp; Đánh Giá
              </button>
            </nav>
          )}
        </div>
      )}
    </>
  );
};
