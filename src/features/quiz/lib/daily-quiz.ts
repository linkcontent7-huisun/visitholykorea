import { HOLY_QUIZZES, type HolyQuiz, type QuizLevel } from '../data/holy-quiz';

const SHOWN_KEY = 'vhk-quiz-popup-day';

/** 이용자 시계 기준 오늘 날짜(YYYY-MM-DD). UTC 로 자르면 한국 아침 9시 전에 날짜가 하루 어긋난다. */
export function dayKey(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/**
 * 한 판의 문제 수 — 11/1 사장님 결정은 3문제였으나, 적응형 난이도(1→4단계)가 한 판 안에서 끝까지 오를 수 있도록
 * 5문제로 늘렸다(2026-12-21). 새내기 문제부터 시작해 힌트 없이 맞히면 한 단계씩 어려워진다.
 */
export const QUIZ_SET_SIZE = 5;

/** 오늘 한 판의 첫 문항 위치(옛 방식). 지금은 문제 은행에서 고를 때의 «날짜 씨앗»으로만 쓴다.
 *
 * 옛 설명:
 * 오늘 한 판의 첫 문항 위치 — 날짜마다 3칸씩 돌린다. 모두가 같은 날 같은 3문제를 푼다.
 * 100과 3은 서로소라 100일이면 모든 문항이 한 번씩 첫 문제가 되고 한 바퀴 돈다.
 */
export function quizIndexOfDay(date: Date, count: number = HOLY_QUIZZES.length): number {
  const days = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  return (days * 3) % count;
}

/**
 * 이 방문(탭·앱을 연 동안)에 이미 띄웠으면 false — 새로 열 때마다 한 번, 새로고침해도 다시 뜨지 않는다(2026-12-14).
 * 저장소를 못 쓰는 브라우저(시크릿 등)에서는 기록이 안 남아 열 때마다 뜬다 — 막히는 것보다 낫다.
 */
export function claimTodaysPopup(date: Date = new Date()): boolean {
  try {
    const today = dayKey(date);
    if (sessionStorage.getItem(SHOWN_KEY) === today) return false;
    sessionStorage.setItem(SHOWN_KEY, today);
  } catch {
    // 저장소 접근 실패 — 그대로 보여 준다
  }
  return true;
}

// ───────── 적응형 난이도 (2026-12-21) ─────────

export const MIN_LEVEL: QuizLevel = 1;
export const MAX_LEVEL: QuizLevel = 4;

/**
 * 다음 문제의 단계.
 * - 힌트 없이 맞히면 한 단계 위로(「척척 맞히면 어려운 문제로」)
 * - 힌트를 보고 맞히면 그대로
 * - 틀리면 한 단계 아래로(1단계 아래는 없다)
 */
export function nextLevel(level: QuizLevel, correct: boolean, usedHint: boolean): QuizLevel {
  if (correct && !usedHint) return Math.min(MAX_LEVEL, level + 1) as QuizLevel;
  if (correct) return level;
  return Math.max(MIN_LEVEL, level - 1) as QuizLevel;
}

/** 문자열 → 0 이상 정수. 같은 입력이면 항상 같은 값(문제 고르기가 흔들리지 않게). */
export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface PickInput {
  quizzes: readonly HolyQuiz[];
  level: QuizLevel;
  /** 이번 판에서 이미 낸 문제 */
  usedIds: ReadonlySet<string>;
  /** 이전에 이미 풀어 본 문제(기기에 기억) — 안 푼 문제를 먼저 낸다 */
  seenIds: ReadonlySet<string>;
  /** 날짜·판 번호 등으로 만든 씨앗 */
  seed: string;
}

/**
 * 같은 단계에서 아직 안 푼 문제를 먼저, 그다음 푼 문제를 낸다. 같은 씨앗이면 같은 순서.
 * 그 단계 문제를 다 썼으면 가장 가까운 단계에서 가져온다.
 */
export function pickQuiz({
  quizzes,
  level,
  usedIds,
  seenIds,
  seed,
}: PickInput): HolyQuiz | undefined {
  for (let d = 0; d <= MAX_LEVEL - MIN_LEVEL; d++) {
    for (const target of d === 0 ? [level] : [level - d, level + d]) {
      const pool = quizzes.filter((q) => (q.level ?? 2) === target && !usedIds.has(q.id));
      if (pool.length === 0) continue;
      const rank = (q: HolyQuiz) =>
        (seenIds.has(q.id) ? 1_000_000_000 : 0) + (hashText(`${seed}|${q.id}`) % 1_000_000);
      return [...pool].sort((a, b) => rank(a) - rank(b))[0];
    }
  }
  return undefined;
}

/** 결과 칭호 번호(0~3) — 올라간 가장 높은 단계(힌트 없이 맞힌 것 기준)로 정한다. 하나도 못 맞히면 0. */
export function rankIndex(peak: number): 0 | 1 | 2 | 3 {
  return Math.max(0, Math.min(3, peak - 1)) as 0 | 1 | 2 | 3;
}

const SEEN_KEY = 'vhk-quiz-seen-v1';
const SEEN_MAX = 600;

/** 이 기기에서 이미 풀어 본 문제 번호. 저장소를 못 쓰면 빈 집합. */
export function loadSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

export function markSeen(id: string): void {
  try {
    const list = [...loadSeen().add(id)];
    localStorage.setItem(SEEN_KEY, JSON.stringify(list.slice(-SEEN_MAX)));
  } catch {
    // 저장소를 못 쓰는 브라우저 — 기억 없이 계속
  }
}
