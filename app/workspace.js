// Search (Ctrl+K), the project manager, and spoken replies for new messages. Loads after studio.js and uses its state.
// Search runs in the page; only messages older than the latest 180 are asked of the local server.
(function () {
  "use strict";
  if (typeof api !== "function" || typeof action !== "function" || typeof popup !== "function") return;
  const V = window.OfficeVoice;
  const who = Object.fromEntries([["owner", "OwnerName"], ...crewList.map(a => [a.id, a.name])]);
  const readList = () => {
    try {
      const l = JSON.parse(document.querySelector("meta[name=studio-projects]").content);
      return Array.isArray(l) ? l : [];
    } catch (e) {
      return [];
    }
  };
  let info = readList();
  const isArchived = i => ! !(info[i] && info[i].archived);
  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem("ws:" + k));
      localStorage.setItem("ws:" + k, JSON.stringify(v));
    } catch (e) {}
    return null;
  };

  const css = document.createElement("style");
  css.textContent = `
.ws {
  padding:0;
  border:1px solid #3a5f80;
  border-radius:16px;
  color:#e5eefa;
  background:linear-gradient(180deg,#101b2ef7,#0a1220f7);
  box-shadow:0 30px 90px #000c,0 0 60px #29c7ff24,inset 0 1px 0 #ffffff14;
  font:15px/1.45 'Segoe UI Variable','Segoe UI',sans-serif;
  overflow:hidden
}
.ws[open] { display:flex; flex-direction:column; animation:wsin .16s ease-out }
.ws::backdrop { background:#030714b8; backdrop-filter:blur(5px) }
@keyframes wsin {
  from { opacity:0; transform:translateY(-8px) scale(.99) }
}
#wsFind { width:min(780px,94vw); max-height:min(720px,84dvh); margin:9dvh auto auto }
.ws .top { display:flex; align-items:center; gap:12px; padding:14px 18px; border-bottom:1px solid #24344c }
.ws .top svg { width:20px; height:20px; flex:none; color:#6ae9fc }
#wsFind input {
  flex:1;
  min-width:0;
  border:0;
  outline:0;
  background:none;
  padding:6px 0;
  font-size:19px;
  color:#f4fbff
}
#wsFind input::placeholder { color:#8199b6 }
.ws .chips { display:flex; gap:6px; padding:10px 16px; flex-wrap:wrap }
.ws .chips button {
  padding:4px 11px;
  font-size:13px;
  border-radius:999px;
  border:1px solid #2b3d58;
  color:#aac0dc;
  background:none
}
.ws .chips button[aria-pressed=true] { color:#85e9ff; border-color:#4bbad6; background:#12304a }
#wsList { overflow:auto; padding:0 8px 8px; scrollbar-width:thin; scrollbar-color:#3e516c transparent }
#wsList .cap { font-size:12px; color:#8199b6; padding:10px 10px 4px }
#wsList .hit {
  display:grid;
  grid-template-columns:78px minmax(0,1fr) auto;
  gap:0 12px;
  align-items:baseline;
  padding:9px 10px;
  border-radius:10px;
  cursor:pointer;
  border:1px solid transparent
}
#wsList .hit[aria-selected=true] { background:#17304a; border-color:#3f86a6 }
#wsList .kind { font-size:12px; color:var(--c,#8fb0d0) }
#wsList .name { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-weight:560; color:#eef6ff }
#wsList .meta { font-size:12px; color:#92a8c4; white-space:nowrap }
#wsList .snip {
  grid-column:2/4;
  font-size:13px;
  color:#a4b7d0;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
#wsList mark { background:none; color:#7ff0ff; font-weight:650 }
.ws .foot {
  display:flex;
  gap:16px;
  flex-wrap:wrap;
  padding:9px 18px;
  border-top:1px solid #24344c;
  font-size:12px;
  color:#8199b6
}
#wsProjects { width:min(700px,94vw); max-height:88dvh }
#wsProjects .top b { font-size:19px; margin-right:auto }
#wsProjects .body { overflow:auto; padding:14px 18px 18px; scrollbar-width:thin }
#wsProjects h3 { font-size:14px; color:#8fe9fb; margin:18px 0 6px }
#wsProjects h3:first-child { margin-top:0 }
#wsProjects form {
  display:flex;
  align-items:center;
  gap:10px;
  padding:8px 10px;
  margin:6px 0;
  border:1px solid #26374f;
  border-radius:11px;
  background:#111d30
}
#wsProjects form.off { opacity:.8 }
#wsProjects input[type=color] {
  width:34px;
  height:34px;
  padding:3px;
  flex:none;
  border-radius:9px;
  border:1px solid #30405a;
  background:#0a101c;
  cursor:pointer
}
#wsProjects input[name=name] {
  flex:1;
  min-width:0;
  padding:8px 10px;
  color:#eef6ff;
  background:#0a101c;
  border:1px solid #30405a;
  border-radius:8px
}
#wsProjects input[name=group] {
  flex:0 1 130px!important;
  min-width:0;
  width:130px;
  background:none;
  border:0;
  border-bottom:1px solid #43e8ff2e;
  border-radius:0;
  color:#a9c0d8;
  padding:7px 4px
}
#wsProjects .count { font-size:12px; color:#92a8c4; white-space:nowrap }
.ws .say { min-height:20px; font-size:13px; color:#ffca8a; margin:8px 0 0 }
.ws p { color:#a4b7d0; font-size:13px }
.ws button.btn {
  padding:7px 12px;
  font-size:13px;
  color:#cfe6ff;
  background:#17233a;
  border:1px solid #30405a;
  border-radius:8px;
  flex:none
}
.ws button.btn:hover { border-color:#579aaf }
.ws button.btn.main {
  color:#061324;
  border-color:transparent;
  background:linear-gradient(115deg,#85f4e4,#57cdff)
}
.ws button:focus-visible,#wsProjects input:focus-visible { outline:2px solid #6ae9fc; outline-offset:2px }
@media(max-width:620px) {
  #wsList .hit { grid-template-columns:minmax(0,1fr) auto }
  #wsList .kind { display:none }
  #wsList .snip { grid-column:1/3 }
  #wsProjects form { flex-wrap:wrap }
}
@media(prefers-reduced-motion:reduce) {
  .ws[open] { animation:none }
}
`;
  document.head.append(css);

  // ---- What can be found ----
  const command = id => () => action(id);
  const actions = [
    ["Give the team a task", "command bar team", () => toBar("")],
    ["New task card", "create add queue", command("new")],
    ["New note", "create add write", () => action("addnote", current())],
    ["Open Messages", "chat office talk", command("chat")],
    ["Open Tasks", "work queue", command("work")],
    ["Decisions waiting for me", "approvals approve needs", command("approvals")],
    ["Open notes", "knowledge library", () => action("library", current())],
    ["Open graph", "map links connections", command("map")],
    ["Open History", "log past", command("history")],
    ["Studio floor", "home overview all projects", command("home")],
    ["Reset the 3D view", "camera zoom", command("reset")],
    ["Manage projects", "add rename archive restore room color", () => projects()],
    ["Voice and microphone", "mic check dictation picker speaker", () => V && V.check()],
    ["Spoken replies", "read aloud voice speak on off", toggleReplies],
    ["Stop speaking", "quiet silence voice", () => V && V.stop()],
    ["Refresh", "reload sync", command("refresh")],
    ["Help", "how guide", command("help")]
  ];
  function toggleReplies() {
    if (!V || !V.supported.speak) return tell("This browser cannot speak.");
    const on = V.replies(!V.replies());
    tell(on ? "Spoken replies are on. New messages are read aloud." : "Spoken replies are off.");
    if (on) V.speak(crewList[0].id, "Spoken replies are on.");
  }
  function toBar(text) {
    const box = document.querySelector("#cmd input");
    if (!box) {
      action("new");
      return;
    }
    const mode = document.querySelector("#cmd [data-m=task]");
    if (mode) mode.click();
    if (text && box.value.trim() && box.value.trim() !== text)
      tell("Your command bar already holds a draft. Send or clear it first.");
    else if (text) {
      box.value = text;
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    box.focus();
  }
  function readMessage(p) {
    const i = log.findIndex(x => x.name === p.name);
    if (i >= 0) return action("postview", i);
    popup(
      (who[p.who] || p.who) + " · " + (roomsOffice[p.room] || p.room),
      "<small>" + esc(fmt(p.time)) + "</small><div class=msg>" + esc(p.body) + "</div>",
      "message"
    );
  }
  const gone = () => tell("That item changed or moved. Search again.");
  const firstLine = s =>
    s.replace(/^(\s*@[\w-]+)+\s*/, "").replace(/^task:\s*/i, "").split("\n").find(l => l.trim()) || s;
  function entry(kind, id, title, body, meta, time, color, run, words) {
    return {
      kind,
      id: kind + ":" + id,
      title,
      low: title.toLowerCase(),
      body,
      lowBody: ((words || "") + " " + meta + " " + body).toLowerCase(),
      meta,
      time: time ? Date.parse(time) || 0 : 0,
      color,
      run
    };
  }
  const message = p => entry(
    "Message",
    p.name,
    firstLine(p.body).slice(0, 120),
    p.body,
    (who[p.who] || p.who) + " · " + fmt(p.time),
    p.time,
    "",
    () => readMessage(p),
    "@" + p.who + " " + (roomsOffice[p.room] || "")
  );
  let index = [];
  let made = [];
  // The page replaces these lists on every refresh, so the index is rebuilt only when something new arrived.
  function gather() {
    const now = [notes, tickets, log, files, info];
    if (now.every((x, i) => x === made[i]) && index.length) return index;
    made = now;
    const tone = r => colors[r] || "";
    index = actions
      .map(([title, words, run]) => entry("Action", title, title, "", "", 0, "#9fd8ff", run, words))
      .concat(
        rooms.map((name, i) => entry(
          "Project",
          i,
          name,
          "",
          isArchived(i) ? "Archived" : tickets.filter(t => t.r === i && t.s !== "Done").length + " open",
          0,
          tone(i),
          () => isArchived(i) ? projects() : action("room", i)
        ))
      )
      .concat(
        notes.map(n => entry(
          "Note",
          n.r + "/" + n.title,
          n.title,
          n.text,
          (rooms[n.r] || "") + " · " + fmt(n.time),
          n.time,
          tone(n.r),
          () => {
            const i = notes.findIndex(x => x.r === n.r && x.title === n.title);
            if (i < 0) gone();
            else action("read", i);
          }
        ))
      )
      .concat(
        tickets.map(t => entry(
          "Task",
          t.id,
          t.t,
          t.body || "",
          t.s + " · " + (rooms[t.r] || ""),
          t.time,
          tone(t.r),
          () => {
            const i = tickets.findIndex(x => x.id === t.id);
            if (i < 0) gone();
            else action("ticket", i);
          }
        ))
      )
      .concat(log.map(message))
      .concat(
        (files || []).flatMap((l, r) => (l || []).map(name => entry(
          "File",
          r + "/" + name,
          name,
          "",
          rooms[r] || "",
          0,
          tone(r),
          () => {
            const k = files[r] ? files[r].indexOf(name) : -1;
            if (k < 0) gone();
            else action("file", 0, { dataset: { i: r + "-" + k }, closest: () => null });
          }
        )))
      );
    return index;
  }

  // ---- Ranking ----
  const weight = { Project: 40, Action: 34, Note: 30, Task: 24, File: 10, Message: 0 };
  function inOrder(small, big) {
    let i = 0;
    for (const c of big) if (c === small[i] && ++i === small.length) return true;
    return false;
  }
  function score(e, q, words) {
    let s = 0;
    if (e.low === q) s = 1000;
    else if (e.low.startsWith(q)) s = 700;
    else if (words.every(w => e.low.includes(w)))
      s = 400 + (words.every(w => (" " + e.low).includes(" " + w)) ? 120 : 0);
    else if (words.every(w => e.low.includes(w) || e.lowBody.includes(w)))
      s = 150 + (words.some(w => e.low.includes(w)) ? 60 : 0);
    else if (q.length > 2 && words.length === 1 && e.kind !== "Message" && inOrder(q, e.low)) s = 50;
    else return 0;
    const days = e.time ? (Date.now() - e.time) / 864e5 : 99;
    return s + weight[e.kind] + Math.max(0, 20 - days);
  }
  function find(raw, kind) {
    let q = raw.trim().toLowerCase();
    if (q[0] === ">") {
      kind = "Action";
      q = q.slice(1).trim();
    }
    const all = gather().filter(e => !kind || e.kind === kind);
    if (!q) {
      if (kind) return { q, words: [], hits: all.slice().sort((a, b) => b.time - a.time).slice(0, 60) };
      const recent = (store("recent") || []).map(id => all.find(e => e.id === id)).filter(Boolean).slice(
        0,
        5
      );
      const rest = all.filter(e => !recent.includes(e));
      return {
        q,
        words: [],
        recent: recent.length,
        hits: recent.concat(
          rest.filter(e => e.kind === "Action").slice(0, 6),
          rest.filter(e => e.kind === "Project" && e.meta !== "Archived"),
          rest.filter(e => e.kind === "Note").sort((a, b) => b.time - a.time).slice(0, 5)
        )
      };
    }
    const words = q.split(/\s+/);
    return {
      q,
      words,
      hits: all
        .map(e => [score(e, q, words), e])
        .filter(x => x[0])
        .sort((a, b) => b[0] - a[0] || b[1].time - a[1].time)
        .slice(0, 60)
        .map(x => x[1])
    };
  }
  function lit(text, words) {
    if (!words.length) return esc(text);
    const re = new RegExp(
      "(" + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")",
      "i"
    );
    return text.split(re).map((t, i) => i % 2 ? "<mark>" + esc(t) + "</mark>" : esc(t)).join("");
  }
  function snippet(e, words) {
    if (!words.length || !e.body || words.every(w => e.low.includes(w))) return "";
    const low = e.body.toLowerCase();
    const at = words.map(w => low.indexOf(w)).filter(i => i >= 0).sort((a, b) => a - b)[0];
    if (at === undefined) return "";
    const from = Math.max(0, at - 40);
    return (from ? "…" : "") + e.body.slice(from, from + 170).replace(/\s+/g, " ");
  }

  // ---- Search window ----
  const panel = document.createElement("dialog");
  panel.id = "wsFind";
  panel.className = "ws";
  panel.setAttribute("aria-label", "Search Studio");
  const kinds = [
    ["", "All"],
    ["Note", "Notes"],
    ["Task", "Tasks"],
    ["Message", "Messages"],
    ["Project", "Projects"],
    ["File", "Files"],
    ["Action", "Actions"]
  ];
  panel.innerHTML =
    '<div class=top><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>' +
      '<input type=text role=combobox aria-expanded=true aria-controls=wsList aria-label="Search or run an action" autocomplete=off spellcheck=false maxlength=200 placeholder="Search or run an action…"><button type=button class=btn data-close>Close</button></div>' +
      '<div class=chips>' +
      kinds.map(([k, n]) => '<button type=button data-kind="' + k + '">' + n + "</button>").join("") +
      "</div>" +
      '<div id=wsList role=listbox aria-label="Results"></div><div class=foot><span>↑ ↓ to move</span><span>Enter to open</span><span>&gt; for actions only</span><span id=wsCount role=status></span></div>';
  document.body.append(panel);
  const box = panel.querySelector("input");
  const list = panel.querySelector("#wsList");
  const count = panel.querySelector("#wsCount");
  let kind = "";
  let shown = [];
  let at = 0;
  let asked = 0;
  let waitOlder = 0;
  let older = [];

  function extras(q) {
    if (!q || kind || q[0] === ">") return [];
    const out = [
      entry(
        "Action",
        "+task",
        "Give the team this task: " + q,
        "",
        "Opens in the command bar",
        0,
        "#7ff0ff",
        () => toBar(q)
      )
    ];
    const title = q
      .replace(/[^\p{L}\p{N} ._()'-]/gu, " ")
      .replace(/\s+/g, " ")
      .replace(/^[^\p{L}\p{N}_]+/u, "")
      .slice(0, 90)
      .replace(/[. ]+$/, "");
    const r = current();
    if (
      title &&
      typeof edit === "function" &&
      !notes.some(n => n.r === r && n.title.toLowerCase() === title.toLowerCase())
    )
      out.push(
        entry(
          "Action",
          "+note",
          "New note: " + title,
          "",
          rooms[r] || "",
          0,
          "#7ff0ff",
          () => edit(r, -1, title)
        )
      );
    return out;
  }
  function render(keep) {
    const text = box.value.trim();
    const res = find(box.value, kind);
    const known = new Set(res.hits.map(e => e.id));
    const past = res.q ? older.filter(e => !known.has(e.id)) : [];
    shown = res.hits.concat(past, extras(text));
    at = keep ? Math.min(at, Math.max(0, shown.length - 1)) : 0;
    panel.querySelectorAll("[data-kind]").forEach(b => b.setAttribute(
      "aria-pressed",
      String(b.dataset.kind === kind)
    ));
    list.innerHTML =
      shown.map((e, i) => {
        const cap =
          !res.q && !kind && res.recent && i === 0
            ? "Recent"
            : !res.q && !kind && res.recent && i === res.recent
            ? "Suggestions"
            : past.length && i === res.hits.length
            ? "Older messages"
            : "";
        const snip = snippet(e, res.words);
        return (cap ? '<div class=cap role=presentation>' + cap + "</div>" : "") +
            '<div class=hit role=option id="wsHit' +
            i +
            '" data-n="' +
            i +
            '" aria-selected="' +
            (i === at) +
            '"' +
            (/^#[0-9a-f]{3,8}$/i.test(e.color) ? ' style="--c:' + e.color + '"' : "") +
            "><span class=kind>" +
            e.kind +
            "</span><span class=name>" +
            lit(e.title, res.words) +
            "</span><span class=meta>" +
            esc(e.meta) +
            "</span>" +
            (snip ? "<span class=snip>" + lit(snip, res.words) + "</span>" : "") +
            "</div>";
      }).join("") ||
        '<div class=cap>Nothing found. Try fewer words, or choose All.</div>';
    count.textContent =
      res.q ? res.hits.length + past.length + (res.hits.length === 60 ? "+" : "") + " found" : "";
    pick(at, !keep);
  }
  function pick(i, top) {
    if (!shown.length) {
      box.removeAttribute("aria-activedescendant");
      return;
    }
    const old = list.querySelector("[aria-selected=true]");
    if (old) old.setAttribute("aria-selected", "false");
    at = (i + shown.length) % shown.length;
    const el = list.querySelector("#wsHit" + at);
    if (!el) return;
    el.setAttribute("aria-selected", "true");
    box.setAttribute("aria-activedescendant", el.id);
    if (top) list.scrollTop = 0;
    else el.scrollIntoView({ block: "nearest" });
  }
  function open(e) {
    if (!e) return;
    if (!/^Action:\+/.test(e.id))
      store("recent", [e.id].concat((store("recent") || []).filter(x => x !== e.id)).slice(0, 8));
    panel.close();
    e.run();
  }
  function askOlder() {
    clearTimeout(waitOlder);
    older = [];
    const q = box.value.trim();
    const mine = ++asked;
    if (q.length < 3 || q[0] === ">" || kind && kind !== "Message" || log.length < 180) return;
    waitOlder = setTimeout(async () => {
      try {
        const found = await api("search?q=" + encodeURIComponent(q));
        if (mine !== asked || !panel.open || !Array.isArray(found)) return;
        older = found.map(message);
        if (older.length) render(true);
      } catch (e) {}
    }, 250);
  }
  function search(text) {
    if (panel.open) {
      panel.close();
      return;
    }
    if (manager.open) return;
    kind = "";
    box.value = typeof text === "string" ? text : "";
    panel.showModal();
    askOlder();
    render();
    box.focus();
    box.select();
  }
  box.oninput = () => {
    askOlder();
    render();
  };
  box.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      pick(at + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "PageDown" || e.key === "PageUp") {
      e.preventDefault();
      pick(Math.max(0, Math.min(shown.length - 1, at + (e.key === "PageDown" ? 8 : -8))));
    } else if (e.key === "Enter") {
      e.preventDefault();
      open(shown[at]);
    }
  };
  list.onclick = e => {
    const el = e.target.closest("[data-n]");
    if (el) open(shown[+el.dataset.n]);
  };
  list.onmousemove = e => {
    const el = e.target.closest("[data-n]");
    if (el && +el.dataset.n !== at) {
      const y = list.scrollTop;
      pick(+el.dataset.n);
      list.scrollTop = y;
    }
  };
  panel.querySelector(".chips").onclick = e => {
    const b = e.target.closest("[data-kind]");
    if (!b) return;
    kind = b.dataset.kind;
    askOlder();
    render();
    box.focus();
  };
  panel.querySelector("[data-close]").onclick = () => panel.close();
  panel.addEventListener("click", e => {
    if (e.target === panel) panel.close();
  });
  panel.addEventListener("close", () => {
    clearTimeout(waitOlder);
    asked++;
  });

  // ---- Reload without losing a draft ----
  function reload() {
    const msg = document.querySelector("#msg");
    const bar = document.querySelector("#cmd input");
    try {
      sessionStorage.setItem(
        "ws:draft",
        JSON.stringify({
          msg: msg ? msg.value : "",
          bar: bar ? bar.value : "",
          room: currentRoom,
          to: currentTo
        })
      );
    } catch (e) {
      if (msg && msg.value.trim() || bar && bar.value.trim())
        return tell("Send or copy your draft, then reload to see the project change.");
    }
    location.reload();
  }
  function restore() {
    let d = null;
    try {
      d = JSON.parse(sessionStorage.getItem("ws:draft"));
      sessionStorage.removeItem("ws:draft");
    } catch (e) {}
    if (!d) return;
    const msg = document.querySelector("#msg");
    const bar = document.querySelector("#cmd input");
    if (msg && d.msg && !msg.value) {
      msg.value = d.msg;
      currentRoom = d.room;
      currentTo = d.to;
      const c = document.querySelector("#channel");
      const t = document.querySelector("#to");
      if (c) c.value = d.room;
      if (t) t.value = d.to;
    }
    if (bar && d.bar && !bar.value) bar.value = d.bar;
  }

  // ---- Project manager ----
  const manager = document.createElement("dialog");
  manager.id = "wsProjects";
  manager.className = "ws";
  manager.setAttribute("aria-label", "Projects");
  document.body.append(manager);
  let changed = false;
  let saving = false;
  function row(p, i) {
    const n = notes.filter(x => x.r === i).length;
    const t = tickets.filter(x => x.r === i && x.s !== "Done").length;
    return '<form data-i="' +
        i +
        '"' +
        (p.archived ? " class=off" : "") +
        '><input type=color aria-label="Color for ' +
        esc(p.name) +
        '" value="' +
        esc(p.color) +
        '"><input name=name maxlength=40 required autocomplete=off aria-label="Project name" value="' +
        esc(p.name) +
        '">' +
        (i
          ? '<input name=group maxlength=30 autocomplete=off list=wsGroups aria-label="Group for ' +
            esc(p.name) +
            '" placeholder="Group" value="' +
            esc(p.group || "") +
            '">'
          : "") +
        "<span class=count>" +
        n +
        (n === 1 ? " note" : " notes") +
        " · " +
        t +
        " open</span><button class=btn>Rename</button>" +
        (i
          ? '<button type=button class=btn data-op="' +
            (p.archived ? "restore" : "archive") +
            '">' +
            (p.archived ? "Restore" : "Archive") +
            "</button>"
          : "") +
        "</form>";
  }
  function draw(note) {
    const now = info.map((p, i) => [p, i]);
    const off = now.filter(x => x[0].archived);
    const on = now.filter(x => !x[0].archived);
    manager.innerHTML =
      '<div class=top><b>Projects</b><button type=button class=btn data-done>' +
        (changed ? "Done" : "Close") +
        "</button></div><div class=body>" +
        "<h3>Add a project</h3><form data-add><input name=name maxlength=40 required autocomplete=off aria-label=\"New project name\" placeholder=\"Project name\"><input name=group maxlength=30 autocomplete=off list=wsGroups aria-label=\"Group\" placeholder=\"Group, if you like\"><button class=\"btn main\">Add project</button></form><div class=say role=status>" +
        esc(note || "") +
        "</div>" +
        "<h3>On the floor · " +
        on.length +
        "</h3><datalist id=wsGroups>" +
        [...new Set(info.map(p => p.group).filter(Boolean))].map(g => "<option>" + esc(g) + "</option>").join(
          ""
        ) +
        "</datalist>" +
        on
          .sort((a, b) => (a[0].group || "").localeCompare(b[0].group || "") || a[1] - b[1])
          .map(x => row(x[0], x[1]))
          .join("") +
        (off.length ? "<h3>Archived</h3>" + off.map(x => row(x[0], x[1])).join("") : "") +
        "<p>Have as many rooms as you like. A group keeps rooms that belong together under one heading. Archiving hides a room and keeps its notes, tasks and messages. Renaming changes the name in Studio; the notes folder on your PC keeps its first name, so nothing moves.</p></div>";
  }
  async function change(data, note) {
    if (saving) return;
    saving = true;
    // Keep other half-typed names when the list is drawn again.
    const typed = [...manager.querySelectorAll("form[data-i]")].filter(f =>
      +f.dataset.i !== data.i).map(f => [f.dataset.i, f.elements.name.value]);
    const waiting = data.op === "add" ? "" : manager.querySelector("[data-add]").elements.name.value;
    try {
      await api("project", data);
      changed = true;
      info = (await api("state")).projects;
      draw(note);
      for (const [i, v] of typed) {
        const f = manager.querySelector('form[data-i="' + i + '"]');
        if (f) f.elements.name.value = v;
      }
      const add = manager.querySelector("[data-add]").elements.name;
      add.value = waiting;
      if (data.op === "add") add.focus();
    } catch (e) {
      manager.querySelector(".say").textContent = e.message;
      const f =
        data.op === "color" && manager.querySelector('form[data-i="' + data.i + '"] input[type=color]');
      if (f) f.value = info[data.i].color;
    } finally {
      saving = false;
    }
  }
  manager.onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    const name = f.elements.name.value.trim();
    if (!name) return;
    if ("add" in f.dataset)
      return change({ op: "add", name, group: f.elements.group.value }, name + " is added.");
    const i = +f.dataset.i;
    const p = info[i];
    if (name === p.name) {
      manager.querySelector(".say").textContent = "Type a new name first, then choose Rename.";
      f.elements.name.focus();
      return;
    }
    change({ op: "rename", i, name: p.name, to: name }, p.name + " is now " + name + ".");
  };
  manager.onchange = e => {
    if (e.target.name === "group" && e.target.form.dataset.i) {
      const i = +e.target.form.dataset.i;
      const g = e.target.value.trim();
      return change(
        { op: "group", i, name: info[i].name, group: g },
        info[i].name + (g ? " is in " + g + "." : " is in no group.")
      );
    }
    if (e.target.type !== "color") return;
    const i = +e.target.form.dataset.i;
    change(
      { op: "color", i, name: info[i].name, color: e.target.value },
      "Color saved for " + info[i].name + "."
    );
  };
  manager.onclick = e => {
    if (e.target.closest("[data-done]")) return manager.close();
    const b = e.target.closest("[data-op]");
    if (!b) return;
    const i = +b.closest("form").dataset.i;
    const p = info[i];
    change(
      { op: b.dataset.op, i, name: p.name },
      b.dataset.op === "archive"
        ? p.name + " is archived. Restore it below at any time."
        : p.name + " is back on the floor."
    );
  };
  // The floor and its rooms are laid out when the page loads, so apply the changes with one reload at the end.
  manager.addEventListener("close", () => {
    if (changed) reload();
  });
  function projects() {
    if (panel.open) panel.close();
    if (manager.open) return;
    draw();
    manager.showModal();
    manager.querySelector("[data-add]").elements.name.focus();
  }
  if (typeof io !== "undefined" && io.addEventListener)
    io.addEventListener("projects", () => {
      if (manager.open || changed) return;
      if (
        document.querySelector("dialog[open]") ||
        typeof call !== "undefined" && call ||
        typeof mic !== "undefined" && mic
      )
        tell("Projects changed in another window. Reload this page when you are ready.");
      else reload();
    });

  // ---- Connect to the page ----
  palette = () => search();
  const paintBefore = paint;
  paint = function () {
    paintBefore();
    if (V && V.announce) V.announce(log);
  };
  restore();
  window.Workspace = { search, projects, reload };
})();
