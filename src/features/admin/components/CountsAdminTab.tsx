import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { LoadingSpinner } from '@/shared/components/ui/LoadingSpinner';
import { fetchAdminCounts, type CounterRow } from '@/features/counters/counters.repository';
import { summarizeCounts } from '@/features/counters/lib/summarize';
import { seoulDay } from '@/features/counters/lib/visit-ping';

/**
 * 관리자 콘솔 「숫자」 — 하루 방문 수와 성탄·새해 카드를 보낸 수(2026-12-24, 새해 12-27), 카드에서 온 가입·소식 동의.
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
  const newYear = useMemo(() => summarizeCounts(data, 'newyear_card', today), [data, today]);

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
      {newYear.total > 0 && <Block title="새해 카드 보낸 수" s={newYear} />}
      <CardFollowBlock rows={data} />
      <SignupBlock rows={data} />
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

const FOLLOW_EVENTS = [
  ['card_join_open', '카드 화면 «가입하고 …» 누름'],
  ['card_join_done', '그 길로 이메일 가입 성공'],
  ['news_consent', '소식 받기 새로 동의'],
  ['news_unsub', '소식 받기 끊음'],
] as const;

/**
 * 카드 → 가입·소식 (2026-12-27). 전체 합만. 간편 로그인 가입은 밖에서 끝나 «이메일 가입 성공»에 안 잡힌다.
 * 지금 소식 받는 사람 수 = 새로 동의 − 끊음(같은 사람이 끊고 다시 신청하면 다시 셈).
 */
function CardFollowBlock({ rows }: { rows: CounterRow[] }) {
  const total = (key: string) => rows.find((r) => r.day == null && r.key === key)?.n ?? 0;
  if (!FOLLOW_EVENTS.some(([k]) => total(k) > 0)) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-black text-slate-900">카드 → 가입·소식(전체)</h2>
      <ul className="mt-3 divide-y divide-slate-100 text-sm text-slate-600">
        {FOLLOW_EVENTS.map(([key, label]) => (
          <li key={key} className="flex justify-between py-1.5">
            <span>{label}</span>
            <b className="tabular-nums text-slate-900">{total(key).toLocaleString('ko-KR')}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SIGNUP_EVENTS = [
  ['signup_open', '가입 창 열림'],
  ['signup_social', '소셜 단추 누름'],
  ['signup_email', '이메일 가입 시도'],
  ['signup_done', '이메일 가입 성공'],
] as const;
const SIGNUP_LANGS = ['ko', 'en', 'es', 'fr', 'pt', 'it'] as const;

/** 가입 길 — 사건 × 언어 전체 합. 소셜 가입 «성공»은 여기 없다(밖에서 끝나므로 가입자 표의 언어로 본다) */
function SignupBlock({ rows }: { rows: CounterRow[] }) {
  const total = (event: string, lang: string) =>
    rows.find((r) => r.day == null && r.key === `${event}:${lang}`)?.n ?? 0;
  if (!rows.some((r) => r.key.startsWith('signup_'))) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-black text-slate-900">가입 길(언어별 전체)</h2>
      <table className="mt-3 w-full text-center text-sm tabular-nums">
        <thead className="text-xs text-slate-400">
          <tr>
            <th className="text-left font-bold">사건</th>
            {SIGNUP_LANGS.map((l) => (
              <th key={l}>{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIGNUP_EVENTS.map(([event, label]) => (
            <tr key={event} className="border-t border-slate-100">
              <td className="py-1.5 text-left text-slate-600">{label}</td>
              {SIGNUP_LANGS.map((l) => (
                <td key={l} className="text-slate-900">
                  {total(event, l)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
