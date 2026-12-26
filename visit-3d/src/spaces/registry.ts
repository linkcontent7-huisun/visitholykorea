// 공간마다 「구내 지도 파일」과 「짓는 함수」 — 새 성지는 여기에 한 줄을 더한다(2026-12-05, 대흥동 3D 틀 A2)
import type { Mats } from '../materials.ts';
import type { SiteData } from '../sitemap/siteMap.ts';
import type { SpaceId } from '../../shared/spaces.ts';
import type { SpaceBuild } from './types.ts';
import { buildCathedral } from './cathedral.ts';
import { buildChapel } from './chapel.ts';
import { buildDaeheung } from './daeheung.ts';
import { buildSolmoe } from './solmoe.ts';
import { buildHaemi } from './haemi.ts';

export interface SpaceRecipe {
  /** `public/site/` 아래 구내 지도(OSM) 파일. 없으면 지도 없이 짓는다 */
  siteFile?: string;
  build(M: Mats, site: SiteData | null, opts: { light: boolean }): SpaceBuild;
}

export const SPACE_RECIPES: Record<SpaceId, SpaceRecipe> = {
  cathedral: { siteFile: 'myeongdong.json', build: (M, site, opts) => buildCathedral(M, site, opts) },
  chapel: { build: (M) => buildChapel(M) },
  daeheung: { siteFile: 'daeheung.json', build: (M, site, opts) => buildDaeheung(M, site, opts) },
  solmoe: { build: (M, _site, opts) => buildSolmoe(M, opts) },
  haemi: { build: (M, _site, opts) => buildHaemi(M, opts) },
};
