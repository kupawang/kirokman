import site from "../_data/site.js";
import { person } from "../_lib/schema.js";
const abs = (p) => new URL(p, site.url).href;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

export default {
  layout: "layouts/wiki.njk",
  permalink: "/wiki/{{ page.fileSlug }}/",
  eleventyComputed: {
    jsonld: (data) => {
      if (data.page.url === "/wiki/") return undefined;
      const cat = site.wikiCategories.find((c) => c.key === data.category);
      return {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: data.title,
            description: data.summary,
            url: abs(data.page.url),
            mainEntityOfPage: abs(data.page.url),
            inLanguage: site.language,
            datePublished: iso(data.page.date),
            dateModified: iso(data.updated || data.page.date),
            author: { "@id": abs("/about/#person") },
            publisher: { "@id": abs("/about/#person") },
            about: data.keywords || [],
            articleSection: cat ? cat.name : data.category,
            ...(data.sources?.length
              ? { citation: data.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, ...(s.url ? { url: s.url } : {}) })) }
              : {})
          },
          person,
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "위키", item: abs("/wiki/") },
              { "@type": "ListItem", position: 2, name: data.title, item: abs(data.page.url) }
            ]
          }
        ]
      };
    }
  }
};
