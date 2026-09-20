import React from 'react';
import { Scale, Loader2 } from 'lucide-react';
import type { RoomData } from '../types';

interface JudgingViewProps {
  room: RoomData;
}

export const JudgingView: React.FC<JudgingViewProps> = ({ room }) => {
  return (
    <div className="card rounded-2xl p-8 border text-center shadow-sm flex flex-col items-center justify-center my-4" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-4 relative"
        style={{ backgroundColor: 'rgba(180, 83, 9, 0.12)' }}
      >
        <Scale size={32} style={{ color: 'var(--accent2)' }} />
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-600 animate-spin" />
      </div>

      <span className="text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full mb-2" style={{ backgroundColor: 'var(--line)', color: 'var(--accent2)' }}>
        AI 재판관 심사 중
      </span>

      <h2 className="text-xl font-black mb-2" style={{ color: 'var(--ink)' }}>
        토론이 종료되었습니다
      </h2>

      <p className="text-xs sm:text-sm max-w-md leading-relaxed mb-4" style={{ color: 'var(--sub)' }}>
        인공지능 재판관이 양측의 논리적 일관성, 근거의 구체성, 상대 반박 적절성, 발언 매너를 종합적으로 분석하고 있습니다...
      </p>

      <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--accent)' }}>
        <Loader2 size={14} className="animate-spin" />
        <span>판결문 생성 중 (Gemini AI)</span>
      </div>
    </div>
  );
};
