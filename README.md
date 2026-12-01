# 기록맨

변리사 정의석의 지식재산 위키와 기록. [Eleventy](https://www.11ty.dev/) 정적 사이트입니다.

## 구조

| 주소 | 폴더 | 내용 |
|---|---|---|
| `/wiki/` | `src/wiki/` | 본관. 특허·상표·디자인·실무 위키 항목 |
| `/notes/<분류>/` | `src/notes/` | 별관. 리뷰(reviews)·만들기(making)·브랜딩(branding)·생각(thoughts) |
| `/about/` | `src/about.njk` | 저자 소개 (검색엔진·AI가 저자를 알아보는 기준 페이지) |

사이트 이름·도메인·저자 정보는 **`src/_data/site.js` 한 곳**에서 바꿉니다.

## 글 쓰기

위키 항목: `src/wiki/영문-주소.md`

```md
---
title: 상표의 식별력
summary: 한 줄 요약 (목록·검색 결과·AI 요약에 쓰임)
category: trademark        # trademark | patent | design | practice
date: 2026-12-01           # 처음 쓴 날
updated: 2026-12-05        # 고친 날 (고칠 때마다 바꾸기)
keywords: [식별력, 상표법 제33조]
related: [trademark-similarity]   # 다른 위키 파일 이름
sources:
  - title: 상표법 제33조
    url: https://www.law.go.kr/법령/상표법
---
본문…
```

노트: `src/notes/` 아래 아무 곳에 `.md`. 머리말에 `section: reviews` 등. 리뷰는 `rating: 4.5`, `work`, `creator`, `workType: Book|Movie|CreativeWork`.

사진: 원본을 글 옆 폴더(예: `images/`)에 두고 `![설명](./images/사진.jpg)`. 빌드할 때 480·960·1600px, AVIF·WebP·JPEG로 자동 변환되고 지연 로딩됩니다. 설명(alt)은 꼭 적어 주세요.

초안: 머리말에 `draft: true`면 목록·피드·사이트맵에서 빠집니다.

## 실행

```sh
npm install
npm start        # http://localhost:8080 미리보기
npm run build    # _site/ 에 결과물
```

## 검색엔진·AI(GEO) 관련

- 모든 페이지에 JSON-LD: 저자(Person, 하나의 `@id`), 위키는 Article(처음 쓴 날·고친 날·출처 인용), 리뷰는 Review.
- `/sitemap.xml`, `/feed.xml`(Atom), `/llms.txt`(AI용 위키 목차).
- **공개 전에는 검색 차단 상태**입니다(`noindex`, `robots.txt Disallow`). 도메인이 정해지면 `site.js`의 `url`과 `indexing: true`로 바꾸세요. Cloudflare Pages 환경변수 `SITE_URL`, `SITE_INDEXING=true`로도 됩니다.

## 배포 (Cloudflare Pages, 나중 단계)

빌드 명령 `npm run build`, 출력 폴더 `_site`, 환경변수 `NODE_VERSION=22`.
