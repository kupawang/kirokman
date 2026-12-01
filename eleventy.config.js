import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import site from "./src/_data/site.js";
import { defaultGraph } from "./src/_lib/schema.js";

export default function (eleventyConfig) {
  // 이미지 자동 처리: 글에 넣은 <img>/마크다운 이미지를 빌드 때
  // 여러 크기(480/960/1600px)와 AVIF·WebP·JPEG로 만들어 srcset을 붙입니다.
  // 원본은 크게 넣어도 됩니다. 1600px보다 큰 사진은 줄어듭니다.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "jpeg"],
    widths: [480, 960, 1600],
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "(min-width: 44rem) 40rem, 100vw" },
      pictureAttributes: {}
    }
  });

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: { name: "feed", limit: 30 },
    metadata: {
      language: site.language,
      title: site.title,
      subtitle: site.tagline,
      base: site.url + "/",
      author: { name: site.author.name }
    }
  });

  // 초안(draft: true): 미리보기(npm start)에서만 보이고, 실제 빌드에서는 만들지 않습니다.
  const isServe = process.env.ELEVENTY_RUN_MODE !== "build";
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && !isServe) return false;
  });
  eleventyConfig.addGlobalData("isServe", isServe);

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  eleventyConfig.ignores.add("src/_lib/**");

  // 날짜
  const toDate = (d) => (d instanceof Date ? d : new Date(d));
  eleventyConfig.addFilter("isoDate", (d) => toDate(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("koDate", (d) => {
    const x = toDate(d);
    return `${x.getUTCFullYear()}년 ${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`;
  });
  eleventyConfig.addFilter("absUrl", (p) => new URL(p, site.url).href);
  eleventyConfig.addFilter("stars", (n) => {
    const v = Math.max(0, Math.min(5, Math.round(Number(n) * 2) / 2));
    return "★".repeat(Math.floor(v)) + (v % 1 ? "½" : "") + "☆".repeat(5 - Math.ceil(v));
  });
  eleventyConfig.addFilter("defaultJsonld", (url, title) => defaultGraph(url, title));
  eleventyConfig.addFilter("head", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("byKey", (arr, key, val) => (arr || []).filter((x) => x.data[key] === val));
  eleventyConfig.addFilter("plain", (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  eleventyConfig.addFilter("updated", (page) => page.data.updated || page.date);

  // 컬렉션
  const published = (api, glob) =>
    api.getFilteredByGlob(glob).filter((p) => (isServe || !p.data.draft) && !p.inputPath.endsWith("index.njk"));
  eleventyConfig.addCollection("wiki", (api) =>
    published(api, "src/wiki/**/*.md").sort((a, b) => a.data.title.localeCompare(b.data.title, "ko"))
  );
  eleventyConfig.addCollection("wikiRecent", (api) =>
    published(api, "src/wiki/**/*.md").sort(
      (a, b) => new Date(b.data.updated || b.date) - new Date(a.data.updated || a.date)
    )
  );
  eleventyConfig.addCollection("notes", (api) => published(api, "src/notes/**/*.md").reverse());
  eleventyConfig.addCollection("feed", (api) =>
    [...published(api, "src/wiki/**/*.md"), ...published(api, "src/notes/**/*.md")].sort(
      (a, b) => b.date - a.date
    )
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
}
