/* global document, window, getComputedStyle, innerWidth, innerHeight, Image */
// 3D 가상순례(/visit/) 동작 점검: 폰·PC 폭에서 ☰ 메뉴·종료·장소 이동·초 켜기·화면 오류를 직접 눌러 본다.
// 사용: BASE=http://localhost:4174/visit/ CHROME=/usr/bin/google-chrome node scripts/ops/behavior-check-3d.mjs
// 안전: 서버에 쓰는 요청(Supabase·api POST 등)은 막고, 실시간 방 연결(/matchmake)도 막아 혼자 보기로 연다 — 운영 DB·남의 화면에 아무것도 남기지 않는다.
// 의존성: puppeteer-core (CI 에서 --no-save 로 설치)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const BASE = (process.env.BASE || 'http://localhost:4174/visit/').replace(/\/?$/, '/');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = process.env.OUT || 'behavior-3d-out';
const WIDTHS = (process.env.WIDTHS || '360,390,1440').split(',').map(Number);
const ENTER_MS = Number(process.env.ENTER_MS || 90000); // 소프트웨어 그림(GPU 없음)은 느리다
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  // GPU 가 없는 CI 에서는 소프트웨어 WebGL(SwiftShader)로 그린다
  protocolTimeout: 300000,
  args: [
    '--no-sandbox',
    '--mute-audio',
    '--ignore-gpu-blocklist',
    // CI(GPU 없음)에서는 SOFTWARE_GL=1 로 소프트웨어 WebGL(SwiftShader)을 쓴다. 맥북은 기본 GPU
    ...(process.env.SOFTWARE_GL === '1'
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
      : []),
  ],
});
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
const rec = (W, name, ok, info = '') => {
  rows.push({ W, name, ok, info });
  console.log(ok ? 'PASS' : 'FAIL', W, name, info);
};

// 화면에 나는 «진짜 오류»만 센다 — 방 연결을 일부러 막았으므로 그 실패·자원 불러오기 실패는 제외
const IGNORE =
  /Failed to load resource|matchmake|WebSocket|ERR_|net\]|favicon|Bad Gateway|supabase|\[candles\]|GPU stall|swiftshader|GL Driver/i;

async function openWorld(W) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  const navs = [];
  page.on('pageerror', (e) => errors.push('EXC ' + String(e.message).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORE.test(m.text()))
      errors.push('console ' + m.text().slice(0, 200));
  });
  await page.setViewport({
    width: W,
    height: W < 768 ? 800 : 900,
    isMobile: W < 768,
    hasTouch: W < 1024,
  });
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = r.url();
    // 내가 연 3D 주소 밖으로 나가는 문서 이동(종료 단추 등)은 기록만 하고 막는다
    if (
      r.isNavigationRequest() &&
      r.frame() === page.mainFrame() &&
      !u.startsWith(BASE) &&
      r.resourceType() === 'document'
    ) {
      navs.push(u);
      return r.abort();
    }
    if (/\/matchmake/.test(u)) return r.abort();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(r.method()) && /supabase\.co|\/api\//.test(u))
      return r.abort();
    r.continue();
  });
  await page.goto(BASE + '?nointro&entry', { waitUntil: 'domcontentloaded', timeout: 60000 });
  // 가볍게(모바일) 화질로 — CI 의 소프트웨어 그림에서도 끝까지 돌게
  await page.waitForSelector('#nick', { timeout: 30000 });
  await page.evaluate(() => {
    document.getElementById('nick').value = 'QA';
    const q = document.getElementById('quality');
    if (q) q.value = 'low';
    document.getElementById('enter').click();
  });
  await page.waitForFunction(() => window.__vhk && window.__vhk.space, { timeout: ENTER_MS });
  await sleep(1500);
  return { ctx, page, errors, navs };
}

const visible = (page, sel) =>
  page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return false;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
  }, sel);

const clickSel = (page, sel) =>
  page.evaluate((s) => {
    document.querySelector(s).click();
  }, sel);

// 카드 안 단추를 글자로 찾아 누른다
const clickCardButton = (page, re, scope = '#card button') =>
  page.evaluate(
    (src, sc) => {
      const rx = new RegExp(src);
      const b = [...document.querySelectorAll(sc)].find(
        (x) => rx.test(x.textContent) && !x.disabled,
      );
      if (!b) return false;
      b.click();
      return true;
    },
    re,
    scope,
  );

const spaceId = (page) => page.evaluate(() => window.__vhk.space.id);
const waitSpace = (page, id) =>
  page.waitForFunction(
    (i) => window.__vhk.space && window.__vhk.space.id === i,
    { timeout: ENTER_MS },
    id,
  );

// 성탄 카드 기도 봉투(2026-12-27, 1월 22일까지): CI 빌드에는 운영 DB 주소가 없으므로 시험용 기도 4개를 직접 걸어
// «봉투가 걸린다 → 누른 봉투의 기도가 열린다 → 다음 기도 → 트리 카드에 읽기 단추» 를 확인한다(화면에는 이 시험에서만 걸린다)
async function xmasTest(W, page) {
  const FX = ['기도 하나', '기도 둘', '기도 셋', '기도 넷'].map((b, i) => ({ id: i + 1, body: b }));
  const hung = await page
    .evaluate((l) => {
      const V = window.__vhk;
      // 트리 앞으로 옮겨 선다(머리 위 표지는 22 m 안에서만 보인다)
      const t = V.space.interactables.find((x) => x.id === 'prayer-tree');
      if (t)
        V.player.place(
          new V.player.pos.constructor(t.anchor.x + 2, t.anchor.y - 1.6, t.anchor.z + 3),
          0,
        );
      V.hangXmas(l);
      return !!V.space.interactables.find((x) => x.id === 'xmas-card');
    }, FX)
    .then(async (ia) => {
      await sleep(1500); // 머리 위 표지는 다음 그림 때 문서에 붙는다
      const badge = await page.evaluate(() =>
        [...document.querySelectorAll('.badge')].some((b) =>
          /성탄 카드 기도 4통/.test(b.textContent),
        ),
      );
      return { ia, badge };
    });
  if (Date.now() >= Date.parse('2027-01-23T00:00:00+09:00')) {
    rec(W, '성탄 카드 봉투: 1월 22일 뒤에는 걸리지 않는다', !hung.ia);
    return;
  }
  rec(
    W,
    '성탄 카드 봉투: 트리에 걸리고 머리 위 표지가 뜬다',
    hung.ia && hung.badge,
    JSON.stringify(hung),
  );
  if (!hung.ia) return;
  // 실제로 화면에서 봉투를 «맞힐» 수 있는지(빈 경계 때문에 광선이 빗나가던 12/27 사고를 막는 시험) — 트리 정면에 카메라를 두고 봉투 자리로 광선을 쏜다
  const aim = await page.evaluate(async () => {
    const V = window.__vhk;
    const ia = V.space.interactables.find((x) => x.id === 'xmas-card');
    const t = V.space.interactables.find((x) => x.id === 'prayer-tree');
    const cx = t.anchor.x - 5.4,
      cz = t.anchor.z,
      gy = t.anchor.y - 1.6;
    window.__cam = { p: [cx, gy + 4.5, cz + 13], t: [cx, gy + 5.2, cz] };
    await new Promise((r) => setTimeout(r, 800));
    const im = V.space.pickables.find((o) => o.userData.ia === ia);
    const M = new V.camera.matrixWorld.constructor();
    const p = new V.player.pos.constructor();
    let hit = 0;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, M);
      p.setFromMatrixPosition(M).project(V.camera);
      const r = V.farPick(((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight);
      if (r && r.ia === ia && r.hit.instanceId === i) hit++;
    }
    window.__cam = null;
    return hit;
  });
  rec(W, '성탄 카드 봉투: 화면에서 봉투를 눌러 맞힐 수 있다', aim > 0, `${aim}/4`);
  const read = () =>
    page.evaluate(() => ({
      open: !document.getElementById('card').hidden,
      title: document.getElementById('cardTitle').textContent,
      body:
        document.getElementById('cardBody')?.textContent ??
        document.getElementById('card').textContent,
      r: document.getElementById('card').getBoundingClientRect().toJSON(),
    }));
  await page.evaluate(() => {
    const V = window.__vhk;
    const ia = V.space.interactables.find((x) => x.id === 'xmas-card');
    V.act({ ia, hit: { distance: 1, instanceId: 2 } });
  });
  await sleep(500);
  let c = await read();
  rec(
    W,
    '성탄 카드 봉투: 누른 봉투의 기도가 열린다',
    c.open && /3 \/ 4/.test(c.title) && c.body.includes('기도 셋'),
    c.title,
  );
  rec(
    W,
    '성탄 카드 봉투: 카드가 화면 폭 안에 들어온다',
    c.r.left >= -1 && c.r.right <= W + 1,
    `${Math.round(c.r.left)}~${Math.round(c.r.right)}`,
  );
  await page.screenshot({ path: `${OUT}/${W}-성탄카드-봉투.png` });
  await clickCardButton(page, '다음 기도', '#cardActions button');
  await sleep(300);
  c = await read();
  rec(
    W,
    '성탄 카드 봉투: «다음 기도»로 넘어간다',
    /4 \/ 4/.test(c.title) && c.body.includes('기도 넷'),
    c.title,
  );
  await clickSel(page, '#cardClose');
  await page.evaluate(() => {
    const V = window.__vhk;
    const ia = V.space.interactables.find((x) => x.id === 'prayer-tree');
    if (ia) V.act({ ia, hit: { distance: 1 } });
  });
  await sleep(1500);
  const btn = await page.evaluate(() =>
    [...document.querySelectorAll('#cardActions button')].some((b) =>
      /성탄 카드 기도 읽기 \(4\)/.test(b.textContent),
    ),
  );
  rec(W, '성탄 카드 봉투: 기도 트리 카드에 «성탄 카드 기도 읽기» 단추가 있다', btn);
  await clickSel(page, '#cardClose');
  await sleep(300);
}

async function menuOpen(page, phone) {
  if (!phone) return;
  if (!(await visible(page, '#tools'))) {
    await clickSel(page, '#btnMenu');
    await sleep(300);
  }
}

// 초 켜기: 그 공간의 봉헌초 자리 앞에서 «누르기» → 카드 → 기도 하나 고르기 → 켜진 초가 늘었는지
async function candleTest(W, page, label, pick) {
  const ia = await page.evaluate((src) => {
    const f = new Function('i', 'return (' + src + ')');
    const i = window.__vhk.space.interactables.find((x) => x.kind === 'candle' && f(x));
    return i ? { id: i.id, title: i.title, a: [i.anchor.x, i.anchor.y, i.anchor.z] } : null;
  }, pick);
  rec(W, `${label}: 봉헌초 자리가 있다`, !!ia, ia ? ia.title : '');
  if (!ia) return;
  const before = await page.evaluate(() => window.__vhk.space.candles.filter((c) => c.lit).length);
  await page.evaluate((a) => {
    const P = window.__vhk.player;
    P.place(new P.pos.constructor(a[0], 1.2, a[2] + 1.2), 0);
  }, ia.a);
  await sleep(800);
  await page.evaluate((id) => {
    const i = window.__vhk.space.interactables.find((x) => x.id === id);
    window.__vhk.act({ ia: i, hit: { distance: 1 } });
  }, ia.id);
  await sleep(700);
  const cardOpen = await page.evaluate(() => !document.getElementById('card').hidden);
  rec(W, `${label}: 초 카드가 열린다`, cardOpen);
  if (!cardOpen) return;
  const picked = await clickCardButton(
    page,
    '^(?!.*(직접|로그인|기도 지향 쓰기|이 기도로|더보기|닫기))',
    '#cardActions button',
  );
  rec(W, `${label}: 기도를 골라 누를 수 있다`, picked);
  await sleep(2500);
  const after = await page.evaluate(() => window.__vhk.space.candles.filter((c) => c.lit).length);
  rec(W, `${label}: 초가 켜진다`, after === before + 1, `${before}→${after}`);
  // 촛불 둘레에 «까만 네모»가 없는지 — 불꽃이 화면에 찍힌 자리 둘레 픽셀을 본다
  const spot = await page.evaluate(() => {
    const V = window.__vhk;
    const c = V.space.candles.find((x) => x.lit);
    if (!c) return null;
    const p = new V.player.pos.constructor();
    c.flame.getWorldPosition(p);
    p.project(V.camera);
    if (p.z > 1) return { off: true };
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
  });
  if (spot && !spot.off && spot.x > 20 && spot.y > 20 && spot.x < W - 20 && spot.y < 760) {
    const shot = await page.screenshot({ encoding: 'base64' });
    const black = await page.evaluate(
      async (b64, sx, sy) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + b64;
        await img.decode();
        const k = img.width / innerWidth;
        const cv = document.createElement('canvas');
        const R = 28;
        cv.width = cv.height = R * 2;
        const g = cv.getContext('2d');
        g.drawImage(img, (sx - R) * k, (sy - R) * k, R * 2 * k, R * 2 * k, 0, 0, R * 2, R * 2);
        const d = g.getImageData(0, 0, R * 2, R * 2).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] < 6 && d[i + 1] < 6 && d[i + 2] < 6) n++;
        return n / (R * 2 * R * 2);
      },
      shot,
      spot.x,
      spot.y,
    );
    rec(
      W,
      `${label}: 촛불 둘레에 까만 네모가 없다`,
      black < 0.25,
      `순검정 ${(black * 100).toFixed(0)}%`,
    );
    fs.writeFileSync(`${OUT}/${W}-${label.replace(/\s/g, '')}-초.png`, Buffer.from(shot, 'base64'));
  } else {
    rec(
      W,
      `${label}: 촛불 둘레에 까만 네모가 없다`,
      true,
      '불꽃이 화면 밖이거나 초가 안 켜져 픽셀은 못 봄(초 켜짐은 바로 위 항목이 판정)',
    );
  }
}

for (const W of WIDTHS) {
  const phone = W < 768;
  let w;
  try {
    w = await openWorld(W);
  } catch (e) {
    rec(W, '3D 입장(화면이 뜬다)', false, String(e).slice(0, 160));
    continue;
  }
  const { ctx, page, errors, navs } = w;
  try {
    rec(W, '3D 입장(화면이 뜬다)', true);
    const hudOk = await visible(page, '#hud');
    rec(W, '위쪽 안내줄(HUD)이 보인다', hudOk);

    // ① 위쪽 단추: 폰은 «☰ 메뉴», PC 는 가로 단추줄
    if (phone) {
      rec(W, '폰: «☰ 메뉴» 단추가 보인다', await visible(page, '#btnMenu'));
      rec(W, '폰: 접힌 상태에서는 단추 목록이 숨어 있다', !(await visible(page, '#tools')));
      await clickSel(page, '#btnMenu');
      await sleep(300);
      rec(W, '폰: ☰ 를 누르면 목록이 펼쳐진다', await visible(page, '#tools'));
      const txt = await page.evaluate(() => ({
        end: document.getElementById('btnEnd').textContent,
        sp: document.getElementById('btnSpace').textContent,
        endVis: !!document.getElementById('btnEnd').offsetParent,
        spVis: !!document.getElementById('btnSpace').offsetParent,
        aria: document.getElementById('btnMenu').getAttribute('aria-expanded'),
      }));
      rec(
        W,
        '폰: «3D 성지순례 종료»가 보인다',
        txt.endVis && /3D 성지순례 종료/.test(txt.end),
        txt.end.trim(),
      );
      rec(W, '폰: «장소 이동»이 보인다', txt.spVis && /장소 이동/.test(txt.sp), txt.sp.trim());
      rec(W, '폰: 펼치면 aria-expanded=true', txt.aria === 'true');
      await page.screenshot({ path: `${OUT}/${W}-메뉴펼침.png` });
      await clickSel(page, '#btnMenu');
      await sleep(300);
      rec(W, '폰: ☰ 를 다시 누르면 접힌다', !(await visible(page, '#tools')));
    } else {
      rec(W, 'PC: «☰ 메뉴»는 숨어 있다', !(await visible(page, '#btnMenu')));
      const pos = await page.evaluate(() => {
        const r = (id) => document.getElementById(id).getBoundingClientRect();
        const a = r('btnEnd'),
          b = r('btnSpace'),
          c = r('btnTour');
        return {
          ay: a.top,
          by: b.top,
          cy: c.top,
          ax: a.left,
          bx: b.left,
          cx: c.left,
          w: a.width,
          h: a.height,
        };
      });
      const row =
        Math.abs(pos.ay - pos.by) < 12 &&
        Math.abs(pos.ay - pos.cy) < 12 &&
        pos.ax !== pos.bx &&
        pos.w > 0 &&
        pos.h > 0;
      rec(W, 'PC: 위쪽 단추줄이 가로로 한 줄에 보인다', row, JSON.stringify(pos));
      await page.screenshot({ path: `${OUT}/${W}-단추줄.png` });
    }

    // ② 장소 이동 → 지하성당, 목록에 대흥동성당
    await menuOpen(page, phone);
    await clickSel(page, '#btnSpace');
    await sleep(500);
    const list = await page.evaluate(() =>
      [...document.querySelectorAll('#card button')].map((b) => b.textContent.trim()),
    );
    rec(
      W,
      '장소 이동 창에 «명동대성당 지하성당»이 있다',
      list.some((t) => /명동대성당 지하성당/.test(t)),
      list.join(' | ').slice(0, 120),
    );
    rec(
      W,
      '장소 이동 창에 «대흥동성당»이 있다',
      list.some((t) => /대흥동성당/.test(t)),
    );
    rec(W, '폰: 메뉴 안 단추를 누르면 목록이 접힌다', !phone || !(await visible(page, '#tools')));
    await page.screenshot({ path: `${OUT}/${W}-장소이동.png` });
    await clickCardButton(page, '^🗺️ 명동대성당 지하성당');
    try {
      await waitSpace(page, 'chapel');
      rec(W, '«명동대성당 지하성당»으로 들어간다', true);
    } catch {
      rec(W, '«명동대성당 지하성당»으로 들어간다', false, '공간이 안 바뀜');
    }
    await sleep(1500);

    // ③ 지하성당: 지하 묘소 봉헌초(있으면)
    if ((await spaceId(page)) === 'chapel') {
      await candleTest(W, page, '지하성당', 'true');
    }

    // ④ 대흥동성당 들어가기
    await menuOpen(page, phone);
    await clickSel(page, '#btnSpace');
    await sleep(500);
    await clickCardButton(page, '^🗺️ 대흥동성당');
    try {
      await waitSpace(page, 'daeheung');
      rec(W, '«대흥동성당»으로 들어간다', true);
    } catch {
      rec(W, '«대흥동성당»으로 들어간다', false, '공간이 안 바뀜');
    }
    await sleep(1500);

    // ⑤ 명동 구내로 돌아와 제대 봉헌대 초
    await menuOpen(page, phone);
    await clickSel(page, '#btnSpace');
    await sleep(500);
    await clickCardButton(page, '^🗺️ 명동대성당 구내');
    try {
      await waitSpace(page, 'cathedral');
    } catch {
      rec(W, '명동 구내로 돌아온다', false, '공간이 안 바뀜');
    }
    if ((await spaceId(page)) === 'cathedral') {
      await sleep(1500);
      await candleTest(W, page, '제대 봉헌대', "i.title.includes('제대')");
      await xmasTest(W, page);
    }

    // ⑥ 종료 단추: 3D 밖(메인 사이트 «/»)으로 나가는 길
    await menuOpen(page, phone);
    const href = await page.evaluate(() => document.getElementById('btnEnd').href);
    const u = new URL(href);
    rec(
      W,
      '종료 단추가 메인 사이트 처음 화면을 가리킨다',
      u.pathname === '/' && !u.pathname.startsWith('/visit'),
      href,
    );
    await clickSel(page, '#btnEnd');
    await sleep(1200);
    rec(
      W,
      '종료 단추를 누르면 3D 밖으로 이동을 시도한다',
      navs.some((x) => new URL(x).pathname === '/'),
      navs.join(',').slice(0, 100),
    );

    rec(
      W,
      '화면 오류(콘솔 error·예외)가 없다',
      errors.length === 0,
      errors.slice(0, 3).join(' ; '),
    );
  } catch (e) {
    rec(W, '시험 자체가 멈춤', false, String(e).slice(0, 200));
    try {
      await page.screenshot({ path: `${OUT}/${W}-멈춤.png` });
    } catch {
      // 사진을 못 찍어도 시험 결과는 그대로 남긴다
    }
  }
  await ctx.close();
}

await browser.close();
const bad = rows.filter((r) => !r.ok);
fs.writeFileSync(`${OUT}/결과.json`, JSON.stringify(rows, null, 1));
console.log(
  `\n3D 동작 점검: 통과 ${rows.length - bad.length} / ${rows.length}, 실패 ${bad.length}`,
);
process.exit(bad.length ? 1 : 0);
