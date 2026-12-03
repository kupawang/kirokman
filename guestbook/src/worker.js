// 정의 석 방명록 서버 (Cloudflare Worker + D1)
//
// 공개:   GET  /entries          승인된 글만 (이름·내용·날짜). SNS 링크는 절대 내보내지 않습니다.
//         POST /entries          새 글 접수 → '대기' 상태. 사람 확인(Turnstile) + SNS 링크 필수.
// 주인장: GET  /admin/entries?status=pending|approved|hidden|all   (SNS 링크 포함)
//         POST /admin/entries/:id  {"status":"approved"|"hidden"|"pending"}
//         DELETE /admin/entries/:id
//         주인장 요청은 Authorization: Bearer <ADMIN_TOKEN> 이 필요합니다(편집기가 대신 붙입니다).

const SOCIAL = [
  { name: "Instagram", hosts: ["instagram.com"] },
  { name: "Threads", hosts: ["threads.net", "threads.com"] },
  { name: "X", hosts: ["x.com", "twitter.com"] },
  { name: "LinkedIn", hosts: ["linkedin.com"] }
];
const LIMITS = { name: 30, message: 500, social: 200, perIpPerDay: 3 };

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });

function cors(req, env) {
  const origin = req.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim());
  return allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
    : { Vary: "Origin" };
}

// 방명록 칸에서 고른 SNS와 아이디로 프로필 주소를 만듭니다.
const PROFILE = {
  instagram: (id) => `https://www.instagram.com/${id}`,
  threads: (id) => `https://www.threads.net/@${id}`,
  x: (id) => `https://x.com/${id}`,
  linkedin: (id) => `https://www.linkedin.com/in/${id}`
};
export function profileUrl(platform, handle) {
  const make = PROFILE[String(platform || "").toLowerCase()];
  const raw = String(handle || "").trim();
  if (!raw) return null;
  if (/^https?:\/\/|\.(com|net)\//i.test(raw)) return checkSocial(raw); // 주소를 통째로 붙여 넣은 경우
  const id = raw.replace(/^@+/, "").replace(/\/+$/, "");
  if (!make || !/^[\w.\-%]{1,100}$/u.test(id)) return null;
  return make(id);
}

// SNS 프로필 주소만 받습니다. 예: https://www.instagram.com/아이디
export function checkSocial(raw) {
  let s = String(raw || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www\.|m\.|kr\.)/, "");
  const hit = SOCIAL.find((x) => x.hosts.includes(host));
  if (!hit || u.pathname.replace(/\/+$/, "").length < 2) return null;
  return `https://${u.hostname.toLowerCase()}${u.pathname.replace(/\/+$/, "")}`;
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function humanCheck(token, ip, env) {
  if (env.DEV_SKIP_TURNSTILE === "1") return true; // 내 컴퓨터에서 시험할 때만
  if (!env.TURNSTILE_SECRET || !token) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const j = await r.json().catch(() => ({}));
  return j.success === true;
}

async function postEntry(req, env, headers) {
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: "잘못된 요청입니다" }, 400, headers);
  if (b.website) return json({ ok: true }, 200, headers); // 봇 함정 칸(사람에게는 안 보임)
  const name = String(b.name || "").trim().slice(0, LIMITS.name) || "익명";
  const message = String(b.message || "").trim();
  const social = b.platform ? profileUrl(b.platform, String(b.handle || "").slice(0, LIMITS.social)) : checkSocial(String(b.social || "").slice(0, LIMITS.social));
  if (message.length < 2) return json({ error: "남길 말을 적어 주세요" }, 400, headers);
  if (message.length > LIMITS.message) return json({ error: `${LIMITS.message}자까지 쓸 수 있습니다` }, 400, headers);
  if (!social) return json({ error: "SNS를 고르고 아이디를 적어 주세요 (영문·숫자·밑줄·점)" }, 400, headers);
  const ip = req.headers.get("CF-Connecting-IP") || "";
  if (!(await humanCheck(b.turnstileToken, ip, env))) return json({ error: "사람 확인에 실패했습니다. 다시 시도해 주세요" }, 400, headers);
  const ipHash = ip ? (await sha256(ip + (env.ADMIN_TOKEN || ""))).slice(0, 16) : null;
  if (ipHash) {
    const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM entries WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day')").bind(ipHash).first();
    if (n >= LIMITS.perIpPerDay) return json({ error: "오늘은 더 남길 수 없습니다. 내일 다시 와 주세요" }, 429, headers);
  }
  await env.DB.prepare("INSERT INTO entries (name, message, social, ip_hash) VALUES (?, ?, ?, ?)").bind(name, message, social, ipHash).run();
  return json({ ok: true, message: "고맙습니다. 확인한 뒤 방명록에 올라갑니다." }, 201, headers);
}

async function admin(req, env, url) {
  const auth = req.headers.get("Authorization") || "";
  if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ error: "권한이 없습니다" }, 401);
  const m = url.pathname.match(/^\/admin\/entries(?:\/(\d+))?$/);
  if (!m) return json({ error: "없는 주소" }, 404);
  const id = m[1] ? Number(m[1]) : null;
  if (req.method === "GET" && !id) {
    const status = url.searchParams.get("status") || "pending";
    const q = status === "all"
      ? env.DB.prepare("SELECT * FROM entries ORDER BY created_at DESC LIMIT 500")
      : env.DB.prepare("SELECT * FROM entries WHERE status = ? ORDER BY created_at DESC LIMIT 500").bind(status);
    return json((await q.all()).results);
  }
  if (req.method === "POST" && id) {
    const { status } = await req.json().catch(() => ({}));
    if (!["approved", "hidden", "pending"].includes(status)) return json({ error: "status 값이 잘못됐습니다" }, 400);
    await env.DB.prepare("UPDATE entries SET status = ? WHERE id = ?").bind(status, id).run();
    return json({ ok: true });
  }
  if (req.method === "DELETE" && id) {
    await env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return json({ error: "없는 주소" }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/admin/")) return admin(req, env, url);
    const headers = cors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (url.pathname === "/entries" && req.method === "GET") {
      const { results } = await env.DB.prepare("SELECT id, name, message, created_at FROM entries WHERE status = 'approved' ORDER BY created_at DESC LIMIT 200").all();
      return json(results, 200, { ...headers, "Cache-Control": "public, max-age=60" });
    }
    if (url.pathname === "/entries" && req.method === "POST") return postEntry(req, env, headers);
    return json({ error: "없는 주소" }, 404, headers);
  }
};
