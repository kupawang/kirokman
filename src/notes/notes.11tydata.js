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
        : { "@type": "BlogPosting", headline: data.title, description: data.summary, ...base };
      return { "@context": "https://schema.org", "@graph": [main, person] };
    }
  }
};
