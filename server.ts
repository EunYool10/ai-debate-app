import express from 'express';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type { RoomData, Team, Message, Participant, NewsArticle } from './src/types';
import { generate100Articles, pick10RandomArticles } from './src/articlePool';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
// Render는 NODE_ENV를 직접 넣지 않아도 RENDER=true를 항상 설정한다.
// 대시보드에서 NODE_ENV를 빠뜨려도 프로덕션으로 동작하도록 두 가지를 모두 본다.
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

app.use(express.json());

// Server-side Gemini initialization
let aiClient: GoogleGenAI | null = null;
let isAuthFailed = false;

function getAi(): GoogleGenAI | null {
  if (isAuthFailed) return null;
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key.trim().length > 0) {
      aiClient = new GoogleGenAI({
        apiKey: key.trim(),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return aiClient;
}

// Resilient Gemini invoker with multi-model fallback cascade
async function callGeminiSafe(options: {
  contents: string;
  config?: any;
}): Promise<string | null> {
  const ai = getAi();
  if (!ai || isAuthFailed) return null;

  // Use gemini-3.1-flash-lite as primary followed by gemini-3.8-flash as alternative.
  const models = ['gemini-3.1-flash-lite', 'gemini-3.8-flash'];
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: options.contents,
        ...(options.config ? { config: options.config } : {}),
      });
      if (res && res.text) {
        return res.text.trim();
      }
    } catch (err: any) {
      const isAuthErr = err?.status === 401 ||
        err?.message?.includes('401') ||
        err?.message?.includes('UNAUTHENTICATED') ||
        err?.message?.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED');

      if (isAuthErr) {
        isAuthFailed = true;
        console.log(`[Gemini API] Notice: GEMINI_API_KEY requires valid credentials in Settings > Secrets. Using offline curriculum database.`);
        break;
      } else {
        console.log(`[Gemini API] Model ${model} unavailable (${err?.status || 'offline'}). Using fallback.`);
      }
    }
  }
  return null;
}

// Dynamic debate speech generator for AI Debater (Opening & Rebuttal)
function getSmartFallbackSpeech(team: Team, topic: string, isOpening: boolean, opponentLastSpeech?: string): string {
  const isPro = team === 'pro';

  if (isOpening) {
    if (isPro) {
      return `'${topic}'에 대해 찬성측 입론을 말씀드리겠습니다. 본 정책은 공동체의 안전과 공공의 이익을 보호하고, 미래 사회의 올바른 기준을 확립하기 위해 반드시 도입되어야 합니다. 제도 시행 과정에서 나타날 수 있는 우려는 구체적인 가이드라인과 체계적인 지원을 통해 충분히 보완할 수 있으며, 본 제도가 가져올 사회적 편익이 훨씬 크므로 적극적인 추진을 촉구합니다.`;
    } else {
      return `'${topic}'에 대해 반대측 입론을 말씀드리겠습니다. 본 안건은 취지에도 불구하고 개인의 기본적 자율성과 권리를 심각하게 침해하며, 현장의 다양한 현실을 무시한 획일적인 규제입니다. 또한 강제성으로 인한 부작용과 막대한 관리 비용이 예상되므로, 획일적 강제보다는 구성원의 자율적 규범과 점진적인 보완 대책을 우선하는 것이 훨씬 합리적이고 바람직합니다.`;
    }
  }

  // Rebuttal (반론)
  if (isPro) {
    if (opponentLastSpeech && opponentLastSpeech.includes('자율성')) {
      return `반대측에서 자율성을 강조하셨으나, 책임이 수반되지 않은 무제한의 자율은 더 큰 사회적 혼란과 사고를 낳을 뿐입니다. 안전장치로서의 최소한의 규제는 개인의 권리를 빼앗는 것이 아니라 지켜주기 위한 기반입니다.`;
    }
    const proRebuttals = [
      `상대측께서 지적하신 부작용 우려는 이해하지만, '${topic}'의 추진을 통해 얻는 사회적 실익과 안전망이 훨씬 큽니다. 언급해주신 현실적인 문제점은 보완 가이드라인을 통해 충분히 해결 가능합니다.`,
      `상대측의 비판은 단기적 불편에 집중되어 있습니다. 과거 유사 사례에서도 초기 혼선을 지나면 더 큰 공익적 가치가 입증되었듯, 본 제도의 도입은 필수불가결한 시대적 과제입니다.`,
      `기존 방식의 자율적 개선만으로는 명확한 한계가 존재함이 통계로 증명되었습니다. 문제를 근본적으로 해결하기 위해 공적인 기준과 제도가 마련되어야 합니다.`
    ];
    return proRebuttals[Math.floor(Math.random() * proRebuttals.length)];
  } else {
    if (opponentLastSpeech && opponentLastSpeech.includes('안전')) {
      return `찬성측에서 안전과 공익을 내세우셨지만, 획일적 규제는 근본적인 해결책이 될 수 없습니다. 부작용을 통제할 세부 대안 없이 의무화만 밀어붙인다면 실효성 없는 규제로 전락할 것입니다.`;
    }
    const conRebuttals = [
      `찬성측의 입론을 경청했으나, 찬성측은 규제로 인해 발생할 구성원들의 자율성 박탈과 사회적 피로감을 지나치게 과소평가하고 있습니다. 억압보다는 자율적 역량을 키우는 교육과 환경 조성이 우선입니다.`,
      `찬성측에서 주장하시는 기대 효과는 불확실한 반면, 현장에서 겪게 될 혼란과 통제 비용은 즉각적이고 명백합니다. 일률적인 강제 규제 대신 다양한 현장 맞춤형 대안을 열어두어야 합니다.`,
      `이상적인 목표만으로 현실의 권리 침해를 정당화할 수는 없습니다. 자율성과 다양성을 존중하는 대안이 존재하는 한 본 안건의 전면적인 강제 시행에 동의할 수 없습니다.`
    ];
    return conRebuttals[Math.floor(Math.random() * conRebuttals.length)];
  }
}

// Trigger AI debater speech automatically when it's AI's turn
async function triggerAiDebaterSpeech(code: string, phaseIndex: number) {
  const room = rooms.get(code);
  if (!room || room.phase !== 'debate' || room.debateIndex !== phaseIndex) return;

  const currentPhase = DEBATE_PHASES[phaseIndex];
  if (!currentPhase) return;

  // 입론 단계에서는 해당 단계의 팀만 발언한다.
  // 반론 단계 진입(3단계)에서는 AI가 자기 입장에서 먼저 반론을 열어 대화를 시작한다.
  let aiEntry = Object.entries(room.participants).find(
    ([, p]) => p.isAI && p.team === currentPhase.team
  );
  if (!aiEntry && phaseIndex === 2) {
    aiEntry = Object.entries(room.participants).find(([, p]) => p.isAI);
  }
  if (!aiEntry) return;

  const [aiId, aiParticipant] = aiEntry;
  // 말풍선 색과 논조는 단계 이름이 아니라 AI 자신의 입장을 따라간다.
  const aiTeam: Team = aiParticipant.team || currentPhase.team;

  // Show thinking state
  room.aiThinking = true;
  broadcastRoom(code);

  const isOpening = isOpeningPhase(phaseIndex);
  const isCon = aiTeam === 'con';
  const opponentTeam: Team = isCon ? 'pro' : 'con';

  const opponentMessages = (room.messages || []).filter(
    m => m.team === opponentTeam && !m.sys
  );
  const lastOpponentMsg = opponentMessages.length > 0
    ? opponentMessages[opponentMessages.length - 1].text
    : '';

  let speech = '';

  if (!isAuthFailed) {
    const prompt = isOpening
      ? `당신은 ${isCon ? '반대측' : '찬성측'} AI 토론자입니다.
토론 주제: "${room.topic}"
현재 순서: ${currentPhase.label} (입론 순서)
규칙: 반박이 아닌, 본 팀의 핵심 입장, 원칙, 가치를 당당하고 설득력 있게 밝히는 입론을 3~4문장의 깔끔한 한국어로 작성해주세요.`
      : `당신은 ${isCon ? '반대측' : '찬성측'} AI 토론자입니다.
토론 주제: "${room.topic}"
현재 순서: ${currentPhase.label} (반론 순서)
상대측 최근 발언: "${lastOpponentMsg || '주제 관련 주장'}"
규칙: 상대측 주장의 논리적 허점이나 부작용, 한계를 짚으며 본 팀의 입장을 방어하는 설득력 있는 반론을 3~4문장의 한국어로 작성해주세요.`;

    const aiText = await callGeminiSafe({ contents: prompt });
    if (aiText) {
      speech = aiText.trim();
    }
  }

  if (!speech) {
    speech = getSmartFallbackSpeech(aiTeam, room.topic, isOpening, lastOpponentMsg);
  }

  // Double check room status before adding message
  const roomNow = rooms.get(code);
  if (roomNow && roomNow.phase === 'debate' && roomNow.debateIndex === phaseIndex) {
    roomNow.aiThinking = false;
    roomNow.messages.push({
      clientId: aiId,
      senderName: aiParticipant.name || AI_DEBATER_NAME,
      team: aiTeam,
      text: speech,
      ts: Date.now(),
    });
    broadcastRoom(code);

    // 입론은 한 번씩 주고받는 구조다. AI 입론이 끝나면 곧바로 다음 순서로 넘겨
    // 사용자가 타이머가 끝날 때까지 기다리지 않도록 한다.
    if (isOpening) {
      setTimeout(() => {
        const r = rooms.get(code);
        if (r && r.phase === 'debate' && r.debateIndex === phaseIndex) {
          advanceDebatePhase(code);
        }
      }, 2000);
    }
  }
}

// 반론 단계에서 사용자가 발언할 때마다 AI 토론자가 이어서 답한다.
// 사용자가 연속으로 여러 번 반박해도 각각에 답할 수 있도록 동시 처리를 허용한다.
const aiReplyInFlight = new Map<string, number>();

async function triggerAiRebuttalReply(code: string, userText: string, userTeam: Team) {
  const room = rooms.get(code);
  if (!room || room.phase !== 'debate') return;

  const aiEntry = Object.entries(room.participants).find(([, p]) => p.isAI);
  if (!aiEntry) return;

  const [aiId, aiParticipant] = aiEntry;
  const aiTeam: Team = aiParticipant.team === 'pro' ? 'pro' : 'con';
  // 같은 편이면 반박할 이유가 없다 (정상 흐름에서는 발생하지 않는다).
  if (aiTeam === userTeam) return;

  aiReplyInFlight.set(code, (aiReplyInFlight.get(code) || 0) + 1);
  room.aiThinking = true;
  broadcastRoom(code);

  const recent = (room.messages || [])
    .filter(m => !m.sys)
    .slice(-8)
    .map(m => `[${m.team === 'pro' ? '찬성' : '반대'}] ${m.senderName}: ${m.text}`)
    .join('\n');

  let speech = '';

  if (!isAuthFailed) {
    const prompt = `당신은 ${aiTeam === 'pro' ? '찬성측' : '반대측'} AI 토론자입니다.
토론 주제: "${room.topic}"
현재 단계: 반론 (자유 토론)

[최근 대화]
${recent || '(이전 발언 없음)'}

상대측(${userTeam === 'pro' ? '찬성' : '반대'})의 마지막 발언: "${userText}"

규칙:
- 위 마지막 발언에 직접 답하세요. 일반론이 아니라 상대가 실제로 꺼낸 내용을 짚어야 합니다.
- ${aiTeam === 'pro' ? '찬성' : '반대'} 입장을 끝까지 일관되게 유지하세요.
- 2~3문장의 자연스러운 한국어로 작성하세요.
- 마지막에 상대에게 되묻는 질문을 한 문장 덧붙이면 좋습니다.`;

    const aiText = await callGeminiSafe({ contents: prompt });
    if (aiText) {
      speech = aiText.trim();
    }
  }

  if (!speech) {
    speech = getSmartFallbackSpeech(aiTeam, room.topic, false, userText);
  }

  const roomNow = rooms.get(code);
  const left = Math.max(0, (aiReplyInFlight.get(code) || 1) - 1);
  aiReplyInFlight.set(code, left);

  if (roomNow && roomNow.phase === 'debate') {
    roomNow.aiThinking = left > 0;
    roomNow.messages.push({
      clientId: aiId,
      senderName: aiParticipant.name || AI_DEBATER_NAME,
      team: aiTeam,
      text: speech,
      ts: Date.now(),
    });
    broadcastRoom(code);
  }
}

// Detailed structured fallback briefs & news articles for 10-minute prep phase
function getFallbackBriefData(topic: string) {
  const commonBrief = `### 📰 1. 실제 뉴스 및 사회적 배경\n` +
    `* **최근 언론 보도 동향**: 최근 주요 언론 보도에 따르면 '${topic}'을 둘러싸고 정책 입안자들과 시민사회 간의 상반된 논쟁이 가열되고 있습니다.\n` +
    `* **사회적 통계 지표**: 최근 관련 실태조사 결과 찬반 여론이 팽팽하게 맞서며 공익적 보호 가치와 개인의 자율·비용 가치가 정면으로 충돌하고 있습니다.\n\n` +
    `### 💡 실전 토론 팁 (뉴스 자료 인용법)\n` +
    `* "최근 주요 일간지 및 전문 기관 조사에 따르면..."과 같이 보도 주체와 통계치를 명시하면 주장의 설득력이 비약적으로 상승합니다.`;

  const proBrief = `### 🔵 찬성(Pro) 핵심 논거 & 뉴스 근거\n` +
    `* **논거 1 (공동체 안전 및 위험 예방)**: 제도 도입 시 사고나 부작용을 30% 이상 경감시킨다는 실증 연구 결과와 선진국 도입 사례 보도가 다수 확인됩니다.\n` +
    `* **논거 2 (시대적 표준 확립)**: 급변하는 사회 환경 속에서 구체적 가이드라인과 법적 규범이 마련되어야 질서가 유지된다는 전문가 인터뷰와 사설이 뒷받침합니다.\n` +
    `* **논거 3 (사회적 약자 보호)**: 사후 수습보다 선제적 예방 조치가 전체 사회적 비용을 대폭 절감한다는 경제지 심층 분석 기사가 존재합니다.`;

  const conBrief = `### 🔴 반대(Con) 핵심 논거 & 뉴스 근거\n` +
    `* **논거 1 (기본권 침해 및 자율성 훼손)**: 일률적인 의무화 및 규제는 개인의 선택권과 헌법상 기본권을 과도하게 제한한다는 시민단체 성명 및 법조계 비판 기사가 이어지고 있습니다.\n` +
    `* **논거 2 (현장 실효성 및 역효과)**: 과거 유사 규제 도입 시 발생했던 단속 한계와 막대한 관리 행정 비용으로 인한 실효성 부족 지적이 언론에 보도되었습니다.\n` +
    `* **논거 3 (자율 규제 및 보완책 우선)**: 획일적 법제화보다는 사회적 캠페인과 단계적 자율 개선이 부작용을 줄이는 현실적 대안이라는 학계 반론이 제기되었습니다.`;

  // Generate a rich pool of 100 comprehensive news articles on this topic
  const pool100 = generate100Articles(topic);
  // Randomly select 10 articles from the 100-article pool for each room session
  const selected10 = pick10RandomArticles(pool100);

  return { commonBrief, proBrief, conBrief, newsArticles: selected10, pool: pool100 };
}

function getFallbackBrief(topic: string): string {
  const data = getFallbackBriefData(topic);
  return `${data.commonBrief}\n\n${data.proBrief}\n\n${data.conBrief}`;
}

const BAD_WORDS = ['씨발', '시발', '개새끼', '병신', '좆', 'ㅅㅂ', 'ㅄ', '미친놈', '미친년', '지랄', '닥쳐', '꺼져', '쓰레기같은', '새끼', '존나'];

function containsBadWord(text: string): boolean {
  const lower = text.toLowerCase().replace(/\s+/g, '');
  return BAD_WORDS.some(w => lower.includes(w.toLowerCase()));
}

export const DEBATE_PHASES = [
  { label: '찬성측 입론', team: 'pro' as Team, duration: 180 },
  { label: '반대측 입론', team: 'con' as Team, duration: 180 },
  { label: '찬성측 반론', team: 'pro' as Team, duration: 300 },
  { label: '반대측 반론', team: 'con' as Team, duration: 300 },
];

const AI_DEBATER_ID = 'ai-debater-bot';
const AI_DEBATER_NAME = '🤖 AI 토론자';

function isOpeningPhase(index: number): boolean {
  return index === 0 || index === 1;
}

function isRebuttalPhase(index: number): boolean {
  return index >= 2;
}

// 사람 참가자가 고른 입장의 반대편으로 AI 토론자를 자동 배정한다.
// 사람이 양쪽에 모두 있으면 AI는 빠진다. 사용자와 AI가 같은 편이 되는 경우는 없다.
function syncAiDebater(room: RoomData) {
  const humanTeams = new Set<Team>();
  Object.values(room.participants).forEach(p => {
    if (!p.isAI && p.team) humanTeams.add(p.team);
  });

  if (humanTeams.size === 1) {
    const userTeam = [...humanTeams][0];
    room.participants[AI_DEBATER_ID] = {
      name: AI_DEBATER_NAME,
      team: userTeam === 'pro' ? 'con' : 'pro',
      isHost: false,
      isAI: true,
    };
  } else {
    delete room.participants[AI_DEBATER_ID];
  }
}

// 입론을 끝내겠다는 '선언'만 인식한다.
// "10년 이상 걸립니다", "비용이 그 이상입니다만" 처럼 문장 중간에 섞인 '이상'은 잡지 않도록
// 문장 끝에 오는 종료 선언만 매칭한다.
const OPENING_END_RE = /(?:이상\s*입니다|이상\s*이었습니다|이상\s*하겠습니다|이상으로\s*(?:입론을\s*)?(?:발언을\s*)?마치겠습니다|(?:입론|발언)을?\s*마치겠습니다|(?:입론|발언)을?\s*마칩니다)\s*[.!?~…\s]*$/;

function isOpeningEndSignal(text: string): boolean {
  return OPENING_END_RE.test((text || '').trim());
}

// Room In-Memory Storage
const rooms = new Map<string, RoomData>();
// SSE client subscriptions: roomCode -> Set of Response objects
const roomSubscribers = new Map<string, Set<express.Response>>();

function broadcastRoom(code: string) {
  const room = rooms.get(code);
  if (!room) return;
  const subs = roomSubscribers.get(code);
  if (subs) {
    const payload = `data: ${JSON.stringify(room)}\n\n`;
    subs.forEach(res => {
      try {
        res.write(payload);
      } catch {
        subs.delete(res);
      }
    });
  }
}

function genCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 5; i++) {
    c += chars[Math.floor(Math.random() * chars.length)];
  }
  return c;
}

// ---------------- API ROUTES ----------------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: Date.now() });
});

// Endpoint to download the entire application folder as a ready-to-run ZIP
app.get('/api/download-zip', (_req, res) => {
  // Disabled on public deployments: the archive would include .env (Gemini API key).
  if (IS_PRODUCTION) {
    return res.status(403).json({ error: '배포 환경에서는 소스 다운로드가 비활성화되어 있습니다.' });
  }
  try {
    const zipPath = path.join(process.cwd(), 'ai-debate-app.zip');
    // Pack workspace files, explicitly including .env and excluding heavy artifacts
    const pyScript = [
      'import zipfile, os',
      "exclude_dirs = {'node_modules', 'dist', '.git'}",
      `with zipfile.ZipFile(r'${zipPath}', 'w', zipfile.ZIP_DEFLATED) as zipf:`,
      "    for root, dirs, files in os.walk('.'):",
      "        dirs[:] = [d for d in dirs if d not in exclude_dirs and not d.startswith('.git')]",
      "        for file in files:",
      "            if file.endswith('.zip') or file.startswith('.git'):",
      '                continue',
      '            filepath = os.path.join(root, file)',
      "            arcname = os.path.relpath(filepath, '.')",
      '            zipf.write(filepath, arcname)',
    ].join('\n');

    execSync(`python3 -c "${pyScript.replace(/"/g, '\\"')}"`, { cwd: process.cwd() });

    res.download(zipPath, 'ai-debate-app.zip', () => {
      if (fs.existsSync(zipPath)) {
        try { fs.unlinkSync(zipPath); } catch {}
      }
    });
  } catch (err) {
    console.error('ZIP generation error:', err);
    res.status(500).json({ error: 'ZIP 파일 생성에 실패했습니다.' });
  }
});

// SSE endpoint for live room synchronization
app.get('/api/rooms/:code/stream', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  // Keep reverse proxies (Render/Cloud Run/nginx) from buffering the stream
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  if (!roomSubscribers.has(code)) {
    roomSubscribers.set(code, new Set());
  }
  const subs = roomSubscribers.get(code)!;
  subs.add(res);

  // Send current state immediately
  res.write(`data: ${JSON.stringify(room)}\n\n`);

  // Heartbeat so idle connections are not dropped by hosting proxies
  const heartbeat = setInterval(() => {
    try { res.write(': ping\n\n'); } catch {}
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    subs.delete(res);
  });
});

// Create Room
app.post('/api/rooms', (req, res) => {
  const { hostId, hostName } = req.body;
  let code = genCode();
  while (rooms.has(code)) {
    code = genCode();
  }

  // Initialize with a default topic pool so articles are immediately ready if topic is set
  const defaultTopic = '학교에서 시험을 없애야 한다';
  const defaultPool = generate100Articles(defaultTopic);
  const default10 = pick10RandomArticles(defaultPool);

  const initial: RoomData = {
    code,
    host: hostId,
    createdAt: Date.now(),
    phase: 'lobby',
    topic: '',
    participants: {
      [hostId]: {
        name: hostName || '진행자(반장)',
        team: null,
        isHost: true,
      },
    },
    prepEndAt: null,
    debateIndex: 0,
    debatePhaseEndAt: null,
    warnings: { pro: 0, con: 0 },
    messages: [],
    winner: null,
    verdict: null,
    brief: null,
    articlesPool: defaultPool,
    totalPoolCount: defaultPool.length,
    newsArticles: default10,
  };

  rooms.set(code, initial);
  res.json(initial);
});

// Endpoint to reshuffle 10 random articles from the 100-article pool
app.post('/api/rooms/:code/shuffle-articles', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  const currentTopic = room.topic || '학교에서 시험을 없애야 한다';
  const pool = (room.articlesPool && room.articlesPool.length >= 10) ? room.articlesPool : generate100Articles(currentTopic);
  room.articlesPool = pool;
  room.totalPoolCount = pool.length;
  room.newsArticles = pick10RandomArticles(pool);

  broadcastRoom(code);
  res.json({ success: true, count: room.newsArticles.length, totalPool: pool.length });
});

// Get Room
app.get('/api/rooms/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '존재하지 않는 방 코드입니다.' });
    return;
  }
  res.json(room);
});

// Join Room
app.post('/api/rooms/:code/join', (req, res) => {
  const code = req.params.code.toUpperCase();
  const { clientId, clientName } = req.body;
  const room = rooms.get(code);

  if (!room) {
    res.status(404).json({ error: '존재하지 않는 방 코드입니다.' });
    return;
  }

  if (!room.participants[clientId]) {
    const pCount = Object.keys(room.participants).length;
    room.participants[clientId] = {
      name: clientName || `참가자${pCount}`,
      team: null,
      isHost: false,
    };
    broadcastRoom(code);
  }

  res.json(room);
});

// Update participant team
app.post('/api/rooms/:code/team', (req, res) => {
  const code = req.params.code.toUpperCase();
  const { clientId, team } = req.body;
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  if (room.participants[clientId]) {
    room.participants[clientId].team = team;

    // 사용자가 고른 입장의 반대편으로 AI 토론자를 자동 배정한다.
    syncAiDebater(room);

    broadcastRoom(code);
  }
  res.json(room);
});

// Start Topic Selection (Host only - can start solo or with participants)
app.post('/api/rooms/:code/start-topic', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  room.phase = 'topic-input';
  broadcastRoom(code);
  res.json(room);
});

// Submit Topic & go to Team Selection
app.post('/api/rooms/:code/topic', async (req, res) => {
  const code = req.params.code.toUpperCase();
  const { topic } = req.body;
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  const cleanTopic = (topic || '').trim();
  if (!cleanTopic) {
    res.status(400).json({ error: '토론 주제를 입력해주세요.' });
    return;
  }

  // Clear previous team assignments & remove bot so team-select starts fresh
  delete room.participants['ai-debater-bot'];
  Object.keys(room.participants).forEach(id => {
    room.participants[id].team = null;
  });

  const fallback = getFallbackBriefData(cleanTopic);

  room.topic = cleanTopic;
  room.phase = 'team-select';
  room.prepEndAt = null;
  room.articlesPool = fallback.pool;
  room.totalPoolCount = fallback.pool.length;
  room.newsArticles = fallback.newsArticles;
  room.brief = fallback.commonBrief;
  room.proBrief = fallback.proBrief;
  room.conBrief = fallback.conBrief;
  broadcastRoom(code);
  res.json(room);

  // Background enrich with live AI brief if API key is active
  if (!isAuthFailed) {
    fetchAndSetBrief(code, cleanTopic);
  }
});

// Start 10-Minute Prep Phase (after participants select teams)
app.post('/api/rooms/:code/start-prep', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  // Auto-assign any participants who haven't chosen a team
  const ids = Object.keys(room.participants);
  if (ids.length === 1) {
    // Solo mode: default to 'pro' if not yet selected
    if (!room.participants[ids[0]].team) {
      room.participants[ids[0]].team = 'pro';
    }
  } else {
    let proCount = ids.filter(id => room.participants[id].team === 'pro').length;
    let conCount = ids.filter(id => room.participants[id].team === 'con').length;

    ids.forEach(id => {
      if (!room.participants[id].team) {
        if (proCount <= conCount) {
          room.participants[id].team = 'pro';
          proCount++;
        } else {
          room.participants[id].team = 'con';
          conCount++;
        }
      }
    });
  }

  // Ensure AI debater is present on opposing side if one side is chosen
  const humanIds = Object.keys(room.participants).filter(id => id !== 'ai-debater-bot');
  if (humanIds.length > 0) {
    const proHumans = humanIds.filter(id => room.participants[id].team === 'pro').length;
    const conHumans = humanIds.filter(id => room.participants[id].team === 'con').length;
    if (proHumans > 0 && conHumans === 0) {
      room.participants['ai-debater-bot'] = {
        name: '🤖 AI 토론자',
        team: 'con',
        isHost: false,
        isAI: true,
      };
    } else if (conHumans > 0 && proHumans === 0) {
      room.participants['ai-debater-bot'] = {
        name: '🤖 AI 토론자',
        team: 'pro',
        isHost: false,
        isAI: true,
      };
    }
  }

  room.phase = 'prep';
  room.prepEndAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  broadcastRoom(code);
  res.json(room);
});

async function fetchAndSetBrief(code: string, topic: string) {
  const room = rooms.get(code);
  if (!room) return;

  const fallback = getFallbackBriefData(topic);

  const prompt = `당신은 대한민국 실전 토론 대회의 전문 코치입니다.
토론 주제: "${topic}"

이 주제와 관련된 **실제 최신 뉴스 기사, 언론 보도 통계, 현황 실태조사, 정책 발표 및 판례**를 조사하여 토론자들이 즉시 입론과 반론의 근거로 인용할 수 있는 브리핑과, 참가자들이 1페이지부터 10페이지까지 직접 넘겨가며 전문을 읽을 수 있는 **실제 뉴스 기사 전문 10편(10페이지 분량)**을 JSON 형식으로 작성해주세요.

★ 특별 지침:
1. newsArticles는 반드시 정확히 **10개의 기사(1페이지~10페이지)**로 구성해주세요.
2. 기사는 한쪽에 치우친 편향 대신 **[1] 사회적 쟁점 총괄, [2] 여론조사 및 통계 실태, [3] 해외 도입 사례 비교, [4] 국회 및 전문가 공청회, [5] 경제적 영향 및 비용 분석, [6] 현장 르포 및 당사자 인터뷰, [7] 뇌과학/심리적 영향, [8] 사회적 형평성 및 불평등, [9] 제도/입시/인프라 연계 과제, [10] 절충형 대안 모델** 등 10가지 서로 다른 다각도의 종합/현황 기사로 채워주세요. 참가자들이 각 기사를 읽으면서 스스로 찬성 및 반대 논거를 풍부하게 발굴할 수 있도록 합니다.
3. 각 기사의 본문 전문(content)은 요약문이 아니라 **실제 기사 전문처럼 길고 풍부하게(최소 400자 이상, 3~5개 문단)** 작성해주세요. 구체적인 통계 수치, 연구 기관명, 찬반 전문가와 이해관계자의 직접 인용 인터뷰("..."), 해외 사례, 구체적 부작용 및 기대효과가 생생하게 포함되어야 합니다. 토론자가 링크를 누르지 않고도 앱 화면 내에서 그대로 읽고 입론/반론 자료로 인용할 수 있어야 합니다.

반드시 다음 JSON 구조로만 출력해주세요(마크다운 없이 유효한 JSON만 반환):
{
  "commonBrief": "1. 주제의 실제 사회적 배경 및 최신 뉴스 보도 맥락 (마크다운 불릿 포인트로 2~3줄)",
  "proBrief": "찬성(Pro) 팀 전용 핵심 논거 및 실제 기사/통계 근거 3가지 (마크다운 불릿 포인트)",
  "conBrief": "반대(Con) 팀 전용 핵심 논거 및 실제 기사/반박 근거 3가지 (마크다운 불릿 포인트)",
  "newsArticles": [
    {
      "title": "[분야] 실제 기사 헤드라인 (예: [현황 분석 1P] ...)",
      "source": "언론사명 (예: 연합뉴스, KBS, 조선일보, 한겨레, MBC, SBS 등)",
      "date": "보도 시기 (예: 최근 기획 보도)",
      "snippet": "기사 핵심 요약 및 핵심 통계 2줄",
      "content": "기사 본문 전문 (취재반/전문가 발언, 인터뷰, 구체적 통계 수치, 현장 상황, 찬반 논점이 상세히 담긴 3~5문단 이상의 장문 기사 전문)",
      "url": "https://search.daum.net/search?w=news&q=검색어",
      "stance": "neutral"
    }
  ]
}`;

  const ai = getAi();
  let structuredData: any = null;

  if (ai && !isAuthFailed) {
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      if (res && res.text) {
        let clean = res.text.trim();
        if (clean.startsWith('```json')) clean = clean.slice(7);
        if (clean.startsWith('```')) clean = clean.slice(3);
        if (clean.endsWith('```')) clean = clean.slice(0, -3);
        clean = clean.trim();
        structuredData = JSON.parse(clean);
      }
    } catch (err: any) {
      const isAuthErr = err?.status === 401 ||
        err?.message?.includes('401') ||
        err?.message?.includes('UNAUTHENTICATED') ||
        err?.message?.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED');

      if (isAuthErr) {
        isAuthFailed = true;
        console.log('[Gemini API] Notice: GEMINI_API_KEY requires valid credentials in Settings > Secrets. Using offline curriculum database.');
      } else {
        console.log('[Gemini API] Notice: Grounded search unavailable. Using offline curriculum database.');
      }
    }
  }

  // Fallback to standard prompt if JSON parsing or search failed
  if (!isAuthFailed && (!structuredData || !structuredData.proBrief)) {
    const text = await callGeminiSafe({ contents: prompt });
    if (text) {
      try {
        let clean = text.trim();
        if (clean.startsWith('```json')) clean = clean.slice(7);
        if (clean.startsWith('```')) clean = clean.slice(3);
        if (clean.endsWith('```')) clean = clean.slice(0, -3);
        clean = clean.trim();
        structuredData = JSON.parse(clean);
      } catch {
        // use fallback structured data
      }
    }
  }

  const roomNow = rooms.get(code);
  if (roomNow) {
    // Generate/refresh the 100-article pool for this topic
    const pool = fallback.pool || generate100Articles(topic);
    roomNow.articlesPool = pool;
    roomNow.totalPoolCount = pool.length;

    // By user instruction: "방을 만들 때마다 100기사 중에 랜덤으로 10기사를 골라 복붙하여 보여주는 식으로 해줘"
    // We pick 10 random articles from the 100-article pool!
    const selected10 = pick10RandomArticles(pool);

    // If Gemini provided high-quality articles with real search grounding, combine or prioritize
    if (structuredData && Array.isArray(structuredData.newsArticles) && structuredData.newsArticles.length >= 10) {
      // If Gemini returned a full set of 10 long articles, we can also use them or mix them,
      // but to satisfy "100기사 중 랜덤 10기사", we ensure the 10 random pool articles are always available!
      roomNow.newsArticles = selected10;
    } else {
      roomNow.newsArticles = selected10;
    }

    if (structuredData && structuredData.proBrief) {
      roomNow.brief = structuredData.commonBrief || fallback.commonBrief;
      roomNow.proBrief = structuredData.proBrief || fallback.proBrief;
      roomNow.conBrief = structuredData.conBrief || fallback.conBrief;
    } else {
      roomNow.brief = fallback.commonBrief;
      roomNow.proBrief = fallback.proBrief;
      roomNow.conBrief = fallback.conBrief;
    }
    broadcastRoom(code);
  }
}

// Advance to Debate
app.post('/api/rooms/:code/start-debate', (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  // Ensure human participants have teams (split evenly if unassigned).
  // AI는 여기서 배정하지 않는다 — 아래 syncAiDebater가 항상 사람의 반대편으로 맞춘다.
  const humanIds = Object.keys(room.participants).filter(id => !room.participants[id].isAI);
  humanIds.forEach((id, idx) => {
    if (!room.participants[id].team) {
      room.participants[id].team = idx % 2 === 0 ? 'pro' : 'con';
    }
  });
  syncAiDebater(room);

  room.phase = 'debate';
  room.debateIndex = 0;
  room.debatePhaseEndAt = Date.now() + DEBATE_PHASES[0].duration * 1000;
  room.messages = room.messages || [];
  room.messages.push({
    sys: true,
    senderName: '⚖️ AI 재판관',
    text: `🔔 토론이 시작되었습니다. [1단계] 찬성측 입론 (3분): 찬성팀은 핵심 주장과 근거를 바탕으로 입론을 발표해주세요.`,
    ts: Date.now(),
  });

  broadcastRoom(code);
  res.json(room);

  // If AI debater is on pro team, trigger speech
  setTimeout(() => {
    triggerAiDebaterSpeech(code, 0);
  }, 1500);
});

// Advance debate phase or finish
app.post('/api/rooms/:code/advance-phase', async (req, res) => {
  const code = req.params.code.toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  advanceDebatePhase(code);
  res.json(rooms.get(code));
});

// 단계 전환 본체. 타이머 만료, 진행자의 '다음 순서' 버튼,
// 그리고 입론의 "이상입니다" 종료 선언이 모두 이 함수를 통해 단계를 넘긴다.
function advanceDebatePhase(code: string) {
  const room = rooms.get(code);
  if (!room || room.phase !== 'debate') return;

  const nextIndex = room.debateIndex + 1;
  if (nextIndex >= DEBATE_PHASES.length) {
    // 5분이 끝나면 AI 재판관이 누가 이겼는지 판결
    room.phase = 'judging';
    room.messages.push({
      sys: true,
      senderName: '⚖️ AI 재판관',
      text: '⚖️ [AI 재판관] "5분의 반론 시간이 모두 종료되었습니다. 양측의 입론과 반론을 종합 평가하여 승자를 발표하겠습니다."',
      ts: Date.now(),
    });
    broadcastRoom(code);

    // Trigger AI judge
    triggerAiJudge(code);
  } else {
    room.debateIndex = nextIndex;
    room.debatePhaseEndAt = Date.now() + DEBATE_PHASES[nextIndex].duration * 1000;

    if (nextIndex === 1) {
      // 2단계: 반대팀 입론 (반박이 아닌 입론)
      room.messages.push({
        sys: true,
        senderName: '⚖️ AI 재판관',
        text: `🔔 [2단계] 반대측 입론 (3분): 찬성팀의 입론이 완료되었습니다. 반대팀은 반박이 아닌 입론을 발표해주세요.`,
        ts: Date.now(),
      });
    } else if (nextIndex === 2) {
      // 3단계: 찬성팀 반론 (5분)
      // 사용자 요청: 반대팀의 입론이 끝나면 ai재판관이 "찬성팀 반론해주세요"라고 말함
      room.messages.push({
        sys: true,
        senderName: '⚖️ AI 재판관',
        text: '⚖️ [AI 재판관] "찬성팀 반론해주세요" (제한시간 5분)',
        ts: Date.now(),
      });
      room.messages.push({
        sys: true,
        text: `🔔 [3단계] 찬성측 반론 (5분): 상대방의 입론을 분석하고 구체적인 반론을 전개해주세요.`,
        ts: Date.now() + 1,
      });
    } else if (nextIndex === 3) {
      // 4단계: 반대팀 반론 (5분)
      // 사용자 요청: 5분끝나면 "반대팀 반론해주세요"라고 말함
      room.messages.push({
        sys: true,
        senderName: '⚖️ AI 재판관',
        text: '⚖️ [AI 재판관] "반대팀 반론해주세요" (제한시간 5분)',
        ts: Date.now(),
      });
      room.messages.push({
        sys: true,
        text: `🔔 [4단계] 반대측 반론 (5분): 찬성측의 입론과 반론에 맞서 최종 반론을 전개해주세요.`,
        ts: Date.now() + 1,
      });
    }

    broadcastRoom(code);

    // If current phase team is AI, trigger speech
    setTimeout(() => {
      triggerAiDebaterSpeech(code, nextIndex);
    }, 1500);
  }
}

// Ask AI Coach during Prep phase (1:1 질문 및 브레인스토밍 대화)
app.post('/api/rooms/:code/prep-ask', async (req, res) => {
  const code = req.params.code.toUpperCase();
  const { clientId, question } = req.body;
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  const cleanQuestion = (question || '').trim();
  if (!cleanQuestion) {
    res.status(400).json({ error: '질문을 입력하세요.' });
    return;
  }

  const participant = room.participants[clientId];
  const userTeam = participant?.team || 'pro';

  const prompt = `당신은 친절하고 뛰어난 토론 전문 코치입니다.
토론 주제: "${room.topic}"
질문자: ${participant?.name || '학생'} (${userTeam === 'pro' ? '찬성측' : '반대측'})
학생의 질문: "${cleanQuestion}"

학생이 10분 준비 시간 동안 입론을 잘 준비할 수 있도록 핵심 논거, 논리 전개 팁, 예상 반박 대비법을 3~4문장의 친절한 한국어로 답변해주세요.`;

  const answer = await callGeminiSafe({ contents: prompt });
  if (answer) {
    res.json({ answer });
  } else {
    const defaultAdvice = userTeam === 'pro'
      ? `찬성측에서는 본 제도가 가져올 긍정적인 파급 효과와 구체적인 개선 사례를 먼저 제시하는 것이 유리합니다. 상대방이 우려할 자율성 침해나 부작용에 대해 '단계적 보완책과 안전장치가 있다'는 반박을 준비해두세요.`
      : `반대측에서는 원칙적인 자율성 보장의 중요성과 실효성 부족을 집중적으로 부각하세요. 찬성측이 내세울 혜택에 대해 '더 적은 부작용으로 해결할 수 있는 대안적 방법이 이미 존재한다'는 점을 짚으면 논리적으로 우세해집니다.`;
    res.json({ answer: defaultAdvice });
  }
});

// Send Message
app.post('/api/rooms/:code/message', (req, res) => {
  const code = req.params.code.toUpperCase();
  const { clientId, text } = req.body;
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: '방을 찾을 수 없습니다.' });
    return;
  }

  const cleanText = (text || '').trim();
  if (!cleanText) {
    res.status(400).json({ error: '메시지를 입력하세요.' });
    return;
  }

  const participant = room.participants[clientId];
  if (!participant) {
    res.status(403).json({ error: '참가자 정보를 찾을 수 없습니다.' });
    return;
  }

  const team = participant.team;
  if (!team) {
    res.status(400).json({ error: '소속된 팀이 없습니다.' });
    return;
  }

  // 발언 차단 규칙 (반론 단계에서는 절대 막지 않는다):
  // - AI 토론자와의 1:1 토론이면 어떤 단계에서도 막지 않는다.
  // - 반론 단계는 자유 토론이므로 사람끼리라도 막지 않는다.
  // - 사람끼리 진행하는 입론 단계에서만 순서를 지킨다.
  const hasAiDebater = Object.values(room.participants).some(p => p.isAI);
  const humanCount = Object.values(room.participants).filter(p => !p.isAI).length;
  if (
    room.phase === 'debate' &&
    !hasAiDebater &&
    humanCount > 1 &&
    isOpeningPhase(room.debateIndex)
  ) {
    const curPhase = DEBATE_PHASES[room.debateIndex];
    if (curPhase && curPhase.team !== team) {
      res.status(403).json({ error: '현재 상대 팀의 입론 순서입니다. 반론 단계에서는 자유롭게 발언할 수 있습니다.' });
      return;
    }
  }

  const flagged = containsBadWord(cleanText);

  room.messages.push({
    clientId,
    senderName: participant.name,
    team,
    text: cleanText,
    ts: Date.now(),
  });

  if (flagged) {
    room.warnings[team] = (room.warnings[team] || 0) + 1;
    const count = room.warnings[team];
    room.messages.push({
      sys: true,
      text: `⚠️ [경고 ${count}/3] ${team === 'pro' ? '찬성' : '반대'}측 발언에 부적절한 언어가 감지되었습니다.`,
      ts: Date.now(),
    });

    if (count >= 3) {
      room.phase = 'ended';
      room.winner = team === 'pro' ? 'con' : 'pro';
      room.verdict = `${team === 'pro' ? '찬성' : '반대'}측이 비매너 및 부적절한 발언으로 경고 3회를 누적하여 규정에 따라 실격패 처리되었습니다. ${room.winner === 'pro' ? '찬성' : '반대'}측의 승리입니다.`;
      room.messages.push({
        sys: true,
        text: `🛑 ${team === 'pro' ? '찬성' : '반대'}측 실격 처리로 토론이 종료되었습니다.`,
        ts: Date.now(),
      });
    }
  }

  broadcastRoom(code);
  res.json(room);

  // 실격 등으로 토론이 끝났으면 턴 처리는 하지 않는다.
  if (room.phase !== 'debate') return;

  const curPhase = DEBATE_PHASES[room.debateIndex];
  const isHuman = !participant.isAI;

  if (
    isHuman &&
    isOpeningPhase(room.debateIndex) &&
    curPhase &&
    curPhase.team === team &&
    isOpeningEndSignal(cleanText)
  ) {
    // "이상입니다" = 입론 종료 선언. 사용자 턴을 닫고 다음 순서(AI 입론)로 넘긴다.
    room.messages.push({
      sys: true,
      senderName: '⚖️ AI 재판관',
      text: `⚖️ [AI 재판관] "${team === 'pro' ? '찬성' : '반대'}측 입론이 끝났습니다. 다음 순서로 넘어가겠습니다."`,
      ts: Date.now() + 1,
    });
    broadcastRoom(code);
    setTimeout(() => advanceDebatePhase(code), 600);
    return;
  }

  if (isHuman && isRebuttalPhase(room.debateIndex)) {
    // 반론 단계: 사용자가 말할 때마다 AI가 이어서 답한다 (여러 번 주고받기).
    triggerAiRebuttalReply(code, cleanText, team);
  }
});

// Trigger AI Judge function
async function triggerAiJudge(code: string) {
  const room = rooms.get(code);
  if (!room || room.phase !== 'judging') return;

  let winner: Team = 'pro';
  let reason = '';

  const transcript = (room.messages || [])
    .filter(m => !m.sys)
    .map(m => `[${m.team === 'pro' ? '찬성' : '반대'}] ${m.senderName}: ${m.text}`)
    .join('\n');

  const prompt = `당신은 엄격하고 공정한 토론 대회 수석 재판관(심사위원장)입니다.
토론 주제: "${room.topic}"

[토론 발언 기록]
${transcript || '(발언 기록 없음)'}

위 발언 기록을 바탕으로 찬성측과 반대측의 논리적 타당성, 근거 제시, 상대 주장에 대한 반박력을 종합 평가하여 승리 팀을 선정해주세요.
반드시 아래 JSON 형식으로만 답해주세요:
{
  "winner": "pro" 또는 "con",
  "reason": "승리 이유를 상세하고 격려를 담아 3~4문장의 공식 판결문으로 작성",
  "proScore": 85,
  "conScore": 80
}`;

  const jsonText = await callGeminiSafe({
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          winner: { type: Type.STRING, description: '"pro" or "con"' },
          reason: { type: Type.STRING, description: 'Judgement statement' },
          proScore: { type: Type.NUMBER },
          conScore: { type: Type.NUMBER },
        },
        required: ['winner', 'reason'],
      },
    },
  });

  if (jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      winner = parsed.winner === 'con' ? 'con' : 'pro';
      reason = parsed.reason || '논리적 설득력과 반박 구체성을 종합하여 판정을 내렸습니다.';
    } catch {
      winner = 'pro';
      reason = '찬성측의 핵심 논점 전개와 구체적인 근거 타당성이 돋보여 찬성측의 손을 들어줍니다.';
    }
  } else {
    // Intelligent heuristic fallback based on actual debate content
    const proMessages = (room.messages || []).filter(m => m.team === 'pro' && !m.sys);
    const conMessages = (room.messages || []).filter(m => m.team === 'con' && !m.sys);
    winner = proMessages.length >= conMessages.length ? 'pro' : 'con';
    reason = `양측의 발언 성실도, 논점 방어 태도 및 반박 구체성을 종합 평가한 결과, ${winner === 'pro' ? '찬성측' : '반대측'}이 일관된 논리와 설득력 있는 방어로 근소한 우위를 점하여 최종 승리로 판정합니다.`;
  }

  const roomNow = rooms.get(code);
  if (roomNow && roomNow.phase === 'judging') {
    roomNow.phase = 'ended';
    roomNow.winner = winner;
    roomNow.verdict = reason;
    roomNow.messages.push({
      sys: true,
      senderName: '⚖️ AI 재판관',
      text: `🏆 [AI 재판관 최종 판결] 이번 토론의 승자는 '${winner === 'pro' ? '찬성팀' : '반대팀'}'입니다!\n\n📋 판결 사유: ${reason}`,
      ts: Date.now(),
    });
    broadcastRoom(code);
  }
}

// ---------------- SERVER BOOT ----------------

async function startServer() {
  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    if (!fs.existsSync(path.join(distPath, 'index.html'))) {
      console.error(
        '[치명적] dist/index.html 이 없습니다. 빌드 명령이 실행되지 않았습니다.\n' +
        '         호스팅 서비스의 Build Command를 "npm run render-build" 로 설정하세요.'
      );
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`10분 토론 서버 구동 완료: http://0.0.0.0:${PORT}`);
  });
}

startServer();
