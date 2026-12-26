import type { ButtonGlyph, ButtonSpot } from '@/shared/lib/install-guide';

/**
 * 「이 단추를 누르세요」를 휴대폰 그림 위에 동그라미로 짚어 준다 (2026-12-26).
 *
 * 글만으로는 「오른쪽 아래 ≡」가 어디인지 어르신이 찾기 어렵다는 지적에서 나왔다.
 * 실제 앱 화면을 베끼지 않고 단순한 휴대폰 틀 + 단추 모양만 그린다(다른 회사 화면 캡처는 쓰지 않는다).
 * 글 안내가 같은 내용을 담고 있으므로 그림은 보조다 — 스크린리더에서는 숨긴다.
 */
const SPOT_XY: Record<ButtonSpot, { x: number; y: number }> = {
  'top-right': { x: 102, y: 34 },
  'top-share': { x: 86, y: 34 },
  'bottom-right': { x: 102, y: 176 },
  'bottom-center': { x: 64, y: 176 },
};

function Glyph({ glyph, x, y }: { glyph: ButtonGlyph; x: number; y: number }) {
  const stroke = { stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const };
  switch (glyph) {
    case 'dots-vertical':
      return (
        <g fill="currentColor">
          <circle cx={x} cy={y - 5} r={1.9} />
          <circle cx={x} cy={y} r={1.9} />
          <circle cx={x} cy={y + 5} r={1.9} />
        </g>
      );
    case 'dots-horizontal':
      return (
        <g fill="currentColor">
          <circle cx={x - 5} cy={y} r={1.9} />
          <circle cx={x} cy={y} r={1.9} />
          <circle cx={x + 5} cy={y} r={1.9} />
        </g>
      );
    case 'lines':
      return (
        <g {...stroke}>
          <line x1={x - 6} y1={y - 5} x2={x + 6} y2={y - 5} />
          <line x1={x - 6} y1={y} x2={x + 6} y2={y} />
          <line x1={x - 6} y1={y + 5} x2={x + 6} y2={y + 5} />
        </g>
      );
    case 'share':
      return (
        <g {...stroke} fill="none" strokeLinejoin="round">
          <path d={`M${x - 5} ${y - 1} v7 h10 v-7`} />
          <line x1={x} y1={y + 2} x2={x} y2={y - 8} />
          <path d={`M${x - 3.5} ${y - 5} L${x} ${y - 8.5} L${x + 3.5} ${y - 5}`} />
        </g>
      );
  }
}

export function InstallSpotIllustration({
  at,
  glyph,
  hereLabel,
}: {
  at: ButtonSpot;
  glyph: ButtonGlyph;
  hereLabel: string;
}) {
  const { x, y } = SPOT_XY[at];
  const top = y < 100;
  // 「여기」 말풍선은 동그라미 안쪽(화면 가운데 쪽)에 둔다 — 틀 밖으로 나가지 않게
  const labelY = top ? y + 30 : y - 26;
  return (
    <svg
      viewBox="0 0 128 210"
      className="h-auto w-28 shrink-0 text-app-text"
      aria-hidden
      data-testid="install-spot"
      data-spot={at}
      data-glyph={glyph}
    >
      {/* 휴대폰 틀 */}
      <rect
        x="4"
        y="4"
        width="120"
        height="202"
        rx="16"
        fill="white"
        stroke="currentColor"
        strokeWidth="3"
      />
      {/* 위 주소창 줄 */}
      <rect x="10" y="22" width="108" height="24" rx="6" fill="#eef2f7" />
      <rect x="16" y="30" width="56" height="8" rx="4" fill="#cbd5e1" />
      {/* 본문 자리 */}
      <rect x="14" y="58" width="100" height="10" rx="4" fill="#e2e8f0" />
      <rect x="14" y="76" width="84" height="10" rx="4" fill="#e2e8f0" />
      <rect x="14" y="94" width="92" height="10" rx="4" fill="#e2e8f0" />
      <rect x="14" y="112" width="70" height="10" rx="4" fill="#e2e8f0" />
      {/* 아래 단추 줄 */}
      <rect x="10" y="164" width="108" height="24" rx="6" fill="#eef2f7" />
      {/* 짚어 줄 단추 */}
      <circle cx={x} cy={y} r="15" fill="#fde68a" className="motion-safe:animate-pulse" />
      <circle cx={x} cy={y} r="15" fill="none" stroke="#d97706" strokeWidth="3" />
      <Glyph glyph={glyph} x={x} y={y} />
      {/* 「여기」 표시 */}
      <g>
        <rect
          x={Math.min(Math.max(x - 22, 8), 76)}
          y={labelY - 11}
          width="44"
          height="20"
          rx="10"
          fill="#d97706"
        />
        <text
          x={Math.min(Math.max(x, 30), 98)}
          y={labelY + 3.5}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="white"
        >
          {hereLabel}
        </text>
      </g>
    </svg>
  );
}
