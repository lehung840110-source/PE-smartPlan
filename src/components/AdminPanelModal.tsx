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
  BASIC_ONLY_FEATURE_FLAGS,
  FeatureFlagsConfig,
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
  SlidersHorizontal,
  Edit3,
  Crown,
  Lock,
  Unlock,
  Phone,
  Building2,
  StickyNote,
  Megaphone,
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
  featureFlags: FeatureFlagsConfig;
  onSaveFeatureFlags: (next: FeatureFlagsConfig) => Promise<void>;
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

type AdminFilterType = 'all' | 'unsent' | 'sent' | 'replied' | 'mobile' | 'near_limit' | 'today' | 'vip';

interface UserEditDraft {
  displayName: string;
  schoolName: string;
  phone: string;
  adminNote: string;
  weeklyLimit: number;
  weeksUsed: number;
  isBlocked: boolean;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  user,
  adminUsers,
  adminLogs,
  isLoadingAdminStats,
  onRefreshAdminStats,
  featureFlags,
  onSaveFeatureFlags,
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

  const [activeSection, setActiveSection] = useState<'cloud_stats' | 'feature_flags' | 'school_config'>('cloud_stats');
  const [filterType, setFilterType] = useState<AdminFilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [gmailNotice, setGmailNotice] = useState<string | null>(null);
  const [formSettings, setFormSettings] = useState<SchoolSettings>(schoolSettings);
  const [draftFlags, setDraftFlags] = useState<FeatureFlagsConfig>(featureFlags);
  const [isSavingFlags, setIsSavingFlags] = useState(false);

  // Inline user info & quota editor state
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<UserEditDraft | null>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);

  useEffect(() => {
    setFormSettings(schoolSettings);
  }, [schoolSettings, isOpen]);

  useEffect(() => {
    setDraftFlags(featureFlags);
  }, [featureFlags, isOpen]);

  const isAdmin = isUserAdmin(user);

  useEffect(() => {
    if (isOpen && isAdmin) {
      void onRefreshAdminStats();
    }
  }, [isOpen, isAdmin]);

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
      (u) =>
        u.role !== 'admin' &&
        (u.weeklyLimit || 4) < 900 &&
        (u.weeklyLimit || 4) - (u.weeksUsed || 0) <= 1
    );
    const vipUsers = adminUsers.filter((u) => u.role !== 'admin' && (u.weeklyLimit || 4) >= 35);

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
      vipCount: vipUsers.length,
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
        if (filterType === 'vip' && (u.role === 'admin' || (u.weeklyLimit || 4) < 35)) return false;
        if (
          filterType === 'near_limit' &&
          (u.role === 'admin' || (u.weeklyLimit || 4) >= 900 || (u.weeklyLimit || 4) - (u.weeksUsed || 0) > 1)
        ) {
          return false;
        }
        if (filterType === 'today' && !stats.todayUids.has(u.uid)) return false;
        if (q) {
          const hay = `${u.displayName} ${u.email} ${u.schoolName || ''} ${u.phone || ''} ${u.adminNote || ''} ${u.lastDeviceLabel || ''}`.toLowerCase();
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

  // STRICT ADMIN-ONLY GUARD: Non-admin accounts NEVER render this modal
  if (!isOpen || !isAdmin) return null;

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

  const buildThankYouBody = (teacherName: string, limitWeeks?: number) => {
    const quotaText =
      limitWeeks && limitWeeks >= 900
        ? 'Tài khoản của thầy/cô đã được cấp quyền VIP (Không giới hạn số tuần sử dụng).'
        : limitWeeks && limitWeeks > 4
        ? `Tài khoản của thầy/cô đã được mở hạn mức sử dụng lên ${limitWeeks} tuần.`
        : 'Tài khoản của thầy/cô đang có hạn mức trải nghiệm tiêu chuẩn 4 tuần.';
    return `Kính chào thầy/cô ${teacherName},\n\nTrân trọng cảm ơn thầy/cô đã đăng nhập và trải nghiệm phần mềm Smart Plan 2.0 tại địa chỉ chính thức https://smartplan.pro.vn (Hỗ trợ soạn Kế hoạch bài dạy 5 bộ môn chuẩn GDPT 2018 - CV 2345: Âm nhạc, Mỹ thuật, Lịch sử & Địa lí, Tự nhiên & Xã hội, Đạo đức).\n\n${quotaText}\nNếu cần hỗ trợ thêm về mẫu giáo án 2 cột, đồng bộ Google Drive hoặc mở rộng hạn mức sử dụng, thầy/cô vui lòng phản hồi qua hộp thư chính thức: quantri@smartplan.pro.vn.\n\nTrân trọng,\nBan Quản Trị Smart Plan 2.0\nWebsite: https://smartplan.pro.vn | Email: quantri@smartplan.pro.vn`;
  };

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
        ? buildThankYouBody(first.displayName, first.weeklyLimit)
        : buildThankYouBody('Quý thầy/cô')
    );
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      recipients
    )}&su=${subject}&body=${body}`;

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

  const handleCopyZaloMessage = (target?: UserProfileRecord) => {
    const msg = target
      ? `Chào thầy/cô ${target.displayName}! Trân trọng cảm ơn thầy/cô đã đồng hành cùng Smart Plan 2.0 tại https://smartplan.pro.vn (5 bộ môn GDPT 2018 chuẩn CV 2345). ${
          (target.weeklyLimit || 4) >= 900
            ? 'Tài khoản của thầy/cô đã được mở VIP không giới hạn tuần sử dụng.'
            : `Hạn mức hiện tại của thầy/cô là ${target.weeklyLimit || 4} tuần.`
        } Liên hệ hỗ trợ chính thức: quantri@smartplan.pro.vn. Chúc thầy/cô soạn giảng nhẹ nhàng và hiệu quả!`
      : `Trân trọng cảm ơn quý thầy/cô đã đồng hành cùng Smart Plan 2.0 tại https://smartplan.pro.vn (Âm nhạc · Mỹ thuật · Lịch sử & Địa lí · TN&XH · Đạo đức chuẩn GDPT 2018). Hỗ trợ: quantri@smartplan.pro.vn.`;
    navigator.clipboard?.writeText(msg).then(() => {
      showToast(
        target
          ? `Đã chép tin nhắn Zalo cảm ơn cho ${target.displayName}!`
          : 'Đã chép mẫu tin nhắn cảm ơn Zalo vào bộ nhớ tạm!'
      );
    });
  };

  const handleToggleUserFlag = async (
    target: UserProfileRecord,
    field: 'thankYouSent' | 'hasReplied' | 'isBlocked'
  ) => {
    const nextVal = !target[field];
    await updateAdminUserFlags(target.uid, {
      [field]: nextVal,
      ...(field === 'thankYouSent' && nextVal ? { thankYouSentAt: new Date().toISOString() } : {}),
    });
    await onRefreshAdminStats();
    const label =
      field === 'thankYouSent'
        ? nextVal
          ? 'Đã gửi thư cảm ơn'
          : 'Chưa gửi thư cảm ơn'
        : field === 'hasReplied'
        ? nextVal
          ? 'Đã phản hồi / góp ý'
          : 'Bỏ đánh dấu phản hồi'
        : nextVal
        ? 'Đã khóa tài khoản'
        : 'Đã mở khóa tài khoản';
    showToast(`${target.displayName}: ${label}!`);
  };

  const handleQuickQuotaUpdate = async (
    target: UserProfileRecord,
    mode: 'plus4' | 'year35' | 'vip' | 'reset4'
  ) => {
    const currentLimit = target.weeklyLimit || 4;
    let patch: { weeklyLimit: number; weeksUsed?: number };
    let msg = '';

    if (mode === 'plus4') {
      const nextLimit = currentLimit >= 900 ? 999 : currentLimit + 4;
      patch = { weeklyLimit: nextLimit };
      msg = `Đã cộng thêm +4 tuần cho ${target.displayName} (Tổng hạn mức: ${nextLimit} tuần)!`;
    } else if (mode === 'year35') {
      patch = { weeklyLimit: 35 };
      msg = `Đã mở hạn mức cả năm học (35 tuần) cho ${target.displayName}!`;
    } else if (mode === 'vip') {
      patch = { weeklyLimit: 999 };
      msg = `Đã cấp quyền VIP (Không giới hạn tuần) cho ${target.displayName}!`;
    } else {
      patch = { weeklyLimit: 4, weeksUsed: 0 };
      msg = `Đã đặt lại hạn mức chuẩn 4 tuần (đã dùng 0) cho ${target.displayName}!`;
    }

    await updateAdminUserFlags(target.uid, patch);
    await onRefreshAdminStats();
    showToast(msg);
  };

  const startEditingUser = (u: UserProfileRecord) => {
    setEditingUid(u.uid);
    setEditDraft({
      displayName: u.displayName || '',
      schoolName: u.schoolName || '',
      phone: u.phone || '',
      adminNote: u.adminNote || '',
      weeklyLimit: u.weeklyLimit || 4,
      weeksUsed: u.weeksUsed || 0,
      isBlocked: Boolean(u.isBlocked),
    });
  };

  const handleSaveUserEdit = async (targetUid: string) => {
    if (!editDraft) return;
    setIsSavingUser(true);
    try {
      await updateAdminUserFlags(targetUid, {
        displayName: editDraft.displayName,
        schoolName: editDraft.schoolName,
        phone: editDraft.phone,
        adminNote: editDraft.adminNote,
        weeklyLimit: Number(editDraft.weeklyLimit) || 4,
        weeksUsed: Math.max(0, Number(editDraft.weeksUsed) || 0),
        isBlocked: editDraft.isBlocked,
      });
      await onRefreshAdminStats();
      setEditingUid(null);
      setEditDraft(null);
      showToast('Đã cập nhật thông tin và hạn mức người dùng lên Cloud!');
    } catch {
      showToast('Không thể cập nhật thông tin người dùng. Vui lòng thử lại.');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleSaveFlagsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFlags(true);
    try {
      await onSaveFeatureFlags(draftFlags);
      showToast('Đã lưu và áp dụng ngay cấu hình Bật/Tắt tính năng cho người dùng!');
    } catch {
      showToast('Không thể lưu cấu hình tính năng lên Cloud.');
    } finally {
      setIsSavingFlags(false);
    }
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

  type FeatureBoolKey = keyof Omit<
    FeatureFlagsConfig,
    'configVersion' | 'defaultWeeklyLimit' | 'maintenanceNotice'
  >;

  const AI_RESOURCE_TOGGLE_ITEMS: Array<{
    key: FeatureBoolKey;
    title: string;
    desc: string;
    costTag: string;
  }> = [
    {
      key: 'enableAiMediaStudio',
      title: 'Xưởng Tạo Ảnh & Video AI (Imagen / Veo)',
      desc: 'Tạo hình ảnh minh họa và video bài giảng AI. Khuyến nghị KHÓA mặc định để tránh tốn hạn mức API cao.',
      costTag: 'Tốn API rất cao',
    },
    {
      key: 'enableAiLessonGenerator',
      title: 'AI Sinh Giáo Án Tự Động (Bước 5)',
      desc: 'Gọi Gemini AI để viết lại kế hoạch bài dạy. Khi khóa, giáo viên vẫn dùng bộ giáo án chuẩn có sẵn bình thường.',
      costTag: 'Tốn API AI',
    },
    {
      key: 'enableAiVisionScan',
      title: 'Gemini Vision AI Phân Tích Ảnh SGK (Bước 1 & 2)',
      desc: 'Gọi Gemini Vision đọc tranh SGK. Khi khóa, giáo viên vẫn quét/cắt và chèn ảnh SGK thủ công bình thường.',
      costTag: 'Tốn API AI',
    },
    {
      key: 'enableAiSlideGenerator',
      title: 'AI Thiết Kế 10 Slide Tương Tác (Bước 7)',
      desc: 'Gọi Gemini AI sinh 10 slide mới. Khi khóa (nhưng mở Bước 7), giáo viên vẫn dùng nút Đồng bộ 10 slide mẫu miễn phí.',
      costTag: 'Tốn API AI',
    },
    {
      key: 'enableAiExamGenerator',
      title: 'AI Tạo Đề Thi & Đáp Án (Bước 8)',
      desc: 'Gọi Gemini AI ra đề kiểm tra. Khi khóa (nhưng mở Bước 8), giáo viên vẫn dùng ngân hàng đề mẫu & nhận xét TT27 miễn phí.',
      costTag: 'Tốn API AI',
    },
    {
      key: 'enableDriveSync',
      title: 'Sao Lưu & Đồng Bộ Google Drive / Cloud',
      desc: 'Cho phép giáo viên đồng bộ dữ liệu lên Drive. Khi khóa, dữ liệu vẫn tự lưu an toàn ngay trên trình duyệt máy.',
      costTag: 'Tài nguyên Cloud',
    },
  ];

  const BASIC_AND_MODULE_TOGGLE_ITEMS: Array<{
    key: FeatureBoolKey;
    title: string;
    desc: string;
    tierTag: string;
  }> = [
    {
      key: 'enableWordPdfExport',
      title: 'Xuất Word (.doc) & In / Lưu PDF (Cơ bản)',
      desc: 'Cho phép giáo viên tải file Word và in PDF từng khối lớp (chạy cục bộ, 0 chi phí máy chủ).',
      tierTag: 'Cơ bản · 0đ API',
    },
    {
      key: 'enableColumnCustomizer',
      title: 'Tùy Chọn Cột Giáo Án 2 / 3 / 4 Cột (Cơ bản)',
      desc: 'Cho phép bật/tắt linh hoạt cột Nội dung, Thời lượng, Sơ đồ ngoài mẫu 2 cột CV 2345.',
      tierTag: 'Cơ bản · 0đ API',
    },
    {
      key: 'enableLearningResources',
      title: 'Kho Học Liệu Số 5 Bộ Môn (Cơ bản)',
      desc: 'Hiển thị thư viện hình ảnh và học liệu có sẵn theo 5 bộ môn (không gọi AI).',
      tierTag: 'Cơ bản · 0đ API',
    },
    {
      key: 'enableStudentPicker',
      title: 'Vòng Quay Ngẫu Nhiên Gọi Tên Học Sinh (Cơ bản)',
      desc: 'Trò chơi gọi tên học sinh trả lời bài vui nhộn trên lớp (chạy 100% trình duyệt, 0 chi phí API).',
      tierTag: 'Cơ bản · 0đ API',
    },
    {
      key: 'enablePresentationStudio',
      title: 'Phân Hệ 7: Trình Chiếu 10 Slide + Rô-bốt MiMi',
      desc: 'Bật/tắt toàn bộ mục Trình Chiếu 10 Slide trên thanh menu cho giáo viên thường.',
      tierTag: 'Phân hệ mở rộng',
    },
    {
      key: 'enableAssessmentSuite',
      title: 'Phân Hệ 8: Đề Thi · Ma Trận · Nhận Xét TT27',
      desc: 'Bật/tắt toàn bộ mục Ma trận đề, Đề kiểm tra và Ngân hàng nhận xét Thông tư 27.',
      tierTag: 'Phân hệ mở rộng',
    },
    {
      key: 'enableLessonImport',
      title: 'Nạp File Giáo Án Có Sẵn (.docx / .pdf)',
      desc: 'Cho phép giáo viên tải file Word/PDF từ máy tính vào trình soạn thảo.',
      tierTag: 'Phân hệ mở rộng',
    },
    {
      key: 'enforceWeeklyQuota',
      title: 'Kiểm Soát Hạn Mức Tuần Sử Dụng',
      desc: 'Giới hạn số tuần lưu/xuất đối với tài khoản thường chưa được Admin mở VIP.',
      tierTag: 'Bảo vệ tài nguyên',
    },
  ];

  const applyBasicOnlyPreset = () => {
    setDraftFlags((prev) => ({
      ...BASIC_ONLY_FEATURE_FLAGS,
      defaultWeeklyLimit: prev.defaultWeeklyLimit,
      maintenanceNotice: prev.maintenanceNotice,
    }));
    showToast('Đã chọn cấu hình "Chỉ Mở Tính Năng Cơ Bản" — bấm Lưu để áp dụng ngay cho người dùng!');
  };

  const applyLockAllAiPreset = () => {
    setDraftFlags((prev) => ({
      ...prev,
      enableAiMediaStudio: false,
      enableAiLessonGenerator: false,
      enableAiVisionScan: false,
      enableAiSlideGenerator: false,
      enableAiExamGenerator: false,
    }));
    showToast('Đã khóa toàn bộ 5 tính năng gọi AI — bấm Lưu để áp dụng ngay!');
  };

  const applyUnlockAllPreset = () => {
    setDraftFlags((prev) => ({
      ...prev,
      configVersion: 2,
      enableWordPdfExport: true,
      enableColumnCustomizer: true,
      enableLearningResources: true,
      enableStudentPicker: true,
      enforceWeeklyQuota: true,
      enablePresentationStudio: true,
      enableAssessmentSuite: true,
      enableDriveSync: true,
      enableLessonImport: true,
      enableAiMediaStudio: true,
      enableAiLessonGenerator: true,
      enableAiVisionScan: true,
      enableAiSlideGenerator: true,
      enableAiExamGenerator: true,
    }));
    showToast('Đã chọn mở toàn bộ tính năng — bấm Lưu để áp dụng!');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-1.5 sm:p-4 no-print">
      <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96dvh]">
        {/* EXACT PE SmartPlan 2.0 Emerald Header + Accessible Zoom Switcher */}
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 text-white flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 sm:p-2.5 bg-white/15 rounded-xl shrink-0">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-xl tracking-tight leading-snug">
                Quản Trị Hệ Thống · Tài Khoản, Tính Năng &amp; Hạn Mức
              </h2>
              <p className="text-[11px] sm:text-sm text-emerald-100 tabular-nums truncate">
                {stats.totalLogins} lượt ĐN · {stats.mobileCount} ĐT/MTB · {stats.desktopCount} Máy tính
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Eye-friendly Zoom Switcher for nearsighted eyes */}
            <div className="flex items-center gap-1 bg-emerald-950/45 p-1 rounded-xl border border-emerald-500/60 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setAndSaveZoom('normal')}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  zoomLevel === 'normal' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <ZoomOut className="w-3.5 h-3.5" /> 100%
              </button>
              <button
                type="button"
                onClick={() => setAndSaveZoom('large')}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer ${
                  zoomLevel === 'large' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                115%
              </button>
              <button
                type="button"
                onClick={() => setAndSaveZoom('xlarge')}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  zoomLevel === 'xlarge' ? 'bg-white text-emerald-900' : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <ZoomIn className="w-3.5 h-3.5" /> 130%
              </button>
            </div>

            <button
              type="button"
              onClick={() => onRefreshAdminStats()}
              disabled={isLoadingAdminStats}
              className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingAdminStats ? 'animate-spin' : ''}`} />
              Cập nhật
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-white/15 hover:bg-white/25 rounded-xl text-white transition cursor-pointer"
              title="Đóng màn hình Quản trị"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Switcher Bar (3 Tabs) */}
        <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSection('cloud_stats')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeSection === 'cloud_stats'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> Thống Kê, Tài Khoản, Thư Cảm Ơn & Hạn Mức
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('feature_flags')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeSection === 'feature_flags'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" /> Bật / Tắt Tính Năng Người Dùng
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
            Cloud trực tuyến ({adminUsers.length} TK · {adminLogs.length} sự kiện)
          </span>
        </div>

        {/* Body */}
        <div className={`p-5 overflow-y-auto flex-1 space-y-5 bg-slate-50 ${textScaleClass}`}>
          {activeSection === 'cloud_stats' && (
            <>
              {/* Gmail Thank-you Toast Banner */}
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
                    Sắp/Hết hạn mức: {stats.nearLimitCount} TK · VIP/Năm: {stats.vipCount} TK
                  </p>
                </div>
              </div>

              {/* 7-Day Login Detail Bar Chart */}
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

              {/* Thank-You Email Management Section */}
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
                    <Mail className="w-3.5 h-3.5" /> Soạn & Gửi Gmail Web ({selectedUids.length > 0 ? `${selectedUids.length} đã chọn` : 'Chưa gửi'})
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyZaloMessage()}
                    className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Chép mẫu Zalo
                  </button>
                </div>

                {/* 3 Summary Cards */}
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

              {/* Filter Tabs + Search + Real Accounts List with Inline Edit & Quota Unlocking */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all', label: `Tất cả (${adminUsers.length})` },
                    { id: 'unsent', label: `Chưa gửi (${stats.unsentUsers.length})` },
                    { id: 'sent', label: `Đã gửi (${stats.sentUsers.length})` },
                    { id: 'replied', label: `Đã phản hồi (${stats.repliedUsers.length})` },
                    { id: 'near_limit', label: `Sắp/Hết hạn (${stats.nearLimitCount})` },
                    { id: 'vip', label: `VIP / Cả năm (${stats.vipCount})` },
                    { id: 'mobile', label: `ĐT (${stats.mobileCount})` },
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
                      placeholder="Tìm tên, email, SĐT, trường học, ghi chú, thiết bị..."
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
                  <div className="space-y-3">
                    {filteredUsers.map((u) => {
                      const limitWeeks = u.weeklyLimit || 4;
                      const usedWeeks = u.weeksUsed || 0;
                      const isVip = limitWeeks >= 900;
                      const remaining = Math.max(0, limitWeeks - usedWeeks);
                      const isChecked = selectedUids.includes(u.uid);
                      const isEditing = editingUid === u.uid && editDraft !== null;

                      return (
                        <div
                          key={u.uid}
                          className={`p-4 rounded-xl border transition space-y-3 ${
                            u.isBlocked
                              ? 'border-rose-300 bg-rose-50/50'
                              : isEditing
                              ? 'border-emerald-400 bg-emerald-50/30 shadow-xs'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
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
                                  className="mt-1.5 rounded border-slate-300 text-emerald-600"
                                />
                              )}
                              <div className="min-w-0 space-y-1 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                      u.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                                    }`}
                                  />
                                  <span className="font-extrabold text-slate-900">{u.displayName}</span>

                                  {u.role === 'admin' ? (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                                      Quản trị (Admin)
                                    </span>
                                  ) : isVip ? (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-xs font-extrabold flex items-center gap-1">
                                      <Crown className="w-3 h-3 text-amber-600" /> VIP · Không giới hạn
                                    </span>
                                  ) : (
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-xs font-extrabold tabular-nums ${
                                        remaining <= 0
                                          ? 'bg-rose-100 text-rose-700'
                                          : limitWeeks >= 35
                                          ? 'bg-indigo-100 text-indigo-800'
                                          : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      Còn {remaining}/{limitWeeks} tuần (Đã dùng {usedWeeks})
                                    </span>
                                  )}

                                  {u.isBlocked && (
                                    <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1">
                                      <Lock className="w-3 h-3" /> Đã khóa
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

                                <p className="text-xs text-slate-600 font-semibold">{u.email}</p>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                                  <span className="flex items-center gap-1">
                                    {u.deviceType === 'desktop' ? (
                                      <Monitor className="w-3.5 h-3.5 text-slate-400" />
                                    ) : (
                                      <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                    {u.lastDeviceLabel || 'Trình duyệt Web'}
                                  </span>
                                  <span>
                                    {u.loginCount} ĐN · {u.createdPlansCount} tạo · {u.exportedCount} tải
                                  </span>
                                  {u.schoolName && (
                                    <span className="flex items-center gap-1">
                                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                      {u.schoolName}
                                    </span>
                                  )}
                                  {u.phone && (
                                    <span className="flex items-center gap-1 font-semibold text-emerald-800">
                                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                      {u.phone}
                                    </span>
                                  )}
                                  {u.currentTab && <span>Mục: {u.currentTab}</span>}
                                </div>

                                {u.adminNote && (
                                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5 mt-1">
                                    <StickyNote className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Ghi chú Admin: {u.adminNote}</span>
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Action Controls per Teacher */}
                            {u.role !== 'admin' && (
                              <div className="flex flex-col items-end gap-1.5">
                                {/* Row 1: Info edit + Thank-you Email / Zalo */}
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => (isEditing ? setEditingUid(null) : startEditingUser(u))}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                                      isEditing
                                        ? 'bg-slate-800 text-white border-slate-800'
                                        : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                                    }`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> {isEditing ? 'Đóng sửa' : 'Sửa thông tin'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenGmailCompose([u])}
                                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Mail className="w-3.5 h-3.5" /> Gửi Gmail
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyZaloMessage(u)}
                                    className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" /> Chép Zalo
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserFlag(u, 'thankYouSent')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                      u.thankYouSent
                                        ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    {u.thankYouSent ? 'Đã gửi ✓' : 'Đánh dấu gửi'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserFlag(u, 'hasReplied')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                      u.hasReplied
                                        ? 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    {u.hasReplied ? 'Đã phản hồi ✓' : 'Phản hồi'}
                                  </button>
                                </div>

                                {/* Row 2: 1-Click Quota Granting / Unlocking + Block/Unblock */}
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickQuotaUpdate(u, 'plus4')}
                                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-extrabold cursor-pointer"
                                  >
                                    +4 tuần
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickQuotaUpdate(u, 'year35')}
                                    className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-xs font-extrabold cursor-pointer"
                                  >
                                    Mở 35 tuần
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickQuotaUpdate(u, 'vip')}
                                    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Crown className="w-3 h-3" /> Mở VIP
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickQuotaUpdate(u, 'reset4')}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold cursor-pointer"
                                  >
                                    Đặt lại 4 tuần
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserFlag(u, 'isBlocked')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                                      u.isBlocked
                                        ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                                        : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    }`}
                                  >
                                    {u.isBlocked ? (
                                      <>
                                        <Unlock className="w-3 h-3" /> Mở khóa
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="w-3 h-3" /> Khóa TK
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Inline User Info & Quota Editor Drawer */}
                          {isEditing && editDraft && (
                            <div className="pt-3 border-t border-emerald-200 space-y-3">
                              <p className="text-xs font-extrabold text-emerald-900 uppercase">
                                Cập nhật thông tin người dùng & cấp hạn mức trực tiếp ({u.email})
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Họ và tên giáo viên
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.displayName}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, displayName: e.target.value })
                                    }
                                    className={inputScaleClass}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Đơn vị / Trường học
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.schoolName}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, schoolName: e.target.value })
                                    }
                                    placeholder="VD: Trường Tiểu học ..."
                                    className={inputScaleClass}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Số điện thoại / Zalo
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.phone}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, phone: e.target.value })
                                    }
                                    placeholder="VD: 09xx.xxx.xxx"
                                    className={inputScaleClass}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Hạn mức tuần được cấp (999 = VIP)
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={9999}
                                    value={editDraft.weeklyLimit}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        weeklyLimit: Number(e.target.value) || 4,
                                      })
                                    }
                                    className={inputScaleClass}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Số tuần đã sử dụng
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={9999}
                                    value={editDraft.weeksUsed}
                                    onChange={(e) =>
                                      setEditDraft({
                                        ...editDraft,
                                        weeksUsed: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className={inputScaleClass}
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Ghi chú nội bộ của Admin
                                  </label>
                                  <input
                                    type="text"
                                    value={editDraft.adminNote}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, adminNote: e.target.value })
                                    }
                                    placeholder="VD: Đã kích hoạt cả năm, tổ chuyên môn..."
                                    className={inputScaleClass}
                                  />
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <label className="flex items-center gap-2 text-xs font-bold text-rose-700 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editDraft.isBlocked}
                                    onChange={(e) =>
                                      setEditDraft({ ...editDraft, isBlocked: e.target.checked })
                                    }
                                    className="rounded border-rose-300 text-rose-600"
                                  />
                                  Tạm khóa quyền xuất/lưu của tài khoản này
                                </label>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingUid(null);
                                      setEditDraft(null);
                                    }}
                                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSavingUser}
                                    onClick={() => void handleSaveUserEdit(u.uid)}
                                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    {isSavingUser ? 'Đang lưu...' : 'Lưu thông tin người dùng'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeSection === 'feature_flags' && (
            <form onSubmit={handleSaveFlagsSubmit} className="space-y-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                      <SlidersHorizontal className="w-5 h-5 text-emerald-700" />
                      Khóa / Mở Tính Năng Cho Giáo Viên (Chống Thất Thoát Tài Nguyên)
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Mặc định hệ thống <strong>chỉ mở các tính năng cơ bản (0 chi phí API)</strong> và khóa các công cụ AI / phân hệ nâng cao. Admin luôn giữ toàn quyền tất cả tính năng.
                    </p>
                  </div>

                  {/* 1-Click Resource Protection Presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={applyBasicOnlyPreset}
                      className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" /> Chỉ Mở Cơ Bản (Khuyên Dùng)
                    </button>
                    <button
                      type="button"
                      onClick={applyLockAllAiPreset}
                      className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" /> Khóa Toàn Bộ AI
                    </button>
                    <button
                      type="button"
                      onClick={applyUnlockAllPreset}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Mở Tất Cả
                    </button>
                  </div>
                </div>

                {/* GROUP 1: AI & Resource-Heavy Controls */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      1. Tính Năng Gọi AI &amp; Tài Nguyên Đám Mây (Khuyến Nghị Khóa Mặc Định)
                    </h4>
                    <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-lg">
                      Đang mở: {AI_RESOURCE_TOGGLE_ITEMS.filter((i) => draftFlags[i.key]).length}/{AI_RESOURCE_TOGGLE_ITEMS.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {AI_RESOURCE_TOGGLE_ITEMS.map((item) => {
                      const checked = Boolean(draftFlags[item.key]);
                      return (
                        <label
                          key={item.key}
                          className={`p-4 rounded-2xl border transition flex items-start justify-between gap-4 cursor-pointer ${
                            checked
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-extrabold text-slate-900">{item.title}</p>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  checked
                                    ? 'bg-amber-200 text-amber-900'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {checked ? `Đang MỞ · ${item.costTag}` : 'Đang KHÓA (An toàn)'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                          </div>
                          <div className="shrink-0 pt-0.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setDraftFlags((prev) => ({
                                  ...prev,
                                  [item.key]: e.target.checked,
                                }))
                              }
                              className="w-5 h-5 rounded border-slate-300 text-amber-600 accent-amber-600 cursor-pointer"
                            />
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* GROUP 2: Basic & Teaching Modules */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                      <Unlock className="w-3.5 h-3.5" />
                      2. Tính Năng Cơ Bản &amp; Phân Hệ Giảng Dạy
                    </h4>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                      Đang mở: {BASIC_AND_MODULE_TOGGLE_ITEMS.filter((i) => draftFlags[i.key]).length}/{BASIC_AND_MODULE_TOGGLE_ITEMS.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {BASIC_AND_MODULE_TOGGLE_ITEMS.map((item) => {
                      const checked = Boolean(draftFlags[item.key]);
                      return (
                        <label
                          key={item.key}
                          className={`p-4 rounded-2xl border transition flex items-start justify-between gap-4 cursor-pointer ${
                            checked
                              ? 'bg-emerald-50/60 border-emerald-300'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-extrabold text-slate-900">{item.title}</p>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  checked
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {checked ? `Đang MỞ · ${item.tierTag}` : 'Đang KHÓA'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                          </div>
                          <div className="shrink-0 pt-0.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setDraftFlags((prev) => ({
                                  ...prev,
                                  [item.key]: e.target.checked,
                                }))
                              }
                              className="w-5 h-5 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
                            />
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block mb-1.5 font-bold text-slate-800">
                      Hạn mức tuần mặc định cho tài khoản mới (1 - 12 tuần)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={draftFlags.defaultWeeklyLimit}
                      onChange={(e) =>
                        setDraftFlags((prev) => ({
                          ...prev,
                          defaultWeeklyLimit: Math.min(12, Math.max(1, Number(e.target.value) || 4)),
                        }))
                      }
                      className={inputScaleClass}
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Chuẩn PE SmartPlan: 4 tuần miễn phí cho mỗi tài khoản giáo viên đăng nhập mới.
                    </p>
                  </div>

                  <div>
                    <label className="block mb-1.5 font-bold text-slate-800 flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-amber-600" />
                      Thông báo toàn hệ thống (hiển thị đầu trang cho giáo viên)
                    </label>
                    <input
                      type="text"
                      value={draftFlags.maintenanceNotice}
                      onChange={(e) =>
                        setDraftFlags((prev) => ({
                          ...prev,
                          maintenanceNotice: e.target.value,
                        }))
                      }
                      placeholder="Để trống nếu không cần thông báo..."
                      className={inputScaleClass}
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      VD: &ldquo;Liên hệ Zalo Admin để mở hạn mức cả năm học 35 tuần.&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isSavingFlags}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-extrabold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {isSavingFlags ? 'Đang lưu lên Cloud...' : 'Lưu & Áp Dụng Tính Năng Cho Người Dùng'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeSection === 'school_config' && (
            /* TAB 3: SCHOOL CONFIG & 5-SUBJECT INVENTORY */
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
