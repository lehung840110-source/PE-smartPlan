import React, { useState, useEffect } from 'react';
import { SchoolSettings, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  Megaphone,
  X,
  Copy,
  Mail,
  Download,
  Save,
  Trash2,
  Check,
  Share2
} from 'lucide-react';

interface SavedPost {
  id: string;
  title: string;
  body: string;
  subject: SubjectId;
  createdAt: string;
}

interface MediaCommsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSubject: SubjectId;
  week: number;
  grade: number;
  lessonTitle: string;
  schoolSettings: SchoolSettings;
  showToast: (msg: string) => void;
}

export const MediaCommsModal: React.FC<MediaCommsModalProps> = ({
  isOpen,
  onClose,
  activeSubject,
  week,
  grade,
  lessonTitle,
  schoolSettings,
  showToast,
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];

  const buildDefaultPost = (template: 'gioi_thieu' | 'chia_se_tuan' | 'thu_cam_on') => {
    const teacher = schoolSettings.teacherName.trim() || 'Giáo viên bộ môn';
    const school = schoolSettings.schoolName.trim();
    const unitLine = school ? `Đơn vị: ${school}\n` : '';
    const signOff = school ? `${teacher} - ${school}` : teacher;
    if (template === 'chia_se_tuan') {
      return `KẾ HOẠCH BÀI DẠY ${subjectCfg.fullOfficialName.toUpperCase()} - TUẦN ${week} (LỚP ${grade})\n\n` +
        `Bài dạy: ${lessonTitle}\n` +
        unitLine +
        `Giáo viên biên soạn: ${teacher}\n\n` +
        `Giáo án được biên soạn theo mẫu 2 cột chuẩn Công văn 2345 (GDPT 2018), tích hợp hình ảnh SGK trực quan và các nội dung giáo dục kỹ năng sống, quyền con người, chuyển đổi số.\n` +
        `Quý thầy cô đồng nghiệp cần tham khảo hoặc trao đổi chuyên môn xin nhắn trực tiếp qua Zalo/Facebook!`;
    }
    if (template === 'thu_cam_on') {
      return `Kính gửi quý Thầy/Cô đồng nghiệp,\n\n` +
        `Cảm ơn quý Thầy/Cô đã quan tâm và đồng hành cùng bộ công cụ soạn Kế hoạch bài dạy Smart Plan 2.0 (5 bộ môn: Âm nhạc, Mỹ thuật, Lịch sử & Địa lí, Tự nhiên & Xã hội, Đạo đức).\n` +
        `Kính chúc quý Thầy/Cô nhiều sức khỏe và có những tiết dạy sinh động, hiệu quả!\n\n` +
        `Trân trọng,\n${signOff}`;
    }
    return `SMART PLAN 2.0 - BỘ CÔNG CỤ SOẠN GIÁO ÁN 5 MÔN TIỂU HỌC CHUẨN CV 2345\n\n` +
      `Hỗ trợ trọn bộ 5 môn: Âm nhạc · Mỹ thuật · Lịch sử & Địa lí · Tự nhiên & Xã hội · Đạo đức.\n` +
      `- Mẫu giáo án 2 cột chuẩn (tùy chọn linh hoạt 2/3/4 cột theo nhu cầu giáo viên)\n` +
      `- Tích hợp Kho Học Liệu & Bóc tách hình ảnh trực tiếp từ SGK\n` +
      `- Xuất file Word (.doc) và In PDF sẵn khung ký duyệt BGH - Tổ trưởng - GVBM\n\n` +
      `Chia sẻ từ: ${signOff}`;
  };

  const [headline, setHeadline] = useState(`SMART PLAN 2.0 · ${subjectCfg.name.toUpperCase()} TUẦN ${week}`);
  const [postContent, setPostContent] = useState(() => buildDefaultPost('gioi_thieu'));
  const [recipientEmail, setRecipientEmail] = useState('');
  const [copiedFlag, setCopiedFlag] = useState(false);

  const [savedPosts, setSavedPosts] = useState<SavedPost[]>(() => {
    try {
      const raw = localStorage.getItem('smartplan_media_posts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    if (isOpen) {
      setHeadline(`SMART PLAN 2.0 · ${SUBJECTS_MAP[activeSubject].name.toUpperCase()} TUẦN ${week}`);
    }
  }, [activeSubject, week, isOpen]);

  if (!isOpen) return null;

  const handleCopyForSocial = () => {
    const fullText = `${headline}\n\n${postContent}`;
    navigator.clipboard?.writeText(fullText).then(() => {
      setCopiedFlag(true);
      showToast('Đã sao chép bài đăng truyền thông để dán lên Facebook / Zalo!');
      setTimeout(() => setCopiedFlag(false), 2000);
    });
  };

  const handleOpenEmail = () => {
    const mailSubject = encodeURIComponent(headline);
    const mailBody = encodeURIComponent(postContent);
    const to = encodeURIComponent(recipientEmail.trim());
    const link = document.createElement('a');
    link.href = `mailto:${to}?subject=${mailSubject}&body=${mailBody}`;
    link.click();
    showToast('Đã mở ứng dụng soạn Email với nội dung truyền thông!');
  };

  const handleSaveDraft = () => {
    if (!postContent.trim()) return;
    const next: SavedPost[] = [
      {
        id: `post_${Date.now()}`,
        title: headline.trim() || `Bài đăng ${subjectCfg.name}`,
        body: postContent.trim(),
        subject: activeSubject,
        createdAt: new Date().toLocaleDateString('vi-VN'),
      },
      ...savedPosts,
    ].slice(0, 20);
    setSavedPosts(next);
    try {
      localStorage.setItem('smartplan_media_posts', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('Đã lưu bản nháp bài truyền thông!');
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedPosts.filter((p) => p.id !== id);
    setSavedPosts(next);
    try {
      localStorage.setItem('smartplan_media_posts', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleDownloadPosterPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clean editorial gradient background
    const grad = ctx.createLinearGradient(0, 0, 1200, 675);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 675);

    // Subtle accent bar
    ctx.fillStyle = '#10b981';
    ctx.fillRect(64, 64, 140, 8);

    // School & Program subtitle
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(
      `${schoolSettings.schoolName.trim() ? `${schoolSettings.schoolName.trim().toUpperCase()}  ·  ` : ''}GDPT 2018 · CV 2345`,
      64,
      115
    );

    // Headline
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(headline.slice(0, 44), 64, 195);

    // Subject & Lesson Box
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(64, 240, 1072, 260);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 240, 1072, 260);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`Môn ${subjectCfg.name} · Lớp ${grade} · Tuần ${week}`, 96, 295);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(lessonTitle.slice(0, 62), 96, 350);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '22px sans-serif';
    ctx.fillText('Mẫu giáo án 2 cột chuẩn CV 2345 · Tùy chỉnh cột linh hoạt · Xuất Word & PDF', 96, 410);
    ctx.fillText('5 Bộ môn: Âm nhạc · Mỹ thuật · Lịch sử & Địa lí · Tự nhiên & Xã hội · Đạo đức', 96, 452);

    // Footer author credit
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(
      schoolSettings.teacherName.trim()
        ? `Giáo viên: ${schoolSettings.teacherName.trim()}  |  Smart Plan 2.0`
        : 'Smart Plan 2.0 · Hệ thống soạn giảng 5 bộ môn',
      64,
      595
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `Poster_SmartPlan2_${activeSubject}_Tuan${week}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Đã tải xuống ảnh Poster truyền thông (.png) để đăng Facebook / Zalo!');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-xl">
              <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                Phòng Truyền Thông · Smart Plan 2.0
              </h3>
              <p className="text-xs text-indigo-100">
                Soạn bài giới thiệu Facebook / Zalo, thư cảm ơn đồng nghiệp và tải ảnh Poster chia sẻ giáo án 5 môn
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left: Composer */}
          <div className="lg:col-span-3 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Mẫu nhanh:</span>
              <button
                type="button"
                onClick={() => {
                  setHeadline(`SMART PLAN 2.0 · BỘ GIÁO ÁN 5 MÔN CHUẨN CV 2345`);
                  setPostContent(buildDefaultPost('gioi_thieu'));
                }}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Giới thiệu 5 môn
              </button>
              <button
                type="button"
                onClick={() => {
                  setHeadline(`CHIA SẺ GIÁO ÁN ${subjectCfg.name.toUpperCase()} LỚP ${grade} · TUẦN ${week}`);
                  setPostContent(buildDefaultPost('chia_se_tuan'));
                }}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Chia sẻ bài tuần {week}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHeadline(`[Smart Plan 2.0] Trân trọng cảm ơn quý Thầy/Cô`);
                  setPostContent(buildDefaultPost('thu_cam_on'));
                }}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Thư cảm ơn đồng nghiệp
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu Đề Bài Đăng / Thư</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nội Dung Truyền Thông (Facebook / Zalo / Email)</label>
              <textarea
                rows={9}
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                className="w-full p-3.5 border border-slate-300 rounded-xl text-xs sm:text-sm leading-relaxed text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Người Nhận (Tùy chọn khi gửi thư)</label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="dongnghiep@email.com (có thể để trống)"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyForSocial}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                {copiedFlag ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedFlag ? 'Đã Chép Nội Dung' : 'Chép Zalo / Facebook'}
              </button>

              <button
                type="button"
                onClick={handleOpenEmail}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Mail className="w-4 h-4" /> Soạn Email
              </button>

              <button
                type="button"
                onClick={handleDownloadPosterPng}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" /> Tải Ảnh Poster (.png)
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Lưu Nháp
              </button>
            </div>
          </div>

          {/* Right: Live Poster Preview & Saved Drafts */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 text-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <Share2 className="w-3 h-3" /> Xem Trước Ảnh Truyền Thông
                </span>
                <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded font-semibold">
                  1200 × 675 px
                </span>
              </div>
              <p className="text-[11px] font-bold text-blue-300 uppercase">
                {schoolSettings.schoolName.trim() ? `${schoolSettings.schoolName.trim()} · ` : ''}GDPT 2018 · CV 2345
              </p>
              <h4 className="font-extrabold text-base leading-snug">{headline}</h4>
              <div className="p-3 rounded-xl bg-white/10 border border-white/15 space-y-1">
                <p className="text-xs font-bold text-emerald-300">
                  Môn {subjectCfg.name} · Lớp {grade} · Tuần {week}
                </p>
                <p className="text-xs font-semibold text-white line-clamp-2">{lessonTitle}</p>
                <p className="text-[11px] text-slate-300">
                  Mẫu giáo án 2 cột chuẩn · Tùy chỉnh linh hoạt 2/3/4 cột
                </p>
              </div>
              <p className="text-[11px] text-slate-300 font-semibold">
                {schoolSettings.teacherName.trim() ? `GV: ${schoolSettings.teacherName.trim()} · ` : ''}Smart Plan 2.0
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
              <h4 className="text-xs font-extrabold text-slate-800 uppercase">
                Bài Viết Đã Lưu ({savedPosts.length})
              </h4>
              {savedPosts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Chưa có bản nháp nào. Nhấn &ldquo;Lưu Nháp&rdquo; để lưu lại các bài truyền thông hay dùng.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {savedPosts.map((p) => (
                    <div
                      key={p.id}
                      className="p-2.5 bg-white rounded-xl border border-slate-200 flex items-start justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setHeadline(p.title);
                          setPostContent(p.body);
                        }}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-bold text-slate-800 line-clamp-1">{p.title}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{p.createdAt}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(p.id)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
