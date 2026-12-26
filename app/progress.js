// The run bar, the Tasks and History pages and the New task page. "host.run" from the server says which step a task is on.
// Tasks: what is next comes in from the left, the running task is the hologram in the middle, finished work is on the right.
(function () {
  "use strict";
  if (typeof paint !== "function" || !document.getElementById("stage")) return;
  const css = document.createElement("style");
  css.textContent = `
#runbar {
  position:absolute;
  left:50%;
  top:10px;
  transform:translateX(-50%);
  width:min(640px,calc(100% - 420px));
  min-width:340px;
  z-index:3;
  padding:7px 13px 9px;
  border-radius:12px;
  background:#0b1626e6;
  border:1px solid #2c4a66;
  box-shadow:0 6px 24px #0008,inset 0 0 22px #4fd6ff12;
  font:13px/1.35 'Segoe UI',sans-serif;
  color:#dcebfa;
  backdrop-filter:blur(6px)
}
#runbar[hidden] { display:none }
#runbar .top { display:flex; gap:10px; align-items:center }
#runbar .stage {
  font:600 11px Consolas,monospace;
  letter-spacing:1.5px;
  text-transform:uppercase;
  color:#86ecff
}
#runbar .title { font-weight:650; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1 }
#runbar .clock { font:600 12px Consolas,monospace; color:#8fd9f5 }
#runbar .steps { display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-top:6px }
#runbar .seg { height:4px; border-radius:4px; background:#1b2b40; overflow:hidden; position:relative }
#runbar .seg.done { background:linear-gradient(90deg,#38f9d3,#58caff) }
#runbar .seg.now:after {
  content:'';
  position:absolute;
  inset:0;
  width:45%;
  border-radius:4px;
  background:linear-gradient(90deg,transparent,#6fe9ff,transparent);
  animation:runsweep 1.5s linear infinite
}
#runbar .seg.bad { background:#ff7b6b }
#runbar .team { display:flex; gap:6px; font-size:12px }
#runbar .who {
  white-space:nowrap;
  padding:1px 9px;
  border-radius:20px;
  border:1px solid #2c4058;
  color:#a9bdd6
}
#runbar .who.working { border-color:#58caff; color:#bdf3ff }
#runbar .who.done { border-color:#2aa58c; color:#7ff5d6 }
#runbar .who.failed { border-color:#c9584b; color:#ffb3a8 }
#runbar .who.working:before {
  content:'';
  display:inline-block;
  width:7px;
  height:7px;
  border-radius:50%;
  background:#58caff;
  margin-right:6px;
  animation:runpulse 1s ease-in-out infinite
}
#runbar .wait { white-space:nowrap; color:#ffca8a }
@keyframes runsweep {
  from { transform:translateX(-110%) }
  to { transform:translateX(240%) }
}
@keyframes runpulse {
  50% { opacity:.25 }
}
@media(prefers-reduced-motion:reduce) {
  #runbar .seg.now:after,#runbar .who.working:before { animation:none }
}
`;
  document.head.append(css);
  const el = document.createElement("div");
  el.id = "runbar";
  el.hidden = true;
  el.setAttribute("role", "status");
  document.getElementById("stage").append(el);
  const label = { waiting: "waiting", working: "working", done: "finished", failed: "stopped" };
  const nice = id => id ? id[0].toUpperCase() + id.slice(1) : "";
  function span(from, to) {
    const s = Math.max(0, Math.round((to - from) / 1000));
    const m = Math.floor(s / 60);
    return m + ":" + String(s % 60).padStart(2, "0");
  }
  function draw() {
    const r = typeof host !== "undefined" && host && host.run;
    if (!r || !r.post) {
      el.hidden = true;
      return;
    }
    const over = r.phase === "done" || r.phase === "failed";
    const end = r.ended ? Date.parse(r.ended) : Date.now();
    // A finished run stays on screen for ten minutes, then gets out of the way.
    if (over && Date.now() - end > 600000) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const at = r.phase === "done" ? 4 : Math.max(1, r.step || 1);
    const names = ["Plan", "Work", "Wrap-up"];
    // One line: the stage, the task, who is on it and the time. Hover a name for its state.
    el.innerHTML =
      '<div class=top><span class=stage>' +
        (r.phase === "done" ? "Finished" : r.phase === "failed" ? "Stopped" : names[at - 1]) +
        '</span><span class=title>' +
        esc(r.title) +
        '</span><span class=team>' +
        (r.team || []).map(m =>
          '<span class="who ' +
            esc(m.state) +
            '" title="' +
            (label[m.state] || esc(m.state)) +
            '">' +
            esc(nice(m.id)) +
            '</span>').join("") +
        '</span>' +
        (r.waiting > 0 ? '<span class=wait>+' + r.waiting + ' waiting</span>' : '') +
        '<span class=clock>' +
        span(Date.parse(r.started), end) +
        '</span></div>' +
        '<div class=steps>' +
        names.map((n, i) =>
          '<i title="' +
            n +
            '" class="seg ' +
            (r.phase === "failed" && i + 1 === at ? "bad" : i + 1 < at ? "done" : i + 1 === at ? "now" : "") +
            '"></i>').join("") +
        '</div>';
  }
  const inner = paint;
  paint = function () {
    inner.apply(this, arguments);
    draw();
  };
  setInterval(draw, 1000);
  draw();
})();

// ---- Task screen and History: two full pages in the same frame as the project notes ----
// Tasks: what is next flows in from the left, the running task is a hologram in the middle that fills from the bottom
// up (same rule as the floor: stage plus saved files), finished work flows out to the right, and what needs the owner waits below.
// The Tasks entry on the left opens it. The drawer on the right still opens from its own arrow.
// They live in this file because the server only hands out scripts it already knows, so a reload is enough.
(function () {
  "use strict";
  if (typeof paint !== "function" || typeof action !== "function" || !document.getElementById("library"))
    return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tau = Math.PI * 2;
  // Saved files are announced as soon as the page connects, so listen from the start.
  const saves = [];
  let flash = 0;
  if (typeof io !== "undefined")
    io.addEventListener("build", e => {
      try {
        const d = JSON.parse(e.data);
        if (Number.isInteger(d.r)) {
          saves.push({ r: d.r, at: Date.parse(d.time) || Date.now() });
          if (saves.length > 400) saves.shift();
          if (!d.old) flash = 1;
        }
      } catch {}
    });

  document.addEventListener("DOMContentLoaded", () => {
    const css = document.createElement("style");
    css.textContent = `
body.tuck #floorPanel:has(>.scr:not([hidden])) {
  background:none!important;
  border-color:transparent!important;
  box-shadow:none!important
}
#floorPanel:has(>.scr:not([hidden]))>#cmd {
  order:2;
  background:none!important;
  border:0!important;
  width:min(980px,100%);
  margin:0 auto
}
#floorPanel:has(>.scr:not([hidden]))>#agents { order:3 }
.scr {
  --room:#43e8ff;
  flex:1;
  min-height:0;
  display:flex;
  flex-direction:column;
  position:relative;
  padding:10px 26px 6px;
  color:#e6f4ff;
  font-family:Bahnschrift,'Segoe UI Variable','Segoe UI',sans-serif;
  animation:viewin .45s cubic-bezier(.2,.8,.2,1);
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent
}
.scr button { font-family:inherit; font-weight:500 }
.scr .sTop { display:flex; align-items:flex-end; gap:10px 24px; flex-wrap:wrap; z-index:2 }
.scr .sTop .eyebrow { padding:0 }
.scr h2 {
  font-size:31px;
  font-weight:400;
  line-height:1.2;
  letter-spacing:.2px;
  color:#eefaff;
  text-shadow:0 0 26px #43e8ff55
}
.scr .pickers { margin-left:auto; display:flex; align-items:center; gap:6px 20px; flex-wrap:wrap }
.scr .seg { display:flex; gap:20px }
.scr .seg button {
  background:none;
  border-radius:0;
  padding:7px 1px;
  font-size:15.5px;
  color:#86a5c3;
  border-bottom:1px solid transparent
}
.scr .seg button:hover { color:#eefaff }
.scr .seg button.on { color:#eefaff; border-color:var(--led); box-shadow:0 9px 14px -11px var(--led) }
.scr select {
  appearance:none;
  field-sizing:content;
  width:auto;
  max-width:210px;
  border:0;
  box-shadow:none;
  cursor:pointer;
  font:500 15.5px Bahnschrift,'Segoe UI',sans-serif;
  color:#86a5c3;
  padding:7px 20px 7px 0;
  background:linear-gradient(45deg,transparent 50%,#5f86a8 50%) right 6px center/5px 5px no-repeat,linear-gradient(-45deg,transparent 50%,#5f86a8 50%) right 1px center/5px 5px no-repeat
}
.scr select:hover { color:#eefaff }
.scr select:focus { box-shadow:none }
.scr select option { background:#0a1424; color:#e6f4ff }
.scr input[type=search] {
  width:200px;
  background:none;
  border:0;
  border-bottom:1px solid #ffffff1f;
  border-radius:0;
  padding:7px 2px;
  font-size:15.5px;
  box-shadow:none
}
.scr input[type=search]:focus { border-color:var(--led); box-shadow:0 10px 18px -14px var(--led) }
.scr .pill {
  border:1px solid color-mix(in srgb,var(--room) 50%,transparent);
  border-radius:22px;
  padding:8px 18px;
  font-size:15px;
  color:#d9f4ff;
  background:none
}
.scr .pill:hover {
  background:color-mix(in srgb,var(--room) 16%,transparent);
  box-shadow:0 0 18px color-mix(in srgb,var(--room) 38%,transparent)
}
.scr .pill.main {
  background:var(--room);
  color:#04101d;
  border-color:transparent;
  box-shadow:0 0 20px color-mix(in srgb,var(--room) 35%,transparent)
}
.scr .quiet { background:none; color:#86a5c3; font-size:15px; padding:8px 8px }
.scr .quiet:hover { color:#eefaff; text-shadow:0 0 14px var(--room); background:none }
/* flow */
#tasks .flow {
  position:relative;
  flex:1;
  min-height:0;
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(330px,1.35fr) minmax(0,1fr);
  overflow:hidden
}
#tasks .flow canvas {
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  pointer-events:none;
  -webkit-mask:linear-gradient(transparent,#000 110px);
  mask:linear-gradient(transparent,#000 110px)
}
#floorPanel:has(>#tasks:not([hidden]))>#cmd .run { display:none }
#tasks .col { position:relative; z-index:1; padding-top:20px; min-width:0 }
#tasks .col .eyebrow { padding:0 0 14px; color:#6fdcf5; letter-spacing:2px }
#tasks .fin .eyebrow { text-align:right }
#tasks .it {
  position:relative;
  display:block;
  width:min(100%,300px);
  background:none;
  border-radius:8px;
  padding:9px 34px 9px 0;
  margin:0 0 clamp(6px,2.2vh,26px);
  text-align:right;
  color:#e6f4ff
}
#tasks .fin .it { margin-left:auto; text-align:left; padding:9px 0 9px 34px }
#tasks .it b {
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
  font-size:17px;
  font-weight:400;
  line-height:1.3;
  overflow-wrap:anywhere
}
#tasks .fin .it b { color:#b9cfe4 }
#tasks .it small { display:block; margin-top:3px; font-size:14px; color:#7f9dbc }
#tasks .it small i { font-style:normal; color:var(--c) }
#tasks .it:hover,#tasks .it.on { background:none; text-shadow:0 0 16px var(--c) }
#tasks .it:hover b,#tasks .it.on b { color:#fff }
#tasks .nd {
  position:absolute;
  right:6px;
  top:21px;
  width:11px;
  height:11px;
  border-radius:50%;
  background:#fff;
  box-shadow:0 0 0 2px #060b16,0 0 0 3.5px var(--c),0 0 26px 7px color-mix(in srgb,var(--c) 55%,transparent);
  transition:transform .3s,box-shadow .3s
}
#tasks .fin .nd { right:auto; left:6px; opacity:.85 }
#tasks .it.back .nd { background:#060b16 }
#tasks .it:hover .nd,#tasks .it.on .nd { transform:scale(1.35) }
#tasks .none { color:#6f8cab; font-size:15px; max-width:240px; padding:8px 0 }
#tasks .fin .none { margin-left:auto; text-align:right }
#tasks .col .more { color:#6fdcf5; font-size:14.5px; background:none; padding:6px 0 }
#tasks .fin .more { display:block; margin-left:auto }
#tasks .mid {
  position:relative;
  z-index:1;
  align-self:end;
  text-align:center;
  padding:0 10px 14px;
  min-width:0
}
#tasks .mid .ttl {
  display:block;
  width:100%;
  background:none;
  padding:4px;
  color:#f0faff;
  font-size:27px;
  font-weight:400;
  line-height:1.25;
  text-shadow:0 0 26px color-mix(in srgb,var(--room) 60%,transparent),0 2px 14px #04070f
}
#tasks .mid .ttl span {
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden
}
#tasks .mid .meta { margin:6px 0 0; font-size:15px; color:#8fabc8 }
#tasks .mid .meta i { font-style:normal; color:var(--room) }
#tasks .mid .meta em { font-style:normal; color:#ffca8a }
#tasks .stg {
  position:relative;
  display:flex;
  justify-content:space-between;
  width:min(560px,92%);
  margin:20px auto 0;
  font-size:15px;
  color:#6f8cab
}
#tasks .stg:before,#tasks .stg:after {
  content:"";
  position:absolute;
  left:26px;
  right:26px;
  top:5px;
  height:2px;
  background:#ffffff1c
}
#tasks .stg:after {
  right:auto;
  width:calc((100% - 52px)*var(--p));
  background:linear-gradient(90deg,var(--room),#fff);
  box-shadow:0 0 14px var(--room);
  transition:width 1s cubic-bezier(.2,.8,.2,1)
}
#tasks .stg span { position:relative; z-index:1; width:62px }
#tasks .stg span:before {
  content:"";
  display:block;
  width:8px;
  height:8px;
  margin:2px auto 9px;
  border-radius:50%;
  background:#3a4c66;
  box-shadow:0 0 0 3px #060b16
}
#tasks .stg .did,#tasks .stg .now { color:#dff1ff }
#tasks .stg .did:before,#tasks .stg .now:before {
  background:#fff;
  box-shadow:0 0 0 2px #060b16,0 0 0 3.5px var(--room),0 0 18px 4px var(--room)
}
#tasks .stg .now:before { animation:stgbeat 1.8s ease-in-out infinite }
@keyframes stgbeat {
  50% { box-shadow:0 0 0 2px #060b16,0 0 0 4px var(--room),0 0 32px 11px var(--room) }
}
#tasks .ask {
  display:flex;
  align-items:center;
  gap:8px 18px;
  flex:none;
  width:min(880px,100%);
  margin:6px auto 4px;
  padding:10px 18px 10px 22px;
  border-left:2px solid #ffb347;
  background:linear-gradient(90deg,#ffb34726,transparent 75%);
  z-index:1;
  --room:#ffb347
}
#tasks .ask>div { flex:1; min-width:0 }
#tasks .ask small { display:block; color:#ffb347; font-size:13.5px; letter-spacing:.6px }
#tasks .ask b {
  display:block;
  font-size:19px;
  font-weight:400;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap
}
#tasks .ask .pill { color:#ffe2bb }
#tasks .ask .pill.main { color:#1c1002 }
/* list */
#tasks .list {
  flex:1;
  min-height:0;
  overflow:auto;
  padding:16px 0 24px;
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent
}
#tasks .list>.eyebrow { padding:20px 0 6px }
#tasks .rw {
  position:relative;
  display:grid;
  grid-template-columns:minmax(0,1fr) 170px 110px 150px;
  gap:18px;
  align-items:center;
  width:100%;
  text-align:left;
  background:none;
  border-radius:0;
  border-top:1px solid #ffffff14;
  padding:14px 8px 14px 30px;
  font-size:14.5px;
  color:#86a5c3
}
#tasks .rw b {
  font-size:17px;
  font-weight:400;
  color:#e6f4ff;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap
}
#tasks .rw i { font-style:normal; color:var(--c) }
#tasks .rw:before {
  content:"";
  position:absolute;
  left:8px;
  top:50%;
  width:8px;
  height:8px;
  margin-top:-4px;
  border-radius:50%;
  background:var(--c);
  box-shadow:0 0 12px var(--c)
}
#tasks .rw:hover,#tasks .rw.on {
  background:linear-gradient(90deg,color-mix(in srgb,var(--c) 14%,transparent),transparent 70%)
}
#tasks .list>.none { max-width:none; font-size:16px; padding:26px 0 }
/* one task, opened */
#tasks .sheet {
  position:absolute;
  right:20px;
  top:72px;
  max-height:calc(100% - 84px);
  width:min(480px,calc(100% - 40px));
  z-index:5;
  overflow:auto;
  padding:26px 28px;
  border:1px solid transparent;
  border-radius:18px;
  background:linear-gradient(#081224f7,#060c19f7) padding-box,linear-gradient(150deg,var(--room),transparent 32%,transparent 66%,color-mix(in srgb,var(--room) 70%,transparent)) border-box;
  box-shadow:0 0 60px color-mix(in srgb,var(--room) 20%,transparent);
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent
}
#tasks .sheet.in { animation:sheetin .55s cubic-bezier(.2,.85,.2,1) }
@keyframes sheetin {
  from { opacity:0; transform:translateX(50px) }
}
#tasks .sheet .eye { color:var(--room); font-size:14.5px }
#tasks .sheet h3 {
  font-size:25px;
  font-weight:400;
  line-height:1.25;
  margin:4px 30px 8px 0;
  text-shadow:0 0 24px color-mix(in srgb,var(--room) 60%,transparent)
}
#tasks .sheet .x {
  position:absolute;
  right:14px;
  top:14px;
  font-size:25px;
  line-height:1;
  color:#86a5c3;
  background:none;
  padding:6px 10px
}
#tasks .sheet .x:hover { color:#fff }
#tasks .sheet .when { font-size:14px; color:#7f9dbc }
#tasks .sheet .prose {
  font:400 16px/1.6 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#cfe0f1;
  margin:18px 0
}
#tasks .sheet .acts { display:flex; flex-wrap:wrap; gap:9px; margin-top:18px }
#tasks .sheet .receipts { margin-top:12px }
/* history */
#past .river {
  position:relative;
  flex:1;
  min-height:200px;
  margin-top:6px;
  overflow:hidden;
  touch-action:none;
  user-select:none;
  outline:0
}
#past .river:focus-visible:after {
  content:"";
  position:absolute;
  left:148px;
  right:26px;
  bottom:0;
  height:1px;
  background:linear-gradient(90deg,transparent,#43e8ff,transparent)
}
#past .river canvas { position:absolute; inset:0; width:100%; height:100%; cursor:inherit }
#past .names button {
  position:absolute;
  left:0;
  transform:translateY(-50%);
  width:142px;
  text-align:left;
  padding:6px 0;
  background:none;
  border-radius:0;
  color:var(--c);
  font-size:16px;
  font-weight:400;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
  transition:text-shadow .2s,color .2s
}
#past .names button:hover,#past .names button[aria-pressed=true] {
  color:#fff;
  text-shadow:0 0 16px var(--c),0 0 4px var(--c);
  background:none
}
#past .tip {
  position:absolute;
  z-index:3;
  max-width:300px;
  padding:9px 14px;
  border-radius:10px;
  pointer-events:none;
  background:#081224f0;
  border:1px solid color-mix(in srgb,var(--c) 45%,transparent);
  box-shadow:0 0 26px color-mix(in srgb,var(--c) 26%,transparent)
}
#past .tip b {
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
  font-size:15px;
  font-weight:400;
  color:#f0faff
}
#past .tip small { display:block; font-size:13px; color:#8fabc8; margin-top:2px }
#past .slim .names button { transform:translateY(-185%); font-size:13px; z-index:1 }
#past .whole { position:absolute; right:0; top:0; z-index:2; color:#6fdcf5 }
#past .told {
  position:relative;
  display:flex;
  gap:18px 54px;
  flex:none;
  height:190px;
  padding:12px 104px 4px 148px;
  overflow:hidden
}
#past .told .none { color:#7f9dbc; font-size:16px; padding:14px 0 }
#past .say {
  flex:1;
  min-width:0;
  max-width:960px;
  align-self:flex-start;
  max-height:100%;
  overflow:auto;
  padding:4px 26px 8px;
  border-left:2px solid var(--room);
  background:linear-gradient(90deg,color-mix(in srgb,var(--room) 13%,transparent),transparent 72%);
  box-shadow:-14px 0 30px -20px var(--room);
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent;
  animation:viewin .35s
}
#past .say .eye { font-size:14.5px; color:#8fabc8 }
#past .say .eye i { font-style:normal; color:var(--room) }
#past .say h3 {
  font-size:25px;
  font-weight:400;
  line-height:1.25;
  color:#f2fbff;
  margin:7px 0 8px;
  letter-spacing:.1px;
  text-shadow:0 0 24px color-mix(in srgb,var(--room) 45%,transparent);
  overflow-wrap:anywhere
}
#past .say p {
  margin:0;
  font-size:16px;
  line-height:1.58;
  color:#b9cfe4;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:3;
  overflow:hidden;
  overflow-wrap:anywhere
}
#past .say .prose { font:400 16px/1.6 'Segoe UI Variable','Segoe UI',sans-serif; color:#cfe0f1 }
#past .side { flex:none; font-size:15.5px; color:#b9cfe4 }
#past .side .eyebrow { padding:4px 0 7px; color:#6fdcf5; letter-spacing:1.6px }
#past .side span,#past .side button {
  display:block;
  padding:4px 0;
  background:none;
  border-radius:0;
  font-size:15.5px;
  font-weight:400;
  text-align:left
}
#past .side button { color:#a8f3ff }
#past .side button:hover { color:#fff; text-shadow:0 0 14px #43e8ff }
#past .stepper { position:absolute; right:0; top:14px; display:flex; gap:4px }
#past .stepper button {
  width:42px;
  height:42px;
  padding:0 0 4px;
  font-size:26px;
  font-weight:400;
  line-height:1;
  color:#a8f3ff;
  border-radius:50%;
  background:none
}
#past .stepper button:hover:not(:disabled) { background:#43e8ff1c; box-shadow:0 0 16px #43e8ff40 }
#past .stepper button:disabled { opacity:.25 }
#past.reading .river { flex:0 1 200px; min-height:130px }
#past.reading .told { flex:1; height:auto; min-height:0 }
@media(max-width:1250px) {
  #past .told { gap:12px 26px; padding-left:12px; padding-right:92px }
  #past .say h3 { font-size:21px }
}
@media(max-width:899px) {
  #past .river { min-height:340px }
  #past .told { height:auto; flex-direction:column; padding-right:12px }
  #past .stepper { top:0 }
}
/* new task */
#fresh {
  overflow:auto;
  padding:0 26px;
  background:radial-gradient(ellipse 52% 60% at 50% 34%,color-mix(in srgb,var(--room) 15%,transparent),transparent);
  transition:--room .3s
}
#floorPanel:has(>#fresh:not([hidden]))>#cmd { display:none!important }
#fresh .mid { width:100%; max-width:1420px; margin:auto; padding:26px 0; text-align:center }
#fresh .eyebrow { padding:0 }
#fresh .what {
  display:block;
  min-height:0!important;
  width:min(1200px,100%);
  height:60px;
  margin:26px auto 0;
  padding:0;
  resize:none;
  overflow:hidden;
  border:0;
  outline:0;
  box-shadow:none;
  background:none;
  text-align:center;
  color:#f2fbff;
  caret-color:var(--room);
  font:300 44px/1.3 'Segoe UI Variable','Segoe UI',sans-serif;
  text-shadow:0 0 34px color-mix(in srgb,var(--room) 40%,transparent)
}
#fresh .what::placeholder { color:#5d7a98 }
#fresh .what.long { font-size:30px }
#fresh .beam {
  height:2px;
  width:min(1040px,100%);
  margin:18px auto 0;
  background:linear-gradient(90deg,transparent,var(--room),transparent);
  box-shadow:0 0 18px color-mix(in srgb,var(--room) 60%,transparent)
}
#fresh .ask1 { margin:34px 0 8px; color:#7f9bb8; font-size:14.5px }
#fresh .rooms { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 0 }
#fresh .rooms button {
  --c:#43e8ff;
  width:126px;
  padding:52px 4px 8px;
  position:relative;
  background:none;
  border-radius:0;
  color:#7f9bb8;
  font-size:14.5px;
  line-height:1.25;
  transition:color .25s
}
#fresh .rooms button:before {
  content:"";
  position:absolute;
  left:50%;
  top:26px;
  width:88px;
  height:88px;
  transform:translate(-50%,-50%) scale(.72);
  border-radius:50%;
  background:radial-gradient(circle,#fff 0 4px,transparent 5px),radial-gradient(circle,transparent 7px,var(--c) 8px 9px,transparent 10px),radial-gradient(circle,color-mix(in srgb,var(--c) 62%,transparent),transparent 66%);
  opacity:.5;
  transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s
}
#fresh .rooms button:after {
  content:"";
  position:absolute;
  left:50%;
  top:26px;
  width:48px;
  height:48px;
  margin:-24px;
  border-radius:50%;
  border:1px solid var(--c);
  opacity:0;
  transform:scale(.6);
  transition:.35s cubic-bezier(.2,.8,.2,1);
  box-sizing:border-box
}
#fresh .rooms button:hover { color:#dff3ff }
#fresh .rooms button:hover:before { opacity:.85 }
#fresh .rooms button[aria-checked=true] { color:#fff; text-shadow:0 0 14px var(--c) }
#fresh .rooms button[aria-checked=true]:before { opacity:1; transform:translate(-50%,-50%) scale(1.25) }
#fresh .rooms button[aria-checked=true]:after { opacity:.8; transform:none }
#fresh .crew { display:flex; flex-wrap:wrap; justify-content:center; gap:16px 74px; margin-top:10px }
#fresh .crew button {
  --c:#5affee;
  display:flex;
  align-items:center;
  gap:16px;
  text-align:left;
  background:none;
  border-radius:40px;
  padding:4px 14px 4px 4px;
  opacity:.5;
  transition:opacity .25s
}
#fresh .crew button:hover { opacity:.85 }
#fresh .crew button[aria-pressed=true] { opacity:1 }
#fresh .crew i {
  font-style:normal;
  width:54px;
  height:54px;
  border-radius:50%;
  border:2px solid var(--c);
  color:var(--c);
  display:grid;
  place-items:center;
  font-size:20px;
  box-shadow:inset 0 0 14px color-mix(in srgb,var(--c) 25%,transparent)
}
#fresh .crew [aria-pressed=true] i {
  box-shadow:0 0 28px color-mix(in srgb,var(--c) 55%,transparent),inset 0 0 14px color-mix(in srgb,var(--c) 34%,transparent)
}
#fresh .crew b { display:block; font-weight:400; font-size:19px; color:#f2fbff }
#fresh .crew small { display:block; font-size:14px; color:#7f9bb8 }
#fresh .more {
  width:min(820px,100%);
  height:112px;
  margin:24px auto 0;
  padding:14px 20px;
  display:block;
  resize:vertical;
  border:1px solid color-mix(in srgb,var(--room) 30%,transparent);
  border-radius:14px;
  background:#07101dcc;
  box-shadow:none;
  outline:0;
  color:#dcebfa;
  font:400 16.5px/1.55 'Segoe UI Variable','Segoe UI',sans-serif
}
#fresh .more:focus {
  border-color:var(--room);
  box-shadow:0 0 24px color-mix(in srgb,var(--room) 22%,transparent)
}
#fresh [hidden] { display:none!important }
#fresh .go {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:center;
  gap:12px 26px;
  margin-top:34px
}
#fresh .go .start {
  background:linear-gradient(#8ff5ff,#4adcf0);
  color:#04202b;
  border-radius:28px;
  padding:14px 44px;
  font-size:18px;
  box-shadow:0 0 30px #43e8ff55
}
#fresh .go .start:hover:not(:disabled) { box-shadow:0 0 44px #43e8ff99 }
#fresh .go button:disabled { opacity:.4; box-shadow:none }
#fresh .go .quiet { font-size:16px; color:#9fbad6 }
#fresh .note { min-height:24px; margin-top:14px; color:#8fabc8; font-size:14.5px }
#fresh .voice {
  flex:none;
  display:flex;
  align-items:center;
  gap:16px;
  width:min(780px,100%);
  margin:0 auto 16px;
  border:1px solid #43e8ff66;
  border-radius:30px;
  padding:6px 22px 6px 7px;
  background:#07111ef2;
  box-shadow:0 0 26px #43e8ff24,inset 0 0 22px #43e8ff0d
}
#fresh .voice:focus-within { border-color:#43e8ff; box-shadow:0 0 34px #43e8ff44 }
#fresh .voice button {
  flex:none;
  width:44px;
  height:44px;
  padding:0;
  border-radius:50%;
  display:grid;
  place-items:center;
  background:radial-gradient(circle at 50% 35%,#a5f7ff,#32bfd8);
  color:#04202b;
  box-shadow:0 0 18px #43e8ff66
}
#fresh .voice button svg { margin:0; width:20px; height:20px }
#fresh .voice button.live { animation:hear 1.2s ease-in-out infinite alternate }
@keyframes hear {
  to { box-shadow:0 0 34px #43e8ff,0 0 0 7px #43e8ff22 }
}
#fresh .voice input {
  flex:1;
  min-width:0;
  border:0;
  outline:0;
  box-shadow:none;
  background:none;
  padding:8px 0;
  color:#e6f4ff;
  font:400 17px 'Segoe UI Variable','Segoe UI',sans-serif
}
@media(max-width:899px) {
  #fresh .what { font-size:30px }
  #fresh .rooms button { width:104px }
  #fresh .crew { gap:12px 26px }
}
@media(max-height:820px) {
  #fresh .mid { padding:10px 0 }
  #fresh .what { margin-top:14px; font-size:36px }
  #fresh .ask1 { margin-top:20px }
  #fresh .go { margin-top:20px }
}
@media(max-width:1250px) {
  .scr { padding:8px 14px 4px }
  .scr h2 { font-size:25px }
  #tasks .it b { font-size:15.5px }
  #tasks .mid .ttl { font-size:22px }
  #tasks .rw { grid-template-columns:minmax(0,1fr) 130px 90px 120px; gap:10px }
}
@media(max-width:899px) {
  #floorPanel:has(>.scr:not([hidden])) { height:auto!important }
  #tasks .flow { display:flex; flex-direction:column; overflow:visible }
  #tasks .flow canvas { height:300px }
  #tasks .mid { order:-1; padding-top:290px; align-self:stretch }
  #tasks .it,#tasks .fin .it { width:100%; text-align:left; padding:9px 0 9px 34px; margin-left:0 }
  #tasks .nd { right:auto; left:6px }
  #tasks .fin .eyebrow { text-align:left }
  #tasks .rw { grid-template-columns:minmax(0,1fr) auto }
  #tasks .rw>:nth-child(n+3) { display:none }
  #tasks .ask { flex-wrap:wrap }
  #past .ev { grid-template-columns:58px minmax(0,1fr); gap:32px }
  #past .ev:before { left:73px }
  #past .ev:after { left:69px }
  #past .ev.sm:after { left:70px }
  #past .dy { margin-left:74px }
  #past .full { margin-left:90px }
}
@media(prefers-reduced-motion:reduce) {
  .scr,#tasks .sheet.in,#tasks .stg .now:before,#past .say { animation:none }
}
`;
    document.head.append(css);

    const lib = document.getElementById("library");
    const stageBox = document.getElementById("stage");
    const make = (id, name) => {
      const e = document.createElement("section");
      e.id = id;
      e.className = "scr";
      e.hidden = true;
      e.setAttribute("aria-label", name);
      return e;
    };
    const T = make("tasks", "Tasks");
    const H = make("past", "History");
    lib.after(T, H);
    const nice = id => id ? id[0].toUpperCase() + id.slice(1) : "";
    const cap = s => s.replace(/^./, c => c.toUpperCase());
    const remember = (k, v) => {
      try {
        if (v === undefined) return localStorage.getItem("screens:" + k);
        localStorage.setItem("screens:" + k, v);
      } catch {
        return null;
      }
    };
    let view = "";
    let mode = remember("tasks") === "list" ? "list" : "flow";
    let picked = "";
    let needOnly = false;
    let find = "";

    // ---- What is on the board ----
    const runNow = () => {
      const r = host && host.run;
      return r && r.post ? r : null;
    };
    const live = r =>
      ! !r &&
        !/^(done|failed)$/.test(r.phase) &&
        Date.now() - Date.parse(r.updated || r.started) < 3.5 * 3600e3;
    const ticketOf = r => r && tickets.find(t => t.id === r.task || t.posted === r.post);
    const roomOf = r => {
      const t = ticketOf(r);
      if (t) return t.r;
      const p = log.find(p => p.name === r.post);
      return p && p.r > 0 ? p.r : 0;
    };
    const strip = s => String(s || "")
      .replace(/\*\*|`/g, "")
      .replace(/^\s*(@[\w-]+\s+)*(task:\s*)?(\[[^\]\n]{1,40}\]\s*)?/i, "")
      .trim();
    const runTitle = r => {
      const t = strip(r.title);
      return cap(t.replace(/^in the .{2,40}? project,?\s*/i, "")) +
          (t.length > 80 && !/[.!?…]$/.test(t) ? "…" : "");
    }; // the office app cuts long titles
    const owner = t => t.team ? teamName(t) : names[t.a];
    function answered(t) { // the team reported back, but nobody has closed the task yet
      if (!t.posted || t.s !== "Posted") return false;
      const ids = t.team ? teamOf(t).map(i => recipients[i]) : [recipients[t.a]];
      const got = ids.map(id => receipt(id, t.posted)).filter(Boolean);
      return got.some(e => e.state === "replied") && !got.some(e => e.state === "working");
    }
    function sortTasks() {
      const run = runNow();
      const on = live(run);
      const cur = on ? ticketOf(run) : null;
      const q = mode === "list" ? find.trim() : "";
      const mine = tickets.map((t, i) => ({ t, i })).filter(({ t }) =>
        visibleRoom(t.r) &&
          (room < 0 || t.r === room) &&
          (focusAgent < 0 || t.a === focusAgent || t.team && teamOf(t).includes(focusAgent)) &&
          (!q || matchText(q, [t.t, t.body, t.s, rooms[t.r], owner(t)])));
      const late = (a, b) => b.t.time.localeCompare(a.t.time);
      const out = { run, on, cur, needs: [], next: [], back: [], done: [], now: [] };
      for (const x of mine)
        (x.t === cur
          ? out.now
          : x.t.s === "Needs you"
          ? out.needs
          : x.t.s === "Done"
          ? out.done
          : answered(x.t)
          ? out.back
          : out.next).push(x);
      out.next.sort((a, b) => Number(b.t.pin) - Number(a.t.pin) || late(a, b));
      out.needs.sort(late);
      out.back.sort(late);
      out.done.sort(late);
      return out;
    }
    const word = (n, one, many) =>
      (["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][n] || n) +
        " " +
        (n === 1 ? one : many);
    function headline(b) {
      const a = b.on ? "One task running." : "Nothing is running.";
      if (b.needs.length) return a + " " + word(b.needs.length, "needs you.", "need you.");
      if (b.back.length) return a + " " + word(b.back.length, "is ready to close.", "are ready to close.");
      return a +
          (b.next.length
            ? " " + word(b.next.length, "is up next.", "are up next.")
            : b.on
            ? ""
            : " All clear.");
    }
    const stateWord = (t, kind) =>
      kind === "back"
        ? "Reported back"
        : kind === "now"
        ? "Running"
        : t.s === "Queued"
        ? "Not started"
        : t.s === "Posted"
        ? "Sent"
        : t.s === "Needs you"
        ? "Needs you"
        : t.s === "Handoff"
        ? "Handed over"
        : t.s;
    const title = t => strip(taskHeading(t)) || t.t;
    const clock = t => {
      const d = new Date(t);
      return d.toDateString() === new Date().toDateString()
          ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
          : d.toLocaleDateString([], { month: "short", day: "numeric" });
    };

    // ---- Tasks: drawing the page ----
    T.innerHTML =
      '<div class=sTop><div><div class=eyebrow>Tasks</div><h2></h2></div><div class=pickers><input type=search aria-label="Find a task" placeholder="Find a task"><div class=seg role=group aria-label="View"><button type=button data-v=flow>Flow</button><button type=button data-v=list>List</button></div><select class=pr aria-label="Project"></select><select class=ow aria-label="Who"><option value=-1>Everyone</option>' +
        seated.map(i => '<option value=' + i + '>' + esc(names[i]) + '</option>').join('') +
        '</select></div></div>' +
        '<div class=flow><canvas aria-hidden=true></canvas><div class="col next"></div><div class=mid></div><div class="col fin"></div></div><div class=list></div><div class=ask hidden></div>';
    const q = s => T.querySelector(s);
    const flow = q(".flow");
    const pen = q(".flow canvas");
    const put = (el, html) => {
      if (el.dataset.sig === html) return false;
      el.dataset.sig = html;
      el.innerHTML = html;
      return true;
    };
    const item = (x, kind) =>
      '<button type=button class="it ' +
        kind +
        (picked === x.t.id ? " on" : "") +
        '" data-t="' +
        esc(x.t.id) +
        '" style="--c:' +
        colors[x.t.r] +
        '"><b>' +
        esc(title(x.t)) +
        "</b><small><i>" +
        esc(rooms[x.t.r]) +
        "</i> · " +
        (kind === "done" ? clock(x.t.time) : kind === "back" ? "Reported back" : owner(x.t)) +
        "</small><span class=nd></span></button>";
    function minutes(r) {
      const m = Math.max(
        0,
        Math.round(((r.ended ? Date.parse(r.ended) : Date.now()) - Date.parse(r.started)) / 60000)
      );
      return m < 1 ? "just started" : m < 60 ? m + " min" : Math.floor(m / 60) + " h " + m % 60 + " min";
    }
    let board = sortTasks();
    function drawTasks() {
      const b = board = sortTasks();
      const r = b.run;
      const over = r && !b.on && r.ended && Date.now() - Date.parse(r.ended) < 600000;
      q("h2").textContent = headline(b);
      T.classList.toggle("asList", mode === "list");
      q("input").hidden = mode !== "list";
      flow.hidden = mode === "list";
      q(".list").hidden = mode !== "list";
      for (const s of T.querySelectorAll("[data-v]")) {
        s.classList.toggle("on", s.dataset.v === mode);
        s.setAttribute("aria-pressed", s.dataset.v === mode);
      }
      put(q(".pr"), '<option value=-1>All projects</option>' + options(rooms, -2));
      q(".pr").value = String(room);
      q(".ow").value = String(focusAgent);
      if (mode === "flow") {
        const fits = Math.max(2, Math.min(6, Math.floor((flow.clientHeight - 60) / 96)));
        const left = b.next.slice(0, fits);
        const right = b.back.map(x => [x, "back"]).concat(b.done.map(x => [x, "done"]));
        const more = (n, k) =>
          n > 0 ? '<button type=button class=more data-v=list>' + n + " more</button>" : "";
        put(
          q(".next"),
          "<div class=eyebrow>Next up</div>" +
            (left.map(x => item(x, "next")).join("") ||
              "<div class=none>Nothing is waiting. Tell us what to do next below.</div>") +
            more(b.next.length - left.length)
        );
        put(
          q(".fin"),
          "<div class=eyebrow>Finished</div>" +
            (right.slice(0, fits).map(([x, k]) => item(x, k)).join("") ||
              "<div class=none>Finished tasks land here.</div>") +
            more(right.length - fits)
        );
        const busy = r ? (r.team || []).filter(m => m.state === "working").map(m => nice(m.id)) : [];
        const lead = b.on ? roomOf(r) : over ? roomOf(r) : b.next[0] ? b.next[0].t.r : Math.max(0, room);
        const step = b.on ? Math.max(1, Math.min(3, r.step || 1)) : 0;
        T.style.setProperty("--room", colors[lead]);
        aim(lead, b.on ? builtTo(r, lead) : over && r.phase === "failed" ? .5 : 1.2, b.on);
        put(
          q(".mid"),
          b.on || over
            ? '<button type=button class=ttl data-t=run><span>' +
              esc(runTitle(r)) +
              "</span></button><div class=meta><i>" +
              esc(rooms[lead]) +
              "</i> · " +
              (b.on
                ? (busy.length
                  ? busy.join(" and ") + (busy.length > 1 ? " are" : " is") + " working"
                  : "Starting")
                : r.phase === "failed"
                ? "<em>Stopped</em>"
                : "Finished") +
              " · " +
              minutes(r) +
              (r.waiting > 0 ? " · <em>" + r.waiting + " waiting</em>" : "") +
              "</div>" +
              '<div class=stg style="--p:' +
              (b.on ? [.12, .6, .94][step - 1] : r.phase === "failed" ? .5 : 1) +
              '">' +
              ["Plan", "Work", "Wrap-up"].map((n, i) =>
                "<span class=" +
                  (!b.on
                    ? r.phase === "failed" ? "off" : "did"
                    : i + 1 < step
                    ? "did"
                    : i + 1 === step
                    ? "now"
                    : "off") +
                  ">" +
                  n +
                  "</span>").join("") +
              "</div>"
            : b.next[0]
            ? '<button type=button class=ttl data-t="' +
              esc(b.next[0].t.id) +
              '"><span>' +
              esc(title(b.next[0].t)) +
              "</span></button><div class=meta><i>" +
              esc(rooms[lead]) +
              "</i> · next in line</div>"
            : '<div class=ttl><span>Ready when you are</span></div><div class=meta>Start a task below, or ＋ New task to save one for later</div>'
        );
      } else {
        const row = (x, k) =>
          '<button type=button class="rw' +
            (picked === x.t.id ? " on" : "") +
            '" data-t="' +
            esc(x.t.id) +
            '" style="--c:' +
            colors[x.t.r] +
            '"><b>' +
            esc(title(x.t)) +
            "</b><i>" +
            esc(rooms[x.t.r]) +
            "</i><span>" +
            owner(x.t) +
            "</span><span>" +
            stateWord(x.t, k) +
            " · " +
            clock(x.t.time) +
            "</span></button>";
        const part = (name, l, k) =>
          l.length ? "<div class=eyebrow>" + name + "</div>" + l.map(x => row(x, k)).join("") : "";
        const all =
          part("Needs you", b.needs, "needs") +
            (needOnly
              ? ""
              : part("Running", b.now, "now") +
                part("Next up", b.next, "next") +
                part("Reported back", b.back, "back") +
                part("Finished", b.done, "done"));
        const loose =
          !needOnly && b.on && !b.cur && !find && (room < 0 || roomOf(r) === room)
            ? '<div class=eyebrow>Running</div><button type=button class=rw data-t=run style="--c:' +
              colors[roomOf(r)] +
              '"><b>' +
              esc(runTitle(r)) +
              "</b><i>" +
              esc(rooms[roomOf(r)]) +
              "</i><span>" +
              esc((r.team || []).map(m => nice(m.id)).join(", ")) +
              "</span><span>" +
              minutes(r) +
              "</span></button>"
            : "";
        put(
          q(".list"),
          (loose + all ||
            "<div class=none>" +
              (find
                ? "No task matches that."
                : needOnly
                ? "Nothing needs you right now."
                : "No tasks here yet.") +
              "</div>") +
            (needOnly ? '<button type=button class=quiet data-v=all>Show every task</button>' : "")
        );
      }
      const n = b.needs[0];
      const ask = q(".ask");
      ask.hidden = !n || mode === "list";
      if (!ask.hidden)
        put(
          ask,
          "<div><small>Needs you" +
            (b.needs.length > 1 ? " · 1 of " + b.needs.length : "") +
            "</small><b>" +
            esc(title(n.t)) +
            "</b></div>" +
            bt("Approve", "approve", n.i, "pill main") +
            bt("Return", "return", n.i, "pill") +
            '<button type=button class=quiet data-t="' +
            esc(n.t.id) +
            '">Details</button>'
        );
      drawSheet(b);
      measure();
    }
    // One task, opened. Its buttons are the drawer's own actions, so both places do exactly the same thing.
    function drawSheet(b) {
      let s = q(".sheet");
      const x =
        picked && picked !== "run" ? tickets.map((t, i) => ({ t, i })).find(x => x.t.id === picked) : null;
      const r = picked === "run" ? runNow() : null;
      if (!x && !r) {
        picked = "";
        if (s) s.remove();
        return;
      }
      const fresh = !s || s.dataset.for !== picked;
      if (!s) {
        s = document.createElement("aside");
        s.className = "sheet";
        s.tabIndex = -1;
        s.setAttribute("aria-label", "Task details");
        T.append(s);
      }
      let html = '<button type=button class=x data-t="" aria-label="Close details">×</button>';
      if (r) {
        const p = log.find(p => p.name === r.post);
        const k = roomOf(r);
        s.style.setProperty("--room", colors[k]);
        html +=
          "<div class=eye>" +
            esc(rooms[k]) +
            " · " +
            (live(r) ? "Running" : r.phase === "failed" ? "Stopped" : "Finished") +
            "</div><h3>" +
            esc(runTitle(r)) +
            "</h3><div class=when>Started " +
            clock(r.started) +
            "</div>" +
            (p ? "<div class=prose>" + richText(address(p.body).body) + "</div>" : "") +
            "<div class=acts>" +
            (p
              ? '<button type=button class="pill main" data-post="' +
                esc(p.name) +
                '">Open in Messages</button>'
              : "") +
            "</div>";
      } else {
        const { t, i } = x;
        const kind = t === b.cur ? "now" : t.s === "Done" ? "done" : answered(t) ? "back" : "";
        const acts = [];
        const brief = taskDetail(t);
        const shut = t.s === "Done";
        s.style.setProperty("--room", colors[t.r]);
        if (t.s === "Needs you") acts.push(["Approve", "approve", 1], ["Return", "return"]);
        else if (!shut)
          acts.push(
            kind === "back"
              ? ["Mark done", "done", 1]
              : t.posted
              ? ["View replies", "replies", 1]
              : ["Give to " + (t.team ? teamName(t) : names[t.a]), "sendtask", 1]
          );
        if (kind === "back") acts.push(["View replies", "replies"]);
        if (shut && t.posted) acts.push(["View replies", "replies", 1]);
        if (!shut) {
          if (!t.team && kind !== "now") {
            if (!t.posted) acts.push(["Work together", "together"]);
            acts.push(["Hand to " + names[nextSeat(t.a)], "handoff"]);
          }
          if (t.s !== "Needs you" && t.s !== "Approved") acts.push(["Needs me", "review"]);
          if (kind !== "back") acts.push(["Mark done", "done"]);
          acts.push([t.pin ? "Unpin" : "Pin", "pin"]);
        }
        html +=
          "<div class=eye>" +
            esc(rooms[t.r]) +
            " · " +
            stateWord(t, kind) +
            "</div><h3>" +
            esc(title(t)) +
            "</h3><div class=when>" +
            owner(t) +
            " · " +
            esc(fmt(t.time)) +
            "</div>" +
            (shut ? "" : "<div class=receipts>" + ticketReceipt(t) + "</div>") +
            (brief && brief !== t.t
              ? "<div class=prose>" + richText(t.team && t.body ? t.body : brief) + "</div>"
              : "") +
            "<div class=acts>" +
            acts.map(a => bt(esc(a[0]), a[1], i, "pill" + (a[2] ? " main" : ""))).join("") +
            "</div>";
      }
      s.dataset.for = picked;
      put(s, html);
      if (fresh) {
        s.classList.remove("in");
        void s.offsetWidth;
        s.classList.add("in");
        s.scrollTop = 0;
        s.focus({ preventScroll: true });
      }
    }
    q(".pr").onchange = e => {
      room = +e.target.value;
      paint();
    };
    q(".ow").onchange = e => {
      focusAgent = +e.target.value;
      paint();
    };
    q("input").oninput = e => {
      find = e.target.value;
      drawTasks();
    };
    const openDrawer = () => {
      const c = document.body.classList;
      if (c.contains("tuck") && !c.contains("floor-dock")) document.getElementById("floorEdge")?.click();
    };
    T.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.v) {
        needOnly = false;
        if (b.dataset.v !== "all") {
          mode = b.dataset.v;
          remember("tasks", mode);
        }
        drawTasks();
      } else if (b.dataset.t !== undefined) {
        const was = picked;
        picked = b.dataset.t === picked ? "" : b.dataset.t;
        drawTasks();
        if (!picked && was)
          T.querySelector('[data-t="' + CSS.escape(was) + '"]')?.focus({ preventScroll: true });
      } else if (b.dataset.post) {
        const p = log.find(p => p.name === b.dataset.post);
        if (p) {
          openThread(p.room, p.name);
          openDrawer();
        }
      }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && view === "tasks" && picked && seen()) {
        picked = "";
        drawTasks();
      }
    });

    // ---- The hologram and the light lines. One flat canvas: points, curves and particles are added as light. ----
    // The project shapes follow the ones on the floor (floor.js), with fewer points.
    const N = 4200;
    const g = pen.getContext("2d");
    let seed = 5;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const pick = l => l[Math.floor(rnd() * l.length)];
    const sgn = () => rnd() < .5 ? -1 : 1;
    const boxEdge = (w, h, d) => {
      const p = [sgn() * w, sgn() * h, sgn() * d];
      p[Math.floor(rnd() * 3)] *= rnd() * 2 - 1;
      return p;
    };
    const ball = (u, a, r) => {
      const s = Math.sqrt(1 - u * u) * r;
      return [s * Math.cos(a), u * r, s * Math.sin(a)];
    };
    const shapes = {
      "Studio"() {
        const u = rnd() * 2 - 1;
        const a = rnd() * tau;
        const s = Math.sqrt(1 - u * u);
        const x = Math.abs(s * Math.cos(a));
        const z = s * Math.sin(a);
        const f = 1 + .06 * Math.sin(x * 9 + z * 5) * Math.sin(z * 8 - u * 6);
        return [sgn() * (.1 + x * 1.25 * f), (u < 0 ? u * .9 : u * 1.25) * f, z * 1.75 * f];
      },
      "planet"(i) {
        const a = rnd() * tau;
        if (i % 5 === 0) return [Math.cos(a) * 2.25, Math.sin(a) * .5, Math.sin(a) * 2.2];
        return i % 3
            ? ball(Math.round((rnd() * 2 - 1) * 9) / 9.5, a, 1.45)
            : ball(rnd() * 2 - 1, Math.round(rnd() * 18) / 18 * tau, 1.45);
      },
      "gem"() {
        const on = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
        const k = Math.floor(rnd() * 8);
        const a = k / 8 * tau;
        const b = (k + 1) / 8 * tau;
        const edges = [
          [on(.95, 1, a), on(.95, 1, b)],
          [on(1.65, .35, a), on(1.65, .35, b)],
          [on(.95, 1, a), on(1.65, .35, a)],
          [on(1.65, .35, a), [0, -1.7, 0]],
          [on(1.65, .35, a), [0, -1.7, 0]]
        ];
        const [p0, p1] = edges[Math.floor(rnd() * 5)];
        const u = rnd();
        const at = p0.map((v, n) => v + (p1[n] - v) * u);
        return at;
      },
      "rocket"(i) {
        const a = rnd() * tau;
        let x;
        let y;
        let z;
        if (i % 5 === 0) {
          const side = Math.floor(rnd() * 4) / 4 * tau;
          const u = rnd();
          const r = .5 + u * .6;
          x = Math.cos(side) * r;
          y = -1.6 + rnd() * .95 * (1 - u * .6);
          z = Math.sin(side) * r;
        } else {
          const q = i % 3 ? Math.round(rnd() * 26) / 26 : rnd();
          const r =
            q < .55 ? .5 + .06 * Math.sin(q / .55 * Math.PI) : .5 * Math.cos((q - .55) / .45 * Math.PI / 2);
          x = Math.cos(a) * r;
          y = -1.4 + q * 3.3;
          z = Math.sin(a) * r;
        }
        return [x, y, z];
      },
      "city"(i) {
        const k = i % 23;
        const h = .5 + k * 7919 % 97 / 97 * 2.3 * (1 - Math.abs(k % 5 - 2) * .22);
        const e = boxEdge(.25, h / 2, .25);
        return [(k % 5 - 2) * .74 + e[0], e[1] + h / 2 - 1.5, (Math.floor(k / 5) - 2) * .7 + e[2]];
      },
      "track"(i) {
        const a = i % 9 === 0 ? 0 : rnd() * tau;
        const r =
          1.5 +
            .42 * Math.sin(a * 3 + .6) +
            .2 * Math.cos(a * 5) +
            (i % 9 === 0 ? (rnd() * 2 - 1) * .15 : i % 2 ? .15 : -.15);
        const z = Math.sin(a) * r * .95;
        return [Math.cos(a) * r * 1.12, .16 * Math.sin(a * 2) - z * .75, z * .65];
      },
      other(i) {
        return ball(1 - 2 * (i + .5) / N, i * 2.39996, 1.5);
      }
    };
    const made = {};
    const shape = r =>
      made[r] ||
        (made[r] = (() => {
          seed = 5;
          const f =
            (r ? shapes[["planet", "gem", "city", "track", "rocket"][(r - 1) % 5]] : shapes.Studio) ||
              shapes.other;
          const a = new Float32Array(N * 3);
          let lo = 9;
          let hi = -9;
          for (let i = 0; i < N; i++) {
            const p = f(i);
            a.set(p, i * 3);
            lo = Math.min(lo, p[1]);
            hi = Math.max(hi, p[1]);
          }
          a.lo = lo;
          a.hi = hi;
          return a;
        })());
    const lag = Float32Array.from({ length: N }, () => rnd());
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    let shown = -1;
    let from = null;
    let to = null;
    let blend = 1;
    let level = 1.2;
    let levelTo = 1.2;
    let busyK = 0;
    let busyTo = 0;
    let tint = [67, 232, 255];
    let tintTo = tint;
    let turn = .5;
    let lean = 0;
    let leanTo = 0;
    let time = 0;
    let lastT = 0;
    let going = false;
    let wires = [];
    let W = 0;
    let Hh = 0;
    let cx = 0;
    let cy = 0;
    let scale = 80;
    function builtTo(r, k) {
      const since = Date.parse(r.started);
      const n = saves.filter(s => s.r === k && s.at >= since).length;
      return r.step === 1 ? .12 : r.step === 3 ? .92 : Math.min(.86, .34 + n * .065);
    }
    function aim(r, lv, on) {
      levelTo = lv;
      busyTo = on ? 1 : 0;
      tintTo = rgb(colors[r]);
      if (shown !== r) {
        from = to || shape(r);
        to = shape(r);
        blend = shown < 0 ? 1 : 0;
        shown = r;
        if (blend === 1) tint = tintTo.slice();
      }
    }
    function measure() { // where the lines start and end. Offsets ignore the entrance movement.
      if (view !== "tasks" || mode !== "flow") return;
      W = flow.clientWidth;
      Hh = flow.clientHeight;
      if (!W) return;
      const d = Math.min(2, devicePixelRatio || 1);
      const h = innerWidth < 900 ? 300 : Hh;
      if (pen.width !== Math.round(W * d) || pen.height !== Math.round(h * d)) {
        pen.width = Math.round(W * d);
        pen.height = Math.round(h * d);
      }
      const mid = q(".mid");
      const room3 = innerWidth < 900 ? 280 : Math.max(120, mid.offsetTop);
      cx = mid.offsetLeft + mid.offsetWidth / 2;
      scale = Math.min(room3 / 4.7, mid.offsetWidth / 5.4);
      cy = room3 * .47;
      wires =
        innerWidth < 900
          ? []
          : [...flow.querySelectorAll(".it")].map((b, i) => {
            const c = b.parentElement;
            const n = b.lastElementChild;
            const out = c.classList.contains("fin");
            return {
              x: c.offsetLeft + b.offsetLeft + n.offsetLeft + 5.5,
              y: c.offsetTop + b.offsetTop + n.offsetTop + 5.5,
              out,
              c: rgb(getComputedStyle(b).getPropertyValue("--c").trim()),
              on: b.classList.contains("on"),
              ph: i * .37
            };
          });
      if (calm) requestAnimationFrame(() => frameDraw(0));
      else wake();
    }
    const seen = () =>
      view === "tasks" &&
        !T.hidden &&
        !document.hidden &&
        !document.body.classList.contains("home-on") &&
        !document.body.classList.contains("brain-full");
    const c4 = (c, a) =>
      "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a + ")";
    const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const bins = Array.from({ length: 8 }, () => new Float32Array(N * 3));
    const fill = new Int32Array(8);
    function frameDraw(dt) {
      if (!to || !W) return;
      const d = pen.width / W;
      const k = 1 - Math.exp(-dt * 3);
      time += dt;
      tint = tint.map((v, i) => v + (tintTo[i] - v) * (calm ? 1 : k));
      level += (levelTo - level) * (calm ? 1 : 1 - Math.exp(-dt * 1.2));
      busyK += (busyTo - busyK) * (calm ? 1 : k);
      lean += (leanTo - lean) * k;
      flash = Math.max(0, flash - dt * .9);
      if (blend < 1) blend = calm ? 1 : Math.min(1, blend + dt / 1.6);
      turn += dt * .22;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, W, pen.height / d);
      g.globalCompositeOperation = "lighter";
      const R = scale * 2;
      const aura = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.9);
      aura.addColorStop(0, c4(tint, .15 + .05 * busyK + .16 * flash));
      aura.addColorStop(1, c4(tint, 0));
      g.fillStyle = aura;
      g.fillRect(cx - R * 2, 0, R * 4, cy + R * 2);
      for (let i = 0; i < 3; i++) {
        const p = calm ? 0 : (time * .16 + i / 3) % 1;
        const rr = R * (.62 + i * .19);
        g.beginPath();
        g.ellipse(cx, cy + R * 1.06, rr, rr * .15, 0, 0, tau);
        g.lineWidth = 1.1;
        g.strokeStyle = c4(tint, .2 + .25 * busyK * (1 - p));
        g.stroke();
      }
      if (flash > 0) {
        const e = 1 - flash;
        g.beginPath();
        g.ellipse(cx, cy + R * 1.06, R * (.6 + e), R * (.6 + e) * .15, 0, 0, tau);
        g.lineWidth = 2;
        g.strokeStyle = c4(tint, flash);
        g.stroke();
      }
      for (const w of wires) { // curves run to the edge of the hologram, with light moving along them
        const ex = cx + (w.out ? 1 : -1) * R * 1.12;
        const dx = (ex - w.x) * .55;
        const x1 = w.x + dx;
        const x2 = ex - dx * .75;
        const a = w.on ? .95 : w.out ? .34 : .55;
        const l = g.createLinearGradient(w.x, 0, ex, 0);
        l.addColorStop(0, c4(w.c, a));
        l.addColorStop(1, c4(w.c, a * .3));
        g.beginPath();
        g.moveTo(w.x, w.y);
        g.bezierCurveTo(x1, w.y, x2, cy, ex, cy);
        g.strokeStyle = l;
        g.lineWidth = 1.4;
        g.stroke();
        g.lineWidth = 5;
        g.globalAlpha = .16;
        g.stroke();
        g.globalAlpha = 1;
        if (calm) continue;
        for (let n = 0; n < 4; n++) {
          let u = (time * (w.out ? .07 : .06 + .06 * busyK) + w.ph + n / 4) % 1;
          if (w.out) u = 1 - u;
          const v = 1 - u;
          const x = v * v * v * w.x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * ex;
          const y = v * v * v * w.y + 3 * v * v * u * w.y + 3 * v * u * u * cy + u * u * u * cy;
          const o = Math.min(1, 5 * u * v) * (w.out ? .6 : 1);
          for (const [s, f] of [[7, .13], [3.4, .3], [1.3, .95]]) {
            g.beginPath();
            g.arc(x, y, s, 0, tau);
            g.fillStyle = c4(s < 2 ? w.c.map(q => q + (255 - q) * .5) : w.c, o * f);
            g.fill();
          }
        }
      }
      const ang = turn + lean;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const st = Math.sin(.14);
      const ct = Math.cos(.14);
      const lo = to.lo;
      const tall = to.hi - to.lo;
      fill.fill(0);
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        let x = to[j];
        let y = to[j + 1];
        let z = to[j + 2];
        if (blend < 1) {
          const e = ease(Math.max(0, Math.min(1, blend * 1.5 - lag[i] * .5)));
          const p = 1 + Math.sin(e * Math.PI) * .3 * lag[i];
          x = (from[j] + (x - from[j]) * e) * p;
          y = (from[j + 1] + (y - from[j + 1]) * e) * p;
          z = (from[j + 2] + (z - from[j + 2]) * e) * p;
        }
        const over = (y - lo) / tall + (lag[i] - .5) * .05 - level;
        const raw = Math.max(0, Math.min(1, over * 12));
        let b = .5 + .3 * Math.sin(time * 1.5 + i * 12.99);
        if (raw > 0) {
          const s = raw * (.06 + .2 * lag[i]) * (1 + .5 * Math.sin(time * .9 + i));
          x *= 1 + s;
          z *= 1 + s;
          y += raw * (.05 + .16 * lag[i] * (1 + Math.sin(time * 1.1 + i * 2.1)));
          b *= 1 - raw * .68;
        }
        const seam = Math.max(0, 1 - Math.abs(over) * 26);
        b += seam * .9 + flash * .4;
        const X = x * ca - z * sa;
        const Z = x * sa + z * ca;
        const Y = y * ct - Z * st;
        const q3 = 7.5 / (7.5 - Z * ct);
        b *= .55 + .45 * (Z + 2) / 3.2;
        const n = Math.max(0, Math.min(7, Math.floor(b * 5.2)));
        const o = fill[n]++ * 3;
        bins[n][o] = cx + X * scale * q3;
        bins[n][o + 1] = cy - Y * scale * q3;
        bins[n][o + 2] = (1 + .5 * lag[i]) * q3 * Math.max(.85, scale / 95);
      }
      for (let n = 0; n < 8; n++) {
        const hot = n > 4 ? (n - 4) * .25 : 0;
        g.fillStyle = c4(tint.map(v => v + (255 - v) * hot), Math.min(1, .16 + n * .17));
        const a = bins[n];
        g.beginPath();
        for (let i = 0; i < fill[n]; i++) {
          const s = a[i * 3 + 2];
          g.rect(a[i * 3] - s / 2, a[i * 3 + 1] - s / 2, s, s);
        }
        g.fill();
      }
      if (level < 1.05) {
        const y = cy - (lo + tall * Math.max(0, level)) * scale;
        const l = g.createLinearGradient(cx - R * 1.15, 0, cx + R * 1.15, 0);
        l.addColorStop(0, c4(tint, 0));
        l.addColorStop(.5, "rgba(255,255,255,.8)");
        l.addColorStop(1, c4(tint, 0));
        g.fillStyle = l;
        g.fillRect(cx - R * 1.15, y, R * 2.3, 1);
        g.globalAlpha = .13;
        g.fillRect(cx - R * 1.15, y - 4, R * 2.3, 9);
        g.globalAlpha = 1;
      }
    }
    function tick(t) {
      if (!seen() || mode !== "flow") {
        going = false;
        lastT = 0;
        return;
      }
      requestAnimationFrame(tick);
      const dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016;
      lastT = t;
      frameDraw(dt);
    }
    function wake() {
      if (!calm && !going && seen() && mode === "flow") {
        going = true;
        lastT = 0;
        requestAnimationFrame(tick);
      }
    }
    flow.addEventListener("pointermove", e => {
      leanTo = (e.clientX / innerWidth - .5) * .9;
    });
    new ResizeObserver(() => {
      if (view === "tasks") drawTasks();
    }).observe(flow);
    setInterval(() => {
      if (seen()) {
        wake();
        drawTasks();
      }
    }, 2000); // keeps the minutes right and picks up again after another view

    // ---- History: one stream of light per project. Every dot is something that happened and opens below. ----
    H.innerHTML =
      '<div class=sTop><div><div class=eyebrow>History</div><h2>What happened, and when</h2></div><div class=pickers><input type=search aria-label="Search history" placeholder="Search history"><div class=seg role=group aria-label="Period"><button type=button data-p=1>Today</button><button type=button data-p=7>This week</button><button type=button data-p=0>Everything</button></div></div></div>' +
        '<div class=river tabindex=0 role=group aria-label="Timeline. Left and right arrows step through what happened. Plus and minus zoom."><canvas aria-hidden=true></canvas><div class=names></div><div class=tip hidden></div><button type=button class="quiet whole" data-whole hidden>Show it all</button></div><div class=told aria-live=polite></div>';
    const hq = s => H.querySelector(s);
    const river = hq(".river");
    const rc = hq(".river canvas");
    const rg = rc.getContext("2d");
    const tip = hq(".tip");
    let span = +(remember("past") || 1);
    let hr = null;
    let chosen = "";
    let full = false;
    let lanes = [];
    let all = [];
    let dots = [];
    let sparks = [];
    let t0 = 0;
    let t1 = 1;
    let base = [0, 1];
    let glide = null;
    let over = null;
    let rw = 0;
    let rh = 0;
    let hx = 0;
    let slide = null;
    let rt = 0;
    let rlast = 0;
    let ralive = false;
    let lineX = -1;
    const did = {
      create: "Added",
      team: "Started with both",
      post: "Started",
      done: "Done",
      review: "Marked for you",
      approve: "Approved",
      return: "Sent back",
      handoff: "Handed over"
    };
    const shade = (hex, a) =>
      "rgba(" + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join() + "," + a + ")";
    const hue = r => r >= 0 && /^#[0-9a-f]{6}$/i.test(colors[r]) ? colors[r] : "#6f9cc4";
    const at = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    function events() {
      const words = hq("input").value;
      return log
        .map(p => {
          const body = address(p.body).body;
          const line = strip(body.split("\n").find(l => l.trim()) || "");
          return {
            id: p.name,
            post: p.name,
            t: Date.parse(p.time),
            r: p.r,
            who: p.who === "owner" ? "OwnerName" : nice(p.who),
            title: line,
            body,
            where: roomsOffice[p.room]
          };
        })
        .concat(
          record.filter(e => did[e.op]).map((e, i) => ({
            id: "t" + e.time + (e.id || i),
            t: Date.parse(e.time),
            r: e.r,
            who: did[e.op],
            title: strip(e.title),
            body: "",
            task: e.id
          }))
        )
        .filter(e =>
          e.t > 0 &&
            !(e.r >= 0 && !visibleRoom(e.r)) &&
            (!words.trim() || matchText(words, [e.title, e.body, e.who, rooms[e.r] || ""])))
        .sort((a, b) => a.t - b.t);
    }
    // Today reaches back into last night, so it is never empty just after midnight.
    function range() {
      const now = Date.now();
      const day = new Date().setHours(0, 0, 0, 0);
      const first = all.length ? all[0].t : now - 6 * 36e5;
      const a = span === 1 ? Math.min(day, now - 8 * 36e5) : span === 7 ? day - 6 * 864e5 : first;
      const seenFrom = all.find(e => e.t >= a);
      const lo = Math.max(a, seenFrom ? seenFrom.t : a);
      const wide = Math.max(now - lo, 18e5);
      return [now - wide * 1.03, now + wide * .045];
    }
    const X = t => hx + (t - t0) / (t1 - t0) * (rw - hx - 26);
    const T_ = x => t0 + (x - hx) / (rw - hx - 26) * (t1 - t0);
    // A stream is a calm wave. It swells where a lot happened and narrows where nothing did.
    const wave = (l, x) =>
      l.y +
        Math.sin(x / 210 + l.k * 1.7 + rt * .1) * l.amp +
        Math.sin(x / 83 + l.k * 2.9 - rt * .16) * l.amp * .22;
    const swell = (l, x) => {
      const i = Math.max(0, Math.min(l.heat.length - 1.001, x / 12));
      const n = Math.floor(i);
      return l.heat[n] + (l.heat[n + 1] - l.heat[n]) * (i - n);
    };
    function layRiver() {
      const box = river.getBoundingClientRect();
      if (!box.width) return;
      const d = Math.min(2, devicePixelRatio || 1);
      rw = box.width;
      rh = box.height;
      hx = rw < 700 ? 12 : 148;
      river.classList.toggle("slim", rw < 700);
      if (rc.width !== Math.round(rw * d) || rc.height !== Math.round(rh * d)) {
        rc.width = Math.round(rw * d);
        rc.height = Math.round(rh * d);
      }
      rg.setTransform(d, 0, 0, d, 0, 0);
      const by = new Map();
      for (const e of all) {
        if (e.t < base[0] || hr !== null && e.r !== hr) continue;
        if (!by.has(e.r)) by.set(e.r, []);
        by.get(e.r).push(e);
      }
      const keys = [...by.keys()].sort((a, b) => a - b);
      const top = 46;
      const room_ = rh - top - 40;
      const gap = room_ / Math.max(1, keys.length);
      dots = [];
      lanes = keys.map((r, k) => ({
        r,
        k,
        list: by.get(r),
        hue: hue(r),
        y: top + gap * (k + .5),
        amp: Math.min(20, gap * .24),
        fat: Math.min(15, gap * .2),
        heat: new Array(Math.ceil(rw / 12) + 2).fill(0)
      }));
      for (const l of lanes) {
        for (const e of l.list) {
          const c = X(e.t) / 12;
          for (let i = Math.max(0, Math.floor(c - 9)); i < Math.min(l.heat.length, c + 9); i++)
            l.heat[i] += Math.exp(-((i - c) ** 2) / 14);
        }
        l.heat = l.heat.map(h => 1 - Math.exp(-h * .55));
        let last = null;
        for (const e of l.list) {
          const x = X(e.t);
          if (x < hx - 4 || x > rw - 10) continue;
          if (last && x - last.x0 < 17) {
            last.list.push(e);
            last.x = (last.x0 + x) / 2;
          } else {
            last = { l, list: [e], x, x0: x };
            dots.push(last);
          }
        }
      }
      const names_ = lanes.map(l =>
        '<button type=button data-lane=' +
          l.r +
          ' aria-pressed=' +
          (hr === l.r) +
          ' style="top:' +
          Math.round(wave(l, hx + 40)) +
          "px;--c:" +
          l.hue +
          '">' +
          esc(l.r >= 0 ? rooms[l.r] : "Everyone") +
          "</button>").join("");
      put(hq(".names"), names_);
      sparks = lanes.flatMap(l => {
        const n = 14 + Math.round(16 * Math.min(1, l.list.length / 12));
        return Array.from(
          { length: n },
          (_, i) => ({
            l,
            u: (i + Math.random()) / n,
            v: .014 + Math.random() * .03,
            s: Math.random() * tau,
            big: Math.random() < .22
          })
        );
      });
      hq("[data-whole]").hidden = Math.abs(t0 - base[0]) + Math.abs(t1 - base[1]) < 2000 && hr === null;
    }
    const aura = {};
    function glow(c) {
      if (aura[c]) return aura[c];
      const s = document.createElement("canvas");
      s.width = s.height = 128;
      const q = s.getContext("2d");
      const f = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      f.addColorStop(0, shade(c, .85));
      f.addColorStop(.16, shade(c, .42));
      f.addColorStop(.45, shade(c, .12));
      f.addColorStop(1, shade(c, 0));
      q.fillStyle = f;
      q.fillRect(0, 0, 128, 128);
      return aura[c] = s;
    }
    const shine = (c, x, y, r, a) => {
      rg.globalAlpha = Math.min(1, a);
      rg.drawImage(glow(c), x - r, y - r, r * 2, r * 2);
      rg.globalAlpha = 1;
    };
    const STEPS = [6e4, 3e5, 6e5, 9e5, 18e5, 36e5, 72e5, 108e5, 216e5, 432e5, 864e5, 1728e5, 6048e5, 12096e5,
      26784e5];
    function drawRiver(dt) {
      if (!rw) return;
      rt += dt;
      const g = rg;
      const now = Date.now();
      const nx = X(now);
      const end = Math.min(rw - 8, nx);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, rw, rh);
      const want = (t1 - t0) / Math.max(3, (rw - hx) / 130);
      const step = STEPS.find(s => s >= want) || STEPS[STEPS.length - 1];
      const zone = new Date(t0).getTimezoneOffset() * 6e4;
      g.font = "13px Bahnschrift,'Segoe UI',sans-serif";
      g.textAlign = "center";
      for (let t = Math.ceil((t0 - zone) / step) * step + zone; t < t1; t += step) {
        const x = X(t);
        if (x < hx + 14 || x > rw - 30 || Math.abs(x - nx) < 46) continue;
        const f = g.createLinearGradient(0, 20, 0, rh - 30);
        f.addColorStop(0, "rgba(120,190,240,0)");
        f.addColorStop(1, "rgba(120,190,240,.11)");
        g.fillStyle = f;
        g.fillRect(x, 20, 1, rh - 48);
        g.fillStyle = "#6d88a4";
        const d = new Date(t);
        g.fillText(
          step >= 864e5 || !d.getHours() && !d.getMinutes()
            ? d.toLocaleDateString([], { month: "short", day: "numeric" })
            : step >= 36e5
            ? d.toLocaleTimeString([], { hour: "numeric" })
            : at(t),
          x,
          rh - 9
        );
      }
      g.globalCompositeOperation = "lighter";
      const pick_ = dots.find(d => d.list.some(e => e.id === chosen));
      for (const l of lanes) {
        const quiet = pick_ && pick_.l !== l ? .62 : 1;
        const paintTo = (w, a, off) => {
          const f = g.createLinearGradient(hx, 0, end, 0);
          f.addColorStop(0, shade(l.hue, 0));
          f.addColorStop(.07, shade(l.hue, a * quiet));
          f.addColorStop(.9, shade(l.hue, a * quiet));
          f.addColorStop(1, shade(l.hue, a * 1.5 * quiet));
          g.strokeStyle = f;
          g.lineWidth = w;
          g.beginPath();
          for (let x = hx; x <= end; x += 7) {
            const y = wave(l, x) + (off ? off(x) : 0);
            x === hx ? g.moveTo(x, y) : g.lineTo(x, y);
          }
          g.stroke();
        };
        paintTo(l.fat * 2.6, .045);
        paintTo(l.fat * 1.2, .07);
        for (let s = 0; s < 8; s++) {
          const ph = s * 1.05;
          const sp = .32 + s * .05;
          paintTo(
            s % 3 ? .7 : 1,
            s % 3 ? .34 : .5,
            x =>
              Math.sin(x / (46 + s * 9) + ph * 2 - rt * sp) *
                (2 + l.fat * (.34 + swell(l, x)) * (.55 + s * .09))
          );
        }
        paintTo(1.5, .78);
        // what has not happened yet: a few faint dots past the line for now
        for (let i = 1; i < 6; i++) {
          const x = nx + i * 11;
          if (x < rw - 4) {
            g.fillStyle = shade(l.hue, .4 - i * .065);
            g.fillRect(x, wave(l, x) - .8, 1.6, 1.6);
          }
        }
      }
      for (const p of sparks) {
        p.u += p.v * dt;
        if (p.u > 1) p.u -= 1;
        const x = hx + p.u * (end - hx);
        const l = p.l;
        const y = wave(l, x) + Math.sin(x / 46 + p.s - rt * .32) * (1.4 + l.fat * (.2 + swell(l, x)) * .75);
        const a = Math.min(1, p.u * 9, (1 - p.u) * 20) * (.55 + swell(l, x) * .45);
        const f = g.createLinearGradient(x - (p.big ? 46 : 20), 0, x, 0);
        f.addColorStop(0, shade(l.hue, 0));
        f.addColorStop(1, "rgba(235,250,255," + a * .8 + ")");
        g.strokeStyle = f;
        g.lineWidth = p.big ? 1.7 : 1.1;
        g.beginPath();
        for (let i = 6; i >= 0; i--) {
          const q = x - i * (p.big ? 7.6 : 3.3);
          const yy = wave(l, q) + (y - wave(l, x));
          i === 6 ? g.moveTo(q, yy) : g.lineTo(q, yy);
        }
        g.stroke();
        shine(l.hue, x, y, p.big ? 17 : 9, a);
      }
      // now
      if (nx > hx && nx < rw) {
        const f = g.createLinearGradient(0, 14, 0, rh - 26);
        f.addColorStop(0, "rgba(150,240,255,.0)");
        f.addColorStop(.12, "rgba(150,240,255,.4)");
        f.addColorStop(1, "rgba(150,240,255,.06)");
        g.fillStyle = f;
        g.fillRect(nx, 14, 1, rh - 44);
        g.fillStyle = "#8feaff";
        g.fillText("Now", nx, rh - 9);
      }
      for (const d of dots) {
        const y = d.y = wave(d.l, d.x);
        const n = d.list.length;
        const on = d === pick_;
        const hot = d === over;
        const small = d.list.every(e => e.task);
        const r = (small ? 2.1 : 2.9) + Math.min(2.6, Math.log2(n) * .85);
        const pulse = on ? 1 + .1 * Math.sin(rt * 2.4) : 1;
        const dim = pick_ && !on && !hot ? .8 : 1;
        shine(d.l.hue, d.x, y, (on ? 72 : hot ? 50 : 20 + r * 6) * pulse, dim);
        if (on) shine("#ffffff", d.x, y, 26, .5);
        g.globalCompositeOperation = "source-over";
        g.fillStyle = "#060b16";
        g.beginPath();
        g.arc(d.x, y, r + (hot || on ? 4 : 2.6), 0, tau);
        g.fill();
        g.strokeStyle = d.l.hue;
        g.lineWidth = on || hot ? 1.8 : 1.3;
        g.stroke();
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(d.x, y, r * (hot || on ? 1.2 : 1), 0, tau);
        g.fill();
        g.globalCompositeOperation = "lighter";
        if (now - d.list[n - 1].t < 6e5) {
          const q = (rt * .45) % 1;
          g.strokeStyle = shade(d.l.hue, (1 - q) * .7);
          g.lineWidth = 1.2;
          g.beginPath();
          g.arc(d.x, y, r + 4 + q * 20, 0, tau);
          g.stroke();
        }
      }
      // the chosen moment: light runs down from its dot into the words below
      if (pick_) {
        lineX = lineX < 0 ? pick_.x : lineX + (pick_.x - lineX) * Math.min(1, dt * 11 || 1);
        const x = lineX;
        const y = pick_.y;
        const f = g.createLinearGradient(0, 24, 0, rh);
        f.addColorStop(0, "rgba(200,244,255,0)");
        f.addColorStop(Math.max(.02, Math.min(.98, y / rh)), "rgba(220,250,255,.85)");
        f.addColorStop(1, shade(pick_.l.hue, .5));
        g.fillStyle = f;
        g.fillRect(x - .6, 24, 1.2, rh - 24);
        const q = (rt * .5) % 1;
        shine(pick_.l.hue, x, y + (rh - y) * q, 12, Math.sin(q * Math.PI));
        g.globalCompositeOperation = "source-over";
        const e = pick_.list.find(e => e.id === chosen);
        g.font = "15px Bahnschrift,'Segoe UI',sans-serif";
        g.fillStyle = "#e2faff";
        const w = 52;
        g.fillText(
          (new Date(e.t).toDateString() === new Date().toDateString()
            ? ""
            : new Date(e.t).toLocaleDateString([], { month: "short", day: "numeric" }) + ", ") +
            at(e.t),
          Math.max(hx + w, Math.min(rw - w, x)),
          17
        );
      } else lineX = -1;
      g.globalCompositeOperation = "source-over";
    }
    const pastSeen = () =>
      view === "past" &&
        !H.hidden &&
        !document.hidden &&
        !document.body.classList.contains("home-on") &&
        !document.body.classList.contains("brain-full");
    function flowPast(t) {
      if (!pastSeen() || calm && !glide) {
        ralive = false;
        rlast = 0;
        return;
      }
      requestAnimationFrame(flowPast);
      const dt = rlast ? Math.min(.05, (t - rlast) / 1000) : .016;
      rlast = t;
      if (glide) {
        glide.u = Math.min(1, calm ? 1 : glide.u + dt * 2.2);
        const k = 1 - (1 - glide.u) ** 3;
        t0 = glide.a[0] + (glide.b[0] - glide.a[0]) * k;
        t1 = glide.a[1] + (glide.b[1] - glide.a[1]) * k;
        if (glide.u === 1) glide = null;
        layRiver();
      }
      drawRiver(calm ? 0 : dt);
    }
    function wakePast() {
      if (!ralive && pastSeen()) {
        ralive = true;
        rlast = 0;
        requestAnimationFrame(flowPast);
      }
      if (calm) drawRiver(0);
    }
    const aimAt = (a, b, soft = true) => {
      const wide = Math.max(12e4, Math.min(base[1] - base[0], b - a));
      a = Math.max(base[0], Math.min(base[1] - wide, a));
      b = a + wide;
      if (soft) glide = { a: [t0, to], b: [a, b], u: 0 };
      else {
        glide = null;
        t0 = a;
        t1 = b;
        layRiver();
      }
      wakePast();
    };
    // The words below the streams.
    const plainText = s => s
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^[#>\s]*[-*]?\s+/gm, "")
      .replace(/\*\*|`/g, "")
      .replace(/\s+/g, " ")
      .trim();
    function tellIt() {
      const e = all.find(e => e.id === chosen);
      const box = hq(".told");
      H.classList.toggle("reading", ! !e && full);
      if (!e)
        return put(
          box,
          "<div class=none>" +
            (all.length ? "Click a dot to see what happened." : "Nothing here for this choice.") +
            "</div>"
        );
      const c = hue(e.r);
      const stop = e.title.search(/[.!?](\s|$)/);
      const long = e.title.length > 92;
      const head =
        stop > 8 && stop < 92
          ? e.title.slice(0, stop)
          : long
          ? e.title.slice(0, 88).replace(/\s+\S*$/, "") + "…"
          : e.title.replace(/[.:]$/, "");
      const i = all.indexOf(e);
      const rest = plainText(e.body);
      const more = strip(rest);
      const said = more.startsWith(head) ? more.slice(head.length).replace(/^[.!?:\s]+/, "") : more;
      const files_ = [
        ...new Set(
          (e.body.match(/`[^`\n]{2,80}`/g) || []).map(s => s
            .slice(1, -1)
            .split(/[\\/]/)
            .pop()).filter(s => /^[\w .-]+\.(c?js|html|css|md|py|cpp|h|cs|go|json|png|mp4|glb|webp|exe|ini|bat|ps1)$/i.test(
            s
          ))
        )
      ].slice(0, 4);
      const t =
        e.task && tickets.some(t => t.id === e.task)
          ? e.task
          : (tickets.find(t => t.posted === e.post && e.post) || {}).id;
      put(
        box,
        '<div class=say style="--room:' +
          c +
          '"><div class=eye>' +
          (e.r >= 0 ? "<i>" + esc(rooms[e.r]) + "</i> · " : "") +
          esc(e.who) +
          " · " +
          at(e.t) +
          "</div><h3>" +
          esc(head) +
          "</h3>" +
          (full && e.body
            ? "<div class=prose>" + richText(e.body) + "</div>"
            : said
            ? "<p>" + esc(said.slice(0, 420)) + "</p>"
            : "") +
          "</div>" +
          (files_.length
            ? "<div class=side><div class=eyebrow>Files</div>" +
              files_.map(f => "<span>" + esc(f) + "</span>").join("") +
              "</div>"
            : "") +
          '<div class=side><div class=eyebrow>Go to</div>' +
          (e.body && said.length > 150
            ? "<button type=button data-full>" + (full ? "Show less" : "Read it all") + "</button>"
            : "") +
          (e.post ? '<button type=button data-post="' + esc(e.post) + '">Open the message</button>' : "") +
          (t ? '<button type=button data-k="' + esc(t) + '">Open the task</button>' : "") +
          (e.r >= 0 ? "<button type=button data-n=" + e.r + ">Open the notes</button>" : "") +
          "</div>" +
          '<div class=stepper><button type=button data-step=-1 aria-label="Earlier"' +
          (i ? "" : " disabled") +
          '>‹</button><button type=button data-step=1 aria-label="Later"' +
          (i < all.length - 1 ? "" : " disabled") +
          ">›</button></div>"
      );
    }
    function drawPast(fresh) {
      for (const b of H.querySelectorAll("[data-p]")) {
        b.classList.toggle("on", +b.dataset.p === span);
        b.setAttribute("aria-pressed", +b.dataset.p === span);
      }
      const list = events();
      const same = list.length === all.length && !fresh;
      const held = !fresh && (t0 !== base[0] || t1 !== base[1]);
      all = list;
      const r = range();
      if (!same || !held && r[1] - base[1] > 6e4) {
        const old = base;
        base = r;
        if (!held) {
          t0 = r[0];
          t1 = r[1];
        } else if (Math.abs(t1 - old[1]) < 2000) t1 = r[1];
      }
      const inside = all.filter(e => e.t >= base[0]);
      if (fresh || !all.some(e => e.id === chosen)) {
        const e =
          [...inside].reverse().find(e => e.body && e.who !== "OwnerName") || inside[inside.length - 1];
        chosen = e ? e.id : "";
        full = false;
      }
      tellIt();
      layRiver();
      wakePast();
    }
    function choose(e, look) {
      if (!e) return;
      chosen = e.id;
      full = false;
      if (hr !== null && e.r !== hr) hr = null;
      if (e.t < base[0]) {
        span = e.t < Date.now() - 6 * 864e5 ? 0 : 7;
        const id = e.id;
        drawPast(true);
        chosen = id;
      }
      if (look && (e.t < t0 || e.t > t1)) {
        const w = t1 - t0;
        aimAt(e.t - w / 2, e.t + w / 2);
      }
      tellIt();
      layRiver();
      wakePast();
    }
    const nearest = e => {
      const b = river.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      let best = null;
      let far = 24;
      for (const d of dots) {
        const q = Math.hypot(d.x - x, (d.y || d.l.y) - y);
        if (q < far) {
          far = q;
          best = d;
        }
      }
      return best;
    };
    river.addEventListener("pointermove", e => {
      if (slide) {
        const b = (e.clientX - slide.x) / (rw - hx - 26) * (slide.b - slide.a);
        if (Math.abs(e.clientX - slide.x) > 4) slide.moved = true;
        if (slide.moved) {
          tip.hidden = true;
          aimAt(slide.a - b, slide.b - b, false);
        }
        return;
      }
      over = e.target.closest("button") ? null : nearest(e);
      river.style.cursor = over ? "pointer" : t1 - t0 < base[1] - base[0] - 2000 ? "grab" : "";
      tip.hidden = !over;
      if (over) {
        const n = over.list.length;
        const l = over.list[n - 1];
        put(
          tip,
          "<b>" +
            esc(n > 1 ? n + " things here" : l.title.slice(0, 90)) +
            "</b><small>" +
            (n > 1 ? "Click to look closer" : esc(l.who) + " · " + at(l.t)) +
            "</small>"
        );
        tip.style.setProperty("--c", over.l.hue);
        const w = tip.offsetWidth;
        tip.style.left = Math.max(hx, Math.min(rw - w - 6, over.x - w / 2)) + "px";
        tip.style.top = (over.y > 110 ? over.y - tip.offsetHeight - 18 : over.y + 22) + "px";
      }
      if (calm) drawRiver(0);
    });
    river.addEventListener("pointerleave", () => {
      over = null;
      tip.hidden = true;
    });
    river.addEventListener("pointerdown", e => {
      if (e.button || e.target.closest("button")) return;
      slide = { x: e.clientX, a: t0, b: t1, moved: false, hit: nearest(e) };
      glide = null;
      river.setPointerCapture(e.pointerId);
    });
    river.addEventListener("pointercancel", () => {
      slide = null;
    });
    river.addEventListener("pointerup", () => {
      const s = slide;
      slide = null;
      if (!s || s.moved || !s.hit) return;
      const d = s.hit;
      const a = d.list[0].t;
      const b = d.list[d.list.length - 1].t;
      choose(d.list[d.list.length - 1]);
      if (d.list.length > 1 && t1 - t0 > 13e4) {
        const w = Math.max(3e5, Math.min((t1 - t0) / 4, (b - a) * 3 + 6e4));
        aimAt((a + b - w) / 2, (a + b + w) / 2);
        tip.hidden = true;
      }
    });
    river.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        const c = T_(Math.max(hx, e.clientX - river.getBoundingClientRect().left));
        const k = Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004);
        aimAt(c - (c - t0) * k, c + (t1 - c) * k, false);
      },
      { passive: false }
    );
    river.addEventListener("keydown", e => {
      const i = all.findIndex(x => x.id === chosen);
      const mid = (t0 + t1) / 2;
      const w = t1 - t0;
      if (e.key === "ArrowLeft") choose(all[i - 1], true);
      else if (e.key === "ArrowRight") choose(all[i + 1], true);
      else if (e.key === "+" || e.key === "=") aimAt(mid - w / 4, mid + w / 4);
      else if (e.key === "-") aimAt(mid - w, mid + w);
      else return;
      e.preventDefault();
    });
    hq("input").oninput = () => drawPast(true);
    new ResizeObserver(() => {
      if (view === "past") {
        layRiver();
        wakePast();
      }
    }).observe(river);
    document.addEventListener("visibilitychange", wakePast);
    H.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.p) {
        span = +b.dataset.p;
        remember("past", span);
        hr = null;
        drawPast(true);
      } else if ("whole" in b.dataset) {
        hr = null;
        layRiver();
        aimAt(base[0], base[1]);
      } else if (b.dataset.lane) {
        hr = hr === +b.dataset.lane ? null : +b.dataset.lane;
        layRiver();
        if (hr === +b.dataset.lane) {
          const l = all.filter(e => e.r === hr);
          choose(l[l.length - 1]);
        }
      } else if (b.dataset.step) choose(all[all.findIndex(e => e.id === chosen) + +b.dataset.step], true);
      else if ("full" in b.dataset) {
        full = !full;
        tellIt();
      } else if (b.dataset.n) library("notes", +b.dataset.n);
      else if (b.dataset.post) {
        const p = log.find(p => p.name === b.dataset.post);
        if (p) {
          openThread(p.room, p.name);
          openDrawer();
        }
      } else if (b.dataset.k) {
        const i = tickets.findIndex(t => t.id === b.dataset.k);
        i < 0 ? tell("That task is no longer on the board.") : action("ticket", i);
      }
    });

    // ---- New task ----
    const fresh = (() => {
      const NT = make("fresh", "New task");
      H.after(NT);
      NT.innerHTML =
        '<div class=mid><div class=eyebrow>New task</div><textarea class=what rows=1 maxlength=600 placeholder="What needs doing?" aria-label="What needs doing"></textarea><div class=beam></div><div class=ask1>Which project</div><div class=rooms role=radiogroup aria-label=Project></div><div class=ask1>Who takes it</div><div class=crew></div><textarea class=more maxlength=2000 placeholder="Outcome, limits and files that matter" aria-label=Details hidden></textarea><div class=go><button type=button class=start data-g=start>Start</button><button type=button class=quiet data-g=save>Save for later</button><button type=button class=quiet data-g=more>Add details</button><button type=button class=quiet data-g=back>Cancel</button></div><div class=note role=status></div></div><form class=voice><button type=button data-g=mic aria-label="Say the task">' +
          icon("dictate") +
          '</button><input maxlength=600 placeholder="Say it, and I fill this in for you" aria-label="Say or type the whole task"></form>';
      const nq = s => NT.querySelector(s);
      const what = nq(".what");
      const more = nq(".more");
      const line = nq(".voice input");
      const micBtn = nq("[data-g=mic]");
      const AWAY = {};
      const away = a => (AWAY[a] || 0) > Date.now();
      const backAt = a => new Date(AWAY[a]).toLocaleString([], { weekday: "long", hour: "numeric" }).replace(
        / (\d)/,
        ", $1"
      );
      let pickRoom = 0;
      let crew = new Set([1]);
      let ear = null;
      let came = "";
      let busyNew = false;
      const hint = t => {
        nq(".note").textContent =
          t ||
            ([...crew].filter(away).map(a =>
              names[a] + " is back " + backAt(a) + ". Save it for later, or choose someone else.")[0] ||
              (crew.size > 2
                ? crew.size + " agents each do a part, so this uses about " + (crew.size + 2) + " turns."
                : ""));
      };
      function fit() {
        what.classList.toggle("long", what.value.length > 58);
        what.style.height = "10px";
        what.style.height = Math.min(170, what.scrollHeight) + "px";
      }
      function drawNew(t) {
        NT.style.setProperty("--room", colors[pickRoom] || "#43e8ff");
        const list = rooms.map((n, i) => i).filter(visibleRoom);
        const box = nq(".rooms");
        const key = list.map(i => rooms[i] + colors[i]).join();
        if (box.dataset.key !== key) {
          box.dataset.key = key;
          box.innerHTML = list.map(i =>
            '<button type=button role=radio data-r="' +
              i +
              '" style="--c:' +
              colors[i] +
              '">' +
              esc(rooms[i]) +
              "</button>").join("");
        }
        box.querySelectorAll("button").forEach(b => {
          const on = +b.dataset.r === pickRoom;
          b.setAttribute("aria-checked", on);
          b.tabIndex = on ? 0 : -1;
        });
        if (!nq(".crew").firstChild)
          nq(".crew").innerHTML = [seated[1], seated[0], ...seated.slice(2)].map(a =>
            '<button type=button data-who="' +
              a +
              '" style="--c:' +
              tints[a] +
              '"><i aria-hidden=true>' +
              names[a][0] +
              "</i><span><b>" +
              names[a] +
              "</b><small></small></span></button>").join("");
        NT.querySelectorAll("[data-who]").forEach(b => {
          const a = +b.dataset.who;
          const g = signals && signals[a];
          b.setAttribute("aria-pressed", crew.has(a));
          b.querySelector("small").textContent =
            away(a)
              ? "Back " + backAt(a)
              : g && g.state === "Working"
              ? "Working, this one goes next"
              : "Ready now";
        });
        const none = !what.value.trim();
        nq("[data-g=start]").disabled = none || busyNew || [...crew].some(away);
        nq("[data-g=save]").disabled = none || busyNew;
        nq("[data-g=more]").textContent = more.hidden ? "Add details" : "Hide details";
        if (t !== null) hint(t);
      }
      // Finds the project and the person in a spoken sentence and leaves the rest as the task. Nothing starts from here.
      function fill(said) {
        let t = " " + said.trim().replace(/[.!\s]+$/, "") + " ";
        const plain = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "[^a-z0-9]*");
        t = t.replace(
          new RegExp(
            "^\\s*(hey |ok |okay )?(" +
              anyName +
              ")?[,\\s]*(please )?((make|add|create|start) (me )?)?(a |an )?(new )?task\\s*(to|for|:|,)?\\s+",
            "i"
          ),
          (m, a, b, c, d, e, f, g, h, i) => i && i.toLowerCase() === "for" ? " for " : " "
        );
        const who =
          /\b(everyone|everybody|all of you)\b/i.test(t)
            ? [...seated]
            : /\b(both|you two|together)\b/i.test(t) && namedIn(t).length < 2
            ? [0, 1]
            : namedIn(t).length
            ? namedIn(t)
            : null;
        const known = rooms
          .map((n, i) => [i, n])
          .filter(([i]) => visibleRoom(i))
          .flatMap(([i, n]) => {
            return [[i, n]];
          })
          .sort((a, b) => b[1].length - a[1].length);
        const hit = known.map(([i, n]) => [
          i,
          t.match(
            new RegExp(
              "\\b(?:(?:for|in|on|to)\\s+(?:the\\s+)?)?" + plain(n) + "(?:\\s+(?:project|room))?\\b",
              "i"
            )
          )
        ]).find(x => x[1]);
        if (hit) {
          pickRoom = hit[0];
          const m = hit[1][0];
          if (
            /^(for|in|on)\s/i.test(m) &&
            (hit[1].index < 2 ||
              new RegExp("[\\s,.]*$").test(t.slice(hit[1].index + m.length)) &&
                t.slice(hit[1].index + m.length).trim().length < 1)
          )
            t = t.replace(m, " ");
        }
        if (who) {
          crew = new Set(who);
          t = t.replace(
            new RegExp(
              "[,.]?\\s*\\b(and )?(give|hand|assign|send) (it|this|that) to (both|everyone|" +
                anyName +
                ")((,| and|, and) " +
                anyName +
                ")*( of you)?\\b",
              "i"
            ),
            " "
          ).replace(
            new RegExp(
              "^\\s*(have|ask|tell|get|let) (both( of you)?|everyone|" +
                anyName +
                "((,| and|, and) " +
                anyName +
                ")*) (to )?",
              "i"
            ),
            " "
          );
        }
        t = t.replace(/\s+/g, " ").replace(/^[\s,.:]+|[\s,]+$/g, "");
        if (t) what.value = t[0].toUpperCase() + t.slice(1);
        fit();
        drawNew();
        hint(
          !t ? "Tell me what needs doing too." : [...crew].some(away) ? "" : "Check it, then press Start."
        );
      }
      function hear() {
        if (ear) {
          const e = ear;
          ear = null;
          micBtn.classList.remove("live");
          try {
            e.stop();
          } catch {}
          return;
        }
        const V = window.OfficeVoice;
        if (!V || !V.supported.listen)
          return hint("This browser has no dictation. Press Windows + H to dictate here.");
        try {
          if (!localStorage.getItem("home:mic")) {
            localStorage.setItem("home:mic", "1");
            return hint(
              "Your browser may send audio to its speech service. Tap the microphone again to start."
            );
          }
        } catch {}
        if (call || mic) endVoice("Microphone stopped.");
        line.value = "";
        let heard = "";
        let done = false;
        const token = {};
        ear = token;
        micBtn.classList.add("live");
        hint("Listening. Tap the microphone when you are done.");
        const end = t => {
          if (done) return;
          done = true;
          if (ear === token) ear = null;
          micBtn.classList.remove("live");
          if (view !== "new") return;
          if (heard.trim()) {
            line.value = "";
            fill(heard);
          } else hint(t || "I heard nothing. Check your microphone with Mic check.");
        };
        const rec = V.listen({
          onText(t) {
            heard = t;
            if (!done) line.value = t;
          },
          onState() {},
          onError(e) {
            end(V.explain ? V.explain(e) : "The microphone stopped.");
          },
          onEnd() {
            end();
          }
        });
        token.stop = () => {
          rec.stop();
          setTimeout(end, 700);
        };
      }
      async function saveNew(start) {
        const title = what.value.trim();
        const extra = more.value.trim();
        if (!title || busyNew) return;
        busyNew = true;
        drawNew("Saving…");
        // A long sentence becomes a short name, and all of it stays in the details.
        const cut = title.length > 120 ? title.slice(0, 117).replace(/\s+\S*$/, "") + "…" : title;
        const brief = [title === cut ? "" : title, extra].filter(Boolean).join("\n\n").slice(0, 2000);
        const both = crew.size > 1;
        const a = [...crew][0];
        let id = "";
        try {
          if (start && both)
            id = (await api("task", {
              op: "team",
              who: [...crew].sort((x, y) => x - y),
              r: pickRoom,
              brief: title + (extra ? "\n\n" + extra : "")
            })).result.id;
          else {
            const made = (await api("task", { op: "create", title: cut, brief, r: pickRoom, a })).result;
            id = made.id;
            if (start) await api("task", { id, version: made.version, op: "post" });
          }
          what.value = more.value = "";
          more.hidden = true;
          came = "";
        } catch (e) {
          busyNew = false;
          if (id) {
            what.value = "";
            await sync().catch(() => {});
            tell("Saved, but it did not start: " + e.message);
            action("taskscreen");
            return;
          }
          drawNew(e.message);
          return;
        }
        busyNew = false;
        await sync().catch(() => {});
        const i = tickets.findIndex(t => t.id === id);
        i >= 0 && !start ? action("ticket", i) : action("taskscreen");
        tell(
          start
            ? (both
              ? [...crew].map(i => names[i]).join(", ").replace(/, ([^,]*)$/, " and $1") + " have it."
              : names[a] + " has it.")
            : both
            ? "Saved. Press Work together on it when you are ready."
            : "Saved. Nothing starts until you give it to someone."
        );
      }
      what.addEventListener("input", () => {
        fit();
        drawNew();
      });
      what.addEventListener("keydown", e => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          nq("[data-g=start]").focus();
        }
      });
      nq(".voice").addEventListener("submit", e => {
        e.preventDefault();
        if (ear) return hear();
        if (line.value.trim()) {
          fill(line.value);
          line.value = "";
        }
      });
      nq(".rooms").addEventListener("keydown", e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const l = [...nq(".rooms").children];
        const b = l[(l.findIndex(b => +b.dataset.r === pickRoom) + d + l.length) % l.length];
        pickRoom = +b.dataset.r;
        drawNew();
        b.focus();
      });
      NT.addEventListener("click", e => {
        const b = e.target.closest("button");
        if (!b) return;
        e.stopPropagation();
        const g = b.dataset.g;
        if (b.dataset.r) {
          pickRoom = +b.dataset.r;
          drawNew();
        } else if (b.dataset.who) {
          const a = +b.dataset.who;
          crew.has(a) && crew.size > 1
            ? crew.delete(a)
            : crew.has(a)
            ? 0
            : away(a) || [...crew].some(away)
            ? crew = new Set([a])
            : crew.add(a);
          drawNew();
        } else if (g === "mic") hear();
        else if (g === "start") saveNew(true);
        else if (g === "save") saveNew(false);
        else if (g === "more") {
          more.hidden = !more.hidden;
          drawNew();
          if (!more.hidden) more.focus();
        } else if (g === "back") leaveNew();
      });
      function leaveNew() {
        if (ear) hear();
        if (came === "tasks" || came === "past") open(came);
        else if (came === "library") library("library");
        else returnFloor();
      }
      document.addEventListener("keydown", e => {
        if (e.key !== "Escape" || view !== "new" || dlg.open || document.body.matches(".home-on,.brain-full"))
          return;
        e.preventDefault();
        ear ? hear() : leaveNew();
      });
      function openNew() {
        if (view !== "new") {
          came = view || (lib.hidden ? "" : "library");
          if (!what.value.trim()) {
            const r = current();
            pickRoom = visibleRoom(r) ? r : 0;
            crew = new Set([focusAgent === 0 && !away(0) ? 0 : 1]);
          }
        }
        open("new");
        fit();
        drawNew();
        setTimeout(() => what.focus({ preventScroll: true }), 40);
      }
      return {
        el: NT,
        open: openNew,
        draw: drawNew,
        stop() {
          if (ear) hear();
        }
      };
    })();

    // ---- Coming and going ----
    const rail = document.getElementById("rail");
    const railTasks = rail.querySelector("[data-a=work]");
    const railPast = rail.querySelector("[data-a=history]");
    railTasks.dataset.a = "taskscreen"; // its own name, so the drawer does not answer to it
    function open(v) {
      if (dlg.open) dlg.close();
      if (view !== v) picked = "";
      view = v;
      libMode = "";
      lib.hidden = true;
      stageBox.hidden = true;
      T.hidden = v !== "tasks";
      H.hidden = v !== "past";
      fresh.el.hidden = v !== "new";
      paint();
      if (v === "past") {
        drawPast(true);
        river.focus({ preventScroll: true });
      }
    }
    function shut() {
      if (!view) return;
      view = "";
      picked = "";
      T.hidden = H.hidden = fresh.el.hidden = true;
      fresh.stop();
    }
    const mark = () => {
      railTasks.classList.toggle("on", view === "tasks" || view === "new");
      railPast.classList.toggle("on", view === "past");
      if (view) {
        rail.querySelector("[data-a=home]").classList.remove("on");
        document.querySelector("h1").textContent =
          view === "tasks" ? "Tasks" : view === "new" ? "New task" : "History";
      }
    };
    const side0 = side;
    side = function () {
      const r = side0.apply(this, arguments);
      mark();
      return r;
    };
    const floor0 = returnFloor;
    returnFloor = function () {
      shut();
      return floor0.apply(this, arguments);
    };
    const library0 = library;
    library = function (m, r = current()) {
      if (visibleRoom(r)) shut();
      return library0.apply(this, arguments);
    };
    const paint0 = paint;
    paint = function () {
      const r = paint0.apply(this, arguments);
      if (view === "tasks") drawTasks();
      else if (view === "past") drawPast();
      else if (view === "new") fresh.draw(null);
      return r;
    };
    const action0 = action;
    action = function (a, i, b) {
      const drawer = b && b.closest && b.closest("#dock");
      if (a === "taskscreen" || a === "work" && !drawer) {
        room = -1;
        focusAgent = -1;
        needOnly = false;
        return open("tasks");
      }
      if (a === "history") return open("past");
      if (a === "approvals") {
        room = -1;
        focusAgent = -1;
        mode = "list";
        needOnly = true;
        return open("tasks");
      }
      if (a === "owned") {
        room = -1;
        focusAgent = +i;
        needOnly = false;
        mode = "list";
        return open("tasks");
      }
      if (a === "ticket" && !drawer) {
        const t = tickets[i];
        if (!t) return;
        if (!visibleRoom(t.r)) return tell("Restore the archived project to view this task.");
        room = -1;
        focusAgent = -1;
        needOnly = false;
        open("tasks");
        picked = t.id;
        return drawTasks();
      }
      const out = action0.apply(this, arguments);
      if (
        (a === "replies" || a === "together" || a === "postview" || a === "direct" || a === "prepare") &&
        !document.body.classList.contains("brain-full")
      )
        openDrawer();
      return out;
    };
    // Over the full-screen brain the small form stays, because this screen would be hidden behind it.
    const form0 = form;
    form = function () {
      if (!document.body.matches(".home-on,.brain-full")) return fresh.open();
      form0.apply(this, arguments);
    };
    const back = document.querySelector("#brain [data-b=close]");
    if (back)
      back.textContent = "Close"; // it returns to whichever screen was open before
    window.StudioScreens = {
      open,
      get view() {
        return view;
      },
      frame: frameDraw
    };
  });
})();
