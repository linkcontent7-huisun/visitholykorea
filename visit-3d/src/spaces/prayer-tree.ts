// 대흥동 앞마당의 «기도의 크리스마스 트리» (사장님 2026-12-19) — 큰 트리에 기도 봉투와 봉헌초가 열매처럼 달린다.
// 가상 요소다: 실제 성당 마당에 있는 것이 아니라 제작자가 더한 것이다(화면 안내에 밝힌다).
// 가볍게: 가지 층은 같은 재질끼리 합쳐지고, 장식(봉투·초·전구)은 InstancedMesh 3개라 그리기 호출이 늘지 않는다.
// 충돌: 줄기 + 눈에 보이는 낮은 돌 화단 고리. 가장 낮은 가지 아래는 머리 위(2.6 m 넘게)라 지나가도 몸이 가지를 뚫지 않는다.
import * as THREE from 'three';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { cyl } from '../geo.ts';
import { Registry } from './props.ts';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** 장식 자리를 정하는 값이 매번 같게(운영에서 사람마다 다르게 보이지 않게) */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export interface PrayerTreeOpts {
  /** 그리는 장식 개수(휴대폰은 줄인다). 운영 데이터가 붙으면 이 수가 «올린 기도·초 수»로 바뀐다 */
  envelopes?: number;
  candles?: number;
  bulbs?: number;
  /** 트리 전체 크기 배율(1 = 약 14.6 m). 명동은 입구 계단·종탑에 맞춰 0.68(약 10 m) */
  scale?: number;
  /** 꼭대기 별: 'gold' = 대흥동의 금빛 마름모(기본), 'silver' = 은빛 오각별 */
  star?: 'gold' | 'silver';
  /** 봉투를 흰색·크림·연노랑으로 섞는다(기본: 모두 크림) */
  mixedEnvelopes?: boolean;
}

export function buildPrayerTree(kit: Kit, M: Mats, reg: Registry, at: THREE.Vector3, opts: PrayerTreeOpts = {}): void {
  const { envelopes = 80, candles = 60, bulbs = 150, scale = 1, star: starKind = 'gold', mixedEnvelopes = false } = opts;
  const g = new THREE.Group();
  g.position.copy(at);
  g.scale.setScalar(scale);
  g.userData.dynamic = true;
  kit.root.add(g);

  const leaf = new THREE.MeshStandardMaterial({ color: 0x2b7a48, roughness: 0.95, flatShading: true, emissive: 0x0b2a16 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x3a8c58, roughness: 0.95, flatShading: true, emissive: 0x0b2a16 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 1, emissive: 0x20120a });

  // 돌 화단 고리(눈에 보이는 낮은 담 — 걷는 사람이 가지 아래로 파고들지 않게 막는다)
  const RING_R = 3.0;
  const ring = kit.add(new THREE.TorusGeometry(RING_R, 0.32, 5, 24).rotateX(Math.PI / 2), M.stone, { parent: g, pos: [0, 0.32, 0], collide: true, dynamic: true });
  void ring;
  kit.add(cyl(RING_R - 0.1, RING_R - 0.1, 0.12, 24), M.grass, { parent: g, pos: [0, 0.06, 0], shadow: false, dynamic: true });
  // 줄기
  kit.add(cyl(0.34, 0.5, 3.0, 10), bark, { parent: g, pos: [0, 1.5, 0], collide: true, dynamic: true });

  // 가지 층 6단(아래가 넓고 위로 갈수록 좁아짐). 가장 낮은 층 바닥은 2.8 m — 머리 위
  const TIERS: Array<{ y: number; r: number; h: number }> = [
    { y: 2.8, r: 3.9, h: 4.4 },
    { y: 5.0, r: 3.2, h: 4.0 },
    { y: 7.0, r: 2.5, h: 3.6 },
    { y: 8.8, r: 1.85, h: 3.1 },
    { y: 10.3, r: 1.2, h: 2.6 },
    { y: 11.5, r: 0.7, h: 2.2 },
  ];
  TIERS.forEach((t, i) => {
    const geo = new THREE.ConeGeometry(t.r, t.h, 14, 1, false);
    kit.add(geo, i % 2 ? leafLight : leaf, { parent: g, pos: [0, t.y + t.h / 2, 0], shadow: false, dynamic: true });
  });
  // 꼭대기 별(빛나는 금색)
  let star: THREE.Mesh;
  if (starKind === 'silver') {
    // 은빛 오각별(사진 ③ 계열 트리의 꼭대기 별) — 납작하게 눌러 만든 별 모양
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.34 : 0.85, a = Math.PI / 2 + (i * Math.PI) / 5; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
    geo.translate(0, 0, -0.09);
    star = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe9edf3, metalness: 0.85, roughness: 0.28, emissive: 0x8a93a3, emissiveIntensity: 0.55 }));
    star.position.set(0, 14.55, 0);
  } else {
    star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xffd45a, toneMapped: false }));
    star.position.set(0, 14.1, 0); star.scale.set(1, 1.35, 0.5);
  }
  g.add(star);

  // 장식이 달릴 자리: 가지 층 바깥 면에서 고른다
  const rnd = lcg(1225);
  const spot = (out = 0): { p: THREE.Vector3; yaw: number } => {
    const t = TIERS[Math.floor(rnd() * TIERS.length)]!;
    const f = 0.5 + rnd() * 0.48;            // 위(0)~아래(1) 중 어디쯤 — 눈에 잘 보이는 아래쪽 절반
    const ang = rnd() * Math.PI * 2;
    const rad = t.r * f + 0.08 + out;
    const y = t.y + t.h * (1 - f);
    return { p: v3(Math.cos(ang) * rad, y, Math.sin(ang) * rad), yaw: -ang + Math.PI / 2 };
  };
  const dummy = new THREE.Object3D();

  // 기도 봉투 — 한지 빛 작은 봉투(원문은 보이지 않는다: 겉모양만)
  const env = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.46, 0.05), new THREE.MeshStandardMaterial({ color: mixedEnvelopes ? 0xffffff : 0xf6edd8, roughness: 0.9, emissive: 0x5a4c34 }), envelopes);
  const seal = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 5), new THREE.MeshBasicMaterial({ color: 0xa3262a, toneMapped: false, side: THREE.DoubleSide }), envelopes);
  for (let i = 0; i < envelopes; i++) {
    const s = spot(0.32);
    dummy.position.copy(s.p).add(v3(0, -0.2, 0)); dummy.rotation.set((rnd() - 0.5) * 0.25, s.yaw, (rnd() - 0.5) * 0.4); dummy.updateMatrix();
    env.setMatrixAt(i, dummy.matrix);
    dummy.translateZ(0.03); dummy.translateY(0.03); dummy.updateMatrix(); seal.setMatrixAt(i, dummy.matrix);
  }
  // 봉헌초 — 작은 등 속의 따뜻한 불빛(발광, 실제 조명 없음)
  const can = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.42, 6), new THREE.MeshBasicMaterial({ color: 0xffb64a, toneMapped: false }), candles);
  const halo = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }), candles);
  for (let i = 0; i < candles; i++) {
    const s = spot(0.22);
    dummy.position.copy(s.p).add(v3(0, -0.18, 0)); dummy.rotation.set(0, s.yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    can.setMatrixAt(i, dummy.matrix); halo.setMatrixAt(i, dummy.matrix);
  }
  // 작은 금빛 전구(크리스마스 느낌)
  const bulb = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: 0xfff1c2, toneMapped: false }), bulbs);
  for (let i = 0; i < bulbs; i++) { const s = spot(); dummy.position.copy(s.p); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bulb.setMatrixAt(i, dummy.matrix); }
  // 봉투 빛깔: 흰색·크림·연노랑(사진 ②·③의 쪽지)
  if (mixedEnvelopes) { const cols = [0xf6edd8, 0xffffff, 0xf4e48a, 0xefe2bd]; const c = new THREE.Color(); for (let i = 0; i < envelopes; i++) env.setColorAt(i, c.setHex(cols[i % cols.length]!)); if (env.instanceColor) env.instanceColor.needsUpdate = true; }
  for (const im of [env, seal, can, halo, bulb]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = false; im.userData.noCollide = true; g.add(im); }

  // 안내(누르면 보이는 설명) — 줄기를 대상으로
  const trunk = kit.add(cyl(0.9, 0.9, 2.6, 10), bark, { parent: g, pos: [0, 1.3, 0], shadow: false, dynamic: true });
  trunk.visible = false;
  reg.add(trunk, {
    kind: 'info', id: 'prayer-tree', title: '기도의 크리스마스 트리',
    body: '성탄을 기다리며 서 있는 큰 트리입니다. 가지에 걸린 작은 봉투는 올려진 기도, 등불은 켜 둔 봉헌초를 뜻합니다. 지금 달려 있는 장식은 모양을 보여 드리는 시범 장식이며, 실제로 올린 기도와 초가 아닙니다. 이 트리는 실제 성당 마당에 있는 것이 아니라 제작자가 더한 가상 공간입니다.',
    anchor: v3(at.x, 4.2, at.z),
  });
}
