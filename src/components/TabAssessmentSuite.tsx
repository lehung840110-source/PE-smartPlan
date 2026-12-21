import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { SchoolSettings, SubjectId } from '../types/gdtc';
import { SUBJECTS_MAP } from '../data/multiSubjectData';
import { exportWordDocument } from '../utils/exportUtils';

interface TabAssessmentSuiteProps {
  activeSubject: SubjectId;
  grade: number;
  week: number;
  topic: string;
  title: string;
  schoolSettings: SchoolSettings;
  canUseAiExam?: boolean;
  showToast: (msg: string) => void;
}

type AssessmentSubTab = 'matrix' | 'exam' | 'comments';
type ExamKind = 'de_thi' | 'on_tap' | 'khao_sat';
type Tt27Rating = 'T' | 'H' | 'C';

interface MatrixRow {
  id: string;
  contentArea: string;
  m1McqCount: number;
  m1McqPoints: number;
  m1EssayCount: number;
  m1EssayPoints: number;
  m2McqCount: number;
  m2McqPoints: number;
  m2EssayCount: number;
  m2EssayPoints: number;
  m3McqCount: number;
  m3McqPoints: number;
  m3EssayCount: number;
  m3EssayPoints: number;
}

interface McqQuestion {
  id: string;
  level: 1 | 2 | 3;
  points: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation?: string;
}

interface EssayQuestion {
  id: string;
  level: 1 | 2 | 3;
  points: number;
  prompt: string;
  rubric: string;
  lines: number;
}

interface AssessmentPaper {
  paperTitle: string;
  semester: string;
  durationMinutes: number;
  instructions: string;
  mcqs: McqQuestion[];
  essays: EssayQuestion[];
}

interface BatchStudentRow {
  id: string;
  name: string;
  rating: Tt27Rating;
  comment: string;
}

const DEFAULT_MATRIX_BY_SUBJECT: Record<SubjectId, MatrixRow[]> = {
  dao_duc: [
    {
      id: 'dd_1',
      contentArea: 'Chủ đề 1: Yêu thương, quý trọng người thân, thầy cô và bạn bè',
      m1McqCount: 2,
      m1McqPoints: 1.0,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.5,
    },
    {
      id: 'dd_2',
      contentArea: 'Chủ đề 2: Trung thực, tôn trọng tài sản và quyền riêng tư của người khác',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 1,
      m2EssayPoints: 1.0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
    {
      id: 'dd_3',
      contentArea: 'Chủ đề 3: Bảo vệ môi trường sống và giữ gìn của công',
      m1McqCount: 1,
      m1McqPoints: 1.0,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 0.5,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.5,
    },
  ],
  am_nhac: [
    {
      id: 'an_1',
      contentArea: 'Mạch 1: Hát (thuộc lời ca, đúng giai điệu, sắc thái và gõ đệm theo phách)',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 1,
      m2EssayPoints: 1.5,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
    {
      id: 'an_2',
      contentArea: 'Mạch 2: Đọc nhạc & Lí thuyết âm nhạc cơ bản (tên nốt, trường độ, kí hiệu)',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.0,
    },
    {
      id: 'an_3',
      contentArea: 'Mạch 3: Nhạc cụ, Thường thức âm nhạc & Vận động sáng tạo theo nhịp',
      m1McqCount: 1,
      m1McqPoints: 0.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 0.5,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.5,
    },
  ],
  my_thuat: [
    {
      id: 'mt_1',
      contentArea: 'Mạch 1: Quan sát, nhận biết đường nét, hình khối và màu sắc cơ bản',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
    {
      id: 'mt_2',
      contentArea: 'Mạch 2: Thực hành sáng tạo sản phẩm mỹ thuật (bố cục, hòa sắc nóng - lạnh)',
      m1McqCount: 1,
      m1McqPoints: 1.0,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 1,
      m2EssayPoints: 1.5,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 2.0,
    },
    {
      id: 'mt_3',
      contentArea: 'Mạch 3: Phân tích, chia sẻ cảm nhận và trưng bày sản phẩm',
      m1McqCount: 1,
      m1McqPoints: 1.0,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 0,
      m2McqPoints: 0,
      m2EssayCount: 1,
      m2EssayPoints: 1.0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
  ],
  lich_su: [
    {
      id: 'ls_1',
      contentArea: 'Mạch 1: Địa lí tự nhiên, bản đồ, vị trí địa lí và vùng miền Việt Nam',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 2,
      m2McqPoints: 1.5,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.0,
    },
    {
      id: 'ls_2',
      contentArea: 'Mạch 2: Lịch sử dựng nước, giữ nước và nhân vật lịch sử tiêu biểu',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 1,
      m2EssayPoints: 1.5,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
    {
      id: 'ls_3',
      contentArea: 'Mạch 3: Di sản văn hóa, truyền thống quê hương và liên hệ trách nhiệm HS',
      m1McqCount: 1,
      m1McqPoints: 0.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 0,
      m2McqPoints: 0,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.5,
    },
  ],
  tnxh: [
    {
      id: 'tn_1',
      contentArea: 'Chủ đề 1: Gia đình, trường học và cộng đồng địa phương',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.0,
    },
    {
      id: 'tn_2',
      contentArea: 'Chủ đề 2: Thực vật, động vật và bảo vệ môi trường sống quanh em',
      m1McqCount: 2,
      m1McqPoints: 1.5,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 1.0,
      m2EssayCount: 1,
      m2EssayPoints: 1.0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 0,
      m3EssayPoints: 0,
    },
    {
      id: 'tn_3',
      contentArea: 'Chủ đề 3: Con người và sức khỏe, phòng tránh tai nạn thương tích',
      m1McqCount: 1,
      m1McqPoints: 1.0,
      m1EssayCount: 0,
      m1EssayPoints: 0,
      m2McqCount: 1,
      m2McqPoints: 0.5,
      m2EssayCount: 0,
      m2EssayPoints: 0,
      m3McqCount: 0,
      m3McqPoints: 0,
      m3EssayCount: 1,
      m3EssayPoints: 1.5,
    },
  ],
};

function buildCuratedExam(
  subject: SubjectId,
  grade: number,
  examKind: ExamKind,
  semester: string,
  topic: string,
  title: string
): AssessmentPaper {
  const cfg = SUBJECTS_MAP[subject];
  const kindLabel =
    examKind === 'de_thi'
      ? `ĐỀ KIỂM TRA ĐỊNH KÌ (${semester.toUpperCase()})`
      : examKind === 'on_tap'
      ? `PHIẾU ÔN TẬP CUỐI TUẦN – ${semester.toUpperCase()}`
      : `ĐỀ KHẢO SÁT NHANH 15 PHÚT`;

  const duration = examKind === 'khao_sat' ? 15 : 35;

  const banks: Record<SubjectId, { mcqs: McqQuestion[]; essays: EssayQuestion[] }> = {
    dao_duc: {
      mcqs: [
        {
          id: 'q1',
          level: 1,
          points: 1.0,
          question: 'Hành vi nào dưới đây thể hiện em biết tôn trọng tài sản của người khác?',
          options: [
            'Tự ý mở hộp bút của bạn lấy thước kẻ khi bạn ra ngoài.',
            'Hỏi mượn đồ dùng của bạn trước, giữ gìn cẩn thận và trả đúng hẹn.',
            'Mượn truyện của bạn rồi vẽ thêm vào trang sách.',
            'Nhặt được quả bóng ở sân trường và mang thẳng về nhà làm của riêng.',
          ],
          correctIndex: 1,
          explanation: 'Xin phép trước khi dùng, giữ gìn cẩn thận và trả đúng hẹn là biểu hiện rõ nhất của tôn trọng tài sản.',
        },
        {
          id: 'q2',
          level: 1,
          points: 1.0,
          question: 'Những loại môi trường sống chủ yếu xung quanh chúng ta gồm:',
          options: [
            'Môi trường đất, môi trường nước, môi trường không khí.',
            'Chỉ có môi trường trong nhà và trường học.',
            'Chỉ có môi trường rừng núi.',
            'Chỉ có ao hồ và sông suối.',
          ],
          correctIndex: 0,
          explanation: 'Môi trường sống chủ yếu gồm đất, nước, không khí và các môi trường sinh vật, nhân tạo xung quanh.',
        },
        {
          id: 'q3',
          level: 1,
          points: 1.0,
          question: 'Khi vô tình làm hỏng đồ chơi mà bạn cho mượn, em nên làm gì?',
          options: [
            'Giấu đi và nói không biết ai làm hỏng.',
            'Đổ lỗi cho bạn ngồi bên cạnh.',
            'Trung thực xin lỗi bạn và cùng tìm cách khắc phục, sửa chữa hoặc đền bù phù hợp.',
            'Trả lại rồi bỏ đi thật nhanh.',
          ],
          correctIndex: 2,
          explanation: 'Trung thực nhận lỗi và khắc phục hậu quả thể hiện trách nhiệm và sự tôn trọng bạn bè.',
        },
        {
          id: 'q4',
          level: 2,
          points: 1.0,
          question: 'Việc làm nào sau đây góp phần thiết thực nhất vào việc bảo vệ môi trường lớp học và sân trường?',
          options: [
            'Vứt giấy nháp vào ngăn bàn cho gọn.',
            'Bỏ rác đúng nơi quy định, phân loại rác, tắt điện quạt khi ra khỏi lớp.',
            'Chỉ quét lớp vào ngày trực nhật của mình.',
            'Đổ nước thừa ra hành lang lớp học.',
          ],
          correctIndex: 1,
          explanation: 'Phân loại rác, bỏ rác đúng chỗ và tiết kiệm điện nước là thói quen xanh hằng ngày của học sinh.',
        },
        {
          id: 'q5',
          level: 2,
          points: 1.0,
          question: 'Vì sao chúng ta cần bảo vệ môi trường sống?',
          options: [
            'Vì môi trường chỉ cần thiết cho cây xanh.',
            'Vì môi trường cung cấp không khí, nước sạch, thức ăn và là điều kiện tồn tại của con người.',
            'Vì chỉ cần bảo vệ khi thầy cô nhắc nhở.',
            'Vì môi trường không bao giờ bị ô nhiễm.',
          ],
          correctIndex: 1,
          explanation: 'Bảo vệ môi trường sống chính là bảo vệ sức khỏe và sự sống của bản thân và cộng đồng.',
        },
        {
          id: 'q6',
          level: 2,
          points: 1.0,
          question: 'Nhặt được chiếc mũ của bạn để quên trên ghế đá sân trường, cách xử lí đúng là:',
          options: [
            'Đội về nhà vì thấy rất đẹp.',
            'Đem nộp cho thầy cô, cô Tổng phụ trách hoặc phòng bảo vệ để trả lại người mất.',
            'Đá sang một góc khác cho đỡ vướng.',
            'Cho bạn thân của mình mượn dùng.',
          ],
          correctIndex: 1,
          explanation: 'Không tham của rơi, tìm cách trả lại người đánh mất là đức tính trung thực đáng quý.',
        },
      ],
      essays: [
        {
          id: 'e1',
          level: 2,
          points: 2.0,
          prompt: `Tình huống thực tế (liên hệ bài "${title}"): Trong giờ ra chơi, thấy bạn rủ vẽ bậy lên tường lớp học và vứt vỏ bánh xuống bồn hoa, em sẽ nói gì và làm gì để khuyên bạn?`,
          rubric:
            '- 1.0đ: Thể hiện thái độ không đồng tình rõ ràng, lịch sự (không đồng ý vẽ lên tường, không xả rác).\n- 1.0đ: Đưa ra lời khuyên nhẹ nhàng, giải thích việc giữ gìn của công và rủ bạn bỏ rác vào thùng đúng quy định.',
          lines: 4,
        },
        {
          id: 'e2',
          level: 3,
          points: 2.0,
          prompt: 'Em hãy viết 3 việc làm cụ thể mà bản thân cam kết thực hiện trong tuần này ở nhà và ở trường để thể hiện trách nhiệm, trung thực và bảo vệ môi trường.',
          rubric:
            '- Nêu được đủ 3 việc làm cụ thể, thiết thực, phù hợp lứa tuổi tiểu học (mỗi ý đúng đạt 0.65đ; diễn đạt rõ ràng, chân thành đạt trọn 2.0đ).',
          lines: 4,
        },
      ],
    },
    am_nhac: {
      mcqs: [
        {
          id: 'q1',
          level: 1,
          points: 1.0,
          question: 'Khi hát tập thể trên lớp, tư thế nào dưới đây giúp em lấy hơi tốt và hát rõ lời nhất?',
          options: [
            'Ngồi gù lưng, cúi sát mặt xuống bàn.',
            'Ngồi hoặc đứng thẳng lưng, thả lỏng vai, mở khẩu hình tròn tự nhiên.',
            'Hát thật to, gào hết sức để át tiếng bạn.',
            'Nằm dài lên bàn vừa hát vừa đung đưa.',
          ],
          correctIndex: 1,
          explanation: 'Tư thế thẳng lưng, thả lỏng cổ vai giúp luồng hơi đều và giọng hát trong sáng.',
        },
        {
          id: 'q2',
          level: 1,
          points: 1.0,
          question: 'Trong 7 tên nốt nhạc cơ bản, thứ tự từ thấp lên cao đúng là:',
          options: [
            'Đô – Rê – Mi – Pha – Son – La – Si',
            'Đô – Mi – Rê – Son – Pha – La – Si',
            'Rê – Đô – Mi – Pha – La – Son – Si',
            'Si – La – Son – Pha – Mi – Rê – Đô',
          ],
          correctIndex: 0,
          explanation: 'Thứ tự chuẩn của 7 bậc âm cơ bản đi lên là Đô – Rê – Mi – Pha – Son – La – Si.',
        },
        {
          id: 'q3',
          level: 1,
          points: 1.0,
          question: 'Nhạc cụ nào sau đây là nhạc cụ gõ thường dùng để gõ đệm trong giờ học Âm nhạc Tiểu học?',
          options: ['Thanh phách và song loan', 'Cây thước kẻ nhựa', 'Quyển vở bài tập', 'Hộp bút sáp màu'],
          correctIndex: 0,
          explanation: 'Thanh phách, song loan, trống nhỏ và triangle là các nhạc cụ gõ chuẩn trong chương trình GDPT 2018.',
        },
        {
          id: 'q4',
          level: 2,
          points: 1.0,
          question: 'Kí hiệu hình nốt đen có trường độ bằng mấy phách trong nhịp 2/4?',
          options: ['1 phách', '2 phách', '4 phách', 'Nửa phách'],
          correctIndex: 0,
          explanation: 'Trong nhịp 2/4, mỗi phách tương ứng với một hình nốt đen.',
        },
        {
          id: 'q5',
          level: 2,
          points: 1.0,
          question: 'Gõ đệm bằng bộ gõ cơ thể (Body Percussion) bao gồm những động tác nào?',
          options: [
            'Vỗ tay, vỗ đùi, dậm chân, búng ngón tay theo nhịp.',
            'Chỉ gõ bút xuống mặt bàn.',
            'Chạy vòng quanh lớp học.',
            'Đứng yên không cử động.',
          ],
          correctIndex: 0,
          explanation: 'Bộ gõ cơ thể sử dụng âm thanh tự nhiên từ vỗ tay, vỗ đùi, vỗ ngực, dậm chân tạo tiết tấu sinh động.',
        },
        {
          id: 'q6',
          level: 2,
          points: 1.0,
          question: 'Khi biểu diễn hát theo nhóm trước lớp, điều gì giúp tiết mục hay và đều nhất?',
          options: [
            'Mỗi bạn hát một tốc độ riêng.',
            'Lắng nghe nhạc đệm và bạn hát cùng để giữ đúng nhịp, hòa quyện sắc thái.',
            'Chỉ một bạn hát, các bạn khác đứng im.',
            'Hát nhanh cho chóng xong bài.',
          ],
          correctIndex: 1,
          explanation: 'Biết lắng nghe nhạc đệm và phối hợp đều nhịp giúp phần hòa giọng hay và giàu cảm xúc.',
        },
      ],
      essays: [
        {
          id: 'e1',
          level: 2,
          points: 2.0,
          prompt: `Thực hành / Viết: Em hãy nêu tên bài hát em yêu thích nhất trong chủ đề "${topic}" (hoặc bài "${title}") và viết lại 2 câu hát mà em nhớ rõ nhất.`,
          rubric: '- 1.0đ: Ghi đúng tên bài hát trong chương trình.\n- 1.0đ: Viết chính xác lời ca 2 câu hát, trình bày sạch đẹp.',
          lines: 4,
        },
        {
          id: 'e2',
          level: 3,
          points: 2.0,
          prompt: 'Đề xuất thực hành sáng tạo: Em hãy chọn 1 cách gõ đệm (vỗ tay / thanh phách / bộ gõ cơ thể) và mô tả 2 động tác vận động phụ họa phù hợp khi biểu diễn bài hát trước lớp.',
          rubric: '- 1.0đ: Chọn nhạc cụ / bộ gõ cơ thể phù hợp tính chất bài hát.\n- 1.0đ: Mô tả rõ 2 động tác phụ họa sáng tạo, phù hợp nhịp điệu.',
          lines: 4,
        },
      ],
    },
    my_thuat: {
      mcqs: [
        {
          id: 'q1',
          level: 1,
          points: 1.0,
          question: 'Ba màu cơ bản (màu gốc) trong Mỹ thuật gồm những màu nào?',
          options: ['Đỏ, Vàng, Lam (Xanh dương)', 'Xanh lá, Tím, Cam', 'Đen, Trắng, Xám', 'Hồng, Nâu, Tím'],
          correctIndex: 0,
          explanation: 'Đỏ, Vàng, Lam là 3 màu cơ bản có thể pha trộn tạo ra nhiều màu sắc khác.',
        },
        {
          id: 'q2',
          level: 1,
          points: 1.0,
          question: 'Khi pha trộn màu Đỏ với màu Vàng, ta sẽ thu được màu nào sau đây?',
          options: ['Màu Xanh lục', 'Màu Cam', 'Màu Tím', 'Màu Nâu đậm'],
          correctIndex: 1,
          explanation: 'Đỏ + Vàng = Cam; Vàng + Lam = Xanh lục; Đỏ + Lam = Tím.',
        },
        {
          id: 'q3',
          level: 1,
          points: 1.0,
          question: 'Nhóm màu nào sau đây tạo cảm giác ấm áp, rực rỡ (gam màu nóng)?',
          options: ['Đỏ, Cam, Vàng', 'Xanh lam, Xanh lục, Tím đậm', 'Xám, Đen, Xanh biển', 'Trắng, Xanh ngọc, Bạc'],
          correctIndex: 0,
          explanation: 'Đỏ, cam, vàng gợi cảm giác ánh nắng và ngọn lửa nên thuộc gam màu nóng.',
        },
        {
          id: 'q4',
          level: 2,
          points: 1.0,
          question: 'Để bố cục bức tranh cân đối và đẹp mắt trên khổ giấy A4, hình ảnh chính nên đặt ở đâu?',
          options: [
            'Vẽ thật nhỏ sát mép dưới trang giấy.',
            'Sắp xếp ở khu vực trọng tâm, kích thước vừa phải hài hòa với hình ảnh phụ và nền.',
            'Vẽ lệch hẳn sang một góc trái nhỏ xíu.',
            'Chỉ vẽ viền xung quanh và để trống ở giữa.',
          ],
          correctIndex: 1,
          explanation: 'Hình chính đặt ở trọng tâm kết hợp hình phụ và màu nền giúp bức tranh có chiều sâu.',
        },
        {
          id: 'q5',
          level: 2,
          points: 1.0,
          question: 'Độ đậm – nhạt của màu sắc trong tranh có tác dụng gì?',
          options: [
            'Làm bức tranh rối mắt hơn.',
            'Giúp làm nổi bật hình ảnh chính và tạo cảm giác sinh động, có chiều sâu.',
            'Không có tác dụng gì trong tranh vẽ.',
            'Chỉ dùng khi vẽ tranh đen trắng.',
          ],
          correctIndex: 1,
          explanation: 'Tương phản đậm – nhạt giúp nhân vật chính nổi bật rõ ràng trên nền tranh.',
        },
        {
          id: 'q6',
          level: 2,
          points: 1.0,
          question: 'Sau khi hoàn thành sản phẩm mỹ thuật (vẽ, xé dán hoặc nặn), em cần làm gì?',
          options: [
            'Để giấy vụn rơi khắp sàn lớp.',
            'Thu dọn đồ dùng gọn gàng, rửa tay sạch và trưng bày sản phẩm để chia sẻ cùng bạn.',
            'Vò nát bài của mình ngay.',
            'Bôi màu lên mặt bàn học.',
          ],
          correctIndex: 1,
          explanation: 'Giữ vệ sinh góc học tập và biết trân trọng, chia sẻ sản phẩm là phẩm chất cần thiết.',
        },
      ],
      essays: [
        {
          id: 'e1',
          level: 2,
          points: 2.0,
          prompt: `Trình bày ý tưởng: Với chủ đề "${title}", em dự định vẽ hình ảnh chính là gì, hình ảnh phụ gồm những gì và em sẽ chọn gam màu nào làm chủ đạo?`,
          rubric: '- 1.0đ: Xác định rõ hình chính và ít nhất 2 hình phụ phù hợp chủ đề.\n- 1.0đ: Chọn được hòa sắc (nóng/lạnh/đậm nhạt) hợp lí để làm nổi bật tranh.',
          lines: 4,
        },
        {
          id: 'e2',
          level: 3,
          points: 2.0,
          prompt: 'Thực hành phác thảo nhanh: Em hãy vẽ phác thảo khung bố cục thu nhỏ (hoặc vẽ 1 họa tiết trang trí đối xứng) ngay vào khung dưới đây và đặt tên cho tác phẩm của mình.',
          rubric: '- 1.0đ: Bố cục cân đối, nét vẽ rõ ràng, sáng tạo.\n- 1.0đ: Có đặt tên tác phẩm ý nghĩa, đúng chủ đề.',
          lines: 5,
        },
      ],
    },
    lich_su: {
      mcqs: [
        {
          id: 'q1',
          level: 1,
          points: 1.0,
          question: 'Để đọc hiểu đúng thông tin trên một bản đồ hoặc lược đồ địa lí, bước quan trọng đầu tiên là gì?',
          options: [
            'Chỉ nhìn màu sắc đẹp nhất trên bản đồ.',
            'Đọc tên bản đồ, bảng chú giải kí hiệu và xác định phương hướng Bắc – Nam – Đông – Tây.',
            'Đo chiều dài tờ giấy in bản đồ.',
            'Đếm số chữ cái có trên bản đồ.',
          ],
          correctIndex: 1,
          explanation: 'Tên bản đồ, phương hướng và bảng chú giải giúp xác định chính xác địa danh và đối tượng địa lí.',
        },
        {
          id: 'q2',
          level: 1,
          points: 1.0,
          question: 'Trên bản đồ thông thường, phía trên của bản đồ thường chỉ hướng nào?',
          options: ['Hướng Bắc', 'Hướng Nam', 'Hướng Đông', 'Hướng Tây'],
          correctIndex: 0,
          explanation: 'Theo quy ước bản đồ học: trên là Bắc, dưới là Nam, phải là Đông, trái là Tây.',
        },
        {
          id: 'q3',
          level: 1,
          points: 1.0,
          question: 'Di sản văn hóa và di tích lịch sử của địa phương có ý nghĩa gì đối với thế hệ hôm nay?',
          options: [
            'Giúp chúng ta hiểu về cội nguồn, truyền thống dựng nước – giữ nước và thêm yêu quê hương.',
            'Chỉ là những công trình cũ không còn giá trị.',
            'Chỉ dành cho khách du lịch nước ngoài.',
            'Không liên quan đến đời sống hiện nay.',
          ],
          correctIndex: 0,
          explanation: 'Di tích lịch sử và di sản văn hóa là minh chứng sống động về lịch sử và bản sắc dân tộc.',
        },
        {
          id: 'q4',
          level: 2,
          points: 1.0,
          question: 'Khi tìm hiểu một sự kiện lịch sử tiêu biểu, các câu hỏi cốt lõi cần trả lời là:',
          options: [
            'Diễn ra khi nào? Ở đâu? Có nhân vật nào tiêu biểu và ý nghĩa ra sao?',
            'Sự kiện đó có bao nhiêu bức ảnh màu?',
            'Trang sách đó nằm ở chương mấy?',
            'Chỉ cần nhớ một mốc năm duy nhất.',
          ],
          correctIndex: 0,
          explanation: 'Xác định thời gian, không gian, nhân vật và ý nghĩa giúp hiểu sâu bản chất sự kiện lịch sử.',
        },
        {
          id: 'q5',
          level: 2,
          points: 1.0,
          question: 'Hành động nào sau đây thể hiện ý thức giữ gìn và bảo vệ di tích lịch sử – danh lam thắng cảnh?',
          options: [
            'Khắc tên mình lên bia đá hoặc bức tường cổ để làm kỉ niệm.',
            'Giữ vệ sinh chung, tuân thủ nội quy khu di tích và giới thiệu nét đẹp quê hương với mọi người.',
            'Bẻ cành hoa trong khuôn viên khu di tích.',
            'Xả rác bừa bãi khi đi tham quan cùng lớp.',
          ],
          correctIndex: 1,
          explanation: 'Tuân thủ nội quy và giữ gìn cảnh quan sạch đẹp là trách nhiệm của mỗi học sinh khi tham quan di tích.',
        },
        {
          id: 'q6',
          level: 2,
          points: 1.0,
          question: 'Thiên nhiên đa dạng (đồng bằng, đồi núi, sông ngòi, biển đảo) mang lại thuận lợi gì cho đời sống nhân dân Việt Nam?',
          options: [
            'Phát triển trồng trọt, chăn nuôi, đánh bắt thủy sản và du lịch sinh thái.',
            'Không thể phát triển nông nghiệp.',
            'Chỉ thuận lợi cho mỗi ngành đánh bắt cá.',
            'Không ảnh hưởng gì đến sinh hoạt của con người.',
          ],
          correctIndex: 0,
          explanation: 'Mỗi vùng địa lí có thế mạnh tự nhiên riêng góp phần phát triển kinh tế và văn hóa đa dạng.',
        },
      ],
      essays: [
        {
          id: 'e1',
          level: 2,
          points: 2.0,
          prompt: `Dựa vào kiến thức bài "${title}", em hãy nêu ngắn gọn 2 đặc điểm tiêu biểu (về tự nhiên hoặc lịch sử – văn hóa) mà em ấn tượng nhất.`,
          rubric: '- Nêu đúng, chính xác 2 đặc điểm tiêu biểu theo nội dung bài học (mỗi ý đúng 1.0đ).',
          lines: 4,
        },
        {
          id: 'e2',
          level: 3,
          points: 2.0,
          prompt: 'Đóng vai "Hướng dẫn viên nhí": Em hãy viết một đoạn ngắn (3–4 câu) giới thiệu về một địa danh, di tích hoặc truyền thống tốt đẹp của quê hương em và nêu việc làm của em để giữ gìn truyền thống đó.',
          rubric: '- 1.0đ: Giới thiệu được tên địa danh/truyền thống kèm nét nổi bật.\n- 1.0đ: Liên hệ được việc làm cụ thể của bản thân phù hợp lứa tuổi tiểu học.',
          lines: 5,
        },
      ],
    },
    tnxh: {
      mcqs: [
        {
          id: 'q1',
          level: 1,
          points: 1.0,
          question: 'Để giữ gìn vệ sinh nhà ở và phòng học luôn sạch sẽ, thoáng mát, em nên làm gì?',
          options: [
            'Quét dọn, lau bàn ghế, sắp xếp đồ dùng ngăn nắp và mở cửa đón ánh sáng tự nhiên.',
            'Chỉ dọn dẹp khi có khách đến thăm.',
            'Đóng kín cửa cả ngày và vứt đồ chơi bừa bãi.',
            'Để rác đầy tràn mới mang đi đổ.',
          ],
          correctIndex: 0,
          explanation: 'Nhà ở và lớp học sạch sẽ, thoáng khí giúp phòng tránh bệnh tật và học tập hiệu quả.',
        },
        {
          id: 'q2',
          level: 1,
          points: 1.0,
          question: 'Cây xanh có vai trò quan trọng nào đối với cuộc sống của con người và động vật?',
          options: [
            'Cung cấp khí ô-xi, bóng mát, hoa quả, thức ăn và làm đẹp môi trường sống.',
            'Chỉ dùng để trang trí trong dịp Tết.',
            'Làm không khí nóng bức hơn.',
            'Không có ích lợi gì cho động vật.',
          ],
          correctIndex: 0,
          explanation: 'Cây xanh quang hợp tạo khí ô-xi, che bóng mát và cung cấp nguồn thực phẩm thiết yếu.',
        },
        {
          id: 'q3',
          level: 1,
          points: 1.0,
          question: 'Việc làm nào dưới đây giúp bảo vệ sức khỏe và phòng tránh tai nạn khi ở trường?',
          options: [
            'Chạy xô đẩy nhau trên cầu thang và leo trèo lan can.',
            'Đi lại nhẹ nhàng theo hàng, không nô đùa ở nơi trơn trượt, rửa tay trước khi ăn.',
            'Ném đồ dùng học tập sang bàn bạn.',
            'Uống nước lã chưa đun sôi.',
          ],
          correctIndex: 1,
          explanation: 'Giữ trật tự, tránh khu vực nguy hiểm và vệ sinh cá nhân giúp phòng tránh tai nạn và dịch bệnh.',
        },
        {
          id: 'q4',
          level: 2,
          points: 1.0,
          question: 'Khi thấy có người lạ hoặc vật sắc nhọn, ổ điện bị hở trong nhà, em cần xử lí thế nào?',
          options: [
            'Tự ý chạm tay vào kiểm tra thử.',
            'Tránh xa nơi nguy hiểm và báo ngay cho bố mẹ, thầy cô hoặc người lớn tin cậy.',
            'Rủ em nhỏ lại gần xem cùng.',
            'Không nói với ai cả.',
          ],
          correctIndex: 1,
          explanation: 'Tuyệt đối không tự chạm vào nguồn điện hay vật sắc nhọn; luôn báo ngay cho người lớn.',
        },
        {
          id: 'q5',
          level: 2,
          points: 1.0,
          question: 'Các thành viên trong gia đình cần ứng xử với nhau như thế nào để gia đình luôn ấm áp, hạnh phúc?',
          options: [
            'Quan tâm, yêu thương, chia sẻ công việc nhà phù hợp với sức của mình.',
            'Mọi việc nhà đều để mẹ làm một mình.',
            'Không cần hỏi thăm ông bà khi đi học về.',
            'Tranh giành đồ chơi với em nhỏ.',
          ],
          correctIndex: 0,
          explanation: 'Sự yêu thương và cùng chia sẻ công việc nhà gắn kết mọi thành viên trong gia đình.',
        },
        {
          id: 'q6',
          level: 2,
          points: 1.0,
          question: 'Thói quen ăn uống hợp lí để cơ thể phát triển khỏe mạnh là:',
          options: [
            'Ăn đủ chất, nhiều rau xanh, uống đủ nước sạch và hạn chế đồ ngọt có ga.',
            'Chỉ ăn bánh kẹo và bỏ bữa sáng.',
            'Ăn thật nhanh rồi chạy nhảy ngay lập tức.',
            'Không ăn rau xanh và trái cây.',
          ],
          correctIndex: 0,
          explanation: 'Dinh dưỡng cân bằng kết hợp uống đủ nước và vận động hợp lí giúp cơ thể khỏe mạnh.',
        },
      ],
      essays: [
        {
          id: 'e1',
          level: 2,
          points: 2.0,
          prompt: `Liên hệ bài học "${title}": Em hãy kể tên 2 loài cây hoặc vật nuôi quen thuộc xung quanh em và nêu 1 việc em thường làm để chăm sóc, bảo vệ chúng.`,
          rubric: '- 1.0đ: Kể đúng tên 2 loài cây/vật nuôi gần gũi.\n- 1.0đ: Nêu được việc chăm sóc cụ thể, phù hợp (tưới nước, bắt sâu, cho ăn, không bẻ cành...).',
          lines: 4,
        },
        {
          id: 'e2',
          level: 3,
          points: 2.0,
          prompt: 'Xử lí tình huống: Khi trời bất ngờ đổ mưa to có sấm sét lúc em chuẩn bị tan học, em nên làm gì để giữ an toàn cho bản thân?',
          rubric: '- 1.0đ: Biết trú trong lớp học/mái hiên an toàn, không trú dưới gốc cây to hay cột điện.\n- 1.0đ: Đợi người thân đón hoặc mặc áo mưa gọn gàng, đi cẩn thận tránh chỗ ngập nước.',
          lines: 4,
        },
      ],
    },
  };

  const chosen = banks[subject] || banks.dao_duc;
  return {
    paperTitle: `${kindLabel} – MÔN ${cfg.name.toUpperCase()} LỚP ${grade}`,
    semester,
    durationMinutes: duration,
    instructions: 'Khoanh tròn vào chữ cái đặt trước câu trả lời đúng nhất (Phần I) và trình bày sạch đẹp câu trả lời (Phần II).',
    mcqs: examKind === 'khao_sat' ? chosen.mcqs.slice(0, 4) : chosen.mcqs,
    essays: examKind === 'khao_sat' ? chosen.essays.slice(0, 1) : chosen.essays,
  };
}

const TT27_COMMENTS_BANK: Record<SubjectId, Record<Tt27Rating, string[]>> = {
  dao_duc: {
    T: [
      'Nắm vững các chuẩn mực hành vi đạo đức, tích cực tham gia thảo luận và xử lí tình huống thực tế rất linh hoạt, nhân ái.',
      'Hoàn thành tốt các nhiệm vụ học tập môn Đạo đức; có thái độ trung thực, lễ phép, biết tôn trọng tài sản và giúp đỡ bạn bè.',
      'Hiểu rõ ý nghĩa bài học, tự tin đóng vai xử lí tình huống văn minh và vận dụng tốt vào nếp sống hằng ngày ở lớp, ở nhà.',
      'Chủ động phát biểu ý kiến sâu sắc, biết bày tỏ thái độ đúng đắn trước các hành vi đạo đức và gương mẫu bảo vệ môi trường.',
    ],
    H: [
      'Nắm được nội dung cơ bản của bài học, biết phân biệt hành vi đúng – chưa đúng và thực hiện tốt nội quy lớp học.',
      'Hoàn thành các bài tập tình huống trong giờ học; cần mạnh dạn hơn khi chia sẻ ý kiến và đóng vai trước tập thể lớp.',
      'Có ý thức lễ phép, hòa đồng với bạn bè; hiểu bài học đạo đức và bước đầu vận dụng vào sinh hoạt hằng ngày.',
      'Tham gia đầy đủ các hoạt động thảo luận nhóm, tiếp thu bài khá đều; khuyến khích em tự tin phát biểu nhiều hơn.',
    ],
    C: [
      'Cần chú ý lắng nghe hơn trong giờ học và rèn luyện thêm cách xử lí các tình huống giao tiếp hằng ngày cùng bạn bè.',
      'Chưa mạnh dạn tham gia thảo luận nhóm; cần sự đồng hành, nhắc nhở thường xuyên của thầy cô và gia đình để hình thành thói quen tốt.',
      'Cần ôn lại các hành vi nên làm và không nên làm theo bài học, chú ý giữ gìn đồ dùng chung và tôn trọng bạn bè hơn.',
    ],
  },
  am_nhac: {
    T: [
      'Hát đúng giai điệu, rõ lời, thể hiện sắc thái tự nhiên và giữ nhịp rất vững khi gõ đệm kết hợp vận động phụ họa.',
      'Có năng khiếu và niềm yêu thích Âm nhạc; thuộc lời ca nhanh, đọc nhạc chính xác và biểu diễn trước lớp rất tự tin.',
      'Phối hợp nhịp nhàng với bạn khi hát nối tiếp, hát đối đáp; biết sáng tạo động tác minh họa sinh động theo nhịp điệu.',
      'Hoàn thành tốt các nội dung Hát, Đọc nhạc và Nhạc cụ gõ; có cảm thụ âm nhạc tinh tế, tích cực dẫn dắt nhóm thực hành.',
    ],
    H: [
      'Thuộc lời ca, hát cơ bản đúng giai điệu và tham gia tích cực các hoạt động gõ đệm theo phách cùng cả lớp.',
      'Hoàn thành yêu cầu bài học Âm nhạc; cần luyện thêm cách lấy hơi đều và tự tin hơn khi biểu diễn nhóm nhỏ.',
      'Biết sử dụng thanh phách, bộ gõ cơ thể để gõ đệm theo nhịp; chú ý giữ tốc độ ổn định khi hát tập thể.',
      'Yêu thích giờ học Âm nhạc, chú ý lắng nghe hướng dẫn; cần rèn thêm cao độ ở một số câu hát luyến láy.',
    ],
    C: [
      'Cần luyện hát thêm ở nhà để thuộc lời ca và bắt đúng nhịp nhạc đệm; mạnh dạn hòa giọng cùng các bạn trong nhóm.',
      'Chưa chú ý giữ nhịp khi gõ đệm; cần luyện tập thêm với sự hướng dẫn gần gũi của giáo viên để tự tin hơn.',
      'Cần rèn thêm kĩ năng lắng nghe giai điệu và đọc tên nốt nhạc cơ bản trong sách giáo khoa.',
    ],
  },
  my_thuat: {
    T: [
      'Có khả năng quan sát tinh tế, sắp xếp bố cục tranh cân đối, phối màu hài hòa nổi bật và thể hiện ý tưởng rất sáng tạo.',
      'Hoàn thành tốt các sản phẩm tạo hình; đường nét tự tin, biết kết hợp đậm – nhạt sinh động và chia sẻ cảm nhận bài vẽ mạch lạc.',
      'Say mê sáng tạo Mỹ thuật, sử dụng thành thạo đồ dùng học tập và tạo ra nhiều sản phẩm giàu cảm xúc, thẩm mĩ cao.',
      'Nắm chắc kiến thức màu sắc và bố cục; tích cực hỗ trợ bạn trong hoạt động trưng bày và giữ góc học tập luôn ngăn nắp.',
    ],
    H: [
      'Hoàn thành đầy đủ các sản phẩm vẽ, xé dán theo chủ đề; bố cục khá rõ ràng, màu sắc tươi sáng và gọn gàng.',
      'Nắm được các bước thực hành cơ bản; cần tô màu đều tay hơn và bổ sung thêm chi tiết phụ để bức tranh sinh động hơn.',
      'Có ý thức chuẩn bị đầy đủ dụng cụ học tập, làm bài cẩn thận; khuyến khích em mạnh dạn thử nghiệm nhiều gam màu sáng tạo.',
      'Biết nhận xét nét đẹp trong tranh của bạn; cần chú ý sắp xếp hình ảnh chính lớn và cân đối hơn trên khổ giấy.',
    ],
    C: [
      'Cần chuẩn bị đầy đủ giấy vẽ, bút màu và tập trung hơn để hoàn thiện sản phẩm đúng thời gian trên lớp.',
      'Bố cục hình vẽ còn nhỏ và tô màu chưa đều; cần luyện phác nét cơ bản và quan sát tranh mẫu kĩ hơn.',
      'Cần mạnh dạn thể hiện ý tưởng cá nhân, không ngại nét vẽ sai và chú ý giữ bài vẽ sạch đẹp.',
    ],
  },
  lich_su: {
    T: [
      'Nắm vững kiến thức Lịch sử và Địa lí, biết khai thác lược đồ, tranh ảnh tư liệu rất tốt và trình bày lưu loát trước lớp.',
      'Tích cực thảo luận nhóm, ghi nhớ chính xác các mốc thời gian, nhân vật lịch sử và địa danh tiêu biểu của quê hương, đất nước.',
      'Có tư duy liên hệ thực tiễn tốt, biết bày tỏ lòng tự hào dân tộc và ý thức giữ gìn di sản văn hóa, bảo vệ môi trường.',
      'Hoàn thành xuất sắc các phiếu học tập khám phá; chỉ bản đồ nhanh, chính xác và đặt được nhiều câu hỏi tìm hiểu sâu sắc.',
    ],
    H: [
      'Nắm được các kiến thức trọng tâm về địa lí vùng miền và sự kiện lịch sử cơ bản; tích cực hợp tác cùng nhóm.',
      'Biết đọc bảng chú giải trên lược đồ và trả lời đúng câu hỏi SGK; cần rèn thêm kĩ năng tóm tắt ý chính khi trình bày.',
      'Hoàn thành các bài tập luyện tập trên lớp; khuyến khích em sưu tầm thêm tranh ảnh tư liệu để nhớ bài sâu hơn.',
      'Có ý thức học tập nghiêm túc, ghi chép đầy đủ; cần mạnh dạn hơn khi lên chỉ bản đồ và đóng vai hướng dẫn viên nhí.',
    ],
    C: [
      'Cần đọc kĩ tư liệu sách giáo khoa và luyện cách xác định phương hướng, địa danh trên lược đồ đơn giản.',
      'Còn nhầm lẫn một số mốc sự kiện và tên địa danh cơ bản; cần ôn tập lại hệ thống câu hỏi trọng tâm cuối mỗi chủ đề.',
      'Cần tập trung hơn trong giờ thảo luận nhóm và mạnh dạn đặt câu hỏi với thầy cô khi chưa hiểu bài.',
    ],
  },
  tnxh: {
    T: [
      'Khả năng quan sát tranh ảnh và sự vật thực tế rất nhanh nhạy; nêu đúng đặc điểm tự nhiên – xã hội và xử lí tình huống an toàn linh hoạt.',
      'Hoàn thành tốt các hoạt động khám phá, thực hành; tích cực phát biểu và vận dụng tốt thói quen giữ vệ sinh, bảo vệ cây xanh.',
      'Hiểu rõ vai trò của gia đình, trường học và thiên nhiên quanh em; chủ động chia sẻ trải nghiệm thực tế rất tự nhiên, sinh động.',
      'Tích cực hợp tác nhóm, hoàn thành nhanh phiếu học tập và có ý thức tốt trong phòng tránh tai nạn thương tích hằng ngày.',
    ],
    H: [
      'Nắm được kiến thức cơ bản về tự nhiên và xã hội quanh em; biết phân loại sự vật đơn giản và tham gia hoạt động lớp đều đặn.',
      'Hoàn thành các nhiệm vụ quan sát và thảo luận cặp đôi; cần diễn đạt câu trả lời đầy đủ, rõ ý hơn khi chia sẻ trước lớp.',
      'Có thói quen giữ gìn vệ sinh cá nhân và góc học tập sạch sẽ; bước đầu biết liên hệ bài học với đời sống gia đình.',
      'Chú ý lắng nghe bài giảng và thực hiện đúng hướng dẫn thực hành; khuyến khích em mạnh dạn giơ tay phát biểu nhiều hơn.',
    ],
    C: [
      'Cần quan sát tranh ảnh SGK kĩ hơn và luyện trả lời các câu hỏi ngắn gắn với sự vật quen thuộc hằng ngày.',
      'Còn rụt rè khi thảo luận nhóm; cần sự khích lệ của thầy cô và gia đình để em tự tin chia sẻ hiểu biết của mình.',
      'Cần ghi nhớ thêm các quy tắc giữ an toàn, vệ sinh cá nhân và ôn lại kiến thức trọng tâm cuối tuần.',
    ],
  },
};

const GENERAL_QUALITIES_COMMENTS = [
  'Năng lực tự chủ và tự học: Chủ động chuẩn bị đầy đủ sách vở, đồ dùng học tập và tự giác hoàn thành nhiệm vụ được giao.',
  'Năng lực giao tiếp và hợp tác: Biết lắng nghe, trao đổi lịch sự và phối hợp nhịp nhàng với bạn trong các hoạt động nhóm.',
  'Năng lực giải quyết vấn đề và sáng tạo: Linh hoạt lựa chọn cách xử lí phù hợp, có nhiều ý tưởng sáng tạo trong thực hành.',
  'Phẩm chất Yêu nước & Nhân ái: Yêu thiên nhiên, kính trọng thầy cô, hòa đồng và sẵn sàng chia sẻ, giúp đỡ bạn bè.',
  'Phẩm chất Chăm chỉ, Trung thực, Trách nhiệm: Chăm chỉ học tập, trung thực trong kiểm tra đánh giá và có ý thức giữ gìn của công.',
];

const DEFAULT_BATCH_STUDENTS = [
  'Nguyễn Minh Khang',
  'Trần Bảo Ngọc',
  'Lê Gia Huy',
  'Phạm Thảo Vy',
  'Huỳnh Quốc Bảo',
  'Võ Ngọc Hân',
  'Đặng Hoàng Nam',
  'Bùi Khánh Linh',
];

export const TabAssessmentSuite: React.FC<TabAssessmentSuiteProps> = ({
  activeSubject,
  grade,
  week,
  topic,
  title,
  schoolSettings,
  showToast,
  canUseAiExam = false,
}) => {
  const cfg = SUBJECTS_MAP[activeSubject];
  const [subTab, setSubTab] = useState<AssessmentSubTab>('matrix');

  // === SUB-TAB 1: TT27 MATRIX ===
  const [matrixSemester, setMatrixSemester] = useState<string>('Cuối học kì I');
  const [matrixRows, setMatrixRows] = useState<MatrixRow[]>(() =>
    JSON.parse(JSON.stringify(DEFAULT_MATRIX_BY_SUBJECT[activeSubject]))
  );

  // === SUB-TAB 2: EXAM & REVIEW BUILDER ===
  const [examKind, setExamKind] = useState<ExamKind>('de_thi');
  const [examSemester, setExamSemester] = useState<string>('Cuối học kì I');
  const [examFocus, setExamFocus] = useState<string>(`${topic} - ${title}`);
  const [paper, setPaper] = useState<AssessmentPaper>(() =>
    buildCuratedExam(activeSubject, grade, 'de_thi', 'Cuối học kì I', topic, title)
  );
  const [showAnswerKey, setShowAnswerKey] = useState<boolean>(true);
  const [isEditingPaper, setIsEditingPaper] = useState<boolean>(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);

  // === SUB-TAB 3: TT27 COMMENTS BANK & BATCH ===
  const [commentFilter, setCommentFilter] = useState<'ALL' | Tt27Rating>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [batchPasteText, setBatchPasteText] = useState<string>('');
  const [showBatchImport, setShowBatchImport] = useState<boolean>(false);
  const [batchStudents, setBatchStudents] = useState<BatchStudentRow[]>(() => {
    const bankT = TT27_COMMENTS_BANK[activeSubject].T;
    const bankH = TT27_COMMENTS_BANK[activeSubject].H;
    return DEFAULT_BATCH_STUDENTS.map((name, idx) => {
      const rating: Tt27Rating = idx % 3 === 2 ? 'H' : 'T';
      const pool = rating === 'T' ? bankT : bankH;
      return {
        id: `bs_${idx}`,
        name,
        rating,
        comment: pool[idx % pool.length],
      };
    });
  });

  // Sync defaults when subject or grade changes
  useEffect(() => {
    setMatrixRows(JSON.parse(JSON.stringify(DEFAULT_MATRIX_BY_SUBJECT[activeSubject])));
    setExamFocus(`${topic} - ${title}`);
    setPaper(buildCuratedExam(activeSubject, grade, examKind, examSemester, topic, title));
    setBatchStudents((prev) =>
      prev.map((row, idx) => {
        const pool = TT27_COMMENTS_BANK[activeSubject][row.rating];
        return { ...row, comment: pool[idx % pool.length] };
      })
    );
  }, [activeSubject, grade]);

  // Matrix live calculations
  const matrixTotals = useMemo(() => {
    const sum = matrixRows.reduce(
      (acc, r) => {
        acc.m1McqC += r.m1McqCount;
        acc.m1McqP += r.m1McqPoints;
        acc.m1EsC += r.m1EssayCount;
        acc.m1EsP += r.m1EssayPoints;
        acc.m2McqC += r.m2McqCount;
        acc.m2McqP += r.m2McqPoints;
        acc.m2EsC += r.m2EssayCount;
        acc.m2EsP += r.m2EssayPoints;
        acc.m3McqC += r.m3McqCount;
        acc.m3McqP += r.m3McqPoints;
        acc.m3EsC += r.m3EssayCount;
        acc.m3EsP += r.m3EssayPoints;
        return acc;
      },
      {
        m1McqC: 0,
        m1McqP: 0,
        m1EsC: 0,
        m1EsP: 0,
        m2McqC: 0,
        m2McqP: 0,
        m2EsC: 0,
        m2EsP: 0,
        m3McqC: 0,
        m3McqP: 0,
        m3EsC: 0,
        m3EsP: 0,
      }
    );
    const m1P = Number((sum.m1McqP + sum.m1EsP).toFixed(2));
    const m2P = Number((sum.m2McqP + sum.m2EsP).toFixed(2));
    const m3P = Number((sum.m3McqP + sum.m3EsP).toFixed(2));
    const totalPoints = Number((m1P + m2P + m3P).toFixed(2));
    const totalQuestions =
      sum.m1McqC + sum.m1EsC + sum.m2McqC + sum.m2EsC + sum.m3McqC + sum.m3EsC;
    const totalMcqPoints = Number((sum.m1McqP + sum.m2McqP + sum.m3McqP).toFixed(2));
    const totalEssayPoints = Number((sum.m1EsP + sum.m2EsP + sum.m3EsP).toFixed(2));

    const pct = (val: number) => (totalPoints > 0 ? Math.round((val / totalPoints) * 100) : 0);

    return {
      ...sum,
      m1P,
      m2P,
      m3P,
      totalPoints,
      totalQuestions,
      totalMcqPoints,
      totalEssayPoints,
      m1Pct: pct(m1P),
      m2Pct: pct(m2P),
      m3Pct: pct(m3P),
    };
  }, [matrixRows]);

  const updateMatrixCell = (id: string, field: keyof MatrixRow, value: string) => {
    setMatrixRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        if (field === 'contentArea') return { ...row, contentArea: value };
        const num = Math.max(0, Number(value) || 0);
        return { ...row, [field]: num };
      })
    );
  };

  const addMatrixRow = () => {
    setMatrixRows((prev) => [
      ...prev,
      {
        id: `mr_${Date.now()}`,
        contentArea: `Mạch nội dung mới (${cfg.name} Lớp ${grade})`,
        m1McqCount: 1,
        m1McqPoints: 0.5,
        m1EssayCount: 0,
        m1EssayPoints: 0,
        m2McqCount: 1,
        m2McqPoints: 0.5,
        m2EssayCount: 0,
        m2EssayPoints: 0,
        m3McqCount: 0,
        m3McqPoints: 0,
        m3EssayCount: 0,
        m3EssayPoints: 0,
      },
    ]);
  };

  const removeMatrixRow = (id: string) => {
    if (matrixRows.length <= 1) return;
    setMatrixRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleGenerateExamWithAi = async () => {
    if (!canUseAiExam) {
      setPaper(buildCuratedExam(activeSubject, grade, examKind, examSemester, examFocus || topic, title));
      showToast(`Đã tạo đề chuẩn TT27 từ ngân hàng mẫu (AI đang được Quản trị viên tạm khóa để tiết kiệm tài nguyên).`);
      return;
    }
    setIsGeneratingAi(true);
    try {
      const matrixSummary = `Tổng ${matrixTotals.totalQuestions} câu (${matrixTotals.totalPoints} điểm): Mức 1 ${matrixTotals.m1Pct}%, Mức 2 ${matrixTotals.m2Pct}%, Mức 3 ${matrixTotals.m3Pct}%. Các mạch: ${matrixRows.map((r) => r.contentArea).join('; ')}`;
      const res = await fetch('/api/ai/generate-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: activeSubject,
          grade,
          week,
          examType: examKind,
          semester: examSemester,
          topic: examFocus || topic,
          title,
          matrixSummary,
        }),
      });
      const data = await res.json();
      if (data?.success && data?.paper && Array.isArray(data.paper.mcqs)) {
        setPaper(data.paper);
        showToast(
          data.source === 'gemini-helium'
            ? `Gemini AI đã tạo hoàn chỉnh đề ${cfg.name} Lớp ${grade} kèm đáp án!`
            : `Đã nạp đề ${cfg.name} Lớp ${grade} chuẩn Thông tư 27!`
        );
      } else {
        setPaper(buildCuratedExam(activeSubject, grade, examKind, examSemester, examFocus || topic, title));
        showToast(`Đã tạo nhanh bộ đề chuẩn GDPT 2018 môn ${cfg.name} Lớp ${grade}!`);
      }
    } catch {
      setPaper(buildCuratedExam(activeSubject, grade, examKind, examSemester, examFocus || topic, title));
      showToast(`Đã tạo nhanh bộ đề chuẩn GDPT 2018 môn ${cfg.name} Lớp ${grade}!`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const paperTotalPoints = useMemo(() => {
    const mcqPts = paper.mcqs.reduce((a, q) => a + (Number(q.points) || 0), 0);
    const esPts = paper.essays.reduce((a, q) => a + (Number(q.points) || 0), 0);
    return Number((mcqPts + esPts).toFixed(2));
  }, [paper]);

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Đã sao chép nhận xét! Thầy cô có thể dán trực tiếp vào SMAS / VnEdu.');
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      showToast('Không thể sao chép tự động, thầy cô vui lòng bôi đen để copy.');
    }
  };

  const handleBatchRatingChange = (id: string, rating: Tt27Rating) => {
    const pool = TT27_COMMENTS_BANK[activeSubject][rating];
    setBatchStudents((prev) =>
      prev.map((row, idx) =>
        row.id === id ? { ...row, rating, comment: pool[idx % pool.length] } : row
      )
    );
  };

  const handleShuffleStudentComment = (id: string) => {
    setBatchStudents((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const pool = TT27_COMMENTS_BANK[activeSubject][row.rating];
        const currIdx = pool.indexOf(row.comment);
        const nextComment = pool[(currIdx + 1) % pool.length];
        return { ...row, comment: nextComment };
      })
    );
  };

  const handleAutoAssignAllComments = () => {
    const counters: Record<Tt27Rating, number> = { T: 0, H: 0, C: 0 };
    setBatchStudents((prev) =>
      prev.map((row) => {
        const pool = TT27_COMMENTS_BANK[activeSubject][row.rating];
        const c = pool[counters[row.rating] % pool.length];
        counters[row.rating] += 1;
        return { ...row, comment: c };
      })
    );
    showToast('Đã tự động phân bổ nhận xét đa dạng chuẩn Thông tư 27 cho cả lớp!');
  };

  const handleImportBatchNames = () => {
    const names = batchPasteText
      .split(/\r?\n/)
      .map((s) => s.replace(/^\d+[\.\)\-\s]+/, '').trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const poolT = TT27_COMMENTS_BANK[activeSubject].T;
    setBatchStudents(
      names.map((name, idx) => ({
        id: `bs_imp_${Date.now()}_${idx}`,
        name,
        rating: 'T',
        comment: poolT[idx % poolT.length],
      }))
    );
    setBatchPasteText('');
    setShowBatchImport(false);
    showToast(`Đã nạp danh sách ${names.length} học sinh để tạo nhận xét!`);
  };

  const handleCopyBatchTsv = async () => {
    const header = 'STT\tHọ và tên học sinh\tMức đạt được (TT27)\tNhận xét đánh giá môn ' + cfg.name;
    const rows = batchStudents.map(
      (s, i) => `${i + 1}\t${s.name}\t${s.rating}\t${s.comment}`
    );
    try {
      await navigator.clipboard.writeText([header, ...rows].join('\n'));
      showToast('Đã sao chép bảng nhận xét (dán trực tiếp vào Excel / SMAS / VnEdu)!');
    } catch {
      showToast('Không thể sao chép bảng tự động.');
    }
  };

  const ratingMeta: Record<Tt27Rating, { label: string; short: string; cls: string }> = {
    T: {
      label: 'Hoàn thành tốt (T)',
      short: 'T',
      cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    },
    H: {
      label: 'Hoàn thành (H)',
      short: 'H',
      cls: 'bg-sky-100 text-sky-800 border-sky-300',
    },
    C: {
      label: 'Chưa hoàn thành (C)',
      short: 'C',
      cls: 'bg-amber-100 text-amber-800 border-amber-300',
    },
  };

  return (
    <div className="space-y-5">
      {/* Top Header & Sub-tab Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-extrabold border border-indigo-200">
                <ClipboardCheck className="w-3.5 h-3.5" />
                Thông tư 27/2020/TT-BGDĐT
              </span>
              <span className="text-xs font-bold text-slate-500">
                {cfg.name} · Lớp {grade} · Tuần {week}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5 tracking-tight">
              Bộ Công Cụ Kiểm Tra Đánh Giá, Ma Trận Đề &amp; Nhận Xét Học Sinh
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xây dựng ma trận 3 mức độ chuẩn Thông tư 27, tạo đề thi / phiếu ôn tập kèm đáp án bằng AI và xuất nhận xét hàng loạt cho SMAS / VnEdu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setSubTab('matrix')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'matrix'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              1. Ma Trận Đề TT27
            </button>
            <button
              type="button"
              onClick={() => setSubTab('exam')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'exam'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              2. Tạo Đề Thi &amp; Ôn Tập
            </button>
            <button
              type="button"
              onClick={() => setSubTab('comments')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'comments'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Award className="w-4 h-4" />
              3. Nhận Xét Đánh Giá TT27
            </button>
          </div>
        </div>
      </div>

      {/* ================= SUB-TAB 1: MA TRẬN ĐỀ THÔNG TƯ 27 ================= */}
      {subTab === 'matrix' && (
        <div className="space-y-4">
          {/* Control bar & Live metrics */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-bold text-slate-600">Đợt kiểm tra:</label>
                {['Giữa học kì I', 'Cuối học kì I', 'Giữa học kì II', 'Cuối năm học'].map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => setMatrixSemester(sem)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      matrixSemester === sem
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sem}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addMatrixRow}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm mạch nội dung
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportWordDocument(
                      'assessment-matrix-printable',
                      `Ma_Tran_De_${activeSubject}_Lop_${grade}.doc`
                    );
                    showToast('Đã xuất Ma trận đề chuẩn Thông tư 27 ra file Word (.doc)!');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Xuất Word (.doc)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> In / Lưu PDF
                </button>
              </div>
            </div>

            {/* Live TT27 Weight Indicators */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold text-slate-500">Tổng số câu</div>
                <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                  {matrixTotals.totalQuestions} câu
                </div>
              </div>
              <div
                className={`p-3 rounded-xl border ${
                  Math.abs(matrixTotals.totalPoints - 10) < 0.01
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-300'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                  Tổng điểm
                  {Math.abs(matrixTotals.totalPoints - 10) >= 0.01 && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  )}
                </div>
                <div className="text-xl font-black text-slate-900 tabular-nums mt-0.5">
                  {matrixTotals.totalPoints.toFixed(1)} / 10.0
                </div>
              </div>
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-[11px] font-bold text-sky-700">Mức 1 (Nhận biết)</div>
                <div className="text-xl font-black text-sky-900 tabular-nums mt-0.5">
                  {matrixTotals.m1Pct}%{' '}
                  <span className="text-xs font-bold text-sky-700">({matrixTotals.m1P}đ)</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[11px] font-bold text-indigo-700">Mức 2 (Kết nối)</div>
                <div className="text-xl font-black text-indigo-900 tabular-nums mt-0.5">
                  {matrixTotals.m2Pct}%{' '}
                  <span className="text-xs font-bold text-indigo-700">({matrixTotals.m2P}đ)</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50 border border-violet-200">
                <div className="text-[11px] font-bold text-violet-700">Mức 3 (Vận dụng)</div>
                <div className="text-xl font-black text-violet-900 tabular-nums mt-0.5">
                  {matrixTotals.m3Pct}%{' '}
                  <span className="text-xs font-bold text-violet-700">({matrixTotals.m3P}đ)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Printable Official Matrix Sheet */}
          <div
            id="assessment-matrix-printable"
            className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-8 overflow-x-auto"
          >
            <div className="flex justify-between items-start gap-4 text-xs sm:text-sm mb-5">
              <div className="text-center">
                <p className="font-bold uppercase">{schoolSettings.schoolName.trim() || 'TRƯỜNG TIỂU HỌC ............................'}</p>
                <p className="font-bold">{schoolSettings.departmentName.trim() || 'TỔ CHUYÊN MÔN'}</p>
              </div>
              <div className="text-center">
                <p className="font-bold uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
                <p className="font-bold underline">Độc lập – Tự do – Hạnh phúc</p>
              </div>
            </div>

            <div className="text-center mb-5">
              <h3 className="text-base sm:text-lg font-black uppercase text-slate-900">
                MA TRẬN ĐỀ KIỂM TRA ĐỊNH KÌ {matrixSemester.toUpperCase()}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-slate-700 mt-1">
                Môn: {cfg.name} – Lớp {grade} · Năm học {schoolSettings.schoolYear || '2026 - 2027'}
              </p>
              <p className="text-xs italic text-slate-500 mt-0.5">
                (Ban hành theo chuẩn đánh giá 3 mức độ của Thông tư 27/2020/TT-BGDĐT)
              </p>
            </div>

            <table className="w-full border-collapse border border-slate-800 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold text-center">
                  <th rowSpan={2} className="border border-slate-800 p-2 w-8">
                    TT
                  </th>
                  <th rowSpan={2} className="border border-slate-800 p-2 min-w-[210px] text-left">
                    Mạch kiến thức, kĩ năng / Chủ đề
                  </th>
                  <th colSpan={2} className="border border-slate-800 p-1.5 bg-sky-50">
                    Mức 1 (Nhận biết)
                  </th>
                  <th colSpan={2} className="border border-slate-800 p-1.5 bg-indigo-50">
                    Mức 2 (Kết nối / Hiểu)
                  </th>
                  <th colSpan={2} className="border border-slate-800 p-1.5 bg-violet-50">
                    Mức 3 (Vận dụng)
                  </th>
                  <th rowSpan={2} className="border border-slate-800 p-2 w-20 bg-emerald-50">
                    Tổng câu / Điểm
                  </th>
                  <th rowSpan={2} className="border border-slate-800 p-1.5 w-10 no-print">
                    Xóa
                  </th>
                </tr>
                <tr className="bg-slate-50 text-[11px] font-bold text-center">
                  <th className="border border-slate-800 p-1.5">TNKQ (câu / đ)</th>
                  <th className="border border-slate-800 p-1.5">TL/TH (câu / đ)</th>
                  <th className="border border-slate-800 p-1.5">TNKQ (câu / đ)</th>
                  <th className="border border-slate-800 p-1.5">TL/TH (câu / đ)</th>
                  <th className="border border-slate-800 p-1.5">TNKQ (câu / đ)</th>
                  <th className="border border-slate-800 p-1.5">TL/TH (câu / đ)</th>
                </tr>
              </thead>
              <tbody>
                {matrixRows.map((row, idx) => {
                  const rowCount =
                    row.m1McqCount +
                    row.m1EssayCount +
                    row.m2McqCount +
                    row.m2EssayCount +
                    row.m3McqCount +
                    row.m3EssayCount;
                  const rowPoints = Number(
                    (
                      row.m1McqPoints +
                      row.m1EssayPoints +
                      row.m2McqPoints +
                      row.m2EssayPoints +
                      row.m3McqPoints +
                      row.m3EssayPoints
                    ).toFixed(2)
                  );
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="border border-slate-800 p-2 text-center font-bold tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-800 p-1.5">
                        <textarea
                          value={row.contentArea}
                          onChange={(e) => updateMatrixCell(row.id, 'contentArea', e.target.value)}
                          rows={2}
                          className="w-full text-xs text-slate-900 bg-transparent focus:bg-indigo-50/40 rounded p-1 focus:outline-hidden resize-none"
                        />
                      </td>
                      {(
                        [
                          ['m1McqCount', 'm1McqPoints'],
                          ['m1EssayCount', 'm1EssayPoints'],
                          ['m2McqCount', 'm2McqPoints'],
                          ['m2EssayCount', 'm2EssayPoints'],
                          ['m3McqCount', 'm3McqPoints'],
                          ['m3EssayCount', 'm3EssayPoints'],
                        ] as const
                      ).map(([cField, pField]) => (
                        <td key={cField} className="border border-slate-800 p-1 text-center">
                          <div className="flex items-center justify-center gap-1 tabular-nums">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={row[cField]}
                              onChange={(e) => updateMatrixCell(row.id, cField, e.target.value)}
                              className="w-9 text-center font-bold border border-slate-200 rounded py-0.5 bg-white"
                              title="Số câu"
                            />
                            <span className="text-slate-400">/</span>
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={row[pField]}
                              onChange={(e) => updateMatrixCell(row.id, pField, e.target.value)}
                              className="w-11 text-center font-semibold border border-slate-200 rounded py-0.5 bg-white"
                              title="Số điểm"
                            />
                          </div>
                        </td>
                      ))}
                      <td className="border border-slate-800 p-2 text-center font-extrabold bg-emerald-50/60 tabular-nums">
                        {rowCount} câu
                        <div className="text-emerald-800">{rowPoints.toFixed(1)}đ</div>
                      </td>
                      <td className="border border-slate-800 p-1 text-center no-print">
                        <button
                          type="button"
                          onClick={() => removeMatrixRow(row.id)}
                          disabled={matrixRows.length <= 1}
                          className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {/* Totals Row */}
                <tr className="bg-slate-100 font-extrabold text-center tabular-nums">
                  <td colSpan={2} className="border border-slate-800 p-2 text-right uppercase">
                    Tổng cộng (Số câu / Điểm · Tỉ lệ %)
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m1McqC} / {matrixTotals.m1McqP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m1EsC} / {matrixTotals.m1EsP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m2McqC} / {matrixTotals.m2McqP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m2EsC} / {matrixTotals.m2EsP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m3McqC} / {matrixTotals.m3McqP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2">
                    {matrixTotals.m3EsC} / {matrixTotals.m3EsP.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 p-2 bg-emerald-100 text-emerald-950">
                    {matrixTotals.totalQuestions} câu · {matrixTotals.totalPoints.toFixed(1)}đ
                  </td>
                  <td className="border border-slate-800 no-print" />
                </tr>
                <tr className="bg-white font-bold text-center text-[11px] tabular-nums">
                  <td colSpan={2} className="border border-slate-800 p-2 text-right">
                    Tỉ lệ phần trăm từng mức độ (TT27)
                  </td>
                  <td colSpan={2} className="border border-slate-800 p-2 text-sky-800 bg-sky-50/50">
                    Mức 1: {matrixTotals.m1Pct}% ({matrixTotals.m1P.toFixed(1)} điểm)
                  </td>
                  <td colSpan={2} className="border border-slate-800 p-2 text-indigo-800 bg-indigo-50/50">
                    Mức 2: {matrixTotals.m2Pct}% ({matrixTotals.m2P.toFixed(1)} điểm)
                  </td>
                  <td colSpan={2} className="border border-slate-800 p-2 text-violet-800 bg-violet-50/50">
                    Mức 3: {matrixTotals.m3Pct}% ({matrixTotals.m3P.toFixed(1)} điểm)
                  </td>
                  <td className="border border-slate-800 p-2">100%</td>
                  <td className="border border-slate-800 no-print" />
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-3 gap-4 text-center text-xs mt-8">
              <div>
                <p className="font-bold uppercase">DUYỆT CỦA BGH</p>
                <p className="italic text-slate-500">(Ký, ghi rõ họ tên)</p>
                <p className="font-bold mt-12">{schoolSettings.approverPrincipal.trim() || '........................................'}</p>
              </div>
              <div>
                <p className="font-bold uppercase">TỔ TRƯỞNG CHUYÊN MÔN</p>
                <p className="italic text-slate-500">(Ký, ghi rõ họ tên)</p>
                <p className="font-bold mt-12">{schoolSettings.approverHead.trim() || '........................................'}</p>
              </div>
              <div>
                <p className="font-bold uppercase">GIÁO VIÊN RA ĐỀ</p>
                <p className="italic text-slate-500">(Ký, ghi rõ họ tên)</p>
                <p className="font-bold mt-12">{schoolSettings.teacherName.trim() || '........................................'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 2: TẠO ĐỀ THI & PHIẾU ÔN TẬP ================= */}
      {subTab === 'exam' && (
        <div className="space-y-4">
          {/* Exam Builder Config Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 no-print">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Loại phiếu / Đề</label>
                <select
                  value={examKind}
                  onChange={(e) => {
                    const nextKind = e.target.value as ExamKind;
                    setExamKind(nextKind);
                    setPaper(buildCuratedExam(activeSubject, grade, nextKind, examSemester, examFocus, title));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="de_thi">Đề kiểm tra định kì (35 phút)</option>
                  <option value="on_tap">Phiếu ôn tập cuối tuần</option>
                  <option value="khao_sat">Đề khảo sát nhanh (15 phút)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Học kì / Tuần</label>
                <select
                  value={examSemester}
                  onChange={(e) => {
                    setExamSemester(e.target.value);
                    setPaper((prev) => ({ ...prev, semester: e.target.value }));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="Giữa học kì I">Giữa học kì I</option>
                  <option value="Cuối học kì I">Cuối học kì I</option>
                  <option value="Giữa học kì II">Giữa học kì II</option>
                  <option value="Cuối năm học">Cuối năm học</option>
                  <option value={`Tuần ${week}`}>Ôn tập Tuần {week}</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Phạm vi chủ đề / Trọng tâm bài học
                </label>
                <input
                  type="text"
                  value={examFocus}
                  onChange={(e) => setExamFocus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
                  placeholder="Nhập tên bài học hoặc chủ đề cần ra đề..."
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                {canUseAiExam ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateExamWithAi()}
                    disabled={isGeneratingAi}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    {isGeneratingAi ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {isGeneratingAi ? 'AI đang soạn đề & đáp án...' : 'Tạo Đề & Đáp Án bằng AI'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPaper(buildCuratedExam(activeSubject, grade, examKind, examSemester, examFocus || topic, title));
                      showToast(`Đã tạo đề mẫu chuẩn TT27 môn ${cfg.name} Lớp ${grade}!`);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" /> Tạo Đề Chuẩn TT27 (Ngân Hàng Mẫu)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsEditingPaper((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                    isEditingPaper
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isEditingPaper ? 'Xong chỉnh sửa' : 'Chỉnh sửa câu hỏi'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowAnswerKey((v) => !v)}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {showAnswerKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showAnswerKey ? 'Ẩn Đáp Án (Bản phát HS)' : 'Hiện Đáp Án & Biểu Điểm'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg tabular-nums">
                  Tổng: {paperTotalPoints.toFixed(1)} điểm
                </span>
                <button
                  type="button"
                  onClick={() => {
                    exportWordDocument(
                      'assessment-exam-printable',
                      `De_${examKind}_${activeSubject}_Lop_${grade}.doc`
                    );
                    showToast('Đã xuất Đề kiểm tra / Phiếu ôn tập ra file Word (.doc)!');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Xuất Word (.doc)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> In / Lưu PDF
                </button>
              </div>
            </div>
          </div>

          {/* Printable Official Exam / Worksheet */}
          <div
            id="assessment-exam-printable"
            className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-10 text-slate-900 max-w-4xl mx-auto"
          >
            {/* Vietnamese Primary School Exam Header Box */}
            <table className="w-full border-collapse border border-slate-800 mb-5 text-xs sm:text-sm">
              <tbody>
                <tr>
                  <td className="border border-slate-800 p-2.5 w-1/2 align-top">
                    <p className="font-bold uppercase text-center">
                      {schoolSettings.schoolName.trim() || 'TRƯỜNG TIỂU HỌC ............................'}
                    </p>
                    <p className="mt-2">Họ và tên: .......................................................</p>
                    <p className="mt-1">Lớp: {grade}A... &nbsp;&nbsp; Ngày kiểm tra: .... / .... / 202...</p>
                  </td>
                  <td className="border border-slate-800 p-2.5 w-1/2 text-center align-top">
                    <p className="font-black uppercase">{paper.paperTitle}</p>
                    <p className="font-bold mt-1">
                      Môn: {cfg.name} · Lớp {grade}
                    </p>
                    <p className="italic text-xs mt-0.5">
                      Thời gian làm bài: {paper.durationMinutes} phút (không kể thời gian giao đề)
                    </p>
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 p-2 font-bold text-center">
                    Điểm / Mức đạt (TT27): ..........
                  </td>
                  <td className="border border-slate-800 p-2">
                    <span className="font-bold">Nhận xét của giáo viên:</span> .......................................
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-xs italic text-slate-600 mb-4">{paper.instructions}</p>

            {/* PART I: TRẮC NGHIỆM */}
            <div className="mb-6">
              <div className="flex items-center justify-between border-b border-slate-300 pb-1 mb-3">
                <h4 className="text-sm font-black uppercase">
                  PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (
                  {paper.mcqs.reduce((a, q) => a + q.points, 0).toFixed(1)} điểm)
                </h4>
                {isEditingPaper && (
                  <button
                    type="button"
                    onClick={() =>
                      setPaper((prev) => ({
                        ...prev,
                        mcqs: [
                          ...prev.mcqs,
                          {
                            id: `q_${Date.now()}`,
                            level: 1,
                            points: 1,
                            question: 'Câu hỏi trắc nghiệm mới...',
                            options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
                            correctIndex: 0,
                          },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1 no-print cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm câu TN
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {paper.mcqs.map((q, qIdx) => (
                  <div key={q.id} className="text-sm">
                    {isEditingPaper ? (
                      <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/30 space-y-2 no-print">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-indigo-700">Câu {qIdx + 1}</span>
                          <div className="flex items-center gap-2">
                            <select
                              value={q.level}
                              onChange={(e) =>
                                setPaper((prev) => ({
                                  ...prev,
                                  mcqs: prev.mcqs.map((item) =>
                                    item.id === q.id
                                      ? { ...item, level: Number(e.target.value) as 1 | 2 | 3 }
                                      : item
                                  ),
                                }))
                              }
                              className="text-xs border border-slate-200 rounded px-2 py-0.5 bg-white font-bold"
                            >
                              <option value={1}>Mức 1</option>
                              <option value={2}>Mức 2</option>
                              <option value={3}>Mức 3</option>
                            </select>
                            <input
                              type="number"
                              step={0.5}
                              min={0.5}
                              value={q.points}
                              onChange={(e) =>
                                setPaper((prev) => ({
                                  ...prev,
                                  mcqs: prev.mcqs.map((item) =>
                                    item.id === q.id ? { ...item, points: Number(e.target.value) || 0.5 } : item
                                  ),
                                }))
                              }
                              className="w-14 text-xs border border-slate-200 rounded px-2 py-0.5 bg-white font-bold text-center"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPaper((prev) => ({
                                  ...prev,
                                  mcqs: prev.mcqs.filter((item) => item.id !== q.id),
                                }))
                              }
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) =>
                            setPaper((prev) => ({
                              ...prev,
                              mcqs: prev.mcqs.map((item) =>
                                item.id === q.id ? { ...item, question: e.target.value } : item
                              ),
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg bg-white"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`ans_${q.id}`}
                                checked={q.correctIndex === oIdx}
                                onChange={() =>
                                  setPaper((prev) => ({
                                    ...prev,
                                    mcqs: prev.mcqs.map((item) =>
                                      item.id === q.id ? { ...item, correctIndex: oIdx } : item
                                    ),
                                  }))
                                }
                              />
                              <span className="text-xs font-bold">{['A', 'B', 'C', 'D'][oIdx]}.</span>
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) =>
                                  setPaper((prev) => ({
                                    ...prev,
                                    mcqs: prev.mcqs.map((item) => {
                                      if (item.id !== q.id) return item;
                                      const nextOpts = [...item.options] as [string, string, string, string];
                                      nextOpts[oIdx] = e.target.value;
                                      return { ...item, options: nextOpts };
                                    }),
                                  }))
                                }
                                className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="font-bold">
                          Câu {qIdx + 1} ({q.points} điểm)
                          <span className="ml-1.5 text-[11px] font-semibold text-indigo-600 no-print">
                            [Mức {q.level}]
                          </span>
                          : {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1.5 pl-4 text-sm">
                          {q.options.map((opt, oIdx) => (
                            <p key={oIdx}>
                              <span className="font-bold">{['A', 'B', 'C', 'D'][oIdx]}.</span> {opt}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* PART II: TỰ LUẬN / THỰC HÀNH */}
            <div className="mb-6">
              <div className="flex items-center justify-between border-b border-slate-300 pb-1 mb-3">
                <h4 className="text-sm font-black uppercase">
                  PHẦN II. TỰ LUẬN / THỰC HÀNH VẬN DỤNG (
                  {paper.essays.reduce((a, q) => a + q.points, 0).toFixed(1)} điểm)
                </h4>
                {isEditingPaper && (
                  <button
                    type="button"
                    onClick={() =>
                      setPaper((prev) => ({
                        ...prev,
                        essays: [
                          ...prev.essays,
                          {
                            id: `e_${Date.now()}`,
                            level: 3,
                            points: 2,
                            prompt: 'Câu hỏi tự luận / tình huống thực hành mới...',
                            rubric: 'HS trình bày đúng ý trọng tâm, diễn đạt rõ ràng đạt tối đa 2.0 điểm.',
                            lines: 4,
                          },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1 no-print cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm câu Tự luận
                  </button>
                )}
              </div>

              <div className="space-y-5">
                {paper.essays.map((es, eIdx) => (
                  <div key={es.id} className="text-sm">
                    {isEditingPaper ? (
                      <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2 no-print">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-emerald-800">
                            Câu {paper.mcqs.length + eIdx + 1} (Tự luận / Thực hành)
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              step={0.5}
                              min={0.5}
                              value={es.points}
                              onChange={(e) =>
                                setPaper((prev) => ({
                                  ...prev,
                                  essays: prev.essays.map((item) =>
                                    item.id === es.id ? { ...item, points: Number(e.target.value) || 1 } : item
                                  ),
                                }))
                              }
                              className="w-14 text-xs border border-slate-200 rounded px-2 py-0.5 bg-white font-bold text-center"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPaper((prev) => ({
                                  ...prev,
                                  essays: prev.essays.filter((item) => item.id !== es.id),
                                }))
                              }
                              className="text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <textarea
                          value={es.prompt}
                          rows={2}
                          onChange={(e) =>
                            setPaper((prev) => ({
                              ...prev,
                              essays: prev.essays.map((item) =>
                                item.id === es.id ? { ...item, prompt: e.target.value } : item
                              ),
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg bg-white"
                        />
                        <textarea
                          value={es.rubric}
                          rows={2}
                          onChange={(e) =>
                            setPaper((prev) => ({
                              ...prev,
                              essays: prev.essays.map((item) =>
                                item.id === es.id ? { ...item, rubric: e.target.value } : item
                              ),
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          placeholder="Hướng dẫn chấm / biểu điểm..."
                        />
                      </div>
                    ) : (
                      <div>
                        <p className="font-bold">
                          Câu {paper.mcqs.length + eIdx + 1} ({es.points} điểm)
                          <span className="ml-1.5 text-[11px] font-semibold text-emerald-700 no-print">
                            [Mức {es.level}]
                          </span>
                          : {es.prompt}
                        </p>
                        <div className="mt-2 space-y-3 pl-2">
                          {Array.from({ length: es.lines || 4 }).map((_, lineIdx) => (
                            <div
                              key={lineIdx}
                              className="border-b border-dotted border-slate-400 h-5 w-full"
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* OPTIONAL ANSWER KEY & GRADING RUBRIC */}
            {showAnswerKey && (
              <div className="mt-8 pt-6 border-t-2 border-dashed border-slate-400">
                <h4 className="text-sm font-black uppercase text-center mb-3">
                  HƯỚNG DẪN CHẤM VÀ ĐÁP ÁN CHI TIẾT ({cfg.name.toUpperCase()} – LỚP {grade})
                </h4>
                <table className="w-full border-collapse border border-slate-800 text-xs mb-4 text-center">
                  <thead>
                    <tr className="bg-slate-100 font-bold">
                      <th className="border border-slate-800 p-1.5">Câu TN</th>
                      {paper.mcqs.map((q, idx) => (
                        <th key={q.id} className="border border-slate-800 p-1.5">
                          Câu {idx + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="font-extrabold text-emerald-800">
                      <td className="border border-slate-800 p-1.5 text-slate-900">Đáp án</td>
                      {paper.mcqs.map((q) => (
                        <td key={q.id} className="border border-slate-800 p-1.5">
                          {['A', 'B', 'C', 'D'][q.correctIndex]}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="border border-slate-800 p-1.5 font-bold">Điểm</td>
                      {paper.mcqs.map((q) => (
                        <td key={q.id} className="border border-slate-800 p-1.5 tabular-nums">
                          {q.points}đ
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>

                <div className="space-y-2 text-xs">
                  <p className="font-bold uppercase">Hướng dẫn chấm Phần II (Tự luận / Thực hành):</p>
                  {paper.essays.map((es, idx) => (
                    <div key={es.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="font-bold">
                        Câu {paper.mcqs.length + idx + 1} ({es.points} điểm):
                      </p>
                      <p className="whitespace-pre-line text-slate-700 mt-0.5">{es.rubric}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 3: NHẬN XÉT ĐÁNH GIÁ THÔNG TƯ 27 ================= */}
      {subTab === 'comments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Subject TT27 Comment Bank */}
          <div className="lg:col-span-5 space-y-4 no-print">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  Kho Câu Nhận Xét {cfg.name} (TT27)
                </h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'T', 'H', 'C'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setCommentFilter(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                      commentFilter === lvl
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {lvl === 'ALL'
                      ? 'Tất cả mức'
                      : lvl === 'T'
                      ? 'Hoàn thành tốt (T)'
                      : lvl === 'H'
                      ? 'Hoàn thành (H)'
                      : 'Chưa hoàn thành (C)'}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {(['T', 'H', 'C'] as Tt27Rating[])
                  .filter((lvl) => commentFilter === 'ALL' || commentFilter === lvl)
                  .map((lvl) =>
                    TT27_COMMENTS_BANK[activeSubject][lvl].map((text, idx) => {
                      const itemId = `${activeSubject}_${lvl}_${idx}`;
                      return (
                        <div
                          key={itemId}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white transition-all"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${ratingMeta[lvl].cls}`}
                            >
                              {ratingMeta[lvl].label}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyText(text, itemId)}
                              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === itemId ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Đã copy
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> Copy
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{text}</p>
                        </div>
                      );
                    })
                  )}
              </div>
            </div>

            {/* General Qualities & Competencies */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-2.5">
              <h4 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                Nhận xét Phẩm chất &amp; Năng lực chung
              </h4>
              {GENERAL_QUALITIES_COMMENTS.map((text, idx) => {
                const cid = `gen_${idx}`;
                return (
                  <div
                    key={cid}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                  >
                    <p className="text-xs text-slate-700 leading-relaxed">{text}</p>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(text, cid)}
                      className="shrink-0 p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                      title="Sao chép"
                    >
                      {copiedId === cid ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Batch Student Comment Generator for SMAS / VnEdu */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 no-print">
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-600" />
                    Tạo Nhận Xét Hàng Loạt Cả Lớp (Dán SMAS / VnEdu)
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Chọn mức T / H / C cho từng học sinh — hệ thống tự xoay vòng mẫu nhận xét tự nhiên, không trùng lặp máy móc.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowBatchImport((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    + Dán danh sách HS
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoAssignAllComments}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Xoay vòng nhận xét
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyBatchTsv()}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy vào Excel / SMAS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportWordDocument(
                        'tt27-batch-comments-printable',
                        `Nhan_Xet_TT27_${activeSubject}_Lop_${grade}.doc`
                      );
                      showToast('Đã xuất bảng nhận xét Thông tư 27 ra file Word (.doc)!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Xuất Word
                  </button>
                </div>
              </div>

              {showBatchImport && (
                <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2 no-print">
                  <label className="text-xs font-bold text-indigo-900 block">
                    Dán danh sách họ tên học sinh (mỗi em một dòng, có thể copy thẳng từ Excel/SMAS):
                  </label>
                  <textarea
                    value={batchPasteText}
                    onChange={(e) => setBatchPasteText(e.target.value)}
                    rows={4}
                    placeholder={'Nguyễn Minh Khang\nTrần Bảo Ngọc\nLê Gia Huy...'}
                    className="w-full p-2.5 text-xs border border-indigo-200 rounded-xl bg-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBatchImport(false)}
                      className="px-3 py-1.5 rounded-lg bg-white text-slate-600 text-xs font-bold border border-slate-200 cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      onClick={handleImportBatchNames}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Nạp danh sách lớp
                    </button>
                  </div>
                </div>
              )}

              {/* Printable Batch Table */}
              <div id="tt27-batch-comments-printable" className="overflow-x-auto">
                <div className="hidden print:block text-center mb-4">
                  <p className="font-bold uppercase text-sm">
                    BẢNG TỔNG HỢP NHẬN XÉT ĐÁNH GIÁ HỌC SINH THEO THÔNG TƯ 27
                  </p>
                  <p className="text-xs">
                    Môn: {cfg.name} – Lớp {grade}{schoolSettings.teacherName.trim() ? ` · Giáo viên: ${schoolSettings.teacherName.trim()}` : ''}
                  </p>
                </div>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-extrabold text-left">
                      <th className="border border-slate-300 p-2 w-10 text-center">STT</th>
                      <th className="border border-slate-300 p-2 w-40">Họ và tên HS</th>
                      <th className="border border-slate-300 p-2 w-28 text-center">Mức TT27</th>
                      <th className="border border-slate-300 p-2">Nội dung nhận xét môn {cfg.name}</th>
                      <th className="border border-slate-300 p-2 w-16 text-center no-print">Đổi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchStudents.map((st, idx) => (
                      <tr key={st.id} className="hover:bg-slate-50/80">
                        <td className="border border-slate-300 p-2 text-center font-bold tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 p-1.5 font-bold text-slate-900">
                          <input
                            type="text"
                            value={st.name}
                            onChange={(e) =>
                              setBatchStudents((prev) =>
                                prev.map((r) => (r.id === st.id ? { ...r, name: e.target.value } : r))
                              )
                            }
                            className="w-full bg-transparent text-xs font-bold focus:outline-hidden"
                          />
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center">
                          <div className="inline-flex items-center gap-1 no-print">
                            {(['T', 'H', 'C'] as Tt27Rating[]).map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => handleBatchRatingChange(st.id, lvl)}
                                className={`w-7 h-6 rounded text-[11px] font-extrabold border cursor-pointer transition-all ${
                                  st.rating === lvl
                                    ? ratingMeta[lvl].cls
                                    : 'bg-white text-slate-400 border-slate-200 hover:text-slate-700'
                                }`}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                          <span className="hidden print:inline font-bold">{st.rating}</span>
                        </td>
                        <td className="border border-slate-300 p-1.5">
                          <textarea
                            value={st.comment}
                            rows={2}
                            onChange={(e) =>
                              setBatchStudents((prev) =>
                                prev.map((r) => (r.id === st.id ? { ...r, comment: e.target.value } : r))
                              )
                            }
                            className="w-full bg-transparent text-xs text-slate-800 leading-relaxed resize-none focus:bg-indigo-50/40 rounded p-1 focus:outline-hidden"
                          />
                        </td>
                        <td className="border border-slate-300 p-1.5 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleShuffleStudentComment(st.id)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                              title="Đổi mẫu câu nhận xét khác"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopyText(st.comment, st.id)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                              title="Copy nhận xét học sinh này"
                            >
                              {copiedId === st.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
