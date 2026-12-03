# 편집기 (내 컴퓨터 전용)

```
git clone https://github.com/kupawang/kirokman.git D:\kirokman
cd D:\kirokman
npm install
npm run editor
```

브라우저에서 http://localhost:4321 을 엽니다.

- **왼쪽**: 칸별 글 목록. `새 글`로 위키·판례 노트·받은 질문 등을 양식째 만듭니다.
- **가운데**: 마크다운으로 씁니다. 2초 쉬면 자동 저장, `Ctrl+S`로 바로 저장. 사진은 끌어다 놓거나 `사진 넣기`.
- **오른쪽**: 실제 사이트 모양 미리보기(초안도 보임).
- **초안** 체크: 켜 두면 발행해도 사이트에 안 나옵니다.
- **발행**: 바뀐 글을 GitHub에 올립니다(main 브랜치에서만). 1~2분 뒤 justicestone.kr에 반영됩니다.

다음 단계: 편집기 안에서 Claude CLI로 글감 찾기·초안 쓰기.

## 바탕화면 아이콘 (Windows)

한 번만 실행하면 바탕화면에 "정의 석 편집기" 아이콘이 생깁니다.

```
powershell -ExecutionPolicy Bypass -File editor\install-desktop.ps1
```

아이콘을 두 번 누르면 편집기 서버가 뒤에서 켜지고, 주소창 없는 별도 창(Edge 앱 창)으로 편집기가 열립니다. 창을 닫으면 서버도 같이 꺼집니다. 서버 기록은 `editor/editor.log`에 남습니다.

## 글감함

머리의 `글감` 화면에서 "글감 찾기"를 누르면 이 컴퓨터의 Claude Code(`claude -p`)가 `scout/SKILL.md`(글감 탐색 스킬) 규칙대로 최근 IP 판례·뉴스를 원문으로 확인하고 `scout/YYYY-MM-DD-candidates.json`에 후보를 저장합니다. 몇 분 걸립니다.

- 후보마다 사건·날짜·판단·실무 질문·원문 링크·미확인 사항이 보입니다.
- `공부 카드로 만들기`: 공부방에 상태 "글감"인 카드를 만들고 엽니다. 그다음은 공부방 → 글쓰기 흐름 그대로입니다.
- 다른 곳(Claude 앱 등)에서 스킬을 돌린 결과 JSON은 "붙여 넣기"로 가져올 수 있습니다.
- `scout/`는 `.gitignore`에 있어 공개 저장소에 올라가지 않습니다. 스킬 파일도 내 컴퓨터에만 둡니다.
