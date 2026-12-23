import type { QuizLevel, QuizSource } from './holy-quiz';
import { CBCK_PAGES } from './holy-quiz-learn-kit';

const { saint, shrine, info } = CBCK_PAGES;

/**
 * 기존 100문항의 난이도(2026-12-20 배정). 1 새내기 · 2 순례자 · 3 길벗 · 4 이야기꾼.
 * 기준: 1 = 한국 교회 이야기를 처음 듣는 사람도 짐작할 수 있는 것, 4 = 연도·숫자·세부 인물처럼 따로 외워야 아는 것.
 */
export const LEVEL_OF: Record<string, QuizLevel> = {
  'yi-seung-hun': 1, 'first-priest': 1, saenamteo: 1, 'raphael-ship': 1, jinsan: 3, sinyu: 2,
  imbert: 2, byeongin: 1, 'canonization-1984': 1, 'beatification-2014': 2, grammont: 3, 'peter-meaning': 2,
  'yi-byeok': 4, 'jugyo-yoji': 2, 'leo-xii': 4, 'vicariate-1831': 3, 'imbert-surrender': 3, 'yu-daecheol': 2,
  'yu-jingil': 3, 'yun-seondo': 3, 'first-executed': 2, 'kang-wansuk': 4, 'zhou-wenmo': 2, baeron: 2,
  'silk-letter': 4, solmoe: 1, mirinae: 1, 'maubant-students': 3, 'choe-yangeop': 2, 'byeongo-count': 4,
  sunwido: 4, 'pius-xi': 4, 'paul-vi': 4, 'korean-saints': 3, 'feast-day': 3, 'byeongin-yangyo': 1,
  seosomun: 3, 'nam-proposal': 3, ogajaktongbeop: 4, chonam: 3, 'film-fiery-priest': 1, 'jp2-sorokdo': 1,
  jamdubong: 3, coste: 4, 'francis-solmoe': 2, 'mirinae-meaning': 1, 'film-taegukgi': 3, 'jp2-1989': 3,
  jonghyeon: 3, yeosutgol: 3, 'francis-haemi-closing': 2, 'gyesan-wedding': 3, 'seosomun-44': 4,
  'film-fiery-priest-2': 3, 'haemi-international': 3, 'jeong-gyu-ha': 4, galmaemot: 2, 'wyd-lisbon': 3,
  ointment: 4, 'unesco-2021': 1, 'francis-seosomun': 3, 'solmoe-meaning': 1, jeondong: 3, 'jp2-gwangju': 4,
  'film-birth': 1, 'baeron-name': 3, 'jeoldusan-1967': 4, 'francis-daejeon': 2, 'first-cardinal': 1, nabawi: 3,
  'seoul-pilgrim-route': 3, 'virgin-couple': 4, sinri: 3, 'kim-statue-vatican': 3, 'francis-myeongdong': 2,
  juksan: 4, yongsu: 3, 'wyd-manila': 4, 'st-joseph-seminary': 4, 'kim-statue-dress': 3, 'francis-kkottongnae': 3,
  'jeong-nanju': 3, 'film-tangerines': 2, jinjiahang: 4, 'solmoe-4gen': 3, 'non-rome-canonization': 3,
  'martyrs-month': 1, 'yakhyeon-ordination': 4, 'francis-soul': 1, 'film-beyond-mountain': 3, 'galmaemot-why': 3,
  'martyrs-feast-0920': 3, 'jp2-analects': 4, 'rain-kim-wedding': 2, 'yuna-stella': 1, tonj: 1, 'first-prefect': 3,
  'an-jung-geun': 1, 'kim-dae-jung': 2, 'film-tangerines-gasil': 4,
};

/**
 * 기존 문항 가운데 공식 누리집(한국천주교주교회의 시복시성주교특별위원회)에서 사실을 다시 확인한 것의 출처(2026-12-20).
 * 여기에 없는 기존 문항은 아직 공식 출처 대조를 마치지 않은 것이다 — 퀴즈-배움-근거.md 「기존 100문항 점검」 참고.
 */
export const SOURCES_OF: Record<string, QuizSource[]> = {
  'yi-seung-hun': [shrine(71, '주교좌 명동대성당')],
  'first-priest': [saint(1)],
  saenamteo: [saint(1), shrine(75, '새남터 기념성당')],
  imbert: [saint(32)],
  'canonization-1984': [info('103-Saints/Timeline/3', '103위 성인 연표 · 103위 복자 시성')],
  'beatification-2014': [info('124-Martyrs/Info', '124위 복자 개요')],
  'yu-daecheol': [saint(48)],
  'yu-jingil': [saint(35)],
  'korean-saints': [info('103-Saints', '103위 성인 약전 목록')],
  'feast-day': [info('124-Martyrs/Info', '124위 복자 개요')],
  seosomun: [saint(85)],
  'nam-proposal': [saint(85)],
  jamdubong: [shrine(73, '절두산 순교 성지')],
  jonghyeon: [shrine(71, '주교좌 명동대성당')],
  galmaemot: [shrine(68, '갈매못 성지')],
  'galmaemot-why': [shrine(68, '갈매못 성지')],
  'seosomun-44': [shrine(76, '서소문 밖 순교 성지'), info('103-Saints', '103위 성인 약전 목록')],
  'non-rome-canonization': [info('103-Saints/Timeline/3', '103위 성인 연표 · 103위 복자 시성')],
  'raphael-ship': [shrine(96, '용수 성지')],
  yongsu: [shrine(96, '용수 성지')],
  jinjiahang: [shrine(96, '용수 성지')],
  'solmoe-4gen': [shrine(90, '솔뫼 성지')],
  'solmoe-meaning': [shrine(90, '솔뫼 성지')],
  'jeong-nanju': [shrine(95, '대정 성지')],
  'byeongo-count': [info('103-Saints', '103위 성인 약전 목록')],
};
