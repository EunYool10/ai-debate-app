import React, { useState, useEffect, useRef } from 'react';
import type { RoomData, Team } from './types';
import { getClientId, getClientName, setClientName } from './utils';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { TopicInputView } from './components/TopicInputView';
import { TeamSelectView } from './components/TeamSelectView';
import { PrepView } from './components/PrepView';
import { DebateView } from './components/DebateView';
import { JudgingView } from './components/JudgingView';
import { EndedView } from './components/EndedView';
import { Notepad } from './components/Notepad';

export default function App() {
  const [clientId] = useState<string>(() => getClientId());
  const [userName, setUserName] = useState<string>(() => getClientName() || '');
  const [room, setRoom] = useState<RoomData | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);

  const showError = (msg: string) => {
    setErrorBanner(msg);
    setTimeout(() => setErrorBanner(null), 4000);
  };

  const handleUpdateUserName = (name: string) => {
    setUserName(name);
    setClientName(name);
  };

  // Subscribe to room updates via SSE & fallback polling
  const subscribeRoom = (code: string) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    try {
      const es = new EventSource(`/api/rooms/${code}/stream`);
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setRoom(data);
          if (data.host === clientId) {
            setIsHost(true);
          }
        } catch (e) {
          console.error('SSE parse error:', e);
        }
      };

      es.onerror = () => {
        // SSE reconnects automatically or fallback polling catches up
      };

      eventSourceRef.current = es;
    } catch (e) {
      console.error('SSE setup error:', e);
    }
  };

  // Fallback Polling interval to ensure state consistency
  useEffect(() => {
    if (!roomCode) return;

    const fetchLatest = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomCode}`);
        if (res.ok) {
          const data = await res.json();
          setRoom(data);
          if (data.host === clientId) {
            setIsHost(true);
          }
        }
      } catch {
        // ignore
      }
    };

    fetchLatest();
    const interval = setInterval(fetchLatest, 2500);
    return () => clearInterval(interval);
  }, [roomCode, clientId]);

  // Initial boot: check saved session or URL ?code=
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('code');
    const savedCode = localStorage.getItem('debate_room');
    const savedRole = localStorage.getItem('debate_role');

    if (urlCode && !savedCode) {
      joinRoom(urlCode.toUpperCase());
    } else if (savedCode) {
      setRoomCode(savedCode);
      setIsHost(savedRole === 'host');
      subscribeRoom(savedCode);
    }
  }, []);

  const createRoom = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hostId: clientId,
          hostName: userName || '진행자(반장)',
        }),
      });

      if (!res.ok) throw new Error('방 생성 실패');
      const data: RoomData = await res.json();
      setRoom(data);
      setRoomCode(data.code);
      setIsHost(true);
      localStorage.setItem('debate_room', data.code);
      localStorage.setItem('debate_role', 'host');
      subscribeRoom(data.code);
    } catch (e: any) {
      showError(e.message || '방 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const joinRoom = async (codeToJoin: string) => {
    const cleanCode = codeToJoin.trim().toUpperCase();
    if (!cleanCode) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${cleanCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          clientName: userName || `참가자`,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || '존재하지 않거나 참여할 수 없는 방입니다.');
      }

      const data: RoomData = await res.json();
      setRoom(data);
      setRoomCode(data.code);
      const isHostNow = data.host === clientId;
      setIsHost(isHostNow);
      localStorage.setItem('debate_room', data.code);
      localStorage.setItem('debate_role', isHostNow ? 'host' : 'guest');
      subscribeRoom(data.code);

      // Clean up ?code= from URL without reloading
      if (window.location.search.includes('code=')) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch (e: any) {
      showError(e.message || '방 참가 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTopic = async () => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/start-topic`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitTopic = async (topic: string) => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/topic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartPrep = async () => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/start-prep`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartDebate = async () => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/start-debate`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdvancePhase = async () => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/advance-phase`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, text }),
      });
      if (!res.ok) {
        const err = await res.json();
        showError(err.error || '메시지 전송 실패');
      } else {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e: any) {
      showError(e.message || '메시지 전송 실패');
    }
  };

  const handleSelectTeam = async (team: Team | null) => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${roomCode}/team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, team }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoom(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLeaveRoom = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setRoom(null);
    setRoomCode(null);
    setIsHost(false);
    localStorage.removeItem('debate_room');
    localStorage.removeItem('debate_role');
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}>
      <div className="max-w-2xl mx-auto px-4 py-4 sm:py-6 pb-24">
        <Header
          roomCode={roomCode}
          isHost={isHost}
          onLeave={roomCode ? handleLeaveRoom : undefined}
        />

        {/* Global Error Banner */}
        {errorBanner && (
          <div
            className="mb-4 p-3 rounded-xl text-xs font-semibold text-center border shadow-sm"
            style={{
              backgroundColor: 'rgba(192, 57, 43, 0.1)',
              borderColor: 'var(--danger)',
              color: 'var(--danger)',
            }}
          >
            {errorBanner}
          </div>
        )}

        {/* Dynamic Screen Rendering */}
        {!roomCode ? (
          <HomeView
            userName={userName}
            onUpdateUserName={handleUpdateUserName}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
          />
        ) : !room ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
            <p className="text-xs" style={{ color: 'var(--sub)' }}>
              토론방 정보를 동기화하는 중입니다...
            </p>
          </div>
        ) : room.phase === 'lobby' ? (
          <LobbyView
            room={room}
            clientId={clientId}
            isHost={isHost}
            onStartTopic={handleStartTopic}
          />
        ) : room.phase === 'topic-input' ? (
          <TopicInputView
            isHost={isHost}
            onSubmitTopic={handleSubmitTopic}
          />
        ) : room.phase === 'team-select' ? (
          <TeamSelectView
            room={room}
            clientId={clientId}
            isHost={isHost}
            onSelectTeam={handleSelectTeam}
            onStartPrep={handleStartPrep}
            onEditTopic={handleStartTopic}
          />
        ) : room.phase === 'prep' ? (
          <PrepView
            room={room}
            clientId={clientId}
            isHost={isHost}
            onStartDebate={handleStartDebate}
          />
        ) : room.phase === 'debate' ? (
          <DebateView
            room={room}
            clientId={clientId}
            isHost={isHost}
            onSendMessage={handleSendMessage}
            onAdvancePhase={handleAdvancePhase}
          />
        ) : room.phase === 'judging' ? (
          <JudgingView room={room} />
        ) : room.phase === 'ended' ? (
          <EndedView
            room={room}
            isHost={isHost}
            onRestartDebate={handleStartTopic}
            onLeave={handleLeaveRoom}
          />
        ) : null}
      </div>

      {/* Floating persistent notepad */}
      <Notepad />
    </div>
  );
}
