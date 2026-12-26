// The shared look of every screen, the project notes page, the borderless window and the message list.
(function () {
  "use strict";
  const css = document.createElement("style");
  css.textContent = `
:root { --led:#43e8ff; --led2:#b06bff; --hot:#ff4fd8 }
body {
  background:radial-gradient(ellipse at 18% -10%,#2a1257aa,transparent 46%),radial-gradient(ellipse at 88% 108%,#063e5caa,transparent 50%),#04060d;
  --edge:#1c2f49
}
header { position:relative; background:linear-gradient(90deg,#0a1024,#070b16 60%,#0c0a20); border-bottom:0 }
header:after {
  content:"";
  position:absolute;
  left:0;
  right:0;
  bottom:0;
  height:2px;
  background:linear-gradient(90deg,var(--led),var(--led2) 45%,var(--hot) 70%,var(--led));
  background-size:220% 100%;
  box-shadow:0 0 14px #43e8ff88,0 0 30px #b06bff55;
  animation:ledrun 14s linear infinite
}
@keyframes ledrun {
  to { background-position:220% 0 }
}
h1 { letter-spacing:.2px; text-shadow:0 0 22px #43e8ff55 }
.eyebrow,#sceneTitle { color:#6fdcf5; text-shadow:0 0 10px #43e8ff66 }
/* panels: a lit edge that fades from cyan to violet */
#floorPanel,#dock,dialog {
  border:1px solid transparent!important;
  background:linear-gradient(#0a1120,#080d19) padding-box,linear-gradient(135deg,#43e8ffcc,#43e8ff22 26%,#b06bff22 70%,#b06bffbb) border-box!important;
  box-shadow:0 0 26px #43e8ff1c,0 0 60px #b06bff12,inset 0 0 40px #43e8ff08!important
}
dialog[open] { animation:popin .32s cubic-bezier(.2,.8,.2,1) }
dialog::backdrop { background:#02040bcc; animation:fadein .3s }
@keyframes popin {
  from { opacity:0; transform:translateY(14px) scale(.975) }
}
@keyframes fadein {
  from { opacity:0 }
}
button,.card,.label,input,select,textarea,.option {
  transition:background .22s,color .22s,border-color .22s,box-shadow .22s,transform .22s,opacity .22s,filter .22s!important
}
/* rail */
#rail button { border:1px solid transparent }
#rail button:hover { background:#43e8ff12; transform:translateX(3px) }
#rail button.on {
  background:linear-gradient(90deg,#43e8ff2b,transparent);
  box-shadow:inset 3px 0 var(--led),-6px 0 16px -6px var(--led);
  color:#d9fbff;
  text-shadow:0 0 12px #43e8ff88
}
#rail .dot,.label .dot,.dot { box-shadow:0 0 6px var(--t),0 0 14px var(--t) }
#recent { display:none!important }
#roomlist .right[data-zero] { opacity:0 }
.roomGroup {
  display:flex;
  align-items:center;
  gap:8px;
  padding:14px 11px 5px;
  font:400 12px Bahnschrift,'Segoe UI',sans-serif;
  letter-spacing:.8px;
  color:#7fa3c4;
  cursor:pointer
}
.roomGroup span { margin-left:auto; color:#5f7f9d }
.roomGroup:before {
  content:"";
  width:5px;
  height:5px;
  border:solid #5f8fb0;
  border-width:0 1.5px 1.5px 0;
  transform:rotate(-45deg);
  transition:transform .2s
}
.roomGroup[aria-expanded=true]:before { transform:rotate(45deg) }
.roomGroup:hover { color:#dffbff }
/* buttons and fields */
button.primary,#cmd .go {
  background:linear-gradient(115deg,#6ff7ee,#43c9ff 55%,#8f9bff)!important;
  color:#04101d!important;
  box-shadow:0 0 18px #43e8ff66,inset 0 1px #ffffff88
}
button.primary:hover,#cmd .go:hover {
  box-shadow:0 0 30px #43e8ffaa,inset 0 1px #ffffffaa;
  transform:translateY(-1px)
}
button.light:hover { border-color:var(--led); box-shadow:0 0 14px #43e8ff44 }
input:focus,select:focus,textarea:focus {
  border-color:var(--led);
  box-shadow:0 0 0 1px #43e8ff55,0 0 16px #43e8ff33;
  outline:none
}
#cmd form { border-color:#43e8ff99; box-shadow:0 0 22px #43e8ff2e,inset 0 0 18px #43e8ff10 }
#cmd form:focus-within { box-shadow:0 0 38px #43e8ff66,inset 0 0 22px #43e8ff1a }
#cmd .cmdhint {
  opacity:0;
  height:0;
  min-height:0;
  margin:0;
  overflow:hidden;
  transition:opacity .25s,height .25s
}
#cmd:focus-within .cmdhint,#cmd:hover .cmdhint { opacity:1; height:17px }
/* tasks and messages */
#switch .on,#taskTabs .on { color:#c4faff; text-shadow:0 0 12px #43e8ff99 }
#switch .on { box-shadow:inset 0 0 0 1px #43e8ff88,0 0 16px #43e8ff33 }
#taskTabs .on {
  background:linear-gradient(transparent,#43e8ff1f);
  box-shadow:inset 0 -2px var(--led),0 8px 14px -8px var(--led)
}
#dock .card,#chatlog article { background:linear-gradient(120deg,#101b30,#0b1322); border-color:#1d3350 }
#dock .card {
  box-shadow:inset 3px 0 var(--project,var(--led)),inset 18px 0 26px -20px var(--project,var(--led))
}
#dock .card:hover,#chatlog article:hover {
  border-color:color-mix(in srgb,var(--project,var(--led)) 60%,#1d3350);
  transform:translateY(-1px)
}
#dock .card.needs { box-shadow:inset 3px 0 #ffb347,0 0 18px #ffb34726 }
.recap .option { border-bottom-color:#16263d }
.recap .option:hover { background:#43e8ff10; box-shadow:inset 2px 0 var(--led) }
#queue .recap .option small,.byline time { opacity:.45 }
#queue .recap .option:hover small,article:hover .byline time { opacity:1 }
#queue .recap .excerpt { -webkit-line-clamp:1!important }
#dock .empty { border-color:#43e8ff33 }
.badge { border:1px solid color-mix(in srgb,currentColor 35%,transparent) }
.cool { box-shadow:0 0 12px #46ebcc33 }
/* teammates */
#floorPanel #agents button {
  background:linear-gradient(105deg,color-mix(in srgb,var(--accent) 15%,#0b1322),#0a1120 70%);
  border-color:color-mix(in srgb,var(--accent) 45%,#12203a);
  box-shadow:inset 3px 0 var(--accent),0 0 18px color-mix(in srgb,var(--accent) 14%,transparent)
}
#floorPanel #agents button:hover {
  box-shadow:inset 3px 0 var(--accent),0 0 30px color-mix(in srgb,var(--accent) 40%,transparent)
}
#agents .person b { text-shadow:0 0 14px color-mix(in srgb,var(--accent) 60%,transparent) }
#agents .person small+small { opacity:0; max-height:0; transition:opacity .25s,max-height .25s }
#agents button:hover .person small+small { opacity:1; max-height:20px }
/* floor */
.label {
  border-color:color-mix(in srgb,var(--t,#43e8ff) 55%,#16263d);
  background:#070e1be0;
  box-shadow:0 0 14px color-mix(in srgb,var(--t,#43e8ff) 28%,transparent)
}
#labels .label {
  white-space:normal;
  line-height:1.15;
  text-align:center;
  font-size:11.5px;
  overflow:visible;
  text-overflow:clip;
  letter-spacing:.2px
}
#labels .label .dot { display:none }
.label:hover { box-shadow:0 0 26px color-mix(in srgb,var(--t,#43e8ff) 65%,transparent) }
.hint { opacity:0; transition:opacity .3s }
#stage:hover .hint { opacity:1 }
footer { opacity:.5; transition:opacity .25s }
footer:hover { opacity:1 }
/* the brain and the run bar pick up the same edge */
#runbar { border-color:#43e8ff77!important; box-shadow:0 0 24px #43e8ff33,inset 0 0 18px #43e8ff14!important }
#library,#queue,#thread,#brain { --in:viewin .42s cubic-bezier(.2,.8,.2,1) }
.viewin { animation:viewin .42s cubic-bezier(.2,.8,.2,1) }
@keyframes viewin {
  from { opacity:0; transform:translateY(12px) }
}
/* type: Bahnschrift ships with Windows */
h1,
h2,
h3,
.eyebrow,
#sceneTitle,
#rail button,
.label,
#tracking button,
#agents b,
#switch button,
#taskTabs button,
.primary,
.byline b,
#runbar,
#brain .bt.big {
  font-family:Bahnschrift,'Segoe UI Variable','Segoe UI',sans-serif!important;
  letter-spacing:.4px
}
h1 { font-size:24px; letter-spacing:.3px; font-weight:500 }
#rail button { font-size:14.5px }
/* the floor glows */
#stage canvas { filter:saturate(1.35) contrast(1.07) brightness(1.1) }
#stage:before { background:none!important }
.reticle { display:none }
#sceneTitle { top:22px; left:26px }
#stage .tools { bottom:24px; right:24px }
/* less on screen until you point at it */
#queue .recap[data-dup] { display:none }
#chatlog button.capture { opacity:0; margin-top:-22px }
#chatlog article:hover button.capture,#chatlog button.capture:focus { opacity:1 }
#msg,#msg:focus { border:0!important; box-shadow:none!important; resize:none }
#delivery { opacity:.55 }
/* ---- One standard for every screen, taken from the home screen: near-black navy, hairline edges,
   one light at a time, larger type, and controls that stay quiet until you need them. ---- */
body { background:radial-gradient(ellipse at 50% -20%,#0c2036 0,transparent 55%),#050914 }
header { background:none }
header:after {
  height:1px;
  background:linear-gradient(90deg,transparent,var(--led) 18%,var(--led) 82%,transparent);
  background-size:auto;
  opacity:.55;
  box-shadow:0 0 12px #43e8ff66;
  animation:none
}
header button,header .light { background:none!important; border-color:transparent!important }
header button:hover { color:#dffbff; text-shadow:0 0 14px #43e8ff }
#floorPanel,#dock,dialog {
  background:#070d19!important;
  border:1px solid #43e8ff2e!important;
  box-shadow:0 18px 70px #000a!important
}
#floorPanel { border-radius:18px }
dialog { border-radius:20px!important; font-size:15.5px }
dialog:not(.ws) { padding:26px 30px!important; width:min(860px,94vw)!important; max-width:none!important }
dialog h2 { font-size:24px; font-weight:500 }
dialog label { color:#9fbad6; font-size:14px; font-weight:500 }
dialog input,dialog select,dialog textarea { font-size:16px!important; font-family:inherit!important }
dialog [data-a=close] {
  border-color:transparent!important;
  background:none!important;
  font-size:24px;
  line-height:1;
  color:#8fb0cf;
  box-shadow:none
}
dialog [data-a=close]:hover { color:#fff; text-shadow:0 0 14px #43e8ff }
dialog::backdrop { background:#03060ee0; backdrop-filter:blur(6px) }
button.primary,#cmd .go { background:#6df0ff!important; box-shadow:0 0 20px #43e8ff4d }
button.primary:hover,#cmd .go:hover { background:#a6f7ff!important; box-shadow:0 0 32px #43e8ff99 }
/* tasks: one line of color, plenty of air */
#dock { padding:18px 18px 14px!important }
#dock h2 { font-size:19px; font-weight:500 }
#dock .card {
  background:none!important;
  border:0!important;
  border-radius:0!important;
  box-shadow:none!important;
  border-left:2px solid var(--project,var(--led))!important;
  padding:4px 6px 6px 16px!important;
  margin:0 0 22px!important;
  transform:none!important
}
#dock .card:hover {
  background:linear-gradient(90deg,color-mix(in srgb,var(--project,var(--led)) 14%,transparent),transparent)!important
}
#dock .card h3,#dock .card>b { font-size:17px; font-weight:500 }
#dock .card button.primary {
  background:none!important;
  color:#a8f3ff!important;
  border:1px solid #43e8ff66!important;
  box-shadow:none
}
#dock .card button.primary:hover { background:#43e8ff1f!important; box-shadow:0 0 18px #43e8ff55 }
/* messages: the author's color marks the line, not a box */
#chatlog article {
  background:none!important;
  border:0!important;
  border-radius:0!important;
  border-left:2px solid var(--accent,#43e8ff)!important;
  padding:2px 6px 4px 15px!important;
  margin:0 0 20px!important;
  transform:none!important
}
#chatlog .prose { font-size:15.5px; line-height:1.5 }
#chatlog .prose .tagline { margin:3px 0 0; font-size:12.5px; color:#7f9dbc }
#chatlog .dest { border:0; background:none; color:#7f9dbc; padding:0 }
#compose { background:#0a1424; border:1px solid #43e8ff3d!important; border-radius:16px }
#compose:focus-within { border-color:var(--led)!important; box-shadow:0 0 22px #43e8ff33 }
/* notes in the pop-up: the same cards as the notes screen */
dialog #log:has(>[data-a=note]) {
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(230px,1fr));
  gap:12px;
  margin-top:14px;
  max-height:none
}
dialog #log>.option[data-a=note] {
  margin:0;
  border:1px solid #1b3049;
  border-radius:14px;
  padding:15px 16px;
  background:#0a1424;
  font:500 16px Bahnschrift,'Segoe UI',sans-serif;
  text-align:left;
  min-height:96px
}
dialog #log>.option[data-a=note]:hover {
  border-color:var(--room,#43e8ff);
  box-shadow:0 0 24px color-mix(in srgb,var(--room,#43e8ff) 30%,transparent);
  transform:translateY(-2px)
}
dialog #log>.option[data-a=note] small {
  font:400 13.5px/1.45 'Segoe UI',sans-serif;
  color:#93adc9;
  margin-top:7px;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden
}
dialog #log .line {
  border:0!important;
  border-left:2px solid #43e8ff55!important;
  padding:0 0 0 15px!important;
  margin:0 0 18px!important
}
dialog #log .line small { color:#7f9dbc }
/* projects: a clean list, tools appear on the row you are on */
#wsProjects .btn.main { background:#6df0ff!important; color:#04101d!important }
#wsProjects { width:min(760px,94vw)!important }
#wsProjects .body { padding:8px 26px 24px }
#wsProjects .top { padding:22px 26px 12px; border:0 }
#wsProjects .top b { font:500 24px Bahnschrift,'Segoe UI',sans-serif }
#wsProjects form[data-i] {
  background:none;
  border:0;
  border-bottom:1px solid #14243a;
  border-radius:0;
  padding:9px 4px;
  margin:0
}
#wsProjects form[data-i]:hover { background:linear-gradient(90deg,#43e8ff12,transparent) }
#wsProjects form[data-i] input[name=name] {
  background:none;
  border-color:transparent;
  font:500 17px Bahnschrift,'Segoe UI',sans-serif
}
#wsProjects form[data-i] input[name=name]:focus { background:#0a1424; border-color:var(--led) }
#wsProjects form[data-i] input[type=color] {
  width:26px;
  height:26px;
  padding:0;
  border:0;
  border-radius:50%;
  overflow:hidden;
  background:none;
  cursor:pointer
}
#wsProjects input[type=color]::-webkit-color-swatch-wrapper { padding:0 }
#wsProjects input[type=color]::-webkit-color-swatch { border:0; border-radius:50% }
@media(hover:hover) {
  #wsProjects form[data-i] .btn { opacity:0 }
  #wsProjects form[data-i]:hover .btn,#wsProjects form[data-i]:focus-within .btn { opacity:1 }
}
@media(prefers-reduced-motion:reduce) {
  header:after,.viewin,dialog[open] { animation:none }
}
`;
  document.head.append(css);

  // Views fade up when they appear.
  const enter = el => {
    el.classList.remove("viewin");
    void el.offsetWidth;
    el.classList.add("viewin");
  };
  const watch = new MutationObserver(list => {
    for (const m of list) if (m.oldValue !== null && !m.target.hidden) enter(m.target);
  });
  const follow = () => {
    for (const id of ["queue", "thread", "library"]) {
      const el = document.getElementById(id);
      if (el && !el.dataset.look) {
        el.dataset.look = "1";
        watch.observe(el, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true });
      }
    }
  };
  // A project with nothing open shows no number.
  const quiet = () => {
    for (const n of document.querySelectorAll("#roomlist .right"))
      n.toggleAttribute("data-zero", n.textContent.trim() === "0");
  };
  // Completed tasks already have a Done tab, and an old desk note only means nobody has reported lately.
  const trim = () => {
    for (const r of document.querySelectorAll("#queue .recap"))
      if (/^recently completed/i.test(r.textContent.trim())) r.dataset.dup = "";
    for (const b of document.querySelectorAll("#agents .badge"))
      if (b.textContent.trim() === "Unknown") {
        b.textContent = "Quiet";
        b.title = "No recent report";
      }
    for (const t of document.querySelectorAll("#agents .person small")) {
      const now = t.textContent.replace(/\s*·\s*(last desk note|desk status)$/i, "");
      if (now !== t.textContent) t.textContent = now;
    }
  };
  // Plain words instead of Markdown marks, for short previews.
  const plainNote = (text, name) => {
    let t = text
      .replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, "$1")
      .replace(/^\s*#+\s*/, "")
      .replace(/\*\*|`|(^|\s)[-#]+(?=\s)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (name && t.toLowerCase().startsWith(name.toLowerCase())) t = t.slice(name.length).trim();
    return t;
  };
  const popup = () => {
    for (const o of document.querySelectorAll("dialog #log>.option[data-a=note]")) {
      const small = o.querySelector("small");
      if (!small || small.dataset.plain) continue;
      small.dataset.plain = "1";
      small.textContent = plainNote(small.textContent, (o.firstChild.textContent || "").trim());
    }
  };
  const dialogs = document.querySelector("dialog:not(.ws)");
  if (dialogs) new MutationObserver(popup).observe(dialogs, { childList: true, subtree: true });
  const tags = () => {
    for (const p of document.querySelectorAll("#chatlog .prose>:last-child:not(.tagged)")) {
      p.classList.add("tagged");
      const m = p.textContent.trim().match(/^\[([^\]\n]{1,40})\]$/);
      if (m && p.previousElementSibling) {
        p.classList.add("tagline");
        p.textContent = m[1];
        if (/spacer/.test(p.previousElementSibling.className)) p.previousElementSibling.hidden = true;
      }
    }
    const box = document.getElementById("msg");
    if (box && /office…$/.test(box.placeholder))
      box.placeholder = box.placeholder.replace("the office…", "the team…");
  };
  const tidy = () => {
    tags();
    follow();
    quiet();
    trim();
  };
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    tidy();
    return r;
  };
  tidy();
  // The rail and the notes redraw on their own, so tidy again after any redraw.
  let due = false;
  new MutationObserver(() => {
    if (!due) {
      due = true;
      requestAnimationFrame(() => {
        due = false;
        tidy();
      });
    }
  }).observe(document.getElementById("layout"), { childList: true, subtree: true });
})();

// ---- Project notes ----
// An open page in the project's color: Current state on top, the other notes as quiet cells, and a reading
// view with the linked notes beside the text. It uses the page's own notes, links() and actions.
(function () {
  "use strict";
  if (typeof renderLibrary !== "function" || typeof markdown !== "function") return;
  const css = document.createElement("style");
  css.textContent = `
body.tuck #floorPanel:has(>#library:not([hidden])) {
  background:none!important;
  border-color:transparent!important;
  box-shadow:none!important
}
#floorPanel:has(>#library:not([hidden]))>#cmd {
  order:2;
  background:none!important;
  border:0!important;
  width:min(980px,100%);
  margin:0 auto
}
#floorPanel:has(>#library:not([hidden]))>#agents { order:3 }
#library {
  --room:#43e8ff;
  padding:10px 26px 30px;
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent;
  background:radial-gradient(ellipse 60% 46% at 50% 0,color-mix(in srgb,var(--room) 9%,transparent),transparent)
}
#library button { font-family:Bahnschrift,'Segoe UI',sans-serif; font-weight:500 }
#library .nTop {
  display:flex;
  align-items:center;
  gap:22px;
  flex-wrap:wrap;
  max-width:1500px;
  margin:0 auto 26px
}
#library .nTop .eyebrow {
  padding:0;
  color:var(--room);
  text-shadow:0 0 12px color-mix(in srgb,var(--room) 60%,transparent)
}
#library #libsel {
  appearance:none;
  field-sizing:content;
  width:auto;
  max-width:100%;
  border:0;
  box-shadow:none;
  cursor:pointer;
  padding:2px 34px 2px 0;
  font:400 31px/1.2 Bahnschrift,'Segoe UI',sans-serif;
  color:#eefaff;
  text-shadow:0 0 26px color-mix(in srgb,var(--room) 55%,transparent);
  background:linear-gradient(45deg,transparent 50%,var(--room) 50%) right 14px center/7px 7px no-repeat,linear-gradient(-45deg,transparent 50%,var(--room) 50%) right 7px center/7px 7px no-repeat
}
#library #libsel option { font-size:16px; background:#0a1424 }
#library #libsel:focus-visible { outline:1px solid var(--room); outline-offset:4px }
#library #libfind {
  flex:1 1 200px;
  max-width:380px;
  margin-left:auto;
  background:none;
  border:0;
  border-bottom:1px solid #ffffff1f;
  border-radius:0;
  padding:9px 2px;
  font-size:16px;
  box-shadow:none
}
#library #libfind:focus { border-color:var(--room); box-shadow:0 10px 18px -14px var(--room) }
#library .quiet { color:#8fb0cf; font-size:15px; padding:8px 6px; background:none }
#library .quiet:hover { color:#eefaff; text-shadow:0 0 14px var(--room) }
#library .nTop .primary { border-radius:20px; padding:9px 18px }
#library .nWrap { max-width:1500px; margin:0 auto }
/* the project's state, first and largest */
#library .nState {
  position:relative;
  display:grid;
  grid-template-columns:minmax(190px,.32fr) minmax(0,1fr);
  gap:8px 40px;
  width:100%;
  text-align:left;
  padding:24px 28px;
  margin-bottom:30px;
  border-radius:16px;
  border:1px solid transparent;
  background:linear-gradient(#081122,#060c18) padding-box,linear-gradient(120deg,var(--room),color-mix(in srgb,var(--room) 14%,transparent) 34%,transparent 62%,color-mix(in srgb,var(--room) 55%,transparent)) border-box;
  box-shadow:0 0 44px color-mix(in srgb,var(--room) 10%,transparent)
}
#library .nState:hover {
  box-shadow:0 0 60px color-mix(in srgb,var(--room) 24%,transparent);
  background:linear-gradient(#0a162b,#070e1c) padding-box,linear-gradient(120deg,var(--room),color-mix(in srgb,var(--room) 30%,transparent) 34%,transparent 62%,var(--room)) border-box
}
#library .nState b { display:block; font-size:24px; font-weight:400; color:#eefaff }
#library .nState small,#library .nCell small { color:#7f9dbc; font:400 13px 'Segoe UI',sans-serif }
#library .nState span.l {
  display:grid;
  grid-template-columns:120px minmax(0,1fr);
  gap:0 16px;
  padding:5px 0;
  font:400 15.5px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#c6d9ec
}
#library .nState span.l i { font:500 14px/1.65 Bahnschrift,'Segoe UI',sans-serif; color:var(--room) }
#library .nState span.l u {
  text-decoration:none;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden
}
#library .nState span.l:not(:has(i)) { grid-template-columns:1fr }
/* the other notes: a light, a title, one line */
#library .nGrid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:0 34px }
#library .nCell {
  position:relative;
  display:block;
  align-self:start;
  text-align:left;
  width:100%;
  border-radius:0;
  padding:19px 6px 18px 26px;
  background:none;
  border-top:1px solid #ffffff14
}
#library .nCell:before {
  content:"";
  position:absolute;
  left:4px;
  top:27px;
  width:8px;
  height:8px;
  border-radius:50%;
  background:var(--room);
  opacity:.55;
  transition:opacity .25s,box-shadow .25s
}
#library .nCell:after {
  content:"";
  position:absolute;
  left:0;
  top:-1px;
  height:1px;
  width:100%;
  background:linear-gradient(90deg,var(--room),transparent);
  box-shadow:0 0 12px var(--room);
  transform:scaleX(0);
  transform-origin:left;
  transition:transform .5s cubic-bezier(.2,.8,.2,1)
}
#library .nCell:hover,#library .nCell:focus-visible {
  background:linear-gradient(180deg,color-mix(in srgb,var(--room) 9%,transparent),transparent)
}
#library .nCell:hover:after,#library .nCell:focus-visible:after { transform:none }
#library .nCell:hover:before { opacity:1; box-shadow:0 0 14px var(--room) }
#library .nCell b { display:block; font-size:18px; font-weight:500; color:#e6f4ff }
#library .nCell p {
  margin:5px 0 7px;
  font:400 14.5px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#98b2cd;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden
}
#library .nNone { color:#8fb0cf; font-size:16px; padding:20px 0 }
/* reading */
#library .nRead {
  display:grid;
  grid-template-columns:minmax(0,800px) 250px;
  gap:64px;
  justify-content:center
}
#library .nBar { display:flex; align-items:center; gap:8px; margin:0 0 18px -6px }
#library .nBar .quiet:first-child { margin-right:auto }
#library .nPill {
  border:1px solid color-mix(in srgb,var(--room) 50%,transparent);
  border-radius:20px;
  padding:7px 18px;
  font-size:15px;
  color:#d9f4ff;
  background:none
}
#library .nPill:hover {
  background:color-mix(in srgb,var(--room) 16%,transparent);
  box-shadow:0 0 18px color-mix(in srgb,var(--room) 38%,transparent)
}
#library .nRead h2 {
  font-size:36px;
  font-weight:400;
  line-height:1.2;
  letter-spacing:.2px;
  margin:0;
  color:#f0faff;
  text-shadow:0 0 30px color-mix(in srgb,var(--room) 45%,transparent)
}
#library .nWhen { color:#7f9dbc; font-size:14px; margin:8px 0 0 }
#library .nLine {
  height:1px;
  margin:20px 0 22px;
  background:linear-gradient(90deg,var(--room),transparent 70%);
  box-shadow:0 0 12px color-mix(in srgb,var(--room) 60%,transparent)
}
.nText {
  font:400 16.5px/1.68 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#cfe0f1;
  overflow-wrap:anywhere
}
.nText p { margin:0 0 13px }
.nText strong { color:#fff; font-weight:600 }
.nText h3 { font-size:19px; font-weight:500; color:#eefaff; margin:28px 0 10px }
.nText ul { list-style:none; margin:0 0 16px; padding:0 }
.nText li { position:relative; padding:6px 0 6px 24px }
.nText li:before {
  content:"";
  position:absolute;
  left:4px;
  top:17px;
  width:6px;
  height:6px;
  border-radius:50%;
  background:var(--room,#43e8ff);
  box-shadow:0 0 9px var(--room,#43e8ff)
}
.nText li[data-n] { padding-left:34px }
.nText li[data-n]:before {
  content:attr(data-n);
  top:7px;
  left:2px;
  width:auto;
  height:auto;
  background:none;
  box-shadow:none;
  font:500 15px/1.7 Bahnschrift,'Segoe UI',sans-serif;
  color:var(--room,#43e8ff)
}
.nText li.box:before {
  border-radius:3px;
  width:11px;
  height:11px;
  top:14px;
  left:1px;
  background:none;
  border:1px solid var(--room,#43e8ff);
  box-shadow:none
}
.nText li.box.did:before { background:var(--room,#43e8ff); box-shadow:0 0 10px var(--room,#43e8ff) }
.nText li.box.did { color:#93adc9 }
.nText code {
  font:14px Consolas,monospace;
  color:#c4f2ff;
  background:#0d1a2e;
  border-radius:5px;
  padding:2px 6px
}
.nText pre {
  font:14px/1.5 Consolas,monospace;
  color:#c4f2ff;
  background:#0a1424;
  border-left:2px solid var(--room,#43e8ff);
  padding:12px 16px;
  overflow:auto;
  margin:0 0 16px
}
.nText button.link {
  display:inline;
  padding:0;
  font:inherit;
  color:color-mix(in srgb,var(--room,#43e8ff) 70%,#fff);
  background:none;
  border-radius:0;
  border-bottom:1px solid color-mix(in srgb,var(--room,#43e8ff) 35%,transparent)
}
.nText button.link:hover {
  background:none;
  color:#fff;
  border-color:var(--room,#43e8ff);
  text-shadow:0 0 14px var(--room,#43e8ff)
}
.nText button.tag {
  border:1px solid color-mix(in srgb,var(--room,#43e8ff) 40%,transparent);
  border-radius:20px;
  padding:1px 11px;
  font-size:13.5px
}
#library .nSide { padding-top:62px }
#library .nSide>div { margin-bottom:28px }
#library .nSide .eyebrow { padding:0 0 6px; color:#6f8cab; text-shadow:none }
#library .nSide button {
  display:block;
  width:100%;
  text-align:left;
  font-size:15.5px;
  color:#b9d3ea;
  background:none;
  border-radius:0;
  border-left:1px solid #ffffff1c;
  padding:7px 0 7px 16px
}
#library .nSide button:hover { color:#fff; border-color:var(--room); box-shadow:-6px 0 12px -8px var(--room) }
#library .nIn {
  animation:viewin .5s cubic-bezier(.2,.8,.2,1) backwards;
  animation-delay:calc(var(--n,0)*28ms)
}
/* the same page in the pop-ups: reading, writing, files */
dialog[data-kind=note] .graph,dialog[data-kind=note] .related { background:none; border:1px solid #ffffff14 }
dialog[data-kind=note] .graph button {
  background:#0a1424;
  border:1px solid #2a4664;
  border-radius:16px;
  font:500 13px Bahnschrift,'Segoe UI',sans-serif
}
dialog[data-kind=note] .graph button.on { background:#0f3550 }
dialog[data-kind=note] .graph line { stroke:#2f4f73; stroke-width:1.2 }
dialog[data-kind=note] #contents>.row,dialog[data-kind=browse] #contents>.row { margin:8px 0 18px }
dialog:is([data-kind=note],[data-kind=browse],[data-kind=editor]) #contents button.light,
dialog[data-kind=browse] #contents>.row button {
  background:none;
  border:1px solid #2a4664;
  border-radius:20px;
  padding:7px 15px;
  font:500 14.5px Bahnschrift,'Segoe UI',sans-serif
}
dialog:is([data-kind=note],[data-kind=browse],[data-kind=editor]) #contents button.light:hover {
  border-color:var(--led);
  background:#43e8ff12
}
dialog[data-kind=browse] #contents>.row button.on {
  color:#d8fbff;
  border-color:#43e8ffaa;
  box-shadow:0 0 14px #43e8ff33
}
dialog:is([data-kind=note],[data-kind=browse],[data-kind=editor]) #contents button.primary {
  border-radius:20px;
  padding:8px 18px
}
dialog[data-kind=editor] { width:min(980px,94vw)!important }
dialog[data-kind=editor] input,dialog[data-kind=editor] textarea {
  background:none!important;
  border:0!important;
  border-radius:0!important;
  box-shadow:none!important
}
dialog[data-kind=editor] #nt {
  border-bottom:1px solid #43e8ff44!important;
  font:400 24px Bahnschrift,'Segoe UI',sans-serif!important;
  padding:6px 0 10px
}
dialog[data-kind=editor] #nt:focus { border-color:var(--led)!important }
dialog[data-kind=editor] #md {
  height:min(56vh,620px);
  padding:8px 0;
  line-height:1.65;
  scrollbar-width:thin;
  resize:none
}
@media(max-width:1100px) {
  body.tuck #layout #floorPanel { grid-column:1/-1!important }
  #library .nState { grid-template-columns:1fr }
}
@media(max-width:1250px) {
  #library .nRead { grid-template-columns:minmax(0,800px); gap:10px }
  #library .nSide { padding-top:10px }
}
@media(max-width:850px) {
  #library { padding:8px 10px 20px }
  #library .nState { padding:18px }
  #library .nState span.l { grid-template-columns:1fr }
  #library #libfind { max-width:none; margin:0 }
  #library .nRead h2 { font-size:27px }
}
/* the open notebook */
#floorPanel:has(>#library:not([hidden]))>#cmd,
#floorPanel:has(>#library:not([hidden]))>#agents {
  display:none!important
}
#library:has(>.nBook) {
  display:flex;
  flex-direction:column;
  overflow:hidden!important;
  padding:14px 0 0 26px;
  background:radial-gradient(ellipse 70% 60% at 50% 42%,#0b1a3399,transparent)
}
#library[hidden] { display:none!important }
#library:has(>.nBook) .nTop { max-width:none; margin:0 26px 18px 18px; flex:none }
#library .nBook {
  position:relative;
  flex:1 1 0;
  min-height:0;
  display:grid;
  grid-template-columns:clamp(290px,27vw,480px) minmax(0,1fr)
}
#library .nBook>canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
#library .nIndex { position:relative; overflow:auto; padding:6px 0 40px; scrollbar-width:none }
#library .nIndex button {
  display:block;
  width:100%;
  min-height:78px;
  text-align:left;
  background:none;
  border:0;
  border-radius:0;
  box-shadow:none;
  padding:14px 18px 14px 96px;
  color:#cfe0f1
}
#library .nIndex button[hidden] { display:none }
#library .nIndex b {
  display:block;
  font:400 17px/1.35 'Segoe UI Variable','Segoe UI',sans-serif;
  letter-spacing:0;
  overflow-wrap:anywhere
}
#library .nIndex small {
  display:block;
  margin-top:2px;
  font:400 13px/1.3 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#7f9bb8
}
#library .nIndex .on b {
  font-size:19.5px;
  color:#fff;
  text-shadow:0 0 18px color-mix(in srgb,var(--room) 60%,transparent)
}
#library .nIndex .on small { opacity:0 }
#library .nIndex button:hover b,#library .nIndex button:focus-visible b {
  color:#fff;
  text-shadow:0 0 14px var(--room)
}
#library .nIndex button:focus-visible { outline:0 }
#library .nIndex .nNone { padding-left:98px }
#library .nOpen {
  position:relative;
  overflow:auto;
  display:grid;
  grid-template-columns:minmax(0,800px) 210px;
  gap:0 clamp(24px,4vw,70px);
  align-content:start;
  padding:8px 40px 60px 50px;
  border-left:2px solid;
  border-image:linear-gradient(var(--room),color-mix(in srgb,var(--room) 8%,transparent)) 1;
  background:linear-gradient(90deg,color-mix(in srgb,var(--room) 12%,transparent),transparent 62%);
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent;
  outline:0
}
#library .nOpen h2,#library .nPill { font-family:'Segoe UI Variable','Segoe UI',sans-serif!important }
#library .nPill { font-size:12px!important }
#library .nFacts ul { margin-top:26px }
#library .nOpen h2 {
  font-size:28px;
  font-weight:400;
  line-height:1.25;
  margin:0;
  color:#f0faff;
  text-shadow:0 0 26px color-mix(in srgb,var(--room) 55%,transparent);
  overflow-wrap:anywhere
}
#library .nOpen .nWhen { margin:8px 0 26px }
#library .nOpen .nText { font-size:17.5px; line-height:1.7 }
#library .nOpen .nSide { padding-top:12px }
#library .nOpen .nSide button:not(.nPill,.quiet) { font-family:'Segoe UI Variable','Segoe UI',sans-serif }
#library .nBack { display:none }
#library .nFacts li.kv {
  padding:0;
  margin:0 0 24px!important;
  font-size:19px;
  line-height:1.55;
  color:#e6f2fd
}
#library .nFacts li.kv:before { display:none }
#library .nFacts li.kv>i {
  display:block;
  font:400 15px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;
  color:var(--room);
  margin-bottom:2px
}
#library .nSide .nDo { display:grid; gap:10px; justify-items:start }
#library .nSide .nDo button {
  display:inline-block;
  width:auto;
  text-align:center;
  border-radius:20px;
  padding:9px 24px
}
#library .nSide .nDo .nPill { border:1px solid color-mix(in srgb,var(--room) 50%,transparent) }
#library .nSide .nDo .quiet { border:0; padding:8px 4px }
@media(max-width:1420px) {
  #library .nOpen { grid-template-columns:minmax(0,1fr); padding-right:28px; padding-left:36px }
  #library .nSide .nDo { display:flex; flex-wrap:wrap }
}
@media(max-width:900px) {
  #library:has(>.nBook) { padding-left:8px }
  #library .nBook { grid-template-columns:minmax(0,1fr) }
  #library .nBook:not(.picked) .nOpen,
  #library .nBook.picked .nIndex,
  #library .nBook.picked>canvas {
    display:none
  }
  #library .nBack { display:block; margin:0 0 10px -6px }
  #library .nOpen { padding:8px 16px 40px 20px }
}
@media(prefers-reduced-motion:reduce) {
  #library .nIn { animation:none }
}
`;
  document.head.append(css);

  // Markdown to a clean page: real lists, headings, code, and no repeated title.
  function page(n) {
    const lines = markdown(n).split("\n");
    let out = "";
    let list = false;
    let code = null;
    let first = true;
    const shut = () => {
      if (list) {
        out += "</ul>";
        list = false;
      }
    };
    for (const l of lines) {
      if (/^\s*```/.test(l)) {
        if (code === null) {
          shut();
          code = [];
        } else {
          out += "<pre>" + code.join("\n") + "</pre>";
          code = null;
        }
        continue;
      }
      if (code !== null) {
        code.push(l);
        continue;
      }
      const t = l.replace(/`([^`]+)`/g, "<code>$1</code>");
      const h = t.match(/^(?:<h3>(.*)<\/h3>|#{1,6} (.*))$/);
      const b = t.match(/^(\s*)(?:([-*•])|(\d+)[.)]|([☐☑]))\s+(.+)/);
      if (h) {
        shut();
        const text = h[1] ?? h[2];
        if (!(first && text.trim().toLowerCase() === esc(n.title).toLowerCase()))
          out += "<h3>" + text + "</h3>";
        first = false;
      } else if (b) {
        if (!list) {
          out += "<ul>";
          list = true;
        }
        const kv =
          isState(n) && !b[3] && !b[4] && b[5].match(/^<(b|strong)>([^<]+?)(?::<\/\1>|<\/\1>:)\s*(.+)$/);
        if (kv) {
          out +=
            "<li class=kv><i>" + kv[2] + "</i>" + kv[3].replace(/^[a-z]/, c => c.toUpperCase()) + "</li>";
          first = false;
          continue;
        }
        const pad = Math.min(4, Math.floor(b[1].replace(/\t/g, "  ").length / 2));
        out +=
          "<li" +
            (b[3]
              ? ' data-n="' + b[3] + '"'
              : b[4]
              ? ' class="box' + (b[4] === "☑" ? " did" : "") + '"'
              : "") +
            (pad ? ' style="margin-left:' + pad * 22 + 'px"' : "") +
            ">" +
            b[5] +
            "</li>";
        first = false;
      } else if (t.trim()) {
        shut();
        out += "<p>" + t + "</p>";
        first = false;
      } else shut();
    }
    shut();
    if (code !== null) out += "<pre>" + code.join("\n") + "</pre>";
    return out;
  }
  const plain = s => s
    .replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, a, b) => b || a)
    .replace(/\*\*|`/g, "")
    .trim();
  const isState = n => /^current state$/i.test(n.title);
  function preview(n) {
    const lines = n.text
      .split("\n")
      .filter(l => l.trim() && !/^\s*#/.test(l))
      .map(l => plain(l.replace(/^\s*(?:[-*]|\d+\.)\s+(\[[ x]\]\s*)?/i, "")));
    return lines.join(" · ").slice(0, 190);
  }
  // Three lines from Current state: what is next and waiting if it says so, otherwise the first three.
  function gist(n) {
    const rows = n.text
      .split("\n")
      .map(l => l.match(/^\s*[-*]\s+(?:\*\*([^*]+?):?\*\*:?\s*)?(.+)/))
      .filter(Boolean)
      .map(m => [m[1] || "", plain(m[2])]);
    const lead = rows.filter(r => /^(next|waiting|needs|blocked)/i.test(r[0]));
    const pick = lead.concat(rows.filter(r => !lead.includes(r))).slice(0, 3);
    return pick.length ? pick : [["", preview(n)]];
  }
  let shown = "";
  let lastBook = "";
  let bookLoop = 0;
  // The open notebook: every note hangs on a stream of light, and the one you pick is open beside it.
  renderLibrary = function () {
    const el = document.getElementById("library");
    const r = libraryRoom;
    const asked = locate(r, activeName);
    const old = document.getElementById("libfind");
    const sameRoom = shown.startsWith(r + "/");
    const typed = sameRoom && old ? old.value : "";
    const mine = notes
      .map((m, k) => [m, k])
      .filter(([m]) => m.r === r)
      .sort((a, b) => isState(b[0]) - isState(a[0]) || b[0].time.localeCompare(a[0].time));
    const i = notes[asked] ? asked : mine.length ? mine[0][1] : -1;
    const n = notes[i];
    const key = r + "/" + (n ? n.title : "");
    const same = key === shown;
    let html =
      '<div class=nTop><div><div class=eyebrow>Project notes</div><select id=libsel aria-label="Notes project">' +
        options(rooms, r) +
        '</select></div><input type=search id=libfind aria-label="Find a note" placeholder="Find a note">' +
        bt("Map", "map", r, "quiet") +
        bt("Files and decisions", "browse", r, "quiet") +
        bt("+ Note", "addnote", r, "primary") +
        "</div>";
    if (n) {
      const side = (name, ids) =>
        ids.length
          ? "<div><div class=eyebrow>" +
            name +
            "</div>" +
            ids.map(k => bt(esc(notes[k].title), "read", k)).join("") +
            "</div>"
          : "";
      const out = links(n).filter(k => k !== i);
      const from = notes.map((m, k) => k).filter(k =>
        k !== i && !out.includes(k) && links(notes[k]).includes(i));
      const box = document.createElement("div");
      box.innerHTML = related(i);
      const near = [...new Set([...box.querySelectorAll("[data-a=note]")].map(b => +b.dataset.i))].filter(k =>
        k !== i && !out.includes(k) && !from.includes(k));
      html +=
        '<div class="nBook' +
          (notes[asked] ? " picked" : "") +
          '"><canvas aria-hidden=true></canvas><nav class=nIndex aria-label=Notes>' +
          mine.map(([m, k]) =>
            '<button data-a=read data-i=' +
              k +
              (k === i ? " class=on aria-current=true" : "") +
              "><b>" +
              esc(m.title) +
              "</b><small>" +
              esc(fmt(m.time)) +
              "</small></button>").join("") +
          "<div class=nNone hidden>No matching notes.</div></nav>" +
          '<article class=nOpen tabindex=-1><div class=nPage>' +
          bt("‹ All notes", "library", r, "quiet nBack") +
          "<h2>" +
          esc(n.title) +
          "</h2><div class=nWhen>Changed " +
          esc(fmt(n.time)) +
          '</div><div class="nText' +
          (isState(n) ? " nFacts" : "") +
          '">' +
          page(n) +
          "</div></div><aside class=nSide>" +
          side("Linked", out) +
          side("Linked from", from) +
          side("Related", near) +
          "<div class=nDo>" +
          bt("Edit", "edit", i, "nPill") +
          bt("Ask team", "ask", i, "nPill") +
          bt("Save a copy", "export", i, "quiet") +
          "</div></aside></article></div>";
    } else html += "<div class=nNone>No notes yet. Start with + Note.</div>";
    el.style.setProperty("--room", colors[r] || "#43e8ff");
    if (html === lastBook && el.querySelector(".nTop"))
      return; // the page refreshes on its own; leave an unchanged notebook alone
    const focus = old && document.activeElement === old;
    const was = sameRoom ? el.querySelector(".nIndex")?.scrollTop || 0 : 0;
    const read = same ? el.querySelector(".nOpen")?.scrollTop || 0 : 0;
    shown = key;
    lastBook = html;
    el.innerHTML = html;
    el.scrollTop = 0;
    if (!same) el.querySelector(".nPage")?.classList.add("nIn");
    document.getElementById("libsel").onchange = e => library(libMode, +e.target.value);
    const find = document.getElementById("libfind");
    const list = el.querySelector(".nIndex");
    find.value = typed;
    const filter = () => {
      const q = find.value.trim().toLowerCase();
      let any = false;
      list?.querySelectorAll("button").forEach(b => {
        const m = notes[+b.dataset.i];
        const hit = ! !m && (m.title + " " + m.text).toLowerCase().includes(q);
        b.hidden = !hit;
        any ||= hit;
      });
      const none = list?.querySelector(".nNone");
      if (none) none.hidden = any;
      hang();
    };
    find.oninput = filter;
    if (focus) find.focus({ preventScroll: true });
    find.onkeydown = e => {
      if (e.key === "Enter") list?.querySelector("button:not([hidden])")?.click();
    };
    if (list) {
      filter();
      list.scrollTop = was;
      el.querySelector(".nOpen").scrollTop = read;
      if (!same) {
        const on = list.querySelector(".on");
        if (
          on &&
          (on.offsetTop < list.scrollTop ||
            on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight)
        )
          list.scrollTop = on.offsetTop - 40;
      }
      list.onkeydown = e => {
        const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        const all = [...list.querySelectorAll("button:not([hidden])")];
        const at = all.indexOf(document.activeElement);
        if (at < 0) return;
        e.preventDefault();
        all[Math.max(0, Math.min(all.length - 1, at + d))].focus();
      };
    }
    el.querySelectorAll("[data-a=note]").forEach(b => b.dataset.a = "read");
    cancelAnimationFrame(bookLoop);
    born = same ? -9 : performance.now() / 1000;
    bookLoop = requestAnimationFrame(stream);
  };
  const wave = y => 62 + Math.sin(y / 120) * 15;
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  let born = 0;
  const hang = () => document.querySelectorAll("#library .nIndex button:not([hidden])").forEach(b => {
    b.style.paddingLeft = (wave(b.offsetTop + 27) + (b.classList.contains("on") ? 42 : 30)).toFixed(1) + "px";
  });
  function stream() { // the light itself: five strands, a bead for each note, and one line across to the open page
    const el = document.getElementById("library");
    const book = el?.querySelector(".nBook");
    if (!book || el.hidden || document.hidden || !book.clientWidth) {
      bookLoop = 0;
      return;
    }
    const c = book.firstChild;
    const w = book.clientWidth;
    const h = book.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    const list = c.nextSibling;
    const open = list.nextSibling;
    const top = list.scrollTop;
    const now = performance.now() / 1000;
    const t = still.matches ? 0 : now;
    const grow = still.matches ? 1 : Math.min(1, (now - born) / .55);
    const ease = 1 - (1 - grow) ** 3;
    const hue = getComputedStyle(el).getPropertyValue("--room").trim() || "#43e8ff";
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
      hang();
    }
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    const wide = list.offsetWidth && open.offsetWidth && open.offsetLeft > list.offsetLeft + 60;
    const glow = (x, y, r, a, col = hue) => {
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, col);
      q.addColorStop(.3, "color-mix(in srgb," + col + " 34%,transparent)");
      q.addColorStop(1, "transparent");
      g.globalAlpha = a;
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.globalAlpha = 1;
    };
    if (list.offsetWidth) {
      const strand = (s, y) => wave(y + top) + s * 6 * Math.sin((y + top) / 85 + s + t * .35);
      const end = h;
      for (let s = -2; s <= 2; s++)
        for (const [lw, a] of [[7, .055], [1.25, .62 - Math.abs(s) * .16]]) {
          g.strokeStyle = s ? hue : "#f0fffb";
          g.globalAlpha = a;
          g.lineWidth = lw;
          g.beginPath();
          for (let y = 0; y <= end; y += 6) y ? g.lineTo(strand(s, y), y) : g.moveTo(strand(s, y), y);
          g.stroke();
        }
      for (let k = 0; k < 7; k++) {
        const y = ((k / 7 + t * (.028 + k % 3 * .009)) % 1) * end;
        glow(strand(k % 5 - 2, y), y, 9, .85);
      }
      list.querySelectorAll("button:not([hidden])").forEach(b => {
        const y = b.offsetTop + 27 - top;
        if (y < -40 || y > h + 40) return;
        const x = wave(b.offsetTop + 27);
        const on = b.classList.contains("on");
        const hot = on || b.matches(":hover,:focus-visible");
        glow(x, y, on ? 62 : hot ? 46 : 32, on ? .55 : hot ? .5 : .3);
        g.fillStyle = "#fff";
        g.globalAlpha = hot ? 1 : .85;
        g.beginPath();
        g.arc(x, y, on ? 5.5 : 3.3, 0, 7);
        g.fill();
        g.strokeStyle = hue;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, on ? 11 : 6.5, 0, 7);
        g.stroke();
        if (!on) return;
        g.globalAlpha = .7;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(x, y, 23 + (still.matches ? 0 : Math.sin(t * 1.6) * 1.2), 0, 7);
        g.stroke();
        if (!wide) return;
        const X = open.offsetLeft;
        const Y = 22;
        const name = b.firstChild;
        if (!b.dataset.w) {
          const m = document.createRange();
          m.selectNodeContents(name);
          b.dataset.w = Math.round(m.getBoundingClientRect().right - b.getBoundingClientRect().left);
        }
        const under = y + name.offsetHeight / 2 + 17;
        const E = Math.min(X - 60, Math.max(x + 90, +b.dataset.w + 6));
        const bez = (p, u) => {
          const v = 1 - u;
          return [0, 1].map(j =>
            v ** 3 * p[j] + 3 * v * v * u * p[j + 2] + 3 * v * u * u * p[j + 4] + u ** 3 * p[j + 6]);
        }; // it runs under the title first, then up to the page
        const one = [x + 17, y + 17, x + 30, under, x + 46, under, E, under];
        const two = [E, under, E + (X - E) * .55, under, X - (X - E) * .5, Y, X, Y];
        const q = u => u < .4 ? bez(one, u / .4) : bez(two, (u - .4) / .6);
        for (const [lw, a] of [[8, .1], [2, .95]]) {
          g.globalAlpha = a;
          g.lineWidth = lw;
          g.strokeStyle = hue;
          g.beginPath();
          for (let k = 0; k <= 60; k++) {
            const [px, py] = q(k / 60 * ease);
            k ? g.lineTo(px, py) : g.moveTo(px, py);
          }
          g.stroke();
        }
        g.globalAlpha = 1;
        for (let k = 0; k < 3; k++) {
          const u = (k / 3 + t * .16) % 1;
          if (u < ease) glow(...q(u), 9, Math.sin(u * Math.PI));
        }
      });
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    if (!still.matches) bookLoop = requestAnimationFrame(stream);
    else bookLoop = 0;
  }
  setInterval(() => {
    if (!bookLoop) bookLoop = requestAnimationFrame(stream);
  }, 700); // picks up again when the screen comes back
  // A note opened in the pop-up gets the same page.
  const plainNote = note;
  note = function (i) {
    const n = notes[i];
    plainNote.apply(this, arguments);
    const box = document.querySelector("dialog[data-kind=note] .note");
    if (!n || !box) return;
    box.className = "nText";
    box.innerHTML = page(n);
    box.closest("dialog").style.setProperty("--room", colors[n.r] || "#43e8ff");
  };
})();

// ---- The window: borderless full screen, dragged by the top bar ----
// Full screen is the browser's own, so dictation and the rest of the page keep working. A page may only switch
// it on after a click, so the first click after opening does it. Press and drag the bar to pull the window out of
// full screen and carry it. Drop it at the top edge, or double-click the bar, to fill the screen again.
(function () {
  "use strict";
  const root = document.documentElement;
  if (!root.requestFullscreen) return;
  const keep = v => {
    try {
      if (v === undefined) return localStorage.getItem("window:full");
      localStorage.setItem("window:full", v);
    } catch {
      return null;
    }
  };
  const isFull = () => document.fullscreenElement === root;
  const popupOpen = () => ! !document.querySelector("dialog[open]");
  // Only the Studio's own window is moved or filled, never a normal browser tab. Tests can ask for it.
  const own = matchMedia("(display-mode:browser)").matches === false || /[?&]window=1/.test(location.search);

  const css = document.createElement("style");
  css.textContent = `
#winbar {
  position:fixed;
  right:8px;
  top:0;
  height:var(--bar,62px);
  max-height:62px;
  z-index:80;
  display:flex;
  align-items:center;
  gap:2px
}
#winbar button {
  width:40px;
  height:34px;
  padding:0;
  display:grid;
  place-items:center;
  border-radius:9px;
  color:#8fb0cf;
  background:none;
  border:0;
  box-shadow:none
}
#winbar svg {
  width:14px;
  height:14px;
  fill:none;
  stroke:currentColor;
  stroke-width:1.3;
  stroke-linecap:round;
  stroke-linejoin:round
}
#winbar button:hover {
  color:#dffbff;
  background:#43e8ff14;
  box-shadow:inset 0 -1px #43e8ff,0 8px 16px -10px #43e8ff
}
#winbar [data-w=close]:hover {
  color:#ffd5dd;
  background:#ff4f6d24;
  box-shadow:inset 0 -1px #ff4f6d,0 8px 16px -10px #ff4f6d
}
body.home-on #winbar { height:96px; max-height:none }
body:has(#discord:not([hidden])) #winbar { height:82px; max-height:none }
body.own header { padding-right:146px }
body.own #home .top { right:150px }
body.own.brain-full>#brain .bar { right:150px }
body.own #discord .head { padding-right:150px }
body.own.brain-full.brain-dock #dock { padding-top:58px!important }
body.own.brain-dock.brain-full>#brain .bar { right:max(150px,min(410px,92vw)) }
body.own header,body.own #home .top,body.own #brain .bar,body.own #discord .head {
  user-select:none;
  -webkit-user-select:none
}
body.win-drag,body.win-drag * { cursor:grabbing!important }
@media(max-width:1250px) {
  body.own header kbd { display:none }
  body.own header { gap:8px; flex-wrap:nowrap }
  body.own header nav { gap:2px }
  body.own header button { white-space:nowrap }
}
@media(max-width:1000px) {
  body.own header>.badge { display:none }
  body.own header button.light,body.own header nav button { font-size:0 }
  body.own header button .ico { margin:0 }
}
`;
  document.head.append(css);
  if (!own) return;
  document.body.classList.add("own");

  const el = document.createElement("div");
  el.id = "winbar";
  el.setAttribute("role", "group");
  el.setAttribute("aria-label", "Window");
  const pic = d => '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="' + d + '"/></svg>';
  el.innerHTML =
    '<button type=button data-w=min title="Minimize" aria-label="Minimize">' +
      pic("M2 7.5h10") +
      '</button><button type=button data-w=size></button><button type=button data-w=close title="Close" aria-label="Close the Studio">' +
      pic("M2.5 2.5l9 9M11.5 2.5l-9 9") +
      "</button>";
  document.body.append(el);
  const sizeBtn = el.querySelector("[data-w=size]");
  const face = () => {
    const f = isFull();
    const name = f ? "Leave full screen" : "Full screen";
    sizeBtn.innerHTML = pic(
      f ? "M4.5 4.5v-2.5h7.500v7.500h-2.500M2 4.500h7.500v7.500h-7.500z" : "M2.500 2.500h9v9h-9z"
    );
    sizeBtn.title = name;
    sizeBtn.setAttribute("aria-label", name);
  };
  face();

  async function fill(remember) {
    if (isFull()) return true;
    try {
      await root.requestFullscreen({ navigationUI: "hide" });
    } catch {
      return false;
    }
    // Esc closes drawers and pop-ups in the Studio. Holding it still leaves full screen.
    try {
      if (navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(["Escape"]);
    } catch {}
    if (remember) keep("1");
    return true;
  }
  async function shrink(remember) {
    if (remember) keep("0");
    if (isFull())
      try {
        await document.exitFullscreen();
      } catch {}
  }
  document.addEventListener("fullscreenchange", () => {
    if (!isFull() && navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
    face();
    dispatchEvent(new Event("resize"));
  });

  // The first click after opening fills the screen, unless the owner last chose a window. It waits for the click to do its own work first.
  let moved = 0;
  const first = e => {
    if (keep() === "0" || isFull()) return document.removeEventListener("click", first, true);
    if (e.target.closest && e.target.closest("#winbar") || onBar(e) || Date.now() - moved < 400) return;
    setTimeout(async () => {
      if (popupOpen() || isFull() || keep() === "0") return;
      if (await fill()) document.removeEventListener("click", first, true);
    }, 0);
  };
  document.addEventListener("click", first, true);

  const draft = () => ["#msg", "#cmd input", "#home form input", "#discord textarea"].some(s => {
    const b = document.querySelector(s);
    return b && b.value.trim();
  });
  el.addEventListener("click", async e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.w === "size") return isFull() ? shrink(true) : fill(true);
    if (b.dataset.w === "min") {
      b.disabled = true;
      try {
        await api("window", { op: "minimize" });
      } catch {
        await shrink(false);
        tell(
          "Minimize needs the Studio closed for four minutes and reopened. Until then, use the button in the window's own frame."
        );
      }
      b.disabled = false;
      return;
    }
    if (!draft()) return shut();
    popup(
      "Close the Studio?",
      '<p>You have unsent text. It is lost when the window closes.</p><div class=row><button class=primary id=winClose>Close anyway</button></div>',
      "window"
    );
    document.getElementById("winClose").onclick = shut;
  });
  function shut() {
    window.close();
    setTimeout(() => tell("The browser kept the window open. Press Alt + F4 to close it."), 700);
  }

  // ---- Dragging by the bar ----
  const busyPart = "button,a,input,select,textarea,label,[role=button],#dock,dialog,#toast,#winbar,#discord aside";
  function onBar(e) {
    if (e.button !== 0 || e.pointerType === "touch" || popupOpen() || e.target.closest(busyPart))
      return false;
    if (e.target.closest("header,#home .top,#discord .head")) return true;
    // The home screen and the full-screen brain cover the bar, so the strip along the top edge does its job there.
    return document.body.matches(".home-on,.brain-full") &&
        e.clientY < 62 &&
        ! !e.target.closest("#home,#brain");
  }
  let drag = null;
  addEventListener(
    "pointerdown",
    e => {
      if (!onBar(e)) return;
      e.stopPropagation();
      e.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      drag = {
        id: e.pointerId,
        x: e.screenX,
        y: e.screenY,
        cx: e.clientX,
        cy: e.clientY,
        part: e.clientX / innerWidth,
        on: false,
        ready: false
      };
    },
    true
  );
  addEventListener(
    "pointermove",
    e => {
      if (!drag || e.pointerId !== drag.id) return;
      e.stopPropagation();
      drag.nx = e.screenX;
      drag.ny = e.screenY;
      if (!drag.on) {
        if (Math.hypot(e.screenX - drag.x, e.screenY - drag.y) < 7) return;
        drag.on = true;
        try {
          root.setPointerCapture(e.pointerId);
        } catch {}
        document.body.classList.add("win-drag");
        lift(drag);
      }
      if (drag.ready && !drag.due) {
        const d = drag;
        d.due = true;
        requestAnimationFrame(() => {
          d.due = false;
          if (drag === d) carry(d);
        });
      }
    },
    true
  );
  async function lift(d) {
    if (isFull()) {
      await document.exitFullscreen().catch(() => {});
      // The window takes a moment to get its old size back.
      let w = 0;
      let h = 0;
      for (let i = 0, same = 0; i < 30 && same < 3; i++) {
        await new Promise(r => setTimeout(r, 16));
        same = outerWidth === w && outerHeight === h ? same + 1 : 0;
        w = outerWidth;
        h = outerHeight;
      }
      // A window as big as the screen would hide the change, so it becomes a little smaller.
      if (outerWidth > screen.availWidth * .92 || outerHeight > screen.availHeight * .94) {
        resizeTo(Math.round(screen.availWidth * .8), Math.round(screen.availHeight * .84));
        await new Promise(r => setTimeout(r, 60));
      }
      d.gx = d.part * outerWidth;
      d.gy = Math.max(0, outerHeight - innerHeight) + Math.min(d.cy, 40);
    } else {
      d.gx = d.x - screenX;
      d.gy = d.y - screenY;
    }
    d.ready = true;
    if (drag === d || d.over) carry(d);
  }
  const carry = d => moveTo(Math.round(d.nx - d.gx), Math.round(d.ny - d.gy));
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    d.over = true;
    document.body.classList.remove("win-drag");
    if (!d.on) return;
    moved = Date.now();
    e.stopPropagation();
    const top = e.type === "pointerup" && e.screenY <= (screen.availTop || 0) + 3;
    top ? fill(true) : keep("0");
  };
  addEventListener("pointerup", drop, true);
  addEventListener("pointercancel", drop, true);
  addEventListener(
    "dblclick",
    e => {
      if (!onBar(e)) return;
      e.stopPropagation();
      isFull() ? shrink(true) : fill(true);
    },
    true
  );
  window.StudioWindow = {
    fill,
    shrink,
    get full() {
      return isFull();
    }
  };
})();

// ---- Pop-ups and the change between screens ----
// Every pop-up (help, new task, mic check, projects, search, a teammate) gets the lines, pills and type of the full
// pages, and the floor fades in like the other screens do.
(function () {
  "use strict";
  const css = document.createElement("style");
  css.textContent = `
dialog:not([data-kind=note]):not([data-kind=browse]):not([data-kind=editor]):not(.ws),
dialog.ws,
#micCheck {
  border:1px solid transparent!important;
  background:linear-gradient(#081122,#060b17) padding-box,linear-gradient(150deg,#43e8ff99,#43e8ff1c 34%,#43e8ff12 66%,#43e8ff66) border-box!important;
  box-shadow:0 0 70px #43e8ff1a,0 24px 80px #000b!important;
  border-radius:20px!important;
  font-family:'Segoe UI Variable','Segoe UI',sans-serif
}
dialog h2,#micCheck .vh b,#wsProjects .top b {
  font:400 27px/1.2 Bahnschrift,'Segoe UI',sans-serif!important;
  color:#eefaff;
  text-shadow:0 0 26px #43e8ff55
}
dialog h3,#micCheck h4,#wsProjects h3 {
  font:500 15.5px Bahnschrift,'Segoe UI',sans-serif!important;
  color:#6fdcf5!important
}
dialog #contents>h3 { margin-top:20px }
dialog #contents>p { color:#c6d9ec; font-size:15.5px; line-height:1.6 }
dialog #contents>p.sub,dialog form>p.sub { color:#86a5c3; font-size:14px }
dialog[data-kind=newtask] input,
dialog[data-kind=newtask] textarea,
dialog[data-kind=newtask] select,
#projform input,
#micCheck select,
#wsProjects form[data-add] input[name=name] {
  background-color:transparent!important;
  border:0!important;
  border-bottom:1px solid #ffffff24!important;
  border-radius:0!important;
  box-shadow:none!important;
  padding:9px 2px!important;
  font-size:16.5px!important;
  color:#eefaff
}
dialog[data-kind=newtask] select option,#micCheck select option { background:#0a1424 }
dialog[data-kind=newtask] input[name=title] { font:400 24px Bahnschrift,'Segoe UI',sans-serif!important }
dialog[data-kind=newtask] textarea { resize:none; line-height:1.55 }
dialog[data-kind=newtask] :is(input,textarea,select):focus,
#projform input:focus,
#micCheck select:focus,
#wsProjects form[data-add] input[name=name]:focus {
  border-color:var(--led)!important;
  box-shadow:0 12px 20px -16px var(--led)!important;
  outline:0!important
}
dialog[data-kind=newtask] form { display:grid; grid-template-columns:1fr 1fr; gap:4px 30px }
dialog[data-kind=newtask] form>:nth-child(1),
dialog[data-kind=newtask] form>:nth-child(4),
dialog[data-kind=newtask] form>p {
  grid-column:1/-1
}
dialog[data-kind=newtask] form>button { justify-self:start; margin-top:10px }
dialog #contents button.primary,
dialog #contents button.light,
.ws button.btn,
#micCheck button {
  border-radius:22px!important;
  padding:8px 18px!important;
  font:500 15px Bahnschrift,'Segoe UI',sans-serif!important
}
dialog #contents button.light,.ws button.btn:not(.main),#micCheck button {
  background:none!important;
  border:1px solid #2a4664!important;
  color:#cfe6f7
}
dialog #contents button.light:hover,.ws button.btn:not(.main):hover,#micCheck button:hover {
  border-color:var(--led)!important;
  background:#43e8ff12!important;
  color:#fff
}
dialog [data-a=close]:focus-visible,
.ws .top .btn:focus-visible,
#micCheck [data-x]:focus-visible {
  outline:0!important;
  color:#fff!important;
  text-shadow:0 0 14px #43e8ff
}
.ws .top .btn,#micCheck [data-x] { border-color:transparent!important; color:#8fb0cf!important }
#micCheck {
  padding:26px 30px!important;
  width:min(640px,94vw)!important;
  animation:popin .32s cubic-bezier(.2,.8,.2,1)
}
#micCheck::backdrop { background:#03060ee0!important; backdrop-filter:blur(6px) }
#micCheck .bar {
  height:3px!important;
  border:0!important;
  background:#ffffff1c!important;
  overflow:visible!important
}
#micCheck .bar i { background:var(--led)!important; box-shadow:0 0 12px var(--led) }
#micCheck .words {
  background:none!important;
  border:0!important;
  border-left:2px solid #43e8ff66!important;
  border-radius:0!important;
  padding:6px 0 6px 16px!important;
  font-size:17px;
  min-height:38px!important;
  color:#eefaff
}
#micCheck .verdict {
  background:none!important;
  border-radius:0!important;
  border-left:2px solid #43e8ff66;
  padding:4px 0 4px 16px!important;
  color:#c6d9ec
}
#micCheck .verdict.good { border-color:#46ebcc; color:#a9f7df }
#micCheck .verdict.bad { border-color:#ffb347; color:#ffd9a6 }
#wsProjects form[data-add] { background:none!important; border:0!important; padding:4px 0!important }
#wsFind .top { border-bottom-color:#43e8ff2e; padding:18px 22px }
#wsFind input {
  font:400 23px Bahnschrift,'Segoe UI',sans-serif!important;
  border:0!important;
  box-shadow:none!important
}
.ws .chips { padding:12px 20px }
.ws .chips button {
  border-color:transparent!important;
  font:500 14.5px Bahnschrift,'Segoe UI',sans-serif;
  color:#86a5c3
}
.ws .chips button[aria-pressed=true] {
  background:none;
  border-radius:0;
  color:#eefaff;
  border-bottom-color:var(--led)!important
}
#wsList .hit { border:0; border-radius:0; padding:11px 14px }
#wsList .hit[aria-selected=true] {
  background:linear-gradient(90deg,color-mix(in srgb,var(--c,#43e8ff) 20%,transparent),transparent 80%);
  box-shadow:inset 2px 0 var(--c,#43e8ff)
}
#wsList .name { font:400 16.5px Bahnschrift,'Segoe UI',sans-serif }
#wsList .kind,#wsList .meta { font-size:13.5px }
.ws .foot { border-top-color:#ffffff14; padding:12px 22px }
/* one movement between screens: whatever comes in fades up the same way */
#stage { animation:screenin .5s ease }
body.tuck #layout { animation:screenin .45s ease }
@keyframes screenin {
  from { opacity:0 }
}
#brain .bar button:not(.flip button) {
  background:none;
  border-color:transparent;
  color:#8fb0cf;
  font:500 15px Bahnschrift,'Segoe UI',sans-serif
}
#brain .bar button:not(.flip button):hover { color:#eefaff; text-shadow:0 0 14px #43e8ff }
#discord .head button:focus-visible {
  outline:0!important;
  color:#fff!important;
  text-shadow:0 0 14px #43e8ff
}
@media(max-width:620px) {
  dialog[data-kind=newtask] form { grid-template-columns:1fr }
}
@media(prefers-reduced-motion:reduce) {
  #stage,body.tuck #layout,#micCheck { animation:none }
}
`;
  document.head.append(css);
})();

(function () {
  "use strict";
  // Sora stands in for every font the screens ask for. Letters it does not have fall back to the Windows font.
  fetch("/sora.woff2")
    .then(r => r.arrayBuffer())
    .then(buf => {
      for (const name of ["Sora", "Bahnschrift", "Segoe UI Variable", "Segoe UI"]) {
        const f = new FontFace(name, buf.slice(0), { weight: "100 800" });
        document.fonts.add(f);
        f.load();
      }
    })
    .catch(() => {});
})();

(function () {
  "use strict";
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#rail button,
#rail .eyebrow,
header button,
.eyebrow,
.scr .seg button,
.scr .pill,
#stage .seat,
#stage .picks button span,
#past .names button,
#home .top button,
#home .team b,
#home .now small,
#library .quiet,
#library .primary,
#cmd .mode button,
#cmd .go,
#brain .bt.big,
#brain .bt.core,
#brain .bar button,
#switch>button,
.badge,
body header button.primary,
#discord .eye,
#discord form button,
#discord .back span,
#discord .pill {
  ${wg}letter-spacing:.2px!important
}
h1,
.scr h2,
#library .nTop h2,
#library .nTop select,
#library .nState b,
#tasks .mid .ttl,
#stage .holo b,
dialog h2,
#home .cap,
#discord .sky h2,
#discord .core h2 {
  ${wg}letter-spacing:.4px
}
#discord .sky h2 { font-size:23px }
#discord .core h2 { font-size:22px }
#discord .core h2.long { font-size:15px }
#discord .eye { font-size:11px; letter-spacing:1.4px!important }
#discord form button { font-size:13px }
#discord .back span,#discord .pill { font-size:13px }
#rail button .roomName { font-size:11px; letter-spacing:0 }
#rail button { font-size:11.5px!important; white-space:nowrap }
#rail .eyebrow,.eyebrow { font-size:10.5px!important; letter-spacing:1.4px!important }
header button,header button.primary { font-size:12px!important }
.badge { font-size:10px!important }
.scr h2,#library .nTop h2,#library .nTop select { font-size:25px!important }
#library .nState b { font-size:18px }
#library .quiet,#library .primary { font-size:12px!important }
#tasks .mid .ttl { font-size:21px }
#stage .holo b { font-size:25px }
.scr .seg button,#past .names button { font-size:12.5px!important }
#past .names button { font-size:11.5px!important }
.scr .pill { font-size:12px!important }
#stage .seat { font-size:13.5px }
#stage .seat small,#home .team small,#brain .bt small {
  font-family:Bahnschrift,'Segoe UI',sans-serif!important;
  letter-spacing:0;
  margin-top:3px
}
#stage .picks button span,#brain .bt.big { font-size:11px!important }
#home .top button,#home .now small { font-size:11.5px!important }
#home .team b { font-size:14px }
#home .cap { font-size:25px }
#cmd .mode button,#cmd .go { font-size:11.5px!important }
#switch>button { font-size:12px!important }
@media(min-width:1251px) {
  body.tuck #layout { grid-template-columns:224px minmax(0,1fr) clamp(385px,21vw,465px)!important }
}
header kbd { font-family:'Segoe UI',sans-serif }
`;
  document.head.append(css);
})();

// ---- Light stream ----
// the owner's pick for messages and the message bar. No boxes: messages hang on one line of light, the main point first and
// brighter. Both bars are one line. This only restyles and tidies what studio.js draws; sending works as before.
(function () {
  "use strict";
  const log = document.getElementById("chatlog");
  const thread = document.getElementById("thread");
  const cmd = document.getElementById("cmd");
  if (!log || !thread) return;
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  const arrow = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 19V5M6 11l6-6 6 6'/%3E%3C/svg%3E\") center/20px no-repeat";
  const css = document.createElement("style");
  css.textContent = `
#dock:has(#thread:not([hidden])) {
  background:linear-gradient(90deg,#050914,#071021)!important;
  border-color:#43e8ff1f!important;
  padding:20px 24px 16px!important
}
#dock:has(#thread:not([hidden])) #switch { display:none!important }
#thread { gap:10px!important }
#thread .lsHead { display:flex; align-items:center; gap:4px; padding-bottom:6px }
#thread .lsHead button {
  ${wg}font-size:11.5px;
  color:#8fabc8;
  background:none;
  border:0;
  box-shadow:none;
  padding:8px;
  display:flex
}
#thread .lsHead button:hover,#thread .lsHead button[aria-expanded=true] {
  color:#dffbff;
  text-shadow:0 0 14px #43e8ff
}
#thread .lsHead svg { width:19px; height:19px }
#thread .lsHead #channel {
  ${wg}flex:0 1 auto!important;
  appearance:none;
  field-sizing:content;
  border:0!important;
  box-shadow:none!important;
  font-size:19px!important;
  color:#eefaff;
  padding:4px 28px 4px 0!important;
  margin-right:auto;
  cursor:pointer;
  background:linear-gradient(45deg,transparent 50%,#6be9ff 50%) right 11px center/6px 6px no-repeat,linear-gradient(-45deg,transparent 50%,#6be9ff 50%) right 5px center/6px 6px no-repeat!important
}
#thread select option { background:#0a1424; font:15px 'Segoe UI',sans-serif }
#thread #channel:focus-visible { outline:1px solid #43e8ff!important; outline-offset:3px }
#thread>.filters[hidden],#thread>.row.lsOld { display:none!important }
#thread>.filters>* {
  background:none!important;
  border:0!important;
  border-bottom:1px solid #43e8ff44!important;
  border-radius:0!important
}
#thread>.filters option { background:#0a1424 }
#dock #chatlog { padding:4px 6px 0 0; scrollbar-color:#24405f transparent }
#dock #chatlog .day {
  ${wg}font-size:10.5px;
  letter-spacing:1.4px;
  color:#6be9ff;
  margin:0;
  padding:2px 0 20px 40px;
  text-transform:none;
  position:relative
}
#dock #chatlog .day:after { display:none }
#dock #chatlog .day:before,#dock #chatlog article:before {
  content:"";
  position:absolute;
  flex:none;
  left:10px;
  top:0;
  bottom:0;
  width:2px;
  height:auto;
  background:linear-gradient(var(--from,var(--accent,#43e8ff)),var(--accent,#43e8ff));
  opacity:.75;
  box-shadow:0 0 8px var(--accent,#43e8ff)
}
#dock #chatlog>.day:first-child:before { background:linear-gradient(transparent,#8fc3ff) }
#dock #chatlog>article:last-child:before { background:linear-gradient(var(--accent),transparent) }
#dock #chatlog article,#dock #chatlog article:hover {
  position:relative;
  border:0!important;
  background:none!important;
  margin:0!important;
  padding:0 4px 28px 40px!important
}
#dock #chatlog article.mine { --accent:#8fc3ff!important }
#dock #chatlog article:after {
  content:"";
  position:absolute;
  clear:none;
  left:5.5px;
  top:5px;
  width:11px;
  height:11px;
  border-radius:50%;
  background:#fff;
  box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 55%,transparent),0 0 9px 2px var(--accent)
}
#dock #chatlog article:focus { outline:0!important }
#dock #chatlog article:focus-visible .lead,#dock #chatlog article:focus-visible .prose {
  color:#fff;
  text-shadow:0 0 18px var(--accent)
}
#dock #chatlog .byline { gap:10px; flex-wrap:nowrap }
#dock #chatlog .byline b { ${wg}font-size:12px; color:var(--accent) }
#dock #chatlog .byline time {
  opacity:.85;
  color:#8fabc8;
  font-size:12.5px;
  font-variant-numeric:tabular-nums
}
#dock #chatlog .byline .room {
  font-size:12.5px;
  color:var(--c);
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
#dock #chatlog .dest { display:none }
#dock #chatlog article:hover .dest { display:inline; font-size:12px }
#dock #chatlog .prose { font-size:15px; line-height:1.55; color:#a9c0d8; margin:3px 0 2px }
#dock #chatlog .mine .prose { color:#e6f3ff }
#dock #chatlog .prose .lead {
  display:block;
  font-size:16.5px;
  line-height:1.4;
  font-weight:600;
  color:#f4fbff;
  margin-bottom:4px
}
#dock #chatlog .prose strong { color:#e6f3ff }
#dock #chatlog .tagline { display:none }
#dock #chatlog button.link { color:#6be9ff; background:none; padding:4px 0; margin:0 }
#dock #chatlog button.capture { margin-top:-4px; color:#8fabc8 }
#dock #compose {
  display:grid;
  grid-template-columns:auto minmax(0,1fr) auto;
  align-items:end;
  gap:0 10px;
  background:none!important;
  border:0!important;
  border-bottom:1px solid #43e8ff77!important;
  border-radius:0!important;
  padding:0 0 10px!important;
  box-shadow:0 14px 18px -16px #43e8ff!important
}
#dock #compose:focus-within { border-color:#43e8ff!important; box-shadow:0 18px 22px -16px #43e8ff!important }
#dock #compose #projectTag { grid-column:1/-1; margin:0 0 4px }
#dock #compose>.row { display:contents }
#dock #compose #dict { grid-column:1; grid-row:2 }
#dock #compose #msg {
  grid-column:2;
  grid-row:2;
  min-height:40px;
  height:40px;
  field-sizing:content;
  height:auto;
  max-height:180px;
  padding:9px 0;
  font-size:15.5px;
  line-height:1.45
}
#dock #compose [data-a=postmsg] { grid-column:3; grid-row:2 }
#dock #compose #dict,#dock #compose [data-a=postmsg] {
  font-size:0!important;
  width:38px;
  height:38px;
  padding:0!important;
  display:grid;
  place-items:center;
  border-radius:50%!important;
  margin:0
}
#dock #compose #dict { background:none!important; border:0!important; color:#43e8ff; box-shadow:none }
#dock #compose #dict .ico { display:block; width:20px; height:20px; margin:0 }
#dock #compose #dict.recording { color:#ffb347; box-shadow:0 0 0 1px #ffb347,0 0 18px #ffb34788!important }
#dock #compose #micCheckBtn { display:none!important }
#dock #compose [data-a=postmsg],#cmd .go { position:relative }
#dock #compose [data-a=postmsg] {
  background:linear-gradient(#a5f7ff,#32bfd8)!important;
  box-shadow:0 0 20px #43e8ff77
}
#compose [data-a=postmsg]:before,#cmd .go:before {
  content:"";
  position:absolute;
  inset:0;
  margin:auto;
  width:20px;
  height:20px;
  background:currentColor;
  -webkit-mask:${arrow};
  mask:${arrow}
}
#compose [data-a=postmsg]:before { background:#04202b }
#thread .lsFoot { display:flex; align-items:center; gap:8px; font-size:12.5px; color:#7f9bb8 }
#thread .lsFoot #to {
  flex:0 0 auto!important;
  width:auto;
  appearance:none;
  field-sizing:content;
  border:0!important;
  background:none!important;
  box-shadow:none!important;
  color:#cfe6f7;
  font-size:12.5px;
  padding:2px 0!important;
  cursor:pointer
}
#thread .lsFoot #to:focus-visible { outline:1px solid #43e8ff }
#thread .lsFoot #turn {
  margin-left:auto;
  background:none!important;
  border:0!important;
  box-shadow:none!important;
  color:#8fabc8;
  padding:2px 0;
  font-size:12.5px
}
#thread .lsFoot #turn .ico { width:15px; height:15px; margin-right:6px }
#thread .lsFoot #turn:hover { color:#dffbff }
#thread .lsFoot #turn.recording { color:#ffb347 }
#delivery { opacity:.75; color:#8fabc8 }
/* the bar under the floor */
#floorPanel #cmd { padding:8px 14px 6px }
#cmd form {
  height:60px;
  padding:0 8px!important;
  gap:14px!important;
  border-radius:30px!important;
  border:0!important;
  background:linear-gradient(90deg,#0c2237,#081322)!important;
  box-shadow:0 0 0 1px #43e8ff55,0 0 34px #43e8ff2b!important
}
#cmd form:focus-within { box-shadow:0 0 0 1px #43e8ff,0 0 44px #43e8ff55!important }
#cmd button.orb {
  width:44px!important;
  height:44px!important;
  border:0!important;
  color:#04202b!important;
  background:radial-gradient(circle at 50% 35%,#c9fbff,#32bfd8)!important;
  box-shadow:0 0 22px #43e8ff88!important
}
#cmd button.orb:before { display:none }
#cmd button.orb.live {
  background:radial-gradient(circle at 50% 35%,#ffe2b8,#ffa52e)!important;
  box-shadow:0 0 28px #ffb347!important
}
#cmd input,#cmd input:focus {
  font-size:17px!important;
  border:0!important;
  box-shadow:none!important;
  background:none!important
}
#cmd input::placeholder { color:#8fabc8 }
#cmd .where {
  ${wg}font-size:11.5px;
  color:var(--c);
  white-space:nowrap;
  display:flex;
  align-items:center;
  gap:7px
}
#cmd .where:before {
  content:"";
  width:6px;
  height:6px;
  border-radius:50%;
  background:var(--c);
  box-shadow:0 0 9px var(--c)
}
#cmd .mode { border:0!important; padding:0!important; gap:4px; flex-direction:row-reverse }
#cmd .mode button,#cmd .mode button.on {
  background:none!important;
  box-shadow:none!important;
  color:#6f8ba8;
  padding:8px!important
}
#cmd .mode button.on { color:#eafcff; text-shadow:0 0 14px #43e8ff }
#cmd .mode button:hover { color:#dffbff }
#cmd .go {
  font-size:0!important;
  width:44px;
  height:44px;
  padding:0!important;
  display:grid!important;
  place-items:center;
  border-radius:50%!important;
  background:none!important;
  color:#43e8ff!important;
  box-shadow:inset 0 0 0 1.5px #43e8ff!important
}
#cmd .go:hover {
  color:#04202b!important;
  background:#6df0ff!important;
  box-shadow:0 0 24px #43e8ffaa!important
}
#cmd .run {
  background:none!important;
  border:0!important;
  box-shadow:none!important;
  backdrop-filter:none;
  padding:0 12px 4px!important;
  margin:0 0 6px!important
}
#cmd .run.on { display:flex; align-items:center; gap:16px }
#cmd .steps { flex:none; flex-wrap:nowrap!important; gap:12px!important; font-size:14px!important; order:0 }
#cmd .steps span { border:0!important; padding:0!important; box-shadow:none!important; white-space:nowrap }
#cmd .steps .now { color:#ffb347!important }
#cmd .steps .now i { background:#ffb347!important; box-shadow:0 0 9px #ffb347 }
#cmd .steps button { padding:0 2px!important }
#cmd .what {
  order:-1;
  flex:1;
  min-width:0;
  margin:0!important;
  font-size:14px!important;
  color:#8fabc8;
  display:block;
  white-space:nowrap;
  text-overflow:ellipsis
}
#cmd .what em { color:#d5e6f5; font-weight:400 }
#cmd .way {
  flex:0 0 16%;
  height:3px;
  border-radius:3px;
  background:linear-gradient(90deg,#ffb347 var(--done,0%),#ffffff1c var(--done,0%));
  box-shadow:0 0 14px #ffb34733
}
#cmd .way[hidden] { display:none }
@media(max-width:1100px) {
  #cmd .where,#cmd .way { display:none }
}
@media(max-width:850px) {
  #cmd .run.on { flex-wrap:wrap; gap:4px 12px }
  #cmd .what { flex-basis:100% }
}
@media(max-width:520px) {
  #cmd form { height:auto; border-radius:22px!important; padding:8px!important }
  #cmd .go { min-width:44px!important; justify-self:end }
}
`;
  document.head.append(css);
  const icon = d =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      d +
      '"/></svg>';
  const $id = i => document.getElementById(i);
  const make = (cls, html) => {
    const e = document.createElement("div");
    e.className = cls;
    e.innerHTML = html || "";
    return e;
  };
  const old = $id("channel").parentElement;
  const filters = thread.querySelector(".filters");
  const head = make(
    "lsHead",
    '<button type=button data-ls=find aria-label="Filter messages" title="Filter messages" aria-expanded=false>' +
      icon("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l5 5") +
      '</button><button type=button data-ls=tasks>Tasks</button><button type=button data-ls=hide>Hide</button>'
  );
  const foot = make("lsFoot", "<span>To</span>");
  head.prepend($id("channel"));
  foot.append($id("to"), $id("turn"));
  old.classList.add("lsOld");
  old.before(head);
  $id("compose").after(foot);
  filters.hidden = true;
  const send = document.querySelector("#compose [data-a=postmsg]");
  send.setAttribute("aria-label", "Send");
  send.title = "Send (Ctrl + Enter)";
  const finder = head.querySelector("[data-ls=find]");
  const find = v => {
    filters.hidden = !v;
    finder.setAttribute("aria-expanded", v);
    if (v) $id("messageFind").focus();
    else if ($id("messageFind").value || $id("messageFrom").value) {
      $id("messageFind").value = "";
      $id("messageFrom").value = "";
      chatFeed(true);
    }
  };
  head.addEventListener("click", e => {
    const b = e.target.closest("[data-ls]");
    if (!b) return;
    if (b.dataset.ls === "find") find(filters.hidden);
    else if (b.dataset.ls === "tasks") $id("qmode").click();
    else $id("dockHide")?.click();
  });
  // The first sentence becomes the main point, and the project's name moves up beside the author.
  function tidy() {
    const today = dayLabel.format(new Date());
    for (const d of log.querySelectorAll(".day")) if (d.textContent === today) d.textContent = "Today";
    let from = "";
    for (const a of log.querySelectorAll("article")) {
      const tint = a.style.getPropertyValue("--accent");
      if (from) a.style.setProperty("--from", from);
      from = a.classList.contains("mine") ? "#8fc3ff" : tint;
      const p = a.querySelector(".prose");
      if (!p || p.dataset.ls) continue;
      p.dataset.ls = "1";
      const end = p.lastElementChild;
      const tag = end && end.textContent.trim().match(/^\[?([^\]\n]{1,40})\]?$/);
      const r =
        tag && (end.classList.contains("tagline") || /^\[/.test(end.textContent.trim()))
          ? rooms.indexOf(tag[1])
          : -1;
      if (r >= 0 && !a.querySelector(".byline .room")) {
        end.classList.add("tagline");
        const s = document.createElement("span");
        s.className = "room";
        s.style.setProperty("--c", colors[r]);
        s.textContent = rooms[r];
        a.querySelector(".byline b").after(s);
      }
      const first = p.firstElementChild;
      if (
        a.classList.contains("mine") ||
        !first ||
        first.tagName !== "DIV" ||
        first.classList.contains("spacer")
      )
        continue;
      const t = first.textContent;
      const m = t.match(/^.{6,170}?[.!?](?=\s|$)/);
      const cut = m ? m[0].length : t.length <= 170 ? t.length : 0;
      if (!cut) continue;
      const range = document.createRange();
      const walk = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
      let n;
      let at = 0;
      range.setStart(first, 0);
      while ((n = walk.nextNode())) {
        if (at + n.length >= cut) {
          range.setEnd(n, cut - at);
          break;
        }
        at += n.length;
      }
      const lead = document.createElement("span");
      lead.className = "lead";
      lead.append(range.extractContents());
      const rest = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
      {
        let k;
        while ((k = rest.nextNode()))
          if (k.textContent) {
            k.textContent = k.textContent.replace(/^[\s\u00a0]+/, "");
            if (k.textContent) break;
          }
      }
      first.prepend(lead);
    }
  }
  let due = 0;
  const later = () => {
    if (!due)
      due = requestAnimationFrame(() => {
        due = 0;
        tidy();
      });
  };
  new MutationObserver(later).observe(log, { childList: true, subtree: true });
  tidy();
  if (!cmd) return;
  const where = document.createElement("span");
  const way = make("way");
  where.className = "where";
  way.hidden = true;
  cmd.querySelector(".mode").before(where);
  cmd.querySelector(".steps").after(way);
  // The amber line shows real steps only: plan, work, wrap-up, as the task runner reports them.
  function bar() {
    const r = current();
    const run = host && host.run;
    const live =
      cmd.querySelector(".run.on .steps .now") && run && ["plan", "work", "wrapup"].includes(run.phase);
    where.textContent = rooms[r];
    where.style.setProperty("--c", colors[r]);
    way.hidden = !live;
    if (live) {
      const n = Math.min(3, run.step || { plan: 1, work: 2, wrapup: 3 }[run.phase]);
      way.style.setProperty("--done", Math.round((n - .5) / 3 * 100) + "%");
      way.title = "Step " + n + " of 3";
    }
  }
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    bar();
    return r;
  };
  addEventListener("studio-context", bar);
  bar();
})();
