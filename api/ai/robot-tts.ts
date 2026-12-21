import { GoogleGenAI } from '@google/genai';

type StudentGender = 'female' | 'male';

const apiKey = process.env.GEMINI_API_KEY;
const audioAi =
  apiKey && apiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      })
    : null;

function buildStudentVoiceConfig(gender: StudentGender, mood: string) {
  const isBoy = gender === 'male';
  const basePersona = isBoy
    ? 'Authentic, natural, crystal-clear 9-year-old Vietnamese elementary school boy voice (học sinh nam tiểu học Việt Nam), standard Northern Vietnamese accent, clear consonant and vowel pronunciation, lively and polite'
    : 'Authentic, natural, crystal-clear 9-year-old Vietnamese elementary school girl voice (học sinh nữ tiểu học Việt Nam), standard Northern Vietnamese accent, clear consonant and vowel pronunciation, bright and friendly';

  const moodDirection =
    mood === 'celebrating'
      ? 'joyful, excited congratulatory tone like cheering for a classmate'
      : mood === 'encouraging'
      ? 'warm, gentle, encouraging friend tone with slightly slower clear pacing'
      : 'cheerful, clear, natural classroom helper pacing easy for elementary students to hear';

  return {
    voice: isBoy ? 'Puck' : 'Zephyr',
    style: `${basePersona}, ${moodDirection}.`,
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
  const mood = typeof req.body?.mood === 'string' ? req.body.mood : 'happy';
  const gender: StudentGender = req.body?.gender === 'male' ? 'male' : 'female';
  const cleanText = rawText
    .replace(/[*#•▪]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 650);

  if (!cleanText) {
    return res.status(400).json({ success: false, error: 'Thiếu nội dung cần đọc.' });
  }

  if (!audioAi) {
    return res.status(503).json({
      success: false,
      error: 'Chưa cấu hình GEMINI_API_KEY cho giọng đọc học sinh AI.',
    });
  }

  const { voice, style } = buildStudentVoiceConfig(gender, mood);

  const attemptTts = async (model: string) => {
    const interaction = await audioAi.interactions.create({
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
    let audio = await attemptTts('gemini-3.8-flash-tts').catch(() => null);
    if (!audio?.data) {
      audio = await attemptTts('gemini-3.8-flash-lite-tts');
    }
    if (audio?.data) {
      return res.status(200).json({
        success: true,
        source: 'gemini-3.8-flash-tts',
        gender,
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    }
    return res.status(502).json({ success: false, error: 'Không nhận được dữ liệu âm thanh TTS.' });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: err?.message || 'Lỗi tạo giọng đọc học sinh Việt Nam.',
    });
  }
}
