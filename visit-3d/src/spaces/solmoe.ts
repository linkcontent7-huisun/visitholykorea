// 솔뫼성지(충남 당진, 성 김대건 안드레아 신부 탄생지) — 3D 공간 (2026-12-20)
//
// 근거: 기획자료/3D-계획/성지-작업/솔뫼/02-고증-자료-2026-12-20.md — 한국관광공사(성지 누리집 문구)·가톨릭신문 2021-07-25.
// 모습은 «개략»이다: 건물 사이 거리·방향·높이를 적은 배치도를 아직 얻지 못했다(성지 누리집 접속 거부). 그래서 화면에 «실측 복제 아님» 을 밝힌다.
// 좌표(1 = 1 m): 입구 z = +75(북쪽을 보고 선다), 안쪽(성당)이 z 음수. 땅 y = 0, 오르내림 없음.
//   소나무 숲길(x=0) → 갈림길 → 왼쪽(서) 생가 마당 / 앞(북) 동상·기념탑 → 앞마당 → «기억과 희망»(성당). 십자가의 길 14처는 숲길 오른쪽(동)을 도는 길.
// 영구 규칙: 보이는 담·벽·기둥·나무 줄기는 모두 충돌. noCollide 를 쓰지 않는다.
import * as THREE from 'three';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box, cyl } from '../geo.ts';
import { Registry, pews, candleStand, floorPlate } from './props.ts';
import { SPACES, STATION_NAMES } from '../../shared/spaces.ts';
import type { Planting } from '../sitemap/trees.ts';
import type { SpaceBuild, Station, Zone } from './types.ts';
import { v3, std, lcg, canvasTex, ground, pathStrip, distToPoly, pineForest, wallLine, hipRoof, marker, statue, crossPost, type P2 } from './shrine-kit.ts';

// 십자가의 길 14처 길(점들을 잇는 선) — 숲길 오른쪽을 돈다. 처 사이 6 m
const STATION_PATH: P2[] = [[0, 40], [30, 40], [30, 0], [30, -16]];
// 생가 마당(담으로 둘러싼 네모): x -47 ~ -21, z -16 ~ 4. 마당 문은 동쪽(x=-21) z -9 ~ -3
const YARD = { x0: -47, x1: -21, z0: -16, z1: 4 };
// «기억과 희망» 건물: x 3 ~ 37, z -75 ~ -49, 정면(남) 가운데 12 m 열림
const HALL = { x0: 3, x1: 37, z0: -75, z1: -49, h: 8 };
const HALL_CX = (HALL.x0 + HALL.x1) / 2, HALL_CZ = (HALL.z0 + HALL.z1) / 2;

export function buildSolmoe(M: Mats, opts: { light?: boolean } = {}): SpaceBuild {
  const kit = new Kit();
  const reg = new Registry();

  // ── 재질 ──
  const clay = std(0xdac9a6, 0.95);                  // 흙벽
  const thatch = canvasTex(128, 128, (g) => {        // 초가 이엉: 누런 짚 + 가로 결
    const r = lcg(7); g.fillStyle = '#b79a57'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 3) { g.fillStyle = `rgba(${90 + r() * 60},${70 + r() * 40},30,0.35)`; g.fillRect(0, y, 128, 1 + r() * 2); }
  });
  thatch.wrapS = thatch.wrapT = THREE.RepeatWrapping; thatch.repeat.set(3, 2);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatch, roughness: 1, side: THREE.DoubleSide });
  const woodMat = std(0x6b4a2e, 0.8);
  const paperMat = std(0xf1e8d2, 0.9, { emissive: 0x2a2418 });     // 창호지 문
  const stoneWallMat = M.stone;
  const gravel = std(0xcfc3a8, 0.95);
  const bronze = M.bronze;
  const hallWall = std(0xefece4, 0.9);               // 현대 건축의 밝은 노출 콘크리트·회벽 [추론: 색]
  const hallFloor = std(0xd9d2c3, 0.5);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xf3d6dc, roughness: 0.55, emissive: 0x3a2428 }); // 장미 꽃잎(연분홍)

  ground(kit, M);

  // ── 길 ──
  pathStrip(kit, gravel, [[0, 82], [0, 12], [0, -8]], 4.2);
  pathStrip(kit, gravel, [[0, 12], [10, 12]], 2.2);
  pathStrip(kit, gravel, [[0, 40], [30, 40]], 2.4);
  pathStrip(kit, gravel, STATION_PATH, 2.4);
  pathStrip(kit, gravel, [[0, -8], [-8, -8], [-21, -6]], 2.6);                     // 생가 마당 문으로
  kit.add(new THREE.PlaneGeometry(46, 28), M.paving, { pos: [HALL_CX - 1, 0.02, -34], rot: [-Math.PI / 2, 0, 0], shadow: false }); // «기억과 희망» 앞마당(야외 미사 터)
  pathStrip(kit, gravel, [[0, -8], [10, -20], [18, -32]], 3.2);                    // 동상 곁에서 앞마당으로

  // ── 소나무 숲(길·마당·건물 자리는 비운다) ──
  const rnd = lcg(2026);
  const pines: Planting[] = [];
  for (let i = 0; i < 420 && pines.length < (opts.light ? 70 : 130); i++) {
    const x = (rnd() - 0.5) * 150, z = -20 + rnd() * 120;
    if (x > YARD.x0 - 3 && x < YARD.x1 + 3 && z > YARD.z0 - 3 && z < YARD.z1 + 3) continue;       // 생가 마당
    if (Math.abs(x) < 4.2 && z > -10) continue;                                                     // 숲길
    if (Math.hypot(x - 10, z - 12) < 3 || (x > -1 && x < 11 && z > 10.5 && z < 13.5)) continue;     // 갈림 샛길
    if (distToPoly([x, z], STATION_PATH) < 4.5) continue;                                           // 십자가의 길
    if (x > -4 && x < 44 && z < 6 && z > -80) continue;                                             // 동상·앞마당·성당 터
    if (Math.hypot(x + 8, z - 0) < 14 && z < 12 && z > -26) continue;                               // 기념탑·샛길 둘레
    pines.push({ p: [x, z], sp: 'pine', h: 9 + rnd() * 6 });
  }
  // 동상·기념탑 위로 «소나무 그늘»: 동상 둘레에 몇 그루
  for (const [x, z] of [[17, -4], [4, -2], [16, -14], [-14, -18], [-2, -22]] as P2[]) pines.push({ p: [x, z], sp: 'pine', h: 12 + rnd() * 3 });
  const outdoor = new THREE.Group(); outdoor.userData.dynamic = true; outdoor.userData.noCollide = true; kit.root.add(outdoor);
  outdoor.add(pineForest(kit, M, pines, 31, [0, 30], 100));

  // ── 입구 표석 ──
  marker(kit, M, reg, {
    id: 'solmoe-gate', title: '솔뫼성지', badge: '🌲 솔뫼', pos: v3(3.6, 0, 74), yaw: -0.25, lines: ['솔뫼성지', '소나무가 우거진 작은 동산'],
    body: '솔뫼는 «소나무가 우거진 작은 동산»이라는 뜻입니다. 충청도에서 가장 좋은 땅이라 불리는 내포 한가운데, 충남 당진시 우강면 솔뫼로 132 에 있습니다. 한국 최초의 사제 성 김대건 안드레아 신부가 1821년 8월 21일 태어난 곳입니다.\n\n※ 이 화면은 자료를 바탕으로 한 개략 모습으로, 실제 배치·크기와 다릅니다.',
  });

  // ── 김대건 신부 동상과 기념탑(소나무 그늘 아래) ──
  statue(kit, M, reg, {
    pos: v3(10, 0, -9), yaw: -0.5, scale: 1.25, mat: bronze, base: M.stoneDark, id: 'kim-statue', title: '성 김대건 안드레아 신부 상', badge: '⛪ 김대건 신부', arms: 'cross', baseH: 1.1, baseW: 2.2,
    body: '솔뫼의 소나무 그늘 아래에는 김대건 신부 동상과 기념탑이 서 있습니다. 김대건 신부는 1845년 상해 김가항 성당에서 사제로 서품되어 그해 10월 귀국했고, 1846년 9월 새남터에서 스물여섯 살에 순교했습니다. 1984년 5월 요한 바오로 2세 교황의 방한 때 성인품에 올랐습니다.\n\n※ 이 표지는 실제 상을 옮긴 것이 아니라 자리와 뜻을 나타냅니다.',
  });
  { const o = v3(-8, 0, -14);
    kit.add(box(2.4, 0.5, 2.4), M.stoneDark, { pos: [o.x, 0.25, o.z], collide: true });
    const tower = kit.add(box(1.3, 7.5, 1.3), M.stone, { pos: [o.x, 0.5 + 3.75, o.z], collide: true });
    crossPost(kit, M.stone, v3(o.x, 8.0, o.z), 1.8);
    reg.add([tower], { kind: 'info', id: 'memorial-tower', title: '기념탑', badge: '🗿 기념탑', anchor: v3(o.x, 3, o.z),
      body: '솔뫼에서는 증조부 김진후(1814년 순교), 종조부 김한현(1816년 순교), 아버지 김제준(1839년 순교), 그리고 김대건 신부(1846년 순교)까지 4대가 순교했습니다. 기념탑은 이 믿음의 집안을 기억합니다.\n\n※ 탑의 모양은 단순화한 것입니다.' }); }

  // ── 김대건 신부 생가(복원 초가) 마당 ──
  { const { x0, x1, z0, z1 } = YARD;
    wallLine(kit, stoneWallMat, x0, z0, x1, z0, 1.3, 0.5); wallLine(kit, stoneWallMat, x0, z1, x1, z1, 1.3, 0.5); wallLine(kit, stoneWallMat, x0, z0, x0, z1, 1.3, 0.5);
    wallLine(kit, stoneWallMat, x1, z0, x1, -9, 1.3, 0.5); wallLine(kit, stoneWallMat, x1, -3, x1, z1, 1.3, 0.5);   // 동쪽 담: 가운데 6 m 는 마당 문
    // 안채: 가로 11 m · 깊이 4.6 m, 남쪽(마당 쪽)을 보고, 툇마루와 창호지 문
    const hx = -36, hz = -9, hw = 11, hd = 4.6, hh = 2.5;
    const body = kit.add(box(hw, hh, hd), clay, { pos: [hx, hh / 2, hz], collide: true });
    kit.add(box(hw + 0.2, 0.5, hd + 0.2), M.stoneDark, { pos: [hx, 0.25, hz], collide: true });                     // 기단
    for (let i = 0; i < 4; i++) kit.add(box(0.22, hh, 0.22), woodMat, { pos: [hx - hw / 2 + 0.3 + i * (hw - 0.6) / 3, hh / 2, hz + hd / 2 + 0.12], collide: true }); // 기둥
    for (let i = 0; i < 3; i++) kit.add(box(2.2, 1.7, 0.06), i === 0 ? woodMat : paperMat, { pos: [hx - hw / 2 + 1.9 + i * 3.6, 1.25, hz + hd / 2 + 0.04], shadow: false }); // 칸마다 문(부엌 판문 + 띠살문)
    kit.add(box(hw + 0.4, 0.16, 1.1), M.wood, { pos: [hx, 0.56, hz + hd / 2 + 0.7], collide: true });              // 툇마루
    hipRoof(kit, thatchMat, hx, hz, hw + 2.6, hd + 3.0, hh, 2.5, hw * 0.55);
    reg.add([body], { kind: 'info', id: 'birthplace', title: '김대건 신부 생가', badge: '🏠 생가', anchor: v3(hx, 1.6, hz + 4),
      body: '성 김대건 안드레아 신부가 1821년 8월 21일 태어나, 박해를 피해 할아버지를 따라 용인 골배마실로 이사 갈 일곱 살까지 살던 집터입니다. 지금의 초가는 복원한 집입니다.\n\n※ 이 집은 사진을 보고 단순하게 지은 모습으로, 실제 복원 가옥과 크기·구조가 다릅니다.' });
    // 마당 소품: 장독대(독 몇 개), 우물 둘레돌
    for (let i = 0; i < 6; i++) kit.add(cyl(0.38, 0.3, 0.7, 12), M.stoneDark, { pos: [x0 + 2.4 + (i % 3) * 0.9, 0.35, z0 + 2.2 + Math.floor(i / 3) * 0.9], collide: true });
    kit.add(cyl(0.7, 0.8, 0.6, 14), M.stone, { pos: [-27, 0.3, 0], collide: true });
    floorPlate(kit, M, reg, v3(-19.2, 0, -6), Math.PI / 2, '4대 순교의 집', '솔뫼는 김대건 신부의 증조부 김진후(1814), 종조부 김한현(1816), 아버지 김제준(1839), 그리고 김대건 신부(1846)까지 4대의 순교자가 살던 곳입니다. 믿음이 대를 이어 전해진 집안의 마당에 서 있습니다.', ['4대 순교의 집', '김진후 · 김한현', '김제준 · 김대건']);
  }

  // ── 피정의 집(개략) — «아래쪽으로 100여 명이 피정할 수 있는 집»(한국관광공사). 위치는 [추론] ──
  { const bx = -52, bz = 36;
    const body = kit.add(box(24, 7.2, 9), std(0xe4dccd, 0.9), { pos: [bx, 3.6, bz], collide: true });
    kit.add(box(25, 0.5, 10), std(0x7a4a3a, 0.8), { pos: [bx, 7.4, bz] });
    for (let i = 0; i < 6; i++) for (const y of [2.2, 5.2]) kit.add(box(1.4, 1.3, 0.06), paperMat, { pos: [bx - 10 + i * 4, y, bz + 4.53], shadow: false });
    reg.add([body], { kind: 'info', id: 'retreat-house', title: '피정의 집', badge: '🏡 피정의 집', anchor: v3(bx, 2, bz + 6),
      body: '소나무 숲 아래쪽에는 개인과 단체 100여 명이 피정(조용히 기도하며 머무는 일)을 할 수 있는 피정의 집이 있습니다.\n\n※ 이 화면의 위치와 모양은 개략입니다.' }); }

  // ── «기억과 희망»(2021.7.20 축복): 400석 성당 + 좌우 전시실 + 장미 꽃잎 지붕 ──
  { const { x0, x1, z0, z1, h } = HALL;
    const W = x1 - x0, D = z1 - z0 + 0, t = 0.5, open = 12;
    kit.add(box(W, 0.04, D), hallFloor, { pos: [HALL_CX, 0.02, HALL_CZ], shadow: false });   // 바닥과 같은 높이(턱 없음)
    kit.add(box(t, h, D), hallWall, { pos: [x0, h / 2, HALL_CZ], collide: true });                // 서쪽 벽
    kit.add(box(t, h, D), hallWall, { pos: [x1, h / 2, HALL_CZ], collide: true });                // 동쪽 벽
    kit.add(box(W, h, t), hallWall, { pos: [HALL_CX, h / 2, z0], collide: true });                  // 뒷벽
    for (const s of [-1, 1]) kit.add(box((W - open) / 2, h, t), hallWall, { pos: [HALL_CX + s * (open / 2 + (W - open) / 4), h / 2, z1], collide: true }); // 정면 벽 양쪽(가운데 열림)
    kit.add(box(open, h - 5.2, t), hallWall, { pos: [HALL_CX, 5.2 + (h - 5.2) / 2, z1] });         // 입구 위
    kit.add(box(W + 1, 0.4, D + 1), std(0xe9e5dc, 0.7), { pos: [HALL_CX, h + 0.2, HALL_CZ] });     // 평평한 지붕판
    // 장미 꽃잎 13장 — 지붕 위에 둥글게 펼쳐 세운 덮개(크고 작은 들장미 꽃잎)
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2, big = i % 2 === 0, r = big ? 8.5 : 6.4;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), petalMat);
      petal.scale.set(big ? 4.2 : 3.2, big ? 0.7 : 0.55, big ? 8.6 : 6.6);
      petal.position.set(HALL_CX + Math.cos(a) * r, h + 2.1 + (big ? 0.9 : 0.2), HALL_CZ + Math.sin(a) * r);
      petal.rotation.set(0, -a + Math.PI / 2, 0); petal.rotateX(-0.3);
      petal.castShadow = true; kit.root.add(petal);
    }
    kit.add(cyl(1.6, 1.6, 2.6, 14), hallWall, { pos: [HALL_CX, h + 1.4, HALL_CZ] });               // 꽃잎 가운데 심
    // 안: 제대·십자가·신자석(400석을 줄여 나타낸 것)
    kit.add(box(8, 0.35, 5), M.marble, { pos: [HALL_CX, 0.47, z0 + 4.2], collide: true });          // 제단 단
    const altar = kit.add(box(2.6, 1.0, 1.1), M.marble, { pos: [HALL_CX, 1.15, z0 + 4.2], collide: true });
    kit.add(box(0.28, 4.2, 0.28), M.gold, { pos: [HALL_CX, 3.2, z0 + 0.5], collide: true }); kit.add(box(1.6, 0.28, 0.28), M.gold, { pos: [HALL_CX, 4.1, z0 + 0.5] });
    reg.add([altar], { kind: 'info', id: 'memoria-altar', title: '«기억과 희망» 성당', badge: '⛪ 기억과 희망', anchor: v3(HALL_CX, 1.6, z0 + 4.2),
      body: '김대건 신부 탄생 200주년을 기념해 2021년 7월 20일 문을 연 천주교 복합예술공간 «기억과 희망»(Memoria et Spes)입니다. 가운데 400석 규모의 성당이 있고 좌우에 전시실 두 곳이 있습니다. 지붕은 «피어라 순교자의 꽃들아!»에서 영감을 얻어 장미 꽃잎 13장 모양으로 만들었습니다.\n\n※ 이 화면의 건물은 자료를 보고 단순하게 지은 모습으로, 실제 크기와 내부와 다릅니다.' });
    const rows: { x: number; y: number; z: number }[] = [];
    for (let r = 0; r < 6; r++) for (const x of [8.8, 15.2, 24.8, 31.2]) rows.push({ x, y: 0.3, z: z1 - 4.5 - r * 2.5 });
    pews(kit, M, reg, rows, 0, 6.0);
  }

  // ── 앞마당 봉헌대(초) + 안내판 ──
  const candles = candleStand(kit, M, reg, v3(HALL_CX, 0, -41), Math.PI, SPACES.solmoe.candles, '봉헌초', '솔뫼에서 초를 하나 켜고 지향을 고릅니다. 켜진 초는 함께 있는 모두에게 보입니다.', '🕯️ 초 봉헌');
  floorPlate(kit, M, reg, v3(HALL_CX + 6, 0, -44), 0, '기억과 희망 앞마당', '«기억과 희망»은 2014년 프란치스코 교황이 방한해 아시아 청년들을 만난 솔뫼성지 자리에 지었습니다. 큰 행사 때는 건물을 열어 바깥 광장까지 객석으로 쓸 수 있게 설계되었습니다.', ['기억과 희망', '앞마당 · 야외 미사 터']);
  floorPlate(kit, M, reg, v3(5.5, 0, 9), Math.PI, '솔뫼 소나무 숲길', '솔뫼의 소나무 그늘 아래를 걷는 숲길입니다. 오른쪽 갈림길은 십자가의 길로, 왼쪽 샛길은 김대건 신부 생가로 이어집니다.', ['소나무 숲길', '십자가의 길 →', '← 생가']);

  // ── 십자가의 길 14처 ──
  {
    const segs = STATION_PATH.slice(1).map((p, i) => ({ a: STATION_PATH[i]!, b: p }));
    let walked = 0;
    for (let k = 0; k < 14; k++) {
      const target = 3 + k * 5.6; let d = target, pos: P2 = STATION_PATH[0]!, dir: P2 = [1, 0];
      for (const { a, b } of segs) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= len || (a === segs.at(-1)!.a)) { const u = Math.min(1, d / len); pos = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; break; } d -= len; }
      walked = target;
      const nx = -dir[1] * 2.1, nz = dir[0] * 2.1;           // 길 옆 바깥쪽
      const px = pos[0] + nx, pz = pos[1] + nz;
      marker(kit, M, reg, { id: `station${k}`, title: `제${k + 1}처 ${STATION_NAMES[k]}`, body: STATION_NAMES[k]!, badge: `✝️ 제${k + 1}처`, pos: v3(px, 0, pz), yaw: Math.atan2(-nx, -nz), lines: [`제${k + 1}처`, STATION_NAMES[k]!.slice(0, 14)], h: 1.5, stone: M.stoneDark });
    }
    void walked;
    // 길 끝: 십자가(골고타)
    crossPost(kit, M.woodDark, v3(30, 0, -20), 6.5);
    kit.add(box(3, 0.4, 3), M.stoneDark, { pos: [30, 0.2, -20], collide: true });
  }

  const bvh = kit.finalize();

  // ── 둘러보기 ──
  const stations: Station[] = [
    { pos: v3(0, 0, 66), yaw: 0, pitch: 0.1, caption: '소나무 숲길 — «소나무가 우거진 작은 동산», 솔뫼의 입구입니다.' },
    { pos: v3(-16, 0, -2), yaw: Math.PI / 2 + 0.2, pitch: 0.1, caption: '생가 — 김대건 신부가 태어나 일곱 살까지 살던 집터에 복원한 초가.' },
    { pos: v3(8, 0, -2), yaw: 0.2, pitch: 0.12, caption: '소나무 그늘 아래 김대건 신부 동상과 기념탑.' },
    { pos: v3(24, 0, 24), yaw: -Math.PI / 2, pitch: 0.08, caption: '십자가의 길 — 숲길을 따라 14처를 걷습니다.' },
    { pos: v3(HALL_CX, 0, -32), yaw: 0, pitch: 0.28, caption: '«기억과 희망» — 장미 꽃잎 13장을 올린 지붕(2021).' },
    { pos: v3(HALL_CX, 0, -54), yaw: 0, pitch: 0.06, caption: '성당 안 — 400석 규모. 좌우로 전시실이 있습니다.' },
  ];
  const big = (x0: number, z0: number, x1: number, z1: number, name: string, outdoor: number): Zone => ({ name, box: new THREE.Box3(v3(x0, -2, z0), v3(x1, 30, z1)), outdoor });
  const zones: Zone[] = [
    big(HALL.x0, HALL.z0, HALL.x1, HALL.z1, '기억과 희망 성당', 0.35),
    { name: '솔뫼성지', box: new THREE.Box3(v3(-400, -10, -400), v3(400, 80, 400)), outdoor: 1 },
  ];

  return {
    id: 'solmoe', title: SPACES.solmoe.title, root: kit.root, bvh,
    attribution: '솔뫼성지 모습은 한국관광공사·가톨릭신문 자료를 바탕으로 한 개략 재구성(실측 복제 아님 · 공식 콘텐츠 아님) · 건물 사이 거리는 실제와 다릅니다',
    interactables: reg.interactables, pickables: reg.pickables,
    doors: [], candles, zones, stations, windows: [],
    spawn: { pos: v3(0, 0.02, 70), yaw: 0 },
    introFrom: v3(0, 0, 160), entrance: true,
    overview: { center: v3(-5, 0, 0), height: 150 },
    barrier: { center: v3(0, 0, 0), r: 110 },
    introTitle: ['솔뫼성지', '당진 · 성 김대건 신부 탄생지'],
    fog: { near: 500, far: 4000 }, bloomSkyThreshold: 4,
    outdoorGroup: outdoor,
    floorY: 0,
    update() { /* 정적 */ },
  };
}
