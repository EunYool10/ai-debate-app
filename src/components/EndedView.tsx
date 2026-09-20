import React, { useState } from 'react';
import { Trophy, Award, Copy, Check, RotateCcw, MessageSquare, AlertCircle } from 'lucide-react';
import type { RoomData } from '../types';

interface EndedViewProps {
  room: RoomData;
  isHost: boolean;
  onRestartDebate: () => void;
  onLeave: () => void;
}

export const EndedView: React.FC<EndedViewProps> = ({
  room,
  isHost,
  onRestartDebate,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const isProWinner = room.winner === 'pro';

  const copyTranscript = () => {
    const text = (room.messages || [])
      .map(m => {
        if (m.sys) return `[안내] ${m.text}`;
        return `[${m.team === 'pro' ? '찬성' : '반대'}] ${m.senderName}: ${m.text}`;
      })
      .join('\n');

    const fullSummary = `[10분 토론 결과 보고서]\n주제: ${room.topic}\n승리: ${
      isProWinner ? '찬성측' : '반대측'
    } 승리\n\n[AI 재판관 판결문]\n${room.verdict || ''}\n\n[발언 기록]\n${text}`;

    navigator.clipboard.writeText(fullSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Winner Hero Card */}
      <div
        className="card rounded-2xl p-6 border text-center shadow-md overflow-hidden relative"
        style={{
          backgroundColor: 'var(--card)',
          borderColor: isProWinner ? 'var(--pro)' : 'var(--con)',
        }}
      >
        <div
          className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 shadow-inner"
          style={{
            backgroundColor: isProWinner ? 'var(--pro)' : 'var(--con)',
            color: '#fff',
          }}
        >
          <Trophy size={32} />
        </div>

        <span
          className="text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-1 inline-block"
          style={{ backgroundColor: 'var(--line)', color: 'var(--sub)' }}
        >
          최종 심사 결과
        </span>

        <h2
          className="text-3xl font-black mt-2 mb-2 tracking-tight"
          style={{ color: isProWinner ? 'var(--pro)' : 'var(--con)' }}
        >
          {isProWinner ? '찬성측' : '반대측'}의 승리!
        </h2>

        <p className="text-xs font-medium mb-4" style={{ color: 'var(--sub)' }}>
          주제: "{room.topic}"
        </p>

        {/* Verdict Box */}
        <div
          className="text-left rounded-xl p-4 border my-2"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--line)',
          }}
        >
          <div className="flex items-center gap-1.5 font-bold text-xs mb-2" style={{ color: 'var(--accent2)' }}>
            <Award size={15} />
            <span>AI 재판관 공식 판결문</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-normal" style={{ color: 'var(--ink)' }}>
            {room.verdict || '심사 판결문이 정리되었습니다.'}
          </p>
        </div>

        {/* Warning Penalty Notice */}
        <div className="flex items-center justify-center gap-4 text-xs font-medium mt-3" style={{ color: 'var(--sub)' }}>
          <span>찬성 누적 경고: {room.warnings.pro}/3</span>
          <span>·</span>
          <span>반대 누적 경고: {room.warnings.con}/3</span>
        </div>
      </div>

      {/* Transcript Review Card */}
      <div className="card rounded-2xl p-4 border shadow-sm" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--sub)' }}>
            <MessageSquare size={15} />
            <span>토론 전체 발언 기록 ({room.messages.filter(m => !m.sys).length}건)</span>
          </div>

          <button
            onClick={copyTranscript}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors hover:bg-black/5"
            style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
          >
            {copied ? <Check size={13} className="text-green-600" /> : <Copy size={13} />}
            <span>{copied ? '복사 완료' : '기록 전체 복사'}</span>
          </button>
        </div>

        <div
          className="flex flex-col gap-2 overflow-y-auto p-3 rounded-xl max-h-[260px] border"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
        >
          {room.messages.map((m, idx) => {
            if (m.sys) {
              return (
                <div key={idx} className="text-center text-[11px] font-semibold py-0.5" style={{ color: 'var(--danger)' }}>
                  {m.text}
                </div>
              );
            }
            const isPro = m.team === 'pro';
            return (
              <div key={idx} className={`flex flex-col text-xs ${isPro ? 'items-start' : 'items-end'}`}>
                <span className="text-[10px] mb-0.5 font-bold" style={{ color: isPro ? 'var(--pro)' : 'var(--con)' }}>
                  [{isPro ? '찬성' : '반대'}] {m.senderName}
                </span>
                <div
                  className="px-3 py-1.5 rounded-xl max-w-[85%] border leading-relaxed"
                  style={{
                    backgroundColor: isPro
                      ? 'color-mix(in srgb, var(--pro) 10%, var(--card))'
                      : 'color-mix(in srgb, var(--con) 10%, var(--card))',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }}
                >
                  {m.text}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          {isHost && (
            <button
              onClick={onRestartDebate}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-opacity"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <RotateCcw size={16} />
              <span>새로운 주제로 토론하기</span>
            </button>
          )}

          <button
            onClick={onLeave}
            className="py-3 px-4 rounded-xl font-semibold border transition-colors"
            style={{
              borderColor: 'var(--line)',
              backgroundColor: 'var(--bg)',
              color: 'var(--ink)',
            }}
          >
            방 나가기
          </button>
        </div>
      </div>
    </div>
  );
};
