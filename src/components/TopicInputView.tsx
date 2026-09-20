import React, { useState } from 'react';
import { Sparkles, CheckCircle, Loader2 } from 'lucide-react';
import { SUGGESTED_TOPICS } from '../utils';

interface TopicInputViewProps {
  isHost: boolean;
  onSubmitTopic: (topic: string) => void;
}

export const TopicInputView: React.FC<TopicInputViewProps> = ({ isHost, onSubmitTopic }) => {
  const [topic, setTopic] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim()) {
      onSubmitTopic(topic.trim());
    }
  };

  return (
    <div className="card rounded-2xl p-6 border shadow-sm" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}>
      {isHost ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-bold mb-1">토론 주제를 입력하세요</h2>
            <p className="text-xs" style={{ color: 'var(--sub)' }}>
              찬성과 반대 논점이 뚜렷한 명제 형태로 작성하면 좋은 토론이 진행됩니다.
            </p>
          </div>

          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="예: 학교 내 스마트폰 사용을 전면 금지해야 한다"
            className="w-full p-3.5 rounded-xl border text-sm outline-none transition-all focus:ring-2"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--ink)',
              borderColor: 'var(--line)',
            }}
            autoFocus
          />

          {/* Quick suggestions */}
          <div>
            <span className="text-xs font-semibold flex items-center gap-1.5 mb-2" style={{ color: 'var(--accent2)' }}>
              <Sparkles size={14} />
              <span>추천 토론 주제 바로 선택하기:</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_TOPICS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTopic(s)}
                  className="text-xs text-left px-2.5 py-1.5 rounded-lg border transition-colors hover:border-emerald-600"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: topic === s ? 'var(--accent)' : 'var(--line)',
                    color: topic === s ? 'var(--accent)' : 'var(--ink)',
                    fontWeight: topic === s ? 700 : 400,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!topic.trim()}
            className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow transition-opacity disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <CheckCircle size={17} />
            <span>주제 확정 및 10분 준비 시작</span>
          </button>
        </form>
      ) : (
        <div className="py-12 text-center flex flex-col items-center justify-center">
          <Loader2 size={32} className="animate-spin mb-3" style={{ color: 'var(--accent2)' }} />
          <h2 className="text-base font-bold mb-1">반장이 토론 주제를 선정하고 있습니다...</h2>
          <p className="text-xs" style={{ color: 'var(--sub)' }}>
            잠시만 기다려주세요. 주제가 확정되면 10분의 자료 조사 및 준비 시간이 시작됩니다.
          </p>
        </div>
      )}
    </div>
  );
};
