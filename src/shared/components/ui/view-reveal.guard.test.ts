import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 지킴이 시험 — 화면 관찰 신호(whileInView)로 글을 숨겼다 나타내는 일은 `Reveal` 한 곳에서만 한다.
 * 2026-12-18 사장님 폰에서 신호가 늦어 성지 설명글이 투명하게 남았다. Reveal 은 1.2초 안전장치가 있지만,
 * 다른 곳에서 따로 whileInView 를 쓰면 그 안전장치를 건너뛴다. (docs/40-knowledge/보호-목록.md)
 */
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

describe('guard: whileInView 는 Reveal 에서만', () => {
  it('Reveal.tsx 밖에서 whileInView 를 쓰지 않는다', () => {
    const offenders = walk('src')
      .filter((f) => !f.endsWith('Reveal.tsx'))
      .filter((f) => readFileSync(f, 'utf8').includes('whileInView'));
    expect(offenders).toEqual([]);
  });
});
