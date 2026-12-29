/* global document, window, getComputedStyle, localStorage */
// 반응형 화면 검사: 5개 폭(360·390·768·1024·1440)에서 가로 넘침·화면 밖 요소를 잰다.
// 사용: BASE=http://localhost:4173 CHROME=/usr/bin/google-chrome node scripts/ops/responsive-check.mjs
// 의존성: puppeteer-core (CI 에서 --no-save 로 설치. package.json 은 바꾸지 않는다)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4173';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = process.env.OUT || 'responsive-out';
const WIDTHS = [360, 390, 768, 1024, 1440];
const PAGES = [
  ['홈', '/'],
  ['성지 찾기', '/search'],
  ['순례 코스', '/routes'],
  ['성탄 카드', '/christmas'],
  ['성탄 카드 받는 화면', '/christmas?from=kakao&n=순례자&p=평화를%20빕니다'],
  ['관리자 로그인', '/admin'],
  ['홈 화면 추가 안내', '/install'],
  ['새해 카드', '/newyear'],
  ['새해 카드 받는 화면', '/newyear?from=kakao&n=순례자&p=평화를%20빕니다'],
  ['소식 그만 받기', '/news/unsubscribe'],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox'],
});
fs.mkdirSync(OUT, { recursive: true });
const bad = [];
for (const [name, url] of PAGES) {
  for (const W of WIDTHS) {
    const page = await browser.newPage();
    await page.setViewport({ width: W, height: W < 768 ? 800 : 900, isMobile: W < 768 });
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('vhk_language', 'ko');
      localStorage.setItem('vhk_visit_day', '2099-01-01');
    });
    try {
      await page.goto(BASE + url, { waitUntil: 'networkidle2', timeout: 60000 });
      await sleep(1500);
      const r = await page.evaluate(() => {
        const vw = window.innerWidth;
        const roots = [
          document.documentElement,
          document.body,
          document.querySelector('#app-scroll'),
        ].filter(Boolean);
        const overflowPx = Math.max(...roots.map((e) => e.scrollWidth - e.clientWidth));
        const clipped = (el) => {
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) {
              const b = a.getBoundingClientRect();
              if (b.right <= vw + 1 && b.left >= -1) return true;
            }
          }
          return false;
        };
        const off = [];
        for (const el of document.querySelectorAll('body *')) {
          const s = getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden') continue;
          if (el.closest('svg') && el.tagName !== 'svg') continue;
          const b = el.getBoundingClientRect();
          if (b.width < 2 || b.height < 2) continue;
          const out = b.right > vw + 2 || b.left < -2;
          if (out && (s.position === 'fixed' || !clipped(el))) {
            off.push(
              el.tagName.toLowerCase() +
                ':' +
                (el.innerText || el.getAttribute('aria-label') || '')
                  .replace(/\s+/g, ' ')
                  .slice(0, 24),
            );
          }
        }
        // 하단 고정 메뉴가 본문 맨 끝을 가리는지: 맨 아래까지 굴린 뒤 내용 끝이 메뉴 위쪽 선보다 위에 있어야 한다
        let covered = 0;
        const sc = document.querySelector('#app-scroll');
        const nav = document.querySelector('#tab-home')?.closest('nav');
        if (sc && nav && getComputedStyle(nav).display !== 'none') {
          sc.scrollTop = sc.scrollHeight;
          const top = nav.getBoundingClientRect().top;
          let last = 0;
          for (const el of sc.querySelectorAll('*')) {
            if (el.children.length || !el.getBoundingClientRect().height) continue;
            if (nav.contains(el) || getComputedStyle(el).position === 'fixed') continue;
            last = Math.max(last, el.getBoundingClientRect().bottom);
          }
          covered = Math.max(0, Math.round(last - top));
        }
        return { overflowPx, covered, off: [...new Set(off)].slice(0, 5) };
      });
      const tag = `${name}-${W}`;
      console.log(
        tag,
        `가로넘침 ${r.overflowPx}px`,
        r.covered > 1 ? `메뉴가 본문 ${r.covered}px 가림` : '',
        r.off.length ? `밖으로 ${r.off.join(' / ')}` : '',
      );
      if (r.overflowPx > 1 || r.off.length || r.covered > 1) {
        bad.push(tag);
        await page.screenshot({ path: `${OUT}/${tag.replace(/ /g, '')}.png` });
      }
    } catch (e) {
      console.log(`${name}-${W} 오류 ${String(e).slice(0, 80)}`);
      bad.push(`${name}-${W}(오류)`);
    }
    await page.close();
  }
}
await browser.close();
if (bad.length) {
  console.error('::error::반응형 검사 실패 — ' + bad.join(', '));
  process.exit(1);
}
console.log('반응형 검사 통과');
