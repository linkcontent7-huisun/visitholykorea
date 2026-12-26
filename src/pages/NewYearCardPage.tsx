import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CardFollowUp, FOLLOW_CSS } from '@/features/greeting-card/CardFollowUp';
import { createCardGift } from '@/features/greeting-card/card.repository';
import NewYearStage, { NY_LIGHT, useNewYearShow } from '@/features/greeting-card/NewYearStage';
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
 * 짧은 링크(/ny/코드, 30일 보관)를 보낸다 → 받은 사람은 복주머니에서 기도 쪽지를 꺼내 본다.
 * 성탄 카드와 달리 6개 언어로 보인다(받는 사람의 화면 언어를 따른다). 이름·기도는 성탄 카드와 같은 표에 30일만.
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
      <p className="eyebrow">{t('nyEyebrow')}</p>
      <h1>{title}</h1>
      <NewYearStage
        t={time}
        full={full}
        onSun={start}
        prayer={received}
        label={t('nySceneLabel')}
        tapLabel={t('nyTitleStart')}
      />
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
          {!lit && <p className="hint">{t('nyTapHint')}</p>}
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

      {(boxed || (received && finished)) && <CardFollowUp lang={language} source="newyear" />}

      {(!received || finished) && <p className="foot">{t('nyFoot')}</p>}
    </main>
  );
}

// 바탕·입력칸 모양은 성탄 카드와 맞춘다(.xmas 를 같이 붙여 성탄 카드 CSS 를 다시 쓰지 않으려 했지만
// 성탄 카드 CSS 는 그 화면 안에만 있어서, 새해 화면에 필요한 만큼만 여기 둔다).
const CSS = `
.nyc{min-height:100dvh;background:linear-gradient(#0a1430,#22305e 62%,#2b3f6b);color:#f4f1e8;display:flex;flex-direction:column;align-items:center;padding:12px 16px 28px;position:relative;overflow:hidden;font-family:inherit}
.nyc .eyebrow{font-size:12px;letter-spacing:.14em;color:#e8c86a;margin:6px 0 0}
.nyc h1{font-size:1.375rem;margin:4px 0 2px;text-align:center;line-height:1.3;max-width:420px}
.nyc .scene{width:calc(100% + 32px);max-width:460px;height:auto;max-height:calc(100dvh - 120px);margin:0 -16px 0}
.nyc .halo{animation:nypulse 2.4s ease-in-out infinite}
.nyc .skip{position:absolute;top:70px;right:14px;width:auto;height:34px;padding:0 12px;font-size:13px;z-index:3;background:#0d1836;color:#fff;border:1px solid #e8c86a;border-radius:10px}
.nyc .send{width:min(100%,380px);margin-top:14px;display:flex;flex-direction:column;gap:8px}
.nyc label{font-size:14px;color:#e8c86a}
.nyc input{height:46px;border-radius:10px;border:1px solid #3a4c82;background:#0d1836;color:#fff;padding:0 14px;font-size:16px}
.nyc textarea{border-radius:10px;border:1px solid #3a4c82;background:#0d1836;color:#fff;padding:10px 14px;font-size:16px;font-family:inherit;resize:none}
.nyc .send button,.nyc .row a{flex:1;height:46px;border-radius:10px;border:0;background:#e8c86a;color:#1a1a2e;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.nyc .send > button{flex:none}
.nyc .send button:disabled{opacity:.45}
.nyc .row{display:flex;gap:8px}
.nyc .ghost{background:transparent!important;color:#f4f1e8!important;border:1px solid #5a6ea8!important}
.nyc .linkbtn{height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.nyc .linkbox{height:40px;font-size:13px;color:#b9c4e0;text-overflow:ellipsis}
.nyc .notice{font-size:13px;color:#b9c4e0;margin:0;word-break:break-word}
.nyc .hint{color:#b9c4e0;font-size:15px;margin:8px 0;text-align:center}
.nyc .blessing{font-size:19px;text-align:center;line-height:1.6;margin:8px 0 4px;word-break:keep-all;overflow-wrap:anywhere}
.nyc .blessing.long{font-size:16px}
.nyc .foot{font-size:12px;color:#8e9bbd;text-align:center;margin-top:14px;max-width:340px;line-height:1.5}
@keyframes nypulse{0%,100%{opacity:.35}50%{opacity:.85}}
@media (prefers-reduced-motion:reduce){.nyc .halo{animation:none}}
`;
