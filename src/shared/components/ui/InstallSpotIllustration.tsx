// 🔒 2026-12-27 사장님 지시: 「홈 화면 추가」 코드는 사장님 허락 없이 고치지 않는다. 이유·지킴이 시험은 docs/40-knowledge/보호-목록.md
import type { ButtonGlyph, ButtonSpot, ToolbarKind } from '@/shared/lib/install-guide';

/**
 * 「이 단추를 누르세요」를 휴대폰 그림 위에 동그라미로 짚어 준다 (2026-12-26).
 *
 * 글만으로는 「오른쪽 아래 ≡」가 어디인지 어르신이 찾기 어렵다는 지적에서 나왔다.
 * 2차(같은 날 사장님 폰): 네이버 앱은 우리 사이트의 하단 탭 «더보기»(≡) **바로 아래**에 네이버 막대
 * (N · 뒤로 · 앞으로 · 검색 · 새로고침 · ═)가 따로 있다. 1차 그림은 막대 없이 ≡ 하나만 그려 사장님이
 * 우리 «더보기»를 눌렀다. 그래서 아래쪽 단추는 **브라우저 막대 한 줄을 통째로** 그리고 그 맨 오른쪽을 짚는다.
 * 실제 앱 화면을 베끼지 않고 단순한 모양만 그린다. 글 안내가 같은 내용을 담으므로 스크린리더에서는 숨긴다.
 */
const SPOT_XY: Record<ButtonSpot, { x: number; y: number }> = {
  'top-right': { x: 102, y: 34 },
  'top-share': { x: 86, y: 34 },
  'bottom-right': { x: 106, y: 184 },
  'bottom-center': { x: 64, y: 184 },
};

const INK = { stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const };
const MUTED = { ...INK, stroke: '#94a3b8', strokeWidth: 2 };

function Glyph({ glyph, x, y }: { glyph: ButtonGlyph; x: number; y: number }) {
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
        <g {...INK}>
          <line x1={x - 6} y1={y - 5} x2={x + 6} y2={y - 5} />
          <line x1={x - 6} y1={y} x2={x + 6} y2={y} />
          <line x1={x - 6} y1={y + 5} x2={x + 6} y2={y + 5} />
        </g>
      );
    case 'lines-two':
      return (
        <g {...INK}>
          <line x1={x - 6} y1={y - 3} x2={x + 6} y2={y - 3} />
          <line x1={x - 6} y1={y + 3} x2={x + 6} y2={y + 3} />
        </g>
      );
    case 'share':
      return (
        <g {...INK} fill="none" strokeLinejoin="round">
          <path d={`M${x - 5} ${y - 1} v7 h10 v-7`} />
          <line x1={x} y1={y + 2} x2={x} y2={y - 8} />
          <path d={`M${x - 3.5} ${y - 5} L${x} ${y - 8.5} L${x + 3.5} ${y - 5}`} />
        </g>
      );
  }
}

/** 아래 막대의 나머지 단추들 — 회색으로, 「이 줄」이라는 걸 알아보게만 */
function ToolbarIcons({ kind, y }: { kind: ToolbarKind; y: number }) {
  const back = (x: number) => <path d={`M${x + 3} ${y - 5} L${x - 2} ${y} L${x + 3} ${y + 5}`} />;
  const fwd = (x: number) => <path d={`M${x - 3} ${y - 5} L${x + 2} ${y} L${x - 3} ${y + 5}`} />;
  if (kind === 'naver') {
    return (
      <g {...MUTED} fill="none" strokeLinejoin="round" data-toolbar="naver">
        {/* N 상자 */}
        <rect x={10} y={y - 6} width={12} height={12} rx={2} />
        <path d={`M13 ${y + 3} V${y - 3} L19 ${y + 3} V${y - 3}`} />
        {back(31)}
        {fwd(45)}
        {/* 검색 */}
        <circle cx={58} cy={y - 1} r={4} />
        <line x1={61} y1={y + 2} x2={64} y2={y + 5} />
        {/* 새로고침 */}
        <path d={`M79 ${y - 3} A5 5 0 1 0 80 ${y + 2}`} />
        <path d={`M76 ${y - 5} L79 ${y - 3} L77 ${y}`} />
      </g>
    );
  }
  if (kind === 'safari') {
    return (
      <g {...MUTED} fill="none" data-toolbar="safari">
        {back(18)}
        <rect x={32} y={y - 7} width={56} height={14} rx={7} />
      </g>
    );
  }
  // 삼성 인터넷·카카오톡·옛 사파리: 뒤로·앞으로·집·네모
  return (
    <g {...MUTED} fill="none" strokeLinejoin="round" data-toolbar="generic">
      {back(16)}
      {fwd(32)}
      {kind === 'center' ? null : (
        <path d={`M47 ${y + 5} V${y - 1} L53 ${y - 6} L59 ${y - 1} V${y + 5} Z`} />
      )}
      <rect x={kind === 'center' ? 96 : 68} y={y - 5} width={10} height={10} rx={2} />
    </g>
  );
}

export function InstallSpotIllustration({
  at,
  glyph,
  toolbar,
  hereLabel,
}: {
  at: ButtonSpot;
  glyph: ButtonGlyph;
  toolbar?: ToolbarKind;
  hereLabel: string;
}) {
  const { x, y } = SPOT_XY[at];
  const top = y < 100;
  // 「여기」 말풍선은 동그라미 안쪽(화면 가운데 쪽)에 둔다 — 틀 밖으로 나가지 않게
  const labelY = top ? y + 30 : y - 28;
  return (
    <svg
      viewBox="0 0 128 210"
      className="h-auto w-28 shrink-0 text-app-text"
      aria-hidden
      data-testid="install-spot"
      data-spot={at}
      data-glyph={glyph}
      data-toolbar={toolbar ?? 'none'}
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
      {/* 맨 아래 브라우저 막대 — 위에 선을 그어 «화면 맨 아래 따로 있는 줄» 임을 보인다 */}
      <line x1="6" y1="168" x2="122" y2="168" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="6" y="169" width="116" height="30" fill="#f1f5f9" />
      {toolbar && <ToolbarIcons kind={toolbar} y={184} />}
      {/* 짚어 줄 단추 */}
      <circle cx={x} cy={y} r="13" fill="#fde68a" className="motion-safe:animate-pulse" />
      <circle cx={x} cy={y} r="13" fill="none" stroke="#d97706" strokeWidth="3" />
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
