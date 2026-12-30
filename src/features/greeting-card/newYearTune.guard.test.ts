import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TUNE_SECONDS } from './newYearTune';

/**
 * 지킴이: 새해 카드 양 춤 노래 (2026-12-30). 폰은 자동 재생을 막고, 갑자기 소리가 나면 놀라므로
 * 노래는 아기 양을 누를 때만 시작하고, 끄는 단추가 늘 있어야 한다. 음원 파일 없이 직접 만든 가락만 쓴다.
 */
const page = readFileSync('src/pages/NewYearCardPage.tsx', 'utf8');
const tune = readFileSync('src/features/greeting-card/newYearTune.ts', 'utf8');

describe('새해 카드 노래', () => {
  it('짧다(30초 안)', () => {
    expect(TUNE_SECONDS).toBeGreaterThan(5);
    expect(TUNE_SECONDS).toBeLessThan(30);
  });
  it('아기 양을 누를 때만 시작하고 끄는 단추가 있다', () => {
    expect(page).toContain('onSun={onSheep}');
    expect(page.match(/tune\.play\(\)/g)?.length).toBe(2); // 양 누르기 + 다시 듣기 단추
    expect(page).toContain('tune.mute()');
    expect(page).not.toMatch(/useEffect\([^)]*tune\.play/);
  });
  it('음원 파일·기존 노래를 쓰지 않는다', () => {
    expect(tune).not.toMatch(/\.(mp3|ogg|wav|m4a)/);
    expect(tune).not.toMatch(/new Audio\(/);
  });
});
