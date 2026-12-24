# 3D 안내 소리 파일 점검·채우기

3D 의 «소리» 단추는 안내 문구의 **글자로 만든 이름**(`public/audio/guide/<해시>.m4a`)의 파일을 먼저 틀고,
파일이 없는 문구만 브라우저 기계음으로 읽는다. 그래서 문구를 더하거나 **글자 하나만 고쳐도** 파일을 못 찾아 기계음이 섞인다.

## 문구를 더하거나 고친 뒤
1. `npx vite --port 5311 --strictPort` (visit-3d 에서)
2. `node tools/guide-voice/collect.mjs http://localhost:5311/visit/ --write /tmp/문구목록.json` — 파일이 없는 문구를 센다(없으면 종료 코드 0, 있으면 1).
3. `~/.vhk-tts/venv/bin/python tools/guide-voice/make.py /tmp/문구목록.json M1` — 빠진 것만 M1 목소리로 만든다(무료·이 맥, 도슨트와 같은 도구·64kbps).
4. 2번을 다시 돌려 «없음 0» 을 확인한 뒤 파일을 함께 커밋한다.

`main.ts` 의 `askBar(` 문구가 글자 그대로도 알려진 갈래도 아닌 새 모양이면 collect 가 종료 코드 2 로 멈춘다(새 모양을 등록하라는 뜻).
옛 문구의 파일은 지우지 않았다(쓰이지 않는 파일은 다음 정리 때 지운다).
