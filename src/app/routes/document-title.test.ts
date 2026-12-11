import { describe, expect, it } from 'vitest';
import { foreignTitleFromHeading, titleFromHeading } from './document-title';

describe('titleFromHeading', () => {
  it('화면 제목 뒤에 앱 이름을 붙인다', () => {
    expect(titleFromHeading('성지 찾기', '/search')).toBe('성지 찾기 | Visit Holy Korea');
    expect(titleFromHeading('  자주 묻는\n 질문 ', '/faq')).toBe(
      '자주 묻는 질문 | Visit Holy Korea',
    );
  });
  it('홈·빈 제목·이미 앱 이름인 제목은 바꾸지 않는다', () => {
    expect(titleFromHeading('대정성지', '/sites/abc')).toBe(
      '대정성지 | 천주교 성지순례 · 비지트홀리코리아',
    );
    expect(titleFromHeading('무엇이든', '/')).toBeNull();
    expect(titleFromHeading('', '/records')).toBeNull();
    expect(titleFromHeading(undefined, '/records')).toBeNull();
    expect(titleFromHeading('Visit Holy Korea — 소개', '/x')).toBeNull();
  });
});

describe('foreignTitleFromHeading — 외국어를 고른 사람의 탭 제목 (2026-12-11 A안)', () => {
  it('성지 상세도 한국어 꼬리 없이 그 언어 제목 + 앱 이름', () => {
    expect(foreignTitleFromHeading('Catedral de Myeongdong', '/sites/abc')).toBe(
      'Catedral de Myeongdong | Visit Holy Korea',
    );
    expect(foreignTitleFromHeading(' Buscar\n santuarios ', '/search')).toBe(
      'Buscar santuarios | Visit Holy Korea',
    );
  });
  it('홈·빈 제목은 null — 홈은 사전의 홈 제목을 쓴다', () => {
    expect(foreignTitleFromHeading('Inicio', '/')).toBeNull();
    expect(foreignTitleFromHeading('', '/faq')).toBeNull();
  });
});
