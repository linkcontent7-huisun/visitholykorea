// 실사 스플랫 겹(2026-12-20, 사장님 결정 «1번 권장안: 스플랫 + 일반 3D 섞기»)
//
// 촬영(메타 AI 글라스 영상·휴대폰 사진)으로 만든 가우시안 스플랫을 «코드로 지은 공간» 위에 얹는다.
// - 코드로 지은 메쉬는 지우지 않는다: 충돌(BVH)·길찾기·누르는 것(초·문·안내대)이 그대로 그것을 쓴다.
// - 스플랫이 실린 뒤에는 «겉모습만» 숨긴다: 누를 수 있는 것과 그 안의 것·문짝·촛불은 그대로 보인다.
// - Spark 라이브러리는 스플랫이 있는 공간에서만 불러온다(동적 import) — 명동처럼 스플랫이 없는 공간은 내려받는 양이 늘지 않는다.
// - 스플랫을 못 불러오면 조용히 코드 공간 그대로 둔다(화면이 비지 않게).
import * as THREE from 'three';
import type { SpaceBuild } from './spaces/types.ts';

export interface SplatLayer {
  /** 스플랫 파일 주소. `public/splat/` 아래 파일 이름이거나(예: 'daeheung.spz') http(s) 전체 주소 */
  file: string;
  /** 촬영 좌표 → 공간 좌표(1 = 1 m). 촬영본마다 다르므로 처음 얹을 때 맞춰 적는다 */
  position?: [number, number, number];
  /** 오일러 회전(라디안, XYZ). 촬영 프로그램이 위아래를 뒤집어 내보내는 일이 많아 x 에 π 를 넣는 경우가 흔하다 */
  rotation?: [number, number, number];
  scale?: number;
  /** 스플랫이 실리면 코드로 지은 겉모습을 숨길지(기본 true). 맞춰 보는 동안에는 false 로 두 겹을 겹쳐 본다 */
  hideMeshes?: boolean;
}

export interface SplatHandle {
  dispose(): void;
}

type SparkModule = typeof import('@sparkjsdev/spark');
let sparkMod: Promise<SparkModule> | null = null;
let sparkRenderer: THREE.Object3D | null = null;

function splatUrl(file: string): string {
  return /^https?:\/\//.test(file) ? file : `${import.meta.env.BASE_URL}splat/${file}`;
}

/** 누를 수 있는 것·문짝·촛불(과 그 안의 것)은 스플랫이 있어도 보여야 한다 */
function keepSet(space: SpaceBuild): Set<THREE.Object3D> {
  const keep = new Set<THREE.Object3D>();
  const addTree = (o: THREE.Object3D) => o.traverse((c) => keep.add(c));
  for (const p of space.pickables) addTree(p);
  for (const d of space.doors) for (const l of d.leaves) addTree(l.pivot);
  for (const c of space.candles) addTree(c.flame);
  return keep;
}

/** 코드로 지은 겉모습을 숨긴다. 숨긴 것을 돌려놓는 함수를 돌려준다 */
function hideStaticMeshes(space: SpaceBuild): () => void {
  const keep = keepSet(space);
  const hidden: THREE.Object3D[] = [];
  space.root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh || keep.has(o) || !o.visible) return;
    o.visible = false;   // 부모(그룹)는 건드리지 않는다 — 그 아래 남길 것까지 숨겨지므로 잎(메쉬)만 끈다
    hidden.push(o);
  });
  return () => { for (const o of hidden) o.visible = true; };
}

/**
 * 공간에 스플랫 겹을 얹는다. 실패하면 null(코드 공간 그대로).
 * renderer 는 Spark 가 그리는 데 쓰는 같은 WebGL 렌더러다.
 */
export async function attachSplat(scene: THREE.Scene, renderer: THREE.WebGLRenderer, space: SpaceBuild, layer: SplatLayer): Promise<SplatHandle | null> {
  try {
    sparkMod ??= import('@sparkjsdev/spark');
    const { SparkRenderer, SplatMesh } = await sparkMod;
    if (!sparkRenderer) { sparkRenderer = new SparkRenderer({ renderer }); scene.add(sparkRenderer); }
    const mesh = new SplatMesh({ url: splatUrl(layer.file), lod: true });   // 멀리 있는 곳은 성기게 — 휴대폰 속도(사장님: 명동의 아쉬움이 속도)
    if (layer.position) mesh.position.fromArray(layer.position);
    if (layer.rotation) mesh.rotation.set(layer.rotation[0], layer.rotation[1], layer.rotation[2]);
    if (layer.scale) mesh.scale.setScalar(layer.scale);
    await mesh.initialized;
    scene.add(mesh);
    const restore = layer.hideMeshes === false ? () => {} : hideStaticMeshes(space);
    return {
      dispose() { restore(); scene.remove(mesh); mesh.dispose(); },
    };
  } catch (e) {
    console.warn('[splat] 스플랫을 불러오지 못해 코드로 지은 공간 그대로 둔다', e);
    return null;
  }
}

/**
 * 개발 중 맞춰 보기: 로컬(vite dev)에서만 `?splat=<주소>&splatRot=3.1416,0,0&splatPos=0,0,0&splatScale=1&splatHide=0` 으로 아무 공간에나 얹어 본다.
 * 운영 화면에서는 쓰지 않는다(촬영본 없이 남의 견본이 운영에 뜨면 «더미 데이터 금지» 규칙에 어긋난다).
 */
export function devSplatFromQuery(params: URLSearchParams): SplatLayer | null {
  if (!import.meta.env.DEV) return null;
  const file = params.get('splat');
  if (!file) return null;
  const nums = (k: string) => { const v = params.get(k); if (!v) return undefined; const a = v.split(',').map(Number); return a.length === 3 && a.every(Number.isFinite) ? (a as [number, number, number]) : undefined; };
  const scale = Number(params.get('splatScale'));
  return { file, position: nums('splatPos'), rotation: nums('splatRot'), scale: Number.isFinite(scale) && scale > 0 ? scale : undefined, hideMeshes: params.get('splatHide') !== '0' };
}
