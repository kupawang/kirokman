// 구조화 데이터(JSON-LD) 공통 조각. 검색엔진·AI가 저자와 글을 연결하는 데 씁니다.
import site from "../_data/site.js";
export const abs = (p) => new URL(p, site.url).href;
export const personId = abs("/about/#person");
export const websiteId = abs("/#website");

export const person = {
  "@type": "Person",
  "@id": personId,
  name: site.author.name,
  alternateName: site.author.alternateName,
  jobTitle: site.author.jobTitle,
  description: site.author.description,
  url: abs(site.author.url),
  knowsAbout: site.author.knowsAbout,
  ...(site.author.sameAs.length ? { sameAs: site.author.sameAs } : {}),
  ...(site.author.worksFor.name ? { worksFor: { "@type": "Organization", ...site.author.worksFor } } : {})
};

export const defaultGraph = (url, title) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": websiteId, url: abs("/"), name: site.title, description: site.description, inLanguage: site.language, publisher: { "@id": personId } },
    person,
    { "@type": url === "/about/" ? "ProfilePage" : "WebPage", url: abs(url), name: title || site.title, isPartOf: { "@id": websiteId }, ...(url === "/about/" ? { mainEntity: { "@id": personId } } : {}) }
  ]
});
