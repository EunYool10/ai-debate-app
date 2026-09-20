import React from 'react';
import { Sun, Moon, LogOut } from 'lucide-react';

interface HeaderProps {
  roomCode: string | null;
  isHost: boolean;
  onLeave?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ roomCode, isHost, onLeave }) => {
  const [isDark, setIsDark] = React.useState(() => {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  });

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('debate_theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('debate_theme', 'light');
    }
  };

  React.useEffect(() => {
    const saved = localStorage.getItem('debate_theme');
    if (saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      setIsDark(true);
    } else if (saved === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      setIsDark(false);
    }
  }, []);

  return (
    <header className="flex items-center justify-between py-4 border-b mb-6" style={{ borderColor: 'var(--line)' }}>
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold tracking-tight m-0 flex items-center gap-2">
          <span>⏱️</span>
          <span>10분 토론</span>
        </h1>
        {roomCode && (
          <div className="flex items-center gap-2">
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wider"
              style={{ backgroundColor: 'var(--line)', color: 'var(--ink)' }}
            >
              방코드: <span style={{ color: 'var(--accent2)' }}>{roomCode}</span>
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: isHost ? 'var(--accent)' : 'var(--line)',
                color: isHost ? '#fff' : 'var(--sub)',
              }}
            >
              {isHost ? '👑 반장(진행자)' : '참가자'}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg transition-colors"
          style={{ border: '1px solid var(--line)', color: 'var(--ink)', backgroundColor: 'transparent' }}
          title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {roomCode && onLeave && (
          <button
            onClick={onLeave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
            style={{
              border: '1px solid var(--line)',
              backgroundColor: 'transparent',
              color: 'var(--danger)',
            }}
            title="토론방 나가기"
          >
            <LogOut size={14} />
            <span>방 나가기</span>
          </button>
        )}
      </div>
    </header>
  );
};
