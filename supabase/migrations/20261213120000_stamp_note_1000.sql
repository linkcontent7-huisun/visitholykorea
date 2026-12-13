-- 방문 기록 한 줄 글자 제한을 120자 → 1000자로 (사장님 2026-12-13 결정).
-- 화면 상한(NOTE_MAX_LENGTH)과 같은 값을 DB 에도 둔다. 기존 글은 모두 120자 이내라 영향 없음.
alter table public.pilgrimage_stamps
  drop constraint if exists pilgrimage_stamps_note_length;
alter table public.pilgrimage_stamps
  add constraint pilgrimage_stamps_note_length
  check (note is null or char_length(note) <= 1000);
