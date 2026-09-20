import React, { useState, useEffect } from 'react';
import { Clock, BookOpen, Sparkles, Play, StickyNote, AlertCircle, Bot, Send, Newspaper, ExternalLink, ShieldCheck, ShieldAlert, Layers, ChevronLeft, ChevronRight, FileText, Dices, RefreshCw } from 'lucide-react';
import type { RoomData, Team, NewsArticle } from '../types';
import { fmtTime } from '../utils';

interface PrepViewProps {
  room: RoomData;
  clientId?: string;
  isHost: boolean;
  onStartDebate: () => void;
}

export const PrepView: React.FC<PrepViewProps> = ({ room, clientId, isHost, onStartDebate }) => {
  const [remainSec, setRemainSec] = useState(() => {
    if (!room.prepEndAt) return 600;
    return Math.max(0, (room.prepEndAt - Date.now()) / 1000);
  });

  const [prepQuestions, setPrepQuestions] = useState<Array<{ q: string; a: string; time: number }>>([]);
  const [askInput, setAskInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (room.prepEndAt) {
        const diff = (room.prepEndAt - Date.now()) / 1000;
        const currentSec = Math.max(0, diff);
        setRemainSec(currentSec);
        if (currentSec <= 0 && isHost) {
          onStartDebate();
        }
      }
    }, 500);

    return () => clearInterval(timer);
  }, [room.prepEndAt, isHost, onStartDebate]);

  // Progress percentage (out of 10 min = 600s)
  const percent = Math.min(100, Math.max(0, (1 - remainSec / 600) * 100));

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = askInput.trim();
    if (!cleanQ || isAsking) return;
    setAskInput('');
    setIsAsking(true);

    try {
      const res = await fetch(`/api/rooms/${room.code}/prep-ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, question: cleanQ }),
      });
      if (res.ok) {
        const data = await res.json();
        setPrepQuestions(prev => [...prev, { q: cleanQ, a: data.answer, time: Date.now() }]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAsking(false);
    }
  };

  const myParticipant = clientId ? room.participants[clientId] : null;
  const myTeam = myParticipant?.team;

  // Active page for the 6-page news article reader (0-indexed, 0 to 5)
  const [activeArticlePage, setActiveArticlePage] = useState(0);

  // Raw news articles from room (comprehensive / neutral / background articles)
  const rawArticles = room.newsArticles || [];
  const [isShuffling, setIsShuffling] = useState(false);

  const handleShuffleArticles = async () => {
    if (isShuffling) return;
    setIsShuffling(true);
    try {
      await fetch(`/api/rooms/${room.code}/shuffle-articles`, { method: 'POST' });
      setActiveArticlePage(0);
    } catch (err) {
      console.error(err);
    } finally {
      setIsShuffling(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Main Timer Card */}
      <div className="card rounded-2xl p-6 border text-center shadow-sm" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
        <div className="flex items-center justify-center gap-1.5 font-bold text-sm tracking-wide mb-1" style={{ color: 'var(--accent2)' }}>
          <Clock size={16} />
          <span>10분 자료 조사 및 입론 준비 시간</span>
        </div>

        {/* Big tabular timer */}
        <div className="text-5xl font-black my-2 font-mono tracking-wider tabular-nums" style={{ color: 'var(--ink)' }}>
          {fmtTime(remainSec)}
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 rounded-full overflow-hidden my-3" style={{ backgroundColor: 'var(--line)' }}>
          <div
            className="h-full transition-all duration-500 rounded-full"
            style={{ width: `${percent}%`, backgroundColor: 'var(--accent2)' }}
          />
        </div>

        {/* Topic Title */}
        <div className="p-3.5 rounded-xl my-3 text-left border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
          <span className="text-xs font-semibold block mb-1" style={{ color: 'var(--sub)' }}>
            토론 주제
          </span>
          <h2 className="text-base font-extrabold leading-snug mb-3" style={{ color: 'var(--ink)' }}>
            "{room.topic}"
          </h2>

          {/* Teams Summary */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t text-xs" style={{ borderColor: 'var(--line)' }}>
            <div
              className="p-2.5 rounded-lg border transition-all"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--pro) 10%, transparent)',
                borderColor: myTeam === 'pro' ? 'var(--pro)' : 'transparent',
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold flex items-center gap-1" style={{ color: 'var(--pro)' }}>
                  <ShieldCheck size={14} />
                  <span>찬성측 ({Object.values(room.participants || {}).filter(p => p.team === 'pro').length}명)</span>
                </span>
                {myTeam === 'pro' && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: 'var(--pro)' }}>
                    나의 소속팀
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight block" style={{ color: 'var(--ink)' }}>
                {Object.values(room.participants || {})
                  .filter(p => p.team === 'pro')
                  .map(p => p.name)
                  .join(', ') || '없음'}
              </span>
            </div>

            <div
              className="p-2.5 rounded-lg border transition-all"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--con) 10%, transparent)',
                borderColor: myTeam === 'con' ? 'var(--con)' : 'transparent',
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold flex items-center gap-1" style={{ color: 'var(--con)' }}>
                  <ShieldAlert size={14} />
                  <span>반대측 ({Object.values(room.participants || {}).filter(p => p.team === 'con').length}명)</span>
                </span>
                {myTeam === 'con' && (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: 'var(--con)' }}>
                    나의 소속팀
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight block" style={{ color: 'var(--ink)' }}>
                {Object.values(room.participants || {})
                  .filter(p => p.team === 'con')
                  .map(p => p.name)
                  .join(', ') || '없음'}
              </span>
            </div>
          </div>
        </div>

        {/* 1. Real News Articles Box: 10-Page Interactive News Reader (100개 기사 풀 중 10개 랜덤 선별) */}
        <div className="text-left rounded-xl p-4 border mt-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
          {/* Header & Page Controller */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                <BookOpen size={16} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-extrabold text-xs" style={{ color: 'var(--ink)' }}>
                  <span>실제 뉴스 기사 자료실</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded text-white" style={{ backgroundColor: 'var(--accent)' }}>
                    총 {Math.max(1, rawArticles.length)}페이지 중 {activeArticlePage + 1}페이지
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border hidden sm:inline-flex items-center gap-1" style={{ borderColor: 'var(--line)', color: 'var(--sub)' }}>
                    <Dices size={10} />
                    100개 기사 풀에서 10개 랜덤 추출
                  </span>
                </div>
                <span className="text-[10px] block" style={{ color: 'var(--sub)' }}>
                  방 생성 시 100개의 다각도 기사 중 10편이 무작위 선정되어 매번 새로운 보도와 근거를 확인하실 수 있습니다
                </span>
              </div>
            </div>

            {/* Reshuffle 10 Random Articles & 1 ~ 10 Page Navigation Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleShuffleArticles}
                disabled={isShuffling}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-md border transition-all hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                title="100개 기사 풀에서 다른 10개 기사로 즉시 다시 랜덤 추출하기"
              >
                <RefreshCw size={12} className={isShuffling ? 'animate-spin' : ''} />
                <span className="text-[11px]">100개 중 다른 10개 뽑기</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveArticlePage(prev => Math.max(0, prev - 1))}
                  disabled={activeArticlePage === 0}
                  className="p-1.5 rounded-md border disabled:opacity-30 transition-colors"
                  style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                  title="이전 기사 페이지"
                >
                  <ChevronLeft size={14} />
                </button>

                {rawArticles.slice(0, 10).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveArticlePage(idx)}
                    className="w-7 h-7 rounded-md text-xs font-bold transition-all flex items-center justify-center border"
                    style={{
                      backgroundColor: activeArticlePage === idx ? 'var(--accent)' : 'var(--card)',
                      color: activeArticlePage === idx ? '#ffffff' : 'var(--ink)',
                      borderColor: activeArticlePage === idx ? 'var(--accent)' : 'var(--line)',
                      boxShadow: activeArticlePage === idx ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setActiveArticlePage(prev => Math.min(Math.min(9, rawArticles.length - 1), prev + 1))}
                  disabled={activeArticlePage >= Math.min(9, rawArticles.length - 1)}
                  className="p-1.5 rounded-md border disabled:opacity-30 transition-colors"
                  style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                  title="다음 기사 페이지"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Active Article Full Page View */}
          {rawArticles.length > 0 && rawArticles[activeArticlePage] ? (
            (() => {
              const currentArticle = rawArticles[activeArticlePage];
              const directUrl = currentArticle.url && (currentArticle.url.includes('search') || currentArticle.url.includes('/'))
                ? currentArticle.url
                : `https://search.daum.net/search?w=news&q=${encodeURIComponent(`${room.topic} ${currentArticle.title}`)}`;

              return (
                <div
                  className="p-4 rounded-xl border flex flex-col gap-3 shadow-xs"
                  style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
                >
                  {/* Article Meta Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-extrabold px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        제{activeArticlePage + 1}면 종합/현황 기사
                      </span>
                      <span className="text-xs font-bold" style={{ color: 'var(--ink)' }}>
                        {currentArticle.source}
                      </span>
                      {currentArticle.date && (
                        <span className="text-[11px]" style={{ color: 'var(--sub)' }}>
                          · {currentArticle.date}
                        </span>
                      )}
                    </div>

                    <a
                      href={directUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-[11px] font-bold flex items-center gap-1 hover:underline px-2.5 py-1 rounded transition-colors"
                      style={{ color: 'var(--accent)', backgroundColor: 'color-mix(in srgb, var(--accent) 8%, transparent)' }}
                      title="해당 기사 포털 검색 및 원문 확인"
                    >
                      <span>기사 출처 확인</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>

                  {/* Headline */}
                  <h3 className="text-sm md:text-base font-extrabold leading-snug border-b pb-2" style={{ color: 'var(--ink)', borderColor: 'var(--line)' }}>
                    {currentArticle.title}
                  </h3>

                  {/* Key summary callout */}
                  <div
                    className="p-3 rounded-lg text-xs leading-relaxed font-semibold border"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--accent) 6%, var(--bg))',
                      borderColor: 'color-mix(in srgb, var(--accent) 20%, transparent)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span className="font-bold block mb-1 text-[11px]" style={{ color: 'var(--accent)' }}>
                      📌 핵심 보도 요약
                    </span>
                    {currentArticle.snippet}
                  </div>

                  {/* Full Article Content Body with generous readable line-height */}
                  <div className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap pt-1.5 space-y-2" style={{ color: 'var(--ink)' }}>
                    {currentArticle.content || currentArticle.snippet}
                  </div>

                  {/* Bottom Navigation between Pages */}
                  <div className="flex items-center justify-between pt-3 border-t mt-2 text-xs font-semibold" style={{ borderColor: 'var(--line)' }}>
                    <button
                      type="button"
                      onClick={() => setActiveArticlePage(prev => Math.max(0, prev - 1))}
                      disabled={activeArticlePage === 0}
                      className="flex items-center gap-1 px-3 py-1.5 rounded border disabled:opacity-30 transition-colors"
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                    >
                      <ChevronLeft size={13} />
                      <span>이전 기사 ({activeArticlePage}P)</span>
                    </button>

                    <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--sub)' }}>
                      <span>기사 {activeArticlePage + 1} / {Math.min(10, rawArticles.length)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveArticlePage(prev => Math.min(Math.min(9, rawArticles.length - 1), prev + 1))}
                      disabled={activeArticlePage >= Math.min(9, rawArticles.length - 1)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded border disabled:opacity-30 transition-colors"
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)', color: 'var(--ink)' }}
                    >
                      <span>다음 기사 ({activeArticlePage + 2}P)</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="py-6 text-center text-xs" style={{ color: 'var(--sub)' }}>
              주제에 맞춘 최신 뉴스 기사 10편을 수집·작성하고 있습니다...
            </div>
          )}
        </div>

        {/* 2. AI Briefing Box: Strictly filtered by User's Team (내 팀 의견만 전용 표시) */}
        <div className="text-left rounded-xl p-4 border mt-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
              <Sparkles size={14} />
              <span>
                {myTeam === 'pro'
                  ? '🔵 찬성측 전용 핵심 논거 & 뉴스 브리핑 (내 팀 맞춤형)'
                  : myTeam === 'con'
                  ? '🔴 반대측 전용 핵심 논거 & 뉴스 브리핑 (내 팀 맞춤형)'
                  : 'AI 토론 코치 핵심 배경 & 전체 논거 브리핑'}
              </span>
            </span>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
              style={{
                backgroundColor: myTeam === 'pro' ? 'var(--pro)' : myTeam === 'con' ? 'var(--con)' : 'var(--accent)',
              }}
            >
              {myTeam === 'pro' ? '찬성팀 시점' : myTeam === 'con' ? '반대팀 시점' : '전체 보기'}
            </span>
          </div>

          {/* Social Background / Common briefing */}
          {room.brief && (
            <div className="p-3 rounded-lg border mb-3 text-xs leading-relaxed whitespace-pre-wrap" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }}>
              {room.brief}
            </div>
          )}

          {/* Team-specific arguments */}
          {myTeam === 'pro' ? (
            <div className="p-3.5 rounded-lg border text-xs leading-relaxed whitespace-pre-wrap font-medium" style={{ backgroundColor: 'color-mix(in srgb, var(--pro) 8%, var(--card))', borderColor: 'color-mix(in srgb, var(--pro) 30%, transparent)', color: 'var(--ink)' }}>
              {room.proBrief || '찬성 논거를 분석 중입니다...'}
            </div>
          ) : myTeam === 'con' ? (
            <div className="p-3.5 rounded-lg border text-xs leading-relaxed whitespace-pre-wrap font-medium" style={{ backgroundColor: 'color-mix(in srgb, var(--con) 8%, var(--card))', borderColor: 'color-mix(in srgb, var(--con) 30%, transparent)', color: 'var(--ink)' }}>
              {room.conBrief || '반대 논거를 분석 중입니다...'}
            </div>
          ) : (
            // If user hasn't selected a team or is observer
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg border text-xs leading-relaxed whitespace-pre-wrap" style={{ backgroundColor: 'color-mix(in srgb, var(--pro) 8%, var(--card))', borderColor: 'color-mix(in srgb, var(--pro) 20%, transparent)', color: 'var(--ink)' }}>
                {room.proBrief || '찬성 논거 생성 중...'}
              </div>
              <div className="p-3 rounded-lg border text-xs leading-relaxed whitespace-pre-wrap" style={{ backgroundColor: 'color-mix(in srgb, var(--con) 8%, var(--card))', borderColor: 'color-mix(in srgb, var(--con) 20%, transparent)', color: 'var(--ink)' }}>
                {room.conBrief || '반대 논거 생성 중...'}
              </div>
            </div>
          )}
        </div>

        {/* 3. Interactive AI Coach Q&A Box */}
        <div className="text-left rounded-xl p-4 border mt-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--line)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--accent2)' }}>
              <Bot size={15} />
              <span>
                AI 토론 코치와 1:1 비밀 전략 상담 ({myTeam === 'pro' ? '찬성팀 전용' : myTeam === 'con' ? '반대팀 전용' : '입장 선택 필요'})
              </span>
            </span>
            {myTeam && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: myTeam === 'pro' ? 'var(--pro)' : 'var(--con)' }}
              >
                {myTeam === 'pro' ? '찬성측 1:1 상담' : '반대측 1:1 상담'}
              </span>
            )}
          </div>

          {prepQuestions.length > 0 && (
            <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto mb-3 p-2.5 rounded-lg border text-xs" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
              {prepQuestions.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-1 border-b pb-2 last:border-b-0 last:pb-0" style={{ borderColor: 'var(--line)' }}>
                  <div className="font-bold flex items-center gap-1" style={{ color: 'var(--ink)' }}>
                    <span>Q.</span> {item.q}
                  </div>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--sub)' }}>
                    <span className="font-semibold text-purple-600 dark:text-purple-400">코치 답변:</span> {item.a}
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              type="text"
              value={askInput}
              onChange={e => setAskInput(e.target.value)}
              disabled={isAsking}
              placeholder={myTeam === 'pro' ? "예: '찬성 입론 첫 문장 기사 인용법 알려줘', '반대측 예상 반박 대비법'" : "예: '반대 입론에서 상대측 약점 파고드는 법', '실제 부작용 기사 인용 팁'"}
              className="flex-1 p-2.5 rounded-xl border text-xs outline-none focus:ring-1"
              style={{ backgroundColor: 'var(--card)', color: 'var(--ink)', borderColor: 'var(--line)' }}
            />
            <button
              type="submit"
              disabled={isAsking || !askInput.trim()}
              className="px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1 shrink-0 transition-opacity disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent2)' }}
            >
              {isAsking ? (
                <span className="animate-spin text-xs">⏳</span>
              ) : (
                <Send size={13} />
              )}
              <span>코치에게 질문</span>
            </button>
          </form>
        </div>

        {/* Notepad tip */}
        <div className="flex items-center gap-2 p-3 rounded-xl mt-4 text-xs text-left" style={{ backgroundColor: 'var(--bg)', color: 'var(--sub)' }}>
          <StickyNote size={16} className="shrink-0" style={{ color: 'var(--accent2)' }} />
          <span>
            우측 하단 <strong>📝 버튼</strong>으로 메모장을 띄워 실제 뉴스 기사 통계와 핵심 논거를 정리하세요. 메모는 다음 본 토론 단계에서도 그대로 유지됩니다.
          </span>
        </div>

        {/* Host action button */}
        {isHost && (
          <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--line)' }}>
            <button
              onClick={onStartDebate}
              className="w-full py-3 px-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-opacity"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Play size={16} />
              <span>준비 완료 (토론 바로 시작하기)</span>
            </button>
            <p className="text-xs mt-2" style={{ color: 'var(--sub)' }}>
              양측 준비가 일찍 끝났다면 타이머를 기다리지 않고 바로 토론을 시작할 수 있습니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
