// 대흥동성당(대전, 1962, 국가등록문화유산) — 3D 시범 공간 (2026-12-05 대흥동 PR ②, B1~B7)
//
// 근거: 기획자료/3D-계획/성지-작업/대흥동/02-치수표.md(100년사 도면 502~511쪽을 읽은 값), 02-명세.md, 사진(100년사·국가유산청·성미술 책자).
// 치수표의 ✅ 값은 그대로, 🔶(그림에서 잰 값)은 ±0.2 m 안팎, 도면에 없는 것(벽 두께·문 폭·창 크기 등)은 [추론]으로 적는다.
// 사장님 결정(12-05): 실제 방향 그대로(정면 동쪽 — 성당은 정문 +z 로 짓고 해의 방위만 돌린다, sunYaw) · 2층 올라감 · 종·성수 찍기 뺌 ·
//   벽화·스테인드글라스는 원본 그림을 쓰지 않고 색·배치만 단순화 · 부속 건물·신자 모습 없음.
//
// 좌표(1 = 1 m): 정면 벽(X9) z = 0, 종탑 앞끝(X11) z = +2.2, 제대 뒤끝(X0) z = -48.6. 폭 x = ±12.8(25.6 m).
// 땅 y = 0, 본당 바닥 F = 1.5(땅보다 약 1.5 m 높다 🔶).
import * as THREE from 'three';
import { plantTrees, type Planting } from '../sitemap/trees.ts';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box, cyl, extrude, shapeFrom } from '../geo.ts';
import { textPanel } from '../textures.ts';
import type { SiteData } from '../sitemap/siteMap.ts';
import { Registry, pews, candleStand, floorPlate } from './props.ts';
import { buildPrayerTree } from './prayerTree.ts';
import { SPACES, STATION_NAMES } from '../../shared/spaces.ts';
import { RELIEF_ART_NOTE } from '../prayers.ts';
import type { CandleRt, DoorRt, SpaceBuild, Station, WindowLight, Zone } from './types.ts';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ── 도면 치수(02-치수표) ──
const F = 1.5;                                   // 본당 바닥 높이 🔶
const W_OUT = 12.8, W_IN = 10.8;                 // 바깥 폭 25.6 ✅ · 안쪽 폭 21.6 ✅ (톱니 띠 2.0 ✅)
const X0 = -48.6, X1 = -41.05, X7 = -10.15, X8 = -5.15, X9 = 0, X11 = 2.2; // 길이 방향 축선 ✅
const BAY = 5.15;                                // 회중석 칸 ✅
const EAVE = F + 9.765, RIDGE = F + 12.75;       // 처마·마루(바닥에서) 🔶
const CEIL_SIDE = F + 8.7, CEIL_MID = F + 11.5;  // 실내 천장 꺾임 🔶
const GALLERY = F + 5.25;                        // 2층 성가대석 바닥 🔶
const ALTAR_UP = 0.9;                            // 제단 FL+900 ✅
const WALL_T = 0.3;                              // 벽 두께 [추론] — 도면에 숫자 없음
// 종탑 3단(땅에서): 밑단 폭 12.0 → 15.7 m · 둘째 단 7.2 → 24.5 m · 몸통 3.6 → 29.0 m, 몸통 꼭대기 32.8 m, 십자가 끝 37.16 m 🔶
const TOWER_Z0 = X8, TOWER_Z1 = X11;             // 깊이 7.35 ✅
const TIERS: [number, number][] = [[6.0, 15.7], [3.6, 24.5], [1.8, 32.8]];
const CROSS_TOP = 37.16;
// 실제 방위: 정면(종탑 쪽)이 동북동 — 구내 지도(OSM way 727934719)의 긴 축이 북쪽에서 시계 방향 약 66°. 해의 방위를 그만큼 돌린다(main.ts setHour)
const FRONT_BEARING = 66;

export function buildDaeheung(M: Mats, site: SiteData | null, opts: { light?: boolean } = {}): SpaceBuild {
  const kit = new Kit();
  kit.walkTop = GALLERY + 2.6;                   // 2층 성가대석 높이까지 자동 충돌에 넣는다
  const reg = new Registry();
  const windows: WindowLight[] = [];

  // ── 재질(이 성당 전용 — 색은 사진을 보고 단순화) ──
  const std = (color: number, rough = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  // 2026-12-06 다듬기(사장님 답): 색은 100년사 사진(480·497~501쪽)과 국가유산청 정면 사진을 보고 단순화
  const mortar = std(0xf1eee7, 0.9);             // 흰 모르타르 칠(외벽)
  const inner = std(0xf1ece2, 0.95, { side: THREE.DoubleSide, emissive: 0x332e26 }); // 실내 흰 벽·천장(은은히 밝게 — 2층이 너무 어두웠다)
  const cream = std(0xeadcc2, 0.85, { emissive: 0x2c2418 });   // 실내 크림색 틀·기둥(499쪽 계단식 틀)
  const altarWall = std(0xe6d8be, 0.85, { emissive: 0x2c2418 }); // 제대 벽(499쪽: 밝은 베이지)
  const roofMat = std(0x3f6fa8, 0.45, { metalness: 0.35, side: THREE.DoubleSide }); // 파란 금속 지붕(498쪽 항공·지붕 사진)
  const greenBand = std(0x2f9a5c, 0.6);          // 지붕 가장자리 초록 띠(498쪽)
  const darkGlass = std(0x2b3a48, 0.22, { metalness: 0.5 });   // 바깥에서 본 창
  const canopyMat = std(0xcfa591, 0.75);         // 정문 차양·문틀(분홍빛 돌, 498쪽 «주 출입구»)
  const plinth = std(0xc9c2b6, 0.95);            // 기단
  const reliefMat = std(0xe8e2d6, 0.8);          // 흰 부조 표지(십자가의 길)
  const groundMat = M.paving;
  const lightStrip = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xfff1d2, emissiveIntensity: 1.1, roughness: 0.8 });
  const oak = std(0xd8a868, 0.5, { emissive: 0x1e140a }); // 밝은 참나무 신도석(499쪽)
  const floorMat = std(0xeadfca, 0.28, { envMapIntensity: 1.2 }); // 윤이 나는 베이지 바닥(499쪽)
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const rng = (seed: number) => { let r = seed * 9301 + 49297; return () => ((r = (r * 9301 + 49297) % 233280) / 233280); };
  // 유리화 — 원본 그림을 베끼지 않고 색·구도만(성미술 책자 10·11쪽): 1층은 납선 격자의 옅은 유리 + 아래쪽 1/3 에 색 장면, 2층은 격자 가득 짙은 색 조각
  // 2차(사장님 12-06): 흰 빛에 묻혀 흐렸다 → 창 전체를 진한 색 조각으로 채우고, 창마다 무늬(마름모·띠·둥근 꽃창·꺾쇠·흩뿌림)와 색 조합을 다르게
  const GPAL = [
    ['#1a4fd0', '#f2b705', '#d42a1e', '#1e8f4a', '#2f74f0'],
    ['#2a62e0', '#e8407a', '#f5c518', '#7a2fc0', '#1640a8'],
    ['#c8201a', '#f29a0c', '#1d4fd8', '#f5d23a', '#8a1a14'],
    ['#1b7f9e', '#2a52c8', '#e9b310', '#c22a2a', '#0f4a8a'],
    ['#6a2fb8', '#1f5fe0', '#f0c020', '#e0402a', '#2a2f9a'],
    ['#14883e', '#f2c41a', '#2a5ad8', '#e26a12', '#0e5a2a'],
    ['#d02a5a', '#2a4fd0', '#f6d24a', '#1f9a7a', '#7a1a40'],
  ];
  const mosaic = (W: number, H: number, cw: number, ch: number, seed: number, pal: string[], kind: number) => tex(W, H, (g) => {
    const r = rng(seed), cols = W / cw, rows = H / ch, n = pal.length, mc = (cols - 1) / 2, mr = (rows - 1) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let k: number;
      const dx = i - mc, dy = j - mr;
      if (kind === 0) k = Math.floor(Math.abs(dx) + Math.abs((j % 8) - 3.5)) + Math.floor(j / 8);            // 마름모
      else if (kind === 1) k = (i + Math.floor(j / 3)) % 2 === 0 ? 0 : 1 + (Math.floor(j / 6) % (n - 1));     // 비스듬한 띠
      else if (kind === 2) { const d = Math.hypot(dx, dy), R0 = cols * 0.42; k = d < R0 ? Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * 6) : d < R0 + 0.8 ? 2 : (j % 4 < 2 ? 0 : 4); } // 둥근 꽃창
      else if (kind === 3) k = Math.floor((j + Math.abs(dx) * 2) / 3);                                         // 꺾쇠
      else k = r() < 0.45 ? 0 : Math.floor(r() * n);                                                            // 흩뿌림(파랑이 많게)
      if (r() < 0.12) k += 1 + Math.floor(r() * (n - 1));
      const c = new THREE.Color(pal[((k % n) + n) % n]!).offsetHSL(0, 0.05, (r() - 0.5) * 0.08);
      g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * cw, j * ch, cw, ch);
    }
    g.strokeStyle = '#1e1e1e'; g.lineWidth = 2;
    for (let y = 0; y <= H; y += ch) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let x = 0; x <= W; x += cw) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  });
  const glass1 = (seed: number, blue = false) => M.glass(blue
    ? mosaic(48, 384, 12, 16, seed + 11, ['#1d4fa8', '#2f6fd0', '#7fb2ec', '#123a80'], 4)
    : mosaic(48, 384, 8, 12, seed * 37 + 11, GPAL[(seed * 3) % GPAL.length]!, seed % 5));
  const glass2 = (seed: number) => M.glass(mosaic(64, 96, 8, 8, seed * 53 + 501, GPAL[(seed * 5 + 2) % GPAL.length]!, (seed + 2) % 5));

  /** (x0,z0)→(x1,z1) 사이의 벽(아래 y0, 높이 h, 두께 t) */
  const wallSeg = (x0: number, z0: number, x1: number, z1: number, y0: number, h: number, mat: THREE.Material, t = WALL_T, o: { collide?: boolean } = {}) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    return kit.add(box(len, h, t), mat, { pos: [(x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2], rot: [0, Math.atan2(-dz, dx), 0], collide: o.collide ?? true });
  };

  // ── 땅 · 마당 ──
  kit.add(box(700, 0.2, 700), groundMat, { pos: [0, -0.1, -20], collide: true });
  {
    // 성당 마당: 붉은 벽돌 포장(498쪽 «성당 마당» 항공 사진) — 대지 범위는 [추론] 본당 둘레 약 10 m
    const bt = tex(128, 128, (g) => {
      const r = rng(5);
      g.fillStyle = '#7a4434'; g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) for (let x = -(y / 16 % 2) * 16; x < 128; x += 32) { const v = Math.floor(r() * 30); g.fillStyle = `rgb(${150 + v},${78 + v / 2},${60 + v / 3})`; g.fillRect(x + 1, y + 1, 30, 14); }
    });
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(30, 40);
    kit.add(new THREE.PlaneGeometry(60, 80), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85 }), { pos: [3, 0.012, (X0 + X11 + 5.1) / 2 + 2], rot: [-Math.PI / 2, 0, 0], shadow: false });
  }
  // 본당 기단(바닥까지 1.5 m) — 회중석·제대 쪽
  kit.add(box(W_OUT * 2, F, X9 - X0), plinth, { pos: [0, F / 2, (X0 + X9) / 2], collide: true });
  // 정문 앞 단(계단 맨 위, 종탑 앞까지) + 앞 계단(폭 18 m ✅ · 길이 2.7 m ✅ · 단 수는 [추론] 9단)
  const LAND_Z = X11 + 2.4, STAIR_Z = LAND_Z + 2.7;
  kit.add(box(18.0, F, LAND_Z - X9), plinth, { pos: [0, F / 2, (X9 + LAND_Z) / 2], collide: true });
  for (let i = 0; i < 9; i++) {
    const h = F * (9 - i) / 9, z0 = LAND_Z + (2.7 * i) / 9, z1 = LAND_Z + (2.7 * (i + 1)) / 9;
    kit.add(box(18.0, h, z1 - z0), M.stone, { pos: [0, h / 2, (z0 + z1) / 2] });
  }
  kit.add(extrude(shapeFrom([[LAND_Z, 0], [STAIR_Z, 0], [LAND_Z, F + 0.02]]), 18.0), M.stone, { pos: [9.0, 0, 0], rot: [0, -Math.PI / 2, 0], colliderOnly: true });
  // 계단 양 끝의 둥근 화단(평면도 503쪽의 꼴) — 단순한 원기둥
  for (const s of [-1, 1]) kit.add(cyl(1.6, 1.6, 0.6, 20), plinth, { pos: [s * 9.8, 0.3, LAND_Z + 1.4], collide: true });

  // ── 본당 외벽 ──
  // 옆벽: X1~X7 6칸이 톱니 꼴(한 칸마다 비스듬한 면 + 세로 긴 창) ✅/🔶. 창은 바깥에서 어두운 유리, 안에서 색유리(단순화)
  const winH = 7.7, winY0 = F + 1.3;             // 창 높이 약 7.7 m·바닥에서 1.3 m 🔶
  let glassK = 0, glass2K = 0;
  for (const s of [1, -1]) {
    for (let k = 0; k < 6; k++) {
      const z0 = X1 + BAY * k, z1 = z0 + BAY;
      // 비스듬한 면: 뒤(z0)에서 바깥, 앞(z1)으로 갈수록 안쪽
      wallSeg(s * W_OUT, z0, s * W_IN, z1 - 0.05, F, EAVE - F, mortar);
      wallSeg(s * (W_OUT - 0.05), z0, s * (W_IN - 0.05), z1 - 0.05, F, CEIL_SIDE - F, inner, 0.05, { collide: false });
      // 세로 창이 있는 짧은 면(정면 쪽을 본다): 아래·위는 벽, 가운데는 유리
      const xm = s * (W_IN + W_OUT) / 2, wlen = W_OUT - W_IN;
      kit.add(box(wlen, winY0 - F, WALL_T), mortar, { pos: [xm, F + (winY0 - F) / 2, z1], collide: true });
      kit.add(box(wlen, EAVE - (winY0 + winH), WALL_T), mortar, { pos: [xm, (EAVE + winY0 + winH) / 2, z1] });
      // 창 면은 정면(+z) 쪽을 본다 — 실내는 z1 앞쪽이다. 유리는 폭 약 1.0 m(치수표 🔶), 양옆은 벽. 바깥은 어두운 유리, 안쪽은 1층 유리화
      const GW = 1.0, jamb = (wlen - GW) / 2;
      for (const js of [1, -1]) kit.add(box(jamb, winH, WALL_T), mortar, { pos: [xm + js * (GW / 2 + jamb / 2), winY0 + winH / 2, z1], collide: true });
      kit.add(box(GW, winH, 0.06), darkGlass, { pos: [xm, winY0 + winH / 2, z1 - 0.06] });
      kit.add(new THREE.PlaneGeometry(GW, winH), glass1(glassK++), { pos: [xm, winY0 + winH / 2, z1 + 0.11], shadow: false });
      kit.add(box(GW, winH, 0.2), mortar, { pos: [xm, winY0 + winH / 2, z1], colliderOnly: true });
      // 칸 사이 크림색 기둥(499쪽 — 실내 벽을 나누는 세로 기둥), 걷는 데 걸리지 않게
      kit.add(box(0.35, CEIL_SIDE - F, 0.45), cream, { pos: [s * (W_IN - 0.17), (F + CEIL_SIDE) / 2, z1 + 0.05], noCollide: true });
      windows.push({ pos: v3(xm, winY0 + winH / 2, z1), inward: v3(0, 0, 1), color: new THREE.Color([0x2856c9, 0xb3122e, 0xd4a017, 0x1f7a3e][k % 4]) });
    }
    // 정면 쪽(X7~X9)과 제대 쪽(X0~X1)은 곧은 벽
    wallSeg(s * W_OUT, X7, s * W_OUT, X9, F, EAVE - F, mortar);
    wallSeg(s * W_OUT, X0, s * W_OUT, X1, F, EAVE - 2.0, mortar);
    // 제대 쪽 끝의 세로 창 2줄(측면도 🔶) — 바깥에서만
    for (const dz of [-2.4, -5.0]) kit.add(box(0.06, winH, 1.0), darkGlass, { pos: [s * (W_OUT + 0.16), winY0 + winH / 2, X1 + dz] });
  }
  // 실내 옆벽(정면 쪽·제대 쪽 곧은 부분) 흰 면
  for (const s of [1, -1]) {
    kit.add(box(0.05, CEIL_SIDE - F, X9 - X7), inner, { pos: [s * (W_OUT - WALL_T / 2 - 0.03), (F + CEIL_SIDE) / 2, (X7 + X9) / 2], shadow: false });
  }
  // 정면 벽(X9): 종탑 밑단(폭 12) 양옆 날개 — 위층·아래층 세로 창 5줄씩(508쪽 🔶)
  for (const s of [1, -1]) {
    const xa = s * TIERS[0]![0], xb = s * W_OUT, xm = (xa + xb) / 2, ww = Math.abs(xb - xa);
    kit.add(box(ww, EAVE, WALL_T), mortar, { pos: [xm, EAVE / 2, X9], collide: true });
    // 정면 사진(국가유산청 01): 아래층은 작은 창, 위층(2층)은 키 큰 세로 창 — 5줄씩
    for (let c = 0; c < 5; c++) for (const [y0, h] of [[F + 1.1, 1.5], [GALLERY + 0.4, 3.6]] as [number, number][]) {
      const cx = xa + s * (0.9 + c * ((ww - 1.8) / 4));
      kit.add(box(0.72, h, 0.06), darkGlass, { pos: [cx, y0 + h / 2, X9 + WALL_T / 2 + 0.03] });
      kit.add(box(0.9, 0.1, 0.18), mortar, { pos: [cx, y0 - 0.05, X9 + WALL_T / 2 + 0.06] }); // 창턱
    }
    kit.add(box(ww + 0.3, 0.35, 0.7), mortar, { pos: [xm, EAVE + 0.17, X9 + 0.1] });               // 날개 위 처마돌림
    // 2층 색유리화 20점(상성규, 2001 — 종탑 계단 양쪽 10+10). 창마다 다른 무늬, 원본이 아닌 색·구도만
    for (let c = 0; c < 5; c++) for (const y0 of [GALLERY + 0.4, GALLERY + 2.2]) {
      const cx = xa + s * (0.9 + c * ((ww - 1.8) / 4));
      kit.add(new THREE.PlaneGeometry(0.68, 1.75), glass2(glass2K++), { pos: [cx, y0 + 0.88, X9 - WALL_T / 2 - 0.03], rot: [0, Math.PI, 0], shadow: false });
    }
  }
  // 현관과 회중석 사이 안쪽 벽(종탑 밑단 폭) — 가운데 4 m 는 뚫려 있다 [추론: 사진에 안쪽 문 모양 자료 없음]
  const IN_OPEN = 2.0, IN_TOP = GALLERY + 3.0;
  for (const s of [1, -1]) kit.add(box(TIERS[0]![0] - IN_OPEN, IN_TOP - F, WALL_T), inner, { pos: [s * (TIERS[0]![0] + IN_OPEN) / 2, (F + IN_TOP) / 2, X9], collide: true });
  kit.add(box(IN_OPEN * 2, IN_TOP - (F + 3.6), WALL_T), inner, { pos: [0, (IN_TOP + F + 3.6) / 2, X9] });
  // 뒷벽(X1 — 제대 뒤 실내 벽)과 제대 뒤 낮은 덩어리(X0~X1, 감실·제의실 — 바깥 모습만)
  kit.add(box(W_IN * 2, CEIL_SIDE - F + 2.6, WALL_T), altarWall, { pos: [0, F + (CEIL_SIDE - F + 2.6) / 2, X1], collide: true });
  kit.add(box(W_OUT * 2, F + 9.3 - F, X1 - X0), mortar, { pos: [0, F + 9.3 / 2, (X0 + X1) / 2], collide: true });
  kit.add(box(W_OUT * 2 + 0.6, 0.3, X1 - X0 + 0.6), roofMat, { pos: [0, F + 9.3 + 0.15, (X0 + X1) / 2] });

  // ── 지붕(맞배, 마루가 길이 방향 가운데, 기울기 약 13° 🔶) ──
  const roofPlane = (s: number, y0: number, y1: number, x0: number, mat: THREE.Material, z0: number, z1: number, thick = 0.25) => {
    const run = Math.abs(x0), rise = y1 - y0, len = Math.hypot(run, rise);
    return kit.add(box(len, thick, z1 - z0), mat, { pos: [s * run / 2, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, 0, s * -Math.atan2(rise, run)], shadow: true });
  };
  for (const s of [1, -1]) {
    roofPlane(s, EAVE, RIDGE, W_OUT + 0.35, roofMat, X1, X9 + 0.3);
    roofPlane(s, CEIL_SIDE, CEIL_MID, W_IN, inner, X1, X9, 0.05);                 // 실내 천장(접힌 판을 두 면으로 단순화)
  }
  // 천장 빛 띠: 칸마다 마루를 넘는 밝은 테(사진 499쪽의 계단식 빛 틀을 단순화)
  for (let k = 0; k <= 7; k++) {
    const z = X1 + 0.6 + k * BAY;
    if (z > X9 - 0.4) break;
    for (const s of [1, -1]) {
      const run = W_IN, rise = CEIL_MID - CEIL_SIDE, len = Math.hypot(run, rise);
      kit.add(box(len, 0.12, 0.35), lightStrip, { pos: [s * run / 2, (CEIL_SIDE + CEIL_MID) / 2 - 0.08, z], rot: [0, 0, s * -Math.atan2(rise, run)], shadow: false });
    }
  }
  // 지붕 가장자리 초록 띠와 마루(498쪽 항공·지붕 사진)
  for (const s of [1, -1]) kit.add(box(0.3, 0.5, X9 - X1 + 0.9), greenBand, { pos: [s * (W_OUT + 0.45), EAVE + 0.02, (X1 + X9) / 2 + 0.15] });
  {
    const run = W_OUT + 0.45, rise = RIDGE - EAVE, len = Math.hypot(run, rise), a = Math.atan2(rise, run);
    for (const z of [X1 - 0.15, X9 + 0.45]) for (const s of [1, -1]) kit.add(box(len, 0.45, 0.3), greenBand, { pos: [s * run / 2, (EAVE + RIDGE) / 2 + 0.2, z], rot: [0, 0, s * -a] });
  }
  kit.add(box(0.5, 0.14, X9 - X1 + 0.6), std(0xd9dde0, 0.5, { metalness: 0.4 }), { pos: [0, RIDGE + 0.2, (X1 + X9) / 2 + 0.15] });
  kit.add(box(W_OUT * 2 + 0.9, 0.35, 0.3), greenBand, { pos: [0, F + 9.3 + 0.2, X0 - 0.3] });
  // 정면 위 박공(날개 위 삼각 벽)
  kit.add(extrude(shapeFrom([[-W_OUT, EAVE], [W_OUT, EAVE], [0, RIDGE]]), WALL_T), mortar, { pos: [0, 0, X9 + WALL_T / 2], shadow: false });

  // ── 종탑(정면 가운데 돌출, 3단) ──
  // 밑단 안은 현관(걸어 들어간다) — 앞으로 나온 부분(z 0~2.2)만 벽을 세우고, 2층 높이 위로는 통째 덩어리
  const T0 = TIERS[0]![0];
  const towerSolidFrom = GALLERY + 3.0;
  for (const s of [1, -1]) wallSeg(s * T0, X9, s * T0, TOWER_Z1, 0, towerSolidFrom, mortar, 0.4);
  const DOOR_W = 3.2, DOOR_H = 3.4;              // 정문 폭·높이 [추론] — 도면에 숫자 없음(가운데 출입문 2쌍으로 보임 🔶)
  for (const s of [1, -1]) {
    const xa = s * (DOOR_W / 2), xb = s * T0, w = Math.abs(xb - xa);
    kit.add(box(w, towerSolidFrom, 0.4), mortar, { pos: [(xa + xb) / 2, towerSolidFrom / 2, TOWER_Z1], collide: true });
  }
  kit.add(box(DOOR_W, towerSolidFrom - (F + DOOR_H), 0.4), mortar, { pos: [0, (towerSolidFrom + F + DOOR_H) / 2, TOWER_Z1] });
  kit.add(box(T0 * 2 - 0.8, 0.3, TOWER_Z1 - X9), inner, { pos: [0, F + 4.2, (X9 + TOWER_Z1) / 2], shadow: false }); // 현관 천장
  // 단마다 덩어리 + 앞면 세로 띠(리브)와 세로 창
  let yBase = towerSolidFrom;
  TIERS.forEach(([hw, top], ti) => {
    const y0 = ti === 0 ? towerSolidFrom : yBase;
    if (ti === 0) {
      // 밑단: 앞으로 나온 부분(z 0~2.2)만 2층 높이부터, 본당 안으로 들어간 부분(z -5.15~0)은 지붕 마루 위부터 — 실내 천장 아래로 덩어리가 내려오지 않게
      kit.add(box(hw * 2, top - y0, TOWER_Z1 - X9), mortar, { pos: [0, (y0 + top) / 2, (X9 + TOWER_Z1) / 2] });
      kit.add(box(hw * 2, top - RIDGE, X9 - TOWER_Z0), mortar, { pos: [0, (RIDGE + top) / 2, (TOWER_Z0 + X9) / 2] });
    } else kit.add(box(hw * 2, top - y0, TOWER_Z1 - TOWER_Z0), mortar, { pos: [0, (y0 + top) / 2, (TOWER_Z0 + TOWER_Z1) / 2] });
    if (ti > 0) for (const s of [1, -1]) kit.add(box(0.3, top - y0, 0.35), mortar, { pos: [s * (hw - 0.15), (y0 + top) / 2, TOWER_Z1 + 0.17] });
    yBase = top;
  });
  // 세로 창(국가유산청 정면 사진): 부조 띠 위(땅에서 약 7.8 m)부터 — 몸통 4줄은 꼭대기 가까이, 둘째 단 양옆 2줄씩, 밑단 양옆 2줄씩.
  // 창 사이·양옆에 흰 세로 지느러미가 앞으로 나와 「하늘로 솟는」 세로선을 만든다. 창에는 1.2 m 마다 가로살
  const winCol = (x: number, w: number, y0: number, y1: number) => {
    kit.add(box(w, y1 - y0, 0.08), darkGlass, { pos: [x, (y0 + y1) / 2, TOWER_Z1 + 0.05] });
    for (let y = y0 + 1.2; y < y1 - 0.3; y += 1.2) kit.add(box(w, 0.06, 0.1), mortar, { pos: [x, y, TOWER_Z1 + 0.09] });
    for (const e of [-1, 1]) kit.add(box(0.14, y1 - y0 + 0.3, 0.42), mortar, { pos: [x + e * (w / 2 + 0.07), (y0 + y1) / 2, TOWER_Z1 + 0.2] });
  };
  for (const x of [-1.05, -0.35, 0.35, 1.05]) winCol(x, 0.48, 7.8, 31.0);
  for (const s of [1, -1]) {
    for (const x of [2.3, 2.95]) winCol(s * x, 0.44, 7.8, 23.6);
    for (const x of [4.35, 5.05]) winCol(s * x, 0.5, 7.8, 15.0);
    kit.add(box(0.08, 6.4, 0.5), darkGlass, { pos: [s * (TIERS[2]![0] + 0.04), 27.4, (TOWER_Z0 + TOWER_Z1) / 2 + 1.2] });   // 몸통 옆면 세로 창
    kit.add(box(0.08, 8.0, 0.5), darkGlass, { pos: [s * (TIERS[1]![0] + 0.04), 19.0, (TOWER_Z0 + TOWER_Z1) / 2 + 1.2] });   // 둘째 단 옆면
  }
  // 종 칸(꼭대기 약 31.4~32.6 m): 앞·옆에 가는 세로 틈(가림살) — 종은 짓지 않는다(사장님)
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) kit.add(box(0.16, 1.2, 0.08), darkGlass, { pos: [x, 32.0, TOWER_Z1 + 0.05] });
  for (const s of [1, -1]) for (const dz of [-2.4, -1.2, 0, 1.2, 2.4]) kit.add(box(0.08, 1.2, 0.16), darkGlass, { pos: [s * (TIERS[2]![0] + 0.04), 32.0, (TOWER_Z0 + TOWER_Z1) / 2 + dz] });
  // 꼭대기 십자가(끝 37.16 m)
  kit.add(box(0.35, CROSS_TOP - 32.8, 0.35), mortar, { pos: [0, (32.8 + CROSS_TOP) / 2, (TOWER_Z0 + TOWER_Z1) / 2] });
  kit.add(box(1.9, 0.35, 0.35), mortar, { pos: [0, CROSS_TOP - 1.2, (TOWER_Z0 + TOWER_Z1) / 2] });

  // ── 정문 차양(케노피)과 열두 사도 부조 띠 ──
  // 차양: 폭 약 13 m · 내민 길이 약 2.1 m · 바닥에서 약 3.0~3.7 m 🔶. 정면 사진처럼 앞 테두리가 얕은 V 주름으로 이어진다(분홍빛 돌)
  const CAN_Y = F + 3.5, CAN_D = 2.2, NPL = 8, PLW = 13.0 / NPL;
  kit.add(box(13.0, 0.25, CAN_D), canopyMat, { pos: [0, CAN_Y, TOWER_Z1 + CAN_D / 2] });
  for (let i = 0; i < NPL; i++) {
    const x = -6.5 + PLW * (i + 0.5), t = (i % 2 ? -1 : 1) * 0.16;
    kit.add(box(PLW + 0.06, 0.42, 0.22), canopyMat, { pos: [x, CAN_Y + 0.12 + Math.abs(Math.sin(t)) * PLW * 0.25, TOWER_Z1 + CAN_D], rot: [0, 0, t] });
  }
  // 문 세 칸을 나누는 분홍빛 돌기둥과 옆문(움직이지 않는 문짝 — 가운데 정문만 열린다)
  for (const x of [-(T0 - 0.35), -(DOOR_W / 2 + 0.35), DOOR_W / 2 + 0.35, T0 - 0.35]) kit.add(box(0.6, CAN_Y - F, 0.5), canopyMat, { pos: [x, (F + CAN_Y) / 2, TOWER_Z1 + 0.1], collide: true });
  for (const s of [1, -1]) kit.add(box(2.4, 3.0, 0.1), M.woodDark, { pos: [s * ((DOOR_W / 2 + 0.65 + T0 - 0.65) / 2), F + 1.5, TOWER_Z1 + 0.22] });
  // 열두 사도 부조(최종태·이남규, 1963) — 차양 바로 위 가로 띠. 작품을 옮기지 않고 서 있는 사람 꼴만 얕게 새긴 흰 판(12점 모두 조금씩 다른 자세)
  const apostle = (k: number) => {
    const draw = (g: CanvasRenderingContext2D, bump: boolean) => {
      const r = rng(k + 71); g.fillStyle = bump ? '#000' : '#efeae0'; g.fillRect(0, 0, 64, 150);
      g.fillStyle = bump ? '#fff' : '#d9d1c2'; g.strokeStyle = bump ? '#888' : '#c3b9a8'; g.lineWidth = 2;
      g.beginPath(); g.arc(32, 26, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(20, 40); g.lineTo(44, 40); g.lineTo(50 + r() * 6, 140); g.lineTo(14 - r() * 6, 140); g.closePath(); g.fill();
      for (let i = 0; i < 3; i++) { g.beginPath(); const x = 22 + i * 9 + r() * 4; g.moveTo(x, 55); g.lineTo(x + (r() - 0.5) * 8, 136); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(26, 52); g.lineTo(32 + (r() - 0.5) * 18, 52 + r() * 34); g.stroke();
      if (k % 3 === 0) { g.lineWidth = 3; g.beginPath(); g.moveTo(48, 30); g.lineTo(48, 140); g.stroke(); }
      if (k % 3 === 1) { g.fillRect(36, 70, 12, 15); }
    };
    return new THREE.MeshStandardMaterial({ map: tex(64, 150, (g) => draw(g, false)), bumpMap: tex(64, 150, (g) => draw(g, true), false), bumpScale: 4, roughness: 0.8 });
  };
  for (let i = 0; i < 12; i++) kit.add(box(0.86, 2.0, 0.1), apostle(i), { pos: [-5.5 + i * 1.0, CAN_Y + 1.45, TOWER_Z1 + 0.08] });
  kit.add(box(12.2, 0.12, 0.22), mortar, { pos: [0, CAN_Y + 2.5, TOWER_Z1 + 0.12] });
  // 정문 문짝(움직인다)
  const doorZ = TOWER_Z1;
  const leaves: { pivot: THREE.Object3D; sign: number }[] = [];
  const leafMeshes: THREE.Object3D[] = [];
  for (const s of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * DOOR_W / 2, F, doorZ);
    pivot.userData.dynamic = true; pivot.userData.noCollide = true; // 문짝은 지나간다(닫힌 문은 blockDoors 가 막는다)
    kit.root.add(pivot);
    leafMeshes.push(kit.add(box(DOOR_W / 2 + 0.03, DOOR_H, 0.12), M.woodDark, { parent: pivot, pos: [-s * (DOOR_W / 4 + 0.015), DOOR_H / 2, s * 0.004], dynamic: true }));
    kit.add(box(0.06, 0.5, 0.08), M.iron, { parent: pivot, pos: [-s * (DOOR_W / 2 - 0.18), 1.4, 0.1], dynamic: true });
    leaves.push({ pivot, sign: s > 0 ? -1 : 1 });
  }
  const doors: DoorRt[] = [{ id: 'front', leaves, blocker: new THREE.Box3(v3(-DOOR_W / 2, -1, doorZ - 0.45), v3(DOOR_W / 2, 10, doorZ + 0.45)), open: false, t: 0 }];
  reg.add(leafMeshes, { kind: 'door', id: 'front', title: '정문', body: '종탑 아래 정문입니다. 열고 닫을 수 있고, 문 상태는 모두에게 같이 보입니다.', anchor: v3(0, F + 1.6, doorZ) });

  // ── 실내 1층: 기둥 없는 회중석 ──
  kit.add(box(W_IN * 2, 0.04, X9 - X1), floorMat, { pos: [0, F + 0.02, (X1 + X9) / 2], shadow: false });
  kit.add(box(T0 * 2 - 0.8, 0.04, TOWER_Z1 - X9), M.tiles, { pos: [0, F + 0.02, (X9 + TOWER_Z1) / 2], shadow: false });
  // 제단(FL+900 ✅): X1~X2 깊이, 안쪽 폭 가득, 앞에 계단 3단 + 경사(충돌)
  const SAN_Z = X1 + BAY;                       // 제단 앞 가장자리(X2) 🔶
  kit.add(box(W_IN * 2, ALTAR_UP, SAN_Z - X1), M.marble, { pos: [0, F + ALTAR_UP / 2, (X1 + SAN_Z) / 2], collide: true });
  for (let i = 0; i < 3; i++) kit.add(box(W_IN * 2 - 6, ALTAR_UP * (3 - i) / 3, 0.36), M.marble, { pos: [0, F + ALTAR_UP * (3 - i) / 6, SAN_Z + 0.18 + i * 0.36] });
  kit.add(extrude(shapeFrom([[SAN_Z, F + ALTAR_UP], [SAN_Z + 1.1, F], [SAN_Z, F]]), W_IN * 2 - 6), M.marble, { pos: [W_IN - 3, 0, 0], rot: [0, -Math.PI / 2, 0], colliderOnly: true });
  // 제대 · 십자가 · 감실 쪽 벽의 세로 창(사진 499쪽, 단순화)
  const ALTAR_Z = X1 + 2.6;
  const altar = kit.add(box(2.6, 1.0, 1.0), M.marble, { pos: [0, F + ALTAR_UP + 0.5, ALTAR_Z], collide: true, dynamic: true });
  kit.add(box(2.7, 0.04, 1.1), M.cloth, { pos: [0, F + ALTAR_UP + 1.02, ALTAR_Z] });
  // 제대 벽(499쪽): 가운데 살짝 들어간 판 앞에 십자가, 양옆에 파란 세로 창 — 1층 유리화 14점 가운데 13·14번째로 센다
  kit.add(box(2.6, 7.2, 0.12), cream, { pos: [0, F + ALTAR_UP + 3.6, X1 + 0.2] });
  kit.add(box(0.2, 3.0, 0.12), M.woodDark, { pos: [0, F + ALTAR_UP + 4.2, X1 + 0.32] });
  kit.add(box(1.5, 0.2, 0.12), M.woodDark, { pos: [0, F + ALTAR_UP + 5.0, X1 + 0.32] });
  kit.add(box(0.22, 1.1, 0.1), std(0xf3efe6, 0.6), { pos: [0, F + ALTAR_UP + 4.55, X1 + 0.4] });
  for (const x of [-2.3, 2.3]) {
    kit.add(new THREE.PlaneGeometry(1.0, 5.2), glass1(glassK++, true), { pos: [x, F + ALTAR_UP + 4.0, X1 + 0.2], shadow: false });
    kit.add(box(1.3, 5.5, 0.1), cream, { pos: [x, F + ALTAR_UP + 4.0, X1 + 0.16] });
  }
  // 제단 쪽 계단식 틀 세 겹(499쪽): 안쪽으로 갈수록 좁아지는 크림색 문틀 — 걷는 데 걸리지 않게
  for (let j = 0; j < 3; j++) {
    const z = SAN_Z - 0.4 - j * 1.4, hx = W_IN - 0.4 - j * 1.6, yTop = CEIL_SIDE - 0.3 - j * 0.5;
    for (const s of [1, -1]) kit.add(box(0.5, yTop - F, 0.5), cream, { pos: [s * hx, (F + yTop) / 2, z], noCollide: true });
    const rise = (CEIL_MID - CEIL_SIDE) * (hx / W_IN), len = Math.hypot(hx, rise), a = Math.atan2(rise, hx);
    for (const s of [1, -1]) kit.add(box(len, 0.5, 0.5), cream, { pos: [s * hx / 2, yTop + rise / 2 - 0.25, z], rot: [0, 0, s * -a], noCollide: true });
  }
  reg.add(altar, { kind: 'info', id: 'altar', title: '제대', body: '본당 안쪽 끝, 단 위의 제대입니다. 기둥 없이 넓게 트인 회중석 어디에서나 제대가 보이도록 지어졌습니다.', anchor: v3(0, F + ALTAR_UP + 1.2, ALTAR_Z) });
  // 신도석: 가운데 통로 양쪽 두 덩이씩, 옆벽 쪽은 십자가의 길을 걷는 통로로 비운다
  const pewSpots: { x: number; y: number; z: number }[] = [];
  for (let z = SAN_Z + 3.4; z < X7 - 2.6; z += 1.18) // 맨 앞(2층 아래)에 가로 통로 약 3 m — 첫 처로 건너간다
    for (const x of [-6.3, -2.55, 2.55, 6.3]) pewSpots.push({ x, y: F, z });
  pews(kit, { ...M, pew: oak } as Mats, reg, pewSpots, 0, 3.5);
  // 제대 앞 봉헌대(대흥동 실제 자리는 자료 없음 — [추론] 제단 계단 앞 왼쪽)
  const ids = SPACES.daeheung.candles;
  const candlesIn = candleStand(kit, M, reg, v3(-6.2, F, SAN_Z + 1.6), 0, ids.slice(0, 6),
    '제대 앞 봉헌대', '제대를 바라보며 초를 하나 켜고 지향을 고릅니다. 켜진 초는 함께 있는 모두에게 보입니다.', '🕯️ 제대 앞 초 봉헌');
  kit.add(box(1.7, 0.86, 0.6), M.woodDark, { pos: [-6.2, F + 0.43, SAN_Z + 1.65], collide: true });

  // ── 십자가의 길 14처(이남규 부조, 1963) + 부통 신부 벽화(단순화) ──
  // 처의 실제 순서·자리는 자료에 없다 [추론] — 명동과 같게 오른쪽 벽 앞→안, 왼쪽 벽 안→앞. 비스듬한 옆벽 칸마다 하나(7칸 = 정면 쪽 곧은 벽 + 6칸)
  const STATION_BODY = '이남규 작가의 십자가의 길 14처 부조(1963)가 양쪽 벽에 이어집니다. 이 판은 작품을 옮긴 것이 아니라 자리만 나타낸 흰 표지입니다.';
  // 1~4처만 그림을 붙인다(사장님 2026-12-18 «C»). 5~14처는 흰 표지 그대로. 그림은 이남규 원작의 복제가 아니라 일반 도상으로 새로 그린 AI 그림 — 반드시 아래 정직 표기를 함께 보인다
  const ART_NOTE = ` ${RELIEF_ART_NOTE}`;
  const ART_GLOW = 0.45, ART_LIGHT = 0.6; // 시험으로 정한 값
  const artTex = (k: number) => {
    const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}site/relief/daeheung-station-0${k + 1}.jpg`);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const muralTex = (seed: number) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 192;
    const g = c.getContext('2d')!; let r = seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const cols = ['#c2341f', '#1f4fa0', '#e2a417', '#2f7a3a', '#7a2a7a', '#e86a1c'];
    g.fillStyle = '#f2ead8'; g.fillRect(0, 0, 128, 192);
    for (let i = 0; i < 9; i++) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]!; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 192, 14 + rnd() * 34, 18 + rnd() * 44, rnd() * 3, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  // 비스듬한 옆벽 칸에 한쪽 7처씩(정면 쪽 곧은 벽은 2층 계단 칸막이 뒤라 닿지 못한다)
  const stationAt = (k: number): { x: number; z: number; n: THREE.Vector3 } => {
    const side = k < 7 ? 1 : -1, slot = k < 7 ? k : 13 - k;   // 오른쪽: 0(정면 쪽)~6(제대 쪽) · 왼쪽: 7(제대 쪽)~13(정면 쪽)
    // 제대 쪽 첫 칸(X1~X2)은 제단(FL+0.9) 위라 쓰지 않는다 — 앞 두 칸에 둘씩, 나머지 세 칸에 하나씩
    const [bayK, f] = ([[5, 0.72], [5, 0.28], [4, 0.72], [4, 0.28], [3, 0.5], [2, 0.5], [1, 0.5]] as const)[slot]!;
    const z = X1 + BAY * (bayK + f), xw = W_OUT - (W_OUT - W_IN) * f;      // 비스듬한 면 위의 점
    const n = v3(-side * BAY, 0, -(W_OUT - W_IN)).normalize();              // 실내 쪽 법선(가운데·제대 쪽을 본다)
    return { x: side * xw + n.x * (WALL_T / 2 + 0.02), z: z + n.z * (WALL_T / 2 + 0.02), n };
  };
  for (let k = 0; k < 14; k++) {
    const s = stationAt(k);
    const n = s.n;
    const rotY = Math.atan2(n.x, n.z);
    const cy = F + 1.85;
    if (k < 4) {
      // 그림 판: 가로 1.6 × 세로 1.0667 m(그림 3:2) — 실제 부조 크기 자료 없음, «추정». 벽에서 5 cm 안 튀어나옴. noCollide: 벽 면에 붙은 얇은 장식(충돌은 벽이 대신 막는다), 통로 폭 변화 없음
      const ay = F + 2.5; // 눈높이(1.6)에 두면 순례자 머리·이름표가 가려 위로 올림(위 벽화 아래 0.12 m 남김)
      kit.add(box(1.64, 1.1067, 0.05), reliefMat, { pos: [s.x + n.x * 0.025, ay, s.z + n.z * 0.025], rot: [0, rotY, 0], noCollide: true, dynamic: true, shadow: false });
      // 그림 밝기: 실내 고른 빛이 약해(반구광 0.13) 같은 그림이 화면에서 절반(평균 166→83)으로 어두워졌다 → 그림 자체 빛(emissive)을 더해 읽히게
      const tex = artTex(k);
      kit.add(new THREE.PlaneGeometry(1.6, 1.0667), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: ART_GLOW, roughness: 0.85 }), { pos: [s.x + n.x * 0.052, ay, s.z + n.z * 0.052], rot: [0, rotY, 0], noCollide: true, dynamic: true, shadow: false });
      // 그림판만 비추는 작은 빛(거리 2.4 m 제한, 그림자 없음)
      const pl = new THREE.PointLight(0xfff0d8, ART_LIGHT, 2.4, 2); pl.position.set(s.x + n.x * 0.9, ay + 0.1, s.z + n.z * 0.9); kit.root.add(pl);
    } else
    kit.add(box(0.6, 0.75, 0.05), reliefMat, { pos: [s.x + n.x * 0.025, cy, s.z + n.z * 0.025], rot: [0, rotY, 0], noCollide: true, dynamic: true, shadow: false });
    const tagTex = textPanel([`제${k + 1}처`], 256, 150, '#ece6da', '#5a4a3a');
    const p = kit.add(new THREE.PlaneGeometry(0.24, 0.14), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.7 }), { pos: [s.x + n.x * 0.06, k < 4 ? F + 1.85 : cy - 0.5, s.z + n.z * 0.06], rot: [0, rotY, 0], dynamic: true, shadow: false, noCollide: true });
    // 부통 신부 벽화(1960년대, 2020년 재현) — 처 위 벽에 색이 강한 그림. 원본 그림이 아니라 색 덩어리로만
    kit.add(new THREE.PlaneGeometry(1.5, 2.3), new THREE.MeshStandardMaterial({ map: muralTex(k + 3), roughness: 0.9 }), { pos: [s.x + n.x * 0.04, F + 4.3, s.z + n.z * 0.04], rot: [0, rotY, 0], shadow: false });
    reg.add(p, { kind: 'info', id: `station${k}`, title: `십자가의 길 제${k + 1}처 — ${STATION_NAMES[k]}`, body: k < 4 ? STATION_BODY.replace('이 판은 작품을 옮긴 것이 아니라 자리만 나타낸 흰 표지입니다.', '이 벽의 판에는 새로 그린 그림을 걸었습니다.') + ART_NOTE : STATION_BODY, anchor: v3(s.x + n.x * 0.9, F + 1.6, s.z + n.z * 0.9) });
  }

  // ── 2층 성가대석(X7~X9, 깊이 10.15 ✅, 바닥 약 5.25 m 🔶) — 종탑 쪽 계단으로 올라간다(사장님: 올라갈 수 있게) ──
  const STAIR_X0 = 8.9, SX1 = W_OUT - WALL_T / 2, STAIR_Z0 = X9 - 1.6, STAIR_Z1 = X7 + 1.2; // 계단 폭: 칸막이(8.9)~바깥벽 안면(정면 쪽 곧은 벽은 바깥 폭에 있다)      // 계단: 정면 벽 안쪽 양 귀퉁이에서 제대 쪽으로 오른다 [추론 — 504쪽 꼴]
  kit.add(box(STAIR_X0 * 2, 0.35, X9 - X7), inner, { pos: [0, GALLERY - 0.175, (X7 + X9) / 2], collide: true });
  for (const s of [1, -1]) {
    kit.add(box(SX1 - STAIR_X0, 0.35, STAIR_Z1 - X7), inner, { pos: [s * (STAIR_X0 + SX1) / 2, GALLERY - 0.175, (X7 + STAIR_Z1) / 2], collide: true }); // 계단 꼭대기 층참
    // 계단(보이는 단) + 경사(충돌)
    const nSteps = 28, run = STAIR_Z0 - STAIR_Z1;
    for (let i = 0; i < nSteps; i++) {
      const z = STAIR_Z0 - (run * (i + 0.5)) / nSteps, top = F + ((GALLERY - F) * (i + 1)) / nSteps;
      kit.add(box(SX1 - STAIR_X0, 0.16, run / nSteps + 0.02), M.wood, { pos: [s * (STAIR_X0 + SX1) / 2, top - 0.08, z] });
    }
    kit.add(extrude(shapeFrom([[STAIR_Z0, F], [STAIR_Z1, GALLERY], [STAIR_Z1, F]]), SX1 - STAIR_X0), M.wood, { pos: [s > 0 ? SX1 : -STAIR_X0, 0, 0], rot: [0, -Math.PI / 2, 0], colliderOnly: true });
    // 계단 안쪽 칸막이 벽(아래를 막고 난간 구실)
    wallSeg(s * STAIR_X0, STAIR_Z0, s * STAIR_X0, STAIR_Z1, F, GALLERY - F + 1.0, inner, 0.15);
    // 오르간 상자(사진 500쪽: 성가대석 양옆의 나무 오르간, 단순화)
    kit.add(box(2.6, 4.2, 1.4), M.woodDark, { pos: [s * 6.6, GALLERY + 2.1, X9 - 1.2], collide: true });
    for (let p = 0; p < 7; p++) kit.add(cyl(0.07, 0.07, 2.6 + (p % 3) * 0.4, 8), M.pipe, { pos: [s * (5.6 + p * 0.33), GALLERY + 2.6, X9 - 1.95], shadow: false });
  }
  // 성가대석 앞 난간(떨어지지 않게) + 계단식 자리
  kit.add(box(STAIR_X0 * 2, 1.05, 0.15), inner, { pos: [0, GALLERY + 0.525, X7 + 0.08], collide: true });
  kit.add(box(STAIR_X0 * 2, 0.06, 0.25), M.woodDark, { pos: [0, GALLERY + 1.08, X7 + 0.08] });
  for (const s of [1, -1]) kit.add(box(SX1 - STAIR_X0, 1.05, 0.15), inner, { pos: [s * (STAIR_X0 + SX1) / 2, GALLERY + 0.525, X7 + 0.08], collide: true });
  for (let r = 0; r < 3; r++) kit.add(box(STAIR_X0 * 2 - 4, 0.18 * (r + 1), 1.1), M.wood, { pos: [0, GALLERY + 0.09 * (r + 1), X7 + 2.4 + r * 1.1], collide: true });

  // ── 루르드 성모상(김경란, 2017) — 실내 자리 자료 없음 [추론]: 제단 계단 앞 오른쪽 ──
  const lour = v3(7.6, F, SAN_Z + 1.8);
  kit.add(box(0.9, 0.9, 0.7), M.marble, { pos: [lour.x, F + 0.45, lour.z], collide: true });
  const lourStatue = kit.add(cyl(0.16, 0.24, 1.15, 14), std(0xf4f2ee, 0.5), { pos: [lour.x, F + 0.9 + 0.58, lour.z], dynamic: true });
  kit.add(new THREE.SphereGeometry(0.13, 14, 10), std(0xf4f2ee, 0.5), { pos: [lour.x, F + 0.9 + 1.28, lour.z], dynamic: true });
  kit.add(box(0.06, 0.6, 0.02), std(0x9ec6e8, 0.6), { pos: [lour.x, F + 0.9 + 0.75, lour.z + 0.22], shadow: false });
  reg.add(lourStatue, { kind: 'info', id: 'art-lourdes', title: '루르드 성모상', badge: '🙏 루르드 성모상', body: '성당 안에 모신 루르드 성모상입니다. 이 표지는 실제 상을 옮긴 것이 아니라 자리만 나타냅니다.', anchor: v3(lour.x, F + 2.4, lour.z) });

  // ── 마당 성모상(이남규, 1964) — 성당 오른쪽 성모동산 [추론: 성미술 책자 8 위치 그림과 100년사 478쪽 「성당 우측」] ──
  // 정면을 볼 때 오른쪽 = +x. 성모동산 둘레의 부속 건물은 짓지 않는다(사장님)
  const MARY = v3(W_OUT + 7.0, 0, X9 - 2.0), MARY_YAW = -Math.PI / 2;       // 상은 성당 쪽(-x)을 등지고 마당(+x) 쪽을 본다 [추론]
  const maryGroup = new THREE.Group(); maryGroup.position.copy(MARY); maryGroup.rotation.y = MARY_YAW + Math.PI; maryGroup.userData.dynamic = true;
  kit.root.add(maryGroup);
  const maryWhite = std(0xf6f4ef, 0.45);
  kit.add(box(1.6, 1.0, 1.6), plinth, { parent: maryGroup, pos: [0, 0.5, 0], collide: true, dynamic: true });
  const maryParts = [
    kit.add(cyl(0.3, 0.46, 2.0, 18), maryWhite, { parent: maryGroup, pos: [0, 2.0, 0], dynamic: true }),
    kit.add(new THREE.SphereGeometry(0.24, 18, 12), maryWhite, { parent: maryGroup, pos: [0, 3.25, 0], dynamic: true }),
    kit.add(box(0.22, 0.32, 0.18), maryWhite, { parent: maryGroup, pos: [0, 2.55, 0.3], dynamic: true }),   // 모은 두 손
  ];
  kit.add(new THREE.TorusGeometry(0.42, 0.04, 8, 28), M.gold, { parent: maryGroup, pos: [0, 3.3, -0.12], dynamic: true, shadow: false }); // 금빛 둥근 광배
  // 성모상 정면 기도 자리(6-3 #17): 상 앞 1.8 m 에 서서 상을 바라본다
  const maryFront = v3(Math.sin(MARY_YAW), 0, Math.cos(MARY_YAW));
  reg.add(maryParts, {
    kind: 'info', id: 'mary', title: '성모상', badge: '🙏 성모상',
    body: '성당 오른쪽 성모동산의 성모상입니다(이남규 작가, 1964). 두 손을 모은 흰 성모님과 금빛 광배 — 이 표지는 실제 상을 옮긴 것이 아니라 자리와 모습을 단순하게 나타냅니다.',
    anchor: v3(MARY.x, 3.4, MARY.z),
    stand: { pos: MARY.clone().addScaledVector(maryFront, 1.8 + 0.8), look: v3(MARY.x, 2.6, MARY.z) },
  });
  // 성모상 앞 봉헌대(제목에 「성모」 — 순례 안내가 이 봉헌대를 찾는다)
  const candlesOut = candleStand(kit, M, reg, MARY.clone().addScaledVector(maryFront, 1.3).add(v3(0, 0, 1.4)), MARY_YAW, ids.slice(6, 12),
    '성모상 앞 봉헌대', '성모님께 초를 하나 켜고 지향을 고릅니다. 켜진 초는 함께 있는 모두에게 보입니다.', '🕯️ 성모님께 초 봉헌', true);
  // 성모동산 낮은 화단과 소나무(498쪽 «성모동산» 사진: 굽은 붉은 줄기 위로 넓게 퍼진 솔잎 수관)
  // 2차(사장님 12-06): 접시 쌓은 모양 대신 명동 나무와 같은 방식(trees.ts — 가지를 뻗고 솔잎 무리를 붙인 소나무). 아래는 줄기 충돌만
  kit.add(cyl(4.2, 4.2, 0.3, 32), M.grass, { pos: [MARY.x, 0.15, MARY.z], shadow: false });
  const PINES: Planting[] = [
    { p: [MARY.x + 2.6, MARY.z - 2.2], sp: 'pine', h: 7.8 },
    { p: [MARY.x - 2.4, MARY.z + 2.6], sp: 'pine', h: 6.8 },
    { p: [MARY.x + 0.6, MARY.z + 3.6], sp: 'pine', h: 6.0 },
  ];
  for (const t of PINES) kit.add(cyl(0.24, 0.24, 2.4, 8), M.grass, { pos: [t.p[0], 1.2, t.p[1]], colliderOnly: true }); // 줄기 충돌(지나가지 못한다)

  // ── 기도의 크리스마스 트리(사장님 12-19) — 성당 정문 왼쪽 앞마당. 오른쪽 성모동산과 마주 본다 ──
  // 2026-12-25: 명동 최신 트리(prayerTree.ts — 가지 뻗은 전나무·전구·공·카드·눈사람, 내 봉투·봉헌초)를 그대로 쓴다. 자리는 그대로.
  const prayerTree = buildPrayerTree(kit, reg, -16.0, 0, 9.5);

  // ── 성미술 안내 지점(B7) — 글은 설명글-초안 «성미술 안내»에서 Codex 가 확인한 것만(종탑 높이·성모상 높이·재현 작가·2층 20점 등은 뺌) ──
  const ART: [string, string, string, THREE.Vector3, THREE.Vector3, number][] = [
    ['art-apostles', '열두 사도 부조', '정문 차양 위 가로 띠의 열두 사도 부조는 최종태·이남규 두 작가가 함께 만들어 1963년에 설치했습니다. 이 화면의 흰 판은 작품을 옮긴 것이 아니라 자리만 나타냅니다.', v3(0, CAN_Y + 1.3, TOWER_Z1 + 0.6), v3(-4.5, F, LAND_Z - 0.6), Math.PI],
    ['art-murals', '부통 신부 벽화', '십자가의 길 위 벽의 색이 강한 벽화는 프랑스 출신 부통 신부가 1960년대에 그렸습니다. 1970년대 말 흰 페인트로 덮였다가 2020년에 다시 그려 공개되었습니다. 이 화면의 그림은 원본이 아니라 색만 단순하게 흉내 낸 것입니다.', v3(W_IN - 1.2, F + 4.3, X7 - 6), v3(W_IN - 2.0, F, X7 - 7.5), -Math.PI / 2],
    ['art-glass', '스테인드글라스', '옆벽 세로 창의 스테인드글라스는 2007년에 새로 만든 14점입니다. 이 화면의 유리 무늬는 원본이 아니라 색과 배치만 단순하게 나타낸 것입니다.', v3(-W_IN + 0.5, F + 5.0, X7 - 12), v3(-W_IN + 1.6, F, X7 - 13.0), Math.PI / 2],
    ['art-bells', '종', '종탑 꼭대기에는 종 3개가 있고, 2019년 작은 종 8개를 더하며 자동으로 치게 바꾸었습니다. 세워질 때 이 종탑은 대전에서 가장 높았습니다. (이 화면에서는 종을 치지 않습니다)', v3(-3.0, F + 2.6, LAND_Z - 1.2), v3(-3.0, F, LAND_Z - 1.6), 0],
  ];
  // 성당에 없는 독서대 대신 바닥의 낮은 안내판(명동 v3-10 과 같은 방식, 걸리지 않는다)
  for (const [, title, body, , at, yaw] of ART) floorPlate(kit, M, reg, at, yaw, title, body, [title]);

  // ── 구내 지도(OSM) — 둘레 건물·도로(부속 건물은 짓지 않는다). 2026-12-06: 회색 상자 대신 밝은 벽·창 무늬·초록 옥상(498쪽 항공) ──
  const outdoor = new THREE.Group(); outdoor.userData.dynamic = true; outdoor.userData.noCollide = true; kit.root.add(outdoor);
  { const pines = plantTrees(PINES, () => 0.3, false, 21, [MARY.x, MARY.z], 1e6); // 498쪽 소나무는 키에 비해 수관이 좁다 — 나무마다 가로만 0.72 배로 줄인다(밑동 자리는 그대로)
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    pines.group.traverse((o) => {
      o.castShadow = true;
      const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh) return;
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); m.decompose(p, q, sc); sc.x *= 0.72; sc.z *= 0.72; im.setMatrixAt(i, m.compose(p, q, sc)); }
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      // 먼 데서 잎이 사라지던 것(사장님 12-06): 가는 솔잎은 축소판(밉맵)에서 투명도가 평균돼 기준(0.5) 아래로 떨어진다 — 이 세 그루만 축소판을 쓰지 않는다(명동 나무는 그대로)
      const lm = im.material as THREE.MeshStandardMaterial;
      if (im.name.startsWith('leaves-') && lm.map && lm.map.generateMipmaps) { const t = lm.map.clone(); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; lm.map = t; }
    });
    outdoor.add(pines.group); }
  if (site) {
    // 지도 좌표(x 동·z 남, 본당 중심이 원점) → 이 공간(정문 +z). 정면 방위 FRONT_BEARING(북에서 시계 방향)
    const b = THREE.MathUtils.degToRad(FRONT_BEARING);
    const fwd = { x: Math.sin(b), z: -Math.cos(b) }, right = { x: Math.sin(b + Math.PI / 2), z: -Math.cos(b + Math.PI / 2) };
    const CZ = (X0 + X9) / 2;                                              // 본당 몸체(종탑 뺌) 가운데
    const toLocal = (sx: number, sz: number): [number, number] => [-(sx * right.x + sz * right.z), sx * fwd.x + sz * fwd.z + CZ];
    const facade = tex(64, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5d6b78'; g.fillRect(12, 14, 40, 30); g.fillStyle = '#8796a3'; g.fillRect(12, 14, 40, 6); });
    facade.wrapS = facade.wrapT = THREE.RepeatWrapping; facade.repeat.set(1 / 3.4, 1 / 3.2); // 창 한 칸 = 가로 3.4 m · 층 3.2 m
    const walls = [0xf4f1ea, 0xe9e1d2, 0xdfe5ea, 0xf0e5d3, 0xe6e6e1, 0xdccfbe].map((c) => new THREE.MeshStandardMaterial({ map: facade, color: c, roughness: 0.85 }));
    const roofs = [std(0x3f9a62, 0.8), std(0x9b9d98, 0.9)];
    const all = [...(site.buildings ?? []), ...(site.farBuildings ?? [])] as { osmId: number; ring: [number, number][]; height?: number }[];
    for (const bd of all) {
      if (bd.osmId === site.mainBuilding) continue;
      const cx = bd.ring.reduce((a, p) => a + p[0], 0) / bd.ring.length, cz = bd.ring.reduce((a, p) => a + p[1], 0) / bd.ring.length;
      if (Math.hypot(cx, cz) < 48) continue;                                // 성당 대지 안(부속 건물)은 짓지 않는다 — 사장님 «빼기»
      const pts = bd.ring.map(([x, z]) => toLocal(x, z));
      const h = Math.min(60, Math.max(6.4, bd.height ?? 10));
      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      kit.add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), walls[bd.osmId % walls.length]!, { collide: true });
      kit.add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), roofs[bd.osmId % 3 === 0 ? 1 : 0]!, { pos: [0, h + 0.03, 0], shadow: false });
    }
    // 도로(2차, 사장님 12-06): 밝은 회색 아스팔트 + 흰 차선·횡단보도. 배치·폭은 지도(OSM) 그대로
    const rp: number[] = [], lp: number[] = [];
    const quad = (cx: number, cz: number, ux: number, uz: number, hl: number, hw: number) => {  // 중심·길 방향(단위)·반길이·반폭
      const vx = -uz, vz = ux, y = 0.05;
      const p = [[cx - ux * hl - vx * hw, cz - uz * hl - vz * hw], [cx + ux * hl - vx * hw, cz + uz * hl - vz * hw], [cx + ux * hl + vx * hw, cz + uz * hl + vz * hw], [cx - ux * hl + vx * hw, cz - uz * hl + vz * hw]];
      for (const i of [0, 1, 2, 0, 2, 3]) lp.push(p[i]![0]!, y, p[i]![1]!);
    };
    const roads = ((site.roads ?? []) as { line: [number, number][]; width?: number; area?: boolean; oneway?: boolean }[])
      .filter((rd) => !rd.area && rd.line.length >= 2).map((rd) => ({ w: Math.max(3, rd.width ?? 6), oneway: !!rd.oneway, L: rd.line.map(([x, z]) => toLocal(x, z)) }));
    // 교차로 = 세 갈래 이상 만나는 점(같은 길이 이어지는 점은 빼고)
    const deg = new Map<string, { n: number; w: number; p: [number, number] }>();
    for (const rd of roads) rd.L.forEach((pt, i) => {
      const key = `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`, e = deg.get(key) ?? { n: 0, w: 0, p: pt };
      e.n += (i > 0 ? 1 : 0) + (i + 1 < rd.L.length ? 1 : 0); e.w = Math.max(e.w, rd.w); deg.set(key, e);
    });
    const cross = [...deg.values()].filter((e) => e.n >= 3);
    const nearCross = (x: number, z: number) => cross.find((c) => Math.hypot(c.p[0] - x, c.p[1] - z) < c.w / 2 + 4.5);
    for (const rd of roads) {
      const w = rd.w / 2;
      for (let i = 0; i + 1 < rd.L.length; i++) {
        const [ax, az] = rd.L[i]!, [bx, bz] = rd.L[i + 1]!, dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, nx = -uz * w, nz = ux * w;
        rp.push(ax + nx, 0.03, az + nz, ax - nx, 0.03, az - nz, bx + nx, 0.03, bz + nz, bx + nx, 0.03, bz + nz, ax - nx, 0.03, az - nz, bx - nx, 0.03, bz - nz);
        if (Math.hypot((ax + bx) / 2, (az + bz) / 2 - CZ) > 220) continue;   // 차선은 성당 둘레만(먼 길은 보이지 않는다)
        // 가운데 선: 양방향 길은 흰 점선, 넓은 길(10 m 넘게)은 차로 경계 점선 둘 + 가장자리 실선
        const lanes = rd.w >= 10 ? [-w * 0.5, w * 0.5] : rd.oneway ? [] : [0];
        for (let t = 1.5; t + 1.5 < len; t += 6) {
          const cx = ax + ux * t, cz = az + uz * t;
          if (nearCross(cx, cz)) continue;
          for (const o of lanes) quad(cx - uz * o, cz + ux * o, ux, uz, 1.5, 0.08);
        }
        if (rd.w >= 10) for (let t = 0; t < len; t += 4) {
          const cx = ax + ux * (t + 2), cz = az + uz * (t + 2);
          if (t + 2 > len || nearCross(cx, cz)) continue;
          for (const o of [-(w - 0.4), w - 0.4]) quad(cx - uz * o, cz + ux * o, ux, uz, 2, 0.08);
        }
        // 횡단보도: 교차로에서 나가는 길 머리에 흰 줄무늬(길 방향으로 3 m, 폭 0.45 m 줄을 1 m 간격)
        for (const [sx, sz, dir] of [[ax, az, 1], [bx, bz, -1]] as [number, number, number][]) {
          const c = cross.find((e) => Math.hypot(e.p[0] - sx, e.p[1] - sz) < 0.2);
          if (!c || len < c.w / 2 + 6) continue;
          const d = c.w / 2 + 2.5, cx = sx + ux * d * dir, cz = sz + uz * d * dir;
          for (let o = -w + 0.6; o <= w - 0.5; o += 1.0) quad(cx - uz * o, cz + ux * o, ux, uz, 1.5, 0.225);
        }
      }
    }
    // 삼각형을 모두 위에서 보아 반시계로(뒤집힌 삼각형은 양면 재질에서 아래를 보는 면으로 칠해져 검게 보였다)
    for (const arr of [rp, lp]) for (let i = 0; i < arr.length; i += 9) {
      const x1 = arr[i + 3]! - arr[i]!, z1 = arr[i + 5]! - arr[i + 2]!, x2 = arr[i + 6]! - arr[i]!, z2 = arr[i + 8]! - arr[i + 2]!;
      if (z1 * x2 - x1 * z2 < 0) for (let k = 0; k < 3; k++) { const t = arr[i + 3 + k]!; arr[i + 3 + k] = arr[i + 6 + k]!; arr[i + 6 + k] = t; }
    }
    if (rp.length) {
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      rg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(rp.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      kit.add(rg, new THREE.MeshStandardMaterial({ color: 0x80848a, roughness: 0.92 }), { shadow: false });
    }
    if (lp.length) {
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      lg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(lp.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      kit.add(lg, new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), { shadow: false });
    }
  }

  const bvh = kit.finalize();

  // ── 둘러보기(안내 투어) 자리 ──
  const stations: Station[] = [
    { pos: v3(0, F, LAND_Z - 0.8), yaw: 0, pitch: 0.55, caption: '계단 위 — 세 단으로 좁아지며 오르는 종탑과 정문 차양의 열두 사도 부조.' },
    { pos: v3(0, 0, STAIR_Z + 12), yaw: 0, pitch: 0.28, caption: '정면 — 두 손을 모아 하늘로 올린 듯한 종탑(1962년, 국가등록문화유산).' },
    { pos: v3(0, F, X7 - 1.5), yaw: 0, pitch: 0.12, caption: '회중석 — 기둥 없이 넓게 트인 한 칸, 접힌 판 모양의 흰 천장.' },
    { pos: v3(W_IN - 2.2, F, X7 - 9), yaw: -Math.PI / 2 + 0.3, pitch: 0.15, caption: '옆벽 — 톱니 모양으로 꺾인 벽마다 세로로 긴 스테인드글라스.' },
    { pos: v3(0, F, SAN_Z + 5), yaw: 0, pitch: 0.08, caption: '제대 — 단 위의 제대와 뒤 벽의 십자가.' },
    { pos: v3(0, GALLERY, X7 + 3.8), yaw: 0, pitch: -0.08, caption: '2층 성가대석 — 오르간 사이에서 회중석과 제대를 내려다봅니다.' },
  ];

  const zones: Zone[] = [
    { name: '현관', box: new THREE.Box3(v3(-T0, -1, X9), v3(T0, 12, TOWER_Z1)), outdoor: 0.4 },
    { name: '2층 성가대석', box: new THREE.Box3(v3(-W_OUT, GALLERY - 0.5, X7), v3(W_OUT, 20, X9)), outdoor: 0.22 }, // 2층이 너무 어두웠다(사장님 12-06) — 정면 창빛을 조금 더
    { name: '제대', box: new THREE.Box3(v3(-W_IN, -1, X1), v3(W_IN, 20, SAN_Z + 1)), outdoor: 0.12 },
    { name: '회중석', box: new THREE.Box3(v3(-W_OUT, -1, X1), v3(W_OUT, 20, X9)), outdoor: 0.12 }, // 499쪽처럼 밝은 실내(사장님 12-06)
    { name: '앞마당', box: new THREE.Box3(v3(-200, -10, -200), v3(200, 80, 200)), outdoor: 1 },
  ];
  const spawnPos = v3(0, 0.02, STAIR_Z + 1.8);   // 입구 계단 아래(2026-12-18 사장님: «성당 입구 계단 아래 캐릭터가 서 있다가»)

  return {
    id: 'daeheung', title: SPACES.daeheung.title, root: kit.root, bvh,
    attribution: '둘레 건물 © OpenStreetMap contributors (ODbL) · 성당 모양·실내는 100년사 도면·사진을 참고한 재구성(실측 복제 아님) · 벽화·스테인드글라스는 원본이 아닌 단순화 · 앞마당 기도 트리는 실제 마당에 없는 제작자의 가상 장식',
    interactables: reg.interactables, pickables: reg.pickables,
    fx: { prayerTree: prayerTree.fx },
    doors, candles: [...candlesIn, ...candlesOut] as CandleRt[], zones, stations, windows,
    spawn: { pos: spawnPos, yaw: 0 },
    introFrom: v3(0, 0, STAIR_Z + 80),   // 평지 먼 곳(성당 전체가 보이는 거리)에서 곧게 다가온다
    flow: true,
    entrance: true,
    overview: { center: v3(0, 0, (X0 + STAIR_Z) / 2), height: 110 },
    barrier: { center: v3(0, 0, (X0 + STAIR_Z) / 2), r: 48 },
    introTitle: ['대흥동성당', '대전 · 1962'],
    sunYaw: THREE.MathUtils.degToRad(FRONT_BEARING - 180),
    fog: { near: 500, far: 4000 }, bloomSkyThreshold: 4,   // 안개를 걷어 하늘·거리가 보이게(사장님 12-06)
    outdoorGroup: outdoor,
    floorY: F,
    interior: new THREE.Box3(v3(-W_OUT, -1, X1), v3(W_OUT, 20, X9 + 0.05)),
    update() { void opts; },
  };
}
