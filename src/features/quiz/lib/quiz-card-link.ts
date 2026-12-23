import type { Language } from '@/shared/i18n/dictionary';

/**
 * 「퀴즈 카드 공유하기」가 보내는 주소 — `/api/quiz-card`.
 * 메신저가 카드 미리보기(그림·제목)를 띄우고, 받은 사람이 열면 «퀴즈 풀어보기»로 비지트홀리코리아에 들어온다.
 * `lang` 은 보낸 사람의 화면 언어, `r` 은 결과 칭호 번호(0~3, 결과 화면에서 보낼 때만).
 */
export function quizCardUrl(origin: string, language: Language, rank?: number): string {
  const q = new URLSearchParams({ lang: language });
  if (rank !== undefined) q.set('r', String(rank));
  return `${origin}/api/quiz-card?${q.toString()}`;
}
