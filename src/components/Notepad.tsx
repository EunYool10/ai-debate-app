import React, { useState, useEffect, useRef } from 'react';
import { StickyNote, X } from 'lucide-react';

export const Notepad: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [pos, setPos] = useState({ x: 20, y: 80, w: 300, h: 240 });
  const isDragging = useRef(false);
  const isResizing = useRef(false);
  const dragStart = useRef({ mouseX: 0, mouseY: 0, startX: 0, startY: 0 });
  const resizeStart = useRef({ mouseX: 0, mouseY: 0, startW: 0, startH: 0 });

  useEffect(() => {
    const savedText = localStorage.getItem('debate_np_text');
    if (savedText) setText(savedText);

    const savedPos = localStorage.getItem('debate_np_pos');
    if (savedPos) {
      try {
        const p = JSON.parse(savedPos);
        if (p.x !== undefined && p.y !== undefined) {
          // Keep within reasonable viewport boundaries
          const safeX = Math.max(10, Math.min(window.innerWidth - 100, p.x));
          const safeY = Math.max(10, Math.min(window.innerHeight - 100, p.y));
          setPos({ ...p, x: safeX, y: safeY });
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    localStorage.setItem('debate_np_text', val);
  };

  // Drag logic
  const handleMouseDownHeader = (e: React.MouseEvent) => {
    isDragging.current = true;
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: pos.x,
      startY: pos.y,
    };
  };

  // Resize logic
  const handleMouseDownResize = (e: React.MouseEvent) => {
    e.stopPropagation();
    isResizing.current = true;
    resizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      startW: pos.w,
      startH: pos.h,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        const dx = e.clientX - dragStart.current.mouseX;
        const dy = e.clientY - dragStart.current.mouseY;
        const newX = Math.max(10, Math.min(window.innerWidth - 150, dragStart.current.startX + dx));
        const newY = Math.max(10, Math.min(window.innerHeight - 100, dragStart.current.startY + dy));
        setPos(prev => {
          const next = { ...prev, x: newX, y: newY };
          localStorage.setItem('debate_np_pos', JSON.stringify(next));
          return next;
        });
      } else if (isResizing.current) {
        const dw = e.clientX - resizeStart.current.mouseX;
        const dh = e.clientY - resizeStart.current.mouseY;
        const newW = Math.max(220, resizeStart.current.startW + dw);
        const newH = Math.max(150, resizeStart.current.startH + dh);
        setPos(prev => {
          const next = { ...prev, w: newW, h: newH };
          localStorage.setItem('debate_np_pos', JSON.stringify(next));
          return next;
        });
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      isResizing.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        id="npToggle"
        onClick={() => setIsOpen(!isOpen)}
        title="토론 메모장 열기/닫기"
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-2xl transition-transform hover:scale-105 active:scale-95 text-white"
        style={{ backgroundColor: 'var(--accent2)' }}
      >
        📝
      </button>

      {/* Draggable & Resizable Notepad Window */}
      {isOpen && (
        <div
          id="notepad"
          className="fixed z-50 rounded-xl shadow-2xl flex flex-col overflow-hidden border"
          style={{
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            width: `${pos.w}px`,
            height: `${pos.h}px`,
            backgroundColor: 'var(--card)',
            borderColor: 'var(--line)',
          }}
        >
          {/* Header */}
          <div
            id="np-head"
            onMouseDown={handleMouseDownHeader}
            className="flex items-center justify-between px-3 py-2 cursor-move select-none text-white text-sm font-semibold"
            style={{ backgroundColor: 'var(--accent2)' }}
          >
            <div className="flex items-center gap-1.5">
              <StickyNote size={15} />
              <span>토론 메모장</span>
            </div>
            <button
              id="npClose"
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-black/20 rounded transition-colors"
              title="닫기"
            >
              <X size={15} />
            </button>
          </div>

          {/* Body */}
          <textarea
            id="npText"
            value={text}
            onChange={handleTextChange}
            placeholder="토론 논거, 상대방 발언 요약, 반박 아이디어를 자유롭게 메모하세요. (자동 저장됨)"
            className="flex-1 w-full p-3 resize-none border-none outline-none text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--card)',
              color: 'var(--ink)',
            }}
          />

          {/* Resize Handle */}
          <div
            id="np-resize"
            onMouseDown={handleMouseDownResize}
            className="absolute right-1 bottom-1 w-4 h-4 cursor-nwse-resize flex items-center justify-center select-none"
            style={{ color: 'var(--sub)' }}
            title="크기 조절"
          >
            <svg width="12" height="12" viewBox="0 0 16 16">
              <path d="M14 2 L2 14 M14 8 L8 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      )}
    </>
  );
};
