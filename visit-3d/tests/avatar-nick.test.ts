// 지킴이 시험(2026-12-27): 캐릭터 + 다른 차림을 별명 끝 두 글자에 실어 보내고 되읽는다.
// 서버 규칙(글자·숫자·공백·_-, 12자)을 지키고, 기본 차림은 옛 화면이 읽는 숫자 두 자리 그대로여야 한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS, encodeNick, decodeNick, variantCount } from '../src/avatars.ts';

test('모든 캐릭터 × 차림이 별명으로 갔다가 그대로 돌아온다', () => {
  for (const a of AVATARS) {
    for (let v = 0; v < variantCount(a.id); v++) {
      const nick = encodeNick('가나다라마바사아자', a.id, v);
      assert.ok(nick.length <= 12, nick);
      assert.match(nick, /^[\p{L}\p{N} _-]+$/u);
      const d = decodeNick(nick);
      assert.equal(d.def.id, a.id, nick);
      assert.equal(d.variant, v, nick);
      assert.equal(d.name, '가나다라마바사아자');
    }
  }
});

test('기본 차림은 예전 꼴(숫자 두 자리) 그대로', () => {
  assert.equal(encodeNick('순례', 'gabriel'), '순례_00');
  assert.equal(encodeNick('순례', 'scholar', 0), '순례_18');
  assert.equal(decodeNick('순례_07').def.id, AVATARS[7].id);
});

test('새 캐릭터는 기존 19명 뒤에만 붙는다(번호가 바뀌면 다른 사람 화면의 캐릭터가 바뀐다)', () => {
  const first19 = ['gabriel', 'michael', 'raphael', 'cherub', 'guardian', 'grandpa', 'grandma', 'dad', 'mom', 'teen', 'boy', 'girl', 'sister', 'priest', 'pilgrim', 'gungnyeo', 'official', 'jangot', 'scholar'];
  first19.forEach((id, i) => assert.equal(AVATARS[i].id, id));
  assert.ok(AVATARS.length < 72, '두 글자 표지는 72명까지');
});
