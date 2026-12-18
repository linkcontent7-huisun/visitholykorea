import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

/**
 * 스크롤해서 화면에 들어오면 아래에서 살짝 떠오르며 나타난다(사장님 결정 2026-12-14, 안 A —
 * 홈 카드 묶음·성지 상세 단락과 후기·순례 코스 카드에만).
 *
 * - 한 번 나타나면 다시 숨지 않는다(`once`) — 위아래로 오갈 때 글이 깜빡이지 않게.
 * - 「동작 줄이기」를 켠 사람, 화면 관찰 기능(IntersectionObserver)이 없는 브라우저·시험 환경에서는
 *   효과 없이 바로 보인다 — 내용이 투명한 채로 남는 일이 없게.
 * - 화면 관찰 신호가 늦거나 오지 않는 기기(일부 앱 안 브라우저)에서도 1.2초 뒤에는 반드시 보이게 한다 —
 *   설명글이 투명한 채로 남는 사고(사장님 폰, 2026-12-18)를 막는 안전장치.
 * - 움직임은 짧고 작게(0.45초·16px). 순서 효과(`index`)는 한 줄에 몇 장만 — 늦게 뜨면 답답하다.
 */
export function Reveal({
  children,
  className,
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  /** 같은 줄 카드의 순서 — 0.06초씩 늦게, 최대 0.3초 */
  index?: number;
}) {
  const reduce = useReducedMotion();
  const [forceShow, setForceShow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setForceShow(true), 1200);
    return () => window.clearTimeout(t);
  }, []);
  if (reduce || typeof IntersectionObserver === 'undefined') {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={forceShow ? { opacity: 1, y: 0 } : undefined}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: 'easeOut', delay: Math.min(index * 0.06, 0.3) }}
    >
      {children}
    </motion.div>
  );
}
