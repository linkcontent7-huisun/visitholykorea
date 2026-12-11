import type { DirectoryDetails } from './nearby-directory';

/** 본당 안내 번역 중 화면에 쓰는 칸 (catholic_directory_translations) */
export interface DirectoryTranslation {
  description: string | null;
  massTimes: string | null;
  patron: string | null;
}

type Row = {
  language: string;
  description: string | null;
  mass_times: string | null;
  patron: string | null;
};

/**
 * 여러 언어 행에서 칸마다 가장 앞 순위 언어의 값을 고른다(요청 언어 → 영어).
 * 스페인어 미사 시간이 없으면 영어 미사 시간을, 그것도 없으면 null(→ 한국어 원문).
 */
export function pickDirectoryTranslation(
  rows: Row[],
  languages: string[],
): DirectoryTranslation | null {
  const rank = (l: string) => {
    const i = languages.indexOf(l);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const sorted = [...rows].sort((a, b) => rank(a.language) - rank(b.language));
  const first = (key: 'description' | 'mass_times' | 'patron') =>
    sorted.map((r) => r[key]?.trim()).find(Boolean) ?? null;
  const out = {
    description: first('description'),
    massTimes: first('mass_times'),
    patron: first('patron'),
  };
  return out.description || out.massTimes || out.patron ? out : null;
}

/** 원문 칸 위에 번역을 칸 단위로 겹친다. 번역이 없는 칸은 한국어 원문 그대로. */
export function localizeDirectoryDetails(
  details: DirectoryDetails,
  tr: DirectoryTranslation | null | undefined,
): DirectoryDetails {
  if (!tr) return details;
  return {
    ...details,
    description: details.description ? (tr.description ?? details.description) : null,
    massTimes: details.massTimes ? (tr.massTimes ?? details.massTimes) : null,
    patron: details.patron ? (tr.patron ?? details.patron) : null,
  };
}
