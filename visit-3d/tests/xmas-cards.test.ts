// node --test tests/ — 성탄 카드 기도 봉투: 1월 22일이 끝나면 내리고, 서버 값은 걸러서 쓴다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanXmas, xmasVisible, XMAS_MAX } from '../src/xmasCards.ts';

const rows = [{ id: 1, body: ' 아기 예수님의 성탄을 축하드립니다. ' }, { id: 2, body: '새해에도 건강하고 행복하세요' }];

test('1월 22일(한국 시각) 하루가 끝날 때까지 보이고, 23일 0시부터 내린다', () => {
  assert.equal(xmasVisible(Date.parse('2027-01-22T23:59:59+09:00')), true);
  assert.equal(xmasVisible(Date.parse('2027-01-23T00:00:00+09:00')), false);
  assert.equal(cleanXmas(rows, Date.parse('2027-01-23T00:00:01+09:00')).length, 0);
});

test('기간 안에는 기도 글만 앞뒤 공백을 지우고 돌려준다', () => {
  const now = Date.parse('2026-12-27T10:00:00+09:00');
  assert.deepEqual(cleanXmas(rows, now), [{ id: 1, body: '아기 예수님의 성탄을 축하드립니다.' }, { id: 2, body: '새해에도 건강하고 행복하세요' }]);
});

test('이상한 값(빈 글·너무 긴 글·숫자 아닌 id·배열 아님)은 버리고, 가지 자리 수를 넘지 않는다', () => {
  const now = Date.parse('2026-12-27T10:00:00+09:00');
  assert.deepEqual(cleanXmas(null, now), []);
  assert.deepEqual(cleanXmas({ id: 1, body: 'x' }, now), []);
  assert.deepEqual(cleanXmas([{ id: '1', body: 'a' }, { id: 2, body: '   ' }, { id: 3, body: 'x'.repeat(201) }, { id: 4, body: 'ok', name: '보낸사람' }], now), [{ id: 4, body: 'ok' }]);
  const many = Array.from({ length: 200 }, (_, i) => ({ id: i, body: `기도 ${i}` }));
  assert.equal(cleanXmas(many, now).length, XMAS_MAX);
});
