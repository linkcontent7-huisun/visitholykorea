import type { SVGProps } from 'react';

/**
 * 홈 «소식 · 세례명 · 퀴즈» 카드 그림(사장님 2026-12-26) — 성당 사진 대신 내용이 한눈에 보이는 그림.
 *
 * 모두 직접 그린 SVG 다(남의 아이콘·사진 없음). 위 바로가기 아이콘(lucide)과 같은 말투로 맞췄다:
 * 둥근 선 끝·둥근 모서리·채움 없는 선 그림, 선 색은 남색(brand-blue) 하나. 카드마다 강조색 하나만 더한다
 * — 소식은 남색 옅은 바탕, 세례명은 3D 칸과 같은 금색(후광), 퀴즈는 올리브(정답 표시).
 * 그림 안에 글자를 넣지 않는다 — 6개 언어 화면에서 똑같이 읽히게.
 * 가톨릭 표현: 십자가는 라틴 십자가(세로가 긴 꼴), 성인은 둥근 후광 하나로만 나타낸다.
 * 십자가가 아닌 곳(반짝임 등)에는 «+» 모양을 쓰지 않는다 — 십자가로 잘못 읽힌다.
 */

const NAVY = '#1f2f55';
const GOLD = '#d4a017';
const OLIVE = '#5a6949';

function Art({ children, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 120"
      fill="none"
      stroke={NAVY}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** 소식 — 성당이 실린 소식지 한 장과 알림 종 */
export function NewsIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <Art {...props}>
      {/* 뒤 장 */}
      <path d="M50 30h56a6 6 0 0 1 6 6v54" opacity={0.35} />
      {/* 소식지 */}
      <rect x="42" y="36" width="64" height="62" rx="6" fill="#fff" />
      {/* 성당 그림 칸 */}
      <rect x="50" y="45" width="24" height="22" rx="3" fill="#e6eaf3" />
      <path d="M55.5 63v-7l6.5-5.5 6.5 5.5v7Z" />
      <path d="M62 47.5v4.5M60 49.2h4" />
      {/* 글 줄 */}
      <path d="M80 47h18M80 54h14M80 61h18" />
      <path d="M50 75h48M50 82h48M50 89h30" />
      {/* 알림 종 */}
      <circle cx="116" cy="38" r="15" fill="#fff" />
      <path d="M110 43h12M111.5 43v-6a4.5 4.5 0 0 1 9 0v6" />
      <path d="M114.6 46.5a1.6 1.6 0 0 0 2.8 0" />
      {/* 새 소식 표시 */}
      <circle cx="126" cy="27" r="3.4" fill={GOLD} stroke="none" />
      <path d="M134 40c1.4-2.6 1.4-5.4 0-8" opacity={0.5} />
    </Art>
  );
}

/** 세례명 — 후광을 쓴 성인이 그려진 이름표 */
export function BaptismIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <Art {...props}>
      {/* 이름표 끈 */}
      <path d="M80 18v10" />
      <circle cx="80" cy="15.5" r="2.5" />
      {/* 이름표 */}
      <rect x="34" y="30" width="92" height="62" rx="8" fill="#fff" />
      <rect x="72" y="26" width="16" height="8" rx="2" fill="#fff" />
      {/* 후광 — 머리 뒤에 둥근 빛 하나(머리가 아래쪽을 가린다) */}
      <circle cx="60" cy="49" r="11.5" stroke={GOLD} strokeWidth={2.6} fill="#fbf3dc" />
      {/* 성인 — 머리와 어깨 */}
      <circle cx="60" cy="55" r="7" fill="#fff" />
      <path d="M46.5 82c1.5-8 7-12 13.5-12s12 4 13.5 12" />
      {/* 이름 줄 */}
      <path d="M84 52h30M84 61h22" />
      <path d="M84 72h14" opacity={0.5} />
      {/* 작은 라틴 십자가 */}
      <path d="M110 68v12M106 72h8" stroke={GOLD} />
    </Art>
  );
}

/** 퀴즈 — 물음표 말풍선과 정답 동그라미 */
export function QuizIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <Art {...props}>
      {/* 큰 말풍선 */}
      <path
        d="M40 28h56a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10H64l-14 12v-12h-10a10 10 0 0 1-10-10V38a10 10 0 0 1 10-10Z"
        fill="#fff"
      />
      {/* 물음표 */}
      <path d="M60 46a8 8 0 1 1 11.5 7.2c-2.3 1.1-3.5 2.6-3.5 5v1.3" strokeWidth={3.4} />
      <circle cx="68" cy="67" r="2.3" fill={NAVY} stroke="none" />
      {/* 작은 말풍선 — 정답 */}
      <path
        d="M104 58h18a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-2v9l-10-9h-6a8 8 0 0 1-8-8V66a8 8 0 0 1 8-8Z"
        fill="#fff"
      />
      <circle cx="113" cy="72" r="8" fill="#e9ede3" stroke={OLIVE} />
      <path d="m109.5 72 2.5 2.5 5-5" stroke={OLIVE} strokeWidth={2.6} />
      {/* 반짝임 — «+» 는 십자가로 읽힐 수 있어 네 갈래 별로 그린다 */}
      <path
        d="M124 26c.8 4.2 2.8 6.2 7 7-4.2.8-6.2 2.8-7 7-.8-4.2-2.8-6.2-7-7 4.2-.8 6.2-2.8 7-7Z"
        fill={GOLD}
        stroke="none"
      />
      <path
        d="M136 46c.5 2.5 1.5 3.5 4 4-2.5.5-3.5 1.5-4 4-.5-2.5-1.5-3.5-4-4 2.5-.5 3.5-1.5 4-4Z"
        fill={GOLD}
        stroke="none"
        opacity={0.7}
      />
    </Art>
  );
}
