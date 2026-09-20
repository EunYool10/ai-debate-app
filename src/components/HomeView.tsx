import React, { useState } from 'react';
import { PlusCircle, LogIn, ArrowRight, User, Clock, ShieldAlert, Sparkles, Scale } from 'lucide-react';

interface HomeViewProps {
  userName: string;
  onUpdateUserName: (name: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  onUpdateUserName,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [showJoinBox, setShowJoinBox] = useState(false);
  const [code, setCode] = useState('');
  const [nameInput, setNameInput] = useState(userName || '');

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      onJoinRoom(code.trim().toUpperCase());
    }
  };

  const handleNameBlur = () => {
    if (nameInput.trim()) {
      onUpdateUserName(nameInput.trim());
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-lg mx-auto">
      {/* Title & Introduction */}
      <div className="text-center">
        <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center justify-center gap-2">
          <span>⏱️</span>
          <span>10분 토론</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--sub)' }}>
          방을 만들거나, 반장이 알려준 코드로 참가하여 공정하고 깊이 있는 토론을 시작하세요.
        </p>
      </div>

      {/* Main Action Card */}
      <div
        className="card rounded-2xl p-6 border shadow-sm"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        {/* Nickname field */}
        <div className="mb-5 text-left">
          <label className="text-xs font-bold block mb-1.5 flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
            <User size={14} style={{ color: 'var(--accent2)' }} />
            <span>내 이름 (닉네임)</span>
          </label>
          <input
            type="text"
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onBlur={handleNameBlur}
            placeholder="토론에서 사용할 이름 (예: 김철수, 1조 반장)"
            maxLength={12}
            className="w-full p-3 rounded-xl border text-sm outline-none transition-all focus:ring-2"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--ink)',
              borderColor: 'var(--line)',
            }}
          />
        </div>

        {/* Create / Join Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => {
              if (nameInput.trim()) onUpdateUserName(nameInput.trim());
              onCreateRoom();
            }}
            className="flex-1 py-3.5 px-5 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-transform hover:scale-[1.01] active:scale-[0.99]"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <PlusCircle size={18} />
            <span>새 토론방 생성</span>
          </button>

          <button
            type="button"
            onClick={() => setShowJoinBox(!showJoinBox)}
            className="flex-1 py-3.5 px-5 rounded-xl font-bold flex items-center justify-center gap-2 border transition-colors hover:bg-black/5"
            style={{
              borderColor: 'var(--line)',
              backgroundColor: 'transparent',
              color: 'var(--ink)',
            }}
          >
            <LogIn size={18} />
            <span>방 코드로 참가</span>
          </button>
        </div>

        {/* Collapsible Join Box */}
        {showJoinBox && (
          <form onSubmit={handleJoin} className="mt-5 pt-4 border-t text-left flex flex-col gap-2.5" style={{ borderColor: 'var(--line)' }}>
            <label className="text-xs font-bold block" style={{ color: 'var(--sub)' }}>
              5자리 방 코드 입력:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="예: AB3XZ"
                maxLength={6}
                className="flex-1 p-3 rounded-xl border text-center font-mono font-bold tracking-widest text-base outline-none uppercase"
                style={{
                  backgroundColor: 'var(--bg)',
                  color: 'var(--ink)',
                  borderColor: 'var(--line)',
                }}
                autoFocus
              />
              <button
                type="submit"
                disabled={!code.trim()}
                className="px-5 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-1.5 shadow transition-opacity disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent2)' }}
              >
                <span>참가</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Rules / Workflow Info */}
      <div
        className="card rounded-2xl p-5 border text-left"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        <span className="text-xs font-bold uppercase tracking-wider block mb-3" style={{ color: 'var(--sub)' }}>
          10분 토론 진행 순서
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: 'var(--accent2)' }}>
              <Clock size={14} />
              <span>1. 10분 자료 조사</span>
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--sub)' }}>
              주제 확정 후 Gemini AI의 핵심 논거 요약과 함께 10분간 입론을 준비합니다.
            </p>
          </div>

          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: 'var(--accent)' }}>
              <Sparkles size={14} />
              <span>2. 입론 & 반론 (턴제)</span>
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--sub)' }}>
              입론(각 2분)과 반론(각 5분) 순서대로 정해진 팀만 실시간 발언합니다.
            </p>
          </div>

          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: 'var(--danger)' }}>
              <ShieldAlert size={14} />
              <span>3. 비속어 필터 & 실격</span>
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--sub)' }}>
              부적절한 언어 감지 시 경고가 누적되며 3회 경고 시 즉시 실격패 처리됩니다.
            </p>
          </div>

          <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: 'var(--pro)' }}>
              <Scale size={14} />
              <span>4. AI 재판관 공식 판결</span>
            </div>
            <p className="leading-relaxed" style={{ color: 'var(--sub)' }}>
              토론 종료 후 AI가 전체 발언 기록을 심사하여 승리팀과 판결문을 공표합니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
