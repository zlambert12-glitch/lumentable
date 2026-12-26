// The same screens arranged for a phone, plus the Phone page on the PC that turns the private website on. Loads last.
(function () {
  "use strict";
  const root = document.documentElement;
  const body = document.body;
  const rail = document.getElementById("rail");
  const stage = document.getElementById("stage");
  if (!rail || !stage) return;
  const small = matchMedia("(max-width:760px),(max-height:520px) and (pointer:coarse)");
  const touch = matchMedia("(hover:none) and (pointer:coarse)");

  const css = document.createElement("style");
  css.textContent = `
#phTabs,#phMore { display:none }
.ph {
  --sb:max(0px,env(safe-area-inset-bottom) - 10px);
  /* the home bar itself only needs the lowest 14 */
  --tabs:calc(64px + var(--sb));
  --top:calc(52px + env(safe-area-inset-top));
  --sl:env(safe-area-inset-left);
  --sr:env(safe-area-inset-right);
  height:100%;
  overflow:hidden;
  -webkit-text-size-adjust:100%;
  overscroll-behavior:none;
  background:#050914
}
/* A Home Screen app on some iPhones gets a page one status bar too short, which leaves a dead band under the bottom bar. */
@media(display-mode:standalone) {
  .ph { min-height:calc(100% + env(safe-area-inset-top)) }
}
/* A page that starts behind the clock (a Home Screen icon from before the clock had its own strip) already ends above the home bar.
   One that starts below the clock reaches the bottom. Left to CSS, because an iPhone reports these sizes a moment after loading. */
.ph.short { --sb:max(0px,env(safe-area-inset-bottom) - 10px - env(safe-area-inset-top)) }
.ph body {
  position:fixed;
  inset:0;
  height:auto;
  min-height:0;
  width:auto;
  overflow:hidden!important;
  overscroll-behavior:none;
  -webkit-tap-highlight-color:transparent
}
.ph input,.ph textarea,.ph select { font-size:16px!important }
.ph #winbar,
.ph #floorEdge,
.ph #brain .edge,
.ph main>footer,
.ph main>.sub,
.ph main>.row,
.ph #rail,
.ph kbd,
.ph #dockHide {
  display:none!important
}
/* top bar */
.ph header {
  position:absolute!important;
  left:0;
  right:0;
  top:0;
  height:var(--top)!important;
  min-height:0!important;
  margin:0!important;
  padding:env(safe-area-inset-top) calc(8px + var(--sr)) 0 calc(14px + var(--sl))!important;
  display:flex!important;
  align-items:center;
  gap:2px!important;
  flex-wrap:nowrap!important;
  z-index:20
}
.ph header .brand { padding:0; margin:0 auto 0 0 }
.ph header .brand img { width:140px; height:26px }
.ph header nav,.ph header>.badge,.ph header>button { display:none!important }
.ph header>button.phb {
  display:grid!important;
  place-items:center;
  width:44px;
  height:44px;
  padding:0!important;
  margin:0;
  border:0!important;
  background:none!important;
  box-shadow:none!important;
  color:#9fd9ee
}
.ph .phb svg { width:22px; height:22px; margin:0 }
/* one screen at a time between the two bars */
.ph main {
  position:absolute!important;
  left:var(--sl);
  right:var(--sr);
  top:var(--top);
  bottom:var(--tabs);
  max-width:none!important;
  padding:0!important;
  margin:0!important;
  overflow:hidden
}
.ph #layout { display:block!important; height:100%!important; margin:0!important; padding:0!important }
.ph #floorPanel {
  height:100%!important;
  min-height:0!important;
  margin:0!important;
  border:0!important;
  border-radius:0!important;
  background:none!important;
  box-shadow:none!important;
  display:flex!important;
  flex-direction:column;
  overflow:hidden
}
.ph #stage { flex:1 1 0!important; height:auto!important; min-height:0!important; border-radius:0!important }
.ph #library { flex:1 1 0!important; height:auto!important; min-height:0!important }
.ph #stage .tools { display:none!important }
.ph #stage .holo { width:92%; top:12px }
.ph #stage .holo b { font-size:20px }
.ph #stage .holo span { font-size:14px }
.ph #stage:has(#runbar:not([hidden])) .holo { top:62px }
.ph #stage .picks {
  left:0;
  right:0;
  bottom:6px;
  transform:none;
  max-width:none;
  overflow-x:auto;
  overflow-y:hidden;
  padding:0 10px;
  scrollbar-width:none;
  gap:0
}
.ph #stage .picks:before,.ph #stage .picks:after { content:""; margin:auto }
.ph #stage .picks button { flex:none; width:36px; height:44px }
.ph #stage .picks button.set { width:auto }
.ph #stage .picks button span { display:none }
.ph #stage .picks i { flex:none; margin:13px 3px }
.ph #stage .seat { font-size:15px }
.ph #stage .words .say { font-size:15.5px }
.ph #cmd { flex:none; padding:8px 12px!important; background:none!important; border:0!important }
.ph #floorPanel>#agents { display:none!important }
.ph #cmd form {
  display:grid;
  grid-template-columns:44px minmax(0,1fr) auto!important;
  grid-template-rows:auto auto;
  gap:8px!important
}
.ph #cmd button { min-height:44px }
/* tasks and messages open over the screen */
.ph #dock,.ph body.tuck #dock,.ph body.brain-full #dock {
  position:fixed!important;
  left:0!important;
  right:0!important;
  top:var(--top)!important;
  bottom:var(--tabs)!important;
  width:auto!important;
  height:auto!important;
  max-height:none!important;
  margin:0!important;
  padding:8px calc(14px + var(--sr)) 8px calc(14px + var(--sl))!important;
  border:0!important;
  border-radius:0!important;
  background:#060b15!important;
  z-index:47!important;
  visibility:hidden;
  transform:translateY(24px)!important;
  opacity:0;
  transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s,visibility .3s
}
.ph body.floor-dock #dock,.ph body.brain-dock #dock {
  visibility:visible;
  transform:none!important;
  opacity:1
}
.ph #dock button,.ph #dock select { min-height:40px }
.ph #dock #compose textarea { min-height:52px }
.ph #compose .row { flex-wrap:nowrap }
.ph #compose button { font-size:14px!important }
/* the picture screens */
.ph .page,.ph #pics {
  left:0!important;
  right:0!important;
  top:var(--top)!important;
  bottom:var(--tabs)!important
}
.ph .page>.in,.ph #pics .wall { padding:18px calc(16px + var(--sr)) 28px calc(16px + var(--sl)) }
.ph .page h2,.ph #pics h2 { font-size:22px }
.ph .page button,.ph #pics .names button { min-height:44px }
.ph #money .plot { height:250px; min-height:0 }
.ph #money .when { justify-content:space-between; width:100%; padding-top:4px }
.ph #money .hd p { font-size:14px }
.ph #money .row { grid-template-columns:minmax(0,1fr) 64px minmax(84px,auto); gap:10px; min-height:72px }
.ph #money .row b { font-size:16px }
.ph #music .ring { width:min(300px,78vw,44vh) }
.ph #music .ctl { gap:20px }
.ph #music .hd { flex-wrap:wrap }
.ph #music .hd .r { gap:14px; flex-wrap:wrap }
.ph #music .ctl button:not(.pp) { min-width:36px }
.ph #pics .names { flex-wrap:nowrap; overflow-x:auto; width:100%; scrollbar-width:none }
.ph #pics .names button { flex:none }
.ph #pics .foot { gap:8px 18px; padding:10px 16px }
.ph #pics .foot p b { font-size:16px }
.ph #discord {
  left:0!important;
  top:var(--top)!important;
  right:0!important;
  bottom:var(--tabs)!important;
  z-index:46!important;
  width:auto!important;
  height:auto!important
}
.ph #discord .head { display:none }
.ph #discord .view { top:0!important }
.ph #discord .chs { padding-bottom:18px!important }
.ph #discord.list .foot {
  position:static!important;
  padding:14px 18px 34px!important;
  border-radius:0;
  background:none!important
}
.ph #discord .ch { min-height:44px }
.ph #discord .m { gap:12px; margin-bottom:22px }
.ph #discord form { right:12px!important }
.ph body.brain-full>#brain { top:var(--top)!important; bottom:var(--tabs)!important }
.ph #brain .bar { left:12px; right:12px; top:8px; flex-wrap:wrap }
.ph #brain .crumb { font-size:17px }
.ph #brain .bar button { min-height:36px }
.ph #brain .card { left:12px; right:12px; bottom:12px; width:auto }
.ph #brain .legend { display:none }
.ph #brain .bt { max-width:50vw; box-sizing:border-box; overflow:hidden; text-overflow:ellipsis }
/* home */
.ph #home { bottom:var(--tabs)!important }
.ph #home .top {
  left:calc(14px + var(--sl));
  right:calc(8px + var(--sr));
  top:env(safe-area-inset-top);
  height:52px;
  gap:0
}
.ph #home .top .brand img { width:150px; height:28px }
.ph #home .clock,
.ph #home .top [data-h=rooms],
.ph #home .top [data-h=voice],
.ph #home .top [data-h=search] {
  display:none
}
.ph #home .team {
  left:0;
  right:0;
  top:calc(66px + env(safe-area-inset-top));
  transform:none;
  display:flex;
  justify-content:center;
  gap:22px
}
.ph #home .team:has(.ag:nth-child(4)) {
  justify-content:flex-start;
  gap:14px;
  overflow-x:auto;
  padding:4px 16px 0;
  scrollbar-width:none
}
.ph #home .team:has(.ag:nth-child(4)) .ag { flex:none }
.ph #home .ag { flex-direction:column; gap:3px; text-align:center }
.ph #home .ag .o { width:50px; height:50px; font-size:18px }
.ph #home .ag div { display:block!important }
.ph #home .ag b { font-size:13px }
.ph #home .ag small {
  display:block;
  font-size:12px;
  max-width:104px;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap
}
.ph #home #brain { inset:calc(164px + env(safe-area-inset-top)) -14vw 114px }
/* what is going on: one quiet row above the line, instead of nothing at all */
.ph #home .now {
  display:flex;
  justify-content:center;
  flex-wrap:wrap;
  gap:6px 20px;
  left:16px;
  right:16px;
  top:auto;
  bottom:226px;
  width:auto;
  transform:none
}
.ph #home.split .now { transform:none }
.ph #home .now button { width:auto; min-height:44px; border:0; padding:0; text-align:center }
.ph #home .now button[data-h=last] { display:none }
.ph #home .now small { font-size:13px }
.ph #home .now span { font-size:15px; margin-top:1px }
.ph #home .say,.ph #home.split .say {
  left:0;
  right:0;
  width:auto;
  transform:none;
  padding:0 18px;
  bottom:88px
}
.ph #home .rings { height:54px }
.ph #home .cap { font-size:21px; text-wrap:balance }
.ph #home .cap.long { font-size:18px }
.ph #home form,.ph #home.split form {
  left:12px;
  right:12px;
  width:auto;
  transform:none;
  bottom:14px;
  height:58px
}
.ph #home .tips { display:none }
.ph #home .win {
  left:0;
  right:0;
  top:var(--top);
  bottom:0;
  width:auto;
  border-radius:18px 18px 0 0;
  padding:22px 18px 28px;
  z-index:6;
  background:#070f1e
}
.ph #home .win .x { width:44px; height:44px; right:8px; top:8px }
.ph #home .win h2 { font-size:23px; padding-right:40px }
/* tasks, new task, history */
.ph #floorPanel>.scr {
  flex:1 1 0;
  min-height:0;
  height:auto!important;
  overflow:auto!important;
  padding:12px 14px 20px!important;
  -webkit-overflow-scrolling:touch
}
.ph #floorPanel:has(>.scr:not([hidden])) { height:100%!important }
.ph #floorPanel:has(>.scr:not([hidden]))>#cmd { display:none!important }
.ph #tasks .flow { flex:none }
.ph .scr button { min-height:40px }
.ph #past .river { flex:none; height:46vh; min-height:220px }
/* dialogs fill the screen */
.ph dialog,.ph dialog[data-kind] {
  width:100%!important;
  max-width:none!important;
  height:auto;
  max-height:calc(100dvh - env(safe-area-inset-top) - 10px)!important;
  margin:auto 0 0!important;
  border-radius:18px 18px 0 0!important;
  padding:18px calc(16px + var(--sr)) calc(18px + env(safe-area-inset-bottom)) calc(16px + var(--sl))!important;
  overflow:auto;
  box-sizing:border-box
}
.ph dialog button { min-height:42px }
.ph .ws .foot,.ph #delivery,.ph #brain .bar [data-b=close] { display:none!important }
.ph #discord .foot { position:absolute!important; bottom:10px; padding:6px 14px 6px 0 }
.ph #past .names button { min-height:0 }
.ph #discord.slim .sky h2 {
  font-size:clamp(13px,3.7vw,20px);
  top:18px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
.ph #discord.slim .find { top:50px; height:44px }
.ph #discord.slim .chs { padding-top:108px }
.ph dialog.ws {
  width:100%!important;
  max-width:none!important;
  padding:0 var(--sr) env(safe-area-inset-bottom) var(--sl)!important
}
.ph #wsProjects,.ph #wsFind { width:100%!important; max-width:none!important }
.ph #wsProjects form { flex-wrap:wrap }
.ph #wsProjects input[name=name] { flex:1 1 calc(100% - 60px) }
@media(max-height:520px) {
  .ph #discord.slim .log { top:52px; bottom:62px }
  .ph #discord.slim form { bottom:8px }
  .ph #discord.slim .core { top:26px!important }
  .ph #discord.slim .core small,.ph #discord.slim .more { display:none }
  .ph #discord.slim .back { top:4px }
  .ph #discord.slim .back img { width:38px; height:38px }
}
/* bottom bar */
.ph #phTabs {
  position:fixed;
  left:0;
  right:0;
  bottom:0;
  height:var(--tabs);
  padding:0 var(--sr) var(--sb) var(--sl);
  box-sizing:border-box;
  z-index:75;
  display:flex;
  flex-wrap:nowrap;
  gap:0;
  background:#050a15f5;
  border-top:1px solid #43e8ff2e;
  box-shadow:0 -10px 30px #0009
}
#phTabs button {
  flex:1 1 auto;
  /* long words get more room, so all six can be as large as possible */
  min-width:44px;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:3px;
  border:0;
  background:none;
  box-shadow:none;
  color:#c6d8ea;
  font:400 clamp(11px,3.4vw,16px)/1.2 Bahnschrift,'Segoe UI',sans-serif;
  padding:0;
  position:relative
}
#phTabs svg,#phMore svg {
  width:22px;
  height:22px;
  margin:0;
  fill:none;
  stroke:currentColor;
  stroke-width:1.7;
  stroke-linecap:round;
  stroke-linejoin:round
}
#phTabs svg { width:24px; height:24px }
/* The page stops short of the glass on these phones: sit at the very bottom of what there is. */
.ph.short #phTabs button { justify-content:flex-end; padding-bottom:3px }
#phTabs .on { color:#fff; text-shadow:0 0 12px #43e8ff }
#phTabs .on svg { filter:drop-shadow(0 0 7px #43e8ff) }
#phTabs .on:before {
  content:"";
  position:absolute;
  top:-1px;
  left:26%;
  right:26%;
  height:2px;
  background:#43e8ff;
  box-shadow:0 0 12px #43e8ff
}
.ph #phMore:not([hidden]) {
  display:block;
  position:fixed;
  inset:0 0 var(--tabs);
  z-index:74;
  overflow:auto;
  padding:calc(18px + env(safe-area-inset-top)) calc(16px + var(--sr)) 28px calc(16px + var(--sl));
  background:radial-gradient(ellipse 90% 50% at 50% 0,#0b1d38,#060b17 60%,#04070f);
  animation:screenin .25s ease;
  -webkit-overflow-scrolling:touch
}
#phMore h3 { margin:24px 0 10px; font:400 13px Bahnschrift,sans-serif; letter-spacing:1.5px; color:#6be9ff }
#phMore h3:first-child { margin-top:0 }
#phMore .g { display:grid; grid-template-columns:repeat(auto-fill,minmax(98px,1fr)); gap:10px }
#phMore .g button {
  min-height:76px;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:8px;
  border:1px solid #43e8ff26;
  border-radius:14px;
  background:#0a162a99;
  color:#cfe6f7;
  font:400 13px/1.25 Bahnschrift,'Segoe UI',sans-serif;
  text-align:center;
  padding:8px 4px;
  box-shadow:none
}
#phMore .g .on { border-color:#43e8ff; color:#fff; box-shadow:0 0 18px #43e8ff33,inset 0 0 16px #43e8ff14 }
#phMore .g em { font-style:normal; color:#6ff0c0 }
#phMore .l { display:grid; grid-template-columns:repeat(auto-fill,minmax(155px,1fr)); gap:0 16px }
#phMore .l h4 {
  grid-column:1/-1;
  margin:18px 0 2px;
  font:400 13px Bahnschrift,sans-serif;
  letter-spacing:.8px;
  color:#7fa3c4
}
#phMore .l button {
  min-height:48px;
  display:flex;
  align-items:center;
  gap:12px;
  text-align:left;
  border:0;
  border-bottom:1px solid #ffffff10;
  border-radius:0;
  background:none;
  box-shadow:none;
  color:#dcebfa;
  font:400 16px Sora,'Segoe UI',sans-serif;
  padding:0 2px
}
#phMore .l u {
  flex:none;
  width:9px;
  height:9px;
  border-radius:50%;
  background:var(--t);
  box-shadow:0 0 10px var(--t)
}
#phMore .l .on { color:#fff; text-shadow:0 0 14px var(--t) }
#phMore .l s { margin-left:auto; text-decoration:none; color:#7f9bb8; font-size:13px }
/* typing: the keyboard takes the lower half, so the bar steps aside */
.ph.typing { --tabs:0px }
.ph.typing #phTabs { display:none }
.ph.typing #home .team,.ph.typing #home .now,.ph.typing #home .rings { display:none }
/* sideways */
@media(max-height:520px) {
  .ph { --top:calc(42px + env(safe-area-inset-top)); --tabs:calc(44px + var(--sb)) }
  .ph #phTabs button { flex-direction:row; gap:8px; font-size:14px }
  .ph #home .top { height:42px }
  .ph header>button.phb { height:40px }
  .ph #home .team { left:calc(16px + var(--sl)); right:auto; top:52px; flex-direction:column; gap:6px }
  .ph #home .ag { flex-direction:row }
  .ph #home .ag .o { width:38px; height:38px; font-size:15px }
  .ph #home .ag small { display:none }
  .ph #home #brain { inset:20px 20vw 60px }
  .ph #home #brain .bt { display:none }
  .ph #home .say,.ph #home.split .say { bottom:66px }
  .ph #home .rings,.ph #home .now { display:none }
  .ph #home .cap { font-size:18px; -webkit-line-clamp:2 }
  .ph #home form,.ph #home.split form { bottom:6px; height:50px; left:16vw; right:16vw }
  .ph #home .mic { flex-basis:40px; height:40px }
  .ph #cmd form {
    grid-template-rows:auto!important;
    grid-template-columns:auto 44px minmax(0,1fr) auto!important
  }
  .ph #cmd input { grid-column:auto!important }
  .ph #cmd .mode { grid-column:auto!important }
  .ph #cmd .cmdhint { display:none }
  .ph #cmd { padding:4px 12px!important }
  .ph #music .in { grid-template-columns:minmax(0,1fr) minmax(0,1fr) }
  .ph #past .river { height:62vh; min-height:150px }
}
@media(prefers-reduced-motion:reduce) {
  .ph #dock,.ph #phMore { transition:none!important; animation:none!important }
}
`;
  document.head.append(css);

  const svg = d =>
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      d.split("|").map(x => '<path d="' + x + '"/>').join("") +
      "</svg>";
  const ICON = {
    home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
    today: "M5 6h14v14H5z|M5 10h14M9 3v4M15 3v4|M9 15l2 2 4-4",
    floor: "M12 3l8 4.500v9L12 21l-8-4.500v-9z|M12 12l8-4.500M12 12v9M12 12L4 7.500",
    tasks: "M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 20l1.500 1.500L8 19M12 6h8M12 13h8M12 20h8",
    chat: "M4 5h16v11H11l-5 4v-4H4z",
    more: "M5 6h14M5 12h14M5 18h14",
    find: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500L20 20",
    plus: "M12 5v14M5 12h14",
    mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3",
    help: "M9 9a3 3 0 1 1 4 2.800c-.700.300-1 .900-1 1.700M12 17v.100|M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18"
  };
  // Where that band stays, the page already ends above the home bar, so the tabs need no room of their own for it.
  const band = () => {
    const own = navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;
    const gap = Math.max(screen.width, screen.height) - innerHeight;
    root.classList.toggle("short", own && innerHeight > innerWidth && gap > 20 && gap < 90);
  };
  band();
  addEventListener("resize", () => setTimeout(band, 80));
  const has = c => body.classList.contains(c);
  const el = id => document.getElementById(id);

  // ---- Going somewhere: close what lies on top first, then press the real button ----
  function clear() {
    more.hidden = true;
    if (has("floor-dock")) el("floorEdge")?.click();
    if (has("brain-full")) StudioBrain.hide();
    if (has("home-on")) StudioHome.leave();
    for (const s of [
      window.StudioPictures,
      window.StudioMoney,
      window.StudioToday,
      window.StudioBackup,
      window.StudioTeam,
      window.StudioMusic
    ])
      s && s.hide(true);
  }
  const press = b => {
    clear();
    b && b.click();
    light();
  };
  const railButton = a => rail.querySelector('[data-a="' + a + '"]');
  const TABS = [
    [
      "home",
      "Home",
      () => {
        clear();
        StudioHome.enter();
      }
    ],
    ["today", "Today", () => press(el("todayBtn"))],
    ["floor", "Floor", () => press(railButton("home"))],
    ["tasks", "Tasks", () => press(railButton("taskscreen"))],
    [
      "chat",
      "Chat",
      () => {
        clear();
        if (!has("floor-dock")) document.querySelector("header [data-a=chat]").click();
      }
    ],
    [
      "more",
      "More",
      () => {
        more.hidden ? openMore() : more.hidden = true;
      }
    ]
  ];

  const tabs = document.createElement("nav");
  tabs.id = "phTabs";
  tabs.setAttribute("aria-label", "Screens");
  tabs.innerHTML = TABS.map(t =>
    '<button type=button data-t="' +
      t[0] +
      '">' +
      svg(ICON[t[0]]) +
      "<span>" +
      t[1] +
      "</span></button>").join("");
  const more = document.createElement("section");
  more.id = "phMore";
  more.hidden = true;
  more.setAttribute("aria-label", "All screens");
  body.append(more, tabs);
  tabs.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    TABS.find(t => t[0] === b.dataset.t)[2]();
    light();
  });

  let targets = [];
  function openMore() {
    targets = [];
    const n = f => targets.push(f) - 1;
    const word = b => {
      const c = b.cloneNode(true);
      c.querySelectorAll("svg,em,.on-air,.right").forEach(x => x.remove());
      return c.textContent.trim();
    };
    const tile = (label, icon, f, on, extra) =>
      '<button type=button data-n="' +
        n(f) +
        '"' +
        (on ? " class=on" : "") +
        ">" +
        icon +
        "<span>" +
        esc(label) +
        "</span>" +
        (extra || "") +
        "</button>";
    const where = spot();
    const shut = [...folded];
    folded.clear(); // everything shows here
    side();
    const screens = [...rail.children].filter(b =>
      b.tagName === "BUTTON" && b.id !== "phoneBtn" && !b.classList.contains("link")).map(b => {
      const i = b.querySelector("svg");
      const count = b.querySelector("em");
      return tile(
        word(b),
        i ? i.outerHTML : "",
        b.id === "homeBtn" ? TABS[0][2] : () => press(b),
        where === (b.id || b.dataset.a),
        count ? "<em>" + esc(count.textContent) + " new</em>" : ""
      );
    });
    const rows = (box, f) => [...box.querySelectorAll("button,.roomGroup")].map(b => {
      if (b.tagName !== "BUTTON") return "<h4>" + esc(b.dataset.group) + "</h4>";
      const c = b.querySelector(".dot,.avatar");
      const k = b.querySelector(".right");
      return '<button type=button data-n="' +
          n(() => {
            if (b.dataset.a !== "room") return press(b);
            clear();
            action("room", +b.dataset.i);
          }) +
          '"' +
          (b.classList.contains("on") ? " class=on" : "") +
          ' style="--t:' +
          (c ? c.style.getPropertyValue("--t") : "#43e8ff") +
          '"><u></u>' +
          esc(f(b)) +
          (k && k.textContent !== "0" ? "<s>" + esc(k.textContent) + "</s>" : "") +
          "</button>";
    }).join("");
    more.innerHTML =
      "<h3>Screens</h3><div class=g>" +
        screens.join("") +
        tile("Messages", svg(ICON.chat), TABS.find(t => t[0] === "chat")[2]) +
        "</div>" +
        "<h3>Do</h3><div class=g>" +
        tile("New task", svg(ICON.plus), () => press(document.querySelector("[data-a=new]"))) +
        tile("Search", svg(ICON.find), () => press(document.querySelector("header [data-a=palette]"))) +
        tile("Mic check", svg(ICON.mic), () => press(el("voiceSettings"))) +
        tile("Help", svg(ICON.help), () => press(document.querySelector("header [data-a=help]"))) +
        "</div>" +
        "<h3>Rooms</h3><div class=l>" +
        rows(el("roomlist"), b => b.querySelector(".roomName").textContent) +
        '<button type=button data-n="' +
        n(() => press(rail.querySelector(".link[data-a=addproject],[data-a=addproject]"))) +
        '" style="--t:#7f9bb8"><u></u>Manage projects</button></div>' +
        "<h3>Team</h3><div class=l>" +
        rows(el("team"), b => {
          const c = b.cloneNode(true);
          c.querySelectorAll(".avatar,svg").forEach(x => x.remove());
          return c.textContent.trim();
        }) +
        "</div>";
    shut.forEach(g => folded.add(g));
    more.hidden = false;
    more.scrollTop = 0;
  }
  more.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    const f = targets[+b.dataset.n];
    more.hidden = true;
    f && f();
    light();
  });

  // ---- Which screen is showing ----
  function spot() {
    if (has("home-on")) return "homeBtn";
    if (has("brain-full")) return "brainBtn";
    if (has("pics-on")) return "picsBtn";
    if (el("money") && !el("money").hidden) return "moneyBtn";
    if (el("music") && !el("music").hidden) return "musicBtn";
    if (el("team2") && !el("team2").hidden) return "team2Btn";
    if (el("backup") && !el("backup").hidden) return "backupBtn";
    if (el("today") && !el("today").hidden) return "todayBtn";
    const b = [...rail.children].find(b => b.dataset.a && b.classList.contains("on"));
    return b ? b.dataset.a : "";
  }
  function light() {
    if (!root.classList.contains("ph")) return;
    const s = spot();
    const t =
      !more.hidden
        ? "more"
        : has("floor-dock") || has("brain-dock")
        ? "chat"
        : s === "homeBtn"
        ? "home"
        : s === "todayBtn"
        ? "today"
        : s === "home"
        ? "floor"
        : s === "taskscreen"
        ? "tasks"
        : s
        ? "more"
        : "floor";
    for (const b of tabs.children) {
      const on = b.dataset.t === t;
      if (b.classList.contains("on") !== on) b.classList.toggle("on", on);
      on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
    }
  }
  new MutationObserver(light).observe(body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(light).observe(rail, { attributes: true, subtree: true, attributeFilter: ["class"] });

  // ---- Search and New task in the top bar ----
  const head = document.querySelector("header");
  const top = (icon, name, sel) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "phb";
    b.hidden = false;
    b.innerHTML = svg(ICON[icon]).replace(
      "<svg",
      '<svg fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'
    );
    b.setAttribute("aria-label", name);
    b.onclick = e => {
      e.stopPropagation();
      press(document.querySelector(sel));
    };
    return b;
  };
  head.append(top("find", "Search", "header [data-a=palette]"), top("plus", "New task", "[data-a=new]"));
  const homeTop = document.querySelector("#home .top");
  if (homeTop) {
    const a = top("find", "Search", "header [data-a=palette]");
    const b = top("plus", "New task", "[data-a=new]");
    homeTop.append(a, b);
  }
  css.textContent += ".phb{display:none}.ph #home .phb{display:grid;place-items:center;width:44px;height:44px}";

  // ---- "Phone" on the PC: turns the private link on, and shows it with a code to scan ----
  const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  if (local && window.StudioPage) {
    let st = null;
    let wait = false;
    let oops = "";
    let fixing = false;
    let coding = false;
    const ask = (op, more_) => api("phone", { op, ...more_ }).then(r => r.result);
    const page = StudioPage(
      "phone",
      "Phone",
      "M7 2.500h10a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 20V4A1.500 1.500 0 0 1 7 2.500z M10.500 18.500h3",
      () => {
        draw();
        load();
      }
    );
    const load = async () => {
      try {
        st = await ask("state");
      } catch (e) {
        oops = e.message;
      }
      draw();
    };
    const TROUBLE = {
      missing: "Cloudflare's program is missing from this install. Run the Studio's setup file again.",
      pass: "Choose a passcode first.",
      failed: "Cloudflare's program did not start.",
      waiting: "The connection dropped. Trying again by itself.",
      key: "Cloudflare did not accept the tunnel key, or it is missing. Paste it again under Fixed address.",
      route: "That address did not lead to this Studio, so it was closed. For a fixed address, check in Cloudflare that the route leads to http://127.0.0.1:",
      port: "Another program is using the Studio's place on this PC. Close it, then reopen the Studio."
    };
    const trouble = s =>
      TROUBLE[s.note]
        ? TROUBLE[s.note] +
          (s.note === "route"
            ? s.port + "." + (s.fixed ? " It tries again by itself in a few minutes." : "")
            : "")
        : "";
    const fixedPart = s =>
      fixing
        ? "<div class=fixed><h2>Fixed address</h2><p class=dim>For a domain of your own. In Cloudflare, make a tunnel and give it a route from your address to http://127.0.0.1:" +
          s.port +
          ". Then paste the install command it shows here, without running it. The key stays on this PC.</p><p><input name=host autocomplete=off spellcheck=false aria-label=\"Address\" placeholder=\"studio.yourdomain.com\" value=\"" +
          esc(s.fixed) +
          "\"></p><p><input name=key type=password autocomplete=off aria-label=\"Tunnel key\" placeholder=\"" +
          (s.fixed ? "Tunnel key, only if it changed" : "Tunnel key from Cloudflare") +
          "\"></p><p class=oops>" +
          esc(oops) +
          "</p><div class=acts><button type=button class=fill data-p=fix>Use this address</button>" +
          (s.fixed ? "<button type=button class=cap data-p=unfix>Back to a temporary address</button>" : "") +
          "<button type=button class=cap data-show=no>Cancel</button></div></div>"
        : "<div class=\"acts fixed\"><button type=button class=cap data-show=fix>" +
          (s.fixed ? "Fixed address: " + esc(s.fixed) : "Use a fixed address") +
          "</button></div>";
    const codePart = s =>
      "<h2>" +
        (s.chosen ? "New passcode" : "Choose a passcode") +
        "</h2><p>At least 10 characters. Your phone asks for it once and then remembers it for 30 days.</p>" +
        (s.chosen ? "<p class=dim>Every phone that is signed in now has to sign in again.</p>" : "") +
        "<p><input name=code type=password autocomplete=new-password aria-label=Passcode placeholder=Passcode></p><p><input name=twice type=password autocomplete=new-password aria-label=\"Same again\" placeholder=\"Same again\"></p><p class=oops>" +
        esc(oops) +
        "</p><div class=acts><button type=button class=fill data-p=pass>Save passcode</button>" +
        (s.chosen ? "<button type=button class=cap data-show=no>Cancel</button>" : "") +
        "</div>";
    function draw() {
      if (page.el.hidden) return;
      const s = st || {};
      let out;
      if (!st) out = "<h2>Phone</h2><p class=dim>" + esc(oops || "Checking…") + "</p>";
      else if (coding || !s.chosen) out = codePart(s);
      else if (s.link)
        out =
          "<h2>Your website is on</h2><div class=two><div class=qr></div><div><p>Point your phone's camera at the code and enter your passcode. On an iPhone, press Share, then Add to Home Screen.</p><p class=link>" +
            esc(s.link) +
            "</p><p class=dim>This website shows only the Studio on this PC. " +
            (s.fixed
              ? "This address stays the same."
              : "The address changes when the Studio restarts; the new one is always here.") +
            " The Studio keeps running after you close this window. The PC has to be on and awake.</p><div class=acts><button type=button class=cap data-p=off>Turn off</button><button type=button class=cap data-show=code>New passcode</button></div></div></div>";
      else if (s.on)
        out =
          "<h2>Opening your website</h2><p>" +
            esc(trouble(s) || "This takes about half a minute.") +
            "</p><div class=acts>" +
            (trouble(s) ? "<button type=button class=fill data-p=on>Try again</button>" : "") +
            "<button type=button class=cap data-p=off>Turn off</button></div>";
      else
        out =
          "<h2>The Studio on your phone</h2><p>Every screen, live, on a private website that asks for your passcode. It leads to this PC only.</p><p class=oops>" +
            esc(oops) +
            "</p><div class=acts><button type=button class=fill data-p=on" +
            (wait ? " disabled" : "") +
            ">Turn on</button><button type=button class=cap data-show=code>New passcode</button></div>";
      if (st && s.chosen && !coding) out += fixedPart(s);
      if (page.box.dataset.sig !== out) {
        page.box.dataset.sig = out;
        page.box.innerHTML = out;
        const q = page.box.querySelector(".qr");
        if (q && window.StudioQR) q.innerHTML = StudioQR(s.link);
      }
    }
    page.box.addEventListener("click", async e => {
      const f = e.target.closest("[data-show]");
      if (f) {
        fixing = f.dataset.show === "fix";
        coding = f.dataset.show === "code";
        oops = "";
        return draw();
      }
      const b = e.target.closest("[data-p]");
      const val = n => page.box.querySelector("input[name=" + n + "]").value;
      const p = b && b.dataset.p;
      const fail = t => {
        const o = [...page.box.querySelectorAll(".oops")].pop();
        if (o) o.textContent = t;
      };
      if (!b) return;
      if (p === "pass" && val("code") !== val("twice")) return fail("Those two are not the same.");
      if (["fix", "unfix", "pass"].includes(p)) {
        oops = "";
        try {
          st = await ask(
            p,
            p === "fix" ? { host: val("host"), key: val("key") } : p === "pass" ? { code: val("code") } : {}
          );
          fixing = coding = false;
        } catch (x) {
          return fail(x.message);
        }
        return draw();
      }
      wait = true;
      oops = "";
      try {
        st = await ask(p);
      } catch (x) {
        oops = x.message;
      }
      wait = false;
      draw();
    });
    io.addEventListener("phone", () => {
      if (!page.el.hidden && !fixing && !coding && (!st || st.chosen)) load();
    });
    // Names, AI accounts and what the assistants may do.
    const mine = document.createElement("button");
    mine.type = "button";
    mine.id = "setupBtn";
    mine.className = "pageBtn";
    mine.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0"/></svg>Personalize';
    mine.onclick = e => {
      e.stopPropagation();
      location.href = "/setup";
    };
    page.btn.after(mine);
    css.textContent += "#phone .in{padding-top:9vh}#phone .in>*{max-width:900px;margin-inline:auto}#phone h2{margin-bottom:18px}#phone p{font-size:18px;line-height:1.6;margin-bottom:14px}#phone p.dim{font-size:15px}#phone input{width:100%;max-width:420px}#phone .fixed{margin-top:46px}#phone .two{display:grid;grid-template-columns:260px minmax(0,1fr);gap:50px;align-items:center;margin-top:30px}#phone .qr svg{display:block;width:260px;height:260px;border-radius:14px;box-shadow:0 0 50px #43e8ff40}#phone .link{color:#8ff1ff;user-select:all;overflow-wrap:anywhere}#phone .acts{display:flex;gap:26px;align-items:center;margin-top:26px}.ph #phoneBtn,.ph #setupBtn{display:none}@media(max-width:850px){#phone .two{grid-template-columns:minmax(0,1fr)}}";
  } else if (!local) {
    // On the phone: when it wakes up, catch up at once. If the Studio was restarted meanwhile, open it fresh.
    const wake = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/state", { headers: { "x-studio": secret }, redirect: "manual" });
        if (r.type === "opaqueredirect" || r.status === 401 || r.status === 403 || io.readyState === 2)
          return location.reload();
        if (r.ok) sync();
      } catch {}
    };
    document.addEventListener("visibilitychange", wake);
    io.addEventListener("error", () => {
      if (io.readyState === 2) setTimeout(wake, 1500);
    });
  }

  // ---- Two fingers zoom where the mouse wheel does ----
  const fingers = new Map();
  let gap = 0;
  const wheelable = t => t.closest && t.closest("#brain canvas,#stage canvas.table,#past .river");
  addEventListener(
    "pointerdown",
    e => {
      if (e.pointerType !== "touch" || !wheelable(e.target)) return;
      fingers.set(e.pointerId, e);
      if (fingers.size === 2) {
        gap = 0;
        for (const f of fingers.values())
          f.target.dispatchEvent(
            new PointerEvent("pointerup", {
              pointerId: f.pointerId,
              clientX: -9999,
              clientY: -9999,
              bubbles: false
            })
          );
      }
      if (fingers.size > 1) e.stopPropagation();
    },
    true
  );
  addEventListener(
    "pointermove",
    e => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, e);
      if (fingers.size < 2) return;
      e.stopPropagation();
      const [a, b] = [...fingers.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (!gap) {
        gap = d;
        return;
      }
      if (Math.abs(d / gap - 1) < .06) return;
      a.target.dispatchEvent(
        new WheelEvent("wheel", {
          deltaY: d > gap ? -60 : 60,
          clientX: (a.clientX + b.clientX) / 2,
          clientY: (a.clientY + b.clientY) / 2,
          bubbles: true,
          cancelable: true
        })
      );
      gap = d;
    },
    true
  );
  for (const k of ["pointerup", "pointercancel"])
    addEventListener(
      k,
      e => {
        if (e.isTrusted) fingers.delete(e.pointerId);
      },
      true
    );

  // ---- On and off, and the keyboard ----
  // Screens put the cursor in their text box when they open. On a phone that would throw the keyboard up each time, so only a tap does it.
  for (const c of [HTMLInputElement, HTMLTextAreaElement]) {
    const own = HTMLElement.prototype.focus;
    c.prototype.focus = function (o) {
      if (root.classList.contains("ph") && touch.matches && !this.closest("dialog") && typing(this)) return;
      own.call(this, o);
    };
  }
  function fit() {
    const on = small.matches;
    if (root.classList.contains("ph") !== on) {
      root.classList.toggle("ph", on);
      if (!on) more.hidden = true;
      dispatchEvent(new Event("resize"));
    }
    light();
  }
  const typing = e =>
    e &&
      e.matches &&
      e.matches("input:not([type=range],[type=checkbox],[type=radio],[type=color],[type=file]),textarea");
  document.addEventListener("focusin", e => {
    if (touch.matches && typing(e.target)) root.classList.add("typing");
  });
  document.addEventListener(
    "focusout",
    () => setTimeout(() => {
      if (!typing(document.activeElement)) root.classList.remove("typing");
    }, 60)
  );
  if (window.visualViewport) {
    const vv = visualViewport;
    const lift = () => {
      if (root.classList.contains("ph"))
        body.style.bottom = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + "px";
      else body.style.bottom = "";
    };
    vv.addEventListener("resize", lift);
    vv.addEventListener("scroll", lift);
  }
  small.addEventListener("change", fit);
  fit();
})();
