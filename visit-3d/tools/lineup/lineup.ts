// 개발용: 캐릭터 여럿을 한 줄로 세워 그린다(시안 캡처용, 운영 빌드에 들어가지 않는다).
// 주소: /visit/tools/lineup/?ids=yangban,chonggak~1&yaw=0.5&walk=0.9&t=1.2&back  (id~번호 = 다른 차림)
import * as THREE from 'three';
import { AVATARS, avatarOf, buildAvatar, animateAvatar, variantName, startGesture } from '../../src/avatars.ts';

const q = new URLSearchParams(location.search);
const ids = (q.get('ids') ?? AVATARS.map((a) => a.id).join(',')).split(',').filter(Boolean);
const yaw = Number(q.get('yaw') ?? 0.45), walk = Number(q.get('walk') ?? 0), tt = Number(q.get('t') ?? 0.8);
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setPixelRatio(1); r.shadowMap.enabled = true; r.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4efe4);
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a48, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-3, 6, -6); sun.castShadow = true;
sun.shadow.camera.left = -12; sun.shadow.camera.right = 12; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -2; scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshStandardMaterial({ color: 0xe6dcc8 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const gap = 1.1, n = ids.length, span = (n - 1) * gap;
const rigs = ids.map((id, i) => {
  const [cid, v] = id.split('~');
  const rig = buildAvatar(avatarOf(cid), undefined, Number(v ?? 0));
  rig.root.position.x = span / 2 - i * gap;   // 카메라가 -Z 쪽에서 보므로 +X 가 왼쪽
  rig.root.rotation.y = yaw + (q.has("back") ? Math.PI : 0);   // 앞(-Z)이 카메라 쪽을 보게
  scene.add(rig.root);
  return rig;
});
// 동작 점검: &pose=cross|pull|pray|rope  &sit=1
const pose = q.get('pose'), sit = q.has('sit');
for (const rig of rigs) {
  if (pose === 'cross' || pose === 'pull') startGesture(rig, pose);
  if (pose === 'pray') rig.pray = true;
  if (pose === 'rope') rig.holdRope = true;
  for (let k = 0; k < Math.round(tt * 60); k++) animateAvatar(rig, 1 / 60, walk, k / 60, sit);
}
const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 100);
const dist = Math.max(5, (span + 1.6) / (2 * Math.tan(THREE.MathUtils.degToRad(12)) * (W / H)));
cam.position.set(0, 1.3, -dist); cam.lookAt(0, 0.9, 0);
r.render(scene, cam);
const lab = document.getElementById('labels')!;
lab.style.display = 'block';
lab.innerHTML = rigs.map((rig, i) => {
  const v = new THREE.Vector3(rig.root.position.x, 0, 0).project(cam);
  return `<span style="position:absolute;left:${((v.x + 1) / 2) * W}px;transform:translateX(-50%);bottom:4px;white-space:nowrap;text-align:center;line-height:1.2">${avatarOf(ids[i].split('~')[0]).name}${ids[i].includes('~') ? `<br><small>${variantName(ids[i].split('~')[0], Number(ids[i].split('~')[1]))}</small>` : ''}</span>`;
}).join('');
(window as unknown as { __ready: boolean }).__ready = true;
