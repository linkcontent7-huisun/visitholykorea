// 명동대성당 앞 큰 기도 트리 — 짙은 초록 전나무(여러 층) + 노란 전구 줄 + 금·은 장식 공 + 꼭대기 금색 별.
// 순례자가 올린 초는 트리 가지에 작은 불빛으로 켜지고, 시간이 지나면 작아지다 꺼진다(setCandles).
// 사진 참고(사장님 전달): 짙은 초록 · 따뜻한 노란 전구 줄 · 금색·은색 반짝이 공 · 꼭대기 금색 별. 실제 명동성당 장식이 아니라 상징 트리다.
import * as THREE from 'three';
import type { Kit } from '../kit.ts';
import type { Registry } from './props.ts';
import type { TreeCandle } from '../tree.ts';
import { lifeOf } from '../tree.ts';

export interface PrayerTreeFx { setCandles(list: TreeCandle[]): void }
export const TREE_H = 11;

/** x, z: 트리 자리, y0: 그 자리 땅 높이 */
export function buildPrayerTree(kit: Kit, reg: Registry, x: number, y0: number, z: number): { fx: PrayerTreeFx; anchor: THREE.Vector3 } {
  const green = new THREE.MeshStandardMaterial({ color: 0x1d4a2c, roughness: 0.95 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: 0.7, roughness: 0.3, emissive: 0x5a3f0a, emissiveIntensity: 0.5 });
  const silverM = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.8, roughness: 0.25, emissive: 0x2a3036, emissiveIntensity: 0.4 });
  kit.add(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 12), bark, { pos: [x, y0 + 1.2, z], collide: true });
  // 층: [아래 높이, 높이, 반지름]
  const tiers: [number, number, number][] = [[1.4, 4.2, 4.3], [3.4, 3.8, 3.4], [5.4, 3.4, 2.6], [7.2, 3.0, 1.9], [8.8, 2.6, 1.2]];
  let base: THREE.Mesh | null = null;
  tiers.forEach(([yb, h, r], i) => {
    const m = kit.add(new THREE.ConeGeometry(r, h, 18), green, { pos: [x, y0 + yb + h / 2, z], collide: i === 0, dynamic: i === 0 });   // 맨 아래 층만 몸체(그 아래로 걸어 들어가 뚫고 지나가지 않게)
    if (i === 0) base = m;
  });
  // 꼭대기 별
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0).scale(1, 1, 0.45), new THREE.MeshBasicMaterial({ color: 0xffd86b, toneMapped: false }));
  star.position.set(x, y0 + TREE_H + 0.2, z); kit.root.add(star);
  // 전구 줄(따뜻한 노란 불빛)과 장식 공을 나선으로 — 층 곡선을 따라 돈다
  const radiusAt = (h: number) => { for (const [yb, th, r] of tiers) if (h >= yb && h <= yb + th) return r * (1 - (h - yb) / th) + 0.15; return 0.2; };
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false }), 220);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 10), goldM, 70);
  const balls2 = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 10), silverM, 70);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 220; i++) { const h = 1.6 + (i / 220) * 8.6, a = i * 0.62, r = radiusAt(h) + 0.05; m4.setPosition(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); bulbs.setMatrixAt(i, m4); }
  for (let i = 0; i < 70; i++) {
    for (const [mesh, off] of [[balls, 0], [balls2, 1.7]] as [THREE.InstancedMesh, number][]) {
      const h = 1.8 + ((i * 0.618 + off * 0.13) % 1) * 8, a = i * 2.4 + off, r = radiusAt(h) + 0.12; m4.setPosition(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); mesh.setMatrixAt(i, m4);
    }
  }
  for (const im of [bulbs, balls, balls2]) { im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; kit.root.add(im); }
  const light = new THREE.PointLight(0xffd9a0, 6, 14, 1.6); light.position.set(x, y0 + 4, z + 3); kit.root.add(light);

  // 순례자의 초 — 가지 사이에 켜진 작은 불빛(최대 150). 남은 시간이 줄수록 작고 어두워진다
  const MAX = 150;
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }), MAX);
  flames.count = 0; flames.frustumCulled = false; kit.root.add(flames);
  const slot = (i: number) => { const h = 1.3 + ((i * 0.381966) % 1) * 7.6, a = i * 2.399963 + 1.1, r = radiusAt(h) * 0.97 + 0.18; return new THREE.Vector3(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); };
  const col = new THREE.Color();
  const fx: PrayerTreeFx = {
    setCandles(list) {
      const n = Math.min(MAX, list.length); flames.count = n;
      for (let i = 0; i < n; i++) {
        const life = lifeOf(list[i]), s = 0.35 + 0.9 * life, p = slot(i);
        m4.makeScale(s, s, s).setPosition(p); flames.setMatrixAt(i, m4);
        flames.setColorAt(i, col.setRGB(1, 0.55 + 0.4 * life, 0.2 + 0.4 * life).multiplyScalar(list[i].mine ? 1.6 : 1));
      }
      flames.instanceMatrix.needsUpdate = true; if (flames.instanceColor) flames.instanceColor.needsUpdate = true;
    },
  };
  const anchor = new THREE.Vector3(x + 5.4, y0 + 1.6, z);   // 맨 아래 층 가장자리 밖 — 걸어서 닿는 자리
  reg.add(base!, { kind: 'info', id: 'prayer-tree', title: '기도 트리', badge: '🎄 기도 트리 · 초 올리기', body: '순례자들이 올린 봉헌초와 기도가 모이는 트리입니다.', anchor: anchor.clone() });
  return { fx, anchor };
}
