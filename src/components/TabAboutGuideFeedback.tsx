import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  AppReviewCategory,
  AppReviewRecord,
  AppReviewSubject,
  FeatureFlagsConfig,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_DOMAIN,
  OFFICIAL_PE_SITE_URL,
  OFFICIAL_SITE_URL,
  deleteAppReview,
  fetchPublicAppReviews,
  isUserAdmin,
  replyToAppReviewAsAdmin,
  submitAppReview,
} from '../lib/firebase';
import { SUBJECTS_LIST, SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  Info,
  Sparkles,
  BookOpen,
  Star,
  Globe,
  Mail,
  Copy,
  ExternalLink,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Send,
  LogIn,
  MessageSquare,
  Trash2,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Printer,
  ScanLine,
  Presentation,
  Users,
  ClipboardCheck,
  Cloud,
  Library,
  Reply,
} from 'lucide-react';

export type PortalSectionId = 'about' | 'features' | 'guide' | 'feedback';

interface TabAboutGuideFeedbackProps {
  initialSection?: PortalSectionId;
  user: User | null;
  featureFlags: FeatureFlagsConfig;
  onSignInGoogle: () => Promise<void>;
  onNavigateTab: (tabId: string) => void;
  onOpenStudentPicker: () => void;
  onOpenBackupDrive: () => void;
  showToast: (msg: string) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Cần cải thiện nhiều',
  2: 'Chưa thuận tiện lắm',
  3: 'Ổn định, đáp ứng cơ bản',
  4: 'Hữu ích, dễ sử dụng',
  5: 'Rất hài lòng · Xuất sắc',
};

const CATEGORY_LABELS: Record<AppReviewCategory, string> = {
  rating: 'Đánh giá ứng dụng',
  feature: 'Góp ý tính năng',
  bug: 'Báo lỗi kỹ thuật',
  support: 'Cần hỗ trợ',
};

const SUBJECT_FILTER_OPTIONS: Array<{ id: AppReviewSubject; label: string }> = [
  { id: 'all', label: 'Tất cả 5 môn học' },
  ...SUBJECTS_LIST.map((s) => ({ id: s.id as AppReviewSubject, label: s.name })),
];

const GUIDE_STEPS = [
  {
    step: '01',
    title: 'Chọn bộ môn, tuần học và cấu hình tiêu đề trường',
    summary: 'Thiết lập nhanh trong 30 giây trước khi soạn hoặc in giáo án.',
    bullets: [
      'Chọn 1 trong 5 bộ môn GDPT 2018 trên thanh bộ môn: Âm nhạc, Mỹ thuật, Lịch sử & Địa lí, Tự nhiên & Xã hội hoặc Đạo đức.',
      'Bấm nút "Tuần" ở góc phải trên cùng để chuyển nhanh từ Tuần 1 đến Tuần 35.',
      'Bấm biểu tượng bánh răng Cài đặt nếu muốn điền tên Trường, Tổ chuyên môn và Giáo viên (hoàn toàn tùy chọn, phần mềm không tự điền thông tin cá nhân).',
    ],
  },
  {
    step: '02',
    title: 'Quét, cắt ảnh sách giáo khoa (SGK) & lưu thư viện',
    summary: 'Hỗ trợ cả chuột máy tính và chạm tay trực tiếp trên điện thoại.',
    bullets: [
      'Mở Bước 1 (Quét & Bóc Tách SGK), tải trang ảnh SGK hoặc file PDF từ thiết bị.',
      'Kéo chọn vùng tranh minh họa cần dùng và lưu về Bước 2 (Thư Viện Ảnh).',
      'Có thể dùng công cụ làm sạch nền ảnh trước khi chèn trực tiếp vào cột Nội dung hoặc Hoạt động HS.',
    ],
  },
  {
    step: '03',
    title: 'Tùy chỉnh cấu trúc 2 / 3 / 4 cột & chỉnh sửa trực tiếp',
    summary: 'Linh hoạt theo đúng mẫu Công văn 2345 của từng địa phương.',
    bullets: [
      'Tại Bước 3 (Giáo Án Mẫu) hoặc Bước 6 (Xem Trước & In), chọn nhanh Mẫu 2 cột chuẩn CV 2345, Mẫu 3 cột hoặc Mẫu 4 cột.',
      'Bật hoặc tắt riêng từng cột phụ (Nội dung, Thời lượng, Cột/Khung sơ đồ, Hình ảnh SGK) theo yêu cầu tổ chuyên môn.',
      'Sửa nội dung trực tiếp từng hoạt động hoặc nạp thêm kịch bản từ Bước 4 (Thư Viện Kịch Bản).',
    ],
  },
  {
    step: '04',
    title: 'Xuất file Word (.docx) hoặc In PDF tách riêng từng khối lớp',
    summary: 'Mỗi khối lớp 1–5 hiển thị tách bạch để kiểm tra và nộp hồ sơ.',
    bullets: [
      'Vào Bước 6 (Xem Trước & In), chọn thẻ Khối 1 đến Khối 5 tương ứng với môn đang dạy.',
      'Bấm "Xuất Word" để tải file .docx định dạng sẵn bảng biểu chuẩn hành chính để mở trên Microsoft Word.',
      'Hoặc bấm "In / PDF" để in trực tiếp hay lưu bản PDF sắc nét.',
    ],
  },
  {
    step: '05',
    title: 'Tổ chức lớp học với Vòng quay gọi tên & Trình chiếu 10 Slide',
    summary: 'Tăng hứng thú học tập với Rô-bốt trợ giảng MiMi.',
    bullets: [
      'Bấm "Gọi Tên HS" để quay ngẫu nhiên tên học sinh trong lớp kèm hiệu ứng âm thanh sinh động.',
      'Khi phân hệ Trình chiếu được mở, thầy/cô có thể chiếu toàn màn hình 10 slide theo đúng tiết học, chèn video YouTube và bật Rô-bốt MiMi đọc câu hỏi bằng giọng học sinh Việt Nam (Nữ / Nam).',
    ],
  },
  {
    step: '06',
    title: 'Đăng nhập Google để lưu Cloud và sử dụng trên nhiều thiết bị',
    summary: 'Soạn ở máy tính trường, mở xem hoặc chỉnh nhanh trên điện thoại.',
    bullets: [
      'Bấm "Đăng nhập" bằng tài khoản Google để kích hoạt lưu trữ đám mây an toàn.',
      'Dùng nút "Lưu Tuần" trên thanh tiêu đề để cất bản giáo án tuần hiện hành lên Cloud.',
      'Trên điện thoại, dùng thanh điều hướng phía dưới cùng để chuyển nhanh giữa Xem & In, Soạn GA, Ảnh SGK và Danh mục.',
    ],
  },
];

function formatReviewDate(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Vừa xong';
  try {
    const d = ts.toDate();
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return 'Gần đây';
  }
}

export const TabAboutGuideFeedback: React.FC<TabAboutGuideFeedbackProps> = ({
  initialSection = 'about',
  user,
  featureFlags,
  onSignInGoogle,
  onNavigateTab,
  onOpenStudentPicker,
  onOpenBackupDrive,
  showToast,
}) => {
  const [section, setSection] = useState<PortalSectionId>(initialSection);
  const [openGuideIndex, setOpenGuideIndex] = useState<number>(0);

  // Reviews & Feedback State
  const [reviews, setReviews] = useState<AppReviewRecord[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [filterCategory, setFilterCategory] = useState<'all' | AppReviewCategory>('all');

  // New Review Form State
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<AppReviewCategory>('rating');
  const [subject, setSubject] = useState<AppReviewSubject>('all');
  const [authorName, setAuthorName] = useState<string>('');
  const [roleLabel, setRoleLabel] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Admin Reply State
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<string>('');
  const [isSavingReply, setIsSavingReply] = useState(false);

  const isAdmin = isUserAdmin(user);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user, authorName]);

  const loadReviews = useCallback(async () => {
    setIsLoadingReviews(true);
    try {
      const data = await fetchPublicAppReviews(60);
      setReviews(data);
    } finally {
      setIsLoadingReviews(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const ratingStats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        average: 0,
        total: 0,
        counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>,
      };
    }
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      const v = Math.min(5, Math.max(1, Math.round(r.rating || 5)));
      counts[v] = (counts[v] || 0) + 1;
      sum += v;
    }
    return {
      average: sum / total,
      total,
      counts,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (filterCategory === 'all') return reviews;
    return reviews.filter((r) => r.category === filterCategory);
  }, [reviews, filterCategory]);

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).then(() => {
      showToast(`Đã sao chép ${label}: ${value}`);
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await onSignInGoogle();
      return;
    }
    if (comment.trim().length < 3) {
      showToast('Vui lòng nhập nội dung góp ý hoặc đánh giá (tối thiểu 3 ký tự).');
      return;
    }
    setIsSubmitting(true);
    try {
      const created = await submitAppReview(user, {
        authorName: authorName.trim() || user.displayName || 'Giáo viên Tiểu học',
        roleLabel: roleLabel.trim(),
        subject,
        category,
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setRating(5);
      showToast('Cảm ơn thầy/cô! Đánh giá và góp ý đã được ghi nhận.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này.';
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteAppReview(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Đã xóa mục đánh giá.');
    } catch {
      showToast('Không thể xóa mục đánh giá này.');
    }
  };

  const handleSaveAdminReply = async (reviewId: string) => {
    if (!replyDraft.trim()) return;
    setIsSavingReply(true);
    try {
      await replyToAppReviewAsAdmin(reviewId, replyDraft.trim());
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, adminReply: replyDraft.trim() } : r))
      );
      setReplyingId(null);
      setReplyDraft('');
      showToast('Đã gửi phản hồi chính thức từ Quản trị viên.');
    } catch {
      showToast('Không thể lưu phản hồi quản trị.');
    } finally {
      setIsSavingReply(false);
    }
  };

  const canUsePresentation = isAdmin || featureFlags.enablePresentationStudio;
  const canUseAssessment = isAdmin || featureFlags.enableAssessmentSuite;
  const canUseDrive = isAdmin || featureFlags.enableDriveSync;
  const canUseStudentPicker = isAdmin || featureFlags.enableStudentPicker;

  const featureCards = [
    {
      title: 'Kế hoạch bài dạy chuẩn CV 2345 (5 bộ môn)',
      description:
        'Hỗ trợ trọn vẹn Âm nhạc, Mỹ thuật, Lịch sử & Địa lí, Tự nhiên & Xã hội và Đạo đức theo CT GDPT 2018. Tùy chọn linh hoạt 2, 3 hoặc 4 cột và tách riêng từng khối lớp 1–5.',
      icon: Printer,
      actionLabel: 'Mở Xem Trước & In',
      onAction: () => onNavigateTab('tab-export'),
      available: true,
    },
    {
      title: 'Quét, cắt ảnh SGK & làm sạch học liệu',
      description:
        'Tải ảnh chụp hoặc file PDF sách giáo khoa, cắt khung hình trực tiếp bằng chuột hoặc cảm ứng điện thoại, làm sạch nền và chèn thẳng vào ô bài dạy.',
      icon: ScanLine,
      actionLabel: 'Mở Quét SGK',
      onAction: () => onNavigateTab('tab-scan'),
      available: true,
    },
    {
      title: 'Thư viện kịch bản & Sinh giáo án tuần mới',
      description:
        'Lưu trữ ngân hàng hoạt động khởi động, khám phá, luyện tập, vận dụng để tái sử dụng nhanh khi soạn bài cho 35 tuần học.',
      icon: Library,
      actionLabel: 'Mở Thư Viện Kịch Bản',
      onAction: () => onNavigateTab('tab-library'),
      available: true,
    },
    {
      title: 'Vòng quay ngẫu nhiên gọi tên học sinh',
      description:
        'Công cụ tương tác trực tiếp ngay trên lớp giúp tạo không khí hào hứng khi kiểm tra bài cũ, phát biểu hoặc chia nhóm thảo luận.',
      icon: Users,
      actionLabel: 'Mở Vòng Quay HS',
      onAction: onOpenStudentPicker,
      available: canUseStudentPicker,
    },
    {
      title: 'Trình chiếu 10 Slide & Rô-bốt trợ giảng MiMi',
      description:
        'Chuyển giáo án thành bộ slide trình chiếu toàn màn hình sắc nét, tích hợp video YouTube và giọng đọc học sinh tiểu học Việt Nam (HS Nữ / HS Nam).',
      icon: Presentation,
      actionLabel: 'Mở Trình Chiếu',
      onAction: () => onNavigateTab('tab-presentation'),
      available: canUsePresentation,
    },
    {
      title: 'Đề kiểm tra · Ma trận · Nhận xét Thông tư 27',
      description:
        'Xây dựng đề kiểm tra định kỳ, ma trận mức độ nhận thức và ngân hàng nhận xét học sinh theo đúng quy định Thông tư 27.',
      icon: ClipboardCheck,
      actionLabel: 'Mở Đề Thi & TT27',
      onAction: () => onNavigateTab('tab-assessment'),
      available: canUseAssessment,
    },
    {
      title: 'Lưu Cloud theo tuần & Sao lưu Google Drive',
      description:
        'Đồng bộ tiến độ soạn bài giữa máy tính và điện thoại bằng tài khoản Google, hỗ trợ sao lưu trọn bộ dữ liệu về Google Drive cá nhân.',
      icon: Cloud,
      actionLabel: 'Mở Sao Lưu Drive',
      onAction: onOpenBackupDrive,
      available: canUseDrive,
    },
    {
      title: 'Tối ưu hiển thị đa thiết bị (Máy tính & Điện thoại)',
      description:
        'Giao diện gọn thoáng, thanh thao tác nhanh cho màn hình điện thoại và tùy chọn ẩn/hiện menu linh hoạt khi cần không gian soạn bài rộng.',
      icon: Smartphone,
      actionLabel: 'Xem Hướng Dẫn',
      onAction: () => setSection('guide'),
      available: true,
    },
  ];

  const subTabs: Array<{ id: PortalSectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'about', label: 'Giới thiệu', icon: Info },
    { id: 'features', label: 'Tính năng', icon: Sparkles },
    { id: 'guide', label: 'Hướng dẫn sử dụng', icon: BookOpen },
    { id: 'feedback', label: 'Góp ý & Đánh giá sao', icon: Star },
  ];

  const activeStarPreview = hoverRating || rating;

  return (
    <div className="space-y-5">
      {/* Top Portal Header & Section Switcher */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700 tracking-wide">
              {OFFICIAL_DOMAIN} · Giáo dục Tiểu học GDPT 2018 · Công văn 2345
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Cổng Thông Tin Smart Plan 2.0
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              Tìm hiểu tổng quan hệ thống, khám phá các tính năng soạn giảng, xem hướng dẫn thao tác nhanh và gửi góp ý đánh giá sao trực tiếp cho Ban Quản Trị.
            </p>
          </div>

          {/* Live Rating Snapshot (only honest real data) */}
          <button
            type="button"
            onClick={() => setSection('feedback')}
            className="self-start md:self-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50/60 hover:border-emerald-200 transition text-left cursor-pointer shrink-0"
          >
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${
                      ratingStats.total > 0 && n <= Math.round(ratingStats.average)
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                {ratingStats.total > 0 ? ratingStats.average.toFixed(1) : '—'}/5
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {ratingStats.total > 0
                ? `${ratingStats.total} lượt đánh giá từ thầy/cô`
                : 'Chưa có đánh giá · Hãy là người đầu tiên'}
            </p>
          </button>
        </div>

        {/* 4 Section Tabs */}
        <div
          role="tablist"
          aria-label="Các mục cổng thông tin Smart Plan 2.0"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 pt-3.5"
        >
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer shrink-0 ${
                  active
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-emerald-700'}`} />
                <span>{tab.label}</span>
                {tab.id === 'feedback' && ratingStats.total > 0 && (
                  <span
                    className={`text-[11px] font-extrabold tabular-nums ${
                      active ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    ({ratingStats.total})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 1: GIỚI THIỆU */}
      {section === 'about' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-slate-900">
                Về Hệ Thống Smart Plan 2.0
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong>Smart Plan 2.0</strong> được xây dựng dành riêng cho giáo viên Tiểu học giảng dạy chương trình Giáo dục Phổ thông 2018. Hệ thống tập trung giải quyết bài toán soạn Kế hoạch bài dạy nhanh gọn, đúng quy chuẩn Công văn 2345/BGDĐT-GDTH, tách biệt rõ ràng từng khối lớp và hỗ trợ trình chiếu trực tiếp trên lớp học.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                5 Bộ Môn Tiểu Học Tích Hợp Đầy Đủ
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUBJECTS_LIST.map((subj) => (
                  <div
                    key={subj.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{subj.name}</p>
                      <p className="text-xs text-slate-500">
                        Lớp {subj.grades[0]} – Lớp {subj.grades[subj.grades.length - 1]} · 35 tuần học
                      </p>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">Cam kết quyền riêng tư & làm chủ dữ liệu</p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Ứng dụng không ép buộc khai báo thông tin cá nhân khi trải nghiệm. Giáo án và học liệu do thầy/cô biên soạn được lưu cục bộ hoặc đồng bộ an toàn theo tài khoản Google cá nhân.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-extrabold text-slate-900">
                Địa Chỉ & Liên Hệ Quản Trị Chính Thức
              </h3>

              <div className="space-y-3">
                {/* Official Domain */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Globe className="w-4 h-4 text-emerald-700" />
                    Tên miền truy cập chính thức
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <a
                      href={OFFICIAL_SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm sm:text-base font-extrabold text-emerald-800 hover:underline break-all"
                    >
                      {OFFICIAL_SITE_URL}
                    </a>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(OFFICIAL_SITE_URL, 'tên miền chính thức')}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Chép
                      </button>
                    </div>
                  </div>
                </div>

                {/* Official Admin Email */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Mail className="w-4 h-4 text-emerald-700" />
                    Tài khoản Quản trị & Hỗ trợ kỹ thuật
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <a
                      href={`mailto:${OFFICIAL_ADMIN_EMAIL}?subject=${encodeURIComponent('[Smart Plan 2.0] Liên hệ hỗ trợ')}`}
                      className="text-sm sm:text-base font-extrabold text-slate-900 hover:text-emerald-700 break-all"
                    >
                      {OFFICIAL_ADMIN_EMAIL}
                    </a>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(OFFICIAL_ADMIN_EMAIL, 'email quản trị')}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Chép
                      </button>
                      <a
                        href={`mailto:${OFFICIAL_ADMIN_EMAIL}?subject=${encodeURIComponent('[Smart Plan 2.0] Liên hệ hỗ trợ')}`}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1"
                      >
                        Gửi thư
                      </a>
                    </div>
                  </div>
                </div>

                {/* Sister PE Domain */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <p className="text-xs font-bold text-slate-500">Hệ sinh thái cùng tên miền</p>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <p className="text-sm font-bold text-slate-900">PE Smart Plan 2.0 (Giáo dục thể chất)</p>
                      <p className="text-xs text-slate-500">{OFFICIAL_PE_SITE_URL}</p>
                    </div>
                    <a
                      href={OFFICIAL_PE_SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      Mở trang <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-emerald-800 text-white rounded-2xl p-5 space-y-3">
              <p className="text-sm font-extrabold">Bắt đầu soạn giảng hoặc gửi đánh giá</p>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Mọi ý kiến đóng góp từ quý thầy/cô đều giúp Smart Plan 2.0 hoàn thiện sát với thực tế giảng dạy Tiểu học hơn mỗi ngày.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('tab-export')}
                  className="px-3.5 py-2 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  Vào trang Soạn &amp; In <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSection('feedback')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-500/50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 text-amber-300" /> Đánh giá sao ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TÍNH NĂNG */}
      {section === 'features' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featureCards.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 pt-1">
                        {item.available ? 'Đang sẵn sàng' : 'Phân hệ mở rộng (theo cấu hình Quản trị)'}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    {item.available ? (
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="text-xs font-extrabold text-emerald-700 hover:text-emerald-900 flex items-center gap-1.5 cursor-pointer"
                      >
                        {item.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <a
                        href={`mailto:${OFFICIAL_ADMIN_EMAIL}?subject=${encodeURIComponent(`[Smart Plan 2.0] Yêu cầu mở phân hệ: ${item.title}`)}`}
                        className="text-xs font-bold text-slate-600 hover:text-emerald-700 flex items-center gap-1.5"
                      >
                        Liên hệ {OFFICIAL_ADMIN_EMAIL} <Mail className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: HƯỚNG DẪN SỬ DỤNG */}
      {section === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-2.5">
            {GUIDE_STEPS.map((g, idx) => {
              const isOpen = openGuideIndex === idx;
              return (
                <div
                  key={g.step}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenGuideIndex(isOpen ? -1 : idx)}
                    className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50/80 transition cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                        {g.step}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                          {g.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">{g.summary}</p>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-100">
                      <ul className="space-y-2.5 pt-2">
                        {g.bullets.map((line, bIdx) => (
                          <li
                            key={bIdx}
                            className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900">Mẹo sử dụng nhanh</h4>
              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <p>
                  <strong className="text-slate-900">Trên máy tính:</strong> Dùng mục <em>Công cụ</em> trên thanh đầu trang để ẩn/hiện Banner hoặc thanh bên khi cần không gian soạn giáo án rộng nhất.
                </p>
                <p>
                  <strong className="text-slate-900">Trên điện thoại:</strong> Thanh công cụ đáy màn hình cho phép chuyển 1 chạm giữa Xem &amp; In, Soạn GA, Ảnh SGK và Danh mục.
                </p>
                <p>
                  <strong className="text-slate-900">Khi in Word/PDF:</strong> Nên chọn đúng khối lớp ở Bước 6 trước khi bấm <em>Xuất Word</em> để nhận file định dạng chuẩn giấy A4.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900">Cần hỗ trợ trực tiếp?</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Nếu gặp khó khăn khi xuất giáo án, đăng nhập Google hoặc cần mở rộng hạn mức tuần sử dụng, thầy/cô có thể gửi thư về hộp thư quản trị chính thức:
              </p>
              <a
                href={`mailto:${OFFICIAL_ADMIN_EMAIL}?subject=${encodeURIComponent('[Smart Plan 2.0] Cần hỗ trợ sử dụng')}`}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition"
              >
                <Mail className="w-4 h-4" /> {OFFICIAL_ADMIN_EMAIL}
              </a>
              <button
                type="button"
                onClick={() => setSection('feedback')}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-emerald-700" /> Gửi góp ý trực tuyến
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* SECTION 4: GÓP Ý & ĐÁNH GIÁ SAO */}
      {section === 'feedback' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Rating Breakdown Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">
                  Tổng Quan Đánh Giá Ứng Dụng
                </h3>
                <p className="text-xs text-slate-500">
                  Dữ liệu tổng hợp trực tiếp từ phản hồi của giáo viên sử dụng {OFFICIAL_DOMAIN}.
                </p>
              </div>

              <div className="flex items-center gap-5 pb-4 border-b border-slate-100">
                <div className="text-center min-w-[84px]">
                  <p className="text-4xl font-black text-slate-900 tabular-nums">
                    {ratingStats.total > 0 ? ratingStats.average.toFixed(1) : '0.0'}
                  </p>
                  <div className="flex items-center justify-center gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          ratingStats.total > 0 && n <= Math.round(ratingStats.average)
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {ratingStats.total} đánh giá
                  </p>
                </div>

                {/* 5-star to 1-star distribution bars */}
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((starVal) => {
                    const count = ratingStats.counts[starVal] || 0;
                    const pct = ratingStats.total > 0 ? Math.round((count / ratingStats.total) * 100) : 0;
                    return (
                      <div key={starVal} className="flex items-center gap-2 text-xs">
                        <span className="w-8 font-bold text-slate-700 tabular-nums flex items-center gap-0.5 shrink-0">
                          {starVal}
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-bold text-slate-800">Kênh tiếp nhận góp ý chính thức:</p>
                <p>
                  Ngoài đánh giá trực tuyến tại đây, thầy/cô có thể gửi hình ảnh hoặc góp ý chi tiết về hộp thư{' '}
                  <a
                    href={`mailto:${OFFICIAL_ADMIN_EMAIL}?subject=${encodeURIComponent('[Smart Plan 2.0] Góp ý cải tiến ứng dụng')}`}
                    className="font-bold text-emerald-700 hover:underline"
                  >
                    {OFFICIAL_ADMIN_EMAIL}
                  </a>
                  .
                </p>
              </div>
            </div>

            {/* Review Submission Form */}
            <form
              onSubmit={handleSubmitReview}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Gửi Góp Ý &amp; Đánh Giá Sao
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đánh giá công khai không hiển thị địa chỉ email cá nhân của thầy/cô.
                </p>
              </div>

              {/* Interactive 5-Star Selector */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const filled = starVal <= activeStarPreview;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        aria-label={`Đánh giá ${starVal} sao`}
                        onMouseEnter={() => setHoverRating(starVal)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(starVal)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-amber-50 transition cursor-pointer active:scale-95"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            filled ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {activeStarPreview}/5 sao
                  </p>
                  <p className="text-xs text-slate-600">{RATING_LABELS[activeStarPreview]}</p>
                </div>
              </div>

              {/* Category + Subject */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Loại phản hồi</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AppReviewCategory)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  >
                    {(Object.keys(CATEGORY_LABELS) as AppReviewCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {CATEGORY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Bộ môn quan tâm</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as AppReviewSubject)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  >
                    {SUBJECT_FILTER_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Tên hiển thị</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="VD: Cô Minh Anh hoặc Giáo viên Tiểu học"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Vai trò (không bắt buộc)</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={roleLabel}
                    onChange={(e) => setRoleLabel(e.target.value)}
                    placeholder="VD: GV Âm nhạc · Tổ trưởng chuyên môn"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Comment Box */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Nội dung góp ý / nhận xét</label>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {comment.length}/1000
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm thực tế của thầy/cô hoặc đề xuất tính năng muốn bổ sung cho Smart Plan 2.0..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 leading-relaxed focus:border-emerald-600 focus:outline-hidden resize-y"
                />
              </div>

              {/* Submit / Sign-In Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {user ? (
                  <p className="text-xs text-slate-500">
                    Đang đăng nhập: <strong className="text-slate-700">{user.displayName || 'Giáo viên'}</strong>
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Đăng nhập Google 1 chạm để xác thực và gửi đánh giá (nội dung đang viết sẽ được giữ nguyên).
                  </p>
                )}

                {user ? (
                  <button
                    type="submit"
                    disabled={isSubmitting || comment.trim().length < 3}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {isSubmitting ? 'Đang gửi...' : 'Gửi Đánh Giá & Góp Ý'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onSignInGoogle()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 transition cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" /> Đăng nhập Google để gửi
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Community Reviews Feed */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Nhận Xét &amp; Góp Ý Từ Cộng Đồng Giáo Viên
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Hiển thị {filteredReviews.length} phản hồi mới nhất
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as 'all' | AppReviewCategory)}
                  aria-label="Lọc theo loại góp ý"
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:border-emerald-600 focus:outline-hidden"
                >
                  <option value="all">Tất cả loại phản hồi</option>
                  {(Object.keys(CATEGORY_LABELS) as AppReviewCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void loadReviews()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingReviews ? 'animate-spin' : ''}`} /> Làm mới
                </button>
              </div>
            </div>

            {isLoadingReviews && reviews.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Đang tải danh sách đánh giá từ Cloud...
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">Chưa có phản hồi nào trong mục này</p>
                <p className="text-xs text-slate-500">
                  Thầy/cô hãy chọn số sao và chia sẻ cảm nhận ở biểu mẫu phía trên nhé.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredReviews.map((rev) => {
                  const canDelete = isAdmin || (user && user.uid === rev.uid);
                  const subjectLabel =
                    rev.subject === 'all'
                      ? '5 bộ môn'
                      : SUBJECTS_MAP[rev.subject]?.name || rev.subject;
                  return (
                    <article key={rev.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-extrabold text-slate-900">
                              {rev.authorName}
                            </span>
                            {rev.roleLabel && (
                              <span className="text-xs text-slate-500">· {rev.roleLabel}</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {CATEGORY_LABELS[rev.category] || 'Đánh giá'} · {subjectLabel} ·{' '}
                            {formatReviewDate(rev.createdAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className="flex items-center gap-0.5"
                            aria-label={`${rev.rating} trên 5 sao`}
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= rev.rating
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingId(replyingId === rev.id ? null : rev.id);
                                setReplyDraft(rev.adminReply || '');
                              }}
                              title="Phản hồi với tư cách Quản trị viên"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <Reply className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteReview(rev.id)}
                              title="Xóa đánh giá"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>

                      {rev.adminReply && (
                        <div className="mt-2 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                          <p className="text-xs font-extrabold text-emerald-900">
                            Phản hồi từ Ban Quản Trị · {OFFICIAL_ADMIN_EMAIL}
                          </p>
                          <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed whitespace-pre-line">
                            {rev.adminReply}
                          </p>
                        </div>
                      )}

                      {isAdmin && replyingId === rev.id && (
                        <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <textarea
                            rows={2}
                            maxLength={600}
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            placeholder="Nhập phản hồi chính thức từ Quản trị viên..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingId(null);
                                setReplyDraft('');
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              disabled={isSavingReply || !replyDraft.trim()}
                              onClick={() => void handleSaveAdminReply(rev.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              {isSavingReply ? 'Đang lưu...' : 'Gửi phản hồi'}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
