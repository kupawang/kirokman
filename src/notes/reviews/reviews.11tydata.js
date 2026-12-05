// 리뷰 한 편 = 파일 하나. 머리말: title, date(본 날), workType(Book·Movie·TVSeries), work, original, creator, year, info, poster, rating(0.5~5), comment
// 리뷰는 따로 페이지를 만들지 않습니다(2026-12-05 Eugene). 리뷰 페이지(/notes/reviews/)의 팝업 카드로만 보입니다.
export default { section: "reviews", layout: false, eleventyComputed: { permalink: () => false } };
