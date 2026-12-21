import React, { useState, useEffect } from 'react';
import { PrimaryGrade, SgkImageItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_LIST, SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  X,
  FolderOpen,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  FileText,
  Video,
  Link2,
  BookOpen,
  Images,
  Search
} from 'lucide-react';

export interface LearningResourceItem {
  id: string;
  subject: SubjectId;
  grade: PrimaryGrade | 'Chung';
  type: 'sgk' | 'video' | 'phieu_bai_tap' | 'cong_cu_so';
  title: string;
  description: string;
  url?: string;
  createdAt: string;
}

const DEFAULT_LEARNING_RESOURCES: LearningResourceItem[] = [
  {
    id: 'res_dd_4_1',
    subject: 'dao_duc',
    grade: 4,
    type: 'phieu_bai_tap',
    title: 'Phiếu học tập & Thẻ Mặt cười / Mặt mếu - Bài 4: Tôn trọng tài sản của người khác',
    description: 'Bộ phiếu xử lí 4 tình huống bài tập 1, 2, 3, 4 và tích hợp Quyền con người (QCN) chuẩn CV 2345.',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_dd_5_1',
    subject: 'dao_duc',
    grade: 5,
    type: 'cong_cu_so',
    title: 'Dự án AI 5.D1.1: Teachable Machine / Scratch AI - Dạy máy bảo vệ môi trường',
    description: 'Học liệu minh họa phân loại rác thải nhựa, lá cây, chai nhựa tích hợp Bài 5: Bảo vệ môi trường sống (Tiết 1).',
    url: 'https://teachablemachine.withgoogle.com/',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_dd_5_2',
    subject: 'dao_duc',
    grade: 5,
    type: 'video',
    title: 'Video minh họa tình huống bảo vệ môi trường theo TT 37/2021/TT-BGDĐT',
    description: '02 tình huống xả rác xuống sông hồ và đốt rác thải nhựa gây ô nhiễm không khí.',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_an_1',
    subject: 'am_nhac',
    grade: 'Chung',
    type: 'sgk',
    title: 'Bộ nhạc đệm (Beat) & Bản nhạc SGK Âm nhạc Kết nối tri thức (Khối 1 - 5)',
    description: 'Nhạc đệm các bài hát chủ đề: Tiếng trống trường em, Em yêu trường em, Bụi phấn, Reo vang bình minh.',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_mt_1',
    subject: 'my_thuat',
    grade: 'Chung',
    type: 'sgk',
    title: 'Bộ tranh mẫu màu cơ bản, bố cục & họa tiết dân tộc SGK Mĩ thuật',
    description: 'Tranh minh họa Chấm - Nét - Màu sắc, Phong cảnh làng quê, Trang trí áo dài và Tranh tĩnh vật.',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_ls_4',
    subject: 'lich_su',
    grade: 4,
    type: 'sgk',
    title: 'Lược đồ Đền Hùng, Phú Thọ & Bản đồ hành chính Việt Nam (Khối 4 - 5)',
    description: 'Hệ thống lược đồ phục vụ dạy học trạm khám phá Lịch sử và Địa lí Tiểu học.',
    createdAt: '2026-12-18',
  },
  {
    id: 'res_tnxh_1',
    subject: 'tnxh',
    grade: 'Chung',
    type: 'phieu_bai_tap',
    title: 'Phiếu quan sát thiên nhiên, gia đình & kĩ năng an toàn (Khối 1 - 3)',
    description: 'Bộ phiếu thực hành nhóm 4 quan sát thực vật, môi trường sống và xử lí tình huống an toàn.',
    createdAt: '2026-12-18',
  },
];

const RESOURCE_TYPE_LABELS: Record<LearningResourceItem['type'], string> = {
  sgk: 'Học liệu SGK',
  video: 'Video / Clip',
  phieu_bai_tap: 'Phiếu bài tập',
  cong_cu_so: 'Công cụ số / AI',
};

interface LearningResourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSubject: SubjectId;
  images: SgkImageItem[];
  onGoToImageLibrary: () => void;
  onGoToScan: () => void;
  onOpenMediaStudio?: (mode: 'image' | 'video') => void;
  showToast: (msg: string) => void;
}

export const LearningResourcesModal: React.FC<LearningResourcesModalProps> = ({
  isOpen,
  onClose,
  activeSubject,
  images,
  onGoToImageLibrary,
  onGoToScan,
  onOpenMediaStudio,
  showToast,
}) => {
  const [filterSubject, setFilterSubject] = useState<SubjectId | 'all'>(activeSubject);
  const [searchQuery, setSearchQuery] = useState('');
  const [resources, setResources] = useState<LearningResourceItem[]>(() => {
    try {
      const saved = localStorage.getItem('smartplan_learning_resources');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_LEARNING_RESOURCES;
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<LearningResourceItem['type']>('sgk');
  const [newGrade, setNewGrade] = useState<PrimaryGrade | 'Chung'>('Chung');

  useEffect(() => {
    setFilterSubject(activeSubject);
  }, [activeSubject, isOpen]);

  const persistResources = (next: LearningResourceItem[]) => {
    setResources(next);
    try {
      localStorage.setItem('smartplan_learning_resources', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const activeSubjectImages = images.filter((img) => img.subject === activeSubject);

  const filteredResources = resources.filter((item) => {
    const matchSubj = filterSubject === 'all' || item.subject === filterSubject;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchSubj && matchQuery;
  });

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const targetSubj: SubjectId = filterSubject === 'all' ? activeSubject : filterSubject;
    const item: LearningResourceItem = {
      id: `res_${Date.now()}`,
      subject: targetSubj,
      grade: newGrade,
      type: newType,
      title: newTitle.trim(),
      description: newDesc.trim() || `Học liệu giảng dạy môn ${SUBJECTS_MAP[targetSubj].name}.`,
      url: newUrl.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    persistResources([item, ...resources]);
    setNewTitle('');
    setNewDesc('');
    setNewUrl('');
    setShowAddForm(false);
    showToast(`Đã thêm học liệu "${item.title}" vào Kho Học Liệu!`);
  };

  const handleDeleteResource = (id: string) => {
    persistResources(resources.filter((r) => r.id !== id));
    showToast('Đã xóa học liệu khỏi kho!');
  };

  const handleCopyResource = (item: LearningResourceItem) => {
    const text = `${item.title}${item.url ? ` (${item.url})` : ''} - ${item.description}`;
    navigator.clipboard?.writeText(text).then(() => {
      showToast('Đã chép thông tin học liệu vào bộ nhớ tạm để dán vào giáo án!');
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${subjectCfg.accentBg} text-white`}>
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Kho Học Liệu Số 5 Bộ Môn · Smart Plan 2.0
              </h3>
              <p className="text-xs text-slate-500">
                Quản lý tranh SGK, video minh họa, phiếu bài tập và liên kết học liệu số cho tất cả 5 môn
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Quick Links to SGK Images, Scan & optional AI Media Studio */}
          <div className={`grid grid-cols-1 ${onOpenMediaStudio ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-3">
                <Images className={`w-6 h-6 ${subjectCfg.accentText} shrink-0`} />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Thư Viện Ảnh SGK ({activeSubjectImages.length})
                  </p>
                  <p className="text-xs text-slate-500">Làm sạch & chèn trực tiếp vào cột GV</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onGoToImageLibrary();
                }}
                className={`w-full px-3.5 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer`}
              >
                Mở Thư Viện Ảnh
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
              <div className="flex items-center gap-3">
                <BookOpen className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Quét & Bóc Tách SGK PDF</p>
                  <p className="text-xs text-slate-500">Cắt hình từ trang SGK bổ sung kho</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onGoToScan();
                }}
                className="w-full px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Mở Bóc Tách SGK
              </button>
            </div>

            {onOpenMediaStudio && (
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/70 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Video className="w-6 h-6 text-indigo-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-indigo-950">Sản Xuất Ảnh & Video AI</p>
                    <p className="text-xs text-indigo-700">Tạo tranh minh họa & clip bài học</p>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMediaStudio('image');
                    }}
                    className="flex-1 px-2.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Tạo Ảnh AI
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onOpenMediaStudio('video');
                    }}
                    className="flex-1 px-2.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Tạo Video AI
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Filter & Add Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setFilterSubject('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filterSubject === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tất cả 5 môn ({resources.length})
              </button>
              {SUBJECTS_LIST.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setFilterSubject(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    filterSubject === s.id
                      ? `${s.accentBg} text-white`
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {s.shortName}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm học liệu..."
                  className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl text-xs bg-white w-48"
                />
              </div>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm Học Liệu
              </button>
            </div>
          </div>

          {/* Add New Resource Form */}
          {showAddForm && (
            <form onSubmit={handleAddResource} className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3">
              <p className="text-xs font-bold text-blue-900">Thêm học liệu mới cho môn {SUBJECTS_MAP[filterSubject === 'all' ? activeSubject : filterSubject].name}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Tên học liệu / Video / Phiếu bài tập..."
                  className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                />
                <div className="flex gap-2">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as LearningResourceItem['type'])}
                    className="flex-1 px-2.5 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                  >
                    <option value="sgk">Học liệu SGK</option>
                    <option value="video">Video / Clip</option>
                    <option value="phieu_bai_tap">Phiếu bài tập</option>
                    <option value="cong_cu_so">Công cụ số / AI</option>
                  </select>
                  <select
                    value={newGrade}
                    onChange={(e) =>
                      setNewGrade(e.target.value === 'Chung' ? 'Chung' : (Number(e.target.value) as PrimaryGrade))
                    }
                    className="w-24 px-2 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                  >
                    <option value="Chung">Chung</option>
                    <option value="1">Khối 1</option>
                    <option value="2">Khối 2</option>
                    <option value="3">Khối 3</option>
                    <option value="4">Khối 4</option>
                    <option value="5">Khối 5</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Mô tả ngắn nội dung / cách dùng trong bài dạy..."
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                />
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Đường dẫn liên kết (nếu có: https://...)"
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Lưu Vào Kho Học Liệu
                </button>
              </div>
            </form>
          )}

          {/* Resource List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredResources.map((item) => {
              const itemSubj = SUBJECTS_MAP[item.subject];
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${itemSubj.accentSoftBg} ${itemSubj.accentText} border ${itemSubj.accentBorder}`}
                      >
                        {itemSubj.shortName} · {item.grade === 'Chung' ? 'Dùng chung' : `Khối ${item.grade}`}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                        {item.type === 'video' ? (
                          <Video className="w-3.5 h-3.5 text-rose-500" />
                        ) : item.type === 'cong_cu_so' ? (
                          <Link2 className="w-3.5 h-3.5 text-indigo-500" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-blue-500" />
                        )}
                        {RESOURCE_TYPE_LABELS[item.type]}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopyResource(item)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Chép vào ĐDDH
                      </button>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Mở liên kết
                        </a>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteResource(item.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                      title="Xóa học liệu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Đóng Kho Học Liệu
          </button>
        </div>
      </div>
    </div>
  );
};
