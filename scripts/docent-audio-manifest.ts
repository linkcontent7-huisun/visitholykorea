/**
 * 도슨트 음성 목록(manifest.json) 만들기 — 지시서 11호 ②-2 (2026-12-08).
 *
 *   npx tsx scripts/docent-audio-manifest.ts <음성 폴더> <원고 JSON> [쓸 곳]
 *   예) npx tsx scripts/docent-audio-manifest.ts \
 *         ~/visitholykorea-integration/기타/도슨트-음성/ko-여성1 \
 *         ~/visitholykorea-integration/기타/도슨트-음성/ko-원고.json
 *
 * 음성 폴더의 `<docent_scripts.id>.m4a` 마다 파일을 만든 시각(수정 시각)을 적어
 * 같은 폴더에 `manifest.json` 을 쓴다. 재생기(`src/features/docent/lib/audio-files.ts`)는
 * 이 목록을 한 번 받아, 목록에 있는 편만 파일로 틀고 원고가 그 뒤에 고쳐졌으면 내장 음성으로 읽는다.
 *
 * 음성 파일과 목록은 저장소에 올리지 않는다(용량·자리 미정). 이 도구는 DB·네트워크를 만지지 않는다.
 * 원고 JSON(음성을 만들 때 읽은 글, `~/.vhk-tts/batch.py` 가 쓴 것)에 없는 파일은 목록에서 뺀다 —
 * 무슨 글을 읽었는지 모르는 파일을 틀지 않기 위해서다.
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

interface ScriptEntry {
  id: string;
  updated_at?: string;
}

const [dirArg, scriptsArg, outArg] = process.argv.slice(2);
if (!dirArg || !scriptsArg) {
  console.error('쓰는 법: npx tsx scripts/docent-audio-manifest.ts <음성 폴더> <원고 JSON>');
  process.exit(1);
}
const dir = resolve(dirArg);
const scripts = JSON.parse(readFileSync(resolve(scriptsArg), 'utf8')) as ScriptEntry[];
const known = new Map(scripts.map((s) => [s.id, s]));

const files: Record<string, string> = {};
let unknown = 0;
let older = 0;
for (const name of readdirSync(dir).sort()) {
  if (!name.endsWith('.m4a')) continue;
  const id = name.slice(0, -'.m4a'.length);
  const script = known.get(id);
  if (!script) {
    unknown++;
    continue;
  }
  const madeAt = statSync(join(dir, name)).mtime;
  // 음성을 만든 뒤의 원고로 적힌 행 — 파일이 그 글을 읽었는지 알 수 없으니 뺀다
  if (script.updated_at && Date.parse(script.updated_at) > madeAt.getTime()) {
    older++;
    continue;
  }
  files[id] = madeAt.toISOString();
}

// 세 번째 인자를 주면 그 자리에 쓴다(시험용). 안 주면 음성 옆 — 올릴 때 같이 올라가야 한다
const out = outArg ? resolve(outArg) : join(dir, 'manifest.json');
writeFileSync(out, JSON.stringify({ voice: 'f1', files }, null, 1) + '\n');
const missing = scripts.filter((s) => !files[s.id]).length;
console.log(
  `목록 ${Object.keys(files).length}편 · 원고에 없는 파일 ${unknown} · 원고가 더 새로워 뺀 것 ${older} · 원고 중 파일 없는 것 ${missing}`,
);
console.log(`썼습니다: ${out}`);
