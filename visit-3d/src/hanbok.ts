// 한복 단계 — 포인트를 쌓으면 한복이 바뀌고 장식이 하나씩 자동으로 붙는다(2026-12-21 사장님 확정안 «권장안대로»).
//  · 엄마·아빠·여자아이 캐릭터만 해당(그 외는 원래 차림). 묵주는 넣지 않는다.
//  · 포인트는 이 브라우저에 오래 쌓는다(localStorage). 화면의 «⭐ 포인트»(points.ts, 탭 안에서만)는 그대로, 거기서 오른 만큼 여기에도 더한다.
//  · 다른 순례자 화면에는 내 한복 단계가 전해지지 않는다(별명에 캐릭터 번호만 있음) — 내 화면에서만 바뀐다.
const KEY = 'vhk.hanbok.v1';
export const HANBOK_IDS = ['mom', 'dad', 'girl'];
/** 단계 문턱(누적 포인트) — 제안값. 한 번 순례(약 300점)면 3단계 */
export const HANBOK_POINTS = [0, 100, 300, 600, 1000, 1600];
export const HANBOK_NAMES: Record<string, string[]> = {
  mom: ['소색 저고리 · 쪽빛 치마', '쪽머리와 비녀', '노리개', '복주머니', '장옷과 배자', '화관과 겹 노리개'],
  dad: ['소색 두루마기', '갓', '술띠', '염낭(복주머니)', '쾌자와 갓끈 구슬', '정자관과 십자가 패'],
  girl: ['소색 저고리 · 쪽빛 치마', '댕기', '색동 소매', '복주머니', '배자', '화관과 노리개'],
};
export const isHanbokId = (id: string) => HANBOK_IDS.includes(id);
export const tierOfPoints = (p: number) => HANBOK_POINTS.reduce((t, v, i) => (p >= v ? i : t), 0);

export class HanbokLife {
  total = 0;
  constructor() { try { const n = Number(localStorage.getItem(KEY)); if (Number.isFinite(n) && n > 0) this.total = Math.min(n | 0, 100000); } catch { /* 저장소 없음 — 이번 화면에서만 */ } }
  get tier() { return tierOfPoints(this.total); }
  /** 포인트를 더하고, 단계가 올랐으면 새 단계를, 아니면 -1 */
  add(gained: number): number {
    const before = this.tier;
    this.total = Math.min(100000, this.total + Math.max(0, gained | 0));
    try { localStorage.setItem(KEY, String(this.total)); } catch { /* 무시 */ }
    return this.tier > before ? this.tier : -1;
  }
}
