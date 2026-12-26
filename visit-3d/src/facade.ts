// 명동대성당 정면(종탑 앞면)에 비추는 «성탄 빛 연출» — 2026-12-24 사장님 요청(CPBC 미디어 파사드를 참고).
// 참고한 것은 흐름뿐이다: 어둠 → 시계 자리의 하얀 빛 → 금빛 불꽃 알갱이 → 아래에서 번지는 주황빛 → 금빛 윤곽선 → 스테인드글라스 무늬 → 붉은·푸른 물결.
// CPBC 영상·글자·로고는 쓰지 않고, 모양·색·움직임을 전부 여기서 코드로 새로 그린다(저작권).
// 가볍게: 얇은 판 하나 + 작은 캔버스 하나를 초당 12번만 다시 그린다. 켜고 끌 수 있고, 멀리 있거나 안 보이면 그리지 않는다.
import * as THREE from 'three';

/** 판 크기(미터) — 종탑 앞면 폭 12.06 m, 바닥 가까이부터 종탑 윗부분까지 */
const PW = 12.06, PH = 30.5, PY0 = 2.0;
/** 판의 자리 — 종탑 앞면(z=7) 앞 1 m. 현관 지붕(0.6~0.9 m 튀어나옴)보다 앞이라 «벽에 비춘 빛»처럼 보인다 */
const PZ = 8.0;
/** 앞면에 있는 것들(미터, x 는 가운데 0) — 외관 코드(sitemap/cathedral.ts)의 값과 같은 근사치 */
const CLOCK = { x: 0, y: 19.0, r: 1.45 };
const BIG = { w: 4.3, h: 6.9, y: 10.2 };
const SMALL = { dx: 1.05, w: 1.3, h: 4.8, y: 10.4 };
const ROSE = { y: 16.1, r: 0.5 };
const DOOR = { w: 3.4, h: 6.0 };
const BELFRY = { dx: 1.25, w: 1.4, h: 5.0, y: 23.2 };

const SCENES = { clock: 0, embers: 6, warm: 14, outline: 22, glass: 30, swirl: 40, nativity: 46, finale: 54, end: 62 };
const CYCLE = 72; // 62초 상영 + 10초 쉼
/** 가운데 큰 창에 띄울 글(없으면 null). 행사 안내·표장은 사장님 결정 전이라 비워 둔다 — 자리만 만들어 두었다 */
const CENTER_TEXT: string | null = null;

const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const seg = (p: number, a: number, b: number) => ease((p - a) / (b - a));

function seeded(n: number) { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export interface Facade {
  mesh: THREE.Mesh;
  enabled: boolean;
  setEnabled(on: boolean): void;
  /** night: 0(낮)~1(밤) */
  update(t: number, night: number, camPos: THREE.Vector3, parentVisible: boolean): void;
  dispose(): void;
}

export function createFacade(low: boolean): Facade {
  const W = low ? 128 : 192, H = Math.round(W * PH / PW);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), mat);
  mesh.position.set(0, PY0 + PH / 2, PZ);
  mesh.renderOrder = 5;
  mesh.userData.dynamic = true; mesh.userData.noCollide = true; // 합치지 않고 충돌에도 넣지 않는다(빛일 뿐)
  mesh.raycast = () => {};
  mesh.visible = false;

  const X = (x: number) => (x / PW + 0.5) * W;
  const Y = (y: number) => (1 - (y - PY0) / PH) * H;
  const S = (m: number) => (m / PW) * W; // 미터 → 픽셀

  const rnd = seeded(7);
  const embers = Array.from({ length: low ? 50 : 90 }, () => ({ b: rnd() * 10, dx: (rnd() - 0.5) * 3, vx: (rnd() - 0.5) * 1.6, vy: 1.2 + rnd() * 2.4, r: 0.05 + rnd() * 0.09 }));

  /** 첨두창(뾰족 아치) 길 — 바닥 y0, 폭 w, 높이 h */
  function arch(cx: number, y0: number, w: number, h: number) {
    const sp = h - w * 0.62; // 아치가 시작하는 높이
    g.beginPath();
    g.moveTo(X(cx - w / 2), Y(y0));
    g.lineTo(X(cx - w / 2), Y(y0 + sp));
    g.quadraticCurveTo(X(cx - w / 2), Y(y0 + sp + w * 0.5), X(cx), Y(y0 + h));
    g.quadraticCurveTo(X(cx + w / 2), Y(y0 + sp + w * 0.5), X(cx + w / 2), Y(y0 + sp));
    g.lineTo(X(cx + w / 2), Y(y0));
  }

  function glow(x: number, y: number, r: number, c0: string, c1: string) {
    const gr = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), S(r));
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  function outlines(prog: number, alpha: number) {
    g.save();
    g.globalAlpha = alpha; g.strokeStyle = '#ffd36a'; g.lineWidth = Math.max(1.2, S(0.12)); g.lineJoin = 'round'; g.lineCap = 'round';
    g.shadowColor = '#ffb840'; g.shadowBlur = S(0.35);
    const paths: (() => void)[] = [
      () => { g.beginPath(); g.rect(X(-PW / 2 + 0.25), Y(PY0 + PH - 0.2), S(PW - 0.5), S(PH - 0.2)); },
      () => arch(0, 0, DOOR.w, DOOR.h),
      () => arch(0, BIG.y, BIG.w, BIG.h),
      () => arch(-SMALL.dx, SMALL.y, SMALL.w, SMALL.h),
      () => arch(SMALL.dx, SMALL.y, SMALL.w, SMALL.h),
      () => arch(-BELFRY.dx, BELFRY.y, BELFRY.w, BELFRY.h),
      () => arch(BELFRY.dx, BELFRY.y, BELFRY.w, BELFRY.h),
      () => { g.beginPath(); g.arc(X(ROSE.y * 0), Y(ROSE.y), S(ROSE.r), 0, Math.PI * 2); },
      () => { g.beginPath(); g.arc(X(CLOCK.x), Y(CLOCK.y), S(CLOCK.r), 0, Math.PI * 2); },
    ];
    for (const p of paths) {
      p();
      const len = 4000 * prog; // 선이 그려지듯 — 점선 길이를 키운다
      g.setLineDash([len, 99999]);
      g.stroke();
    }
    g.restore();
  }

  function glass(alpha: number, t: number) {
    g.save();
    g.globalAlpha = alpha;
    const cell = S(0.85);
    for (let j = 0; j * cell < H; j++) for (let i = 0; i * cell < W; i++) {
      const hue = ((i * 47 + j * 83) % 4) * 90 + 220; // 파랑·보라·빨강·초록·금 사이
      const pick = [225, 355, 140, 45][(i * 5 + j * 3 + ((i + j) & 1)) & 3];
      const lum = 42 + 14 * Math.sin(t * 1.3 + i * 0.7 + j * 0.45);
      g.fillStyle = `hsl(${pick + (hue % 7)} 85% ${lum}%)`;
      g.beginPath();
      const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell, r = cell * 0.46;
      g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.fill();
    }
    // 가운데 큰 창 — 금빛 테 안에 여덟 갈래 별(특정 그림·상징을 베끼지 않은 추상 무늬)
    const bx = X(0), by = Y(BIG.y + BIG.h * 0.55);
    glow(0, BIG.y + BIG.h * 0.55, 3.2, 'rgba(255,230,160,0.55)', 'rgba(255,200,90,0)');
    g.strokeStyle = '#ffe08a'; g.lineWidth = Math.max(1, S(0.1));
    g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + t * 0.15, r = S(k % 2 ? 0.7 : 1.5); g.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); }
    g.closePath(); g.stroke();
    g.restore();
  }

  function swirl(alpha: number, t: number) {
    g.save();
    g.globalAlpha = alpha; g.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      g.strokeStyle = k % 2 ? 'rgba(235,40,50,0.8)' : 'rgba(40,90,255,0.8)';
      g.lineWidth = S(0.55 + (k % 3) * 0.25);
      g.beginPath();
      const y0 = (k / 26) * (PY0 + PH) + 0.0;
      for (let s = 0; s <= 24; s++) {
        const u = s / 24;
        const x = (u - 0.5) * PW * 1.1;
        const y = y0 + 1.6 * Math.sin(u * 7 + t * 1.6 + k) + 1.2 * Math.cos(u * 3 - t * 0.9 + k * 0.5);
        if (s === 0) g.moveTo(X(x), Y(y)); else g.lineTo(X(x), Y(y));
      }
      g.stroke();
    }
    g.restore();
  }

  function angel(cx: number, cy: number, k: number, flip: number) {
    // 날개 두 장(타원) + 옷자락(삼각) + 머리(원) — 금빛 실루엣
    g.save(); g.translate(X(cx), Y(cy)); g.scale(flip * k, k);
    g.fillStyle = 'rgba(255,214,120,0.85)';
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * S(0.75), -S(0.2), S(0.7), S(0.28), sx * -0.7, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(0, -S(0.4)); g.lineTo(-S(0.45), S(1.2)); g.lineTo(S(0.45), S(1.2)); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, -S(0.65), S(0.26), 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function kneeler(cx: number, cy: number, dir: number) {
    // 몸을 숙여 경배하는 사람 — 머리 + 굽은 등 + 팔 한 줄
    g.save(); g.translate(X(cx), Y(cy)); g.scale(dir, 1);
    g.fillStyle = 'rgba(255,225,160,0.8)'; g.strokeStyle = 'rgba(255,225,160,0.8)'; g.lineWidth = S(0.18); g.lineCap = 'round';
    g.beginPath(); g.arc(S(0.5), -S(0.95), S(0.22), 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-S(0.5), 0); g.quadraticCurveTo(-S(0.4), -S(0.9), S(0.4), -S(0.7)); g.lineTo(S(0.15), 0); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(S(0.35), -S(0.6)); g.lineTo(S(0.95), -S(0.3)); g.stroke();
    g.restore();
  }
  function star(cx: number, cy: number, r: number, spin: number) {
    g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + spin, rr = k % 2 ? r * 0.28 : r * (k % 4 === 0 ? 1 : 0.62); g.lineTo(X(cx) + Math.cos(a) * S(rr), Y(cy) + Math.sin(a) * S(rr)); }
    g.closePath(); g.fill();
  }
  function nativity(a: number, u: number) {
    g.save(); g.globalAlpha = a;
    // 별에서 내려오는 빛줄기
    const bx = 0, by = 23.5, grad = g.createLinearGradient(0, Y(by), 0, Y(3));
    grad.addColorStop(0, 'rgba(255,230,150,0.55)'); grad.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = grad; g.beginPath(); g.moveTo(X(bx - 0.3), Y(by)); g.lineTo(X(bx + 0.3), Y(by)); g.lineTo(X(bx + 3.2), Y(3)); g.lineTo(X(bx - 3.2), Y(3)); g.closePath(); g.fill();
    g.shadowColor = '#ffd36a'; g.shadowBlur = S(0.6); g.fillStyle = '#fff1b8';
    star(bx, by, 1.5 + 0.12 * Math.sin(u * 3), u * 0.15);
    g.shadowBlur = 0;
    const rise = ease(u / 3);
    for (const [x, y, k, f] of [[-3.4, 19.6, 1, 1], [3.4, 19.6, 1, -1], [-2.7, 27.6, 0.9, 1], [2.7, 27.6, 0.9, -1]] as const) angel(x, y + (1 - rise) * -1.0 + 0.15 * Math.sin(u * 1.8 + x), k, f);
    kneeler(-4.4, 2.3, 1); kneeler(4.4, 2.3, -1);
    g.restore();
  }
  function finale(a: number, u: number, fadeOut: number) {
    g.save(); g.globalAlpha = a * fadeOut; g.fillStyle = '#ffd36a'; g.shadowColor = '#ffb840'; g.shadowBlur = S(0.2);
    // 윤곽선을 따라 반짝이는 금빛 점(큰 창·작은 창 둘레)
    const pts: [number, number][] = [];
    for (const [cx, y0, w, h] of [[0, BIG.y, BIG.w, BIG.h], [-SMALL.dx, SMALL.y, SMALL.w, SMALL.h], [SMALL.dx, SMALL.y, SMALL.w, SMALL.h], [0, 0, DOOR.w, DOOR.h]] as const) {
      for (let k = 0; k <= 14; k++) { const v = k / 14; pts.push([cx - w / 2, y0 + v * h * 0.7], [cx + w / 2, y0 + v * h * 0.7]); }
    }
    pts.forEach(([x, y], i) => { const tw = 0.4 + 0.6 * Math.max(0, Math.sin(u * 3 + i * 1.7)); g.globalAlpha = a * fadeOut * tw; g.beginPath(); g.arc(X(x), Y(y), Math.max(0.8, S(0.07)), 0, Math.PI * 2); g.fill(); });
    // 가운데 큰 창만 붉은·금빛으로 은은하게
    g.globalAlpha = a * fadeOut * 0.55; g.shadowBlur = 0;
    const cy = BIG.y + BIG.h * 0.45, gr = g.createRadialGradient(X(0), Y(cy), 0, X(0), Y(cy), S(2.8));
    gr.addColorStop(0, 'rgba(255,170,70,0.85)'); gr.addColorStop(0.6, 'rgba(210,50,40,0.5)'); gr.addColorStop(1, 'rgba(120,20,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (CENTER_TEXT) { g.globalAlpha = a * fadeOut; g.fillStyle = '#fff'; g.font = `${S(0.55)}px sans-serif`; g.textAlign = 'center'; g.fillText(CENTER_TEXT, X(0), Y(cy)); }
    g.restore();
  }

  function draw(tt: number) {
    const p = tt % CYCLE;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (p >= SCENES.end) return false;
    const fadeEnd = 1 - seg(p, SCENES.end - 3, SCENES.end);
    const fadeA = fadeEnd * (1 - seg(p, SCENES.finale, SCENES.finale + 1.5)); // 마무리에서는 벽이 다시 어두워진다

    // 1) 시계 자리의 하얀 빛
    const c = seg(p, 0, 3) * fadeA;
    glow(CLOCK.x, CLOCK.y, 5.5 + 1.5 * Math.sin(p * 2), `rgba(255,252,240,${0.85 * c})`, 'rgba(255,250,230,0)');
    g.strokeStyle = `rgba(255,255,255,${c})`; g.lineWidth = S(0.2);
    g.beginPath(); g.arc(X(CLOCK.x), Y(CLOCK.y), S(CLOCK.r), 0, Math.PI * 2); g.stroke();

    // 2) 불꽃 알갱이 — 시계에서 흩날리며 아래로
    if (p > SCENES.embers - 1 && p < SCENES.glass + 4) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const e of embers) {
        const age = p - (SCENES.embers - 0.5) - e.b * 0.8;
        if (age < 0 || age > 6) continue;
        const x = CLOCK.x + e.dx + e.vx * age + Math.sin(age * 2 + e.b) * 0.3;
        const y = CLOCK.y - 0.5 * 2.2 * age * age - e.vy * age * 0.6;
        if (y < PY0) continue;
        const a = (1 - age / 6) * 0.95 * fadeA;
        g.fillStyle = `rgba(255,${190 + (e.b * 6) % 50 | 0},90,${a})`;
        g.beginPath(); g.arc(X(x), Y(y), Math.max(0.8, S(e.r)), 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }

    // 3) 아래에서 위로 번지는 주황·금빛
    const w = seg(p, SCENES.warm, SCENES.warm + 7);
    if (w > 0) {
      const top = PY0 + w * PH;
      const gr = g.createLinearGradient(0, Y(PY0), 0, Y(top));
      gr.addColorStop(0, `rgba(255,150,40,${0.75 * fadeA})`); gr.addColorStop(0.7, `rgba(255,190,70,${0.45 * fadeA})`); gr.addColorStop(1, 'rgba(255,200,90,0)');
      g.fillStyle = gr; g.fillRect(0, Y(top), W, Y(PY0) - Y(top));
      // 정문 아치 안쪽이 먼저 환하게
      glow(0, 3.0, 4.2, `rgba(255,200,110,${0.7 * fadeA * Math.min(1, w * 2)})`, 'rgba(255,140,40,0)');
    }

    // 4) 금빛 윤곽선(이후 계속 남는다)
    const o = seg(p, SCENES.outline, SCENES.outline + 6);
    if (o > 0) outlines(o, fadeA);

    // 5) 스테인드글라스
    const gl = seg(p, SCENES.glass, SCENES.glass + 3) * (1 - seg(p, SCENES.swirl - 1, SCENES.swirl + 1));
    if (gl > 0) glass(gl * 0.8 * fadeEnd, tt);

    // 6) 붉은·푸른 물결
    const sw = seg(p, SCENES.swirl, SCENES.swirl + 1.5) * (1 - seg(p, SCENES.nativity - 1.5, SCENES.nativity));
    if (sw > 0) { swirl(sw * 0.75 * fadeEnd, tt); outlines(1, fadeEnd); }

    // 7) 성탄 장면 — 천사·별·경배 실루엣(단순한 모양을 직접 그렸다)
    const nv = seg(p, SCENES.nativity, SCENES.nativity + 2) * (1 - seg(p, SCENES.finale - 1, SCENES.finale + 1));
    if (nv > 0) { nativity(nv * fadeEnd, p - SCENES.nativity); outlines(1, nv * fadeEnd); }

    // 8) 마무리 — 어두워지며 윤곽선을 따라 금빛 점이 반짝이고, 가운데 큰 창만 은은히 남는다
    const fn = seg(p, SCENES.finale, SCENES.finale + 1.5);
    if (fn > 0) finale(fn * fadeEnd, p - SCENES.finale, 1 - seg(p, SCENES.end - 3, SCENES.end));

    // 가장자리는 부드럽게 — 판 모양이 드러나지 않게
    g.globalCompositeOperation = 'destination-out';
    return true;
  }

  let acc = 99, shown = false;
  const self: Facade = {
    mesh,
    enabled: true,
    setEnabled(on) { self.enabled = on; if (!on) { mesh.visible = false; mat.opacity = 0; } },
    update(t, night, camPos, parentVisible) {
      const near = Math.hypot(camPos.x - 0, camPos.z - PZ) < 95;
      if (!self.enabled || !parentVisible || !near) { mesh.visible = false; return; }
      acc += 1;
      if (acc >= (low ? 7 : 5) || !shown) { // 60프레임 기준 초당 8~12번
        acc = 0;
        const on = draw(t);
        tex.needsUpdate = true;
        shown = on;
        mesh.visible = on;
      } else mesh.visible = shown;
      // 낮에도 아주 옅게 보이고, 밤에는 또렷하게
      mat.opacity = 0.28 + 0.72 * night;
    },
    dispose() { tex.dispose(); mat.dispose(); mesh.geometry.dispose(); },
  };
  return self;
}
