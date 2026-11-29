// 밤하늘 별(사장님 2026-11-29: 「3D 밤하늘에 별 띄우기 — 둥근 모양, 빛깔은 다양하게」).
// 참고: 「밤하늘에서 가장 밝은 별 25개」 사진의 모양(둥근 빛심 + 부드러운 빛무리)과 색 비율(파랑·흰 · 노랑 · 주황 · 붉은)만 — 사진은 쓰지 않고 새로 그린다.
// 점 한 묶음(그리기 1번)이고, 밤이 되면(시간 슬라이더 저녁~밤) 서서히 나타난다. 낮에는 그리지 않는다(visible=false).
import * as THREE from 'three';

const VERT = /* glsl */ `
  attribute vec3 aColor; attribute vec2 aStar; // x 크기(화면 점), y 반짝임 위상
  uniform float uTime, uNight, uPx;
  varying vec3 vColor; varying float vTw;
  void main() {
    vColor = aColor;
    vTw = 0.82 + 0.18 * sin(uTime * (0.9 + aStar.y * 0.7) + aStar.y * 40.0);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aStar.x * uPx * (0.55 + 0.45 * uNight);
  }
`;
const FRAG = /* glsl */ `
  varying vec3 vColor; varying float vTw;
  uniform float uNight;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float core = exp(-r * r * 14.0);          // 둥글고 환한 빛심
    float halo = exp(-r * 3.2) * (1.0 - smoothstep(0.7, 1.0, r)); // 부드러운 빛무리
    vec3 col = vColor * (halo * 0.9 + core * 1.1) + vec3(1.0) * core * 0.4;
    float a = clamp(core + halo * 0.7, 0.0, 1.0) * vTw * uNight;
    gl_FragColor = vec4(col, a);
  }
`;

/** 밝은 별 25개(파랑 7 · 흰 8 · 노랑 3 · 주황 5 · 붉은 2) + 흐린 별 수백 개 */
const BRIGHT: [number, number, number][] = [ // [r, g, b]
  ...Array.from({ length: 7 }, () => [0.62, 0.78, 1.0] as [number, number, number]),   // 파랑
  ...Array.from({ length: 8 }, () => [0.96, 0.97, 1.0] as [number, number, number]),   // 흰
  ...Array.from({ length: 3 }, () => [1.0, 0.95, 0.66] as [number, number, number]),   // 노랑
  ...Array.from({ length: 5 }, () => [1.0, 0.68, 0.38] as [number, number, number]),   // 주황
  ...Array.from({ length: 2 }, () => [1.0, 0.45, 0.36] as [number, number, number]),   // 붉은
];

export interface NightStars {
  object: THREE.Points;
  /** 0(낮) ~ 1(깊은 밤) */
  setNight(n: number): void;
  update(t: number, camPos: THREE.Vector3): void;
}

export function createNightStars(opts: { low: boolean; pixelRatio: number; viewH: () => number }): NightStars {
  const faint = opts.low ? 140 : 320;
  const n = BRIGHT.length + faint;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), st = new Float32Array(n * 2);
  const rnd = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  const R = 2200;
  for (let i = 0; i < n; i++) {
    const bright = i < BRIGHT.length;
    // 윗반구에 고르게(지평선 가까운 곳은 건물에 가려지므로 8°부터)
    // 밝은 별은 하늘 전체(높이 14°~80°)에 고르게, 흐린 별은 위쪽에 조금 더 촘촘히
    const u = bright ? (i + 0.5 + (rnd(i, 1) - 0.5) * 0.7) / BRIGHT.length : (i - BRIGHT.length + 0.5 + (rnd(i, 1) - 0.5) * 0.8) / faint;
    const elev = THREE.MathUtils.degToRad(bright ? 14 + 66 * Math.pow(u, 0.8) : 8 + 82 * Math.pow(u, 0.62));
    const az = rnd(i, 2) * Math.PI * 2 + i * 2.399963;
    pos.set([R * Math.cos(elev) * Math.cos(az), R * Math.sin(elev), R * Math.cos(elev) * Math.sin(az)], i * 3);
    if (bright) {
      const c = BRIGHT[i]; col.set(c, i * 3);
      st.set([46 + rnd(i, 3) * 26, rnd(i, 4)], i * 2);                 // 밝은 별: 화면 점 46~72(1080p 기준)
    } else {
      const k = rnd(i, 5), c: [number, number, number] = k < 0.55 ? [0.9, 0.93, 1.0] : k < 0.8 ? [1.0, 0.96, 0.8] : k < 0.92 ? [0.7, 0.82, 1.0] : [1.0, 0.78, 0.55];
      col.set(c, i * 3);
      st.set([6 + rnd(i, 3) * 9, rnd(i, 4)], i * 2);                    // 흐린 별: 6~15
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aStar', new THREE.BufferAttribute(st, 2));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uPx: { value: 1 } },
  });
  const object = new THREE.Points(geo, mat);
  object.frustumCulled = false; object.renderOrder = 2; object.name = 'night-stars'; object.visible = false;
  return {
    object,
    setNight(v) { mat.uniforms.uNight.value = v; object.visible = v > 0.01; },
    update(t, camPos) {
      if (!object.visible) return;
      mat.uniforms.uTime.value = t; object.position.copy(camPos);
      mat.uniforms.uPx.value = (opts.viewH() * opts.pixelRatio) / 1080;  // 화면이 커질수록 점도 같은 비율로
    },
  };
}
