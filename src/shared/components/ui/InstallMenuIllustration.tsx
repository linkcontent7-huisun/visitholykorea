// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
/**
 * 네이버 앱에서 ═ 를 누르면 아래에서 올라오는 메뉴 — 둘째 그림 (2026-12-26 사장님 폰 화면 기준).
 * 위 칸 네 개(화면 캡처·Keep·공유·열린 페이지) 아래 목록의 둘째 줄 ⊕ 「홈 화면에 추가」를 짚는다
 * (첫째 줄은 ☆ 「즐겨찾기 저장」). 실제 화면을 베끼지 않고 자리만 단순하게 그린다. 글 단계가 같은 내용이라 aria-hidden.
 * 3차(2026-12-27 사장님 폰 지적, 이 부분만 허락받아 고침): 노란 줄이 검은 막대만 있어 무엇을 누르는지
 * 몰랐다 → 노란 줄에 «홈 화면에 추가», 별 줄에 «즐겨찾기 저장» 글자를 쓴다(고른 언어로).
 */

/** 글자 폭 어림 — 한글·한자는 1em, 그 밖은 0.56em */
function widthEm(text: string): number {
  let em = 0;
  for (const ch of text)
    em += /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u4e00-\u9fff]/.test(ch) ? 1 : 0.56;
  return Math.max(em, 1);
}

/**
 * 칸(room) 안에 들어가게 글자 크기를 정하고, 너무 작아지면(외국어처럼 긴 말) 두 줄로 나눈다.
 * 한국어 「홈 화면에 추가」는 한 줄 그대로, 「Añadir a pantalla de inicio」 같은 말은 두 줄.
 */
function layoutLabel(text: string, room: number, max: number) {
  const one = Math.min(max, room / widthEm(text));
  const words = text.split(' ');
  if (one >= max * 0.8 || words.length < 2) return { lines: [text], size: one };
  let best = { lines: [text], size: one };
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const size = Math.min(max * 0.85, room / Math.max(widthEm(a), widthEm(b)));
    if (size > best.size) best = { lines: [a, b], size };
  }
  return best;
}

function Label({
  text,
  x,
  y,
  room,
  max,
  testId,
  ...style
}: {
  text: string;
  x: number;
  y: number;
  room: number;
  max: number;
  testId: string;
  fill: string;
  fontWeight?: string;
}) {
  const { lines, size } = layoutLabel(text, room, max);
  // 두 줄이면 가운데(y)를 기준으로 위아래로 나눈다
  const top = lines.length === 1 ? y + size * 0.35 : y - size * 0.15;
  return (
    <text x={x} y={top} fontSize={size} data-testid={testId} {...style}>
      {lines.map((line, i) => (
        <tspan key={line} x={x} dy={i === 0 ? 0 : size * 1.05}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export function InstallMenuIllustration({
  hereLabel,
  addLabel,
  bookmarkLabel,
}: {
  hereLabel: string;
  /** 노란 줄 글자 — 「홈 화면에 추가」 */
  addLabel: string;
  /** 별 줄 글자 — 「즐겨찾기 저장」 */
  bookmarkLabel: string;
}) {
  const row = (y: number, w: number) => (
    <rect x={36} y={y - 4} width={w} height={8} rx={4} fill="#cbd5e1" />
  );
  return (
    <svg
      viewBox="0 0 128 210"
      className="h-auto w-28 shrink-0 text-app-text"
      aria-hidden
      data-testid="install-menu"
    >
      <rect
        x="4"
        y="4"
        width="120"
        height="202"
        rx="16"
        fill="#e2e8f0"
        stroke="currentColor"
        strokeWidth="3"
      />
      {/* 아래에서 올라온 메뉴 */}
      <path
        d="M6 64 Q6 56 14 56 H114 Q122 56 122 64 V190 Q122 204 108 204 H20 Q6 204 6 190 Z"
        fill="white"
      />
      <rect x="54" y="61" width="20" height="3" rx="1.5" fill="#cbd5e1" />
      {/* 위 칸 네 개 */}
      {[12, 39, 66, 93].map((x) => (
        <rect key={x} x={x} y={70} width={23} height={22} rx={5} fill="#f1f5f9" />
      ))}
      {/* 1줄: ☆ 즐겨찾기 저장 */}
      <path
        d="M22 103 l2.2 4.6 5 .6 -3.7 3.4 1 5 -4.5 -2.5 -4.5 2.5 1 -5 -3.7 -3.4 5 -.6 z"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Label
        text={bookmarkLabel}
        x={34}
        y={110}
        room={84}
        max={10}
        fill="#64748b"
        testId="install-menu-bookmark"
      />
      {/* 2줄: ⊕ 홈 화면에 추가 — 짚는 곳 */}
      <rect
        x="9"
        y="120"
        width="110"
        height="22"
        rx="6"
        fill="#fde68a"
        className="motion-safe:animate-pulse"
      />
      <rect
        x="9"
        y="120"
        width="110"
        height="22"
        rx="6"
        fill="none"
        stroke="#d97706"
        strokeWidth="2.5"
      />
      <rect
        x="16"
        y="125"
        width="12"
        height="12"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M22 128 v6 M19 131 h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <Label
        text={addLabel}
        x={34}
        y={131}
        room={82}
        max={11}
        fill="currentColor"
        fontWeight="700"
        testId="install-menu-add"
      />
      {/* 나머지 줄 */}
      {row(156, 40)}
      {row(174, 46)}
      <rect x="15" y="152" width="12" height="8" rx="2" fill="#e2e8f0" />
      <rect x="15" y="170" width="12" height="8" rx="2" fill="#e2e8f0" />
      {/* 「여기」 */}
      <rect x="76" y="146" width="44" height="20" rx="10" fill="#d97706" />
      <text x="98" y="159.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="white">
        {hereLabel}
      </text>
    </svg>
  );
}
