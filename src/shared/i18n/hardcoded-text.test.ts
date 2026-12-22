import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scanSource, VISIBLE_KINDS } from '../../../scripts/lib/hardcoded-text-scan';

/**
 * «사전에 없는 화면 글자» 잡기 (2026-12-11 다국어 전수 조사).
 *
 * 화면에 보이는 자리(JSX 글자·aria-label·placeholder·title·alert·toast)에 한글을 직접 쓰면
 * 다른 언어를 고른 순례자에게 한국어가 그대로 보인다. 새 문구는 `dictionary.ts` 에 6개 언어로 넣는다.
 *
 * 아래 두 목록만 예외다. 늘리려면 이유를 적는다.
 */

/** 이 파일들은 검사하지 않는다 — 사장님·운영자만 보는 화면이거나, 다른 일꾼이 맡은 내용이다. */
const EXCLUDED_FILES = [
  /^src\/shared\/i18n\/dictionary\.ts$/, // 사전 그 자체
  /^src\/features\/quiz\/data\//, // 퀴즈 문제 — 다른 일꾼 담당(2026-12-11)
  /^src\/pages\/Admin/, // 관리자 콘솔 — 운영자 전용, 한국어만
  /^src\/features\/admin\//,
  /ApplicationsAdminTab\.tsx$/,
  // 체험여행 프로그램 — 한국어 행사라 화면 전체가 한국어, 지금은 숨김(PROGRAMS_HIDDEN)
  /^src\/pages\/ProgramApplyPage\.tsx$/,
  /^src\/features\/programs\//,
  // 가톨릭 성지 소식 — 한국어 원문 소식이라 한국어 화면에서만 띄운다(12/10·12/14 사장님 결정)
  /^src\/features\/shrine-news\//,
  // 성탄 카드(/christmas) — 오늘 인스타용으로 한국어만 먼저 냈다(2026-12-22). 6개 언어 사전화는 성탄 뒤 과제
  /^src\/pages\/ChristmasCardPage\.tsx$/,
  /^src\/features\/christmas-card\//, // 홈 배너도 한국어 화면에서만 보인다
];

/** 화면 글자처럼 보이지만 일부러 둔 것. `파일|글자` 로 적는다. */
const ALLOWED = new Set([
  // 「님」은 한국어 존칭 — language === 'ko' 일 때만 붙인다
  'src/pages/MenuPage.tsx|님',
  // 관리자에게만 보이는 단추
  'src/pages/MenuPage.tsx|관리자 콘솔',
  // 언어 단추의 접근성 이름은 일부러 두 언어로 쓴다 — 못 읽는 언어로 바뀌어도 「언어」 단추를 찾게
  'src/shared/i18n/LanguagePicker.tsx|${LANGUAGE_SHORT[language]} · 언어 / Language — ${LANGUAGE_LABEL[language]}',
  'src/shared/i18n/LanguagePicker.tsx|언어 / Language',
  // 내부 값(교구 「전체」, 일정 「하루」)을 넘기는 것이지 보이는 글자가 아니다
  'src/pages/MapPage.tsx|전체',
  'src/features/courses/components/HealingQuiz.tsx|하루',
  // DB 의 미사 시간 글(한국어)에서 줄을 나누는 표식 — DB 글 번역은 holy_site_translations 몫
  'src/features/directory/components/DirectoryEntryCard.tsx|(출처',
]);

/** 개발자에게만 보이는 오류(throw)·기록은 화면에 나오지 않는다 — 화면은 사전의 오류 문구를 쓴다. */
const DEVELOPER_ONLY_MESSAGE_FILES = [
  /^src\/shared\/api\/tour-api\.ts$/,
  /^src\/shared\/config\/env\.ts$/,
  /^src\/shared\/lib\/concurrency-gate\.ts$/,
  /^src\/shared\/i18n\/use-settings\.ts$/,
  /^src\/main\.tsx$/,
  /\.repository\.ts$/,
  /^src\/features\/passport\/lib\/recap-card\.ts$/,
];

describe('사전을 거치지 않은 화면 글자', () => {
  const root = resolve(__dirname, '../../..');
  const findings = scanSource(root, (rel) => EXCLUDED_FILES.some((re) => re.test(rel))).filter(
    (f) => VISIBLE_KINDS.includes(f.kind),
  );

  it('화면에 보이는 자리에 한글을 직접 쓰지 않는다 — dictionary.ts 에 6개 언어로 넣는다', () => {
    const leaks = findings.filter(
      (f) =>
        !ALLOWED.has(`${f.file}|${f.text}`) &&
        !(f.kind === 'message' && DEVELOPER_ONLY_MESSAGE_FILES.some((re) => re.test(f.file))),
    );
    expect(leaks.map((f) => `${f.file}:${f.line} [${f.kind}] ${f.text}`)).toEqual([]);
  }, 60_000);

  it('예외 목록에 이미 고쳐진(없어진) 항목이 남아 있지 않다', () => {
    const seen = new Set(findings.map((f) => `${f.file}|${f.text}`));
    expect([...ALLOWED].filter((key) => !seen.has(key))).toEqual([]);
  }, 60_000);
});
