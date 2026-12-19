import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  LessonTableConfig,
  ScenarioItem,
  SchoolSettings,
  SgkImageItem,
  SubjectId,
} from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import {
  Cloud,
  HardDrive,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  CalendarCheck,
  Loader2,
  FileJson,
  ExternalLink,
} from 'lucide-react';
import {
  DriveBackupFile,
  listDriveBackups,
  uploadDriveBackup,
  downloadDriveBackup,
  deleteDriveBackup,
} from '../utils/driveSync';
import {
  getCachedDriveAccessToken,
  requestDriveAccessToken,
  loadSavedPlansFromCloud,
  logUserActivity,
} from '../lib/firebase';

export interface SmartPlanBackupPayload {
  app: string;
  version: string;
  exportedAt: string;
  currentWeek: number;
  activeSubject: SubjectId;
  schoolSettings: SchoolSettings;
  tableConfig: LessonTableConfig;
  allMasterPlans: Record<string, MasterPlanItem>;
  scenarios: ScenarioItem[];
  images?: SgkImageItem[];
}

interface BackupDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSignInGoogle: () => Promise<void>;
  currentWeek: number;
  activeSubject: SubjectId;
  schoolSettings: SchoolSettings;
  tableConfig: LessonTableConfig;
  allMasterPlans: Record<string, MasterPlanItem>;
  images: SgkImageItem[];
  scenarios: ScenarioItem[];
  onSaveCurrentWeekToCloud: () => Promise<void>;
  onRestorePayload: (payload: Partial<SmartPlanBackupPayload>) => void;
  onLoadCloudPlan: (plan: MasterPlanItem) => void;
  onDriveSyncedMeta?: (fileName: string) => void;
  showToast: (msg: string) => void;
}

export const BackupDriveModal: React.FC<BackupDriveModalProps> = ({
  isOpen,
  onClose,
  user,
  onSignInGoogle,
  currentWeek,
  activeSubject,
  schoolSettings,
  tableConfig,
  allMasterPlans,
  images,
  scenarios,
  onSaveCurrentWeekToCloud,
  onRestorePayload,
  onLoadCloudPlan,
  onDriveSyncedMeta,
  showToast,
}) => {
  const [driveFiles, setDriveFiles] = useState<DriveBackupFile[]>([]);
  const [cloudPlans, setCloudPlans] = useState<Array<MasterPlanItem & { cloudId: string }>>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [isSavingWeek, setIsSavingWeek] = useState(false);
  const [includeImagesInDrive, setIncludeImagesInDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [hasDriveToken, setHasDriveToken] = useState<boolean>(Boolean(getCachedDriveAccessToken()));

  // Confirmation dialog state (mandatory before overwrite/restore/delete on Drive)
  const [pendingAction, setPendingAction] = useState<{
    type: 'restore' | 'delete' | 'overwrite';
    file: DriveBackupFile;
  } | null>(null);

  const refreshCloudPlans = async () => {
    if (!user) return;
    try {
      const plans = await loadSavedPlansFromCloud(user);
      setCloudPlans(plans);
    } catch {
      // ignore
    }
  };

  const refreshDriveFiles = async (tokenOverride?: string) => {
    const token = tokenOverride || getCachedDriveAccessToken();
    if (!token) {
      setHasDriveToken(false);
      return;
    }
    setHasDriveToken(true);
    setIsLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await listDriveBackups(token);
      setDriveFiles(files);
    } catch (err: unknown) {
      setDriveError(err instanceof Error ? err.message : 'Không thể đọc danh sách sao lưu từ Google Drive.');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const token = getCachedDriveAccessToken();
      setHasDriveToken(Boolean(token));
      if (token) void refreshDriveFiles(token);
      if (user) void refreshCloudPlans();
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const buildPayload = (includeImages: boolean): SmartPlanBackupPayload => ({
    app: 'Smart Plan 2.0',
    version: '2.0',
    exportedAt: new Date().toISOString(),
    currentWeek,
    activeSubject,
    schoolSettings,
    tableConfig,
    allMasterPlans,
    scenarios,
    ...(includeImages ? { images } : {}),
  });

  const handleDownloadLocalJson = () => {
    const payload = buildPayload(true);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartPlan2_Tuan${currentWeek}_${activeSubject}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống bản sao lưu Tuần ${currentWeek} (.json) về máy tính!`);
  };

  const handleUploadLocalJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SmartPlanBackupPayload>;
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      onRestorePayload(parsed);
      showToast(`Đã phục hồi dữ liệu thành công từ file "${file.name}"!`);
    } catch {
      showToast('File sao lưu không đúng định dạng Smart Plan 2.0 (.json).');
    } finally {
      e.target.value = '';
    }
  };

  const handleConnectDrive = async () => {
    setDriveError(null);
    try {
      const token = await requestDriveAccessToken();
      setHasDriveToken(true);
      await refreshDriveFiles(token);
      showToast('Đã kết nối Google Drive thành công!');
    } catch (err: unknown) {
      setDriveError(err instanceof Error ? err.message : 'Không thể kết nối Google Drive.');
    }
  };

  const handleUploadToDrive = async (existingFileId?: string, customName?: string) => {
    setIsUploadingDrive(true);
    setDriveError(null);
    try {
      const token = getCachedDriveAccessToken() || (await requestDriveAccessToken());
      setHasDriveToken(true);
      const stamp = new Date().toISOString().slice(0, 10);
      const fileName = customName || `SmartPlan2_Tuan${currentWeek}_${activeSubject}_${stamp}.json`;
      const payload = buildPayload(includeImagesInDrive);
      const uploaded = await uploadDriveBackup(token, fileName, payload, existingFileId);
      if (user) {
        await logUserActivity(user, 'drive_sync', { subject: activeSubject, week: currentWeek });
      }
      onDriveSyncedMeta?.(uploaded.name);
      await refreshDriveFiles(token);
      showToast(
        existingFileId
          ? `Đã cập nhật bản sao lưu "${uploaded.name}" trên Google Drive!`
          : `Đã đồng bộ Tuần ${currentWeek} lên Google Drive ("${uploaded.name}")!`
      );
    } catch (err: unknown) {
      setDriveError(err instanceof Error ? err.message : 'Đồng bộ Google Drive thất bại.');
    } finally {
      setIsUploadingDrive(false);
    }
  };

  const handleExecuteConfirmedAction = async () => {
    if (!pendingAction) return;
    const { type, file } = pendingAction;
    setPendingAction(null);
    setDriveError(null);

    try {
      const token = getCachedDriveAccessToken() || (await requestDriveAccessToken());
      if (type === 'restore') {
        setIsLoadingDrive(true);
        const data = await downloadDriveBackup<Partial<SmartPlanBackupPayload>>(token, file.id);
        onRestorePayload(data);
        showToast(`Đã phục hồi dữ liệu từ Google Drive ("${file.name}")!`);
      } else if (type === 'delete') {
        setIsLoadingDrive(true);
        await deleteDriveBackup(token, file.id);
        await refreshDriveFiles(token);
        showToast(`Đã xóa bản sao lưu "${file.name}" khỏi Google Drive.`);
      } else if (type === 'overwrite') {
        await handleUploadToDrive(file.id, file.name);
      }
    } catch (err: unknown) {
      setDriveError(err instanceof Error ? err.message : 'Thao tác trên Google Drive không thành công.');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleQuickSaveWeek = async () => {
    setIsSavingWeek(true);
    try {
      if (!user) {
        await onSignInGoogle();
      }
      await onSaveCurrentWeekToCloud();
      await refreshCloudPlans();
    } finally {
      setIsSavingWeek(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 no-print">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-emerald-800 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl">
              <Cloud className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">
                Sao Lưu, Phục Hồi & Đồng Bộ Google Drive · Lưu Tuần Hiện Hành
              </h2>
              <p className="text-xs text-emerald-100">
                Tuần hiện hành: Tuần {currentWeek} · Môn {SUBJECTS_MAP[activeSubject].name} · Đồng bộ an toàn giữa máy tính và đám mây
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

        {/* Confirmation Dialog Overlay */}
        {pendingAction && (
          <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-extrabold">
                  {pendingAction.type === 'delete'
                    ? `Xác nhận xóa file "${pendingAction.file.name}" trên Google Drive?`
                    : pendingAction.type === 'overwrite'
                    ? `Xác nhận ghi đè Tuần ${currentWeek} hiện tại vào file "${pendingAction.file.name}" trên Google Drive?`
                    : `Xác nhận phục hồi dữ liệu từ file "${pendingAction.file.name}"? (Sẽ cập nhật dữ liệu hiện tại)`}
                </p>
                <p className="text-amber-800 mt-0.5">Thao tác sẽ được thực hiện ngay sau khi bạn bấm Xác nhận.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPendingAction(null)}
                className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-lg text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleExecuteConfirmedAction}
                className={`px-3.5 py-1.5 text-white rounded-lg text-xs font-bold cursor-pointer ${
                  pendingAction.type === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                Xác nhận thực hiện
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-slate-50">
          {/* Row 1: Save Current Week + Local JSON Backup/Restore */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Lưu Tuần Hiện Hành (Cloud)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Lưu nhanh giáo án <strong>Tuần {currentWeek}</strong>, cấu hình 5 môn, tùy chọn ẩn/hiện menu và mẫu bảng cột lên tài khoản đám mây để mở lại trên điện thoại hoặc máy tính khác.
              </p>
              <button
                type="button"
                disabled={isSavingWeek}
                onClick={handleQuickSaveWeek}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSavingWeek ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Lưu Tuần {currentWeek} Lên Cloud Ngay
              </button>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Sao Lưu & Phục Hồi Ngoại Tuyến (.json)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Xuất toàn bộ giáo án, thư viện ảnh SGK, kịch bản và cài đặt 5 môn thành tệp tin dự phòng trên máy tính cá nhân.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadLocalJson}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Tải Sao Lưu (.json)
                </button>
                <label className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Phục Hồi File
                  <input type="file" accept=".json" onChange={handleUploadLocalJson} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          {/* Row 2: Real Google Drive Sync */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-emerald-600" />
                  Đồng Bộ Google Drive (Lưu Trữ Tuần & Sao Lưu Tự Chọn)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ứng dụng chỉ truy cập các tệp sao lưu SmartPlan2_*.json do chính bạn tạo bằng phần mềm này.
                </p>
              </div>

              {hasDriveToken ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refreshDriveFiles()}
                    disabled={isLoadingDrive}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} /> Làm mới
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUploadToDrive()}
                    disabled={isUploadingDrive}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isUploadingDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    Lưu Tuần {currentWeek} Lên Drive
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectDrive}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer"
                >
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center">G</span>
                  Kết nối Google Drive
                </button>
              )}
            </div>

            {hasDriveToken && (
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeImagesInDrive}
                  onChange={(e) => setIncludeImagesInDrive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Bao gồm cả kho ảnh SGK (dung lượng lớn hơn; mặc định đồng bộ nhanh giáo án, kịch bản & cài đặt 5 môn)
              </label>
            )}

            {driveError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{driveError}</span>
              </div>
            )}

            {!hasDriveToken ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
                <Cloud className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Chưa kết nối phiên Google Drive</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Bấm nút “Kết nối Google Drive” phía trên để đăng nhập Google và cấp quyền lưu/đọc các file sao lưu Smart Plan 2.0 trên Drive của bạn.
                </p>
              </div>
            ) : isLoadingDrive ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> Đang tải danh sách bản sao lưu từ Google Drive...
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-500">
                Chưa có bản sao lưu nào trên Google Drive. Bấm “Lưu Tuần {currentWeek} Lên Drive” để tạo bản sao lưu đầu tiên.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {driveFiles.map((file) => (
                  <div
                    key={file.id}
                    className="px-3.5 py-2.5 bg-white hover:bg-slate-50 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileJson className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Cập nhật: {new Date(file.modifiedTime).toLocaleString('vi-VN')}
                          {file.size ? ` · ${(Number(file.size) / 1024).toFixed(1)} KB` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'restore', file })}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Phục hồi
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'overwrite', file })}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Ghi đè tuần {currentWeek}
                      </button>
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                          title="Mở trên Google Drive"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'delete', file })}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        title="Xóa bản sao lưu trên Drive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Row 3: Cloud-Saved Weeks Library (Firestore - scoped to active subject & current week) */}
          {user &&
            cloudPlans.filter(
              (p) => p.subject === activeSubject && Number(p.week) === Number(currentWeek)
            ).length > 0 && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Giáo Án Đã Lưu Trên Cloud · {SUBJECTS_MAP[activeSubject].name} · Tuần {currentWeek} (
                  {
                    cloudPlans.filter(
                      (p) => p.subject === activeSubject && Number(p.week) === Number(currentWeek)
                    ).length
                  }
                  )
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {cloudPlans
                    .filter((p) => p.subject === activeSubject && Number(p.week) === Number(currentWeek))
                    .map((p) => (
                      <div
                        key={p.cloudId}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {SUBJECTS_MAP[p.subject]?.shortName || p.subject} · Khối {p.grade} · Tuần {p.week}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{p.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onLoadCloudPlan(p);
                            onClose();
                          }}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Mở khối {p.grade}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
