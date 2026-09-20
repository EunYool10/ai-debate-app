import React, { useState, useEffect, useRef } from 'react';
import { Send, AlertTriangle, FastForward, CheckSquare } from 'lucide-react';
import type { RoomData, Team } from '../types';
import { fmtTime } from '../utils';

export const DEBATE_PHASES = [
  { label: '찬성측 입론', team: 'pro' as Team, duration: 180 },
  { label: '반대측 입론', team: 'con' as Team, duration: 180 },
  { label: '찬성측 반론', team: 'pro' as Team, duration: 300 },
  { label: '반대측 반론', team: 'con' as Team, duration: 300 },
];

interface DebateViewProps {
  room: RoomData;
  clientId: string;
  isHost: boolean;
  onSendMessage: (text: string) => void;
  onAdvancePhase: () => void;
}

export const DebateView: React.FC<DebateViewProps> = ({
  room,
  clientId,
  isHost,
  onSendMessage,
  onAdvancePhase,
}) => {
  const [inputText, setInputText] = useState('');
  const [remainSec, setRemainSec] = useState(() => {
    if (!room.debatePhaseEndAt) return 180;
    return Math.max(0, (room.debatePhaseEndAt - Date.now()) / 1000);
  });
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const curPhase = DEBATE_PHASES[room.debateIndex] || DEBATE_PHASES[0];
  const myParticipant = room.participants[clientId];
  const myTeam = myParticipant?.team;
  // AI 토론자가 참가자로 잡히면서 isSolo가 false가 되고, 그 탓에 사용자 입력이
  // 잠기던 문제를 제거한다. 반론 단계는 자유 토론이고, AI와 1:1로 붙는 동안에는
  // 어떤 단계에서도 입력창을 막지 않는다.
  const participantList = Object.values(room.participants || {});
  const hasAiDebater = participantList.some(p => p.isAI);
  const humanCount = participantList.filter(p => !p.isAI).length;
  const isMyTurn = Boolean(myTeam && curPhase && curPhase.team === myTeam);
  const isOpeningStage = room.debateIndex === 0 || room.debateIndex === 1;
  const isRebuttalStage = room.debateIndex >= 2;
  // 사람끼리 진행하는 입론 단계에서만 순서를 지킨다. 그 외에는 항상 입력 가능.
  const turnLocked = !hasAiDebater && humanCount > 1 && isOpeningStage && !isMyTurn;
  const canSend = Boolean(myTeam) && !turnLocked;
  const hasTriggeredAdvanceRef = useRef(false);

  useEffect(() => {
    hasTriggeredAdvanceRef.current = false;
  }, [room.debateIndex]);

  // Local ticker
  useEffect(() => {
    const timer = setInterval(() => {
      if (room.debatePhaseEndAt) {
        const diff = (room.debatePhaseEndAt - Date.now()) / 1000;
        const currentSec = Math.max(0, diff);
        setRemainSec(currentSec);
        if (currentSec <= 0 && isHost && !hasTriggeredAdvanceRef.current) {
          hasTriggeredAdvanceRef.current = true;
          onAdvancePhase();
        }
      }
    }, 500);

    return () => clearInterval(timer);
  }, [room.debatePhaseEndAt, isHost, onAdvancePhase]);

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [room.messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    if (!canSend) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const currentDuration = curPhase.duration;
  const progressPercent = Math.min(100, Math.max(0, (1 - remainSec / currentDuration) * 100));

  return (
    <div className="flex flex-col gap-4">
      {/* Top Phase Header Card */}
      <div className="card rounded-2xl p-5 border text-center shadow-sm" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
        {/* Phase progress indicators */}
        <div className="flex items-center justify-center gap-2 mb-3">
          {DEBATE_PHASES.map((p, idx) => {
            const isActive = idx === room.debateIndex;
            const isDone = idx < room.debateIndex;
            return (
              <div
                key={idx}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'ring-2 ring-offset-1 text-white'
                    : isDone
                    ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                    : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-400'
                }`}
                style={{
                  backgroundColor: isActive ? (p.team === 'pro' ? 'var(--pro)' : 'var(--con)') : undefined,
                }}
              >
                <span>{idx + 1}. {p.label}</span>
              </div>
            );
          })}
        </div>

        {/* Current Turn Announcement */}
        <div className="flex items-center justify-center gap-2 mb-1">
          <span
            className="px-2.5 py-0.5 rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: curPhase.team === 'pro' ? 'var(--pro)' : 'var(--con)' }}
          >
            {curPhase.team === 'pro' ? '찬성측 차례' : '반대측 차례'}
          </span>
          <span className="text-sm font-extrabold" style={{ color: 'var(--accent2)' }}>
            {curPhase.label} 진행 중
          </span>
        </div>

        {/* Big countdown timer */}
        <div className="text-4xl font-black font-mono tracking-wider tabular-nums my-1" style={{ color: 'var(--ink)' }}>
          {fmtTime(remainSec)}
        </div>

        {/* Bar */}
        <div className="w-full h-1.5 rounded-full overflow-hidden my-2" style={{ backgroundColor: 'var(--line)' }}>
          <div
            className="h-full transition-all duration-300 rounded-full"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: curPhase.team === 'pro' ? 'var(--pro)' : 'var(--con)',
            }}
          />
        </div>

        {/* Warnings summary */}
        <div className="flex items-center justify-center gap-4 text-xs font-semibold mt-2" style={{ color: 'var(--sub)' }}>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--pro)' }} />
            찬성 경고: <strong style={{ color: room.warnings.pro > 0 ? 'var(--danger)' : 'var(--ink)' }}>{room.warnings.pro}/3</strong>
          </span>
          <span>·</span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--con)' }} />
            반대 경고: <strong style={{ color: room.warnings.con > 0 ? 'var(--danger)' : 'var(--ink)' }}>{room.warnings.con}/3</strong>
          </span>
        </div>

        {/* Topic reminder */}
        <p className="text-xs font-medium mt-2 line-clamp-1" style={{ color: 'var(--sub)' }}>
          주제: {room.topic}
        </p>
      </div>

      {/* Chat / Transcript Area */}
      <div
        className="card rounded-2xl p-4 border shadow-sm flex flex-col"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        <div
          ref={chatScrollRef}
          className="flex flex-col gap-2.5 overflow-y-auto p-3 rounded-xl min-h-[300px] max-h-[380px] border"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
        >
          {room.messages.length === 0 ? (
            <div className="m-auto text-center text-xs py-8" style={{ color: 'var(--sub)' }}>
              발언이 시작되면 여기에 실시간으로 표시됩니다.
            </div>
          ) : (
            room.messages.map((m, idx) => {
              if (m.sys) {
                const isJudge = Boolean(
                  m.senderName?.includes('재판관') ||
                  m.text.includes('재판관') ||
                  m.text.includes('반론해주세요') ||
                  m.text.includes('승자는')
                );
                return (
                  <div
                    key={idx}
                    className={`self-center py-2 px-4 rounded-2xl text-xs sm:text-sm font-bold text-center my-1.5 shadow-sm border max-w-[92%] whitespace-pre-wrap ${
                      isJudge
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 ring-1 ring-amber-400/20'
                        : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                    }`}
                  >
                    {m.text}
                  </div>
                );
              }

              const isPro = m.team === 'pro';
              return (
                <div
                  key={idx}
                  className={`flex flex-col max-w-[85%] ${
                    isPro ? 'self-start items-start' : 'self-end items-end'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] mb-0.5 px-1" style={{ color: 'var(--sub)' }}>
                    <span
                      className="px-1.5 py-0.2 rounded font-bold text-[10px] text-white"
                      style={{ backgroundColor: isPro ? 'var(--pro)' : 'var(--con)' }}
                    >
                      {isPro ? '찬성' : '반대'}
                    </span>
                    <span className="flex items-center gap-1">
                      <strong>{m.senderName || '참가자'}</strong>
                    </span>
                  </div>

                  <div
                    className="px-3.5 py-2 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words border shadow-sm"
                    style={{
                      backgroundColor: isPro
                        ? 'color-mix(in srgb, var(--pro) 12%, var(--card))'
                        : 'color-mix(in srgb, var(--con) 12%, var(--card))',
                      borderColor: isPro
                        ? 'color-mix(in srgb, var(--pro) 30%, transparent)'
                        : 'color-mix(in srgb, var(--con) 30%, transparent)',
                      color: 'var(--ink)',
                      borderTopLeftRadius: isPro ? 4 : 16,
                      borderTopRightRadius: isPro ? 16 : 4,
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })
          )}

          {room.aiThinking && (
            <div className="self-end flex items-center gap-2 py-2 px-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs text-purple-700 dark:text-purple-300 animate-pulse my-1">
              <div className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
              <span>🤖 AI 토론자가 논리를 정리하여 발언을 준비 중입니다...</span>
            </div>
          )}
        </div>

        {/* Message Input Box */}
        <form onSubmit={handleSend} className="mt-3 flex flex-col gap-2">
          {isOpeningStage && isMyTurn && (
            <div
              className="flex items-start gap-2 text-xs rounded-xl px-3 py-2 border"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--accent) 8%, var(--card))',
                borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
                color: 'var(--ink)',
              }}
            >
              <CheckSquare size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>
                입론을 마치면 <strong>"이상입니다"</strong> 라고 입력하세요. 내 차례가 끝나고 AI 토론자의 입론으로 넘어갑니다.
              </span>
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              disabled={!canSend}
              placeholder={
                turnLocked
                  ? `현재 ${curPhase.team === 'pro' ? '찬성측' : '반대측'} 입론 순서입니다 (대기 중)`
                  : isRebuttalStage
                  ? '반박·질문·근거를 자유롭게 입력하세요 (Enter로 전송)'
                  : isOpeningStage && isMyTurn
                  ? '입론을 입력하세요. 마치면 "이상입니다" 라고 입력하면 됩니다.'
                  : `${myTeam === 'pro' ? '찬성' : '반대'}측 발언을 입력하세요 (Enter로 전송)`
              }
              className="flex-1 p-3 rounded-xl border text-sm outline-none transition-all focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--bg)',
                color: 'var(--ink)',
                borderColor: 'var(--line)',
              }}
            />
            <button
              type="submit"
              disabled={!canSend || !inputText.trim()}
              className="px-4 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-1.5 shadow transition-opacity disabled:opacity-40"
              style={{ backgroundColor: myTeam === 'pro' ? 'var(--pro)' : 'var(--con)' }}
            >
              <Send size={15} />
              <span className="hidden sm:inline">전송</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs px-1" style={{ color: 'var(--sub)' }}>
            <div className="flex items-center gap-1.5">
              <span>내 소속:</span>
              <span
                className="px-2 py-0.5 rounded-full font-bold text-white text-[11px]"
                style={{ backgroundColor: myTeam === 'pro' ? 'var(--pro)' : 'var(--con)' }}
              >
                {myTeam === 'pro' ? '찬성측' : '반대측'}
              </span>
              {turnLocked ? (
                <span style={{ color: 'var(--sub)' }}>○ 상대팀 입론 순서</span>
              ) : isRebuttalStage ? (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">● 자유 반론 (언제든 발언 가능)</span>
              ) : isOpeningStage && isMyTurn ? (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">● 입론 발언 가능</span>
              ) : (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">● 발언 가능</span>
              )}
            </div>

            <span className="text-[11px] text-red-500">
              * 비속어/비매너 3회 누적 시 즉시 실격패
            </span>
          </div>
        </form>

        {/* Host Phase Controls */}
        {isHost && (
          <div className="mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--line)' }}>
            <span className="text-xs font-semibold" style={{ color: 'var(--accent2)' }}>
              진행자(반장) 제어:
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onAdvancePhase}
                className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors hover:bg-black/5"
                style={{
                  borderColor: 'var(--line)',
                  color: 'var(--ink)',
                }}
              >
                <FastForward size={14} />
                <span>
                  {room.debateIndex >= DEBATE_PHASES.length - 1 ? '토론 종료 및 판결 요청' : '다음 순서로 넘기기'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
