import React from 'react';
import { ThumbsUp, ThumbsDown, Users, Check, Play, Edit3, ArrowRight } from 'lucide-react';
import type { RoomData, Team } from '../types';

interface TeamSelectViewProps {
  room: RoomData;
  clientId: string;
  isHost: boolean;
  onSelectTeam: (team: Team) => void;
  onStartPrep: () => void;
  onEditTopic: () => void;
}

export const TeamSelectView: React.FC<TeamSelectViewProps> = ({
  room,
  clientId,
  isHost,
  onSelectTeam,
  onStartPrep,
  onEditTopic,
}) => {
  const participants = Object.entries(room.participants || {});
  const myParticipant = room.participants[clientId];
  const myTeam = myParticipant?.team;

  const proMembers = participants.filter(([, p]) => p.team === 'pro');
  const conMembers = participants.filter(([, p]) => p.team === 'con');
  const unassignedMembers = participants.filter(([, p]) => !p.team);

  const canStart = true;

  return (
    <div className="flex flex-col gap-5">
      {/* Topic Display Banner */}
      <div
        className="card rounded-2xl p-6 border shadow-sm text-center"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
      >
        <span
          className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full inline-block mb-2"
          style={{ backgroundColor: 'var(--line)', color: 'var(--accent2)' }}
        >
          확정된 토론 주제
        </span>
        <h2 className="text-xl sm:text-2xl font-black leading-snug my-2" style={{ color: 'var(--ink)' }}>
          "{room.topic}"
        </h2>
        <p className="text-xs sm:text-sm mt-2" style={{ color: 'var(--sub)' }}>
          주제를 확인한 후, 본인이 참여할 <strong>찬성 또는 반대</strong> 입장을 직접 선택하세요.
          <br />
          <span className="text-[11px] font-medium opacity-90 text-purple-600 dark:text-purple-300">
            🤖 내가 <strong>찬성</strong>을 고르면 AI 토론자가 <strong>반대</strong>로, <strong>반대</strong>를 고르면 AI가{' '}
            <strong>찬성</strong>으로 자동 배정됩니다. AI의 입장은 따로 고르지 않습니다.
          </span>
        </p>

        {isHost && (
          <button
            onClick={onEditTopic}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4"
            style={{ color: 'var(--sub)' }}
          >
            <Edit3 size={13} />
            <span>주제 수정하기</span>
          </button>
        )}
      </div>

      {/* Team Selection Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Pro Card */}
        <div
          className={`card rounded-2xl p-5 border flex flex-col justify-between transition-all ${
            myTeam === 'pro' ? 'ring-2 shadow-md' : 'shadow-sm'
          }`}
          style={{
            backgroundColor: 'var(--card)',
            borderColor: myTeam === 'pro' ? 'var(--pro)' : 'var(--line)',
            boxShadow: myTeam === 'pro' ? '0 0 0 2px var(--pro)' : undefined,
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--pro)' }}
                >
                  <ThumbsUp size={16} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold" style={{ color: 'var(--pro)' }}>
                    찬성팀
                  </h3>
                  <span className="text-xs" style={{ color: 'var(--sub)' }}>
                    주제에 찬성하는 입장 ({proMembers.length}명)
                  </span>
                </div>
              </div>
            </div>

            {/* Member List */}
            <div
              className="p-3 rounded-xl min-h-[120px] max-h-[180px] overflow-y-auto flex flex-col gap-1.5 border mb-4"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
            >
              {proMembers.length === 0 ? (
                <div className="m-auto text-xs py-4" style={{ color: 'var(--sub)' }}>
                  아직 찬성팀을 선택한 참가자가 없습니다.
                </div>
              ) : (
                proMembers.map(([id, p]) => (
                  <div key={id} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg">
                    <span className="font-semibold flex items-center gap-1.5">
                      {p.name}
                      {p.isHost && <span className="text-[10px] text-amber-600 font-bold">👑반장</span>}
                      {p.isAI && (
                        <span className="text-[10px] bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 font-bold px-1.5 py-0.5 rounded">
                          🤖 AI 상대
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {id === clientId && (
                        <span className="text-[11px] font-bold px-1.5 py-0.2 rounded" style={{ backgroundColor: 'var(--line)' }}>
                          나
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTeam('pro')}
            className={`w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              myTeam === 'pro'
                ? 'text-white shadow-md'
                : 'border hover:bg-black/5 text-neutral-700 dark:text-neutral-200'
            }`}
            style={{
              backgroundColor: myTeam === 'pro' ? 'var(--pro)' : 'transparent',
              borderColor: 'var(--pro)',
            }}
          >
            {myTeam === 'pro' ? (
              <>
                <Check size={16} />
                <span>✓ 찬성팀 선택 완료</span>
              </>
            ) : (
              <span>찬성팀으로 참여하기</span>
            )}
          </button>
        </div>

        {/* Con Card */}
        <div
          className={`card rounded-2xl p-5 border flex flex-col justify-between transition-all ${
            myTeam === 'con' ? 'ring-2 shadow-md' : 'shadow-sm'
          }`}
          style={{
            backgroundColor: 'var(--card)',
            borderColor: myTeam === 'con' ? 'var(--con)' : 'var(--line)',
            boxShadow: myTeam === 'con' ? '0 0 0 2px var(--con)' : undefined,
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: 'var(--con)' }}
                >
                  <ThumbsDown size={16} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold" style={{ color: 'var(--con)' }}>
                    반대팀
                  </h3>
                  <span className="text-xs" style={{ color: 'var(--sub)' }}>
                    주제에 반대하는 입장 ({conMembers.length}명)
                  </span>
                </div>
              </div>
            </div>

            {/* Member List */}
            <div
              className="p-3 rounded-xl min-h-[120px] max-h-[180px] overflow-y-auto flex flex-col gap-1.5 border mb-4"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
            >
              {conMembers.length === 0 ? (
                <div className="m-auto text-xs py-4" style={{ color: 'var(--sub)' }}>
                  아직 반대팀을 선택한 참가자가 없습니다.
                </div>
              ) : (
                conMembers.map(([id, p]) => (
                  <div key={id} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg">
                    <span className="font-semibold flex items-center gap-1.5">
                      {p.name}
                      {p.isHost && <span className="text-[10px] text-amber-600 font-bold">👑반장</span>}
                      {p.isAI && (
                        <span className="text-[10px] bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 font-bold px-1.5 py-0.5 rounded">
                          🤖 AI 상대
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {id === clientId && (
                        <span className="text-[11px] font-bold px-1.5 py-0.2 rounded" style={{ backgroundColor: 'var(--line)' }}>
                          나
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTeam('con')}
            className={`w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              myTeam === 'con'
                ? 'text-white shadow-md'
                : 'border hover:bg-black/5 text-neutral-700 dark:text-neutral-200'
            }`}
            style={{
              backgroundColor: myTeam === 'con' ? 'var(--con)' : 'transparent',
              borderColor: 'var(--con)',
            }}
          >
            {myTeam === 'con' ? (
              <>
                <Check size={16} />
                <span>✓ 반대팀 선택 완료</span>
              </>
            ) : (
              <span>반대팀으로 참여하기</span>
            )}
          </button>
        </div>
      </div>

      {/* Unassigned notice */}
      {unassignedMembers.length > 0 && (
        <div
          className="p-3.5 rounded-xl border text-xs flex items-center justify-between"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}
        >
          <div className="flex items-center gap-2">
            <Users size={15} style={{ color: 'var(--accent2)' }} />
            <span>
              아직 입장을 정하지 않은 참가자:{' '}
              <strong>{unassignedMembers.map(([, p]) => p.name).join(', ')}</strong> ({unassignedMembers.length}명)
            </span>
          </div>
          <span className="text-[11px]" style={{ color: 'var(--sub)' }}>
            시작 시 자동 배정
          </span>
        </div>
      )}

      {/* Host proceed button */}
      {isHost ? (
        <div className="card rounded-2xl p-5 border text-center shadow-sm" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
          <button
            type="button"
            onClick={onStartPrep}
            disabled={!canStart}
            className="w-full py-3.5 px-6 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-opacity disabled:opacity-40 text-sm sm:text-base"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Play size={18} />
            <span>팀 확정 및 10분 자료 조사 시작</span>
            <ArrowRight size={18} />
          </button>
          <p className="text-xs mt-2" style={{ color: 'var(--sub)' }}>
            버튼을 누르면 팀이 확정되고 10분의 자료 조사 및 입론 준비 타이머가 시작됩니다.
          </p>
        </div>
      ) : (
        <div className="p-4 rounded-xl text-center border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
          <p className="text-xs" style={{ color: 'var(--sub)' }}>
            반장이 팀 선택을 확인하고 10분 자료 조사 단계를 시작할 때까지 잠시만 기다려주세요.
          </p>
        </div>
      )}
    </div>
  );
};
