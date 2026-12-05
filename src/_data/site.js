// 사이트 전체 설정. 이름·도메인이 정해지면 여기만 고치면 됩니다.
// 배포 환경변수(SITE_URL, SITE_INDEXING)로 덮어쓸 수도 있습니다.
export default {
  title: "정의 석 JUSTICE STONE",          // 사이트 이름 (브라우저 탭·검색 결과)
  tabTitle: "JUSTICE STONE",               // 브라우저 탭에 쓰는 짧은 이름 (2026-12-05)
  titleKo: "정의 석",                      // 맨 위 이름 첫 줄
  titleEn: "JUSTICE STONE",                // 맨 위 이름 둘째 줄
  tagline: "지식재산을 공부하며 남기는 위키와 기록",
  description: "정의석이 특허·상표·디자인을 공부하며 정리하는 지식재산 위키와 기록. 책·영화 리뷰와 만들기 기록을 곁들입니다.",
  url: process.env.SITE_URL || "https://justicestone.kr",
  language: "ko",
  locale: "ko_KR",
  // 공개 전까지 검색엔진 차단. 공개할 때 true 또는 SITE_INDEXING=true
  indexing: process.env.SITE_INDEXING === "true" || false,
  author: {
    name: "정의석",
    alternateName: "Jeong Euiseok",
    jobTitle: ["변리사", "디자이너"],
    description: "기계공학을 전공한 변리사이자 디자이너. 만들기와 공부를 좋아하며, 실무에서 만난 질문을 판결과 법령으로 따라가 IP 위키로 남깁니다.",
    url: "/about/",
    // 공신력 있는 프로필 링크(대한변리사회, 사무소, 링크드인 등)를 넣으면 AI·검색엔진이 동일 인물로 묶기 쉬워집니다.
    sameAs: [],
    worksFor: { name: "", url: "" },
    knowsAbout: ["특허", "상표", "디자인", "지식재산권", "상표 출원", "특허 출원"]
  },
  // 왼쪽 메뉴 (순서대로). 지금은 아래쪽 꼬리말에 있습니다.
  // jobTitle 은 화면에 쓰지 않고 구조화 데이터(JSON-LD)에만 들어갑니다(소개 글은 2026-12-04 Eugene이 직접 쓴 글).
  menu: [
    { name: "생각", url: "/notes/thoughts/" },
    { name: "리뷰", url: "/notes/reviews/" },
    { name: "만들기", url: "/notes/making/" },
    { name: "IP 위키", url: "/wiki/" },
    { name: "소개", url: "/about/" }
  ],
  // 방명록(소개 페이지). guestbook/ 폴더의 Cloudflare Worker 주소와 Turnstile 사이트 키를 넣으면 열립니다.
  // SNS 링크는 주인장만 보고, 공개 방명록에는 이름·내용·날짜만 나옵니다.
  guestbook: {
    api: process.env.GUESTBOOK_API || "",
    turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || ""
  },
  wikiCategories: [
    { key: "trademark", name: "상표" },
    { key: "patent", name: "특허" },
    { key: "design", name: "디자인" },
    { key: "practice", name: "실무" }
  ],
  noteSections: [
    { key: "reviews", name: "리뷰", blurb: "책·영화·글에 어쩌다 매긴 별점과 짧은 감상" },
    { key: "making", name: "만들기", blurb: "목공·3D 프린팅 등 만드는 과정" },
    { key: "thoughts", name: "생각", blurb: "그 밖의 메모" },
    { key: "cases", name: "판례 노트", blurb: "새로 나온 판결·심결을 짧게 정리하고 실무에서 왜 중요한지 덧붙입니다" },
    { key: "questions", name: "받은 질문", blurb: "실무에서 실제로 받은 질문과 답. 개인 정보는 지웠습니다" }
  ]
};
