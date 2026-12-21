import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Lightbulb, Share2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useModalFocus } from '@/shared/hooks/use-modal-focus';
import { fillPlaceholders, type TranslationKey } from '@/shared/i18n/dictionary';
import { useSettings } from '@/shared/i18n/use-settings';
import { HOLY_QUIZZES, pickText, type HolyQuiz, type QuizLevel } from '../data/holy-quiz';
import {
  QUIZ_SET_SIZE,
  loadSeen,
  markSeen,
  nextLevel,
  pickQuiz,
  rankIndex,
} from '../lib/daily-quiz';
import { quizCardUrl } from '../lib/quiz-card-link';

interface DailyQuizPopupProps {
  isOpen: boolean;
  onClose: () => void;
  /** 오늘 한 판의 첫 문항 위치 */
  startIndex: number;
  quizzes?: HolyQuiz[];
}

/**
 * 「오늘의 성지순례 퀴즈」 — 표지 → 5문제(적응형 난이도) → 결과 카드.
 *
 * 2026-12-21: 표지의 4단계 설명 글을 없애고, 퀴즈는 늘 1단계(새내기) 문제부터 낸다. 힌트 없이 맞히면 한 단계씩 어려워진다.
 * 표지에는 «퀴즈 시작하기»·«다음에 할게요»와, 그 아래 «퀴즈 카드 공유하기»(받은 사람이 비지트홀리코리아로 들어오게 하는 홍보 수단)만 둔다.
 *
 * 2026-11-01 개편 기록:
 *
 * 사장님 지적: 문제부터 불쑥 나오고 한 문제로 끝나 「왜 눌러야 하는지」도 「끝난 맛」도 없었다.
 * cpbc 「모두의 세례명」처럼 **표지 한 장**으로 무엇을 하는지 먼저 알려 주고,
 * 결과는 순례 단계(칭호)로 돌려줘 공유할 거리가 생기게 했다.
 * 그림·색은 세례명 카드(`design/세례명-공유카드/`)와 같은 크림 카드·남색 테두리·비둘기로 맞춘다.
 */
export function DailyQuizPopup({
  isOpen,
  onClose,
  startIndex,
  quizzes = HOLY_QUIZZES,
}: DailyQuizPopupProps) {
  const { t } = useSettings();
  const dialogRef = useModalFocus<HTMLDivElement>(isOpen, onClose);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          ref={dialogRef}
          className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('quizPopupTitle')}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* 남색 테두리 안의 크림 카드 — 세례명 카드와 같은 틀 */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative flex max-h-[94dvh] w-full max-w-md flex-col rounded-t-2xl bg-[#1f2f55] p-3 sm:rounded-2xl"
          >
            <button
              onClick={onClose}
              className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full text-[#1f2f55]/70 transition-colors hover:bg-[#1f2f55]/10"
              aria-label={t('close')}
            >
              <X size={22} />
            </button>
            <div className="flex-1 overflow-y-auto rounded-xl border border-[#d9d6cc] bg-[#f4f3ef]">
              {/* 닫으면 이 안이 통째로 사라져 다음에 열 때 표지부터 다시 시작한다 */}
              <QuizBody quizzes={quizzes} startIndex={startIndex} onClose={onClose} />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

type Phase = 'cover' | 'play' | 'result';

interface RoundResult {
  right: number;
  /** 힌트 없이 맞힌 가장 높은 단계(없으면 0) — 결과 칭호를 정한다 */
  peak: number;
}

function QuizBody({
  quizzes,
  startIndex,
  onClose,
}: {
  quizzes: HolyQuiz[];
  startIndex: number;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('cover');
  /** 몇 번째 판인가 — 「더 풀기」를 누르면 올라가 씨앗이 달라진다 */
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<RoundResult>({ right: 0, peak: 0 });

  if (phase === 'cover') {
    return <Cover onStart={() => setPhase('play')} onClose={onClose} />;
  }
  if (phase === 'play') {
    return (
      <Play
        key={round}
        quizzes={quizzes}
        seed={`${startIndex}|${round}`}
        onDone={(r) => {
          setResult(r);
          setPhase('result');
        }}
      />
    );
  }
  return (
    <Result
      result={result}
      total={QUIZ_SET_SIZE}
      onMore={() => {
        setRound((n) => n + 1);
        setPhase('play');
      }}
      onClose={onClose}
    />
  );
}

/** 비둘기 + 제목 + 주황 밑줄 — 표지와 결과에 같이 쓰는 카드 머리 */
function CardHead({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="text-center">
      <img src="/brand/dove.png" alt="" aria-hidden className="mx-auto h-16 w-auto" />
      <p className="mt-4 font-display text-base text-[#5b6b4e]">{kicker}</p>
      <h3 className="mt-2 whitespace-pre-line font-display text-[1.875rem] leading-tight text-[#1f2f55]">
        {title}
      </h3>
      <div className="mx-auto mt-4 h-[3px] w-14 rounded-full bg-[#c0703a]" aria-hidden />
    </div>
  );
}

/** 휴대폰은 기본 공유 창(카톡 포함), 안 되는 브라우저는 링크 복사로. 공유 주소는 받은 사람이 사이트로 들어오는 카드 쪽이다. */
function useShareQuizCard() {
  const { language, t } = useSettings();
  const [copied, setCopied] = useState(false);
  const share = async (rank?: number) => {
    const url = quizCardUrl(window.location.origin, language, rank);
    const text = t('quizShareCardText');
    try {
      if (navigator.share) return await navigator.share({ title: t('quizPopupTitle'), text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      // 공유 창을 닫은 경우 — 아무것도 하지 않는다
    }
  };
  return { share, copied };
}

function Cover({ onStart, onClose }: { onStart: () => void; onClose: () => void }) {
  const { t } = useSettings();
  const { share, copied } = useShareQuizCard();
  return (
    <div className="px-6 pb-6 pt-10">
      <CardHead kicker={t('quizCoverKicker')} title={t('quizPopupTitle')} />
      <p className="mt-5 whitespace-pre-line text-center text-base leading-relaxed text-app-text">
        {t('quizCoverLead')}
      </p>
      <button
        type="button"
        onClick={onStart}
        id="quiz-start"
        data-autofocus
        className="mt-7 min-h-14 w-full rounded-xl bg-[#1f2f55] px-4 text-lg font-bold text-white shadow-md transition-transform active:scale-[0.98]"
      >
        {t('quizStart')}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 min-h-11 w-full rounded-lg text-base font-bold text-app-text-muted"
      >
        {t('quizLater')}
      </button>
      <button
        type="button"
        onClick={() => void share()}
        id="quiz-share-card"
        className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1f2f55] bg-white px-4 text-base font-bold text-[#1f2f55]"
      >
        <Share2 size={18} aria-hidden />
        {t('quizShareCard')}
      </button>
      {copied && (
        <p className="mt-2 text-center text-sm font-bold text-[#1f2f55]" role="status">
          {t('quizCopied')}
        </p>
      )}
    </div>
  );
}

/** 풀이 아래 «출처» — 사실을 확인한 공식 누리집 쪽으로 가는 링크 */
function Sources({ quiz }: { quiz: HolyQuiz }) {
  const { language, t } = useSettings();
  if (!quiz.sources?.length) return null;
  return (
    <p className="text-sm leading-relaxed text-app-text-muted">
      <span className="font-bold">{t('quizSourceLabel')}</span>{' '}
      {quiz.sources.map((src, i) => (
        <span key={src.url}>
          {i > 0 && ' · '}
          <a
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 break-all underline underline-offset-2"
          >
            {language === 'ko' ? src.name.replace(/^[^·]*· /, '') : new URL(src.url).host}
            <ExternalLink size={12} aria-hidden />
          </a>
        </span>
      ))}
    </p>
  );
}

function Play({
  quizzes,
  seed,
  onDone,
}: {
  quizzes: HolyQuiz[];
  seed: string;
  onDone: (result: RoundResult) => void;
}) {
  const { language, t } = useSettings();
  /** 이 기기에서 이미 풀어 본 문제 — 안 푼 문제를 먼저 낸다(판이 시작될 때 한 번 읽는다) */
  const seen = useMemo(() => loadSeen(), []);
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState<QuizLevel>(1);
  const [usedIds, setUsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [right, setRight] = useState(0);
  const [peak, setPeak] = useState(0);
  /** 이번 문제 풀이에서 힌트를 열고 답했는가 */
  const [hintUsed, setHintUsed] = useState(false);

  const quiz = useMemo(
    () => pickQuiz({ quizzes, level, usedIds, seenIds: seen, seed: `${seed}|${step}` }),
    [quizzes, level, usedIds, seen, seed, step],
  );
  if (!quiz) return null;
  const answered = picked !== null;
  const correct = picked === quiz.answer;
  const answerChoice = quiz.choices[quiz.answer];
  const total = Math.min(QUIZ_SET_SIZE, quizzes.length);
  const isLast = step + 1 >= total;

  const choose = (i: number) => {
    setPicked(i);
    setHintUsed(hintOpen);
    markSeen(quiz.id);
    if (i === quiz.answer) {
      setRight((n) => n + 1);
      if (!hintOpen) setPeak((p) => Math.max(p, quiz.level ?? level));
    }
  };
  const next = () => {
    const finalPeak = peak;
    if (isLast) return onDone({ right, peak: finalPeak });
    setLevel(nextLevel(level, correct, hintUsed));
    setUsedIds(new Set([...usedIds, quiz.id]));
    setStep((s) => s + 1);
    setPicked(null);
    setHintOpen(false);
    setHintUsed(false);
  };

  return (
    <div className="space-y-4 px-5 pb-6 pt-6">
      {/* 진행 점 — 몇 개 남았는지 보여야 끝까지 푼다 */}
      <div className="flex items-center gap-3 pr-12">
        <p className="text-sm font-bold text-[#5b6b4e]">
          {fillPlaceholders(t('quizStepOf'), { n: step + 1, total })}
        </p>
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-2 w-6 rounded-full ${i <= step ? 'bg-[#c0703a]' : 'bg-[#d9d6cc]'}`}
            />
          ))}
        </div>
      </div>

      <p className="font-display text-xl leading-snug text-[#1f2f55]">
        {pickText(quiz.question, language)}
      </p>

      <ul className="space-y-2">
        {quiz.choices.map((choice, i) => {
          const isAnswer = answered && i === quiz.answer;
          const isWrongPick = answered && i === picked && !correct;
          return (
            <li key={`${quiz.id}-${i}`}>
              <button
                type="button"
                disabled={answered}
                onClick={() => choose(i)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-[1.5px] px-3 py-2 text-left text-base font-bold shadow-sm transition-colors disabled:cursor-default ${
                  isAnswer
                    ? 'border-green-700 bg-green-50 text-green-800'
                    : isWrongPick
                      ? 'border-red-700 bg-red-50 text-red-800'
                      : 'border-[#d9d6cc] bg-white text-[#1f2f55] hover:border-[#1f2f55] disabled:opacity-60'
                }`}
              >
                <span
                  aria-hidden
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    isAnswer
                      ? 'bg-green-700 text-white'
                      : isWrongPick
                        ? 'bg-red-700 text-white'
                        : 'bg-[#e6eaf3] text-[#1f2f55]'
                  }`}
                >
                  {isAnswer ? '✓' : isWrongPick ? '✕' : i + 1}
                </span>
                {pickText(choice, language)}
              </button>
            </li>
          );
        })}
      </ul>

      {!answered &&
        (hintOpen ? (
          <p className="rounded-lg bg-white p-3 text-base leading-relaxed text-app-text">
            💡 {pickText(quiz.hint, language)}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => setHintOpen(true)}
            className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-base font-bold text-[#1f2f55]"
          >
            <Lightbulb size={18} aria-hidden />
            {t('quizHintShow')}
          </button>
        ))}

      {answered && (
        <section aria-live="polite" className="space-y-3">
          <p className={`text-lg font-extrabold ${correct ? 'text-green-800' : 'text-red-800'}`}>
            {correct
              ? t('quizCorrect')
              : fillPlaceholders(t('quizWrong'), {
                  answer: answerChoice ? pickText(answerChoice, language) : '',
                })}
          </p>
          <p className="rounded-lg bg-white p-3 text-base leading-relaxed text-app-text">
            {pickText(quiz.explanation, language)}
          </p>
          <Sources quiz={quiz} />
          <button
            type="button"
            onClick={next}
            id="quiz-next"
            className="min-h-14 w-full rounded-xl bg-[#1f2f55] px-4 text-lg font-bold text-white"
          >
            {isLast ? t('quizSeeResult') : t('quizNextQuestion')}
          </button>
        </section>
      )}
    </div>
  );
}

const RANK_KEYS: TranslationKey[] = ['quizRank0', 'quizRank1', 'quizRank2', 'quizRank3'];

function Result({
  result,
  total,
  onMore,
  onClose,
}: {
  result: RoundResult;
  total: number;
  onMore: () => void;
  onClose: () => void;
}) {
  const { t } = useSettings();
  const { share, copied } = useShareQuizCard();
  const rankNo = rankIndex(result.peak);
  const rank = t(RANK_KEYS[rankNo] ?? 'quizRank0');
  const { right } = result;

  return (
    <div className="px-6 pb-6 pt-10">
      <CardHead kicker={fillPlaceholders(t('quizResultScore'), { right, total })} title={rank} />
      <p className="mt-3 text-center text-2xl tracking-widest text-[#c0703a]" aria-hidden>
        {'★'.repeat(right)}
        <span className="text-[#d9d6cc]">{'★'.repeat(Math.max(0, total - right))}</span>
      </p>
      <p className="mt-4 text-center text-base text-app-text">{t('quizResultNote')}</p>
      <button
        type="button"
        onClick={onMore}
        className="mt-6 min-h-14 w-full rounded-xl bg-[#1f2f55] px-4 text-lg font-bold text-white"
      >
        {t('quizMore')}
      </button>
      <button
        type="button"
        onClick={() => void share(rankNo)}
        className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1f2f55] bg-white px-4 text-base font-bold text-[#1f2f55]"
      >
        <Share2 size={18} aria-hidden />
        {t('quizShareCard')}
      </button>
      {copied && (
        <p className="mt-2 text-center text-sm font-bold text-[#1f2f55]" role="status">
          {t('quizCopied')}
        </p>
      )}
      <button
        type="button"
        onClick={onClose}
        className="mt-2 min-h-11 w-full rounded-lg text-base font-bold text-app-text-muted"
      >
        {t('close')}
      </button>
    </div>
  );
}
