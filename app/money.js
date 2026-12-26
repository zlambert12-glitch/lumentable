// The Money page, for tracking only: what the owner typed in, at public prices. Nothing here can buy or sell.
// Also has StudioPage, the frame that every full page uses. Loads after home.js.
(function () {
  "use strict";
  if (typeof api !== "function" || typeof paint !== "function") return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
.page {
  position:fixed;
  z-index:45;
  right:0;
  bottom:0;
  overflow:hidden;
  background:radial-gradient(ellipse 80% 60% at 50% 30%,#0a1c38,#060b17 60%,#04070f);
  color:#e6f3ff;
  font:400 16px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;
  animation:screenin .4s ease
}
.page[hidden],.page [hidden] { display:none!important }
.page>.in {
  position:absolute;
  inset:0;
  overflow:auto;
  padding:38px 56px 40px;
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent;
  outline:0
}
.page h2 { ${wg}font-size:26px; margin:0 }
.page h3 { ${wg}font-size:11px; letter-spacing:1.5px; color:#6be9ff; margin:0 }
.page .dim { color:#8fabc8 }
.page p { margin:0 }
.page .num { font-variant-numeric:tabular-nums }
.page button {
  font:inherit;
  color:inherit;
  background:none;
  border:0;
  box-shadow:none;
  cursor:pointer;
  padding:0;
  margin:0;
  border-radius:6px
}
.page button:hover { background:none }
.page button:focus-visible,.page a:focus-visible { outline:2px solid #7de7ff; outline-offset:4px }
.page a { color:#8ff1ff }
.page .cap { ${wg}font-size:12px; color:#8fabc8; padding:6px 0 }
.page .cap:hover { color:#fff; text-shadow:0 0 14px #43e8ff }
.page .cap.on { color:#eafcff; box-shadow:inset 0 -2px #43e8ff; border-radius:0 }
.page .fill {
  ${wg}font-size:12px;
  background:linear-gradient(#8ff5ff,#4adcf0);
  color:#04202b;
  border-radius:24px;
  padding:11px 24px
}
.page .fill:hover { background:linear-gradient(#b5f9ff,#6be9ff); box-shadow:0 0 26px #43e8ff77 }
.page input {
  background:none!important;
  border:0!important;
  border-bottom:1px solid #43e8ff55!important;
  border-radius:0!important;
  box-shadow:none!important;
  color:#f4fbff;
  font:400 17px 'Segoe UI Variable','Segoe UI',sans-serif;
  padding:8px 0;
  width:100%
}
.page input:focus { border-color:#43e8ff!important; outline:0 }
.page input::placeholder { color:#7f9bb8 }
.page .oops { color:#ffb9a8; min-height:1.5em }
body.page-on #rail button.on:not(.pageBtn) {
  background:none;
  box-shadow:none;
  color:inherit;
  border-color:transparent
}
#money .in {
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(300px,430px);
  grid-template-rows:auto minmax(0,1fr);
  gap:34px 70px
}
#money .hd { grid-column:1/-1; position:relative; padding-right:70px }
#money .pulse { ${wg}position:absolute; right:0; top:6px; font-size:13px; letter-spacing:1px; color:#6ff0c0 }
#money .pulse:before {
  content:"";
  display:inline-block;
  width:8px;
  height:8px;
  margin-right:9px;
  border-radius:50%;
  background:#6ff0c0;
  box-shadow:0 0 12px #6ff0c0;
  animation:livepulse 2s ease-in-out infinite
}
@keyframes livepulse {
  50% { opacity:.35 }
}
#money .num b,#money .big { transition:color .9s,text-shadow .9s }
#money .rise,#money .rise b { color:#6ff0c0!important; transition:none!important }
#money .fall,#money .fall b { color:#ff9d8c!important; transition:none!important }
#money .left { display:flex; flex-direction:column; min-height:460px; min-width:0 }
#money .sum { display:flex; align-items:flex-start; flex-wrap:wrap; gap:10px 30px }
#money .big {
  font-size:clamp(42px,4.4vw,76px);
  line-height:1.15;
  font-weight:300;
  letter-spacing:-1.5px;
  text-shadow:0 0 40px #43e8ff55
}
#money .when { display:flex; gap:28px; margin-left:auto; padding-top:14px }
#money .up { color:#6ff0c0 }
#money .down { color:#ff9d8c }
#money .plot { position:relative; flex:1; min-height:260px; margin-top:26px }
#money .plot svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible }
#money .plot text { fill:#8fabc8; font:13px 'Segoe UI',sans-serif; font-variant-numeric:tabular-nums }
#money .plot .none {
  position:absolute;
  inset:0;
  display:grid;
  place-items:center;
  text-align:center;
  color:#9fbad6
}
#money .tip {
  position:absolute;
  pointer-events:none;
  background:#081424f2;
  border:1px solid #43e8ff44;
  border-radius:10px;
  padding:7px 12px;
  font-size:13px;
  white-space:nowrap;
  transform:translate(-50%,-120%)
}
#money .tip b { display:block; font-size:16px; font-weight:600 }
#money .side { overflow:auto; scrollbar-width:thin; scrollbar-color:#24405f transparent; padding-right:6px }
#money .side .top { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px }
#money .row {
  display:grid;
  grid-template-columns:minmax(0,1fr) 104px minmax(100px,auto);
  gap:18px;
  align-items:center;
  width:100%;
  min-height:88px;
  text-align:left;
  border-top:1px solid #ffffff12;
  border-radius:0
}
#money .row:hover { background:linear-gradient(90deg,#43e8ff0f,transparent) }
#money .row b { display:block; font-weight:400; font-size:18px; overflow-wrap:anywhere }
#money .row small { color:#8fabc8; font-size:13px }
#money .row .r { text-align:right }
#money .row .r small.up { color:#6ff0c0 }
#money .row .r small.down { color:#ff9d8c }
#money form { padding:18px 0 22px; border-top:1px solid #43e8ff44; display:grid; gap:14px }
#money form .tabs { display:flex; gap:22px }
#money form .acts { display:flex; align-items:center; gap:22px }
#money .hits button {
  display:flex;
  justify-content:space-between;
  gap:12px;
  width:100%;
  text-align:left;
  padding:9px 4px;
  border-bottom:1px solid #ffffff10;
  border-radius:0
}
#money .hits button:hover { color:#fff; background:#43e8ff12 }
#money .top.two { margin-top:34px }
#money .row.on {
  background:linear-gradient(90deg,#43e8ff1c,transparent);
  box-shadow:inset 2px 0 #43e8ff;
  padding-left:14px
}
#money .steps { margin:0; padding-left:20px; display:grid; gap:6px; color:#c4d8ec }
#money .src { margin-top:22px; font-size:13px; color:#8fabc8 }
@media(max-width:1200px) {
  #money .in { display:block }
  #money .left { display:block; min-height:0; margin:28px 0 44px }
  #money .plot { height:300px }
  #money .side { overflow:visible; padding-right:0 }
}
@media(max-width:850px) {
  .page>.in { padding:22px 16px 40px }
  #money .when { margin-left:0; gap:18px }
}
@media(prefers-reduced-motion:reduce) {
  .page,#money .pulse:before { animation:none }
}
`;
  document.head.append(css);

  const stage = document.getElementById("stage");
  const rail = document.getElementById("rail");
  const pages = [];
  window.StudioPage = function (id, name, glyph, opened) {
    const el = document.createElement("section");
    el.id = id;
    el.className = "page";
    el.hidden = true;
    el.setAttribute("aria-label", name);
    el.innerHTML = "<div class=in tabindex=-1></div>";
    document.body.append(el);
    const btn = document.createElement("button");
    btn.id = id + "Btn";
    btn.type = "button";
    btn.className = "pageBtn";
    btn.innerHTML =
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyph + '"/></svg>' + name;
    const past = rail.querySelector("[data-a=history]");
    if (past) past.before(btn);
    else rail.append(btn);
    let floorWas = false;
    let from = null;
    const place = () => {
      if (el.hidden) return;
      const r = rail.getBoundingClientRect();
      const h = document.querySelector("header").getBoundingClientRect();
      const wide = innerWidth > 1100;
      el.style.left = (wide ? Math.round(r.right) + 1 : 0) + "px";
      el.style.top = Math.round(wide ? h.bottom : r.bottom) + "px";
    };
    const page = {
      el,
      btn,
      box: el.firstChild,
      show() {
        if (!el.hidden) return;
        window.StudioPictures && StudioPictures.hide(true);
        pages.forEach(p => p.hide(true));
        from = document.activeElement;
        el.hidden = false;
        floorWas = stage.hidden;
        stage.hidden = true;
        document.body.classList.add("page-on");
        btn.classList.add("on");
        place();
        page.box.focus({ preventScroll: true });
        opened();
      },
      hide(quiet) {
        if (el.hidden) return;
        el.hidden = true;
        document.body.classList.remove("page-on");
        btn.classList.remove("on");
        stage.hidden = floorWas;
        if (!floorWas) redraw();
        dispatchEvent(new Event("resize"));
        if (quiet !== true && from && from.isConnected) from.focus();
      }
    };
    btn.onclick = e => {
      e.stopPropagation();
      el.hidden ? page.show() : page.hide();
    };
    addEventListener("resize", place);
    new ResizeObserver(place).observe(rail);
    pages.push(page);
    return page;
  };
  // Going anywhere else closes the open page first.
  const away = () => pages.forEach(p => p.hide(true));
  const STAY = ["palette", "voice", "dictate", "refresh", "close", "help"];
  document.addEventListener(
    "click",
    e => {
      const b = e.target.closest && e.target.closest("#rail button,header button");
      if (b && !b.classList.contains("pageBtn") && (b.closest("#rail") || /^\s*Messages/.test(b.textContent)))
        away();
    },
    true
  );
  const act = action;
  action = function (a) {
    if (!STAY.includes(a)) away();
    return act.apply(this, arguments);
  };
  const lib = library;
  library = function () {
    away();
    return lib.apply(this, arguments);
  };
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    pages.forEach(p => {
      if (!p.el.hidden) p.btn.classList.add("on");
    });
    return r;
  };
  document.addEventListener("keydown", e => {
    if (
      e.key !== "Escape" ||
      document.querySelector("dialog[open]") ||
      document.body.classList.contains("home-on")
    )
      return;
    const p = pages.find(p => !p.el.hidden);
    if (p && !e.defaultPrevented) {
      if (e.target.matches && e.target.matches("input")) e.target.blur();
      else p.hide();
    }
  });

  // ---- Money ----
  const page = StudioPage("money", "Finances", "M3 17l5-6 4 4 8-9 M15 6h5v5", open);
  const box = page.box;
  const DAY = 864e5;
  const RANGES = {
    day: ["Day", 1, "in the last day"],
    week: ["Week", 7, "in a week"],
    month: ["Month", 30, "in a month"],
    half: ["6 months", 182, "in six months"],
    year: ["Year", 365, "in a year"]
  };
  let data = null;
  let range = "half";
  let oops = "";
  let view = "";
  let form = null;
  let hits = [];
  let tick = 0;
  try {
    const r = localStorage.getItem("money:range");
    if (RANGES[r]) range = r;
  } catch {}
  const usd = (n, short) =>
    short && n >= 1e4
      ? "$" +
        (n / (n >= 1e6 ? 1e6 : 1e3)).toLocaleString("en-US", { maximumFractionDigits: 1 }) +
        (n >= 1e6 ? "M" : "k")
      : n.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: n >= 1000 ? 0 : n >= 1 || n === 0 ? 2 : 6
      });
  const move = v =>
    v == null || !Number.isFinite(v) ? "" : (v >= 0 ? "▲ " : "▼ ") + Math.abs(v).toFixed(1) + "%";
  const way = v => v >= 0 ? "up" : "down";
  // Stocks sit in their own list. The ones with shares count as held.
  const stocks = () => data.stocks ? data.stocks.list : [];
  const owned = () => data.holdings.filter(h => h.kind !== "coin" || h.amount > 0).concat(
    stocks().filter(s => s.shares > 0).map(s => ({
      id: "",
      kind: "stock",
      stock: s.symbol,
      name: s.name,
      amount: s.shares
    }))
  );
  const live = h => h.kind === "coin" || h.kind === "stock";
  const src = h =>
    h.kind === "coin" ? data.prices[h.coin] : h.kind === "stock" ? data.stocks.prices[h.stock] : null;
  const waiting = () => data.waiting + (data.stocks ? data.stocks.waiting : 0);
  const price = h => live(h) ? src(h)?.price : 1;
  const worth = h => price(h) == null ? null : h.amount * price(h);
  const usable = l => (l || []).length > 1 ? l : null;
  // What is held now, at past prices. Coins without a price are left out and named.
  function series() {
    const all = owned();
    const days = RANGES[range][1];
    const coins = all.filter(h => live(h) && worth(h) != null);
    const flat = all.filter(h => !live(h)).reduce((n, h) => n + h.amount, 0);
    const key = days <= 7 ? "week" : "year";
    if (!coins.length) return { points: [], lack: [] };
    // Coins trade around the clock. With stocks alone the line ends at their last close, and a day is their last session.
    const only = coins.every(h => h.kind === "stock");
    const now = only ? Math.max(...coins.map(h => src(h).seen)) : Date.now();
    const open =
      only && days === 1
        ? Math.min(...coins.map(h => src(h).prev ? src(h).prev[0] : now - DAY))
        : now - days * DAY;
    const has = coins.filter(h => usable(src(h)[key]));
    const lack = coins.filter(h => !has.includes(h));
    if (!has.length || lack.length && waiting())
      return { points: [], lack }; // never half a line
    let start = open;
    const born = Math.max(...has.map(h => src(h)[key][0][0]));
    const late = born > start + 2 * DAY;
    start = Math.max(start, born);
    const times = [
      ...new Set(
        has
          .flatMap(h => src(h)[key].map(p => p[0]))
          .filter(t => t >= start && t < now - (only ? 18e5 : 6e4))
          .map(t => days <= 7 ? Math.round(t / 36e5) * 36e5 : Math.round(t / DAY) * DAY)
      )
    ].filter(t => t >= start - DAY / 24 && t < now).sort((a, b) => a - b);
    const at = (l, t) => {
      let lo = 0;
      let hi = l.length - 1;
      while (lo < hi) {
        const m = lo + hi + 1 >> 1;
        if (l[m][0] <= t + 18e5) lo = m;
        else hi = m - 1;
      }
      return l[lo][1];
    };
    const points = times.map(t => [t, flat + has.reduce((n, h) => n + h.amount * at(src(h)[key], t), 0)]);
    points.push([now, flat + has.reduce((n, h) => n + worth(h), 0)]);
    return { points: points.length > 1 ? points : [], lack, late: late ? born : 0 };
  }
  // One stock's own price line, from the close before to the last close.
  const coinOf = v => v.startsWith("coin:") ? data.holdings.find(h => h.coin === v.slice(5)) : null;
  const stockOf = v => stocks().find(x => x.symbol === v);
  function solo(sym) {
    const coin = coinOf(sym);
    const p = coin ? data.prices[coin.coin] : data.stocks.prices[sym];
    const days = RANGES[range][1];
    if (!p || p.price == null) return { points: [], diff: null };
    const from = days === 1 ? p.prev ? p.prev[0] : p.seen - DAY : p.seen - days * DAY;
    const l = (days <= 7 ? p.week : p.year) || [];
    const points = l.filter(x => x[0] >= from - 6e4 && x[0] < p.seen - (p.live && !coin ? 1 : 6e4));
    if (days === 1 && p.prev && points.length) {
      if (points[0][0] <= p.prev[0] + 6e4) points.shift();
      points.unshift(p.prev);
    }
    if (points.length) points.push([p.seen, p.price]);
    return {
      points: points.length > 1 ? points : [],
      diff: days === 1 ? p.day : points.length > 1 ? (p.price / points[0][1] - 1) * 100 : null
    };
  }
  function spark(l, from) {
    l = (l || []).filter(p => p[0] > (from || Date.now() - DAY * 1.05));
    if (l.length < 2) return "<span></span>";
    const v = l.map(p => p[1]);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const p = v.map((x, i) =>
      (i / (v.length - 1) * 100 + 2).toFixed(1) + "," + (38 - (x - lo) / (hi - lo || 1) * 32).toFixed(1));
    const e = p[p.length - 1].split(",");
    return '<svg width=104 height=44 viewBox="0 0 104 44" aria-hidden=true style="overflow:visible;max-width:100%"><polyline points="' +
        p.join(" ") +
        '" fill=none stroke=#43e8ff stroke-width=1.8 stroke-linejoin=round style="filter:drop-shadow(0 0 6px #43e8ffaa)"/><circle cx=' +
        e[0] +
        " cy=" +
        e[1] +
        ' r=3 fill=#eafdff /></svg>';
  }
  function plot(host, pts) {
    const W = host.clientWidth;
    const H = host.clientHeight;
    if (W < 80 || H < 80 || pts.length < 2) return;
    const right = 64;
    const foot = 26;
    const w = W - right;
    const h = H - foot;
    const v = pts.map(p => p[1]);
    let lo = Math.min(...v);
    let hi = Math.max(...v);
    const pad = (hi - lo || hi * .02 || 1) * .12;
    lo = Math.max(0, lo - pad);
    hi += pad;
    const raw = (hi - lo) / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw);
    const t0 = pts[0][0];
    const t1 = pts[pts.length - 1][0];
    const X = t => (t - t0) / (t1 - t0) * w;
    const Y = n => h - (n - lo) / (hi - lo) * h;
    let grid = "";
    const digits = Math.max(0, -Math.floor(Math.log10(step)) + (step / mag === 2.5 ? 1 : 0));
    const label = n =>
      n >= 1e4
        ? "$" +
          (n / (n >= 1e6 ? 1e6 : 1e3)).toLocaleString("en-US", { maximumFractionDigits: 2 }) +
          (n >= 1e6 ? "M" : "k")
        : "$" +
          n.toLocaleString("en-US", {
            minimumFractionDigits: Math.min(6, digits),
            maximumFractionDigits: Math.min(6, digits)
          });
    for (let n = Math.ceil(lo / step) * step; n <= hi; n += step)
      grid +=
        '<line x1=0 x2=' +
          W +
          ' y1=' +
          Y(n).toFixed(1) +
          ' y2=' +
          Y(n).toFixed(1) +
          ' stroke="#ffffff12"/><text x=' +
          W +
          ' y=' +
          (Y(n) + 17).toFixed(1) +
          ' text-anchor=end>' +
          label(n) +
          "</text>";
    const count = Math.max(2, Math.min(6, Math.floor(w / 130)));
    const days = (t1 - t0) / DAY;
    for (let i = 0; i < count; i++) {
      const t = t0 + (t1 - t0) * i / count;
      grid +=
        '<text x=' +
          X(t).toFixed(1) +
          ' y=' +
          (H - 4) +
          '>' +
          new Date(t).toLocaleString(
            [],
            days <= 1.2
              ? { hour: "numeric" }
              : days <= 8
              ? { weekday: "short" }
              : { month: "short", day: "numeric" }
          ) +
          "</text>";
    }
    const line = pts.map(p => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("L");
    const end = pts[pts.length - 1];
    host.innerHTML =
      '<svg role=img aria-label="Value over time"><defs><linearGradient id=moneyFill x1=0 x2=0 y1=0 y2=1><stop offset=0 stop-color=#43e8ff stop-opacity=.26 /><stop offset=1 stop-color=#43e8ff stop-opacity=0 /></linearGradient></defs>' +
        grid +
        '<path d="M' +
        line +
        "L" +
        w +
        "," +
        h +
        "L0," +
        h +
        'Z" fill="url(#moneyFill)"/><path d="M' +
        line +
        '" fill=none stroke=#43e8ff stroke-width=2.5 stroke-linejoin=round style="filter:drop-shadow(0 0 7px #43e8ffaa)"/><line class=at y1=0 y2=' +
        h +
        ' stroke=#8ff5ff66 hidden /><circle class=dot cx=' +
        X(end[0]) +
        " cy=" +
        Y(end[1]) +
        ' r=6 fill=#eafdff style="filter:drop-shadow(0 0 8px #43e8ff)"/></svg><div class=tip hidden></div>';
    const tip = host.querySelector(".tip");
    const at = host.querySelector(".at");
    const dot = host.querySelector(".dot");
    const rest = () => {
      tip.hidden = true;
      at.style.display = "none";
      dot.setAttribute("cx", X(end[0]));
      dot.setAttribute("cy", Y(end[1]));
    };
    rest();
    host.onpointermove = e => {
      const x = e.clientX - host.getBoundingClientRect().left;
      const t = t0 + Math.min(1, Math.max(0, x / w)) * (t1 - t0);
      const p = pts.reduce((a, b) => Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a);
      const px = X(p[0]);
      const py = Y(p[1]);
      tip.hidden = false;
      tip.innerHTML =
        "<b>" +
          usd(p[1]) +
          "</b>" +
          new Date(p[0]).toLocaleString(
            [],
            days <= 8
              ? { weekday: "short", hour: "numeric", minute: "2-digit" }
              : { month: "short", day: "numeric", year: "numeric" }
          );
      tip.style.left = Math.min(W - 80, Math.max(80, px)) + "px";
      tip.style.top = Math.max(60, py) + "px";
      at.style.display = "";
      at.setAttribute("x1", px);
      at.setAttribute("x2", px);
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", py);
    };
    host.onpointerleave = rest;
  }
  const cents = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const closeDay = t => new Date(t).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "America/New_York"
  });
  const many = n =>
    n.toLocaleString("en-US", { maximumFractionDigits: 6 }) + (n === 1 ? " share" : " shares");
  function stockForm() {
    const acts = (main, more) =>
      '<p class=oops role=alert></p><div class=acts>' +
        (main ? "<button class=fill>" + main + "</button>" : "") +
        "<button type=button class=cap data-m=cancel>" +
        (main ? "Cancel" : "Close") +
        "</button>" +
        (more || "") +
        "</div></form>";
    const share = v =>
      '<label class=dim>Shares you own. Leave it empty to only watch.<input name=shares inputmode=decimal autocomplete=off placeholder="0" value="' +
        (v || "") +
        '"></label>';
    if (form.key) {
      const past = form.key === "past";
      const has = past ? data.stocks.past : data.live?.ready;
      const link = (u, n) => '<a href="' + u + '" target=_blank rel="noopener noreferrer">' + n + "</a>";
      return '<form><div class=tabs><button type=button class="cap' +
          (past ? "" : " on") +
          '" data-m=key>Live prices</button><button type=button class="cap' +
          (past ? " on" : "") +
          '" data-m=pastkey>Past year</button></div><p class=dim>' +
          (past
            ? "For the lines on the chart."
            : "For stock prices that move while you watch. Coins need no key.") +
          "</p><ol class=steps><li>Sign up at " +
          (past
            ? link("https://massive.com/dashboard/signup", "massive.com") +
              " and stay on the free plan, Stocks Basic."
            : link("https://finnhub.io/register", "finnhub.io") + ". The free plan is enough.") +
          "</li><li>Copy the API key from your dashboard there.</li><li>Paste it here. Never post it in a room.</li></ol><label class=dim>Your key<input name=key type=password autocomplete=off spellcheck=false maxlength=100></label>" +
          acts(
            "Save key",
            has
              ? '<button type=button class=cap data-m=forget style="margin-left:auto">' +
                (form.sure ? "Press again to forget it" : "Forget key") +
                "</button>"
              : ""
          );
    }
    if (form.stock) {
      const h = stocks().find(s => s.symbol === form.stock);
      return h
          ? "<form><b>" +
            esc(h.name) +
            ' <span class=dim>' +
            esc(h.symbol) +
            "</span></b>" +
            share(h.shares) +
            acts(
              "Save",
              '<button type=button class=cap data-m=drop style="margin-left:auto">' +
                (form.sure ? "Press again to remove" : "Remove") +
                "</button>"
            )
          : "";
    }
    if (form.pick)
      return "<form><p>" +
          esc(form.pick.name) +
          ' <span class=dim>' +
          esc(form.pick.symbol) +
          '</span> &nbsp;<button type=button class=cap data-m=addstock>Change</button></p>' +
          share() +
          acts("Add");
    return '<form><label class=dim>Company or ticker<input name=find autocomplete=off maxlength=60 placeholder="Type a name, then press Enter"></label><div class=hits>' +
        hits.map((c, i) =>
          "<button type=button data-hit=" +
            i +
            "><span>" +
            esc(c.name) +
            "</span><span class=dim>" +
            esc(c.symbol) +
            "</span></button>").join("") +
        "</div>" +
        acts("Find");
  }
  function stockSide() {
    const S = data.stocks;
    if (!S)
      return '<div class="top two"><h3>Stocks</h3></div><p class=dim>Stocks appear after the Studio is closed for four minutes and reopened.</p>';
    if (S.broken) return '<div class="top two"><h3>Stocks</h3></div><p class=oops>' + esc(S.problem) + "</p>";
    const adding = form && form.side === "stock" && !form.stock;
    const seen = S.list.map(h => S.prices[h.symbol]?.seen).filter(Boolean);
    return '<div class="top two"><h3>Stocks' +
        (seen.length && !S.list.some(h => S.prices[h.symbol]?.live) ? " · last close" : "") +
        "</h3>" +
        (form
          ? ""
          : S.ready
          ? "<button type=button class=cap data-m=addstock>+ Add</button>"
          : "<button type=button class=cap data-m=key>Turn on live prices</button>") +
        "</div>" +
        (adding ? "<div class=slot></div>" : "") +
        S.list.map(h => {
          const p = S.prices[h.symbol] || {};
          const on = view === h.symbol;
          return '<button type=button class="row' +
              (on ? " on" : "") +
              '" data-stock="' +
              esc(h.symbol) +
              '" aria-pressed=' +
              on +
              ' title="Show its chart, or change your shares"><span><b>' +
              esc(h.name) +
              "</b><small>" +
              esc(h.symbol) +
              (h.fund ? " fund" : "") +
              (h.shares > 0
                ? " · " + many(h.shares) + (p.price != null ? ", " + usd(h.shares * p.price) : "")
                : "") +
              "</small></span>" +
              (p.week && p.prev ? spark(p.week, p.prev[0] - 6e4) : "<span></span>") +
              '<span class="r num" data-live="s:' +
              esc(h.symbol) +
              '"><b>' +
              (p.price == null ? S.ready && !p.year ? "…" : "–" : cents(p.price)) +
              "</b>" +
              (p.day != null ? '<small class="' + way(p.day) + '">' + move(p.day) + "</small>" : "") +
              "</span></button>" +
              (form && form.stock === h.symbol ? "<div class=slot></div>" : "");
        }).join("") +
        (S.list.length ? "" : '<p class=dim>The list is empty. Add a stock to watch it.</p>') +
        '<p class=src>' +
        (data.live?.ready
          ? 'Live prices by <a href="https://finnhub.io" target=_blank rel="noopener noreferrer">Finnhub</a>. When the market is closed they stand still.'
          : S.past || seen.length
          ? "These are closing prices. A free Finnhub key makes them live."
          : "Live prices need a free key.") +
        (S.past
          ? ' Past prices by <a href="https://massive.com" target=_blank rel="noopener noreferrer">Massive</a>.' +
            (S.waiting ? " Still loading, four requests a minute." : "")
          : data.live?.ready
          ? " The charts start now. A free Massive key adds the past year."
          : "") +
        (form ? "" : " <button type=button class=cap data-m=key>Keys</button>") +
        (data.live?.problem ? " " + esc(data.live.problem) : "") +
        (S.problem ? " " + esc(S.problem) : "") +
        "</p>";
  }
  function formHtml() {
    if (!form) return "";
    if (form.side === "stock") return stockForm();
    const edit = form.edit && data.holdings.find(h => h.id === form.edit);
    const k = form.kind;
    if (edit)
      return '<form><b>' +
          esc(edit.name) +
          '</b><label class=dim>' +
          (edit.kind === "coin" ? "How many " + esc(edit.symbol) + " you hold" : "Value in dollars") +
          '<input name=amount inputmode=decimal autocomplete=off value="' +
          (edit.amount || "") +
          '"></label><p class=oops role=alert></p><div class=acts><button class=fill>Save</button><button type=button class=cap data-m=cancel>Cancel</button><button type=button class=cap data-m=remove style="margin-left:auto">' +
          (form.sure ? "Press again to remove" : "Remove") +
          "</button></div></form>";
    return '<form><div class=tabs>' +
        [["coin", "Coin"], ["cash", "Cash"], ["other", "Something else"]].map(([v, n]) =>
          '<button type=button class="cap' +
            (v === k ? " on" : "") +
            '" data-kind=' +
            v +
            ">" +
            n +
            "</button>").join("") +
        "</div>" +
        (k === "coin"
          ? form.coin
            ? "<p>" +
              esc(form.coin.name) +
              " <span class=dim>" +
              esc(form.coin.symbol) +
              '</span> &nbsp;<button type=button class=cap data-m=again>Change</button></p><label class=dim>How many you hold. Leave it empty to only watch.<input name=amount inputmode=decimal autocomplete=off placeholder="0.00"></label>'
            : '<label class=dim>Coin name<input name=find autocomplete=off maxlength=60 placeholder="Type a name, then press Enter"></label><div class=hits>' +
              hits.map((c, i) =>
                '<button type=button data-hit=' +
                  i +
                  "><span>" +
                  esc(c.name) +
                  "</span><span class=dim>" +
                  esc(c.symbol) +
                  (c.rank ? " · #" + c.rank : "") +
                  "</span></button>").join("") +
              "</div>"
          : '<label class=dim>Name<input name=name autocomplete=off maxlength=80 value="' +
            (k === "cash" ? "Cash" : "") +
            '" placeholder="For example: Index fund"></label><label class=dim>Value in dollars' +
            (k === "other" ? ". You update this one by hand." : "") +
            '<input name=amount inputmode=decimal autocomplete=off placeholder="0.00"></label>') +
        '<p class=oops role=alert></p><div class=acts>' +
        (k === "coin" && !form.coin
          ? "<button class=fill>Find</button>"
          : "<button class=fill>Add</button>") +
        "<button type=button class=cap data-m=cancel>Cancel</button></div></form>";
  }
  function draw() {
    if (page.el.hidden) return;
    const typing = box.querySelector("form");
    const held = typing && form && typing.dataset.key === JSON.stringify(form) + hits.length ? typing : null;
    const focus = held && held.contains(document.activeElement) ? document.activeElement : null;
    const scroll = box.querySelector(".side")?.scrollTop || 0;
    const head = '<div class=hd><h2>Finances</h2><p class=dim>Tracking only. Nothing here can buy, sell or move money.</p><span class=pulse hidden>Live</span></div>';
    if (!data) {
      box.innerHTML = head + '<p class=dim>' + esc(oops || "Opening your holdings…") + "</p>";
      return;
    }
    const list = data.holdings;
    const all = owned();
    const known = all.filter(h => worth(h) != null);
    const total = known.reduce((n, h) => n + worth(h), 0);
    if (view && !stockOf(view) && !coinOf(view)) view = "";
    const shown =
      view ||
        (!all.length &&
          !data.stocks?.past &&
          list.some(h => h.kind === "coin") &&
          "coin:" + list.find(h => h.kind === "coin").coin) ||
        (!all.length &&
          data.stocks &&
          (stocks().find(x => x.symbol === "SPY" && data.stocks.prices.SPY?.price != null) ||
            stocks().find(x => data.stocks.prices[x.symbol]?.price != null))?.symbol) ||
        !all.length &&
          list.some(h => h.kind === "coin") &&
          "coin:" + list.find(h => h.kind === "coin").coin ||
        "";
    const coin1 = shown && coinOf(shown);
    const one = coin1 || shown && stockOf(shown);
    const op = one && (coin1 ? data.prices[coin1.coin] : data.stocks.prices[shown]);
    const s = one ? { ...solo(shown), lack: [] } : series();
    const a = s.points[0];
    const b = s.points[s.points.length - 1];
    const diff = one ? s.diff : a && a[1] && !s.lack.length ? (b[1] / a[1] - 1) * 100 : null;
    const out = all.filter(h => worth(h) == null);
    const coins = list.some(h => h.kind === "coin");
    const lines = one || all.some(live);
    const seen = list.map(h => data.prices[h.coin]?.seen).filter(Boolean);
    const busy = waiting() && (!out.some(h => h.kind === "stock") || data.stocks.ready);
    const notes = [
      out.length
        ? (busy ? "Still getting prices for " : "No price for ") +
          out.map(h => h.name).join(", ") +
          (busy ? "." : ", so the total leaves it out.")
        : "",
      s.lack.length && s.points.length
        ? (waiting() ? "Still loading the history of " : "The line leaves out ") +
          s.lack.map(h => h.name).join(", ") +
          "."
        : "",
      s.late
        ? "The line starts " +
          new Date(s.late).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) +
          ", when prices for all of these begin."
        : "",
      data.problem
    ].filter(Boolean).join(" ");
    const change =
      diff == null
        ? ""
        : '<p><span class="num ' +
          way(diff) +
          '">' +
          move(diff) +
          "</span> <span class=dim>" +
          (s.late
            ? "since the line starts"
            : one && range === "day" && !coin1
            ? op.live ? "since the last close" : "on the last trading day"
            : RANGES[range][2]) +
          "</span></p>";
    const lead =
      one
        ? "<h3>" +
          esc(one.name) +
          " · " +
          esc(one.symbol) +
          (one.fund ? " fund" : "") +
          "</h3><div class='big num' data-one>" +
          (op.price == null ? "…" : coin1 ? usd(op.price) : cents(op.price)) +
          "</div>" +
          change
        : "<h3>Everything together</h3>" +
          (all.length
            ? known.length
              ? "<div class='big num' data-total>" + usd(total) + "</div>" + change
              : "<div class=big>…</div>"
            : "<div class=big>Nothing yet</div>");
    const none =
      one
        ? coin1
          ? data.waiting ? "Getting past prices from CoinGecko…" : "No past prices to draw yet."
          : data.stocks.waiting
          ? "Getting past prices from Massive…"
          : data.stocks.past
          ? "No past prices to draw yet."
          : data.live?.ready
          ? "The line starts now and grows while you watch."
          : "Turn on live prices to see a line here."
        : !all.length
        ? "Add what you hold and it shows up here."
        : !lines
        ? "Add a coin or a stock to see a line here."
        : waiting()
        ? "Getting past prices…"
        : "No past prices to draw yet.";
    box.innerHTML =
      head +
        '<div class=left><div class=sum><div>' +
        lead +
        '</div><div class=when role=group aria-label="How far back">' +
        (view && all.length ? "<button type=button class=cap data-m=total>← Everything</button>" : "") +
        (lines
          ? Object
            .entries(RANGES)
            .map(([k, r]) =>
              '<button type=button class="cap' +
                (k === range ? " on" : "") +
                '" aria-pressed=' +
                (k === range) +
                " data-range=" +
                k +
                ">" +
                r[0] +
                "</button>")
            .join("")
          : "") +
        "</div></div>" +
        "<div class=plot><div class=none><p>" +
        none +
        "</p></div></div>" +
        (one
          ? '<p class=dim style="font-size:13px;margin-top:12px">' +
            (coin1 ? "The price of one coin" : "The price of one share") +
            (op.seen && !op.live && !coin1 ? ", up to the close on " + closeDay(op.seen) : "") +
            "." +
            (one.fund && shown === "SPY"
              ? " SPY is a fund that follows the S&amp;P 500, so its price is not the index number."
              : "") +
            "</p>"
          : lines
          ? '<p class=dim style="font-size:13px;margin-top:12px">The line is what you hold now, at past prices. It does not know when you bought.' +
            (notes ? " " + esc(notes) : "") +
            "</p>"
          : "") +
        "</div>" +
        '<div class=side><div class=top><h3>Coins and cash' +
        "</h3>" +
        (form ? "" : '<button type=button class=cap data-m=add>+ Add</button>') +
        "</div>" +
        (form && !form.edit && form.side !== "stock" ? "<div class=slot></div>" : "") +
        (list.length || form ? "" : '<p class=dim>Add coins, cash or anything else here.</p>') +
        list.map(h => {
          const p = data.prices[h.coin];
          const v = h.kind === "coin" ? p?.price : worth(h);
          return '<button type=button class="row' +
              (h.kind === "coin" && view === "coin:" + h.coin ? " on" : "") +
              '" data-id="' +
              h.id +
              '" title="' +
              (h.kind === "coin" ? "Show its chart, or change it" : "Change or remove") +
              '"><span><b>' +
              esc(h.name) +
              "</b><small>" +
              (h.kind === "coin"
                ? (h.amount > 0
                  ? h.amount.toLocaleString("en-US", { maximumFractionDigits: 8 }) +
                    " " +
                    esc(h.symbol) +
                    (v != null ? ", " + usd(h.amount * v) : "")
                  : esc(h.symbol))
                : h.kind === "cash"
                ? "USD"
                : "Typed in " + new Date(h.at).toLocaleDateString([], { month: "short", day: "numeric" })) +
              "</small></span>" +
              (p ? spark(p.week) : "<span></span>") +
              '<span class="r num"' +
              (h.kind === "coin" ? ' data-live="c:' + esc(h.coin) + '"' : "") +
              "><b>" +
              (v == null ? "…" : usd(v)) +
              "</b>" +
              (p && p.day != null ? '<small class="' + way(p.day) + '">' + move(p.day) + "</small>" : "") +
              "</span></button>" +
              (form && form.edit === h.id ? "<div class=slot></div>" : "");
        }).join("") +
        (coins
          ? '<p class=src>Live by <a href="https://www.coinbase.com" target=_blank rel="noopener noreferrer">Coinbase</a> where it trades the coin. The rest by <a href="https://www.coingecko.com" target=_blank rel="noopener noreferrer">CoinGecko</a>' +
            (seen.length
              ? ", " +
                new Date(Math.min(...seen)).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit"
                })
              : "") +
            "</p>"
          : "") +
        stockSide() +
        '<p class=src>Saved on this PC only. Amounts are never sent anywhere.</p></div>';
    const slot = box.querySelector(".slot");
    if (slot) {
      if (held) slot.append(held);
      else {
        slot.innerHTML = formHtml();
        slot.firstChild.dataset.key = JSON.stringify(form) + hits.length;
        const i = slot.querySelector("input");
        if (i) {
          i.focus({ preventScroll: true });
        }
      }
    }
    if (focus) focus.focus({ preventScroll: true });
    box.querySelector(".side").scrollTop = scroll;
    plot(box.querySelector(".plot"), s.points);
    pulse();
  }
  // ---- Live: new prices change the numbers in place, so nothing you are reading or typing jumps ----
  let heard = 0;
  function pulse() {
    const p = box.querySelector(".pulse");
    if (p) p.hidden = !(performance.now() - heard < 45000 && heard);
  }
  function set(el, text, up) {
    if (!el || el.textContent === text) return;
    el.textContent = text;
    if (up == null) return;
    const host = el.closest(".r") || el;
    host.classList.remove("rise", "fall");
    host.classList.add(up ? "rise" : "fall");
    setTimeout(() => host.classList.remove("rise", "fall"), 350);
  }
  function ticked(d) {
    if (!data || page.el.hidden) return;
    heard = performance.now();
    const one = {};
    for (const [kind, l, all] of [["c:", d.coins, data.prices], ["s:", d.stocks, data.stocks?.prices || {}]])
      for (const id in l || {}) {
        const p = all[id];
        if (!p) continue;
        const was = p.price;
        Object.assign(
          p,
          { price: l[id].price, seen: l[id].at, live: true },
          l[id].day == null ? {} : { day: l[id].day }
        );
        one[(kind === "c:" ? "coin:" : "") + id] = was;
        const el = [...box.querySelectorAll("[data-live]")].find(e => e.dataset.live === kind + id);
        if (!el) continue;
        set(
          el.querySelector("b"),
          kind === "c:" ? usd(p.price) : cents(p.price),
          was == null ? null : p.price > was
        );
        let s = el.querySelector("small");
        if (!s && p.day != null) el.append(s = document.createElement("small"));
        if (s) {
          s.className = way(p.day);
          s.textContent = move(p.day);
        }
      }
    const total = owned().reduce((n, h) => n + (worth(h) || 0), 0);
    set(box.querySelector("[data-total]"), usd(total));
    const big = box.querySelector("[data-one]");
    if (big && view in one) {
      const p = coinOf(view) ? data.prices[view.slice(5)] : data.stocks.prices[view];
      set(big, coinOf(view) ? usd(p.price) : cents(p.price), one[view] == null ? null : p.price > one[view]);
    }
    pulse();
  }
  io.addEventListener("price", e => {
    try {
      ticked(JSON.parse(e.data));
    } catch {}
  });
  setInterval(pulse, 5000);
  const ask = async d => (await api("money", d)).result;
  async function load() {
    try {
      data = await ask({ op: "state" });
      oops = "";
    } catch (e) {
      oops = e.message;
      if (data) data.problem = e.message;
    }
    draw();
  }
  function open() {
    draw();
    load();
    clearInterval(tick);
    tick = setInterval(() => {
      if (page.el.hidden) return clearInterval(tick);
      if (!document.hidden) load();
    }, 125000);
  }
  const wrong = m => {
    const p = box.querySelector("form .oops");
    if (p) p.textContent = m;
  };
  box.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b || b.classList.contains("fill")) return;
    const m = b.dataset.m;
    if (b.dataset.range) {
      range = b.dataset.range;
      try {
        localStorage.setItem("money:range", range);
      } catch {}
    } else if (m === "total") {
      view = "";
      form = null;
    } else if (m === "key") form = { side: "stock", key: "live" };
    else if (m === "pastkey") form = { side: "stock", key: "past" };
    else if (m === "addstock") {
      form = { side: "stock" };
      hits = [];
    } else if (b.dataset.stock) {
      const again = view === b.dataset.stock && form && form.stock === view;
      view = b.dataset.stock;
      form = again ? null : { side: "stock", stock: view };
      hits = [];
    } else if (m === "drop" || m === "forget") {
      if (!form.sure) form = { ...form, sure: true };
      else
        try {
          data = await ask(
            m === "drop"
              ? { op: "stock-remove", symbol: form.stock }
              : { op: form.key === "past" ? "stock-forget" : "live-forget" }
          );
          form = null;
        } catch (x) {
          return wrong(x.message);
        }
    } else if (m === "add") {
      form = { kind: "coin" };
      hits = [];
    } else if (m === "cancel") {
      form = null;
      hits = [];
    } else if (m === "again") form = { kind: "coin" };
    else if (b.dataset.kind) {
      form = { kind: b.dataset.kind };
      hits = [];
    } else if (b.dataset.hit && form.side === "stock") form = { side: "stock", pick: hits[+b.dataset.hit] };
    else if (b.dataset.hit) form = { kind: "coin", coin: hits[+b.dataset.hit] };
    else if (b.dataset.id) {
      const h = data.holdings.find(h => h.id === b.dataset.id);
      const again = form && form.edit === b.dataset.id;
      if (h && h.kind === "coin") view = "coin:" + h.coin;
      form = again ? null : { edit: b.dataset.id };
    } else if (m === "remove") {
      if (!form.sure) form = { ...form, sure: true };
      else
        try {
          data = await ask({ op: "remove", id: form.edit });
          form = null;
        } catch (x) {
          return wrong(x.message);
        }
    }
    draw();
  });
  box.addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const v = n => f.elements[n] ? f.elements[n].value.trim() : "";
    if (f.dataset.busy) return;
    f.dataset.busy = "1";
    wrong("");
    try {
      if (form.side === "stock") {
        if (form.key) {
          if (!v("key")) throw Error("Paste your key first.");
          data = await ask({ op: form.key === "past" ? "stock-key" : "live-key", key: v("key") });
          form = null;
        } else if (form.stock) {
          data = await ask({ op: "stock-change", symbol: form.stock, shares: v("shares") });
          form = null;
        } else if (form.pick) {
          data = await ask({ op: "stock-add", ...form.pick, shares: v("shares") });
          view = form.pick.symbol;
          form = null;
          hits = [];
        } else {
          if (!v("find")) throw Error("Type a company name or ticker.");
          const q = v("find");
          hits = await ask({ op: "stock-find", q });
          if (!hits.length) throw Error("Nothing by that name.");
          form = { side: "stock", q };
        }
      } else if (form.edit) {
        data = await ask({ op: "change", id: form.edit, amount: v("amount") });
        form = null;
      } else if (form.kind === "coin" && !form.coin) {
        if (!v("find")) throw Error("Type a coin's name.");
        const q = v("find");
        hits = await ask({ op: "find", q });
        if (!hits.length) throw Error("No coin by that name.");
        form = { kind: "coin", q };
      } else {
        data = await ask({
          op: "add",
          kind: form.kind,
          name: form.coin ? form.coin.name : v("name"),
          coin: form.coin?.coin,
          symbol: form.coin?.symbol,
          amount: v("amount")
        });
        form = null;
        hits = [];
      }
      draw();
    } catch (x) {
      wrong(x.message);
    } finally {
      delete f.dataset.busy;
    }
  });
  addEventListener("resize", () => {
    if (!page.el.hidden) draw();
  });
  io.addEventListener("money", () => {
    if (!page.el.hidden) load();
  });
  window.StudioMoney = {
    show: page.show,
    hide: page.hide,
    // For the morning brief on Home: how far everything you hold moved in its last day. No totals, so a glance gives nothing away.
    async today() {
      const d = await ask({ op: "state" });
      if (page.el.hidden) data = d;
      const l = owned().filter(h => live(h) && worth(h) && Number.isFinite(src(h).day));
      const now = l.reduce((n, h) => n + worth(h), 0);
      const was = l.reduce((n, h) => n + worth(h) / (1 + src(h).day / 100), 0);
      const name = h => h.stock || h.symbol || h.name;
      const top = [...l].sort((a, b) => Math.abs(src(b).day) - Math.abs(src(a).day)).slice(0, 3);
      return {
        any: owned().some(live),
        pct: was ? (now / was - 1) * 100 : null,
        top: top.map(h => ({ name: name(h), pct: src(h).day })),
        stocks: l.some(h => h.kind === "stock")
      };
    }
  };
})();
