import { LessonRow, SgkImageItem, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from './multiSubjectData';

export type SlideThemeId =
  | 'am_nhac_stage'
  | 'my_thuat_atelier'
  | 'lich_su_heritage'
  | 'tnxh_nature'
  | 'dao_duc_garden'
  | 'chalkboard_pro';

export interface SlideThemeDefinition {
  id: SlideThemeId;
  name: string;
  subjectHint: SubjectId | 'all';
  description: string;
  stageBgClass: string;
  cardBgClass: string;
  titleTextClass: string;
  bodyTextClass: string;
  mutedTextClass: string;
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  previewSwatch: string;
  isDark: boolean;
}

export const SLIDE_THEMES: SlideThemeDefinition[] = [
  {
    id: 'dao_duc_garden',
    name: 'Khu Vườn Đạo Đức',
    subjectHint: 'dao_duc',
    description: 'Sáng rõ, ấm áp, tương phản cao trên tivi và máy chiếu lớp học.',
    stageBgClass: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50',
    cardBgClass: 'bg-white/95 border border-emerald-200/80 shadow-sm',
    titleTextClass: 'text-emerald-950',
    bodyTextClass: 'text-slate-800',
    mutedTextClass: 'text-emerald-700',
    accentBgClass: 'bg-emerald-600 text-white',
    accentTextClass: 'text-emerald-700',
    accentBorderClass: 'border-emerald-300',
    previewSwatch: 'linear-gradient(135deg, #059669, #f59e0b)',
    isDark: false,
  },
  {
    id: 'am_nhac_stage',
    name: 'Sân Khấu Giai Điệu',
    subjectHint: 'am_nhac',
    description: 'Nền xanh đêm sân khấu nghệ thuật cùng điểm nhấn vàng ấm sang trọng.',
    stageBgClass: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950',
    cardBgClass: 'bg-white/10 border border-white/15 backdrop-blur-xs',
    titleTextClass: 'text-white',
    bodyTextClass: 'text-indigo-50',
    mutedTextClass: 'text-amber-300',
    accentBgClass: 'bg-amber-400 text-slate-950',
    accentTextClass: 'text-amber-300',
    accentBorderClass: 'border-amber-400/50',
    previewSwatch: 'linear-gradient(135deg, #312e81, #f59e0b)',
    isDark: true,
  },
  {
    id: 'my_thuat_atelier',
    name: 'Xưởng Vẽ Sắc Màu',
    subjectHint: 'my_thuat',
    description: 'Nền giấy vẽ mỹ thuật tinh tế kết hợp sắc đỏ san hô và xanh cô-ban.',
    stageBgClass: 'bg-gradient-to-br from-rose-50 via-orange-50 to-sky-50',
    cardBgClass: 'bg-white/95 border border-rose-200/80 shadow-sm',
    titleTextClass: 'text-slate-900',
    bodyTextClass: 'text-slate-700',
    mutedTextClass: 'text-rose-700',
    accentBgClass: 'bg-rose-600 text-white',
    accentTextClass: 'text-rose-600',
    accentBorderClass: 'border-rose-300',
    previewSwatch: 'linear-gradient(135deg, #e11d48, #0284c7)',
    isDark: false,
  },
  {
    id: 'lich_su_heritage',
    name: 'Hành Trình Di Sản',
    subjectHint: 'lich_su',
    description: 'Tông giấy cổ truyền thống, điểm nhấn son trầm phù hợp Lịch sử & Địa lí.',
    stageBgClass: 'bg-gradient-to-br from-amber-50 via-orange-50/80 to-stone-100',
    cardBgClass: 'bg-white/95 border border-amber-300/80 shadow-sm',
    titleTextClass: 'text-amber-950',
    bodyTextClass: 'text-stone-800',
    mutedTextClass: 'text-amber-800',
    accentBgClass: 'bg-amber-700 text-white',
    accentTextClass: 'text-amber-800',
    accentBorderClass: 'border-amber-400',
    previewSwatch: 'linear-gradient(135deg, #b45309, #78350f)',
    isDark: false,
  },
  {
    id: 'tnxh_nature',
    name: 'Khám Phá Thiên Nhiên',
    subjectHint: 'tnxh',
    description: 'Tươi mát sắc xanh sinh học và bầu trời trong lành cho Tự nhiên & Xã hội.',
    stageBgClass: 'bg-gradient-to-br from-sky-50 via-cyan-50 to-emerald-50',
    cardBgClass: 'bg-white/95 border border-sky-200 shadow-sm',
    titleTextClass: 'text-sky-950',
    bodyTextClass: 'text-slate-800',
    mutedTextClass: 'text-sky-700',
    accentBgClass: 'bg-sky-600 text-white',
    accentTextClass: 'text-sky-700',
    accentBorderClass: 'border-sky-300',
    previewSwatch: 'linear-gradient(135deg, #0284c7, #10b981)',
    isDark: false,
  },
  {
    id: 'chalkboard_pro',
    name: 'Bảng Phấn Xanh Lên Lớp',
    subjectHint: 'all',
    description: 'Mô phỏng bảng xanh truyền thống chữ trắng phấn vàng cực dễ nhìn từ cuối lớp.',
    stageBgClass: 'bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-900',
    cardBgClass: 'bg-emerald-900/55 border border-emerald-500/35',
    titleTextClass: 'text-amber-200',
    bodyTextClass: 'text-emerald-50',
    mutedTextClass: 'text-emerald-300',
    accentBgClass: 'bg-amber-300 text-emerald-950',
    accentTextClass: 'text-amber-300',
    accentBorderClass: 'border-amber-300/60',
    previewSwatch: 'linear-gradient(135deg, #064e3b, #fde68a)',
    isDark: true,
  },
];

export const DEFAULT_THEME_BY_SUBJECT: Record<SubjectId, SlideThemeId> = {
  am_nhac: 'am_nhac_stage',
  my_thuat: 'my_thuat_atelier',
  lich_su: 'lich_su_heritage',
  tnxh: 'tnxh_nature',
  dao_duc: 'dao_duc_garden',
};

export type SlideKind =
  | 'cover'
  | 'warmup_game'
  | 'discover'
  | 'youtube'
  | 'practice'
  | 'quiz'
  | 'mini_game'
  | 'apply'
  | 'summary';

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface MysteryBoxChallenge {
  id: string;
  label: string;
  question: string;
  answer: string;
  stars: number;
}

export interface InteractiveSlide {
  id: string;
  order: number;
  kind: SlideKind;
  phaseLabel: string;
  title: string;
  subtitle: string;
  bullets: string[];
  imageUrl?: string;
  imageCaption?: string;
  youtubeUrl?: string;
  youtubeSearchQuery?: string;
  robotScript: string;
  timerSeconds?: number;
  quizQuestions?: QuizQuestion[];
  mysteryBoxes?: MysteryBoxChallenge[];
  warmupStatements?: Array<{
    statement: string;
    isTrue: boolean;
    feedback: string;
  }>;
}

export const SLIDE_KIND_LABELS: Record<SlideKind, string> = {
  cover: 'Trang bìa & Giới thiệu',
  warmup_game: 'Trò chơi Khởi động',
  discover: 'Khám phá kiến thức',
  youtube: 'Video học liệu YouTube',
  practice: 'Thực hành & Thảo luận',
  quiz: 'Tương tác Quiz trắc nghiệm',
  mini_game: 'Trò chơi Hộp quà bí mật',
  apply: 'Vận dụng thực tế',
  summary: 'Tổng kết & Tuyên dương',
};

export function extractYouTubeVideoId(urlOrId: string): string | null {
  const raw = (urlOrId || '').trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = u.pathname.match(/\/(embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match?.[2]) return match[2];
  } catch {
    const fallbackMatch = raw.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (fallbackMatch?.[1]) return fallbackMatch[1];
  }
  return null;
}

function splitRowBullets(text: string, fallback: string[]): string[] {
  const lines = (text || '')
    .split('\n')
    .map((l) => l.replace(/^[-•*+\d.)\s]+/, '').trim())
    .filter((l) => l.length > 4);
  return lines.length > 0 ? lines.slice(0, 4) : fallback;
}

export function buildDefault10SlideDeck(params: {
  subject: SubjectId;
  grade: number;
  week: number;
  topic: string;
  title: string;
  schoolName: string;
  teacherName: string;
  lessonRows: LessonRow[];
  subjectImages: SgkImageItem[];
}): InteractiveSlide[] {
  const { subject, grade, week, topic, title, schoolName, teacherName, lessonRows, subjectImages } = params;
  const subj = SUBJECTS_MAP[subject];
  const row0 = lessonRows[0];
  const row1 = lessonRows[1] || lessonRows[0];
  const row2 = lessonRows[2] || row1;
  const row3 = lessonRows[lessonRows.length - 1] || row2;

  const img1 = subjectImages.find((im) => String(im.grade) === String(grade)) || subjectImages[0];
  const img2 =
    subjectImages.find((im) => im.id !== img1?.id && String(im.grade) === String(grade)) ||
    subjectImages[1] ||
    img1;

  const ytQuery = `${subj.name} lớp ${grade} ${title} Kết nối tri thức`;

  const subjectQuizBank: Record<SubjectId, QuizQuestion[]> = {
    dao_duc: [
      {
        id: 'q1',
        question: `Khi muốn sử dụng đồ dùng học tập của bạn cùng lớp, em nên làm gì?`,
        options: [
          'Tự lấy dùng rồi trả lại sau',
          'Xin phép bạn trước, dùng giữ gìn và cảm ơn khi trả',
          'Nhờ bạn khác lấy hộ không cần nói',
          'Dùng xong để đâu cũng được',
        ],
        correctIndex: 1,
        explanation: 'Xin phép trước và giữ gìn đồ dùng của bạn thể hiện sự trung thực và tôn trọng người khác.',
      },
      {
        id: 'q2',
        question: `Hành động nào sau đây thể hiện trách nhiệm với tập thể và môi trường sống?`,
        options: [
          'Bỏ rác đúng nơi quy định và nhắc bạn cùng giữ sạch lớp',
          'Chỉ dọn chỗ ngồi của mình khi thầy cô kiểm tra',
          'Vứt giấy nháp xuống gầm bàn cho gọn',
          'Không tham gia trực nhật vì sợ bẩn tay',
        ],
        correctIndex: 0,
        explanation: 'Giữ gìn vệ sinh chung và tự giác bảo vệ môi trường là thói quen đẹp của học sinh tiểu học.',
      },
    ],
    am_nhac: [
      {
        id: 'q1',
        question: 'Khi hát tập thể cùng cả lớp, tư thế và cách lấy hơi nào là đúng nhất?',
        options: [
          'Ngồi cúi gập người và hát thật to',
          'Ngồi hoặc đứng thẳng lưng, thả lỏng vai, lấy hơi nhẹ giữa các câu hát',
          'Hát thật nhanh cho xong trước nhạc đệm',
          'Chỉ mấp máy môi không mở khẩu hình',
        ],
        correctIndex: 1,
        explanation: 'Tư thế thẳng lưng và lấy hơi đúng chỗ giúp giọng hát trong sáng, đều nhịp và vang đẹp.',
      },
      {
        id: 'q2',
        question: 'Nhạc cụ nào thường dùng để gõ đệm theo phách mạnh - nhẹ trong giờ Âm nhạc tiểu học?',
        options: ['Thanh phách và song loan', 'Thước kẻ nhựa', 'Bút chì màu', 'Cục tẩy'],
        correctIndex: 0,
        explanation: 'Thanh phách, song loan hoặc bộ gõ cơ thể giúp các em giữ nhịp chuẩn xác khi hát.',
      },
    ],
    my_thuat: [
      {
        id: 'q1',
        question: 'Để bức tranh có bố cục cân đối và nổi bật, hình ảnh chính nên đặt ở đâu?',
        options: [
          'Vẽ thật nhỏ ở sát mép dưới tờ giấy',
          'Sắp xếp cân đối ở vùng trung tâm, tỉ lệ hài hòa với hình phụ và nền',
          'Chỉ vẽ một góc nhỏ phía trên bên trái',
          'Không cần vẽ hình chính, chỉ tô màu nền',
        ],
        correctIndex: 1,
        explanation: 'Bố cục cân đối với hình ảnh chính rõ ràng giúp bức tranh sinh động và thu hút người xem.',
      },
      {
        id: 'q2',
        question: 'Cặp màu nào dưới đây tạo tương phản nóng - lạnh làm bức tranh thêm nổi bật?',
        options: [
          'Đỏ / Vàng cam kết hợp với Xanh lam / Xanh lục',
          'Chỉ dùng duy nhất một màu xám nhạt',
          'Không tô màu nền để giấy trắng hoàn toàn',
          'Tô tất cả chi tiết cùng một sắc độ đậm như nhau',
        ],
        correctIndex: 0,
        explanation: 'Kết hợp hài hòa gam màu nóng và lạnh cùng độ đậm - nhạt tạo chiều sâu cho tác phẩm.',
      },
    ],
    lich_su: [
      {
        id: 'q1',
        question: 'Khi quan sát lược đồ hoặc bản đồ địa lí, bước đầu tiên học sinh cần chú ý là gì?',
        options: [
          'Đọc tên bản đồ, bảng chú giải và xác định các hướng Bắc - Nam - Đông - Tây',
          'Chỉ xem màu sắc đẹp trên bản đồ',
          'Gấp sách lại không cần đối chiếu ký hiệu',
          'Đoán vị trí mà không xem chú giải',
        ],
        correctIndex: 0,
        explanation: 'Bảng chú giải và phương hướng là chìa khóa giúp đọc chính xác mọi thông tin trên bản đồ.',
      },
      {
        id: 'q2',
        question: 'Học sinh tiểu học cần làm gì để thể hiện lòng tự hào và giữ gìn di sản văn hóa quê hương?',
        options: [
          'Tìm hiểu lịch sử địa phương, giữ vệ sinh khi tham quan di tích và giới thiệu tới bạn bè',
          'Viết tên mình lên tường di tích làm kỷ niệm',
          'Bẻ cành hoa tại khu di tích lịch sử',
          'Không cần quan tâm đến truyền thống quê hương',
        ],
        correctIndex: 0,
        explanation: 'Tôn trọng, bảo vệ và lan tỏa giá trị di tích lịch sử là trách nhiệm đẹp của mỗi công dân nhí.',
      },
    ],
    tnxh: [
      {
        id: 'q1',
        question: 'Khi quan sát thực vật, động vật hoặc sự vật tự nhiên trong tranh SGK, em nên quan sát như thế nào?',
        options: [
          'Quan sát từ bao quát đến các bộ phận đặc trưng và nêu ích lợi của chúng',
          'Chỉ nhìn lướt qua trong 2 giây',
          'Không cần trao đổi với bạn cùng nhóm',
          'Đoán tên mà không nhìn đặc điểm',
        ],
        correctIndex: 0,
        explanation: 'Quan sát có trình tự giúp các em ghi nhớ chính xác đặc điểm và vai trò của sự vật quanh ta.',
      },
      {
        id: 'q2',
        question: 'Việc làm nào góp phần bảo vệ môi trường xanh - sạch - đẹp ngay tại trường học?',
        options: [
          'Chăm sóc bồn hoa, tiết kiệm nước, phân loại rác đúng thùng',
          'Bật điện và quạt cả khi lớp không có ai',
          'Xả vỏ bánh kẹo ra sân trường giờ ra chơi',
          'Giẫm lên cỏ trong vườn trường',
        ],
        correctIndex: 0,
        explanation: 'Những việc làm nhỏ mỗi ngày giúp bảo vệ thiên nhiên và giữ ngôi trường luôn tươi đẹp.',
      },
    ],
  };

  return [
    {
      id: 'slide_1',
      order: 1,
      kind: 'cover',
      phaseLabel: 'Trang 1 / 10 · Giới thiệu bài học',
      title,
      subtitle: `${subj.fullOfficialName.toUpperCase()} · LỚP ${grade} · TUẦN ${week}`,
      bullets: [
        `Chủ đề: ${topic}`,
        ...(schoolName?.trim() ? [`Đơn vị: ${schoolName.trim()}`] : []),
        ...(teacherName?.trim() ? [`Giáo viên giảng dạy: ${teacherName.trim()}`] : []),
      ],
      imageUrl: img1?.imgUrl,
      imageCaption: img1?.title,
      robotScript: `Xin chào tất cả các bạn học sinh lớp ${grade} thân mến! Mình là Rô-bốt MiMi. Hôm nay mình rất vui được đồng hành cùng thầy cô và cả lớp khám phá môn ${subj.name} với bài học: ${title}. Các bạn đã sẵn sàng chưa nào?`,
    },
    {
      id: 'slide_2',
      order: 2,
      kind: 'warmup_game',
      phaseLabel: 'Trang 2 / 10 · Khởi động sôi nổi',
      title: 'Trò Chơi Khởi Động: Đúng Hay Sai?',
      subtitle: 'Học sinh giơ thẻ Mặt Cười (Đúng) hoặc Mặt Mếu (Chưa đúng) và giải thích nhanh!',
      bullets: splitRowBullets(row0?.gv || '', [
        'Lắng nghe tình huống mở đầu do thầy cô và Rô-bốt MiMi nêu.',
        'Nhanh tay giơ thẻ chọn đáp án trong 5 giây.',
      ]),
      warmupStatements: [
        {
          statement: `Tích cực quan sát, giơ tay phát biểu và hợp tác cùng bạn sẽ giúp tiết ${subj.name} thêm vui và hiệu quả.`,
          isTrue: true,
          feedback: 'Hoàn toàn chính xác! Sự tự tin và hợp tác là bí quyết học thật giỏi.',
        },
        {
          statement: 'Khi thảo luận nhóm, chỉ cần một bạn làm hết còn các bạn khác ngồi nói chuyện riêng.',
          isTrue: false,
          feedback: 'Chưa đúng rồi! Mỗi thành viên trong nhóm đều cần đóng góp ý kiến và lắng nghe nhau.',
        },
        {
          statement: `Bài học "${title}" hôm nay sẽ giúp các em vận dụng được nhiều điều bổ ích vào cuộc sống hằng ngày.`,
          isTrue: true,
          feedback: 'Tuyệt vời! Chúng ta cùng bước vào hành trình khám phá ngay nhé!',
        },
      ],
      robotScript: `Trước khi vào bài mới, Rô-bốt MiMi mời cả lớp khởi động với trò chơi Đúng hay Sai thật vui nhộn nhé! Các bạn hãy lắng nghe thật kỹ và giơ thẻ thật nhanh nào!`,
    },
    {
      id: 'slide_3',
      order: 3,
      kind: 'discover',
      phaseLabel: 'Trang 3 / 10 · Khám phá 1',
      title: 'Quan Sát Tranh & Tư Liệu SGK',
      subtitle: 'Khai thác trực quan hình ảnh sách giáo khoa chuẩn GDPT 2018',
      bullets: splitRowBullets(row1?.gv || '', [
        `Quan sát kỹ hình ảnh minh họa SGK môn ${subj.name} lớp ${grade}.`,
        'Thảo luận nhóm đôi: Em nhìn thấy điều gì nổi bật trong bức tranh?',
        'Chia sẻ nhận xét trước lớp và lắng nghe bạn bổ sung.',
      ]),
      imageUrl: img1?.imgUrl,
      imageCaption: img1?.caption || img1?.title || `Hình ảnh minh họa SGK ${subj.name} lớp ${grade}`,
      robotScript: `Các bạn hãy hướng mắt lên màn hình, quan sát thật kỹ hình ảnh sách giáo khoa và trao đổi cùng bạn bên cạnh nhé. Rô-bốt MiMi rất mong chờ cánh tay phát biểu của các bạn!`,
    },
    {
      id: 'slide_4',
      order: 4,
      kind: 'discover',
      phaseLabel: 'Trang 4 / 10 · Khám phá 2',
      title: 'Kiến Thức Trọng Tâm Bài Học',
      subtitle: 'Ghi nhớ những ý cốt lõi sau khi thảo luận khám phá',
      bullets: splitRowBullets(row1?.hs || '', [
        `Nắm vững yêu cầu cần đạt của bài "${title}".`,
        'Biết liên hệ hình ảnh trực quan với kiến thức trọng tâm.',
        'Trình bày tự tin, rõ ràng ý hiểu của bản thân.',
      ]),
      imageUrl: img2?.imgUrl,
      imageCaption: img2?.title || 'Minh họa trọng tâm kiến thức',
      robotScript: `Bây giờ, chúng ta cùng chốt lại những kiến thức quan trọng nhất của bài học hôm nay. Các bạn hãy đọc nhẩm cùng thầy cô để ghi nhớ thật lâu nhé!`,
    },
    {
      id: 'slide_5',
      order: 5,
      kind: 'youtube',
      phaseLabel: 'Trang 5 / 10 · Video Học Liệu YouTube',
      title: `Video Tư Liệu Minh Họa: ${title}`,
      subtitle: 'Tìm kiếm nhanh trên YouTube và dán liên kết để phát trực tiếp ngay trên slide',
      bullets: [
        'Xem video tư liệu sinh động minh họa tình huống / kỹ năng bài học.',
        'Quan sát chi tiết trọng tâm và trả lời câu hỏi gợi mở sau khi xem.',
      ],
      youtubeUrl: '',
      youtubeSearchQuery: ytQuery,
      robotScript: `Mời cả lớp cùng hướng lên màn hình xem đoạn video học liệu sinh động liên quan đến bài học hôm nay. Xem xong, MiMi sẽ có câu hỏi bất ngờ dành cho các bạn đấy!`,
    },
    {
      id: 'slide_6',
      order: 6,
      kind: 'practice',
      phaseLabel: 'Trang 6 / 10 · Thực hành & Thảo luận nhóm',
      title: 'Hoạt Động Thực Hành · Thảo Luận Nhóm 4',
      subtitle: 'Bấm đồng hồ đếm ngược ngay trên màn hình và gọi đại diện nhóm trình bày',
      bullets: splitRowBullets(row2?.gv || row2?.hs || '', [
        'Chia lớp thành các nhóm 4 bạn, phân công nhóm trưởng và thư ký.',
        'Thực hành nhiệm vụ theo phiếu học tập hoặc đóng vai xử lí tình huống.',
        'Đại diện nhóm trình bày sản phẩm, các nhóm khác nhận xét tích cực.',
      ]),
      timerSeconds: 180,
      robotScript: `Đã đến giờ thực hành nhóm rồi! Các tổ hãy cùng nhau thảo luận thật sôi nổi trong thời gian quy định. Hết giờ, MiMi sẽ quay vòng quay ngẫu nhiên để mời đại diện lên chia sẻ nhé!`,
    },
    {
      id: 'slide_7',
      order: 7,
      kind: 'quiz',
      phaseLabel: 'Trang 7 / 10 · Tương tác Quiz',
      title: 'Thử Tài Trắc Nghiệm Tương Tác',
      subtitle: 'Chọn đáp án đúng trực tiếp trên màn hình để nhận âm thanh chúc mừng & sao thưởng!',
      bullets: ['Mỗi câu trả lời đúng mang về 1 ngôi sao vàng cho Tổ của em!'],
      quizQuestions: subjectQuizBank[subject] || subjectQuizBank.dao_duc,
      robotScript: `Bây giờ là phần Thử tài Trắc nghiệm! Các bạn hãy đọc kỹ câu hỏi, suy nghĩ thật nhanh và chọn đáp án đúng nhất để ghi điểm sao cho tổ của mình nhé!`,
    },
    {
      id: 'slide_8',
      order: 8,
      kind: 'mini_game',
      phaseLabel: 'Trang 8 / 10 · Trò chơi Củng cố',
      title: 'Trò Chơi: Hộp Quà Bí Mật',
      subtitle: 'Chọn 1 trong 4 hộp quà may mắn — trả lời nhanh câu hỏi để mở khóa sao thưởng!',
      bullets: ['Kết hợp Vòng Quay Gọi Tên để chọn bạn mở hộp quà!'],
      mysteryBoxes: [
        {
          id: 'box_1',
          label: 'Hộp Quà Số 1',
          question: `Em hãy nêu lại tên bài học môn ${subj.name} hôm nay và 1 điều em nhớ nhất!`,
          answer: `Bài học: ${title} · HS nêu được ít nhất 1 ý trọng tâm.`,
          stars: 2,
        },
        {
          id: 'box_2',
          label: 'Hộp Quà Số 2',
          question: 'Nếu gặp bạn làm chưa đúng nội dung bài học, em sẽ khuyên bạn như thế nào?',
          answer: 'Nhắc bạn nhẹ nhàng, lịch sự và cùng bạn thực hiện việc làm đúng.',
          stars: 2,
        },
        {
          id: 'box_3',
          label: 'Hộp Quà Số 3 (May Mắn!)',
          question: 'Chúc mừng! Em nhận được Ngôi Sao May Mắn — hãy tặng cả lớp một tràng pháo tay thật giòn!',
          answer: 'Cộng ngay 3 ngôi sao thưởng cho Tổ của em!',
          stars: 3,
        },
        {
          id: 'box_4',
          label: 'Hộp Quà Số 4',
          question: 'Em sẽ áp dụng bài học hôm nay vào việc làm cụ thể nào ở nhà hoặc ở lớp?',
          answer: 'HS tự liên hệ nêu ít nhất 1 hành động cụ thể, thiết thực.',
          stars: 2,
        },
      ],
      robotScript: `Ồ! Trước mặt chúng ta là 4 Hộp Quà Bí Mật lấp lánh! Thầy cô hãy gọi tên bạn may mắn chọn số hộp quà để rinh thật nhiều sao thưởng nhé!`,
    },
    {
      id: 'slide_9',
      order: 9,
      kind: 'apply',
      phaseLabel: 'Trang 9 / 10 · Vận dụng & Trải nghiệm',
      title: 'Vận Dụng Vào Cuộc Sống Hằng Ngày',
      subtitle: 'Kết nối tri thức bài học với gia đình, trường lớp và cộng đồng',
      bullets: splitRowBullets(row3?.hs || row3?.gv || '', [
        'Chia sẻ một việc làm cụ thể em sẽ thực hiện ngay trong tuần này.',
        'Kể lại bài học thú vị hôm nay cho ông bà, cha mẹ cùng nghe.',
        'Nhắc nhở bạn bè xung quanh cùng thực hiện những hành động đẹp.',
      ]),
      robotScript: `Học đi đôi với hành! Các bạn hãy chia sẻ xem sau tiết học hôm nay, các bạn sẽ làm việc tốt gì ở nhà và ở trường để áp dụng bài học này nhé!`,
    },
    {
      id: 'slide_10',
      order: 10,
      kind: 'summary',
      phaseLabel: 'Trang 10 / 10 · Tổng kết & Tuyên dương',
      title: 'Tổng Kết Tiết Học & Tuyên Dương',
      subtitle: 'Cảm ơn quý thầy cô và các em học sinh đã có một tiết học thật tuyệt vời!',
      bullets: [
        `Ghi nhớ thông điệp trọng tâm bài "${title}".`,
        'Hoàn thành nhiệm vụ vận dụng và chuẩn bị đồ dùng cho tiết học tuần sau.',
        'Tuyên dương các tổ đạt nhiều sao thưởng và tinh thần học tập tích cực!',
      ],
      robotScript: `Tiết học hôm nay thật tuyệt vời! Rô-bốt MiMi xin chúc mừng tất cả các bạn lớp ${grade} đã học tập vô cùng chăm ngoan và sôi nổi. Hẹn gặp lại các bạn ở tiết học sau nhé! Tạm biệt!`,
    },
  ];
}
