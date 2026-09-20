export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function getClientId(): string {
  let id = localStorage.getItem('debate_cid');
  if (!id) {
    id = uid();
    localStorage.setItem('debate_cid', id);
  }
  return id;
}

export function getClientName(): string {
  return localStorage.getItem('debate_name') || '';
}

export function setClientName(name: string): void {
  localStorage.setItem('debate_name', name.trim());
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const remSec = s % 60;
  return `${m}:${String(remSec).padStart(2, '0')}`;
}

export const SUGGESTED_TOPICS = [
  '초중고 교내 스마트폰 사용을 전면 금지해야 한다',
  '생성형 AI의 과제 및 보고서 활용을 제한해야 한다',
  '형사미성년자(촉법소년) 연령 기준을 만 12세로 하향해야 한다',
  '기본소득제를 국가 정책으로 전면 도입해야 한다',
  '동물 실험을 단계적으로 전면 폐지해야 한다',
  '원자력 발전 비중을 지속적으로 확대해야 한다',
];
