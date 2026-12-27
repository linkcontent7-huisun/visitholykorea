import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '@/app/routes/paths';
import { useSession } from '@/features/auth/hooks/use-session';
import { bumpCardJoin, CARD_JOIN_FLAG } from '@/features/counters/counters.repository';
import {
  DICTIONARY,
  fillPlaceholders,
  type Language,
  type TranslationKey,
} from '@/shared/i18n/dictionary';
import { newsReady, subscribeNews, type NewsSource } from './news.repository';

/**
 * 카드를 보낸 뒤·받은 카드를 다 본 뒤에 붙는 두 가지 (2026-12-27 사장님 «그렇게 만들어»).
 * ① 가입하고 내 순례 기록 시작하기 — 가입 창으로. 이미 로그인했으면 안 보인다.
 * ② 새 성지 소식 받기 — 이메일 + 광고성 정보 수신 동의 체크(처음엔 비어 있음, 체크해야 신청 단추가 눌린다).
 *    정보통신망법 제50조(사전 동의·수신 거부 방법), 개인정보 보호법 제15조(수집 항목·목적·보관·거부권 고지).
 *    카드에 적은 이름·기도는 여기로 넘기지 않는다. SQL 적용 전에는 ②를 아예 띄우지 않는다(newsReady).
 * 성탄 카드 화면은 한국어 화면이라 lang='ko' 를 넘긴다. 새해 카드는 지금 화면 언어를 넘긴다.
 */
export function CardFollowUp({ lang, source }: { lang: Language; source: NewsSource }) {
  const tt = (key: TranslationKey) => DICTIONARY[key][lang];
  const { session, isLoading } = useSession();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void newsReady().then((ok) => {
      if (alive) setReady(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const [email, setEmail] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const id = useId();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agree || busy) return;
    setBusy(true);
    setMsg(null);
    const r = await subscribeNews(email, lang, source, tt('newsConsent'));
    setBusy(false);
    if (r.ok) {
      const date = new Date(r.at).toLocaleString(lang === 'ko' ? 'ko-KR' : lang, {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      setMsg({ ok: true, text: fillPlaceholders(tt('newsDone'), { date }) });
      setEmail('');
      setAgree(false);
      return;
    }
    setMsg({ ok: false, text: tt(r.reason === 'bad_email' ? 'newsBadEmail' : 'newsError') });
  };

  const showJoin = !isLoading && !session;
  if (!showJoin && !ready) return null;

  return (
    <section className="follow" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{tt('cardFollowHeading')}</h2>
      {showJoin && (
        <Link
          className="joinbtn"
          to={paths.signup}
          onClick={() => {
            try {
              sessionStorage.setItem(CARD_JOIN_FLAG, source);
            } catch {
              /* 표시만 못 남긴다 */
            }
            void bumpCardJoin('card_join_open');
          }}
        >
          <b>{tt('cardFollowJoin')}</b>
          <span>{tt('cardFollowJoinSub')}</span>
        </Link>
      )}
      {ready && (
        <form className="news" onSubmit={(e) => void submit(e)} noValidate>
          <h3>{tt('newsTitle')}</h3>
          <label htmlFor={`${id}-e`}>{tt('newsEmailLabel')}</label>
          <input
            id={`${id}-e`}
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            placeholder="name@example.com"
            onChange={(e) => setEmail(e.target.value)}
          />
          <label className="agree" htmlFor={`${id}-c`}>
            <input
              id={`${id}-c`}
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span>{tt('newsConsent')}</span>
          </label>
          <p className="fine">{tt('newsNotice')}</p>
          <button type="submit" disabled={!agree || !email.trim() || busy}>
            {tt('newsSubmit')}
          </button>
          {msg && (
            <p className={msg.ok ? 'ok' : 'err'} role="status">
              {msg.text}
            </p>
          )}
          <Link className="stop" to={paths.newsUnsubscribe}>
            {tt('newsStopLink')}
          </Link>
        </form>
      )}
    </section>
  );
}

/** 카드 화면(.xmas · .nyc 안)에서 쓰는 모양. 두 화면이 같은 어두운 바탕이라 한 벌로 둔다. */
export const FOLLOW_CSS = `
.follow{width:min(100%,380px);margin-top:22px;display:flex;flex-direction:column;gap:10px;border-top:1px solid rgba(232,200,106,.35);padding-top:16px}
.follow h2{font-size:17px;margin:0;color:#ffe6a6;text-align:center}
.follow .joinbtn{display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;min-height:56px;padding:10px 14px;border-radius:12px;background:#e8c86a;color:#1a1a2e;text-decoration:none;text-align:center}
.follow .joinbtn b{font-size:16px}
.follow .joinbtn span{font-size:13px;opacity:.85}
.follow .news{display:flex;flex-direction:column;gap:8px;border:1px solid #3a4c82;border-radius:12px;padding:14px;background:rgba(13,24,54,.6)}
.follow .news h3{font-size:16px;margin:0 0 2px;color:#f4f1e8}
.follow .news label{font-size:14px;color:#e8c86a}
.follow .news input[type=email]{height:46px;border-radius:10px;border:1px solid #3a4c82;background:#0d1836;color:#fff;padding:0 14px;font-size:16px}
.follow .agree{display:flex;gap:10px;align-items:flex-start;color:#f4f1e8!important;font-size:14px!important;line-height:1.5;cursor:pointer}
.follow .agree input{width:22px;height:22px;padding:0;border:0;flex:none;margin-top:1px;accent-color:#e8c86a}
.follow .fine{font-size:12px;color:#b9c4e0;line-height:1.55;margin:0}
.follow .news button{flex:none;height:46px;border-radius:10px;border:0;background:#e8c86a;color:#1a1a2e;font-weight:700;font-size:15px}
.follow .news button:disabled{opacity:.45}
.follow .ok{color:#b9f0c6;font-size:13px;margin:0;line-height:1.5}
.follow .err{color:#ffb4b4;font-size:13px;margin:0}
.follow .stop{font-size:12px;color:#b9c4e0;text-align:center}
`;
