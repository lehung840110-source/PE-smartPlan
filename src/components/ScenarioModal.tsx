import React, { useState, useEffect } from 'react';
import { ScenarioItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import { X, Save, Sparkles } from 'lucide-react';

interface ScenarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  scenarioToEdit: ScenarioItem | null;
  onSave: (scenario: ScenarioItem) => void;
  activeSubject?: SubjectId;
}

export const ScenarioModal: React.FC<ScenarioModalProps> = ({
  isOpen,
  onClose,
  scenarioToEdit,
  onSave,
  activeSubject = 'am_nhac',
}) => {
  const subjectCfg = SUBJECTS_MAP[activeSubject];
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ScenarioItem['category']>('Động tác mới');
  const [grade, setGrade] = useState('Chung');
  const [lvd, setLvd] = useState('10 - 12 phút');
  const [gv, setGv] = useState('');
  const [hs, setHs] = useState('');

  useEffect(() => {
    if (scenarioToEdit) {
      setTitle(scenarioToEdit.title);
      setCategory(scenarioToEdit.category);
      setGrade(scenarioToEdit.grade);
      setLvd(scenarioToEdit.lvd);
      setGv(scenarioToEdit.gv);
      setHs(scenarioToEdit.hs);
    } else {
      setTitle('');
      setCategory('Động tác mới');
      setGrade('Chung');
      setLvd('10 - 12 phút');
      setGv('');
      setHs('');
    }
  }, [scenarioToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const item: ScenarioItem = {
      id: scenarioToEdit ? scenarioToEdit.id : `sc_${activeSubject}_${Date.now()}`,
      subject: scenarioToEdit?.subject || activeSubject,
      title,
      category,
      grade,
      lvd,
      gv,
      hs
    };
    onSave(item);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
            <Sparkles className={`w-5 h-5 ${subjectCfg.accentText}`} />
            {scenarioToEdit ? `Chỉnh Sửa Kịch Bản (${subjectCfg.name})` : `Thêm Kịch Bản Mới · ${subjectCfg.name}`}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên Kịch Bản Sư Phạm</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`VD: Kịch bản tổ chức hoạt động khám phá môn ${subjectCfg.name}...`}
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Giai Đoạn Tiết Học</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ScenarioItem['category'])}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="Mở đầu">1. Khởi động / Mở đầu</option>
                <option value="Động tác mới">2. Khám phá / Kiến thức mới</option>
                <option value="Luyện tập">3. Luyện tập / Thực hành</option>
                <option value="Trò chơi">Trò chơi học tập</option>
                <option value="Vận dụng">4. Vận dụng / Trải nghiệm</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Khối Lớp</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="Chung">Dùng chung các khối</option>
                {subjectCfg.grades.map((g) => (
                  <option key={g} value={String(g)}>
                    Khối {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{subjectCfg.col2Label}</label>
              <input
                type="text"
                value={lvd}
                onChange={(e) => setLvd(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{subjectCfg.col3Label}</label>
            <textarea
              rows={4}
              value={gv}
              onChange={(e) => setGv(e.target.value)}
              placeholder="- GV tổ chức quan sát tranh SGK, gợi mở câu hỏi..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{subjectCfg.col4Label}</label>
            <textarea
              rows={4}
              value={hs}
              onChange={(e) => setHs(e.target.value)}
              placeholder="- HS thảo luận cặp đôi, trình bày sản phẩm..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`px-4 py-2 ${subjectCfg.accentBg} ${subjectCfg.accentBgHover} text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm`}
            >
              <Save className="w-4 h-4" /> Lưu Kịch Bản
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
