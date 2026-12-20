// 명동대성당 지하성당(순교자 묘역) — 제대 아래 지하. 2026-12-20 사장님 결정으로 «언덕 위 경당» 을 이것으로 바꿨다.
// 근거: 한국천주교주교회의 시복시성위원회 «주교좌 명동대성당»(cbck.or.kr/koreanmartyrs/Shrines/71) — 순교 성인 5분·순교자 4분의 유해,
//       입구에 성 김대건 안드레아 신부상, 입구는 유리문(한국관광공사). 내부 모습·계단 위치는 자료 없음 — 확인 필요 → 간단한 [추론] 공간.
// 공간 id 는 'chapel' 그대로 둔다(실시간 방·초 저장 키가 이 id 를 쓴다). 좌표: 가운데가 원점, 바닥 y=0, 제대는 -Z 쪽.
import * as THREE from 'three';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box } from '../geo.ts';
import { textPanel } from '../textures.ts';
import { Registry, pews, candleStand } from './props.ts';
import { SPACES } from '../../shared/spaces.ts';
import type { SpaceBuild, Station } from './types.ts';

const HX = 4.5, HZ = 6.5, H = 4.2, T = 0.4;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 모신 분들 — 모두 시복시성위원회 자료. 그 밖의 사연은 자료가 없어 적지 않는다 */
const GRAVES: { name: string; sub: string; body: string }[] = [
  { name: '앵베르 주교', sub: '성인 · 기해박해', body: '파리외방전교회 선교사로 우리나라에 처음 들어와 1839년 9월 12일 새남터에서 순교하셨습니다. 유해 일부가 이곳에 모셔져 있습니다. 1843년 삼성산으로 옮겼다가 1901년 이곳으로 모셔졌습니다.' },
  { name: '모방 신부', sub: '성인 · 기해박해', body: '앵베르 주교, 샤스탕 신부와 함께 1839년 9월 12일 새남터에서 순교하셨습니다. 유해 일부가 이곳에 모셔져 있습니다.' },
  { name: '샤스탕 신부', sub: '성인 · 기해박해', body: '앵베르 주교, 모방 신부와 함께 1839년 9월 12일 새남터에서 순교하셨습니다. 유해 일부가 이곳에 모셔져 있습니다.' },
  { name: '김성우 안토니오', sub: '성인 · 기해박해', body: '기해박해 때 순교하신 성인입니다. 유해가 이곳에 모셔져 있습니다.' },
  { name: '최경환 프란치스코', sub: '성인 · 기해박해', body: '기해박해 때 순교하신 성인입니다. 유해가 이곳에 모셔져 있습니다.' },
  { name: '푸르티에 신부', sub: '순교자 · 병인박해', body: '병인박해 때 순교하신 파리외방전교회 선교사입니다. 유해가 이곳에 모셔져 있습니다.' },
  { name: '프티니콜라 신부', sub: '순교자 · 병인박해', body: '병인박해 때 순교하신 파리외방전교회 선교사입니다. 유해가 이곳에 모셔져 있습니다.' },
  { name: '이 에메렌시아', sub: '하느님의 종', body: '하느님의 종 이 에메렌시아의 묘입니다. 이곳에 모셔져 있습니다.' },
  { name: '이름 모를 순교자', sub: '무명 순교자', body: '이름이 전해지지 않은 순교자 한 분의 유해가 이곳에 모셔져 있습니다.' },
];

export function buildChapel(M: Mats): SpaceBuild {
  const kit = new Kit();
  const reg = new Registry();

  // 바닥 · 천장 · 사방 벽 (충돌 있음). 입구 쪽(+Z)은 계단 위로 이어지는 벽
  kit.add(box(2 * HX + 2 * T, 0.2, 2 * HZ + 2 * T), M.tiles, { pos: [0, -0.1, 0], collide: true });
  // 가운데 붉은 카펫(사진: 붉은 카펫). 두께 3 cm 바닥 무늬 — 걸림 없음(충돌은 바닥이 맡는다)
  kit.add(box(2.4, 0.03, 2 * HZ - 0.4), M.carpet, { pos: [0, 0.015, 0], noCollide: true, shadow: false });
  kit.add(box(2 * HX + 2 * T, 0.3, 2 * HZ + 2 * T), M.vault, { pos: [0, H + 0.15, 0] });
  kit.add(box(T, H, 2 * HZ + 2 * T), M.greyBrick, { pos: [-HX - T / 2, H / 2, 0], collide: true });
  kit.add(box(T, H, 2 * HZ + 2 * T), M.greyBrick, { pos: [HX + T / 2, H / 2, 0], collide: true });
  kit.add(box(2 * HX, H, T), M.greyBrick, { pos: [0, H / 2, -HZ - T / 2], collide: true });
  kit.add(box(2 * HX, H, T), M.greyBrick, { pos: [0, H / 2, HZ + T / 2], collide: true });
  // 반원 아치 갈빗대 5개(둥근 천장)
  for (const z of [-5, -2.5, 0, 2.5, 5]) {
    kit.add(new THREE.TorusGeometry(HX - 0.1, 0.13, 8, 28, Math.PI), M.brick, { pos: [0, 2.7, z], scale: [1, 0.33, 1], shadow: false });
  }
  const light = new THREE.PointLight(0xffd9a0, 22, 16, 1.6);
  light.position.set(0, 3.2, 0);
  kit.root.add(light);
  kit.root.add(new THREE.HemisphereLight(0xfff0d8, 0x2c2620, 0.55));

  // 입구: 계단(위 = +Z 벽 쪽, 위로 올라간다)과 유리문. 벽 쪽 문은 «성당 앞마당으로» 되돌아가는 곳
  for (let i = 0; i < 3; i++) kit.add(box(2.6, 0.12 * (i + 1), 0.36), M.stone, { pos: [0, 0.06 * (i + 1), HZ - 0.18 - i * 0.36], noCollide: true, shadow: false });  // 장식 계단: 막지 않는다(밟고 지나가는 것은 문뿐)
  const doorPos = v3(0, 1.4, HZ - 0.05);
  const doorMesh = kit.add(box(1.7, 2.8, 0.1), M.woodDark, { pos: [doorPos.x, doorPos.y, doorPos.z], dynamic: true });
  reg.add(doorMesh, { kind: 'portal', id: 'to-cathedral', title: '대성당 앞마당으로', body: '계단을 올라 성당 앞마당으로 돌아갑니다.', target: 'cathedral', anchor: v3(0, 1.4, HZ - 0.4) });
  // 유리문: 가운데가 열린 유리 칸막이(보이는 유리 + 열린 쪽 문짝). 열린 틈은 1.8 m 라 지나다닌다
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide });
  const GZ = 3.6;
  for (const sx of [-1, 1]) {
    kit.add(box(HX - 0.9, 2.9, 0.05), glass, { pos: [sx * (0.9 + (HX - 0.9) / 2), 1.45, GZ], shadow: false, colliderOnly: false, collide: true });
    kit.add(box(0.07, 2.9, 0.09), M.gold, { pos: [sx * 0.9, 1.45, GZ] });
  }
  kit.add(box(2 * HX, 0.1, 0.1), M.gold, { pos: [0, 2.95, GZ] });
  kit.add(box(0.9, 2.8, 0.04), glass, { pos: [-0.45, 1.4, GZ - 0.35], rot: [0, 0.9, 0], shadow: false, noCollide: true });  // 열려 있는 문짝

  // 성 김대건 안드레아 신부상 — 입구 곁(자료: 지하 소성당 입구). 모습은 [추론]: 좌대 위 사제복 입상
  const sx = -2.4, sz = 4.6;
  kit.add(box(0.9, 0.5, 0.9), M.stone, { pos: [sx, 0.25, sz], collide: true });
  const body = kit.add(new THREE.CylinderGeometry(0.2, 0.34, 1.35, 14), M.stoneDark, { pos: [sx, 1.18, sz] });
  kit.add(new THREE.SphereGeometry(0.17, 14, 12), M.stone, { pos: [sx, 2.0, sz] });
  kit.add(box(0.5, 0.06, 0.2), M.stoneDark, { pos: [sx, 1.62, sz + 0.02] });
  reg.add(body, { kind: 'info', id: 'kim-statue', title: '성 김대건 안드레아 신부상', body: '지하 소성당 입구에 서 있는 한국 최초의 사제 성 김대건 안드레아 신부상입니다. 이곳 아래 묘역에는 기해·병인박해 때 믿음을 지킨 분들의 유해가 모셔져 있습니다.', anchor: v3(sx, 1.4, sz) });

  // 제대(-Z) · 십자가 · 봉헌초
  const AZ = -HZ + 1.8;
  kit.add(new THREE.CylinderGeometry(0.34, 0.46, 0.8, 14), M.stoneDark, { pos: [0, 0.4, AZ], collide: true });
  const altar = kit.add(box(1.7, 0.18, 0.85), M.stone, { pos: [0, 0.89, AZ], collide: true, dynamic: true });
  kit.add(box(1.5, 0.03, 0.7), M.cloth, { pos: [0, 0.995, AZ], noCollide: true, shadow: false });
  reg.add(altar, { kind: 'info', id: 'altar', title: '지하성당 제대', body: '대성당 제대 아래에 있는 지하성당의 제대입니다. 이곳에서 순교자들을 기억하며 기도합니다.', anchor: v3(0, 1, AZ) });
  // 안쪽 벽의 작은 아치 창(사진: 제대 뒤 창)
  const win = new THREE.MeshBasicMaterial({ color: 0xffe2a8, side: THREE.DoubleSide, toneMapped: false });
  kit.add(box(1.0, 1.6, 0.04), win, { pos: [0, 2.2, -HZ + 0.03], shadow: false, noCollide: true });
  kit.add(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16, 1, false, 0, Math.PI), win, { pos: [0, 3.0, -HZ + 0.03], rot: [Math.PI / 2, 0, 0], shadow: false, noCollide: true });
  kit.add(box(0.14, 1.6, 0.1), M.gold, { pos: [0, 2.2, -HZ + 0.1], noCollide: true, shadow: false });
  kit.add(box(0.7, 0.12, 0.1), M.gold, { pos: [0, 2.45, -HZ + 0.1], noCollide: true, shadow: false });
  const candles = candleStand(kit, M, reg, v3(HX - 1.0, 0, -2.2), -Math.PI / 2, SPACES.chapel.candles);

  // 순교자 9분: 서쪽 벽 5분(성인), 동쪽 벽 4분. 벽감마다 석판 + 이름판(누르면 설명)
  GRAVES.forEach((g, k) => {
    const west = k < 5, i = west ? k : k - 5, n = west ? 5 : 4;
    const z = -4.3 + (i + (west ? 0 : 0.5)) * (8.6 / (n - 1 + (west ? 0 : 1)));
    const x = west ? -HX + 0.1 : HX - 0.1, yaw = west ? Math.PI / 2 : -Math.PI / 2;
    kit.add(box(0.16, 1.5, 0.95), M.stoneDark, { pos: [x, 1.35, z] });
    const slab = kit.add(box(0.1, 1.2, 0.75), M.marble, { pos: [x + (west ? 0.07 : -0.07), 1.35, z] });
    const plate = new THREE.MeshStandardMaterial({ map: textPanel([g.name, g.sub], 512, 320, '#3b3020', '#ead9a8'), roughness: 0.45, metalness: 0.35 });
    const pl = kit.add(box(0.04, 0.34, 0.6), plate, { pos: [x + (west ? 0.16 : -0.16), 0.55, z], rot: [0, 0, 0], shadow: false });
    void yaw;
    reg.add([slab, pl], { kind: 'info', id: `grave-${k}`, title: g.name, body: g.body, anchor: v3(x + (west ? 0.6 : -0.6), 1.2, z) });
  });

  // 작은 신도석 (제대를 본다 = -Z)
  const spotsPew: { x: number; y: number; z: number }[] = [];
  for (const z of [-0.6, 0.8]) for (const x of [-1.6, 1.6]) spotsPew.push({ x, y: 0, z });
  pews(kit, M, reg, spotsPew, 0, 2.2);

  const bvh = kit.finalize();

  const stations: Station[] = [
    { pos: v3(0, 0, 4.5), yaw: 0, pitch: 0.05, caption: '지하성당 입구 — 계단을 내려와 유리문 안쪽에 섭니다.' },
    { pos: v3(0, 0, 1.4), yaw: 0, pitch: 0.05, caption: '지하성당 — 제대를 바라봅니다.' },
    { pos: v3(-2.2, 0, -1.5), yaw: Math.PI / 2, pitch: 0, caption: '순교 성인들의 유해 — 벽에 모셔져 있습니다.' },
    { pos: v3(2.2, 0, -1.2), yaw: -Math.PI / 2, pitch: 0, caption: '순교자들의 묘 — 앞에 다가가면 이름과 이야기를 볼 수 있습니다.' },
  ];

  return {
    id: 'chapel', title: SPACES.chapel.title, root: kit.root, bvh,
    interactables: reg.interactables, pickables: reg.pickables,
    doors: [], candles, stations, windows: [],
    zones: [{ name: '명동대성당 지하성당', box: new THREE.Box3(v3(-50, -10, -50), v3(50, 50, 50)), outdoor: 0 }],
    spawn: { pos: v3(0, 0, 4.5), yaw: 0 },
    floorY: 0,
    interior: new THREE.Box3(v3(-HX, -1, -HZ), v3(HX, 10, HZ)),
    update() {},
  };
}
