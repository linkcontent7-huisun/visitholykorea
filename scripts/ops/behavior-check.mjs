/* global document, window, localStorage, location */
// 동작 점검: 눌렀을 때 화면이 약속대로 바뀌는지 — 주요 흐름을 5개 폭에서 직접 눌러 본다.
// 사용: BASE=http://localhost:4173 CHROME=/usr/bin/google-chrome node scripts/ops/behavior-check.mjs
// 안전: 서버에 쓰는 요청(POST 등)은 전부 막거나 가짜 응답으로 바꾼다 — 운영 DB 에 데이터를 만들지 않는다.
// 의존성: puppeteer-core (CI 에서 --no-save 로 설치)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4173';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = process.env.OUT || 'behavior-out';
const WIDTHS = (process.env.WIDTHS || '360,390,768,1024,1440').split(',').map(Number);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const LIVE = process.env.LIVE_DATA === '1'; // 성지 목록 등 실제 DB 조회가 되는 대상(운영)일 때만 데이터 흐름까지 본다
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox'],
});
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
// 흐름마다 새 브라우저 공간(시크릿)을 쓴다 — 앞 흐름이 바꾼 언어·저장값이 뒤 흐름에 새지 않게
let ctx = browser;

async function open(W, url, opts = {}) {
  const page = await ctx.newPage();
  await page.setViewport({
    width: W,
    height: W < 768 ? 800 : 900,
    isMobile: W < 768,
    hasTouch: W < 1024,
  });
  await page.evaluateOnNewDocument(() => {
    // 새로고침해도 사용자가 바꾼 언어를 덮어쓰지 않는다(처음 한 번만 정함)
    if (!localStorage.getItem('vhk_language')) localStorage.setItem('vhk_language', 'ko');
    localStorage.setItem('vhk_visit_day', '2099-01-01');
    window.__clip = [];
    window.__clipFail = false;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (t) => {
          window.__clip.push(t);
          if (window.__clipFail) throw new Error('denied');
        },
      },
    });
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
  });
  if (opts.ua) await page.setUserAgent(opts.ua);
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = r.url();
    if (/rpc\/create_christmas_gift/.test(u)) {
      const cors = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*',
      };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
      return r.respond({
        status: 200,
        headers: { ...cors, 'content-type': 'application/json' },
        body: '"abcd1234"',
      });
    }
    // 쓰는 요청은 서버로 보내지 않는다(Supabase·우리 api)
    if (!['GET', 'HEAD', 'OPTIONS'].includes(r.method()) && /supabase\.co|\/api\//.test(u))
      return r.abort();
    r.continue();
  });
  await page.goto(BASE + url, { waitUntil: 'networkidle2', timeout: 60000, referer: opts.referer });
  await sleep(opts.wait ?? 1500);
  if (opts.dismiss !== false) await dismiss(page);
  return page;
}
async function dismiss(page) {
  for (let i = 0; i < 3; i++) {
    const n = await page.evaluate(() => {
      const b = [...document.querySelectorAll('[role=dialog] button, button')].find((x) =>
        /닫기|close|다음에 할게요/i.test((x.getAttribute('aria-label') || '') + x.innerText),
      );
      const open = document.querySelectorAll('[role=dialog]').length;
      if (open && b) b.click();
      return open;
    });
    if (!n) break;
    await sleep(500);
  }
}
/** 조건이 참이 될 때까지 최대 ms 기다린다 — 창은 조각(lazy chunk)을 받아야 열려서 고정 대기는 느린 기기에서 흔들린다 */
async function waitFor(page, fn, arg, ms = 6000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await page.evaluate(fn, arg)) return true;
    await sleep(250);
  }
  return false;
}
const text = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const path = (page) => page.evaluate(() => location.pathname + location.search);
const clickText = (page, re, scope = 'button,a') =>
  page.evaluate(
    (src, sel) => {
      const rx = new RegExp(src);
      const el = [...document.querySelectorAll(sel)].find(
        (x) =>
          x.offsetParent !== null && rx.test(x.innerText + (x.getAttribute('aria-label') || '')),
      );
      if (!el) return false;
      el.click();
      return true;
    },
    re.source,
    scope,
  );
function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

const FLOWS = [
  [
    '하단 메뉴 탭',
    async (W) => {
      if (W >= 1024) return '건너뜀(넓은 화면은 상단 메뉴)';
      const page = await open(W, '/');
      for (const [id, want] of [
        ['tab-search', '/search'],
        ['tab-menu', '/menu'],
        ['tab-record', '/records'],
        ['tab-home', '/'],
      ]) {
        await page.evaluate((i) => document.getElementById(i)?.click(), id);
        await sleep(900);
        const p = await path(page);
        expect(p === want || p.startsWith(want + '?'), `${id} 를 눌렀는데 ${p}`);
      }
      await page.close();
    },
  ],
  [
    '언어 바꾸기·유지',
    async (W) => {
      const page = await open(W, '/search');
      await page.click('#language-toggle');
      await sleep(600);
      expect(await clickText(page, /English/), 'English 항목이 없음');
      await sleep(900);
      expect(
        (await page.evaluate(() => localStorage.getItem('vhk_language'))) === 'en',
        '언어가 저장되지 않음',
      );
      expect(/Search/i.test(await text(page)), '화면 글자가 영어로 안 바뀜');
      await page.reload({ waitUntil: 'networkidle2' });
      await sleep(1000);
      expect(
        (await page.evaluate(() => localStorage.getItem('vhk_language'))) === 'en',
        '새로고침 뒤 언어가 풀림',
      );
      expect(/Search/i.test(await text(page)), '새로고침 뒤 영어가 아님');
      await page.close();
    },
  ],
  [
    '홈 카드 → 창 열고 닫기',
    async (W) => {
      const page = await open(W, '/');
      for (const id of ['entry-quiz', 'entry-baptism-card']) {
        await page.evaluate((i) => document.getElementById(i)?.click(), id);
        expect(
          await waitFor(page, () => document.querySelectorAll('[role=dialog]').length > 0),
          `${id} 를 눌러도 창이 안 열림`,
        );
        await dismiss(page);
        expect(
          (await page.evaluate(() => document.querySelectorAll('[role=dialog]').length)) === 0,
          `${id} 창이 안 닫힘`,
        );
      }
      await page.close();
    },
  ],
  [
    '미카엘 창 열고 닫기',
    async (W) => {
      const page = await open(W, '/');
      await page.click('#ai-guide-toggle');
      expect(
        await waitFor(page, () => document.querySelectorAll('[role=dialog]').length > 0),
        '미카엘 창이 안 열림',
      );
      await page.keyboard.press('Escape');
      await sleep(700);
      if (await page.evaluate(() => document.querySelectorAll('[role=dialog]').length))
        await dismiss(page);
      expect(
        (await page.evaluate(() => document.querySelectorAll('[role=dialog]').length)) === 0,
        '미카엘 창이 안 닫힘',
      );
      await page.close();
    },
  ],
  [
    '로그인 화면',
    async (W) => {
      const page = await open(W, '/login');
      expect(/로그인/.test(await text(page)), '로그인 화면이 안 보임');
      expect(await clickText(page, /이메일로 로그인/), '이메일 로그인 단추가 없음');
      await sleep(700);
      expect(
        await page.evaluate(() => !!document.querySelector('input[type=email]')),
        '이메일 칸이 안 열림',
      );
      await page.close();
    },
  ],
  [
    '성탄 카드: 기도 → 선물상자 → 링크 복사',
    async (W) => {
      const page = await open(W, '/christmas');
      expect(await page.evaluate(() => !!document.getElementById('pr')), '기도 칸이 없음');
      expect(await clickText(page, /선물상자에 담기/), '담기 단추가 없음');
      await sleep(500);
      // 빈 기도는 선물을 만들 수 없다(요청이 가지 않음) — 링크 칸이 생기지 않아야 한다
      expect(
        !(await page.evaluate(
          () => !!document.querySelector('input[readonly], input[value^="http"]'),
        )),
        '빈 기도인데 링크가 생김',
      );
      await page.type('#pr', '평화를 빕니다');
      await clickText(page, /선물상자에 담기/);
      await sleep(2000);
      expect(await clickText(page, /링크 복사/), '링크 복사 단추가 안 생김');
      await sleep(500);
      expect(/링크를 복사했습니다/.test(await text(page)), '복사가 됐는데 성공 문구가 없음');
      expect((await page.evaluate(() => window.__clip.length)) > 0, '클립보드에 안 들어감');
      // 복사가 막힌 기기: 성공이라고 말하면 거짓
      await page.evaluate(() => {
        window.__clipFail = true;
        document.execCommand = () => false;
      });
      await clickText(page, /링크 복사/);
      await sleep(700);
      const t = await text(page);
      expect(
        !/링크를 복사했습니다/.test(t) || /막혔어요/.test(t),
        '복사가 실패했는데 «복사했습니다»가 뜸',
      );
      expect(/막혔어요/.test(t), '복사 실패 안내가 없음');
      await page.close();
    },
  ],
  [
    '홈 화면 추가 안내(네이버 앱·검색 첫 방문)',
    async (W) => {
      // 2026-12-26: 네이버 앱에는 ⋮ 가 없다 — 오른쪽 아래 ≡ 를 짚는 안내가 떠야 한다
      const NAVER =
        'Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.10.2; 14)';
      const page = await open(W, '/install', { ua: NAVER, dismiss: false });
      expect(
        await waitFor(page, () => !!document.querySelector('[data-guide-kind="android-naver"]')),
        '/install 에 네이버 앱 안내가 안 뜸',
      );
      expect(
        await page.evaluate(() => {
          const el = document.querySelector('[data-testid=install-spot]');
          return el?.dataset.glyph === 'lines-two' && el?.dataset.toolbar === 'naver';
        }),
        '그림이 네이버 막대의 ═ 를 짚지 않음',
      );
      // /install 에서는 사이트 하단 탭을 숨긴다 — 네이버 막대 바로 위 «더보기»(≡)와 헷갈리지 않게
      expect(
        !(await page.evaluate(() => !!document.getElementById('tab-menu'))),
        '/install 에 하단 탭이 보임',
      );
      expect(await clickText(page, /이 안내 보내기/), '안내 보내기 단추가 없음');
      await sleep(600);
      expect(
        await page.evaluate(() => window.__clip.some((c) => c.endsWith('/install'))),
        '보낸 링크가 /install 이 아님',
      );
      await page.close();
      // 검색으로 처음 온 휴대폰: 아래 작은 안내 한 번 → 「방법 보기」 → /install
      if (W >= 1024) return;
      const p2 = await open(W, '/search', {
        ua: NAVER,
        referer: 'https://m.search.naver.com/search.naver?query=x',
        dismiss: false,
      });
      expect(
        await waitFor(p2, () => !!document.getElementById('search-install-hint')),
        '검색 첫 방문 안내가 안 뜸',
      );
      expect(await clickText(p2, /방법 보기/), '방법 보기 단추가 없음');
      await sleep(1200);
      // 안내 화면은 주소창을 / 로 바꿔 둔다(바로가기가 첫 화면을 열게) — 화면으로 확인한다
      expect(
        await waitFor(p2, () => !!document.getElementById('install-page-share')),
        '방법 보기를 눌렀는데 안내 화면이 아님',
      );
      await p2.reload({ waitUntil: 'networkidle2' });
      await p2.goto(BASE + '/search', { waitUntil: 'networkidle2' });
      await sleep(1200);
      expect(
        !(await p2.evaluate(() => !!document.getElementById('search-install-hint'))),
        '검색 첫 방문 안내가 두 번 뜸',
      );
      await p2.close();
      // 더보기 → 홈화면 추가 시트(검색 첫 방문 안내를 본 뒤라 그 안내는 다시 안 뜬다): 시트가 열리면 하단 탭 «더보기»가 덮여 눌리지 않아야 한다
      {
        const p0 = await open(W, '/menu', { ua: NAVER, dismiss: false });
        await p0.evaluate(() => document.getElementById('menu-item-install')?.click());
        expect(
          await waitFor(p0, () => !!document.getElementById('install-share-sheet')),
          '홈화면 추가 시트가 안 열림',
        );
        const covered = await p0.evaluate(() => {
          const tab = document.getElementById('tab-menu');
          if (!tab) return true;
          const r = tab.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !tab.contains(hit);
        });
        expect(covered, '시트가 열렸는데 하단 «더보기»가 그대로 눌림');
        // 안내가 떠 있는 동안 주소창은 첫 화면(/) — 네이버 «홈 화면에 추가»가 지금 주소로 바로가기를 만든다
        expect((await path(p0)) === '/', `시트가 열렸는데 주소가 / 가 아님(${await path(p0)})`);
        await p0.evaluate(() =>
          document.querySelector('#install-share-sheet button[aria-label]')?.click(),
        );
        await sleep(600);
        expect(
          (await path(p0)) === '/menu',
          `시트를 닫았는데 주소가 /menu 로 안 돌아옴(${await path(p0)})`,
        );
        await p0.close();
      }
      // 2026-12-30: 네이버 「홈 화면에 추가」는 보던 주소를 저장한다 — /login 에서 추가한 아이콘도 첫 화면을 열어야 한다
      const pl = await open(W, '/login', { ua: NAVER, dismiss: false });
      expect(
        await waitFor(pl, () => location.pathname === '/'),
        `네이버 앱에서 /login 아이콘이 첫 화면을 안 엶(${await path(pl)})`,
      );
      await pl.close();
    },
  ],
];
if (LIVE) {
  FLOWS.push(
    [
      '성지 검색 → 상세 → 뒤로가기',
      async (W) => {
        const page = await open(W, '/search');
        await page.type('input[type=search], input[placeholder*="검색"], input', '명동');
        await sleep(1800);
        const href = await page.evaluate(() =>
          [...document.querySelectorAll('a[href^="/sites/"]')]
            .find((a) => a.offsetParent !== null)
            ?.getAttribute('href'),
        );
        expect(href, '검색 결과가 없음');
        await page.evaluate((h) => document.querySelector(`a[href="${h}"]`).click(), href);
        await sleep(1500);
        expect((await path(page)).startsWith('/sites/'), '상세로 안 감');
        await page.goBack();
        await sleep(1200);
        expect((await path(page)).startsWith('/search'), '뒤로 갔는데 검색이 아님');
        const q = await page.evaluate(() => document.querySelector('input')?.value);
        expect(/명동/.test(q || ''), `뒤로 가니 검색어가 사라짐(${q})`);
        await page.close();
      },
    ],
    [
      '퀴즈 풀기',
      async (W) => {
        const page = await open(W, '/');
        await page.evaluate(() => document.getElementById('entry-quiz')?.click());
        await waitFor(page, () => /퀴즈 시작하기/.test(document.body.innerText));
        expect(await clickText(page, /퀴즈 시작하기/), '시작 단추가 없음');
        await sleep(900);
        const before = await text(page);
        const picked = await page.evaluate(() => {
          const o = [...document.querySelectorAll('[role=dialog] button')].filter(
            (b) =>
              b.offsetParent &&
              !/닫기|다음에/.test(b.innerText + (b.getAttribute('aria-label') || '')),
          );
          if (o.length < 2) return false;
          o[0].click();
          return true;
        });
        expect(picked, '답 단추가 2개 미만');
        await sleep(900);
        expect((await text(page)) !== before, '답을 눌렀는데 화면이 안 바뀜');
        await page.close();
      },
    ],
    [
      '세례명 카드',
      async (W) => {
        const page = await open(W, '/');
        await page.evaluate(() => document.getElementById('entry-baptism-card')?.click());
        await waitFor(page, () =>
          [...document.querySelectorAll('[role=dialog] button')].some((b) =>
            /^가롤로/.test(b.innerText.trim()),
          ),
        );
        const before = await text(page);
        const ok = await page.evaluate(() => {
          const o = [...document.querySelectorAll('[role=dialog] button')].find(
            (b) => b.offsetParent && /^가롤로/.test(b.innerText.trim()),
          );
          if (!o) return false;
          o.click();
          return true;
        });
        expect(ok, '세례명 목록이 없음');
        await sleep(1200);
        expect(
          (await text(page)) !== before ||
            (await page.evaluate(() => !!document.querySelector('[role=dialog] img'))),
          '이름을 골랐는데 카드가 안 나옴',
        );
        await page.close();
      },
    ],
  );
}

for (const [name, fn] of FLOWS) {
  if (ONLY && !ONLY.some((o) => name.includes(o))) continue;
  for (const W of WIDTHS) {
    let result = '통과';
    ctx = await browser.createBrowserContext();
    try {
      const r = await fn(W);
      if (typeof r === 'string') result = r;
    } catch (e) {
      result = '실패: ' + String(e.message || e).slice(0, 120);
    }
    await ctx.close().catch(() => {});
    rows.push({ name, W, result });
    console.log(`${result.startsWith('실패') ? '✗' : '✓'} ${name} @${W} — ${result}`);
  }
}
await browser.close();
fs.writeFileSync(`${OUT}/결과.json`, JSON.stringify(rows, null, 1));
const bad = rows.filter((r) => r.result.startsWith('실패'));
if (bad.length) {
  console.error(
    `::error::동작 점검 실패 ${bad.length}건 — ` + bad.map((b) => `${b.name}@${b.W}`).join(', '),
  );
  process.exit(1);
}
console.log('동작 점검 통과');
