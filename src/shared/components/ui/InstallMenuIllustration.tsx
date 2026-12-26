// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
/**
 * 네이버 앱에서 ═ 를 누르면 아래에서 올라오는 메뉴 — 둘째 그림 (2026-12-26 사장님 폰 화면 기준).
 * 위 칸 네 개(화면 캡처·Keep·공유·열린 페이지) 아래 목록의 둘째 줄 ⊕ 「홈 화면에 추가」를 짚는다
 * (첫째 줄은 ☆ 「즐겨찾기 저장」). 실제 화면을 베끼지 않고 자리만 단순하게 그린다. 글 단계가 같은 내용이라 aria-hidden.
 */
export function InstallMenuIllustration({ hereLabel }: { hereLabel: string }) {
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
      {row(110, 50)}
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
      <rect x={36} y={127} width={52} height={8} rx={4} fill="currentColor" opacity="0.75" />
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
