import express, { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '25mb' }));

// Initialize Gemini SDK if key exists
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
let mediaBetaAi: GoogleGenAI | null = null;
let audioAi: GoogleGenAI | null = null;
if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  mediaBetaAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  // Audio transcription and TTS require v1beta
  audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function getAudioAi(): GoogleGenAI | null {
  if (audioAi) return audioAi;
  const runtimeKey = process.env.GEMINI_API_KEY;
  if (runtimeKey && runtimeKey !== 'MY_GEMINI_API_KEY') {
    audioAi = new GoogleGenAI({
      apiKey: runtimeKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return audioAi;
}

interface ServerSubjectMeta {
  name: string;
  shortName: string;
  col2Label: string;
  defaultTopic: string;
  visionFocus: string;
  fallbackRows: (title: string, focus: string) => Array<{ content: string; lvd: string; gv: string; hs: string }>;
  fallbackVision: (lessonTitle?: string) => {
    name: string;
    category: 'dong_tac' | 'tap_luyen' | 'tro_choi';
    targetColumn: 'content' | 'hs';
    lvd: string;
    caption: string;
    technicalCues: string[];
    commonErrors: string[];
    gvScript: string;
    hsScript: string;
  };
}

const SERVER_SUBJECT_META: Record<string, ServerSubjectMeta> = {
  am_nhac: {
    name: 'Âm nhạc',
    shortName: 'Âm nhạc',
    col2Label: 'Thời lượng / Nhịp độ',
    defaultTopic: 'CHỦ ĐỀ 3: MÁI TRƯỜNG THÂN YÊU',
    visionFocus: 'nhận diện bản nhạc, ký hiệu trường độ/cao độ, nhạc cụ gõ, động tác vận động theo nhịp hoặc trò chơi âm nhạc',
    fallbackRows: (title, focus) => [
      {
        content: `1. HOẠT ĐỘNG MỞ ĐẦU (KHỞI ĐỘNG)\n- Nghe trích đoạn giai điệu vui tươi, vận động cơ thể theo nhịp\n- Khởi động giọng hát theo mẫu âm ngắn, giới thiệu bài mới`,
        lvd: "5'",
        gv: `- Mở nhạc đệm nhẹ nhàng, hướng dẫn HS vỗ tay kết hợp dậm chân theo phách.\n- Cho HS luyện thanh khởi động giọng với mẫu âm "La - Mi - Son".\n- Kết nối cảm xúc, giới thiệu bài học: ${title}.`,
        hs: `- Lắng nghe nhạc đệm và vận động cơ thể vui tươi tại chỗ.\n- Ngồi thẳng lưng, mở khẩu hình tròn khi luyện thanh khởi động giọng.\n- Nêu cảm nhận ban đầu về giai điệu.`
      },
      {
        content: `2. HÌNH THÀNH KIẾN THỨC MỚI\n- ${focus || title}\n- Đọc lời ca theo tiết tấu, học hát từng câu theo lối móc xích`,
        lvd: "12'",
        gv: `- Hát mẫu kết hợp đàn phím điện tử, thể hiện sắc thái vui tươi, trong sáng.\n- Hướng dẫn HS đọc lời ca theo tiết tấu, chú ý các chỗ luyến, ngân nghỉ.\n- Dạy hát từng câu ngắn theo lối móc xích, sửa phát âm rõ chữ và lấy hơi đúng chỗ.`,
        hs: `- Lắng nghe GV hát mẫu, theo dõi bản nhạc trong SGK.\n- Đọc đồng thanh lời ca theo nhịp gõ thanh phách của GV.\n- Hát từng câu nối tiếp nhau, chú ý lấy hơi đúng nhịp.`
      },
      {
        content: `3. HOẠT ĐỘNG LUYỆN TẬP & THỰC HÀNH\n- Hát kết hợp gõ đệm bằng thanh phách / song loan / bộ gõ cơ thể\n- Luyện tập theo nhóm đôi, dãy bàn và trình diễn trước lớp`,
        lvd: "12'",
        gv: `- Làm mẫu cách gõ đệm theo phách và theo nhịp bằng thanh phách hoặc vỗ tay.\n- Chia nhóm 4-6 HS luyện tập hát đối đáp, hát nối tiếp kết hợp vận động phụ họa.\n- Quan sát, hỗ trợ nhóm còn lúng túng về cao độ hoặc nhịp điệu.`,
        hs: `- Cầm nhạc cụ gõ đúng tư thế, gõ đều theo phách mạnh - nhẹ.\n- Thảo luận nhóm phân vai hát đối đáp và tự sáng tạo động tác minh họa.\n- Đại diện các nhóm lên biểu diễn trước lớp, các nhóm khác lắng nghe nhận xét.`
      },
      {
        content: `4. HOẠT ĐỘNG VẬN DỤNG & TRẢI NGHIỆM\n- Trò chơi âm nhạc củng cố giai điệu\n- Chia sẻ cảm nhận, dặn dò luyện hát cho người thân nghe`,
        lvd: "6'",
        gv: `- Tổ chức trò chơi "Nghe tiết tấu đoán câu hát" tạo không khí sôi nổi.\n- Nhận xét tinh thần học tập, tuyên dương nhóm biểu diễn tự tin, đúng nhịp.\n- Dặn dò HS ôn bài hát và hát tặng ông bà, cha mẹ ở nhà.`,
        hs: `- Hào hứng tham gia trò chơi âm nhạc cùng cả lớp.\n- Nêu điều em thích nhất trong tiết học hôm nay.\n- Ghi nhớ nhiệm vụ thực hành tại nhà.`
      }
    ],
    fallbackVision: (lessonTitle) => ({
      name: lessonTitle || 'Bản nhạc & nhạc cụ gõ đệm SGK Âm nhạc',
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "10 - 12'",
      caption: 'Hình ảnh SGK minh họa giai điệu, tiết tấu và cách sử dụng nhạc cụ gõ đệm đúng phách.',
      technicalCues: [
        'Tư thế ngồi/đứng hát thẳng lưng, thả lỏng vai và lấy hơi đều',
        'Gõ thanh phách hoặc vỗ tay chính xác vào phách mạnh và phách nhẹ',
        'Thể hiện sắc thái vui tươi, phát âm tròn vành rõ chữ'
      ],
      commonErrors: [
        'Hát gào to, lấy hơi giữa từ làm đứt mạch câu hát',
        'Gõ đệm chạy nhịp nhanh hơn so với tốc độ nhạc đệm'
      ],
      gvScript: '- GV đàn giai điệu và hát mẫu chuẩn xác từng câu.\n- Hướng dẫn HS quan sát hình ảnh SGK để nhận biết phách mạnh - phách nhẹ.\n- Điều khiển cả lớp hát kết hợp gõ đệm nhịp nhàng.',
      hsScript: '- Quan sát bản nhạc/hình nhạc cụ trong SGK.\n- Tập hát theo lối móc xích và thực hành gõ đệm theo nhóm.'
    })
  },
  my_thuat: {
    name: 'Mỹ thuật',
    shortName: 'Mỹ thuật',
    col2Label: 'Thời lượng / Học liệu',
    defaultTopic: 'CHỦ ĐỀ 3: SẮC MÀU THIÊN NHIÊN',
    visionFocus: 'nhận diện bố cục tranh, hình mảng chính - phụ, hòa sắc nóng - lạnh, kỹ thuật tạo hình (vẽ, xé dán, nặn) trong tranh SGK',
    fallbackRows: (title, focus) => [
      {
        content: `1. HOẠT ĐỘNG KHỞI ĐỘNG & QUAN SÁT\n- Quan sát hình ảnh thiên nhiên, sản phẩm mỹ thuật trực quan\n- Nhận biết hình dáng, đường nét và sắc độ màu sắc`,
        lvd: "6'",
        gv: `- Trình chiếu tranh mẫu và hình ảnh SGK, đặt câu hỏi gợi mở về hình dáng, màu sắc.\n- Dẫn dắt HS nhận ra nét đẹp trong cuộc sống và giới thiệu bài học: ${title}.`,
        hs: `- Quan sát tranh mẫu, hào hứng trả lời câu hỏi về hình ảnh chính - phụ.\n- Kiểm tra đồ dùng học tập: giấy vẽ, bút chì, sáp màu, kéo, hồ dán.`
      },
      {
        content: `2. KIẾN TẠO KIẾN THỨC - KỸ NĂNG\n- ${focus || title}\n- Hướng dẫn quy trình 3 bước: Phác hình chính - Vẽ thêm chi tiết - Tô màu hài hòa`,
        lvd: "8'",
        gv: `- Thị phạm trực quan trên bảng 3 bước sắp xếp bố cục cân đối trên khổ giấy.\n- Lưu ý cách kết hợp màu đậm - màu nhạt, màu nóng - màu lạnh để làm nổi bật trọng tâm.\n- Nhắc HS không vẽ hình quá nhỏ hoặc lệch hẳn sang một góc giấy.`,
        hs: `- Tập trung theo dõi thao tác thị phạm của GV.\n- Nêu lại các bước thực hiện và trao đổi ý tưởng sáng tạo với bạn bên cạnh.`
      },
      {
        content: `3. LUYỆN TẬP & SÁNG TẠO SẢN PHẨM\n- HS thực hành tạo sản phẩm cá nhân hoặc nhóm theo chủ đề\n- GV hướng dẫn cá thể hóa, khích lệ ý tưởng độc đáo`,
        lvd: "15'",
        gv: `- Giao nhiệm vụ thực hành sáng tạo sản phẩm mỹ thuật theo ý thích.\n- Đi từng bàn quan sát, gợi ý điều chỉnh bố cục và phối màu cho những em còn lúng túng.\n- Khích lệ HS thêm chi tiết sinh động gắn với trải nghiệm thực tế.`,
        hs: `- Phác nét chì nhẹ tay hình ảnh chính ở giữa trang giấy, vẽ thêm cảnh nền phù hợp.\n- Tô màu đều tay, rõ độ đậm nhạt, giữ vệ sinh góc học tập gọn gàng.`
      },
      {
        content: `4. PHÂN TÍCH - ĐÁNH GIÁ & VẬN DỤNG\n- Trưng bày sản phẩm tại góc triển lãm lớp học\n- Tự giới thiệu bài vẽ, nhận xét tích cực và dặn dò`,
        lvd: "6'",
        gv: `- Tổ chức trưng bày sản phẩm của các nhóm lên bảng.\n- Gợi ý HS chia sẻ về ý tưởng, màu sắc em yêu thích nhất ở bài của mình và của bạn.\n- Nhận xét khích lệ, tuyên dương các tác phẩm giàu cảm xúc và hướng dẫn thu dọn học liệu.`,
        hs: `- Trưng bày sản phẩm, tự tin giới thiệu câu chuyện trong bức tranh của mình.\n- Lắng nghe, góp ý lịch sự cho bạn và thu dọn đồ dùng sạch sẽ.`
      }
    ],
    fallbackVision: (lessonTitle) => ({
      name: lessonTitle || 'Bố cục & sắc màu minh họa SGK Mỹ thuật',
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "8 - 10'",
      caption: 'Tranh minh họa SGK thể hiện bố cục cân đối, hình mảng rõ ràng và hòa sắc hài hòa.',
      technicalCues: [
        'Sắp xếp hình ảnh chính ở vị trí trung tâm, tỉ lệ cân đối với khổ giấy',
        'Kết hợp hài hòa giữa gam màu nóng và gam màu lạnh tạo điểm nhấn',
        'Vẽ thêm chi tiết phụ và nền để bức tranh có chiều sâu sinh động'
      ],
      commonErrors: [
        'Vẽ hình quá nhỏ lọt thỏm giữa trang giấy hoặc sát mép giấy',
        'Tô màu đều nhạt thiếu tương phản đậm - nhạt giữa nhân vật và nền'
      ],
      gvScript: '- GV hướng dẫn HS quan sát tranh SGK, phân tích hình chính, hình phụ và mảng màu.\n- Thị phạm nhanh các bước phác hình và phối màu nổi bật.\n- Gợi mở ý tưởng sáng tạo riêng cho từng học sinh.',
      hsScript: '- Quan sát tranh mẫu, nêu nhận xét về đường nét và màu sắc.\n- Thực hành phác thảo bố cục và hoàn thiện sản phẩm cá nhân.'
    })
  },
  lich_su: {
    name: 'Lịch sử và Địa lí',
    shortName: 'Lịch sử & Địa lí',
    col2Label: 'Thời lượng / Phương pháp',
    defaultTopic: 'CHỦ ĐỀ: ĐẤT NƯỚC VÀ CON NGƯỜI VIỆT NAM',
    visionFocus: 'nhận diện lược đồ, bản đồ địa lí, di tích lịch sử, hiện vật văn hóa hoặc sự kiện lịch sử trong SGK Lịch sử và Địa lí tiểu học',
    fallbackRows: (title, focus) => [
      {
        content: `1. HOẠT ĐỘNG KHỞI ĐỘNG\n- Quan sát hình ảnh di tích / bản đồ Việt Nam, trả lời câu hỏi gợi mở\n- Kết nối kiến thức đã biết với bài học mới`,
        lvd: "5'",
        gv: `- Chiếu hình ảnh trực quan liên quan đến địa danh/sự kiện lịch sử, nêu câu hỏi khám phá.\n- Dẫn dắt từ hiểu biết thực tế của HS vào bài học mới: ${title}.`,
        hs: `- Quan sát tranh ảnh trên màn hình, chia sẻ hiểu biết cá nhân.\n- Ghi tên bài học và xác định nhiệm vụ khám phá trong tiết học.`
      },
      {
        content: `2. HOẠT ĐỘNG KHÁM PHÁ KIẾN THỨC\n- ${focus || title}\n- Khai thác lược đồ, kênh chữ và hình ảnh tư liệu SGK theo nhóm`,
        lvd: "14'",
        gv: `- Giao phiếu học tập cho các nhóm đọc thông tin SGK và chỉ vị trí trên lược đồ/bản đồ.\n- Hướng dẫn HS xác định mốc thời gian, nhân vật/địa điểm tiêu biểu và ý nghĩa lịch sử - địa lí.\n- Mời đại diện nhóm trình bày, chốt kiến thức trọng tâm ngắn gọn, chính xác.`,
        hs: `- Thảo luận nhóm 4, đọc kỹ tư liệu SGK và quan sát lược đồ để hoàn thành phiếu học tập.\n- Đại diện nhóm lên chỉ bản đồ và trình bày kết quả trước lớp.\n- Các nhóm khác lắng nghe, đặt câu hỏi và bổ sung.`
      },
      {
        content: `3. HOẠT ĐỘNG LUYỆN TẬP\n- Hoàn thành sơ đồ tư duy / trục thời gian hoặc bảng so sánh\n- Trò chơi "Hướng dẫn viên nhí" củng cố kiến thức trọng tâm`,
        lvd: "10'",
        gv: `- Hướng dẫn HS tóm tắt nội dung cốt lõi bằng sơ đồ tư duy hoặc bảng hệ thống.\n- Tổ chức trò chơi hỏi - đáp nhanh về địa danh, sự kiện vừa tìm hiểu.\n- Nhận xét, khắc sâu kiến thức chuẩn xác.`,
        hs: `- Hoàn thiện sơ đồ tóm tắt vào vở hoặc phiếu nhóm.\n- Tham gia đóng vai "Hướng dẫn viên nhí" giới thiệu ngắn gọn về di tích/vùng đất.`
      },
      {
        content: `4. HOẠT ĐỘNG VẬN DỤNG\n- Liên hệ trách nhiệm giữ gìn di sản, bảo vệ môi trường và yêu quê hương\n- Sưu tầm thêm tư liệu ảnh cho tiết học tiếp theo`,
        lvd: "6'",
        gv: `- Đặt câu hỏi liên hệ: Em cần làm gì để thể hiện lòng biết ơn và tự hào về truyền thống quê hương?\n- Nhận xét tiết học, dặn dò HS sưu tầm tranh ảnh hoặc kể lại câu chuyện lịch sử cho gia đình.`,
        hs: `- Chia sẻ suy nghĩ và việc làm thiết thực phù hợp lứa tuổi học sinh tiểu học.\n- Ghi nhớ nhiệm vụ sưu tầm tư liệu chuẩn bị cho bài học sau.`
      }
    ],
    fallbackVision: (lessonTitle) => ({
      name: lessonTitle || 'Tư liệu di tích / Lược đồ SGK Lịch sử & Địa lí',
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "10 - 12'",
      caption: 'Hình ảnh tư liệu lịch sử - địa lí trực quan giúp HS xác định địa danh, sự kiện và giá trị văn hóa.',
      technicalCues: [
        'Đọc kỹ chú giải, phương hướng và ký hiệu trên lược đồ hoặc chú thích ảnh',
        'Gắn kết hình ảnh tư liệu với mốc thời gian, địa điểm và nhân vật tiêu biểu',
        'Khai thác câu hỏi "Ở đâu? Khi nào? Ý nghĩa gì?" khi thảo luận nhóm'
      ],
      commonErrors: [
        'Chỉ mô tả bề ngoài hình ảnh mà chưa liên hệ được với sự kiện/vùng địa lí',
        'Nhầm lẫn phương hướng Bắc - Nam - Đông - Tây trên lược đồ'
      ],
      gvScript: '- GV hướng dẫn HS quan sát kỹ bức ảnh/lược đồ SGK.\n- Đặt hệ thống câu hỏi dẫn dắt theo trình tự từ trực quan đến ý nghĩa lịch sử - địa lí.\n- Mời HS lên chỉ trực tiếp trên bản đồ và chốt ý chính.',
      hsScript: '- Quan sát tư liệu SGK, trao đổi nhóm để trả lời câu hỏi trong phiếu học tập.\n- Trình bày ngắn gọn nội dung khám phá được trước lớp.'
    })
  },
  tnxh: {
    name: 'Tự nhiên và Xã hội',
    shortName: 'TN & XH',
    col2Label: 'Thời lượng / Tổ chức',
    defaultTopic: 'CHỦ ĐỀ: GIA ĐÌNH, TRƯỜNG HỌC VÀ THIÊN NHIÊN',
    visionFocus: 'nhận diện hiện tượng tự nhiên, thực vật, động vật, cơ quan cơ thể người hoặc tình huống sinh hoạt gia đình - trường học trong SGK Tự nhiên và Xã hội',
    fallbackRows: (title, focus) => [
      {
        content: `1. HOẠT ĐỘNG KHỞI ĐỘNG\n- Hát bài hát ngắn hoặc quan sát vật thật / tranh ảnh gần gũi\n- Khơi gợi tò mò khám phá thế giới xung quanh`,
        lvd: "5'",
        gv: `- Tổ chức trò chơi khởi động "Đố bạn đây là gì?" gắn với sự vật quen thuộc hằng ngày.\n- Lắng nghe câu trả lời tự nhiên của HS và dẫn vào bài mới: ${title}.`,
        hs: `- Quan sát tranh/vật thật, tích cực giơ tay phát biểu chia sẻ trải nghiệm cá nhân.\n- Hào hứng bước vào các hoạt động khám phá.`
      },
      {
        content: `2. HOẠT ĐỘNG KHÁM PHÁ\n- ${focus || title}\n- Quan sát tranh SGK, phân loại đặc điểm và thảo luận nhóm đôi`,
        lvd: "12'",
        gv: `- Yêu cầu HS quan sát hệ thống tranh SGK theo cặp đôi và trả lời câu hỏi gợi mở.\n- Hướng dẫn HS nhận biết đặc điểm nổi bật, lợi ích hoặc cách ứng xử an toàn.\n- Gọi 2-3 cặp chia sẻ, nhận xét và chuẩn hóa kiến thức ngắn gọn, dễ nhớ.`,
        hs: `- Làm việc cặp đôi: chỉ tay vào tranh SGK, trao đổi và nêu nhận xét.\n- Đại diện trình bày trước lớp, lắng nghe bổ sung từ các bạn khác.`
      },
      {
        content: `3. HOẠT ĐỘNG THỰC HÀNH & XỬ LÍ TÌNH HUỐNG\n- Thực hành phân loại thẻ hình / đóng vai xử lí tình huống thực tế\n- Rèn luyện thói quen quan sát và kỹ năng tự phục vụ, bảo vệ môi trường`,
        lvd: "12'",
        gv: `- Phát thẻ hình hoặc nêu 2 tình huống thực tế gần gũi để các nhóm thảo luận cách xử lí.\n- Quan sát, gợi mở giúp HS tự tin đóng vai và giải thích lý do lựa chọn.\n- Khen ngợi những cách xử lí thông minh, an toàn và lễ phép.`,
        hs: `- Thảo luận nhóm 4 để sắp xếp thẻ hình đúng nhóm hoặc phân vai xử lí tình huống.\n- Lên bảng trình diễn tình huống ngắn gọn, tự nhiên.\n- Cả lớp cổ vũ và bình chọn cách làm hay nhất.`
      },
      {
        content: `4. HOẠT ĐỘNG VẬN DỤNG\n- Liên hệ thực hiện hành động tốt ở nhà và ở trường\n- Tổng kết bài học và dặn dò quan sát thực tế`,
        lvd: "6'",
        gv: `- Gợi ý HS lập cam kết thực hiện 1 việc làm cụ thể tại gia đình/lớp học sau tiết học.\n- Nhận xét tinh thần tham gia tích cực của cả lớp và dặn dò chuẩn bị bài sau.`,
        hs: `- Nêu việc làm cụ thể em sẽ thực hiện cùng gia đình hôm nay.\n- Ghi nhớ bài học và chuẩn bị đồ dùng cho tiết sau.`
      }
    ],
    fallbackVision: (lessonTitle) => ({
      name: lessonTitle || 'Tranh quan sát SGK Tự nhiên và Xã hội',
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "10 - 12'",
      caption: 'Tranh minh họa SGK trực quan giúp HS quan sát đặc điểm sự vật, hiện tượng và liên hệ thực tế.',
      technicalCues: [
        'Hướng dẫn HS quan sát theo trình tự từ bao quát đến chi tiết quan trọng',
        'Sử dụng câu hỏi gợi mở "Em thấy gì? Điều đó có ích lợi gì?" phù hợp lớp 1-3',
        'Kết nối kiến thức quan sát được với kỹ năng giữ gìn sức khỏe và môi trường'
      ],
      commonErrors: [
        'HS kể lan man ngoài trọng tâm hình ảnh minh họa',
        'Chưa phân biệt rõ các bộ phận hoặc hành động nên làm / không nên làm'
      ],
      gvScript: '- GV chiếu tranh SGK, đặt câu hỏi ngắn gọn cho HS thảo luận cặp đôi.\n- Khuyến khích HS chỉ trực tiếp vào hình và diễn đạt bằng lời của mình.\n- Chốt kiến thức cốt lõi ngắn gọn.',
      hsScript: '- Quan sát tranh theo cặp đôi, nêu đặc điểm nhận biết và trả lời câu hỏi.\n- Liên hệ với sự vật, tình huống thực tế xung quanh em.'
    })
  },
  dao_duc: {
    name: 'Đạo đức',
    shortName: 'Đạo đức',
    col2Label: 'Thời lượng / Hình thức',
    defaultTopic: 'CHỦ ĐỀ: YÊU THƯƠNG, CHIA SẺ VÀ TRÁCH NHIỆM',
    visionFocus: 'nhận diện tình huống ứng xử đạo đức, biểu cảm nhân vật, hành vi đúng - chưa đúng và bài học giá trị sống trong tranh SGK Đạo đức',
    fallbackRows: (title, focus) => [
      {
        content: `1. HOẠT ĐỘNG KHỞI ĐỘNG\n- Kể chuyện ngắn hoặc xem tranh tình huống mở đầu\n- Chia sẻ cảm xúc ban đầu, giới thiệu chuẩn mực hành vi`,
        lvd: "5'",
        gv: `- Cho HS nghe một câu chuyện ngắn hoặc xem tranh mở đầu gần gũi với lứa tuổi.\n- Hỏi HS về cảm nhận đối với nhân vật và dẫn dắt vào bài học: ${title}.`,
        hs: `- Lắng nghe câu chuyện, bày tỏ cảm xúc chân thật về hành động của nhân vật.\n- Sẵn sàng tìm hiểu các tình huống trong bài học.`
      },
      {
        content: `2. HOẠT ĐỘNG KHÁM PHÁ\n- ${focus || title}\n- Quan sát tranh SGK, phân biệt hành vi nên làm và chưa nên làm`,
        lvd: "12'",
        gv: `- Yêu cầu các nhóm quan sát bộ tranh SGK, nêu nội dung từng tranh và nhận xét việc làm của các bạn nhỏ.\n- Đặt câu hỏi: "Vì sao chúng ta cần làm như vậy?" để HS tự rút ra ý nghĩa của chuẩn mực đạo đức.\n- Chốt lại thông điệp cốt lõi bằng lời ngắn gọn, ấm áp.`,
        hs: `- Quan sát tranh theo nhóm đôi, mô tả hành động và biểu cảm của các nhân vật.\n- Sử dụng thẻ mặt cười / mặt buồn (hoặc giơ tay) bày tỏ thái độ đồng tình hay không đồng tình.\n- Nêu bài học đạo đức rút ra cho bản thân.`
      },
      {
        content: `3. HOẠT ĐỘNG LUYỆN TẬP & XỬ LÍ TÌNH HUỐNG\n- Thảo luận nhóm xử lí tình huống đạo đức thực tế\n- Đóng vai thể hiện lời nói, cử chỉ lịch sự, chân thành`,
        lvd: "12'",
        gv: `- Đưa ra 2-3 tình huống thực tế ở trường, ở nhà để các nhóm lựa chọn cách ứng xử phù hợp.\n- Mời đại diện các nhóm lên đóng vai xử lí tình huống trước lớp.\n- Động viên, nhận xét sự tự nhiên, chân thành trong lời nói và hành động của HS.`,
        hs: `- Thảo luận nhóm 4 thống nhất lời thoại và cách ứng xử văn minh.\n- Đóng vai trước lớp với thái độ tự tin, lễ phép và biết lắng nghe.\n- Cùng các bạn bình chọn cách xử lí thuyết phục nhất.`
      },
      {
        content: `4. HOẠT ĐỘNG VẬN DỤNG\n- Tự liên hệ bản thân và cam kết rèn luyện hằng ngày\n- Đọc lời khuyên ghi nhớ cuối bài`,
        lvd: "6'",
        gv: `- Gợi ý HS chia sẻ một việc tốt em đã làm hoặc sẽ làm trong tuần này.\n- Cho cả lớp đọc đồng thanh câu ghi nhớ cuối bài, tuyên dương các em học tích cực.`,
        hs: `- Tự liên hệ việc làm của bản thân với bạn bè, thầy cô và gia đình.\n- Đọc to lời khuyên ghi nhớ và quyết tâm thực hành mỗi ngày.`
      }
    ],
    fallbackVision: (lessonTitle) => ({
      name: lessonTitle || 'Tranh tình huống ứng xử SGK Đạo đức',
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "10 - 12'",
      caption: 'Tranh tình huống SGK giúp HS nhận diện hành vi đạo đức, đồng cảm và rèn kỹ năng ứng xử văn minh.',
      technicalCues: [
        'Khuyến khích HS chú ý nét mặt, cử chỉ và lời nói của từng nhân vật trong tranh',
        'Đặt câu hỏi mở giúp HS đặt mình vào vị trí nhân vật để thấu hiểu cảm xúc',
        'Gắn kết tình huống tranh với hành động cụ thể HS có thể làm ngay tại lớp và ở nhà'
      ],
      commonErrors: [
        'Chỉ trả lời chung chung "đúng/sai" mà chưa giải thích được vì sao',
        'Nhắc lại lý thuyết sáo rỗng thiếu liên hệ với hành vi thực tế của bản thân'
      ],
      gvScript: '- GV chiếu tranh tình huống SGK, mời HS kể lại diễn biến câu chuyện.\n- Đặt câu hỏi gợi mở để HS bày tỏ thái độ đồng tình hoặc góp ý cách ứng xử tốt hơn.\n- Tổ chức cho HS đóng vai thực hành ngay trên lớp.',
      hsScript: '- Quan sát tranh, thảo luận nhóm đôi về hành động của nhân vật.\n- Chia sẻ cách xử lí của bản thân và tham gia đóng vai tự nhiên.'
    })
  }
};

function getSubjectMeta(subject?: string): ServerSubjectMeta {
  if (subject && SERVER_SUBJECT_META[subject]) {
    return SERVER_SUBJECT_META[subject];
  }
  return SERVER_SUBJECT_META.am_nhac;
}

function extractInteractionText(interaction: any): string {
  if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const outputs = interaction?.outputs;
  if (Array.isArray(outputs)) {
    const textOutput = outputs.find((o: any) => o.type === 'text' && typeof o.text === 'string');
    if (textOutput?.text) return textOutput.text;
  }
  if (typeof interaction?.text === 'string') return interaction.text;
  return '';
}

function parseJsonSafe(rawText: string): any {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

// API: Sinh kế hoạch bài dạy đa môn Tiểu học chuẩn CV 2345 / GDPT 2018 bằng Gemini AI
app.post('/api/ai/generate-plan', async (req: Request, res: Response) => {
  const { subject, grade, week, lessonNum, topic, title, focusMovement } = req.body;
  const meta = getSubjectMeta(subject);
  const resolvedTitle = title || `Bài học ${meta.name} (Tiết ${lessonNum || 1})`;
  const resolvedTopic = topic || meta.defaultTopic;

  if (!aiClient) {
    return res.json({
      success: true,
      source: 'template',
      plan: {
        topic: resolvedTopic,
        title: resolvedTitle,
        rows: meta.fallbackRows(resolvedTitle, focusMovement || resolvedTitle),
      }
    });
  }

  try {
    const prompt = `Bạn là chuyên gia giáo dục Tiểu học Việt Nam, am hiểu sâu Chương trình GDPT 2018 (bộ sách Kết nối tri thức với cuộc sống) và Công văn 2345/BGDĐT-GDTH.
Hãy soạn kế hoạch bài dạy chi tiết môn ${meta.name} cho tiết học sau:
- Môn học: ${meta.name}
- Khối lớp: Lớp ${grade || 1}
- Tuần học: Tuần ${week || 10}
- Tiết PPCT: Tiết ${lessonNum || 1}
- Chủ đề: ${resolvedTopic}
- Tên bài học: ${resolvedTitle}
- Trọng tâm bài học: ${focusMovement || resolvedTitle}

Hãy trả về DUY NHẤT một đối tượng JSON hợp lệ theo đúng schema:
{
  "topic": "Tên chủ đề",
  "title": "Tên bài học",
  "rows": [
    {
      "content": "Nội dung hoạt động (Cột 1: Mở đầu / Khám phá / Luyện tập / Vận dụng)",
      "lvd": "${meta.col2Label} (Cột 2, ngắn gọn VD: 5', 12')",
      "gv": "Hoạt động tổ chức của Giáo viên (Cột 3, gạch đầu dòng rõ ràng, chuẩn sư phạm)",
      "hs": "Hoạt động học tập của Học sinh (Cột 4, gạch đầu dòng cụ thể, tích cực)"
    }
  ]
}
Yêu cầu gồm đủ 4 hoạt động chuẩn Công văn 2345:
1. Hoạt động Khởi động (5')
2. Hoạt động Khám phá / Hình thành kiến thức mới (12' - 14')
3. Hoạt động Luyện tập / Thực hành (10' - 12')
4. Hoạt động Vận dụng / Trải nghiệm (5' - 6')
Ngôn ngữ tiếng Việt chuẩn mực, bám sát lứa tuổi học sinh lớp ${grade || 1} và đặc trưng môn ${meta.name}.`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            topic: { type: 'string' },
            title: { type: 'string' },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  content: { type: 'string' },
                  lvd: { type: 'string' },
                  gv: { type: 'string' },
                  hs: { type: 'string' },
                },
                required: ['content', 'lvd', 'gv', 'hs'],
              },
            },
          },
          required: ['topic', 'title', 'rows'],
        },
      },
    } as any);

    const text = extractInteractionText(interaction);
    const parsed = parseJsonSafe(text);

    return res.json({
      success: true,
      source: 'gemini-helium',
      plan: parsed
    });
  } catch (error: any) {
    console.warn('Gemini API call notice, falling back to curated subject pedagogy plan:', error?.message);
    return res.json({
      success: true,
      source: 'curated_standard',
      plan: {
        topic: resolvedTopic,
        title: resolvedTitle,
        rows: meta.fallbackRows(resolvedTitle, focusMovement || resolvedTitle),
      }
    });
  }
});

// API: Phân tích trọng tâm hoạt động / kỹ thuật theo bộ môn qua AI
app.post('/api/ai/analyze-exercise', async (req: Request, res: Response) => {
  const { subject, exerciseName, grade } = req.body;
  const meta = getSubjectMeta(subject);

  if (!aiClient) {
    const fb = meta.fallbackVision(exerciseName);
    return res.json({
      success: true,
      analysis: {
        name: exerciseName || fb.name,
        technicalCues: fb.technicalCues,
        commonErrors: fb.commonErrors,
        coachingTips: `Giáo viên môn ${meta.name} nên kết hợp trực quan SGK và tổ chức thảo luận nhóm nhỏ để học sinh lớp ${grade || 1} tiếp thu nhẹ nhàng, hiệu quả.`
      }
    });
  }

  try {
    const prompt = `Bạn là chuyên gia sư phạm môn ${meta.name} Tiểu học (Lớp ${grade || 1}) theo Chương trình GDPT 2018.
Hãy phân tích trọng tâm sư phạm cho nội dung: "${exerciseName || meta.name}".
Trả về JSON với format:
{
  "name": "${exerciseName || meta.name}",
  "technicalCues": ["Điểm trọng tâm 1", "Điểm trọng tâm 2", "Điểm trọng tâm 3"],
  "commonErrors": ["Khó khăn/lỗi thường gặp 1", "Khó khăn/lỗi thường gặp 2"],
  "coachingTips": "Lời khuyên sư phạm ngắn gọn cho giáo viên khi hướng dẫn học sinh."
}`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    } as any);

    const parsed = parseJsonSafe(extractInteractionText(interaction) || '{}');
    return res.json({ success: true, analysis: parsed });
  } catch (err: any) {
    const fb = meta.fallbackVision(exerciseName);
    return res.json({
      success: true,
      analysis: {
        name: exerciseName || fb.name,
        technicalCues: fb.technicalCues,
        commonErrors: fb.commonErrors,
        coachingTips: `Tổ chức hoạt động trực quan kết hợp thực hành nhóm phù hợp lứa tuổi lớp ${grade || 1}.`
      }
    });
  }
});

// API: Phân tích hình ảnh SGK đa môn bằng Gemini Vision AI
app.post('/api/ai/analyze-vision', async (req: Request, res: Response) => {
  const { subject, imageBase64, grade, lessonTitle } = req.body;
  const meta = getSubjectMeta(subject);

  if (!imageBase64) {
    return res.status(400).json({ success: false, error: 'Thiếu dữ liệu hình ảnh' });
  }

  const getFallbackAnalysis = () => meta.fallbackVision(lessonTitle);

  if (!aiClient || imageBase64.startsWith('data:image/svg+xml')) {
    return res.json({ success: true, source: 'curated_vision_fallback', analysis: getFallbackAnalysis() });
  }

  try {
    let cleanBase64 = imageBase64;
    let mimeType = 'image/png';
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      mimeType = parts[0].replace('data:', '') || 'image/png';
      cleanBase64 = parts[1];
    } else if (!imageBase64.startsWith('/9j/') && !imageBase64.startsWith('iVBOR')) {
      return res.json({ success: true, source: 'non_base64_asset', analysis: getFallbackAnalysis() });
    }

    const promptText = `Bạn là chuyên gia sư phạm môn ${meta.name} Tiểu học theo Chương trình GDPT 2018 tại Việt Nam.
Khối lớp mục tiêu: Lớp ${grade || 1}. Bài học: ${lessonTitle || meta.defaultTopic}.
Hãy quan sát hình ảnh bóc tách từ sách giáo khoa và thực hiện: ${meta.visionFocus}.
Trả về DUY NHẤT một đối tượng JSON hợp lệ:
{
  "name": "Tên hình ảnh / hoạt động / kiến thức minh họa",
  "category": "dong_tac" | "tap_luyen" | "tro_choi",
  "targetColumn": "content" | "hs",
  "lvd": "Thời lượng gợi ý (VD: 10 - 12')",
  "caption": "Chú thích ngắn gọn 1-2 câu phục vụ giáo án",
  "technicalCues": ["Trọng tâm sư phạm 1", "Trọng tâm sư phạm 2", "Trọng tâm sư phạm 3"],
  "commonErrors": ["Điểm học sinh hay nhầm lẫn 1", "Điểm học sinh hay nhầm lẫn 2"],
  "gvScript": "Kịch bản hướng dẫn của Giáo viên (gạch đầu dòng)",
  "hsScript": "Kịch bản hoạt động của Học sinh (gạch đầu dòng)"
}
Quy ước: dùng category="dong_tac" & targetColumn="content" cho tranh kiến thức/tư liệu SGK; dùng category="tap_luyen" hoặc "tro_choi" & targetColumn="hs" cho sơ đồ hoạt động nhóm/trò chơi học tập.`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'image/jpeg' : 'image/png',
          data: cleanBase64,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    } as any);

    const parsed = parseJsonSafe(extractInteractionText(interaction) || '{}');
    return res.json({
      success: true,
      source: 'gemini-helium-vision',
      analysis: parsed
    });
  } catch (error: any) {
    console.warn('Vision API notice, using subject fallback:', error?.message);
    return res.json({
      success: true,
      source: 'fallback-heuristics',
      analysis: getFallbackAnalysis()
    });
  }
});

// API: AI Sinh Sơ Đồ Đội Hình GDTC chuẩn sư phạm GDPT 2018
app.post('/api/ai/generate-formation', async (req: Request, res: Response) => {
  const { title, description, prompt, phase } = req.body;
  const userPrompt = (prompt || title || description || 'Sơ đồ đội hình tập luyện GDTC').trim();
  const lowerPrompt = userPrompt.toLowerCase();

  const escXml = (str: string) =>
    (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  // Smart heuristic SVG synthesizer
  const synthesizeHeuristicFormation = () => {
    let name = userPrompt;
    let desc = 'Sơ đồ đội hình chuyên biệt tạo bởi AI hỗ trợ giáo viên tổ chức tiết học GDTC an toàn, hiệu quả.';
    let detectedPhase = phase || 'tro_choi';
    let content = '';

    if (lowerPrompt.includes('zic zac') || lowerPrompt.includes('dích dắc') || lowerPrompt.includes('luồn cọc') || lowerPrompt.includes('qua cọc')) {
      name = `Sơ đồ: Chạy zíc zắc qua 5 cọc mốc (${userPrompt})`;
      desc = 'Học sinh xuất phát luồn lách khéo léo qua các cọc tiêu, vòng qua cọc đích và chạy thẳng về tiếp sức.';
      detectedPhase = 'tro_choi';
      content = `
        <polygon points="160,32 152,48 168,48" fill="#dc2626"/>
        <text x="160" y="58" font-family="sans-serif" font-size="10" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV Điều Hành</text>
        
        <!-- Vạch xuất phát -->
        <line x1="40" y1="90" x2="40" y2="185" stroke="#2563eb" stroke-width="2.5"/>
        <text x="40" y="80" font-family="sans-serif" font-size="9" font-weight="bold" fill="#1d4ed8" text-anchor="middle">XUẤT PHÁT</text>
        
        <!-- 5 cọc tiêu cam hình tam giác -->
        <polygon points="90,120 84,136 96,136" fill="#ea580c"/>
        <polygon points="135,160 129,176 141,176" fill="#ea580c"/>
        <polygon points="180,115 174,131 186,131" fill="#ea580c"/>
        <polygon points="225,160 219,176 231,176" fill="#ea580c"/>
        <polygon points="270,130 264,146 276,146" fill="#ea580c"/>
        
        <!-- Đường chạy zic zac lượn sóng -->
        <path d="M 45 138 Q 90 95 135 138 T 225 138 T 275 138 Q 285 138 285 175 L 45 175" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="5,3" marker-end="url(#arrow)"/>
        
        <!-- Hàng học sinh chờ -->
        <circle cx="25" cy="115" r="5" fill="#1e293b"/>
        <circle cx="25" cy="135" r="5" fill="#1e293b"/>
        <circle cx="25" cy="155" r="5" fill="#1e293b"/>
        <circle cx="25" cy="175" r="5" fill="#1e293b"/>
        
        <text x="160" y="202" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#0369a1" text-anchor="middle">
          Đường chạy zíc zắc cự ly các cọc 2 - 2.5m · Vòng qua cọc cuối về vạch đích
        </text>
      `;
    } else if (lowerPrompt.includes('tiếp sức') || lowerPrompt.includes('chuyền gậy') || lowerPrompt.includes('chạy nhanh')) {
      name = `Sơ đồ: Chạy tiếp sức theo làn (${userPrompt})`;
      desc = '4 làn chạy song song, cự ly 10-15m có cọc tiêu mốc quay đầu, trao gậy bằng tay thuận.';
      detectedPhase = 'tro_choi';
      content = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV Trọng Tài</text>
        
        <line x1="50" y1="75" x2="50" y2="185" stroke="#dc2626" stroke-width="2"/>
        <text x="50" y="70" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">Vạch XP</text>
        
        <!-- 4 Làn -->
        <g>
          <line x1="50" y1="90" x2="260" y2="90" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="50" y1="120" x2="260" y2="120" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="50" y1="150" x2="260" y2="150" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="50" y1="180" x2="260" y2="180" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          
          <!-- Cọc mốc -->
          <polygon points="260,82 254,98 266,98" fill="#ea580c"/>
          <polygon points="260,112 254,128 266,128" fill="#ea580c"/>
          <polygon points="260,142 254,158 266,158" fill="#ea580c"/>
          <polygon points="260,172 254,188 266,188" fill="#ea580c"/>
          
          <!-- Vận động viên chạy -->
          <circle cx="120" cy="90" r="5" fill="#2563eb"/><line x1="117" y1="87" x2="128" y2="87" stroke="#b45309" stroke-width="2"/>
          <circle cx="150" cy="120" r="5" fill="#16a34a"/><line x1="147" y1="117" x2="158" y2="117" stroke="#b45309" stroke-width="2"/>
          <circle cx="100" cy="150" r="5" fill="#9333ea"/><line x1="97" y1="147" x2="108" y2="147" stroke="#b45309" stroke-width="2"/>
          <circle cx="140" cy="180" r="5" fill="#e11d48"/><line x1="137" y1="177" x2="148" y2="177" stroke="#b45309" stroke-width="2"/>
        </g>
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          4 Làn chạy thi đấu tiếp sức · Chạy vòng qua cọc cam 10m về trao gậy
        </text>
      `;
    } else if (lowerPrompt.includes('ném bóng') || lowerPrompt.includes('vào rổ') || lowerPrompt.includes('trúng đích')) {
      name = `Sơ đồ: Ném bóng trúng đích (${userPrompt})`;
      desc = 'Học sinh đứng sau vạch giới hạn 3-4m, ngắm chuẩn ném bóng vào rổ / vòng tròn đích.';
      detectedPhase = 'tro_choi';
      content = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV Trực Quan</text>
        
        <!-- Vạch ném -->
        <line x1="80" y1="75" x2="80" y2="185" stroke="#dc2626" stroke-width="2"/>
        <text x="80" y="70" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">Vạch Ném (3-4m)</text>
        
        <!-- Rổ đích ném bên phải -->
        <circle cx="250" cy="100" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        <circle cx="250" cy="140" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        <circle cx="250" cy="175" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        
        <!-- Quỹ đạo ném bóng -->
        <path d="M 85 100 Q 170 70 240 98" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        <path d="M 85 140 Q 170 120 240 140" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        <path d="M 85 175 Q 170 155 240 175" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        
        <!-- HS Ném -->
        <circle cx="70" cy="100" r="5" fill="#2563eb"/><circle cx="75" cy="95" r="2.5" fill="#ea580c"/>
        <circle cx="70" cy="140" r="5" fill="#16a34a"/><circle cx="75" cy="135" r="2.5" fill="#ea580c"/>
        <circle cx="70" cy="175" r="5" fill="#9333ea"/><circle cx="75" cy="170" r="2.5" fill="#ea580c"/>
        
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          Đội hình ném bóng trúng đích theo tổ · Tính điểm quả bóng lọt rổ
        </text>
      `;
    } else if (lowerPrompt.includes('vòng tròn') || lowerPrompt.includes('vòng quanh')) {
      name = `Sơ đồ: Đội hình vòng tròn (${userPrompt})`;
      desc = 'Học sinh dàn đều theo hình vòng tròn, cự ly 1 cánh tay, hướng mặt vào tâm hoặc quay theo chiều kim đồng hồ.';
      detectedPhase = 'khoi_dong';
      content = `
        <!-- Vòng tròn trung tâm -->
        <circle cx="160" cy="120" r="52" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="5,4"/>
        
        <!-- GV ở trung tâm -->
        <polygon points="160,110 152,125 168,125" fill="#dc2626"/>
        <text x="160" y="137" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV</text>
        
        <!-- 12 học sinh trên vòng tròn -->
        <g fill="#0284c7">
          <circle cx="160" cy="68" r="5"/><circle cx="186" cy="75" r="5"/><circle cx="206" cy="95" r="5"/><circle cx="212" cy="120" r="5"/>
          <circle cx="206" cy="145" r="5"/><circle cx="186" cy="165" r="5"/><circle cx="160" cy="172" r="5"/><circle cx="134" cy="165" r="5"/>
          <circle cx="114" cy="145" r="5"/><circle cx="108" cy="120" r="5"/><circle cx="114" cy="95" r="5"/><circle cx="134" cy="75" r="5"/>
        </g>
        <path d="M 175 66 A 55 55 0 0 1 214 110" fill="none" stroke="#2563eb" stroke-width="1.8" marker-end="url(#arrow)"/>
        <text x="160" y="202" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#0369a1" text-anchor="middle">
          Đội hình vòng tròn cự ly giãn cách 1 sải tay · GV đứng ở tâm điều hành
        </text>
      `;
    } else {
      // General dynamic formation with teacher and squads
      name = `Sơ đồ: ${userPrompt}`;
      desc = 'Sơ đồ hình thành theo yêu cầu sư phạm của giáo viên, phân bổ vị trí người học khoa học.';
      content = `
        <polygon points="160,32 150,50 170,50" fill="#dc2626"/>
        <text x="160" y="62" font-family="sans-serif" font-size="10" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV Chỉ Huy</text>
        
        <rect x="35" y="75" width="115" height="48" rx="6" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text x="92" y="90" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#1d4ed8" text-anchor="middle">KHU VỰC TỔ 1 &amp; 2</text>
        <g fill="#1e293b"><circle cx="55" cy="107" r="4.5"/><circle cx="75" cy="107" r="4.5"/><circle cx="95" cy="107" r="4.5"/><circle cx="115" cy="107" r="4.5"/></g>
        
        <rect x="170" y="75" width="115" height="48" rx="6" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text x="227" y="90" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#1d4ed8" text-anchor="middle">KHU VỰC TỔ 3 &amp; 4</text>
        <g fill="#1e293b"><circle cx="190" cy="107" r="4.5"/><circle cx="210" cy="107" r="4.5"/><circle cx="230" cy="107" r="4.5"/><circle cx="250" cy="107" r="4.5"/></g>
        
        <!-- Trung tâm tập luyện -->
        <rect x="75" y="135" width="170" height="50" rx="8" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.5"/>
        <text x="160" y="152" font-family="sans-serif" font-size="9" font-weight="bold" fill="#15803d" text-anchor="middle">VÙNG TẬP LUYỆN TRUNG TÂM</text>
        <g fill="#16a34a"><circle cx="105" cy="168" r="5"/><circle cx="140" cy="168" r="5"/><circle cx="180" cy="168" r="5"/><circle cx="215" cy="168" r="5"/></g>
        
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          Đội hình phân bổ khu vực tập luyện khoa học · Luân chuyển theo hiệu lệnh
        </text>
      `;
    }

    const fullSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="215" viewBox="0 0 320 215">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563eb"/>
          </marker>
          <marker id="arrow-green" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#15803d"/>
          </marker>
          <marker id="arrow-orange" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#ea580c"/>
          </marker>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.2"/>
          </filter>
        </defs>
        <rect width="320" height="215" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="0" y="0" width="320" height="26" rx="9" fill="#f8fafc"/>
        <line x1="0" y1="26" x2="320" y2="26" stroke="#e2e8f0" stroke-width="1"/>
        <text x="12" y="18" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#1e293b">${escXml(name)}</text>
        <text x="308" y="18" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#64748b" text-anchor="end">AI THIẾT KẾ</text>
        <g filter="url(#shadow)">
          ${content}
        </g>
      </svg>
    `.trim();

    return {
      name,
      description: desc,
      phase: detectedPhase,
      svgDataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(fullSvg)}`
    };
  };

  // If Gemini client is available, try prompt expansion or SVG structure
  if (aiClient) {
    try {
      const aiPromptMsg = `Bạn là chuyên gia sư phạm Giáo dục Thể chất tiểu học (GDTC) tại Việt Nam theo Chương trình GDPT 2018.
Yêu cầu: Thiết kế sơ đồ đội hình tập luyện hoặc trò chơi vận động dựa trên mô tả sau:
"${userPrompt}"

Hãy trả về duy nhất chuỗi JSON hợp lệ theo format:
{
  "name": "Tên sơ đồ ngắn gọn chuẩn sư phạm (VD: Sơ đồ chạy zíc zắc 5 cọc)",
  "description": "Mô tả cự ly, vị trí đứng của GV và học sinh, các lưu ý an toàn (khoảng 1-2 câu).",
  "phase": "khoi_dong | tap_mau | dong_loat | to_nhom | cap_doi | thi_dua | tro_choi | hoi_tinh"
}`;

      const aiResponse = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: aiPromptMsg,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const parsed = JSON.parse(aiResponse.text || '{}');
      const heuristic = synthesizeHeuristicFormation();
      return res.json({
        success: true,
        source: 'gemini-3.8-flash',
        name: parsed.name || heuristic.name,
        description: parsed.description || heuristic.description,
        phase: parsed.phase || heuristic.phase,
        svgDataUrl: heuristic.svgDataUrl
      });
    } catch (err: any) {
      console.warn('Gemini formation error, falling back to heuristic:', err?.message);
    }
  }

  // Instant heuristic fallback
  const result = synthesizeHeuristicFormation();
  return res.json({
    success: true,
    source: 'heuristic',
    ...result
  });
});

// API: Nhận diện chính xác tọa độ các khối động tác nguyên vẹn (tránh cắt đứt chân, loại bỏ chữ và icon)
app.post('/api/ai/detect-figures', async (req: Request, res: Response) => {
  const { imageBase64, pageNum } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ success: false, error: 'Thiếu dữ liệu ảnh' });
  }

  // Heuristic rule-based fallback if API is unreachable
  const getFallbackBoxes = () => {
    return [
      {
        box_2d: [350, 40, 950, 960], // Lower full region containing complete student bodies and feet
        name: `Động tác thể dục trọn vẹn (Trang ${pageNum || 1})`,
        category: 'dong_tac'
      }
    ];
  };

  if (!aiClient) {
    return res.json({ success: true, figures: getFallbackBoxes() });
  }

  try {
    let cleanBase64 = imageBase64;
    let mimeType = 'image/png';
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      mimeType = parts[0].replace('data:', '') || 'image/png';
      cleanBase64 = parts[1];
    } else if (imageBase64.startsWith('data:image/svg+xml')) {
      return res.json({ success: true, figures: getFallbackBoxes() });
    }

    const imagePart = {
      inlineData: {
        mimeType: mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'image/jpeg' : 'image/png',
        data: cleanBase64,
      },
    };

    const textPart = {
      text: `Bạn là hệ thống AI phân tích tài liệu sách giáo khoa Giáo Dục Thể Chất tiểu học (Chương trình GDPT 2018).
Nhiệm vụ: Phát hiện tọa độ các KHỐI HÌNH ĐỘNG TÁC HỌC SINH trong trang sách này để trích xuất chèn vào giáo án.

QUY TẮC BẮT BUỘC ĐỂ TRÁNH LỖI CẮT HÌNH:
1. NGUYÊN VẸN CƠ THỂ: Mỗi bounding box PHẢI BAO TRỌN VẸN toàn bộ người học sinh từ đỉnh đầu, hai tay mở rộng, thân mình xuống tận HẾT BÀN CHÂN VÀ GIÀY tiếp đất. TUYỆT ĐỐI KHÔNG CẮT ĐỨT NGANG THÂN, NGANG HÔNG HOẶC NGANG CHÂN.
2. LOẠI BỎ TRIỆT ĐỂ YẾU TỐ RÁC:
   - KHÔNG bao gồm các dòng chữ tiêu đề bên trên hoặc bên cạnh (ví dụ: "1 Khởi động", "1. Động tác vươn thở", "2. Động tác tay").
   - KHÔNG bao gồm các hộp ghi chú chữ màu vàng/xanh (ví dụ: "- Nghiêm túc, tích cực trong tập luyện.").
   - KHÔNG bao gồm các icon hoạt hình phụ ở góc (ví dụ: hình cậu bé đọc sách, hình con vật trang trí, số 1, 2 tròn).
   - KHÔNG bao gồm số trang, logo NXB.
3. Box chỉ chứa ĐÚNG HÌNH CÁC HỌC SINH ĐANG TẬP ĐỘNG TÁC hoặc sơ đồ sân khấu/vòng tròn trò chơi.
4. Tọa độ box_2d chuẩn hóa [ymin, xmin, ymax, xmax] trong khoảng [0, 1000].

Trả về DUY NHẤT một chuỗi JSON hợp lệ theo định dạng:
{
  "figures": [
    {
      "box_2d": [ymin, xmin, ymax, xmax],
      "name": "Tên động tác nhận diện được",
      "category": "dong_tac"
    }
  ]
}`
    };

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const figures = parsed.figures && Array.isArray(parsed.figures) && parsed.figures.length > 0
      ? parsed.figures
      : getFallbackBoxes();

    return res.json({ success: true, figures });
  } catch (err: any) {
    console.warn('Detect figures AI error notice:', err?.message);
    return res.json({ success: true, figures: getFallbackBoxes() });
  }
});

// API: Sinh kịch bản sư phạm phong phú chi tiết cho GDTC bằng AI
app.post('/api/ai/generate-scenario', async (req: Request, res: Response) => {
  const { title, category, grade } = req.body;

  const fallbackScenario = {
    lvd: "5 - 7'",
    gv: `- GV làm mẫu chuẩn xác 2-3 lần (đứng phương pháp soi gương hoặc cùng hướng phù hợp).\n- Phân tích chi tiết khẩu lệnh dự lệnh và động lệnh, nhịp hô 1-2-3-4 dứt khoát.\n- Chỉ ra các lỗi sai học sinh hay mắc (thân người chao đảo, tay chưa căng, bước lệch nhịp) và cách khắc phục.\n- Điều hành học sinh tập luyện nhịp nhàng, uốn nắn tư thế cho từng em.\n- Nhắc nhở tinh thần kiên trì, tương trợ bạn trong tổ.`,
    hs: `- Đội hình 4 hàng ngang cự ly 1 sải tay đứng so le.\n- Quan sát kỹ mẫu và lắng nghe giải thích để ghi nhớ yếu lĩnh kỹ thuật.\n- Cả lớp tập mô phỏng đồng loạt theo nhịp đếm dứt khoát của giáo viên.\n- Cặp đôi đổi vai nhận xét, uốn nắn biên độ tay chân cho nhau.\n- Tích cực trao đổi, nêu câu hỏi thắc mắc nếu chưa rõ.`
  };

  if (!aiClient) {
    return res.json({ success: true, scenario: fallbackScenario });
  }

  try {
    const prompt = `Bạn là giảng viên sư phạm thể thao chuyên về môn Giáo dục Thể chất tiểu học Việt Nam (GDPT 2018).
Hãy soạn một kịch bản chi tiết, sâu sắc sư phạm cho hoạt động sau:
- Tên hoạt động / Động tác: ${title || 'Bài tập thể dục'}
- Loại hoạt động: ${category || 'Động tác mới'}
- Khối lớp: ${grade || 'Chung'}

Yêu cầu kịch bản chi tiết:
1. "lvd": Lượng vận động (ví dụ: "5 - 7'", "2L x 8N", "3-4 lần")
2. "gv": Hoạt động của Giáo viên (ít nhất 4-5 gạch đầu dòng chi tiết: khẩu lệnh cụ thể, hướng dẫn thị phạm, phân tích nhịp, các lỗi sai thường gặp và cách sửa, tích hợp phẩm chất/kỹ năng sống)
3. "hs": Hoạt động của Học sinh (ít nhất 4-5 gạch đầu dòng chi tiết: đội hình tập hợp, cự ly hàng lối, hành động thực hiện theo nhịp, tập cặp đôi sửa sai, phản hồi của học sinh)

Trả về DUY NHẤT một chuỗi JSON hợp lệ:
{
  "lvd": "...",
  "gv": "...",
  "hs": "..."
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      scenario: {
        lvd: parsed.lvd || fallbackScenario.lvd,
        gv: parsed.gv || fallbackScenario.gv,
        hs: parsed.hs || fallbackScenario.hs
      }
    });
  } catch (err: any) {
    console.warn('Scenario AI generation notice, fallback:', err?.message);
    return res.json({ success: true, scenario: fallbackScenario });
  }
});

// API: Phân tích nội dung SGK & sinh sơ đồ đội hình thể dục chuyên nghiệp bằng Gemini AI
app.post('/api/ai/generate-formation', async (req: Request, res: Response) => {
  const { title, description, formationType } = req.body;
  const safeTitle = (title || 'SƠ ĐỒ ĐỘI HÌNH TẬP LUYỆN').toUpperCase();
  const desc = description || '';

  const generateProgrammaticSvg = (t: string, d: string): string => {
    const isTriangle = d.toLowerCase().includes('tam giác') || t.toLowerCase().includes('tam giác');
    const isRelay = d.toLowerCase().includes('tiếp sức') || d.toLowerCase().includes('chuyền');
    
    let diagramInner = '';
    if (isTriangle) {
      diagramInner = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV</text>
        <polygon points="60,175 160,70 260,175" fill="#f0fdf4" stroke="#16a34a" stroke-width="2" stroke-dasharray="5,4"/>
        <polygon points="60,165 52,185 68,185" fill="#ea580c"/>
        <polygon points="160,60 152,80 168,80" fill="#0284c7"/>
        <polygon points="260,165 252,185 268,185" fill="#0284c7"/>
        <text x="60" y="198" font-size="9" font-weight="bold" fill="#c2410c" text-anchor="middle">Cọc A (XP)</text>
        <text x="160" y="92" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">Cọc B</text>
        <text x="260" y="198" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">Cọc C</text>
        <g fill="#1e293b"><circle cx="45" cy="175" r="4"/><circle cx="35" cy="175" r="4"/><circle cx="25" cy="175" r="4"/></g>
        <path d="M 85 145 L 135 90" stroke="#15803d" stroke-width="2" marker-end="url(#arrow)"/>
      `;
    } else if (isRelay) {
      diagramInner = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV / Trọng tài</text>
        <line x1="60" y1="65" x2="60" y2="175" stroke="#dc2626" stroke-width="2"/>
        <line x1="255" y1="65" x2="255" y2="175" stroke="#2563eb" stroke-width="2" stroke-dasharray="3,3"/>
        <g fill="#1e293b"><circle cx="30" cy="85" r="4"/><circle cx="42" cy="85" r="4"/><circle cx="30" cy="115" r="4"/><circle cx="42" cy="115" r="4"/><circle cx="30" cy="145" r="4"/><circle cx="42" cy="145" r="4"/><circle cx="30" cy="175" r="4"/><circle cx="42" cy="175" r="4"/></g>
        <polygon points="255,80 250,90 260,90" fill="#dc2626"/>
        <polygon points="255,110 250,120 260,120" fill="#dc2626"/>
        <polygon points="255,140 250,150 260,150" fill="#dc2626"/>
        <polygon points="255,170 250,180 260,180" fill="#dc2626"/>
        <path d="M 65 85 L 245 85" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 115 L 245 115" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 145 L 245 145" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 175 L 245 175" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
      `;
    } else {
      diagramInner = `
        <polygon points="160,30 150,48 170,48" fill="#dc2626"/>
        <text x="160" y="60" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV</text>
        <g fill="#0284c7">
          <circle cx="60" cy="90" r="5"/><circle cx="100" cy="90" r="5"/><circle cx="140" cy="90" r="5"/><circle cx="180" cy="90" r="5"/><circle cx="220" cy="90" r="5"/><circle cx="260" cy="90" r="5"/>
          <circle cx="80" cy="120" r="5"/><circle cx="120" cy="120" r="5"/><circle cx="160" cy="120" r="5"/><circle cx="200" cy="120" r="5"/><circle cx="240" cy="120" r="5"/>
          <circle cx="60" cy="150" r="5"/><circle cx="100" cy="150" r="5"/><circle cx="140" cy="150" r="5"/><circle cx="180" cy="150" r="5"/><circle cx="220" cy="150" r="5"/><circle cx="260" cy="150" r="5"/>
          <circle cx="80" cy="175" r="5"/><circle cx="120" cy="175" r="5"/><circle cx="160" cy="175" r="5"/><circle cx="200" cy="175" r="5"/><circle cx="240" cy="175" r="5"/>
        </g>
      `;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="215" viewBox="0 0 320 215">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#15803d"/>
          </marker>
        </defs>
        <rect width="320" height="215" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="0" y="0" width="320" height="26" rx="9" fill="#f8fafc"/>
        <line x1="0" y1="26" x2="320" y2="26" stroke="#e2e8f0" stroke-width="1"/>
        <text x="12" y="17" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1e293b">${t}</text>
        <text x="308" y="17" font-family="sans-serif" font-size="9" font-weight="600" fill="#64748b" text-anchor="end">AI Đội Hình</text>
        ${diagramInner}
        <text x="160" y="204" font-family="sans-serif" font-size="9" font-weight="600" fill="#475569" text-anchor="middle">${d.substring(0, 48) || 'Sơ đồ tổ chức tập luyện thể dục'}</text>
      </svg>
    `.trim();
  };

  if (!aiClient) {
    const rawSvg = generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;
    return res.json({ success: true, svgDataUrl, svgRaw: rawSvg });
  }

  try {
    const prompt = `Bạn là chuyên gia giáo dục thể chất tiểu học (GDPT 2018). Hãy tạo MỘT SƠ ĐỒ ĐỘI HÌNH dạng SVG vector hoàn chỉnh (width="320" height="215" viewBox="0 0 320 215") cho hoạt động:
Tên hoạt động: "${safeTitle}"
Mô tả/Kỹ thuật: "${desc}"
Loại hình: "${formationType || 'Tự động xác định'}"

QUY TẮC BẮT BUỘC TRONG SƠ ĐỒ THỂ CHẤT:
1. Nếu là "chạy theo hình tam giác", BẮT BUỘC vẽ tam giác với 3 cọc mốc A, B, C, đường chạy A -> B -> C -> A và hàng chờ xuất phát, TUYỆT ĐỐI KHÔNG ĐƯỢC VẼ VÒNG TRÒN!
2. Nếu là "chuyền gậy tiếp sức" hoặc "tiếp sức", BẮT BUỘC vẽ các làn chạy song song, vạch xuất phát, cọc cờ mốc quay đầu và các mũi tên di chuyển.
3. Ký hiệu quy ước thể dục:
   - Giáo viên (GV): hình tam giác đỏ <polygon points="160,30 152,45 168,45" fill="#dc2626"/> kèm chữ " GV"
   - Cán sự / Tổ trưởng: hình tròn viền cam hoặc chữ "CS" / "TT"
   - Học sinh: các chấm tròn <circle r="4.5" fill="#0284c7" hoặc fill="#1e293b"/>
   - Hướng di chuyển: mũi tên nét đứt rõ ràng có marker-end.
4. Trả về DUY NHẤT một chuỗi JSON hợp lệ theo schema:
{
  "name": "Tên sơ đồ",
  "description": "Tóm tắt cách tổ chức",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" width=\\"320\\" height=\\"215\\" viewBox=\\"0 0 320 215\\">...</svg>"
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const svg = parsed.svg && parsed.svg.includes('<svg') ? parsed.svg : generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

    return res.json({
      success: true,
      svgDataUrl,
      svgRaw: svg,
      name: parsed.name || safeTitle,
      description: parsed.description || desc
    });
  } catch (err: any) {
    console.warn('AI formation generation notice, using algorithmic SVG:', err?.message);
    const rawSvg = generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;
    return res.json({ success: true, svgDataUrl, svgRaw: rawSvg });
  }
});

// Helper: Sinh nhân vật hoạt hình 2D/3D SGK GDTC nền trong suốt, hỗ trợ cả Cá nhân, Cặp đôi và Trò chơi nhiều người (3-5 em)
function generate3dCartoonSvg(
  movementName: string,
  grade: string | number,
  characterMode: 'single' | 'pair' | 'group' = 'single',
  gender: 'male' | 'female' = 'male'
): string {
  const nameLower = (movementName || '').toLowerCase();
  const isMultiplayerGame =
    characterMode === 'group' ||
    nameLower.includes('trò chơi') ||
    nameLower.includes('tiếp sức') ||
    nameLower.includes('mèo đuổi chuột') ||
    nameLower.includes('vòng tròn') ||
    nameLower.includes('kéo co') ||
    nameLower.includes('cướp cờ') ||
    nameLower.includes('chuyền bóng') ||
    nameLower.includes('đổi chỗ') ||
    nameLower.includes('nhóm') ||
    nameLower.includes('tổ');

  const isPairExercise = characterMode === 'pair' || nameLower.includes('cặp đôi') || nameLower.includes('đối diện');

  // Shared Defs for accurate authentic GDTC uniform:
  // White t-shirt with royal blue (#2563eb) collar and sleeve cuffs
  // Royal blue (#2563eb / #1d4ed8) sweatpants with white side stripe (#ffffff)
  // Brown/tan leather/canvas sneakers (#b45309) with white rubber soles (#ffffff)
  const commonDefs = `
    <defs>
      <radialGradient id="headGrad" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#ffedd5"/>
        <stop offset="55%" stop-color="#fed7aa"/>
        <stop offset="100%" stop-color="#fba265"/>
      </radialGradient>
      
      <radialGradient id="hairGradBoy" cx="30%" cy="25%" r="70%">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="60%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#090d16"/>
      </radialGradient>

      <radialGradient id="hairGradGirl" cx="30%" cy="25%" r="70%">
        <stop offset="0%" stop-color="#4a2810"/>
        <stop offset="60%" stop-color="#2d1506"/>
        <stop offset="100%" stop-color="#160800"/>
      </radialGradient>
      
      <linearGradient id="shirtGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="60%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#e2e8f0"/>
      </linearGradient>
      
      <linearGradient id="pantsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#3b82f6"/>
        <stop offset="50%" stop-color="#2563eb"/>
        <stop offset="100%" stop-color="#1d4ed8"/>
      </linearGradient>
      
      <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#fff1e6"/>
        <stop offset="60%" stop-color="#fed7aa"/>
        <stop offset="100%" stop-color="#fba265"/>
      </linearGradient>
      
      <linearGradient id="shoeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d97706"/>
        <stop offset="60%" stop-color="#b45309"/>
        <stop offset="100%" stop-color="#78350f"/>
      </linearGradient>
      
      <filter id="softShadow" x="-10%" y="-10%" width="125%" height="125%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.18"/>
      </filter>
    </defs>
  `;

  // 1. CHẾ ĐỘ TRÒ CHƠI NHIỀU NGƯỜI (3-4 HỌC SINH VUI VẺ CHƠI CÙNG NHAU)
  if (isMultiplayerGame) {
    const isRelay = nameLower.includes('tiếp sức') || nameLower.includes('chuyền');
    const isTugOfWar = nameLower.includes('kéo co');
    const isCircle = nameLower.includes('vòng tròn') || nameLower.includes('mèo đuổi chuột') || nameLower.includes('đổi chỗ');

    let gameActionElements = '';

    if (isTugOfWar) {
      gameActionElements = `
        <!-- Dây kéo co màu đỏ cam ở giữa -->
        <path d="M 60 210 Q 260 220 460 210" stroke="#ea580c" stroke-width="12" stroke-linecap="round" filter="url(#softShadow)"/>
        <!-- Dải lụa đỏ đánh dấu tâm giữa -->
        <polygon points="260,200 252,240 268,240" fill="#dc2626"/>
      `;
    } else if (isRelay) {
      gameActionElements = `
        <!-- Vạch xuất phát / Làn chạy thể dục màu trắng ngọc -->
        <line x1="80" y1="320" x2="440" y2="320" stroke="#e2e8f0" stroke-width="3" stroke-dasharray="8,6"/>
        <!-- Gậy tiếp sức rực rỡ màu vàng cam -->
        <rect x="235" y="170" width="28" height="8" rx="4" fill="#f59e0b" transform="rotate(-25 245 174)" filter="url(#softShadow)"/>
        <!-- Quả bóng thể dục đỏ trắng -->
        <circle cx="280" cy="180" r="16" fill="#dc2626"/>
        <circle cx="280" cy="180" r="13" fill="#ffffff"/>
        <path d="M 270 172 Q 280 180 290 172" stroke="#dc2626" stroke-width="3" fill="none"/>
      `;
    } else {
      // Vòng tròn vui nhộn / Mèo đuổi chuột
      gameActionElements = `
        <!-- Đường vòng tròn tập luyện mờ ảo -->
        <ellipse cx="260" cy="270" rx="190" ry="55" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-dasharray="6,5" opacity="0.6"/>
        <!-- Cờ mốc nhỏ ở góc -->
        <polygon points="460,240 440,250 460,260" fill="#ef4444"/>
        <line x1="460" y1="240" x2="460" y2="280" stroke="#64748b" stroke-width="2.5"/>
      `;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="520" height="360" viewBox="0 0 520 360" style="background: transparent;">
        ${commonDefs}
        
        <!-- Vết bóng chân tiếp đất -->
        <ellipse cx="140" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="260" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="380" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>

        <!-- Đạo cụ và sân chơi trò chơi -->
        ${gameActionElements}

        <!-- HỌC SINH 1: BÉ TRAI BÊN TRÁI (Đang chạy hăng say về phía bạn) -->
        <g filter="url(#softShadow)">
          <!-- Chân chạy -->
          <path d="M 125 240 L 105 295" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 105 295 L 98 300" stroke="#ffffff" stroke-width="3"/>
          <path d="M 90 295 Q 105 285 120 298 L 118 312 L 85 312 Z" fill="url(#shoeGrad)"/>
          <rect x="85" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 145 240 L 165 290" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 152 290 Q 168 280 182 292 L 180 306 L 148 306 Z" fill="url(#shoeGrad)"/>
          <rect x="148" y="303" width="34" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần thể thao có sọc trắng -->
          <path d="M 115 200 L 110 245 L 160 245 L 155 200 Z" fill="url(#pantsGrad)"/>
          <line x1="112" y1="205" x2="108" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="158" y1="205" x2="162" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 120 135 L 115 205 L 155 205 L 150 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 120 135 Q 135 145 150 135 L 147 150 Q 135 158 123 150 Z" fill="#2563eb"/>
          <line x1="135" y1="135" x2="135" y2="155" stroke="#2563eb" stroke-width="2"/>

          <!-- Cánh tay vươn tới hào hứng -->
          <path d="M 120 140 Q 155 160 185 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="187" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 120 140 L 132 152" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 148 140 Q 120 160 100 175" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="98" cy="177" r="7" fill="url(#skinGrad)"/>

          <!-- Đầu & Mặt bé trai -->
          <circle cx="135" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 108 92 Q 135 60 162 92 Q 150 78 135 78 Q 120 78 108 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="127" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="126" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="143" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="142" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="120" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="150" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 130 112 Q 135 120 140 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>

        <!-- HỌC SINH 2: BÉ GÁI Ở GIỮA (Tươi cười nhảy vui mừng, hai tay giơ cao đón bạn) -->
        <g filter="url(#softShadow)">
          <!-- Đôi chân đứng kiễng gót nhảy vui -->
          <path d="M 250 240 L 246 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 235 292 Q 248 282 260 295 L 258 308 L 230 308 Z" fill="url(#shoeGrad)"/>
          <rect x="230" y="305" width="30" height="4" fill="#ffffff" rx="2"/>

          <path d="M 270 240 L 274 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 262 292 Q 275 282 288 295 L 286 308 L 258 308 Z" fill="url(#shoeGrad)"/>
          <rect x="258" y="305" width="30" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần thể thao xanh sọc trắng -->
          <path d="M 240 200 L 236 245 L 284 245 L 280 200 Z" fill="url(#pantsGrad)"/>
          <line x1="238" y1="205" x2="234" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="282" y1="205" x2="286" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 244 135 L 240 205 L 280 205 L 276 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 244 135 Q 260 145 276 135 L 273 150 Q 260 158 247 150 Z" fill="#2563eb"/>

          <!-- Hai cánh tay giơ cao vỗ tay / đón bạn -->
          <path d="M 245 140 Q 225 110 220 90" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="218" cy="88" r="7" fill="url(#skinGrad)"/>
          <path d="M 245 140 L 238 120" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 275 140 Q 295 110 300 90" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="302" cy="88" r="7" fill="url(#skinGrad)"/>
          <path d="M 275 140 L 282 120" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <!-- Đầu & Tóc buộc 2 bên xinh xắn -->
          <circle cx="260" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 233 95 Q 260 62 287 95 Q 275 80 260 82 Q 245 80 233 95 Z" fill="url(#hairGradGirl)"/>
          <!-- Hai bím tóc nhỏ xinh 2 bên -->
          <ellipse cx="228" cy="98" rx="8" ry="14" fill="url(#hairGradGirl)" transform="rotate(-20 228 98)"/>
          <circle cx="230" cy="90" r="4" fill="#ec4899"/>
          <ellipse cx="292" cy="98" rx="8" ry="14" fill="url(#hairGradGirl)" transform="rotate(20 292 98)"/>
          <circle cx="290" cy="90" r="4" fill="#ec4899"/>

          <!-- Mắt to tròn long lanh & Nụ cười tươi -->
          <circle cx="252" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="251" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="268" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="267" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="245" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <ellipse cx="275" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <path d="M 254 112 Q 260 122 266 112" stroke="#be123c" stroke-width="2.5" fill="#fda4af" stroke-linecap="round"/>
        </g>

        <!-- HỌC SINH 3: BÉ TRAI BÊN PHẢI (Cười tươi chạy tiến tới hoặc phối hợp nhịp nhàng) -->
        <g filter="url(#softShadow)">
          <!-- Chân sải bước -->
          <path d="M 370 240 L 350 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 338 292 Q 352 282 365 295 L 363 308 L 332 308 Z" fill="url(#shoeGrad)"/>
          <rect x="332" y="305" width="33" height="4" fill="#ffffff" rx="2"/>

          <path d="M 390 240 L 410 290" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 398 290 Q 412 280 426 292 L 424 306 L 392 306 Z" fill="url(#shoeGrad)"/>
          <rect x="392" y="303" width="34" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần xanh sọc trắng -->
          <path d="M 360 200 L 355 245 L 405 245 L 400 200 Z" fill="url(#pantsGrad)"/>
          <line x1="357" y1="205" x2="353" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="403" y1="205" x2="407" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 365 135 L 360 205 L 400 205 L 395 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 365 135 Q 380 145 395 135 L 392 150 Q 380 158 368 150 Z" fill="#2563eb"/>

          <!-- Cánh tay dang rộng vui tươi -->
          <path d="M 365 140 Q 335 155 315 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="313" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 365 140 L 350 150" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 395 140 Q 425 155 440 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="442" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 395 140 L 410 150" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <!-- Đầu & Khuôn mặt bé trai -->
          <circle cx="380" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 353 92 Q 380 60 407 92 Q 395 78 380 78 Q 365 78 353 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="372" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="371" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="388" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="387" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="365" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="395" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 375 112 Q 380 120 385 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
      </svg>
    `.trim();
  }

  // 2. CHẾ ĐỘ TẬP LUYỆN CẶP ĐÔI (2 HỌC SINH ĐỐI DIỆN HƯỚNG DẪN NHAU)
  if (isPairExercise) {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="450" height="360" viewBox="0 0 450 360" style="background: transparent;">
        ${commonDefs}
        
        <ellipse cx="140" cy="315" rx="40" ry="9" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="310" cy="315" rx="40" ry="9" fill="#94a3b8" opacity="0.3"/>

        <!-- Học sinh A (Nam) bên trái -->
        <g filter="url(#softShadow)">
          <path d="M 125 240 L 120 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 105 295 Q 120 285 135 298 L 133 312 L 100 312 Z" fill="url(#shoeGrad)"/>
          <rect x="100" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 155 240 L 160 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 148 295 Q 165 285 178 298 L 176 312 L 142 312 Z" fill="url(#shoeGrad)"/>
          <rect x="142" y="309" width="36" height="4" fill="#ffffff" rx="2"/>

          <path d="M 115 195 L 110 245 L 170 245 L 165 195 Z" fill="url(#pantsGrad)"/>
          <line x1="112" y1="200" x2="108" y2="242" stroke="#ffffff" stroke-width="3"/>
          <line x1="168" y1="200" x2="172" y2="242" stroke="#ffffff" stroke-width="3"/>

          <path d="M 120 135 L 115 200 L 165 200 L 160 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 120 135 Q 140 148 160 135 L 157 150 Q 140 160 123 150 Z" fill="#2563eb"/>

          <!-- Tay phải đưa ra cùng tập -->
          <path d="M 160 140 Q 195 155 220 155" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>
          <circle cx="222" cy="155" r="7" fill="url(#skinGrad)"/>
          <path d="M 120 140 Q 100 160 110 185" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>

          <circle cx="140" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 113 92 Q 140 60 167 92 Q 155 78 140 78 Q 125 78 113 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="132" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="148" cy="100" r="3.5" fill="#0f172a"/>
          <ellipse cx="125" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="155" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 135 112 Q 140 120 145 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>

        <!-- Học sinh B (Nữ) bên phải đối diện -->
        <g filter="url(#softShadow)">
          <path d="M 295 240 L 290 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 275 295 Q 290 285 305 298 L 303 312 L 270 312 Z" fill="url(#shoeGrad)"/>
          <rect x="270" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 325 240 L 330 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 318 295 Q 335 285 348 298 L 346 312 L 312 312 Z" fill="url(#shoeGrad)"/>
          <rect x="312" y="309" width="36" height="4" fill="#ffffff" rx="2"/>

          <path d="M 285 195 L 280 245 L 340 245 L 335 195 Z" fill="url(#pantsGrad)"/>
          <line x1="282" y1="200" x2="278" y2="242" stroke="#ffffff" stroke-width="3"/>
          <line x1="338" y1="200" x2="342" y2="242" stroke="#ffffff" stroke-width="3"/>

          <path d="M 290 135 L 285 200 L 335 200 L 330 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 290 135 Q 310 148 330 135 L 327 150 Q 310 160 293 150 Z" fill="#2563eb"/>

          <!-- Tay trái đưa ra đối diện tương tác -->
          <path d="M 290 140 Q 255 155 230 155" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>
          <circle cx="228" cy="155" r="7" fill="url(#skinGrad)"/>
          <path d="M 330 140 Q 350 160 340 185" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>

          <circle cx="310" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 283 95 Q 310 62 337 95 Q 325 80 310 82 Q 295 80 283 95 Z" fill="url(#hairGradGirl)"/>
          <ellipse cx="278" cy="98" rx="7" ry="12" fill="url(#hairGradGirl)" transform="rotate(-15 278 98)"/>
          <circle cx="280" cy="92" r="3.5" fill="#ec4899"/>
          <ellipse cx="342" cy="98" rx="7" ry="12" fill="url(#hairGradGirl)" transform="rotate(15 342 98)"/>
          <circle cx="340" cy="92" r="3.5" fill="#ec4899"/>

          <circle cx="302" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="318" cy="100" r="3.5" fill="#0f172a"/>
          <ellipse cx="295" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <ellipse cx="325" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <path d="M 305 112 Q 310 120 315 112" stroke="#be123c" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
      </svg>
    `.trim();
  }

  // 3. CHẾ ĐỘ CÁ NHÂN (1 HỌC SINH):
  // ĐẶC BIỆT NẾU LÀ ĐỘNG TÁC THĂNG BẰNG / LUYỆN TẬP CÁ NHÂN:
  // TÁI TẠO CHÍNH XÁC 100% PHONG CÁCH HÌNH MẪU CỦA NGƯỜI DÙNG:
  // Cậu bé đứng thăng bằng trên 1 chân, chân kia nâng ngang thẳng ra bên, 2 tay dang ngang thăng bằng,
  // áo polo trắng viền xanh, quần xanh sọc trắng, giày nâu đế cao su trắng, nền trong suốt 100% KHÔNG CHỮ!
  const isBalancePose =
    nameLower.includes('thăng bằng') ||
    nameLower.includes('nâng chân') ||
    nameLower.includes('cá nhân') ||
    nameLower.includes('đá chân') ||
    nameLower.includes('chân');

  const isStretchingPose = nameLower.includes('vươn') || nameLower.includes('thở') || nameLower.includes('bài thể dục');
  const isArmsPose = nameLower.includes('tay') || nameLower.includes('dang ngang');
  const isWalkingPose = nameLower.includes('đi đều') || nameLower.includes('chạy');

  let bodyPose = '';

  if (isBalancePose) {
    // ĐÚNG PHONG CÁCH ẢNH MẪU NGƯỜI DÙNG TẢI LÊN
    bodyPose = `
      <!-- Hai cánh tay dang ngang hoàn hảo thăng bằng cơ thể -->
      <path d="M 180 185 L 75 185" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 180 185 L 140 185" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="68" cy="185" r="11" fill="url(#skinGrad)"/>

      <path d="M 230 185 L 335 185" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 230 185 L 270 185" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="342" cy="185" r="11" fill="url(#skinGrad)"/>

      <!-- Thân người & Áo polo thể thao trắng viền cổ xanh -->
      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>
      <line x1="205" y1="175" x2="205" y2="200" stroke="#2563eb" stroke-width="3"/>

      <!-- Quần dài thể thao PE xanh dương với sọc trắng bên hông -->
      <path d="M 163 260 L 155 315 L 205 315 L 210 280 L 215 315 L 247 295 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="160" y1="265" x2="152" y2="310" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <!-- Chân trụ (Chân phải) đứng thẳng vững vàng trên mặt đất -->
      <path d="M 195 310 L 195 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 175 372 Q 195 360 215 374 L 212 392 L 170 392 Z" fill="url(#shoeGrad)" filter="url(#softShadow)"/>
      <rect x="168" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <!-- Chân lăng (Chân trái) nâng ngang sang bên chuẩn xác theo mẫu -->
      <path d="M 225 290 L 305 265" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <line x1="228" y1="278" x2="305" y2="256" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      <!-- Giày chân lăng màu nâu đế trắng -->
      <g transform="rotate(-15 310 270)">
        <path d="M 305 260 Q 325 248 335 272 L 325 285 L 295 272 Z" fill="url(#shoeGrad)" filter="url(#softShadow)"/>
        <rect x="300" y="270" width="38" height="6" rx="3" fill="#ffffff"/>
      </g>
    `;
  } else if (isStretchingPose) {
    // Vươn thở: Hai tay vươn chữ V
    bodyPose = `
      <path d="M 175 180 Q 130 115 110 75" stroke="url(#skinGrad)" stroke-width="22" stroke-linecap="round"/>
      <path d="M 175 180 L 150 145" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <circle cx="106" cy="70" r="13" fill="url(#skinGrad)"/>

      <path d="M 235 180 Q 280 115 300 75" stroke="url(#skinGrad)" stroke-width="22" stroke-linecap="round"/>
      <path d="M 235 180 L 260 145" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <circle cx="304" cy="70" r="13" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 150 320 L 200 320 L 205 285 L 210 320 L 260 320 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="162" y1="265" x2="148" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="248" y1="265" x2="262" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <!-- Hai chân dang rộng bằng vai -->
      <path d="M 175 320 L 165 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 145 372 Q 165 360 185 374 L 182 392 L 140 392 Z" fill="url(#shoeGrad)"/>
      <rect x="138" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <path d="M 235 320 L 245 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 225 372 Q 245 360 265 374 L 262 392 L 220 392 Z" fill="url(#shoeGrad)"/>
      <rect x="218" y="388" width="48" height="6" rx="3" fill="#ffffff"/>
    `;
  } else if (isWalkingPose) {
    // Đi đều / Chạy tiếp sức
    bodyPose = `
      <path d="M 235 180 Q 260 200 270 170 L 250 145" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="250" cy="145" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 180 Q 150 205 125 225" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <circle cx="125" cy="225" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 145 315 L 190 315 L 205 285 L 220 315 L 260 310 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      
      <path d="M 230 310 L 255 350 L 260 380" stroke="#2563eb" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 245 375 Q 265 360 285 380 L 280 392 L 235 392 Z" fill="url(#shoeGrad)"/>
      <rect x="235" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <path d="M 165 315 L 155 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 140 370 Q 155 355 175 375 L 171 390 L 130 390 Z" fill="url(#shoeGrad)"/>
      <rect x="130" y="386" width="44" height="6" rx="3" fill="#ffffff"/>
    `;
  } else {
    // Động tác tay / đứng nghiêm chuẩn
    bodyPose = `
      <path d="M 175 180 L 80 180" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 175 180 L 140 180" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="72" cy="180" r="12" fill="url(#skinGrad)"/>

      <path d="M 235 180 L 330 180" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 235 180 L 270 180" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="338" cy="180" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 155 320 L 200 320 L 205 285 L 210 320 L 255 320 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="160" y1="265" x2="152" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="250" y1="265" x2="258" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <path d="M 180 320 L 180 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 165 372 Q 180 362 198 374 L 195 390 L 158 390 Z" fill="url(#shoeGrad)"/>
      <rect x="156" y="386" width="40" height="6" rx="3" fill="#ffffff"/>

      <path d="M 230 320 L 230 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 215 372 Q 230 362 248 374 L 245 390 L 208 390 Z" fill="url(#shoeGrad)"/>
      <rect x="206" y="386" width="40" height="6" rx="3" fill="#ffffff"/>
    `;
  }

  // Khung SVG 1 học sinh chuẩn mẫu: NỀN TRONG SUỐT 100%, TUYỆT ĐỐI KHÔNG CÓ TEXT/CHỮ
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="410" height="420" viewBox="0 0 410 420" style="background: transparent;">
      ${commonDefs}
      
      <!-- Cổ học sinh -->
      <path d="M 193 150 L 193 180 Q 205 185 217 180 L 217 150 Z" fill="url(#skinGrad)"/>
      
      <!-- Tư thế thân thể & tay chân theo động tác -->
      ${bodyPose}
      
      <!-- Đầu và khuôn mặt anime chuẩn mẫu SGK Kết Nối Tri Thức -->
      <g filter="url(#softShadow)">
        <circle cx="205" cy="105" r="46" fill="url(#headGrad)"/>
        
        <!-- Tai -->
        <circle cx="158" cy="108" r="11" fill="url(#headGrad)"/>
        <circle cx="252" cy="108" r="11" fill="url(#headGrad)"/>
        
        <!-- Mái tóc đen cắt tỉa gọn gàng chuẩn học sinh tiểu học -->
        <path d="M 155 98 Q 170 48 205 48 Q 240 48 255 98 Q 235 76 205 78 Q 175 76 155 98 Z" fill="url(#hairGradBoy)"/>
        
        <!-- Đôi mắt to tròn anime với tròng đen và điểm sáng long lanh -->
        <ellipse cx="188" cy="105" rx="8" ry="11" fill="#ffffff"/>
        <circle cx="189" cy="105" r="5.5" fill="#0f172a"/>
        <circle cx="187" cy="101" r="2.2" fill="#ffffff"/>
        <circle cx="191" cy="107" r="1" fill="#ffffff"/>

        <ellipse cx="222" cy="105" rx="8" ry="11" fill="#ffffff"/>
        <circle cx="221" cy="105" r="5.5" fill="#0f172a"/>
        <circle cx="219" cy="101" r="2.2" fill="#ffffff"/>
        <circle cx="223" cy="107" r="1" fill="#ffffff"/>
        
        <!-- Lông mày thanh tú -->
        <path d="M 180 90 Q 190 86 198 90" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M 212 90 Q 220 86 230 90" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        
        <!-- Mũi nhỏ -->
        <path d="M 202 112 Q 205 115 208 112" stroke="#ea580c" stroke-width="2" stroke-linecap="round" fill="none"/>
        
        <!-- Nụ cười tươi thân thiện -->
        <path d="M 194 124 Q 205 136 216 124" stroke="#991b1b" stroke-width="2.5" stroke-linecap="round" fill="#be123c"/>
        <path d="M 199 126 Q 205 129 211 126" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
        
        <!-- Má hồng rạng rỡ -->
        <ellipse cx="174" cy="116" rx="7" ry="4.5" fill="#f43f5e" opacity="0.4"/>
        <ellipse cx="236" cy="116" rx="7" ry="4.5" fill="#f43f5e" opacity="0.4"/>
      </g>
    </svg>
  `.trim();
}

// API: Tạo ảnh nhân vật mới từ ảnh cũ hoặc tên động tác, đa phong cách, nền trong suốt, KHÔNG CHỮ
app.post('/api/ai/generate-3d-cartoon', async (req: Request, res: Response) => {
  const {
    movementName,
    grade = 1,
    description = '',
    sourceImageBase64 = '',
    style = 'sgk_vector',
    gender = 'male',
    characterMode = 'single'
  } = req.body;
  const safeName = movementName || 'Động tác thể dục';

  const nameLower = safeName.toLowerCase();
  const isMultiplayerGame =
    characterMode === 'group' ||
    nameLower.includes('trò chơi') ||
    nameLower.includes('tiếp sức') ||
    nameLower.includes('mèo đuổi chuột') ||
    nameLower.includes('vòng tròn') ||
    nameLower.includes('kéo co') ||
    nameLower.includes('cướp cờ') ||
    nameLower.includes('chuyền bóng') ||
    nameLower.includes('đổi chỗ') ||
    nameLower.includes('nhóm') ||
    (description && (description.toLowerCase().includes('trò chơi') || description.toLowerCase().includes('nhiều người')));

  const effectiveMode = characterMode === 'group' || isMultiplayerGame ? 'group' : characterMode === 'pair' ? 'pair' : 'single';

  // Định nghĩa mô tả phong cách hình ảnh chân thực chuẩn SGK GDTC Việt Nam
  let stylePrompt = '';
  if (style === 'sgk_vector' || style === 'sgk_2d') {
    const studentDesc = effectiveMode === 'group'
      ? 'A joyful group of 3 to 4 energetic Vietnamese primary school children (boys and girls) playing an active physical education game together, running, holding hands, or passing a relay baton/ball'
      : effectiveMode === 'pair'
      ? 'A cooperative pair of two cute Vietnamese primary school children (a boy and a girl) practicing together with friendly smiles'
      : gender === 'female'
      ? 'Charming Vietnamese primary school girl student with a neat ponytail, cute anime-style face, dark sparkling eyes, warm cheerful smile, gentle rosy cheeks'
      : 'Charming energetic Vietnamese primary school boy student with neat short black hair, cute anime-style face, dark sparkling eyes, warm encouraging smile, gentle rosy cheeks';

    stylePrompt = `Authentic Vietnamese Physical Education textbook illustration style (Bộ sách Kết Nối Tri Thức Với Cuộc Sống / Chân Trời Sáng Tạo / Cánh Diều):
- Characters: ${studentDesc}.
- Attire: Standard Vietnamese primary school physical education PE uniform consisting of a clean white short-sleeve athletic t-shirt with royal-blue collar and sleeve-cuff trim, matching royal-blue athletic sweatpants with a single crisp white vertical stripe running down the outer side of each leg, brown/tan athletic sneakers with white rubber soles.
- Art Style: High-quality 2D digital vector cartoon illustration with smooth crisp dark brown/black outlines, flat colors with clean soft cel-shading on folds and contours.
- Composition: Full-body characters showing complete arms, torso, legs, and shoes demonstrating the physical exercise posture or game interaction.
- Background: 100% PURE SOLID TRANSPARENT BACKGROUND (ISOLATED PNG CUTOUT). No faux checkerboard grid, no drop shadow boxes.
- ABSOLUTELY STRICT RESTRICTIONS: ZERO TEXT, NO VIETNAMESE WORDS, NO "Luyện tập cá nhân", NO "Kết nối tri thức", NO PUBLISHER LOGOS, NO WATERMARKS, NO PAGE NUMBERS, NO DECORATIVE FRAMES. PURE ATHLETIC STUDENT CHARACTER ONLY.`;
  } else if (style === '3d_pixar') {
    stylePrompt = 'Full-body 3D Pixar Disney animated movie style cute energetic Vietnamese primary school student(s), vibrant colors, volumetric lighting, wearing PE uniform, pure transparent background, no text';
  } else if (style === 'sketch_bw') {
    stylePrompt = 'Black and white hand-drawn pencil line art sketch of athletic student(s) demonstrating exercise posture, clean anatomical lines, pure transparent background, no text';
  } else if (style === 'stickman') {
    stylePrompt = 'Clean bold minimalist pedagogical athletic stick figure diagram showing joint angles and limb positions, transparent background, no text';
  } else {
    stylePrompt = 'Modern clean flat vector line-art illustration suitable for Vietnamese physical education textbook (SGK GDTC), pure transparent background, no text';
  }

  // 1. Nếu có Gemini AI Client, thử tạo bằng mô hình sinh ảnh chuẩn gemini-3.1-flash-lite-image
  if (aiClient) {
    try {
      const parts: any[] = [];

      // Nếu có ảnh gốc truyền vào, đính kèm ảnh tham chiếu để AI giữ nguyên tư thế và góc độ thân người
      if (sourceImageBase64 && sourceImageBase64.length > 100) {
        let cleanBase64 = sourceImageBase64;
        let mimeType = 'image/png';
        if (sourceImageBase64.includes(';base64,')) {
          const splitParts = sourceImageBase64.split(';base64,');
          mimeType = splitParts[0].replace('data:', '') || 'image/png';
          cleanBase64 = splitParts[1];
        }
        parts.push({
          inlineData: {
            mimeType: mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'image/jpeg' : 'image/png',
            data: cleanBase64,
          }
        });
      }

      const promptText = `Reference activity: "${safeName}" for Grade ${grade} primary school PE.
${sourceImageBase64 && effectiveMode === 'single' ? 'CRITICAL: Carefully analyze the human body posture, arm angles, torso, and foot positioning in the attached reference image. Replicate the EXACT SAME physical exercise movement posture.' : ''}
${stylePrompt}
Dressed in neat school sports PE athletic uniform and running sneakers.
SOLID PURE TRANSPARENT BACKGROUND. ISOLATED CUTOUT CHARACTERS.
CRITICAL MANDATORY REQUIREMENT: ABSOLUTELY NO TEXT, NO LETTERS, NO NUMBERS, NO WORDS, NO LABELS, NO WATERMARKS, NO BORDER, NO BACKGROUND OBJECTS, NO DECORATIVE FRAMES. PURE ATHLETIC CHARACTERS ONLY.`;

      parts.push({ text: promptText });

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts
        },
        config: {
          imageConfig: {
            aspectRatio: effectiveMode === 'group' ? '4:3' : '1:1'
          }
        }
      });

      const candidate = response?.candidates?.[0];
      if (candidate?.content?.parts) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const mime = part.inlineData.mimeType || 'image/png';
            const imageUrl = `data:${mime};base64,${part.inlineData.data}`;
            return res.json({
              success: true,
              source: 'gemini-3.1-flash-lite-image',
              imageUrl,
              movementName: safeName,
              style,
              characterMode: effectiveMode
            });
          }
        }
      }
    } catch (apiErr: any) {
      console.warn('Gemini image generation notice, falling back to volumetric 3D SVG:', apiErr?.message);
    }
  }

  // 2. Fallback sang Hoạ sĩ Vector SVG thể tích cao, trong suốt và sạch 100% không chứa chữ
  const rawSvg = generate3dCartoonSvg(safeName, grade, effectiveMode, gender);
  const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;

  return res.json({
    success: true,
    source: 'vector-3d-transparent',
    imageUrl: svgDataUrl,
    svgRaw: rawSvg,
    movementName: safeName,
    style,
    characterMode: effectiveMode
  });
});


// API: Sản xuất Hình ảnh Học Liệu AI cho 5 bộ môn (Âm nhạc, Mỹ thuật, Lịch sử & Địa lí, TN&XH, Đạo đức)
app.post('/api/ai/generate-media-image', async (req: Request, res: Response) => {
  const {
    prompt = '',
    subject = 'dao_duc',
    grade = 4,
    style = 'sgk_2d',
    aspectRatio = '4:3',
    referenceImageBase64 = '',
  } = req.body || {};

  const safePrompt = String(prompt).trim();
  if (!safePrompt) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập mô tả hình ảnh học liệu cần tạo.' });
  }

  const subjectMeta = SERVER_SUBJECT_META[subject] || SERVER_SUBJECT_META.dao_duc;
  const allowedRatios = ['1:1', '4:3', '16:9', '3:4', '9:16'];
  const safeRatio = allowedRatios.includes(aspectRatio) ? aspectRatio : '4:3';

  const styleDirective =
    style === 'watercolor'
      ? 'Soft Vietnamese children storybook watercolor illustration, warm harmonious colors, clean composition'
      : style === '3d_friendly'
      ? 'Friendly 3D Pixar-style educational illustration for Vietnamese primary school students, bright daylight, soft lighting'
      : style === 'line_art'
      ? 'Clean black-and-white educational line art worksheet drawing for coloring and classroom handouts, crisp outlines, pure white background'
      : 'Authentic Vietnamese GDPT 2018 primary textbook illustration (Kết nối tri thức với cuộc sống), crisp clean vector outlines, cheerful educational scene, Vietnamese primary school students and teachers';

  const fullPrompt = `Subject: ${subjectMeta.name} (Grade ${grade} primary school in Vietnam).
Educational illustration scene: ${safePrompt}
Art style: ${styleDirective}.
Strict quality rule: Bright, age-appropriate, culturally authentic Vietnamese classroom or daily-life context, ZERO watermarks, ZERO publisher logos, ZERO garbled text.`;

  if (!aiClient) {
    return res.status(402).json({
      success: false,
      needsPaidKey: true,
      error: 'Chưa kết nối khóa Gemini API trả phí trên máy chủ. Bạn có thể cấu hình khóa API trả phí để bật tạo ảnh AI độ nét cao.',
    });
  }

  try {
    const interactionsApi = (aiClient as unknown as {
      interactions?: {
        create: (payload: Record<string, unknown>) => Promise<{
          output_image?: { data?: string; mime_type?: string };
          steps?: Array<{ type?: string; content?: Array<{ type?: string; data?: string; mime_type?: string }> }>;
        }>;
      };
    }).interactions;

    let imageUrl = '';
    if (interactionsApi?.create) {
      let inputPayload: unknown = fullPrompt;
      if (referenceImageBase64 && typeof referenceImageBase64 === 'string' && referenceImageBase64.length > 100) {
        let mimeType = 'image/png';
        let cleanData = referenceImageBase64;
        if (referenceImageBase64.includes(';base64,')) {
          const split = referenceImageBase64.split(';base64,');
          mimeType = split[0].replace('data:', '') || 'image/png';
          cleanData = split[1];
        }
        inputPayload = [
          { type: 'image', data: cleanData, mime_type: mimeType },
          { type: 'text', text: fullPrompt },
        ];
      }

      const interaction = await interactionsApi.create({
        model: 'gemini-3.1-flash-lite-image',
        input: inputPayload,
        response_format: {
          type: 'image',
          aspect_ratio: safeRatio,
        },
        store: false,
      });

      if (interaction?.output_image?.data) {
        const mime = interaction.output_image.mime_type || 'image/png';
        imageUrl = `data:${mime};base64,${interaction.output_image.data}`;
      } else if (Array.isArray(interaction?.steps)) {
        for (const step of interaction.steps) {
          if (step.type === 'model_output' && Array.isArray(step.content)) {
            const imgBlock = step.content.find((b) => b.type === 'image' && b.data);
            if (imgBlock?.data) {
              imageUrl = `data:${imgBlock.mime_type || 'image/png'};base64,${imgBlock.data}`;
              break;
            }
          }
        }
      }
    }

    if (!imageUrl) {
      const response = await aiClient.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: { parts: [{ text: fullPrompt }] },
        config: { imageConfig: { aspectRatio: safeRatio } },
      });
      const parts = response?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error('Mô hình không trả về dữ liệu hình ảnh.');
    }

    return res.json({
      success: true,
      source: 'gemini-3.1-flash-lite-image',
      imageUrl,
      subject,
      grade,
      prompt: safePrompt,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isBillingOrKey = /402|403|401|billing|quota|paid|API key|PERMISSION_DENIED/i.test(msg);
    return res.status(isBillingOrKey ? 402 : 500).json({
      success: false,
      needsPaidKey: isBillingOrKey,
      error: isBillingOrKey
        ? 'Tính năng tạo ảnh học liệu AI cần khóa Gemini API trả phí đang hoạt động. Bạn có thể kích hoạt thanh toán API Key sau khi hoàn tất kiểm tra giao diện.'
        : `Không thể tạo ảnh lúc này: ${msg.slice(0, 180)}`,
    });
  }
});

// API: Sản xuất Video Minh Họa Học Liệu AI (gemini-omni-1.2-flash trên v1beta)
app.post('/api/ai/generate-media-video', async (req: Request, res: Response) => {
  const {
    prompt = '',
    subject = 'dao_duc',
    grade = 4,
    aspectRatio = '16:9',
    duration = '6s',
    resolution = '720p',
    referenceImageBase64 = '',
  } = req.body || {};

  const safePrompt = String(prompt).trim();
  if (!safePrompt) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập kịch bản video minh họa bài học.' });
  }

  if (!mediaBetaAi) {
    return res.status(402).json({
      success: false,
      needsPaidKey: true,
      error: 'Chưa kết nối khóa Gemini API trả phí trên máy chủ để tạo video học liệu AI.',
    });
  }

  const subjectMeta = SERVER_SUBJECT_META[subject] || SERVER_SUBJECT_META.dao_duc;
  const safeRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
  const safeDuration = /^(3|4|5|6|7|8|9|10|12|15)s$/.test(String(duration)) ? String(duration) : '6s';
  const safeRes = ['360p', '720p', '1080p'].includes(resolution) ? resolution : '720p';

  const videoPrompt = `Educational classroom demonstration video for Vietnamese primary school (${subjectMeta.name}, Grade ${grade}): ${safePrompt}. Bright, cheerful, child-friendly 2D/3D educational animation, clear visual storytelling, no garbled text or watermarks.`;

  try {
    const betaInteractions = (mediaBetaAi as unknown as {
      interactions?: {
        create: (
          payload: Record<string, unknown>,
          opts?: Record<string, unknown>
        ) => Promise<{
          status?: string;
          output_video?: { data?: string; uri?: string; mime_type?: string };
        }>;
      };
    }).interactions;

    if (!betaInteractions?.create) {
      return res.status(402).json({
        success: false,
        needsPaidKey: true,
        error: 'Môi trường chưa sẵn sàng tạo video trực tiếp (cần khóa API trả phí Gemini Omni Video).',
      });
    }

    let inputPayload: unknown = videoPrompt;
    if (referenceImageBase64 && typeof referenceImageBase64 === 'string' && referenceImageBase64.length > 100) {
      let mimeType = 'image/png';
      let cleanData = referenceImageBase64;
      if (referenceImageBase64.includes(';base64,')) {
        const split = referenceImageBase64.split(';base64,');
        mimeType = split[0].replace('data:', '') || 'image/png';
        cleanData = split[1];
      }
      inputPayload = [
        { type: 'image', mime_type: mimeType, data: cleanData },
        { type: 'text', text: videoPrompt },
      ];
    }

    const interaction = await betaInteractions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: inputPayload,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: safeRatio,
          duration: safeDuration,
          resolution: safeRes,
        },
      },
      { timeout: 300_000 }
    );

    const videoPart = interaction?.output_video;
    let videoBuffer: Buffer | null = null;
    if (videoPart?.data) {
      videoBuffer = Buffer.from(videoPart.data, 'base64');
    } else if (videoPart?.uri) {
      const parsedUri = new URL(videoPart.uri);
      if (
        parsedUri.protocol === 'https:' &&
        parsedUri.hostname === 'generativelanguage.googleapis.com'
      ) {
        const upstream = await fetch(parsedUri, {
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
        });
        if (upstream.ok) {
          videoBuffer = Buffer.from(await upstream.arrayBuffer());
        }
      }
    }

    if (!videoBuffer) {
      throw new Error(`Không nhận được dữ liệu video (trạng thái: ${interaction?.status ?? 'unknown'})`);
    }

    res.setHeader('Content-Type', videoPart?.mime_type || 'video/mp4');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(videoBuffer);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isBillingOrKey = /402|403|401|404|billing|quota|paid|API key|PERMISSION_DENIED/i.test(msg);
    return res.status(isBillingOrKey ? 402 : 500).json({
      success: false,
      needsPaidKey: isBillingOrKey,
      error: isBillingOrKey
        ? 'Tính năng tạo Video học liệu AI (Gemini Omni) yêu cầu khóa API trả phí. Giao diện sản xuất video đã sẵn sàng và sẽ chạy ngay khi bạn kích hoạt thanh toán API Key.'
        : `Không thể tạo video lúc này: ${msg.slice(0, 180)}`,
    });
  }
});

// API: AI Thiết kế trọn bộ 10 Slide Trình Chiếu Tương Tác cho lớp học Tiểu học
app.post('/api/ai/generate-slides', async (req: Request, res: Response) => {
  const { subject = 'dao_duc', grade = 4, week = 16, topic = '', title = '', lessonRows = [] } = req.body || {};
  const meta = getSubjectMeta(subject);
  const resolvedTitle = String(title || `Bài học ${meta.name} Tuần ${week}`).trim();
  const resolvedTopic = String(topic || meta.defaultTopic).trim();

  if (!aiClient) {
    return res.json({ success: false, source: 'fallback_client' });
  }

  try {
    const lessonSummary = Array.isArray(lessonRows)
      ? lessonRows
          .slice(0, 6)
          .map((r: any, i: number) => `HĐ ${i + 1}: ${String(r?.content || '').slice(0, 140)} | GV: ${String(r?.gv || '').slice(0, 140)}`)
          .join('\n')
      : '';

    const prompt = `Bạn là chuyên gia thiết kế bài giảng trình chiếu tương tác cho học sinh Tiểu học Việt Nam (Chương trình GDPT 2018).
Hãy thiết kế đúng 10 slide trình chiếu sinh động, ngắn gọn, trực quan cho tiết học sau:
- Môn học: ${meta.name}
- Lớp: Lớp ${grade}
- Tuần: Tuần ${week}
- Chủ đề: ${resolvedTopic}
- Tên bài học: ${resolvedTitle}
- Tóm tắt giáo án hiện có:
${lessonSummary || 'Gồm Khởi động, Khám phá, Thực hành, Luyện tập, Vận dụng.'}

Trả về DUY NHẤT một đối tượng JSON hợp lệ có dạng:
{
  "slides": [
    {
      "id": "s1",
      "order": 1,
      "kind": "cover",
      "phaseLabel": "Trang 1 · Bìa bài học",
      "title": "${resolvedTitle}",
      "subtitle": "${resolvedTopic} · Lớp ${grade}",
      "bullets": ["Mục tiêu 1 ngắn gọn cho HS", "Mục tiêu 2", "Mục tiêu 3"],
      "robotSpeech": "Lời chào vui tươi của Rô-bốt MiMi giới thiệu bài học cho học sinh lớp ${grade} (2-3 câu).",
      "teacherTip": "Gợi ý tổ chức lớp học cho giáo viên."
    }
  ]
}

Yêu cầu ĐÚNG 10 trang theo thứ tự kind sau:
1. "cover" (Bìa bài học & Mục tiêu)
2. "warmup_game" (Trò chơi khởi động Đúng/Sai — thêm trường "warmupItems": [{ "statement": "...", "isRight": true/false, "feedback": "..." }] gồm 3 nhận định gần gũi với bài học)
3. "discover" (Khám phá kiến thức 1 — 3-4 gạch đầu dòng ngắn gọn, dễ nhìn trên máy chiếu)
4. "discover" (Khám phá kiến thức 2 — phân tích tình huống / câu hỏi thảo luận nhóm)
5. "video" (Góc Video YouTube học liệu — thêm trường "youtubeQuery": "từ khóa tìm video YouTube tiếng Việt chuẩn cho bài học này")
6. "practice" (Thực hành nhóm — thêm trường "timerSeconds": 180)
7. "quiz" (Trò chơi trắc nghiệm tương tác — thêm trường "quiz": [{ "id": "q1", "question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0, "explanation": "..." }, ...] gồm 3 câu hỏi hấp dẫn)
8. "mystery_box" (Trò chơi Hộp Quà Bí Mật — thêm trường "mysteryBoxes": [{ "id": "b1", "label": "Hộp 1", "points": 10, "challenge": "...", "rewardText": "..." }, ...] gồm 4 hộp quà)
9. "apply" (Vận dụng thực tế ở trường và ở nhà)
10. "summary" (Tổng kết, thông điệp ghi nhớ & khen thưởng)

Mỗi slide PHẢI có "robotSpeech" tự nhiên, thân thiện như một người bạn rô-bốt đồng hành trên lớp Tiểu học.`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    } as any);

    const parsed = parseJsonSafe(extractInteractionText(interaction) || '{}');
    if (Array.isArray(parsed?.slides) && parsed.slides.length >= 6) {
      return res.json({
        success: true,
        source: 'gemini-helium',
        slides: parsed.slides,
      });
    }
    return res.json({ success: false, source: 'fallback_client' });
  } catch (err: any) {
    console.warn('Generate slides notice, client will use curated 10-slide deck:', err?.message);
    return res.json({ success: false, source: 'fallback_client' });
  }
});

// API: AI Tạo Đề Thi / Phiếu Ôn Tập chuẩn Thông tư 27 kèm Đáp Án & Biểu Điểm
app.post('/api/ai/generate-assessment', async (req: Request, res: Response) => {
  const {
    subject = 'dao_duc',
    grade = 4,
    week = 16,
    examType = 'de_thi',
    semester = 'Cuối học kì I',
    topic = '',
    title = '',
    matrixSummary = '',
  } = req.body || {};

  const meta = getSubjectMeta(subject);
  const kindLabel =
    examType === 'de_thi'
      ? `ĐỀ KIỂM TRA ĐỊNH KÌ (${semester.toUpperCase()})`
      : examType === 'on_tap'
      ? `PHIẾU ÔN TẬP CUỐI TUẦN ${week}`
      : 'ĐỀ KHẢO SÁT NHANH 15 PHÚT';

  if (!aiClient) {
    return res.json({ success: false, source: 'curated_bank' });
  }

  try {
    const mcqCount = examType === 'khao_sat' ? 4 : 6;
    const essayCount = examType === 'khao_sat' ? 1 : 2;
    const durationMinutes = examType === 'khao_sat' ? 15 : 35;

    const prompt = `Bạn là giáo viên cốt cán Tiểu học Việt Nam, am hiểu sâu Chương trình GDPT 2018 và Thông tư 27/2020/TT-BGDĐT.
Hãy soạn hoàn chỉnh ${kindLabel} cho môn ${meta.name} Lớp ${grade}.
- Học kì / Thời điểm: ${semester} (Tuần ${week})
- Chủ đề / Bài học trọng tâm: ${topic || meta.defaultTopic} — ${title}
- Tham chiếu ma trận đề: ${matrixSummary || 'Mức 1 (40%), Mức 2 (40%), Mức 3 (20%), tổng 10 điểm'}

Trả về DUY NHẤT một đối tượng JSON hợp lệ:
{
  "paperTitle": "${kindLabel} – MÔN ${meta.name.toUpperCase()} LỚP ${grade}",
  "semester": "${semester}",
  "durationMinutes": ${durationMinutes},
  "instructions": "Khoanh tròn vào chữ cái đặt trước câu trả lời đúng nhất (Phần I) và trình bày câu trả lời sạch đẹp (Phần II).",
  "mcqs": [
    {
      "id": "q1",
      "level": 1,
      "points": 1.0,
      "question": "Nội dung câu hỏi trắc nghiệm rõ ràng, sát chương trình lớp ${grade}",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correctIndex": 0,
      "explanation": "Giải thích ngắn gọn"
    }
  ],
  "essays": [
    {
      "id": "e1",
      "level": 2,
      "points": 2.0,
      "prompt": "Câu hỏi tự luận / tình huống thực hành vận dụng",
      "rubric": "Hướng dẫn chấm và biểu điểm chi tiết",
      "lines": 4
    }
  ]
}
Yêu cầu: Đúng ${mcqCount} câu trắc nghiệm (options có đúng 4 phần tử, correctIndex từ 0 đến 3) và ${essayCount} câu tự luận/thực hành, tổng điểm đúng bằng 10.0 (hoặc chia đều hợp lí). Ngôn ngữ chuẩn mực, thân thiện với học sinh lớp ${grade}.`;

    const interaction = await aiClient.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    } as any);

    const parsed = parseJsonSafe(extractInteractionText(interaction) || '{}');
    if (parsed && Array.isArray(parsed.mcqs) && parsed.mcqs.length > 0 && Array.isArray(parsed.essays)) {
      return res.json({
        success: true,
        source: 'gemini-helium',
        paper: parsed,
      });
    }
    return res.json({ success: false, source: 'curated_bank' });
  } catch (err: any) {
    console.warn('Generate assessment notice, falling back to curated bank:', err?.message);
    return res.json({ success: false, source: 'curated_bank' });
  }
});

// In-memory LRU cache for Robot MiMi student voice WAV audio (avoids redundant TTS calls)
const robotTtsCache = new Map<string, { audioBase64: string; mimeType: string }>();
const MAX_TTS_CACHE = 80;

// API: Giọng thật học sinh Tiểu học Việt Nam (Nam / Nữ) rõ ràng cho Rô-bốt MiMi bằng Gemini 3.8 Flash TTS
app.post('/api/ai/robot-tts', async (req: Request, res: Response) => {
  const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
  const mood = typeof req.body?.mood === 'string' ? req.body.mood : 'happy';
  const gender: 'female' | 'male' = req.body?.gender === 'male' ? 'male' : 'female';
  const cleanText = rawText
    .replace(/[*#•▪]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 650);

  if (!cleanText) {
    return res.status(400).json({ success: false, error: 'Thiếu nội dung lời thoại cần đọc.' });
  }

  const cacheKey = `${gender}::${mood}::${cleanText}`;
  const cached = robotTtsCache.get(cacheKey);
  if (cached) {
    return res.json({
      success: true,
      source: 'cache',
      gender,
      audioBase64: cached.audioBase64,
      mimeType: cached.mimeType,
    });
  }

  const ttsClient = getAudioAi();
  if (!ttsClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa cấu hình GEMINI_API_KEY cho giọng đọc học sinh AI.',
    });
  }

  const isBoy = gender === 'male';
  const basePersona = isBoy
    ? 'Authentic, natural, crystal-clear 9-year-old Vietnamese elementary school boy voice (học sinh nam tiểu học Việt Nam), standard Northern Vietnamese accent, crisp clear pronunciation of every Vietnamese tone and syllable, lively and polite'
    : 'Authentic, natural, crystal-clear 9-year-old Vietnamese elementary school girl voice (học sinh nữ tiểu học Việt Nam), standard Northern Vietnamese accent, crisp clear pronunciation of every Vietnamese tone and syllable, bright and friendly';

  const moodDirection =
    mood === 'celebrating'
      ? 'joyful, excited congratulatory tone like cheering for a classmate'
      : mood === 'encouraging'
      ? 'warm, gentle, encouraging friend tone with clear steady pacing'
      : 'cheerful, clear, natural classroom helper pacing easy for elementary students to hear';

  const voice = isBoy ? 'Puck' : 'Zephyr';
  const style = `${basePersona}, ${moodDirection}.`;

  const callTtsModel = async (model: string) => {
    const interaction = await ttsClient.interactions.create({
      model,
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'vi-VN',
            voice,
          },
        ],
      },
      store: false,
    } as any);
    return (interaction as any)?.output_audio;
  };

  try {
    let audio = await callTtsModel('gemini-3.8-flash-tts').catch(() => null);
    let usedModel = 'gemini-3.8-flash-tts';
    if (!audio?.data) {
      audio = await callTtsModel('gemini-3.8-flash-lite-tts');
      usedModel = 'gemini-3.8-flash-lite-tts';
    }

    if (audio?.data) {
      const mimeType = audio.mime_type || 'audio/wav';
      if (robotTtsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = robotTtsCache.keys().next().value;
        if (oldestKey) robotTtsCache.delete(oldestKey);
      }
      robotTtsCache.set(cacheKey, { audioBase64: audio.data, mimeType });
      return res.json({
        success: true,
        source: usedModel,
        gender,
        audioBase64: audio.data,
        mimeType,
      });
    }

    return res.status(502).json({
      success: false,
      error: 'Không nhận được dữ liệu âm thanh từ dịch vụ TTS.',
    });
  } catch (err: any) {
    console.warn('Robot TTS API error:', err?.message || err);
    return res.status(502).json({
      success: false,
      error: err?.message || 'Lỗi tạo giọng đọc học sinh AI.',
    });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartPlan GDTC Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
