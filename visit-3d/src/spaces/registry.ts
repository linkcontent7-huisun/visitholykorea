// 공간마다 「구내 지도 파일」과 「짓는 함수」 — 새 성지는 여기에 한 줄을 더한다(2026-12-05, 대흥동 3D 틀 A2)
import type { Mats } from '../materials.ts';
import type { SiteData } from '../sitemap/siteMap.ts';
import type { SpaceId } from '../../shared/spaces.ts';
import type { SpaceBuild } from './types.ts';
import type { SplatLayer } from '../splat.ts';
import { buildCathedral } from './cathedral.ts';
import { buildChapel } from './chapel.ts';
import { buildDaeheung } from './daeheung.ts';

export interface SpaceRecipe {
  /** `public/site/` 아래 구내 지도(OSM) 파일. 없으면 지도 없이 짓는다 */
  siteFile?: string;
  build(M: Mats, site: SiteData | null, opts: { light: boolean }): SpaceBuild;
  /** 촬영으로 만든 실사 스플랫 겹(splat.ts). 촬영본이 `public/splat/` 에 들어오면 여기 한 줄을 더한다 — 그 전에는 비워 둔다(견본을 운영에 띄우지 않는다) */
  splat?: SplatLayer;
}

export const SPACE_RECIPES: Record<SpaceId, SpaceRecipe> = {
  cathedral: { siteFile: 'myeongdong.json', build: (M, site, opts) => buildCathedral(M, site, opts) },
  chapel: { build: (M) => buildChapel(M) },
  daeheung: { siteFile: 'daeheung.json', build: (M, site, opts) => buildDaeheung(M, site, opts) },
};
