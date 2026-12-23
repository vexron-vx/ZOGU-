/* Site logic — you normally don't need to edit this file. Edit coins.js instead. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isReal = (ca) => ca && ca.length > 30 && !ca.includes("PUT_");
  const live = {}; // ca -> market data from DexScreener
  const candles = {}; // ca -> [{o,h,l,c}] hourly candles from GeckoTerminal
  let filter = "all", query = "";

  /* ---------- site info ---------- */
  document.title = SITE.name;
  $$("[data-site=name]").forEach((el) => (el.textContent = SITE.name));
  $$("[data-site=tagline]").forEach((el) => (el.textContent = SITE.tagline));
  $$("[data-link=telegram]").forEach((el) => (el.href = SITE.telegram || "#"));
  $$("[data-link=x]").forEach((el) => (el.href = SITE.x || "#"));
  $("#year").textContent = new Date().getFullYear();

  /* ---------- formatting ---------- */
  function money(n) {
    if (n == null || isNaN(n)) return "–";
    n = Number(n);
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(0);
  }
  function price(p) {
    if (p == null) return "–";
    p = Number(p);
    if (p >= 1) return "$" + p.toFixed(3);
    const s = p.toFixed(12).replace(/0+$/, "");
    return "$" + s.slice(0, s.search(/[1-9]/) + 4);
  }
  function change(c) {
    if (c == null) return '<b>–</b>';
    const cls = c >= 0 ? "up" : "down";
    return `<b class="${cls}">${c >= 0 ? "+" : ""}${Number(c).toFixed(1)}%</b>`;
  }
  function logoHTML(coin, big) {
    const src = coin.logo || live[coin.ca]?.image;
    return src
      ? `<img class="logo" src="${esc(src)}" alt="${esc(coin.name)} logo" loading="lazy">`
      : `<div class="logo">${esc(coin.ticker.slice(0, 2))}</div>`;
  }

  /* ---------- cards ---------- */
  function render() {
    const list = COINS.filter((c) => {
      const okTab = filter === "all" || c.tag === filter;
      const q = query.toLowerCase();
      const okQ = !q || c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().includes(q);
      return okTab && okQ;
    });
    $("#grid").innerHTML = list
      .map((c) => {
        const d = live[c.ca] || {};
        return `
      <article class="card coin reveal" data-ca="${esc(c.ca)}" data-i="${COINS.indexOf(c)}" tabindex="0">
        <div class="coin-top">
          ${logoHTML(c)}
          <div><div class="coin-name">${esc(c.name)}</div><div class="coin-tick">$${esc(c.ticker)}</div></div>
          <span class="badge ${esc(c.tag)}">${esc(c.tag)}</span>
        </div>
        <p class="coin-short">${esc(c.short)}</p>
        <div class="spark-wrap"><canvas class="spark" data-i="${COINS.indexOf(c)}"></canvas><span class="spark-label">${candles[c.ca] ? "1H CANDLES" : "SAMPLE"}</span></div>
        <div class="coin-stats">
          <div><small>Price</small><b>${price(d.price)}</b></div>
          <div><small>MCap</small><b>${money(d.mcap)}</b></div>
          <div><small>24h</small>${change(d.change)}</div>
        </div>
      </article>`;
      })
      .join("");
    $("#empty").hidden = list.length > 0;
    drawAllCandles();
    observe();
  }


  /* ---------- candle charts on the cards ---------- */
  function sampleCandles(seed, n = 30) {
    let x = seed * 9301 + 49297, p = 100;
    const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: n }, () => {
      const o = p, c = o * (1 + (rnd() - 0.47) * 0.08);
      const h = Math.max(o, c) * (1 + rnd() * 0.05), l = Math.min(o, c) * (1 - rnd() * 0.05);
      p = c; return { o, h, l, c };
    });
  }
  function drawCandles(cv, data) {
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, w, h);
    const hi = Math.max(...data.map((d) => d.h)), lo = Math.min(...data.map((d) => d.l));
    const y = (v) => 4 + (1 - (v - lo) / (hi - lo || 1)) * (h - 8);
    const step = w / data.length, body = Math.max(2, step * 0.6);
    g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, (h / 4) * i); g.lineTo(w, (h / 4) * i); g.stroke(); }
    data.forEach((d, i) => {
      const xc = i * step + step / 2, up = d.c >= d.o;
      g.strokeStyle = g.fillStyle = up ? "#22e39a" : "#ff4d6d";
      g.beginPath(); g.moveTo(xc, y(d.h)); g.lineTo(xc, y(d.l)); g.stroke();
      const top = y(Math.max(d.o, d.c)), bh = Math.max(1.5, Math.abs(y(d.o) - y(d.c)));
      g.fillRect(xc - body / 2, top, body, bh);
    });
  }
  function drawAllCandles() {
    $$(".spark").forEach((cv) => {
      const c = COINS[cv.dataset.i];
      drawCandles(cv, candles[c.ca] || sampleCandles(Number(cv.dataset.i) + 3));
    });
  }
  async function loadCandles() {
    for (const c of COINS) {
      const pool = live[c.ca]?.pair;
      if (!pool) continue;
      try {
        const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${pool}/ohlcv/hour?aggregate=1&limit=30`);
        const j = await r.json();
        const list = j?.data?.attributes?.ohlcv_list || [];
        if (list.length > 2) candles[c.ca] = list.reverse().map(([t, o, h, l, cl]) => ({ o: +o, h: +h, l: +l, c: +cl }));
      } catch (e) { console.warn("GeckoTerminal unavailable", e); }
    }
    render();
  }
  window.addEventListener("resize", () => drawAllCandles());

  /* ---------- top stats + ticker ---------- */
  function renderStats() {
    $("#stat-count").textContent = COINS.length;
    const vals = Object.values(live);
    const mcap = vals.reduce((a, d) => a + (d.mcap || 0), 0);
    const vol = vals.reduce((a, d) => a + (d.vol || 0), 0);
    $("#stat-mcap").textContent = vals.length ? money(mcap) : "–";
    $("#stat-vol").textContent = vals.length ? money(vol) : "–";
    const items = COINS.map((c) => {
      const d = live[c.ca] || {};
      const ch = d.change == null ? "" : `<em class="${d.change >= 0 ? "up" : "down"}">${d.change >= 0 ? "▲" : "▼"} ${Math.abs(d.change).toFixed(1)}%</em>`;
      return `<span><b>$${esc(c.ticker)}</b>${price(d.price)} ${ch}</span>`;
    }).join("");
    $("#ticker").innerHTML = items.repeat(Math.max(2, Math.ceil(12 / Math.max(COINS.length, 1))) * 2);
  }

  /* ---------- live data from DexScreener ---------- */
  async function loadLive() {
    const cas = COINS.map((c) => c.ca).filter(isReal);
    for (let i = 0; i < cas.length; i += 30) {
      try {
        const r = await fetch("https://api.dexscreener.com/latest/dex/tokens/" + cas.slice(i, i + 30).join(","));
        const j = await r.json();
        (j.pairs || []).forEach((p) => {
          const ca = p.baseToken?.address;
          if (!ca) return;
          const prev = live[ca];
          if (prev && (prev.liq || 0) >= (p.liquidity?.usd || 0)) return;
          live[ca] = {
            price: p.priceUsd, mcap: p.marketCap ?? p.fdv, vol: p.volume?.h24,
            change: p.priceChange?.h24, liq: p.liquidity?.usd, holders: null,
            image: p.info?.imageUrl, pair: p.pairAddress, url: p.url,
          };
        });
      } catch (e) { console.warn("DexScreener unavailable", e); }
    }
    render(); renderStats(); loadCandles();
  }

  /* ---------- modal ---------- */
  function openCoin(c) {
    const d = live[c.ca] || {};
    const real = isReal(c.ca);
    const chart = real
      ? `<iframe src="https://dexscreener.com/solana/${esc(d.pair || c.ca)}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15" title="${esc(c.name)} chart"></iframe>`
      : `<canvas class="spark big" data-i="${COINS.indexOf(c)}"></canvas>`;
    const tg = c.telegram || SITE.telegram, x = c.x || SITE.x;
    $("#modal-content").innerHTML = `
      <div class="m-head">${logoHTML(c)}<div><h2>${esc(c.name)}</h2><span class="coin-tick">$${esc(c.ticker)} · launched ${esc(c.launched || "")}</span></div></div>
      <p class="m-story">${esc(c.story)}</p>
      ${(c.highlights || []).length ? `<ul class="m-high">${c.highlights.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      <div class="ca"><code>${esc(c.ca)}</code><button class="copy" data-copy="${esc(c.ca)}">Copy CA</button></div>
      <div class="m-stats">
        <div><small>Price</small><b>${price(d.price)}</b></div>
        <div><small>Market cap</small><b>${money(d.mcap)}</b></div>
        <div><small>24h volume</small><b>${money(d.vol)}</b></div>
        <div><small>24h change</small>${change(d.change)}</div>
      </div>
      <div class="chart">${chart}</div>
      <div class="m-actions">
        <a class="shiny green" href="https://pump.fun/coin/${esc(c.ca)}" target="_blank" rel="noopener"><span>Buy on pump.fun</span></a>
        <a class="chip" href="https://dexscreener.com/solana/${esc(c.ca)}" target="_blank" rel="noopener">DexScreener ↗</a>
        ${tg ? `<a class="chip" href="${esc(tg)}" target="_blank" rel="noopener">Telegram ↗</a>` : ""}
        ${x ? `<a class="chip" href="${esc(x)}" target="_blank" rel="noopener">X ↗</a>` : ""}
      </div>`;
    $("#modal").hidden = false;
    const big = $("#modal .spark.big");
    if (big) drawCandles(big, sampleCandles(COINS.indexOf(c) + 3, 60));
    document.body.style.overflow = "hidden";
    history.replaceState(null, "", "#" + c.ticker);
  }
  function closeModal() {
    $("#modal").hidden = true;
    document.body.style.overflow = "";
    history.replaceState(null, "", location.pathname);
  }

  /* ---------- events ---------- */
  $("#grid").addEventListener("click", (e) => {
    const card = e.target.closest(".coin");
    if (card) openCoin(COINS[card.dataset.i]);
  });
  $("#grid").addEventListener("keydown", (e) => {
    const card = e.target.closest(".coin");
    if (card && e.key === "Enter") openCoin(COINS[card.dataset.i]);
  });
  $("#modal").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch {}
    const t = $("#toast"); t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1400);
  });
  $("#tabs").addEventListener("click", (e) => {
    const t = e.target.closest(".tab"); if (!t) return;
    $$(".tab").forEach((x) => x.classList.toggle("active", x === t));
    filter = t.dataset.filter; render();
  });
  $("#search").addEventListener("input", (e) => { query = e.target.value.trim(); render(); });

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((en) => en.isIntersecting && en.target.classList.add("in")), { threshold: 0.1 });
  function observe() { $$(".reveal:not(.in)").forEach((el) => io.observe(el)); }
  $$(".section-head, .step, .t-item, .faq, .cta-box").forEach((el) => el.classList.add("reveal"));

  /* ---------- start ---------- */
  render(); renderStats(); observe(); loadLive();
  setInterval(loadLive, 60000); // refresh prices every minute
  const hash = decodeURIComponent(location.hash.slice(1));
  const fromHash = COINS.find((c) => c.ticker === hash);
  if (fromHash) openCoin(fromHash);
})();
