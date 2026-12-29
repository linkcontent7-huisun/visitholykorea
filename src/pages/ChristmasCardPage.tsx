import { useEffect, useMemo, useRef, useState } from 'react';
import ChristmasStage, { T_LIGHT, useShow } from '@/features/christmas-card/ChristmasStage';
import { createGift, fetchGift } from '@/features/christmas-card/gift.repository';
import { useSearchParams } from 'react-router-dom';
import { CardFollowUp, FOLLOW_CSS } from '@/features/greeting-card/CardFollowUp';
import {
  shortCardUrl,
  cleanName,
  cleanPrayer,
  DEFAULT_NAME,
  PRAYER_MAX,
} from '@/features/christmas-card/name';

/**
 * 성탄 카드 한 장 (`/christmas`) — 3D 를 부르지 않는 가벼운 화면(2026-12-22).
 * 별을 누르면 트리 꼭대기에 별이 오르고 전구가 켜진다. 이름은 주소의 n 값에서만 읽고 저장하지 않는다.
 * 그림은 전부 직접 그린 SVG 이고, 다른 사이트의 그림·문구를 쓰지 않았다.
 */
export default function ChristmasCardPage() {
  const [params] = useSearchParams();
  // 짧은 링크(/g/코드 → ?g=코드)는 서버 보관분(12/28 부터 보낸 것은 1년, 그 전은 30일)을 읽고, 예전·/c/ 링크는 주소에서 읽는다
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
  const name = useMemo(() => cleanName(gift ? gift.name : params.get('n')), [params, gift]);
  const received = useMemo(() => cleanPrayer(gift ? gift.prayer : params.get('p')), [params, gift]);
  const loadingGift = !!code && gift === undefined;
  const missingGift = !!code && gift === null;
  const full = !!received;
  const { t, start, skip, end } = useShow(full);
  const started = t >= 0;
  // 배경음악(2026-12-24): 연주만 있는 «고요한 밤». 폰은 자동 재생을 막으니 첫 터치(별 누르기)에서 시작하고, 켬/끔은 기기에 기억한다
  const bgm = useRef<HTMLAudioElement | null>(null);
  const [musicOn, setMusicOn] = useState(() => {
    try {
      return localStorage.getItem('vhk.xmas-music') !== '0';
    } catch {
      return true;
    }
  });
  // 실제로 소리가 나는 중인지(playing)를 따로 기억한다 — 폰·카톡 인앱이 재생을 막으면 «켬»으로 보이면서 안 나던 문제(2026-12-24)
  const [playing, setPlaying] = useState(false);
  const playMusic = () => {
    try {
      if (!bgm.current) {
        const a = new Audio('/audio/xmas-bells.m4a');
        a.loop = true;
        a.volume = 0.3;
        a.addEventListener('playing', () => setPlaying(true));
        a.addEventListener('pause', () => setPlaying(false));
        bgm.current = a;
      }
      void bgm.current.play().catch(() => setPlaying(false));
    } catch {
      /* 소리를 못 켜도 카드는 그대로 */
    }
  };
  useEffect(
    () => () => {
      bgm.current?.pause();
      bgm.current = null;
    },
    [],
  );
  // 첫 시도가 막혔어도(받는 폰·인앱 브라우저) 화면을 한 번 더 만지면 다시 시도한다
  useEffect(() => {
    if (!started || !musicOn || playing) return;
    const retry = () => playMusic();
    document.addEventListener('pointerdown', retry);
    return () => document.removeEventListener('pointerdown', retry);
  }, [started, musicOn, playing]);
  const begin = () => {
    if (musicOn) playMusic();
    start();
  };
  const toggleMusic = () => {
    // 지금 소리가 나는 중이면 끄고, 아니면(막혔거나 꺼짐) 켠다
    const next = !playing;
    setMusicOn(next);
    try {
      localStorage.setItem('vhk.xmas-music', next ? '1' : '0');
    } catch {
      /* 무시 */
    }
    if (next) playMusic();
    else bgm.current?.pause();
  };
  const musicShown = playing || (musicOn && !started);
  const lit = t >= T_LIGHT;
  const finished = t >= end;
  const [replyName, setReplyName] = useState('');
  const [boxed, setBoxed] = useState(false);
  // 3D 기도 트리의 «공유하기» 로 왔으면 방금 쓴 기도(?draft=)를 미리 채운다
  const [prayer, setPrayer] = useState(() => cleanPrayer(params.get('draft')));
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const mine = name !== DEFAULT_NAME;

  // 보내는 링크: 서버에 담기면 /g/코드(8자), 안 되면 주소에 담는 /c/코드. 열면 미리보기(og)를 띄운 뒤 /christmas 로 옮겨 간다
  const [link, setLink] = useState('');
  const [making, setMaking] = useState(false);
  const made = useRef(new Map<string, string>());
  const linkBox = useRef<HTMLInputElement | null>(null);
  const makeLink = async () => {
    const n = cleanName(draft) === DEFAULT_NAME ? '' : cleanName(draft);
    const nm = n || (mine ? name : '');
    const clean = cleanPrayer(prayer);
    // 같은 이름·같은 기도로 «담기»를 또 누르면 새 선물을 만들지 않고 같은 링크를 쓴다(서버에 같은 글이 쌓이지 않게)
    const key = `${nm}\u0000${clean}`;
    const had = made.current.get(key);
    if (had) {
      setLink(had);
      setBoxed(true);
      setNotice('');
      return;
    }
    setMaking(true);
    const c = await createGift(nm, clean);
    const url = c ? `${window.location.origin}/g/${c}` : shortCardUrl(nm, clean);
    if (c) made.current.set(key, url);
    setLink(url);
    setNotice(c ? '' : '짧은 링크를 만들지 못해 긴 링크로 만들었어요. 그대로 보내도 열립니다.');
    setMaking(false);
    setBoxed(true);
  };
  const go = (from: string) => {
    void from;
    return link;
  };
  const msg = '성탄 기도 선물을 보냈어요 🎁\n선물상자를 눌러 보세요 👇';

  // 복사: ① 브라우저 클립보드 ② 안 되면 글상자 선택 복사 ③ 그래도 안 되면 «실패»라고 말하고 링크를 선택해 보여 준다(성공이라고 거짓말하지 않는다)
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
    setNotice('자동 복사가 막혔어요. 아래 링크를 눌러 전체를 선택한 뒤 직접 복사해 주세요.');
    linkBox.current?.focus();
    linkBox.current?.select();
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: '성탄 카드 · 비지트 홀리 코리아',
          text: msg,
          url: go('kakao'),
        });
        return;
      } catch {
        /* 취소 */
      }
    }
    await copyLink('링크를 복사했습니다. 붙여 넣어 보내 주세요.');
  };
  const copy = () => copyLink('링크를 복사했습니다.');
  return (
    <main className="xmas">
      <style>{CSS + FOLLOW_CSS}</style>
      <div className="snow" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 9) * -1.1}s`,
              animationDuration: `${7 + (i % 5)}s`,
            }}
          />
        ))}
      </div>
      <button
        type="button"
        className="musicbtn"
        onClick={toggleMusic}
        aria-pressed={musicShown}
        aria-label={musicShown ? '배경음악 끄기' : '배경음악 켜기'}
      >
        {musicShown ? '🔔 소리 켬' : '🔕 소리 끔'}
      </button>
      <p className="eyebrow">VISIT HOLY KOREA · 성탄</p>
      <h1>
        {received
          ? started
            ? `${name} 님의 기도 선물`
            : `${name} 님의 기도 선물이 도착했어요`
          : lit
            ? '기도를 적어 선물상자에 담아요'
            : '트리 아래 별빛을 눌러 보세요'}
      </h1>
      <ChristmasStage
        t={t}
        full={full}
        name={name}
        hasGift={full}
        onStar={begin}
        prayer={received}
      />
      {started && !finished && (
        <button type="button" className="skip ghost" onClick={skip}>
          건너뛰기
        </button>
      )}

      {loadingGift && <p className="hint">선물을 불러오는 중이에요…</p>}
      {missingGift && (
        <p className="hint">
          이 선물은 보관 기간이 지났거나 찾을 수 없어요. 아래에서 새 기도를 보낼 수 있어요.
        </p>
      )}
      {received ? (
        finished ? (
          <section className="send">
            <p className="blessing">
              <b>{name}</b> 님이 보낸 기도
              <br />“{received}”
            </p>
            <p className="notice">메리 크리스마스! 평화와 빛이 함께하기를 빕니다.</p>
            <label htmlFor="rn">내 이름으로 보내기</label>
            <input
              id="rn"
              value={replyName}
              maxLength={9}
              placeholder="이름(9자까지)"
              onChange={(e) => setReplyName(e.target.value)}
            />
            <a
              className="ghost linkbtn"
              href={`/christmas?from=reply${cleanName(replyName) !== DEFAULT_NAME ? `&n=${encodeURIComponent(cleanName(replyName))}` : ''}`}
            >
              나도 기도 보내기
            </a>
          </section>
        ) : (
          <section className="send"></section>
        )
      ) : (
        <section className="send">
          {!lit && <p className="hint">트리 아래 별빛을 먼저 눌러 주세요</p>}
          <label htmlFor="pr">트리에 기도 적기</label>
          <textarea
            id="pr"
            value={prayer}
            maxLength={PRAYER_MAX}
            rows={3}
            placeholder="예: 우리 가족이 건강하게 한 해를 마치게 해 주세요"
            onChange={(e) => {
              setPrayer(e.target.value);
              setBoxed(false);
            }}
          />
          <p className="notice">
            {prayer.length}/{PRAYER_MAX}자 · 링크를 가진 누구나 이 기도 내용을 볼 수 있고, 서버에
            1년 동안 보관됩니다.
          </p>
          <label htmlFor="nm">보내는 사람 이름</label>
          <input
            id="nm"
            value={draft}
            maxLength={9}
            placeholder="이름(9자까지)"
            onChange={(e) => {
              setDraft(e.target.value);
              setBoxed(false);
            }}
          />
          <button
            type="button"
            disabled={!cleanPrayer(prayer) || making}
            onClick={() => void makeLink()}
          >
            🎁 선물상자에 담기
          </button>
          {boxed && (
            <>
              <Gift open={false} />
              <input
                ref={linkBox}
                className="linkbox"
                readOnly
                value={link}
                aria-label="만들어진 선물 링크"
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="row">
                <button onClick={share}>보내기</button>
                <button onClick={copy} className="ghost">
                  링크 복사
                </button>
                <a
                  className="ghost"
                  href={`https://band.us/plugin/share?body=${encodeURIComponent(msg)}&route=${encodeURIComponent(go('band'))}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  밴드
                </a>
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

      {/* 카드를 담은 뒤 · 받은 카드를 다 본 뒤: 가입과 «새 성지 소식 받기»(동의한 분만) — 2026-12-27 */}
      {(boxed || (received && finished)) && <CardFollowUp lang="ko" source="christmas" />}

      {(!received || finished) && (
        <>
          <a className="enter" href="/visit/?from=christmas">
            명동대성당 3D로 들어가 초 켜기
          </a>
          <p className="foot">
            3D는 처음 열 때 시간이 조금 걸립니다. 보낸 이름과 기도는 링크로 열어 볼 수 있도록 서버에
            1년 동안 보관됩니다.
          </p>
        </>
      )}
    </main>
  );
}

function Gift({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 120 110" className="gift" role="img" aria-label="선물상자">
      <rect x="18" y="48" width="84" height="56" rx="4" fill="#b3202f" />
      <rect x="54" y="48" width="12" height="56" fill="#ffd35e" />
      <g
        style={{
          transform: open ? 'translateY(-16px) rotate(-8deg)' : 'none',
          transformOrigin: '60px 44px',
          transition: 'transform .6s',
        }}
      >
        <rect x="12" y="34" width="96" height="16" rx="4" fill="#cf2a3b" />
        <rect x="54" y="34" width="12" height="16" fill="#ffd35e" />
        <path d="M60 34c-18-18-34-2-18 0zM60 34c18-18 34-2 18 0z" fill="#ffd35e" />
      </g>
    </svg>
  );
}

const CSS = `
.xmas{min-height:100dvh;background:linear-gradient(#08122b,#14234d 62%,#1b2f63);color:#f4f1e8;display:flex;flex-direction:column;align-items:center;padding:12px 16px 28px;position:relative;overflow:hidden;font-family:inherit}
.xmas .eyebrow{font-size:12px;letter-spacing:.14em;color:#e8c86a;margin:6px 0 0}
.xmas h1{font-size:22px;margin:4px 0 2px;text-align:center;line-height:1.3}
.xmas .scene{width:calc(100% + 32px);max-width:460px;height:auto;max-height:calc(100dvh - 120px);margin:0 -16px 0}
.xmas .star{cursor:pointer;transition:transform .9s cubic-bezier(.2,.8,.2,1)}
.xmas .star path{filter:drop-shadow(0 0 8px #ffe27a)}
.xmas .musicbtn{position:fixed;bottom:14px;right:14px;flex:none!important;width:auto!important;height:34px!important;padding:0 12px;font-size:13px!important;z-index:3;background:#0d1836!important;color:#fff!important;border:1px solid #e8c86a!important}
.xmas .skip{position:absolute;top:70px;right:14px;flex:none!important;width:auto!important;height:34px!important;padding:0 12px;font-size:13px!important;z-index:3;background:#0d1836!important;color:#fff!important;border:1px solid #e8c86a!important}
.xmas .tapcue{animation:bob 1.3s ease-in-out infinite}
.xmas .halo{animation:pulse 2.4s ease-in-out infinite}
.xmas .bulb.on{animation:tw 1.6s ease-in-out infinite;filter:drop-shadow(0 0 5px currentColor)}
.xmas .snow i{position:absolute;top:-10px;width:5px;height:5px;border-radius:50%;background:#fff;opacity:.8;animation:fall linear infinite}
.xmas textarea{border-radius:10px;border:1px solid #3a4c82;background:#0d1836;color:#fff;padding:10px 14px;font-size:16px;font-family:inherit;resize:none}
.xmas .gift{width:120px;height:110px;align-self:center}
.xmas .giftbtn{flex-direction:column;height:auto!important;background:transparent!important;color:#ffd35e!important;gap:4px}
.xmas .linkbtn{height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.xmas button:disabled{opacity:.45}
.xmas .blessing{font-size:19px;text-align:center;line-height:1.6;margin:8px 0 4px}
.xmas .blessing b{color:#ffd35e}
.xmas .hint{color:#b9c4e0;font-size:15px;margin:8px 0}
.xmas .send{width:min(100%,380px);margin-top:14px;display:flex;flex-direction:column;gap:8px}
.xmas label{font-size:14px;color:#e8c86a}
.xmas input{height:46px;border-radius:10px;border:1px solid #3a4c82;background:#0d1836;color:#fff;padding:0 14px;font-size:16px}
.xmas .row{display:flex;gap:8px}
.xmas button,.xmas .row a{flex:1;height:46px;border-radius:10px;border:0;background:#e8c86a;color:#1a1a2e;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.xmas .ghost{background:transparent!important;color:#f4f1e8!important;border:1px solid #5a6ea8!important}
.xmas .linkbox{height:40px;font-size:13px;color:#b9c4e0;text-overflow:ellipsis}
.xmas .notice{font-size:13px;color:#b9c4e0;margin:0;word-break:break-all}
.xmas .enter{margin-top:20px;width:min(100%,380px);height:52px;border-radius:12px;background:#9b1c2c;color:#fff;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.xmas .foot{font-size:12px;color:#8e9bbd;text-align:center;margin-top:10px;max-width:340px;line-height:1.5}
@keyframes fall{to{transform:translateY(110vh) translateX(18px)}}
@keyframes bob{0%,100%{transform:translate(200px,330px)}50%{transform:translate(200px,320px)}}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes pulse{0%,100%{opacity:.35}50%{opacity:.85}}
@media (prefers-reduced-motion:reduce){.xmas .snow i,.xmas .bulb.on{animation:none}
.xmas .halo{animation:none}
.xmas .tapcue{animation:none}}
`;
