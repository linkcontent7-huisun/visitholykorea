// 3D 안내 소리로 읽히는 문구를 전부 모아, public/audio/guide/<해시>.m4a 파일이 있는지 맞춰 본다.
// 쓰는 법: (visit-3d 에서 `npx vite --port 5311 --strictPort` 를 켜 둔 뒤)
//   node tools/guide-voice/collect.mjs http://localhost:5311/visit/ [--write 문구목록.json]
// 파일이 없는 문구가 하나라도 있으면 종료 코드 1 — 문구를 더하거나 고친 뒤 이 검사를 돌려 «기계음으로 떨어지는 문구»를 잡는다.
// 모으는 곳: ① 공간마다 설명대 글(holos) ② 십자가의 길 처마다 글 ③ main.ts 의 askBar(...) 문구(글자 그대로인 것) ④ 갈래가 있는 문구(flowChoices·밖으로 나가기)는 실제로 불러 읽힌 글을 받는다.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://localhost:5311/visit/';
const wi = args.indexOf('--write'); const outFile = wi >= 0 ? args[wi + 1] : null;
const norm = (t) => t.replace(/\s*\n+\s*/g, ' ').trim();                 // main.ts speak() 와 같은 정리
export const speakHash = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };

// ③ main.ts 에서 글자 그대로인 askBar 문구를 뽑는다. 첫 인자가 글자 그대로도 알려진 갈래도 아니면 실패 — 새 문구는 여기에 등록하게 한다
const src = readFileSync(join(root, 'src/main.ts'), 'utf8');
const literal = new Set(); const unknown = [];
for (const m of src.matchAll(/askBar\(([^\n]*)/g)) {
  const rest = m[1];
  const strs = [...rest.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1]);
  if (/^'/.test(rest) || /^plazaTree \? '/.test(rest)) { const cut = rest.split(/,\s*(?:buttons|\[|\()/)[0]; for (const x of cut.matchAll(/'((?:[^'\\]|\\.)*)'/g)) literal.add(x[1]); }
  else if (/^`제\$\{k \+ 1\}처|^`\$\{h\.title\}|^text,|^`지금 둘러볼|^text\b/.test(rest) || /^function askBar|askBar\(text: string/.test(rest)) { /* 아래에서 따로 모은다 */ }
  else unknown.push(rest.slice(0, 80));
}
// flowChoices 의 `const text = ... ? '..' : ...` 갈래 문구
const ft = /const text = stDone && alDone \?([^\n]*)\n/.exec(src);
if (ft) for (const x of ft[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)) literal.add(x[1]);
if (unknown.length) { console.error('등록되지 않은 askBar 문구 형태가 있습니다 — tools/guide-voice/collect.mjs 를 고쳐 주세요:\n' + unknown.join('\n')); process.exit(2); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dir = mkdtempSync(join(tmpdir(), 'vhkgv-')); const port = 9400 + Math.floor(Math.random() * 300);
const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--headless=new', '--no-sandbox', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pend = new Map();
for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const pg = l.find((t) => t.type === 'page'); if (pg) { ws = new WebSocket(pg.webSocketDebuggerUrl); break; } } catch { /* 기다림 */ } await sleep(500); }
await new Promise((r) => ws.addEventListener('open', r));
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, timeout: 180000 })).result?.result?.value;
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

const phrases = new Map();   // 정리한 문구 → 어디서
const add = (t, where) => { const n = norm(t); if (n && !phrases.has(n)) phrases.set(n, where); };
for (const t of literal) add(t, 'main.ts');
for (const sp of ['cathedral', 'daeheung', 'chapel']) {
  await send('Page.navigate', { url: `${url}?space=${sp}&nointro&avatar=gabriel` });
  await sleep(6000);
  await ev(`document.getElementById('nick').value='점검'; document.getElementById('enter').click(); new Promise(async r=>{let k=0; while(!(window.__vhk&&__vhk.holos&&__vhk.holos.length)&&k<400){await new Promise(q=>setTimeout(q,500));k++} r(k)})`);
  const holos = JSON.parse((await ev(`JSON.stringify(__vhk.holos.map(h=>({id:h.ia.id,title:h.title,body:h.body})))`)) ?? '[]');
  for (const h of holos) {
    add(`${h.title}\n${h.body}`, `${sp} 설명대 ${h.id}`);
    if (/^station\d+$/.test(h.id)) add(`${h.title.replace(/^십자가의 길 /, '')}\n${h.body}`, `${sp} 십자가의 길 ${h.id}`);
  }
  // 갈래가 있는 문구는 실제로 불러 읽힌 글을 받는다(소리를 켜지 않아도 __speakLog 에 쌓인다)
  await ev(`window.__speakLog=[]; const v=__vhk; const P=v.points; try{ for (const a of [[],['stations-all'],['candle-altar'],['stations-all','candle-altar']]) { P.delete('stations-all'); P.delete('candle-altar'); a.forEach(x=>P.add(x)); v.flowChoices(); } P.delete('stations-all'); P.delete('candle-altar'); v.exitBubble(); }catch(e){} 1`);
  for (const t of JSON.parse((await ev(`JSON.stringify(window.__speakLog||[])`)) ?? '[]')) add(t, `${sp} 불러서 받음`);
  console.error(`${sp}: 설명대 ${holos.length}곳`);
  if (!holos.length) { console.error(`${sp}: 설명대 글을 하나도 못 받았습니다(3D 가 안 열린 것) — 통과로 치지 않습니다`); proc.kill(); process.exit(3); }
}
proc.kill();

const guideDir = join(root, 'public/audio/guide');
const missing = [], have = [];
for (const [t, where] of phrases) (existsSync(join(guideDir, speakHash(t) + '.m4a')) ? have : missing).push({ text: t, hash: speakHash(t), where });
console.log(`문구 ${phrases.size}개 · 파일 있음 ${have.length} · 없음(기계음으로 읽힘) ${missing.length}`);
for (const m of missing) console.log(`  없음 ${m.hash} [${m.where}] ${m.text.slice(0, 50)}…`);
if (outFile) writeFileSync(outFile, JSON.stringify({ all: [...phrases.keys()].map((t) => ({ text: t, hash: speakHash(t) })), missing }, null, 1));
process.exit(missing.length ? 1 : 0);
