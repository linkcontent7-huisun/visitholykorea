import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { fetchAdminCounts } from '@/features/counters/counters.repository';
import { summarizeCounts } from '@/features/counters/lib/summarize';
import { seoulDay } from '@/features/counters/lib/visit-ping';

/**
 * 관리자 콘솔 「숫자」 — 하루 방문 수와 성탄 카드를 보낸 수(2026-12-24).
 * 개인정보 없이 날짜별 합만 본다. 방문은 «기기 하루 한 번» 기준이라 대략의 사람 수다.
 */
export function CountsAdminTab() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['counters', 'admin'],
    queryFn: fetchAdminCounts,
    staleTime: 30_000,
  });
  const today = seoulDay();
  const visit = useMemo(() => summarizeCounts(data, 'visit', today), [data, today]);
  const card = useMemo(() => summarizeCounts(data, 'christmas_card', today), [data, today]);

  if (isLoading) return <LoadingSpinner />;
  if (data.length === 0)
    return (
      <p className="p-5 text-sm text-slate-500">
        아직 쌓인 숫자가 없어요. 숫자 세기 SQL 을 실행하기 전이거나, 실행 뒤 아직 아무도 열지
        않았어요.
      </p>
    );

  return (
    <div className="space-y-5 p-5">
      <Block title="방문(기기 하루 한 번)" s={visit} />
      <Block title="성탄 카드 보낸 수" s={card} />
      <p className="text-xs leading-relaxed text-slate-400">
        숫자는 이 세기 시작한 때부터 쌓입니다(그 전에 시험으로 만든 것은 들어가지 않음). 홈 버튼에
        모두에게 보이려면 SQL 편집기에서 한 줄을 실행하세요.
      </p>
    </div>
  );
}

function Block({ title, s }: { title: string; s: ReturnType<typeof summarizeCounts> }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-black text-slate-900">{title}</h2>
      <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
        <Stat label="오늘" n={s.today} />
        <Stat label="최근 7일" n={s.week} />
        <Stat label="전체" n={s.total} />
      </dl>
      {s.recent.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 text-sm text-slate-600">
          {s.recent.map((r) => (
            <li key={r.day} className="flex justify-between py-1.5">
              <span>{r.day}</span>
              <b className="tabular-nums text-slate-900">{r.n.toLocaleString('ko-KR')}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({ label, n }: { label: string; n: number }) {
  return (
    <div>
      <dt className="text-xs font-bold text-slate-400">{label}</dt>
      <dd className="text-2xl font-black tabular-nums text-slate-900">
        {n.toLocaleString('ko-KR')}
      </dd>
    </div>
  );
}
