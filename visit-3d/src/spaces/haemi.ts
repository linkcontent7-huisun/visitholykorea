// 해미순교자국제성지(충남 서산) — 3D 공간 (2026-12-20)
//
// 근거: 기획자료/3D-계획/성지-작업/해미/02-고증-자료-2026-12-20.md — 해미순교자국제성지 누리집·천주교 굿뉴스(가톨릭 정보)·가톨릭신문 2024-08-25·서산시.
// 배치는 가톨릭신문 순례 기사의 설명을 따른다: 대성당과 다리로 이어진 팔각탑 → 다리 밑 길을 걸으면 왼쪽 기념관, 오른쪽 진둠벙(십자가의 길 시작) →
// 성당 맞은편 광장에 무명 순교자 묘·순교탑·야외제대·복자상. 건물 사이 거리·크기는 배치도가 없어 [추론] 개략이다 — 화면에 «실측 복제 아님» 을 밝힌다.
// 좌표(1 = 1 m): 입구 z = +70(북쪽을 보고 선다). 땅 y = 0.
// 영구 규칙: 보이는 벽·탑·돌 고리·무덤은 모두 충돌. noCollide 를 쓰지 않는다.
import * as THREE from 'three';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box, cyl } from '../geo.ts';
import { Registry, pews, candleStand, floorPlate } from './props.ts';
import { SPACES, STATION_NAMES } from '../../shared/spaces.ts';
import type { Planting } from '../sitemap/trees.ts';
import { plantTrees } from '../sitemap/trees.ts';
import type { SpaceBuild, Station, Zone } from './types.ts';
import { v3, std, lcg, ground, pathStrip, marker, statue, crossPost, wallLine, ring, type P2 } from './shrine-kit.ts';

const CATH = { x: -8, z: -58, r: 13, h: 11 };         // 대성당(원형)
const TOWER = { x: -8, z: -24, r: 3.6, h: 30 };       // 팔각탑 — 대성당과 다리로 이어진다
const POND = { x: 10, z: -18, r: 4.4 };               // 진둠벙(생매장터)
const MUSEUM = { x: 12, z: -52, r: 9, h: 4.6 };       // 기념관(유해참배실) — 무덤 모양의 낮은 둥근 지붕
const PLAZA_X = 38;                                    // 성당 맞은편 광장 중심 x

/** 둥근 벽 — 문이 되는 틈(각도 0 = +x 방향)을 남긴다. 틈 가장자리까지 충돌 */
function roundWall(kit: Kit, mat: THREE.Material, cx: number, cz: number, r: number, h: number, gapHalf: number, seg = 32, t = 0.7) {
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
    const d = Math.min(am, Math.PI * 2 - am);
    if (d < gapHalf) continue;
    wallLine(kit, mat, cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, h, t);
  }
}

export function buildHaemi(M: Mats, opts: { light?: boolean } = {}): SpaceBuild {
  const kit = new Kit();
  const reg = new Registry();

  // ── 재질(공식 누리집·기사: 화강석 외형, 읍성 이미지) ──
  const granite = std(0xb8b5ae, 0.85);               // 화강석 외벽
  const graniteLight = std(0xdedad2, 0.8);
  const tileRoof = std(0x4f565e, 0.55, { metalness: 0.2, side: THREE.DoubleSide });   // 기와지붕(DB 대표 사진: 둥근 몸체·기와) [추론: 색]
  const white = std(0xf1eee8, 0.7);                  // 흰 순교탑
  const towerTile = std(0xd9d4c6, 0.85);             // 팔각탑 외벽: 연한 베이지 석재 타일(코리아넷 사진 07·16 — 모양 참고만)
  const darkGlass = std(0x2b2f33, 0.4);
  const woodDark = std(0x6b4a2f, 0.7);
  const water = new THREE.MeshStandardMaterial({ color: 0x4d6f86, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const grave = std(0x7d8a6a, 1);                    // 풀 덮인 무덤
  const stoneStatue = std(0xcfc8ba, 0.8);
  const floorMat = std(0xd8d2c4, 0.5);
  const gravel = std(0xcfc7b3, 0.95);

  ground(kit, M);

  // ── 길과 광장 ──
  pathStrip(kit, gravel, [[0, 80], [0, -35], [-8, -35]], 4.2);                                  // 입구 → 다리 밑
  pathStrip(kit, gravel, [[0, -35], [30, -35]], 4.2);                                           // 다리 밑 → 맞은편 광장
  kit.add(new THREE.PlaneGeometry(46, 44), M.paving, { pos: [PLAZA_X + 4, 0.02, -30], rot: [-Math.PI / 2, 0, 0], shadow: false });
  pathStrip(kit, gravel, [[0, -18], [POND.x - 14, -18]], 2.4);
  // 진둠벙 둘레 십자가의 길 고리(반지름 11 m)
  { const pts: P2[] = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push([POND.x + Math.cos(a) * 11, POND.z + Math.sin(a) * 11]); } pathStrip(kit, gravel, pts, 2.2); }

  // ── 나무(해미는 숲이 아니라 마을 곁 — 가로수처럼 드문드문, 붉은 단풍 한 그루) ──
  const rnd = lcg(1866);
  const trees: Planting[] = [];
  for (let i = 0; i < 160 && trees.length < (opts.light ? 22 : 40); i++) {
    const x = (rnd() - 0.5) * 170, z = -90 + rnd() * 180;
    if (Math.abs(x) < 5 && z > -40) continue;                                          // 입구 길
    if (Math.hypot(x - CATH.x, z - CATH.z) < CATH.r + 4 || Math.hypot(x - TOWER.x, z - TOWER.z) < 8) continue;
    if (Math.hypot(x - POND.x, z - POND.z) < 17) continue;
    if (Math.hypot(x - MUSEUM.x, z - MUSEUM.z) < MUSEUM.r + 4) continue;
    if (x > 14 && x < 64 && z > -58 && z < -6) continue;                                // 광장
    if (z > -41 && z < -29 && x > -30 && x < 34) continue;                              // 다리 밑 길
    trees.push({ p: [x, z], sp: rnd() < 0.3 ? 'maple' : rnd() < 0.5 ? 'zelkova' : 'ginkgo', h: 8 + rnd() * 5 });
  }
  trees.push({ p: [CATH.x + 17, CATH.z + 15], sp: 'maple', h: 9.5 });                   // 성당 곁 붉은 나무(카드 사진)
  const outdoor = new THREE.Group(); outdoor.userData.dynamic = true; outdoor.userData.noCollide = true; kit.root.add(outdoor);
  for (const t of trees) kit.add(cyl(0.3, 0.34, 2.6, 8), M.bark, { pos: [t.p[0], 1.3, t.p[1]], colliderOnly: true });   // 줄기 충돌
  outdoor.add(plantTrees(trees, () => 0.3, false, 77, [0, 0], 100).group);

  // ── 입구 표석 «海美殉敎聖地» ──
  marker(kit, M, reg, {
    id: 'haemi-gate', title: '해미순교자국제성지', badge: '✝️ 해미', pos: v3(3.8, 0, 70), yaw: -0.25, lines: ['海美殉敎聖地', '해미순교자국제성지'],
    body: '충남 서산시 해미면 성지1로 13. 해미천 좌우에서 1866년부터 1872년 사이 천 명이 넘는 신자들이 생매장당했습니다. 한국 교회 최초이자 유일의 «국제성지»입니다.\n\n※ 이 화면은 자료를 바탕으로 한 개략 모습으로, 실제 배치·크기와 다릅니다.',
  });

  // ── 대성당(원형) — 생매장 구덩이를 상징하는 원형 구조, 2003.6 축복. 동쪽(탑 쪽)이 문 ──
  { const { x, z, r, h } = CATH;
    kit.add(cyl(r, r, 0.04, 40), floorMat, { pos: [x, 0.02, z], shadow: false });   // 바닥과 같은 높이(턱 없음)
    roundWall(kit, granite, x, z, r, h, 0.2);
    // 문틀(문 양옆 기둥)
    for (const s of [-1, 1]) kit.add(box(0.8, h, 0.8), graniteLight, { pos: [x + r, h / 2, z + s * 2.6], collide: true });
    kit.add(box(0.8, 3, 5.6), graniteLight, { pos: [x + r, h - 1.5, z] });
    // 문은 벽 높이의 반쯤(사진: 둥근 아치 문, 위는 석재 벽) — 4.6 m 위는 막는다. 아치 모양은 단순화해 네모로 둔다.
    kit.add(box(0.8, h - 3 - 4.6, 5.6), granite, { pos: [x + r, (4.6 + h - 3) / 2, z], collide: true });
    // 문 위 흰 예수상(사진 01: 처마 아래 벽면에 두 팔을 벌린 흰 상) — 모양은 단순화
    statue(kit, M, null, { pos: v3(x + r + 0.5, h - 4.4, z), yaw: Math.PI / 2, scale: 1.7, mat: std(0xf4f2ec, 0.6), base: graniteLight, baseH: 0.3, baseW: 0.7, arms: 'open' });
    // 윗단: 목조 기둥이 둘러선 어두운 띠 + 그 위 한옥식 지붕(사진 01: 석재 몸통 위에 목조 기둥 층과 기와 처마)
    const UP = 2.6;
    kit.add(cyl(r - 0.9, r - 0.9, UP, 40), darkGlass, { pos: [x, h + UP / 2, z] });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; kit.add(box(0.35, UP, 0.35), woodDark, { pos: [x + Math.cos(a) * (r - 0.5), h + UP / 2, z + Math.sin(a) * (r - 0.5)] }); }
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r + 2.4, 4.2, 40, 1, true), tileRoof); cone.position.set(x, h + UP + 2.1, z); cone.castShadow = true; kit.root.add(cone);
    kit.add(cyl(r + 1.8, r + 1.8, 0.4, 40), woodDark, { pos: [x, h + 0.2, z] });         // 처마 받침 고리
    kit.add(cyl(r - 0.2, r - 0.2, 0.3, 40), std(0xe9e4d8, 0.9), { pos: [x, h - 0.15, z] }); // 안쪽 천장판
    crossPost(kit, M.gold, v3(x, h + 2.6 + 4.1, z), 2.8, false);
    // 안: 제대·십자가·신자석(동쪽 문에서 서쪽 제대를 본다)
    kit.add(box(5, 0.35, 8), M.marble, { pos: [x - r + 3.6, 0.47, z], collide: true });
    const altar = kit.add(box(1.2, 1.0, 2.6), M.marble, { pos: [x - r + 3.6, 1.15, z], collide: true });
    kit.add(box(0.3, 4.4, 0.3), M.gold, { pos: [x - r + 0.8, 3.0, z], collide: true }); kit.add(box(0.3, 0.3, 1.8), M.gold, { pos: [x - r + 0.8, 4.1, z] });
    reg.add([altar], { kind: 'info', id: 'haemi-cathedral', title: '대성당', badge: '⛪ 대성당', anchor: v3(x - r + 3.6, 1.6, z),
      body: '무명 순교자들의 생매장 구덩이를 상징해 원형으로 지은 성당입니다(2003년 6월 축복). 화강석으로 읍성의 모습을 떠올리게 했고, 실내는 죽음을 통해 영원한 안식에 이른 순교자들을 기념하는 «쉼터»의 느낌으로 꾸몄습니다. 소성당도 같은 원형입니다. 미사는 평일·주일 오전 11시입니다.\n\n※ 이 화면의 건물은 자료를 보고 단순하게 지은 모습입니다.' });
    const rows: { x: number; y: number; z: number }[] = [];
    for (let k = 0; k < 5; k++) for (const dz of [-3.6, 3.6]) rows.push({ x: x - r + 8.2 + k * 1.9, y: 0.3, z: z + dz });
    pews(kit, M, reg, rows, Math.PI / 2, 5.0);
  }

  // ── 소성당(원형, 대성당 서쪽 곁) ──
  { const x = CATH.x - 27, z = CATH.z + 6, r = 6.5, h = 6.5;
    kit.add(cyl(r, r, 0.04, 28), floorMat, { pos: [x, 0.02, z], shadow: false });
    roundWall(kit, granite, x, z, r, h, 0.3, 24, 0.6);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r + 1.5, 3.4, 28, 1, true), tileRoof); cone.position.set(x, h + 1.7, z); cone.castShadow = true; kit.root.add(cone);
    const altar = kit.add(box(1.0, 1.0, 2.0), M.marble, { pos: [x - r + 2.2, 0.8, z], collide: true });
    reg.add([altar], { kind: 'info', id: 'haemi-chapel', title: '소성당', badge: '⛪ 소성당', anchor: v3(x - r + 2.2, 1.4, z), body: '대성당 곁의 작은 성당입니다. 대성당처럼 생매장 구덩이를 상징하는 원형 구조입니다.' });
  }

  // ── 팔각탑 + 대성당과 잇는 다리(다리 밑이 길이다 — 높이 5 m 이상) ──
  { const { x, z, r, h } = TOWER;
    const tw = kit.add(cyl(r, r + 0.5, h, 8), towerTile, { pos: [x, h / 2, z], collide: true });
    kit.add(cyl(r + 0.3, r + 0.3, 0.5, 8), graniteLight, { pos: [x, 0.25, z], collide: true });
    kit.add(cyl(r + 0.2, r - 0.4, 1.2, 8), graniteLight, { pos: [x, h + 0.6, z] });
    // 작은 네모 창이 나선으로 오른다(사진 07·16) + 꼭대기 전망 등롱과 한옥식 기와 처마·십자가
    for (let j = 0; j < 9; j++) {
      const y = 3.5 + j * 2.9, rad = r + 0.5 - 0.5 * (y / h), th = ((j % 8) + 0.5) * Math.PI / 4, ap = rad * Math.cos(Math.PI / 8) + 0.04;
      kit.add(box(0.5, 0.6, 0.12), darkGlass, { pos: [x + Math.sin(th) * ap, y, z + Math.cos(th) * ap], rot: [0, th, 0] });
    }
    kit.add(cyl(1.7, 1.9, 1.9, 8), darkGlass, { pos: [x, h + 2.15, z] });
    kit.add(new THREE.ConeGeometry(r + 1.0, 1.7, 8, 1, true), tileRoof, { pos: [x, h + 3.9, z] });
    crossPost(kit, M.gold, v3(x, h + 4.7, z), 3.0, false);
    reg.add([tw], { kind: 'info', id: 'haemi-tower', title: '팔각탑', badge: '🗼 팔각탑', anchor: v3(x, 2.5, z + r),
      body: '대성당과 다리로 이어진 높은 탑입니다. 여덟 면은 «진복팔단(참행복 여덟 가지)»의 말씀과 교회를 지켜 주시는 파수꾼이신 주님을 상징합니다. 다리를 지붕 삼아 걸으면 왼쪽에 성지 기념관, 오른쪽에 십자가의 길이 시작되는 진둠벙이 있습니다.\n\n※ 높이와 모양은 개략입니다.' });
    // 다리: 탑과 대성당 사이(z) 높이 5.0~5.5 m, 폭 5 m — 아래로 길이 지난다
    const zA = z - r, zB = CATH.z + CATH.r;
    kit.add(box(5, 0.5, zA - zB < 0 ? zB - zA : zA - zB), graniteLight, { pos: [x, 5.25, (zA + zB) / 2] });
    for (const s of [-1, 1]) kit.add(box(0.3, 1.1, Math.abs(zA - zB)), granite, { pos: [x + s * 2.35, 6.05, (zA + zB) / 2] });
  }

  // ── 진둠벙(생매장터) + 십자가의 길 14처 ──
  { const { x, z, r } = POND;
    kit.add(new THREE.CylinderGeometry(r, r, 0.04, 36), water, { pos: [x, 0.04, z], shadow: false });
    ring(kit, M.stoneDark, x, z, r + 0.25, 0.7, 0.6, 30);
    statue(kit, M, reg, { pos: v3(x, 0.05, z), yaw: Math.PI, scale: 1.05, mat: stoneStatue, base: M.stoneDark, baseH: 0.35, baseW: 1.3, arms: 'pray', id: 'jindumbeong', title: '진둠벙과 순교자상', badge: '🙏 진둠벙',
      body: '«죄인둠벙»이라는 말이 변해 «진둠벙»이 되었습니다. 생매장마저 번거롭게 여긴 포졸들이 개울 한가운데 둠벙(웅덩이)에 신자들을 빠뜨려 처형했다고 전해집니다. 물에 몸을 반쯤 담근 채 두 손을 모으고 하늘을 바라보는 순교자상이 서 있습니다. 2014년 프란치스코 교황은 이 앞에서 오래 기도하며 «이름 없이, 이름 없이»를 되뇌었습니다.\n\n※ 상의 모양은 단순화한 것입니다.' });
    kit.add(box(2.6, 0.7, 1.1), M.stoneDark, { pos: [x + r + 3.2, 0.35, z + 2.2], rot: [0, 0.4, 0], collide: true });
    const sl = kit.add(box(2.4, 0.18, 0.9), stoneStatue, { pos: [x + r + 3.2, 0.79, z + 2.2], rot: [0, 0.4, 0] });
    reg.add([sl], { kind: 'info', id: 'jarigae', title: '자리개돌', badge: '🪨 자리개돌', anchor: v3(x + r + 3.2, 1, z + 2.2),
      body: '신자들의 팔다리를 하나씩 잡아 들어 돌에 메어쳐 죽이던 형벌 «자리개질»에 쓰였다는 돌다리입니다. 서문 밖 순교지에 있던 것을 2009년 1월 성지 안으로 옮겨 보존하고 있습니다.' });
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 - Math.PI / 2, px = x + Math.cos(a) * 13.6, pz = z + Math.sin(a) * 13.6;
      marker(kit, M, reg, { id: `station${k}`, title: `제${k + 1}처 ${STATION_NAMES[k]}`, body: STATION_NAMES[k]!, badge: `✝️ 제${k + 1}처`, pos: v3(px, 0, pz), yaw: Math.atan2(-(px - x), -(pz - z)) + Math.PI, lines: [`제${k + 1}처`, STATION_NAMES[k]!.slice(0, 14)], h: 1.5, stone: M.stoneDark });
    }
  }

  // ── 기념관(유해참배실): 무덤 모양의 낮은 둥근 건물 ──
  { const { x, z, r, h } = MUSEUM;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0x9aa383, 1)); dome.scale.set(r, h, r); dome.position.set(x, 0, z); dome.castShadow = true; kit.root.add(dome);
    kit.add(cyl(r + 0.6, r + 0.6, 0.5, 36), granite, { pos: [x, 0.25, z], collide: true });
    const door = kit.add(box(3.2, 3.0, 0.6), graniteLight, { pos: [x - r + 0.2, 1.5, z + 0.0], rot: [0, Math.PI / 2, 0], collide: true });
    reg.add([door], { kind: 'info', id: 'haemi-museum', title: '성지 기념관(유해참배실)', badge: '🕯️ 기념관', anchor: v3(x - r - 0.6, 1.4, z),
      body: '순교자의 무덤을 본떠 둥글게 지은 기념관입니다. 입구에서는 생매장터로 끌려가는 순교자들의 조각이 순례자를 맞고, 안에는 순교 당시를 담은 조각·판화와 성지에서 발굴된 순교자 유해가 모셔져 있습니다. 양반과 상민, 여인과 아이와 노인이 구름 위에서 환하게 웃는 조각이 있습니다. 2014년 8월 17일 교황이 이곳에서 시복 기념비 제막식을 가졌습니다. (이 화면에서는 안으로 들어가지 않습니다)\n\n※ 건물의 크기와 모양은 개략입니다.' });
    for (let i = 0; i < 3; i++) statue(kit, M, null, { pos: v3(x - r - 2.2 + i * 0.6, 0, z - 2.4 + i * 2.4), yaw: -Math.PI / 2, scale: 0.8, mat: stoneStatue, baseH: 0.25, baseW: 0.7, arms: 'pray' });
  }

  // ── 성당 맞은편 광장: 무명 순교자 묘 · 해미 순교탑 · 야외제대 · 복자상 3위 ──
  { const px = PLAZA_X;
    // 묘(풀 덮인 봉분 여럿)
    const rg = lcg(33), mounds: THREE.Object3D[] = [];
    for (let i = 0; i < 9; i++) {
      const gx = px - 6 + (i % 3) * 5.2 + (rg() - 0.5), gz = -12 + Math.floor(i / 3) * 4.2 + (rg() - 0.5);
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), grave); m.scale.set(1.9, 0.9, 1.9); m.position.set(gx, 0, gz); m.castShadow = true; kit.root.add(m); mounds.push(m);
    }
    reg.add(mounds, { kind: 'info', id: 'haemi-graves', title: '무명 순교자들의 묘', badge: '🕯️ 순교자 묘', anchor: v3(px, 1.2, -8),
      body: '1935년 4월 서산 본당 범 베드로 신부가 생매장 순교터에서 순교자들의 유해를 발굴했습니다. 유해는 상홍리 공소 뒷산에 모셔졌다가 1995년 순교탑 아래로 옮겨졌습니다. 해미는 한국에서 유일하게 생매장 순교터와 유해가 확인·발굴·보존되어 온 곳입니다.\n\n※ 무덤의 수와 자리는 개략입니다.' });
    // 순교탑(1975.10.24 건립)
    const tw = kit.add(box(1.5, 12, 1.5), white, { pos: [px + 8, 6, -26], collide: true });
    kit.add(box(3.4, 0.9, 3.4), M.stoneDark, { pos: [px + 8, 0.45, -26], collide: true });
    crossPost(kit, white, v3(px + 8, 12, -26), 3.2, false);
    reg.add([tw], { kind: 'info', id: 'haemi-martyr-tower', title: '해미 순교탑', badge: '🗼 순교탑', anchor: v3(px + 8, 2.5, -24.5),
      body: '대전교구가 1975년 10월 24일 생매장 순교터에 세운 순교탑입니다. 1983년 12월에는 생매장지를 확보해 본격적으로 성지를 만들어 갔습니다.\n\n※ 탑의 높이와 모양은 개략입니다.' });
    // 야외제대
    kit.add(box(8, 0.4, 5), M.marble, { pos: [px, 0.2, -38], collide: true });
    const altar = kit.add(box(2.4, 1.0, 1.1), M.marble, { pos: [px, 0.9, -38], collide: true });
    reg.add([altar], { kind: 'info', id: 'haemi-outdoor-altar', title: '야외제대', badge: '⛪ 야외제대', anchor: v3(px, 1.5, -36.6), body: '성당 맞은편 광장의 야외제대입니다. 2014년 8월 아시아 청년대회 때 프란치스코 교황이 해미읍성에서 폐막 미사를 집전했습니다(읍성은 성지 밖에 있습니다).' });
    // 복자 3위(인언민 마르티노·이보현 프란치스코·김진후 비오 — 2014.8.16 시복)
    const names = ['인언민 마르티노', '이보현 프란치스코', '김진후 비오'];
    names.forEach((n, i) => statue(kit, M, reg, { pos: v3(px - 14 + i * 3.6, 0, -44), yaw: Math.PI / 2, scale: 1.05, mat: bronze3(M), base: M.stoneDark, baseH: 0.8, baseW: 1.4, arms: 'cross', id: `blessed${i}`, title: `복자 ${n}`, badge: i === 1 ? '🙏 복자 3위' : undefined,
      body: `해미에서 순교한 복자 ${n}. 인언민 마르티노·이보현 프란치스코·김진후 비오 세 분은 2014년 8월 16일 서울 광화문에서 복자품에 올랐고, 다음 날 프란치스코 교황이 해미에서 시복 기념비 제막식을 가졌습니다.\n\n※ 상의 모양은 단순화한 것입니다.` }));
  }

  // ── 봉헌초 · 안내판 ──
  const candles = candleStand(kit, M, reg, v3(PLAZA_X - 2, 0, -19), Math.PI, SPACES.haemi.candles, '봉헌초', '순교자들을 기억하며 초를 하나 켜고 지향을 고릅니다. 켜진 초는 함께 있는 모두에게 보입니다.', '🕯️ 초 봉헌');
  floorPlate(kit, M, reg, v3(4, 0, 60), Math.PI, '여숫골', '박해 때 순교자들이 부르던 «예수 마리아» 기도 소리를 이웃 사람들이 «여수머리»로 알아들어, 이곳이 «여숫골»이라는 이름으로 전해 옵니다.', ['여숫골', '«예수 마리아» → «여수머리»']);
  floorPlate(kit, M, reg, v3(-4, 0, 20), Math.PI, '이름 없는 순교자들', '이름과 출신지가 전해지는 순교자는 132명입니다. 여기에 무명 순교자 47명 이상을 더하면 기록으로 확인되는 순교자는 179명 이상이지만, 실제로는 수천 명이 이름을 남기지 못한 채 순교한 것으로 추정됩니다.', ['이름 없이, 이름 없이', '기록 179명 이상']);
  floorPlate(kit, M, reg, v3(-4, 0, -7), Math.PI, '해미읍성과 호야나무', '성지에서 가까운 해미읍성(사적 제116호)에는 신자들이 갇혔던 옥사가 복원되어 있고, 그 앞 호야나무(회화나무, 충청남도 기념물 제172호)에 신자들을 매달아 고문했다고 전해집니다. 읍성과 한티고개(가야산 압송로)는 성지 밖의 순례지입니다.', ['해미읍성 · 호야나무', '성지 밖 순례지']);

  const bvh = kit.finalize();

  const stations: Station[] = [
    { pos: v3(0, 0, 58), yaw: 0, pitch: 0.12, caption: '입구 — «海美殉敎聖地». 해미천을 따라 2만8400여㎡의 성지가 있습니다.' },
    { pos: v3(2, 0, -26), yaw: 0.5, pitch: 0.55, caption: '대성당과 다리로 이어진 팔각탑. 다리 밑이 길입니다.' },
    { pos: v3(16, 0, -26), yaw: 0.9, pitch: 0.1, caption: '진둠벙 — 생매장터. 십자가의 길 14처가 이 둘레를 돕니다.' },
    { pos: v3(2, 0, -44), yaw: -0.8, pitch: 0.15, caption: '기념관(유해참배실) — 순교자의 무덤을 본뜬 둥근 건물.' },
    { pos: v3(PLAZA_X - 6, 0, -24), yaw: 0.2, pitch: 0.12, caption: '맞은편 광장 — 무명 순교자의 묘, 순교탑, 야외제대, 복자상.' },
    { pos: v3(CATH.x + 4, 0, CATH.z), yaw: Math.PI / 2, pitch: 0.06, caption: '대성당 안 — 생매장 구덩이를 상징하는 둥근 성당(2003).' },
  ];
  const zones: Zone[] = [
    { name: '대성당', box: new THREE.Box3(v3(CATH.x - CATH.r, -2, CATH.z - CATH.r), v3(CATH.x + CATH.r, 30, CATH.z + CATH.r)), outdoor: 0.3 },
    { name: '해미순교성지', box: new THREE.Box3(v3(-400, -10, -400), v3(400, 80, 400)), outdoor: 1 },
  ];

  return {
    id: 'haemi', title: SPACES.haemi.title, root: kit.root, bvh,
    attribution: '해미 성지 모습은 성지 누리집·천주교 굿뉴스·가톨릭신문 자료를 바탕으로 한 개략 재구성(실측 복제 아님 · 공식 콘텐츠 아님) · 건물 사이 거리는 실제와 다릅니다',
    interactables: reg.interactables, pickables: reg.pickables,
    doors: [], candles, zones, stations, windows: [],
    spawn: { pos: v3(0, 0.02, 66), yaw: 0 },
    introFrom: v3(0, 0, 160), entrance: true,
    overview: { center: v3(8, 0, -10), height: 160 },
    barrier: { center: v3(8, 0, -20), r: 100 },
    introTitle: ['해미순교자국제성지', '서산 · 이름 없는 순교자들'],
    fog: { near: 500, far: 4000 }, bloomSkyThreshold: 4,
    outdoorGroup: outdoor,
    floorY: 0,
    update() { /* 정적 */ },
  };
}

function bronze3(M: Mats): THREE.Material { return M.bronze; }
