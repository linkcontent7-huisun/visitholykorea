import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 새해 카드 양 춤에 맞춰 나오는 짧은 가락 (2026-12-30 사장님: «양들이 춤출 때 노래도 없고»).
 * 기존 노래를 쓰지 않고 이 파일에서 직접 지은 5음 음계(도·레·미·솔·라) 가락을 Web Audio 로 그 자리에서 만든다
 * (음원 파일 없음 → 저작권·용량 걱정 없음). 폰은 소리 자동 재생을 막으므로 아기 양을 누르는 순간 시작한다.
 * 음량은 작게(0.1), 두 번 돌고 멈춘다. 끄면 이 기기에 «끔»을 기억해 다음에도 저절로 나지 않는다.
 */
const KEY = 'vhk_ny_sound';
const EIGHTH = 0.22; // 초
// [음(MIDI), 8분음표 몇 개]
const MELODY: [number, number][] = [
  [67, 1],
  [69, 1],
  [72, 2],
  [74, 1],
  [76, 1],
  [74, 2],
  [72, 1],
  [69, 1],
  [67, 1],
  [69, 1],
  [72, 4],
  [76, 1],
  [79, 1],
  [76, 1],
  [74, 1],
  [72, 2],
  [69, 2],
  [67, 1],
  [69, 1],
  [72, 1],
  [74, 1],
  [72, 4],
];
const BASS = [48, 55, 48, 55, 45, 52, 43, 48]; // 4박마다 하나
const LOOPS = 2;

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const BEATS = MELODY.reduce((n, [, b]) => n + b, 0);
export const TUNE_SECONDS = BEATS * EIGHTH * LOOPS;

function tone(
  ctx: AudioContext,
  out: AudioNode,
  freq: number,
  at: number,
  len: number,
  type: OscillatorType,
  vol: number,
) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len * 0.92);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len);
}

export function soundSupported() {
  return (
    typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window)
  );
}

export function useNewYearTune() {
  const ctx = useRef<AudioContext | null>(null);
  const timer = useRef(0);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    void ctx.current?.close().catch(() => undefined);
    ctx.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    if (!soundSupported()) return;
    stop();
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = new AC();
    ctx.current = c;
    const master = c.createGain();
    master.gain.value = 0.1;
    master.connect(c.destination);
    let at = c.currentTime + 0.05;
    for (let loop = 0; loop < LOOPS; loop++) {
      let beat = 0;
      for (const [m, b] of MELODY) {
        tone(c, master, hz(m), at + beat * EIGHTH, b * EIGHTH, 'triangle', 0.9);
        beat += b;
      }
      BASS.forEach((m, i) => tone(c, master, hz(m), at + i * 4 * EIGHTH, 4 * EIGHTH, 'sine', 0.55));
      at += BEATS * EIGHTH;
    }
    setPlaying(true);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* 저장 못 해도 소리는 난다 */
    }
    timer.current = window.setTimeout(stop, TUNE_SECONDS * 1000 + 300);
  }, [stop]);

  /** 사용자가 끈 기기면 true — 아기 양을 눌러도 저절로 나지 않는다 */
  const mutedBefore = () => {
    try {
      return localStorage.getItem(KEY) === 'off';
    } catch {
      return false;
    }
  };
  const mute = useCallback(() => {
    stop();
    try {
      localStorage.setItem(KEY, 'off');
    } catch {
      /* 무시 */
    }
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { playing, play, mute, mutedBefore };
}
