import type { AnswerIndex, HolyQuiz, QuizLevel, QuizSource } from './holy-quiz';
import { q, type Langs } from './holy-quiz-extra';

const CBCK = '한국천주교주교회의 시복시성주교특별위원회';
const BASE = 'https://cbck.or.kr/koreanmartyrs';

/** 출처 링크 만들기 — 모두 한국천주교주교회의 시복시성주교특별위원회 누리집(cbck.or.kr/koreanmartyrs) */
export const CBCK_PAGES = {
  /** 103위 성인 약전 No.n */
  saint: (n: number): QuizSource => ({
    name: `${CBCK} · 103위 성인 약전 No.${n}`,
    url: `${BASE}/103-Saints/${n}`,
  }),
  /** 관련 성지 */
  shrine: (n: number, label: string): QuizSource => ({
    name: `${CBCK} · 관련 성지 · ${label}`,
    url: `${BASE}/Shrines/${n}`,
  }),
  /** 그 밖의 쪽(연표·개요) — path 는 /koreanmartyrs/ 뒤 */
  info: (path: string, label: string): QuizSource => ({
    name: `${CBCK} · ${label}`,
    url: `${BASE}/${path}`,
  }),
};

/** 고유명사처럼 영어 이하 네 언어가 같은 칸 — 한국어, 영어(·그 밖 네 언어 공통) */
export const x = (ko: string, other: string): Langs => [ko, other, other, other, other, other];

/** 여섯 언어가 모두 같은 칸 */
export const same = (s: string): Langs => [s, s, s, s, s, s];

/** 배움 문제 한 개 — 단계(1~4)와 출처(공식 누리집 쪽)가 반드시 붙는다. */
export function lq(
  id: string,
  level: QuizLevel,
  sources: QuizSource[],
  question: Langs,
  choices: [Langs, Langs, Langs, Langs],
  answer: AnswerIndex,
  hint: Langs,
  explanation: Langs,
): HolyQuiz {
  return { ...q(id, question, choices, answer, hint, explanation), level, sources };
}
