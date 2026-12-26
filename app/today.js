// The Today page: to-dos from the notes, the shape of the day, and what is next in each project. It uses no AI.
(function () {
  "use strict";
  if (typeof api !== "function" || !window.StudioPage) return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#today .in {
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(270px,380px);
  gap:40px 80px;
  align-content:start;
  padding-bottom:130px;
  scrollbar-width:none
}
#today>#warp { opacity:.13 }
#today .top,#today .track { grid-column:1/-1 }
#today .top { display:flex; align-items:flex-end; flex-wrap:wrap; gap:18px 40px }
#today .eye { ${wg}font-size:13px; letter-spacing:1.4px; color:#43e8ff; text-shadow:0 0 16px #43e8ff88 }
#today h2 {
  font-size:clamp(28px,2.6vw,40px);
  line-height:1.25;
  margin-top:8px;
  text-shadow:0 0 34px #43e8ff40
}
#today h2 em { font-style:normal; color:#ffb9a8; text-shadow:0 0 26px #ff8f7655 }
#today .acts { display:flex; gap:28px; margin-left:auto }
#today .acts button { ${wg}font-size:13px; color:#8fd9ee; min-height:44px }
#today .acts button:hover { color:#fff; text-shadow:0 0 16px #43e8ff }
#today h3 {
  font-size:12.5px;
  letter-spacing:1.4px;
  color:#6f93b3;
  margin:0 0 6px;
  display:flex;
  align-items:baseline
}
#today h3.late { color:#ffb9a8 }
#today h3 button {
  ${wg}margin-left:auto;
  font-size:12.5px;
  letter-spacing:.4px;
  color:#8fd9ee;
  min-height:0;
  padding:6px 0
}
#today .grp+.grp { margin-top:34px }
/* the day as one line of light */
#today .track button.line { display:block; width:100%; height:44px; position:relative }
#today .track .line:before {
  content:"";
  position:absolute;
  left:0;
  right:0;
  top:21px;
  height:2px;
  border-radius:2px;
  background:linear-gradient(90deg,#43e8ff 0,#43e8ff calc(var(--now)*1%),#1c3c5a calc(var(--now)*1%),#1c3c5a55 100%);
  box-shadow:0 0 14px #43e8ff30
}
#today .track .line i {
  position:absolute;
  top:22px;
  left:calc(var(--x)*1%);
  width:7px;
  height:7px;
  margin:-3.5px;
  border-radius:50%;
  background:#5d86a8;
  box-shadow:0 0 0 4px #060d1c
}
#today .track .line i.past { background:#43e8ff }
#today .track .line u {
  position:absolute;
  top:22px;
  left:calc(var(--now)*1%);
  width:13px;
  height:13px;
  margin:-6.5px;
  border-radius:50%;
  background:#fff;
  box-shadow:0 0 0 4px #43e8ff66,0 0 26px 6px #43e8ff
}
#today .beat { display:flex; flex-wrap:wrap; gap:6px 44px; margin-top:8px; color:#dcebfa; font-size:16px }
#today [hidden] { display:none!important }
#today .beat span { min-width:0; overflow-wrap:anywhere }
#today .beat small { ${wg}color:#6f93b3; font-size:12.5px; letter-spacing:1px; margin-right:12px }
#today .beat .now small { color:#43e8ff }
#today .plan { list-style:none; margin:18px 0 0; padding:0; columns:2 320px; column-gap:80px }
#today .plan li {
  display:grid;
  grid-template-columns:78px minmax(0,1fr);
  gap:14px;
  padding:8px 0;
  break-inside:avoid;
  color:#cfe2f4
}
#today .plan time { color:#6f93b3; font-variant-numeric:tabular-nums }
#today .plan .past { opacity:.55 }
#today .plan .now { color:#fff; text-shadow:0 0 18px #43e8ff }
#today .plan .now time { color:#43e8ff }
#today .plan small { display:block; color:#8fabc8; font-size:13.5px; text-shadow:none }
/* to-dos */
#today .do {
  display:grid;
  grid-template-columns:34px minmax(0,1fr) auto;
  align-items:start;
  margin-left:-12px
}
#today .tick { width:44px; height:50px; min-height:0; margin:0; display:grid; place-items:center }
#today .tick:before {
  content:"";
  width:15px;
  height:15px;
  border-radius:50%;
  box-shadow:inset 0 0 0 1.6px var(--t),0 0 12px color-mix(in srgb,var(--t) 40%,transparent);
  transition:background .2s,box-shadow .2s
}
#today .tick:hover:before,#today .tick:focus-visible:before {
  background:color-mix(in srgb,var(--t) 40%,transparent);
  box-shadow:inset 0 0 0 1.6px var(--t),0 0 20px var(--t)
}
#today .tick[disabled]:before { background:var(--t); box-shadow:0 0 26px var(--t) }
#today .do .open {
  text-align:left;
  min-height:50px;
  padding:13px 0 13px 10px;
  font-size:17px;
  line-height:24px;
  color:#e6f3ff;
  overflow-wrap:anywhere
}
#today .do .open:hover { color:#fff; text-shadow:0 0 18px #43e8ff88 }
#today .due { color:#6f93b3; font-size:14px; line-height:24px; padding:13px 0 13px 18px; white-space:nowrap }
#today .late .due { color:#ffb9a8 }
/* next steps hang on a stream, like the messages do */
#today .kinds { display:flex; flex-wrap:wrap; gap:0 20px; margin-bottom:4px }
#today .kinds button { ${wg}font-size:12.5px; letter-spacing:.4px; min-height:40px; color:#6f93b3 }
#today .kinds button[aria-pressed=true] { color:#eafcff; text-shadow:0 0 14px #43e8ff }
#today .stream { position:relative }
#today .stream:before {
  content:"";
  position:absolute;
  left:4px;
  top:20px;
  bottom:20px;
  width:1.5px;
  background:linear-gradient(#43e8ff66,#43e8ff14)
}
#today .step {
  display:block;
  width:100%;
  text-align:left;
  position:relative;
  padding:9px 0 13px 28px;
  min-height:0
}
#today .step:before {
  content:"";
  position:absolute;
  left:0;
  top:15px;
  width:9px;
  height:9px;
  border-radius:50%;
  background:var(--t);
  box-shadow:0 0 0 4px #060d1c,0 0 14px 2px var(--t)
}
#today .step b { ${wg}display:block; font-size:13px; letter-spacing:.6px; color:var(--t) }
#today .step span {
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
  color:#c3d7ea;
  font-size:15px;
  line-height:1.45;
  margin-top:2px;
  overflow-wrap:anywhere
}
#today .step:hover span { color:#fff }
#today .tidy button.fix {
  display:block;
  text-align:left;
  min-height:0;
  padding:7px 0;
  color:#8fabc8;
  font-size:14.5px
}
#today .tidy button.fix:hover { color:#fff }
#today .none { color:#8fabc8; padding:4px 0 }
/* one place to add, docked like the line on Home */
#today form {
  position:absolute;
  left:50%;
  bottom:26px;
  transform:translateX(-50%);
  width:min(700px,calc(100% - 40px));
  height:58px;
  display:flex;
  align-items:center;
  gap:12px;
  padding:0 7px 0 24px;
  border-radius:40px;
  border:1px solid #43e8ff66;
  background:#07101ff5;
  box-shadow:0 0 34px #43e8ff22,0 -20px 50px 20px #050a16cc;
  box-sizing:border-box
}
#today form:focus-within { border-color:#43e8ff; box-shadow:0 0 44px #43e8ff3d,0 -20px 50px 20px #050a16cc }
#today form input { flex:1; min-width:0; border:0!important; padding:0 }
#today form label {
  position:relative;
  display:flex;
  align-items:center;
  gap:8px;
  margin:0;
  min-height:44px;
  max-width:38%;
  font-size:14px;
  font-weight:400;
  color:#8fabc8
}
#today form label b { font-weight:400; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
#today form label u {
  flex:none;
  width:8px;
  height:8px;
  margin:0;
  border-radius:50%;
  background:var(--t);
  box-shadow:0 0 10px var(--t)
}
#today form select {
  position:absolute;
  inset:0;
  margin:0;
  opacity:0;
  cursor:pointer;
  width:100%;
  height:100%
}
#today form select option { background:#0a1424 }
#today form label:focus-within b { color:#fff; text-shadow:0 0 12px #43e8ff }
#today form .go {
  flex:none;
  width:44px;
  height:44px;
  border-radius:50%;
  display:grid;
  place-items:center;
  color:#43e8ff;
  box-shadow:inset 0 0 0 1.5px #43e8ff88
}
#today form .go svg {
  width:20px;
  fill:none;
  stroke:currentColor;
  stroke-width:2;
  stroke-linecap:round;
  stroke-linejoin:round
}
#today form.full .go {
  color:#04202b;
  background:radial-gradient(circle at 35% 30%,#dffcff,#43e8ff 62%);
  box-shadow:0 0 22px #43e8ff88
}
#today form small {
  position:absolute;
  left:24px;
  bottom:100%;
  margin-bottom:7px;
  color:#43e8ff;
  font-size:13px;
  text-shadow:0 0 8px #050a16,0 0 8px #050a16
}
@media(max-width:1000px) {
  #today .in { grid-template-columns:minmax(0,1fr); gap:34px }
}
@media(max-width:760px) {
  #today .in { gap:30px }
  #today h2 { font-size:26px }
  #today .acts { margin-left:0; width:100% }
  #today .top { gap:8px }
  #today .beat { flex-direction:column }
  #today .do .open { font-size:16.5px }
  #today form { bottom:14px; width:calc(100% - 24px); padding-left:20px }
}
`;
  document.head.append(css);

  // ---- Dates, on the clock of the device that shows the page ----
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const iso = d =>
    d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0");
  const at = s => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d, 12);
  };
  const real = s => /^\d{4}-\d\d-\d\d$/.test(s) && iso(at(s)) === s;
  const plus = (s, n) => {
    const d = at(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const apart = (a, b) => Math.round((at(b) - at(a)) / 864e5);
  // The next time something comes back. Always later than the date it had, and never in the past.
  function again(from, every, today) {
    const start = at(from);
    for (let n = 1; n < 4000; n++) {
      let d;
      if (every === "day") d = plus(from, n);
      else if (every === "week") d = plus(from, n * 7);
      else {
        const months = start.getMonth() + n * (every === "year" ? 12 : 1);
        const last = new Date(start.getFullYear(), months + 1, 0, 12).getDate();
        d = iso(new Date(start.getFullYear(), months, Math.min(start.getDate(), last), 12));
      }
      if (d > from && d >= today) return d;
    }
    return from;
  }
  function when(s, today) {
    const n = apart(today, s);
    if (n === 0) return "Today";
    if (n === 1) return "Tomorrow";
    if (n === -1) return "Yesterday";
    if (n < 0) return -n + " days late";
    if (n < 7) return at(s).toLocaleDateString([], { weekday: "long" });
    return at(s).toLocaleDateString([], {
      month: "short",
      day: "numeric",
      ...(at(s).getFullYear() !== at(today).getFullYear() && n > 300 ? { year: "numeric" } : {})
    });
  }

  // ---- Reading the notes ----
  const LINE = /^(\s*[-*] \[) (\] )(.+?)\s*$/;
  const STAMP = /\s*@(\d{4}-\d\d-\d\d)(?:\s+every (day|week|month|year))?(?=\s|$)/i;
  function todos(list) {
    const out = [];
    list.forEach((n, k) => {
      if (!visibleRoom(n.r)) return;
      n.text.split(/\r?\n/).forEach((l, row) => {
        const m = LINE.exec(l);
        if (!m) return;
        const s = STAMP.exec(m[3]);
        const ok = s && real(s[1]);
        out.push({
          k,
          r: n.r,
          title: n.title,
          row,
          line: l,
          text: (ok ? m[3].replace(STAMP, "") : m[3]).replace(/\*\*|\[\[|\]\]/g, "").trim(),
          due: ok ? s[1] : "",
          every: ok && s[2] ? s[2].toLowerCase() : ""
        });
      });
    });
    return out;
  }
  // What the line becomes once it is ticked: done, or the same line with its next date.
  const ticked = (t, today) =>
    t.every
      ? t.line.replace("@" + t.due, "@" + again(t.due, t.every, today))
      : t.line.replace(/\[ \]/, "[x]");

  function forDay(head, day, date) {
    const h = head.toLowerCase().trim();
    if (/^\d{4}-\d\d-\d\d/.test(h)) return h.slice(0, 10) === date ? 2 : 0;
    if (/every ?day|daily/.test(h)) return 1;
    if (/weekdays?/.test(h)) return day > 0 && day < 6 ? 1 : 0;
    if (/weekends?/.test(h)) return day === 0 || day === 6 ? 1 : 0;
    const names = DAYS.map(d => d.slice(0, 3));
    for (const part of h.split(/[,&+/]|\band\b/)) {
      const m = /^\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:(?:-|–|to)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*)?\s*$/.exec(
        part
      );
      if (!m) continue;
      const a = names.indexOf(m[1]);
      const b = m[2] ? names.indexOf(m[2]) : a;
      if (a <= b ? day >= a && day <= b : day >= a || day <= b) return 1;
    }
    return 0;
  }
  function clock(s) {
    const m = /^(\d{1,2})(?::(\d\d))?\s*(am|pm)?$/i.exec(s.trim());
    if (!m || !m[2] && !m[3]) return -1;
    let h = +m[1];
    if (m[3]) {
      if (h < 1 || h > 12) return -1;
      h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0);
    }
    return h > 23 || +(m[2] || 0) > 59 ? -1 : h * 60 + +(m[2] || 0);
  }
  function rhythm(text, now) {
    const date = iso(now);
    const usual = [];
    const special = [];
    let hit = 0;
    let own = false;
    let name = "";
    for (const l of text.split(/\r?\n/)) {
      const h = /^#{2,4}\s+(.+)/.exec(l);
      if (h) {
        hit = forDay(h[1], now.getDay(), date);
        if (hit === 2) {
          own = true;
          name = h[1].trim().slice(10).replace(/^[\s:,-]+/, "").trim();
        }
        continue;
      }
      const T = "\\d{1,2}(?::\\d\\d)?\\s*(?:am|pm)?";
      const m =
        hit && new RegExp("^\\s*[-*]\\s+(" + T + ")(?:\\s*(?:-|–|to)\\s*(" + T + "))?\\s+(.+)$", "i").exec(l);
      if (!m) continue;
      const start = clock(m[1]);
      if (start < 0) continue;
      const [what, ...rest] = m[3].replace(/\*\*/g, "").split(" | ");
      (hit === 2 ? special : usual).push({
        start,
        end: m[2] ? clock(m[2]) : -1,
        text: what.trim(),
        more: rest.join(" ").trim()
      });
    }
    const list = (own ? special : usual).sort((a, b) => a.start - b.start);
    list.forEach((x, i) => {
      if (x.end <= x.start)
        x.end = i + 1 < list.length ? Math.min(list[i + 1].start, x.start + 120) : x.start + 60;
    });
    list.name = name;
    return list;
  }
  const said = m =>
    ((Math.floor(m / 60) + 11) % 12 + 1) + ":" + String(m % 60).padStart(2, "0") + (m < 720 ? " AM" : " PM");
  const find = (r, title) => notes.findIndex(n => n.r === r && n.title.toLowerCase() === title.toLowerCase());
  const nextOf = n => {
    const m = n && /^\s*(?:[-*]\s+)?\*\*Next:?\*\*:?\s*(.+)$/im.exec(n.text);
    const s = m ? m[1].replace(/\*\*|\[\[|\]\]/g, "").trim() : "";
    if (/^tell \S+ or \S+ what the first step is\.?$/i.test(s))
      return ""; // the line every new project starts with
    return s && s[0].toUpperCase() + s.slice(1);
  };

  // ---- Typing a date the way people say it ----
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  function spoken(v, today) {
    let text = " " + v.trim() + " ";
    let every = "";
    let due = "";
    text = text.replace(
      /\s(?:every (day|week|month|year)|(daily|weekly|monthly|yearly))\s*$/i,
      (_, a, b) => {
        every = (a ||
          { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[b.toLowerCase()]).toLowerCase();
        return " ";
      }
    );
    const rules = [
      [/\s(?:@|by |on |due )?(\d{4}-\d\d-\d\d)\s*$/i, m => real(m[1]) ? m[1] : ""],
      [/\s(?:by |on |due )?(today|tonight)\s*$/i, () => today],
      [/\s(?:by |on |due )?(?:tomorrow|tmrw)\s*$/i, () => plus(today, 1)],
      [
        /\s(?:by |on |due |every )?(?:this )?(sun|mon|tues?|wed|thur?s?|fri|sat)(?:day|nesday|urday)?\s*$/i,
        m => {
          const d = DAYS.findIndex(x => x.startsWith(m[1].toLowerCase().slice(0, 3)));
          if (/every /i.test(m[0])) every = "week";
          return plus(today, (d - at(today).getDay() + 7) % 7 || (every ? 0 : 7));
        }
      ],
      [
        new RegExp(
          "\\s(?:by |on |due )?(" + MONTHS.join("|") + ")[a-z]*\\.? (\\d{1,2})(?:st|nd|rd|th)?\\s*$",
          "i"
        ),
        m => {
          const y = at(today).getFullYear();
          const s = n =>
            n +
              "-" +
              String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, "0") +
              "-" +
              m[2].padStart(2, "0");
          return !real(s(y)) ? "" : s(y) >= today ? s(y) : s(y + 1);
        }
      ]
    ];
    for (const [re, f] of rules) {
      const m = re.exec(text);
      const d = m && f(m);
      if (d) {
        due = d;
        text = text.slice(0, m.index) + " ";
        break;
      }
    }
    text = text.trim();
    if (!text) return { text: v.trim(), due: "", every: "" };
    if (every && !due) due = today;
    return { text, due, every };
  }

  // ---- What could use a hand in the notes ----
  function loose(list, today) {
    const out = [];
    const titles = new Set(list.map(n => n.r + "/" + n.title.toLowerCase()));
    rooms.forEach((name, r) => {
      if (!visibleRoom(r)) return;
      const k = find(r, "Current state");
      if (k < 0) out.push({ r, k, text: name + " has no Current state note" });
      else if (r && !list.some(n => n.r === r && nextOf(n)))
        out.push({ r, k, text: name + " has no next step" });
      else if (r && apart(iso(new Date(list[k].time)), today) > 30)
        out.push({ r, k, text: name + " was last updated over a month ago" });
    });
    list.forEach((n, k) => {
      if (!visibleRoom(n.r)) return;
      for (const m of n.text.matchAll(/\[\[([^\]|#\n]+)[^\]\n]*\]\]/g)) {
        const t = m[1].trim().replace(/\.md$/i, "");
        if (t.startsWith("Attachments/") || titles.has(n.r + "/" + t.toLowerCase())) continue;
        if (typeof locate === "function" && locate(n.r, t) >= 0) continue;
        out.push({ r: n.r, k, text: n.title + " links to a note that is not there: " + t });
      }
    });
    return out;
  }

  // ---- The page ----
  const page = StudioPage("today", "Today", "M5 6h14v14H5z M5 10h14 M9 3v4 M15 3v4 M9 15l2 2 4-4", open);
  document.getElementById("homeBtn")?.after(page.btn);
  const box = page.box;
  box.innerHTML =
    "<div class=top><div><div class=eye></div><h2></h2></div><div class=acts><button type=button data-t=brief>Plan my day</button><button type=button data-t=review>Look back</button></div></div>" +
      "<section class=track aria-label='The day'></section><section class=list aria-label='To-dos'></section><section class=next aria-label='Next steps'></section>";
  const form = document.createElement("form");
  form.innerHTML = '<small role=status></small><input maxlength=300 autocomplete=off aria-label="Add a to-do" placeholder="Add a to-do"><label><u></u><b></b><select aria-label="Where it goes"></select></label><button class=go aria-label="Add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>';
  page.el.append(form);
  const q = s => box.querySelector(s);
  const input = form.querySelector("input");
  const pick = form.querySelector("select");
  const status = form.querySelector("small");
  let sig = "";
  let all = [];
  let working = false;
  let more = false;
  let wholeDay = false;
  let allSteps = false;
  let kind = "";
  try {
    kind = localStorage.getItem("today:group") || "";
  } catch {}
  function counts() {
    const today = iso(new Date());
    const l = todos(notes);
    return {
      late: l.filter(t => t.due && t.due < today).length,
      today: l.filter(t => t.due === today).length
    };
  }
  const RHYTHM = `# Rhythm
The usual shape of each day. Today reads this note, so change it whenever life does.
A date as a heading, like 2027-01-01 Day off, replaces the usual plan on that one day.

## Mon-Fri
- 8:00 AM Plan the day
- 9:00 AM - 12:00 PM Work
- 5:30 PM Look back

## Sat-Sun
- 10:00 AM Something for yourself
#rhythm
`;
  const plainTitle = t => /^(to do|current state|inbox)$/i.test(t);
  function row(t, today) {
    return "<div class='do" +
        (t.due && t.due < today ? " late" : "") +
        "'><button type=button class=tick data-tick=" +
        all.indexOf(t) +
        ' style="--t:' +
        (t.due && t.due < today ? "#ffb9a8" : colors[t.r]) +
        '" aria-label="Done: ' +
        esc(t.text) +
        '"></button><button type=button class=open data-note=' +
        t.k +
        ' title="' +
        esc(
          rooms[t.r] + (plainTitle(t.title) ? "" : ", " + t.title) + (t.every ? ", every " + t.every : "")
        ) +
        '">' +
        esc(t.text) +
        "</button><span class=due>" +
        (t.due ? when(t.due, today) : "") +
        "</span></div>";
  }
  function track(plan, k, minute) {
    if (k < 0)
      return "<div class=none>Set the usual shape of your week once, and each day shows here.</div><div class=acts style='margin:0'><button type=button data-t=rhythm>Set my rhythm</button></div>";
    const lo = Math.min(360, ...plan.map(x => x.start));
    const hi = Math.max(1380, ...plan.map(x => x.end));
    const x = m => (Math.max(0, Math.min(1, (m - lo) / (hi - lo))) * 100).toFixed(2);
    const live = plan.filter(p => minute >= p.start && minute < p.end).pop();
    const next = plan.find(p => p.start > minute);
    return "<button type=button class=line data-t=day aria-expanded=" +
        wholeDay +
        ' aria-label="' +
        (wholeDay ? "Hide" : "Show") +
        ' the whole day" style="--now:' +
        x(minute) +
        '">' +
        plan.map(p =>
          "<i" + (p.start <= minute ? " class=past" : "") + ' style="--x:' + x(p.start) + '"></i>').join("") +
        "<u></u></button><div class=beat" +
        (wholeDay ? " hidden" : "") +
        ">" +
        (live ? "<span class=now><small>Now</small>" + esc(live.text) + "</span>" : "") +
        (next ? "<span><small>" + said(next.start) + "</small>" + esc(next.text) + "</span>" : "") +
        (!live && !next
          ? "<span class=dim>" + (plan.length ? "That was the day." : "Nothing planned.") + "</span>"
          : "") +
        "</div>" +
        (wholeDay
          ? "<ol class=plan>" +
            plan.map(p =>
              "<li class='" +
                (p === live ? "now" : minute >= p.end ? "past" : "") +
                "'><time>" +
                said(p.start) +
                "</time><span>" +
                esc(p.text) +
                (p.more ? "<small>" + esc(p.more) + "</small>" : "") +
                "</span></li>").join("") +
            "</ol><div class=acts style='margin:8px 0 0'><button type=button data-t=rhythm>Edit the week</button></div>"
          : "");
  }
  function draw(force) {
    if (page.el.hidden) return;
    const now = new Date();
    const today = iso(now);
    const minute = now.getHours() * 60 + now.getMinutes();
    const key = JSON.stringify([
      notes.map(n => n.rev),
      today,
      minute,
      more,
      wholeDay,
      allSteps,
      kind,
      projectList
    ]);
    if (!force && key === sig) return;
    sig = key;
    all = todos(notes);
    const byDate = (a, b) => (a.due || "9").localeCompare(b.due || "9") || a.r - b.r;
    const groups = [
      ["Late", all.filter(t => t.due && t.due < today), "late"],
      ["Today", all.filter(t => t.due === today)],
      ["This week", all.filter(t => t.due > today && apart(today, t.due) <= 7)],
      ["Later", all.filter(t => t.due && apart(today, t.due) > 7)],
      ["Any time", all.filter(t => !t.due)]
    ];
    const late = groups[0][1].length;
    const due = groups[1][1].length;
    const k = find(0, "Rhythm");
    const plan = k >= 0 ? rhythm(notes[k].text, now) : [];
    q(".eye").textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
    q("h2").innerHTML =
      (plan.name ? esc(plan.name) + ". " : "") +
        (due ? due + " to do" + (late ? ", " : ".") : late ? "" : plan.name ? "Nothing due." : "All clear.") +
        (late ? "<em>" + late + " late.</em>" : "");
    q(".track").innerHTML = track(plan, k, minute);
    q(".list").innerHTML =
      groups
        .filter(g => g[1].length)
        .map(([name, l, cls]) => {
          l.sort(byDate);
          const quiet = name === "Later" || name === "Any time";
          const show = quiet && !more ? l.slice(0, 3) : l;
          return "<div class=grp><h3" +
              (cls ? " class=" + cls : "") +
              ">" +
              name +
              (show.length < l.length
                ? "<button type=button data-t=more>All " + l.length + "</button>"
                : "") +
              "</h3>" +
              show.map(t => row(t, today)).join("") +
              "</div>";
        })
        .join("") ||
        "<div class=none>No to-dos yet. Add the first one below.</div>";
    // Areas of life first: notes that carry a next step of their own. Then the projects.
    const steps = notes
      .map((n, k) => ({ n, k, text: visibleRoom(n.r) && n.r ? nextOf(n) : "", own: !plainTitle(n.title) }))
      .filter(s => s.text)
      .sort((a, b) => b.own - a.own || a.n.r - b.n.r || a.n.title.localeCompare(b.n.title));
    const groupOf = s => projectList[s.n.r].group || "Other";
    const kinds = [...new Set(steps.map(groupOf))].sort((a, b) =>
      (a === "Other") - (b === "Other") || a.localeCompare(b));
    const pickedKind = kinds.includes(kind) ? kind : "";
    const these = pickedKind ? steps.filter(s => groupOf(s) === pickedKind) : steps;
    const shown = allSteps || pickedKind || these.length <= 7 ? these : these.slice(0, 6);
    const tidy = loose(notes, today);
    q(".next").innerHTML =
      (shown.length
        ? "<div class=grp><h3>Next steps" +
          (shown.length < these.length
            ? "<button type=button data-t=steps>All " + steps.length + "</button>"
            : "") +
          "</h3>" +
          (kinds.length > 1
            ? "<div class=kinds>" +
              ["", ...kinds].map(g =>
                "<button type=button data-kind=\"" +
                  esc(g) +
                  "\" aria-pressed=" +
                  (g === pickedKind) +
                  ">" +
                  esc(g || "All") +
                  "</button>").join("") +
              "</div>"
            : "") +
          "<div class=stream>" +
          shown.map(s =>
            '<button type=button class=step data-note=' +
              s.k +
              ' style="--t:' +
              colors[s.n.r] +
              '"><b>' +
              esc(s.own ? s.n.title : rooms[s.n.r]) +
              "</b><span>" +
              esc(s.text) +
              "</span></button>").join("") +
          "</div></div>"
        : "") +
        (tidy.length
          ? "<div class='grp tidy'><h3>To tidy</h3>" +
            tidy
              .slice(0, 3)
              .map(x =>
                "<button type=button class=fix " +
                  (x.k >= 0 ? "data-note=" + x.k : "data-room=" + x.r) +
                  ">" +
                  esc(x.text) +
                  "</button>")
              .join("") +
            (tidy.length > 3
              ? "<p class=dim style='font-size:14px'>And " + (tidy.length - 3) + " more</p>"
              : "") +
            "</div>"
          : "");
    const places = rooms
      .flatMap((name, r) =>
        visibleRoom(r)
          ? [
            [r, "", name],
            ...notes.filter(n => n.r === r && r && !plainTitle(n.title) && nextOf(n)).map(n => [
              r,
              n.title,
              n.title
            ])
          ]
          : [])
      .map(([r, t, name]) => '<option value="' + r + "|" + esc(t) + '">' + esc(name) + "</option>")
      .join("");
    if (pick.dataset.sig !== places) {
      const was = pick.value;
      pick.innerHTML = places;
      if (was) pick.value = was;
      if (pick.selectedIndex < 0) pick.selectedIndex = 0;
      pick.dataset.sig = places;
    }
    chosen();
  }
  function chosen() {
    const o = pick.selectedOptions[0];
    if (!o) return;
    form.querySelector("label b").textContent = o.textContent;
    form.querySelector("label").style.setProperty("--t", colors[parseInt(o.value, 10)]);
  }
  pick.onchange = chosen;
  function open() {
    draw(true);
  }
  const save = (r, title, body, rev) => api("note", { r, title, body, ...(rev ? { rev } : {}) });
  async function guard(f) {
    if (working) return;
    working = true;
    try {
      await f();
    } catch (e) {
      tell(e.message);
    }
    working = false;
    draw(true);
  }
  const tick = (i, b) => guard(async () => {
    const t = all[i];
    const n = notes.find(n => n.r === t.r && n.title === t.title);
    const lines = n ? n.text.split("\n") : [];
    if (!n || (lines[t.row] || "").replace(/\r$/, "") !== t.line) {
      await sync();
      throw Error("That note just changed. Try once more.");
    }
    b.disabled = true;
    const today = iso(new Date());
    const next = ticked(t, today);
    lines[t.row] = next + (lines[t.row].endsWith("\r") ? "\r" : "");
    await save(t.r, t.title, lines.join("\n"), n.rev);
    await sync();
    tell(
      t.every
        ? "Done. It comes back " + when(STAMP.exec(next)[1], today).toLowerCase() + "."
        : "Done: " + t.text
    );
  });
  const TODO = "To do";
  // New lines go under the to-dos a note already has, or above its closing tags.
  function placed(text, line) {
    const l = text.replace(/\s*$/, "").split("\n");
    let at = -1;
    l.forEach((x, i) => {
      if (/^\s*[-*] \[[ x]\] /i.test(x)) at = i;
    });
    if (at < 0) {
      at = l.length - 1;
      while (at > 0 && /^\s*(#[\p{L}\p{N}_/-]+\s*)+$/u.test(l[at])) at--;
    }
    l.splice(at + 1, 0, line);
    return l.join("\n") + "\n";
  }
  let quiet = 0;
  form.onsubmit = e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return input.focus();
    const [r, title] = [parseInt(pick.value, 10) || 0, pick.value.replace(/^\d+\|/, "") || TODO];
    guard(async () => {
      const t = spoken(v, iso(new Date()));
      const line = "- [ ] " + t.text + (t.due ? " @" + t.due : "") + (t.every ? " every " + t.every : "");
      const n = notes[find(r, title)];
      await save(
        r,
        n ? n.title : title,
        n ? placed(n.text, line) : "# " + title + "\n" + line + "\n",
        n && n.rev
      );
      input.value = "";
      form.classList.remove("full");
      status.textContent = "Added";
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        if (!input.value) status.textContent = "";
      }, 2500);
      await sync();
    }).then(() => input.focus());
  };
  input.oninput = () => {
    const v = input.value.trim();
    const today = iso(new Date());
    const t = v && spoken(v, today);
    form.classList.toggle("full", ! !v);
    status.textContent =
      t && t.due ? "Due " + when(t.due, today).toLowerCase() + (t.every ? ", every " + t.every : "") : "";
  };
  // Puts the request in the Home line. The owner still sends it, because it uses their AI account.
  function ask(text) {
    page.hide(true);
    StudioHome.enter();
    const line = document.querySelector("#home form input");
    setTimeout(() => {
      line.value = text;
      line.dispatchEvent(new Event("input"));
      line.focus();
    }, 90);
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tick) return tick(+b.dataset.tick, b);
    if (b.dataset.note) return action("note", +b.dataset.note);
    if (b.dataset.room) {
      const r = +b.dataset.room;
      page.hide(true);
      StudioHome.enter();
      return StudioHome.project(r);
    }
    if (b.dataset.kind !== undefined) {
      kind = b.dataset.kind;
      try {
        localStorage.setItem("today:group", kind);
      } catch {}
      return draw(true);
    }
    const t = b.dataset.t;
    if (t === "more") {
      more = true;
      draw(true);
    } else if (t === "steps") {
      allSteps = true;
      draw(true);
    } else if (t === "day") {
      wholeDay = !wholeDay;
      draw(true);
      q(".line").focus();
    } else if (t === "brief")
      ask(
        "What should I focus on today? Read my Rhythm note and the open to-dos in all my projects, then give me a short plan in order."
      );
    else if (t === "review")
      ask(
        "How did this week go? Read my notes and messages from the last 7 days, then tell me what got done, what slipped, and one thing to do differently."
      );
    else if (t === "rhythm")
      guard(async () => {
        if (find(0, "Rhythm") < 0) {
          await save(0, "Rhythm", RHYTHM);
          await sync();
        }
        edit(0, find(0, "Rhythm"));
      });
  });
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    draw();
    return r;
  };
  setInterval(() => !document.hidden && draw(), 20000);
  window.StudioToday = {
    show() {
      page.show();
    },
    hide: page.hide,
    counts,
    // For the morning brief on Home: what is due, and what is still ahead in the day.
    ahead() {
      const now = new Date();
      const today = iso(now);
      const k = find(0, "Rhythm");
      const minute = now.getHours() * 60 + now.getMinutes();
      return {
        due: todos(notes)
          .filter(t => t.due && t.due <= today)
          .sort((a, b) => b.due.localeCompare(a.due))
          .map(t => ({ r: t.r, text: t.text, late: t.due < today })),
        plan: k >= 0 ? rhythm(notes[k].text, now).filter(x => x.end > minute) : []
      };
    },
    test: { again, spoken, rhythm, todos, ticked, forDay, clock, placed }
  };
})();
