import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  LessonTableConfig,
  SchoolSettings,
  SubjectId,
} from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';

export const OFFICIAL_DOMAIN = 'smartplan.pro.vn';
export const OFFICIAL_SITE_URL = 'https://smartplan.pro.vn';
export const OFFICIAL_PE_SITE_URL = 'https://pe.smartplan.pro.vn';
export const OFFICIAL_ADMIN_EMAIL = 'quantri@smartplan.pro.vn';
export const ADMIN_EMAIL = OFFICIAL_ADMIN_EMAIL;
export const ADMIN_EMAILS: readonly string[] = [
  'quantri@smartplan.pro.vn',
  'lehung840110@gmail.com',
];

// Single Firebase App instance shared by Auth, Firestore, and Google Drive OAuth
const app = initializeApp(firebaseConfig);

export const db = getFirestore(
  app,
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)'
);
export const auth = getAuth(app);

// In-memory ONLY OAuth access token for Google Drive (never persisted in localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
let cachedDriveTokenExpiry = 0;

export function getCachedDriveAccessToken(): string | null {
  if (!cachedDriveAccessToken) return null;
  if (Date.now() > cachedDriveTokenExpiry) {
    cachedDriveAccessToken = null;
    return null;
  }
  return cachedDriveAccessToken;
}

export function clearCachedDriveAccessToken(): void {
  cachedDriveAccessToken = null;
  cachedDriveTokenExpiry = 0;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore on initial boot
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type SeasonTheme = 'xuan' | 'ha' | 'thu' | 'dong';

export interface UiVisibilityConfig {
  sidebarOpen: boolean;
  sidebarPinned: boolean;
  showBanner: boolean;
  showSubjectBar: boolean;
  showColumnSelector: boolean;
  showQuickTools: boolean;
  bannerTitle: string;
  bannerSubtitle: string;
}

export const DEFAULT_UI_VISIBILITY: UiVisibilityConfig = {
  sidebarOpen: true,
  sidebarPinned: true,
  showBanner: true,
  showSubjectBar: true,
  showColumnSelector: true,
  showQuickTools: true,
  bannerTitle: 'Smart Plan 2.0 · Hệ Thống Soạn Giảng 5 Bộ Môn GDPT 2018',
  bannerSubtitle: 'Mẫu 2 cột CV 2345 chuẩn · Đồng bộ Cloud & Google Drive · Sản xuất học liệu Ảnh & Video AI',
};

export interface FeatureFlagsConfig {
  configVersion?: number;
  // Tính năng cơ bản (mặc định MỞ - 0 chi phí API)
  enableWordPdfExport: boolean;
  enableColumnCustomizer: boolean;
  enableLearningResources: boolean;
  enableStudentPicker: boolean;
  enforceWeeklyQuota: boolean;
  // Phân hệ mở rộng & đồng bộ (mặc định KHÓA - Admin mở khi cần)
  enablePresentationStudio: boolean;
  enableAssessmentSuite: boolean;
  enableDriveSync: boolean;
  enableLessonImport: boolean;
  // Công cụ AI tốn tài nguyên API (mặc định KHÓA tuyệt đối để chống thất thoát)
  enableAiMediaStudio: boolean;
  enableAiLessonGenerator: boolean;
  enableAiVisionScan: boolean;
  enableAiSlideGenerator: boolean;
  enableAiExamGenerator: boolean;
  defaultWeeklyLimit: number;
  maintenanceNotice: string;
}

export const BASIC_ONLY_FEATURE_FLAGS: FeatureFlagsConfig = {
  configVersion: 2,
  // Chỉ mở các tính năng cơ bản (không tốn tài nguyên AI / Cloud nặng)
  enableWordPdfExport: true,
  enableColumnCustomizer: true,
  enableLearningResources: true,
  enableStudentPicker: true,
  enforceWeeklyQuota: true,
  // Khóa mặc định các phân hệ nâng cao & toàn bộ công cụ tạo AI
  enablePresentationStudio: false,
  enableAssessmentSuite: false,
  enableDriveSync: false,
  enableLessonImport: false,
  enableAiMediaStudio: false,
  enableAiLessonGenerator: false,
  enableAiVisionScan: false,
  enableAiSlideGenerator: false,
  enableAiExamGenerator: false,
  defaultWeeklyLimit: 4,
  maintenanceNotice: '',
};

export const DEFAULT_FEATURE_FLAGS: FeatureFlagsConfig = { ...BASIC_ONLY_FEATURE_FLAGS };

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'admin' | 'teacher';
  schoolName?: string;
  phone?: string;
  adminNote?: string;
  isBlocked?: boolean;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  lastDeviceLabel?: string;
  loginCount: number;
  createdPlansCount: number;
  exportedCount: number;
  weeklyLimit: number;
  weeksUsed: number;
  currentTab?: string;
  activeDomain?: string;
  thankYouSent: boolean;
  thankYouSentAt?: string;
  hasReplied: boolean;
  isOnline: boolean;
  createdAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ActivityLogRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  eventType: 'login' | 'create_plan' | 'export_plan' | 'drive_sync' | 'save_week';
  deviceType: 'desktop' | 'mobile' | 'tablet';
  dateKey: string;
  subject?: string;
  week?: number;
  createdAt?: Timestamp | null;
}

export interface CloudWorkspaceState {
  ownerId: string;
  currentWeek: number;
  activeSubject: SubjectId;
  seasonTheme: SeasonTheme;
  schoolSettings?: SchoolSettings;
  tableConfig?: LessonTableConfig;
  uiVisibility?: UiVisibilityConfig;
  lastDriveBackupAt?: string;
  lastDriveFileName?: string;
  updatedAt?: Timestamp | null;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function isUserAdmin(user: User | null): boolean {
  if (!user || !user.email) return false;
  return isAdminEmail(user.email) && user.emailVerified;
}

export function detectDeviceInfo(): { deviceType: 'desktop' | 'mobile' | 'tablet'; label: string } {
  if (typeof navigator === 'undefined') {
    return { deviceType: 'desktop', label: 'Máy tính' };
  }
  const ua = navigator.userAgent || '';
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua);
  const isMobile = !isTablet && /Mobi|Android|iPhone|iPod/i.test(ua);
  const deviceType: 'desktop' | 'mobile' | 'tablet' = isTablet
    ? 'tablet'
    : isMobile
    ? 'mobile'
    : 'desktop';
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS/i.test(ua)
    ? 'macOS'
    : /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : 'Trình duyệt';
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : 'Web';
  return {
    deviceType,
    label: `${deviceType === 'mobile' ? 'Điện thoại' : deviceType === 'tablet' ? 'Máy tính bảng' : 'Máy tính'} · ${os} (${browser})`,
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface AuthErrorDiagnostic {
  code: string;
  title: string;
  message: string;
  needsAuthorizedDomain: boolean;
  canTryRedirect: boolean;
  currentHost: string;
  firebaseProjectId: string;
  firebaseConsoleUrl: string;
}

export function parseFirebaseAuthError(error: unknown): AuthErrorDiagnostic {
  const errObj = error as { code?: string; message?: string } | null;
  const code = errObj?.code || '';
  const rawMsg = errObj?.message || (error instanceof Error ? error.message : String(error));
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const projectId = firebaseConfig.projectId || 'spheric-palace-00z9n';
  const firebaseConsoleUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;

  if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      title: 'Tên miền Vercel chưa được cấp phép trong Firebase Authentication',
      message: `Tên miền "${currentHost}" chưa nằm trong danh sách Authorized domains của dự án Firebase (${projectId}). Hãy thêm "${currentHost}" vào Firebase Console -> Authentication -> Settings -> Authorized domains rồi đăng nhập lại.`,
      needsAuthorizedDomain: true,
      canTryRedirect: false,
      currentHost,
      firebaseProjectId: projectId,
      firebaseConsoleUrl,
    };
  }

  if (code === 'auth/popup-blocked' || rawMsg.includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      title: 'Trình duyệt đang chặn cửa sổ đăng nhập Google',
      message: 'Vui lòng cho phép cửa sổ bật lên (Pop-up) hoặc bấm nút "Đăng nhập kiểu chuyển trang" bên dưới.',
      needsAuthorizedDomain: false,
      canTryRedirect: true,
      currentHost,
      firebaseProjectId: projectId,
      firebaseConsoleUrl,
    };
  }

  if (code === 'auth/operation-not-allowed') {
    return {
      code: 'auth/operation-not-allowed',
      title: 'Chưa bật phương thức Google Sign-In trên Firebase',
      message: `Vào Firebase Console (${projectId}) -> Authentication -> Sign-in method và bật nhà cung cấp Google.`,
      needsAuthorizedDomain: false,
      canTryRedirect: false,
      currentHost,
      firebaseProjectId: projectId,
      firebaseConsoleUrl,
    };
  }

  return {
    code: code || 'auth/unknown',
    title: 'Đăng nhập Google chưa hoàn tất',
    message: rawMsg || 'Không thể kết nối xác thực Google lúc này. Vui lòng thử lại.',
    needsAuthorizedDomain: false,
    canTryRedirect: true,
    currentHost,
    firebaseProjectId: projectId,
    firebaseConsoleUrl,
  };
}

function buildGoogleProvider(includeDriveScope: boolean): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  if (includeDriveScope) {
    provider.addScope('https://www.googleapis.com/auth/drive.file');
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export async function signInWithGoogle(includeDriveScope = false): Promise<{
  user: User;
  driveAccessToken: string | null;
}> {
  const provider = buildGoogleProvider(includeDriveScope);
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken || null;
  if (accessToken && includeDriveScope) {
    cachedDriveAccessToken = accessToken;
    cachedDriveTokenExpiry = Date.now() + 50 * 60 * 1000;
  }
  return { user: result.user, driveAccessToken: accessToken };
}

export async function signInWithGoogleRedirect(includeDriveScope = false): Promise<void> {
  const provider = buildGoogleProvider(includeDriveScope);
  await signInWithRedirect(auth, provider);
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedDriveAccessToken = credential.accessToken;
      cachedDriveTokenExpiry = Date.now() + 50 * 60 * 1000;
    }
    return result.user;
  } catch (err) {
    console.warn('Redirect sign-in notice:', err);
    return null;
  }
}

export async function requestDriveAccessToken(): Promise<string> {
  const existing = getCachedDriveAccessToken();
  if (existing) return existing;
  const provider = buildGoogleProvider(true);
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Không nhận được quyền truy cập Google Drive. Vui lòng thử đăng nhập lại.');
  }
  cachedDriveAccessToken = token;
  cachedDriveTokenExpiry = Date.now() + 50 * 60 * 1000;
  return token;
}

export async function signOutGoogle(): Promise<void> {
  const uid = auth.currentUser?.uid;
  clearCachedDriveAccessToken();
  syncedSessionUids.clear();
  if (uid) {
    try {
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await updateDoc(userRef, {
          isOnline: false,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Ignore offline/sign-out race
    }
  }
  await signOut(auth);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

const syncedSessionUids = new Set<string>();

export async function syncUserProfileOnLogin(
  user: User,
  schoolName?: string,
  currentTab?: string
): Promise<UserProfileRecord | null> {
  if (!user.uid || !user.email || !user.emailVerified) return null;
  if (syncedSessionUids.has(user.uid)) return null;
  syncedSessionUids.add(user.uid);
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const device = detectDeviceInfo();
  const domain = typeof window !== 'undefined' ? window.location.hostname : 'smartplan';
  const admin = isUserAdmin(user);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const flags = await loadFeatureFlags();
      const teacherDefaultLimit = Math.min(12, Math.max(1, Number(flags.defaultWeeklyLimit) || 4));
      const newProfile = {
        uid: user.uid,
        email: user.email,
        displayName: (user.displayName || user.email.split('@')[0] || 'Giáo viên').slice(0, 120),
        photoURL: (user.photoURL || '').slice(0, 500),
        role: admin ? ('admin' as const) : ('teacher' as const),
        schoolName: (schoolName || '').slice(0, 160),
        deviceType: device.deviceType,
        lastDeviceLabel: device.label.slice(0, 160),
        loginCount: 1,
        createdPlansCount: 0,
        exportedCount: 0,
        weeklyLimit: admin ? 999 : teacherDefaultLimit,
        weeksUsed: 0,
        currentTab: (currentTab || 'Xem trước & In').slice(0, 80),
        activeDomain: domain.slice(0, 160),
        thankYouSent: false,
        hasReplied: false,
        isOnline: true,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newProfile);
      await logUserActivity(user, 'login');
      return {
        ...newProfile,
        createdAt: null,
        lastLoginAt: null,
        updatedAt: null,
      };
    } else {
      const existingData = snap.data() as UserProfileRecord;
      const nextLoginCount = (existingData.loginCount || 0) + 1;
      await updateDoc(userRef, {
        displayName: (existingData.displayName || user.displayName || 'Giáo viên').slice(0, 120),
        photoURL: (user.photoURL || existingData.photoURL || '').slice(0, 500),
        deviceType: device.deviceType,
        lastDeviceLabel: device.label.slice(0, 160),
        loginCount: nextLoginCount,
        currentTab: (currentTab || existingData.currentTab || 'Xem trước & In').slice(0, 80),
        activeDomain: domain.slice(0, 160),
        isOnline: true,
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await logUserActivity(user, 'login');
      return {
        ...existingData,
        loginCount: nextLoginCount,
        deviceType: device.deviceType,
        lastDeviceLabel: device.label,
        isOnline: true,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function logUserActivity(
  user: User,
  eventType: ActivityLogRecord['eventType'],
  meta?: { subject?: SubjectId; week?: number }
): Promise<void> {
  if (!user.uid || !user.email || !user.emailVerified) return;
  const device = detectDeviceInfo();
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `activityLogs/${logId}`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      email: user.email,
      displayName: (user.displayName || user.email.split('@')[0] || 'Giáo viên').slice(0, 120),
      eventType,
      deviceType: device.deviceType,
      dateKey: getTodayDateKey(),
      createdAt: serverTimestamp(),
    };
    if (meta?.subject) payload.subject = meta.subject;
    if (meta?.week && meta.week >= 1 && meta.week <= 35) payload.week = meta.week;
    await setDoc(doc(db, 'activityLogs', logId), payload);
  } catch (error) {
    console.warn('Activity log notice:', error);
  }
}

export async function recordUserUsageMetric(
  user: User,
  metric: 'createdPlansCount' | 'exportedCount',
  meta?: { subject?: SubjectId; week?: number; currentTab?: string; schoolName?: string }
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as UserProfileRecord;
    const updatePatch: Record<string, unknown> = {
      [metric]: (data[metric] || 0) + 1,
      isOnline: true,
      updatedAt: serverTimestamp(),
    };
    if (meta?.currentTab) updatePatch.currentTab = meta.currentTab.slice(0, 80);
    if (meta?.schoolName) updatePatch.schoolName = meta.schoolName.slice(0, 160);
    await updateDoc(ref, updatePatch);
    await logUserActivity(
      user,
      metric === 'createdPlansCount' ? 'create_plan' : 'export_plan',
      { subject: meta?.subject, week: meta?.week }
    );
  } catch (error) {
    console.warn('Usage metric sync notice:', path, error);
  }
}

export async function saveWorkspaceToCloud(
  user: User,
  payload: Omit<CloudWorkspaceState, 'ownerId' | 'updatedAt'>
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const path = `users/${user.uid}/workspace/state`;
  try {
    const ref = doc(db, 'users', user.uid, 'workspace', 'state');
    const cleanData: Record<string, unknown> = {
      ownerId: user.uid,
      currentWeek: Math.min(35, Math.max(1, Number(payload.currentWeek) || 10)),
      activeSubject: payload.activeSubject,
      seasonTheme: payload.seasonTheme,
      updatedAt: serverTimestamp(),
    };
    if (payload.schoolSettings) cleanData.schoolSettings = payload.schoolSettings;
    if (payload.tableConfig) cleanData.tableConfig = payload.tableConfig;
    if (payload.uiVisibility) cleanData.uiVisibility = payload.uiVisibility;
    if (payload.lastDriveBackupAt) cleanData.lastDriveBackupAt = payload.lastDriveBackupAt.slice(0, 64);
    if (payload.lastDriveFileName) cleanData.lastDriveFileName = payload.lastDriveFileName.slice(0, 200);
    await setDoc(ref, cleanData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadWorkspaceFromCloud(user: User): Promise<CloudWorkspaceState | null> {
  if (!user.uid) return null;
  const path = `users/${user.uid}/workspace/state`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'workspace', 'state'));
    if (!snap.exists()) return null;
    return snap.data() as CloudWorkspaceState;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Strip huge inline base64 blobs before saving lesson plan snapshot to Firestore (1MB doc limit)
function sanitizeRowsForFirestore(rows: MasterPlanItem['rows']) {
  return rows.slice(0, 40).map((r) => ({
    content: r.content || '',
    lvd: r.lvd || '',
    gv: r.gv || '',
    hs: r.hs || '',
    contentImgTitle: r.contentImgTitle || '',
    hsImgTitle: r.hsImgTitle || '',
    contentImgUrl: r.contentImgUrl && r.contentImgUrl.length < 4000 ? r.contentImgUrl : '',
    hsImgUrl: r.hsImgUrl && r.hsImgUrl.length < 4000 ? r.hsImgUrl : '',
  }));
}

export async function saveCurrentWeekPlanToCloud(
  user: User,
  plan: MasterPlanItem
): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const resolvedSubject: SubjectId = plan.subject || 'dao_duc';
  const planId = `${resolvedSubject}_k${plan.grade}_w${plan.week}_t${plan.lessonNum}`;
  const path = `users/${user.uid}/savedPlans/${planId}`;
  try {
    const ref = doc(db, 'users', user.uid, 'savedPlans', planId);
    const snap = await getDoc(ref);
    const baseData = {
      ownerId: user.uid,
      subject: resolvedSubject,
      grade: plan.grade,
      week: plan.week,
      lessonNum: plan.lessonNum,
      topic: (plan.topic || '').slice(0, 300),
      title: (plan.title || '').slice(0, 300),
      dateStr: (plan.dateRange || '').slice(0, 160),
      rows: sanitizeRowsForFirestore(plan.rows),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    await logUserActivity(user, 'save_week', { subject: resolvedSubject, week: plan.week });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSavedPlansFromCloud(
  user: User
): Promise<Array<MasterPlanItem & { cloudId: string }>> {
  if (!user.uid) return [];
  const path = `users/${user.uid}/savedPlans`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'savedPlans'),
      where('ownerId', '==', user.uid),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        cloudId: d.id,
        id: d.id,
        subject: data.subject,
        grade: data.grade,
        week: data.week,
        lessonNum: data.lessonNum,
        topic: data.topic,
        title: data.title,
        dateRange: data.dateStr || '',
        rows: Array.isArray(data.rows) ? data.rows : [],
      } as MasterPlanItem & { cloudId: string };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminDashboardData(): Promise<{
  users: UserProfileRecord[];
  logs: ActivityLogRecord[];
}> {
  const user = auth.currentUser;
  if (!user || !isUserAdmin(user)) {
    return { users: [], logs: [] };
  }
  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(200)));
    const users = usersSnap.docs.map((d) => d.data() as UserProfileRecord);

    const logsSnap = await getDocs(
      query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(500))
    );
    const logs = logsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ActivityLogRecord, 'id'>),
    }));

    return { users, logs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users|activityLogs');
  }
}

export async function loadFeatureFlags(): Promise<FeatureFlagsConfig> {
  const path = 'appConfig/featureFlags';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'featureFlags'));
    if (!snap.exists()) return DEFAULT_FEATURE_FLAGS;
    const raw = snap.data() as Partial<FeatureFlagsConfig>;
    // Upgrade legacy v1 docs (where all AI tools were open by default) to safe basic-only defaults
    if (Number(raw.configVersion || 0) < 2) {
      return {
        ...DEFAULT_FEATURE_FLAGS,
        defaultWeeklyLimit: Number(raw.defaultWeeklyLimit) || DEFAULT_FEATURE_FLAGS.defaultWeeklyLimit,
        maintenanceNotice: typeof raw.maintenanceNotice === 'string' ? raw.maintenanceNotice : '',
      };
    }
    return {
      ...DEFAULT_FEATURE_FLAGS,
      ...raw,
      configVersion: 2,
    };
  } catch (error) {
    console.warn('Feature flags load notice:', path, error);
    return DEFAULT_FEATURE_FLAGS;
  }
}

export async function saveFeatureFlags(flags: FeatureFlagsConfig): Promise<void> {
  const path = 'appConfig/featureFlags';
  try {
    await setDoc(doc(db, 'appConfig', 'featureFlags'), {
      configVersion: 2,
      enableWordPdfExport: Boolean(flags.enableWordPdfExport),
      enableColumnCustomizer: Boolean(flags.enableColumnCustomizer),
      enableLearningResources: Boolean(flags.enableLearningResources),
      enableStudentPicker: Boolean(flags.enableStudentPicker),
      enforceWeeklyQuota: Boolean(flags.enforceWeeklyQuota),
      enablePresentationStudio: Boolean(flags.enablePresentationStudio),
      enableAssessmentSuite: Boolean(flags.enableAssessmentSuite),
      enableDriveSync: Boolean(flags.enableDriveSync),
      enableLessonImport: Boolean(flags.enableLessonImport),
      enableAiMediaStudio: Boolean(flags.enableAiMediaStudio),
      enableAiLessonGenerator: Boolean(flags.enableAiLessonGenerator),
      enableAiVisionScan: Boolean(flags.enableAiVisionScan),
      enableAiSlideGenerator: Boolean(flags.enableAiSlideGenerator),
      enableAiExamGenerator: Boolean(flags.enableAiExamGenerator),
      defaultWeeklyLimit: Math.min(999, Math.max(1, Number(flags.defaultWeeklyLimit) || 4)),
      maintenanceNotice: (flags.maintenanceNotice || '').slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCurrentUserProfile(uid: string): Promise<UserProfileRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfileRecord;
  } catch (error) {
    console.warn('Load current user profile notice:', path, error);
    return null;
  }
}

export async function updateAdminUserFlags(
  targetUid: string,
  patch: Partial<
    Pick<
      UserProfileRecord,
      | 'displayName'
      | 'schoolName'
      | 'phone'
      | 'adminNote'
      | 'isBlocked'
      | 'thankYouSent'
      | 'thankYouSentAt'
      | 'hasReplied'
      | 'weeklyLimit'
      | 'weeksUsed'
    >
  >
): Promise<void> {
  const path = `users/${targetUid}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
    cleanPatch.displayName = patch.displayName.trim().slice(0, 120);
  }
  if (typeof patch.schoolName === 'string') {
    cleanPatch.schoolName = patch.schoolName.trim().slice(0, 160);
  }
  if (typeof patch.phone === 'string') {
    cleanPatch.phone = patch.phone.trim().slice(0, 32);
  }
  if (typeof patch.adminNote === 'string') {
    cleanPatch.adminNote = patch.adminNote.trim().slice(0, 400);
  }
  if (typeof patch.isBlocked === 'boolean') {
    cleanPatch.isBlocked = patch.isBlocked;
  }
  if (typeof patch.thankYouSent === 'boolean') {
    cleanPatch.thankYouSent = patch.thankYouSent;
  }
  if (typeof patch.thankYouSentAt === 'string') {
    cleanPatch.thankYouSentAt = patch.thankYouSentAt.slice(0, 64);
  }
  if (typeof patch.hasReplied === 'boolean') {
    cleanPatch.hasReplied = patch.hasReplied;
  }
  if (typeof patch.weeklyLimit === 'number' && !Number.isNaN(patch.weeklyLimit)) {
    cleanPatch.weeklyLimit = Math.min(9999, Math.max(1, Math.round(patch.weeklyLimit)));
  }
  if (typeof patch.weeksUsed === 'number' && !Number.isNaN(patch.weeksUsed)) {
    cleanPatch.weeksUsed = Math.min(9999, Math.max(0, Math.round(patch.weeksUsed)));
  }

  try {
    await updateDoc(doc(db, 'users', targetUid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type AppReviewCategory = 'rating' | 'feature' | 'bug' | 'support';
export type AppReviewSubject = SubjectId | 'all';

export interface AppReviewRecord {
  id: string;
  uid: string;
  authorName: string;
  roleLabel?: string;
  subject: AppReviewSubject;
  category: AppReviewCategory;
  rating: number;
  comment: string;
  isPublic: boolean;
  adminReply?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function fetchPublicAppReviews(maxCount = 50): Promise<AppReviewRecord[]> {
  const path = 'appReviews';
  try {
    const q = query(
      collection(db, 'appReviews'),
      where('isPublic', '==', true),
      limit(Math.min(100, Math.max(1, maxCount)))
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AppReviewRecord, 'id'>),
    }));
    items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
    return items;
  } catch (error) {
    console.warn('Load appReviews notice:', path, error);
    return [];
  }
}

export async function submitAppReview(
  user: User,
  input: {
    authorName: string;
    roleLabel?: string;
    subject: AppReviewSubject;
    category: AppReviewCategory;
    rating: number;
    comment: string;
  }
): Promise<AppReviewRecord> {
  if (!user.uid || !user.emailVerified) {
    throw new Error('Vui lòng đăng nhập bằng tài khoản Google đã xác minh để gửi đánh giá.');
  }
  const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `appReviews/${reviewId}`;
  const cleanAuthor = (input.authorName.trim() || user.displayName || 'Giáo viên Tiểu học').slice(0, 80);
  const cleanRole = (input.roleLabel || '').trim().slice(0, 80);
  const cleanRating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const cleanComment = input.comment.trim().slice(0, 1000);

  if (cleanComment.length < 3) {
    throw new Error('Vui lòng nhập nội dung góp ý hoặc đánh giá (tối thiểu 3 ký tự).');
  }

  const payload: Record<string, unknown> = {
    uid: user.uid,
    authorName: cleanAuthor,
    subject: input.subject,
    category: input.category,
    rating: cleanRating,
    comment: cleanComment,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanRole) {
    payload.roleLabel = cleanRole;
  }

  try {
    await setDoc(doc(db, 'appReviews', reviewId), payload);
    return {
      id: reviewId,
      uid: user.uid,
      authorName: cleanAuthor,
      roleLabel: cleanRole || undefined,
      subject: input.subject,
      category: input.category,
      rating: cleanRating,
      comment: cleanComment,
      isPublic: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyToAppReviewAsAdmin(reviewId: string, adminReply: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isUserAdmin(user)) {
    throw new Error('Chỉ Quản trị viên mới có quyền phản hồi đánh giá.');
  }
  const path = `appReviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'appReviews', reviewId), {
      adminReply: adminReply.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppReview(reviewId: string): Promise<void> {
  const path = `appReviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'appReviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
