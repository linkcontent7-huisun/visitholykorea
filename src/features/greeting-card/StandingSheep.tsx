/**
 * 뒷다리로 일어선 아기 양 — 새해 카드의 어깨동무 춤 (2026-12-30 사장님: «양들이 일어서서 다리가 팔처럼 옆 양들과
 * 어깨동무하고 춤춰야지»). 직접 그린 도형뿐이다(특정 캐릭터를 본뜨지 않음). 홈 입구·미리보기 그림의 네 발 양(Sheep.tsx)과
 * 같은 털·얼굴·붉은 목도리를 쓴다.
 * 좌표: (0,0)이 몸 가운데, 발바닥이 y=72, 머리 꼭대기가 약 y=-78. 어깨는 (±27, -18).
 * 앞다리는 armL·armR 로 고른다 — 'down' 내림, 'up' 만세, 'none' 그리지 않음(어깨동무 팔은 무대가 따로 그린다).
 * 뒷다리는 .legL·.legR 묶음이라 CSS 로 번갈아 차올릴 수 있다.
 */
type Arm = 'down' | 'up' | 'none';

const WOOL = '#fbf7ee';
const WOOL_LINE = '#e9dfca';
const HOOF = '#4a3a31';
const HOOF_TIP = '#2b201a';

export const SHOULDER: [number, number] = [27, -18];

const PUFFS: [number, number, number][] = [
  [-27, -12, 14],
  [-32, 8, 14],
  [-26, 28, 14],
  [0, 40, 15],
  [26, 28, 14],
  [32, 8, 14],
  [27, -12, 14],
  [0, -20, 16],
];

/**
 * 앞다리 한 짝(몸 좌표). 뒷다리와 같은 진한 색·굵기로 짧고 통통하게, 끝에 발굽.
 * 시작점에 털 뭉치를 덮어 몸에서 자연스럽게 나오게 한다 (12-30 사장님: «팔 모양이 이상해 서 있는 다리는 검정색이고»).
 */
export function WoolArm({
  from,
  to,
  bend = -6,
}: {
  from: [number, number];
  to: [number, number];
  bend?: number;
}) {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2 + bend;
  const d = `M${from[0]} ${from[1]} Q${mx} ${my} ${to[0]} ${to[1]}`;
  return (
    <g>
      <path d={d} fill="none" stroke={HOOF} strokeWidth="11" strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r="5.8" fill={HOOF_TIP} />
      <circle cx={from[0]} cy={from[1]} r="9" fill={WOOL} stroke={WOOL_LINE} strokeWidth="1.3" />
    </g>
  );
}

function sideArm(kind: Arm, sign: 1 | -1) {
  if (kind === 'none') return null;
  const from: [number, number] = [sign * 25, -10];
  const to: [number, number] = kind === 'up' ? [sign * 36, -38] : [sign * 33, 12];
  return <WoolArm from={from} to={to} bend={kind === 'up' ? -2 : 2} />;
}

export function StandingSheep({
  armL = 'down',
  armR = 'down',
  blink = false,
  smile = false,
  look = 0,
}: {
  armL?: Arm;
  armR?: Arm;
  blink?: boolean;
  smile?: boolean;
  look?: number;
}) {
  const ey = -48 - 3 * look;
  return (
    <g>
      <ellipse cx="0" cy="72" rx="30" ry="5" fill="#5a3a2a" opacity=".16" />
      {/* 뒷다리 — CSS 로 차올린다 */}
      <g className="legL">
        <rect x="-17" y="34" width="11" height="36" rx="5.5" fill={HOOF} />
      </g>
      <g className="legR">
        <rect x="6" y="34" width="11" height="36" rx="5.5" fill={HOOF} />
      </g>
      {/* 몸(털) */}
      <ellipse cx="0" cy="8" rx="33" ry="38" fill={WOOL} />
      {PUFFS.map(([x, y, r]) => (
        <circle
          key={`${x},${y}`}
          cx={x}
          cy={y}
          r={r}
          fill={WOOL}
          stroke={WOOL_LINE}
          strokeWidth="1.4"
        />
      ))}
      <ellipse cx="0" cy="10" rx="28" ry="32" fill={WOOL} />
      {/* 앞다리(아래로 내리거나 만세) */}
      {sideArm(armL, -1)}
      {sideArm(armR, 1)}
      {/* 귀·얼굴 */}
      <ellipse cx="-22" cy="-50" rx="12" ry="6.5" transform="rotate(-24 -22 -50)" fill="#e7bfa3" />
      <ellipse cx="22" cy="-50" rx="12" ry="6.5" transform="rotate(24 22 -50)" fill="#e7bfa3" />
      <ellipse cx="0" cy="-44" rx="19" ry="21" fill="#f7e3d1" />
      <circle cx="-9" cy="-63" r="9" fill={WOOL} stroke={WOOL_LINE} strokeWidth="1.2" />
      <circle cx="9" cy="-63" r="9" fill={WOOL} stroke={WOOL_LINE} strokeWidth="1.2" />
      <circle cx="0" cy="-68" r="9" fill={WOOL} stroke={WOOL_LINE} strokeWidth="1.2" />
      {blink ? (
        <g stroke="#3a2a22" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M-11 -47 q4 -4 8 0" />
          <path d="M3 -47 q4 -4 8 0" />
        </g>
      ) : (
        <g>
          <ellipse cx="-7" cy={ey} rx="3.4" ry="4.4" fill="#3a2a22" />
          <ellipse cx="7" cy={ey} rx="3.4" ry="4.4" fill="#3a2a22" />
          <circle cx="-6" cy={ey - 1.5} r="1.2" fill="#fff" />
          <circle cx="8" cy={ey - 1.5} r="1.2" fill="#fff" />
        </g>
      )}
      <circle cx="-12" cy="-37" r="4" fill="#f4a6a0" opacity=".75" />
      <circle cx="12" cy="-37" r="4" fill="#f4a6a0" opacity=".75" />
      <ellipse cx="0" cy="-38" rx="3" ry="2" fill="#c98c7a" />
      {smile ? (
        <path d="M-5 -34 Q0 -26 5 -34z" fill="#c4584b" />
      ) : (
        <path
          d="M-4 -33 q4 4 8 0"
          fill="none"
          stroke="#a8705f"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {/* 붉은 목도리 */}
      <path d="M-17 -26 Q0 -18 17 -26 L17 -20 Q0 -11 -17 -20z" fill="#c4323f" />
      <path d="M8 -20 l6 14 l-9 -2z" fill="#c4323f" />
      <circle cx="-8" cy="-20" r="1.5" fill="#e8c86a" />
      <circle cx="0" cy="-18" r="1.5" fill="#e8c86a" />
      <circle cx="8" cy="-20" r="1.5" fill="#e8c86a" />
    </g>
  );
}
