import type { ReactNode } from 'react';

/**
 * 홈 «소식 · 세례명 · 퀴즈» 카드 그림(사장님 2026-12-26 ~ 12-30).
 *
 * 지나온 길: 성당 사진 → 1차 선 아이콘(«이런 느낌») → 칸을 꽉 채우는 어두운 장면 3안(12-26)
 * → «세 안 다 너무 어두워, 너무 클로드가 한 느낌이야. 좀 더 간단하면서 세련되게»(12-30).
 * 그래서 지금 그림은 밝은 바탕에 사물 하나만 크게 둔다. 그라데이션·빛 번짐·반짝이·별가루·빛줄기는 쓰지 않는다
 * — 그런 장식이 «AI 가 그린 티»의 대부분이었다. 색은 사이트 것만: 남색 #1f2f55, 금색 #d4a017, 옅은 바탕 3가지.
 *
 * 면 그림(A)과 선 그림(B) 두 안을 비교했고, 사장님이 «B안으로 배포해»(12-30) — 위 바로가기 아이콘과 같은
 * 굵기의 남색 선, 포인트 색 하나. 지운 면 그림 코드는 PR #322 의 커밋 42f1d15 에 있다.
 * 그림 안에 글자를 넣지 않는다(6개 언어 같음). 남의 그림·사진·로고 없음, 모두 직접 그린 SVG.
 */
export type ArtTopic = 'news' | 'baptism' | 'quiz';

const NAVY = '#1f2f55';
const GOLD = '#d4a017';
const OLIVE = '#5a6949';
const PAPER = '#fbf8f1';

/** 카드 칸마다 다른 옅은 바탕 — 세 장이 나란히 있을 때 구분되게 */
const ART_BG: Record<ArtTopic, string> = {
  news: '#e6eaf3',
  baptism: '#f3ead6',
  quiz: '#e9ede3',
};

function Scene({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
    >
      <rect width="400" height="300" fill={bg} />
      {children}
    </svg>
  );
}

const LINE = {
  fill: 'none',
  stroke: NAVY,
  strokeWidth: 5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function LineNews() {
  return (
    <Scene bg={ART_BG.news}>
      <circle cx="200" cy="150" r="104" fill={PAPER} />
      <g {...LINE}>
        <path d="M150 96h96a8 8 0 0 1 8 8v100a12 12 0 0 1-12 12H158a12 12 0 0 1-12-12v-90" />
        <path d="M146 114h-10v86a16 16 0 0 0 16 16" />
        <rect x="164" y="114" width="34" height="28" rx="3" />
        <path d="M212 118h26M212 134h18M164 160h74M164 176h74M164 192h48" />
      </g>
      <circle cx="252" cy="98" r="10" fill={GOLD} />
    </Scene>
  );
}

function LineBaptism() {
  return (
    <Scene bg={ART_BG.baptism}>
      <circle cx="200" cy="150" r="104" fill={PAPER} />
      <circle cx="200" cy="114" r="30" fill="#efd58a" />
      <g {...LINE}>
        <circle cx="200" cy="124" r="20" fill={PAPER} />
        <path d="M150 214c0-32 22-52 50-52s50 20 50 52" />
        <rect x="180" y="184" width="40" height="18" rx="4" />
      </g>
    </Scene>
  );
}

function LineQuiz() {
  return (
    <Scene bg={ART_BG.quiz}>
      <circle cx="200" cy="150" r="104" fill={PAPER} />
      <g {...LINE}>
        <path d="M150 96h100a12 12 0 0 1 12 12v62a12 12 0 0 1-12 12h-62l-22 20v-20h-16a12 12 0 0 1-12-12v-62a12 12 0 0 1 12-12Z" />
        <path d="M187 124a13 13 0 1 1 19 11.5c-4 2-6 4.5-6 8.5v2" strokeWidth="6" />
      </g>
      <circle cx="200" cy="160" r="4.5" fill={NAVY} />
      <circle cx="258" cy="184" r="17" fill={OLIVE} />
      <path
        d="m250 184 6 6 10-10"
        fill="none"
        stroke={PAPER}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Scene>
  );
}

const ART: Record<ArtTopic, () => ReactNode> = {
  news: LineNews,
  baptism: LineBaptism,
  quiz: LineQuiz,
};

/** 카드 그림 하나 */
export function FeatureArt({ topic }: { topic: ArtTopic }) {
  const Art = ART[topic];
  return <Art />;
}
