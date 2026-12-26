// The Backups page: the dated copies, what each would bring back, and the button that restores one.
(function () {
  "use strict";
  if (typeof api !== "function" || !window.StudioPage) return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#backup>#warp { opacity:.13 }
#backup .in>* { max-width:760px }
#backup .eye { ${wg}font-size:13px; letter-spacing:1.4px; color:#43e8ff; text-shadow:0 0 16px #43e8ff88 }
#backup h2 {
  font-size:clamp(26px,2.6vw,40px);
  line-height:1.25;
  margin-top:8px;
  text-shadow:0 0 34px #43e8ff40
}
#backup h2 em { font-style:normal; color:#ffb9a8 }
#backup .lead { color:#a9c0d8; margin:10px 0 18px }
#backup .word { ${wg}font-size:13px; color:#8fd9ee; min-height:44px; margin-right:28px }
#backup .word:hover { color:#fff; text-shadow:0 0 16px #43e8ff }
#backup .word.go { color:#ffd9a0 }
#backup .stream { position:relative; margin-top:22px }
#backup .stream:before {
  content:"";
  position:absolute;
  left:4px;
  top:22px;
  bottom:22px;
  width:1.5px;
  background:linear-gradient(#43e8ff66,#43e8ff14)
}
#backup .copy {
  display:flex;
  width:100%;
  min-height:46px;
  align-items:center;
  gap:16px;
  text-align:left;
  position:relative;
  padding:6px 0 6px 28px;
  font-size:17px;
  color:#dcebfa
}
#backup .copy:before {
  content:"";
  position:absolute;
  left:0;
  top:50%;
  width:9px;
  height:9px;
  margin-top:-4.5px;
  border-radius:50%;
  background:#43e8ff;
  box-shadow:0 0 0 4px #060d1c,0 0 12px 1px #43e8ff;
  opacity:.75
}
#backup .copy.hand:before { background:#c194ff; box-shadow:0 0 0 4px #060d1c,0 0 12px 1px #c194ff }
#backup .copy:hover,#backup .copy[aria-expanded=true] { color:#fff; text-shadow:0 0 18px #43e8ff88 }
#backup .copy[aria-expanded=true]:before { opacity:1; transform:scale(1.35) }
#backup .copy small { color:#6f93b3; font-size:14px; margin-left:auto }
#backup .what { padding:2px 0 18px 28px; color:#a9c0d8; font-size:15px; overflow-wrap:anywhere }
#backup .what p { margin-bottom:6px }
#backup .what b { ${wg}color:#6be9ff; font-size:12.5px; letter-spacing:.6px; margin-right:10px }
#backup .foot { margin-top:26px; color:#7f9bb8; font-size:13.5px; overflow-wrap:anywhere }
`;
  document.head.append(css);
  const page = StudioPage("backup", "Backups", "M12 3a9 9 0 1 0 9 9 M21 4v8h-8 M12 8v5l3 2", open);
  const box = page.box;
  const here = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  let data = null;
  let at = "";
  let look = null;
  let sure = false;
  let note = "";
  let busy = false;
  const ask = async d => (await api("backup", d)).result;
  const parts = n => {
    const [d, t] = n.split(" ");
    const [y, m, dd] = d.split("-").map(Number);
    return {
      date: new Date(y, m - 1, dd, 12),
      time: t && t.slice(0, 2) + ":" + t.slice(2, 4),
      kind: /before restore$/.test(n) ? "Before a restore" : t ? "Made by hand" : ""
    };
  };
  const clock = t => {
    const [h, m] = t.split(":").map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  };
  const named = n => {
    const p = parts(n);
    const days = Math.round((new Date().setHours(12, 0, 0, 0) - p.date) / 864e5);
    return days === 0
        ? "Today"
        : days === 1
        ? "Yesterday"
        : p.date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  };
  function detail() {
    if (!look) return "<div class=what>Looking…</div>";
    if (!look.count) return "<div class=what>Everything here is the same as in this copy.</div>";
    const row = (t, l) =>
      l.length
        ? "<p><b>" + t + "</b>" + esc(l.slice(0, 12).join(", ")) + (l.length > 12 ? " and more" : "") + "</p>"
        : "";
    return "<div class=what>" +
        row("Missing now", look.gone) +
        row("Different now", look.changed) +
        "<p>Restoring brings these back as they were then. Anything newer that this copy does not have stays, and today is copied first.</p>" +
        (here
          ? '<button type=button class="word' +
            (sure ? " go" : "") +
            '" data-b=restore>' +
            (sure ? "Press again to restore" : "Restore this copy") +
            "</button>"
          : "<p>Restore on the PC.</p>") +
        "</div>";
  }
  function draw() {
    if (page.el.hidden) return;
    const c = data ? data.copies : [];
    const last = c[0] && named(c[0].name);
    box.innerHTML =
      "<div class=eye>Backups</div><h2>" +
        (!data
          ? "One moment."
          : data.problem
          ? "<em>" + esc(data.problem) + "</em>"
          : c.length
          ? "Last copy: " + esc(last.toLowerCase().replace(/^(?!today|yesterday).*/, () => last)) + "."
          : "The first copy is on its way.") +
        "</h2><p class=lead role=status>" +
        esc(
          note ||
            "Your notes, messages, tasks, look, team and Finances entries are copied once a day. The last 30 days are kept, and copies you make yourself stay."
        ) +
        "</p><button type=button class=word data-b=now>Copy now</button>" +
        (c.length
          ? "<div class=stream>" +
            c.map(x => {
              const p = parts(x.name);
              const on = at === x.name;
              return '<button type=button class="copy' +
                  (p.kind ? " hand" : "") +
                  '" data-copy="' +
                  esc(x.name) +
                  '" aria-expanded=' +
                  on +
                  ">" +
                  esc(named(x.name)) +
                  (p.kind ? "<small>" + p.kind + ", " + clock(p.time) + "</small>" : "") +
                  "</button>" +
                  (on ? detail() : "");
            }).join("") +
            "</div>"
          : "") +
        (data
          ? "<p class=foot>Files in the projects folder are not copied. Your passcode and keys are left out on purpose." +
            (here ? " The copies are plain folders in " + esc(data.folder) : "") +
            "</p>"
          : "");
  }
  async function guard(f) {
    if (busy) return;
    busy = true;
    try {
      await f();
    } catch (e) {
      note = e.message;
      sure = false;
    }
    busy = false;
    draw();
  }
  function open() {
    note = "";
    at = "";
    sure = false;
    draw();
    guard(async () => {
      data = await ask({ op: "state" });
    });
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.copy) {
      const n = b.dataset.copy;
      at = at === n ? "" : n;
      look = null;
      sure = false;
      note = "";
      draw();
      if (at)
        guard(async () => {
          const l = await ask({ op: "look", name: n });
          if (at === n) look = l;
        });
    } else if (b.dataset.b === "now")
      guard(async () => {
        data = await ask({ op: "now" });
        note = "Copied just now.";
      });
    else if (b.dataset.b === "restore") {
      if (!sure) {
        sure = true;
        return draw();
      }
      guard(async () => {
        const r = await ask({ op: "restore", name: at });
        data = r;
        at = "";
        sure = false;
        note =
          r.back +
            (r.back === 1 ? " file is" : " files are") +
            " back. The way it was a moment ago is saved too, as Before a restore.";
        await sync();
      });
    }
  });
  io.addEventListener("backup", () => {
    if (!page.el.hidden && !busy)
      guard(async () => {
        data = await ask({ op: "state" });
      });
  });
  window.StudioBackup = { show: page.show, hide: page.hide };
})();
