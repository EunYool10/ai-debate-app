import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, Play, Users, ArrowRight } from 'lucide-react';
import type { RoomData } from '../types';

interface LobbyViewProps {
  room: RoomData;
  clientId: string;
  isHost: boolean;
  onStartTopic: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  room,
  clientId,
  isHost,
  onStartTopic,
}) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}${window.location.pathname}?code=${room.code}`;
  const participants = Object.entries(room.participants || {});

  const copyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-5">
      <div
        className="card rounded-2xl p-6 border text-center shadow-sm"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        {isHost ? (
          <div>
            <span
              className="text-xs font-semibold tracking-wide uppercase px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--line)', color: 'var(--sub)' }}
            >
              참가자 모집 중 (방 코드)
            </span>
            <div className="flex items-center justify-center gap-3 my-3">
              <span className="text-4xl font-extrabold tracking-widest font-mono" style={{ color: 'var(--accent2)' }}>
                {room.code}
              </span>
              <button
                onClick={copyCode}
                className="p-2 rounded-lg transition-colors border"
                style={{ borderColor: 'var(--line)', color: 'var(--ink)', backgroundColor: 'transparent' }}
                title="방 코드 복사"
              >
                {copied ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
              </button>
            </div>

            {/* QR Code */}
            <div className="my-5 flex flex-col items-center justify-center">
              <div className="p-3 bg-white rounded-xl shadow-sm border border-neutral-200 inline-block">
                <QRCodeSVG value={shareUrl} size={150} level="M" />
              </div>
              <p className="text-xs mt-3" style={{ color: 'var(--sub)' }}>
                스마트폰 카메라로 QR 코드를 스캔하거나 링크로 참가자를 모으세요.
              </p>
              <button
                onClick={copyShareLink}
                className="mt-2 text-xs font-semibold underline underline-offset-4"
                style={{ color: 'var(--accent)' }}
              >
                초대 링크 전체 복사
              </button>
            </div>
          </div>
        ) : (
          <div className="py-6">
            <div
              className="w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-3 animate-pulse"
              style={{ backgroundColor: 'var(--line)' }}
            >
              <Users size={24} style={{ color: 'var(--accent2)' }} />
            </div>
            <h2 className="text-lg font-bold mb-1">참가자를 모으는 중입니다</h2>
            <p className="text-xs" style={{ color: 'var(--sub)' }}>
              반장이 토론 주제를 선정한 후 참가자들이 찬성/반대를 직접 선택하게 됩니다.
            </p>
          </div>
        )}

        {/* Participant List */}
        <div className="mt-4 text-left">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold" style={{ color: 'var(--sub)' }}>
              참가자 명단 ({participants.length}명 대기 중)
            </span>
            <span className="text-xs text-emerald-600 font-semibold">
              바로 시작 가능
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {participants.map(([id, p]) => {
              const isMe = id === clientId;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--line)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{p.name}</span>
                    {p.isHost && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        👑 반장
                      </span>
                    )}
                    {isMe && (
                      <span
                        className="pill text-xs px-2 py-0.5 rounded-full font-bold"
                        style={{ backgroundColor: 'var(--line)', color: 'var(--ink)' }}
                      >
                        나
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium" style={{ color: 'var(--sub)' }}>
                      대기 중
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Host action buttons */}
        {isHost && (
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onStartTopic}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-transform hover:scale-[1.01] active:scale-[0.99]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Play size={18} />
              <span>시작 (토론 시작하기)</span>
              <ArrowRight size={18} />
            </button>
            <p className="text-xs" style={{ color: 'var(--sub)' }}>
              혼자서도 바로 연습 가능하며, 참가자가 들어오면 언제든 <strong>시작</strong> 버튼을 눌러 다음 단계로 진행할 수 있습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
