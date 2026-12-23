import { afterEach, describe, expect, it } from 'vitest';
import { LANGUAGES } from '@/shared/i18n/dictionary';
import { CLASSIC_QUIZZES, HOLY_QUIZZES, LEARN_QUIZZES } from '../data/holy-quiz';
import { LEVEL_OF } from '../data/holy-quiz-levels';
import { loadSeen, markSeen, nextLevel, pickQuiz, QUIZ_SET_SIZE, rankIndex } from './daily-quiz';

describe('적응형 난이도', () => {
  it('힌트 없이 맞히면 한 단계 위, 힌트를 보고 맞히면 그대로, 틀리면 한 단계 아래(1단계 아래는 없다)', () => {
    expect(nextLevel(1, true, false)).toBe(2);
    expect(nextLevel(3, true, false)).toBe(4);
    expect(nextLevel(4, true, false)).toBe(4);
    expect(nextLevel(2, true, true)).toBe(2);
    expect(nextLevel(3, false, false)).toBe(2);
    expect(nextLevel(1, false, false)).toBe(1);
  });

  it('모든 문항에 1~4 단계가 있고, 단계마다 문제가 충분하다', () => {
    const count = { 1: 0, 2: 0, 3: 0, 4: 0 } as Record<number, number>;
    for (const q of HOLY_QUIZZES) {
      expect([1, 2, 3, 4], q.id).toContain(q.level);
      count[q.level ?? 0] = (count[q.level ?? 0] ?? 0) + 1;
    }
    for (const lv of [1, 2, 3, 4]) expect(count[lv], `level ${lv}`).toBeGreaterThanOrEqual(20);
  });

  it('기존 100문항 단계 표에 빠진 것도 남는 것도 없다', () => {
    expect(Object.keys(LEVEL_OF).sort()).toEqual(CLASSIC_QUIZZES.map((q) => q.id).sort());
  });

  it('새로 만든 배움 문항은 모두 공식 누리집(cbck.or.kr) 출처가 있다', () => {
    expect(LEARN_QUIZZES.length).toBeGreaterThanOrEqual(40);
    for (const q of LEARN_QUIZZES) {
      expect(q.sources?.length, q.id).toBeGreaterThan(0);
      for (const s of q.sources ?? [])
        expect(s.url, q.id).toMatch(/^https:\/\/cbck\.or\.kr\/koreanmartyrs\//);
    }
  });

  it('언제나 1단계 문제로 시작하고, 같은 씨앗이면 같은 문제', () => {
    const base = {
      quizzes: HOLY_QUIZZES,
      level: 1 as const,
      usedIds: new Set<string>(),
      seenIds: new Set<string>(),
    };
    const a = pickQuiz({ ...base, seed: 'x|0|0' });
    const b = pickQuiz({ ...base, seed: 'x|0|0' });
    expect(a?.level).toBe(1);
    expect(a?.id).toBe(b?.id);
  });

  it('이번 판에 낸 문제는 다시 내지 않고, 안 푼 문제를 푼 문제보다 먼저 낸다', () => {
    const level1 = HOLY_QUIZZES.filter((q) => q.level === 1);
    const seen = new Set(level1.slice(1).map((q) => q.id)); // 1개만 안 푼 상태
    const first = pickQuiz({
      quizzes: HOLY_QUIZZES,
      level: 1,
      usedIds: new Set(),
      seenIds: seen,
      seed: 's',
    });
    expect(first?.id).toBe(level1[0]?.id);
    const used = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const p = pickQuiz({
        quizzes: HOLY_QUIZZES,
        level: 1,
        usedIds: used,
        seenIds: new Set(),
        seed: `s|${i}`,
      });
      expect(p).toBeDefined();
      expect(used.has(p!.id)).toBe(false);
      used.add(p!.id);
    }
  });

  it('힌트 없이 5문제를 모두 맞히면 1→2→3→4→4 로 올라간다', () => {
    let level: 1 | 2 | 3 | 4 = 1;
    const used = new Set<string>();
    const levels: number[] = [];
    for (let i = 0; i < QUIZ_SET_SIZE; i++) {
      const q = pickQuiz({
        quizzes: HOLY_QUIZZES,
        level,
        usedIds: used,
        seenIds: new Set(),
        seed: `r|${i}`,
      })!;
      levels.push(q.level ?? 0);
      used.add(q.id);
      level = nextLevel(level, true, false);
    }
    expect(levels).toEqual([1, 2, 3, 4, 4]);
  });

  it('결과 칭호는 힌트 없이 맞힌 가장 높은 단계로 정한다', () => {
    expect([0, 1, 2, 3, 4].map(rankIndex)).toEqual([0, 0, 1, 2, 3]);
  });

  it('풀어 본 문제를 기기에 기억한다', () => {
    localStorage.clear();
    markSeen('a');
    markSeen('b');
    expect([...loadSeen()].sort()).toEqual(['a', 'b']);
  });
});

describe('난이도·출처 데이터의 6개 언어', () => {
  afterEach(() => localStorage.clear());
  it('배움 문항은 6개 언어 모두 채워져 있고 영어를 그대로 베낀 칸이 없다(고유명사 제외)', () => {
    const sameAsEn: string[] = [];
    for (const q of LEARN_QUIZZES) {
      for (const lang of LANGUAGES) {
        expect(q.question[lang].trim().length, `${q.id}.question.${lang}`).toBeGreaterThan(0);
        expect(q.explanation[lang].trim().length, `${q.id}.explanation.${lang}`).toBeGreaterThan(0);
        expect(q.hint[lang].trim().length, `${q.id}.hint.${lang}`).toBeGreaterThan(0);
      }
      for (const lang of ['es', 'fr', 'pt', 'it'] as const) {
        if (q.question[lang] === q.question.en) sameAsEn.push(`${q.id}.question.${lang}`);
        if (q.explanation[lang] === q.explanation.en) sameAsEn.push(`${q.id}.explanation.${lang}`);
        if (q.hint[lang] === q.hint.en) sameAsEn.push(`${q.id}.hint.${lang}`);
      }
    }
    expect(sameAsEn).toEqual([]);
  });
});
