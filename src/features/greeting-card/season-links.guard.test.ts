import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 지킴이 시험 — 새해 카드로 바뀐 뒤에도 이미 보낸 성탄 카드 링크(/g/코드·/c/코드·/christmas)는 계속 열린다.
 * 2026-12-23~26 에 170장이 나갔다(받은 사람이 1월에 열 수 있다). 보호 목록: docs/40-knowledge/보호-목록.md
 */
const root = resolve(__dirname, '../../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('성탄 카드 옛 링크', () => {
  it('서버 rewrite 가 /g/·/c/ 를 성탄 미리보기로, /ny/ 를 새해 미리보기로 보낸다', () => {
    const v = JSON.parse(read('vercel.json')) as {
      rewrites: { source: string; destination: string }[];
    };
    const dest = (s: string) => v.rewrites.find((r) => r.source === s)?.destination;
    expect(dest('/g/:g')).toBe('/api/christmas-card?g=:g');
    expect(dest('/c/:d')).toBe('/api/christmas-card?d=:d');
    expect(dest('/ny/:g')).toBe('/api/newyear-card?g=:g');
    // 짧은 링크 rewrite 는 앱 셸(spa.html)보다 앞에 있어야 한다
    const spa = v.rewrites.findIndex((r) => r.destination === '/spa.html');
    expect(v.rewrites.findIndex((r) => r.source === '/g/:g')).toBeLessThan(spa);
    expect(v.rewrites.findIndex((r) => r.source === '/ny/:g/:l')).toBeLessThan(spa);
  });

  it('앱 라우터에 /christmas · /g/ · /c/ 가 그대로 있고, 성탄 카드 화면은 ?g= 를 읽는다', () => {
    const r = read('src/app/routes/router.tsx');
    expect(r).toContain("path: '/christmas'");
    expect(r).toContain("path: '/g/:code'");
    expect(r).toContain("path: '/c/:code'");
    expect(read('src/pages/ChristmasCardPage.tsx')).toContain("params.get('g')");
  });

  it('서비스워커가 짧은 링크를 앱 셸로 바꾸지 않는다', () => {
    const v = read('vite.config.ts');
    expect(v).toContain('/^\\/(?:g|c)\\/[^/]+/');
    expect(v).toContain('/^\\/ny\\/[^/]+/');
  });
});

/**
 * 지킴이 시험 — 카드 화면에는 비지트홀리코리아로 들어가는 길이 늘 있어야 한다.
 * 2026-12-30 사장님 폰: 새해 카드를 받아 보니 사이트로 갈 단추가 없었다(성탄 카드의 3D 단추를 옮겨 오지 않음).
 */
describe('카드에서 사이트로 가는 길', () => {
  it('새해 카드 화면에 홈과 3D 성당으로 가는 단추가 있다', () => {
    const p = read('src/pages/NewYearCardPage.tsx');
    expect(p).toContain('href="/?from=newyear"');
    expect(p).toContain('href="/visit/?from=newyear"');
  });
  it('성탄 카드 화면의 3D 성당 단추도 그대로 있다', () => {
    expect(read('src/pages/ChristmasCardPage.tsx')).toContain('href="/visit/?from=christmas"');
  });
});
