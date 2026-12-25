// The Music page for the owner's own Spotify account. The sound comes from player.js in a separate frame.
(function () {
  "use strict";
  if (typeof StudioPage !== "function") return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#music .in {
  display:grid;
  grid-template-columns:minmax(210px,330px) minmax(380px,1fr) minmax(210px,330px);
  grid-template-rows:auto minmax(0,1fr);
  gap:26px 40px
}
#music .hd { grid-column:1/-1; display:flex; align-items:flex-start }
#music .hd .r { margin-left:auto; display:flex; align-items:center; gap:26px }
#music .logo {
  display:flex;
  align-items:center;
  gap:9px;
  font-weight:600;
  font-size:17px;
  color:#fff;
  text-decoration:none
}
#music .logo svg { width:26px; height:26px; fill:#1ed760 }
#music .col {
  min-width:0;
  overflow:auto;
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent;
  padding:44px 6px 0 0
}
#music .col h3 { margin-bottom:22px }
#music .it {
  display:flex;
  align-items:center;
  gap:18px;
  width:100%;
  text-align:left;
  margin-bottom:22px;
  color:#d5e6f5
}
#music .it:not(div):hover { color:#fff; text-shadow:0 0 16px #43e8ff88 }
#music .it img,#music .it i {
  flex:none;
  width:62px;
  height:62px;
  border-radius:4px;
  background:#0d2036;
  object-fit:contain
}
#music .nx .it img,#music .nx .it i { width:52px; height:52px }
#music .it span { min-width:0; flex:1 }
#music .it b {
  display:block;
  font-weight:400;
  font-size:17.5px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
#music .it small {
  display:block;
  font-size:14px;
  color:#8fabc8;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
#music .it.on small { color:#6be9ff }
#music .it em { font-style:normal; font-size:14px; color:#8fabc8 }
#music .mid {
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  text-align:center;
  min-width:0
}
#music .ring { position:relative; width:min(540px,100%,54vh); aspect-ratio:1; flex:none }
#music .ring canvas { position:absolute; inset:0; width:100%; height:100%; cursor:default }
#music .ring .art { position:absolute; inset:25%; display:grid; place-items:center }
#music .ring .art img { max-width:100%; max-height:100%; border-radius:8px; display:block }
#music .ring .art svg {
  width:34%;
  fill:none;
  stroke:#43e8ff;
  stroke-width:1.2;
  opacity:.8;
  filter:drop-shadow(0 0 14px #43e8ff)
}
#music .ttl {
  ${wg}font-size:clamp(22px,2vw,34px);
  line-height:1.25;
  margin-top:6px;
  max-width:100%;
  overflow-wrap:anywhere
}
#music .ttl.wide { font-family:'Segoe UI Variable','Segoe UI',sans-serif!important }
#music .by { font-size:18px; color:#9fc3dc; margin:4px 0 20px }
#music .ctl { display:flex; align-items:center; justify-content:center; gap:32px; color:#bfe3f2 }
#music .ctl button { display:grid; place-items:center; border-radius:50% }
#music .ctl button:hover { color:#fff; filter:drop-shadow(0 0 8px #43e8ff) }
#music .ctl button.on { color:#43e8ff }
#music .ctl svg {
  width:25px;
  height:25px;
  fill:none;
  stroke:currentColor;
  stroke-width:1.7;
  stroke-linecap:round;
  stroke-linejoin:round
}
#music .ctl .pp {
  width:68px;
  height:68px;
  color:#04202b!important;
  background:radial-gradient(circle at 50% 35%,#d4fcff,#32bfd8);
  box-shadow:0 0 34px #43e8ff88
}
#music .ctl .pp:hover { background:radial-gradient(circle at 50% 35%,#fff,#5fe0f5) }
#music .ctl .pp svg { width:29px; height:29px; stroke-width:3 }
#music .ctl button:disabled { opacity:.35 }
#music .vol { display:flex; align-items:center; gap:10px }
#music .vol input {
  appearance:none;
  width:84px;
  height:3px;
  padding:0;
  border:0!important;
  border-radius:3px!important;
  background:#ffffff2b!important;
  cursor:pointer
}
#music .vol input::-webkit-slider-thumb {
  appearance:none;
  width:13px;
  height:13px;
  border-radius:50%;
  background:#dffcff;
  box-shadow:0 0 12px #43e8ff
}
#music .time {
  display:flex;
  align-items:center;
  gap:16px;
  width:min(640px,100%);
  margin-top:24px;
  font-size:14px
}
#music .time u {
  flex:1;
  height:3px;
  border-radius:3px;
  background:linear-gradient(90deg,#43e8ff var(--p,0%),#ffffff1f var(--p,0%));
  box-shadow:0 0 16px #43e8ff44
}
#music .oops { margin-top:12px }
#music .set {
  grid-column:1/-1;
  display:grid;
  grid-template-columns:minmax(260px,480px) minmax(300px,560px);
  gap:80px;
  align-items:center;
  justify-content:center
}
#music .set .ring { width:min(480px,100%) }
#music .steps { list-style:none; margin:26px 0; padding:0; display:grid; gap:24px }
#music .steps li { padding-left:42px; position:relative }
#music .steps li:before {
  content:attr(data-n);
  position:absolute;
  left:0;
  top:-1px;
  ${wg}font-size:17px;
  color:#43e8ff;
  text-shadow:0 0 14px #43e8ff
}
#music .steps b { display:block; font-weight:600; font-size:17px }
#music .steps span { color:#a9c0d8 }
#music .steps code {
  display:inline-block;
  font:14.5px Consolas,monospace;
  color:#dffbff;
  user-select:all;
  margin-right:14px;
  overflow-wrap:anywhere
}
#musicBtn .on-air {
  width:7px;
  height:7px;
  margin-left:auto;
  border-radius:50%;
  background:#43e8ff;
  box-shadow:0 0 10px #43e8ff
}
#musicBtn:not(.playing) .on-air { display:none }
@media(max-width:1350px) {
  #music .in { grid-template-columns:minmax(190px,250px) minmax(360px,1fr) }
  #music .col.nx { display:none }
}
@media(max-width:900px) {
  #music .in { grid-template-columns:minmax(0,1fr); grid-template-rows:auto }
  #music .mid { order:-1 }
  #music .hd { order:-2 }
  #music .col { padding-top:10px }
  #music .set { grid-template-columns:minmax(0,1fr); gap:20px }
  #music .set .ring { display:none }
}
`;
  document.head.append(css);
  const page = StudioPage(
    "music",
    "Music",
    "M9 18V6l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
    open
  );
  const box = page.box;
  const ask = async d => (await api("music", d)).result;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("moneyBtn")?.before(page.btn);
  page.btn.insertAdjacentHTML("beforeend", "<i class=on-air></i>");
  const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>Spotify';
  const I = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const NOTE = I("M9 18V6l11-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z");
  const G = {
    play: "M8 5l11 7-11 7z",
    pause: "M8 5v14 M16 5v14",
    prev: "M18 6l-9 6 9 6z M6 6v12",
    next: "M6 6l9 6-9 6z M18 6v12",
    shuf: "M3 7h4l10 10h4 M3 17h4L17 7h4 M18 4l3 3-3 3 M18 14l3 3-3 3",
    vol: "M4 10v4h4l5 4V6L8 10z M17 9a4 4 0 0 1 0 6"
  };
  let st = null;
  let lib = null;
  let now = null;
  let queue = [];
  let device = "";
  let frame = null;
  let oops = "";
  let wanted = "";
  let nowAt = 0;
  let busy = false;
  let loud = 50;
  let drawn = "";
  try {
    loud = +(localStorage.getItem("music:volume") ?? 50);
  } catch {}
  const clock = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  const at = () => now ? Math.min(now.ms, now.at + (now.paused ? 0 : performance.now() - nowAt)) : 0;
  const url = u => /^https:\/\//.test(u) ? esc(u) : "";
  const tell = (type, data) => frame && frame.contentWindow.postMessage({ type, data }, st.player);
  const PROBLEM = {
    initialization_error: "This browser cannot play Spotify.",
    authentication_error: "Spotify did not accept the sign-in. Disconnect, then connect again.",
    account_error: "Playing songs needs Spotify Premium, and not a mobile-only plan.",
    playback_error: "Spotify could not play that song.",
    script: "Spotify's player could not be loaded. Check the internet connection.",
    connect: "Spotify's player did not start."
  };
  function player() {
    if (frame || !st || !st.connected || !st.player) return;
    frame = document.createElement("iframe");
    frame.allow = "autoplay; encrypted-media";
    frame.title = "Spotify player";
    frame.style.cssText = "position:fixed;width:1px;height:1px;left:-9px;top:0;border:0;opacity:0;pointer-events:none";
    frame.src = st.player + "/";
    document.body.append(frame);
  }
  function silence() {
    if (frame) {
      tell("stop");
      frame.remove();
      frame = null;
    }
    device = "";
    now = null;
    queue = [];
    lib = null;
    wanted = "";
    page.btn.classList.remove("playing");
  }
  addEventListener("message", async e => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== st.player || !e.data) return;
    const { type, data } = e.data;
    if (type === "token") {
      try {
        tell("token", await ask({ op: "token" }));
      } catch (x) {
        fail(x.message);
      }
    } else if (type === "ready") {
      device = String(data);
      tell("volume", loud / 100);
      draw();
      if (wanted) {
        const u = wanted;
        wanted = "";
        play(u);
      }
    } else if (type === "gone") {
      device = "";
      draw();
    } else if (type === "state") {
      const was = now && now.song.uri;
      now = data && data.song ? data : null;
      nowAt = performance.now();
      page.btn.classList.toggle("playing", ! !now && !now.paused);
      page.btn.title = now ? now.song.name + " · " + now.song.by : "";
      if (now && was !== now.song.uri) {
        queue = now.next || [];
        oops = "";
        setTimeout(next, 900);
      }
      draw();
      spin();
    } else if (type === "blocked") fail("The browser held the sound back. Press play once more.");
    else if (type === "problem") fail(PROBLEM[data] || "Spotify had a problem.");
  });
  const fail = m => {
    oops = m;
    draw();
  };
  async function next() {
    if (page.el.hidden || !now) return;
    try {
      queue = await ask({ op: "queue" });
      draw();
    } catch {}
  }
  async function play(uri) {
    if (!device) {
      wanted = uri;
      oops = "Starting the player…";
      player();
      return draw();
    }
    if (busy) return;
    busy = true;
    oops = "";
    tell("wake");
    try {
      await ask({ op: "play", uri, device });
    } catch (x) {
      oops = x.message;
    }
    busy = false;
    draw();
  }
  const count = n => n == null ? "" : n.toLocaleString("en-US") + (n === 1 ? " song" : " songs");
  function item(x, small, extra, on, attr) {
    const s = "<img alt='' referrerpolicy=no-referrer src=\"" + url(x.art || "") + '">';
    return (attr ? "<button type=button " + attr : "<div") +
        ' class="it' +
        (on ? " on" : "") +
        '">' +
        (url(x.art || "") ? s : "<i></i>") +
        "<span><b>" +
        esc(x.name) +
        "</b><small>" +
        esc(small) +
        "</small></span>" +
        (extra ? "<em class=num>" + extra + "</em>" : "") +
        (attr ? "</button>" : "</div>");
  }
  function draw() {
    if (page.el.hidden || !st) return;
    const head =
      '<div class=hd><div><h2>Music</h2><p class=dim>' +
        (st.connected
          ? device
            ? "Playing on this PC"
            : !st.player
            ? "Songs play from the Studio on the PC. The phone cannot play them yet."
            : oops
            ? "Connected"
            : "Starting the player…"
          : "Not connected yet") +
        '</p></div><div class=r>' +
        (st.connected ? "<button type=button class=cap data-m=off>Disconnect</button>" : "") +
        '<a class=logo href="https://open.spotify.com" target=_blank rel="noopener noreferrer">' +
        LOGO +
        "</a></div></div>";
    const err = '<p class=oops role=status>' + esc(oops || st.note || "") + "</p>";
    let html;
    if (!st.connected)
      html =
        head +
          '<div class=set><div class=ring><canvas aria-hidden=true></canvas><div class=art>' +
          NOTE +
          '</div></div><div><h2>Connect Spotify</h2><ol class=steps><li data-n=1><b>Spotify Premium</b><span>Full songs need it. Mobile-only plans do not work.</span></li><li data-n=2><b>Make a free app at Spotify</b><span>Open the <a href="https://developer.spotify.com/dashboard" target=_blank rel="noopener noreferrer">Spotify dashboard</a>, choose Create app, and tick Web API and Web Playback SDK. Use this as the Redirect URI:</span><br><code>' +
          esc(st.redirect) +
          '</code><button type=button class=cap data-m=copy>Copy</button></li><li data-n=3><b>Paste its Client ID here</b><form><input name=client maxlength=60 autocomplete=off spellcheck=false aria-label="Client ID" placeholder="32 letters and numbers" value="' +
          esc(st.client) +
          '"><div style="margin-top:20px"><button class=fill>Connect</button></div></form></li></ol>' +
          err +
          '<p class=dim style="font-size:13.5px">You sign in on Spotify\'s own page. The Studio never sees your password.</p></div></div>';
    else {
      const s = now && now.song;
      const ctx = now && now.context;
      const off = now ? "" : " disabled";
      html =
        head +
          '<div class=col><h3>Your playlists</h3>' +
          (lib
            ? (lib.liked
              ? item(
                { name: "Liked songs" },
                liked() ? "Playing now" : lib.liked > 50 ? "Plays your latest 50" : count(lib.liked),
                "",
                liked(),
                'data-uri=liked'
              )
              : "") +
              lib.playlists.map(p => item(
                p,
                ctx === p.uri ? "Playing now" : count(p.total),
                "",
                ctx === p.uri,
                'data-uri="' + esc(p.uri) + '"'
              )).join("") ||
              "<p class=dim>No playlists yet.</p>"
            : "<p class=dim>Loading…</p>") +
          "</div>" +
          '<div class=mid><div class=ring><canvas aria-hidden=true></canvas><div class=art>' +
          (s && url(s.art)
            ? '<img alt="Album cover" referrerpolicy=no-referrer src="' + url(s.art) + '">'
            : NOTE) +
          '</div></div><div class="ttl' +
          (s && /[^\x20-\x7e]/.test(s.name) ? " wide" : "") +
          '">' +
          esc(s ? s.name : "Pick a playlist") +
          "</div><div class=by>" +
          esc(s ? s.by : "Nothing is playing") +
          '</div><div class=ctl><button type=button data-m=shuf aria-label=Shuffle aria-pressed=' +
          ! !(now && now.shuffle) +
          ' class="' +
          (now && now.shuffle ? "on" : "") +
          '"' +
          off +
          ">" +
          I(G.shuf) +
          "</button><button type=button data-m=prev aria-label=Previous" +
          off +
          ">" +
          I(G.prev) +
          '</button><button type=button class=pp data-m=toggle aria-label="' +
          (now && !now.paused ? "Pause" : "Play") +
          '"' +
          off +
          ">" +
          I(now && !now.paused ? G.pause : G.play) +
          "</button><button type=button data-m=next aria-label=Next" +
          off +
          ">" +
          I(G.next) +
          "</button><span class=vol>" +
          I(G.vol) +
          '<input type=range min=0 max=100 aria-label=Volume value=' +
          loud +
          "></span></div>" +
          (now
            ? '<div class="time num dim"><span class=t0></span><u></u><span>' +
              clock(now.ms) +
              "</span></div>"
            : "") +
          err +
          "</div>" +
          '<div class="col nx"><h3>Up next</h3>' +
          (now
            ? queue.length
              ? queue.map(x => item(x, x.by, clock(x.ms))).join("")
              : "<p class=dim>Nothing queued.</p>"
            : "<p class=dim>Shows the next songs once something plays.</p>") +
          "</div>";
    }
    if (html !== drawn || !box.firstChild) {
      const typed = box.querySelector("[name=client]")?.value;
      const tops = [...box.querySelectorAll(".col")].map(c => c.scrollTop);
      const had = document.activeElement?.dataset?.m;
      box.innerHTML = drawn = html;
      if (typed && box.querySelector("[name=client]")) box.querySelector("[name=client]").value = typed;
      box.querySelectorAll(".col").forEach((c, i) => {
        c.scrollTop = tops[i] || 0;
      });
      if (had) box.querySelector('[data-m="' + had + '"]')?.focus({ preventScroll: true });
    }
    ring(performance.now());
  }
  let wantedList = "";
  const liked = () => ! !now && wantedList === "liked" && !lib.playlists.some(p => p.uri === now.context);
  // The ring shows how far the song is. Its shape is decoration: Spotify does not share the sound itself.
  const shape = Array.from(
    { length: 180 },
    (_, i) => .35 + .4 * Math.abs(Math.sin(i * .164)) + .25 * Math.abs(Math.sin(i * 1.7 + 2))
  );
  function ring(t) {
    const c = box.querySelector(".ring canvas");
    if (!c || !c.clientWidth) return;
    const d = Math.min(2, devicePixelRatio || 1);
    const W = c.clientWidth;
    if (c.width !== Math.round(W * d)) c.width = c.height = Math.round(W * d);
    const g = c.getContext("2d");
    const inner = W * .375;
    const live = now && !now.paused && !calm;
    const done = now && now.ms ? at() / now.ms : 0;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, W);
    g.translate(W / 2, W / 2);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, W / 2);
    f.addColorStop(0, "#1f7f9f66");
    f.addColorStop(1, "transparent");
    g.fillStyle = f;
    g.fillRect(-W / 2, -W / 2, W, W);
    g.lineCap = "round";
    g.lineWidth = W / 185;
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * 6.2832 - 1.5708;
      const lit = i / 180 < done;
      const l =
        W *
          .115 *
          shape[i] *
          (now ? live ? .65 + .35 * Math.sin(t / 420 + i * .5) * Math.sin(t / 910 + i * .13) : .5 : .28);
      g.strokeStyle = lit ? "#8ff5ff" : "#2f7f9c99";
      g.shadowColor = "#43e8ff";
      g.shadowBlur = lit ? 10 : 0;
      g.beginPath();
      g.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      g.lineTo(Math.cos(a) * (inner + l), Math.sin(a) * (inner + l));
      g.stroke();
    }
    const u = box.querySelector(".time u");
    if (u) {
      u.style.setProperty("--p", done * 100 + "%");
      box.querySelector(".t0").textContent = clock(at());
    }
  }
  let going = false;
  function spin() {
    if (going) return;
    going = true;
    let last = 0;
    const f = t => {
      if (page.el.hidden || !now || now.paused || document.hidden) {
        going = false;
        return;
      }
      requestAnimationFrame(f);
      if (t - last > (calm ? 500 : 33)) {
        last = t;
        ring(t);
      }
    };
    requestAnimationFrame(f);
  }
  async function load() {
    try {
      st = await ask({ op: "state" });
    } catch (x) {
      box.innerHTML = "<div class=hd><h2>Music</h2></div><p class=dim>" + esc(x.message) + "</p>";
      return;
    }
    if (!st.connected) {
      if (frame) silence();
      drawn = "";
      return draw();
    }
    player();
    draw();
    spin();
    if (!lib)
      try {
        lib = await ask({ op: "library" });
        draw();
      } catch (x) {
        fail(x.message);
      }
    next();
  }
  function open() {
    drawn = "";
    load();
  }
  box.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b || b.classList.contains("fill")) return;
    const m = b.dataset.m;
    if (b.dataset.uri) {
      wantedList = b.dataset.uri;
      play(b.dataset.uri);
    } else if (m === "copy") {
      try {
        await navigator.clipboard.writeText(st.redirect);
        b.textContent = "Copied";
      } catch {
        b.textContent = "Select it and press Ctrl+C";
      }
    } else if (m === "off") {
      silence();
      try {
        await ask({ op: "disconnect" });
      } catch (x) {
        fail(x.message);
      }
      load();
    } else if (m === "shuf") {
      try {
        await ask({ op: "shuffle", on: !now.shuffle, device });
      } catch (x) {
        fail(x.message);
      }
    } else if (m) {
      tell("wake");
      tell(m);
    }
  });
  box.addEventListener("input", e => {
    if (e.target.type !== "range") return;
    loud = +e.target.value;
    tell("volume", loud / 100);
    try {
      localStorage.setItem("music:volume", loud);
    } catch {}
  });
  // The sign-in window opens at once, because browsers only allow that straight from a click.
  box.addEventListener("submit", async e => {
    e.preventDefault();
    const client = e.target.elements.client.value.trim();
    const w = window.open("about:blank", "spotify", "width=520,height=760");
    try {
      const to = await ask({ op: "connect", client });
      if (!w)
        return fail("The browser blocked the sign-in window. Allow pop-ups for the Studio and try again.");
      w.opener = null;
      w.location.href = to;
      oops = "";
      draw();
    } catch (x) {
      if (w) w.close();
      fail(x.message);
    }
  });
  io.addEventListener("music", () => {
    oops = "";
    if (!page.el.hidden) load();
  });
  addEventListener("resize", () => ring(performance.now()));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      draw();
      spin();
    }
  });
  window.StudioMusic = { show: page.show, hide: page.hide };
})();
