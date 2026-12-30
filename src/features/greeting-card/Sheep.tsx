/**
 * 아기 양 — 2027 정미년(양띠) 새해 인사카드의 주인공 (2026-12-27 사장님 «귀여운 양 이미지를 만들어 지금 트리 자리에»).
 * 직접 그린 도형뿐이다(특정 캐릭터·그림을 본뜨지 않음). 몸은 구름처럼 뭉친 털, 얼굴은 앞을 보고, 목에 붉은 목도리.
 * `look`(0~1)이 크면 눈을 위로 든다(해가 뜰 때). `blink` 가 true 면 눈을 감는다.
 * 좌표는 (0,0)이 몸 가운데, 대략 가로 130 · 세로 120.
 */
const WOOL: [number, number, number][] = [
  [-38, 2, 22],
  [-22, -16, 24],
  [0, -22, 25],
  [22, -16, 24],
  [38, 2, 22],
  [28, 20, 22],
  [0, 26, 25],
  [-28, 20, 22],
];

export function Sheep({ look = 0, blink = false }: { look?: number; blink?: boolean }) {
  const ey = -2 - 3 * look;
  return (
    <g>
      <ellipse cx="0" cy="58" rx="48" ry="7" fill="#000" opacity=".22" />
      {/* 다리 */}
      {[-26, -10, 10, 26].map((x) => (
        <rect key={x} x={x - 5} y="30" width="10" height="26" rx="5" fill="#4a3a31" />
      ))}
      {/* 털 */}
      <ellipse cx="0" cy="4" rx="46" ry="34" fill="#fbf7ee" />
      {WOOL.map(([x, y, r]) => (
        <circle
          key={`${x},${y}`}
          cx={x}
          cy={y}
          r={r}
          fill="#fbf7ee"
          stroke="#e9dfca"
          strokeWidth="1.5"
        />
      ))}
      <ellipse cx="0" cy="4" rx="40" ry="28" fill="#fbf7ee" />
      {/* 귀 */}
      <ellipse cx="-27" cy="-6" rx="13" ry="7" transform="rotate(-24 -27 -6)" fill="#e7bfa3" />
      <ellipse cx="27" cy="-6" rx="13" ry="7" transform="rotate(24 27 -6)" fill="#e7bfa3" />
      {/* 얼굴 */}
      <ellipse cx="0" cy="2" rx="20" ry="23" fill="#f7e3d1" />
      {/* 머리 위 털 */}
      <circle cx="-9" cy="-20" r="9" fill="#fbf7ee" stroke="#e9dfca" strokeWidth="1.2" />
      <circle cx="9" cy="-20" r="9" fill="#fbf7ee" stroke="#e9dfca" strokeWidth="1.2" />
      <circle cx="0" cy="-25" r="9" fill="#fbf7ee" stroke="#e9dfca" strokeWidth="1.2" />
      {/* 눈 */}
      {blink ? (
        <g stroke="#3a2a22" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M-11 0 q4 3 8 0" />
          <path d="M3 0 q4 3 8 0" />
        </g>
      ) : (
        <g>
          <ellipse cx="-7" cy={ey} rx="3.6" ry="4.6" fill="#3a2a22" />
          <ellipse cx="7" cy={ey} rx="3.6" ry="4.6" fill="#3a2a22" />
          <circle cx="-6" cy={ey - 1.6} r="1.3" fill="#fff" />
          <circle cx="8" cy={ey - 1.6} r="1.3" fill="#fff" />
        </g>
      )}
      {/* 볼·코·입 */}
      <circle cx="-13" cy="9" r="4" fill="#f4a6a0" opacity=".7" />
      <circle cx="13" cy="9" r="4" fill="#f4a6a0" opacity=".7" />
      <ellipse cx="0" cy="9" rx="3" ry="2" fill="#c98c7a" />
      <path
        d="M-4 13 q4 4 8 0"
        fill="none"
        stroke="#a8705f"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* 붉은 목도리 */}
      <path d="M-18 21 Q0 30 18 21 L18 28 Q0 37 -18 28z" fill="#c4323f" />
      <path d="M8 27 l7 15 l-9 -2z" fill="#c4323f" />
      <circle cx="-8" cy="27" r="1.6" fill="#e8c86a" />
      <circle cx="0" cy="29" r="1.6" fill="#e8c86a" />
      <circle cx="8" cy="27" r="1.6" fill="#e8c86a" />
    </g>
  );
}

/** 홈 입구에 쓰는 작은 양 아이콘(48px). */
export function SheepIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-62 -50 124 116" className={className} aria-hidden="true" focusable="false">
      <Sheep />
    </svg>
  );
}
