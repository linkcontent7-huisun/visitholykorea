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
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box, cyl, extrude, shapeFrom } from '../geo.ts';
import { stainedGlass, textPanel } from '../textures.ts';
import type { SiteData } from '../sitemap/siteMap.ts';
import { Registry, pews, candleStand, floorPlate } from './props.ts';
import { SPACES, STATION_NAMES } from '../../shared/spaces.ts';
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
  const mortar = std(0xe8e5de, 0.92);            // 흰 모르타르 칠(외벽)
  const inner = std(0xf3f1ec, 0.95, { side: THREE.DoubleSide }); // 실내 흰 벽·천장
  const altarWall = std(0xd9c6a6, 0.9);          // 제대 뒤 베이지 벽(사진 499쪽)
  const roofMat = std(0x6d8596, 0.7, { side: THREE.DoubleSide }); // 파란빛 금속 지붕(항공 사진)
  const darkGlass = std(0x27303a, 0.35, { metalness: 0.4 });      // 바깥에서 본 창(어둡게)
  const canopyMat = std(0xb38a7c, 0.85);         // 정문 차양(분홍빛 갈색)
  const reliefMat = std(0xe2dccf, 0.8);          // 흰 부조
  const plinth = std(0xbdb6aa, 0.95);            // 기단
  const groundMat = M.paving;
  const lightStrip = new THREE.MeshStandardMaterial({ color: 0xfffaf0, emissive: 0xfff4dc, emissiveIntensity: 0.6, roughness: 0.8 });

  /** (x0,z0)→(x1,z1) 사이의 벽(아래 y0, 높이 h, 두께 t) */
  const wallSeg = (x0: number, z0: number, x1: number, z1: number, y0: number, h: number, mat: THREE.Material, t = WALL_T, o: { collide?: boolean } = {}) => {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    return kit.add(box(len, h, t), mat, { pos: [(x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2], rot: [0, Math.atan2(-dz, dx), 0], collide: o.collide ?? true });
  };

  // ── 땅 · 마당 ──
  kit.add(box(220, 0.2, 220), groundMat, { pos: [0, -0.1, -20], collide: true });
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
  const glassMats = [0, 1, 2, 3, 4, 5, 6].map((k) => M.glass(stainedGlass(400 + k * 17)));
  const glassFor = (k: number) => glassMats[k % glassMats.length]!;
  const winH = 7.7, winY0 = F + 1.3;             // 창 높이 약 7.7 m·바닥에서 1.3 m 🔶
  let glassK = 0;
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
      // 창 면은 정면(+z) 쪽을 본다 — 실내는 z1 앞쪽이다. 바깥(z1 뒤)은 어두운 유리, 안쪽은 색유리
      kit.add(box(wlen, winH, 0.06), darkGlass, { pos: [xm, winY0 + winH / 2, z1 - 0.06] });
      kit.add(new THREE.PlaneGeometry(wlen - 0.1, winH), glassFor(glassK++), { pos: [xm, winY0 + winH / 2, z1 + 0.11], shadow: false });
      kit.add(box(wlen, winH, 0.2), mortar, { pos: [xm, winY0 + winH / 2, z1], colliderOnly: true });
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
    for (let c = 0; c < 5; c++) for (const [y0, h] of [[F + 1.0, 3.2], [GALLERY + 0.6, 3.6]] as [number, number][]) {
      const cx = xa + s * (0.9 + c * ((ww - 1.8) / 4));
      kit.add(box(0.7, h, 0.06), darkGlass, { pos: [cx, y0 + h / 2, X9 + WALL_T / 2 + 0.03] });
    }
    // 2층 색유리화(종탑 계단 양쪽 10+10, 단순화) — 위층 창의 실내 쪽
    for (let c = 0; c < 5; c++) for (const y0 of [GALLERY + 0.6, GALLERY + 2.4]) {
      const cx = xa + s * (0.9 + c * ((ww - 1.8) / 4));
      kit.add(new THREE.PlaneGeometry(0.66, 1.6), glassFor(glassK++), { pos: [cx, y0 + 0.8, X9 - WALL_T / 2 - 0.03], rot: [0, Math.PI, 0], shadow: false });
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
    if (ti > 0) for (const s of [1, -1]) kit.add(box(0.3, top - y0, 0.25), mortar, { pos: [s * (hw - 0.15), (y0 + top) / 2, TOWER_Z1 + 0.12] });
    yBase = top;
  });
  // 세로 창: 몸통 4줄(가운데 띠 좌우 2줄씩)·둘째 단 양옆 2줄씩·밑단 양옆 2줄씩 — 땅에서 꼭대기 가까이까지 이어진다(508쪽 🔶)
  const slit = (x: number, y0: number, y1: number) => kit.add(box(0.32, y1 - y0, 0.06), darkGlass, { pos: [x, (y0 + y1) / 2, TOWER_Z1 + 0.23] });
  for (const x of [-1.25, -0.55, 0.55, 1.25]) slit(x, towerSolidFrom + 0.5, 29.0);
  for (const s of [1, -1]) {
    for (const x of [2.4, 3.1]) slit(s * x, towerSolidFrom + 0.5, 23.6);
    for (const x of [4.4, 5.2]) slit(s * x, towerSolidFrom + 0.5, 14.8);
    for (const x of [4.4, 5.2]) slit(s * x, F + DOOR_H + 0.6, towerSolidFrom - 0.2); // 앞 돌출부 아래쪽(문 위)
  }
  // 종 있는 칸(검게, 땅에서 약 29.0~32.4 m 🔶) — 옆면 가림살
  for (const s of [1, -1]) kit.add(box(0.06, 3.0, 3.0), darkGlass, { pos: [s * (TIERS[2]![0] + 0.04), 30.7, (TOWER_Z0 + TOWER_Z1) / 2] });
  kit.add(box(3.0, 3.0, 0.06), darkGlass, { pos: [0, 30.7, TOWER_Z1 + 0.24] });
  // 꼭대기 십자가(끝 37.16 m)
  kit.add(box(0.35, CROSS_TOP - 32.8, 0.35), mortar, { pos: [0, (32.8 + CROSS_TOP) / 2, (TOWER_Z0 + TOWER_Z1) / 2] });
  kit.add(box(1.9, 0.35, 0.35), mortar, { pos: [0, CROSS_TOP - 1.2, (TOWER_Z0 + TOWER_Z1) / 2] });

  // ── 정문 차양(케노피)과 열두 사도 부조 띠 ──
  // 차양: 폭 약 13 m · 내민 길이 약 2.1 m · 바닥에서 약 3.0~3.7 m 🔶 (위로 휘어 오른 끝을 기운 판으로 단순화)
  const CAN_Y = F + 3.6, CAN_D = 2.1;
  kit.add(box(13.0, 0.35, CAN_D), canopyMat, { pos: [0, CAN_Y, TOWER_Z1 + CAN_D / 2] });
  kit.add(box(13.4, 0.5, 0.25), canopyMat, { pos: [0, CAN_Y + 0.2, TOWER_Z1 + CAN_D], rot: [-0.35, 0, 0] });
  // 부조 띠: 차양 위 가로 띠에 12점(최종태·이남규, 1963) — 작품을 옮기지 않고 흰 판으로만
  for (let i = 0; i < 12; i++) {
    const x = -5.5 + i * 1.0;
    kit.add(box(0.78, 1.1, 0.12), reliefMat, { pos: [x, CAN_Y + 1.05, TOWER_Z1 + 0.26] });
  }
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
  kit.add(box(W_IN * 2, 0.04, X9 - X1), M.tiles, { pos: [0, F + 0.02, (X1 + X9) / 2], shadow: false });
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
  kit.add(box(0.18, 2.6, 0.1), M.woodDark, { pos: [0, F + 5.4, X1 + 0.25] });
  kit.add(box(1.4, 0.18, 0.1), M.woodDark, { pos: [0, F + 6.2, X1 + 0.25] });
  for (const x of [-3.2, -2.4, 2.4, 3.2]) kit.add(new THREE.PlaneGeometry(0.5, 3.8), glassFor(glassK++), { pos: [x, F + 5.6, X1 + 0.2], shadow: false });
  reg.add(altar, { kind: 'info', id: 'altar', title: '제대', body: '본당 안쪽 끝, 단 위의 제대입니다. 기둥 없이 넓게 트인 회중석 어디에서나 제대가 보이도록 지어졌습니다.', anchor: v3(0, F + ALTAR_UP + 1.2, ALTAR_Z) });
  // 신도석: 가운데 통로 양쪽 두 덩이씩, 옆벽 쪽은 십자가의 길을 걷는 통로로 비운다
  const pewSpots: { x: number; y: number; z: number }[] = [];
  for (let z = SAN_Z + 3.4; z < X7 - 2.6; z += 1.18) // 맨 앞(2층 아래)에 가로 통로 약 3 m — 첫 처로 건너간다
    for (const x of [-6.3, -2.55, 2.55, 6.3]) pewSpots.push({ x, y: F, z });
  pews(kit, M, reg, pewSpots, 0, 3.5);
  // 제대 앞 봉헌대(대흥동 실제 자리는 자료 없음 — [추론] 제단 계단 앞 왼쪽)
  const ids = SPACES.daeheung.candles;
  const candlesIn = candleStand(kit, M, reg, v3(-6.2, F, SAN_Z + 1.6), 0, ids.slice(0, 6),
    '제대 앞 봉헌대', '제대를 바라보며 초를 하나 켜고 지향을 고릅니다. 켜진 초는 함께 있는 모두에게 보입니다.', '🕯️ 제대 앞 초 봉헌');
  kit.add(box(1.7, 0.86, 0.6), M.woodDark, { pos: [-6.2, F + 0.43, SAN_Z + 1.65], collide: true });

  // ── 십자가의 길 14처(이남규 부조, 1963) + 부통 신부 벽화(단순화) ──
  // 처의 실제 순서·자리는 자료에 없다 [추론] — 명동과 같게 오른쪽 벽 앞→안, 왼쪽 벽 안→앞. 비스듬한 옆벽 칸마다 하나(7칸 = 정면 쪽 곧은 벽 + 6칸)
  const STATION_BODY = '이남규 작가의 십자가의 길 14처 부조(1963)가 양쪽 벽에 이어집니다. 이 판은 작품을 옮긴 것이 아니라 자리만 나타낸 흰 표지입니다.';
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
    kit.add(box(0.6, 0.75, 0.05), reliefMat, { pos: [s.x + n.x * 0.025, cy, s.z + n.z * 0.025], rot: [0, rotY, 0], noCollide: true, dynamic: true, shadow: false });
    const tagTex = textPanel([`제${k + 1}처`], 256, 150, '#ece6da', '#5a4a3a');
    const p = kit.add(new THREE.PlaneGeometry(0.24, 0.14), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.7 }), { pos: [s.x + n.x * 0.06, cy - 0.5, s.z + n.z * 0.06], rot: [0, rotY, 0], dynamic: true, shadow: false, noCollide: true });
    // 부통 신부 벽화(1960년대, 2020년 재현) — 처 위 벽에 색이 강한 그림. 원본 그림이 아니라 색 덩어리로만
    kit.add(new THREE.PlaneGeometry(1.5, 2.3), new THREE.MeshStandardMaterial({ map: muralTex(k + 3), roughness: 0.9 }), { pos: [s.x + n.x * 0.04, F + 4.3, s.z + n.z * 0.04], rot: [0, rotY, 0], shadow: false });
    reg.add(p, { kind: 'info', id: `station${k}`, title: `십자가의 길 제${k + 1}처 — ${STATION_NAMES[k]}`, body: STATION_BODY, anchor: v3(s.x + n.x * 0.9, F + 1.6, s.z + n.z * 0.9) });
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
  // 성모동산 낮은 화단
  kit.add(cyl(3.2, 3.2, 0.25, 28), M.grass, { pos: [MARY.x, 0.12, MARY.z], shadow: false });

  // ── 성미술 안내 지점(B7) — 글은 설명글-초안 «성미술 안내»에서 Codex 가 확인한 것만(종탑 높이·성모상 높이·재현 작가·2층 20점 등은 뺌) ──
  const ART: [string, string, string, THREE.Vector3, THREE.Vector3, number][] = [
    ['art-apostles', '열두 사도 부조', '정문 차양 위 가로 띠의 열두 사도 부조는 최종태·이남규 두 작가가 함께 만들어 1963년에 설치했습니다. 이 화면의 흰 판은 작품을 옮긴 것이 아니라 자리만 나타냅니다.', v3(0, CAN_Y + 1.3, TOWER_Z1 + 0.6), v3(-4.5, F, LAND_Z - 0.6), Math.PI],
    ['art-murals', '부통 신부 벽화', '십자가의 길 위 벽의 색이 강한 벽화는 프랑스 출신 부통 신부가 1960년대에 그렸습니다. 1970년대 말 흰 페인트로 덮였다가 2020년에 다시 그려 공개되었습니다. 이 화면의 그림은 원본이 아니라 색만 단순하게 흉내 낸 것입니다.', v3(W_IN - 1.2, F + 4.3, X7 - 6), v3(W_IN - 2.0, F, X7 - 7.5), -Math.PI / 2],
    ['art-glass', '스테인드글라스', '옆벽 세로 창의 스테인드글라스는 2007년에 새로 만든 14점입니다. 이 화면의 유리 무늬는 원본이 아니라 색과 배치만 단순하게 나타낸 것입니다.', v3(-W_IN + 0.5, F + 5.0, X7 - 12), v3(-W_IN + 1.6, F, X7 - 13.0), Math.PI / 2],
    ['art-bells', '종', '종탑 꼭대기에는 종 3개가 있고, 2019년 작은 종 8개를 더하며 자동으로 치게 바꾸었습니다. 세워질 때 이 종탑은 대전에서 가장 높았습니다. (이 화면에서는 종을 치지 않습니다)', v3(-3.0, F + 2.6, LAND_Z - 1.2), v3(-3.0, F, LAND_Z - 1.6), 0],
  ];
  // 성당에 없는 독서대 대신 바닥의 낮은 안내판(명동 v3-10 과 같은 방식, 걸리지 않는다)
  for (const [, title, body, , at, yaw] of ART) floorPlate(kit, M, reg, at, yaw, title, body, [title]);

  // ── 구내 지도(OSM) — 둘레 건물을 단순한 상자로(부속 건물은 짓지 않는다) ──
  const outdoor = new THREE.Group(); outdoor.userData.dynamic = true; outdoor.userData.noCollide = true; kit.root.add(outdoor);
  if (site) {
    // 지도 좌표(x 동·z 남, 본당 중심이 원점) → 이 공간(정문 +z). 정면 방위 FRONT_BEARING(북에서 시계 방향)
    const b = THREE.MathUtils.degToRad(FRONT_BEARING);
    const fwd = { x: Math.sin(b), z: -Math.cos(b) }, right = { x: Math.sin(b + Math.PI / 2), z: -Math.cos(b + Math.PI / 2) };
    const CZ = (X0 + X9) / 2;                                              // 본당 몸체(종탑 뺌) 가운데
    const toLocal = (sx: number, sz: number): [number, number] => [-(sx * right.x + sz * right.z), sx * fwd.x + sz * fwd.z + CZ];
    const bMat = std(0xb9b4ab, 0.95), bMat2 = std(0xa7aab0, 0.9);
    const all = [...(site.buildings ?? []), ...(site.farBuildings ?? [])] as { osmId: number; ring: [number, number][]; height?: number }[];
    for (const bd of all) {
      if (bd.osmId === site.mainBuilding) continue;
      const cx = bd.ring.reduce((a, p) => a + p[0], 0) / bd.ring.length, cz = bd.ring.reduce((a, p) => a + p[1], 0) / bd.ring.length;
      if (Math.hypot(cx, cz) < 48) continue;                                // 성당 대지 안(부속 건물)은 짓지 않는다 — 사장님 «빼기»
      const pts = bd.ring.map(([x, z]) => toLocal(x, z));
      const h = Math.min(60, Math.max(4, bd.height ?? 10));
      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
      kit.add(geo, bd.osmId % 2 ? bMat : bMat2, { parent: outdoor, collide: true, dynamic: true });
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
    { name: '2층 성가대석', box: new THREE.Box3(v3(-W_IN, GALLERY - 0.5, X7), v3(W_IN, 20, X9)), outdoor: 0 },
    { name: '제대', box: new THREE.Box3(v3(-W_IN, -1, X1), v3(W_IN, 20, SAN_Z + 1)), outdoor: 0 },
    { name: '회중석', box: new THREE.Box3(v3(-W_OUT, -1, X1), v3(W_OUT, 20, X9)), outdoor: 0 },
    { name: '앞마당', box: new THREE.Box3(v3(-200, -10, -200), v3(200, 80, 200)), outdoor: 1 },
  ];
  const spawnPos = v3(0, F + 0.02, LAND_Z - 0.9);

  return {
    id: 'daeheung', title: SPACES.daeheung.title, root: kit.root, bvh,
    attribution: '둘레 건물 © OpenStreetMap contributors (ODbL) · 성당 모양·실내는 100년사 도면·사진을 참고한 재구성(실측 복제 아님) · 벽화·스테인드글라스는 원본이 아닌 단순화',
    interactables: reg.interactables, pickables: reg.pickables,
    doors, candles: [...candlesIn, ...candlesOut] as CandleRt[], zones, stations, windows,
    spawn: { pos: spawnPos, yaw: 0 },
    introFrom: v3(0, 0, STAIR_Z + 26),
    flow: true,
    overview: { center: v3(0, 0, (X0 + STAIR_Z) / 2), height: 110 },
    barrier: { center: v3(0, 0, (X0 + STAIR_Z) / 2), r: 48 },
    introTitle: ['대흥동성당', '대전 · 1962'],
    sunYaw: THREE.MathUtils.degToRad(FRONT_BEARING - 180),
    outdoorGroup: outdoor,
    floorY: F,
    interior: new THREE.Box3(v3(-W_OUT, -1, X1), v3(W_OUT, 20, X9 + 0.05)),
    update() { void opts; },
  };
}
