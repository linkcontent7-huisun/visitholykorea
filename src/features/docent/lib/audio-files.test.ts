import { describe, expect, it } from 'vitest';
import { parseManifest, resolveAudioUrl } from './audio-files';

const key = { scriptId: 'abc', language: 'ko' as const, updatedAt: '2026-12-01T00:00:00Z' };
const m = { files: { abc: '2026-12-08T08:00:00Z' } };

describe('resolveAudioUrl', () => {
  it('<앞부분>/<언어>-<목소리>/<script id>.m4a — 앞부분 끝의 / 는 하나로', () => {
    expect(resolveAudioUrl('https://a.test/v/', m, key)).toBe('https://a.test/v/ko-f1/abc.m4a');
  });

  it('앞부분이 비었으면 null — 운영에 합쳐도 아무것도 안 바뀐다', () => {
    expect(resolveAudioUrl('', m, key)).toBeNull();
  });

  it('목록이 없거나 그 편이 목록에 없으면 null', () => {
    expect(resolveAudioUrl('https://a.test', null, key)).toBeNull();
    expect(resolveAudioUrl('https://a.test', { files: {} }, key)).toBeNull();
  });

  it('원고가 음성보다 새로우면 null — 옛 글을 읽는 파일은 틀지 않는다', () => {
    expect(
      resolveAudioUrl('https://a.test', m, { ...key, updatedAt: '2026-12-09T00:00:00Z' }),
    ).toBeNull();
  });

  it('DB 원고가 아닌 챕터(열쇠 없음)는 null', () => {
    expect(resolveAudioUrl('https://a.test', m, undefined)).toBeNull();
  });
});

describe('parseManifest', () => {
  it('시각이 아닌 값은 버린다', () => {
    expect(parseManifest({ files: { a: '2026-12-08T08:00:00Z', b: 'x', c: 3 } })).toEqual({
      files: { a: '2026-12-08T08:00:00Z' },
    });
  });

  it('모양이 틀리면 null', () => {
    expect(parseManifest(null)).toBeNull();
    expect(parseManifest({ nope: 1 })).toBeNull();
  });
});
