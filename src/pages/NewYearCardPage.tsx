import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CardFollowUp, FOLLOW_CSS } from '@/features/greeting-card/CardFollowUp';
import { createCardGift } from '@/features/greeting-card/card.repository';
import NewYearStage, { NY_LIGHT, useNewYearShow } from '@/features/greeting-card/NewYearStage';
import { soundSupported, useNewYearTune } from '@/features/greeting-card/newYearTune';
import { fetchGift } from '@/features/christmas-card/gift.repository';
import {
  cardUrl,
  cleanName,
  cleanPrayer,
  DEFAULT_NAME,
  NEW_YEAR_PRAYER_MAX as PRAYER_MAX,
} from '@/features/christmas-card/name';
import { fillPlaceholders } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';

/**
 * 새해 카드 한 장 (`/newyear`, 2026-12-27 사장님 «1월부터는 새해인사를 보낼 수 있는 새해카드로»).
 * 성탄 카드와 같은 흐름이다: 해를 누르면 해가 뜨고 초롱이 켜진다 → 기도를 적어 복주머니에 담는다 →
 * 짧은 링크(/ny/코드, 1년 보관 — 사장님 12/28 «새 카드만 1년»)를 보낸다 → 받은 사람은 복주머니에서 기도 쪽지를 꺼내 본다.
 * 성탄 카드와 달리 6개 언어로 보인다(받는 사람의 화면 언어를 따른다). 이름·기도는 성탄 카드와 같은 표에 1년(12/28 이전에 보낸 것은 30일).
 * 받은 카드 끝·보낸 뒤에는 «가입»과 «소식 받기(동의)»를 붙인다(CardFollowUp).
 */
export default function NewYearCardPage() {
  const { t, language } = useSettings();
  const [params] = useSearchParams();
  const code = params.get('g');
  const [gift, setGift] = useState<{ name: string; prayer: string } | null | undefined>(
    code ? undefined : null,
  );
  useEffect(() => {
    if (!code) return;
    let alive = true;
    void fetchGift(code).then((g) => {
      if (alive) setGift(g);
    });
    return () => {
      alive = false;
    };
  }, [code]);
  const rawName = useMemo(() => cleanName(gift ? gift.name : params.get('n')), [params, gift]);
  const name = rawName === DEFAULT_NAME ? t('nyDefaultName') : rawName;
  const received = useMemo(
    () => cleanPrayer(gift ? gift.prayer : params.get('p'), PRAYER_MAX),
    [params, gift],
  );
  const loadingGift = !!code && gift === undefined;
  const missingGift = !!code && gift === null;
  const full = !!received;
  const { t: time, start, skip, end } = useNewYearShow(full);
  const started = time >= 0;
  const lit = time >= NY_LIGHT;
  const finished = time >= end;
  // 양 춤 노래: 아기 양을 누르는 순간(사용자 손길) 시작해야 폰이 소리를 막지 않는다
  const tune = useNewYearTune();
  const onSheep = () => {
    start();
    if (!tune.mutedBefore()) tune.play();
  };

  const [prayer, setPrayer] = useState(() => cleanPrayer(params.get('draft'), PRAYER_MAX));
  const [draft, setDraft] = useState(() => {
    const n = cleanName(params.get('n'));
    return !code && !params.get('p') && n !== DEFAULT_NAME ? n : '';
  });
  const [replyName, setReplyName] = useState('');
  const [boxed, setBoxed] = useState(false);
  const [notice, setNotice] = useState('');
  const [link, setLink] = useState('');
  const [making, setMaking] = useState(false);
  const made = useRef(new Map<string, string>());
  const linkBox = useRef<HTMLInputElement | null>(null);

  const makeLink = async () => {
    const n = cleanName(draft) === DEFAULT_NAME ? '' : cleanName(draft);
    const clean = cleanPrayer(prayer, PRAYER_MAX);
    const key = `${n}\u0000${clean}`;
    const had = made.current.get(key);
    if (had) {
      setLink(had);
      setBoxed(true);
      setNotice('');
      return;
    }
    setMaking(true);
    const c = await createCardGift('newyear', n, clean);
    // 미리보기 글의 언어를 위해 보낸 사람 언어를 꼬리에 붙인다(/ny/코드/en). 한국어는 붙이지 않는다.
    const url = c
      ? `${window.location.origin}/ny/${c}${language === 'ko' ? '' : `/${language}`}`
      : cardUrl(n, 'share', clean, '/newyear', PRAYER_MAX);
    if (c) made.current.set(key, url);
    setLink(url);
    setNotice(c ? '' : t('nyLongLink'));
    setMaking(false);
    setBoxed(true);
  };

  const copyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* 다음 방법 */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };
  const copyLink = async (okMsg: string) => {
    if (await copyText(link)) {
      setNotice(okMsg);
      return;
    }
    setNotice(t('nyCopyBlocked'));
    linkBox.current?.focus();
    linkBox.current?.select();
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: t('nyShareTitle'), text: t('nyShareText'), url: link });
        return;
      } catch {
        /* 취소 */
      }
    }
    await copyLink(t('nyCopiedPaste'));
  };

  const title = received
    ? fillPlaceholders(t(started ? 'nyTitleOpened' : 'nyTitleArrived'), { name })
    : t(lit ? 'nyTitleWrite' : 'nyTitleStart');

  return (
    <main className="nyc">
      <style>{CSS + FOLLOW_CSS}</style>
      {/* 머리말을 누르면 비지트홀리코리아 홈으로(받은 사람이 사이트를 알게) */}
      <a className="eyebrow" href="/?from=newyear">
        {t('nyEyebrow')}
      </a>
      <h1>{title}</h1>
      <NewYearStage
        t={time}
        full={full}
        onSun={onSheep}
        prayer={received}
        label={t('nySceneLabel')}
        tapLabel={t('nyTitleStart')}
      />
      {started && soundSupported() && (
        <button
          type="button"
          className="sound"
          aria-pressed={tune.playing}
          aria-label={t(tune.playing ? 'nySoundOff' : 'nySoundOn')}
          title={t(tune.playing ? 'nySoundOff' : 'nySoundOn')}
          onClick={() => (tune.playing ? tune.mute() : tune.play())}
        >
          {/* 글이 긴 언어에서도 제목을 가리지 않게 그림 단추로(이름은 aria-label) */}
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {tune.playing ? (
              <path
                d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M16.5 9.5l5 5M21.5 9.5l-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      )}
      {started && !finished && (
        <button type="button" className="skip ghost" onClick={skip}>
          {t('nySkip')}
        </button>
      )}

      {loadingGift && <p className="hint">{t('nyLoading')}</p>}
      {missingGift && <p className="hint">{t('nyMissing')}</p>}

      {received ? (
        finished && (
          <section className="send">
            <p className={received.length > 80 ? 'blessing long' : 'blessing'}>
              {fillPlaceholders(t('nyFrom'), { name })}
              <br />“{received}”
            </p>
            <p className="notice">{t('nyBlessing')}</p>
            <p className="notice">{t('nyJan1Note')}</p>
            <label htmlFor="ny-rn">{t('nyReplyLabel')}</label>
            <input
              id="ny-rn"
              value={replyName}
              maxLength={9}
              placeholder={t('nyNamePlaceholder')}
              onChange={(e) => setReplyName(e.target.value)}
            />
            <a
              className="ghost linkbtn"
              href={`/newyear?from=reply${cleanName(replyName) !== DEFAULT_NAME ? `&n=${encodeURIComponent(cleanName(replyName))}` : ''}`}
            >
              {t('nyReplyBtn')}
            </a>
          </section>
        )
      ) : (
        <section className="send">
          {!lit && <p className="hint tap">{t('nyTapHint')}</p>}
          <label htmlFor="ny-pr">{t('nyPrayerLabel')}</label>
          <textarea
            id="ny-pr"
            value={prayer}
            maxLength={PRAYER_MAX}
            rows={3}
            placeholder={t('nyPrayerPlaceholder')}
            onChange={(e) => {
              setPrayer(e.target.value);
              setBoxed(false);
            }}
          />
          <p className="notice">
            {fillPlaceholders(t('nyPrayerNotice'), { n: prayer.length, max: PRAYER_MAX })}
          </p>
          <label htmlFor="ny-nm">{t('nyNameLabel')}</label>
          <input
            id="ny-nm"
            value={draft}
            maxLength={9}
            placeholder={t('nyNamePlaceholder')}
            onChange={(e) => {
              setDraft(e.target.value);
              setBoxed(false);
            }}
          />
          <button
            type="button"
            disabled={!cleanPrayer(prayer, PRAYER_MAX) || making}
            onClick={() => void makeLink()}
          >
            {t('nyPack')}
          </button>
          {boxed && (
            <>
              <input
                ref={linkBox}
                className="linkbox"
                readOnly
                value={link}
                aria-label={t('nyLinkLabel')}
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="row">
                <button type="button" onClick={() => void share()}>
                  {t('nySend')}
                </button>
                <button
                  type="button"
                  onClick={() => void copyLink(t('nyCopied'))}
                  className="ghost"
                >
                  {t('nyCopy')}
                </button>
                {language === 'ko' && (
                  <a
                    className="ghost"
                    href={`https://band.us/plugin/share?body=${encodeURIComponent(t('nyShareText'))}&route=${encodeURIComponent(link)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('nyBand')}
                  </a>
                )}
              </div>
            </>
          )}
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
        </section>
      )}

      {/* 성탄 카드처럼 카드 아래에 사이트로 들어가는 길을 둔다. 새해 카드를 만들 때 성탄 카드의
          «명동대성당 3D로 들어가 초 켜기» 단추를 옮겨 오지 않아, 받은 사람이 사이트로 갈 길이 없었다
          (로그인한 상태면 가입 단추도 숨어서 아무 길이 없었다 — 2026-12-30 사장님 폰). */}
      {(!received || finished) && (
        <nav className="enter-row" aria-label={t('nyGoHome')}>
          <a className="enter" href="/?from=newyear">
            <b>{t('nyGoHome')}</b>
            <span>{t('nyGoHomeSub')}</span>
          </a>
          <a className="enter ghost3d" href="/visit/?from=newyear">
            {t('nyEnter3d')}
          </a>
          <p className="foot">
            {t('ny3dNote')} {t('nyFoot')}
          </p>
        </nav>
      )}

      {(boxed || (received && finished)) && <CardFollowUp lang={language} source="newyear" />}
    </main>
  );
}

// 밝은 새해 톤 (2026-12-27 저녁 사장님: «배경색이 그대로 남색인데 바꾸고 싶어»). 크림·연분홍 바탕에
// 짙은 갈색 글, 붉은 단추. 성탄 카드(남색)와 따로 간다. 가입·소식 칸(FOLLOW_CSS 는 남색용)도 아래에서 밝게 덮는다.
const CSS = `
.nyc{min-height:100dvh;background:linear-gradient(#fff7ec,#ffeae3 55%,#fde0d8);color:#3b2a20;display:flex;flex-direction:column;align-items:center;padding:12px 16px 28px;position:relative;overflow:hidden;font-family:inherit}
.nyc .eyebrow{font-size:12px;letter-spacing:.14em;color:#c8553d;font-weight:700;margin:6px 0 0;text-decoration:none;padding:4px 8px}
.nyc .enter-row{width:min(100%,380px);display:flex;flex-direction:column;gap:10px;margin-top:20px}
.nyc .enter{min-height:56px;border-radius:12px;background:#3b2a20;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:10px 14px;text-align:center;text-decoration:none}
.nyc .enter b{font-size:16px}
.nyc .enter span{font-size:13px;opacity:.85}
.nyc .enter.ghost3d{min-height:48px;background:#fffaf4;color:#3b2a20;border:1px solid #e9b8a6;font-weight:700;font-size:15px}
.nyc .enter-row .foot{margin-top:4px;max-width:none}
.nyc h1{font-size:1.375rem;margin:4px 0 2px;text-align:center;line-height:1.3;max-width:420px;color:#3b2a20}
.nyc .scene{width:calc(100% + 32px);max-width:460px;height:auto;max-height:calc(100dvh - 120px);margin:0 -16px 0}
.nyc .halo{animation:nypulse 2.4s ease-in-out infinite}
.nyc .skip{position:absolute;top:70px;right:14px;width:auto;height:34px;padding:0 12px;font-size:13px;z-index:3;background:#fffaf4;color:#3b2a20;border:1px solid #e9b8a6;border-radius:10px}
.nyc .send{width:min(100%,380px);margin-top:14px;display:flex;flex-direction:column;gap:8px}
.nyc label{font-size:14px;color:#b0452f;font-weight:700}
.nyc input{height:46px;border-radius:10px;border:1px solid #ecc9b8;background:#fff;color:#3b2a20;padding:0 14px;font-size:16px}
.nyc textarea{border-radius:10px;border:1px solid #ecc9b8;background:#fff;color:#3b2a20;padding:10px 14px;font-size:16px;font-family:inherit;resize:none}
.nyc input::placeholder,.nyc textarea::placeholder{color:#b49a8c}
.nyc input:focus,.nyc textarea:focus{outline:2px solid #e9503d;outline-offset:1px}
.nyc .send button,.nyc .row a{flex:1;height:46px;border-radius:10px;border:0;background:#e9503d;color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.nyc .send > button{flex:none}
.nyc .send button:disabled{opacity:.45}
.nyc .row{display:flex;gap:8px}
.nyc .ghost{background:#fffaf4!important;color:#3b2a20!important;border:1px solid #e9b8a6!important}
.nyc .linkbtn{height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.nyc .linkbox{height:40px;font-size:13px;color:#8a6a5c;text-overflow:ellipsis}
.nyc .notice{font-size:13px;color:#8a6a5c;margin:0;word-break:break-word}
.nyc .hint{color:#8a6a5c;font-size:15px;margin:8px 0;text-align:center}
.nyc .hint.tap{align-self:center;font-size:1.2rem;font-weight:800;color:#c8553d;background:#fff;border:2px solid #f3b3a1;border-radius:999px;padding:10px 20px;margin:4px 0 10px;box-shadow:0 4px 14px rgba(200,85,61,.18);animation:nytap 1.4s ease-in-out infinite}
.nyc .trio.dance{transform-box:view-box;transform-origin:200px 440px;animation:nysway 1.6s ease-in-out infinite}
.nyc .trio .legL{transform-box:view-box;transform-origin:-11px 36px}
.nyc .trio .legR{transform-box:view-box;transform-origin:11px 36px}
.nyc .trio.dance .legL{animation:nykickL .8s ease-in-out infinite}
.nyc .trio.dance .legR{animation:nykickR .8s ease-in-out .4s infinite}
.nyc .trio.dance .kickB .legL{animation-delay:.4s}
.nyc .trio.dance .kickB .legR{animation-delay:0s}
.nyc .sound{position:absolute;top:70px;left:14px;width:38px;height:34px;padding:0;display:grid;place-items:center;z-index:3;background:#fffaf4;color:#3b2a20;border:1px solid #e9b8a6;border-radius:10px}
/* 넓은 화면에서는 소리·건너뛰기 단추를 그림 곁에 둔다(화면 끝에 멀리 떨어지지 않게) */
@media (min-width:640px){.nyc .sound{left:calc(50% - 250px)}.nyc .skip{right:calc(50% - 250px)}}
.nyc .trio .note{transform-box:fill-box;animation:nynote 2.4s ease-out infinite;opacity:0}
.nyc .trio .n2{animation-delay:.8s}
.nyc .trio .n3{animation-delay:1.6s}
.nyc .blessing{font-size:19px;text-align:center;line-height:1.6;margin:8px 0 4px;word-break:keep-all;overflow-wrap:anywhere;color:#3b2a20}
.nyc .blessing.long{font-size:16px}
.nyc .foot{font-size:12px;color:#a08476;text-align:center;margin-top:14px;max-width:340px;line-height:1.5}
.nyc .follow{border-top-color:#efc9b9}
.nyc .follow h2{color:#b0452f}
.nyc .follow .joinbtn{background:#e9503d;color:#fff}
.nyc .follow .news{border-color:#ecc9b8;background:#fffaf4}
.nyc .follow .news h3{color:#3b2a20}
.nyc .follow .news label{color:#b0452f}
.nyc .follow .news input[type=email]{border-color:#ecc9b8;background:#fff;color:#3b2a20}
.nyc .follow .agree{color:#3b2a20!important}
.nyc .follow .agree input{accent-color:#e9503d}
.nyc .follow .fine,.nyc .follow .stop{color:#8a6a5c}
.nyc .follow .news button{background:#e9503d;color:#fff}
.nyc .follow .ok{color:#2f7a45}
.nyc .follow .err{color:#c0392b}
@media (min-width:500px){.nyc .scene{border-radius:24px;overflow:hidden;margin-top:6px}}
@keyframes nypulse{0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes nytap{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes nysway{0%,100%{transform:rotate(-5deg) translateY(0)}25%,75%{transform:rotate(0) translateY(-6px)}50%{transform:rotate(5deg) translateY(0)}}
@keyframes nykickL{0%,100%{transform:rotate(0)}50%{transform:rotate(28deg)}}
@keyframes nykickR{0%,100%{transform:rotate(0)}50%{transform:rotate(-28deg)}}
@keyframes nynote{0%{opacity:0;transform:translateY(0)}20%{opacity:1}100%{opacity:0;transform:translateY(-34px)}}
@media (prefers-reduced-motion:reduce){.nyc .halo,.nyc .hint.tap,.nyc .trio,.nyc .trio .legL,.nyc .trio .legR,.nyc .trio .note{animation:none!important}.nyc .trio .note{opacity:1}}
`;
