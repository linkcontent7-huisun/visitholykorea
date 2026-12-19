import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isRegion, type Region } from '@/shared/lib/regions';
import { DICTIONARY, type Language } from './dictionary';
import { isAutomatedVisitor, languageFromSearch, resolveInitialLanguage } from './language-default';
import { SettingsContext, type SettingsContextValue, type TextSize } from './settings-context';

const STORAGE_KEY_LANG = 'vhk_language';
const STORAGE_KEY_TEXT = 'vhk_large_text';
const STORAGE_KEY_ORIGIN = 'vhk_origin';

/**
 * 이 폭부터 데스크톱으로 본다(Tailwind `lg`).
 * 사용자가 고르는 설정이 아니라 기기가 알려주는 사실이므로 저장하지 않는다.
 */
const WIDE_VIEW_QUERY = '(min-width: 1024px)';

/** 테스트 환경(jsdom)에는 matchMedia 가 없다 — 없으면 모바일 폭으로 본다. */
function matchWideView(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(WIDE_VIEW_QUERY).matches
    : false;
}

function readStoredLanguage(): Language {
  // 3D 에서 ?lang=ko 로 넘어온 첫 방문 — 저장된 선택이 없으면 그 언어로 시작하고 저장한다
  if (typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY_LANG) === null) {
    const fromUrl = languageFromSearch(window.location.search);
    if (fromUrl) localStorage.setItem(STORAGE_KEY_LANG, fromUrl);
  }
  const raw = localStorage.getItem(STORAGE_KEY_LANG);
  const browserLanguages =
    typeof navigator === 'undefined'
      ? []
      : navigator.languages?.length
        ? navigator.languages
        : [navigator.language];
  return resolveInitialLanguage(
    raw,
    browserLanguages,
    typeof navigator !== 'undefined' && isAutomatedVisitor(navigator.userAgent),
  );
}

/**
 * 첫 방문인가 — 저장된 언어가 없으면 언어 고르기 창을 띄운다(사장님 2026-12-11).
 * 검색 로봇·사전 렌더 도구에는 띄우지 않는다: 창이 본문을 가리면 검색 결과가 망가진다.
 */
function readNeedsLanguageChoice(): boolean {
  if (localStorage.getItem(STORAGE_KEY_LANG) !== null) return false;
  return typeof navigator === 'undefined' || !isAutomatedVisitor(navigator.userAgent);
}

/** 저장된 출발지. 값이 시·도 목록에 없으면(이전 버전·손댄 값) 안 고른 것으로 본다. */
/**
 * 저장된 글자 크기. 예전 켬/끔('true'/'false') 값도 읽어 준다.
 * 아무것도 저장돼 있지 않으면(첫 방문) 기본을 '중'으로 — 예전엔 '소'였다(사장님 지적, 2026-09-18).
 */
function readStoredTextSize(): TextSize {
  const raw = localStorage.getItem(STORAGE_KEY_TEXT);
  if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  return raw === 'true' ? 'lg' : 'md';
}

function readStoredOrigin(): Region | null {
  const raw = localStorage.getItem(STORAGE_KEY_ORIGIN);
  return isRegion(raw) ? raw : null;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const [needsLanguageChoice, setNeedsLanguageChoice] = useState(readNeedsLanguageChoice);
  const [languageChosen, setLanguageChosen] = useState(
    () => localStorage.getItem(STORAGE_KEY_LANG) !== null,
  );
  // 언어를 바꾸는 모든 길(상단 단추·설정·첫 방문 창)은 「고른 것」으로 친다 — 창은 다시 안 뜬다
  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setNeedsLanguageChoice(false);
    setLanguageChosen(true);
  }, []);
  const dismissLanguageChoice = useCallback(() => {
    setNeedsLanguageChoice(false);
    setLanguageChosen(true);
  }, []);
  const [textSize, setTextSize] = useState<TextSize>(readStoredTextSize);
  const [origin, setOrigin] = useState<Region | null>(readStoredOrigin);
  const [wideView, setWideView] = useState(matchWideView);
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<SettingsContextValue['gpsStatus']>('idle');

  const requestGpsLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unsupported');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setGpsStatus('granted');
      },
      (error) => {
        setGpsLocation(null);
        setGpsStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'error');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);

  const clearGpsLocation = useCallback(() => {
    setGpsLocation(null);
    setGpsStatus('idle');
  }, []);

  // 창 크기를 바꾸거나 기기를 돌리면 따라 바뀐다.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(WIDE_VIEW_QUERY);
    const onChange = (event: MediaQueryListEvent) => setWideView(event.matches);
    query.addEventListener('change', onChange);
    setWideView(query.matches);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (origin) localStorage.setItem(STORAGE_KEY_ORIGIN, origin);
    else localStorage.removeItem(STORAGE_KEY_ORIGIN);
  }, [origin]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    localStorage.setItem(STORAGE_KEY_TEXT, textSize);
  }, [textSize]);

  // 옛 켬/끔 호출부 호환 — 켬은 '대', 끔은 '소'.
  const largeText = textSize !== 'sm';
  const setLargeText = useCallback((v: boolean) => setTextSize(v ? 'lg' : 'sm'), []);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    // 첫 방문 창이 떠 있는 동안은 저장하지 않는다 — 고르지 않고 닫은 창(탭 닫기)이면 다음에 다시 묻는다
    if (!needsLanguageChoice) localStorage.setItem(STORAGE_KEY_LANG, language);
  }, [language, needsLanguageChoice]);

  const t = useCallback((key: keyof typeof DICTIONARY) => DICTIONARY[key][language], [language]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      language,
      setLanguage,
      needsLanguageChoice,
      dismissLanguageChoice,
      languageChosen,
      textSize,
      setTextSize,
      largeText,
      setLargeText,
      origin,
      setOrigin,
      gpsLocation,
      gpsStatus,
      requestGpsLocation,
      clearGpsLocation,
      t,
      wideView,
    }),
    [
      language,
      setLanguage,
      needsLanguageChoice,
      dismissLanguageChoice,
      languageChosen,
      textSize,
      largeText,
      setLargeText,
      origin,
      gpsLocation,
      gpsStatus,
      requestGpsLocation,
      clearGpsLocation,
      t,
      wideView,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
