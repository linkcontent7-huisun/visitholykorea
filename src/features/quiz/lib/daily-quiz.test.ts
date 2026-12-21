import { afterEach, describe, expect, it } from 'vitest';
import { LANGUAGES } from '@/shared/i18n/dictionary';
import { CLASSIC_QUIZZES, HOLY_QUIZZES, LEARN_QUIZZES, type QuizText } from '../data/holy-quiz';
import { claimTodaysPopup, dayKey, quizIndexOfDay } from './daily-quiz';

describe('holy quiz data', () => {
  it('기존 100문항 + 배움 문항, 보기 4개, 정답 위치가 범위 안, id 중복 없음', () => {
    expect(CLASSIC_QUIZZES).toHaveLength(100);
    expect(HOLY_QUIZZES.length).toBe(CLASSIC_QUIZZES.length + LEARN_QUIZZES.length);
    expect(new Set(HOLY_QUIZZES.map((q) => q.id)).size).toBe(HOLY_QUIZZES.length);
    for (const q of HOLY_QUIZZES) {
      expect(q.choices).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explanation.ko.length).toBeGreaterThan(0);
      expect(q.explanation.en.length).toBeGreaterThan(0);
    }
  });

  it('모든 문항의 문제·보기·힌트·해설이 6개 언어(ko·en·es·fr·pt·it)를 다 갖는다', () => {
    const missing: string[] = [];
    for (const q of HOLY_QUIZZES) {
      const texts: [string, QuizText][] = [
        ['question', q.question],
        ...q.choices.map((c, i): [string, QuizText] => [`choice${i}`, c]),
        ['hint', q.hint],
        ['explanation', q.explanation],
      ];
      for (const [field, text] of texts) {
        for (const lang of LANGUAGES) {
          if (!text[lang]?.trim()) missing.push(`${q.id}.${field}.${lang}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('정답 위치가 보기 범위(0~3) 안의 정수이고, 같은 문항 안에 같은 보기가 두 번 나오지 않는다', () => {
    for (const q of HOLY_QUIZZES) {
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.choices[q.answer]).toBeDefined();
      for (const lang of LANGUAGES) {
        const labels = q.choices.map((c) => c[lang]);
        expect(new Set(labels).size, `${q.id} ${lang}`).toBe(4);
      }
    }
  });
});

describe('quizIndexOfDay', () => {
  it('같은 날은 같은 판, 다음 날은 3칸 뒤, 100일이면 한 바퀴', () => {
    const d = new Date(2026, 9, 29);
    const i = quizIndexOfDay(d, 100);
    expect(quizIndexOfDay(new Date(2026, 9, 29, 23, 59), 100)).toBe(i);
    expect(quizIndexOfDay(new Date(2026, 9, 30), 100)).toBe((i + 3) % 100);
    expect(quizIndexOfDay(new Date(2026, 9, 29 + 100), 100)).toBe(i); // 10/29 + 100일
  });

  it('100일 동안 100문항이 모두 한 번씩 나온다', () => {
    const seen = new Set<number>();
    for (let k = 0; k < 100; k++) seen.add(quizIndexOfDay(new Date(2026, 9, 29 + k), 100));
    expect(seen.size).toBe(100);
  });
});

describe('claimTodaysPopup', () => {
  afterEach(() => sessionStorage.clear());

  it('하루에 한 번만 true', () => {
    const d = new Date(2026, 9, 29, 8, 0);
    expect(claimTodaysPopup(d)).toBe(true);
    expect(claimTodaysPopup(new Date(2026, 9, 29, 22, 0))).toBe(false);
    expect(claimTodaysPopup(new Date(2026, 9, 30, 8, 0))).toBe(true);
  });

  it('dayKey 는 이용자 시계 기준 날짜', () => {
    expect(dayKey(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});
