export type SubjectId = 'am_nhac' | 'my_thuat' | 'lich_su' | 'tnxh' | 'dao_duc';
export type PrimaryGrade = 1 | 2 | 3 | 4 | 5;

export interface DiagramAttachment {
  id: string;
  url: string;
  title: string;
}

export type LessonColumnPreset = '2_col' | '3_col' | '4_col';

export interface LessonTableConfig {
  preset: LessonColumnPreset;
  showContentCol: boolean;   // Hiển thị cột Nội dung riêng (false = gộp ngang tiêu đề hoạt động ở mẫu 2 cột)
  showDurationCol: boolean;  // Hiển thị cột Thời lượng riêng (false = ghi thời lượng ngay trong tiêu đề hoạt động)
  showDiagramInHs: boolean;  // Hiển thị Sơ đồ tổ chức ở cột HS (false mặc định theo mẫu 2 cột)
  showSgkImageInGv: boolean; // Hiển thị Hình ảnh SGK trực tiếp trong cột GV / Nội dung (true mặc định)
}

export const DEFAULT_LESSON_TABLE_CONFIG: LessonTableConfig = {
  preset: '2_col',
  showContentCol: false,
  showDurationCol: false,
  showDiagramInHs: false,
  showSgkImageInGv: true,
};

export interface LessonRow {
  content: string;
  objective?: string; // Mục tiêu hoạt động (hiển thị ngay dưới tên hoạt động ở mẫu 2 cột)
  lvd: string; // Thời lượng / Lượng vận động (ví dụ: 5 phút)
  gv: string;  // Hoạt động của GV
  hs: string;  // Hoạt động của HS
  contentImgUrl?: string;
  contentImgTitle?: string;
  hsImgUrl?: string;
  hsImgTitle?: string;
  hsImages?: DiagramAttachment[]; // Cho phép gắn nhiều sơ đồ khi bật tùy chọn Sơ đồ
}

export interface ExtractedLessonData {
  id: string;
  subject?: SubjectId;
  grade: number;
  lessonNum: number;
  week: number;
  topic: string;
  title: string;
  rows: LessonRow[];
}

export interface ScenarioItem {
  id: string;
  subject?: SubjectId;
  title: string;
  category: 'Động tác mới' | 'Luyện tập' | 'Trò chơi' | 'Mở đầu' | 'Tích hợp' | 'Hồi tĩnh' | 'Vận dụng';
  grade: string; // "1", "2", "3", "4", "5", "Chung"
  content?: string; // Cột 1: Nội dung chi tiết
  lvd: string;     // Cột 2: Thời lượng / LVĐ
  gv: string;      // Cột 3: Hoạt động của GV
  hs: string;      // Cột 4: Hoạt động của HS
}

export interface WeeklyMasterScheduleRow {
  id?: string;
  subject?: SubjectId;
  dayOfWeek: string;        // e.g. "Thứ 2"
  session?: string;         // "Sáng" | "Chiều"
  period: number;           // Tiết trong buổi: 1, 2, 3, 4
  className?: string;       // Lớp: "1A4", "3A1", "5A1"
  classRoom?: string;       // Alias lớp học
  grade: PrimaryGrade;      // Khối lớp: 1, 2, 3, 4, 5
  lessonTitle: string;      // Bài học
  ppct: number;             // Tiết PPCT
  integrationNotes: string; // ND Tích hợp / Điều chỉnh
  equipment: string;        // ĐDDH
}

export type ImageCategory = 'dong_tac' | 'tap_luyen' | 'tro_choi' | 'van_dung' | 'khoi_dong' | 'tro_choi_khoi_dong';
export type SubFolderType = 'kyThuat' | 'luyenTap' | 'vanDung' | 'khoiDong' | 'troChoi' | 'troChoiKhoiDong';

export interface SgkImageItem {
  id: string;
  subject?: SubjectId;
  title: string;
  grade: string; // "1", "2", "3", "4", "5"
  topicId?: string;
  topicTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  folder?: SubFolderType;
  page: number;
  category: ImageCategory;
  imgUrl: string;
  caption: string;
  selected?: boolean;
  createdAt?: number;
}

export interface SchoolSettings {
  schoolName: string;
  departmentName: string;
  teacherName: string;
  schoolYear: string;
  approverPrincipal: string;
  approverHead: string;
}

export interface PpctItem {
  id: string;
  subject?: SubjectId;
  grade: PrimaryGrade;
  week: number;
  period: number; // 1 to 70
  topic: string;
  lessonTitle: string;
  integrationNotes?: string;
  equipment?: string;
}

export interface PpctAuditResult {
  grade: PrimaryGrade;
  week: number;
  period: number;
  scheduledTitle: string;
  ppctTitle: string;
  scheduledClassName: string;
  dayOfWeek: string;
  isMatch: boolean;
  differenceNote?: string;
}
