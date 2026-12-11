/**
 * 미카엘(ai-guide)에게 주는 성지 자료의 미사 시간 규칙 (사장님 2026-12-11).
 *
 * 서울 성지 13곳은 소개글(description) 끝에 「▷ 미사 시간(2025-11-30 기준, 변경될 수 있음) — …」
 * 문단이 붙어 있다(마이그레이션 20260912230000). 한국어 질문은 DB 로 바로 답하면서 확인된
 * mass_times 만 썼지만, 외국어 질문은 AI 로 가서 이 옛 문단을 읽고 답해 언어마다 답이 달랐다.
 * 그래서 AI 자료에서는 이 문단을 떼고, 미사 시간은 사람이 확인한 mass_times 칸만 쓴다.
 * 앱의 `src/features/sites/lib/mass-info.ts` 와 같은 표식(MARKER)을 쓴다.
 */

const MARKER = '▷ 미사 시간';

export interface MassFields {
  description: string | null;
  mass_times: string | null;
  mass_times_checked_on: string | null;
  mass_times_confirmed: boolean | null;
}

/** 소개글에서 「▷ 미사 시간」 문단부터 끝까지 뗀다. 남는 글이 없으면 null. */
export function stripMassParagraph(description: string | null | undefined): string | null {
  const text = (description ?? '').trim();
  if (!text) return null;
  const at = text.indexOf(MARKER);
  if (at < 0) return text;
  return text.slice(0, at).trim() || null;
}

/** 사람이 확인한 미사 시간만 꺼낸다. 날짜는 「2026년 10월 31일」처럼 읽기 쉽게 */
export function confirmedMass(s: MassFields): { text: string; asOf: string } | null {
  if (!s.mass_times_confirmed || !s.mass_times?.trim()) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s.mass_times_checked_on ?? '');
  const asOf = m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일` : '확인일 미상';
  return { text: s.mass_times.trim(), asOf };
}

/** AI 에게 주는 성지 정보의 미사 줄 — 확인된 값이 없으면 지어내지 말라고 못 박는다 */
export function massLine(s: MassFields): string {
  const mass = confirmedMass(s);
  return mass
    ? `\n  미사 시간(${mass.asOf} 기준 성지 공지 — 바뀔 수 있으니 방문 전 문의처 확인을 권할 것): ${mass.text}`
    : `\n  (미사 시간 정보는 이 자료에 없음 — 위 문의처를 안내할 것)`;
}
