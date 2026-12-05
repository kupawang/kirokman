import Image, { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import fs from "node:fs";
import path from "node:path";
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
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });
  eleventyConfig.ignores.add("src/_lib/**");

  // 사진 캡션: 한 줄에 사진만 있고 따옴표 제목이 붙으면 <figure>와 회색 캡션으로 바꿉니다.
  //   ![대체 글](./images/a.jpg "사진 아래에 보일 설명")
  eleventyConfig.amendLibrary("md", (md) => {
    md.core.ruler.push("figure_caption", (state) => {
      const t = state.tokens;
      for (let i = 0; i < t.length - 2; i++) {
        const [open, inline, close] = [t[i], t[i + 1], t[i + 2]];
        if (open.type !== "paragraph_open" || inline.type !== "inline" || close.type !== "paragraph_close") continue;
        const kids = (inline.children || []).filter((k) => !(k.type === "text" && !k.content.trim()));
        if (kids.length !== 1 || kids[0].type !== "image") continue;
        const caption = kids[0].attrGet("title");
        if (!caption) continue;
        kids[0].attrs = kids[0].attrs.filter(([k]) => k !== "title");
        open.tag = close.tag = "figure";
        const cap = new state.Token("html_block", "", 0);
        cap.content = `<figcaption>${md.utils.escapeHtml(caption)}</figcaption>\n`;
        t.splice(i + 2, 0, cap);
      }
    });
  });

  // 첫 화면 사진 줄: 글의 첫 사진(또는 머리말 cover)을 정사각 썸네일로 만듭니다.
  eleventyConfig.addAsyncShortcode("thumb", async (p) => {
    let src = p.data.cover;
    if (!src) {
      const raw = fs.readFileSync(p.inputPath, "utf8");
      const m = raw.match(/!\[[^\]]*\]\(([^)\s]+)/);
      if (!m) return "";
      src = m[1];
    }
    const file = path.resolve(path.dirname(p.inputPath), src);
    if (!fs.existsSync(file)) return "";
    const meta = await Image(file, {
      widths: [320], formats: ["webp", "jpeg"],
      outputDir: "_site/img/thumbs/", urlPath: "/img/thumbs/",
      transformOnRequest: false
    });
    const html = Image.generateHTML(meta, { alt: p.data.title, loading: "lazy", decoding: "async", sizes: "8rem", "eleventy:ignore": "" });
    return `<a class="thumb" href="${p.url}" title="${p.data.title}">${html}</a>`;
  });

  // 리뷰 포스터: 책 표지·영화/드라마 포스터를 2:3 칸에 맞는 작은 그림으로 만듭니다(머리말 poster).
  eleventyConfig.addAsyncShortcode("poster", async (p, sizes = "7.5rem") => { try {
    const src = p.data.poster;
    const alt = `${p.data.work || p.data.title} ${p.data.workType === "Book" ? "표지" : "포스터"}`;
    const file = src ? path.resolve(path.dirname(p.inputPath), src) : "";
    if (!file || !fs.existsSync(file)) return `<span class="poster-blank">${p.data.work || p.data.title}</span>`;
    const meta = await Image(file, {
      widths: [240, 400], formats: ["webp", "jpeg"],
      outputDir: "_site/img/posters/", urlPath: "/img/posters/",
      transformOnRequest: false
    });
    return Image.generateHTML(meta, { alt, loading: "lazy", decoding: "async", sizes, "eleventy:ignore": "" });
  } catch (e) { console.error("[poster]", e); return ""; } });
  // 별점: 노란 별 다섯 칸, 0.5 단위 (CSS .rate 가 그림)
  eleventyConfig.addFilter("rate", (n) => {
    const v = Math.max(0, Math.min(5, Math.round(Number(n) * 2) / 2));
    return `<span class="rate" style="--r:${v}" role="img" aria-label="별점 5점 만점에 ${v}점"></span>`;
  });
  // 리뷰를 본 달(YYYY.MM)별로 묶기, 최근 달 먼저
  eleventyConfig.addFilter("byMonth", (arr) => {
    const m = new Map();
    for (const p of arr || []) { const d = toDate(p.date); const k = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`; if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([month, items]) => ({ month, items }));
  });
  // 글 주소. 리뷰는 따로 페이지가 없어서 리뷰 페이지의 그 카드로 갑니다.
  eleventyConfig.addFilter("href", (p) => p.url || (p.data.section === "reviews" ? `/notes/reviews/#${p.fileSlug}` : ""));
  eleventyConfig.addFilter("workKind", (t) => ({ Book: "책", Movie: "영화", TVSeries: "드라마", Article: "글" })[t] || "");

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
  // 목록에서 key가 같은 항목 하나 찾기 (Nunjucks의 selectattr는 값 비교를 못 함)
  eleventyConfig.addFilter("findBy", (arr, key, val) => (arr || []).find((x) => (key in x ? x[key] : x.data && x.data[key]) === val));
  // 위키 항목과 연결된 노트 (노트 머리말의 wiki: [항목 파일이름])
  eleventyConfig.addFilter("linkedTo", (arr, slug) => (arr || []).filter((x) => (x.data.wiki || []).includes(slug)));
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
    [...published(api, "src/wiki/**/*.md"), ...published(api, "src/notes/**/*.md").filter((p) => p.url)].sort(
      (a, b) => b.date - a.date
    )
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
}
