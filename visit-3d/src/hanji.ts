// 한지 인형 캐릭터 v3 (2026-11-13) — 심재학 멘토 「3D 가톨릭 월드 개발계획」 2.4절을 우리 3D 에 옮긴 것.
//
// 원칙(멘토 계획 그대로):
//   · 사람을 사실적으로 만들지 않고 상징으로 — 한지를 접은 듯 각진 인형, 얼굴은 그리지 않는다
//   · 옷 무늬(깃 · 고름 · 띠 · 주름)는 따로 붙이지 않고 몸 표면 그림에 직접 그린다
//   · 옷 빛깔은 천연 염색 계열(쪽빛 · 감물색 · 소색 · 먹색)
//   · 천사는 접은 한지 날개 + 가는 후광(사장님 결정 2026-11-14: 멘토 계획과 달리 천사에게만 후광을 둔다). 사람에게는 넣지 않는다
// 가볍게: 움직이는 단위(몸 · 머리 · 팔 · 아래팔 · 든 것 · 날개)마다 부품을 한 덩어리로 합쳐,
//   한 사람이 그리기 호출 6~9번으로 끝난다(이전 v2 는 천사 한 명이 100번이 넘었다).
// 좌표: 앞쪽은 -Z(플레이어 yaw 0). AvatarRig 모양은 avatars.ts 의 것을 그대로 채운다(걷기 · 종 줄 · 십자성호 동작이 그대로 돈다).
// 원본 목업: ~/visitholykorea-integration/참고자료-멘토링/심재학-3D가톨릭월드-2026-11-12/목업/사람샘플.html 의 makeHanji
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AvatarDef, AvatarRig } from './avatars.ts';

type Hat = 'hwagwan' | 'samo' | 'jeongjagwan' | 'bokgeon' | 'jokduri' | 'gat' | 'satgat' | 'veil' | 'nunveil' | 'sangtu' | 'jjok' | 'daenggi' | 'cap' | 'long'
  | 'shaggy' | 'paeraengi' | 'misabo' | 'ballcap' | 'beanie' | 'curls' | 'bob' | 'bobusang' | 'jangot' | 'sseugae';
const HOLD_ITEMS = false; // 캐릭터가 무언가를 들게 하려면 사장님 허락 뒤에만 true
type Hold = '' | 'rosary' | 'flower' | 'book' | 'candle' | 'staff' | 'cane' | 'sword' | 'flag' | 'horn';
interface Look {
  /** 두루마기(남자 · 천사 · 사제) 또는 치마저고리 */
  robe: boolean;
  child?: boolean;
  hat: Hat;
  top: number;
  skirt?: number;
  belt?: number;
  ribbon?: number;
  nori?: number;
  vest?: number;
  wings?: boolean;
  hold: Hold;
  bundle?: boolean;
  collar?: 'roman';
  /** 한복 단계 장식(2026-12-21): 복주머니 · 겹 노리개 · 갓끈 구슬 · 십자가 패 · 색동 끄기 */
  pouch?: number;
  nori2?: number;
  gatkkeun?: boolean;
  cross?: boolean;
  plain?: boolean;
  /** 다양한 순례자(2026-12-27): 바지 차림(값 = 바지 빛깔). 있으면 몸이 «윗옷 + 두 다리»가 된다 */
  pants?: number;
  /** 지금 옷(점퍼·카디건): 깃·고름 대신 여밈 줄을 그린다 */
  modern?: boolean;
  /** 얼굴·손 한지 빛깔(기본은 소색 한지). 사람마다 종이 빛깔을 달리해 여러 나라 순례객을 나타낸다 */
  paper?: number;
  hair?: number;
  beard?: number;
  /** 등에 진 것: 지게(옹기) · 포대기로 업은 아기 · 배낭 */
  back?: 'jige' | 'baby' | 'pack';
  scarf?: number;
  /** 휠체어를 타고 순례한다 */
  wheel?: boolean;
  shoe?: number;
  /** 어른도 소매에 색동을 넣는다(색동저고리 · 색동두루마기) */
  saek?: boolean;
  /** 까치두루마기의 섶(앞 겹친 자락) · 무(옆 삼각 천) 빛깔 */
  seop?: number;
  mu?: number;
  /** 삼작노리개(청·홍·황 술 셋)를 오른쪽 고름에 찬다 */
  nori3?: boolean;
}

// 캐릭터 15명 → 한지 인형 차림. 순서 · id 는 avatars.ts 와 같다(별명 끝 번호로 서로 알린다)
const LOOKS: Record<string, Look> = {
  gabriel:  { robe: true, hat: 'long', top: 0xf3ecdc, belt: 0xc9a85a, ribbon: 0xc9a85a, wings: true, hold: 'flower' },
  michael:  { robe: true, hat: 'cap', top: 0xefe6d2, belt: 0xb23a2e, ribbon: 0xb23a2e, wings: true, hold: 'sword' },
  raphael:  { robe: true, hat: 'cap', top: 0xefe6d2, belt: 0x5a7a4a, ribbon: 0x5a7a4a, wings: true, hold: 'staff' },
  cherub:   { robe: false, child: true, hat: 'cap', top: 0xf3ecdc, skirt: 0xd9cfb8, ribbon: 0xc9a85a, wings: true, hold: 'horn' },
  guardian: { robe: false, hat: 'long', top: 0xf3ecdc, skirt: 0x566a78, ribbon: 0x3d5a80, wings: true, hold: 'candle' },
  // 한복의 고운 빛깔(2026-11-24 사장님: 무채색 금지). 어르신은 옥색·연보라처럼 점잖은 고운 색, 아이는 노랑·분홍·다홍 같은 밝은 색
  grandpa:  { robe: true, hat: 'gat', top: 0x8cc9b8, belt: 0x2f4a8a, ribbon: 0x2f4a8a, hold: 'cane' },                       // 옥색 도포 + 남색 띠 + 갓
  grandma:  { robe: false, hat: 'jjok', top: 0xb79de0, skirt: 0x1f8f74, ribbon: 0xd8445a, nori: 0xe0a030, hold: 'rosary' },   // 연보라 저고리 + 비취 치마 + 비녀
  dad:      { robe: true, hat: 'gat', top: 0x2f6fcf, vest: 0xc8202a, ribbon: 0xe0b040, hold: '' },                             // 청색 도포 + 다홍 쾌자 + 갓
  mom:      { robe: false, hat: 'jjok', top: 0xffc21a, skirt: 0xc8203a, ribbon: 0x2f4a8a, nori: 0xe0a030, hold: 'flower' }, // 노랑 저고리 + 다홍 치마 + 쪽두리·비녀·노리개
  teen:     { robe: true, hat: 'sangtu', top: 0x5fc24a, belt: 0xd9344c, ribbon: 0xd9344c, bundle: true, hold: '' },               // 연두 두루마기 + 다홍 띠
  boy:      { robe: true, child: true, hat: 'bokgeon', top: 0xffc81a, belt: 0xd9344c, ribbon: 0x2f4a8a, hold: 'flag' },           // 노랑 + 색동 소매
  girl:     { robe: false, child: true, hat: 'daenggi', top: 0xff7aa8, skirt: 0xd91e36, ribbon: 0x2f4a8a, hold: 'flower' },  // 분홍 저고리 + 다홍 치마 + 댕기 + 색동 소매
  sister:   { robe: true, hat: 'nunveil', top: 0x2b2a2e, belt: 0x2b2a2e, ribbon: 0x2b2a2e, hold: 'rosary' },
  priest:   { robe: true, hat: 'cap', top: 0x232327, belt: 0x232327, ribbon: 0x232327, collar: 'roman', hold: 'book' },
  gungnyeo: { robe: false, hat: 'hwagwan', top: 0x2fa070, skirt: 0xc8202a, ribbon: 0xe0b040, nori: 0xe0a030, hold: '' },             // 녹원삼 + 다홍 치마 + 화관(궁중 여인)
  official: { robe: true, hat: 'samo', top: 0x2c5fb8, belt: 0xe0b040, ribbon: 0xc8202a, hold: '' },                                 // 청색 단령 + 금띠 + 사모(관리)
  jangot:   { robe: false, hat: 'daenggi', top: 0x2fae68, skirt: 0xe0507a, ribbon: 0xf2efe8, hold: '' },                             // 초록 저고리 + 분홍 치마, 댕기머리 처녀
  scholar:  { robe: true, hat: 'jeongjagwan', top: 0xa9c8f2, belt: 0x3a2f8a, ribbon: 0x3a2f8a, hold: '' },                          // 연청 도포 + 정자관(선비)
  pilgrim:  { robe: true, hat: 'satgat', top: 0x3fa89c, belt: 0xd9344c, ribbon: 0xd9344c, bundle: true, hold: 'staff' },
  // ── 다양한 순례자(2026-12-27 사장님 «갓 쓴 양반도 더벅머리 총각도 없다 — 다양성이 부족해»). 근거는 docs/40-knowledge/3d-캐릭터-복식-근거.md ──
  yangban:  { robe: true, hat: 'gat', gatkkeun: true, top: 0xf4efe2, belt: 0x3d5a80, ribbon: 0x3d5a80, beard: 0x2b2420, hold: '' },   // 흰 도포 + 청색 세조대 + 흑립(갓) · 갓끈 + 수염
  chonggak: { robe: false, pants: 0xece2c8, hat: 'shaggy', top: 0x8fb3d9, vest: 0x8a5a2e, ribbon: 0x3d5a80, shoe: 0xc9a85a, hold: '' }, // 더벅머리 + 땋아 내린 머리(검은 댕기) · 쪽빛 저고리 · 소색 바지 · 갈색 조끼 · 짚신
  onggi:    { robe: false, pants: 0xe8dcc0, hat: 'paeraengi', top: 0xb87a4a, ribbon: 0x6b4a2e, back: 'jige', shoe: 0xc9a85a, hold: '' },  // 옹기 진 교우: 감물색 저고리 · 패랭이 · 지게에 옹기
  misabo:   { robe: false, modern: true, hat: 'misabo', top: 0xe58fa5, skirt: 0x4a5a7a, hold: '' },                                    // 미사보 쓴 교우: 분홍 카디건 · 남색 치마 · 흰 미사보
  abroad1:  { robe: false, modern: true, pants: 0x2f4a7a, hat: 'curls', hair: 0x1c1410, top: 0xe2483a, scarf: 0xffc21a, paper: 0x8a5a3a, back: 'pack', shoe: 0xfbf7ec, hold: '' },   // 외국인 순례객(짙은 닥종이 빛)
  abroad2:  { robe: false, modern: true, pants: 0x5a6a4a, hat: 'ballcap', top: 0x2fa0c8, scarf: 0xfbf7ec, paper: 0xc8915a, back: 'pack', shoe: 0x3a3f5a, hold: '' },                  // 외국인 순례객(황토 한지 빛) · 모자
  abroad3:  { robe: false, modern: true, pants: 0x3a3f5a, hat: 'bob', hair: 0xd9b060, top: 0xffd23a, scarf: 0xd9344c, paper: 0xf6e4d6, back: 'pack', shoe: 0xd9344c, hold: '' },   // 외국인 순례객(흰 한지 빛) · 노란 비옷
  wheel:    { robe: false, modern: true, pants: 0x3a4a6a, hat: 'beanie', top: 0x5fb87a, scarf: 0xfbf7ec, wheel: true, shoe: 0x2b2420, hold: '' },  // 휠체어 순례자 · 털모자
  podaegi:  { robe: false, hat: 'jjok', top: 0xa5d3e8, skirt: 0x7b4f9a, ribbon: 0xd9344c, back: 'baby', hold: '' },                          // 아기를 포대기로 업은 엄마
  jangotw:  { robe: false, hat: 'jangot', top: 0x3f8f4a, skirt: 0xf4efe2, ribbon: 0x7b2f6b, hold: '' },                                    // 장옷 쓴 여인: 초록 장옷(자주 안감 · 흰 거들지 · 이중 고름) + 흰 치마
  sseugae:  { robe: false, hat: 'sseugae', top: 0xf3c2cf, skirt: 0x3d5a80, ribbon: 0xd9344c, hold: '' },                                   // 쓰개치마 쓴 여인: 흰 옥양목 치마를 머리에 둘러씀
  nongbu:   { robe: false, pants: 0xf4efe2, hat: 'sangtu', top: 0xf4efe2, ribbon: 0x6b5a48, shoe: 0xc9a85a, hold: '' },                  // 상투 튼 농부: 흰 바지저고리 · 상투에 망건
  bobusang: { robe: false, pants: 0xe8dcc0, hat: 'bobusang', top: 0xd9c9a3, vest: 0x5a4a3a, ribbon: 0x3d5a80, bundle: true, shoe: 0xc9a85a, hold: '' },   // 보부상: 목화송이 얹은 패랭이 · 등짐(봇짐)
};

/**
 * 같은 캐릭터의 다른 차림(2026-12-27 사장님: «같은 캐릭터도 화려한 색동저고리와 파스텔 저고리로 — 랜덤으로 돌아가며»).
 * 0번은 LOOKS 그대로. 들어올 때 캐릭터와 함께 무작위로 정하고, 별명 끝 표지에 실어 다른 사람에게도 같은 모습으로 보인다(avatars.ts encodeNick).
 * 근거: docs/40-knowledge/3d-캐릭터-복식-근거.md
 */
export const VARIANTS: Record<string, { name: string; look: Partial<Look> }[]> = {
  grandpa:  [{ name: '옥색 도포', look: {} }, { name: '흰 도포', look: { top: 0xf4efe2 } }],
  grandma:  [{ name: '연보라 저고리', look: {} }, { name: '파스텔', look: { top: 0xe8e4dc, skirt: 0x8fb3c8, ribbon: 0xb98aa8 } }],
  dad:      [{ name: '청색 도포 · 쾌자', look: {} }, { name: '옥색 도포', look: { top: 0x9fd3c4, vest: undefined, belt: 0x2f4a8a, ribbon: 0x2f4a8a } }],
  mom:      [{ name: '노랑 저고리 · 다홍 치마', look: {} },
             { name: '색동저고리', look: { saek: true, top: 0xffe07a, skirt: 0xd91e36, ribbon: 0x7b2f6b, nori3: true } },
             { name: '파스텔', look: { top: 0xf6d3dc, skirt: 0xa9d6cf, ribbon: 0xb98aa8, nori: 0xc9a0d8 } }],
  teen:     [{ name: '연두 두루마기', look: {} }, { name: '흰 두루마기', look: { top: 0xf4efe2, belt: 0x3d5a80, ribbon: 0x3d5a80 } }],
  boy:      [{ name: '노랑 · 색동 소매', look: {} },
             { name: '까치두루마기', look: { top: 0xa5d36a, seop: 0xffd23a, mu: 0x7b2f6b, belt: undefined, ribbon: 0x2f4a8a } },
             { name: '파스텔', look: { top: 0xd8e8f8, plain: true, belt: 0xa9c8f2, ribbon: 0xa9c8f2 } }],
  girl:     [{ name: '분홍 · 색동 소매', look: {} },
             { name: '파스텔', look: { top: 0xfde2ea, skirt: 0xbfe0f0, ribbon: 0xb98aa8, plain: true } },
             { name: '노랑 저고리', look: { top: 0xffd84a, skirt: 0x2fa070 } }],
  jangot:   [{ name: '초록 · 분홍', look: {} },
             { name: '색동저고리', look: { saek: true, top: 0xff9ec0, skirt: 0x2f6fcf, ribbon: 0x7b2f6b, nori3: true } },
             { name: '파스텔', look: { top: 0xfff1b8, skirt: 0xc5b3e6, ribbon: 0xf3a5b8 } }],
  yangban:  [{ name: '흰 도포', look: {} }, { name: '옥색 도포 · 자주 세조대', look: { top: 0xbfe3d6, belt: 0x7b2f6b, ribbon: 0x7b2f6b } }],
  chonggak: [{ name: '쪽빛 저고리', look: {} }, { name: '흰옷 · 검은 조끼', look: { top: 0xf4efe2, pants: 0xf4efe2, vest: 0x2b2a2e } },
             { name: '연두 저고리', look: { top: 0xbfe08a, vest: 0x3d5a80 } }],
  onggi:    [{ name: '감물색 저고리', look: {} }, { name: '흰 저고리', look: { top: 0xf4efe2 } }],
  misabo:   [{ name: '분홍 카디건', look: {} }, { name: '하늘색 카디건', look: { top: 0xa9c8f2, skirt: 0x3a3f5a } }],
  podaegi:  [{ name: '하늘 저고리', look: {} }, { name: '파스텔', look: { top: 0xfde8c8, skirt: 0x9fc6a8 } },
             { name: '색동저고리', look: { saek: true, top: 0xfff1b8, skirt: 0xc8203a } }],
  abroad1:  [{ name: '빨간 점퍼', look: {} }, { name: '파란 점퍼', look: { top: 0x2f6fcf, scarf: 0xd9344c } }],
  abroad2:  [{ name: '청록 점퍼', look: {} }, { name: '주황 점퍼', look: { top: 0xff8a3d } }],
  abroad3:  [{ name: '노란 비옷', look: {} }, { name: '민트 점퍼', look: { top: 0x7bc6a4, scarf: 0x2f4a8a } }],
  wheel:    [{ name: '초록 점퍼', look: {} }, { name: '귤빛 점퍼', look: { top: 0xffb03a } }],
  jangotw:  [{ name: '초록 장옷', look: {} }, { name: '자주 장옷', look: { top: 0x7b2f6b, ribbon: 0x3f8f4a } }],
  sseugae:  [{ name: '분홍 저고리', look: {} }, { name: '파스텔', look: { top: 0xfff1b8, skirt: 0xa9d6cf } }],
  nongbu:   [{ name: '흰 바지저고리', look: {} }, { name: '소색 · 쪽빛 조끼', look: { top: 0xece2c8, pants: 0xece2c8, vest: 0x3d5a80 } }],
  bobusang: [{ name: '소색 저고리', look: {} }, { name: '흰 저고리', look: { top: 0xf4efe2, vest: 0x2b2a2e } }],
};
export const variantCount = (id: string) => VARIANTS[id]?.length ?? 1;
export const variantName = (id: string, v: number) => VARIANTS[id]?.[v]?.name ?? '';

// ── 한복 단계(2026-12-21 사장님 확정: 엄마·아빠·여자아이에 덧입힘, 묵주 없음·복주머니, 십자가 패 둠) ──
// 단계 번호는 0~5(화면에는 1~6단계). 포인트 문턱은 hanbok.ts. 장식은 앞 단계 것이 쌓인다.
const T = (o: Partial<Look> & Pick<Look, 'robe' | 'hat' | 'top'>): Look => ({ hold: '', ...o });
export const HANBOK_LOOKS: Record<string, Look[]> = {
  mom: [
    T({ robe: false, hat: 'cap', top: 0xefe6d2, skirt: 0x3d5a80, ribbon: 0x3d5a80 }),                                              // 1 소색 저고리 · 쪽빛 치마
    T({ robe: false, hat: 'jjok', top: 0x8cc9b8, skirt: 0x2f4a8a, ribbon: 0xd8445a }),                                              // 2 + 쪽머리 · 비녀
    T({ robe: false, hat: 'jjok', top: 0xf3a5b8, skirt: 0xc8203a, ribbon: 0x2f4a8a, nori: 0xe0a030 }),                              // 3 + 노리개
    T({ robe: false, hat: 'jjok', top: 0xffc21a, skirt: 0xc8203a, ribbon: 0x2f4a8a, nori: 0xe0a030, pouch: 0xd9344c }),               // 4 + 복주머니
    T({ robe: false, hat: 'jjok', top: 0xa5d36a, skirt: 0x7b2f6b, ribbon: 0x2f4a8a, nori: 0xe0a030, pouch: 0xd9344c, vest: 0x2f4a8a }), // 5 + 배자
    T({ robe: false, hat: 'hwagwan', top: 0x2fa070, skirt: 0xc8202a, ribbon: 0xe0b040, nori: 0xe0a030, nori2: 0x4fa88f, pouch: 0xd9344c }), // 6 + 화관 · 겹 노리개
  ],
  dad: [
    T({ robe: true, hat: 'cap', top: 0xefe6d2, ribbon: 0x6b5a48 }),                                                                 // 1 소색 두루마기
    T({ robe: true, hat: 'gat', top: 0x8cc9b8, ribbon: 0x2f4a8a }),                                                                 // 2 + 갓
    T({ robe: true, hat: 'gat', top: 0x2f6fcf, belt: 0xe0b040, ribbon: 0xe0b040 }),                                                 // 3 + 술띠
    T({ robe: true, hat: 'gat', top: 0x2f6fcf, belt: 0xe0b040, ribbon: 0xe0b040, pouch: 0x2f4a8a }),                                 // 4 + 염낭
    T({ robe: true, hat: 'gat', top: 0xa9c8f2, vest: 0xc8202a, ribbon: 0xe0b040, pouch: 0x2f4a8a, gatkkeun: true }),                 // 5 + 쾌자 · 갓끈 구슬
    T({ robe: true, hat: 'jeongjagwan', top: 0x2f3f8a, vest: 0xc8202a, ribbon: 0xe0b040, pouch: 0x2f4a8a, cross: true }),            // 6 + 정자관 · 십자가 패
  ],
  girl: [
    T({ robe: false, child: true, hat: 'cap', top: 0xefe6d2, skirt: 0x3d5a80, ribbon: 0x3d5a80, plain: true }),                       // 1 소색 저고리 · 쪽빛 치마
    T({ robe: false, child: true, hat: 'daenggi', top: 0xffc81a, skirt: 0xd91e36, ribbon: 0x2f4a8a, plain: true }),                  // 2 + 댕기
    T({ robe: false, child: true, hat: 'daenggi', top: 0xff7aa8, skirt: 0xd91e36, ribbon: 0x2f4a8a }),                              // 3 + 색동 소매
    T({ robe: false, child: true, hat: 'daenggi', top: 0xff7aa8, skirt: 0xd91e36, ribbon: 0x2f4a8a, pouch: 0xd9344c }),               // 4 + 복주머니
    T({ robe: false, child: true, hat: 'daenggi', top: 0xff7aa8, skirt: 0xd91e36, ribbon: 0x2f4a8a, pouch: 0xd9344c, vest: 0x2f6fcf }), // 5 + 배자
    T({ robe: false, child: true, hat: 'hwagwan', top: 0xff7aa8, skirt: 0xd91e36, ribbon: 0x2f4a8a, pouch: 0xd9344c, vest: 0x2f6fcf, nori: 0xe0a030 }), // 6 + 화관 · 노리개
  ],
};

const PAPER = 0xefe6d2, HAIR = 0x2b2420, INK = 0x1c1a19, WHITE = '#fbf7ec';
/** 목업 단위(키 약 1.55)를 우리 3D 사람 키(약 1.75)에 맞춘다 */
const UNIT = 1.13;

const css = (hex: number) => `#${new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace).getHexString()}`;
const shadeCss = (hex: number, k: number) => `#${new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace).multiplyScalar(k).getHexString()}`;
const clamp = THREE.MathUtils.clamp;

// ── 부품을 모아 한 덩어리로 ──
// 부품마다 빛깔을 정점 색으로 넣고, 위치 · 회전을 굳힌 뒤 합친다 → 그리기 호출 1번
class Batch {
  private parts: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    geo.dispose();
    return this;
  }
  mesh(): THREE.Mesh | null {
    if (!this.parts.length) return null;
    const m = new THREE.Mesh(mergeGeometries(this.parts, false)!, paperMat());
    this.parts.forEach((g) => g.dispose());
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
}
let _paper: THREE.MeshStandardMaterial | null = null;
const paperMat = () => (_paper ??= new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, side: THREE.DoubleSide }));

// ── 옷 무늬를 몸 표면에 직접 그린다(목업 bodyTex 를 옮김) ──
type Prof = [number, number][];
function bodyTex(prof: Prof, paint: (p: Painter) => void): THREE.CanvasTexture {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const n = prof.length - 1;
  const at = (y: number) => {
    let i = 0;
    while (i < n - 1 && y > prof[i + 1][1]) i++;
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    const t = clamp((y - y0) / ((y1 - y0) || 1), 0, 1);
    return { v: (i + t) / n, r: r0 + (r1 - r0) * t };
  };
  const X = (x: number, y: number) => (0.5 + x / (2 * Math.PI * Math.max(0.04, at(y).r))) * S;
  const Y = (y: number) => (1 - at(y).v) * S;
  const p: Painter = {
    band(y0, y1, fill) { g.fillStyle = fill; g.fillRect(0, Y(y1), S, Y(y0) - Y(y1)); },
    poly(pts, fill) { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x, y), Y(y)) : g.moveTo(X(x, y), Y(y)))); g.closePath(); g.fill(); },
    line(pts, color, width, alpha = 1) {
      g.strokeStyle = color; g.lineWidth = width; g.globalAlpha = alpha;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x, y), Y(y)) : g.moveTo(X(x, y), Y(y)))); g.stroke();
      g.globalAlpha = 1;
    },
    folds(y0, y1, count, alpha) {
      g.fillStyle = '#000'; g.globalAlpha = alpha;
      for (let i = 0; i < count; i++) g.fillRect(((i + 0.5) / count) * S, Y(y1), 1.6, Y(y0) - Y(y1));
      g.globalAlpha = 1;
    },
  };
  paint(p);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
interface Painter {
  band(y0: number, y1: number, fill: string): void;
  poly(pts: [number, number][], fill: string): void;
  line(pts: [number, number][], color: string, width: number, alpha?: number): void;
  folds(y0: number, y1: number, count: number, alpha: number): void;
}
/** 깃: 목 양옆에서 내려와 가슴 가운데에서 만나는 V */
function paintCollar(p: Painter, yTop: number, yMeet: number, hw: number, bw: number, inner = '#f3ead8') {
  p.poly([[-hw, yTop], [hw, yTop], [0, yMeet + bw * 0.4]], inner);
  p.poly([[-hw - bw, yTop], [-hw, yTop], [bw * 0.55, yMeet], [-bw * 0.45, yMeet]], WHITE);
  p.poly([[hw, yTop], [hw + bw, yTop], [bw * 0.1, yMeet - bw * 0.5], [-bw * 0.9, yMeet - bw * 0.5]], WHITE);
  p.line([[hw + bw, yTop], [bw * 0.1, yMeet - bw * 0.5]], '#000', 1, 0.25);
}
/** 고름: 매듭에서 긴 가닥과 짧은 가닥이 늘어진다 */
function paintRibbon(p: Painter, x: number, y: number, len: number, color: string) {
  p.poly([[x, y], [x + 0.028, y], [x + 0.048, y - len], [x + 0.02, y - len]], color);
  p.poly([[x + 0.028, y], [x + 0.052, y], [x + 0.095, y - len * 0.62], [x + 0.07, y - len * 0.62]], color);
  p.poly([[x - 0.006, y + 0.018], [x + 0.058, y + 0.018], [x + 0.058, y - 0.018], [x - 0.006, y - 0.018]], color);
}

const texCache = new Map<string, THREE.CanvasTexture>();
const bodyMats = new Map<string, THREE.MeshStandardMaterial>();

/** tier: 한복 단계 0~5(엄마·아빠·여자아이만 뜻이 있다). 없으면 원래 차림 */
export function buildHanji(def: AvatarDef, tier?: number, variant = 0): AvatarRig {
  const tiers = tier === undefined ? undefined : HANBOK_LOOKS[def.id];
  // 한복 단계가 있으면(내 화면의 엄마·아빠·여자아이) 단계 차림이 먼저, 없으면 기본 차림에 다른 차림(variant)을 덧입힌다
  const vr = tiers ? 0 : Math.max(0, Math.min(variantCount(def.id) - 1, variant | 0));
  const base = LOOKS[def.id] ?? LOOKS.pilgrim;
  const L: Look = tiers ? tiers[Math.max(0, Math.min(tiers.length - 1, tier!))] : vr ? { ...base, ...VARIANTS[def.id][vr].look } : base;
  const key = tiers ? `${def.id}#${Math.max(0, Math.min(tiers.length - 1, tier!))}` : vr ? `${def.id}~${vr}` : def.id;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.scale.setScalar(UNIT * (L.child ? 0.72 : def.id === 'grandma' || def.id === 'grandpa' ? 0.95 : 1));
  const man = L.robe;
  const legs = L.pants !== undefined;
  // 바지 차림은 윗옷이 엉덩이까지만(JY 부터) 오고 그 아래는 두 다리
  const TOP_Y = 1.1, JY = legs ? 0.56 : 0, R0 = legs ? (L.modern ? 0.2 : 0.24) : man ? 0.36 : 0.4, R1 = 0.1;
  const SKIN = L.paper ?? PAPER;

  // ── 몸: 위로 좁아지는 원뿔 하나 + 옷 그림 ──
  let mat = bodyMats.get(key);
  if (!mat) {
    let tex = texCache.get(key);
    if (!tex) {
      tex = bodyTex([[R0, JY], [R1, TOP_Y]], (p) => {
        if (legs) {
          p.band(JY, TOP_Y, css(L.top));
          p.folds(JY + 0.01, JY + 0.3, 10, 0.08);
          p.band(JY, JY + 0.04, shadeCss(L.top, 0.7));
          if (L.modern) {
            p.line([[0, TOP_Y - 0.01], [0, JY]], shadeCss(L.top, 0.45), 2, 0.8);      // 지퍼 · 단추 여밈
            p.band(TOP_Y - 0.035, TOP_Y, shadeCss(L.top, 0.8));                        // 목깃
          } else if (L.vest) {
            p.band(JY + 0.12, 1.04, css(L.vest));                                         // 조끼
            p.poly([[-0.04, JY + 0.12], [0.04, JY + 0.12], [0.03, 1.04], [-0.03, 1.04]], css(L.top));
          }
        } else if (man) {
          p.band(0, TOP_Y, css(L.top));
          p.folds(0.03, 0.7, 12, 0.1);
          p.band(0, 0.07, shadeCss(L.top, 0.62));
          p.line([[0.0, 0.93], [0.07, 0.0]], '#000', 2, 0.3);                       // 겹친 앞자락
          if (L.seop !== undefined) p.poly([[0.0, 0.93], [0.035, 0.93], [0.11, 0.02], [0.07, 0.02]], css(L.seop));   // 섶(까치두루마기는 노랑)
          if (L.mu !== undefined) for (const sx of [-1, 1]) p.poly([[sx * 0.5, 0.86], [sx * 0.62, 0.02], [sx * 0.38, 0.02]], css(L.mu));   // 옆 삼각 무(자주)
          if (L.vest) {                                                               // 배자
            p.band(0.6, 1.04, css(L.vest));
            p.poly([[-0.045, 0.6], [0.045, 0.6], [0.03, 1.04], [-0.03, 1.04]], css(L.top));
          } else if (L.belt !== undefined && L.belt !== L.top) p.band(0.74, 0.79, css(L.belt));   // 띠
        } else {
          const sk = L.skirt ?? 0x3d5a80;
          p.band(0, TOP_Y, css(sk));
          p.folds(0.03, 0.86, 18, 0.15);
          p.band(0, 0.06, shadeCss(sk, 0.62));
          p.band(0.845, 0.89, WHITE);                                                 // 치마 말기
          p.band(0.89, TOP_Y, css(L.top));                                            // 저고리
          if (L.vest) p.band(0.9, 1.06, css(L.vest));                                 // 배자(저고리 위 조끼)
          if (L.nori2) {                                                              // 겹 노리개(오른쪽)
            p.poly([[0.075, 0.875], [0.095, 0.85], [0.075, 0.825], [0.055, 0.85]], css(L.nori2));
            p.poly([[0.065, 0.825], [0.085, 0.825], [0.08, 0.68], [0.07, 0.68]], css(L.nori2));
          }
          if (L.nori3) {                                                              // 삼작노리개: 오른쪽 고름 아래로 청·홍·황 술 셋
            p.poly([[0.07, 0.885], [0.09, 0.865], [0.07, 0.845], [0.05, 0.865]], '#e0b040');
            [['#2f6fcf', 0.05], ['#d9344c', 0.07], ['#e8b020', 0.09]].forEach(([c, x]) => p.poly([[(x as number) - 0.008, 0.845], [(x as number) + 0.008, 0.845], [(x as number) + 0.01, 0.66], [(x as number) - 0.01, 0.66]], c as string));
          }
          if (L.nori) {                                                               // 노리개
            p.poly([[-0.075, 0.875], [-0.055, 0.85], [-0.075, 0.825], [-0.095, 0.85]], css(L.nori));
            p.poly([[-0.085, 0.825], [-0.065, 0.825], [-0.07, 0.68], [-0.08, 0.68]], css(L.nori));
          }
        }
        if (L.collar === 'roman') p.poly([[-0.02, 1.095], [0.02, 1.095], [0.02, 1.06], [-0.02, 1.06]], WHITE);  // 로만 칼라
        else if (L.modern) {
          if (!legs) { p.poly([[-0.03, 1.095], [0.03, 1.095], [0, 1.0]], WHITE); p.line([[0, 1.0], [0, 0.89]], shadeCss(L.top, 0.5), 2, 0.8); }   // 카디건: 흰 블라우스 깃 + 단추 줄
        } else {
          paintCollar(p, 1.095, 0.94, 0.03, 0.026);
          paintRibbon(p, 0.004, 0.935, man ? 0.2 : 0.26, css(L.ribbon ?? 0xb23a2e));
        }
      });
      texCache.set(key, tex);
    }
    mat = new THREE.MeshStandardMaterial({ map: tex, flatShading: true, roughness: 0.92, side: THREE.DoubleSide });
    bodyMats.set(key, mat);
  }
  // thetaStart 0 → 그림 가운데(u 0.5)가 -Z(앞)에 온다
  const bodyGeo = new THREE.CylinderGeometry(R1, R0, TOP_Y - JY, 12, 1, true, 0);
  bodyGeo.translate(0, JY + (TOP_Y - JY) / 2, 0);
  const cone = new THREE.Mesh(bodyGeo, mat);
  cone.castShadow = true; cone.receiveShadow = true;
  body.add(cone);

  // 두 다리(바지 차림): 엉덩이(회전) → 허벅지 → 무릎(회전) → 정강이 → 신. 한복 바지는 넉넉하고 발목을 대님으로 묶는다
  let legL: THREE.Object3D | undefined, legR: THREE.Object3D | undefined, kneeL: THREE.Object3D | undefined, kneeR: THREE.Object3D | undefined;
  if (legs) {
    const baggy = !L.modern, pc = L.pants!, shoe = L.shoe ?? INK;
    const flat = (rt: number, rb: number, len: number) => new THREE.CylinderGeometry(rt, rb, len, 7).scale(1, 1, 0.85);
    for (const sd of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sd * 0.08, JY + 0.03, 0); body.add(hip);
      const th = new Batch();
      th.add(flat(baggy ? 0.1 : 0.075, baggy ? 0.085 : 0.065, 0.3), pc, 0, -0.15, 0);
      hip.add(th.mesh()!);
      const knee = new THREE.Group(); knee.position.set(0, -0.3, 0); hip.add(knee);
      const sh = new Batch();
      sh.add(flat(baggy ? 0.085 : 0.064, baggy ? 0.05 : 0.052, 0.26), pc, 0, -0.13, 0);
      if (baggy) sh.add(flat(0.052, 0.052, 0.025), L.ribbon ?? 0x6b5a48, 0, -0.245, 0);      // 대님
      sh.add(new THREE.BoxGeometry(0.085, 0.045, 0.17), shoe, 0, -0.28, -0.035);               // 신(짚신 · 운동화)
      knee.add(sh.mesh()!);
      if (sd < 0) { legL = hip; kneeL = knee; } else { legR = hip; kneeR = knee; }
    }
  }

  // 휠체어: 몸(흔들림)과 따로 뿌리에 단다. 큰 바퀴는 걸음 대신 굴러간다
  let wheels: THREE.Object3D[] | undefined;
  if (L.wheel) {
    const chair = new THREE.Group(); chair.scale.setScalar(UNIT); root.add(chair);
    const frame = new Batch(), METAL = 0x5a6370, SEAT = 0x2b3442;
    frame.add(new THREE.BoxGeometry(0.42, 0.05, 0.4), SEAT, 0, 0.42, -0.13);                   // 앉는 자리
    frame.add(new THREE.BoxGeometry(0.42, 0.4, 0.04), SEAT, 0, 0.66, 0.09, -0.12);             // 등받이
    for (const sd of [-1, 1]) {
      frame.add(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 5), METAL, sd * 0.21, 0.66, 0.12, -0.12);   // 등받이 기둥 · 미는 손잡이
      frame.add(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 5), METAL, sd * 0.21, 0.38, -0.12, Math.PI / 2);   // 아래 틀
      frame.add(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), METAL, sd * 0.17, 0.25, -0.38, 0.35);   // 발판 기둥
      frame.add(new THREE.TorusGeometry(0.055, 0.016, 5, 10).rotateY(Math.PI / 2), 0x23262b, sd * 0.17, 0.055, -0.4);   // 앞 작은 바퀴
    }
    frame.add(new THREE.BoxGeometry(0.34, 0.02, 0.12), METAL, 0, 0.1, -0.44);                  // 발판
    chair.add(frame.mesh()!);
    wheels = [-1, 1].map((sd) => {
      const w = new Batch();
      w.add(new THREE.TorusGeometry(0.28, 0.022, 6, 22), 0x23262b);                             // 타이어
      w.add(new THREE.TorusGeometry(0.31, 0.008, 4, 22), 0xb9c0c8);                             // 손으로 미는 테
      for (let k = 0; k < 3; k++) w.add(new THREE.BoxGeometry(0.54, 0.012, 0.008), 0xb9c0c8, 0, 0, 0, 0, 0, (k * Math.PI) / 3);   // 바퀴살
      const g = new THREE.Group(); g.position.set(sd * 0.26, 0.29, 0.0); g.rotation.y = Math.PI / 2;
      const m = w.mesh()!; g.add(m); chair.add(g);
      return m;
    });
  }

  // 어깨 덮개 · 목 · 봇짐 · 날개 뿌리 — 몸과 함께 움직이는 단단한 부품
  const torso = new Batch();
  torso.add(new THREE.CylinderGeometry(0.058, R1, 0.035, 12), L.top, 0, TOP_Y + 0.017, 0);
  torso.add(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 7), SKIN, 0, TOP_Y + 0.07, 0);
  if (L.bundle) {                                                                     // 등에 멘 봇짐
    torso.add(new THREE.BoxGeometry(0.26, 0.2, 0.13), 0xb9985a, 0, 0.86, 0.2, 0.12);
    torso.add(new THREE.BoxGeometry(0.03, 0.03, 0.34), 0x4e3524, -0.09, 0.98, 0.04, 0.4);
    torso.add(new THREE.BoxGeometry(0.03, 0.03, 0.34), 0x4e3524, 0.09, 0.98, 0.04, 0.4);
  }
  if (L.pouch !== undefined) {                                                          // 복주머니(염낭): 허리 앞 왼쪽에 찬 작은 주머니
    const px = man ? 0.09 : 0.11, pz = man ? -0.165 : -0.18, py = man ? 0.62 : 0.7;
    torso.add(new THREE.SphereGeometry(0.045, 8, 6).scale(1, 1.1, 0.8), L.pouch, px, py, pz);
    torso.add(new THREE.ConeGeometry(0.04, 0.04, 8), 0xe0b040, px, py + 0.05, pz);
    torso.add(new THREE.BoxGeometry(0.006, 0.07, 0.006), 0xe0b040, px, py + 0.1, pz + 0.01);
  }
  if (L.cross) {                                                                        // 십자가 패(연출): 가슴 앞 금빛 작은 십자가
    torso.add(new THREE.BoxGeometry(0.014, 0.075, 0.008), 0xe0b040, 0, 0.99, -0.138);
    torso.add(new THREE.BoxGeometry(0.045, 0.014, 0.008), 0xe0b040, 0, 1.005, -0.138);
  }
  if (L.scarf !== undefined) torso.add(new THREE.TorusGeometry(0.075, 0.03, 5, 12).rotateX(Math.PI / 2), L.scarf, 0, TOP_Y + 0.03, 0);   // 목도리 · 순례 머플러
  if (L.back === 'pack') {                                                              // 배낭
    torso.add(new THREE.BoxGeometry(0.26, 0.32, 0.13), 0x3a4658, 0, 0.84, 0.2, 0.08);
    torso.add(new THREE.BoxGeometry(0.2, 0.12, 0.05), 0x55607a, 0, 0.76, 0.28, 0.08);
  } else if (L.back === 'jige') {                                                       // 지게 + 옹기 두 개
    const W = 0x8a6a40;
    for (const sd of [-1, 1]) torso.add(new THREE.BoxGeometry(0.035, 1.05, 0.035), W, sd * 0.13, 0.62, 0.22, 0.06);
    for (const yy of [0.45, 0.7]) torso.add(new THREE.BoxGeometry(0.3, 0.03, 0.03), W, 0, yy, 0.23);
    torso.add(new THREE.BoxGeometry(0.3, 0.025, 0.16), W, 0, 0.44, 0.31);                // 짐 받침
    torso.add(new THREE.SphereGeometry(0.13, 9, 7).scale(1, 1.2, 1), 0x6a3f24, 0, 0.6, 0.32);   // 큰 옹기(배부른 항아리)
    torso.add(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 9), 0x5a3420, 0, 0.76, 0.32);
    torso.add(new THREE.SphereGeometry(0.085, 8, 6).scale(1, 1.15, 1), 0x7a4a2a, 0.02, 0.86, 0.3);  // 작은 옹기
    for (const sd of [-1, 1]) torso.add(new THREE.BoxGeometry(0.03, 0.4, 0.03), 0x6b4a2e, sd * 0.09, 0.9, -0.02, 0.35);   // 멜빵
  } else if (L.back === 'baby') {                                                       // 포대기로 업은 아기
    const PD = 0xf3a5b8;
    torso.add(new THREE.SphereGeometry(0.14, 9, 7).scale(1, 1.15, 0.8), PD, 0, 0.92, 0.17);   // 포대기에 싸인 아기 몸
    torso.add(new THREE.SphereGeometry(0.085, 9, 7), PAPER, 0, 1.11, 0.19);                   // 아기 머리
    torso.add(new THREE.SphereGeometry(0.088, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), HAIR, 0, 1.12, 0.19);
    torso.add(new THREE.CylinderGeometry(0.205, 0.215, 0.07, 12, 1, true), PD, 0, 0.9, 0.02);   // 가슴을 두른 포대기 끈
  }
  if (L.hat === 'jangot') {                                                             // 장옷 몸판: 머리에서 무릎 아래까지 늘어지고 앞은 열려 치마가 보인다
    const J = L.top, IN = 0x7b2f6b;
    torso.add(new THREE.CylinderGeometry(0.2, 0.44, 0.8, 12, 1, true, Math.PI * 1.22, Math.PI * 1.56), J, 0, 0.82, 0.03);
    for (const th of [Math.PI * 1.22, Math.PI * 0.78]) {
      // 자주 안감이 비치는 앞자락 끝: 원통이 열린 두 가장자리(위 반지름 0.2 → 아래 0.44)를 따라 가는 막대
      const a = new THREE.Vector3(0.2 * Math.sin(th), 1.22, 0.2 * Math.cos(th) + 0.03), b = new THREE.Vector3(0.44 * Math.sin(th), 0.42, 0.44 * Math.cos(th) + 0.03);
      const d = b.clone().sub(a), mid = a.clone().add(b).multiplyScalar(0.5);
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize()));
      torso.add(new THREE.BoxGeometry(0.035, d.length(), 0.012), IN, mid.x, mid.y, mid.z, e.x, e.y, e.z);
    }
    for (const sx of [-1, 1]) {
      for (const dy of [0, 0.06]) torso.add(new THREE.BoxGeometry(0.02, 0.2, 0.008), L.ribbon ?? IN, sx * 0.07, 0.98 - dy, -0.2 - dy * 0.3, -0.25);   // 양쪽 이중 고름
    }
  } else if (L.hat === 'sseugae') {                                                     // 쓰개치마 자락: 어깨 뒤로 등까지
    torso.add(new THREE.CylinderGeometry(0.2, 0.36, 0.5, 12, 1, true, Math.PI * 1.3, Math.PI * 1.4), 0xf6f2ea, 0, 1.02, 0.03);
  }
  body.add(torso.mesh()!);

  // 날개: 접은 한지 부채 두 장(등 뒤 +Z)
  let wingL: THREE.Object3D | undefined, wingR: THREE.Object3D | undefined;
  if (L.wings) {
    const mk = (side: number) => {
      const b = new Batch();
      for (let i = 0; i < 5; i++) {                                                   // 부채살 다섯 장, 끝이 바깥 위로 펼쳐진다
        const a = -0.15 + i * 0.32, len = 0.5 - i * 0.04;
        const blade = new THREE.BoxGeometry(0.11, len, 0.012).translate(0, len / 2, 0);
        b.add(blade, i % 2 ? 0xf6f0e2 : 0xfbf7ec, 0, 0, i * 0.004, 0, 0, -side * a);
      }
      const w = b.mesh()!;
      const g = new THREE.Group();
      g.position.set(side * 0.09, 0.95, 0.16);
      g.rotation.set(-0.25, side * 0.5, 0);
      g.add(w);
      body.add(g);
      return g;
    };
    wingL = mk(-1); wingR = mk(1);
  }

  // ── 머리 ──
  const head = new THREE.Group(); head.position.set(0, 1.33, 0); body.add(head);
  if (L.child) head.scale.setScalar(1.2);
  const hb = new Batch();
  hb.add(new THREE.SphereGeometry(0.17, 10, 8), SKIN);
  const cap = () => hb.add(new THREE.SphereGeometry(0.182, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), HAIR, 0, 0.005, 0, 0.3);
  switch (L.hat) {
    case 'gat':                                                                       // 갓
      cap();
      hb.add(new THREE.CylinderGeometry(0.36, 0.36, 0.014, 12), INK, 0, 0.115, 0);
      hb.add(new THREE.CylinderGeometry(0.11, 0.15, 0.2, 9), INK, 0, 0.22, 0);
      if (L.gatkkeun) for (let k = 0; k < 4; k++) hb.add(new THREE.SphereGeometry(0.016, 6, 4), k % 2 ? 0x4fa88f : 0xd9344c, 0.172, 0.06 - k * 0.04, -0.04);   // 갓끈 구슬
      break;
    case 'satgat':                                                                    // 삿갓(순례자)
      cap();
      hb.add(new THREE.ConeGeometry(0.34, 0.2, 10), 0xc9a85a, 0, 0.2, 0);
      break;
    case 'veil':
      hb.add(new THREE.SphereGeometry(0.2, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.76), 0xfbf7ec, 0, 0.005, 0, 0.5);
      break;
    case 'nunveil':                                                                   // 수녀 너울: 흰 띠 + 검은 너울
      hb.add(new THREE.SphereGeometry(0.205, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.8), 0x2b2a2e, 0, 0.005, 0.01, 1.15);   // 앞이 열리도록 기울여 얼굴(눈·입)이 보이게(2026-11-28)
      hb.add(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12, 1, true), 0xfbf7ec, 0, 0.07, 0, 0.3);
      break;
    case 'sangtu':                                                                    // 상투 + 망건
      cap();
      hb.add(new THREE.SphereGeometry(0.055, 7, 5), HAIR, 0, 0.2, 0.02);
      hb.add(new THREE.CylinderGeometry(0.176, 0.18, 0.035, 9), INK, 0, 0.07, 0);
      break;
    case 'jjok':                                                                      // 쪽머리 + 비녀
      cap();
      hb.add(new THREE.SphereGeometry(0.085, 9, 6), HAIR, 0, -0.045, 0.185);                        // 뒤통수의 둥근 쪽
      hb.add(new THREE.CylinderGeometry(0.009, 0.009, 0.27, 5), 0xc9a85a, 0, -0.045, 0.2, 0, 0, Math.PI / 2);   // 비녀
      hb.add(new THREE.SphereGeometry(0.02, 6, 4), 0xd9344c, 0.135, -0.045, 0.2);                    // 비녀 머리(붉은 구슬)
      break;
    case 'hwagwan':                                                                   // 화관(궁중·혼례): 금관 + 보석 + 떨잠 + 땋은 머리
      cap();
      hb.add(new THREE.CylinderGeometry(0.14, 0.16, 0.07, 10), 0xe0b040, 0, 0.11, 0);
      for (let k = 0; k < 6; k++) hb.add(new THREE.SphereGeometry(0.03, 6, 4), 0xe0b040, Math.cos(k * 1.047) * 0.14, 0.17, Math.sin(k * 1.047) * 0.14);   // 낮은 금 꽃 장식(뾰족한 뿔 아님)
      for (let k = 0; k < 6; k++) hb.add(new THREE.SphereGeometry(0.014, 6, 4), k % 2 ? 0xd9344c : 0x4aa0d8, Math.cos(k * 1.047) * 0.15, 0.12, Math.sin(k * 1.047) * 0.15);
      hb.add(new THREE.SphereGeometry(0.085, 9, 6), HAIR, 0, -0.045, 0.185);
      hb.add(new THREE.BoxGeometry(0.05, 0.4, 0.03), HAIR, 0, -0.28, 0.19, -0.08);
      hb.add(new THREE.BoxGeometry(0.08, 0.18, 0.02), 0xd9344c, 0, -0.5, 0.21);
      break;
    case 'samo':                                                                      // 사모(관리): 둥근 검은 관 + 양옆 날개
      cap();
      hb.add(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 9), INK, 0, 0.17, 0);
      hb.add(new THREE.BoxGeometry(0.3, 0.07, 0.012), INK, -0.2, 0.2, 0.1);
      hb.add(new THREE.BoxGeometry(0.3, 0.07, 0.012), INK, 0.2, 0.2, 0.1);
      break;
    case 'jeongjagwan':                                                               // 정자관(선비): 두 겹 층이 진 검은 관
      cap();
      hb.add(new THREE.BoxGeometry(0.26, 0.13, 0.2), INK, 0, 0.14, 0);
      hb.add(new THREE.BoxGeometry(0.2, 0.13, 0.16), INK, 0, 0.27, 0);
      hb.add(new THREE.BoxGeometry(0.1, 0.07, 0.12), INK, 0, 0.37, 0);
      break;
    case 'bokgeon':                                                                   // 복건(소년): 검은 두건 + 뒤로 늘어진 두 자락
      hb.add(new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), INK, 0, 0.012, 0, 0.3);   // 복건: 이마 위까지만 덮어 얼굴(눈·입)이 보이게(2026-11-28)
      hb.add(new THREE.BoxGeometry(0.17, 0.2, 0.02), INK, 0, -0.08, 0.185, -0.1);                  // 뒤로 한 장 늘어진 자락
      hb.add(new THREE.BoxGeometry(0.03, 0.06, 0.3), INK, 0, 0.18, 0.02, 0.15);                     // 정수리의 접힌 마루(복건이 머리카락과 달라 보이게)
      hb.add(new THREE.BoxGeometry(0.35, 0.02, 0.025), 0x2f4a8a, 0, 0.06, 0.06, 0.3);               // 이마를 두른 끈
      break;
    case 'jokduri':                                                                   // 쪽두리 + 쪽머리 + 비녀 + 긴 댕기(도투락)
      cap();
      hb.add(new THREE.CylinderGeometry(0.12, 0.15, 0.1, 8), 0x23202a, 0, 0.14, 0);                    // 검은 비단 쪽두리
      hb.add(new THREE.CylinderGeometry(0.125, 0.125, 0.016, 8), 0xe0b040, 0, 0.2, 0);                 // 금박 윗면
      for (let k = 0; k < 4; k++) hb.add(new THREE.SphereGeometry(0.016, 6, 4), k % 2 ? 0xd9344c : 0x4aa0d8, Math.cos(k * 1.57) * 0.13, 0.14, Math.sin(k * 1.57) * 0.13);   // 보석
      hb.add(new THREE.SphereGeometry(0.07, 7, 5), HAIR, 0, -0.04, 0.19);
      hb.add(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 5), 0xe0b040, 0, -0.04, 0.2, 0, 0, Math.PI / 2);   // 비녀
      hb.add(new THREE.BoxGeometry(0.045, 0.34, 0.03), HAIR, 0, -0.26, 0.19, -0.08);                   // 땋은 머리
      hb.add(new THREE.BoxGeometry(0.07, 0.16, 0.02), 0xd9344c, 0, -0.46, 0.21);                       // 도투락 댕기
      break;
    case 'daenggi':                                                                   // 댕기머리: 뒤통수에서 굵게 땋아 내린 머리 + 끝의 붉은 댕기(제비부리)
      cap();
      hb.add(new THREE.SphereGeometry(0.06, 8, 6), HAIR, 0, -0.03, 0.17);                           // 땋은 머리 뿌리
      hb.add(new THREE.BoxGeometry(0.075, 0.2, 0.06), HAIR, 0, -0.17, 0.19, -0.1);                  // 땋은 머리 세 마디(아래로 갈수록 가늘게)
      hb.add(new THREE.BoxGeometry(0.065, 0.2, 0.052), HAIR, 0, -0.36, 0.2, -0.08);
      hb.add(new THREE.BoxGeometry(0.05, 0.16, 0.044), HAIR, 0, -0.53, 0.205, -0.06);
      hb.add(new THREE.BoxGeometry(0.075, 0.13, 0.016), 0xd9344c, 0, -0.66, 0.215);                 // 붉은 댕기
      hb.add(new THREE.BoxGeometry(0.03, 0.1, 0.014), 0xd9344c, -0.035, -0.74, 0.215, 0, 0, 0.3);
      hb.add(new THREE.BoxGeometry(0.03, 0.1, 0.014), 0xd9344c, 0.035, -0.74, 0.215, 0, 0, -0.3);
      break;
    case 'shaggy': {                                                                  // 더벅머리 총각: 덥수룩한 앞·옆머리 + 땋아 늘인 머리 끝에 검은 제비부리댕기
      const hc = L.hair ?? HAIR;
      cap();
      for (let k = 0; k < 9; k++) {                                                   // 이마·귀 위로 삐죽삐죽 내려온 머리 다발
        const a = -1.2 + k * 0.3;
        hb.add(new THREE.ConeGeometry(0.045, 0.12, 4), hc, Math.sin(a) * 0.17, 0.06 - Math.abs(a) * 0.02, -Math.cos(a) * 0.15, Math.PI - 0.5, 0, -a * 0.6);
      }
      for (let k = 0; k < 7; k++) hb.add(new THREE.ConeGeometry(0.05, 0.1, 4), hc, Math.cos(k * 0.9) * 0.12, 0.14, Math.sin(k * 0.9) * 0.12 + 0.03, Math.cos(k * 0.9) * 0.6, 0, -Math.sin(k * 0.9) * 0.6);   // 정수리에서 삐친 머리
      hb.add(new THREE.SphereGeometry(0.06, 8, 6), hc, 0, -0.03, 0.17);
      hb.add(new THREE.BoxGeometry(0.075, 0.2, 0.06), hc, 0, -0.17, 0.19, -0.1);
      hb.add(new THREE.BoxGeometry(0.065, 0.2, 0.052), hc, 0, -0.36, 0.2, -0.08);
      hb.add(new THREE.BoxGeometry(0.075, 0.12, 0.016), 0x1c1a19, 0, -0.5, 0.215);   // 검은 댕기(총각)
      hb.add(new THREE.BoxGeometry(0.03, 0.09, 0.014), 0x1c1a19, -0.035, -0.58, 0.215, 0, 0, 0.3);
      hb.add(new THREE.BoxGeometry(0.03, 0.09, 0.014), 0x1c1a19, 0.035, -0.58, 0.215, 0, 0, -0.3);
      break;
    }
    case 'paeraengi':                                                                 // 패랭이(대오리로 엮은 갓, 장사꾼·일꾼)
      cap();
      hb.add(new THREE.CylinderGeometry(0.28, 0.28, 0.014, 12), 0xc9a85a, 0, 0.11, 0);
      hb.add(new THREE.CylinderGeometry(0.1, 0.16, 0.16, 9), 0xc9a85a, 0, 0.19, 0);
      hb.add(new THREE.CylinderGeometry(0.162, 0.162, 0.03, 9), 0x2b2420, 0, 0.13, 0);   // 띠
      break;
    case 'bobusang':                                                                  // 보부상 패랭이: 위에 큰 목화송이를 얹는다
      cap();
      hb.add(new THREE.CylinderGeometry(0.28, 0.28, 0.014, 12), 0xc9a85a, 0, 0.11, 0);
      hb.add(new THREE.CylinderGeometry(0.1, 0.16, 0.16, 9), 0xc9a85a, 0, 0.19, 0);
      hb.add(new THREE.CylinderGeometry(0.162, 0.162, 0.03, 9), 0x2b2420, 0, 0.13, 0);
      for (let k = 0; k < 5; k++) hb.add(new THREE.SphereGeometry(0.05, 6, 5), 0xfbf7ec, 0.1 + Math.cos(k * 1.26) * 0.035, 0.26 + (k % 2) * 0.02, -0.02 + Math.sin(k * 1.26) * 0.035);   // 목화송이(오른쪽 앞)
      break;
    case 'jangot': {                                                                  // 장옷: 초록 겉감을 머리부터 덮어쓰고 이마 위에 흰 천(동정 자리), 앞을 연다
      const J = L.top;
      hb.add(new THREE.SphereGeometry(0.2, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), J, 0, 0.01, 0.02, 0.55);
      hb.add(new THREE.CylinderGeometry(0.2, 0.205, 0.05, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8), 0xfbf7ec, 0, 0.1, 0.0, 0.35);   // 이마 위 흰 천
      break;
    }
    case 'sseugae': {                                                                 // 쓰개치마: 치마허리로 얼굴 둘레를 감싸고, 주름이 머리 위로 볼록
      const C = 0xf6f2ea;
      hb.add(new THREE.SphereGeometry(0.215, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.6), C, 0, 0.03, 0.02, 0.5);
      hb.add(new THREE.SphereGeometry(0.13, 9, 6).scale(1, 0.6, 1), C, 0, 0.19, 0.05);              // 머리 위로 볼록한 주름
      hb.add(new THREE.TorusGeometry(0.17, 0.014, 4, 16, Math.PI * 1.3), 0xfbf7ec, 0, -0.01, -0.02, 0, 0, Math.PI * 1.35);   // 얼굴을 두른 치마허리
      break;
    }
    case 'misabo':                                                                    // 미사보: 흰 레이스 천을 정수리에서 어깨까지 덮어쓴다
      hb.add(new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), 0x9a948a, 0, 0.005, 0, 0.3);   // 희끗한 머리
      hb.add(new THREE.SphereGeometry(0.205, 11, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), 0xfbf7ec, 0, 0.0, 0.03, 0.75);
      hb.add(new THREE.CylinderGeometry(0.19, 0.25, 0.2, 11, 1, true, Math.PI * 1.32, Math.PI * 1.36), 0xfbf7ec, 0, -0.17, 0.04);   // 어깨로 흘러내린 자락(얼굴 앞은 연다 — 원통 각 π 가 앞)
      break;
    case 'ballcap':                                                                   // 챙 모자
      cap();
      hb.add(new THREE.SphereGeometry(0.188, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), 0xffc21a, 0, 0.015, 0, 0.15);
      hb.add(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 10, 1, false, Math.PI * 0.5, Math.PI).scale(1, 1, 1.3), 0xffc21a, 0, 0.075, -0.13, 0.12);   // 앞챙
      break;
    case 'beanie':                                                                    // 털모자
      cap();
      hb.add(new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.48), 0xd9344c, 0, 0.03, 0, 0.12);
      hb.add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 11), 0xb02a3c, 0, 0.04, 0, 0.12);
      hb.add(new THREE.SphereGeometry(0.045, 6, 5), 0xfbf7ec, 0, 0.22, 0.02);
      break;
    case 'curls': {                                                                   // 짧은 곱슬머리
      const hc = L.hair ?? HAIR;
      for (let k = 0; k < 14; k++) {
        const a = k * 0.9, b = 0.25 + (k % 4) * 0.28;
        hb.add(new THREE.SphereGeometry(0.055, 6, 4), hc, Math.cos(a) * Math.sin(b) * 0.16, Math.cos(b) * 0.16 + 0.02, Math.sin(a) * Math.sin(b) * 0.16 + 0.02);
      }
      break;
    }
    case 'bob': {                                                                     // 단발머리
      const hc = L.hair ?? HAIR;
      hb.add(new THREE.SphereGeometry(0.19, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), hc, 0, 0.01, 0.01, 0.3);
      hb.add(new THREE.CylinderGeometry(0.19, 0.2, 0.17, 11, 1, true, Math.PI * 1.3, Math.PI * 1.4), hc, 0, -0.06, 0.02);   // 얼굴 앞(원통 각 π)은 연다
      break;
    }
    case 'long':                                                                      // 길게 늘어뜨린 머리(천사)
      cap();
      {
        const hc = def.id === 'guardian' ? HAIR : 0x8a6a3a;
        hb.add(new THREE.CylinderGeometry(0.15, 0.085, 0.46, 9).scale(1, 1, 0.4), hc, 0, -0.17, 0.14, -0.06);   // 뒷머리: 어깨 아래까지 부드럽게 좁아지는 한 갈래(상자 아님)
        hb.add(new THREE.BoxGeometry(0.035, 0.22, 0.05), hc, -0.155, -0.08, 0.02);              // 귀 옆으로 내려온 머리카락
        hb.add(new THREE.BoxGeometry(0.035, 0.22, 0.05), hc, 0.155, -0.08, 0.02);
      }
      break;
    default:
      cap();
  }
  // ── 얼굴(사장님 2026-11-28: 「눈과 입을 그려줘 — 자연스러운 얼굴로」): 한지 인형의 둥근 머리 앞에 눈 · 눈썹 · 입 · 볼을 작게 붙인다(부품 몇 개를 머리와 같은 덩어리로 합쳐 그리기 호출은 늘지 않는다) ──
  {
    const R = 0.163, EYE = 0x2a1f1a, BROW = 0x3a2c22, LIP = 0x9a4f45, BLUSH = 0xeab5a2;
    // 머리 앞쪽 (x, y) 지점에 표면을 따라 붙이는 자리·기울기
    const onHead = (x: number, y: number, out = 0) => {
      const z = -Math.sqrt(Math.max(0.0001, R * R - x * x - y * y)) - out;
      return { x, y, z, rx: Math.asin(Math.max(-1, Math.min(1, y / R))), ry: -Math.asin(Math.max(-1, Math.min(1, x / R))) };
    };
    for (const sx of [-1, 1]) {
      const e = onHead(sx * 0.058, 0.004, 0.003);
      hb.add(new THREE.SphereGeometry(0.017, 8, 6).scale(0.82, 1.3, 0.5), EYE, e.x, e.y, e.z, e.rx, e.ry, 0);          // 눈: 세로로 살짝 긴 타원
      const hl = onHead(sx * 0.058 + 0.005, 0.014, 0.008);
      hb.add(new THREE.SphereGeometry(0.0055, 5, 4), 0xffffff, hl.x, hl.y, hl.z);                                            // 눈빛(작은 흰 점)
      const b = onHead(sx * 0.06, 0.047, 0.002);
      hb.add(new THREE.BoxGeometry(0.036, 0.0065, 0.006), BROW, b.x, b.y, b.z, b.rx, b.ry, sx * -0.14);                    // 눈썹: 바깥이 살짝 내려간다
      const c = onHead(sx * 0.098, -0.034, 0.001);
      hb.add(new THREE.SphereGeometry(0.02, 7, 5).scale(1, 0.7, 0.28), BLUSH, c.x, c.y, c.z, c.rx, c.ry, 0);                // 볼 홍조
    }
    const m = onHead(0, -0.062, 0.002);
    hb.add(new THREE.TorusGeometry(0.03, 0.0048, 4, 9, Math.PI), LIP, m.x, m.y + 0.012, m.z, m.rx, m.ry, Math.PI);          // 입: 은은한 미소(∪)
  }
  if (L.beard !== undefined) {                                                        // 수염: 턱 아래로 늘어진 한 갈래 + 콧수염
    hb.add(new THREE.ConeGeometry(0.05, 0.16, 6).scale(1, 1, 0.6), L.beard, 0, -0.19, -0.12, Math.PI + 0.25);
    hb.add(new THREE.BoxGeometry(0.075, 0.01, 0.01), L.beard, 0, -0.04, -0.163);
  }
  head.add(hb.mesh()!);

  // ── 팔: 납작하게 접은 소매. 어깨(회전) → 벌림(고정) → 팔꿈치 → 손 ──
  const SPREAD = man ? 0.5 : 0.44;
  const sleeve = (rTop: number, rBot: number, len: number) => new THREE.CylinderGeometry(rTop, rBot, len, 6).scale(1, 1, 0.5);
  const stripes = [0xd9344c, 0xffd23a, 0x2f6fcf, 0x3fae5a];   // 색동: 오방색 계열(홍·황·청·녹)
  const cuffHex = L.child || L.hat === 'jangot' ? 0xfbf7ec : L.top === 0x232327 || L.top === 0x2b2a2e ? 0x232327 : 0xfbf7ec;
  const arm = (s: number) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.165, 1.07, 0); body.add(sh);
    const spread = new THREE.Group(); spread.rotation.z = s * SPREAD; sh.add(spread);
    const up = new Batch();
    if (((L.child && !L.plain) || L.saek) && !L.wings) stripes.slice(0, 2).forEach((c, i) => up.add(sleeve(0.045 + i * 0.011, 0.045 + (i + 1) * 0.011, 0.075), c, 0, -0.04 - i * 0.075, 0));   // 색동
    else up.add(sleeve(0.045, 0.068, 0.16), L.top, 0, -0.08, 0);
    spread.add(up.mesh()!);
    const el = new THREE.Group(); el.position.set(0, -0.16, 0); spread.add(el);
    const lo = new Batch();
    if (((L.child && !L.plain) || L.saek) && !L.wings) stripes.slice(2).forEach((c, i) => lo.add(sleeve(0.067 + i * 0.011, 0.067 + (i + 1) * 0.011, 0.075), c, 0, -0.035 - i * 0.075, 0));
    else lo.add(sleeve(0.068, 0.092, 0.14), L.top, 0, -0.07, 0);
    lo.add(sleeve(0.094, 0.097, 0.04), cuffHex, 0, -0.16, 0);                       // 끝동
    lo.add(new THREE.SphereGeometry(0.034, 7, 5), SKIN, 0, -0.21, 0);               // 손
    el.add(lo.mesh()!);
    const hand = new THREE.Object3D(); hand.position.set(0, -0.23, 0); el.add(hand);
    return { sh, el, hand };
  };
  const aL = arm(-1), aR = arm(1);

  // 오른손에 든 것 — 사장님 2026-11-24: 지팡이·풍선·막대기 등 아무것도 들지 않는다. 그래서 만들지 않는다(L.hold 는 쓰지 않음).
  if (HOLD_ITEMS && L.hold) {
    const g = new THREE.Group(); g.position.set(0, -0.21, 0); g.rotation.z = -SPREAD; aR.el.add(g);
    const h = new Batch();
    switch (L.hold) {
      case 'rosary':
        h.add(new THREE.TorusGeometry(0.05, 0.007, 5, 16), 0x4e3524, 0, -0.05, 0);
        h.add(new THREE.BoxGeometry(0.01, 0.06, 0.008), 0x4e3524, 0, -0.14, 0);
        h.add(new THREE.BoxGeometry(0.035, 0.01, 0.008), 0x4e3524, 0, -0.13, 0);
        break;
      case 'flower':
        h.add(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), 0x5a7a4a, 0, 0.08, 0);
        h.add(new THREE.ConeGeometry(0.05, 0.09, 6), 0xfbf7ec, 0, 0.22, 0, Math.PI);
        break;
      case 'book':
        h.add(new THREE.BoxGeometry(0.11, 0.15, 0.03), 0x6a2f2a, 0, -0.02, -0.03);
        h.add(new THREE.BoxGeometry(0.012, 0.07, 0.004), 0xc9a85a, 0, -0.01, -0.047);
        h.add(new THREE.BoxGeometry(0.04, 0.012, 0.004), 0xc9a85a, 0, 0.005, -0.047);
        break;
      case 'candle':
        h.add(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 7), 0xfbf7ec, 0, 0.06, 0);
        h.add(new THREE.ConeGeometry(0.018, 0.05, 6), 0xffb040, 0, 0.17, 0);
        break;
      case 'staff':
        h.add(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 5), 0x6a4a2e, 0, 0.32, 0);
        break;
      case 'cane':
        h.add(new THREE.CylinderGeometry(0.013, 0.013, 0.82, 5), 0x4e3524, 0, -0.38, 0);
        break;
      case 'sword':                                                                   // 한지로 접은 칼
        h.add(new THREE.BoxGeometry(0.03, 0.62, 0.008), 0xe8e2d4, 0, 0.36, 0);
        h.add(new THREE.BoxGeometry(0.13, 0.02, 0.02), 0xc9a85a, 0, 0.05, 0);
        break;
      case 'flag':
        h.add(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4), 0x6a4a2e, 0, 0.16, 0);
        h.add(new THREE.BoxGeometry(0.16, 0.11, 0.004), 0xfbf7ec, 0.08, 0.31, 0);
        break;
      case 'horn':
        h.add(new THREE.ConeGeometry(0.035, 0.24, 8, 1, true), 0xc9a85a, 0, 0.1, -0.03, 0.4);
        break;
    }
    const m = h.mesh(); if (m) g.add(m);
  }

  // 천사만 가는 빛고리(머리 뒤 위). 그리기 1번
  let halo: THREE.Object3D | undefined;
  if (def.angel) {
    halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
    halo.position.set(0, 1.56, 0.08);
    body.add(halo);
  }

  return { root, body, halo, legL, legR, kneeL, kneeR, wheels, seated: L.wheel ? 1 : 0, armL: aL.sh, armR: aR.sh, elbowL: aL.el, elbowR: aR.el, handL: aL.hand, handR: aR.hand, head, wingL, wingR, def, phase: Math.random() * 6, idle: Math.random() * 10 };
}
