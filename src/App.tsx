import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { User } from 'firebase/auth';
import { Header } from './components/Header';
import { SidebarMenu } from './components/SidebarMenu';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TabScan } from './components/TabScan';
import { TabImageLibrary } from './components/TabImageLibrary';
import { TabExtractSample } from './components/TabExtractSample';
import { TabScenarioLibrary } from './components/TabScenarioLibrary';
import { TabGenerator } from './components/TabGenerator';
import { TabExportPrint } from './components/TabExportPrint';
import { TabPresentationStudio } from './components/TabPresentationStudio';
import { TabAssessmentSuite } from './components/TabAssessmentSuite';
import { TabAboutGuideFeedback, PortalSectionId } from './components/TabAboutGuideFeedback';
import { StudentPickerModal } from './components/StudentPickerModal';
import { SettingsModal } from './components/SettingsModal';
import { SelectCellModal } from './components/SelectCellModal';
import { ScenarioModal } from './components/ScenarioModal';
import { VisionAnalysisModal, VisionAnalysisResult } from './components/VisionAnalysisModal';
import { ImportLessonModal } from './components/ImportLessonModal';
import { SmartCleanModal } from './components/SmartCleanModal';
import { LearningResourcesModal } from './components/LearningResourcesModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { MediaCommsModal } from './components/MediaCommsModal';
import { MediaStudioModal } from './components/MediaStudioModal';
import { BackupDriveModal, SmartPlanBackupPayload } from './components/BackupDriveModal';
import { ParsedLessonFileResult } from './utils/documentParser';
import { defaultSchoolSettings } from './data/defaultData';
import { MasterPlanItem, normalizeMasterPlan } from './data/masterTemplateTuan8';
import {
  MULTI_SUBJECT_DEFAULT_IMAGES,
  MULTI_SUBJECT_DEFAULT_SCENARIOS,
  SUBJECTS_MAP,
  buildSubjectMasterPlan,
} from './data/multiSubjectData';
import {
  SgkImageItem,
  ScenarioItem,
  SchoolSettings,
  LessonRow,
  SubjectId,
  PrimaryGrade,
  LessonTableConfig,
  DEFAULT_LESSON_TABLE_CONFIG,
} from './types/gdtc';
import {
  getAllImagesDB,
  saveImagesDB,
  getAllScenariosDB,
  saveScenariosDB,
  getAppStateDB,
  setAppStateDB,
  clearImagesDB,
} from './utils/db';
import {
  ActivityLogRecord,
  AuthErrorDiagnostic,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_UI_VISIBILITY,
  FeatureFlagsConfig,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_DOMAIN,
  OFFICIAL_SITE_URL,
  SeasonTheme,
  UiVisibilityConfig,
  UserProfileRecord,
  consumeGoogleRedirectResult,
  fetchAdminDashboardData,
  isUserAdmin,
  loadCurrentUserProfile,
  loadFeatureFlags,
  loadWorkspaceFromCloud,
  parseFirebaseAuthError,
  recordUserUsageMetric,
  saveCurrentWeekPlanToCloud,
  saveFeatureFlags,
  saveWorkspaceToCloud,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutGoogle,
  subscribeAuth,
  syncUserProfileOnLogin,
} from './lib/firebase';
import {
  CheckCircle2,
  Loader2,
  Cloud,
  Sparkles,
  Save,
  EyeOff,
  Pencil,
  Check,
  X,
  AlertTriangle,
  Copy,
  ExternalLink,
  LogIn,
  Presentation,
  ClipboardCheck,
  Users,
} from 'lucide-react';

const VALID_SUBJECTS: SubjectId[] = ['am_nhac', 'my_thuat', 'lich_su', 'tnxh', 'dao_duc'];
const VALID_SEASONS: SeasonTheme[] = ['xuan', 'ha', 'thu', 'dong'];

const SEASON_BANNER_CLASSES: Record<SeasonTheme, string> = {
  xuan: 'from-emerald-700 via-teal-700 to-emerald-800',
  ha: 'from-amber-600 via-orange-600 to-rose-600',
  thu: 'from-orange-700 via-amber-700 to-yellow-700',
  dong: 'from-sky-800 via-blue-800 to-indigo-900',
};

function getInitialSubject(): SubjectId {
  try {
    const saved = localStorage.getItem('smartplan_active_subject') as SubjectId | null;
    if (saved && VALID_SUBJECTS.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'dao_duc';
}

function getInitialWeek(): number {
  try {
    const saved = Number(localStorage.getItem('smartplan_current_week'));
    if (saved >= 1 && saved <= 35) return saved;
  } catch {
    // ignore
  }
  return 16;
}

function getInitialSeason(): SeasonTheme {
  try {
    const saved = localStorage.getItem('smartplan_season_theme') as SeasonTheme | null;
    if (saved && VALID_SEASONS.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return 'xuan';
}

function getInitialUiVisibility(): UiVisibilityConfig {
  const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
  try {
    const raw = localStorage.getItem('smartplan_ui_visibility');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...DEFAULT_UI_VISIBILITY, ...parsed };
        return isCompactViewport ? { ...merged, sidebarOpen: false } : merged;
      }
    }
  } catch {
    // ignore
  }
  return isCompactViewport ? { ...DEFAULT_UI_VISIBILITY, sidebarOpen: false } : DEFAULT_UI_VISIBILITY;
}

function getInitialTableConfig(): LessonTableConfig {
  try {
    const raw = localStorage.getItem('smartplan_table_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && typeof parsed.showContentCol === 'boolean') {
        return {
          ...DEFAULT_LESSON_TABLE_CONFIG,
          ...parsed,
        };
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_LESSON_TABLE_CONFIG;
}

export default function App() {
  const [activeSubject, setActiveSubject] = useState<SubjectId>(getInitialSubject);
  const [activeTab, setActiveTab] = useState<string>('tab-export');
  const [portalSection, setPortalSection] = useState<PortalSectionId>('about');
  const [tableConfig, setTableConfig] = useState<LessonTableConfig>(getInitialTableConfig);
  const [seasonTheme, setSeasonTheme] = useState<SeasonTheme>(getInitialSeason);
  const [uiVisibility, setUiVisibility] = useState<UiVisibilityConfig>(getInitialUiVisibility);

  const handleOpenPortalSection = useCallback((nextSection: PortalSectionId) => {
    setPortalSection(nextSection);
    setActiveTab('tab-about');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Banner inline editor state
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [draftBannerTitle, setDraftBannerTitle] = useState(uiVisibility.bannerTitle);
  const [draftBannerSubtitle, setDraftBannerSubtitle] = useState(uiVisibility.bannerSubtitle);

  // Firebase Auth, Cloud Feature Flags & Real Admin Cloud Telemetry
  const [user, setUser] = useState<User | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfileRecord | null>(null);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlagsConfig>(DEFAULT_FEATURE_FLAGS);
  const [adminUsers, setAdminUsers] = useState<UserProfileRecord[]>([]);
  const [adminLogs, setAdminLogs] = useState<ActivityLogRecord[]>([]);
  const [isLoadingAdminStats, setIsLoadingAdminStats] = useState(false);

  const isAdmin = isUserAdmin(user);
  const isBlockedUser = !isAdmin && Boolean(currentUserProfile?.isBlocked);
  const isQuotaExceeded =
    !isAdmin &&
    featureFlags.enforceWeeklyQuota &&
    currentUserProfile !== null &&
    (currentUserProfile.weeklyLimit || 4) < 900 &&
    (currentUserProfile.weeksUsed || 0) >= (currentUserProfile.weeklyLimit || 4);

  const quotaBlockedReason = isBlockedUser
    ? 'Tài khoản của thầy/cô hiện đang bị tạm khóa quyền lưu/xuất. Vui lòng liên hệ Quản trị viên để mở khóa.'
    : isQuotaExceeded
    ? `Tài khoản đã sử dụng hết hạn mức ${currentUserProfile?.weeklyLimit || 4} tuần. Vui lòng liên hệ Quản trị viên để được cấp thêm tuần hoặc mở VIP.`
    : null;

  const LEGACY_ADMIN_VALUES = new Set([
    'trường th&thcs nghĩa hiệp',
    'trường tiểu học & thcs nghĩa hiệp',
    'trường tiểu học nghĩa hiệp',
    'tổ chuyên môn: tiểu học',
    'lê quốc hưng',
    'võ thị thuận',
    'phạm hồng nhung',
    'bùi ngọc lâm',
  ]);

  const sanitizeLegacyAdminSettings = useCallback((raw?: Partial<SchoolSettings> | null): SchoolSettings => {
    const clean = (val?: string) => {
      const trimmed = (val || '').trim();
      return LEGACY_ADMIN_VALUES.has(trimmed.toLowerCase()) ? '' : trimmed;
    };
    return {
      schoolName: clean(raw?.schoolName),
      departmentName: clean(raw?.departmentName),
      teacherName: clean(raw?.teacherName),
      schoolYear: (raw?.schoolYear || '').trim() || '2026 - 2027',
      approverPrincipal: clean(raw?.approverPrincipal),
      approverHead: clean(raw?.approverHead),
    };
  }, []);

  // IndexedDB-backed State across all 5 subjects
  const [images, setImages] = useState<SgkImageItem[]>(MULTI_SUBJECT_DEFAULT_IMAGES);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>(MULTI_SUBJECT_DEFAULT_SCENARIOS);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(defaultSchoolSettings);

  const initialWeekVal = useMemo(() => getInitialWeek(), []);
  const initialPlan = useMemo(
    () =>
      buildSubjectMasterPlan(
        getInitialSubject(),
        SUBJECTS_MAP[getInitialSubject()].defaultGrade,
        initialWeekVal,
        defaultSchoolSettings,
        'Ngày ...... tháng ...... năm 202...'
      ),
    [initialWeekVal]
  );

  const [currentMasterPlan, setCurrentMasterPlan] = useState<MasterPlanItem>(initialPlan);
  const [allMasterPlans, setAllMasterPlans] = useState<Record<string, MasterPlanItem>>({
    [`${initialPlan.subject}_k${initialPlan.grade}_t${initialPlan.lessonNum}`]: initialPlan,
  });

  // Generator Plan State
  const [week, setWeek] = useState<number>(initialWeekVal);
  const [grade, setGrade] = useState<number>(initialPlan.grade);
  const [lessonNum, setLessonNum] = useState<number>(initialPlan.lessonNum);
  const [topic, setTopic] = useState<string>(initialPlan.topic);
  const [title, setTitle] = useState<string>(initialPlan.title);
  const [lessonRows, setLessonRows] = useState<LessonRow[]>(initialPlan.rows);

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState<boolean>(false);
  const [scenarioToEdit, setScenarioToEdit] = useState<ScenarioItem | null>(null);
  const [isSelectCellModalOpen, setIsSelectCellModalOpen] = useState<boolean>(false);
  const [imageToAttach, setImageToAttach] = useState<SgkImageItem | null>(null);

  // Gemini Vision State
  const [isVisionModalOpen, setIsVisionModalOpen] = useState<boolean>(false);
  const [visionImage, setVisionImage] = useState<SgkImageItem | null>(null);
  const [visionResult, setVisionResult] = useState<VisionAnalysisResult | null>(null);
  const [isAnalyzingVision, setIsAnalyzingVision] = useState<boolean>(false);

  // Import Lesson Plan & Smart Clean State
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isSmartCleanOpen, setIsSmartCleanOpen] = useState<boolean>(false);
  const [cleanImageTarget, setCleanImageTarget] = useState<SgkImageItem | null>(null);

  // PE SmartPlan 2.0 Restored Modals (NO Diagram Studio / NO Diagram Library)
  const [isResourcesModalOpen, setIsResourcesModalOpen] = useState<boolean>(false);
  const [isMediaCommsOpen, setIsMediaCommsOpen] = useState<boolean>(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState<boolean>(false);
  const [isMediaStudioOpen, setIsMediaStudioOpen] = useState<boolean>(false);
  const [mediaStudioMode, setMediaStudioMode] = useState<'image' | 'video'>('image');
  const [isBackupDriveOpen, setIsBackupDriveOpen] = useState<boolean>(false);

  // Classroom Live Teaching State (Random Student Picker + Robot announcement sync)
  const [isStudentPickerOpen, setIsStudentPickerOpen] = useState<boolean>(false);
  const [lastPickedStudent, setLastPickedStudent] = useState<string | null>(null);

  // Toast & Auth diagnostic modal
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authErrorDialog, setAuthErrorDialog] = useState<AuthErrorDiagnostic | null>(null);
  const isDbLoadedRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3400);
  }, []);

  const refreshAdminStats = useCallback(async () => {
    setIsLoadingAdminStats(true);
    try {
      const data = await fetchAdminDashboardData();
      setAdminUsers(data.users);
      setAdminLogs(data.logs);
    } catch (err) {
      console.warn('Admin stats fetch notice:', err);
    } finally {
      setIsLoadingAdminStats(false);
    }
  }, []);

  // Load public Admin-controlled feature flags on boot
  useEffect(() => {
    void loadFeatureFlags().then((flags) => setFeatureFlags(flags));
  }, []);

  // Redirect non-admin users away from locked extended tabs if feature flags change
  useEffect(() => {
    if (isAdmin) return;
    if (activeTab === 'tab-presentation' && !featureFlags.enablePresentationStudio) {
      setActiveTab('tab-export');
    } else if (activeTab === 'tab-assessment' && !featureFlags.enableAssessmentSuite) {
      setActiveTab('tab-export');
    }
  }, [isAdmin, activeTab, featureFlags.enablePresentationStudio, featureFlags.enableAssessmentSuite]);

  const handleSaveFeatureFlags = async (nextFlags: FeatureFlagsConfig) => {
    if (!isUserAdmin(user)) return;
    await saveFeatureFlags(nextFlags);
    setFeatureFlags(nextFlags);
  };

  // Subscribe to Firebase Auth & hydrate Cloud Workspace State
  useEffect(() => {
    void consumeGoogleRedirectResult();
    const unsub = subscribeAuth(async (authUser) => {
      setUser(authUser);
      if (authUser) {
        setAuthErrorDialog(null);
        try {
          await syncUserProfileOnLogin(authUser, schoolSettings.schoolName, activeTab);
          const profile = await loadCurrentUserProfile(authUser.uid);
          setCurrentUserProfile(profile);

          const cloudState = await loadWorkspaceFromCloud(authUser);
          if (cloudState) {
            if (cloudState.currentWeek >= 1 && cloudState.currentWeek <= 35) {
              setWeek(cloudState.currentWeek);
              localStorage.setItem('smartplan_current_week', String(cloudState.currentWeek));
            }
            if (cloudState.activeSubject && VALID_SUBJECTS.includes(cloudState.activeSubject)) {
              setActiveSubject(cloudState.activeSubject);
              localStorage.setItem('smartplan_active_subject', cloudState.activeSubject);
            }
            if (cloudState.seasonTheme && VALID_SEASONS.includes(cloudState.seasonTheme)) {
              setSeasonTheme(cloudState.seasonTheme);
              localStorage.setItem('smartplan_season_theme', cloudState.seasonTheme);
            }
            if (cloudState.uiVisibility) {
              const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
              const mergedVis = {
                ...DEFAULT_UI_VISIBILITY,
                ...cloudState.uiVisibility,
                ...(isCompactViewport ? { sidebarOpen: false } : {}),
              };
              setUiVisibility(mergedVis);
              localStorage.setItem('smartplan_ui_visibility', JSON.stringify(mergedVis));
            }
          }
          if (isUserAdmin(authUser)) {
            await refreshAdminStats();
          } else {
            setIsAdminPanelOpen(false);
            setIsMediaCommsOpen(false);
          }
        } catch (err) {
          console.warn('Cloud hydration notice:', err);
        }
      } else {
        setCurrentUserProfile(null);
        setAdminUsers([]);
        setAdminLogs([]);
        setIsAdminPanelOpen(false);
        setIsMediaCommsOpen(false);
      }
    });
    return unsub;
  }, [refreshAdminStats]);

  // Auth Actions (standard Google Sign-In without extra Drive scope friction)
  const handleSignInGoogle = async () => {
    setAuthErrorDialog(null);
    try {
      const { user: signedInUser } = await signInWithGoogle(false);
      showToast(`Đã đăng nhập thành công: ${signedInUser.displayName || signedInUser.email}!`);
      if (isUserAdmin(signedInUser)) {
        await refreshAdminStats();
      }
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code || '';
      if (errCode === 'auth/popup-closed-by-user' || errCode === 'auth/cancelled-popup-request') {
        return;
      }
      const diag = parseFirebaseAuthError(err);
      setAuthErrorDialog(diag);
      showToast(diag.title);
    }
  };

  const handleSignOutGoogle = async () => {
    await signOutGoogle();
    showToast('Đã đăng xuất tài khoản Google.');
  };

  // UI Visibility & Season helpers (persisted locally + synced to Firestore when logged in)
  const handleUpdateUiVisibility = (patch: Partial<UiVisibilityConfig>) => {
    setUiVisibility((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('smartplan_ui_visibility', JSON.stringify(next));
      } catch {
        // ignore
      }
      if (user) {
        void saveWorkspaceToCloud(user, {
          currentWeek: week,
          activeSubject,
          seasonTheme,
          schoolSettings,
          tableConfig,
          uiVisibility: next,
        }).catch(() => {});
      }
      return next;
    });
  };

  const handleChangeSeasonTheme = (nextSeason: SeasonTheme) => {
    setSeasonTheme(nextSeason);
    try {
      localStorage.setItem('smartplan_season_theme', nextSeason);
    } catch {
      // ignore
    }
    if (user) {
      void saveWorkspaceToCloud(user, {
        currentWeek: week,
        activeSubject,
        seasonTheme: nextSeason,
        schoolSettings,
        tableConfig,
        uiVisibility,
      }).catch(() => {});
    }
    showToast(`Đã đổi giao diện sang chủ đề mùa ${nextSeason === 'xuan' ? 'Xuân' : nextSeason === 'ha' ? 'Hạ' : nextSeason === 'thu' ? 'Thu' : 'Đông'}!`);
  };

  const handleChangeWeek = (nextWeek: number) => {
    const clamped = Math.min(35, Math.max(1, nextWeek));
    setWeek(clamped);
    try {
      localStorage.setItem('smartplan_current_week', String(clamped));
      localStorage.setItem(`smartplan_week_${activeSubject}`, String(clamped));
      setAppStateDB('smartplan_current_week', clamped);
    } catch {
      // ignore
    }

    const cfg = SUBJECTS_MAP[activeSubject];
    const targetGrade = cfg.grades.includes(grade as PrimaryGrade) ? (grade as PrimaryGrade) : cfg.defaultGrade;
    const existingForWeek = Object.values(allMasterPlans).find(
      (p) => p.subject === activeSubject && Number(p.week) === clamped && Number(p.grade) === Number(targetGrade)
    );
    const nextPlan =
      existingForWeek ||
      buildSubjectMasterPlan(
        activeSubject,
        targetGrade,
        clamped,
        schoolSettings,
        'Ngày ...... tháng ...... năm 202...'
      );
    setCurrentMasterPlan(nextPlan);
    setGrade(nextPlan.grade);
    setLessonNum(nextPlan.lessonNum);
    setTopic(nextPlan.topic);
    setTitle(nextPlan.title);
    setLessonRows(JSON.parse(JSON.stringify(nextPlan.rows)));
    showToast(`Đã chuyển sang Tuần ${clamped} · Môn ${cfg.name} (Khối ${targetGrade})!`);
  };

  const handleChangeGrade = (nextGrade: PrimaryGrade) => {
    const cfg = SUBJECTS_MAP[activeSubject];
    if (!cfg.grades.includes(nextGrade)) return;
    setGrade(nextGrade);
    const existingForGrade = Object.values(allMasterPlans).find(
      (p) => p.subject === activeSubject && Number(p.week) === Number(week) && Number(p.grade) === Number(nextGrade)
    );
    const nextPlan =
      existingForGrade ||
      buildSubjectMasterPlan(
        activeSubject,
        nextGrade,
        week,
        schoolSettings,
        'Ngày ...... tháng ...... năm 202...'
      );
    setCurrentMasterPlan(nextPlan);
    setLessonNum(nextPlan.lessonNum);
    setTopic(nextPlan.topic);
    setTitle(nextPlan.title);
    setLessonRows(JSON.parse(JSON.stringify(nextPlan.rows)));
  };

  const handleSaveCurrentWeekToCloud = async () => {
    if (quotaBlockedReason) {
      showToast(quotaBlockedReason);
      return;
    }
    try {
      localStorage.setItem('smartplan_current_week', String(week));
      await setAppStateDB('smartplan_current_week', week);
      await setAppStateDB('multi_subject_all_plans', allMasterPlans);
      await setAppStateDB('school_settings', schoolSettings);

      if (user) {
        await saveWorkspaceToCloud(user, {
          currentWeek: week,
          activeSubject,
          seasonTheme,
          schoolSettings,
          tableConfig,
          uiVisibility,
        });
        await saveCurrentWeekPlanToCloud(user, currentMasterPlan);
        await recordUserUsageMetric(user, 'createdPlansCount', {
          subject: activeSubject,
          week,
          currentTab: 'Lưu tuần hiện hành',
          schoolName: schoolSettings.schoolName,
        });
        const updatedProfile = await loadCurrentUserProfile(user.uid);
        if (updatedProfile) setCurrentUserProfile(updatedProfile);
        if (isUserAdmin(user)) {
          await refreshAdminStats();
        }
        showToast(`Đã lưu Tuần ${week} (${SUBJECTS_MAP[activeSubject].name}) lên đám mây Cloud thành công!`);
      } else {
        showToast(`Đã lưu Tuần ${week} trên trình duyệt! Đăng nhập Google để đồng bộ lên Cloud & Google Drive.`);
      }
    } catch (err) {
      console.warn('Save week notice:', err);
      showToast(`Đã lưu Tuần ${week} vào bộ nhớ máy.`);
    }
  };

  // Subject-scoped collections
  const subjectImages = useMemo(
    () => images.filter((img) => img.subject === activeSubject),
    [images, activeSubject]
  );

  const subjectScenarios = useMemo(
    () => scenarios.filter((sc) => sc.subject === activeSubject),
    [scenarios, activeSubject]
  );

  // 1. Initial Load from IndexedDB (ensures all 5 subjects' default assets & scenarios are available)
  useEffect(() => {
    async function loadIndexedDB() {
      try {
        const storedImages = await getAllImagesDB();
        const existingImgIds = new Set((storedImages || []).map((i: SgkImageItem) => i.id));
        const mergedImages: SgkImageItem[] = [
          ...(storedImages || []).filter((i: SgkImageItem) => i.subject && VALID_SUBJECTS.includes(i.subject)),
        ];

        MULTI_SUBJECT_DEFAULT_IMAGES.forEach((def) => {
          if (!existingImgIds.has(def.id)) {
            mergedImages.push(def);
            existingImgIds.add(def.id);
          }
        });
        setImages(mergedImages);
        await saveImagesDB(mergedImages);

        const storedScenarios = await getAllScenariosDB();
        const existingScIds = new Set((storedScenarios || []).map((s: ScenarioItem) => s.id));
        const mergedScenarios: ScenarioItem[] = [
          ...(storedScenarios || []).filter((s: ScenarioItem) => s.subject && VALID_SUBJECTS.includes(s.subject)),
        ];

        MULTI_SUBJECT_DEFAULT_SCENARIOS.forEach((def) => {
          if (!existingScIds.has(def.id)) {
            mergedScenarios.push(def);
            existingScIds.add(def.id);
          }
        });
        setScenarios(mergedScenarios);
        await saveScenariosDB(mergedScenarios);

        const rawStoredSettings = await getAppStateDB('school_settings', defaultSchoolSettings);
        const sanitizedSettings = sanitizeLegacyAdminSettings(rawStoredSettings);
        setSchoolSettings(sanitizedSettings);
        await setAppStateDB('school_settings', sanitizedSettings);

        const savedSubject = (await getAppStateDB('smartplan_active_subject', getInitialSubject())) as SubjectId;
        const resolvedSubject = VALID_SUBJECTS.includes(savedSubject) ? savedSubject : 'dao_duc';
        setActiveSubject(resolvedSubject);

        const savedWeek = Number(await getAppStateDB('smartplan_current_week', getInitialWeek()));
        const resolvedWeek = savedWeek >= 1 && savedWeek <= 35 ? savedWeek : 16;

        const storedPlans = await getAppStateDB('multi_subject_all_plans', null);
        if (storedPlans && typeof storedPlans === 'object') {
          setAllMasterPlans(storedPlans);
        }

        const cfg = SUBJECTS_MAP[resolvedSubject];
        const freshPlan = buildSubjectMasterPlan(
          resolvedSubject,
          cfg.defaultGrade,
          resolvedWeek,
          sanitizedSettings,
          'Ngày ...... tháng ...... năm 202...'
        );
        setCurrentMasterPlan(freshPlan);
        setWeek(resolvedWeek);
        setGrade(freshPlan.grade);
        setLessonNum(freshPlan.lessonNum);
        setTopic(freshPlan.topic);
        setTitle(freshPlan.title);
        setLessonRows(freshPlan.rows);
      } catch (err) {
        console.warn('IndexedDB initialization notice:', err);
      } finally {
        isDbLoadedRef.current = true;
      }
    }

    void loadIndexedDB();
  }, []);

  // 2. Persist to IndexedDB on state changes
  useEffect(() => {
    if (isDbLoadedRef.current) {
      saveImagesDB(images).catch((e) => console.warn('Error syncing images to DB', e));
    }
  }, [images]);

  useEffect(() => {
    if (isDbLoadedRef.current) {
      saveScenariosDB(scenarios).catch((e) => console.warn('Error syncing scenarios to DB', e));
    }
  }, [scenarios]);

  useEffect(() => {
    if (isDbLoadedRef.current) {
      setAppStateDB('school_settings', schoolSettings);
    }
  }, [schoolSettings]);

  useEffect(() => {
    if (isDbLoadedRef.current) {
      setAppStateDB('multi_subject_all_plans', allMasterPlans);
    }
  }, [allMasterPlans]);

  const handleChangeTableConfig = (next: LessonTableConfig) => {
    setTableConfig(next);
    try {
      localStorage.setItem('smartplan_table_config', JSON.stringify(next));
      setAppStateDB('smartplan_table_config', next);
    } catch {
      // ignore
    }
  };

  // Switch active subject cleanly and load its grade & baseline plan
  const handleSelectSubject = (nextSubject: SubjectId) => {
    if (nextSubject === activeSubject) return;
    setActiveSubject(nextSubject);
    try {
      localStorage.setItem('smartplan_active_subject', nextSubject);
      setAppStateDB('smartplan_active_subject', nextSubject);
    } catch {
      // ignore
    }

    const cfg = SUBJECTS_MAP[nextSubject];
    const existingForWeek = Object.values(allMasterPlans).find(
      (p) => p.subject === nextSubject && Number(p.week) === Number(week) && Number(p.grade) === Number(cfg.defaultGrade)
    );
    const nextPlan =
      existingForWeek ||
      buildSubjectMasterPlan(
        nextSubject,
        cfg.defaultGrade,
        week,
        schoolSettings,
        'Ngày ...... tháng ...... năm 202...'
      );

    setCurrentMasterPlan(nextPlan);
    setGrade(nextPlan.grade);
    setLessonNum(nextPlan.lessonNum);
    setTopic(nextPlan.topic);
    setTitle(nextPlan.title);
    setLessonRows(JSON.parse(JSON.stringify(nextPlan.rows)));
    showToast(`Đã chuyển sang môn ${cfg.name} · Tuần ${week} (Khối ${nextPlan.grade})!`);
  };

  // Synchronized Plan Updater
  const handleUpdateSingleMasterPlan = (key: string, updatedPlan: MasterPlanItem) => {
    const normalized = normalizeMasterPlan(updatedPlan);
    setAllMasterPlans((prev) => ({
      ...prev,
      [key]: normalized,
    }));

    if (
      currentMasterPlan.subject === normalized.subject &&
      (currentMasterPlan.id === normalized.id ||
        (currentMasterPlan.lessonNum === normalized.lessonNum && currentMasterPlan.grade === normalized.grade))
    ) {
      setCurrentMasterPlan(normalized);
      setLessonRows(JSON.parse(JSON.stringify(normalized.rows)));
    }
  };

  // Keep currentMasterPlan in sync with Tab 5 edits
  useEffect(() => {
    if (!lessonRows || lessonRows.length === 0 || !isDbLoadedRef.current) return;
    const key = `${activeSubject}_k${grade}_t${lessonNum}`;
    const syncedPlan: MasterPlanItem = {
      ...currentMasterPlan,
      id: `plan_${key}_w${week}`,
      subject: activeSubject,
      grade: grade as PrimaryGrade,
      week,
      lessonNum,
      topic,
      title,
      rows: lessonRows,
    };
    setCurrentMasterPlan(syncedPlan);
    setAllMasterPlans((prev) => ({
      ...prev,
      [key]: syncedPlan,
    }));
  }, [lessonRows, week, grade, lessonNum, topic, title, activeSubject]);

  const handleSwitchToExportFromGenerator = () => {
    const key = `${activeSubject}_k${grade}_t${lessonNum}`;
    const syncedPlan: MasterPlanItem = {
      ...currentMasterPlan,
      id: `plan_${key}_w${week}`,
      subject: activeSubject,
      grade: grade as PrimaryGrade,
      week,
      lessonNum,
      topic,
      title,
      rows: JSON.parse(JSON.stringify(lessonRows)),
    };
    setCurrentMasterPlan(syncedPlan);
    setAllMasterPlans((prev) => ({
      ...prev,
      [key]: syncedPlan,
    }));
    if (user) {
      void recordUserUsageMetric(user, 'createdPlansCount', {
        subject: activeSubject,
        week,
        currentTab: 'Sinh Giáo Án',
      });
    }
    setActiveTab('tab-export');
    showToast(`Đã chuyển sang Xem trước & In (${SUBJECTS_MAP[activeSubject].name} · Tuần ${week} · Khối ${grade})!`);
  };

  const handleRestoreBackupPayload = (backup: Partial<SmartPlanBackupPayload>) => {
    if (backup.schoolSettings) {
      const cleaned = sanitizeLegacyAdminSettings(backup.schoolSettings);
      setSchoolSettings(cleaned);
      setAppStateDB('school_settings', cleaned);
    }
    if (backup.tableConfig) {
      handleChangeTableConfig(backup.tableConfig);
    }
    if (backup.currentWeek && backup.currentWeek >= 1 && backup.currentWeek <= 35) {
      setWeek(backup.currentWeek);
      localStorage.setItem('smartplan_current_week', String(backup.currentWeek));
    }
    if (backup.activeSubject && VALID_SUBJECTS.includes(backup.activeSubject)) {
      setActiveSubject(backup.activeSubject);
      localStorage.setItem('smartplan_active_subject', backup.activeSubject);
    }
    if (Array.isArray(backup.images) && backup.images.length > 0) {
      setImages(backup.images);
      saveImagesDB(backup.images).catch(() => {});
    }
    if (Array.isArray(backup.scenarios) && backup.scenarios.length > 0) {
      setScenarios(backup.scenarios);
      saveScenariosDB(backup.scenarios).catch(() => {});
    }
    if (backup.allMasterPlans && typeof backup.allMasterPlans === 'object') {
      setAllMasterPlans(backup.allMasterPlans);
      setAppStateDB('multi_subject_all_plans', backup.allMasterPlans);
      const firstKey = Object.keys(backup.allMasterPlans)[0];
      if (firstKey && backup.allMasterPlans[firstKey]) {
        const p = backup.allMasterPlans[firstKey];
        setCurrentMasterPlan(p);
        setGrade(p.grade);
        setLessonNum(p.lessonNum);
        setTopic(p.topic);
        setTitle(p.title);
        setLessonRows(JSON.parse(JSON.stringify(p.rows)));
      }
    }
  };

  const handleResetData = async () => {
    await clearImagesDB();
    await saveImagesDB(MULTI_SUBJECT_DEFAULT_IMAGES);
    await saveScenariosDB(MULTI_SUBJECT_DEFAULT_SCENARIOS);
    await setAppStateDB('school_settings', defaultSchoolSettings);

    const cfg = SUBJECTS_MAP[activeSubject];
    const freshPlan = buildSubjectMasterPlan(
      activeSubject,
      cfg.defaultGrade,
      16,
      defaultSchoolSettings,
      'Ngày ...... tháng ...... năm 202...'
    );

    setImages(MULTI_SUBJECT_DEFAULT_IMAGES);
    setScenarios(MULTI_SUBJECT_DEFAULT_SCENARIOS);
    setSchoolSettings(defaultSchoolSettings);
    setCurrentMasterPlan(freshPlan);
    setWeek(16);
    setGrade(freshPlan.grade);
    setLessonNum(freshPlan.lessonNum);
    setTopic(freshPlan.topic);
    setTitle(freshPlan.title);
    setLessonRows(freshPlan.rows);
    showToast('Đã khôi phục dữ liệu chuẩn cho toàn bộ 5 bộ môn thành công!');
  };

  const handleImageExtracted = (newImg: SgkImageItem) => {
    const taggedImg: SgkImageItem = {
      ...newImg,
      subject: newImg.subject || activeSubject,
    };
    setImages((prev) => {
      const exists = prev.some(
        (im) =>
          im.id === taggedImg.id ||
          (im.subject === taggedImg.subject &&
            im.title === taggedImg.title &&
            im.grade === taggedImg.grade &&
            im.page === taggedImg.page)
      );
      if (exists) return prev;
      const updated = [taggedImg, ...prev];
      saveImagesDB(updated).catch((err) => console.warn('Lỗi ghi IndexedDB:', err));
      return updated;
    });
    showToast(`Đã lưu "${taggedImg.title}" vào Thư viện ${SUBJECTS_MAP[taggedImg.subject].name}!`);
  };

  const handleOpenSelectCellModal = (img: SgkImageItem) => {
    setImageToAttach(img);
    setIsSelectCellModalOpen(true);
  };

  const handleConfirmAttachImage = (rowIndex: number, column: 'content' | 'hs') => {
    if (!imageToAttach || !lessonRows[rowIndex]) return;

    setLessonRows((prev) => {
      const updated = [...prev];
      if (column === 'content') {
        updated[rowIndex] = {
          ...updated[rowIndex],
          contentImgUrl: imageToAttach.imgUrl,
          contentImgTitle: imageToAttach.title,
        };
      } else {
        updated[rowIndex] = {
          ...updated[rowIndex],
          hsImgUrl: imageToAttach.imgUrl,
          hsImgTitle: imageToAttach.title,
        };
      }
      return updated;
    });

    setActiveTab('tab-generator');
    showToast(
      `Đã chèn "${imageToAttach.title}" vào ${column === 'content' ? 'Hình SGK (Cột GV / Nội dung)' : 'Cột Hoạt Động HS'} thành công!`
    );
  };

  const handleOpenSmartClean = (img: SgkImageItem) => {
    setCleanImageTarget(img);
    setIsSmartCleanOpen(true);
  };

  const handleSaveCleanedImage = (updatedImg: SgkImageItem) => {
    setImages((prev) => {
      const updated = prev.map((im) => (im.id === updatedImg.id ? updatedImg : im));
      saveImagesDB(updated).catch((err) => console.warn('Lỗi ghi IndexedDB:', err));
      return updated;
    });
    showToast(`Đã làm sạch và cập nhật ảnh "${updatedImg.title}" thành công!`);
  };

  // Gemini Vision AI Analysis (Subject-aware)
  const handleAnalyzeVision = async (img: SgkImageItem) => {
    if (!isAdmin && !featureFlags.enableAiVisionScan) {
      showToast('Tính năng Gemini Vision AI hiện đang được Quản trị viên khóa để tiết kiệm tài nguyên.');
      return;
    }
    const cfg = SUBJECTS_MAP[activeSubject];
    setIsAnalyzingVision(true);
    showToast(`Gemini Vision AI đang phân tích học liệu SGK môn ${cfg.name}...`);

    try {
      const res = await fetch('/api/ai/analyze-vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: activeSubject,
          imageBase64: img.imgUrl,
          grade,
          lessonTitle: title,
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setVisionImage(img);
        setVisionResult(data.analysis);
        setIsVisionModalOpen(true);
        showToast(`Gemini Vision đã phân tích xong học liệu môn ${cfg.name}!`);
      } else {
        throw new Error(data.error || 'Lỗi nhận diện');
      }
    } catch (err) {
      console.warn('Vision analysis fallback notice:', err);
      setVisionImage(img);
      setVisionResult({
        name: img.title || `Học liệu SGK ${cfg.name}`,
        category: img.category,
        targetColumn: img.category === 'dong_tac' ? 'content' : 'hs',
        lvd: "10 - 12'",
        caption: img.caption || `Tranh minh họa SGK ${cfg.name} chuẩn GDPT 2018.`,
        technicalCues: [
          `Quan sát trực quan học liệu SGK môn ${cfg.name} theo hệ thống câu hỏi gợi mở`,
          'Tổ chức thảo luận cặp đôi/nhóm nhỏ để học sinh tự chiếm lĩnh kiến thức',
          'Liên hệ thực tiễn đời sống phù hợp lứa tuổi tiểu học',
        ],
        commonErrors: [
          'Học sinh quan sát lướt qua chưa chú ý chi tiết trọng tâm của tranh',
          'Diễn đạt ý hiểu còn ngắn gọn, cần GV gợi mở thêm',
        ],
        gvScript: `- GV trình chiếu hình ảnh SGK môn ${cfg.name}, đặt câu hỏi gợi mở.\n- Hướng dẫn HS thảo luận nhóm và chốt kiến thức trọng tâm.`,
        hsScript: '- Quan sát tranh ảnh SGK, trao đổi cặp đôi.\n- Đại diện trình bày nhận xét trước lớp.',
      });
      setIsVisionModalOpen(true);
    } finally {
      setIsAnalyzingVision(false);
    }
  };

  const handleApplyVisionToLesson = (
    rowIndex: number,
    targetCol: 'content' | 'hs',
    movementName: string,
    lvdVal: string,
    gvScriptVal: string,
    hsScriptVal: string,
    imgItem: SgkImageItem
  ) => {
    setLessonRows((prev) => {
      const copy = [...prev];
      if (copy[rowIndex]) {
        const firstLine = copy[rowIndex].content.split('\n')[0];
        copy[rowIndex] = {
          ...copy[rowIndex],
          content: `${firstLine}\n- ${movementName}`,
          lvd: lvdVal || copy[rowIndex].lvd,
          gv: gvScriptVal || copy[rowIndex].gv,
          hs: hsScriptVal || copy[rowIndex].hs,
        };

        if (targetCol === 'content') {
          copy[rowIndex].contentImgUrl = imgItem.imgUrl;
          copy[rowIndex].contentImgTitle = movementName;
        } else {
          copy[rowIndex].hsImgUrl = imgItem.imgUrl;
          copy[rowIndex].hsImgTitle = movementName;
        }
      }
      return copy;
    });

    setActiveTab('tab-generator');
    showToast(`Đã điền kịch bản và chèn học liệu "${movementName}" vào đúng cột!`);
  };

  const handleLessonImported = (result: ParsedLessonFileResult) => {
    if (result.title) setTitle(result.title);
    if (result.topic) setTopic(result.topic);
    if (result.week) setWeek(result.week);
    if (result.grade && SUBJECTS_MAP[activeSubject].grades.includes(result.grade as PrimaryGrade)) {
      setGrade(result.grade);
    }
    if (result.lessonNum) setLessonNum(result.lessonNum);
    if (result.rows && result.rows.length > 0) {
      setLessonRows(result.rows);
    }
    if (result.teacherName || result.schoolName) {
      setSchoolSettings((prev) => ({
        ...prev,
        teacherName: result.teacherName || prev.teacherName,
        schoolName: result.schoolName || prev.schoolName,
      }));
    }
    setActiveTab('tab-generator');
    showToast(`Đã nạp giáo án "${result.title || 'Mới'}" với ${result.rows.length} hoạt động!`);
  };

  const handleSaveScenario = (scenario: ScenarioItem) => {
    const taggedScenario: ScenarioItem = {
      ...scenario,
      subject: scenario.subject || activeSubject,
    };
    if (scenarioToEdit) {
      setScenarios((prev) => prev.map((s) => (s.id === taggedScenario.id ? taggedScenario : s)));
      showToast('Đã cập nhật kịch bản thành công!');
    } else {
      setScenarios((prev) => [taggedScenario, ...prev]);
      showToast(`Đã thêm kịch bản mới vào thư viện ${SUBJECTS_MAP[activeSubject].name}!`);
    }
    setScenarioToEdit(null);
  };

  const handleInsertScenarioToLesson = (sc: ScenarioItem) => {
    setLessonRows((prev) => {
      const copy = [...prev];
      if (sc.category === 'Mở đầu' && copy[0]) {
        copy[0] = {
          ...copy[0],
          content: sc.content || copy[0].content,
          lvd: sc.lvd || copy[0].lvd,
          gv: sc.gv || copy[0].gv,
          hs: sc.hs || copy[0].hs,
        };
      } else if (sc.category === 'Động tác mới' && copy[1]) {
        copy[1] = {
          ...copy[1],
          content: sc.content || `2. HÌNH THÀNH KIẾN THỨC MỚI\n- ${sc.title}`,
          lvd: sc.lvd || copy[1].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (sc.category === 'Luyện tập' && copy[2]) {
        copy[2] = {
          ...copy[2],
          content: sc.content || `3. HOẠT ĐỘNG LUYỆN TẬP - THỰC HÀNH\n- ${sc.title}`,
          lvd: sc.lvd || copy[2].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (
        (sc.category === 'Trò chơi' || sc.category === 'Vận dụng' || sc.category === 'Hồi tĩnh') &&
        copy[copy.length - 1]
      ) {
        const lastIdx = copy.length - 1;
        copy[lastIdx] = {
          ...copy[lastIdx],
          content: sc.content || `4. VẬN DỤNG & TRẢI NGHIỆM\n- ${sc.title}`,
          lvd: sc.lvd || copy[lastIdx].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (copy[0]) {
        copy[0] = {
          ...copy[0],
          content: sc.content || copy[0].content,
          gv: sc.gv,
          hs: sc.hs,
        };
      }
      return copy;
    });

    setActiveTab('tab-generator');
    showToast(`Đã chèn kịch bản "${sc.title}" vào kế hoạch bài dạy!`);
  };

  const handleSyncSubjectImages = async () => {
    const defaultsForSubject = MULTI_SUBJECT_DEFAULT_IMAGES.filter((img) => img.subject === activeSubject);
    setImages((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const merged = [...prev];
      defaultsForSubject.forEach((def) => {
        if (!existingIds.has(def.id)) merged.push(def);
      });
      saveImagesDB(merged).catch(() => {});
      return merged;
    });
    showToast(`Đã nạp đầy đủ bộ học liệu chuẩn SGK môn ${SUBJECTS_MAP[activeSubject].name}!`);
  };

  // Strictly scope saved plans badge to the currently selected subject and active week
  const savedPlansCount = useMemo(
    () =>
      Object.values(allMasterPlans).filter(
        (p) => p.subject === activeSubject && Number(p.week) === Number(week)
      ).length,
    [allMasterPlans, activeSubject, week]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 antialiased font-sans">
      {/* Toast Notification (lifted above mobile bottom bar on smartphones) */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-3 z-50 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200 max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-medium leading-snug">{toastMessage}</span>
        </div>
      )}

      {/* Vision Loading Overlay */}
      {isAnalyzingVision && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white p-5 rounded-2xl shadow-2xl border border-indigo-100 flex items-center gap-3">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Gemini Vision AI đang phân tích hình ảnh SGK {SUBJECTS_MAP[activeSubject].name}...
              </p>
              <p className="text-[11px] text-slate-500">
                Đang đọc nội dung tranh minh họa và soạn kịch bản sư phạm chuẩn GDPT 2018
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PE SmartPlan 2.0 Top Header */}
      <Header
        activeSubject={activeSubject}
        onSelectSubject={handleSelectSubject}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        imageCount={subjectImages.length}
        savedPlansCount={savedPlansCount}
        schoolSettings={schoolSettings}
        user={user}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        seasonTheme={seasonTheme}
        onChangeSeasonTheme={handleChangeSeasonTheme}
        uiVisibility={uiVisibility}
        onUpdateUiVisibility={handleUpdateUiVisibility}
        featureFlags={featureFlags}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onResetData={handleResetData}
        onOpenImport={() => {
          if (isAdmin || featureFlags.enableLessonImport) setIsImportModalOpen(true);
        }}
        onOpenResources={() => {
          if (isAdmin || featureFlags.enableLearningResources) setIsResourcesModalOpen(true);
        }}
        onOpenMediaStudio={(m) => {
          if (isAdmin || featureFlags.enableAiMediaStudio) {
            setMediaStudioMode(m);
            setIsMediaStudioOpen(true);
          }
        }}
        onOpenBackupDrive={() => {
          if (isAdmin || featureFlags.enableDriveSync) setIsBackupDriveOpen(true);
        }}
        onOpenMediaComms={() => {
          if (isAdmin) setIsMediaCommsOpen(true);
        }}
        onOpenAdmin={() => {
          if (isAdmin) setIsAdminPanelOpen(true);
        }}
        onOpenStudentPicker={() => {
          if (isAdmin || featureFlags.enableStudentPicker) setIsStudentPickerOpen(true);
        }}
        onOpenPortalSection={handleOpenPortalSection}
        currentWeek={week}
        onChangeWeek={handleChangeWeek}
        onSaveCurrentWeek={handleSaveCurrentWeekToCloud}
      />

      {/* Workspace Shell: Left Collapsible Sidebar + Main Content */}
      <div className="flex flex-1 min-h-0 relative">
        <SidebarMenu
          isOpen={uiVisibility.sidebarOpen}
          isPinned={uiVisibility.sidebarPinned}
          onToggleOpen={() => handleUpdateUiVisibility({ sidebarOpen: !uiVisibility.sidebarOpen })}
          onTogglePin={() => handleUpdateUiVisibility({ sidebarPinned: !uiVisibility.sidebarPinned })}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
          currentUserProfile={currentUserProfile}
          featureFlags={featureFlags}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          savedPlansCount={savedPlansCount}
          imageCount={subjectImages.length}
          onOpenResources={() => {
            if (isAdmin || featureFlags.enableLearningResources) setIsResourcesModalOpen(true);
          }}
          onOpenMediaStudio={(m) => {
            if (isAdmin || featureFlags.enableAiMediaStudio) {
              setMediaStudioMode(m);
              setIsMediaStudioOpen(true);
            }
          }}
          onOpenBackupDrive={() => {
            if (isAdmin || featureFlags.enableDriveSync) setIsBackupDriveOpen(true);
          }}
          onOpenMediaComms={() => {
            if (isAdmin) setIsMediaCommsOpen(true);
          }}
          onOpenAdmin={() => {
            if (isAdmin) setIsAdminPanelOpen(true);
          }}
          onOpenStudentPicker={() => {
            if (isAdmin || featureFlags.enableStudentPicker) setIsStudentPickerOpen(true);
          }}
          onOpenPortalSection={handleOpenPortalSection}
          adminUsers={adminUsers}
          adminLogs={adminLogs}
          isLoadingAdminStats={isLoadingAdminStats}
          onRefreshAdminStats={refreshAdminStats}
        />

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-3.5 sm:py-5 pb-24 md:pb-8 flex flex-col gap-4 sm:gap-5">
          {/* Admin-Configured Global Notice Banner */}
          {featureFlags.maintenanceNotice.trim() && (
            <div className="px-3.5 sm:px-4 py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm font-semibold flex items-center gap-2.5 no-print">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{featureFlags.maintenanceNotice}</span>
            </div>
          )}

          {/* Teacher Blocked / Quota Exceeded Notice */}
          {quotaBlockedReason && (
            <div className="px-3.5 sm:px-4 py-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5 no-print">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{quotaBlockedReason}</span>
            </div>
          )}

          {/* Flexible Customizable Seasonal Banner (matching Sửa Banner / Ẩn banner in PE SmartPlan 2.0) */}
          {uiVisibility.showBanner && (
            <div
              className={`rounded-2xl bg-gradient-to-r ${SEASON_BANNER_CLASSES[seasonTheme]} text-white px-3.5 py-3.5 sm:px-5 sm:py-4 shadow-sm no-print`}
            >
              {isEditingBanner ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={draftBannerTitle}
                    onChange={(e) => setDraftBannerTitle(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/15 border border-white/30 text-white placeholder-white/60 text-sm font-bold focus:outline-hidden"
                    placeholder="Tiêu đề banner..."
                  />
                  <input
                    type="text"
                    value={draftBannerSubtitle}
                    onChange={(e) => setDraftBannerSubtitle(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/15 border border-white/30 text-white placeholder-white/60 text-xs focus:outline-hidden"
                    placeholder="Dòng mô tả ngắn..."
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setIsEditingBanner(false)}
                      className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Hủy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateUiVisibility({
                          bannerTitle: draftBannerTitle.trim() || DEFAULT_UI_VISIBILITY.bannerTitle,
                          bannerSubtitle: draftBannerSubtitle.trim() || DEFAULT_UI_VISIBILITY.bannerSubtitle,
                        });
                        setIsEditingBanner(false);
                        showToast('Đã lưu nội dung Banner mới!');
                      }}
                      className="px-3 py-1 bg-white text-emerald-900 rounded-lg text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Lưu Banner
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-extrabold text-base sm:text-lg tracking-tight">
                        {uiVisibility.bannerTitle}
                      </h2>
                      <span className="px-2 py-0.5 rounded-md bg-white/20 text-[11px] font-bold">
                        {SUBJECTS_MAP[activeSubject].name} · Tuần {week}
                      </span>
                    </div>
                    <p className="text-xs text-white/85 mt-0.5">{uiVisibility.bannerSubtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(isAdmin || featureFlags.enablePresentationStudio) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('tab-presentation')}
                        className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Presentation className="w-3.5 h-3.5" /> Trình Chiếu 10 Slide
                      </button>
                    )}
                    {(isAdmin || featureFlags.enableStudentPicker) && (
                      <button
                        type="button"
                        onClick={() => setIsStudentPickerOpen(true)}
                        className="px-3 py-1.5 bg-rose-500 hover:bg-rose-400 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" /> Gọi Tên HS
                      </button>
                    )}
                    {(isAdmin || featureFlags.enableAssessmentSuite) && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('tab-assessment')}
                        className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-amber-200" /> Đề Thi &amp; TT27
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSaveCurrentWeekToCloud()}
                      className="px-3 py-1.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" /> Lưu Tuần {week}
                    </button>
                    {(isAdmin || featureFlags.enableDriveSync) && (
                      <button
                        type="button"
                        onClick={() => setIsBackupDriveOpen(true)}
                        className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5" /> Đồng bộ Drive
                      </button>
                    )}
                    {(isAdmin || featureFlags.enableAiMediaStudio) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMediaStudioMode('image');
                          setIsMediaStudioOpen(true);
                        }}
                        className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Tạo Ảnh/Video AI
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDraftBannerTitle(uiVisibility.bannerTitle);
                        setDraftBannerSubtitle(uiVisibility.bannerSubtitle);
                        setIsEditingBanner(true);
                      }}
                      className="px-2.5 py-1.5 bg-slate-900/35 hover:bg-slate-900/55 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Sửa Banner
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateUiVisibility({ showBanner: false })}
                      className="px-2.5 py-1.5 bg-slate-900/35 hover:bg-slate-900/55 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <EyeOff className="w-3 h-3" /> Ẩn banner
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active 6-Step Content */}
          {activeTab === 'tab-scan' && (
            <TabScan
              activeSubject={activeSubject}
              onImageExtracted={handleImageExtracted}
              onNavigateToGallery={() => setActiveTab('tab-img-library')}
              onAnalyzeVision={handleAnalyzeVision}
              onOpenSmartClean={handleOpenSmartClean}
              existingImages={subjectImages}
              canUseAiVision={isAdmin || featureFlags.enableAiVisionScan}
            />
          )}

          {activeTab === 'tab-img-library' && (
            <TabImageLibrary
              activeSubject={activeSubject}
              images={subjectImages}
              setImages={setImages}
              onOpenSelectCellModal={handleOpenSelectCellModal}
              onAnalyzeVision={handleAnalyzeVision}
              onOpenSmartClean={handleOpenSmartClean}
              showToast={showToast}
              onSyncSubjectImages={handleSyncSubjectImages}
              canUseAiVision={isAdmin || featureFlags.enableAiVisionScan}
            />
          )}

          {activeTab === 'tab-extract' && (
            <TabExtractSample
              activeSubject={activeSubject}
              schoolSettings={schoolSettings}
              currentMasterPlan={currentMasterPlan}
              setCurrentMasterPlan={setCurrentMasterPlan}
              userImages={subjectImages}
              tableConfig={tableConfig}
              onChangeTableConfig={handleChangeTableConfig}
              onApplyMasterToGenerator={(plan) => {
                setGrade(plan.grade);
                setLessonNum(plan.lessonNum + 1);
                setWeek(Math.min(35, plan.week + 1));
                setTopic(plan.topic);
                setTitle(plan.title);
                setLessonRows(JSON.parse(JSON.stringify(plan.rows)));
                setActiveTab('tab-generator');
                showToast(`Đã chuyển giáo án mẫu ${SUBJECTS_MAP[activeSubject].name} sang Trình sinh bài giảng!`);
              }}
              showToast={showToast}
              canCustomizeColumns={isAdmin || featureFlags.enableColumnCustomizer}
            />
          )}

          {activeTab === 'tab-library' && (
            <TabScenarioLibrary
              activeSubject={activeSubject}
              scenarios={subjectScenarios}
              setScenarios={setScenarios}
              onOpenAddModal={() => {
                setScenarioToEdit(null);
                setIsScenarioModalOpen(true);
              }}
              onEditScenario={(sc) => {
                setScenarioToEdit(sc);
                setIsScenarioModalOpen(true);
              }}
              onInsertToLesson={handleInsertScenarioToLesson}
              showToast={showToast}
            />
          )}

          {activeTab === 'tab-generator' && (
            <TabGenerator
              activeSubject={activeSubject}
              week={week}
              setWeek={setWeek}
              grade={grade}
              setGrade={setGrade}
              lessonNum={lessonNum}
              setLessonNum={setLessonNum}
              topic={topic}
              setTopic={setTopic}
              title={title}
              setTitle={setTitle}
              lessonRows={lessonRows}
              setLessonRows={setLessonRows}
              scenarios={subjectScenarios}
              images={subjectImages}
              currentMasterPlan={currentMasterPlan}
              tableConfig={tableConfig}
              onChangeTableConfig={handleChangeTableConfig}
              onSwitchToExport={handleSwitchToExportFromGenerator}
              onSwitchToMasterTemplate={() => setActiveTab('tab-extract')}
              showToast={showToast}
              onOpenImport={() => {
                if (isAdmin || featureFlags.enableLessonImport) {
                  setIsImportModalOpen(true);
                } else {
                  showToast('Tính năng Nhập file giáo án hiện đang được Quản trị viên khóa.');
                }
              }}
              onNavigateToScan={() => {
                setActiveTab('tab-scan');
                showToast(`Chuyển sang Quét & Bóc Tách SGK ${SUBJECTS_MAP[activeSubject].name}!`);
              }}
              onNavigateToLibrary={() => setActiveTab('tab-img-library')}
              canUseAiGenerator={isAdmin || featureFlags.enableAiLessonGenerator}
              canImportLesson={isAdmin || featureFlags.enableLessonImport}
              canCustomizeColumns={isAdmin || featureFlags.enableColumnCustomizer}
            />
          )}

          {activeTab === 'tab-export' && (
            <TabExportPrint
              activeSubject={activeSubject}
              week={week}
              grade={grade}
              lessonNum={lessonNum}
              topic={topic}
              title={title}
              lessonRows={lessonRows}
              schoolSettings={schoolSettings}
              onUpdateSchoolSettings={(newSettings) => {
                setSchoolSettings(newSettings);
                setAppStateDB('school_settings', newSettings);
              }}
              currentMasterPlan={currentMasterPlan}
              allMasterPlans={allMasterPlans}
              onUpdateMasterPlanItem={handleUpdateSingleMasterPlan}
              images={subjectImages}
              tableConfig={tableConfig}
              onChangeTableConfig={handleChangeTableConfig}
              showToast={showToast}
              onUpdateMasterPlan={(updated) => {
                setCurrentMasterPlan(updated);
                setLessonRows(JSON.parse(JSON.stringify(updated.rows)));
              }}
              onNavigateToLibrary={() => setActiveTab('tab-img-library')}
              onNavigateToScan={(targetGrade, lessonTitle) => {
                if (targetGrade) setGrade(targetGrade);
                if (lessonTitle) setTitle(lessonTitle);
                setActiveTab('tab-scan');
                showToast(`Chuyển sang Quét & Bóc Tách SGK${targetGrade ? ` Khối ${targetGrade}` : ''}!`);
              }}
              onChangeWeek={handleChangeWeek}
              onChangeGrade={handleChangeGrade}
              canExportWordPdf={isAdmin || featureFlags.enableWordPdfExport}
              canCustomizeColumns={isAdmin || featureFlags.enableColumnCustomizer}
              quotaBlockedReason={quotaBlockedReason}
              onRecordExport={() => {
                if (user) {
                  void recordUserUsageMetric(user, 'exportedCount', {
                    subject: activeSubject,
                    week,
                    currentTab: 'Xuất Word / In PDF',
                  }).then(() => loadCurrentUserProfile(user.uid).then((p) => p && setCurrentUserProfile(p)));
                }
              }}
            />
          )}

          {activeTab === 'tab-presentation' && (isAdmin || featureFlags.enablePresentationStudio) && (
            <TabPresentationStudio
              activeSubject={activeSubject}
              grade={grade}
              week={week}
              topic={topic}
              title={title}
              lessonRows={lessonRows}
              schoolSettings={schoolSettings}
              subjectImages={subjectImages}
              onOpenStudentPicker={() => {
                if (isAdmin || featureFlags.enableStudentPicker) setIsStudentPickerOpen(true);
              }}
              lastPickedStudent={lastPickedStudent}
              showToast={showToast}
              canUseAiSlides={isAdmin || featureFlags.enableAiSlideGenerator}
              canUseStudentPicker={isAdmin || featureFlags.enableStudentPicker}
            />
          )}

          {activeTab === 'tab-assessment' && (isAdmin || featureFlags.enableAssessmentSuite) && (
            <TabAssessmentSuite
              activeSubject={activeSubject}
              grade={grade}
              week={week}
              topic={topic}
              title={title}
              schoolSettings={schoolSettings}
              showToast={showToast}
              canUseAiExam={isAdmin || featureFlags.enableAiExamGenerator}
            />
          )}

          {activeTab === 'tab-about' && (
            <TabAboutGuideFeedback
              initialSection={portalSection}
              user={user}
              featureFlags={featureFlags}
              onSignInGoogle={handleSignInGoogle}
              onNavigateTab={setActiveTab}
              onOpenStudentPicker={() => {
                if (isAdmin || featureFlags.enableStudentPicker) setIsStudentPickerOpen(true);
              }}
              onOpenBackupDrive={() => {
                if (isAdmin || featureFlags.enableDriveSync) setIsBackupDriveOpen(true);
              }}
              showToast={showToast}
            />
          )}

          {/* Quiet Official Footer */}
          <footer className="mt-4 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-500 no-print">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold text-slate-700">Smart Plan 2.0</span>
              <span>·</span>
              <a
                href={OFFICIAL_SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-700 hover:underline"
              >
                {OFFICIAL_DOMAIN}
              </a>
              <span>·</span>
              <a
                href={`mailto:${OFFICIAL_ADMIN_EMAIL}`}
                className="hover:text-emerald-700 hover:underline"
              >
                {OFFICIAL_ADMIN_EMAIL}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => handleOpenPortalSection('about')}
                className="hover:text-emerald-700 font-semibold cursor-pointer"
              >
                Giới thiệu
              </button>
              <button
                type="button"
                onClick={() => handleOpenPortalSection('features')}
                className="hover:text-emerald-700 font-semibold cursor-pointer"
              >
                Tính năng
              </button>
              <button
                type="button"
                onClick={() => handleOpenPortalSection('guide')}
                className="hover:text-emerald-700 font-semibold cursor-pointer"
              >
                Hướng dẫn
              </button>
              <button
                type="button"
                onClick={() => handleOpenPortalSection('feedback')}
                className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
              >
                Góp ý &amp; Đánh giá sao
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Modals */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={schoolSettings}
        onSave={(newSettings) => {
          setSchoolSettings(newSettings);
          showToast('Đã lưu thông tin nhà trường và giáo viên!');
        }}
      />

      <SelectCellModal
        isOpen={isSelectCellModalOpen}
        onClose={() => {
          setIsSelectCellModalOpen(false);
          setImageToAttach(null);
        }}
        imageItem={imageToAttach}
        lessonRows={lessonRows}
        onConfirm={handleConfirmAttachImage}
      />

      <ScenarioModal
        isOpen={isScenarioModalOpen}
        onClose={() => {
          setIsScenarioModalOpen(false);
          setScenarioToEdit(null);
        }}
        scenarioToEdit={scenarioToEdit}
        onSave={handleSaveScenario}
        activeSubject={activeSubject}
      />

      <VisionAnalysisModal
        isOpen={isVisionModalOpen}
        onClose={() => {
          setIsVisionModalOpen(false);
          setVisionImage(null);
          setVisionResult(null);
        }}
        imageItem={visionImage}
        analysis={visionResult}
        lessonRows={lessonRows}
        onApplyToLesson={handleApplyVisionToLesson}
      />

      <ImportLessonModal
        isOpen={(isAdmin || featureFlags.enableLessonImport) && isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onLessonImported={handleLessonImported}
        showToast={showToast}
      />

      <SmartCleanModal
        isOpen={isSmartCleanOpen}
        onClose={() => {
          setIsSmartCleanOpen(false);
          setCleanImageTarget(null);
        }}
        imageItem={cleanImageTarget}
        onSaveCleanedImage={handleSaveCleanedImage}
        onSaveAsNewImage={handleImageExtracted}
        showToast={showToast}
      />

      {/* Kho Học Liệu Số 5 Môn */}
      <LearningResourcesModal
        isOpen={(isAdmin || featureFlags.enableLearningResources) && isResourcesModalOpen}
        onClose={() => setIsResourcesModalOpen(false)}
        activeSubject={activeSubject}
        images={images}
        onGoToImageLibrary={() => setActiveTab('tab-img-library')}
        onGoToScan={() => setActiveTab('tab-scan')}
        onOpenMediaStudio={
          isAdmin || featureFlags.enableAiMediaStudio
            ? (m) => {
                setMediaStudioMode(m);
                setIsMediaStudioOpen(true);
              }
            : undefined
        }
        showToast={showToast}
      />

      {/* Xưởng Sản Xuất Học Liệu Tạo Ảnh & Video AI */}
      <MediaStudioModal
        isOpen={(isAdmin || featureFlags.enableAiMediaStudio) && isMediaStudioOpen}
        onClose={() => setIsMediaStudioOpen(false)}
        initialMode={mediaStudioMode}
        activeSubject={activeSubject}
        grade={grade}
        lessonTitle={title}
        onSaveImageToLibrary={handleImageExtracted}
        onAttachImageToLesson={handleOpenSelectCellModal}
        showToast={showToast}
      />

      {/* Sao Lưu, Phục Hồi & Đồng Bộ Google Drive + Lưu Tuần Hiện Hành */}
      <BackupDriveModal
        isOpen={(isAdmin || featureFlags.enableDriveSync) && isBackupDriveOpen}
        onClose={() => setIsBackupDriveOpen(false)}
        user={user}
        onSignInGoogle={handleSignInGoogle}
        currentWeek={week}
        activeSubject={activeSubject}
        schoolSettings={schoolSettings}
        tableConfig={tableConfig}
        allMasterPlans={allMasterPlans}
        images={images}
        scenarios={scenarios}
        onSaveCurrentWeekToCloud={handleSaveCurrentWeekToCloud}
        onRestorePayload={handleRestoreBackupPayload}
        onLoadCloudPlan={(p) => {
          if (VALID_SUBJECTS.includes(p.subject)) {
            setActiveSubject(p.subject);
          }
          setWeek(p.week);
          setGrade(p.grade);
          setLessonNum(p.lessonNum);
          setTopic(p.topic);
          setTitle(p.title);
          setLessonRows(JSON.parse(JSON.stringify(p.rows)));
          setCurrentMasterPlan(p);
          setActiveTab('tab-export');
          showToast(`Đã mở giáo án Tuần ${p.week} (${SUBJECTS_MAP[p.subject]?.name || p.subject}) từ Cloud!`);
        }}
        onDriveSyncedMeta={(fileName) => {
          if (user) {
            void saveWorkspaceToCloud(user, {
              currentWeek: week,
              activeSubject,
              seasonTheme,
              schoolSettings,
              tableConfig,
              uiVisibility,
              lastDriveBackupAt: new Date().toISOString(),
              lastDriveFileName: fileName,
            }).catch(() => {});
          }
        }}
        showToast={showToast}
      />

      {/* Phòng Truyền Thông (STRICT ADMIN-ONLY) */}
      <MediaCommsModal
        isOpen={isAdmin && isMediaCommsOpen}
        onClose={() => setIsMediaCommsOpen(false)}
        activeSubject={activeSubject}
        week={week}
        grade={grade}
        lessonTitle={title}
        schoolSettings={schoolSettings}
        showToast={showToast}
      />

      {/* Trung Tâm Quản Trị PE SmartPlan 2.0 (STRICT ADMIN-ONLY + Zoom 100/115/130% cho mắt cận) */}
      <AdminPanelModal
        isOpen={isAdmin && isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        user={user}
        onSignInGoogle={handleSignInGoogle}
        adminUsers={adminUsers}
        adminLogs={adminLogs}
        isLoadingAdminStats={isLoadingAdminStats}
        onRefreshAdminStats={refreshAdminStats}
        featureFlags={featureFlags}
        onSaveFeatureFlags={handleSaveFeatureFlags}
        schoolSettings={schoolSettings}
        onSaveSchoolSettings={(next) => {
          setSchoolSettings(next);
          setAppStateDB('school_settings', next);
        }}
        images={images}
        scenarios={scenarios}
        allMasterPlans={allMasterPlans}
        tableConfig={tableConfig}
        currentWeek={week}
        onResetData={handleResetData}
        onImportBackup={handleRestoreBackupPayload}
        showToast={showToast}
      />

      {/* Trò Chơi Ngẫu Nhiên Gọi Tên Học Sinh (z-[60] hiển thị cả trên chế độ Trình Chiếu Toàn Màn Hình) */}
      <StudentPickerModal
        isOpen={(isAdmin || featureFlags.enableStudentPicker) && isStudentPickerOpen}
        onClose={() => setIsStudentPickerOpen(false)}
        defaultClassName={`Lớp ${grade}A1`}
        onStudentSelected={(studentName) => {
          setLastPickedStudent(studentName);
        }}
        showToast={showToast}
      />

      {/* Auth Diagnostic Modal (hiển thị rõ nguyên nhân & cách mở khóa tên miền Vercel trong Firebase) */}
      {authErrorDialog && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-amber-600 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="font-extrabold text-sm sm:text-base">{authErrorDialog.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAuthErrorDialog(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700">
              <p className="leading-relaxed">{authErrorDialog.message}</p>

              {authErrorDialog.needsAuthorizedDomain && authErrorDialog.currentHost && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <p className="text-xs font-extrabold text-amber-900">
                    Bước mở khóa tên miền trên Firebase Console (chỉ làm 1 lần):
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-amber-300">
                    <code className="text-xs font-bold text-slate-900">{authErrorDialog.currentHost}</code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(authErrorDialog.currentHost);
                        showToast(`Đã sao chép tên miền: ${authErrorDialog.currentHost}`);
                      }}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Sao chép
                    </button>
                  </div>
                  <ol className="text-xs text-amber-950 list-decimal pl-4 space-y-1">
                    <li>Bấm nút “Mở Firebase Console” bên dưới.</li>
                    <li>
                      Chọn thẻ <strong>Authorized domains</strong> → bấm <strong>Add domain</strong>.
                    </li>
                    <li>
                      Dán <strong>{authErrorDialog.currentHost}</strong> và bấm <strong>Add</strong>.
                    </li>
                    <li>Quay lại đây và bấm Đăng nhập bằng tài khoản Google của thầy/cô.</li>
                  </ol>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {authErrorDialog.needsAuthorizedDomain && (
                  <a
                    href={authErrorDialog.firebaseConsoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Mở Firebase Console
                  </a>
                )}
                {authErrorDialog.canTryRedirect && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthErrorDialog(null);
                      void signInWithGoogleRedirect(false);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Đăng nhập kiểu chuyển trang
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAuthErrorDialog(null);
                    void handleSignInGoogle();
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Thử đăng nhập lại
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Mobile Fixed Bottom Thumb Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={uiVisibility.sidebarOpen}
        onToggleSidebar={() => handleUpdateUiVisibility({ sidebarOpen: !uiVisibility.sidebarOpen })}
        canUsePresentation={isAdmin || featureFlags.enablePresentationStudio}
        canUseStudentPicker={isAdmin || featureFlags.enableStudentPicker}
        onOpenStudentPicker={() => {
          if (isAdmin || featureFlags.enableStudentPicker) setIsStudentPickerOpen(true);
        }}
      />
    </div>
  );
}
