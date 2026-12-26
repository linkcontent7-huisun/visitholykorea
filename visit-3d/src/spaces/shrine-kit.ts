// 야외 성지(솔뫼·해미) 공통 부품 — 2026-12-20. 명동·대흥동의 틀(Kit·Registry·props)은 그대로 쓰고, 건물이 적은 성지에서 되풀이되는 것만 모았다.
// 영구 규칙(스킬 1절 3번): 보이는 벽·기둥·담·탑은 모두 충돌에 넣는다. noCollide 는 쓰지 않는다.
import * as THREE from 'three';
import { Kit } from '../kit.ts';
import type { Mats } from '../materials.ts';
import { box, cyl, extrude, shapeFrom } from '../geo.ts';
import { textPanel } from '../textures.ts';
import { plantTrees, type Planting } from '../sitemap/trees.ts';
import type { Registry } from './props.ts';

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type P2 = [number, number];

export const std = (color: number, rough = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });

/** 같은 값이면 매번 같은 숫자(운영에서 사람마다 숲이 다르게 보이지 않게) */
export function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** 바닥(풀) — 아주 넓은 판 하나. 충돌은 판 하나(걷는 바닥) */
export function ground(kit: Kit, M: Mats, size = 700) {
  kit.add(box(size, 0.2, size), M.grass, { pos: [0, -0.1, 0], collide: true });
}

/** 길(포장) — 점들을 잇는 얇은 띠. 두께 3 cm 라 걸림 없음 */
export function pathStrip(kit: Kit, mat: THREE.Material, pts: P2[], width: number, y = 0.02) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, len = Math.hypot(bx - ax, bz - az);
    kit.add(box(len + width * 0.5, 0.03, width), mat, { pos: [(ax + bx) / 2, y, (az + bz) / 2], rot: [0, Math.atan2(-(bz - az), bx - ax), 0], shadow: false });
  }
}

/** 점선분(점 p 에서 선분 a-b 까지의 거리) */
export function distToPoly(p: P2, pts: P2[]): number {
  let best = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / l2));
    best = Math.min(best, Math.hypot(p[0] - (ax + t * dx), p[1] - (az + t * dz)));
  }
  return best;
}

/** 소나무 숲 — 나무마다 줄기 충돌(지나가지 못한다). 잎은 땅에서 4 m 위(스킬 R1) */
export function pineForest(kit: Kit, M: Mats, list: Planting[], seed: number, center: P2, nearR = 90): THREE.Group {
  for (const t of list) if (t.sp === 'pine') kit.add(cyl(0.26, 0.3, 2.6, 8), M.bark, { pos: [t.p[0], 1.3, t.p[1]], colliderOnly: true });
  const g = plantTrees(list, () => 0.3, false, seed, center, nearR).group;
  g.traverse((o) => { o.castShadow = true; });
  return g;
}

/** 돌담(낮은 담) — 충돌 있음 */
export function wallLine(kit: Kit, mat: THREE.Material, x0: number, z0: number, x1: number, z1: number, h = 1.2, t = 0.5) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  kit.add(box(len, h, t), mat, { pos: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2], rot: [0, Math.atan2(-(z1 - z0), x1 - x0), 0], collide: true });
}

/** 팔각·원형 둘레의 낮은 석축 고리(충돌) */
export function ring(kit: Kit, mat: THREE.Material, cx: number, cz: number, r: number, h: number, t = 0.5, seg = 28, gapFrom = -1, gapTo = -1) {
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
    if (gapFrom >= 0 && am > gapFrom && am < gapTo) continue;
    wallLine(kit, mat, cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, h, t);
  }
}

/** 맞배·팔작 대신 단순한 «사면 지붕»(뿔대). 처마가 넓고 마루가 짧다 */
export function hipRoof(kit: Kit, mat: THREE.Material, cx: number, cz: number, w: number, d: number, y0: number, rise: number, ridgeW: number, rot = 0) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 4, 1, false).rotateY(Math.PI / 4);   // 네모 뿔대
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const top = pos.getY(i) > 0;
    const sx = (top ? ridgeW : w) / Math.SQRT2 * 1, sz = (top ? Math.min(ridgeW, d) * 0.2 : d) / Math.SQRT2;
    pos.setXYZ(i, pos.getX(i) * sx, pos.getY(i) * rise + rise / 2, pos.getZ(i) * sz);
  }
  g.computeVertexNormals();
  return kit.add(g, mat, { pos: [cx, y0, cz], rot: [0, rot, 0] });
}

/** 맞배 지붕 — 마루가 x 방향. 처마 끝(±w/2)이 y0, 마루가 y0+rise. 양 끝은 삼각 박공 */
export function gableRoof(kit: Kit, mat: THREE.Material, gableMat: THREE.Material, cx: number, cz: number, w: number, d: number, y0: number, rise: number, thick = 0.25) {
  const run = d / 2, len = Math.hypot(run, rise), a = Math.atan2(rise, run);
  for (const s of [1, -1]) kit.add(box(w, thick, len + 0.3), mat, { pos: [cx, y0 + rise / 2, cz + s * run / 2], rot: [s * a, 0, 0] });
  for (const s of [1, -1]) {
    const g = extrude(shapeFrom([[-run, 0], [run, 0], [0, rise]]), 0.2).rotateY(Math.PI / 2);   // x 방향 두께 0.2
    kit.add(g, gableMat, { pos: [cx + s * (w / 2 - 0.2) + (s > 0 ? 0 : 0), y0, cz] });
  }
}

/** 안내 말뚝 + 판(누르면 설명이 떠오른다). 성지 이름·안내·십자가의 길 처에 쓴다 */
export function marker(kit: Kit, M: Mats, reg: Registry, o: { id: string; title: string; body: string; pos: THREE.Vector3; yaw?: number; badge?: string; lines?: string[]; h?: number; stone?: THREE.Material }) {
  const g = new THREE.Group();
  g.position.copy(o.pos); g.rotation.y = o.yaw ?? 0; g.userData.dynamic = true;
  kit.root.add(g);
  const h = o.h ?? 1.25;
  const post = kit.add(box(0.7, h, 0.32), o.stone ?? M.stone, { parent: g, pos: [0, h / 2, 0], collide: true, dynamic: true });
  const mat = new THREE.MeshStandardMaterial({ map: textPanel(o.lines ?? [o.title], 512, 320, '#2b2f2a', '#efe7cf'), roughness: 0.8 });
  const face = kit.add(box(0.62, h * 0.62, 0.03), mat, { parent: g, pos: [0, h * 0.58, 0.175], dynamic: true, shadow: false });
  reg.add([post, face], { kind: 'info', id: o.id, title: o.title, body: o.body, badge: o.badge, anchor: o.pos.clone().setY(o.pos.y + h) });
}

/** 사람 크기 상(像) — 받침 + 긴 겉옷 + 머리. 실제 작품 복제가 아닌 단순한 모습 */
export function statue(kit: Kit, M: Mats, reg: Registry | null, o: { pos: THREE.Vector3; yaw?: number; scale?: number; mat: THREE.Material; base?: THREE.Material; id?: string; title?: string; body?: string; badge?: string; baseH?: number; baseW?: number; arms?: 'pray' | 'open' | 'cross' }) {
  const g = new THREE.Group();
  g.position.copy(o.pos); g.rotation.y = o.yaw ?? 0; g.scale.setScalar(o.scale ?? 1); g.userData.dynamic = true;
  kit.root.add(g);
  const bh = o.baseH ?? 0.9, bw = o.baseW ?? 1.8;
  const parts: THREE.Object3D[] = [
    kit.add(box(bw, bh, bw), o.base ?? M.stone, { parent: g, pos: [0, bh / 2, 0], collide: true, dynamic: true }),
    kit.add(cyl(0.2, 0.42, 1.45, 14), o.mat, { parent: g, pos: [0, bh + 0.72, 0], dynamic: true }),
    kit.add(new THREE.SphereGeometry(0.17, 14, 10), o.mat, { parent: g, pos: [0, bh + 1.62, 0], dynamic: true }),
  ];
  if (o.arms === 'open') for (const s of [1, -1]) parts.push(kit.add(cyl(0.06, 0.07, 0.8, 8), o.mat, { parent: g, pos: [s * 0.36, bh + 1.2, 0.18], rot: [0.9, 0, s * -0.5], dynamic: true }));
  else if (o.arms === 'cross') parts.push(kit.add(box(0.1, 0.5, 0.1), o.mat, { parent: g, pos: [0, bh + 1.2, 0.26], dynamic: true }), kit.add(box(0.34, 0.09, 0.1), o.mat, { parent: g, pos: [0, bh + 1.32, 0.26], dynamic: true }));
  else parts.push(kit.add(box(0.2, 0.3, 0.14), o.mat, { parent: g, pos: [0, bh + 1.25, 0.24], dynamic: true }));   // 모은 두 손
  if (reg && o.id) reg.add(parts, { kind: 'info', id: o.id, title: o.title ?? o.id, body: o.body ?? '', badge: o.badge, anchor: o.pos.clone().setY(o.pos.y + bh + 1.6) });
  return g;
}

/** 십자가(돌·나무 기둥) */
export function crossPost(kit: Kit, mat: THREE.Material, pos: THREE.Vector3, h = 5, collide = true) {
  kit.add(box(0.42, h, 0.42), mat, { pos: [pos.x, pos.y + h / 2, pos.z], collide });
  kit.add(box(h * 0.42, 0.42, 0.42), mat, { pos: [pos.x, pos.y + h * 0.72, pos.z], collide: false });
}
