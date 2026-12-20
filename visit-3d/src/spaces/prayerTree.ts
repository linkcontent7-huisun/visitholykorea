// 명동대성당 앞 큰 기도 트리 — 짙은 초록 전나무(7층) + 노란 전구 줄 두 가닥 + 노란 종이 잎 + 금·은 공 + 흰 기도 카드 + 꼭대기 금색 별과 큰 빨간 리본.
// 순례자가 올린 초는 가지에 작은 불빛으로 켜지고(남은 시간이 줄수록 작아져 꺼진다), 기도 봉투는 가지에 걸린다.
// 내 봉투는 크게 반짝여 보이고 눌러 읽을 수 있다(최대 6개 자리). 사진 참고(사장님 전달 묘사): 노란 전구 줄·노란 종이 잎·금은 공·금색 별·흰 기도 카드·빨간 큰 리본. 실제 명동성당 장식이 아니라 상징 트리다.
import * as THREE from 'three';
import type { Kit } from '../kit.ts';
import type { Registry } from './props.ts';
import type { TreeCandle, TreeEnvelope } from '../tree.ts';
import { lifeOf } from '../tree.ts';

export interface PrayerTreeFx { setCandles(list: TreeCandle[]): void; setEnvelopes(list: TreeEnvelope[]): void }
export const TREE_H = 12;
export const MY_ENV_SLOTS = 6;

function envelopeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 88;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, 128, 88);
  g.strokeStyle = '#c9b78a'; g.lineWidth = 2; g.strokeRect(2, 2, 124, 84);
  g.beginPath(); g.moveTo(2, 2); g.lineTo(64, 50); g.lineTo(126, 2); g.moveTo(2, 86); g.lineTo(52, 40); g.moveTo(126, 86); g.lineTo(76, 40); g.stroke();
  g.fillStyle = '#b3262d'; g.beginPath(); g.arc(64, 50, 9, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f6ecd2'; g.fillRect(61, 44, 6, 12); g.fillRect(58, 48, 12, 4);   // 십자 도장
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** x, z: 트리 자리, y0: 그 자리 땅 높이 */
export function buildPrayerTree(kit: Kit, reg: Registry, x: number, y0: number, z: number): { fx: PrayerTreeFx; anchor: THREE.Vector3 } {
  const greens = [0x16401f, 0x1d4a2c, 0x225234].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: 0.7, roughness: 0.3, emissive: 0x5a3f0a, emissiveIntensity: 0.5 });
  const silverM = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.8, roughness: 0.25, emissive: 0x2a3036, emissiveIntensity: 0.4 });
  const redM = new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.55, emissive: 0x3a0508, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  kit.add(new THREE.CylinderGeometry(0.5, 0.8, 2.4, 12), bark, { pos: [x, y0 + 1.2, z], collide: true });
  // 층: [아래 높이, 높이, 반지름] — 아래로 갈수록 넓고 가지가 늘어진 모양
  const tiers: [number, number, number][] = [[1.3, 4.0, 4.4], [3.0, 3.8, 3.7], [4.6, 3.5, 3.0], [6.1, 3.2, 2.4], [7.5, 2.9, 1.8], [8.8, 2.6, 1.2], [9.9, 2.4, 0.7]];
  let base: THREE.Mesh | null = null;
  tiers.forEach(([yb, h, r], i) => {
    const m = kit.add(new THREE.ConeGeometry(r, h, 22), greens[i % 3], { pos: [x, y0 + yb + h / 2, z], collide: i === 0, dynamic: i === 0 });   // 맨 아래 층만 몸체(그 아래로 걸어 들어가 뚫고 지나가지 않게)
    if (i === 0) base = m;
    if (i > 0) kit.add(new THREE.TorusGeometry(r * 0.96, 0.16, 6, 28).rotateX(Math.PI / 2), greens[(i + 1) % 3], { pos: [x, y0 + yb + 0.12, z] });   // 층 끝에 늘어진 가지 띠
  });
  const radiusAt = (h: number) => { for (const [yb, th, r] of tiers) if (h >= yb && h <= yb + th) return r * (1 - (h - yb) / th) + 0.15; return 0.2; };
  const POS = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), M4 = new THREE.Matrix4(), E = new THREE.Euler();
  const place = (im: THREE.InstancedMesh, i: number, h: number, a: number, off: number, s = 1, tilt = 0) => {
    const r = radiusAt(h) + off;
    POS.set(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r);
    Q.setFromEuler(E.set(tilt, Math.PI / 2 - a, 0, 'YXZ')); SC.setScalar(s);
    im.setMatrixAt(i, M4.compose(POS, Q, SC));
  };
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; kit.root.add(im); return im; };

  // 꼭대기: 금색 별(빛무리 포함) + 큰 빨간 리본(별 바로 아래)
  const topY = y0 + TREE_H;
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0).scale(1, 1, 0.45), new THREE.MeshBasicMaterial({ color: 0xffd86b, toneMapped: false }));
  star.position.set(x, topY + 0.55, z); kit.root.add(star);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.scale.set(3.2, 3.2, 1); halo.position.copy(star.position); kit.root.add(halo);
  const bow = new THREE.Group(); bow.position.set(x, topY - 0.55, z + 0.5);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 8, 20, Math.PI * 1.6), redM); loop.position.x = s * 0.55; loop.rotation.set(0, 0, s > 0 ? -0.35 : Math.PI + 0.35); loop.scale.set(1.1, 0.75, 1); bow.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.7, 0.05), redM); tail.position.set(s * 0.3, -1.0, 0); tail.rotation.z = s * 0.22; bow.add(tail);
  }
  bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), redM)); kit.root.add(bow);

  // 전구 줄 두 가닥(따뜻한 노란 불빛) · 노란 종이 잎 · 금·은 공 · 흰 기도 카드
  const bulbs = inst(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false }), 420);
  for (let i = 0; i < 420; i++) { const h = 1.5 + ((i % 210) / 210) * 9.6, a = (i < 210 ? 0 : 2.4) + (i % 210) * 0.55; place(bulbs, i, h, a, 0.08); }
  const leaves = inst(new THREE.CircleGeometry(0.34, 10), new THREE.MeshStandardMaterial({ color: 0xf2c63c, roughness: 0.7, emissive: 0x6b4d00, emissiveIntensity: 0.35, side: THREE.DoubleSide }), 110);
  for (let i = 0; i < 110; i++) place(leaves, i, 1.5 + ((i * 0.618) % 1) * 9, i * 2.4 + 0.7, 0.16, 0.8 + (i % 4) * 0.12, 0.3);
  const goldB = inst(new THREE.SphereGeometry(0.3, 12, 10), goldM, 110), silverB = inst(new THREE.SphereGeometry(0.3, 12, 10), silverM, 110);
  for (let i = 0; i < 110; i++) { place(goldB, i, 1.7 + ((i * 0.618) % 1) * 9.2, i * 2.4, 0.14); place(silverB, i, 1.7 + ((i * 0.618 + 0.31) % 1) * 9.2, i * 2.4 + 1.2, 0.14); }
  const cardsM = inst(new THREE.CircleGeometry(0.28, 14), new THREE.MeshStandardMaterial({ color: 0xfff7e8, roughness: 0.8, emissive: 0x403a30, emissiveIntensity: 0.3, side: THREE.DoubleSide }), 70);
  for (let i = 0; i < 70; i++) place(cardsM, i, 1.8 + ((i * 0.7548) % 1) * 8.6, i * 2.2 + 2.0, 0.28, 1, 0.1);
  for (const im of [bulbs, leaves, goldB, silverB, cardsM]) im.instanceMatrix.needsUpdate = true;
  // 트리 밑 선물 상자
  const giftCols = [0xb3262d, 0x2f6f4e, 0xe0b44a, 0x3b5b9c];
  giftCols.forEach((c, i) => { const a = i * 1.55 + 0.4, g = kit.add(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), { pos: [x + Math.cos(a) * 3.0, y0 + 0.3, z + Math.sin(a) * 3.0], rot: [0, a, 0] }); void g; });
  const light = new THREE.PointLight(0xffd9a0, 8, 16, 1.5); light.position.set(x, y0 + 4, z + 3.5); kit.root.add(light);

  // 순례자의 초 — 가지 사이에 켜진 작은 불빛(최대 150). 남은 시간이 줄수록 작고 어두워진다
  const MAX = 150;
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }), MAX);
  flames.count = 0; flames.frustumCulled = false; kit.root.add(flames);
  const slot = (i: number) => { const h = 1.3 + ((i * 0.381966) % 1) * 8, a = i * 2.399963 + 1.1, r = radiusAt(h) * 0.97 + 0.18; return new THREE.Vector3(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); };
  const col = new THREE.Color();

  // 기도 봉투 — 남들의 것은 작게(가지에 가득), 내 것은 크게 반짝이며 눌러 읽는다
  const envTex = envelopeTexture();
  const envMat = new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.8, emissive: 0x2a2418, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const ENV_MAX = 200;
  const envs = inst(new THREE.PlaneGeometry(0.42, 0.29), envMat, ENV_MAX); envs.count = 0;
  const myMesh: THREE.Mesh[] = [];
  const myIa: import('./types.ts').Interactable[] = [];
  const myMat = new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.6, emissive: 0xffd36b, emissiveIntensity: 0.9, side: THREE.DoubleSide });
  const myAt = (i: number) => { const a = Math.PI / 2 + (i - 2.5) * 0.5, h = 2.6 + (i % 3) * 1.1, r = radiusAt(h) + 0.55; return { p: new THREE.Vector3(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r), a }; };
  for (let i = 0; i < MY_ENV_SLOTS; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.66), myMat), { p, a } = myAt(i);
    m.position.copy(p); m.rotation.y = Math.PI / 2 - a; m.scale.setScalar(0); m.userData.dynamic = true; kit.root.add(m); myMesh.push(m);
    myIa.push(reg.add(m, { kind: 'info', id: `tree-env-${i}`, title: '내 기도 봉투', body: '', anchor: new THREE.Vector3(x + Math.cos(a) * (radiusAt(h0(i)) + 5.4), y0 + 1.6, z + Math.sin(a) * (radiusAt(h0(i)) + 5.4)) }));
  }
  function h0(i: number) { return 2.6 + (i % 3) * 1.1; }

  const fx: PrayerTreeFx = {
    setCandles(list) {
      const n = Math.min(MAX, list.length); flames.count = n;
      for (let i = 0; i < n; i++) {
        const life = lifeOf(list[i]), s = 0.35 + 0.9 * life;
        M4.makeScale(s, s, s).setPosition(slot(i)); flames.setMatrixAt(i, M4);
        flames.setColorAt(i, col.setRGB(1, 0.55 + 0.4 * life, 0.2 + 0.4 * life).multiplyScalar(list[i].mine ? 1.6 : 1));
      }
      flames.instanceMatrix.needsUpdate = true; if (flames.instanceColor) flames.instanceColor.needsUpdate = true;
    },
    setEnvelopes(list) {
      const mine = list.filter((e) => e.mine).slice(0, MY_ENV_SLOTS), others = list.filter((e) => !e.mine).slice(0, ENV_MAX);
      myMesh.forEach((m, i) => { m.scale.setScalar(i < mine.length ? 1.4 : 0); m.userData.envId = mine[i]?.id ?? null; myIa[i].badge = i < mine.length ? '✉️ 내 기도 봉투' : undefined; });
      envs.count = others.length;
      for (let i = 0; i < others.length; i++) { const h = 1.6 + ((i * 0.6180339) % 1) * 8.4, a = i * 2.399963 + 0.3; place(envs, i, h, a, 0.32, 1, (i % 5 - 2) * 0.06); }
      envs.instanceMatrix.needsUpdate = true;
    },
  };
  const anchor = new THREE.Vector3(x + 5.4, y0 + 1.6, z);   // 맨 아래 층 가장자리 밖 — 걸어서 닿는 자리
  reg.add(base!, { kind: 'info', id: 'prayer-tree', title: '기도 트리', badge: '🎄 기도 트리 · 초 올리기', body: '순례자들이 올린 봉헌초와 기도가 모이는 트리입니다.', anchor: anchor.clone() });
  return { fx, anchor };
}
