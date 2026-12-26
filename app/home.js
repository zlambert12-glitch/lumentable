// The first screen: the brain, a line that shows what the assistants are doing, and one place to type or talk.
// Moving around ("show messages", "what needs me") is handled here and uses no AI. Also holds the Pictures page and the background.
(function () {
  "use strict";
  if (typeof paint !== "function" || !window.StudioBrain) return;
  const V = window.OfficeVoice;
  const B = window.StudioBrain;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nice = w => w ? w[0].toUpperCase() + w.slice(1) : "";
  const keep = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem("home:" + k);
      localStorage.setItem("home:" + k, v);
    } catch {
      return null;
    }
  };
  // Everyone on the team. Add a line here for a new agent; "soon" shows a place that is not built yet.
  const team = [...seated.map(i => ({ id: recipients[i], name: names[i], tint: tints[i], i }))];
  const crew = team.filter(a => !a.soon);

  const css = document.createElement("style");
  css.textContent = `
#home {
  position:fixed;
  inset:0;
  z-index:50;
  overflow:hidden;
  color:#e8f6ff;
  font-family:Bahnschrift,'Segoe UI Variable','Segoe UI',sans-serif;
  background:radial-gradient(ellipse at 50% 44%,#0b1a36,#050914 62%,#02040a);
  --tone:#43e8ff;
  animation:homein .9s ease
}
#home[hidden] { display:none }
@keyframes homein {
  from { opacity:0 }
}
body.home-on { overflow:hidden }
body.home-on header,body.home-on main { visibility:hidden }
/* light along the edges of the screen, in the color of what is going on */
#home:before {
  content:"";
  position:absolute;
  inset:0;
  pointer-events:none;
  z-index:1;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tone) 34%,transparent),inset 0 0 90px color-mix(in srgb,var(--tone) 13%,transparent);
  transition:box-shadow .8s
}
#home button {
  font:inherit;
  color:inherit;
  background:none;
  border:0;
  cursor:pointer;
  padding:0;
  box-shadow:none
}
#home .core {
  isolation:isolate;
  z-index:0;
  position:absolute;
  inset:0 0 20vh 0;
  transition:transform 1.1s cubic-bezier(.3,.75,.2,1)
}
#home.split .core { transform:translateX(-13vw) }
#home #brain {
  position:absolute;
  inset:0;
  border-radius:0;
  background:none;
  -webkit-mask:radial-gradient(ellipse at 50% 50%,#000 42%,transparent 72%);
  mask:radial-gradient(ellipse at 50% 50%,#000 42%,transparent 72%)
}
#home #brain:after,#home #brain .bar,#home #brain .legend,#home #brain .bt small { display:none }
#home #brain .bt { font-family:inherit }
#home #brain .bt.core { opacity:0!important }
#home .rings { display:block; width:100%; height:84px; margin:0 auto 6px; pointer-events:none }
#home .top {
  position:absolute;
  left:34px;
  right:34px;
  top:24px;
  display:flex;
  align-items:center;
  gap:26px;
  font-size:14px;
  letter-spacing:1px
}
#home .brand { letter-spacing:1px; font-size:19px; color:#e6fbff; text-shadow:0 0 18px #43e8ff77 }
#home .clock { color:#7fa3c4; letter-spacing:2px }
#home .top i { flex:1 }
#home .top button { color:#8fb3d2; transition:color .2s,text-shadow .2s }
#home .top button:hover,#home .top button.on { color:#d6faff; text-shadow:0 0 14px #43e8ff }
#home .team { position:absolute; left:34px; top:50%; transform:translateY(-58%); display:grid; gap:26px }
#home .team:has(.ag:nth-child(5)) {
  gap:12px;
  max-height:64vh;
  overflow-y:auto;
  scrollbar-width:none;
  padding:6px
}
#home .team:has(.ag:nth-child(5)) .o { width:46px!important; height:46px!important; font-size:17px!important }
#home .ag {
  --a:#fff;
  display:flex!important;
  align-items:center;
  gap:16px;
  text-align:left;
  opacity:.86;
  transition:opacity .3s
}
#home .ag:hover,#home .ag.on,#home .ag.live { opacity:1 }
#home .ag.soon { opacity:.55 }
#home .ag .o {
  position:relative;
  width:62px;
  height:62px;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:22px;
  color:var(--a);
  background:radial-gradient(circle,color-mix(in srgb,var(--a) 34%,transparent),transparent 68%);
  text-shadow:0 0 14px var(--a)
}
#home .ag .o:before {
  content:"";
  position:absolute;
  inset:3px;
  border-radius:50%;
  border:2px solid var(--a);
  box-shadow:0 0 12px color-mix(in srgb,var(--a) 60%,transparent),inset 0 0 10px color-mix(in srgb,var(--a) 35%,transparent)
}
#home .ag.live .o:before {
  border-color:color-mix(in srgb,var(--a) 22%,transparent);
  border-top-color:var(--a);
  animation:spin 1.3s linear infinite
}
#home .ag.soon .o:before { box-shadow:none; border-width:1px }
#home .ag.on .o { box-shadow:0 0 0 1px var(--a),0 0 30px color-mix(in srgb,var(--a) 55%,transparent) }
#home .ag b { display:block; font-size:19px; font-weight:500; letter-spacing:.8px }
#home .ag small { font-size:13px; color:#86a5c3; letter-spacing:.5px }
#home .ag.live small { color:var(--a) }
@keyframes spin {
  to { transform:rotate(360deg) }
}
#home .now {
  position:absolute;
  right:34px;
  top:50%;
  transform:translateY(-58%);
  width:270px;
  display:grid;
  gap:20px;
  text-align:right;
  transition:opacity .5s,transform .7s
}
#home.split .now { opacity:0; pointer-events:none; transform:translate(60px,-58%) }
#home .now button {
  text-align:right;
  display:block;
  width:100%;
  border-right:2px solid var(--c,#43e8ff);
  border-radius:0;
  padding-right:16px;
  transition:text-shadow .2s
}
#home .now button:hover { text-shadow:0 0 16px var(--c) }
#home .now small {
  display:block;
  font-size:13.5px;
  letter-spacing:.8px;
  color:var(--c);
  text-shadow:0 0 12px var(--c)
}
#home .now span {
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
  font-size:17px;
  line-height:1.35;
  margin-top:3px
}
#home .win .part { margin:26px 0 4px }
#home .say {
  position:absolute;
  left:50%;
  bottom:118px;
  transform:translateX(-50%);
  width:min(900px,58vw);
  text-align:center;
  transition:left 1.1s cubic-bezier(.3,.75,.2,1),width .9s
}
#home.split .say { left:37vw; width:46vw }
#home .state {
  font-size:13px;
  letter-spacing:3px;
  color:var(--tone);
  text-shadow:0 0 16px var(--tone);
  transition:color .5s
}
#home .cap {
  font-size:30px;
  line-height:1.32;
  margin-top:9px;
  font-weight:400;
  text-shadow:0 2px 18px #000,0 0 34px #02040a;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:3;
  overflow:hidden
}
#home .cap.long { font-size:22px }
#home .cap.in { animation:rise .6s cubic-bezier(.2,.8,.2,1) }
@keyframes rise {
  from { opacity:0; transform:translateY(12px) }
}
#home .cancel { margin-top:9px; font-size:14px!important; letter-spacing:1px; color:#ffca8a!important }
#home .cancel[hidden] { display:none }
#home form {
  position:absolute;
  left:50%;
  bottom:34px;
  transform:translateX(-50%);
  width:min(700px,60vw);
  height:62px;
  display:flex;
  align-items:center;
  gap:14px;
  padding:0 20px 0 7px;
  border-radius:40px;
  background:#07101fd9;
  border:1px solid color-mix(in srgb,var(--tone) 55%,transparent);
  box-shadow:0 0 34px color-mix(in srgb,var(--tone) 26%,transparent),inset 0 0 26px color-mix(in srgb,var(--tone) 9%,transparent);
  transition:border-color .5s,box-shadow .5s,left 1.1s cubic-bezier(.3,.75,.2,1),width .9s
}
#home.split form { left:37vw; width:44vw }
#home .mic {
  flex:0 0 48px;
  height:48px;
  border-radius:50%!important;
  display:grid;
  place-items:center;
  color:#04101d!important;
  background:radial-gradient(circle at 35% 30%,#dffcff,var(--tone) 60%)!important;
  box-shadow:0 0 22px var(--tone)!important;
  transition:box-shadow .3s,transform .2s
}
#home .mic:hover { transform:scale(1.07) }
#home .mic svg { width:23px }
#home .mic.live { animation:beat 1.1s ease-in-out infinite }
@keyframes beat {
  50% { box-shadow:0 0 0 12px color-mix(in srgb,var(--tone) 22%,transparent),0 0 44px var(--tone) }
}
#home input {
  flex:1;
  min-width:0;
  background:none!important;
  border:0!important;
  box-shadow:none!important;
  outline:0;
  color:#eafaff;
  font:400 19px Bahnschrift,'Segoe UI',sans-serif;
  padding:0
}
#home input::placeholder { color:#6d8caa }
#home .how { font-size:13px!important; letter-spacing:1px; color:var(--tone)!important; white-space:nowrap }
#home .tips {
  position:absolute;
  left:0;
  right:0;
  bottom:8px;
  text-align:center;
  font-size:13px;
  color:#6d8caa;
  letter-spacing:.6px;
  opacity:0;
  transition:opacity .3s
}
#home form:focus-within+.tips { opacity:1 }
#home.split .tips { right:26vw }
#home .win {
  position:absolute;
  right:34px;
  top:78px;
  bottom:34px;
  width:min(640px,38vw);
  padding:26px 30px;
  overflow:auto;
  border:1px solid transparent;
  border-radius:18px;
  --c:#43e8ff;
  background:linear-gradient(#081224f2,#060c19f2) padding-box,linear-gradient(150deg,var(--c),transparent 32%,transparent 66%,color-mix(in srgb,var(--c) 70%,transparent)) border-box;
  box-shadow:0 0 60px color-mix(in srgb,var(--c) 20%,transparent);
  animation:open .7s cubic-bezier(.2,.85,.2,1);
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent
}
#home .win[hidden] { display:none }
@keyframes open {
  from { opacity:0; transform:translateX(70px) scale(.97); clip-path:inset(48% 0 48% 0) }
  60% { clip-path:inset(0) }
}
#home .win h2 {
  margin:0 0 4px;
  font-size:29px;
  font-weight:500;
  letter-spacing:.5px;
  text-shadow:0 0 24px var(--c)
}
#home .win .eye { font-size:14px; letter-spacing:.8px; color:var(--c) }
#home .win .x { position:absolute; right:20px; top:18px; font-size:26px; color:#86a5c3; line-height:1 }
#home .win .x:hover { color:#fff }
#home .win .txt {
  font:400 17px/1.62 'Segoe UI Variable','Segoe UI',sans-serif;
  color:#cfe2f4;
  margin-top:16px;
  white-space:pre-line
}
#home .win .txt p { margin:0 0 10px; white-space:pre-line }
#home .win .txt ul { margin:0; padding:0; list-style:none; white-space:normal }
#home .win .txt li { padding:9px 0 9px 20px; position:relative; border-bottom:1px solid #14253c }
#home .win .txt li:before {
  content:"";
  position:absolute;
  left:2px;
  top:19px;
  width:7px;
  height:7px;
  border-radius:50%;
  background:var(--c);
  box-shadow:0 0 10px var(--c)
}
#home .win .txt strong { color:#fff; font-weight:600 }
#home .win .txt button { color:var(--c) }
#home .win .txt .tag { display:none }
#home .row2 { display:flex; flex-wrap:wrap; gap:10px; margin-top:20px }
#home .pill {
  border:1px solid color-mix(in srgb,var(--c) 50%,transparent)!important;
  border-radius:30px!important;
  padding:8px 16px!important;
  font-size:15px!important;
  transition:background .2s,box-shadow .2s
}
#home .pill:hover {
  background:color-mix(in srgb,var(--c) 16%,transparent)!important;
  box-shadow:0 0 18px color-mix(in srgb,var(--c) 40%,transparent)!important
}
#home .item {
  display:block!important;
  width:100%;
  text-align:left;
  padding:14px 4px!important;
  border-bottom:1px solid #14253c!important;
  font-size:18px!important
}
#home .item small { display:block; color:#7f9dbb; font-size:13px; margin-top:3px; letter-spacing:.4px }
#home .item:hover { text-shadow:0 0 16px var(--c) }
#home .item p {
  font:400 15px/1.55 'Segoe UI',sans-serif;
  color:#b9cde2;
  margin:8px 0 0;
  white-space:pre-line
}
#homeBtn { color:#bff6ff }
@media(max-width:1100px) {
  #home .now { display:none }
  #home .team { left:18px }
  #home .ag div { display:none }
  #home .cap { font-size:22px }
  #home .win { width:auto; left:20px; right:20px }
  #home form { width:calc(100vw - 40px) }
  #home .say { width:80vw }
}
@media(max-height:760px) {
  #home .cap { font-size:23px }
  #home .say { bottom:106px }
}
@media(prefers-reduced-motion:reduce) {
  #home,#home * { animation:none!important; transition:none!important }
}
`;
  document.head.append(css);

  const el = document.createElement("section");
  el.id = "home";
  el.hidden = true;
  el.setAttribute("aria-label", "AI home");
  el.innerHTML =
    '<div class=core></div>' +
      '<div class=top><span class=brand><img src="/brand.svg" alt="StudioName" width=258 height=48 style="display:block"></span><span class=clock></span><i></i><button type=button data-h=voice aria-pressed=false>Voice replies off</button><button type=button data-h=search>Search</button><button type=button data-h=rooms>Rooms</button></div>' +
      '<div class=team></div><div class=now></div>' +
      '<div class=say role=status aria-live=polite><canvas class=rings aria-hidden=true></canvas><div class=state></div><div class=cap></div><button type=button class=cancel data-h=cancel hidden></button></div>' +
      '<form><button type=button class=mic data-h=mic aria-label="Talk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><input maxlength=4000 autocomplete=off aria-label="Say or type what you want" placeholder="Say it, or type it"><button type=button class=how data-h=how hidden></button></form>' +
      '<div class=tips>what needs me &nbsp;·&nbsp; my day &nbsp;·&nbsp; show messages &nbsp;·&nbsp; or ask for anything</div>' +
      '<div class=win hidden tabindex=-1></div>';
  document.body.append(el);
  const q = s => el.querySelector(s);
  const input = q("input");
  const win = q(".win");
  const cap = q(".cap");
  const rings = q(".rings");
  const how = q(".how");
  const brainEl = document.getElementById("brain");
  const brainHome = brainEl.parentElement;

  let on = false;
  let target = "both";
  let context = 0;
  let manner = null;
  let pending = null;
  let session = null;
  let waitTimer = 0;
  let seen = null;
  let line = "";
  let lineWho = "";
  let fail = "";
  let heardAt = 0;
  let showing = null;
  let lastRun = "";

  // ---- What the words mean ----
  function projectIn(text) {
    const t = " " + text.toLowerCase() + " ";
    let best = -1;
    let len = 0;
    rooms.forEach((n, r) => {
      const k = n.toLowerCase();
      if (visibleRoom(r) && k.length > len && t.replace(/-/g, " ").includes(" " + k.replace(/-/g, " "))) {
        best = r;
        len = k.length;
      }
    });
    if (best >= 0) return best;
    return -1;
  }
  const goWords = /^(please )?(show|open|go to|pull up|bring up|take me to|let me see|switch to|see|view)\b( me\b)?( up\b)?/i;
  const doWords = /^(please |can you |could you |i want you to |i need you to |go ahead and |let'?s )*(build|fix|make|add|write|create|change|update|clean|research|finish|test|improve|redesign|polish|remove|rename|draft|design|set up|look into|find out|work on|plan|install|sort|organi[sz]e|get|put)\b/i;
  function moveTo(text) {
    const t = text.toLowerCase().replace(/[.!?]+$/, "").trim();
    const asks = goWords.test(t);
    const rest = t.replace(goWords, "").replace(/^\s*(the|my|our)\s+/, "").trim();
    const r = projectIn(rest || t);
    if (/^(close|close it|close that|go back|back|home|go home|never ?mind|clear)$/.test(t))
      return () => {
        close();
        say("");
      };
    if (
      /^what(('?s)| is| do you)? (needs?|need from|waiting (on|for)) me|^(what )?needs me$/.test(t) ||
      asks && /needs me|decisions?/.test(rest)
    )
      return () => tasks(true);
    if (
      window.StudioPictures &&
      /^(pictures?|photos?|images?|concepts?|concept (pictures?|photos?|art))$/.test(rest || t)
    )
      return () => {
        say("Here are the pictures.");
        leave(() => StudioPictures.show());
      };
    if (
      window.StudioMoney &&
      /^(money|crypto|coins?|stocks?|(the )?stock market|finances?|bills? and money|portfolio|overview)( (page|screen|overview))?$/.test(
        rest || t
      )
    )
      return () => {
        say("Here are your finances.");
        leave(() => StudioMoney.show());
      };
    if (
      /^((my |the )?(morning |daily )?brief(ing)?|brief me|what did i miss|what happened (overnight|last night))$/.test(
        rest || t
      )
    )
      return () => brief();
    if (
      window.StudioToday &&
      /^(today|(my |the )?day|agenda|schedule|calendar|to.?dos?)( (page|screen|list))?$/.test(rest || t)
    )
      return () => leave(() => StudioToday.show());
    if (window.StudioTeam && /^(team|agents?|the table)( (page|screen))?$/.test(rest || t))
      return () => leave(() => StudioTeam.show());
    if (window.StudioBackup && /^(back ?ups?|copies)( (page|screen))?$/.test(rest || t))
      return () => leave(() => StudioBackup.show());
    if (window.StudioMusic && /^(music|spotify|songs?|playlists?)( (page|screen|player))?$/.test(rest || t))
      return () => {
        say("Here is the music.");
        leave(() => StudioMusic.show());
      };
    if (/^stop( talking)?$|^quiet$/.test(t))
      return () => {
        V && V.stop();
        say("");
      };
    if (asks || t.split(" ").length <= 3 && r >= 0 && !doWords.test(t)) {
      if (/^(tasks?|queue|to.?do)( list)?$/.test(rest)) return () => tasks(false);
      if (/^(messages?|chat|conversation)$/.test(rest)) return () => messages();
      if (/^(rooms?|floor|office|studio floor|full studio)$/.test(rest)) return () => leave();
      if (/^(graph|map|note map|graph view|links)$/.test(rest))
        return () => {
          close();
          B.map(true);
          say("Here is the map. Click a project.");
        };
      if (/^(whole )?brain$|^everything$|^projects?$/.test(rest))
        return () => {
          close();
          B.map(false);
          say("Here is the whole brain.");
        };
      if (r >= 0 && rest.split(" ").length <= 6) return () => project(r);
    }
    return null;
  }
  function whom(text) {
    const m = text.match(new RegExp("^\\s*(?:hey |ok(?:ay)? |hi )?(" + anyName + ")\\b[\\s,:.!-]*", "i"));
    if (!m) return { to: target, text };
    const rest = text.slice(m[0].length).trim();
    const id = recipients[namedIn(m[1])[0]];
    return rest ? { to: id, text: rest } : { to: id, text: "" };
  }
  const isTask = text => manner ? manner === "task" : doWords.test(text) && !/\?\s*$/.test(text);

  // ---- Sending ----
  function heard(text) {
    text = String(text || "").trim();
    if (!text) return done();
    const w = whom(text);
    if (!w.text) {
      target = w.to;
      say(nice(w.to) + " is listening.");
      refresh();
      return done();
    }
    const go = moveTo(w.text);
    if (go) {
      go();
      return done();
    }
    if (isTask(w.text)) hold(w);
    else post(w, false);
  }
  // A task lets the team change files, so there is a moment to call it off.
  function hold(w) {
    clearInterval(waitTimer);
    let n = 5;
    const b = q(".cancel");
    const r = room(w.text);
    say((r ? rooms[r] + ": " : "") + w.text, "owner");
    b.hidden = false;
    const tick = () => {
      b.textContent = "Starting in " + n + "  ·  tap to cancel";
      if (n-- <= 0) {
        clearInterval(waitTimer);
        waitTimer = 0;
        b.hidden = true;
        post(w, true);
      }
    };
    tick();
    waitTimer = setInterval(tick, 1000);
  }
  function cancel() {
    if (!waitTimer) return false;
    clearInterval(waitTimer);
    waitTimer = 0;
    q(".cancel").hidden = true;
    say("Cancelled. Nothing was started.");
    done();
    return true;
  }
  const room = text => {
    const r = projectIn(text);
    return r >= 0 ? r : context;
  };
  async function post(w, task) {
    if (pending && pending.sending) return say("One moment, still sending the last one.");
    const r = room(w.text);
    fail = "";
    pending = { sending: true, to: w.to, r, task, at: Date.now() };
    say(w.text, "owner");
    refresh();
    if (r) {
      context = r;
      if (!showing) B.open(r);
    }
    try {
      let res;
      if (task && w.to === "both" && teamQueue) res = await api("task", { op: "team", r, brief: w.text });
      else
        res = await api("post", {
          room: task ? "handoffs" : "main",
          to: w.to,
          body:
            task
              ? "Task: " + (r ? "[" + rooms[r] + "] " : "") + w.text
              : w.text + (r ? "\n\n[" + rooms[r] + "]" : "")
        });
      pending = { ...pending, sending: false, name: res.result.posted || res.result, got: 0 };
      manner = null;
      hint();
      await sync();
    } catch (e) {
      pending = null;
      fail = e.message;
      input.value = input.value || w.text;
      say("That did not send. " + e.message);
      done();
    }
    refresh();
  }
  // The turn is over: let the microphone listen again.
  function done() {
    if (session) setTimeout(() => session && session.replied(), 60);
  }

  // ---- Talking ----
  function talk() {
    if (session) {
      session.stop();
      session = null;
      say("");
      return refresh();
    }
    if (!V || !V.supported.listen)
      return say("This browser has no dictation. Press Windows + H to dictate here.");
    if (!keep("mic")) {
      keep("mic", "1");
      say("Your browser may send audio to its speech service. Tap the microphone again to start.");
      return;
    }
    if (typeof endVoice === "function" && (call || mic)) endVoice("Microphone stopped.");
    say("");
    session = V.talk({
      onText(t) {
        heardAt = performance.now();
        say(t, "owner", true);
      },
      send(t) {
        heard(t);
        refresh();
      },
      onState(s) {
        if (s.startsWith("error:")) {
          session = null;
          say(V.explain(s.slice(6)));
        }
        refresh();
      }
    });
    refresh();
  }

  // ---- Windows that open by themselves ----
  const plain = s => String(s || "")
    .replace(/^\s*(\[[^\]\n]{1,40}\]\s*)+/, "")
    .replace(/\s*(\[[^\]\n]{1,40}\]\s*)+$/, "")
    .replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, "$1")
    .replace(/\*\*|`|^#+\s*/gm, "")
    .trim();
  function show(kind, key, color, html) {
    const fresh = !showing || showing.kind !== kind || showing.key !== key;
    showing = { kind, key };
    if (!fresh && win.innerHTML === html) return;
    const at = win.scrollTop;
    win.style.setProperty("--c", color);
    win.innerHTML = '<button type=button class=x data-h=close aria-label="Close">×</button>' + html;
    if (fresh) {
      win.hidden = true;
      void win.offsetWidth;
      win.hidden = false;
      win.scrollTop = 0;
    } else win.scrollTop = at;
    el.classList.add("split");
  }
  function close() {
    showing = null;
    win.hidden = true;
    el.classList.remove("split");
    if (B.focus >= 0) B.open(-1);
    context = 0;
    refresh();
  }
  function body(n) {
    const lines = markdown({
      ...n,
      text: n.text.replace(/^\s*#+ .*\n/, "").replace(/(^|\n)\s*(#[\w/-]+\s*)+$/g, "").trim()
    }).split("\n");
    let out = "";
    let list = false;
    for (const l of lines) {
      const m = l.match(/^\s*(?:[-*]|\d+\.) (.+)/);
      if (! !m !== list) {
        out += m ? "<ul>" : "</ul>";
        list = ! !m;
      }
      out += m ? "<li>" + m[1] + "</li>" : l.trim() ? "<p>" + l + "</p>" : "";
    }
    return '<div class=txt>' + out + (list ? "</ul>" : "") + "</div>";
  }
  function project(r, quiet) {
    if (!visibleRoom(r)) return say("That project is archived.");
    context = r;
    const mine = notes.map((n, k) => [n, k]).filter(([n]) => n.r === r);
    const k = mine.findIndex(([n]) => /^current state$/i.test(n.title));
    const state = k >= 0 ? mine.splice(k, 1)[0] : null;
    const open = tickets.map((t, i) => [t, i]).filter(([t]) => t.r === r && t.s !== "Done");
    if (B.focus !== r) B.open(r);
    show(
      "project",
      r,
      colors[r],
      "<div class=eye>Project</div><h2>" +
        esc(rooms[r]) +
        "</h2>" +
        (state ? body(state[0]) : "<div class=txt>No notes yet.</div>") +
        open.slice(0, 5).map(([t, i]) => item(t, i)).join("") +
        (mine.length
          ? "<div class=row2>" +
            mine
              .slice(0, 10)
              .map(([n, i]) =>
                '<button type=button class=pill data-h=note data-i=' + i + ">" + esc(n.title) + "</button>")
              .join("") +
            "</div>"
          : "")
    );
    if (!quiet) say(rooms[r] + (open.length ? ". " + open.length + " open." : ". Nothing open."));
    refresh();
  }
  function note(k) {
    const n = notes[k];
    if (!n) return;
    show(
      "note",
      k,
      colors[n.r],
      '<div class=eye>' +
        esc(rooms[n.r]) +
        "</div><h2>" +
        esc(n.title) +
        "</h2>" +
        body(n) +
        '<div class=row2><button type=button class=pill data-h=project data-i=' +
        n.r +
        ">All of " +
        esc(rooms[n.r]) +
        '</button><button type=button class=pill data-h=edit data-i=' +
        k +
        ">Edit</button></div>"
    );
    context = n.r;
  }
  const item = (t, i, full) =>
    '<button type=button class=item data-h=task data-i=' +
      i +
      ">" +
      esc(plain(t.t).slice(0, 110)) +
      "<small>" +
      esc(rooms[t.r]) +
      " · " +
      (t.s === "Needs you" ? "Needs you" : esc(t.s)) +
      "</small>" +
      (full && t.body ? "<p>" + esc(plain(t.body).slice(0, 700)) + "</p>" : "") +
      "</button>";
  function tasks(mine, i) {
    const list = tickets.map((t, k) => [t, k]).filter(([t]) =>
      visibleRoom(t.r) && t.s !== "Done" && (!mine || t.s === "Needs you"));
    show(
      mine ? "needs" : "tasks",
      i ?? -1,
      mine ? "#ffb347" : "#43e8ff",
      "<div class=eye>Tasks</div><h2>" +
        (mine ? "Needs you" : "Open") +
        "</h2>" +
        (list.map(([t, k]) => item(t, k, k === i)).join("") ||
          "<div class=txt>" + (mine ? "Nothing needs you." : "Nothing is open.") + "</div>") +
        '<div class=row2><button type=button class=pill data-h=tasksroom>Open the task board</button></div>'
    );
    if (i === undefined)
      say(
        mine
          ? list.length
            ? list.length + (list.length === 1 ? " thing needs you." : " things need you.")
            : "Nothing needs you right now."
          : list.length
          ? list.length + " open."
          : "Nothing is open."
      );
  }
  const person = who =>
    who === "owner"
      ? { name: "OwnerName", tint: "#8fdcff" }
      : team.find(a => a.id === who) || { name: nice(who), tint: "#43e8ff" };
  // ---- The morning brief: what finished overnight, what needs the owner, what the day holds, and how the money moved. It is put
  // together here from what the Studio already knows, so it costs nothing and asks no agent. ----
  let moved = null;
  function overnight() {
    const from = new Date();
    from.setDate(from.getDate() - 1);
    from.setHours(18, 0, 0, 0);
    const since = p => Date.parse(p.time) >= from.getTime();
    const ids = new Set();
    const done = record
      .filter(x => x.s === "Done" && since(x) && visibleRoom(x.r) && !ids.has(x.id) && ids.add(x.id))
      .map(x => ({ r: x.r, title: x.title, i: tickets.findIndex(t => t.id === x.id) }))
      .filter(x => x.i < 0 || tickets[x.i].s === "Done"); // one that was opened again is not finished
    return {
      done,
      said: log.map((p, i) => ({ p, i })).filter(({ p }) => p.who !== "owner" && since(p)),
      needs: tickets.map((t, i) => [t, i]).filter(([t]) => visibleRoom(t.r) && t.s === "Needs you")
    };
  }
  const things = (n, one, many) => n + " " + (n === 1 ? one : many);
  function briefPage() {
    const o = overnight();
    const day = window.StudioToday ? StudioToday.ahead() : { due: [], plan: [] };
    const part = (name, html) => html && '<div class="eye part">' + name + "</div>" + html;
    const line = (h, i, tint, title, small) =>
      '<button type=button class=item data-h=' +
        h +
        " data-i=" +
        i +
        ' style="--c:' +
        tint +
        '">' +
        esc(title) +
        (small ? "<small>" + esc(small) + "</small>" : "") +
        "</button>";
    const hm = m => new Date(2020, 0, 1, Math.floor(m / 60), m % 60).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });
    const pct = v => (v >= 0 ? "up " : "down ") + Math.abs(v).toFixed(1) + "%";
    const h = new Date().getHours();
    show(
      "brief",
      0,
      "#ffd9a0",
      "<div class=eye>" +
        esc(new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })) +
        "</div><h2>" +
        (h >= 4 && h < 12 ? "Morning brief" : "Your brief") +
        "</h2>" +
        part(
          "Needs you",
          o.needs.length
            ? o.needs.slice(0, 5).map(([t, i]) => item(t, i)).join("") +
              (o.needs.length > 5 ? line("needs", 0, "#ff4fd8", "All " + o.needs.length) : "")
            : "<div class=txt>Nothing is waiting for you.</div>"
        ) +
        part(
          "Finished since last night",
          (o.done.length
            ? o.done
              .slice(0, 6)
              .map(x =>
                x.i < 0 ? '<div class=txt>' + esc(plain(x.title)) + "</div>" : item(tickets[x.i], x.i))
              .join("")
            : "<div class=txt>No tasks were finished.</div>") +
            o.said
              .slice(0, 3)
              .map(({ p, i }) => line(
                "post",
                i,
                person(p.who).tint,
                person(p.who).name + ": " + plain(p.body).split("\n")[0].slice(0, 110),
                fmt(p.time)
              ))
              .join("")
        ) +
        part(
          "Your day",
          day.plan
            .slice(0, 3)
            .map(x => '<div class=txt>' + hm(x.start) + "  " + esc(x.text) + "</div>")
            .join("") +
            day.due
              .slice(0, 5)
              .map(t => line(
                "today",
                0,
                colors[t.r],
                t.text,
                (t.late ? "Late" : "Today") + " · " + rooms[t.r]
              ))
              .join("") +
            (day.due.length > 5 ? line("today", 0, "#6ff0c0", "All " + day.due.length + " to-dos") : "") ||
            "<div class=txt>Nothing is due today.</div>"
        ) +
        (window.StudioMoney
          ? part(
            "Your money",
            !moved
              ? "<div class=txt>Checking prices…</div>"
              : moved.error
              ? "<div class=txt>Prices could not be loaded just now.</div>"
              : !moved.any
              ? "<div class=txt>Nothing to follow yet. Add coins or stocks on Finances.</div>"
              : moved.pct == null
              ? "<div class=txt>Prices are still on their way. Open Finances in a minute.</div>"
              : line(
                "finances",
                0,
                moved.pct >= 0 ? "#6ff0c0" : "#ffb9a8",
                (moved.pct >= 0 ? "Up " : "Down ") + Math.abs(moved.pct).toFixed(1) + "% in the last day",
                moved.top.map(x => x.name + " " + pct(x.pct)).join(", ") +
                  (moved.stocks ? ". Stocks: last trading day." : "")
              )
          )
          : "")
    );
    return o;
  }
  function brief() {
    moved = null;
    const o = briefPage();
    say(
      (o.done.length
        ? things(o.done.length, "task", "tasks") + " finished since last night. "
        : "No tasks finished since last night. ") +
        (o.needs.length
          ? things(o.needs.length, "thing needs", "things need") + " you."
          : "Nothing needs you.")
    );
    if (window.StudioMoney)
      StudioMoney
        .today()
        .catch(e => (console.warn("The brief has no prices:", e.message), { error: true }))
        .then(m => {
          moved = m;
          if (showing && showing.kind === "brief") briefPage();
        });
  }
  function messages() {
    show(
      "messages",
      0,
      "#43e8ff",
      "<div class=eye>Everyone</div><h2>Messages</h2>" +
        log
          .slice(0, 14)
          .map((p, i) => {
            const a = person(p.who);
            return '<button type=button class=item data-h=post data-i=' +
                i +
                ' style="--c:' +
                a.tint +
                '"><b style="color:' +
                a.tint +
                ';font-weight:500">' +
                esc(a.name) +
                "</b><small>" +
                fmt(p.time) +
                "</small><p>" +
                esc(plain(p.body).slice(0, 180)) +
                "</p></button>";
          })
          .join("")
    );
    say("");
  }
  function message(p, title) {
    const a = person(p.who);
    show(
      "post",
      p.name,
      a.tint,
      "<div class=eye>" +
        esc(a.name) +
        "</div><h2>" +
        esc(title || "Message") +
        "</h2><div class=txt>" +
        richText(plain(p.body)) +
        '</div><div class=row2><button type=button class=pill data-h=messages>All messages</button></div>'
    );
  }

  // ---- The line in the middle, and the state word above it ----
  function say(text, who, quiet) {
    line = plain(text);
    lineWho = who || "";
    const v = line.length > 260 ? line.slice(0, 258).replace(/\s+\S*$/, "") + "…" : line;
    cap.textContent = v;
    cap.classList.toggle("long", v.length > 90);
    cap.style.color = who === "owner" ? "#9fc4e4" : "";
    if (!quiet) {
      cap.classList.remove("in");
      void cap.offsetWidth;
      cap.classList.add("in");
    }
    refresh();
  }
  const agent = id => host && host.agents && host.agents[id] || {};
  const running = () => {
    const r = host && host.run;
    return r && r.post && r.phase !== "done" && r.phase !== "failed" ? r : null;
  };
  const busy = () => crew.filter(a => agent(a.id).state === "working");
  const names2 = l => l.map(a => a.name).join(" and ");
  function mood() {
    const run = running();
    const who = busy();
    if (V && V.speaking) {
      const a = person(lineWho);
      return ["speaking", a.name, a.tint, .85];
    }
    if (session && !pending && !waitTimer)
      return ["listening", "Listening", "#8dfff0", performance.now() - heardAt < 700 ? 1 : .35];
    if (waitTimer) return ["ready", "Ready", "#ffb347", .5];
    if (pending)
      return [
        "thinking",
        who.length
          ? names2(who) + (who.length > 1 ? " are thinking" : " is thinking")
          : pending.sending
          ? "Sending"
          : "Waiting for an answer",
        "#b88cff",
        .75
      ];
    if (run)
      return [
        "working",
        ["Planning", "Working", "Wrapping up"][Math.max(0, Math.min(2, (run.step || 1) - 1))],
        "#ffb347",
        .6
      ];
    if (who.length) return ["thinking", names2(who) + " working", "#b88cff", .6];
    return [
      "idle",
      fail ? "Not sent" : lineWho && lineWho !== "owner" ? person(lineWho).name : "Online",
      fail ? "#ff7b6b" : "#43e8ff",
      0
    ];
  }
  function greet() {
    const h = new Date().getHours();
    return (h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") +
        ", OwnerName.";
  }
  function hint() {
    const v = input.value.trim();
    const w = whom(v);
    const t = v && !moveTo(w.text);
    how.hidden = !t;
    if (t) {
      how.textContent =
        isTask(w.text) ? "Start a task" : w.to === "both" ? "Ask " + everyoneWord : "Ask " + nice(w.to);
      how.title = "Tap to switch between asking and starting a task";
    }
  }

  function refresh() {
    if (!on) return;
    const [kind, word, tone, energy] = mood();
    el.dataset.mood = kind;
    el.style.setProperty("--tone", tone);
    B.energy(energy);
    const st = q(".state");
    if (st.textContent !== word) st.textContent = word;
    q(".mic").classList.toggle("live", ! !session);
    q(".mic").setAttribute("aria-label", session ? "Stop talking" : "Talk");
    const run = running();
    const html = team.map(a => {
      const h = agent(a.id);
      const part = run && (run.team || []).find(m => m.id === a.id);
      const live = h.state === "working" || part && part.state === "working";
      const say =
        a.soon
          ? built(a)
          : live
          ? run ? "Working" : "Thinking"
          : part && part.state === "done"
          ? "Finished"
          : h.state === "failed"
          ? "No answer"
          : "Standing by";
      return '<button type=button class="ag' +
          (a.soon ? " soon" : "") +
          (live ? " live" : "") +
          (target === a.id ? " on" : "") +
          '" data-h=' +
          (a.soon ? "soon" : "agent") +
          ' data-i=' +
          a.id +
          ' style="--a:' +
          a.tint +
          '" aria-pressed=' +
          (target === a.id) +
          "><span class=o>" +
          (a.soon ? a.name[0] : faceOf(a.i)) +
          "</span><div><b>" +
          a.name +
          "</b><small>" +
          say +
          "</small></div></button>";
    }).join("");
    if (q(".team").dataset.sig !== html) {
      q(".team").dataset.sig = html;
      q(".team").innerHTML = html;
    }
    const needs = tickets.filter(t => visibleRoom(t.r) && t.s === "Needs you").length;
    const last = log.find(p => p.who !== "owner");
    const rows = [];
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 12) {
      const n = overnight().done.length;
      rows.push(["#ffd9a0", "Morning brief", n ? n + " finished overnight" : "Ready to read", "brief"]);
    }
    if (run) rows.push(["#ffb347", "Working on", run.title, "tasks"]);
    if (needs)
      rows.push(["#ff4fd8", "Needs you", needs + (needs === 1 ? " decision" : " decisions"), "needs"]);
    const day = window.StudioToday && StudioToday.counts();
    if (day && day.late + day.today)
      rows.push([
        day.late ? "#ffb9a8" : "#6ff0c0",
        "Today",
        day.late + day.today + " to do" + (day.late ? ", " + day.late + " late" : ""),
        "today"
      ]);
    if (last)
      rows.push([person(last.who).tint, "Latest", plain(last.body).split("\n")[0].slice(0, 90), "last"]);
    const now = rows.map(r =>
      '<button type=button data-h=' +
        r[3] +
        ' style="--c:' +
        r[0] +
        '"><small>' +
        r[1] +
        "</small><span>" +
        esc(plain(r[2])) +
        "</span></button>").join("");
    if (q(".now").dataset.sig !== now) {
      q(".now").dataset.sig = now;
      q(".now").innerHTML = now;
    }
    const v = q("[data-h=voice]");
    const r = ! !(V && V.replies());
    v.textContent = r ? "Voice replies on" : "Voice replies off";
    v.classList.toggle("on", r);
    v.setAttribute("aria-pressed", r);
  }

  // New posts: show the answer, say it, open the result of a finished task.
  function news() {
    const newest = log[0] ? log[0].name : "";
    if (seen === null) {
      seen = newest;
      return;
    }
    const fresh = log.filter(p => p.name > seen && p.who !== "owner").reverse();
    if (newest > seen) seen = newest;
    const run = host && host.run;
    const over =
      run && run.post && (run.phase === "done" || run.phase === "failed") ? run.post + run.phase : "";
    for (const p of fresh) {
      if (pending && pending.task) {
        pending.got++;
        continue;
      } // task reports are shown together at the end
      say(p.body, p.who);
      if (session && V) V.speak(p.who, plain(p.body).slice(0, 500));
      if (pending) pending.got++;
      if (plain(p.body).length > 260 && (!showing || showing.kind === "post")) message(p, "Answer");
    }
    if (pending && !pending.sending) {
      const waiting = busy().length > 0 || running();
      if (pending.task ? over && run.post === pending.name : pending.got && !waiting) {
        pending = null;
        done();
      } else if (!pending.task && Date.now() - pending.at > 240000) {
        pending = null;
        say("No answer yet. It will show up here when it comes.");
        done();
      }
    }
    if (over && over !== lastRun && lastRun !== null) {
      const p = log.find(x => x.who !== "owner");
      if (p) {
        say(run.phase === "done" ? "Finished: " + run.title : "Stopped: " + run.title, p.who);
        message(p, run.phase === "done" ? "Finished" : "Stopped");
        if (session && V) V.speak(p.who, "Finished. " + plain(p.body).slice(0, 300));
      }
    }
    lastRun = over;
    if (showing && showing.kind === "project") project(showing.key, true);
    else if (showing && showing.kind === "messages" && fresh.length) messages();
    else if (showing && showing.kind === "brief") briefPage();
  }

  // ---- The light line: a thin LED bar at rest. It becomes the voice, sweeps while the team thinks,
  // and fills in three parts (plan, work, wrap-up) during a task. ----
  const g = rings.getContext("2d");
  let level = 0;
  let clock = 0;
  let lastT = 0;
  let shade = [67, 232, 255];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function drawRings(dt) {
    const w = rings.clientWidth;
    const h = rings.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    if (!w) return;
    if (rings.width !== Math.round(w * d) || rings.height !== Math.round(h * d)) {
      rings.width = Math.round(w * d);
      rings.height = Math.round(h * d);
    }
    const [kind, , tone, energy] = mood();
    const to = rgb(tone);
    const k = 1 - Math.exp(-dt * 3.5);
    shade = shade.map((v, i) => v + (to[i] - v) * k);
    level += (energy - level) * k;
    clock += dt;
    const c = a => "rgba(" + shade.map(Math.round).join(",") + "," + a + ")";
    const y = h / 2;
    const talkish = kind === "speaking" || kind === "listening";
    const run = running();
    const t = clock;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineCap = "round";
    g.lineJoin = "round";
    const fade = (a, x0 = 0, x1 = w) => {
      const f = g.createLinearGradient(x0, 0, x1, 0);
      f.addColorStop(0, c(0));
      f.addColorStop(.25, c(a));
      f.addColorStop(.75, c(a));
      f.addColorStop(1, c(0));
      return f;
    };
    const glow = (path, a, lw, paint) => {
      for (const [m, o] of [[7, .07], [3.2, .18], [1, 1]]) {
        g.beginPath();
        path();
        g.lineWidth = lw * m;
        g.strokeStyle = paint ? paint(a * o) : c(a * o);
        g.stroke();
      }
    };
    if (run) {
      const n = 3;
      const gap = 14;
      const len = (w * .72 - gap * 2) / n;
      const x0 = w * .14;
      const step = Math.max(1, Math.min(3, run.step || 1));
      for (let s = 0; s < n; s++) {
        const a = x0 + s * (len + gap);
        g.beginPath();
        g.moveTo(a, y);
        g.lineTo(a + len, y);
        g.lineWidth = 2.5;
        g.strokeStyle = c(.2);
        g.stroke();
        if (s + 1 < step)
          glow(
            () => {
              g.moveTo(a, y);
              g.lineTo(a + len, y);
            },
            .95,
            2.5
          );
        else if (s + 1 === step) {
          const p = (t * .45) % 1.3;
          const q0 = Math.max(0, p - .3) * len;
          const q1 = Math.min(1, p) * len;
          if (q1 > q0)
            glow(
              () => {
                g.moveTo(a + q0, y);
                g.lineTo(a + q1, y);
              },
              1,
              2.5
            );
        }
      }
      return;
    }
    if (talkish) { // three smooth waves, one bright
      for (let s = 2; s >= 0; s--) {
        const amp = h * .36 * level * (1 - s * .27);
        const path = () => {
          for (let x = 0; x <= w; x += 6) {
            const u = x / w * 2 - 1;
            const env = Math.pow(1 - u * u, 2.4);
            const v =
              y +
                env *
                  amp *
                  (.62 * Math.sin(x * .021 + t * (5.2 - s) + s) +
                    .38 * Math.sin(x * .043 - t * 7.1 + s * 2)) *
                  (.7 + .3 * Math.sin(t * 3.3));
            x ? g.lineTo(x, v) : g.moveTo(x, v);
          }
        };
        if (s) {
          g.beginPath();
          path();
          g.lineWidth = 1.3;
          g.strokeStyle = fade(.4 / s);
          g.stroke();
        } else glow(path, .95, 2.2, fade);
      }
      return;
    }
    glow(
      () => {
        g.moveTo(0, y);
        g.lineTo(w, y);
      },
      .5 + .12 * Math.sin(t * 1.1),
      1.6,
      fade
    );
    if (kind === "thinking") {
      const p = .5 - .5 * Math.cos(t * 1.9);
      const x = w * (.12 + .76 * p);
      const r = w * .13;
      glow(
        () => {
          g.moveTo(x - r, y);
          g.lineTo(x + r, y);
        },
        1,
        2.6,
        a => fade(a, x - r, x + r)
      );
    }
  }
  let still = false;
  function frame(t) {
    if (!on || still) return;
    requestAnimationFrame(frame);
    if (document.hidden) {
      lastT = 0;
      return;
    }
    const dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016;
    lastT = t;
    drawRings(calm ? 0 : dt);
  }
  // The state word follows speech and timers, which do not redraw the page.
  setInterval(() => {
    if (!on) return;
    const m = mood();
    if (el.dataset.mood !== m[0] || q(".state").textContent !== m[1]) refresh();
    q(".clock").textContent = new Date().toLocaleString([], {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit"
    });
  }, 250);

  // ---- Coming and going ----
  const stageBox = document.getElementById("stage");
  let stageWas = false;
  function enter(manual) {
    if (on) return;
    on = true;
    still = manual === true;
    el.hidden = false;
    document.body.classList.add("home-on");
    keep("view", "home");
    stageWas = stageBox.hidden;
    stageBox.hidden = true; // pauses the 3D floor while it is covered
    q(".core").prepend(brainEl);
    B.on = { open: r => r < 0 ? close() : project(r), note, task: i => tasks(false, i) };
    B.distance(27);
    B.show(manual);
    say(greet());
    lastT = 0;
    if (!still) requestAnimationFrame(frame);
    setTimeout(() => on && input.focus({ preventScroll: true }), 60);
  }
  function leave(then) {
    if (!on) return;
    if (session) {
      session.stop();
      session = null;
    }
    cancel();
    showing = null;
    win.hidden = true;
    el.classList.remove("split");
    context = 0;
    on = false;
    B.on = null;
    B.energy(0);
    B.distance(25);
    B.hide();
    brainHome.append(brainEl);
    el.hidden = true;
    document.body.classList.remove("home-on");
    stageBox.hidden = stageWas;
    keep("view", "rooms");
    if (!stageWas) redraw();
    if (then) then();
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-h],[data-a]");
    if (!b || !el.contains(b)) return;
    if (b.dataset.a) { // links inside notes
      e.stopPropagation();
      if (b.dataset.a === "note") note(+b.dataset.i);
      else if (b.dataset.a !== "tag") leave(() => action(b.dataset.a, +b.dataset.i || 0, b));
      return;
    }
    const i = b.dataset.i;
    ({
      voice() {
        V && V.replies(!V.replies());
        refresh();
      },
      search() {
        window.Workspace && Workspace.search
          ? leave(() => Workspace.search())
          : leave(() => action("palette"));
      },
      rooms() {
        leave();
      },
      cancel,
      mic: talk,
      close() {
        close();
        say("");
      },
      how() {
        manner = isTask(whom(input.value.trim()).text) ? "ask" : "task";
        hint();
        input.focus();
      },
      agent() {
        target = target === i ? "both" : i;
        say(target === "both" ? "Talking to everyone." : "Talking to " + nice(target) + ".");
        hint();
      },
      note() {
        note(+i);
      },
      project() {
        project(+i);
      },
      task() {
        tasks(showing && showing.kind === "needs", +i);
      },
      tasks() {
        tasks(false);
      },
      needs() {
        tasks(true);
      },
      tasksroom() {
        leave(() => action("work"));
      },
      edit() {
        leave(() => action("edit", +i));
      },
      messages,
      brief,
      finances() {
        leave(() => StudioMoney.show());
      },
      today() {
        leave(() => StudioToday.show());
      },
      last() {
        const p = log.find(x => x.who !== "owner");
        if (p) message(p, "Latest");
      },
      post() {
        message(log[+i]);
      }
    })[b.dataset.h]?.();
  });
  q("form").onsubmit = e => {
    e.preventDefault();
    if (waitTimer) return;
    const t = input.value;
    input.value = "";
    heard(t);
    manner = null;
    hint();
  };
  input.oninput = () => {
    if (!input.value) manner = null;
    hint();
  };
  document.addEventListener("keydown", e => {
    if (!on || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      if (!cancel()) {
        if (showing) {
          close();
          say("");
        } else if (session) talk();
      }
    }
  });
  const rail = document.getElementById("rail");
  const btn = document.createElement("button");
  btn.id = "homeBtn";
  btn.type = "button";
  btn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>Home';
  btn.onclick = e => {
    e.stopPropagation();
    enter();
  };
  const first = rail && rail.querySelector("[data-a=home]");
  if (first) first.before(btn);
  else if (rail) rail.prepend(btn);
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    news();
    refresh();
    return r;
  };
  window.StudioHome = { enter, leave, heard, project, rings: drawRings };
  // The page is kept dark while it loads (body.starting in Studio.html). Show it once the first data and a finished picture are there.
  const born = performance.now();
  const arrive = () => {
    const waiting = document.getElementById("connection")?.textContent === "Connecting";
    if (waiting && performance.now() - born < 1800) return setTimeout(arrive, 40);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const c = document.body.classList;
      c.remove("starting");
      c.add("arrive");
      setTimeout(() => c.remove("arrive"), 700);
      if (on) input.focus({ preventScroll: true });
    }));
  };
  arrive();
  if (keep("view") !== "rooms") enter();
})();

// ---- Pictures ----
// Every picture saved with a project (studio-data\<project>\Attachments), shown large. Titles come from an optional
// Captions.txt beside them, one line each: file name | group | title | a few words.
(function () {
  "use strict";
  if (typeof files === "undefined" || typeof api !== "function") return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#pics {
  position:fixed;
  z-index:45;
  right:0;
  bottom:0;
  overflow:hidden;
  background:radial-gradient(ellipse 80% 60% at 50% 0,#0b1d38,#060b17 60%,#04070f);
  color:#e6f3ff;
  font:400 16px/1.5 'Segoe UI Variable','Segoe UI',sans-serif;
  animation:screenin .4s ease
}
#pics[hidden],#pics [hidden] { display:none!important }
#pics .wall:focus,#pics .hold:focus { outline:none }
#pics button {
  font:inherit;
  color:inherit;
  background:none;
  border:0;
  box-shadow:none;
  cursor:pointer;
  padding:0;
  margin:0
}
#pics button:focus-visible { outline:2px solid #7de7ff; outline-offset:4px }
#pics .wall {
  position:absolute;
  inset:0;
  overflow:auto;
  padding:38px 56px 60px;
  scrollbar-width:thin;
  scrollbar-color:#24405f transparent
}
#pics .hd { display:flex; align-items:center; flex-wrap:wrap; gap:12px 24px; margin-bottom:26px }
#pics h2 { ${wg}font-size:26px; margin:0 }
#pics .hd .right { margin-left:auto }
#pics .names { display:flex; flex-wrap:wrap; gap:8px 24px }
#pics .names button,#pics .add,#pics .pick,#pics .shut { ${wg}font-size:12px; color:#8fabc8; padding:8px 0 }
#pics .names button.on { color:#eafcff; box-shadow:inset 0 -2px #43e8ff }
#pics .names button:hover,#pics .add:hover,#pics .shut:hover { color:#fff; text-shadow:0 0 14px #43e8ff }
#pics .add { color:#a8f3ff }
#pics h3 { ${wg}font-size:13px; letter-spacing:1px; color:#6be9ff; margin:30px 0 14px }
#pics .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(420px,100%),1fr)); gap:28px }
#pics .card { display:block; text-align:left; min-width:0 }
#pics .card span {
  display:block;
  aspect-ratio:16/9;
  border-radius:14px;
  overflow:hidden;
  background:#0a1424;
  box-shadow:0 0 0 1px #43e8ff22,0 14px 40px #0008;
  transition:box-shadow .25s,transform .25s
}
#pics .card:hover span { transform:translateY(-3px); box-shadow:0 0 0 1px #43e8ffaa,0 0 36px #43e8ff40 }
#pics .card img { width:100%; height:100%; object-fit:cover; display:block }
#pics .card b { display:block; font-weight:600; font-size:16.5px; margin-top:12px; overflow-wrap:anywhere }
#pics .none { color:#9fbad6; padding:8vh 0; max-width:560px }
#pics .big {
  position:absolute;
  inset:0;
  background:#03060e;
  display:grid;
  grid-template-rows:minmax(0,1fr) auto
}
#pics .hold {
  min-height:0;
  overflow:auto;
  display:grid;
  place-items:center;
  padding:20px 76px 0;
  scrollbar-width:thin
}
#pics .hold img {
  max-width:100%;
  max-height:100%;
  border-radius:10px;
  cursor:zoom-in;
  box-shadow:0 0 60px #43e8ff1f
}
#pics .big.full .hold { display:block; padding:0 }
#pics .big.full .hold img { max-width:none; max-height:none; border-radius:0; cursor:zoom-out }
#pics .go {
  position:absolute;
  top:44%;
  width:52px;
  height:72px;
  font-size:34px!important;
  color:#9ff1ff!important
}
#pics .go:hover { text-shadow:0 0 18px #43e8ff }
#pics .go.l { left:12px }
#pics .go.r { right:12px }
#pics .foot { display:flex; align-items:center; gap:28px; padding:18px 76px 24px }
#pics .foot p { margin:0; flex:1; min-width:0; color:#a9c0d8; font-size:15.5px }
#pics .foot p b { display:block; font-weight:600; font-size:19px; color:#f4fbff; overflow-wrap:anywhere }
#pics .foot small { color:#8fabc8; font-size:14px; white-space:nowrap }
#pics .pick {
  background:linear-gradient(#8ff5ff,#4adcf0);
  color:#04202b;
  border-radius:24px;
  padding:12px 26px;
  white-space:nowrap
}
#pics .pick:hover { box-shadow:0 0 28px #43e8ff88 }
body.pics-on #rail button.on:not(#picsBtn) {
  background:none;
  box-shadow:none;
  color:inherit;
  border-color:transparent
}
@media(max-width:850px) {
  #pics .wall { padding:20px 16px 50px }
  #pics .hold { padding:12px 12px 0 }
  #pics .foot { padding:14px 16px; flex-wrap:wrap }
  #pics .foot p { flex-basis:100% }
  #pics .go { background:#07111ecc }
}
@media(prefers-reduced-motion:reduce) {
  #pics { animation:none }
}
`;
  document.head.append(css);
  const el = document.createElement("section");
  el.id = "pics";
  el.hidden = true;
  el.setAttribute("aria-label", "Pictures");
  el.innerHTML =
    '<div class=wall tabindex=-1><div class=hd><h2>Pictures</h2><div class=names></div><button type=button class="add right" data-p=add>+ Add a picture</button><input type=file accept="image/png,image/jpeg,image/webp" hidden></div><div class=body></div></div>' +
      '<div class=big hidden role=dialog aria-label="Picture"><div class=hold tabindex=-1><img alt=""></div><button type=button class="go l" data-p=prev aria-label="Previous picture">‹</button><button type=button class="go r" data-p=next aria-label="Next picture">›</button><div class=foot><p></p><small></small><button type=button class=pick data-p=pick>I like this one</button><button type=button class=shut data-p=shut>Close</button></div></div>';
  document.body.append(el);
  const q = s => el.querySelector(s);
  const wall = q(".wall");
  const big = q(".big");
  const file = q("input");
  const isPic = n => /\.(png|jpe?g|webp)$/i.test(n);
  let only = -1;
  let at = -1;
  let list = [];
  let sig = "";
  let from = null;
  let floorWas = false;
  const kept = new Map();
  const words = new Map();
  const wordsFor = new Map();
  // Pictures come through the same guarded path as notes, one request each, and stay in memory while the page is open.
  const load = p => {
    const k = p.r + "/" + p.n;
    if (!kept.has(k)) {
      const job = (async () => {
        const b = await api("file?r=" + p.r + "&name=" + encodeURIComponent(p.n));
        return new Promise((ok, no) => {
          const f = new FileReader();
          f.onload = () => ok(
            String(f.result).replace(
              /^data:[^;,]*/,
              "data:image/" + (/png$/i.test(p.n) ? "png" : /webp$/i.test(p.n) ? "webp" : "jpeg")
            )
          );
          f.onerror = no;
          f.readAsDataURL(b);
        });
      })();
      job.catch(() => kept.delete(k));
      kept.set(k, job);
    }
    return kept.get(k);
  };
  const eye = new IntersectionObserver(
    es => es.forEach(e => {
      if (!e.isIntersecting) return;
      eye.unobserve(e.target);
      const p = list[+e.target.dataset.k];
      if (p)
        load(p).then(
          s => {
            e.target.src = s;
          },
          () => {
            e.target.alt = "This picture could not be opened.";
          }
        );
    }),
    { root: wall, rootMargin: "300px" }
  );
  async function captions(r) {
    const n = (files[r] || []).find(f => f.toLowerCase() === "captions.txt");
    if (!n) return;
    try {
      const t = await (await api("file?r=" + r + "&name=" + encodeURIComponent(n))).text();
      wordsFor.set(r, true);
      for (const l of t.split(/\r?\n/)) {
        const [f, group, title, text] = l.split("|").map(s => s.trim());
        if (f && title)
          words.set(r + "/" + f.toLowerCase(), { group, title, text: text || "", order: words.size });
      }
    } catch {}
  }
  const about = p =>
    words.get(p.r + "/" + p.n.toLowerCase()) ||
      {
        group: "Saved pictures",
        title: p.n.replace(/\.\w+$/, "").replace(/[-_]+/g, " "),
        text: "",
        order: 1e6
      };
  function gather() {
    const all = [];
    files.forEach((l, r) => {
      if (visibleRoom(r)) for (const n of l) if (isPic(n)) all.push({ r, n });
    });
    return all;
  }
  function draw(force) {
    if (el.hidden) return;
    const all = gather();
    const now = JSON.stringify([all, only, words.size, rooms]);
    if (!force && now === sig) return;
    const open = at >= 0 ? list[at] : null;
    sig = now;
    const has = [...new Set(all.map(p => p.r))];
    if (only >= 0 && !has.includes(only)) only = -1;
    q(".names").innerHTML =
      has.length > 1
        ? [-1, ...has].map(r =>
          '<button type=button data-r="' +
            r +
            '" class="' +
            (r === only ? "on" : "") +
            '">' +
            (r < 0 ? "All" : esc(rooms[r])) +
            "</button>").join("")
        : "";
    list = all.filter(p => only < 0 || p.r === only).sort((a, b) =>
      a.r - b.r || about(a).order - about(b).order || a.n.localeCompare(b.n, undefined, { numeric: true }));
    let html = "";
    let last = "";
    list.forEach((p, k) => {
      const a = about(p);
      const h = rooms[p.r] + " · " + a.group;
      if (h !== last) {
        html += (last ? "</div>" : "") + "<h3>" + esc(h) + "</h3><div class=grid>";
        last = h;
      }
      html +=
        '<button type=button class=card data-k="' +
          k +
          '"><span><img alt="" data-k="' +
          k +
          '"></span><b>' +
          esc(a.title) +
          "</b></button>";
    });
    q(".body").innerHTML =
      html
        ? html + "</div>"
        : "<div class=none>No pictures yet. Add one here, or ask an agent for a concept.</div>";
    eye.disconnect();
    el.querySelectorAll(".card img").forEach(i => eye.observe(i));
    if (open) {
      at = list.findIndex(p => p.r === open.r && p.n === open.n);
      if (at < 0) shutBig();
      else q(".foot small").textContent = at + 1 + " of " + list.length;
    }
  }
  function view(k) {
    if (!list.length) return;
    at = (k + list.length) % list.length;
    const p = list[at];
    const a = about(p);
    const img = q(".hold img");
    big.hidden = false;
    big.classList.remove("full");
    img.removeAttribute("src");
    img.alt = a.title;
    q(".foot p").innerHTML =
      "<b>" +
        esc(a.group === "Saved pictures" ? a.title : a.group + ": " + a.title) +
        "</b>" +
        esc(a.text || rooms[p.r]);
    q(".foot small").textContent = at + 1 + " of " + list.length;
    el.querySelectorAll(".go").forEach(b => {
      b.hidden = list.length < 2;
    });
    load(p).then(
      s => {
        if (list[at] === p) img.src = s;
      },
      () => {
        if (list[at] === p) q(".foot p").textContent = "This picture could not be opened.";
      }
    );
    if (list.length > 1) load(list[(at + 1) % list.length]).catch(() => {});
    q(".hold").focus({ preventScroll: true });
  }
  function shutBig() {
    const k = at;
    at = -1;
    big.hidden = true;
    const c = q('.card[data-k="' + k + '"]');
    if (c) c.focus({ preventScroll: true });
  }
  // Writes the choice as a draft. The owner still presses Send.
  function pick() {
    const p = list[at];
    const a = about(p);
    const box = document.getElementById("msg");
    if (box.value.trim()) return tell("Send or clear your message draft first.");
    const text =
      "[" +
        rooms[p.r] +
        "] I like this one: " +
        (a.group === "Saved pictures" ? "" : a.group + ", ") +
        a.title +
        ". ";
    hide(true);
    openThread("main");
    box.value = text;
    const c = document.body.classList;
    if (c.contains("tuck") && !c.contains("floor-dock")) document.getElementById("floorEdge")?.click();
    setTimeout(() => {
      box.focus();
      box.setSelectionRange(text.length, text.length);
    }, 500);
  }
  const stage = document.getElementById("stage");
  const rail = document.getElementById("rail");
  function place() {
    if (el.hidden) return;
    const r = rail.getBoundingClientRect();
    const h = document.querySelector("header").getBoundingClientRect();
    const wide = innerWidth > 1100;
    el.style.left = (wide ? Math.round(r.right) + 1 : 0) + "px";
    el.style.top = Math.round(wide ? h.bottom : r.bottom) + "px";
  }
  async function show() {
    if (el.hidden) {
      from = document.activeElement;
      el.hidden = false;
      floorWas = stage.hidden;
      stage.hidden = true;
    } // pauses the 3D floor while it is covered
    document.body.classList.add("pics-on");
    btn.classList.add("on");
    place();
    draw(true);
    wall.focus({ preventScroll: true });
    await Promise.all(files.map((_, r) => wordsFor.has(r) ? 0 : captions(r)));
    draw(true);
  }
  function hide(quiet) {
    if (el.hidden) return;
    at = -1;
    big.hidden = true;
    el.hidden = true;
    document.body.classList.remove("pics-on");
    btn.classList.remove("on");
    stage.hidden = floorWas;
    if (!floorWas) redraw();
    dispatchEvent(new Event("resize"));
    if (quiet !== true && from && from.isConnected) from.focus();
  }
  const btn = document.createElement("button");
  btn.id = "picsBtn";
  btn.type = "button";
  btn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9h.01"/></svg>Pictures';
  const past = rail.querySelector("[data-a=history]");
  if (past) past.before(btn);
  else rail.append(btn);
  btn.onclick = e => {
    e.stopPropagation();
    el.hidden ? show() : at >= 0 ? shutBig() : hide();
  };
  el.addEventListener("click", e => {
    if (e.target.matches(".hold img")) return big.classList.toggle("full");
    const b = e.target.closest("button");
    if (!b) {
      if (e.target.matches(".hold")) shutBig();
      return;
    }
    const p = b.dataset.p;
    if (b.dataset.k) view(+b.dataset.k);
    else if (b.dataset.r) {
      only = +b.dataset.r;
      draw(true);
    } else if (p === "prev") view(at - 1);
    else if (p === "next") view(at + 1);
    else if (p === "shut") shutBig();
    else if (p === "pick") pick();
    else if (p === "add") file.click();
  });
  file.addEventListener("change", () => {
    const f = file.files[0];
    const r = only >= 0 ? only : current();
    file.value = "";
    if (!f) return;
    run(async () => {
      if (f.size > 5242880) throw Error("Choose a picture under 5 MB.");
      const body = await new Promise((ok, no) => {
        const x = new FileReader();
        x.onload = () => ok(x.result.split(",")[1]);
        x.onerror = no;
        x.readAsDataURL(f);
      });
      await api("attach", { r, name: f.name, body });
      await sync();
      draw();
      tell("Added to " + rooms[r] + ".");
    });
  });
  document.addEventListener(
    "keydown",
    e => {
      if (
        el.hidden ||
        document.querySelector("dialog[open]") ||
        document.body.classList.contains("home-on") ||
        e.target.closest && e.target.closest("input,textarea,select")
      )
        return;
      const k = e.key;
      if (k === "Escape")
        at >= 0 ? big.classList.contains("full") ? big.classList.remove("full") : shutBig() : hide();
      else if (at >= 0 && k === "ArrowLeft") view(at - 1);
      else if (at >= 0 && k === "ArrowRight") view(at + 1);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );
  // Going anywhere else closes this screen first.
  document.addEventListener(
    "click",
    e => {
      if (el.hidden || !e.target.closest) return;
      const b = e.target.closest("#rail button,header button");
      if (b && b !== btn && (b.closest("#rail") || /^\s*Messages/.test(b.textContent))) hide(true);
    },
    true
  );
  const STAY = ["palette", "voice", "dictate", "refresh", "close", "help"];
  const act = action;
  action = function (a) {
    if (!el.hidden && !STAY.includes(a)) hide(true);
    return act.apply(this, arguments);
  };
  const lib = library;
  library = function () {
    hide(true);
    return lib.apply(this, arguments);
  };
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    draw();
    if (!el.hidden) btn.classList.add("on");
    return r;
  };
  addEventListener("resize", place);
  window.StudioPictures = { show, hide };
})();

(function () {
  "use strict";
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const body = document.body;
  if (!g) return;
  c.id = "warp";
  c.setAttribute("aria-hidden", "true");
  const css = document.createElement("style");
  css.textContent = `
#warp { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:.5 }
body>#warp { position:fixed; z-index:-1; opacity:.3 }
#home>#warp { opacity:1 }
body { background:none!important }
#home { background:radial-gradient(ellipse at 50% 40%,#0b2347,#050b1a 52%,#03060f)!important }
`;
  document.head.append(css);
  // One strip of light per color, stretched for each streak. Far cheaper than drawing a gradient every time.
  const strips = ["#6fc4ff", "#6fc4ff", "#6fc4ff", "#5affd8", "#b08cff"].map(col => {
    const s = document.createElement("canvas");
    s.width = 128;
    s.height = 4;
    const k = s.getContext("2d");
    const f = k.createLinearGradient(0, 0, 128, 0);
    f.addColorStop(0, "transparent");
    f.addColorStop(1, col);
    k.fillStyle = f;
    k.fillRect(0, 0, 128, 4);
    return s;
  });
  const N = innerWidth < 760 ? 700 : 1200;
  const all = Array.from(
    { length: N },
    () => ({
      a: Math.random() * 6.2832,
      p: Math.random(),
      v: .6 + Math.random() * .8,
      w: Math.random(),
      b: .35 + Math.random() * .65,
      s: strips[Math.random() * strips.length | 0]
    })
  );
  let w = 0;
  let h = 0;
  let pace = .035;
  let last = 0;
  let going = false;
  let quiet = [];
  function size() {
    w = c.width = innerWidth;
    h = c.height = innerHeight;
    const home = c.parentNode && c.parentNode.id === "home";
    quiet =
      home
        ? [
          ...document.querySelectorAll("#home .team,#home .now,#home .say")
        ].map(e => e.getBoundingClientRect()).filter(r => r.width)
        : [];
  }
  function draw(dt) {
    const home = c.parentNode.id === "home";
    const cx = w / 2;
    const cy = h * (home ? .4 : .46);
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    const near = Math.min(w, h) * (home ? .31 : .34);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    for (const s of all) {
      s.p += dt * pace * s.v * (.5 + s.p);
      if (s.p > 1) {
        s.p = 0;
        s.a = Math.random() * 6.2832;
      }
      const r = near + (far - near) * s.p ** 1.25;
      const len = 14 + s.p * s.p * 210 * (.5 + s.w);
      const x = Math.cos(s.a);
      const y = Math.sin(s.a);
      const ex = cx + x * (r + len);
      const ey = cy + y * (r + len);
      let a = s.b * Math.min(1, s.p * 7) * Math.min(1, (1 - s.p) * 9) * (.6 + .4 * s.p);
      for (const q of quiet)
        if (ex > q.left - 24 && ex < q.right + 24 && ey > q.top - 16 && ey < q.bottom + 16) a *= .12;
      const t = 1.1 + s.p * 2.7 * s.w;
      g.globalAlpha = a;
      g.setTransform(x, y, -y, x, cx, cy);
      g.drawImage(s.s, r, -t / 2, len, t);
    }
  }
  const covered = () =>
    !c.parentNode || document.hidden || calm || c.parentNode === body && body.classList.contains("floor-on");
  function frame(t) {
    if (covered()) {
      going = false;
      return;
    }
    requestAnimationFrame(frame);
    if (t - last < (/^(today|backup|team2)$/.test(c.parentNode.id) ? 120 : 30))
      return; // barely visible behind the text pages
    const dt = Math.min(.06, (t - last) / 1000);
    last = t;
    const run = host && host.run;
    const work = run && ["plan", "work", "wrapup"].includes(run.phase);
    const talk = document.getElementById("home").dataset.mood;
    pace +=
      ((work ? .11 : /thinking|speaking/.test(talk) && body.classList.contains("home-on") ? .07 : .032) -
        pace) *
        .03;
    draw(dt);
  }
  function place() {
    const to =
      body.classList.contains("home-on")
        ? document.getElementById("home")
        : [...document.querySelectorAll(".page,#pics")].find(e => !e.hidden) || body;
    if (c.parentNode !== to) to.prepend(c);
    size();
    draw(0);
    if (!going && !covered()) {
      going = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }
  let due = 0;
  const soon = () => {
    cancelAnimationFrame(due);
    due = requestAnimationFrame(place);
  };
  new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", soon);
  document.addEventListener("visibilitychange", soon);
  setInterval(() => {
    if (c.parentNode && c.parentNode.id === "home" && !document.hidden) size();
  }, 5000);
  place();
  window.StudioWarp = {
    place,
    get pace() {
      return pace;
    }
  };
})();
