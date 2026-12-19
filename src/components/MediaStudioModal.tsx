import React, { useState, useEffect } from 'react';
import { PrimaryGrade, SgkImageItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_LIST, SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  X,
  Image as ImageIcon,
  Video,
  Sparkles,
  Loader2,
  Download,
  Save,
  Upload,
  AlertTriangle,
  Wand2,
  Film,
  CheckCircle2,
  Trash2,
} from 'lucide-react';

interface MediaStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'image' | 'video';
  activeSubject: SubjectId;
  grade: number;
  lessonTitle: string;
  onSaveImageToLibrary: (img: SgkImageItem) => void;
  onAttachImageToLesson: (img: SgkImageItem) => void;
  showToast: (msg: string) => void;
}

const IMAGE_PRESETS: Record<SubjectId, string[]> = {
  am_nhac: [
    'Học sinh tiểu học Việt Nam vui vẻ hát và gõ đệm bằng thanh phách trong phòng học Âm nhạc tươi sáng',
    'Minh họa các nhạc cụ gõ tiểu học: thanh phách tre, song loan, trống nhỏ và xúc xắc đặt trên bàn gỗ',
    'Nhóm học sinh mặc đồng phục tiểu học đứng vòng tròn vận động theo nhịp bài hát',
  ],
  my_thuat: [
    'Tranh minh họa phong cảnh làng quê Việt Nam có lũy tre xanh, cánh đồng lúa chín và dòng sông hiền hòa',
    'Học sinh tiểu học đang vẽ tranh bằng bút sáp màu và màu nước trên bàn học nhóm',
    'Bộ bảng pha màu cơ bản đỏ vàng lam và họa tiết hoa sen trang trí đường diềm',
  ],
  lich_su: [
    'Tranh minh họa Khu di tích Đền Hùng Phú Thọ uy nghiêm giữa rừng cây xanh mát',
    'Cảnh học sinh tiểu học quan sát bản đồ Việt Nam và tìm hiểu vị trí các vùng miền',
    'Lễ hội truyền thống quê hương Việt Nam với cờ ngũ sắc, trống hội và người dân mặc áo dài',
  ],
  tnxh: [
    'Tranh minh họa vòng đời phát triển của cây xanh từ hạt mầm đến cây trưởng thành ra hoa kết quả',
    'Gia đình Việt Nam sum vầy cùng nhau dọn dẹp nhà cửa sạch đẹp ngày cuối tuần',
    'Học sinh tiểu học thực hành phân loại rác hữu cơ và rác tái chế trong sân trường xanh',
  ],
  dao_duc: [
    'Hai học sinh tiểu học nhặt được quả bóng ở sân trường và mang nộp cho thầy giáo, thể hiện sự trung thực',
    'Học sinh xin phép bạn trước khi mượn bút trong lớp học thân thiện',
    'Các bạn nhỏ cùng trồng cây xanh và giữ gìn vệ sinh môi trường lớp học, sân trường',
  ],
};

const VIDEO_PRESETS: Record<SubjectId, string[]> = {
  am_nhac: [
    'Học sinh tiểu học vỗ tay và gõ thanh phách theo nhịp 2/4 vui tươi trong lớp học Âm nhạc tràn ngập ánh sáng',
    'Hoạt cảnh các bạn nhỏ hát vang bài hát mái trường thân yêu cùng giai điệu sinh động',
  ],
  my_thuat: [
    'Cận cảnh nét cọ vẽ màu nước chuyển sắc tạo nên bức tranh phong cảnh đồng quê Việt Nam đầy sức sống',
    'Các bạn nhỏ cắt dán giấy màu tạo hình bông hoa và sản phẩm thủ công sáng tạo trên bàn học',
  ],
  lich_su: [
    'Thước phim giới thiệu khung cảnh thiên nhiên và di tích lịch sử Việt Nam nhìn từ trên cao, nắng sớm dịu nhẹ',
    'Hoạt ảnh minh họa các bạn nhỏ khám phá bản đồ di sản văn hóa vùng miền Việt Nam',
  ],
  tnxh: [
    'Hoạt ảnh minh họa hạt giống nảy mầm dưới ánh nắng mặt trời, tưới nước và vươn cao thành cây xanh tươi',
    'Clip giáo dục hướng dẫn học sinh sang đường đúng vạch kẻ trắng khi đèn tín hiệu giao thông chuyển xanh',
  ],
  dao_duc: [
    'Clip minh họa tình huống bảo vệ môi trường: các bạn nhỏ nhặt rác nhựa quanh hồ nước và bỏ vào thùng phân loại rác',
    'Tình huống giáo dục đạo đức: học sinh lịch sự hỏi mượn sách của bạn, giữ gìn cẩn thận và trả lại kèm lời cảm ơn',
  ],
};

export const MediaStudioModal: React.FC<MediaStudioModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'image',
  activeSubject,
  grade,
  lessonTitle,
  onSaveImageToLibrary,
  onAttachImageToLesson,
  showToast,
}) => {
  const [mode, setMode] = useState<'image' | 'video'>(initialMode);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(activeSubject);
  const [selectedGrade, setSelectedGrade] = useState<number>(grade);

  // Image generation state
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgStyle, setImgStyle] = useState<'sgk_2d' | 'watercolor' | '3d_friendly' | 'line_art'>('sgk_2d');
  const [imgRatio, setImgRatio] = useState<'4:3' | '1:1' | '16:9' | '3:4'>('4:3');
  const [imgRefBase64, setImgRefBase64] = useState<string>('');
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string>('');
  const [generatedImgTitle, setGeneratedImgTitle] = useState<string>('');
  const [imgError, setImgError] = useState<string | null>(null);
  const [imgNeedsPaidKey, setImgNeedsPaidKey] = useState(false);

  // Video generation state
  const [videoPrompt, setVideoPrompt] = useState('');
  const [videoDuration, setVideoDuration] = useState<'5s' | '6s' | '8s' | '10s'>('6s');
  const [videoRatio, setVideoRatio] = useState<'16:9' | '9:16'>('16:9');
  const [videoRes, setVideoRes] = useState<'720p' | '1080p'>('720p');
  const [videoRefBase64, setVideoRefBase64] = useState<string>('');
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string>('');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoNeedsPaidKey, setVideoNeedsPaidKey] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setSelectedSubject(activeSubject);
      setSelectedGrade(grade);
      if (!imgPrompt) {
        setImgPrompt(IMAGE_PRESETS[activeSubject]?.[0] || `Tranh minh họa bài học ${lessonTitle}`);
      }
      if (!videoPrompt) {
        setVideoPrompt(VIDEO_PRESETS[activeSubject]?.[0] || `Video minh họa bài học ${lessonTitle}`);
      }
    }
  }, [isOpen, initialMode, activeSubject, grade]);

  useEffect(() => {
    return () => {
      if (generatedVideoUrl && generatedVideoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(generatedVideoUrl);
      }
    };
  }, [generatedVideoUrl]);

  if (!isOpen) return null;

  const subjectCfg = SUBJECTS_MAP[selectedSubject];

  const handleUploadRefFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'image' | 'video'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (target === 'image') setImgRefBase64(dataUrl);
      else setVideoRefBase64(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGenerateImage = async () => {
    if (!imgPrompt.trim()) {
      setImgError('Vui lòng nhập mô tả hình ảnh cần tạo.');
      return;
    }
    setIsGeneratingImg(true);
    setImgError(null);
    setImgNeedsPaidKey(false);
    try {
      const res = await fetch('/api/ai/generate-media-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imgPrompt.trim(),
          subject: selectedSubject,
          grade: selectedGrade,
          style: imgStyle,
          aspectRatio: imgRatio,
          referenceImageBase64: imgRefBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.imageUrl) {
        setImgNeedsPaidKey(Boolean(data.needsPaidKey || res.status === 402));
        setImgError(data.error || 'Không thể tạo ảnh học liệu AI lúc này.');
        return;
      }
      setGeneratedImgUrl(data.imageUrl);
      setGeneratedImgTitle(imgPrompt.trim().slice(0, 72));
      showToast(`Đã tạo ảnh học liệu AI môn ${subjectCfg.name} thành công!`);
    } catch (err: unknown) {
      setImgError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ tạo ảnh AI.');
    } finally {
      setIsGeneratingImg(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) {
      setVideoError('Vui lòng nhập kịch bản video minh họa cần tạo.');
      return;
    }
    setIsGeneratingVideo(true);
    setVideoError(null);
    setVideoNeedsPaidKey(false);
    try {
      const res = await fetch('/api/ai/generate-media-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt.trim(),
          subject: selectedSubject,
          grade: selectedGrade,
          aspectRatio: videoRatio,
          duration: videoDuration,
          resolution: videoRes,
          referenceImageBase64: videoRefBase64,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('application/json')) {
        const errData = await res.json().catch(() => ({}));
        setVideoNeedsPaidKey(Boolean(errData.needsPaidKey || res.status === 402));
        setVideoError(errData.error || 'Không thể tạo video học liệu AI lúc này.');
        return;
      }

      const blob = await res.blob();
      if (generatedVideoUrl && generatedVideoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(generatedVideoUrl);
      }
      const nextUrl = URL.createObjectURL(blob);
      setGeneratedVideoUrl(nextUrl);
      showToast(`Đã sản xuất xong Video minh họa môn ${subjectCfg.name}!`);
    } catch (err: unknown) {
      setVideoError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ tạo video AI.');
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const buildSgkImageItem = (): SgkImageItem => ({
    id: `ai_img_${selectedSubject}_${Date.now()}`,
    subject: selectedSubject,
    title: generatedImgTitle || `Tranh AI · ${subjectCfg.name} L${selectedGrade}`,
    grade: String(selectedGrade),
    category: 'dong_tac',
    page: 1,
    caption: imgPrompt.trim(),
    imgUrl: generatedImgUrl,
  });

  const handleDownloadGeneratedImage = () => {
    if (!generatedImgUrl) return;
    const a = document.createElement('a');
    a.href = generatedImgUrl;
    a.download = `SmartPlan2_${selectedSubject}_L${selectedGrade}_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Đã tải xuống hình ảnh học liệu (.png)!');
  };

  const handleDownloadGeneratedVideo = () => {
    if (!generatedVideoUrl) return;
    const a = document.createElement('a');
    a.href = generatedVideoUrl;
    a.download = `SmartPlan2_Video_${selectedSubject}_L${selectedGrade}_${Date.now()}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Đã tải xuống video minh họa bài học (.mp4)!');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 no-print">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[93vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-700 to-violet-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">
                Xưởng Sản Xuất Học Liệu AI · Tạo Ảnh & Video Minh Họa
              </h2>
              <p className="text-xs text-indigo-100">
                Thiết kế tranh minh họa chuẩn SGK và clip tình huống giảng dạy cho cả 5 bộ môn · Chèn thẳng vào giáo án
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher + Subject/Grade Context */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setMode('image')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mode === 'image'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              Tạo Ảnh Học Liệu AI
            </button>
            <button
              onClick={() => setMode('video')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mode === 'video'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Video className="w-4 h-4" />
              Tạo Video Minh Họa AI
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedSubject}
              onChange={(e) => {
                const next = e.target.value as SubjectId;
                setSelectedSubject(next);
                setImgPrompt(IMAGE_PRESETS[next][0]);
                setVideoPrompt(VIDEO_PRESETS[next][0]);
              }}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
            >
              {SUBJECTS_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  Môn {s.name}
                </option>
              ))}
            </select>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(Number(e.target.value))}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
            >
              {subjectCfg.grades.map((g) => (
                <option key={g} value={g}>
                  Khối {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Workspace */}
        <div className="p-5 overflow-y-auto flex-1">
          {mode === 'image' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Controls */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mô tả tranh minh họa bài học ({subjectCfg.name} · Lớp {selectedGrade})
                  </label>
                  <textarea
                    rows={4}
                    value={imgPrompt}
                    onChange={(e) => setImgPrompt(e.target.value)}
                    placeholder="Ví dụ: Hai học sinh tiểu học nhặt được quả bóng ở sân trường và mang nộp thầy giáo..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                {/* Presets */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Gợi ý nhanh cho môn {subjectCfg.name}
                  </p>
                  <div className="space-y-1.5">
                    {IMAGE_PRESETS[selectedSubject].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setImgPrompt(preset)}
                        className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs text-slate-700 transition cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style & Ratio */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phong cách tranh</label>
                    <select
                      value={imgStyle}
                      onChange={(e) => setImgStyle(e.target.value as typeof imgStyle)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value="sgk_2d">Tranh SGK chuẩn GDPT 2018</option>
                      <option value="watercolor">Màu nước thiếu nhi</option>
                      <option value="3d_friendly">Hoạt hình 3D thân thiện</option>
                      <option value="line_art">Tranh nét đen trắng (Phiếu tô màu)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tỉ lệ khung hình</label>
                    <select
                      value={imgRatio}
                      onChange={(e) => setImgRatio(e.target.value as typeof imgRatio)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value="4:3">4:3 (Chuẩn tranh SGK)</option>
                      <option value="1:1">1:1 (Vuông - Chèn bảng)</option>
                      <option value="16:9">16:9 (Chiếu màn hình tivi)</option>
                      <option value="3:4">3:4 (Khổ dọc phiếu học tập)</option>
                    </select>
                  </div>
                </div>

                {/* Optional Reference Image */}
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800 block">Ảnh mẫu tham chiếu (Tùy chọn)</span>
                    Tải ảnh SGK gốc để AI vẽ lại rõ nét hoặc chỉnh sửa theo yêu cầu
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {imgRefBase64 && (
                      <button
                        type="button"
                        onClick={() => setImgRefBase64('')}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Bỏ ảnh mẫu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <label className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {imgRefBase64 ? 'Đổi ảnh' : 'Chọn ảnh'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadRefFile(e, 'image')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingImg}
                  onClick={handleGenerateImage}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  {isGeneratingImg ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang vẽ tranh học liệu AI...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" /> Tạo Hình Ảnh Học Liệu AI
                    </>
                  )}
                </button>
              </div>

              {/* Right Preview */}
              <div className="lg:col-span-6 flex flex-col gap-3">
                <div className="flex-1 min-h-[300px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-4 overflow-hidden">
                  {isGeneratingImg ? (
                    <div className="text-center space-y-2">
                      <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
                      <p className="text-sm font-bold text-slate-800">AI đang sáng tạo tranh minh họa SGK...</p>
                      <p className="text-xs text-slate-500">Quá trình mất khoảng 5–12 giây</p>
                    </div>
                  ) : generatedImgUrl ? (
                    <img
                      src={generatedImgUrl}
                      alt={generatedImgTitle}
                      className="max-h-[360px] w-auto object-contain rounded-xl shadow-md"
                    />
                  ) : (
                    <div className="text-center max-w-xs space-y-2">
                      <ImageIcon className="w-12 h-12 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-600">Chưa có tranh nào được tạo</p>
                      <p className="text-xs text-slate-400">
                        Nhập mô tả hoặc chọn gợi ý bên trái rồi bấm “Tạo Hình Ảnh Học Liệu AI”
                      </p>
                    </div>
                  )}
                </div>

                {imgError && (
                  <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                    imgNeedsPaidKey
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{imgNeedsPaidKey ? 'Cần kích hoạt API Key trả phí để xuất ảnh AI' : 'Thông báo tạo ảnh'}</p>
                      <p className="mt-0.5 leading-relaxed">{imgError}</p>
                    </div>
                  </div>
                )}

                {generatedImgUrl && (
                  <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200">
                    <input
                      type="text"
                      value={generatedImgTitle}
                      onChange={(e) => setGeneratedImgTitle(e.target.value)}
                      placeholder="Đặt tên cho hình ảnh học liệu..."
                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const item = buildSgkImageItem();
                          onSaveImageToLibrary(item);
                        }}
                        className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Lưu Vào Thư Viện Ảnh
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const item = buildSgkImageItem();
                          onSaveImageToLibrary(item);
                          onAttachImageToLesson(item);
                          onClose();
                        }}
                        className="flex-1 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Chèn Vào Giáo Án
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadGeneratedImage}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Tải PNG
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* VIDEO GENERATION TAB */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Kịch bản Video minh họa tình huống bài học ({subjectCfg.name} · Lớp {selectedGrade})
                  </label>
                  <textarea
                    rows={4}
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder="Mô tả chuyển động, nhân vật học sinh và bối cảnh lớp học/thiên nhiên..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:border-rose-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Kịch bản mẫu theo Thông tư 37 & GDPT 2018 ({subjectCfg.name})
                  </p>
                  <div className="space-y-1.5">
                    {VIDEO_PRESETS[selectedSubject].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setVideoPrompt(preset)}
                        className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-xs text-slate-700 transition cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Thời lượng</label>
                    <select
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(e.target.value as typeof videoDuration)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value="5s">5 giây</option>
                      <option value="6s">6 giây</option>
                      <option value="8s">8 giây</option>
                      <option value="10s">10 giây</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Khung hình</label>
                    <select
                      value={videoRatio}
                      onChange={(e) => setVideoRatio(e.target.value as typeof videoRatio)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value="16:9">16:9 (Chiếu tivi)</option>
                      <option value="9:16">9:16 (Dọc điện thoại)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Độ phân giải</label>
                    <select
                      value={videoRes}
                      onChange={(e) => setVideoRes(e.target.value as typeof videoRes)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value="720p">HD 720p</option>
                      <option value="1080p">Full HD 1080p</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800 block">Ảnh khung đầu tiên (Tùy chọn)</span>
                    Biến tranh SGK tĩnh thành video chuyển động sinh động
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {videoRefBase64 && (
                      <button
                        type="button"
                        onClick={() => setVideoRefBase64('')}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Bỏ ảnh khung đầu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <label className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {videoRefBase64 ? 'Đổi ảnh' : 'Chọn ảnh'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadRefFile(e, 'video')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingVideo}
                  onClick={handleGenerateVideo}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  {isGeneratingVideo ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang kết xuất Video học liệu AI...
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4" /> Sản Xuất Video Minh Họa AI
                    </>
                  )}
                </button>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-3">
                <div className="flex-1 min-h-[300px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-950/5 flex flex-col items-center justify-center p-4 overflow-hidden">
                  {isGeneratingVideo ? (
                    <div className="text-center space-y-2">
                      <Loader2 className="w-10 h-10 text-rose-600 animate-spin mx-auto" />
                      <p className="text-sm font-bold text-slate-800">Đang tạo video minh họa bài học...</p>
                      <p className="text-xs text-slate-500">Quá trình tạo video AI thường mất từ 30 đến 90 giây</p>
                    </div>
                  ) : generatedVideoUrl ? (
                    <video
                      src={generatedVideoUrl}
                      controls
                      className="w-full max-h-[360px] rounded-xl bg-black shadow-md"
                    />
                  ) : (
                    <div className="text-center max-w-xs space-y-2">
                      <Video className="w-12 h-12 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-600">Chưa có video nào được tạo</p>
                      <p className="text-xs text-slate-400">
                        Nhập kịch bản tình huống bài học bên trái rồi bấm “Sản Xuất Video Minh Họa AI”
                      </p>
                    </div>
                  )}
                </div>

                {videoError && (
                  <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                    videoNeedsPaidKey
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {videoNeedsPaidKey ? 'Sẵn sàng kết nối API Key trả phí' : 'Thông báo tạo video'}
                      </p>
                      <p className="mt-0.5 leading-relaxed">{videoError}</p>
                    </div>
                  </div>
                )}

                {generatedVideoUrl && (
                  <div className="flex flex-wrap gap-2 bg-white p-3 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={handleDownloadGeneratedVideo}
                      className="flex-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Tải Video MP4 Về Máy
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
