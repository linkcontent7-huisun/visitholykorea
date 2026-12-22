import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  cardUrl,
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
const BULBS: [number, number, string][] = [
  [200, 150, '#ff6b5e'],
  [168, 190, '#ffd35e'],
  [232, 196, '#7bd6ff'],
  [140, 236, '#ffd35e'],
  [200, 240, '#ff6b5e'],
  [262, 238, '#7bd6ff'],
  [112, 292, '#7bd6ff'],
  [168, 296, '#ff6b5e'],
  [232, 292, '#ffd35e'],
  [288, 296, '#ff6b5e'],
  [92, 348, '#ffd35e'],
  [150, 352, '#7bd6ff'],
  [210, 350, '#ffd35e'],
  [268, 350, '#7bd6ff'],
  [316, 346, '#ff6b5e'],
];

export default function ChristmasCardPage() {
  const [params] = useSearchParams();
  const name = useMemo(() => cleanName(params.get('n')), [params]);
  const received = useMemo(() => cleanPrayer(params.get('p')), [params]);
  const [lit, setLit] = useState(false);
  const litNow = lit || !!received;
  const [opened, setOpened] = useState(false);
  const [boxed, setBoxed] = useState(false);
  const [prayer, setPrayer] = useState('');
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const mine = name !== DEFAULT_NAME;

  const go = (from: string) => {
    const n = cleanName(draft) === DEFAULT_NAME ? '' : cleanName(draft);
    // 보내는 링크는 미리보기(og)를 띄우는 /api/christmas-card 로 — 열면 곧바로 /christmas 로 옮겨 간다
    return cardUrl(n || (mine ? name : ''), from, prayer, '/api/christmas-card');
  };
  const msg = '성탄 기도 선물을 보냈어요 🎁\n선물상자를 눌러 보세요 👇';

  const share = async () => {
    const url = go('copy');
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
    try {
      await navigator.clipboard.writeText(url);
      setNotice('링크를 복사했습니다. 붙여 넣어 보내 주세요.');
    } catch {
      setNotice(url);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(go('copy'));
      setNotice('링크를 복사했습니다.');
    } catch {
      setNotice(go('copy'));
    }
  };

  return (
    <main className="xmas">
      <style>{CSS}</style>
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
      <p className="eyebrow">VISIT HOLY KOREA · 성탄</p>
      <h1>
        {received
          ? `${name} 님이 선물을 보냈어요`
          : lit
            ? '기도를 적어 선물상자에 담아요'
            : '별을 눌러 보세요'}
      </h1>
      <svg viewBox="0 0 400 470" role="img" aria-label="명동대성당 앞 성탄 트리" className="scene">
        <g fill="#0f1b3a">
          <path
            d="M20 440V250l22-40 22 40v60h28v-80l30-60 30 60v80h30V150l16-40 16 40v290z"
            opacity=".0"
          />
        </g>
        <g fill="#16264f" opacity=".95">
          <path d="M0 440V300h34l16-70 16 70h30V250l26-80 26 80v50h24V190l12-90 12 90v110h22l14-50 14 50h40v140z" />
          <rect x="262" y="130" width="14" height="170" />
          <path d="M255 130l14-46 14 46z" />
          <rect x="236" y="190" width="10" height="110" />
          <path d="M231 190l10-34 10 34z" />
        </g>
        <path d="M0 440h400v30H0z" fill="#cfdbf0" />
        <rect x="190" y="396" width="20" height="44" fill="#6b4a2e" />
        <g fill="#14532d">
          <path d="M200 112l62 118h-34l76 100h-52l66 80H82l66-80H96l76-100h-34z" />
        </g>
        <g fill="#1d7a43">
          <path d="M200 132l46 92h-26l62 84H118l62-84h-26z" opacity=".55" />
        </g>
        {BULBS.map(([x, y, c], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="6"
            fill={litNow ? c : '#37503f'}
            className={litNow ? 'bulb on' : 'bulb'}
            style={{ animationDelay: `${(i % 5) * 0.3}s` }}
          />
        ))}
        <g
          className={litNow ? 'star up' : 'star'}
          onClick={() => setLit(true)}
          role="button"
          aria-label="별 켜기"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setLit(true);
          }}
        >
          <circle
            cx="200"
            cy={litNow ? 100 : 40}
            r="34"
            fill="#ffd35e"
            opacity={litNow ? 0.28 : 0.18}
            className="halo"
          />
          <path
            transform={`translate(200 ${litNow ? 100 : 40})`}
            d="M0-22l6.6 14.4 15.6 1.8-11.6 10.6 3.2 15.6L0 12 -13.8 20.4l3.2-15.6L-22-7.8l15.6-1.8z"
            fill="#ffe27a"
            stroke="#fff3b0"
            strokeWidth="2"
          />
        </g>
      </svg>

      {received ? (
        <section className="send">
          <button
            type="button"
            className="giftbtn"
            onClick={() => setOpened(true)}
            aria-expanded={opened}
          >
            <Gift open={opened} />
            {!opened && <span>선물상자를 열어 보세요</span>}
          </button>
          {opened && (
            <p className="blessing">
              <b>{name}</b> 님이 보낸 기도
              <br />“{received}”
            </p>
          )}
          <a className="ghost linkbtn" href="/christmas?from=reply">
            나도 기도 보내기
          </a>
        </section>
      ) : (
        <section className="send">
          {!lit && <p className="hint">트리 위에 떠 있는 별을 먼저 눌러 주세요</p>}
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
            {prayer.length}/{PRAYER_MAX}자 · 링크를 가진 누구나 이 기도 내용을 볼 수 있습니다.
          </p>
          <label htmlFor="nm">보내는 사람 이름</label>
          <input
            id="nm"
            value={draft}
            maxLength={9}
            placeholder="이름(9자까지)"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="button" disabled={!cleanPrayer(prayer)} onClick={() => setBoxed(true)}>
            🎁 선물상자에 담기
          </button>
          {boxed && (
            <>
              <Gift open={false} />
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

      <a className="enter" href="/visit/?from=christmas">
        명동대성당 3D로 들어가 초 켜기
      </a>
      <p className="foot">
        3D는 처음 열 때 시간이 조금 걸립니다. 이름과 기도는 이 링크에만 담기고 서버에 저장되지
        않습니다.
      </p>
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
.xmas{min-height:100dvh;background:linear-gradient(#08122b,#14234d 62%,#1b2f63);color:#f4f1e8;display:flex;flex-direction:column;align-items:center;padding:20px 16px 36px;position:relative;overflow:hidden;font-family:inherit}
.xmas .eyebrow{font-size:12px;letter-spacing:.14em;color:#e8c86a;margin:6px 0 0}
.xmas h1{font-size:22px;margin:8px 0 4px;text-align:center;line-height:1.3}
.xmas .scene{width:calc(100% + 32px);max-width:460px;height:auto;margin:4px -16px 0}
.xmas .star{cursor:pointer;transition:transform .9s cubic-bezier(.2,.8,.2,1)}
.xmas .star path{filter:drop-shadow(0 0 8px #ffe27a)}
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
.xmas .notice{font-size:13px;color:#b9c4e0;margin:0;word-break:break-all}
.xmas .enter{margin-top:20px;width:min(100%,380px);height:52px;border-radius:12px;background:#9b1c2c;color:#fff;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.xmas .foot{font-size:12px;color:#8e9bbd;text-align:center;margin-top:10px;max-width:340px;line-height:1.5}
@keyframes fall{to{transform:translateY(110vh) translateX(18px)}}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes pulse{0%,100%{opacity:.18}50%{opacity:.42}}
@media (prefers-reduced-motion:reduce){.xmas .snow i,.xmas .bulb.on,.xmas .halo{animation:none}}
`;
