// 아주 작은 검색: 빌드 때 만든 /search-index.json을 받아 제목·요약·키워드·본문 앞부분에서 찾습니다.
(async () => {
  const q = document.getElementById("q");
  const out = document.getElementById("results");
  const data = await fetch("/search-index.json").then((r) => r.json()).catch(() => []);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const run = () => {
    const terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { out.innerHTML = ""; return; }
    const hits = data
      .map((d) => {
        const hay = [d.t, d.s, d.k, d.b].join(" ").toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return null;
        const score = terms.reduce((n, t) => n + (d.t.toLowerCase().includes(t) ? 3 : 0) + (d.k.toLowerCase().includes(t) ? 2 : 0), 0);
        return { d, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
    out.innerHTML = hits.length
      ? hits.map(({ d }) => `<li><a href="${d.u}">${esc(d.t)}</a> <span class="tag">${d.c}</span>${d.s ? `<span>${esc(d.s)}</span>` : ""}</li>`).join("")
      : "<li>찾는 내용이 없습니다.</li>";
  };
  q.addEventListener("input", run);
  const init = new URLSearchParams(location.search).get("q");
  if (init) { q.value = init; run(); }
})();
