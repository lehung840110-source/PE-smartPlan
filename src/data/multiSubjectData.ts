import {
  LessonRow,
  PrimaryGrade,
  ScenarioItem,
  SchoolSettings,
  SgkImageItem,
  SubjectId,
  WeeklyMasterScheduleRow
} from '../types/gdtc';
import { MasterPlanItem } from './masterTemplateTuan8';

import imgAmNhac from '../assets/images/sgk_am_nhac_hat_nhac_cu_1797636887341.jpg';
import imgMyThuat from '../assets/images/sgk_my_thuat_ve_tranh_1797636888732.jpg';
import imgLichSu from '../assets/images/sgk_lich_su_den_hung_1797636887952.jpg';
import imgTnxh from '../assets/images/sgk_tnxh_gia_dinh_thien_nhien_1797636889910.jpg';
import imgDaoDuc from '../assets/images/sgk_dao_duc_chao_co_chia_se_1797636889972.jpg';

export interface SubjectConfig {
  id: SubjectId;
  name: string;
  shortName: string;
  fullOfficialName: string;
  tagline: string;
  grades: PrimaryGrade[];
  defaultGrade: PrimaryGrade;
  periodsPerWeekPerGrade: number;
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  accentBorder: string;
  accentSoftBg: string;
  col1Label: string;
  col2Label: string;
  col3Label: string;
  col4Label: string;
  folderLabels: {
    khoiDong: string;
    kyThuat: string;
    luyenTap: string;
    vanDung: string;
  };
  categoryLabels: {
    tro_choi_khoi_dong: string;
    dong_tac: string;
    tap_luyen: string;
    tro_choi: string;
    van_dung: string;
  };
  scenarioCategories: ScenarioItem['category'][];
  competencyLabels: {
    comp1: string;
    comp2: string;
    comp3: string;
  };
  defaultLocation: string;
  defaultEquipGv: string;
  defaultEquipHs: string;
  heroImage: string;
}

export interface SubjectLessonSubItem {
  name: string;
  page: number;
  desc: string;
}

export interface SubjectCurriculumFolder {
  id: string;
  subject: SubjectId;
  grade: PrimaryGrade;
  topic: string;
  lessonName: string;
  weekRange: string;
  startPage: number;
  endPage: number;
  keyActivities: string[];
  subItems: SubjectLessonSubItem[];
  defaultPageImages?: Record<number, string>;
}

export interface SubjectCurriculumRule {
  subject: SubjectId;
  grade: PrimaryGrade;
  week: number;
  ppct: number;
  topic: string;
  cleanTitle: string;
  focusActivity: string;
  warmupActivity: string;
  practiceActivity: string;
  applyActivity: string;
  digitalCode: string;
  digitalNote: string;
  lifeSkillsNote: string;
  envNote: string;
  equipment: string;
  disabledStudentsNote: string;
}

export interface SubjectAuditCheckItem {
  grade: PrimaryGrade;
  ppct: number;
  expectedTitle: string;
  currentTitle: string;
  expectedWarmup: string;
  expectedPractice: string;
  titleMatches: boolean;
  hasVisuals: boolean;
  hasDisabledNote: boolean;
  status: 'synced' | 'mismatch';
}

export interface SubjectAuditReport {
  overallSyncRate: number;
  totalChecks: number;
  passedChecks: number;
  items: SubjectAuditCheckItem[];
}

function makeDiagramSvg(
  title: string,
  subtitle: string,
  accent: string,
  softBg: string,
  bodySvg: string
): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="210" viewBox="0 0 360 210">
    <rect width="360" height="210" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <rect x="0" y="0" width="360" height="36" rx="12" fill="${softBg}"/>
    <rect x="0" y="24" width="360" height="12" fill="${softBg}"/>
    <line x1="0" y1="36" x2="360" y2="36" stroke="#e2e8f0" stroke-width="1"/>
    <text x="180" y="23" font-family="sans-serif" font-size="12" font-weight="700" fill="${accent}" text-anchor="middle">${esc(title)}</text>
    ${bodySvg}
    <text x="180" y="198" font-family="sans-serif" font-size="10" font-weight="600" fill="#475569" text-anchor="middle">${esc(subtitle)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SUBJECT_CLASSROOM_DIAGRAMS: Record<SubjectId, { main: string; group: string; activity: string }> = {
  am_nhac: {
    main: makeDiagramSvg(
      'Sơ đồ tổ chức hát & gõ đệm (Chữ U)',
      'GV đệm đàn/nhạc ở trung tâm · HS ngồi bán nguyệt dễ quan sát',
      '#be123c',
      '#fff1f2',
      `
        <rect x="135" y="48" width="90" height="24" rx="6" fill="#be123c"/>
        <text x="180" y="64" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">GV · Đàn / Loa</text>
        <path d="M 65 95 Q 180 170 295 95" fill="none" stroke="#fda4af" stroke-width="16" stroke-linecap="round"/>
        <g fill="#1e293b">
          <circle cx="72" cy="99" r="6"/><circle cx="102" cy="122" r="6"/><circle cx="140" cy="136" r="6"/>
          <circle cx="180" cy="141" r="6"/><circle cx="220" cy="136" r="6"/><circle cx="258" cy="122" r="6"/><circle cx="288" cy="99" r="6"/>
        </g>
        <text x="180" y="168" font-family="sans-serif" font-size="9.5" fill="#9f1239" font-weight="600" text-anchor="middle">Hàng bán nguyệt: Hát kết hợp gõ thanh phách</text>
      `
    ),
    group: makeDiagramSvg(
      'Mẫu tiết tấu nhịp 2/4 (Thanh phách)',
      'Thực hành gõ đệm theo phách mạnh - nhẹ theo nhóm đôi',
      '#be123c',
      '#fff1f2',
      `
        <line x1="36" y1="90" x2="324" y2="90" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="36" y1="104" x2="324" y2="104" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="36" y1="118" x2="324" y2="118" stroke="#94a3b8" stroke-width="1.5"/>
        <text x="46" y="114" font-family="serif" font-size="22" font-weight="700" fill="#be123c">2/4</text>
        <g fill="#0f172a">
          <ellipse cx="110" cy="104" rx="7" ry="5"/><line x1="117" y1="104" x2="117" y2="68" stroke="#0f172a" stroke-width="2"/>
          <ellipse cx="160" cy="104" rx="7" ry="5"/><line x1="167" y1="104" x2="167" y2="68" stroke="#0f172a" stroke-width="2"/>
          <line x1="190" y1="84" x2="190" y2="124" stroke="#475569" stroke-width="2"/>
          <ellipse cx="225" cy="104" rx="7" ry="5"/><line x1="232" y1="104" x2="232" y2="68" stroke="#0f172a" stroke-width="2"/>
          <ellipse cx="275" cy="104" rx="7" ry="5"/><line x1="282" y1="104" x2="282" y2="68" stroke="#0f172a" stroke-width="2"/>
        </g>
        <text x="110" y="146" font-family="sans-serif" font-size="10" font-weight="700" fill="#be123c" text-anchor="middle">Mạnh (X)</text>
        <text x="160" y="146" font-family="sans-serif" font-size="10" fill="#475569" text-anchor="middle">Nhẹ (o)</text>
        <text x="225" y="146" font-family="sans-serif" font-size="10" font-weight="700" fill="#be123c" text-anchor="middle">Mạnh (X)</text>
        <text x="275" y="146" font-family="sans-serif" font-size="10" fill="#475569" text-anchor="middle">Nhẹ (o)</text>
      `
    ),
    activity: makeDiagramSvg(
      'Biểu diễn nối tiếp theo 4 tổ',
      'Thi đua hát kết hợp vận động phụ họa giữa các nhóm',
      '#be123c',
      '#fff1f2',
      `
        <rect x="34" y="64" width="66" height="74" rx="8" fill="#ffe4e6" stroke="#fb7185"/>
        <text x="67" y="105" font-family="sans-serif" font-size="11" font-weight="700" fill="#9f1239" text-anchor="middle">Tổ 1</text>
        <rect x="112" y="64" width="66" height="74" rx="8" fill="#ffe4e6" stroke="#fb7185"/>
        <text x="145" y="105" font-family="sans-serif" font-size="11" font-weight="700" fill="#9f1239" text-anchor="middle">Tổ 2</text>
        <rect x="190" y="64" width="66" height="74" rx="8" fill="#ffe4e6" stroke="#fb7185"/>
        <text x="223" y="105" font-family="sans-serif" font-size="11" font-weight="700" fill="#9f1239" text-anchor="middle">Tổ 3</text>
        <rect x="268" y="64" width="66" height="74" rx="8" fill="#ffe4e6" stroke="#fb7185"/>
        <text x="301" y="105" font-family="sans-serif" font-size="11" font-weight="700" fill="#9f1239" text-anchor="middle">Tổ 4</text>
      `
    )
  },
  my_thuat: {
    main: makeDiagramSvg(
      'Sơ đồ lớp học Thực hành Tạo hình & Triển lãm',
      '4 cụm bàn nhóm thực hành sáng tạo · Bảng trưng bày sản phẩm phía trước',
      '#7c3aed',
      '#f5f3ff',
      `
        <rect x="70" y="46" width="220" height="22" rx="5" fill="#7c3aed"/>
        <text x="180" y="61" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">GÓC TRƯNG BÀY &amp; CHIA SẺ SẢN PHẨM</text>
        <rect x="52" y="88" width="110" height="36" rx="6" fill="#ede9fe" stroke="#a78bfa"/>
        <text x="107" y="110" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">Nhóm 1 (4-6 HS)</text>
        <rect x="198" y="88" width="110" height="36" rx="6" fill="#ede9fe" stroke="#a78bfa"/>
        <text x="253" y="110" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">Nhóm 2 (4-6 HS)</text>
        <rect x="52" y="136" width="110" height="36" rx="6" fill="#ede9fe" stroke="#a78bfa"/>
        <text x="107" y="158" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">Nhóm 3 (4-6 HS)</text>
        <rect x="198" y="136" width="110" height="36" rx="6" fill="#ede9fe" stroke="#a78bfa"/>
        <text x="253" y="158" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">Nhóm 4 (4-6 HS)</text>
      `
    ),
    group: makeDiagramSvg(
      'Bảng Màu Cơ Bản & Phối Màu Nóng - Lạnh',
      'Minh họa trực quan 3 màu cơ bản (Đỏ, Vàng, Lam) và cặp màu tương phản',
      '#7c3aed',
      '#f5f3ff',
      `
        <circle cx="110" cy="108" r="30" fill="#ef4444" fill-opacity="0.85"/>
        <circle cx="180" cy="108" r="30" fill="#eab308" fill-opacity="0.85"/>
        <circle cx="250" cy="108" r="30" fill="#2563eb" fill-opacity="0.85"/>
        <text x="110" y="112" font-family="sans-serif" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">ĐỎ</text>
        <text x="180" y="112" font-family="sans-serif" font-size="11" font-weight="700" fill="#1e293b" text-anchor="middle">VÀNG</text>
        <text x="250" y="112" font-family="sans-serif" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">LAM</text>
        <text x="180" y="164" font-family="sans-serif" font-size="10" font-weight="600" fill="#5b21b6" text-anchor="middle">Chấm · Nét · Hình · Mảng · Màu sắc</text>
      `
    ),
    activity: makeDiagramSvg(
      'Quy trình 4 bước sáng tạo sản phẩm Mĩ thuật',
      '1. Quan sát → 2. Phác hình → 3. Vẽ màu/Tạo khối → 4. Trưng bày',
      '#7c3aed',
      '#f5f3ff',
      `
        <rect x="20" y="88" width="72" height="44" rx="8" fill="#ede9fe" stroke="#8b5cf6"/>
        <text x="56" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">1. Quan sát</text>
        <rect x="104" y="88" width="72" height="44" rx="8" fill="#ede9fe" stroke="#8b5cf6"/>
        <text x="140" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">2. Phác hình</text>
        <rect x="188" y="88" width="72" height="44" rx="8" fill="#ede9fe" stroke="#8b5cf6"/>
        <text x="224" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#5b21b6" text-anchor="middle">3. Tạo màu</text>
        <rect x="272" y="88" width="72" height="44" rx="8" fill="#7c3aed"/>
        <text x="308" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">4. Chia sẻ</text>
      `
    )
  },
  lich_su: {
    main: makeDiagramSvg(
      'Sơ đồ Trạm Khám Phá Lược Đồ & Tư Liệu',
      'Học sinh luân chuyển đọc lược đồ, trục thời gian và báo cáo nhóm',
      '#b45309',
      '#fffbeb',
      `
        <rect x="44" y="54" width="124" height="50" rx="8" fill="#fef3c7" stroke="#d97706"/>
        <text x="106" y="76" font-family="sans-serif" font-size="10" font-weight="700" fill="#92400e" text-anchor="middle">Trạm 1: Bản đồ / Vị trí</text>
        <text x="106" y="92" font-family="sans-serif" font-size="9" fill="#b45309" text-anchor="middle">Xác định địa danh</text>
        <rect x="192" y="54" width="124" height="50" rx="8" fill="#fef3c7" stroke="#d97706"/>
        <text x="254" y="76" font-family="sans-serif" font-size="10" font-weight="700" fill="#92400e" text-anchor="middle">Trạm 2: Tư liệu Lịch sử</text>
        <text x="254" y="92" font-family="sans-serif" font-size="9" fill="#b45309" text-anchor="middle">Sự kiện &amp; Nhân vật</text>
        <rect x="96" y="122" width="168" height="44" rx="8" fill="#b45309"/>
        <text x="180" y="148" font-family="sans-serif" font-size="10.5" font-weight="700" fill="#ffffff" text-anchor="middle">Báo cáo tổng hợp &amp; Rút ra bài học</text>
      `
    ),
    group: makeDiagramSvg(
      'Trục Thời Gian Các Triều Đại & Sự Kiện',
      'Khung hệ thống hóa mốc lịch sử trọng tâm Tiểu học (Khối 4 - 5)',
      '#b45309',
      '#fffbeb',
      `
        <line x1="34" y1="112" x2="326" y2="112" stroke="#b45309" stroke-width="3"/>
        <polygon points="326,106 338,112 326,118" fill="#b45309"/>
        <circle cx="72" cy="112" r="7" fill="#d97706"/>
        <text x="72" y="94" font-family="sans-serif" font-size="9.5" font-weight="700" fill="#92400e" text-anchor="middle">Văn Lang</text>
        <text x="72" y="136" font-family="sans-serif" font-size="8.5" fill="#475569" text-anchor="middle">Vua Hùng</text>
        <circle cx="152" cy="112" r="7" fill="#d97706"/>
        <text x="152" y="94" font-family="sans-serif" font-size="9.5" font-weight="700" fill="#92400e" text-anchor="middle">Năm 938</text>
        <text x="152" y="136" font-family="sans-serif" font-size="8.5" fill="#475569" text-anchor="middle">Bạch Đằng</text>
        <circle cx="232" cy="112" r="7" fill="#d97706"/>
        <text x="232" y="94" font-family="sans-serif" font-size="9.5" font-weight="700" fill="#92400e" text-anchor="middle">Năm 1010</text>
        <text x="232" y="136" font-family="sans-serif" font-size="8.5" fill="#475569" text-anchor="middle">Thăng Long</text>
        <circle cx="300" cy="112" r="7" fill="#d97706"/>
        <text x="300" y="94" font-family="sans-serif" font-size="9.5" font-weight="700" fill="#92400e" text-anchor="middle">Hiện đại</text>
        <text x="300" y="136" font-family="sans-serif" font-size="8.5" fill="#475569" text-anchor="middle">1945 - Nay</text>
      `
    ),
    activity: makeDiagramSvg(
      'Thảo luận cặp đôi & Báo cáo trước lớp',
      'Kỹ thuật Khăn trải bàn: Ý kiến cá nhân → Thống nhất nhóm',
      '#b45309',
      '#fffbeb',
      `
        <rect x="92" y="56" width="176" height="114" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <rect x="136" y="88" width="88" height="50" rx="6" fill="#ffffff" stroke="#b45309" stroke-width="1.5"/>
        <text x="180" y="116" font-family="sans-serif" font-size="10" font-weight="700" fill="#92400e" text-anchor="middle">Ý kiến chung</text>
        <text x="180" y="75" font-family="sans-serif" font-size="9" fill="#78350f" text-anchor="middle">HS 1</text>
        <text x="180" y="156" font-family="sans-serif" font-size="9" fill="#78350f" text-anchor="middle">HS 3</text>
        <text x="114" y="116" font-family="sans-serif" font-size="9" fill="#78350f" text-anchor="middle">HS 4</text>
        <text x="246" y="116" font-family="sans-serif" font-size="9" fill="#78350f" text-anchor="middle">HS 2</text>
      `
    )
  },
  tnxh: {
    main: makeDiagramSvg(
      'Sơ đồ Khám Phá Tự Nhiên & Xã Hội (Nhóm 4)',
      'Quan sát vật thật / tranh ảnh SGK → Ghi phiếu học tập → Chia sẻ',
      '#047857',
      '#ecfdf5',
      `
        <rect x="128" y="46" width="104" height="22" rx="6" fill="#047857"/>
        <text x="180" y="61" font-family="sans-serif" font-size="9.5" font-weight="700" fill="#ffffff" text-anchor="middle">Bàn vật mẫu / Tranh</text>
        <circle cx="96" cy="126" r="34" fill="#d1fae5" stroke="#10b981" stroke-width="1.5"/>
        <text x="96" y="129" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">Nhóm A</text>
        <circle cx="180" cy="126" r="34" fill="#d1fae5" stroke="#10b981" stroke-width="1.5"/>
        <text x="180" y="129" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">Nhóm B</text>
        <circle cx="264" cy="126" r="34" fill="#d1fae5" stroke="#10b981" stroke-width="1.5"/>
        <text x="264" y="129" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">Nhóm C</text>
      `
    ),
    group: makeDiagramSvg(
      'Sơ đồ Thế Hệ Trong Gia Đình & Môi Trường',
      'Minh họa nhánh kết nối giữa các thành viên và môi trường sống xanh',
      '#047857',
      '#ecfdf5',
      `
        <rect x="130" y="50" width="100" height="28" rx="6" fill="#a7f3d0" stroke="#059669"/>
        <text x="180" y="68" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">Ông · Bà</text>
        <line x1="180" y1="78" x2="180" y2="98" stroke="#059669" stroke-width="2"/>
        <rect x="130" y="98" width="100" height="28" rx="6" fill="#6ee7b7" stroke="#059669"/>
        <text x="180" y="116" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">Bố · Mẹ</text>
        <line x1="180" y1="126" x2="180" y2="144" stroke="#059669" stroke-width="2"/>
        <rect x="115" y="144" width="130" height="28" rx="6" fill="#047857"/>
        <text x="180" y="162" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">Anh / Chị / Em</text>
      `
    ),
    activity: makeDiagramSvg(
      'Chu trình Thực hành Quan sát & An toàn',
      'Nhận diện tình huống → Phòng tránh rủi ro → Bảo vệ sức khỏe',
      '#047857',
      '#ecfdf5',
      `
        <rect x="28" y="88" width="90" height="44" rx="8" fill="#d1fae5" stroke="#10b981"/>
        <text x="73" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">1. Quan sát</text>
        <rect x="135" y="88" width="90" height="44" rx="8" fill="#d1fae5" stroke="#10b981"/>
        <text x="180" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#065f46" text-anchor="middle">2. Nhận diện</text>
        <rect x="242" y="88" width="90" height="44" rx="8" fill="#047857"/>
        <text x="287" y="114" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">3. Thực hành</text>
      `
    )
  },
  dao_duc: {
    main: makeDiagramSvg(
      'Sơ đồ Sân Khấu Đóng Vai Xử Lí Tình Huống',
      'Khu vực diễn tiểu phẩm phía trên · Lớp quan sát và góp ý hành vi',
      '#0369a1',
      '#f0f9ff',
      `
        <rect x="86" y="48" width="188" height="44" rx="10" fill="#0369a1"/>
        <text x="180" y="68" font-family="sans-serif" font-size="10.5" font-weight="700" fill="#ffffff" text-anchor="middle">SÂN KHẤU ĐÓNG VAI</text>
        <text x="180" y="83" font-family="sans-serif" font-size="9" fill="#bae6fd" text-anchor="middle">Nhóm xử lí tình huống đạo đức</text>
        <g fill="#0284c7">
          <circle cx="76" cy="128" r="6"/><circle cx="116" cy="128" r="6"/><circle cx="156" cy="128" r="6"/><circle cx="204" cy="128" r="6"/><circle cx="244" cy="128" r="6"/><circle cx="284" cy="128" r="6"/>
          <circle cx="96" cy="154" r="6"/><circle cx="136" cy="154" r="6"/><circle cx="180" cy="154" r="6"/><circle cx="224" cy="154" r="6"/><circle cx="264" cy="154" r="6"/>
        </g>
      `
    ),
    group: makeDiagramSvg(
      'Quy Trình 3 Bước Xử Lí Tình Huống Đạo Đức',
      'Đồng cảm → Lựa chọn hành vi đúng → Cam kết thực hiện hằng ngày',
      '#0369a1',
      '#f0f9ff',
      `
        <rect x="24" y="84" width="96" height="50" rx="8" fill="#e0f2fe" stroke="#38bdf8"/>
        <text x="72" y="106" font-family="sans-serif" font-size="10" font-weight="700" fill="#0c4a6e" text-anchor="middle">1. Nhận diện</text>
        <text x="72" y="122" font-family="sans-serif" font-size="8.5" fill="#0369a1" text-anchor="middle">Đúng / Chưa đúng</text>
        <rect x="132" y="84" width="96" height="50" rx="8" fill="#e0f2fe" stroke="#38bdf8"/>
        <text x="180" y="106" font-family="sans-serif" font-size="10" font-weight="700" fill="#0c4a6e" text-anchor="middle">2. Thảo luận</text>
        <text x="180" y="122" font-family="sans-serif" font-size="8.5" fill="#0369a1" text-anchor="middle">Đề xuất cách ứng xử</text>
        <rect x="240" y="84" width="96" height="50" rx="8" fill="#0369a1"/>
        <text x="288" y="106" font-family="sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">3. Hành động</text>
        <text x="288" y="122" font-family="sans-serif" font-size="8.5" fill="#bae6fd" text-anchor="middle">Vận dụng thực tế</text>
      `
    ),
    activity: makeDiagramSvg(
      'Vòng Tròn Chia Sẻ & Tự Đánh Giá',
      'Học sinh chia sẻ việc tốt đã làm và gửi lời khen tới bạn bè',
      '#0369a1',
      '#f0f9ff',
      `
        <circle cx="180" cy="112" r="52" fill="#e0f2fe" stroke="#0284c7" stroke-width="2" stroke-dasharray="5,4"/>
        <text x="180" y="108" font-family="sans-serif" font-size="10.5" font-weight="700" fill="#0c4a6e" text-anchor="middle">VÒNG TRÒN</text>
        <text x="180" y="124" font-family="sans-serif" font-size="9.5" fill="#0369a1" text-anchor="middle">Lắng nghe &amp; Sẻ chia</text>
      `
    )
  }
};

export const SUBJECTS_LIST: SubjectConfig[] = [
  {
    id: 'am_nhac',
    name: 'Âm nhạc',
    shortName: 'Âm nhạc',
    fullOfficialName: 'Môn Âm nhạc',
    tagline: 'Hát · Đọc nhạc · Nhạc cụ · Thường thức âm nhạc chuẩn GDPT 2018',
    grades: [1, 2, 3, 4, 5],
    defaultGrade: 1,
    periodsPerWeekPerGrade: 1,
    accentBg: 'bg-rose-600',
    accentBgHover: 'hover:bg-rose-700',
    accentText: 'text-rose-700',
    accentBorder: 'border-rose-200',
    accentSoftBg: 'bg-rose-50',
    col1Label: '1. Nội Dung / Hoạt Động Âm Nhạc',
    col2Label: '2. Thời Lượng',
    col3Label: '3. Hoạt Động Của Giáo Viên',
    col4Label: '4. Hoạt Động Của Học Sinh / Sơ Đồ',
    folderLabels: {
      khoiDong: '1. Khởi động giọng & Trò chơi âm nhạc',
      kyThuat: '2. Bản nhạc, bài hát & Nhạc cụ SGK',
      luyenTap: '3. Thực hành gõ đệm & Đọc nhạc',
      vanDung: '4. Biểu diễn & Vận dụng sáng tạo'
    },
    categoryLabels: {
      tro_choi_khoi_dong: 'Khởi động / Trò chơi âm nhạc',
      dong_tac: 'Bản nhạc & Hát / Nhạc cụ SGK',
      tap_luyen: 'Thực hành tiết tấu & Đọc nhạc',
      tro_choi: 'Trò chơi nghe - đoán âm thanh',
      van_dung: 'Biểu diễn & Vận dụng sáng tạo'
    },
    scenarioCategories: ['Mở đầu', 'Động tác mới', 'Luyện tập', 'Trò chơi', 'Vận dụng'],
    competencyLabels: {
      comp1: 'Thể hiện âm nhạc',
      comp2: 'Cảm thụ và hiểu biết âm nhạc',
      comp3: 'Ứng dụng và sáng tạo âm nhạc'
    },
    defaultLocation: 'Phòng học bộ môn Âm nhạc hoặc phòng học lớp có loa, bảng kẻ khuông nhạc.',
    defaultEquipGv: 'Đàn phím điện tử, loa bluetooth, nhạc đệm (beat), tranh ảnh SGK, thanh phách mẫu.',
    defaultEquipHs: 'SGK Âm nhạc (Kết nối tri thức), thanh phách / nhạc cụ gõ tự tạo, sáo Recorder (Khối 4-5).',
    heroImage: imgAmNhac
  },
  {
    id: 'my_thuat',
    name: 'Mỹ thuật',
    shortName: 'Mỹ thuật',
    fullOfficialName: 'Môn Mĩ thuật',
    tagline: 'Quan sát thẩm mĩ · Sáng tạo tạo hình · Trưng bày & Phân tích tác phẩm',
    grades: [1, 2, 3, 4, 5],
    defaultGrade: 1,
    periodsPerWeekPerGrade: 1,
    accentBg: 'bg-violet-600',
    accentBgHover: 'hover:bg-violet-700',
    accentText: 'text-violet-700',
    accentBorder: 'border-violet-200',
    accentSoftBg: 'bg-violet-50',
    col1Label: '1. Nội Dung / Hoạt Động Tạo Hình',
    col2Label: '2. Thời Lượng',
    col3Label: '3. Hoạt Động Của Giáo Viên',
    col4Label: '4. Hoạt Động Của Học Sinh / Trưng Bày',
    folderLabels: {
      khoiDong: '1. Quan sát & Khởi động thẩm mĩ',
      kyThuat: '2. Hình mẫu, bố cục & Màu sắc SGK',
      luyenTap: '3. Thực hành vẽ, nặn, cắt dán',
      vanDung: '4. Trưng bày & Ứng dụng đời sống'
    },
    categoryLabels: {
      tro_choi_khoi_dong: 'Khởi động quan sát màu sắc',
      dong_tac: 'Hình mẫu & Kĩ thuật tạo hình SGK',
      tap_luyen: 'Thực hành vẽ / nặn / tạo khối',
      tro_choi: 'Trò chơi tìm màu - ghép hình',
      van_dung: 'Trưng bày & Ứng dụng thẩm mĩ'
    },
    scenarioCategories: ['Mở đầu', 'Động tác mới', 'Luyện tập', 'Trò chơi', 'Vận dụng'],
    competencyLabels: {
      comp1: 'Quan sát và nhận thức thẩm mĩ',
      comp2: 'Sáng tạo và ứng dụng thẩm mĩ',
      comp3: 'Phân tích và đánh giá thẩm mĩ'
    },
    defaultLocation: 'Phòng học Mĩ thuật hoặc phòng học lớp có bảng ghim trưng bày sản phẩm.',
    defaultEquipGv: 'SGK Mĩ thuật, tranh ảnh tác phẩm mẫu, bảng màu, video hướng dẫn tạo hình, nam châm trưng bày.',
    defaultEquipHs: 'Giấy vẽ A4, màu sáp/màu nước, bút chì, tẩy, giấy màu, hồ dán, kéo thủ công an toàn.',
    heroImage: imgMyThuat
  },
  {
    id: 'lich_su',
    name: 'Lịch sử & Địa lí',
    shortName: 'Lịch sử',
    fullOfficialName: 'Môn Lịch sử và Địa lí',
    tagline: 'Lược đồ · Trục thời gian · Tư liệu lịch sử & Địa lí tiểu học (Khối 4 - 5)',
    grades: [4, 5],
    defaultGrade: 4,
    periodsPerWeekPerGrade: 2,
    accentBg: 'bg-amber-700',
    accentBgHover: 'hover:bg-amber-800',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
    accentSoftBg: 'bg-amber-50',
    col1Label: '1. Nội Dung / Kiến Thức Lịch Sử - Địa Lí',
    col2Label: '2. Thời Lượng',
    col3Label: '3. Hoạt Động Của Giáo Viên',
    col4Label: '4. Hoạt Động Của Học Sinh / Lược Đồ',
    folderLabels: {
      khoiDong: '1. Khởi động kết nối tư liệu',
      kyThuat: '2. Bản đồ, Lược đồ & Hiện vật SGK',
      luyenTap: '3. Thảo luận nhóm & Trục thời gian',
      vanDung: '4. Vận dụng & Tìm hiểu địa phương'
    },
    categoryLabels: {
      tro_choi_khoi_dong: 'Khởi động đố vui lịch sử - địa lí',
      dong_tac: 'Bản đồ, Lược đồ & Di tích SGK',
      tap_luyen: 'Phiếu thảo luận & Sơ đồ tư duy',
      tro_choi: 'Trò chơi Nhà sử học nhí',
      van_dung: 'Liên hệ địa phương & Bảo tồn di sản'
    },
    scenarioCategories: ['Mở đầu', 'Động tác mới', 'Luyện tập', 'Trò chơi', 'Vận dụng'],
    competencyLabels: {
      comp1: 'Nhận thức khoa học Lịch sử và Địa lí',
      comp2: 'Tìm hiểu lịch sử và địa lí qua bản đồ, tư liệu',
      comp3: 'Vận dụng kiến thức, kĩ năng đã học vào thực tiễn'
    },
    defaultLocation: 'Phòng học có ti vi/máy chiếu, bảng treo bản đồ Việt Nam và lược đồ lịch sử.',
    defaultEquipGv: 'Bản đồ hành chính Việt Nam, lược đồ sự kiện, tranh ảnh di tích SGK, phiếu học tập nhóm.',
    defaultEquipHs: 'SGK Lịch sử và Địa lí (Kết nối tri thức), vở bài tập, bút đánh dấu bản đồ.',
    heroImage: imgLichSu
  },
  {
    id: 'tnxh',
    name: 'Tự nhiên & Xã hội',
    shortName: 'TN & XH',
    fullOfficialName: 'Môn Tự nhiên và Xã hội',
    tagline: 'Gia đình · Trường học · Cộng đồng · Thực vật, Động vật & Sức khỏe (Khối 1 - 3)',
    grades: [1, 2, 3],
    defaultGrade: 1,
    periodsPerWeekPerGrade: 2,
    accentBg: 'bg-emerald-600',
    accentBgHover: 'hover:bg-emerald-700',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-200',
    accentSoftBg: 'bg-emerald-50',
    col1Label: '1. Nội Dung / Hoạt Động Khám Phá',
    col2Label: '2. Thời Lượng',
    col3Label: '3. Hoạt Động Của Giáo Viên',
    col4Label: '4. Hoạt Động Của Học Sinh / Quan Sát',
    folderLabels: {
      khoiDong: '1. Khởi động gắn với trải nghiệm',
      kyThuat: '2. Tranh tình huống & Vật mẫu SGK',
      luyenTap: '3. Quan sát, thí nghiệm & Thực hành',
      vanDung: '4. Vận dụng bảo vệ môi trường & An toàn'
    },
    categoryLabels: {
      tro_choi_khoi_dong: 'Khởi động khám phá xung quanh',
      dong_tac: 'Tranh khoa học & Vật mẫu SGK',
      tap_luyen: 'Thực hành quan sát & Phiếu học tập',
      tro_choi: 'Trò chơi phân loại & Phản xạ an toàn',
      van_dung: 'Vận dụng gia đình & Bảo vệ thiên nhiên'
    },
    scenarioCategories: ['Mở đầu', 'Động tác mới', 'Luyện tập', 'Trò chơi', 'Vận dụng'],
    competencyLabels: {
      comp1: 'Nhận thức khoa học tự nhiên và xã hội',
      comp2: 'Tìm hiểu môi trường tự nhiên và xã hội xung quanh',
      comp3: 'Vận dụng kiến thức, kĩ năng vào chăm sóc sức khỏe và môi trường'
    },
    defaultLocation: 'Phòng học lớp hoặc sân vườn trường (đối với tiết quan sát thực vật/thiên nhiên).',
    defaultEquipGv: 'SGK Tự nhiên và Xã hội, tranh tình huống, thẻ phân loại, mẫu vật thật (cây xanh, đồ dùng).',
    defaultEquipHs: 'SGK Tự nhiên và Xã hội (Kết nối tri thức), vở bài tập, ảnh gia đình/vật mẫu sưu tầm.',
    heroImage: imgTnxh
  },
  {
    id: 'dao_duc',
    name: 'Đạo đức',
    shortName: 'Đạo đức',
    fullOfficialName: 'Môn Đạo đức',
    tagline: 'Chuẩn mực hành vi · Xử lí tình huống · Đóng vai & Rèn luyện phẩm chất (Khối 1 - 5)',
    grades: [1, 2, 3, 4, 5],
    defaultGrade: 1,
    periodsPerWeekPerGrade: 1,
    accentBg: 'bg-sky-600',
    accentBgHover: 'hover:bg-sky-700',
    accentText: 'text-sky-700',
    accentBorder: 'border-sky-200',
    accentSoftBg: 'bg-sky-50',
    col1Label: '1. Nội Dung / Chuẩn Mực & Tình Huống',
    col2Label: '2. Thời Lượng',
    col3Label: '3. Hoạt Động Của Giáo Viên',
    col4Label: '4. Hoạt Động Của Học Sinh / Xử Lí Tình Huống',
    folderLabels: {
      khoiDong: '1. Khởi động kể chuyện & Cảm xúc',
      kyThuat: '2. Tranh tình huống đạo đức SGK',
      luyenTap: '3. Đóng vai & Nhận xét hành vi',
      vanDung: '4. Liên hệ bản thân & Cam kết rèn luyện'
    },
    categoryLabels: {
      tro_choi_khoi_dong: 'Khởi động câu chuyện / bài hát',
      dong_tac: 'Tranh tình huống & Chuẩn mực SGK',
      tap_luyen: 'Đóng vai & Thảo luận hành vi',
      tro_choi: 'Trò chơi Đúng - Sai / Bông hoa việc tốt',
      van_dung: 'Vận dụng rèn luyện ở nhà & trường'
    },
    scenarioCategories: ['Mở đầu', 'Động tác mới', 'Luyện tập', 'Trò chơi', 'Vận dụng'],
    competencyLabels: {
      comp1: 'Điều chỉnh hành vi theo chuẩn mực đạo đức',
      comp2: 'Phát triển bản thân và tự nhận thức',
      comp3: 'Tìm hiểu và tham gia hoạt động tập thể, cộng đồng'
    },
    defaultLocation: 'Phòng học lớp học thoáng mát, có không gian phía trước bảng để học sinh đóng vai.',
    defaultEquipGv: 'SGK Đạo đức, tranh tình huống phóng to, thẻ mặt cười/mặt buồn, phiếu cam kết việc tốt.',
    defaultEquipHs: 'SGK Đạo đức (Kết nối tri thức), vở bài tập, thẻ bày tỏ thái độ.',
    heroImage: imgDaoDuc
  }
];

export const SUBJECTS_MAP: Record<SubjectId, SubjectConfig> = SUBJECTS_LIST.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {} as Record<SubjectId, SubjectConfig>);

// =============================================================================
// CÂY CHƯƠNG TRÌNH SGK CHUẨN GDPT 2018 (KẾT NỐI TRI THỨC) CHO 5 BỘ MÔN
// =============================================================================
export const MULTI_SUBJECT_CURRICULUM_TREE: SubjectCurriculumFolder[] = [
  // -------------------- 1. ÂM NHẠC --------------------
  {
    id: 'an_k1_cd1_b1',
    subject: 'am_nhac',
    grade: 1,
    topic: 'CHỦ ĐỀ 1: ÂM THANH KÌ DIỆU',
    lessonName: 'Bài 1: Học hát Tiếng trống trường em · Nhạc cụ thanh phách',
    weekRange: 'Tuần 1 - 4',
    startPage: 6,
    endPage: 11,
    keyActivities: ['Khởi động giọng theo âm thanh thiên nhiên', 'Học hát Tiếng trống trường em', 'Gõ thanh phách theo nhịp'],
    subItems: [
      { name: 'Khởi động: Lắng nghe âm thanh quanh em', page: 6, desc: 'Học sinh nghe và mô phỏng tiếng trống trường, tiếng chim hót.' },
      { name: 'Học hát: Tiếng trống trường em (Nhạc: Trần Mạnh Hùng)', page: 8, desc: 'Hát đúng cao độ, trường độ, sắc thái vui tươi rộn ràng.' },
      { name: 'Nhạc cụ: Thực hành gõ thanh phách theo mẫu tiết tấu', page: 10, desc: 'Sử dụng thanh phách gõ đệm theo phách mạnh - nhẹ đều đặn.' }
    ],
    defaultPageImages: { 6: imgAmNhac, 8: imgAmNhac, 10: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.group }
  },
  {
    id: 'an_k2_cd2_b1',
    subject: 'am_nhac',
    grade: 2,
    topic: 'CHỦ ĐỀ 2: NHỊP ĐIỆU TUỔI THƠ',
    lessonName: 'Bài 2: Hát Con chim chích chòe · Đọc nhạc Đô - Rê - Mi - Son',
    weekRange: 'Tuần 5 - 8',
    startPage: 14,
    endPage: 19,
    keyActivities: ['Học hát Con chim chích chòe', 'Đọc nhạc theo kí hiệu bàn tay', 'Vận động cơ thể theo nhịp'],
    subItems: [
      { name: 'Học hát: Con chim chích chòe', page: 14, desc: 'Hát rõ lời, ngắt nghỉ đúng chỗ kết hợp nhún chân nhẹ nhàng.' },
      { name: 'Đọc nhạc: Làm quen kí hiệu bàn tay Đô - Rê - Mi - Son', page: 17, desc: 'Thực hành xướng âm và tạo hình bàn tay chuẩn cao độ.' }
    ],
    defaultPageImages: { 14: imgAmNhac, 17: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.group }
  },
  {
    id: 'an_k3_cd2_b1',
    subject: 'am_nhac',
    grade: 3,
    topic: 'CHỦ ĐỀ 2: MÁI TRƯỜNG MẾN YÊU',
    lessonName: 'Bài 2: Học hát Em yêu trường em · Nhạc cụ gõ đệm tiết tấu',
    weekRange: 'Tuần 9 - 10',
    startPage: 16,
    endPage: 21,
    keyActivities: ['Học hát Em yêu trường em', 'Gõ đệm thanh phách và vận động cơ thể', 'Biểu diễn theo tổ'],
    subItems: [
      { name: 'Khởi động: Trò chơi Nghe tiết tấu đoán tên bài hát', page: 16, desc: 'Tạo không khí hào hứng, rèn luyện cảm thụ nhịp điệu.' },
      { name: 'Học hát: Em yêu trường em (Nhạc & lời: Hoàng Vân)', page: 17, desc: 'Hát truyền cảm, thể hiện tình cảm yêu quý mái trường và thầy cô.' },
      { name: 'Luyện tập: Hát kết hợp gõ đệm theo phách và vận động phụ họa', page: 19, desc: 'Thực hành theo tổ nhóm, trình diễn tự tin trước lớp.' }
    ],
    defaultPageImages: { 16: imgAmNhac, 17: imgAmNhac, 19: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.main }
  },
  {
    id: 'an_k4_cd2_b1',
    subject: 'am_nhac',
    grade: 4,
    topic: 'CHỦ ĐỀ 2: BIẾT ƠN THẦY CÔ',
    lessonName: 'Bài 2: Học hát Bụi phấn · Thường thức âm nhạc',
    weekRange: 'Tuần 9 - 11',
    startPage: 18,
    endPage: 23,
    keyActivities: ['Học hát Bụi phấn', 'Đọc nhạc Bài số 2', 'Nghe nhạc và cảm thụ giai điệu'],
    subItems: [
      { name: 'Học hát: Bụi phấn (Vũ Hoàng - Lê Văn Lộc)', page: 18, desc: 'Hát đúng nhịp 3/4, sắc thái tình cảm, biết ơn thầy cô.' },
      { name: 'Thường thức âm nhạc: Giới thiệu nhạc cụ dân tộc Đàn tranh', page: 21, desc: 'Nhận biết hình dáng và âm sắc trong trẻo của đàn tranh.' }
    ],
    defaultPageImages: { 18: imgAmNhac, 21: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.main }
  },
  {
    id: 'an_k5_cd2_b1',
    subject: 'am_nhac',
    grade: 5,
    topic: 'CHỦ ĐỀ 2: GIAI ĐIỆU QUÊ HƯƠNG',
    lessonName: 'Bài 2: Học hát Reo vang bình minh · Nhạc cụ sáo Recorder / kèn phím',
    weekRange: 'Tuần 9 - 12',
    startPage: 16,
    endPage: 22,
    keyActivities: ['Học hát Reo vang bình minh', 'Thực hành nhạc cụ giai điệu', 'Hòa tấu nhóm'],
    subItems: [
      { name: 'Học hát: Reo vang bình minh (Lưu Hữu Phước)', page: 16, desc: 'Hát đúng tiết tấu đảo phách, giọng tươi sáng hào hứng.' },
      { name: 'Nhạc cụ: Thực hành thổi nốt Si - La - Son trên sáo Recorder', page: 20, desc: 'Giữ hơi đều, bấm nốt chắc, hòa tấu nhịp nhàng cùng nhóm.' }
    ],
    defaultPageImages: { 16: imgAmNhac, 20: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.group }
  },

  // -------------------- 2. MỸ THUẬT --------------------
  {
    id: 'mt_k1_cd1_b2',
    subject: 'my_thuat',
    grade: 1,
    topic: 'CHỦ ĐỀ 1: THẾ GIỚI MĨ THUẬT',
    lessonName: 'Bài 2: Sáng tạo với Chấm, Nét và Màu sắc cơ bản',
    weekRange: 'Tuần 3 - 6',
    startPage: 10,
    endPage: 15,
    keyActivities: ['Quan sát chấm, nét trong tự nhiên', 'Nhận diện 3 màu cơ bản Đỏ - Vàng - Lam', 'Vẽ bức tranh sáng tạo bằng chấm nét'],
    subItems: [
      { name: 'Quan sát: Chấm và nét trong thiên nhiên quanh em', page: 10, desc: 'Nhận biết chấm to, chấm nhỏ, nét cong, nét thẳng trên cánh bướm, lá cây.' },
      { name: 'Thực hành: Vẽ và tô màu bức tranh cảnh vật bằng chấm nét', page: 12, desc: 'Sử dụng 3 màu cơ bản kết hợp nét vẽ tự nhiên tạo bố cục sinh động.' },
      { name: 'Trưng bày & Chia sẻ cảm nhận sản phẩm', page: 14, desc: 'Giới thiệu bức tranh của mình và khen ngợi nét đẹp trong tranh bạn.' }
    ],
    defaultPageImages: { 10: imgMyThuat, 12: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.group, 14: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.main }
  },
  {
    id: 'mt_k2_cd1_b2',
    subject: 'my_thuat',
    grade: 2,
    topic: 'CHỦ ĐỀ 1: SẮC MÀU EM YÊU',
    lessonName: 'Bài 2: Bầu trời và Biển (Màu đậm - Màu nhạt)',
    weekRange: 'Tuần 5 - 8',
    startPage: 12,
    endPage: 17,
    keyActivities: ['Phân biệt màu đậm và màu nhạt', 'Vẽ tranh cảnh biển quê hương', 'Trưng bày góc triển lãm lớp'],
    subItems: [
      { name: 'Khám phá màu đậm, màu nhạt trong tranh phong cảnh', page: 12, desc: 'Quan sát sự chuyển sắc giữa bầu trời, mặt biển và bãi cát.' },
      { name: 'Thực hành: Tạo bức tranh Bầu trời và Biển bằng sáp màu', page: 15, desc: 'Biết chọn hình ảnh chính (thuyền buồm, mặt trời) và phối màu hài hòa.' }
    ],
    defaultPageImages: { 12: imgMyThuat, 15: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.group }
  },
  {
    id: 'mt_k3_cd2_b1',
    subject: 'my_thuat',
    grade: 3,
    topic: 'CHỦ ĐỀ 2: EM YÊU QUÊ HƯƠNG',
    lessonName: 'Bài 3: Vẽ tranh Phong cảnh làng quê bằng màu nước / sáp màu',
    weekRange: 'Tuần 9 - 10',
    startPage: 18,
    endPage: 23,
    keyActivities: ['Phân tích bố cục chính - phụ tranh phong cảnh', 'Vẽ phác hình và phối màu hài hòa', 'Triển lãm và nhận xét thẩm mĩ'],
    subItems: [
      { name: 'Quan sát vẻ đẹp làng quê Việt Nam qua tranh họa sĩ', page: 18, desc: 'Nhận diện hình ảnh đặc trưng: lũy tre, cánh đồng, mái ngói, dòng sông.' },
      { name: 'Thực hành: Phác mảng chính - phụ và tô màu bức tranh Làng quê em', page: 20, desc: 'Tạo chiều sâu gần - xa bằng đậm nhạt và độ lớn của hình ảnh.' },
      { name: 'Trưng bày và chia sẻ cảm nhận thẩm mĩ', page: 22, desc: 'Đặt tên cho tác phẩm và nêu điều em thích nhất ở sản phẩm nhóm bạn.' }
    ],
    defaultPageImages: { 18: imgMyThuat, 20: imgMyThuat, 22: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.main }
  },
  {
    id: 'mt_k4_cd2_b1',
    subject: 'my_thuat',
    grade: 4,
    topic: 'CHỦ ĐỀ 2: HOA VĂN TRÊN TRANG PHỤC',
    lessonName: 'Bài 3: Tạo dáng và trang trí họa tiết dân tộc trên áo dài',
    weekRange: 'Tuần 9 - 11',
    startPage: 20,
    endPage: 25,
    keyActivities: ['Tìm hiểu họa tiết đối xứng truyền thống', 'Cắt tạo dáng và trang trí áo dài giấy', 'Trình diễn bộ sưu tập nhóm'],
    subItems: [
      { name: 'Quan sát họa tiết hoa văn truyền thống các dân tộc Việt Nam', page: 20, desc: 'Nhận biết nguyên lí lặp lại và đối xứng trong trang trí.' },
      { name: 'Thực hành tạo dáng và vẽ họa tiết trang trí', page: 23, desc: 'Phối hợp màu sắc nổi bật giữa nền vải và họa tiết.' }
    ],
    defaultPageImages: { 20: imgMyThuat, 23: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.activity }
  },
  {
    id: 'mt_k5_cd2_b1',
    subject: 'my_thuat',
    grade: 5,
    topic: 'CHỦ ĐỀ 2: NGHỆ THUẬT TRUYỀN THỐNG',
    lessonName: 'Bài 4: Tranh tĩnh vật màu & Cân bằng bố cục sáng - tối',
    weekRange: 'Tuần 9 - 12',
    startPage: 22,
    endPage: 27,
    keyActivities: ['Quan sát mẫu vật thật (lọ hoa và quả)', 'Dựng hình tỉ lệ và diễn tả sắc độ sáng tối', 'Phân tích đánh giá tác phẩm'],
    subItems: [
      { name: 'Quan sát tỉ lệ và hướng ánh sáng trên mẫu tĩnh vật', page: 22, desc: 'Xác định khung hình chung, tỉ lệ chiều cao - chiều rộng.' },
      { name: 'Thực hành vẽ tranh tĩnh vật bằng màu nước / màu bột', page: 25, desc: 'Thể hiện được độ đậm - trung gian - sáng tạo cảm giác khối.' }
    ],
    defaultPageImages: { 22: imgMyThuat, 25: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.group }
  },

  // -------------------- 3. LỊCH SỬ & ĐỊA LÍ (KHỐI 4 - 5) --------------------
  {
    id: 'ls_k4_cd3_b6',
    subject: 'lich_su',
    grade: 4,
    topic: 'CHỦ ĐỀ 3: TRUNG DU VÀ MIỀN NÚI BẮC BỘ',
    lessonName: 'Bài 6: Đền Hùng và Lễ giỗ Tổ Hùng Vương',
    weekRange: 'Tuần 9 - 10',
    startPage: 26,
    endPage: 31,
    keyActivities: ['Xác định vị trí Khu di tích Đền Hùng trên lược đồ', 'Tìm hiểu các công trình kiến trúc Đền Hạ, Đền Trung, Đền Thượng', 'Kể lại truyền thuyết thời đại Hùng Vương'],
    subItems: [
      { name: 'Xác định vị trí Đền Hùng (tỉnh Phú Thọ) trên bản đồ Việt Nam', page: 26, desc: 'Học sinh chỉ đúng vị trí tỉnh Phú Thọ và núi Nghĩa Lĩnh trên lược đồ.' },
      { name: 'Khám phá quần thể di tích Đền Hùng và nghi lễ Giỗ Tổ mùng 10/3 âm lịch', page: 28, desc: 'Tìm hiểu phần lễ trang nghiêm và phần hội dân gian đặc sắc.' },
      { name: 'Kể chuyện lịch sử: Sự tích Bánh chưng, bánh giầy · Sơn Tinh, Thủy Tinh', page: 30, desc: 'Giáo dục truyền thống "Uống nước nhớ nguồn" của dân tộc.' }
    ],
    defaultPageImages: { 26: imgLichSu, 28: imgLichSu, 30: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.group }
  },
  {
    id: 'ls_k4_cd1_b1',
    subject: 'lich_su',
    grade: 4,
    topic: 'CHỦ ĐỀ 1: PHƯƠNG TIỆN HỌC TẬP LỊCH SỬ - ĐỊA LÍ',
    lessonName: 'Bài 1: Làm quen với bản đồ, lược đồ và kí hiệu bản đồ',
    weekRange: 'Tuần 1 - 2',
    startPage: 6,
    endPage: 10,
    keyActivities: ['Đọc tên bản đồ, phương hướng và tỉ lệ', 'Giải mã bảng chú giải kí hiệu', 'Thực hành xác định vị trí địa phương'],
    subItems: [
      { name: 'Các yếu tố cơ bản của một bản đồ / lược đồ', page: 6, desc: 'Tên bản đồ, phương hướng Bắc - Nam - Đông - Tây, tỉ lệ, kí hiệu.' },
      { name: 'Thực hành đọc bản đồ hành chính Việt Nam', page: 9, desc: 'Xác định thủ đô Hà Nội và tỉnh/thành phố nơi em đang sinh sống.' }
    ],
    defaultPageImages: { 6: imgLichSu, 9: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.main }
  },
  {
    id: 'ls_k5_cd2_b5',
    subject: 'lich_su',
    grade: 5,
    topic: 'CHỦ ĐỀ 2: NHỮNG QUỐC GIA ĐẦU TIÊN TRÊN LÃNH THỔ VIỆT NAM',
    lessonName: 'Bài 5: Nhà nước Văn Lang, Âu Lạc và Di sản Trống đồng Đông Sơn',
    weekRange: 'Tuần 9 - 10',
    startPage: 22,
    endPage: 28,
    keyActivities: ['Tìm hiểu sự ra đời nhà nước Văn Lang - Âu Lạc trên trục thời gian', 'Khám phá đời sống vật chất, tinh thần qua hoa văn Trống đồng', 'Kể câu chuyện lịch sử thành Cổ Loa'],
    subItems: [
      { name: 'Trục thời gian: Sự ra đời nước Văn Lang (thế kỉ VII TCN) và Âu Lạc', page: 22, desc: 'Nắm được tên kinh đô Phong Châu, Cổ Loa và bộ máy nhà nước sơ khai.' },
      { name: 'Khám phá Trống đồng Đông Sơn và thành tựu đúc đồng', page: 25, desc: 'Quan sát hoa văn mặt trời, chim Lạc, nhà sàn phản ánh đời sống người Việt cổ.' },
      { name: 'Vận dụng: Giới thiệu một hiện vật tiêu biểu thời Văn Lang - Âu Lạc', page: 27, desc: 'Đóng vai hướng dẫn viên bảo tàng nhí giới thiệu cho bạn bè.' }
    ],
    defaultPageImages: { 22: imgLichSu, 25: imgLichSu, 27: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.group }
  },
  {
    id: 'ls_k5_cd3_b10',
    subject: 'lich_su',
    grade: 5,
    topic: 'CHỦ ĐỀ 3: XÂY DỰNG VÀ BẢO VỆ ĐẤT NƯỚC VIỆT NAM',
    lessonName: 'Bài 10: Triều Lý và việc định đô ở Thăng Long (Năm 1010)',
    weekRange: 'Tuần 15 - 16',
    startPage: 44,
    endPage: 49,
    keyActivities: ['Tìm hiểu Chiếu dời đô của vua Lý Công Uẩn', 'Khám phá Văn Miếu - Quốc Tử Giám', 'Liên hệ truyền thống hiếu học'],
    subItems: [
      { name: 'Lý Công Uẩn dời đô từ Hoa Lư ra Đại La (Thăng Long) năm 1010', page: 44, desc: 'Phân tích vị thế thuận lợi của vùng đất Thăng Long.' },
      { name: 'Văn Miếu - Quốc Tử Giám: Trường đại học đầu tiên của nước ta', page: 47, desc: 'Tự hào về truyền thống tôn sư trọng đạo và hiếu học.' }
    ],
    defaultPageImages: { 44: imgLichSu, 47: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.main }
  },

  // -------------------- 4. TỰ NHIÊN & XÃ HỘI (KHỐI 1 - 3) --------------------
  {
    id: 'tn_k1_cd1_b1',
    subject: 'tnxh',
    grade: 1,
    topic: 'CHỦ ĐỀ 1: GIA ĐÌNH',
    lessonName: 'Bài 1: Gia đình của em · Yêu thương và cùng chăm sóc nhà cửa',
    weekRange: 'Tuần 1 - 3',
    startPage: 8,
    endPage: 13,
    keyActivities: ['Giới thiệu các thành viên trong gia đình', 'Nêu những việc em làm thể hiện tình yêu thương', 'Thực hành chăm sóc cây xanh và giữ nhà gọn gàng'],
    subItems: [
      { name: 'Khám phá: Các thành viên và công việc chung trong gia đình', page: 8, desc: 'Quan sát tranh SGK nhận diện ông bà, bố mẹ, anh chị em và tình cảm gắn bó.' },
      { name: 'Thực hành: Kể về việc làm giúp đỡ người thân phù hợp lứa tuổi', page: 10, desc: 'Tưới cây, xếp đồ chơi, quét sân cùng ông bà bố mẹ.' },
      { name: 'Vận dụng: Vẽ hoặc chia sẻ bức ảnh hạnh phúc của gia đình em', page: 12, desc: 'Trình bày tự tin trước nhóm bạn và gắn lên góc lớp.' }
    ],
    defaultPageImages: { 8: imgTnxh, 10: imgTnxh, 12: SUBJECT_CLASSROOM_DIAGRAMS.tnxh.group }
  },
  {
    id: 'tn_k2_cd1_b2',
    subject: 'tnxh',
    grade: 2,
    topic: 'CHỦ ĐỀ 1: GIA ĐÌNH',
    lessonName: 'Bài 2: Các thế hệ trong gia đình & Giữ gìn nhà ở sạch đẹp',
    weekRange: 'Tuần 4 - 6',
    startPage: 10,
    endPage: 15,
    keyActivities: ['Phân biệt gia đình 2 thế hệ và 3 thế hệ', 'Vẽ sơ đồ cây gia đình', 'Thực hành phân loại rác và bảo vệ môi trường nhà ở'],
    subItems: [
      { name: 'Sơ đồ các thế hệ trong gia đình (2 thế hệ, 3 thế hệ)', page: 10, desc: 'HS nhận diện thứ bậc ông bà - bố mẹ - con cháu.' },
      { name: 'Thực hành giữ gìn vệ sinh và an toàn trong ngôi nhà', page: 13, desc: 'Biết sắp xếp đồ dùng ngăn nắp, phòng tránh trơn trượt, điện giật.' }
    ],
    defaultPageImages: { 10: SUBJECT_CLASSROOM_DIAGRAMS.tnxh.group, 13: imgTnxh }
  },
  {
    id: 'tn_k3_cd2_b4',
    subject: 'tnxh',
    grade: 3,
    topic: 'CHỦ ĐỀ 2: TRƯỜNG HỌC & CỘNG ĐỒNG',
    lessonName: 'Bài 4: Chăm sóc cây xanh, bảo vệ môi trường và Phòng tránh hỏa hoạn',
    weekRange: 'Tuần 9 - 10',
    startPage: 20,
    endPage: 26,
    keyActivities: ['Nhận diện nguyên nhân gây cháy và cách phòng tránh', 'Thực hành kỹ năng thoát hiểm an toàn', 'Chăm sóc vườn cây xanh trường học'],
    subItems: [
      { name: 'Quan sát tranh tình huống: Những vật dễ gây cháy trong gia đình', page: 20, desc: 'Nhận biết bếp gas, ổ điện quá tải, diêm bật lửa và cách để xa tầm tay trẻ nhỏ.' },
      { name: 'Thực hành: Kỹ năng ứng xử và gọi số 114 khi có sự cố cháy', page: 23, desc: 'Tập che khăn ẩm, cúi thấp người di chuyển theo lối thoát hiểm an toàn.' },
      { name: 'Khám phá thiên nhiên: Chăm sóc cây xanh và quan sát côn trùng có ích', page: 25, desc: 'Thực hành tưới cây, bắt sâu và giữ gìn cảnh quan xanh - sạch - đẹp.' }
    ],
    defaultPageImages: { 20: imgTnxh, 23: SUBJECT_CLASSROOM_DIAGRAMS.tnxh.activity, 25: imgTnxh }
  },

  // -------------------- 5. ĐẠO ĐỨC (KHỐI 1 - 5) --------------------
  {
    id: 'dd_k1_cd1_b2',
    subject: 'dao_duc',
    grade: 1,
    topic: 'CHỦ ĐỀ 1: YÊU THƯƠNG GIA ĐÌNH & LỄ PHÉP',
    lessonName: 'Bài 2: Lễ phép với thầy cô, người lớn và Quan tâm giúp đỡ bạn bè',
    weekRange: 'Tuần 5 - 8',
    startPage: 12,
    endPage: 17,
    keyActivities: ['Quan sát tranh nhận biết lời chào, cử chỉ lễ phép', 'Đóng vai xử lí tình huống giúp bạn mang sách vở', 'Cam kết thực hiện nếp sống văn minh'],
    subItems: [
      { name: 'Khởi động: Hát bài Lời chào buổi sáng và chia sẻ cảm xúc', page: 12, desc: 'Khơi gợi thái độ vui vẻ, thân thiện khi đến trường.' },
      { name: 'Khám phá tranh tình huống: Khoanh tay chào cô giáo và đỡ sách giúp bạn', page: 14, desc: 'Nhận diện hành vi lễ phép, biết quan tâm sẻ chia với bạn cùng lớp.' },
      { name: 'Luyện tập đóng vai xử lí 2 tình huống thực tế ở sân trường', page: 16, desc: 'HS đóng vai tự nhiên, nói lời chào, lời cảm ơn và lời xin lỗi chân thành.' }
    ],
    defaultPageImages: { 12: imgDaoDuc, 14: imgDaoDuc, 16: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.main }
  },
  {
    id: 'dd_k2_cd2_b2',
    subject: 'dao_duc',
    grade: 2,
    topic: 'CHỦ ĐỀ 2: KÍNH TRỌNG THẦY CÔ VÀ YÊU QUÝ BẠN BÈ',
    lessonName: 'Bài 3: Kính trọng thầy giáo, cô giáo · Quan tâm giúp đỡ bạn',
    weekRange: 'Tuần 9 - 10',
    startPage: 16,
    endPage: 21,
    keyActivities: ['Nhận biết việc làm thể hiện lòng kính trọng thầy cô', 'Thảo luận nhóm xử lí tình huống bạn bị ốm/khó khăn', 'Làm thiệp gửi lời chúc thầy cô'],
    subItems: [
      { name: 'Quan sát tranh SGK: Những việc làm thể hiện sự kính trọng thầy cô', page: 16, desc: 'Lắng nghe giảng bài, chào hỏi lễ phép, tích cực học tập.' },
      { name: 'Xử lí tình huống: Giúp đỡ bạn gặp khó khăn trong học tập', page: 19, desc: 'Thực hành ứng xử nhân ái, không chê bai hay cười cợt bạn.' }
    ],
    defaultPageImages: { 16: imgDaoDuc, 19: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.group }
  },
  {
    id: 'dd_k3_cd2_b2',
    subject: 'dao_duc',
    grade: 3,
    topic: 'CHỦ ĐỀ 2: EM HAM HỌC HỎI & TRÁCH NHIỆM',
    lessonName: 'Bài 3: Em ham học hỏi · Tích cực hoàn thành nhiệm vụ',
    weekRange: 'Tuần 9 - 10',
    startPage: 14,
    endPage: 19,
    keyActivities: ['Tìm hiểu biểu hiện của tinh thần ham học hỏi', 'Thảo luận xử lí tình huống gặp bài tập khó', 'Lập kế hoạch tự học hằng ngày'],
    subItems: [
      { name: 'Khám phá câu chuyện tấm gương ham học hỏi', page: 14, desc: 'Rút ra bài học về sự kiên trì, mạnh dạn hỏi thầy cô và bạn bè.' },
      { name: 'Luyện tập: Bày tỏ thái độ Đồng tình / Không đồng tình', page: 17, desc: 'Sử dụng thẻ mặt cười/mặt buồn để đánh giá các hành vi học tập.' }
    ],
    defaultPageImages: { 14: imgDaoDuc, 17: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.group }
  },
  {
    id: 'dd_k4_cd1_b2',
    subject: 'dao_duc',
    grade: 4,
    topic: 'CHỦ ĐỀ 1: BIẾT ƠN NGƯỜI LAO ĐỘNG',
    lessonName: 'Bài 2: Em biết ơn người lao động quanh em',
    weekRange: 'Tuần 7 - 10',
    startPage: 12,
    endPage: 17,
    keyActivities: ['Nhận diện đóng góp của người lao động trong cộng đồng', 'Thảo luận hành vi trân trọng thành quả lao động', 'Thực hành tiết kiệm đồ dùng, giữ trường lớp sạch đẹp'],
    subItems: [
      { name: 'Khám phá tranh các nghề nghiệp quanh em (bác sĩ, nông dân, cô lao công...)', page: 12, desc: 'Hiểu giá trị của mọi nghề nghiệp chân chính trong xã hội.' },
      { name: 'Đóng vai thể hiện sự biết ơn người lao động', page: 15, desc: 'Không xả rác bừa bãi, nói lời cảm ơn, giữ gìn của công.' }
    ],
    defaultPageImages: { 12: imgDaoDuc, 15: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.main }
  },
  {
    id: 'dd_k5_cd2_b2',
    subject: 'dao_duc',
    grade: 5,
    topic: 'CHỦ ĐỀ 2: TÔN TRỌNG SỰ KHÁC BIỆT',
    lessonName: 'Bài 2: Em tôn trọng sự khác biệt của người khác',
    weekRange: 'Tuần 9 - 10',
    startPage: 14,
    endPage: 19,
    keyActivities: ['Nhận biết sự đa dạng về ngoại hình, sở thích, hoàn cảnh', 'Phân tích hành vi tôn trọng và không phân biệt đối xử', 'Đóng vai xây dựng tập thể lớp đoàn kết'],
    subItems: [
      { name: 'Khám phá câu chuyện: Mỗi người đều có điểm mạnh riêng', page: 14, desc: 'Học sinh thấu hiểu và trân trọng nét riêng của bạn bè.' },
      { name: 'Luyện tập xử lí tình huống hòa nhập cùng bạn khuyết tật / hoàn cảnh khó khăn', page: 17, desc: 'Rèn kĩ năng giao tiếp tinh tế, nhân ái và tôn trọng sự khác biệt.' }
    ],
    defaultPageImages: { 14: imgDaoDuc, 17: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.activity }
  }
];

// =============================================================================
// THƯ VIỆN ẢNH SGK MẶC ĐỊNH CHO 5 BỘ MÔN (KHÔNG LỖI ẢNH, SẴN SÀNG CHÈN GIÁO ÁN)
// =============================================================================
export const MULTI_SUBJECT_DEFAULT_IMAGES: SgkImageItem[] = [
  // Âm nhạc
  {
    id: 'img_an_k1_hat',
    subject: 'am_nhac',
    title: 'Học hát & Gõ đệm thanh phách - SGK Âm nhạc (KNTT)',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: ÂM THANH KÌ DIỆU',
    lessonId: 'an_k1_cd1_b1',
    lessonTitle: 'Bài 1: Học hát Tiếng trống trường em · Nhạc cụ thanh phách',
    folder: 'kyThuat',
    page: 8,
    category: 'dong_tac',
    imgUrl: imgAmNhac,
    caption: 'Minh họa học sinh tiểu học hát kết hợp gõ thanh phách theo nhịp đều đặn, tư thế ngồi thẳng.'
  },
  {
    id: 'img_an_k3_hat',
    subject: 'am_nhac',
    title: 'Hát Em yêu trường em kết hợp thanh phách - Khối 3',
    grade: '3',
    topicId: 'CHỦ ĐỀ 2: MÁI TRƯỜNG MẾN YÊU',
    lessonId: 'an_k3_cd2_b1',
    lessonTitle: 'Bài 2: Học hát Em yêu trường em · Nhạc cụ gõ đệm tiết tấu',
    folder: 'kyThuat',
    page: 17,
    category: 'dong_tac',
    imgUrl: imgAmNhac,
    caption: 'Tranh minh họa đội hình hát đồng ca kết hợp nhạc cụ gõ thanh phách trong lớp học.'
  },
  {
    id: 'img_an_k5_tiettau',
    subject: 'am_nhac',
    title: 'Mẫu tiết tấu nhịp 2/4 & Gõ đệm phách mạnh - nhẹ',
    grade: '5',
    topicId: 'CHỦ ĐỀ 2: GIAI ĐIỆU QUÊ HƯƠNG',
    lessonId: 'an_k5_cd2_b1',
    lessonTitle: 'Bài 2: Học hát Reo vang bình minh · Nhạc cụ sáo Recorder / kèn phím',
    folder: 'luyenTap',
    page: 20,
    category: 'tap_luyen',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.group,
    caption: 'Sơ đồ thực hành mẫu tiết tấu nhịp 2/4 chuẩn dùng cho cả 5 khối.'
  },
  {
    id: 'img_an_k1_sodo',
    subject: 'am_nhac',
    title: 'Sơ đồ lớp học hình chữ U - Hát & Nhạc cụ',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: ÂM THANH KÌ DIỆU',
    lessonId: 'an_k1_cd1_b1',
    lessonTitle: 'Bài 1: Học hát Tiếng trống trường em · Nhạc cụ thanh phách',
    folder: 'khoiDong',
    page: 6,
    category: 'tro_choi_khoi_dong',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.am_nhac.main,
    caption: 'Bố trí chỗ ngồi bán nguyệt giúp học sinh quan sát rõ khẩu hình và tay chỉ huy của GV.'
  },

  // Mỹ thuật
  {
    id: 'img_mt_k1_ve',
    subject: 'my_thuat',
    title: 'Vẽ tranh màu nước & Chấm nét trang trí - SGK Mĩ thuật',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: THẾ GIỚI MĨ THUẬT',
    lessonId: 'mt_k1_cd1_b2',
    lessonTitle: 'Bài 2: Sáng tạo với Chấm, Nét và Màu sắc cơ bản',
    folder: 'kyThuat',
    page: 10,
    category: 'dong_tac',
    imgUrl: imgMyThuat,
    caption: 'Học sinh thực hành vẽ tranh phong cảnh bằng màu nước, bút lông và bảng màu cơ bản.'
  },
  {
    id: 'img_mt_k3_langque',
    subject: 'my_thuat',
    title: 'Tranh phong cảnh Làng quê em - Khối 3 (Trang 18)',
    grade: '3',
    topicId: 'CHỦ ĐỀ 2: EM YÊU QUÊ HƯƠNG',
    lessonId: 'mt_k3_cd2_b1',
    lessonTitle: 'Bài 3: Vẽ tranh Phong cảnh làng quê bằng màu nước / sáp màu',
    folder: 'kyThuat',
    page: 18,
    category: 'dong_tac',
    imgUrl: imgMyThuat,
    caption: 'Hình ảnh tham khảo bố cục chính - phụ, cách phối màu tươi sáng cho bài vẽ phong cảnh.'
  },
  {
    id: 'img_mt_k1_mausac',
    subject: 'my_thuat',
    title: 'Bảng 3 màu cơ bản (Đỏ - Vàng - Lam) & Họa tiết',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: THẾ GIỚI MĨ THUẬT',
    lessonId: 'mt_k1_cd1_b2',
    lessonTitle: 'Bài 2: Sáng tạo với Chấm, Nét và Màu sắc cơ bản',
    folder: 'khoiDong',
    page: 11,
    category: 'tro_choi_khoi_dong',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.group,
    caption: 'Sơ đồ trực quan 3 màu cơ bản dùng cho hoạt động khởi động nhận diện sắc màu.'
  },
  {
    id: 'img_mt_k5_trienlam',
    subject: 'my_thuat',
    title: 'Sơ đồ Góc trưng bày & Chia sẻ sản phẩm Mĩ thuật',
    grade: '5',
    topicId: 'CHỦ ĐỀ 2: NGHỆ THUẬT TRUYỀN THỐNG',
    lessonId: 'mt_k5_cd2_b1',
    lessonTitle: 'Bài 4: Tranh tĩnh vật màu & Cân bằng bố cục sáng - tối',
    folder: 'vanDung',
    page: 26,
    category: 'van_dung',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.my_thuat.main,
    caption: 'Tổ chức 4 cụm nhóm thực hành và khu vực triển lãm nhận xét sản phẩm cuối tiết.'
  },

  // Lịch sử & Địa lí
  {
    id: 'img_ls_k4_denhung',
    subject: 'lich_su',
    title: 'Khu di tích Đền Hùng & Hoa văn Trống đồng Đông Sơn (Khối 4)',
    grade: '4',
    topicId: 'CHỦ ĐỀ 3: TRUNG DU VÀ MIỀN NÚI BẮC BỘ',
    lessonId: 'ls_k4_cd3_b6',
    lessonTitle: 'Bài 6: Đền Hùng và Lễ giỗ Tổ Hùng Vương',
    folder: 'kyThuat',
    page: 26,
    category: 'dong_tac',
    imgUrl: imgLichSu,
    caption: 'Minh họa quần thể Đền Hùng trên núi Nghĩa Lĩnh (Phú Thọ) cùng biểu tượng Trống đồng Đông Sơn.'
  },
  {
    id: 'img_ls_k5_vanlang',
    subject: 'lich_su',
    title: 'Di sản Trống đồng Đông Sơn & Nhà nước Văn Lang - Âu Lạc (Khối 5)',
    grade: '5',
    topicId: 'CHỦ ĐỀ 2: NHỮNG QUỐC GIA ĐẦU TIÊN TRÊN LÃNH THỔ VIỆT NAM',
    lessonId: 'ls_k5_cd2_b5',
    lessonTitle: 'Bài 5: Nhà nước Văn Lang, Âu Lạc và Di sản Trống đồng Đông Sơn',
    folder: 'kyThuat',
    page: 25,
    category: 'dong_tac',
    imgUrl: imgLichSu,
    caption: 'Tư liệu hình ảnh kết hợp kiến trúc Đền Hùng, trống đồng và đường nét bản đồ Việt Nam.'
  },
  {
    id: 'img_ls_k5_tructhoigian',
    subject: 'lich_su',
    title: 'Trục thời gian các mốc lịch sử trọng tâm Tiểu học',
    grade: '5',
    topicId: 'CHỦ ĐỀ 2: NHỮNG QUỐC GIA ĐẦU TIÊN TRÊN LÃNH THỔ VIỆT NAM',
    lessonId: 'ls_k5_cd2_b5',
    lessonTitle: 'Bài 5: Nhà nước Văn Lang, Âu Lạc và Di sản Trống đồng Đông Sơn',
    folder: 'luyenTap',
    page: 22,
    category: 'tap_luyen',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.group,
    caption: 'Hệ thống mốc thời gian Văn Lang → Bạch Đằng 938 → Thăng Long 1010 → Hiện đại.'
  },
  {
    id: 'img_ls_k4_tram',
    subject: 'lich_su',
    title: 'Sơ đồ Trạm khám phá Bản đồ & Tư liệu lịch sử',
    grade: '4',
    topicId: 'CHỦ ĐỀ 3: TRUNG DU VÀ MIỀN NÚI BẮC BỘ',
    lessonId: 'ls_k4_cd3_b6',
    lessonTitle: 'Bài 6: Đền Hùng và Lễ giỗ Tổ Hùng Vương',
    folder: 'khoiDong',
    page: 27,
    category: 'tro_choi_khoi_dong',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.lich_su.main,
    caption: 'Tổ chức học sinh khám phá kiến thức qua 2 trạm bản đồ và tư liệu rồi báo cáo.'
  },

  // Tự nhiên & Xã hội
  {
    id: 'img_tn_k1_giadinh',
    subject: 'tnxh',
    title: 'Gia đình nhiều thế hệ cùng chăm sóc vườn cây xanh (Khối 1)',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: GIA ĐÌNH',
    lessonId: 'tn_k1_cd1_b1',
    lessonTitle: 'Bài 1: Gia đình của em · Yêu thương và cùng chăm sóc nhà cửa',
    folder: 'kyThuat',
    page: 8,
    category: 'dong_tac',
    imgUrl: imgTnxh,
    caption: 'Tranh SGK minh họa ông bà, bố mẹ và các em nhỏ cùng tưới cây, quan sát hoa và bướm.'
  },
  {
    id: 'img_tn_k3_thiennhien',
    subject: 'tnxh',
    title: 'Chăm sóc cây xanh & Bảo vệ môi trường sống quanh em (Khối 3)',
    grade: '3',
    topicId: 'CHỦ ĐỀ 2: TRƯỜNG HỌC & CỘNG ĐỒNG',
    lessonId: 'tn_k3_cd2_b4',
    lessonTitle: 'Bài 4: Chăm sóc cây xanh, bảo vệ môi trường và Phòng tránh hỏa hoạn',
    folder: 'kyThuat',
    page: 25,
    category: 'dong_tac',
    imgUrl: imgTnxh,
    caption: 'Minh họa thực hành chăm sóc vườn cây, giữ gìn sân vườn xanh - sạch - đẹp.'
  },
  {
    id: 'img_tn_k2_sodo',
    subject: 'tnxh',
    title: 'Sơ đồ các thế hệ trong gia đình (Khối 2)',
    grade: '2',
    topicId: 'CHỦ ĐỀ 1: GIA ĐÌNH',
    lessonId: 'tn_k2_cd1_b2',
    lessonTitle: 'Bài 2: Các thế hệ trong gia đình & Giữ gìn nhà ở sạch đẹp',
    folder: 'luyenTap',
    page: 10,
    category: 'tap_luyen',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.tnxh.group,
    caption: 'Sơ đồ trực quan phân biệt gia đình 2 thế hệ và 3 thế hệ.'
  },
  {
    id: 'img_tn_k1_nhom4',
    subject: 'tnxh',
    title: 'Sơ đồ tổ chức nhóm 4 quan sát vật mẫu & phiếu học tập',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: GIA ĐÌNH',
    lessonId: 'tn_k1_cd1_b1',
    lessonTitle: 'Bài 1: Gia đình của em · Yêu thương và cùng chăm sóc nhà cửa',
    folder: 'khoiDong',
    page: 9,
    category: 'tro_choi_khoi_dong',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.tnxh.main,
    caption: 'Tổ chức học sinh theo 3-4 cụm nhóm quan sát mẫu vật và ghi kết quả khám phá.'
  },

  // Đạo đức
  {
    id: 'img_dd_k1_chaoco',
    subject: 'dao_duc',
    title: 'Lễ phép chào hỏi cô giáo & Giúp bạn mang sách vở (SGK Đạo đức)',
    grade: '1',
    topicId: 'CHỦ ĐỀ 1: YÊU THƯƠNG GIA ĐÌNH & LỄ PHÉP',
    lessonId: 'dd_k1_cd1_b2',
    lessonTitle: 'Bài 2: Lễ phép với thầy cô, người lớn và Quan tâm giúp đỡ bạn bè',
    folder: 'kyThuat',
    page: 14,
    category: 'dong_tac',
    imgUrl: imgDaoDuc,
    caption: 'Tranh tình huống đạo đức minh họa học sinh khoanh tay chào cô giáo và cùng đỡ sách giúp bạn.'
  },
  {
    id: 'img_dd_k3_hoc_hoi',
    subject: 'dao_duc',
    title: 'Hành vi đẹp ở sân trường · Tôn trọng và giúp đỡ bạn (Khối 3)',
    grade: '3',
    topicId: 'CHỦ ĐỀ 2: EM HAM HỌC HỎI & TRÁCH NHIỆM',
    lessonId: 'dd_k3_cd2_b2',
    lessonTitle: 'Bài 3: Em ham học hỏi · Tích cực hoàn thành nhiệm vụ',
    folder: 'kyThuat',
    page: 14,
    category: 'dong_tac',
    imgUrl: imgDaoDuc,
    caption: 'Tranh minh họa tinh thần đoàn kết, lễ phép và chủ động giúp đỡ bạn bè trong trường học.'
  },
  {
    id: 'img_dd_k5_dongvai',
    subject: 'dao_duc',
    title: 'Sơ đồ Sân khấu đóng vai xử lí tình huống đạo đức',
    grade: '5',
    topicId: 'CHỦ ĐỀ 2: TÔN TRỌNG SỰ KHÁC BIỆT',
    lessonId: 'dd_k5_cd2_b2',
    lessonTitle: 'Bài 2: Em tôn trọng sự khác biệt của người khác',
    folder: 'luyenTap',
    page: 17,
    category: 'tap_luyen',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.main,
    caption: 'Bố trí khu vực sân khấu nhỏ giúp HS tự tin nhập vai xử lí tình huống thực tế.'
  },
  {
    id: 'img_dd_k2_quytrinh',
    subject: 'dao_duc',
    title: 'Quy trình 3 bước xử lí tình huống đạo đức',
    grade: '2',
    topicId: 'CHỦ ĐỀ 2: KÍNH TRỌNG THẦY CÔ VÀ YÊU QUÝ BẠN BÈ',
    lessonId: 'dd_k2_cd2_b2',
    lessonTitle: 'Bài 3: Kính trọng thầy giáo, cô giáo · Quan tâm giúp đỡ bạn',
    folder: 'khoiDong',
    page: 16,
    category: 'tro_choi_khoi_dong',
    imgUrl: SUBJECT_CLASSROOM_DIAGRAMS.dao_duc.group,
    caption: 'Nhận diện hành vi → Thảo luận đề xuất ứng xử → Cam kết hành động hằng ngày.'
  }
];

// =============================================================================
// THƯ VIỆN KỊCH BẢN SƯ PHẠM CHO 5 BỘ MÔN
// =============================================================================
export const MULTI_SUBJECT_DEFAULT_SCENARIOS: ScenarioItem[] = [
  // Âm nhạc
  {
    id: 'sc_an_1',
    subject: 'am_nhac',
    title: 'Khởi động giọng & Trò chơi Nghe tiết tấu đoán bài hát',
    category: 'Mở đầu',
    grade: 'Chung',
    lvd: "4 - 5'",
    content: '1. HOẠT ĐỘNG MỞ ĐẦU\n- Ổn định lớp, luyện thanh khởi động giọng theo âm "La - Mi - Ma"\n- Trò chơi âm nhạc: Nghe gõ tiết tấu đoán tên bài hát quen thuộc.',
    gv: '- GV cho cả lớp ngồi đúng tư thế thẳng lưng, hít thở sâu luyện thanh nhẹ nhàng.\n- Gõ mẫu 2-3 tiết tấu quen thuộc và đặt câu hỏi gợi mở dẫn dắt vào chủ đề bài học mới.',
    hs: '- HS ngồi ngay ngắn, mở khẩu hình tự nhiên luyện thanh theo tiếng đàn.\n- Hào hứng giơ tay tham gia trò chơi đoán tên bài hát.'
  },
  {
    id: 'sc_an_2',
    subject: 'am_nhac',
    title: 'Dạy hát từng câu theo lối móc xích kết hợp gõ phách',
    category: 'Động tác mới',
    grade: 'Chung',
    lvd: "12 - 14'",
    content: '2. HÌNH THÀNH KIẾN THỨC MỚI\n- Nghe hát mẫu và cảm nhận sắc thái bài hát\n- Đọc lời ca theo tiết tấu và học hát từng câu theo lối móc xích.',
    gv: '- GV hát mẫu (hoặc mở học liệu số chuẩn) kết hợp đệm đàn biểu cảm.\n- Hướng dẫn HS đọc lời ca rõ ràng theo tiết tấu.\n- Đàn giai điệu từng câu (2 lần/câu), ghép nối móc xích đến hết bài và sửa chỗ hát chưa đúng cao độ.',
    hs: '- HS lắng nghe cảm thụ giai điệu, nhún nhẹ theo nhịp.\n- Đọc lời ca đồng thanh, tập hát từng câu và ghép hoàn chỉnh bài hát theo hiệu lệnh tay của GV.'
  },
  {
    id: 'sc_an_3',
    subject: 'am_nhac',
    title: 'Luyện tập hát kết hợp thanh phách & vận động cơ thể',
    category: 'Luyện tập',
    grade: 'Chung',
    lvd: "10 - 12'",
    content: '3. HOẠT ĐỘNG LUYỆN TẬP - THỰC HÀNH\n- Luyện hát kết hợp gõ thanh phách theo nhịp\n- Thực hành theo tổ/nhóm và trình diễn trước lớp.',
    gv: '- Làm mẫu cách cầm và gõ thanh phách đúng phách mạnh - nhẹ.\n- Chia lớp thành 4 nhóm luân phiên: Nhóm hát - Nhóm gõ đệm - Nhóm vận động phụ họa.\n- Nhận xét, khen ngợi nhóm phối hợp đều và biểu cảm.',
    hs: '- HS thực hành gõ thanh phách đều tay cùng giai điệu.\n- Các tổ lên biểu diễn nối tiếp, cổ vũ văn minh và tự nhận xét lẫn nhau.'
  },

  // Mỹ thuật
  {
    id: 'sc_mt_1',
    subject: 'my_thuat',
    title: 'Khởi động quan sát màu sắc & Trò chơi Mắt tinh tìm hình',
    category: 'Mở đầu',
    grade: 'Chung',
    lvd: "4 - 5'",
    content: '1. HOẠT ĐỘNG MỞ ĐẦU (QUAN SÁT THẨM MĨ)\n- Trò chơi: Mắt tinh tìm màu sắc và hình khối quanh lớp học\n- Giới thiệu mục tiêu tiết học tạo hình.',
    gv: '- GV tổ chức trò chơi nhanh gọi tên màu nóng - màu lạnh và các hình cơ bản có trong phòng học.\n- Kết nối tự nhiên sang chủ đề sáng tạo của tiết học.',
    hs: '- HS quan sát xung quanh, nhanh chóng chỉ và nêu tên màu sắc, hình khối.\n- Hào hứng chuẩn bị đồ dùng học tập Mĩ thuật.'
  },
  {
    id: 'sc_mt_2',
    subject: 'my_thuat',
    title: 'Hướng dẫn quan sát tranh mẫu & Các bước phác hình, phối màu',
    category: 'Động tác mới',
    grade: 'Chung',
    lvd: "8 - 10'",
    content: '2. HÌNH THÀNH KIẾN THỨC & KĨ NĂNG TẠO HÌNH\n- Quan sát tranh ảnh SGK: Phân tích hình ảnh chính, phụ, màu sắc\n- Hướng dẫn 3 bước thực hành tạo hình trên bảng.',
    gv: '- Trình chiếu tranh SGK/tác phẩm mẫu, đặt câu hỏi gợi mở về bố cục chính - phụ và sắc độ.\n- Thị phạm nhanh các bước: Xác định bố cục → Phác nét hình chính/phụ → Tô màu hài hòa (có đậm, có nhạt).',
    hs: '- HS quan sát trực quan, trả lời câu hỏi phân tích màu sắc, đường nét.\n- Ghi nhớ quy trình tạo hình và phác thảo ý tưởng riêng.'
  },
  {
    id: 'sc_mt_3',
    subject: 'my_thuat',
    title: 'Thực hành sáng tạo sản phẩm & Triển lãm góc lớp',
    category: 'Luyện tập',
    grade: 'Chung',
    lvd: "16 - 18'",
    content: '3. THỰC HÀNH SÁNG TẠO & TRƯNG BÀY\n- HS thực hành tạo sản phẩm cá nhân / nhóm\n- Trưng bày sản phẩm tại góc triển lãm và chia sẻ cảm nhận.',
    gv: '- Quan sát bao quát lớp, gợi ý riêng cho HS còn lúng túng về bố cục, khích lệ HS sáng tạo chi tiết độc đáo.\n- Tổ chức trưng bày sản phẩm lên bảng, hướng dẫn HS nhận xét theo tiêu chí tích cực.',
    hs: '- HS say sưa vẽ/tạo hình hoàn thiện sản phẩm cá nhân.\n- Đính sản phẩm lên bảng, tự tin giới thiệu tên tác phẩm và khen ngợi nét đẹp trong tranh bạn.'
  },

  // Lịch sử & Địa lí
  {
    id: 'sc_ls_1',
    subject: 'lich_su',
    title: 'Khởi động kết nối di sản & Trò chơi Mảnh ghép lịch sử',
    category: 'Mở đầu',
    grade: '4',
    lvd: "4 - 5'",
    content: '1. HOẠT ĐỘNG MỞ ĐẦU\n- Trò chơi lật mảnh ghép hình ảnh di tích / địa danh nổi tiếng\n- Kết nối vào bài học Lịch sử và Địa lí mới.',
    gv: '- GV chiếu 4 mảnh ghép hình ảnh di tích/bản đồ, đặt câu hỏi gợi mở để HS đoán tên địa danh.\n- Dẫn dắt vào mục tiêu khám phá của tiết học.',
    hs: '- HS sôi nổi thảo luận cặp đôi đoán hình ảnh sau mảnh ghép.\n- Ghi tên bài học vào vở.'
  },
  {
    id: 'sc_ls_2',
    subject: 'lich_su',
    title: 'Khám phá lược đồ, trục thời gian & Thảo luận phiếu nhóm',
    category: 'Động tác mới',
    grade: '5',
    lvd: "14 - 16'",
    content: '2. HÌNH THÀNH KIẾN THỨC MỚI\n- Đọc thông tin SGK kết hợp chỉ vị trí trên bản đồ/lược đồ\n- Hoàn thành phiếu học tập nhóm về mốc sự kiện & ý nghĩa lịch sử.',
    gv: '- Hướng dẫn HS sử dụng bảng chú giải để xác định địa danh trên bản đồ treo tường.\n- Phát phiếu học tập cho 4 nhóm khai thác tư liệu SGK theo kĩ thuật Khăn trải bàn.\n- Nhận xét, chốt kiến thức chuẩn xác trên trục thời gian.',
    hs: '- HS đại diện lên chỉ bản đồ, các bạn dưới lớp theo dõi nhận xét.\n- Thảo luận nhóm 4 hoàn thiện phiếu học tập và trình bày trước lớp.'
  },
  {
    id: 'sc_ls_3',
    subject: 'lich_su',
    title: 'Luyện tập trò chơi Nhà sử học nhí & Vận dụng địa phương',
    category: 'Vận dụng',
    grade: 'Chung',
    lvd: "8 - 10'",
    content: '3. LUYỆN TẬP & VẬN DỤNG\n- Trò chơi trắc nghiệm nhanh "Nhà sử học nhí"\n- Liên hệ trách nhiệm giữ gìn di tích, cảnh quan quê hương.',
    gv: '- Tổ chức 4 câu hỏi trắc nghiệm nhanh củng cố mốc thời gian và địa danh trọng tâm.\n- Gợi mở câu hỏi liên hệ: Em cần làm gì khi tham quan di tích lịch sử ở địa phương?',
    hs: '- HS chọn đáp án bằng bảng con / giơ thẻ nhanh.\n- Chia sẻ việc làm cụ thể thể hiện lòng tự hào và ý thức bảo tồn di sản.'
  },

  // Tự nhiên & Xã hội
  {
    id: 'sc_tn_1',
    subject: 'tnxh',
    title: 'Khởi động trải nghiệm thực tế & Câu hỏi khám phá',
    category: 'Mở đầu',
    grade: '1',
    lvd: "4 - 5'",
    content: '1. HOẠT ĐỘNG MỞ ĐẦU\n- Vận động nhẹ theo bài hát gắn với chủ đề gia đình / thiên nhiên\n- Đặt câu hỏi kết nối trải nghiệm sống của học sinh.',
    gv: '- GV cho lớp hát vận động ngắn tạo tâm thế vui tươi.\n- Nêu 1-2 câu hỏi gần gũi từ cuộc sống hằng ngày để dẫn dắt vào bài học.',
    hs: '- HS hào hứng hát vận động và chia sẻ trải nghiệm thực tế của bản thân.'
  },
  {
    id: 'sc_tn_2',
    subject: 'tnxh',
    title: 'Quan sát tranh SGK / Vật thật theo nhóm 4 khám phá kiến thức',
    category: 'Động tác mới',
    grade: 'Chung',
    lvd: "12 - 14'",
    content: '2. HOẠT ĐỘNG KHÁM PHÁ\n- Quan sát tranh ảnh SGK và vật mẫu thật theo nhóm\n- Báo cáo kết quả quan sát và rút ra kết luận khoa học.',
    gv: '- Hướng dẫn HS quan sát chi tiết từng bức tranh SGK theo câu hỏi gợi ý.\n- Tổ chức nhóm 4 thảo luận, ghi nhận kết quả vào phiếu quan sát.\n- Chốt kiến thức khoa học ngắn gọn, dễ nhớ cho học sinh tiểu học.',
    hs: '- HS trực tiếp quan sát tranh/vật mẫu, trao đổi sôi nổi trong nhóm.\n- Đại diện nhóm trình bày, các nhóm khác bổ sung ý kiến.'
  },
  {
    id: 'sc_tn_3',
    subject: 'tnxh',
    title: 'Thực hành xử lí tình huống an toàn & Bảo vệ môi trường',
    category: 'Luyện tập',
    grade: '3',
    lvd: "10 - 12'",
    content: '3. THỰC HÀNH & VẬN DỤNG\n- Xử lí tình huống đảm bảo an toàn sức khỏe / phòng tránh rủi ro\n- Cam kết thực hành bảo vệ môi trường xanh - sạch - đẹp.',
    gv: '- Đưa ra 2 tình huống thực tế (an toàn ở nhà, chăm sóc cây xanh), yêu cầu các nhóm thảo luận cách xử lí.\n- Nhận xét, khen ngợi cách giải quyết thông minh và chốt kĩ năng an toàn.',
    hs: '- HS nhập vai thực hành thao tác an toàn trước lớp.\n- Liên hệ tự giác thực hiện tại gia đình và trường học.'
  },

  // Đạo đức
  {
    id: 'sc_dd_1',
    subject: 'dao_duc',
    title: 'Khởi động kể chuyện ngắn & Chia sẻ cảm xúc',
    category: 'Mở đầu',
    grade: 'Chung',
    lvd: "4 - 5'",
    content: '1. HOẠT ĐỘNG MỞ ĐẦU\n- Kể mẩu chuyện ngắn hoặc hát bài hát về tình cảm thầy trò, bạn bè\n- Chia sẻ cảm nhận ban đầu của học sinh.',
    gv: '- GV kể mẩu chuyện sinh động (2 phút) hoặc mở video ngắn giàu cảm xúc.\n- Đặt câu hỏi: Em có cảm nhận gì về hành động của bạn nhỏ trong câu chuyện?',
    hs: '- HS chăm chú lắng nghe, bày tỏ cảm xúc chân thật và kết nối vào bài học Đạo đức.'
  },
  {
    id: 'sc_dd_2',
    subject: 'dao_duc',
    title: 'Khám phá tranh tình huống & Thảo luận chuẩn mực hành vi',
    category: 'Động tác mới',
    grade: 'Chung',
    lvd: "12 - 14'",
    content: '2. HOẠT ĐỘNG KHÁM PHÁ\n- Quan sát hệ thống tranh tình huống SGK\n- Phân tích hành vi nên làm / không nên làm và rút ra thông điệp đạo đức.',
    gv: '- Cho HS quan sát từng bức tranh, nêu nội dung tranh và nhận xét lời nói, cử chỉ của nhân vật.\n- Sử dụng kĩ thuật thẻ Mặt cười (Đồng tình) / Mặt buồn (Không đồng tình).\n- Chốt thông điệp đạo đức ngắn gọn, giàu tính giáo dục.',
    hs: '- HS quan sát tranh, giơ thẻ bày tỏ thái độ và giải thích lí do.\n- Đọc đồng thanh lời khuyên / ghi nhớ bài học.'
  },
  {
    id: 'sc_dd_3',
    subject: 'dao_duc',
    title: 'Luyện tập đóng vai xử lí tình huống & Vòng tròn việc tốt',
    category: 'Luyện tập',
    grade: 'Chung',
    lvd: "12 - 14'",
    content: '3. LUYỆN TẬP ĐÓNG VAI & VẬN DỤNG\n- Các nhóm tập và diễn tiểu phẩm xử lí tình huống thực tế\n- Chia sẻ việc tốt sẽ thực hiện trong tuần.',
    gv: '- Phân công mỗi nhóm 1 tình huống thực tế, hỗ trợ HS chuẩn bị lời thoại tự nhiên trong 3 phút.\n- Tổ chức sân khấu đóng vai, khen ngợi cách ứng xử văn minh, nhân ái.\n- Giao nhiệm vụ thực hành việc tốt hằng ngày cùng gia đình.',
    hs: '- Các nhóm thảo luận phân vai và diễn tiểu phẩm sinh động trước lớp.\n- Nhận xét cách ứng xử của nhóm bạn và ghi cam kết rèn luyện.'
  }
];

// =============================================================================
// TRA CỨU QUY TẮC CHƯƠNG TRÌNH (PPCT) THEO BỘ MÔN - KHỐI - TUẦN
// =============================================================================
export function getSubjectCurriculumRule(
  subject: SubjectId,
  grade: PrimaryGrade,
  week: number,
  periodOffset: number = 0
): SubjectCurriculumRule {
  const cfg = SUBJECTS_MAP[subject];
  const ppct = Math.max(1, (week - 1) * cfg.periodsPerWeekPerGrade + 1 + periodOffset);

  const matchingFolders = MULTI_SUBJECT_CURRICULUM_TREE.filter(
    (f) => f.subject === subject && f.grade === grade
  );
  const fallbackFolder =
    matchingFolders[0] ||
    MULTI_SUBJECT_CURRICULUM_TREE.find((f) => f.subject === subject) ||
    MULTI_SUBJECT_CURRICULUM_TREE[0];

  const folder = matchingFolders[(week + periodOffset) % Math.max(1, matchingFolders.length)] || fallbackFolder;
  const sub = folder.subItems[periodOffset % Math.max(1, folder.subItems.length)] || folder.subItems[0];

  const warmupMap: Record<SubjectId, string> = {
    am_nhac: 'Khởi động giọng & Trò chơi Nghe tiết tấu đoán tên bài hát',
    my_thuat: 'Trò chơi Mắt tinh nhận diện chấm, nét và sắc màu',
    lich_su: 'Trò chơi Lật mảnh ghép nhận diện địa danh & di tích',
    tnxh: 'Vận động vui & Chia sẻ trải nghiệm thực tế quanh em',
    dao_duc: 'Kể chuyện ngắn & Trò chơi Đoán cảm xúc'
  };

  const practiceMap: Record<SubjectId, string> = {
    am_nhac: 'Thực hành hát kết hợp gõ thanh phách theo tổ nhóm',
    my_thuat: 'Thực hành sáng tạo sản phẩm & Triển lãm góc lớp',
    lich_su: 'Thảo luận nhóm theo trạm lược đồ & Trò chơi Nhà sử học nhí',
    tnxh: 'Thực hành quan sát mẫu vật & Xử lí tình huống an toàn',
    dao_duc: 'Sân khấu đóng vai xử lí tình huống & Bày tỏ thái độ'
  };

  const applyMap: Record<SubjectId, string> = {
    am_nhac: 'Biểu diễn bài hát cho người thân nghe và sáng tạo động tác phụ họa',
    my_thuat: 'Trưng bày sản phẩm tại góc học tập ở nhà và chia sẻ với gia đình',
    lich_su: 'Tìm hiểu thêm 1 di tích/nhân vật lịch sử tại địa phương nơi em sống',
    tnxh: 'Thực hành chăm sóc cây xanh, giữ nhà cửa sạch đẹp và đảm bảo an toàn',
    dao_duc: 'Thực hiện ít nhất 3 việc làm tốt mỗi ngày và tự đánh giá vào phiếu'
  };

  return {
    subject,
    grade,
    week,
    ppct,
    topic: folder.topic,
    cleanTitle: folder.lessonName,
    focusActivity: sub ? sub.name : folder.keyActivities[0] || folder.lessonName,
    warmupActivity: warmupMap[subject],
    practiceActivity: practiceMap[subject],
    applyActivity: applyMap[subject],
    digitalCode: grade <= 2 ? 'Mã 3.1TC1a' : grade === 3 ? 'Mã 4.1TC1a' : 'Mã 6.1TC2a',
    digitalNote: `Ứng dụng học liệu số trực quan, tranh ảnh số hóa SGK ${cfg.name} Khối ${grade}.`,
    lifeSkillsNote: `Rèn luyện kĩ năng giao tiếp, hợp tác nhóm và tự tin trình bày trong giờ học ${cfg.name}.`,
    envNote: 'Giữ gìn phòng học gọn gàng, sạch đẹp, tiết kiệm và bảo quản đồ dùng học tập.',
    equipment: cfg.defaultEquipGv,
    disabledStudentsNote: `Giảm nhẹ yêu cầu cần đạt môn ${cfg.name} phù hợp năng lực riêng; khích lệ HS khuyết tật tham gia hoạt động tập thể cùng bạn trên tinh thần giáo dục hòa nhập.`
  };
}

// =============================================================================
// SINH THỜI KHÓA BIỂU / LỊCH BÁO GIẢNG TUẦN THEO BỘ MÔN
// =============================================================================
export function buildSubjectWeeklySchedule(
  subject: SubjectId,
  week: number
): WeeklyMasterScheduleRow[] {
  const cfg = SUBJECTS_MAP[subject];
  const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
  const rows: WeeklyMasterScheduleRow[] = [];

  let slotIndex = 0;
  cfg.grades.forEach((g) => {
    const classesForGrade = [`${g}A1`, `${g}A2`];
    for (let pOffset = 0; pOffset < cfg.periodsPerWeekPerGrade; pOffset++) {
      const rule = getSubjectCurriculumRule(subject, g, week, pOffset);
      classesForGrade.forEach((cls) => {
        const day = days[slotIndex % days.length];
        const session = slotIndex % 2 === 0 ? 'Sáng' : 'Chiều';
        const period = (slotIndex % 4) + 1;
        rows.push({
          id: `sch_${subject}_w${week}_${slotIndex}`,
          subject,
          dayOfWeek: day,
          session,
          period,
          classRoom: cls,
          className: cls,
          grade: g,
          lessonTitle: rule.cleanTitle,
          ppct: rule.ppct,
          integrationNotes: `- ${rule.digitalCode}: ${rule.digitalNote}\n- ${rule.lifeSkillsNote}`,
          equipment: cfg.defaultEquipHs
        });
        slotIndex++;
      });
    }
  });

  return rows;
}

// =============================================================================
// SINH GIÁO ÁN MẪU CHUẨN CV 2345 / GDPT 2018 CHO TỪNG BỘ MÔN
// =============================================================================
export function buildSubjectMasterPlan(
  subject: SubjectId,
  grade: PrimaryGrade,
  week: number,
  settings: SchoolSettings,
  customApprovalDate: string,
  periodOffset: number = 0
): MasterPlanItem {
  const cfg = SUBJECTS_MAP[subject];
  const rule = getSubjectCurriculumRule(subject, grade, week, periodOffset);
  const diagrams = SUBJECT_CLASSROOM_DIAGRAMS[subject];

  const subjectImgs = MULTI_SUBJECT_DEFAULT_IMAGES.filter((img) => img.subject === subject);
  const gradeImg = subjectImgs.find((img) => String(img.grade) === String(grade)) || subjectImgs[0];

  // Mẫu chuẩn đồng bộ trực tiếp từ PDF KHDH Môn Đạo đức Tuần 16 (Khối 4 & Khối 5)
  if (subject === 'dao_duc' && grade === 4) {
    const daoDuc4Rows: LessonRow[] = [
      {
        content: '1. KHỞI ĐỘNG\n- Trò chơi “Nên hay không nên” ôn lại kiến thức mượn, dùng, trả tài sản.',
        objective: 'Tạo tâm thế học tập; giúp HS nhớ lại bài học về mượn, dùng, trả tài sản.',
        lvd: '3 phút',
        gv: `- GV tổ chức trò chơi “Nên hay không nên”: GV nêu hành vi, HS giơ thẻ và giải thích nhanh.\n- GV nêu: “Mượn truyện của bạn, đọc xong trả lại ngay và cảm ơn.”\n- GV nêu: “Tự ý mở hộp bút của bạn để lấy bút dùng.”\n- GV dẫn vào bài: “Tiết học hôm nay giúp các em luyện tập bài 1, 2, 3, 4 và vận dụng để tôn trọng tài sản của người khác.”`,
        hs: `- HS chuẩn bị thẻ mặt cười/mặt mếu, lắng nghe hành vi GV nêu.\n- HS giơ thẻ mặt cười, giải thích: đó là việc nên làm.\n- HS giơ thẻ mặt mếu, giải thích: chưa đúng vì chưa xin phép bạn.\n- HS lắng nghe, mở SGK phần Luyện tập.`,
        hsImgUrl: diagrams.activity,
        hsImgTitle: 'Vòng tròn chia sẻ & Trò chơi giơ thẻ'
      },
      {
        content: '2. LUYỆN TẬP\nHoạt động 1: Bài 1 - Bày tỏ ý kiến & Bài 2 - Nhận xét hành vi',
        objective: 'Biết bày tỏ ý kiến, nhận xét hành vi, đưa ra lời khuyên về tôn trọng tài sản của người khác.\n- Mục tiêu tích hợp: HS hiểu quyền về tài sản, quyền riêng tư; rèn thái độ trung thực, trách nhiệm, không lấy của rơi làm của riêng.',
        lvd: '15 phút',
        gv: `- GV yêu cầu HS đọc bài tập 1: “Em đồng tình hay không đồng tình với ý kiến nào dưới đây? Vì sao?”\n- GV nêu lần lượt ý kiến a, b, c, d về việc xin phép, giữ gìn và trả tài sản đúng hẹn.\n- GV đặt câu hỏi dẫn tích hợp QCN: Khi bạn tự ý lấy đồ, mở cặp hoặc sử dụng thiết bị của em khi chưa được phép, em có quyền gì và nên nhắc bạn thế nào?\n- DIỄN GIẢI TÍCH HỢP QCN: Mỗi người đều có quyền sở hữu, sử dụng và bảo vệ tài sản hợp pháp của mình; đồng thời có quyền riêng tư đối với đồ dùng, cặp sách, vở ghi, thiết bị học tập và thông tin cá nhân.\n- GV hướng dẫn HS thảo luận nhóm 4 quan sát 5 tranh bài tập 2 trong SGK, nêu bạn nào đã biết hoặc chưa biết tôn trọng tài sản của người khác.`,
        hs: `- 1 HS đọc yêu cầu; cả lớp theo dõi các ý kiến trong SGK.\n- HS trả lời đồng tình (ý kiến a, d) và không đồng tình (ý kiến b, c), giải thích lí do rõ ràng.\n- HS nêu được: Em có quyền được tôn trọng tài sản và quyền riêng tư; em nhắc bạn nhẹ nhàng cần xin phép trước khi sử dụng.\n- HS thảo luận nhóm 4, phân công bạn trình bày từng tranh bài tập 2: không tự ý lấy bút, không vẽ lên tường, không nghịch máy tính của mẹ, nhặt được mũ cần trả lại.`,
        contentImgUrl: gradeImg?.imgUrl || cfg.heroImage,
        contentImgTitle: 'Hình SGK: Bài tập 1 & 2 - Bày tỏ ý kiến và nhận xét hành vi tôn trọng tài sản'
      },
      {
        content: 'Hoạt động 2: Bài 3 - Khuyên bạn & Bài 4 - Xử lí tình huống',
        objective: 'Biết đưa ra lời khuyên lịch sự và xử lí các tình huống thực tiễn thể hiện sự trung thực, tôn trọng tài sản của người khác.',
        lvd: '12 phút',
        gv: `- GV yêu cầu HS làm việc nhóm đôi bài tập 3: chọn tình huống a (Quân tự ý dùng đồ), b (Hằng mượn đồ không giữ cẩn thận), c (Tùng mượn đồ không trả lại) và viết lời khuyên ngắn gọn, lịch sự.\n- GV yêu cầu HS đọc các tình huống bài tập 4: (a) Đức và Hải nhặt được quả bóng ở sân trường; (b) Tâm hỏi mượn Lan xe đạp mà Lan mượn của bạn; (c) Em trai Nam muốn hái táo nhà hàng xóm.\n- DIỄN GIẢI TÍCH HỢP LÝ TƯỞNG CÁCH MẠNG, ĐẠO ĐỨC, LỐI SỐNG: Tôn trọng tài sản của người khác gắn liền với đức tính trung thực, ngay thẳng, không tham của rơi, biết trả lại đồ nhặt được.\n- GV chốt: “Biết tôn trọng tài sản của người khác là biết hỏi mượn, giữ gìn, trả lại, xin lỗi và khắc phục khi có lỗi.”`,
        hs: `- HS thảo luận nhóm đôi, viết lời khuyên vào phiếu học tập cho từng tình huống a, b, c.\n- HS thảo luận nhóm 4 xử lí tình huống bài 4: đem quả bóng nộp cho thầy cô/bảo vệ tìm người mất; không tự ý cho mượn xe khi chưa hỏi chủ xe; xin phép bác hàng xóm trước khi hái quả.\n- HS lắng nghe, ghi nhớ các biểu hiện đúng và tự liên hệ bản thân.`,
        hsImgUrl: diagrams.main,
        hsImgTitle: 'Sơ đồ sân khấu đóng vai xử lí tình huống'
      },
      {
        content: '3. VẬN DỤNG - TRẢI NGHIỆM\n- Chia sẻ việc làm, xây dựng “Góc tìm đồ” và đọc thông điệp cuối bài.',
        objective: 'Vận dụng bài học để chia sẻ, thực hiện và nhắc nhở người khác tôn trọng tài sản của người khác.',
        lvd: '5 phút',
        gv: `- GV nêu nhiệm vụ: “Chia sẻ những việc em đã và sẽ làm để thể hiện sự tôn trọng tài sản của người khác.”\n- GV hướng dẫn HS đề xuất xây dựng “Góc tìm đồ” của lớp và viết cam kết “Em tôn trọng tài sản của người khác”.\n- GV mời HS đọc thông điệp cuối bài: “Tài sản không phải của ta / Chớ nên xâm phạm mới là người ngay.”`,
        hs: `- HS chia sẻ: em trả lại đồ bạn để quên; em xin phép trước khi mượn; em sẽ giữ gìn đồ dùng chung của lớp.\n- HS đề xuất cách thực hiện, viết cam kết cá nhân.\n- HS đọc đồng thanh thông điệp, ghi nhớ bài học.`
      }
    ];

    return {
      id: `plan_dao_duc_k4_t${rule.ppct}_w${week}`,
      subject: 'dao_duc',
      grade: 4,
      week,
      lessonNum: rule.ppct,
      topic: 'CHỦ ĐỀ 4: TÔN TRỌNG TÀI SẢN CỦA NGƯỜI KHÁC',
      title: 'Bài 4: TÔN TRỌNG TÀI SẢN CỦA NGƯỜI KHÁC (TIẾT 3)',
      rows: daoDuc4Rows,
      specialCompetencies: {
        healthCare: 'Biết bày tỏ ý kiến đồng tình hoặc không đồng tình với các nhận định về tôn trọng tài sản của người khác.',
        basicMovement: 'Biết nhận xét hành vi tôn trọng hoặc chưa tôn trọng tài sản của người khác; biết đưa ra lời khuyên phù hợp.',
        sportsCompetency: 'Biết xử lí các tình huống thực tiễn và thực hiện việc làm thể hiện sự trung thực, tôn trọng tài sản của người khác.',
        disabledStudents: rule.disabledStudentsNote
      },
      generalCompetencies: {
        selfControl: 'Tự chủ và tự học: Tự giác tìm hiểu bài học, chủ động hoàn thành nhiệm vụ được giao.',
        communication: 'Giao tiếp và hợp tác: Biết trao đổi, lắng nghe, hợp tác với bạn khi thảo luận, nhận xét và đóng vai.',
        problemSolving: 'Giải quyết vấn đề và sáng tạo: Biết lựa chọn cách ứng xử phù hợp trong các tình huống đạo đức.',
        disabledStudents: 'Điều chỉnh mức độ yêu cầu phù hợp, khích lệ HS tham gia giơ thẻ và chia sẻ cùng bạn.'
      },
      qualities: {
        patriotism: 'Nhân ái: Biết quan tâm đến cảm xúc, quyền lợi chính đáng của người khác.',
        kindness: 'Trung thực: Biết nói thật, nhận lỗi, sửa lỗi và tôn trọng điều đúng.',
        diligence: 'Chăm chỉ: Tích cực tham gia thảo luận nhóm và rèn luyện hành vi chuẩn mực.',
        honesty: 'Trung thực: Không lấy của rơi làm của riêng, biết trả lại đồ nhặt được.',
        responsibility: 'Trách nhiệm: Có ý thức thực hiện việc làm phù hợp với bài học trong gia đình, nhà trường và cộng đồng.'
      },
      integrations: {
        digitalSkill: 'Tích hợp QCN',
        digitalDescription: 'HS hiểu quyền về tài sản và quyền riêng tư; biết xin phép, giữ gìn và không tự ý sử dụng tài sản của người khác.',
        lifeSkills: 'Tích hợp lý tưởng cách mạng, đạo đức, lối sống: HS thể hiện thái độ trung thực, tôn trọng tài sản của người khác; biết nhắc bạn trả lại đồ, không lấy của rơi làm của riêng.',
        environmentalEducation: 'Giữ gìn đồ dùng chung của lớp học và cơ sở vật chất nhà trường.'
      },
      signatures: {
        locationDate: customApprovalDate,
        bgh: settings.approverPrincipal || 'Võ Thị Thuận',
        headTeacher: settings.approverHead || 'Phạm Hồng Nhung',
        teacher: settings.teacherName || 'Lê Quốc Hưng'
      },
      locationEquipment: {
        location: cfg.defaultLocation,
        equipmentGv: 'Máy tính, ti vi, tranh ảnh SGK, phiếu học tập, thẻ mặt cười/mặt mếu, bảng nhóm.',
        equipmentHs: 'SGK, vở ghi, bút màu, đồ dùng cá nhân phục vụ hoạt động chia sẻ và đóng vai.'
      },
      postLessonAdjustment: ''
    };
  }

  if (subject === 'dao_duc' && grade === 5) {
    const daoDuc5Rows: LessonRow[] = [
      {
        content: '1. Khởi động\n- Nghe/hát bài “Em yêu cây xanh” và dẫn dắt vào bài mới.',
        objective: 'Tạo tâm thế, hứng thú học tập cho HS để dẫn vào bài mới.',
        lvd: '5 phút',
        gv: `- GV tổ chức cho HS cùng nhau nghe/ hát bài “Em yêu cây xanh” (sáng tác: Hoàng Văn Yến) và trả lời câu hỏi: Vì sao bạn nhỏ trong bài hát lại muốn trồng nhiều cây xanh?\n- GV nhận xét, kết luận, dẫn vào bài mới: Môi trường cho chúng ta không khí để hít thở, đất đai để trồng trọt, cây xanh cho bóng mát... Bảo vệ môi trường sống là bảo vệ chính cuộc sống của chúng ta.`,
        hs: `- HS cùng nhau nghe/hát và trả lời câu hỏi:\n+ Vì trồng nhiều cây xanh sẽ có nhiều bóng mát, ngôi trường có nhiều hoa đẹp.\n+ Cây xanh còn tạo môi trường sống cho chim hót vui và cho con người nhiều hoa quả chín.`
      },
      {
        content: '2. Khám phá · Hoạt động 1: Tìm hiểu các loại môi trường sống',
        objective: 'HS kể được tên các loại môi trường sống.\n- Mục tiêu tích hợp AI 5.D1.1: HS tìm hiểu dự án nhỏ “Dạy máy bảo vệ môi trường”, xác định vấn đề rác thải, chuẩn bị dữ liệu, dạy máy nhận biết và kiểm tra kết quả.',
        lvd: '10 phút',
        gv: `- GV hướng dẫn HS làm việc nhóm đôi quan sát tranh, giải câu đố “Tôi là ai?” và trả lời: Có các loại môi trường sống chủ yếu nào trong bức tranh? Kể thêm các loại môi trường sống khác.\n- GV diễn giải tích hợp AI 5.D1.1: Giới thiệu dự án nhỏ “Dạy máy bảo vệ môi trường” bằng Scratch AI hoặc Teachable Machine. Cho HS quan sát bộ dữ liệu mẫu (môi trường sạch, rác thải nhựa, lá cây, chai nhựa) để hiểu muốn máy nhận biết đúng cần chuẩn bị dữ liệu chuẩn và con người vẫn phải tự giác hành động đúng.`,
        hs: `- HS làm việc cá nhân, thảo luận nhóm đôi giải câu đố “Tôi là ai?”: môi trường đất, môi trường nước, môi trường không khí.\n- Kể thêm: môi trường sinh vật, môi trường tự nhiên, môi trường nhân tạo...\n- HS quan sát ví dụ AI trình chiếu, nêu được máy nhận biết hình ảnh theo dữ liệu được dạy và con người cần tự giác không xả rác, biết phân loại rác.`,
        contentImgUrl: gradeImg?.imgUrl || cfg.heroImage,
        contentImgTitle: 'Hình SGK: Tìm hiểu các loại môi trường sống'
      },
      {
        content: 'Hoạt động 2 & 3: Tìm hiểu vì sao phải bảo vệ và những việc cần làm để bảo vệ môi trường sống',
        objective: 'HS nêu được ý nghĩa và biết được những việc cần làm để bảo vệ môi trường sống.\n- Mục tiêu tích hợp BVMT: HS nhận biết trách nhiệm bảo vệ môi trường sống.',
        lvd: '15 phút',
        gv: `- GV hướng dẫn HS thảo luận nhóm 4 đọc thông tin và xem video minh họa 02 tình huống xả rác xuống sông, hồ và đốt rác thải nhựa gây ô nhiễm không khí.\n- GV diễn giải tích hợp BVMT: Khi đất, nước, không khí bị ô nhiễm, sức khỏe con người và sinh vật đều bị tác động; mỗi HS cần không xả rác, tiết kiệm điện nước, giảm túi ni-lông.\n- GV tổ chức nhóm 4 quan sát 8 tranh SGK nêu việc cần làm (trồng cây, báo nguy cơ cháy rừng, dọn vệ sinh, phân loại rác, dùng túi thân thiện, tái chế...).\n- GV chốt kiến thức và mời HS đọc thông điệp: “Môi trường là của chúng ta / Giữ gìn, bảo vệ mới là văn minh.”`,
        hs: `- HS đọc thông tin, xem video và nêu tác hại của ô nhiễm môi trường đến sức khỏe con người.\n- HS liên hệ: Em cần bỏ rác đúng nơi quy định, tiết kiệm nước và chăm sóc cây xanh.\n- Đại diện nhóm trình bày nội dung 8 tranh SGK và kể thêm việc làm tại nhà, trường học, nơi công cộng.\n- HS đọc và chia sẻ ý nghĩa thông điệp bài học.`,
        hsImgUrl: diagrams.group,
        hsImgTitle: 'Quy trình 3 bước xử lí tình huống đạo đức'
      },
      {
        content: '3. Vận dụng - Trải nghiệm\n- Nêu việc làm cụ thể bảo vệ môi trường trong tuần và dặn dò.',
        objective: 'HS bước đầu vận dụng việc bảo vệ môi trường sống vào một việc cụ thể sau tiết học.',
        lvd: '5 phút',
        gv: `- GV yêu cầu HS nêu nhanh một việc em sẽ làm trong tuần này để bảo vệ môi trường sống ở nhà, ở trường hoặc nơi công cộng.\n- GV củng cố, dặn dò: “Về nhà, em quan sát và ghi lại một việc cụ thể em đã hoặc sẽ làm để bảo vệ môi trường sống; chuẩn bị chia sẻ ở tiết sau.”`,
        hs: `- HS chia sẻ ngắn gọn: “Em sẽ bỏ rác đúng nơi quy định, tiết kiệm nước, chăm sóc cây xanh, không dùng túi ni-lông khi không cần thiết.”\n- HS ghi nhiệm vụ vào vở và chuẩn bị cho tiết học sau.`
      }
    ];

    return {
      id: `plan_dao_duc_k5_t${rule.ppct}_w${week}`,
      subject: 'dao_duc',
      grade: 5,
      week,
      lessonNum: rule.ppct,
      topic: 'CHỦ ĐỀ 5. BẢO VỆ MÔI TRƯỜNG SỐNG',
      title: 'BÀI 5. BẢO VỆ MÔI TRƯỜNG SỐNG (TIẾT 1)',
      rows: daoDuc5Rows,
      specialCompetencies: {
        healthCare: 'Nêu được các loại môi trường sống chủ yếu: môi trường đất, môi trường nước, môi trường không khí và một số môi trường khác.',
        basicMovement: 'Biết vì sao phải bảo vệ môi trường sống.',
        sportsCompetency: 'Biết nêu những việc cần làm để bảo vệ môi trường sống ở nhà, ở trường, ở nơi công cộng phù hợp với khả năng.',
        disabledStudents: rule.disabledStudentsNote
      },
      generalCompetencies: {
        selfControl: 'Tự chủ và tự học: Chủ động quan sát tranh, đọc thông tin, nêu ý kiến về môi trường sống.',
        communication: 'Giao tiếp và hợp tác: Biết thảo luận nhóm đôi, nhóm 4, lắng nghe và bổ sung ý kiến cho bạn.',
        problemSolving: 'Giải quyết vấn đề và sáng tạo: Biết đề xuất việc làm phù hợp để bảo vệ môi trường sống.',
        disabledStudents: 'Giảm nhẹ mức độ câu hỏi, khích lệ HS quan sát tranh và nêu 1 việc làm đơn giản bảo vệ môi trường.'
      },
      qualities: {
        patriotism: 'Yêu nước: Biết trân trọng, giữ gìn môi trường sống xanh, sạch, đẹp của quê hương, đất nước.',
        kindness: 'Nhân ái: Biết yêu thiên nhiên, bảo vệ cây xanh và sinh vật xung quanh.',
        diligence: 'Chăm chỉ: Tích cực tham gia dọn vệ sinh lớp học, sân trường.',
        honesty: 'Trung thực: Tự giác nhận xét hành vi bảo vệ môi trường của bản thân.',
        responsibility: 'Trách nhiệm: Tự giác thực hiện những việc làm bảo vệ môi trường sống.'
      },
      integrations: {
        digitalSkill: 'Tích hợp AI 5.D1.1',
        digitalDescription: 'Công cụ Scratch AI hoặc Teachable Machine: HS tìm hiểu dự án nhỏ “Dạy máy bảo vệ môi trường”, xác định vấn đề rác thải, chuẩn bị dữ liệu, dạy máy nhận biết và kiểm tra kết quả.',
        lifeSkills: 'Kĩ năng phân loại rác thải và nhắc nhở người thân giữ vệ sinh chung.',
        environmentalEducation: 'Tích hợp BVMT: HS nhận biết trách nhiệm bảo vệ môi trường sống.'
      },
      signatures: {
        locationDate: customApprovalDate,
        bgh: settings.approverPrincipal || 'Võ Thị Thuận',
        headTeacher: settings.approverHead || 'Phạm Hồng Nhung',
        teacher: settings.teacherName || 'Lê Quốc Hưng'
      },
      locationEquipment: {
        location: cfg.defaultLocation,
        equipmentGv: 'SGK, SGV, Vở Bài tập Đạo đức 5; tranh ảnh SGK; video minh họa theo TT 37/2021/TT-BGDĐT; máy tính, Scratch AI / Teachable Machine.',
        equipmentHs: 'SGK Đạo đức 5, phiếu học tập, giấy nháp, bút màu, sticker.'
      },
      postLessonAdjustment: ''
    };
  }

  const rows: LessonRow[] = [
    {
      content: `1. KHỞI ĐỘNG\n- ${rule.warmupActivity}.\n- Kết nối giới thiệu bài học: ${rule.cleanTitle}.`,
      objective: `Tạo tâm thế vui tươi, hứng thú học tập và kết nối trải nghiệm của học sinh với bài học "${rule.cleanTitle}".`,
      lvd: '5 phút',
      gv: `- GV ổn định lớp, kiểm tra đồ dùng học tập môn ${cfg.name} của học sinh.\n- Tổ chức hoạt động khởi động "${rule.warmupActivity}" tạo không khí hứng khởi.\n- Đặt câu hỏi gợi mở kết nối kiến thức cũ với bài học mới, ghi tên bài lên bảng.`,
      hs: `- Lớp trưởng ổn định hàng ngũ, báo cáo sĩ số.\n- Học sinh hào hứng tham gia hoạt động khởi động theo hướng dẫn của GV.\n- Lắng nghe, nhắc lại tên bài học và xác định mục tiêu tiết học.`,
      hsImgUrl: diagrams.main,
      hsImgTitle: `Sơ đồ tổ chức lớp học ${cfg.name}`
    },
    {
      content: `2. KHÁM PHÁ (HÌNH THÀNH KIẾN THỨC MỚI)\n- Trọng tâm: ${rule.focusActivity}.\n- Quan sát tranh ảnh / học liệu SGK ${cfg.name} Khối ${grade}.`,
      objective: `Giúp học sinh quan sát tranh ảnh SGK, chiếm lĩnh kiến thức và kĩ năng trọng tâm: "${rule.focusActivity}".`,
      lvd: '12 phút',
      gv: `- GV trình chiếu hình ảnh SGK trực quan, hướng dẫn học sinh quan sát và nêu nhận xét.\n- Làm mẫu / giảng giải rõ từng bước thực hiện "${rule.focusActivity}".\n- Đặt câu hỏi phân hóa giúp mọi học sinh nắm chắc nội dung trọng tâm, uốn nắn kịp thời các điểm chưa chính xác.`,
      hs: `- Quan sát kĩ tranh ảnh SGK và thao tác mẫu của giáo viên.\n- Thảo luận cặp đôi / nhóm 4 trả lời câu hỏi khám phá.\n- Thực hiện thử nghiệm bước đầu và ghi nhớ kiến thức cốt lõi.`,
      contentImgUrl: gradeImg?.imgUrl || cfg.heroImage,
      contentImgTitle: gradeImg?.title || `Tranh minh họa SGK ${cfg.name} Khối ${grade}`
    },
    {
      content: `3. LUYỆN TẬP - THỰC HÀNH\n- Thực hành cá nhân / cặp đôi và ${rule.practiceActivity}.\n- Trình bày, nhận xét và hoàn thiện sản phẩm/kĩ năng.`,
      objective: `Củng cố kiến thức đã học thông qua hoạt động "${rule.practiceActivity}"; rèn kĩ năng hợp tác nhóm và tự tin trình bày.`,
      lvd: '13 phút',
      gv: `- Giao nhiệm vụ thực hành cụ thể cho từng nhóm, quy định rõ thời gian và tiêu chí đánh giá.\n- Đi đến từng nhóm quan sát, hỗ trợ học sinh gặp khó khăn và khích lệ sự sáng tạo.\n- Tổ chức cho đại diện các nhóm trình diễn / báo cáo kết quả, khen ngợi và nhận xét mang tính động viên.`,
      hs: `- Tích cực luyện tập cá nhân rồi hợp tác hoàn thiện nhiệm vụ nhóm.\n- Tự tin trình bày kết quả/sản phẩm trước lớp.\n- Lắng nghe, góp ý tích cực và học hỏi cách làm hay từ nhóm bạn.`,
      hsImgUrl: diagrams.activity,
      hsImgTitle: `Hình thức tổ chức luyện tập ${cfg.name}`
    },
    {
      content: `4. VẬN DỤNG - TRẢI NGHIỆM\n- ${rule.applyActivity}.\n- Củng cố bài học và dặn dò chuẩn bị tiết sau.`,
      objective: `Giúp học sinh vận dụng kiến thức, kĩ năng môn ${cfg.name} vào thực tiễn gia đình, nhà trường và cộng đồng.`,
      lvd: '5 phút',
      gv: `- Đặt câu hỏi liên hệ thực tiễn giúp học sinh vận dụng kiến thức ${cfg.name} vào cuộc sống gia đình và cộng đồng.\n- Tuyên dương những cá nhân, nhóm hoạt động nổi bật trong tiết học.\n- Dặn dò HS chuẩn bị đầy đủ SGK và đồ dùng cho tiết học tiếp theo.`,
      hs: `- Chia sẻ dự định áp dụng bài học vào sinh hoạt hằng ngày.\n- Tự đánh giá mức độ hoàn thành nhiệm vụ của bản thân.\n- Thu dọn gọn gàng đồ dùng học tập, giữ vệ sinh lớp học sạch sẽ.`
    }
  ];

  return {
    id: `plan_${subject}_k${grade}_t${rule.ppct}_w${week}`,
    subject,
    grade,
    week,
    lessonNum: rule.ppct,
    topic: rule.topic,
    title: rule.cleanTitle,
    rows,
    specialCompetencies: {
      healthCare: `${cfg.competencyLabels.comp1}: Thực hiện đúng yêu cầu nội dung "${rule.focusActivity}" phù hợp lứa tuổi Khối ${grade}.`,
      basicMovement: `${cfg.competencyLabels.comp2}: Biết quan sát, phân tích tranh ảnh SGK và chia sẻ cảm nhận, hiểu biết về "${rule.cleanTitle}".`,
      sportsCompetency: `${cfg.competencyLabels.comp3}: Vận dụng linh hoạt kiến thức, kĩ năng môn ${cfg.name} vào học tập và đời sống hằng ngày.`,
      disabledStudents: rule.disabledStudentsNote
    },
    generalCompetencies: {
      selfControl: 'Tự chủ và tự học: Chủ động chuẩn bị đồ dùng, tự giác hoàn thành nhiệm vụ học tập.',
      communication: 'Giao tiếp và hợp tác: Biết lắng nghe, trao đổi và phối hợp nhịp nhàng khi làm việc nhóm.',
      problemSolving: 'Giải quyết vấn đề và sáng tạo: Linh hoạt xử lí tình huống và thể hiện ý tưởng riêng trong thực hành.',
      disabledStudents: 'Điều chỉnh mức độ yêu cầu hợp lí, tạo môi trường thân thiện giúp học sinh hòa nhập tự tin.'
    },
    qualities: {
      patriotism: 'Yêu nước: Tự hào về vẻ đẹp quê hương, văn hóa và truyền thống dân tộc Việt Nam.',
      kindness: 'Nhân ái: Yêu thương gia đình, kính trọng thầy cô, đoàn kết và sẵn sàng giúp đỡ bạn bè.',
      diligence: 'Chăm chỉ: Tích cực tham gia các hoạt động khám phá, thực hành và vận dụng.',
      honesty: 'Trung thực: Thật thà trong đánh giá bản thân và góp ý chân thành cho bạn.',
      responsibility: 'Trách nhiệm: Có ý thức hoàn thành nhiệm vụ được giao, giữ gìn vệ sinh và bảo quản đồ dùng.'
    },
    integrations: {
      digitalSkill: rule.digitalCode,
      digitalDescription: rule.digitalNote,
      lifeSkills: rule.lifeSkillsNote,
      environmentalEducation: rule.envNote
    },
    signatures: {
      locationDate: customApprovalDate,
      bgh: settings.approverPrincipal || 'Võ Thị Thuận',
      headTeacher: settings.approverHead || 'Phạm Hồng Nhung',
      teacher: settings.teacherName || 'Lê Quốc Hưng'
    },
    locationEquipment: {
      location: cfg.defaultLocation,
      equipmentGv: cfg.defaultEquipGv,
      equipmentHs: cfg.defaultEquipHs
    },
    postLessonAdjustment: ''
  };
}

// =============================================================================
// KIỂM ĐỊNH ĐỒNG BỘ CHUẨN SGK THEO BỘ MÔN
// =============================================================================
export function auditSubjectCurriculumSync(
  subject: SubjectId,
  plans: MasterPlanItem[],
  scheduleRows: WeeklyMasterScheduleRow[],
  week: number
): SubjectAuditReport {
  const items: SubjectAuditCheckItem[] = [];
  let totalChecks = 0;
  let passedChecks = 0;

  plans.forEach((plan, idx) => {
    const rule = getSubjectCurriculumRule(subject, plan.grade, week, idx % SUBJECTS_MAP[subject].periodsPerWeekPerGrade);
    const matchingSchedule = scheduleRows.find((r) => r.grade === plan.grade && r.ppct === plan.lessonNum);
    const titleMatches = !matchingSchedule || matchingSchedule.lessonTitle.toLowerCase().includes(plan.title.slice(0, 10).toLowerCase());
    const hasVisuals = plan.rows.some((r) => Boolean(r.contentImgUrl));
    const hasDisabledNote = Boolean(plan.specialCompetencies?.disabledStudents?.trim());

    totalChecks += 3;
    if (titleMatches) passedChecks += 1;
    if (hasVisuals) passedChecks += 1;
    if (hasDisabledNote) passedChecks += 1;

    items.push({
      grade: plan.grade,
      ppct: plan.lessonNum,
      expectedTitle: rule.cleanTitle,
      currentTitle: plan.title,
      expectedWarmup: rule.warmupActivity,
      expectedPractice: rule.practiceActivity,
      titleMatches,
      hasVisuals,
      hasDisabledNote,
      status: titleMatches && hasVisuals && hasDisabledNote ? 'synced' : 'mismatch'
    });
  });

  const overallSyncRate = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;

  return {
    overallSyncRate,
    totalChecks,
    passedChecks,
    items
  };
}
