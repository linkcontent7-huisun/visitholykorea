import type { User } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { shouldFillLang } from './fill-lang';

const NOW = Date.parse('2026-12-25T00:00:00Z');
const user = (created_at: string, meta: Record<string, unknown> = {}) =>
  ({ created_at, user_metadata: meta }) as unknown as User;

describe('shouldFillLang', () => {
  it('방금 만든 소셜 계정은 채운다', () => {
    expect(shouldFillLang(user('2026-12-24T23:00:00Z'), NOW)).toBe(true);
  });
  it('이미 lang 이 있으면 건드리지 않는다', () => {
    expect(shouldFillLang(user('2026-12-24T23:00:00Z', { lang: 'ko' }), NOW)).toBe(false);
  });
  it('하루 넘은 옛 계정은 채우지 않는다', () => {
    expect(shouldFillLang(user('2026-12-20T00:00:00Z'), NOW)).toBe(false);
  });
});
