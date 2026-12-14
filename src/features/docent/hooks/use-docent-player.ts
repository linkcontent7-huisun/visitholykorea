import { useEffect, useRef, useState } from 'react';
import { env } from '@/shared/config/env';
import { SPEECH_LOCALE, type Language } from '@/shared/i18n/dictionary';
import { loadManifest, resolveAudioUrl, type AudioManifest } from '../lib/audio-files';
import type { DocentChapter } from '../lib/chapters';
import {
  detectHeadphones,
  isAndroid,
  isCoarsePointer,
  verifyWithMicPermission,
  type HeadphoneState,
} from '../lib/headphones';
import {
  applyMediaSession,
  clearMediaSession,
  createSilentLoop,
  type SilentLoop,
} from '../lib/pocket-playback';

/** 확인을 한 번 받으면 같은 방문(세션) 동안은 다시 묻지 않는다. */
const EARPHONE_OK_KEY = 'vhk_docent_earphone_ok';

/**
 * 챕터를 순서대로 읽어주는 재생기.
 *
 * 브라우저 내장 TTS(speechSynthesis)를 쓴다 — 별도 비용·서버가 없다.
 * 일시정지는 pause/resume 대신 **정지 후 같은 챕터 처음부터 다시 재생**으로
 * 구현했다. iOS 사파리에서 pause() 가 자주 먹통이 되는데, 챕터가 3~6문장이라
 * 처음부터 다시 들어도 잃는 것이 적다.
 *
 * 모바일 방어 (2026-08-28 1차, 2026-08-31 2차 — 실사용 "소리가 안 난다" 제보):
 * - 카카오톡 인앱 브라우저 등은 speechSynthesis 가 없거나 소리를 못 낸다
 *   → isSupported 로 알리고, 글 읽기 모드로 동작한다
 * - 안드로이드 크롬은 cancel() 직후의 speak() 를 무시하는 버그가 있다
 *   → 250ms 안에 시작되지 않으면 **새 utterance 로** 한 번 재시도한다
 * - 크롬은 참조가 사라진 utterance 를 GC 로 중간에 끊거나 긴 발화를 멈춘다
 *   → utterance 를 ref 로 붙잡고, 재생 중 10초마다 resume() 으로 깨운다
 * - 음성 목록은 비동기로 채워진다 (첫 호출에 빈 배열) → voiceschanged 를 기다린다
 * - 기기에 해당 언어 음성이 없으면 소리가 안 나거나 엉뚱한 발음이 된다
 *   → 언어에 맞는 음성을 직접 골라 물리고, 없으면 그 사실을 따로 알린다
 */
/** 고령 순례자는 느리게, 익숙한 사용자는 빠르게 — 세 단계면 충분하다. */
export const SPEECH_RATES = [
  { key: 'slow', rate: 0.8 },
  { key: 'normal', rate: 0.95 },
  { key: 'fast', rate: 1.15 },
] as const;

export type SpeechRateKey = (typeof SPEECH_RATES)[number]['key'];

/** 음성 파일은 «보통»이 원래 빠르기(1.0)다 — 내장 음성 속도를 보통 기준 비율로 옮긴다. */
const FILE_RATE_BASE = SPEECH_RATES[1].rate;

/** QA 브라우저(`scripts/qa/silence.js`)가 소리 없이 낭독 여부를 확인하는 기록. 파일 재생도 남긴다. */
function recordQa(entry: { text: string; lang: string; file: string }) {
  const log = (window as unknown as { __qaTts?: unknown[] }).__qaTts;
  if (Array.isArray(log)) log.push({ ...entry, text: entry.text.slice(0, 80) });
}

/** 사용자가 멈췄을 때도 브라우저는 error 를 던진다 — 이건 고장이 아니다. */
const BENIGN_ERRORS = new Set(['interrupted', 'canceled', 'cancelled']);

function detectSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/**
 * 같은 언어라도 기기에는 낡은 합성음과 신경망 음성이 섞여 있다.
 * "기계 목소리 같다"는 제보(2026-08-31)의 대부분은 낡은 쪽이 걸려서다.
 * 이름에 아래 표시가 있으면 최신 음성이므로 먼저 고른다.
 */
const NATURAL_VOICE_HINT = /natural|neural|online|google|siri|premium|enhanced|wavenet/i;

/**
 * 로케일에 맞는 음성을 고른다. 언어가 맞는 것 중 **자연스러운 음성 우선**,
 * ko-KR 정확히 일치 → ko 로 시작 → 없으면 null.
 *
 * 기기 기본 음성에 맡기면 한국어 문장을 영어 음성이 읽어버리는 일이 잦다.
 * (안드로이드에서 한국어 TTS 데이터를 안 받은 기기가 실제로 그렇다.)
 */
export function pickVoice(
  voices: SpeechSynthesisVoice[],
  locale: string,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const want = locale.toLowerCase();
  const base = want.split('-')[0]!;
  const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');

  const exact = voices.filter((v) => norm(v) === want);
  const sameLang = voices.filter((v) => norm(v) === base || norm(v).startsWith(base + '-'));
  const best = (list: SpeechSynthesisVoice[]) =>
    list.find((v) => NATURAL_VOICE_HINT.test(v.name)) ?? list[0] ?? null;

  return best(exact) ?? best(sameLang);
}

/**
 * 한 챕터를 문장 단위로 끊는다.
 *
 * 긴 문단을 통째로 넘기면 합성기가 쉼 없이 밀어붙여 기계처럼 들린다.
 * 문장마다 따로 발화하면 사이에 자연스러운 호흡이 생기고, 중간에 멈추기도 쉽다.
 */
export function splitSentences(text: string): string[] {
  // (?<=…) lookbehind 는 iOS 16.3 이하 사파리에서 SyntaxError 다.
  // 번들이 하나라서 이 한 줄이 앱 전체를 흰 화면으로 만든다 — 절대 되돌리지 말 것.
  const matched = text.match(/[^.!?。？！]*[.!?。？！]+|[^.!?。？！]+$/g);
  return (matched ?? [text]).map((s) => s.trim()).filter(Boolean);
}

/** 음성 목록은 비동기로 채워진다. 준비될 때까지 구독한다. */
function useVoices(isSupported: boolean): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!isSupported) return;
    // getVoices 를 갖추지 않은 구현(테스트 더블·일부 인앱 브라우저)에서도 죽지 않는다
    const read = () => {
      const list = window.speechSynthesis?.getVoices?.() ?? [];
      if (list.length > 0) setVoices(list);
    };
    read();
    window.speechSynthesis?.addEventListener?.('voiceschanged', read);
    // voiceschanged 를 안 쏘는 브라우저가 있어 초반에 몇 번 더 확인한다
    const timers = [250, 750, 1500].map((ms) => window.setTimeout(read, ms));
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', read);
      timers.forEach(window.clearTimeout);
    };
  }, [isSupported]);

  return voices;
}

export function useDocentPlayer(chapters: DocentChapter[], language: Language) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);
  // 재생 막대 — 초 단위 시간은 TTS 가 주지 않아서, 문장 몇 개 중 몇 번째인지로 진행을 보여준다.
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [totalSentences, setTotalSentences] = useState(0);
  const [rateIndex, setRateIndex] = useState(1); // 보통에서 시작
  const rateRef = useRef<number>(SPEECH_RATES[1]!.rate);
  const isSupported = detectSupport();
  const voices = useVoices(isSupported);

  /**
   * 미리 만든 음성 파일(`../lib/audio-files.ts`). 자리 주소(VITE_DOCENT_AUDIO_BASE)가 비었거나
   * 목록을 못 받으면 manifest 는 null 이고, 아래 동작은 전부 예전 그대로(내장 음성)다.
   */
  const [manifest, setManifest] = useState<AudioManifest | null>(null);
  const audioLanguage = chapters.find((c) => c.audio)?.audio?.language;
  useEffect(() => {
    setManifest(null);
    if (!audioLanguage || !env.docentAudioBase) return;
    let alive = true;
    void loadManifest(audioLanguage).then((m) => {
      if (alive) setManifest(m);
    });
    return () => {
      alive = false;
    };
  }, [audioLanguage]);
  const manifestRef = useRef(manifest);
  manifestRef.current = manifest;
  const fileUrlFor = (chapter: DocentChapter | undefined) =>
    resolveAudioUrl(env.docentAudioBase, manifestRef.current, chapter?.audio);
  const hasFiles = manifest !== null && chapters.some((c) => fileUrlFor(c) !== null);
  /** 소리를 낼 길이 하나라도 있는가 — 내장 음성이 없는 곳(카카오톡 인앱 등)도 파일이면 들린다 */
  const canPlay = isSupported || hasFiles;
  // 파일 재생기는 하나를 계속 쓴다 — 처음 누른 그 동작에서 만든 것이라 모바일이 자동 넘김을 허락한다
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isFileVoice, setIsFileVoice] = useState(false);
  const isFileVoiceRef = useRef(false);
  const setFileVoice = (on: boolean) => {
    isFileVoiceRef.current = on;
    setIsFileVoice(on);
  };

  const locale = SPEECH_LOCALE[language];
  const voice = pickVoice(voices, locale);
  /** 목록을 받았는데도 그 언어 음성이 없으면, 눌러도 소리가 안 날 것을 미리 안다. */
  const isVoiceMissing = isSupported && voices.length > 0 && voice === null && !hasFiles;

  /**
   * 성당 예절 가드 — 휴대폰·태블릿에서는 이어폰 없이 재생하지 않는다.
   * 'confirm': 감지가 안 되는 기기 → 이어폰 연결을 정중히 확인받는다
   * 'blocked': 장치 목록에서 이어폰이 없다고 확인됨 → 재생을 막는다
   */
  const [headphoneGate, setHeadphoneGate] = useState<'confirm' | 'blocked' | null>(null);
  const headphonesRef = useRef<HeadphoneState>('unknown');
  /**
   * 이어폰 확인 단추를 제목 밑에 처음부터 보여 줄지 — 휴대폰·태블릿에서 아직 확인 전이면 true
   * (사장님 2026-12-14: «오디오 가이드» 바로 밑에 «이어폰을 연결했어요»).
   */
  const [earphoneOk, setEarphoneOk] = useState(() => {
    if (!isCoarsePointer()) return true;
    try {
      return sessionStorage.getItem(EARPHONE_OK_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!canPlay || !isCoarsePointer()) return;
    let alive = true;
    const check = async () => {
      const state = await detectHeadphones();
      if (!alive) return;
      headphonesRef.current = state;
      // 재생 중에 이어폰이 뽑히면 즉시 멈춘다 — 스피커로 새어 나가기 전에
      if (state === 'none') {
        window.speechSynthesis?.cancel();
        audioRef.current?.pause();
        setIsPlaying(false);
        setHeadphoneGate('blocked');
      } else if (state === 'connected') {
        setHeadphoneGate(null);
        setEarphoneOk(true);
      }
    };
    check();
    navigator.mediaDevices?.addEventListener?.('devicechange', check);
    return () => {
      alive = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', check);
    };
  }, [canPlay]);

  const earphoneConfirmed = () => {
    try {
      return sessionStorage.getItem(EARPHONE_OK_KEY) === '1';
    } catch {
      return false;
    }
  };

  // cancel() 도 onend 를 부르는 브라우저가 있다 — 의도한 정지 뒤에 낡은
  // onend 가 다음 챕터를 재생하지 못하게, 재생 세션 번호로 구분한다.
  const sessionRef = useRef(0);
  const chaptersRef = useRef(chapters);
  chaptersRef.current = chapters;
  const voiceRef = useRef<SpeechSynthesisVoice | null>(voice);
  voiceRef.current = voice;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  // 크롬이 지역변수 utterance 를 GC 로 수거해 소리가 끊기는 버그 방지
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  /**
   * 주머니 재생(2026-10-12): 화면을 꺼도 읽기가 이어지게 하는 장치들.
   * - silentLoopRef: 재생 중 무음 오디오를 틀어 OS 가 탭을 재우지 않게 한다
   * - resumeRef: OS 가 TTS 를 끊었을 때 **읽던 문장부터** 다시 시작하는 함수
   * 자세한 배경은 `../lib/pocket-playback.ts`.
   */
  const silentLoopRef = useRef<SilentLoop | null | undefined>(undefined);
  const resumeRef = useRef<(() => void) | null>(null);

  // 화면을 나가거나 성지(챕터 목록)가 바뀌면 읽던 음성을 멈춘다.
  useEffect(() => {
    setCurrentIndex(0);
    setIsPlaying(false);
    return () => {
      sessionRef.current += 1;
      window.speechSynthesis?.cancel();
      audioRef.current?.pause();
    };
  }, [chapters]);

  // 크롬이 긴 발화를 일시정지 상태로 멈춰버리는 버그 — 재생 중에는 주기적으로 깨운다
  useEffect(() => {
    if (!isPlaying || !isSupported) return;
    const keepalive = window.setInterval(() => window.speechSynthesis.resume(), 10000);
    return () => window.clearInterval(keepalive);
  }, [isPlaying, isSupported]);

  // 재생이 끝나거나 멈추면 무음 오디오도 끈다 — 켜 둔 채 두면 배터리만 먹는다
  useEffect(() => {
    if (isPlaying) return;
    silentLoopRef.current?.stop();
  }, [isPlaying]);
  useEffect(() => () => silentLoopRef.current?.stop(), []);

  /**
   * 화면이 다시 켜졌는데 "재생 중"인 채 조용하면 OS 가 TTS 를 끊은 것이다
   * (iOS 가 잠금 시 그렇게 한다). 읽던 문장부터 다시 읽는다.
   * 문장 사이의 짧은 공백과 구분하려고 잠깐 기다린 뒤 판정한다.
   */
  useEffect(() => {
    if (!isPlaying || !canPlay) return;
    let timer = 0;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      // 파일 재생: OS 가 멈춰 두었으면 그 자리부터 다시 튼다
      if (isFileVoiceRef.current) {
        const a = audioRef.current;
        // 다시 틀기를 OS 가 거부하면(iOS 등) «재생 중» 표시만 남지 않게 멈춤으로 돌린다
        if (a && a.paused && !a.ended) a.play().catch(() => setIsPlaying(false));
        return;
      }
      if (!isSupported) return;
      window.speechSynthesis.resume();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
        resumeRef.current?.();
      }, 300);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearTimeout(timer);
    };
  }, [isPlaying, isSupported, canPlay]);

  // 잠금화면·이어폰 버튼 → 도슨트 조작. 최신 함수를 ref 로 넘겨 매 렌더 재등록을 피한다.
  const actionsRef = useRef({ play: () => {}, pause: () => {}, next: () => {}, prev: () => {} });
  useEffect(() => {
    if (!canPlay) return;
    const chapter = chapters[currentIndex];
    if (!chapter) return;
    applyMediaSession(
      {
        title: chapter.title,
        onPlay: () => actionsRef.current.play(),
        onPause: () => actionsRef.current.pause(),
        onNext: currentIndex + 1 < chapters.length ? () => actionsRef.current.next() : null,
        onPrevious: currentIndex > 0 ? () => actionsRef.current.prev() : null,
      },
      isPlaying,
    );
  }, [canPlay, chapters, currentIndex, isPlaying]);
  useEffect(() => () => clearMediaSession(), []);

  /**
   * @param forceSpeech 파일을 못 틀었을 때(끊김·404·형식) 같은 챕터를 내장 음성으로 다시 읽는다
   */
  const playFrom = (index: number, forceSpeech = false) => {
    const chapter = chaptersRef.current[index];
    if (!chapter) return;
    const fileUrl = forceSpeech ? null : fileUrlFor(chapter);
    // 음성이 없는 브라우저(카카오톡 인앱 등)에서도 챕터 본문 읽기는 되게 한다
    if (!isSupported && !fileUrl) {
      audioRef.current?.pause();
      setCurrentIndex(index);
      if (forceSpeech) {
        setIsPlaying(false);
        setHasError(true);
      }
      return;
    }
    // 성당 예절 가드: 휴대폰·태블릿은 이어폰이 확인되기 전에는 소리를 내지 않는다
    if (isCoarsePointer() && headphonesRef.current !== 'connected' && !earphoneConfirmed()) {
      setCurrentIndex(index);
      setHeadphoneGate(headphonesRef.current === 'none' ? 'blocked' : 'confirm');
      return;
    }
    sessionRef.current += 1;
    const session = sessionRef.current;
    setHasError(false);

    // 주머니 재생: 버튼을 누른 그 동작 안에서 무음 오디오를 시작해야 모바일이 허용한다.
    // 자동으로 다음 챕터로 넘어올 때는 이미 켜져 있어 아무 일도 안 한다.
    if (silentLoopRef.current === undefined) silentLoopRef.current = createSilentLoop();
    silentLoopRef.current?.start();

    if (fileUrl) {
      playFile(index, chapter, fileUrl, session);
      return;
    }
    audioRef.current?.pause();
    setFileVoice(false);

    // 문장 단위로 끊어 읽어야 사이에 호흡이 생긴다 (한 문단 통짜는 기계처럼 들린다)
    const sentences = splitSentences(chapter.narration);
    setTotalSentences(sentences.length);
    setSentenceIndex(0);
    // OS 가 끊었을 때 돌아올 문장 — onend 가 넘어갈 때마다 갱신된다
    let spokenSentence = 0;

    /**
     * 매번 새 utterance 를 만든다. 이미 한 번 speak 에 넘긴 객체를 다시 넘기면
     * 사파리·크롬이 error 를 던지거나 두 번 읽는다 — 재시도가 오히려 고장을
     * 만들던 원인이었다.
     */
    const build = (sentenceIndex: number) => {
      const u = new SpeechSynthesisUtterance(sentences[sentenceIndex] ?? chapter.narration);
      // 영어 본문을 한국어 음성이 읽으면 알아들을 수 없다 — 언어를 맞춘다.
      u.lang = localeRef.current;
      if (voiceRef.current) u.voice = voiceRef.current;
      u.rate = rateRef.current;
      u.onend = () => {
        if (sessionRef.current !== session) return;
        const nextSentence = sentenceIndex + 1;
        if (nextSentence < sentences.length) {
          spokenSentence = nextSentence;
          setSentenceIndex(nextSentence);
          window.speechSynthesis.speak(build(nextSentence));
          return;
        }
        const next = index + 1;
        if (next < chaptersRef.current.length) playFrom(next);
        else setIsPlaying(false);
      };
      u.onerror = (event) => {
        if (sessionRef.current !== session) return;
        // 사용자가 멈춰서 난 error 를 고장으로 표시하지 않는다
        if (event?.error && BENIGN_ERRORS.has(event.error)) return;
        setIsPlaying(false);
        setHasError(true);
      };
      utteranceRef.current = u;
      return u;
    };

    // 읽고 있을 때만 취소한다. 조용한데 부르는 cancel() 은 크롬에서 바로 뒤의
    // speak() 를 삼키는 원인이 된다.
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
    resumeRef.current = () => {
      if (sessionRef.current !== session) return;
      window.speechSynthesis.speak(build(spokenSentence));
    };
    window.speechSynthesis.speak(build(0));
    // 안드로이드 크롬: cancel 직후의 speak 가 무시되는 버그 — 시작 안 됐으면 한 번 재시도
    window.setTimeout(() => {
      if (sessionRef.current !== session) return;
      if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        window.speechSynthesis.speak(build(0));
      }
    }, 250);
    setCurrentIndex(index);
    setIsPlaying(true);
  };

  /** 미리 만든 음성 파일로 한 챕터를 튼다. 못 틀면 같은 챕터를 내장 음성으로 넘긴다. */
  const playFile = (index: number, chapter: DocentChapter, url: string, session: number) => {
    if (isSupported && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    const a = (audioRef.current ??= new Audio());
    const fallback = () => {
      if (sessionRef.current !== session) return;
      playFrom(index, true);
    };
    a.onended = () => {
      if (sessionRef.current !== session) return;
      const next = index + 1;
      if (next < chaptersRef.current.length) playFrom(next);
      else setIsPlaying(false);
    };
    a.onerror = fallback;
    // 재생 막대 — 파일은 길이를 알려 주므로 시간 비율로 보여 준다(문장 개수 대신 천분율)
    a.ontimeupdate = () => {
      if (sessionRef.current !== session || !(a.duration > 0)) return;
      setTotalSentences(1000);
      setSentenceIndex(Math.min(1000, Math.floor((a.currentTime / a.duration) * 1000)));
    };
    a.src = url;
    // src 를 바꾸면 속도가 기본값으로 돌아간다 — 바꾼 뒤에 정한다
    a.defaultPlaybackRate = rateRef.current / FILE_RATE_BASE;
    a.playbackRate = rateRef.current / FILE_RATE_BASE;
    setTotalSentences(0);
    setSentenceIndex(0);
    recordQa({ text: chapter.narration, lang: localeRef.current, file: url });
    resumeRef.current = () => {
      if (sessionRef.current !== session) return;
      a.play().catch(() => {});
    };
    a.play().catch((err: unknown) => {
      // 새 src 로 바꾸며 앞의 play() 가 끊긴 것(AbortError)은 고장이 아니다
      if ((err as { name?: string } | null)?.name === 'AbortError') return;
      fallback();
    });
    setFileVoice(true);
    setCurrentIndex(index);
    setIsPlaying(true);
  };

  const stop = () => {
    sessionRef.current += 1;
    resumeRef.current = null;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    setIsPlaying(false);
    setSentenceIndex(0);
  };

  const [isVerifying, setIsVerifying] = useState(false);

  const unlockAndPlay = () => {
    try {
      sessionStorage.setItem(EARPHONE_OK_KEY, '1');
    } catch {
      /* 시크릿 모드 등에서 실패해도 이번 화면에서는 재생되게 둔다 */
    }
    headphonesRef.current = 'connected';
    setHeadphoneGate(null);
    setEarphoneOk(true);
    playFrom(currentIndex);
  };

  /**
   * "이어폰을 연결했어요" — 사용자의 확인을 받고 재생을 이어간다.
   *
   * 안드로이드(갤럭시 등)에서는 말로만 믿지 않는다. 마이크 권한으로 장치
   * 목록을 읽어 이어폰이 정말 있는지 확인하고, 내장 마이크뿐이면 차단한다.
   * 안내문을 읽지 않고 버튼만 누르는 경우를 잡기 위해서다. 확인이 불가능한
   * 기기(권한 거부·마이크 없는 유선 이어폰)는 확인을 믿고 재생한다 —
   * 검증 한계로 정직한 사용자를 잠그지 않는다.
   */
  /** 차단 경고는 한 번만 — 두 번째 확인은 사람의 말을 믿는다. 영구 잠금은 버그다. */
  const warnedRef = useRef(false);

  const confirmHeadphones = async () => {
    if (!isAndroid() || warnedRef.current) {
      unlockAndPlay();
      return;
    }
    setIsVerifying(true);
    const state = await verifyWithMicPermission();
    setIsVerifying(false);
    if (state === 'none') {
      warnedRef.current = true;
      setHeadphoneGate('blocked');
      return;
    }
    unlockAndPlay();
  };

  const toggle = () => {
    if (isPlaying) stop();
    else playFrom(currentIndex);
  };

  // 잠금화면 버튼이 부를 함수 — 렌더마다 최신 상태(currentIndex)를 물린다
  actionsRef.current = {
    play: () => playFrom(currentIndex),
    pause: stop,
    next: () => playFrom(currentIndex + 1),
    prev: () => playFrom(currentIndex - 1),
  };

  /** 느리게 → 보통 → 빠르게 순환. 재생 중이면 현재 챕터를 새 속도로 다시 읽는다. */
  const cycleRate = () => {
    const next = (rateIndex + 1) % SPEECH_RATES.length;
    setRateIndex(next);
    rateRef.current = SPEECH_RATES[next]!.rate;
    // 파일은 처음부터 다시 틀 필요 없이 그 자리에서 빠르기만 바꾼다
    if (isPlaying && isFileVoiceRef.current && audioRef.current) {
      audioRef.current.playbackRate = rateRef.current / FILE_RATE_BASE;
      return;
    }
    if (isPlaying) playFrom(currentIndex);
  };

  return {
    currentIndex,
    isPlaying,
    playFrom,
    toggle,
    stop,
    cycleRate,
    rateKey: SPEECH_RATES[rateIndex]!.key,
    /** 소리를 낼 수 있는가 — 내장 음성 또는 미리 만든 음성 파일 */
    isSupported: canPlay,
    /**
     * 미리 만든 AI 음성(파일)으로 들려주는 중인가 / 누르면 그럴 것인가.
     * 사용 조건(OpenRAIL-M)상 기계가 만든 소리임을 화면에 밝혀야 한다.
     */
    isAiVoice: isPlaying ? isFileVoice : fileUrlFor(chapters[currentIndex]) !== null,
    isVoiceMissing,
    hasError,
    headphoneGate,
    earphoneNeeded: !earphoneOk,
    confirmHeadphones,
    isVerifying,
    /** 재생 중인 챕터의 문장 진행률(개수 기준) — 재생 중이 아니면 total 이 0 */
    sentenceIndex,
    totalSentences,
  };
}
