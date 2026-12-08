/**
 * 미리 만들어 둔 도슨트 음성 파일(무료 Supertonic 3 «여성1») — 어디 있는지와 틀어도 되는지.
 *
 * 2026-12-07 사장님: 브라우저 내장 음성이 «너무 AI 스럽다», «여성1 목소리가 좋아».
 * 파일을 둘 자리는 아직 정하지 않았다(지시서 11호 ②-1). 그래서 자리에 묶이는 코드는 두지 않고
 * **주소 앞부분 하나**(`VITE_DOCENT_AUDIO_BASE`)만 받는다. 값이 비어 있으면 아무것도 하지 않아
 * 재생기는 지금과 똑같이 내장 음성으로 읽는다 — 운영에 합쳐도 바뀌는 것이 없게.
 *
 * 자리 모양:
 *   <앞부분>/<언어>-<목소리>/manifest.json   — { files: { <docent_scripts.id>: <음성 만든 시각 ISO> } }
 *   <앞부분>/<언어>-<목소리>/<docent_scripts.id>.m4a
 *
 * 목록(manifest)을 먼저 한 번만 받는 이유: 목록에 없는 편은 파일을 요청하지 않고 바로 내장 음성으로
 * 간다 — 일부러 404 를 만들지 않는다. 원고가 음성보다 나중에 고쳐졌으면(`updated_at` 이 더 새로우면)
 * 그 편은 옛 글을 읽는 파일이므로 내장 음성으로 읽는다(팀장 2026-12-08 결정).
 */

import { env } from '@/shared/config/env';
import type { Language } from '@/shared/i18n/dictionary';

/** 지금 있는 목소리는 하나. 폴더 이름에 쓰므로 영문 소문자로 둔다. */
export const DOCENT_VOICE = 'f1';

export interface AudioManifest {
  /** script id → 음성 파일을 만든 시각(ISO 8601) */
  files: Record<string, string>;
}

/** 챕터가 파일을 찾을 때 필요한 것 — DB 원고에서 온 챕터에만 있다. */
export interface ChapterAudioKey {
  scriptId: string;
  language: Language;
  /** 원고(`docent_scripts.updated_at`)를 마지막으로 고친 시각 */
  updatedAt: string;
}

function trimBase(base: string): string {
  return base.replace(/\/+$/, '');
}

export function audioFolder(base: string, language: Language): string {
  return `${trimBase(base)}/${language}-${DOCENT_VOICE}`;
}

/** 목록을 읽어 모양이 맞는 항목만 남긴다. 모양이 틀리면 null — 그때는 전부 내장 음성. */
export function parseManifest(raw: unknown): AudioManifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const files = (raw as { files?: unknown }).files;
  if (!files || typeof files !== 'object') return null;
  const out: Record<string, string> = {};
  for (const [id, at] of Object.entries(files as Record<string, unknown>)) {
    if (typeof at === 'string' && !Number.isNaN(Date.parse(at))) out[id] = at;
  }
  return { files: out };
}

/**
 * 이 챕터를 파일로 틀 주소. 목록에 없거나, 원고가 음성보다 새로우면 null(→ 내장 음성).
 */
export function resolveAudioUrl(
  base: string,
  manifest: AudioManifest | null,
  key: ChapterAudioKey | undefined,
): string | null {
  if (!base || !manifest || !key) return null;
  const madeAt = manifest.files[key.scriptId];
  if (!madeAt) return null;
  const edited = Date.parse(key.updatedAt);
  if (!Number.isNaN(edited) && edited > Date.parse(madeAt)) return null;
  return `${audioFolder(base, key.language)}/${key.scriptId}.m4a`;
}

/** 언어마다 한 번만 받는다(화면을 오가도 다시 받지 않음). 실패한 언어는 null 로 기억한다. */
const cache = new Map<string, Promise<AudioManifest | null>>();

export function loadManifest(
  language: Language,
  base: string = env.docentAudioBase,
): Promise<AudioManifest | null> {
  if (!base) return Promise.resolve(null);
  const url = `${audioFolder(base, language)}/manifest.json`;
  let p = cache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then(parseManifest)
      .catch(() => null);
    cache.set(url, p);
  }
  return p;
}

/** 시험 전용 — 언어별로 기억한 목록을 비운다. */
export function resetManifestCache(): void {
  cache.clear();
}
