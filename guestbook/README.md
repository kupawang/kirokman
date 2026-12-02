# 방명록 서버

소개 페이지 방명록을 받는 작은 서버입니다. Cloudflare Workers + D1(무료 요금제)에서 돌아갑니다.

- 공개 방명록에는 **이름(비우면 익명)·내용·날짜**만 나옵니다.
- SNS 프로필 주소(Instagram·Threads·X·LinkedIn 중 하나)는 필수이고 **주인장만** 편집기에서 봅니다.
- Cloudflare Turnstile로 봇을 거르고, 같은 접속지는 하루 3개까지. 새 글은 **대기** 상태로 들어오고 편집기에서 공개해야 보입니다.

## 처음 한 번 (내 컴퓨터에서)

1. Cloudflare 가입 → 대시보드 Turnstile에서 위젯 추가(도메인 justicestone.kr) → 사이트 키·비밀 키 받기
2. 이 폴더에서:
   ```
   npm install
   npx wrangler login
   npx wrangler d1 create guestbook          # 나온 database_id를 wrangler.toml에 붙여넣기
   npx wrangler d1 execute guestbook --remote --file=schema.sql
   npx wrangler secret put ADMIN_TOKEN       # 아무도 모를 긴 문장
   npx wrangler secret put TURNSTILE_SECRET  # Turnstile 비밀 키
   npx wrangler deploy                       # 나온 주소(…workers.dev)를 기억
   ```
3. `src/_data/site.js`의 `guestbook.api`에 서버 주소, `turnstileSiteKey`에 사이트 키를 넣고 발행
4. 저장소 맨 위에 `.env` 파일을 만들고(저장소에 안 올라감):
   ```
   GUESTBOOK_API=https://justicestone-guestbook.<계정>.workers.dev
   GUESTBOOK_ADMIN_TOKEN=2번에서 넣은 ADMIN_TOKEN
   ```
   이제 편집기 위쪽에 `방명록 (대기 수)` 버튼이 생깁니다.

## 내 컴퓨터에서 시험

```
npm run db:local
npm run dev        # http://localhost:8787, 사람 확인 생략, 관리자 토큰 dev-token
```
