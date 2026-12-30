// 명동대성당 앞 큰 기도 트리 — 짙은 초록 전나무(7층) + 노란 전구 줄 두 가닥 + 노란 종이 잎 + 금·은 공 + 흰 기도 카드 + 꼭대기 금색 별과 큰 빨간 리본.
// 순례자가 올린 초는 가지에 작은 불빛으로 켜지고(남은 시간이 줄수록 작아져 꺼진다), 기도 봉투는 가지에 걸린다.
// 내 봉투는 크게 반짝여 보이고 눌러 읽을 수 있다(최대 6개 자리). 사진 참고(사장님 전달 묘사): 노란 전구 줄·노란 종이 잎·금은 공·금색 별·흰 기도 카드·빨간 큰 리본. 실제 명동성당 장식이 아니라 상징 트리다.
import * as THREE from 'three';
import type { Kit } from '../kit.ts';
import type { Registry } from './props.ts';
import type { TreeCandle, TreeEnvelope } from '../tree.ts';
import { lifeOf } from '../tree.ts';
import { XMAS_MAX } from '../xmasCards.ts';

export interface PrayerTreeFx {
  setCandles(list: TreeCandle[]): void; setEnvelopes(list: TreeEnvelope[]): void;
  /** 성탄 카드 기도 봉투 n개를 건다. 처음 걸 때 눌러 읽는 대상(Interactable)을 새로 등록해 돌려준다(머리 위 표지를 만들라고) */
  setXmasCards(n: number): import('./types.ts').Interactable | null;
}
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

/** 성탄 카드 봉투 — 빨간 봉투에 금색 테두리·금색 별. 순례자 기도 봉투(크림색)와 한눈에 구별된다 */
function xmasEnvelopeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 88;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b3121f'; g.fillRect(0, 0, 128, 88);
  g.strokeStyle = '#f2c94c'; g.lineWidth = 4; g.strokeRect(3, 3, 122, 82);
  g.lineWidth = 2; g.beginPath(); g.moveTo(4, 4); g.lineTo(64, 48); g.lineTo(124, 4); g.stroke();
  g.fillStyle = '#f2c94c'; g.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, an = k * Math.PI / 5 - Math.PI / 2; g.lineTo(64 + Math.cos(an) * r, 60 + Math.sin(an) * r); }
  g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** x, z: 트리 자리, y0: 그 자리 땅 높이 */
export function buildPrayerTree(kit: Kit, reg: Registry, x: number, y0: number, z: number): { fx: PrayerTreeFx; anchor: THREE.Vector3 } {
  // ── 2026-12-21 사장님: «레고 같은 트리 → 실사 느낌». 참고 사진(묘사): 가지가 바깥으로 뻗은 짙은 전나무 · 빨강/금/초록/구릿빛 반짝이는 공 · 촘촘한 작은 색 전구 ·
  //   손글씨·손그림 카드를 비닐에 담아 끈으로 매단 것 · 빨간 체크 트리 치마 · 눈사람·선물 상자. 사진 자체는 쓰지 않고 새로 그렸다. 인스턴싱으로 가볍게(그리기 호출 수 개).
  const rnd = (() => { let sd = 20261221; return () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; })();
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 });
  const redM = new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.55, emissive: 0x3a0508, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const coreM = new THREE.MeshStandardMaterial({ color: 0x0f2d17, roughness: 1 });
  kit.add(new THREE.CylinderGeometry(0.5, 0.8, 2.4, 12), bark, { pos: [x, y0 + 1.2, z], collide: true });
  // 윤곽: 맨 아래(높이 1.3 m) 반지름 4.3 m 에서 꼭대기(12.2 m)까지 곧게 좁아지는 한 개의 원뿔 — 층 턱 없이 단정하게.
  //   안쪽 어두운 몸통은 0.72 배로 줄여 가지 사이 빈틈이 하늘로 비치지 않게 한다
  const H0 = 1.3, H1 = 12.2, R0 = 4.3;
  const base = kit.add(new THREE.ConeGeometry(R0 * 0.72, H1 - H0, 28), coreM, { pos: [x, y0 + (H0 + H1) / 2, z], dynamic: true });
  // 맨 아래는 눈에 안 보이는 충돌 몸체 — 그 아래로 걸어 들어가 뚫고 지나가지 않게(가지 끝보다 조금 안쪽)
  kit.add(new THREE.ConeGeometry(4.0, 4.0, 14), coreM, { pos: [x, y0 + 3.3, z], colliderOnly: true });
  const radiusAt = (h: number) => (h <= H0 ? R0 + 0.15 : h >= H1 ? 0.15 : R0 * (1 - (h - H0) / (H1 - H0)) + 0.15);
  const POS = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), M4 = new THREE.Matrix4(), E = new THREE.Euler();
  const place = (im: THREE.InstancedMesh, i: number, h: number, a: number, off: number, s = 1, tilt = 0) => {
    const r = radiusAt(h) + off;
    POS.set(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r);
    Q.setFromEuler(E.set(tilt, Math.PI / 2 - a, 0, 'YXZ')); SC.setScalar(s);
    im.setMatrixAt(i, M4.compose(POS, Q, SC));
  };
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; kit.root.add(im); return im; };
  const tint = (im: THREE.InstancedMesh, i: number, c: THREE.Color) => im.setColorAt(i, c);
  const C = new THREE.Color();

  // 가지: 바깥·아래로 늘어진 길쭉한 뾰족 다발 960개(층마다 둥글게 돌려가며) — 바늘잎 결 텍스처 + 개체마다 초록 농담, 위쪽 가지 끝은 눈 묻은 듯 옅게
  const needle = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d')!;
    g.fillStyle = '#1d4a2c'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) { g.strokeStyle = `hsl(${120 + rnd() * 25},${35 + rnd() * 25}%,${12 + rnd() * 20}%)`; g.lineWidth = 1 + rnd(); const px = rnd() * 128, py = rnd() * 128, an = -0.6 + rnd() * 1.2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(an) * 14, py + Math.sin(an) * 14 + 6); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const branchGeo = new THREE.CylinderGeometry(0.1, 0.36, 1, 8, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0);   // +X 로 뻗는 가지 — 끝이 뭉툭해 가시처럼 삐죽하지 않다(2026-12-23 폰: «가지 끝이 가시»)
  const branchM = new THREE.MeshStandardMaterial({ map: needle, roughness: 1, flatShading: true, side: THREE.DoubleSide });
  const NB = 960, branches = inst(branchGeo, branchM, NB);
  for (let i = 0; i < NB; i++) {
    // 가지는 윤곽선 안쪽에서 끝나고(끝이 R 의 0.88~1.0), 아래로 살짝만 처진다(0.12~0.34 rad) — 바닥에 납작하게 삐죽 뻗지 않음
    const h = 1.8 + rnd() * 9.7, R = radiusAt(h), tilt = 0.12 + rnd() * 0.22, reach = R * (0.88 + rnd() * 0.12), a = rnd() * Math.PI * 2, len = (reach - R * 0.12) / Math.cos(tilt);
    POS.set(x + Math.cos(a) * R * 0.12, y0 + h + (rnd() - 0.5) * 0.4, z + Math.sin(a) * R * 0.12);
    Q.setFromEuler(E.set(0, -a, -tilt, 'YZX')); SC.set(len, 0.8 + rnd() * 0.5, 0.8 + rnd() * 0.5);
    branches.setMatrixAt(i, M4.compose(POS, Q, SC));
    const lt = 0.55 + rnd() * 0.6; C.setRGB(0.5 * lt, 0.95 * lt, 0.55 * lt); if (h > 9 && rnd() < 0.4) C.lerp(new THREE.Color(0xe8f0f0), 0.55); tint(branches, i, C);
  }
  branches.instanceMatrix.needsUpdate = true; if (branches.instanceColor) branches.instanceColor.needsUpdate = true;

  // 꼭대기: 금색 별(빛무리 포함) + 큰 빨간 리본(별 바로 아래)
  const topY = y0 + TREE_H;
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0).scale(1, 1, 0.45), new THREE.MeshBasicMaterial({ color: 0xffd86b, toneMapped: false }));
  star.position.set(x, topY + 0.55, z); kit.root.add(star);
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();   // 둥근 빛무리 — 그림이 없으면 하얀 사각형으로 보였다
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffe9a8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.scale.set(3.2, 3.2, 1); halo.position.copy(star.position); kit.root.add(halo);
  const bow = new THREE.Group(); bow.position.set(x, topY - 0.55, z + 0.5);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 8, 20, Math.PI * 1.6), redM); loop.position.x = s * 0.55; loop.rotation.set(0, 0, s > 0 ? -0.35 : Math.PI + 0.35); loop.scale.set(1.1, 0.75, 1); bow.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.7, 0.05), redM); tail.position.set(s * 0.3, -1.0, 0); tail.rotation.z = s * 0.22; bow.add(tail);
  }
  bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), redM)); kit.root.add(bow);

  // 눈 묻은 화환(꼭대기 아래) — 흰 고리
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.17, 8, 20), new THREE.MeshStandardMaterial({ color: 0xeef3f3, roughness: 1 }));
  wreath.position.set(x, topY - 0.9, z); wreath.rotation.x = Math.PI / 2; kit.root.add(wreath);

  // 공: 빨강·금·초록·구릿빛·은, 크기 섞임 300개(가지 끝 쪽에 매달림). 전구: 작은 점빛 600개(빨강·파랑·보라·초록·노랑)
  const ballCols = [0xc1121f, 0xe0b44a, 0x1f7a3a, 0xb56a3a, 0xdfe6ee];
  const balls = inst(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.25, emissive: 0x1a1208, emissiveIntensity: 0.5 }), 300);
  for (let i = 0; i < 300; i++) { const h = 1.7 + rnd() * 9, R = radiusAt(h), r = R * (0.45 + rnd() * 0.5), a = rnd() * 6.283, s = 0.5 + rnd() * 0.75;
    POS.set(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); Q.identity(); SC.setScalar(s); balls.setMatrixAt(i, M4.compose(POS, Q, SC)); tint(balls, i, C.setHex(ballCols[i % 5])); }
  const lightCols = [0xff3b30, 0x3b82ff, 0xa855f7, 0x2ecc71, 0xffd24a];
  const bulbs = inst(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 600);
  for (let i = 0; i < 600; i++) { const h = 1.5 + rnd() * 9.5, R = radiusAt(h), r = R * (0.3 + rnd() * 0.68), a = rnd() * 6.283;
    POS.set(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); Q.identity(); SC.setScalar(1); bulbs.setMatrixAt(i, M4.compose(POS, Q, SC)); tint(bulbs, i, C.setHex(lightCols[i % 5])); }
  // 손글씨·손그림 카드(비닐에 담김): 140장, 가지 끝에 끈으로 살짝 기울어 매달림. 카드 그림은 캔버스로 새로 그린다(색연필 낙서·하트·별)
  const cardTex = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 128; const g = c.getContext('2d')!;
    g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 96, 128);
    g.strokeStyle = '#6b5b45'; g.lineWidth = 1.2; for (let l = 0; l < 6; l++) { g.beginPath(); g.moveTo(10, 62 + l * 10); for (let k = 0; k < 7; k++) g.lineTo(10 + k * 12, 62 + l * 10 + (k % 2 ? 2.5 : -2.5)); g.stroke(); }
    g.fillStyle = '#e05a6a'; g.beginPath(); g.moveTo(48, 44); g.bezierCurveTo(20, 20, 30, 8, 48, 24); g.bezierCurveTo(66, 8, 76, 20, 48, 44); g.fill();
    g.fillStyle = '#f2c63c'; g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 4 : 9; g.lineTo(78 + Math.cos(k * 0.628 - 1.57) * rr, 18 + Math.sin(k * 0.628 - 1.57) * rr); } g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const NC = 140, cards = inst(new THREE.PlaneGeometry(0.36, 0.48), new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x2a251c, emissiveIntensity: 0.35 }), NC);
  const sleeves = inst(new THREE.PlaneGeometry(0.42, 0.55), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), NC);
  const pastel = [0xffffff, 0xffe3e8, 0xe3f1ff, 0xfff3c9, 0xe5ffe3];
  for (let i = 0; i < NC; i++) { const h = 1.8 + rnd() * 8.6, R = radiusAt(h), r = R * (0.62 + rnd() * 0.36) + 0.12, a = rnd() * 6.283;
    POS.set(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r); Q.setFromEuler(E.set((rnd() - 0.5) * 0.3, Math.PI / 2 - a, (rnd() - 0.5) * 0.5, 'YXZ')); SC.setScalar(0.9 + rnd() * 0.35);
    cards.setMatrixAt(i, M4.compose(POS, Q, SC)); sleeves.setMatrixAt(i, M4.compose(POS, Q, SC)); tint(cards, i, C.setHex(pastel[i % 5])); }
  for (const im of [balls, bulbs, cards, sleeves]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  // 빨간 체크 트리 치마 + 눈사람
  const skirtTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#a8141c'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t; })();
  kit.add(new THREE.CircleGeometry(4.4, 32), new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.9 }), { pos: [x, y0 + 0.04, z], rot: [-Math.PI / 2, 0, 0], shadow: false, noCollide: true });   // 땅에 납작한 천 — 걸림 없음(트리 몸체 충돌이 따로 막는다)
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf4f7f7, roughness: 0.9 });
  const sx = x + 3.9, sz = z + 3.6;   // 트리 가지 밖(반지름 약 5.3 m)
  kit.add(new THREE.SphereGeometry(0.5, 12, 10), snowM, { pos: [sx, y0 + 0.5, sz] }); kit.add(new THREE.SphereGeometry(0.36, 12, 10), snowM, { pos: [sx, y0 + 1.2, sz] }); kit.add(new THREE.SphereGeometry(0.26, 12, 10), snowM, { pos: [sx, y0 + 1.72, sz] });
  kit.add(new THREE.ConeGeometry(0.05, 0.3, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8741a }), { pos: [sx, y0 + 1.72, sz + 0.3] });
  kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }), { pos: [sx, y0 + 2.05, sz] });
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
  const myAt = (i: number) => { const a = Math.PI / 2 + (i - 2.5) * 0.5, h = 2.6 + (i % 3) * 1.1, r = radiusAt(h) + 0.1; return { p: new THREE.Vector3(x + Math.cos(a) * r, y0 + h, z + Math.sin(a) * r), a }; };
  for (let i = 0; i < MY_ENV_SLOTS; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.66), myMat), { p, a } = myAt(i);
    m.position.copy(p); m.rotation.y = Math.PI / 2 - a; m.scale.setScalar(0); m.userData.dynamic = true; kit.root.add(m); myMesh.push(m);
    myIa.push(reg.add(m, { kind: 'info', id: `tree-env-${i}`, title: '내 기도 봉투', body: '', anchor: new THREE.Vector3(x + Math.cos(a) * (radiusAt(h0(i)) + 5.4), y0 + 1.6, z + Math.sin(a) * (radiusAt(h0(i)) + 5.4)) }));
  }
  function h0(i: number) { return 2.6 + (i % 3) * 1.1; }

  // 성탄 카드 기도 봉투(2026-12-27 사장님) — 순례자 봉투보다 조금 크게(멀리서 눌러도 맞게) 트리 둘레에 고루 건다.
  //   인스턴스 번호 = 기도 순서라 누른 봉투의 기도가 그대로 열린다. 1월 22일 뒤에는 목록이 비어 아무것도 걸리지 않는다
  const xmas = inst(new THREE.PlaneGeometry(0.62, 0.43), new THREE.MeshStandardMaterial({ map: xmasEnvelopeTexture(), roughness: 0.6, emissive: 0x5a0a10, emissiveIntensity: 0.6, side: THREE.DoubleSide }), XMAS_MAX);
  xmas.count = 0;
  let xmasIa: import('./types.ts').Interactable | null = null;
  const fx: PrayerTreeFx = {
    setXmasCards(n) {
      const k = Math.min(XMAS_MAX, Math.max(0, n)); xmas.count = k;
      for (let i = 0; i < k; i++) { const h = 1.7 + ((i * 0.7548776) % 1) * 6.3, a = i * 2.399963 + 1.9; place(xmas, i, h, a, 0.42, 1, (i % 3 - 1) * 0.08); }
      xmas.instanceMatrix.needsUpdate = true;
      xmas.computeBoundingSphere(); xmas.computeBoundingBox();   // 처음(0개일 때) 잡힌 빈 경계를 다시 잡는다 — 안 하면 광선이 봉투를 못 맞혀 눌러도 안 열린다(12/27 캡처에서 발견)
      if (!k || xmasIa) { if (xmasIa) xmasIa.badge = k ? `💌 성탄 카드 기도 ${k}통` : undefined; return null; }
      xmasIa = reg.add(xmas, { kind: 'info', id: 'xmas-card', title: '성탄 카드 기도', badge: `💌 성탄 카드 기도 ${k}통`, anchor: new THREE.Vector3(x + 5.4, y0 + 1.6, z + 2.2) });
      return xmasIa;
    },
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
      myMesh.forEach((m, i) => { m.scale.setScalar(i < mine.length ? 1.05 : 0); m.userData.envId = mine[i]?.id ?? null; myIa[i].badge = i < mine.length ? '✉️ 내 기도 봉투' : undefined; });
      envs.count = others.length;
      for (let i = 0; i < others.length; i++) { const h = 1.6 + ((i * 0.6180339) % 1) * 8.4, a = i * 2.399963 + 0.3; place(envs, i, h, a, 0.32, 1, (i % 5 - 2) * 0.06); }
      envs.instanceMatrix.needsUpdate = true;
    },
  };
  const anchor = new THREE.Vector3(x + 5.4, y0 + 1.6, z);   // 맨 아래 층 가장자리 밖 — 걸어서 닿는 자리
  reg.add(base!, { kind: 'info', id: 'prayer-tree', title: '기도 트리', badge: '🎄 기도 트리 · 초 올리기', body: '순례자들이 올린 봉헌초와 기도가 모이는 트리입니다.', anchor: anchor.clone() });
  return { fx, anchor };
}
