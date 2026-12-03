import site from "../_data/site.js";
import { person } from "../_lib/schema.js";
const abs = (p) => new URL(p, site.url).href;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

export default {
  layout: "layouts/note.njk",
  permalink: "/notes/{{ section }}/{{ page.fileSlug }}/",
  eleventyComputed: {
    jsonld: (data) => {
      if (!data.section) return undefined;
      const base = {
        url: abs(data.page.url),
        datePublished: iso(data.page.date),
        inLanguage: site.language,
        author: { "@id": abs("/about/#person") }
      };
      const main = data.rating
        ? {
            "@type": "Review",
            name: data.title,
            ...base,
            reviewRating: { "@type": "Rating", ratingValue: data.rating, bestRating: 5, worstRating: 0 },
            itemReviewed: { "@type": data.workType || "Book", name: data.work || data.title, ...(data.creator ? { author: { "@type": "Person", name: data.creator } } : {}) }
          }
        : data.section === "questions" && data.question
        ? {
            "@type": "QAPage",
            ...base,
            mainEntity: {
              "@type": "Question",
              name: data.question,
              author: { "@id": abs("/about/#person") },
              acceptedAnswer: { "@type": "Answer", text: data.answer || data.summary || "", url: abs(data.page.url), author: { "@id": abs("/about/#person") } }
            }
          }
        : {
            "@type": "BlogPosting",
            headline: data.title,
            description: data.summary || data.result,
            ...base,
            ...(data.caseNo ? { about: { "@type": "CreativeWork", name: `${data.court || ""} ${data.caseNo}`.trim(), ...(data.sourceUrl ? { url: data.sourceUrl } : {}) } } : {}),
            ...(data.wiki?.length ? { isPartOf: data.wiki.map((w) => abs(`/wiki/${w}/`)) } : {})
          };
      return { "@context": "https://schema.org", "@graph": [main, person] };
    }
  }
};
