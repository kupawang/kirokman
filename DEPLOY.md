# 배포 안내: Cloudflare Pages + justicestone.kr

2026-12-02 기준. Claude가 밤사이 할 수 있는 것은 여기까지 해 두었고, **로그인·가입·인증이 필요한 단계만** 남았습니다.

## 지금 상태

- 코드: GitHub `kupawang/kirokman` (비공개). 빌드 확인 완료.
- 도메인: `justicestone.kr` 등록됨. 현재 네임서버는 국내 등록업체 기본값이고, 아직 아무 사이트도 가리키지 않습니다.
- Cloudflare: 계정 로그인 상태가 아니라 Claude가 진행하지 못했습니다(가입·비밀번호는 직접 하셔야 함).
- 검색 노출: **막혀 있음** (noindex + robots.txt). 공개하기로 정하실 때까지 그대로 둡니다.

## 남은 단계 (약 15분)

### 1. Cloudflare 가입 (직접)
https://dash.cloudflare.com/sign-up 에서 무료 계정을 만들고 이메일 인증을 합니다.
→ 끝나면 Claude에게 "가입했어"라고만 하면 2~4번은 Claude가 화면을 보며 진행할 수 있습니다.

### 2. Pages 프로젝트 만들기
Workers & Pages → Create → Pages → **Connect to Git** → GitHub 연결(이때 GitHub 승인 창이 뜨면 kirokman만 선택) → `kirokman` 선택.

| 항목 | 값 |
|---|---|
| Production branch | `main` |
| Framework preset | None (또는 Eleventy) |
| Build command | `npm run build` |
| Build output directory | `_site` |
| 환경변수 | `NODE_VERSION` = `22` |

Save and Deploy → `kirokman.pages.dev` 주소로 사이트가 뜹니다.

### 3. 도메인 연결
Pages 프로젝트 → Custom domains → `justicestone.kr` 추가.
Cloudflare가 "도메인을 Cloudflare에 추가(Add site)"하라고 하면 Free 플랜을 고릅니다. (유료 플랜 선택 화면이 나오면 반드시 **Free**)
그러면 Cloudflare가 네임서버 2개(예: `xxx.ns.cloudflare.com`)를 알려 줍니다.

### 4. 등록업체에서 네임서버 바꾸기 (로그인은 직접)
도메인을 산 사이트(가비아·카페24·후이즈 등) → 내 도메인 → justicestone.kr → **네임서버 변경** → 3번에서 받은 Cloudflare 네임서버 2개로 교체.
.kr 도메인은 반영에 몇 분~최대 하루가 걸립니다. Cloudflare에서 "Active"가 되면 https://justicestone.kr 로 접속됩니다.
`www.justicestone.kr`도 Custom domains에 함께 추가해 두면 좋습니다.

## 공개할 때 (나중에)

검색엔진에 보이게 하려면 Cloudflare Pages → Settings → Environment variables에 `SITE_INDEXING` = `true`를 넣고 다시 배포하거나, `src/_data/site.js`의 `indexing`을 `true`로 바꿉니다.
그다음 Google Search Console과 네이버 서치어드바이저에 사이트맵(`https://justicestone.kr/sitemap.xml`)을 등록합니다.
