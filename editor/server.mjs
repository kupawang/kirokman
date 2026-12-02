// 정의 석 블로그 편집기 (내 컴퓨터 전용)
// 실행: npm run editor  →  브라우저에서 http://localhost:4321
// - 왼쪽: 글 목록, 가운데: 마크다운 편집, 오른쪽: 실제 사이트 모양 미리보기
// - 저장하면 미리보기가 바로 바뀝니다. "발행"은 git으로 GitHub에 올리고, 1~2분 뒤 사이트에 반영됩니다.
// 이 서버는 127.0.0.1에서만 열립니다(같은 컴퓨터에서만 접속 가능).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import site from "../src/_data/site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
// 공부방: 판례·뉴스 공부 카드. 내 메모가 들어가므로 저장소(공개)에 올리지 않는 study/ 폴더에 둡니다.
const STUDY = path.join(ROOT, "study");
const PORT = Number(process.env.EDITOR_PORT || 4321);
const PREVIEW_PORT = Number(process.env.PREVIEW_PORT || 8080);

// ── 내 컴퓨터에만 두는 설정(.env, 저장소에 올라가지 않음)
//   GUESTBOOK_API=https://justicestone-guestbook.<계정>.workers.dev
//   GUESTBOOK_ADMIN_TOKEN=방명록 서버에 넣은 ADMIN_TOKEN
const envFile = path.join(ROOT, ".env");
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const GB = { api: (process.env.GUESTBOOK_API || "").replace(/\/$/, ""), token: process.env.GUESTBOOK_ADMIN_TOKEN || "" };
const gb = async (pathname, opt = {}) => {
  if (!GB.api || !GB.token) throw new Error(".env에 GUESTBOOK_API와 GUESTBOOK_ADMIN_TOKEN을 넣어 주세요");
  const r = await fetch(GB.api + pathname, { ...opt, headers: { Authorization: `Bearer ${GB.token}`, "Content-Type": "application/json" } });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || r.statusText); return j;
};

// ── 미리보기 서버(Eleventy)를 같이 켭니다. 초안(draft)도 보입니다.
const isWin = process.platform === "win32";
const preview = spawn(isWin ? "npx.cmd" : "npx", ["@11ty/eleventy", "--serve", "--port", String(PREVIEW_PORT), "--quiet"], {
  cwd: ROOT, stdio: ["ignore", "inherit", "inherit"], shell: isWin
});
const stop = () => { try { preview.kill(); } catch {} process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);

// ── 도우미
const send = (res, code, body, type = "application/json; charset=utf-8") => {
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req, limit = 40 * 1024 * 1024) => new Promise((ok, bad) => {
  const chunks = []; let n = 0;
  req.on("data", (c) => { n += c.length; if (n > limit) { bad(new Error("too large")); req.destroy(); } else chunks.push(c); });
  req.on("end", () => ok(Buffer.concat(chunks))); req.on("error", bad);
});
// src 폴더 안의 .md 파일만 다룹니다.
const safe = (rel, { md = true } = {}) => {
  const abs = path.resolve(ROOT, rel || "");
  if (!abs.startsWith(SRC + path.sep)) throw new Error("src 폴더 밖은 열 수 없습니다");
  if (md && !abs.endsWith(".md")) throw new Error(".md 파일만 열 수 있습니다");
  return abs;
};
const safeStudy = (r) => {
  const abs = path.resolve(ROOT, r || "");
  if (!abs.startsWith(STUDY + path.sep) || !abs.endsWith(".md")) throw new Error("study 폴더의 .md 만 열 수 있습니다");
  return abs;
};
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join("/");
const walk = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  return d.isDirectory() ? (d.name === "images" ? [] : walk(p)) : d.name.endsWith(".md") ? [p] : [];
}) : [];
// 머리말(--- ... ---)에서 한 줄짜리 값만 읽습니다.
const front = (text) => {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/); const out = {};
  if (m) for (const line of m[1].split(/\r?\n/)) {
    const k = line.match(/^([A-Za-z]+):\s*(.*)$/); if (k) out[k[1]] = k[2].replace(/^["']|["']$/g, "");
  }
  return out;
};
const slugOf = (file) => path.basename(file, ".md").replace(/^\d{4}-\d{2}-\d{2}-/, "");
const urlOf = (abs, fm) => abs.includes(`${path.sep}wiki${path.sep}`) ? `/wiki/${slugOf(abs)}/` : `/notes/${fm.section || "thoughts"}/${slugOf(abs)}/`;
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
const run = (cmd, args) => new Promise((ok) => execFile(cmd, args, { cwd: ROOT, shell: isWin, maxBuffer: 4e6 }, (err, stdout, stderr) =>
  ok({ ok: !err, out: `${stdout || ""}${stderr || ""}`.trim() })));

const listPosts = () => [...walk(path.join(SRC, "wiki")), ...walk(path.join(SRC, "notes"))].map((abs) => {
  const fm = front(fs.readFileSync(abs, "utf8"));
  const isWiki = abs.includes(`${path.sep}wiki${path.sep}`);
  return {
    path: rel(abs), title: fm.title || slugOf(abs), date: fm.updated || fm.date || "",
    kind: isWiki ? "wiki" : fm.section || "thoughts", draft: fm.draft === "true", url: urlOf(abs, fm)
  };
}).sort((a, b) => String(b.date).localeCompare(String(a.date)));

const template = (kind, title) => {
  const t = JSON.stringify(title);
  if (kind === "wiki") return `---\ntitle: ${t}\nsummary: 한 줄 요약\ncategory: trademark\ndate: ${today()}\ndraft: true\nkeywords: []\nrelated: []\nsources:\n  - title: 근거 법령·판례·심사기준\n    url:\n---\n본문을 씁니다.\n`;
  if (kind === "cases") return `---\ntitle: ${t}\nsection: cases\ndate: ${today()}\ndraft: true\ncourt: 특허법원\ncaseNo:\ndecided:\nresult: 한 줄 결론\nsourceUrl:\nwiki: []\n---\n## 쟁점\n\n\n## 판단\n\n\n## 실무에서는\n\n> \n`;
  if (kind === "questions") return `---\ntitle: ${t}\nsection: questions\ndate: ${today()}\ndraft: true\nquestion: 받은 질문\nanswer: 한두 문장 답\nwiki: []\n---\n왜 그렇게 답했는지 적습니다.\n\n> \n`;
  if (kind === "reviews") return `---\ntitle: ${t}\nsection: reviews\ndate: ${today()}\ndraft: true\nrating: 4\nwork: 작품 제목\ncreator: 지은이\nworkType: Book\n---\n`;
  return `---\ntitle: ${t}\nsection: ${kind}\ndate: ${today()}\ndraft: true\nsummary:\n---\n`;
};

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://localhost:${PORT}`);
    const p = u.pathname;
    if (req.method === "GET" && p === "/") return send(res, 200, fs.readFileSync(path.join(ROOT, "editor/index.html")), "text/html; charset=utf-8");
    if (req.method === "GET" && p === "/api/config") return send(res, 200, {
      previewPort: PREVIEW_PORT, title: site.title, guestbook: Boolean(GB.api && GB.token),
      kinds: [{ key: "wiki", name: "IP 위키" }, ...site.noteSections.map((s) => ({ key: s.key, name: s.name }))],
      wikiCategories: site.wikiCategories
    });
    if (req.method === "GET" && p === "/api/posts") return send(res, 200, listPosts());
    if (req.method === "GET" && p === "/api/file") return send(res, 200, { text: fs.readFileSync(safe(u.searchParams.get("path")), "utf8") });
    if (req.method === "PUT" && p === "/api/file") {
      const abs = safe(u.searchParams.get("path"));
      fs.writeFileSync(abs, (await readBody(req)).toString("utf8"));
      return send(res, 200, { ok: true, url: urlOf(abs, front(fs.readFileSync(abs, "utf8"))) });
    }
    if (req.method === "POST" && p === "/api/new") {
      const { kind, title, slug, content } = JSON.parse((await readBody(req)).toString("utf8"));
      const clean = String(slug || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || `note-${Date.now().toString(36)}`;
      const abs = kind === "wiki" ? path.join(SRC, "wiki", `${clean}.md`) : path.join(SRC, "notes", kind, `${today()}-${clean}.md`);
      safe(rel(abs));
      if (fs.existsSync(abs)) return send(res, 409, { error: "같은 이름의 글이 이미 있습니다" });
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content || template(kind, title || "제목"));
      return send(res, 200, { path: rel(abs) });
    }
    // ── 공부방
    if (req.method === "GET" && p === "/api/study") {
      const items = walk(STUDY).map((abs) => { const fm = front(fs.readFileSync(abs, "utf8"));
        return { path: rel(abs), title: fm.title || slugOf(abs), caseNo: fm.caseNo || "", kind: fm.kind || "case", status: fm.status || "공부 중", date: fm.created || "" }; })
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return send(res, 200, items);
    }
    if (req.method === "GET" && p === "/api/study/file") return send(res, 200, { text: fs.readFileSync(safeStudy(u.searchParams.get("path")), "utf8") });
    if (req.method === "PUT" && p === "/api/study/file") { fs.writeFileSync(safeStudy(u.searchParams.get("path")), (await readBody(req)).toString("utf8")); return send(res, 200, { ok: true }); }
    if (req.method === "POST" && p === "/api/study/new") {
      const { content } = JSON.parse((await readBody(req)).toString("utf8"));
      fs.mkdirSync(STUDY, { recursive: true });
      let abs = path.join(STUDY, `${today()}-${Date.now().toString(36)}.md`);
      fs.writeFileSync(abs, content);
      return send(res, 200, { path: rel(abs) });
    }
    if (req.method === "POST" && p === "/api/upload") {
      // 사진은 글과 같은 폴더의 images/ 에 원본 그대로 저장합니다. 빌드할 때 크기·형식 변환은 자동입니다.
      const post = safe(u.searchParams.get("path"));
      const name = (u.searchParams.get("name") || "photo.jpg").normalize("NFC").replace(/[^\w.\-가-힣]+/g, "-");
      if (!/\.(jpe?g|png|webp|gif|avif)$/i.test(name)) return send(res, 400, { error: "사진 파일(jpg, png, webp, gif)만 넣을 수 있습니다" });
      const dir = path.join(path.dirname(post), "images");
      fs.mkdirSync(dir, { recursive: true });
      let file = path.join(dir, name), i = 1;
      while (fs.existsSync(file)) file = path.join(dir, name.replace(/(\.\w+)$/, `-${i++}$1`));
      fs.writeFileSync(file, await readBody(req));
      return send(res, 200, { markdown: `![사진 설명](./images/${path.basename(file)} "사진 아래 캡션")` });
    }
    if (req.method === "GET" && p === "/api/status") {
      const branch = await run("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
      const st = await run("git", ["status", "--short", "--", "src"]);
      return send(res, 200, { branch: branch.out, changes: st.out ? st.out.split("\n") : [] });
    }
    if (req.method === "POST" && p === "/api/publish") {
      const { message } = JSON.parse((await readBody(req)).toString("utf8") || "{}");
      const steps = [];
      const branch = (await run("git", ["rev-parse", "--abbrev-ref", "HEAD"])).out;
      if (branch !== "main") return send(res, 400, { error: `지금 브랜치가 ${branch}입니다. main에서만 발행합니다.` });
      for (const args of [["add", "--", "src"], ["commit", "-m", message || `글 업데이트 ${today()}`], ["pull", "--rebase", "--autostash"], ["push"]]) {
        const r = await run("git", args); steps.push({ step: `git ${args[0]}`, ...r });
        if (!r.ok && !(args[0] === "commit" && /nothing to commit/.test(r.out))) return send(res, 500, { error: `git ${args[0]} 실패`, steps });
      }
      return send(res, 200, { ok: true, steps });
    }
    // 방명록 관리: 대기 글 보기(SNS 링크 포함), 승인·숨기기·삭제
    if (p === "/api/guestbook" && req.method === "GET") return send(res, 200, await gb(`/admin/entries?status=${encodeURIComponent(u.searchParams.get("status") || "pending")}`));
    const gm = p.match(/^\/api\/guestbook\/(\d+)$/);
    if (gm && req.method === "POST") return send(res, 200, await gb(`/admin/entries/${gm[1]}`, { method: "POST", body: (await readBody(req)).toString("utf8") }));
    if (gm && req.method === "DELETE") return send(res, 200, await gb(`/admin/entries/${gm[1]}`, { method: "DELETE" }));
    send(res, 404, { error: "없는 주소" });
  } catch (e) {
    send(res, 400, { error: e.message });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n  편집기: http://localhost:${PORT}\n  미리보기: http://localhost:${PREVIEW_PORT}\n  끄려면 Ctrl+C\n`);
});
