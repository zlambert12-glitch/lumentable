// The Team page: who is at the table, what each assistant runs on, how it looks, and how much it was used.
(function () {
  "use strict";
  if (typeof api !== "function" || !window.StudioPage) return;
  const css = document.createElement("style");
  const wg = "font-family:Bahnschrift,'Segoe UI',sans-serif!important;font-weight:400!important;";
  css.textContent = `
#team2>#warp { opacity:.13 }
#team2 .in>* { max-width:820px }
#team2 .eye { ${wg}font-size:13px; letter-spacing:1.4px; color:#43e8ff; text-shadow:0 0 16px #43e8ff88 }
#team2 h2 {
  font-size:clamp(26px,2.6vw,40px);
  line-height:1.25;
  margin-top:8px;
  text-shadow:0 0 34px #43e8ff40
}
#team2 h3 { font-size:12.5px; letter-spacing:1.4px; color:#6f93b3; margin:38px 0 6px }
#team2 .word { ${wg}font-size:13px; color:#8fd9ee; min-height:44px; margin-right:26px }
#team2 .word:hover,#team2 .word[aria-pressed=true] { color:#fff; text-shadow:0 0 16px #43e8ff }
#team2 .word.go { color:#ffd9a0 }
#team2 .word:disabled { opacity:.5 }
#team2 .seat2 {
  display:grid;
  grid-template-columns:52px minmax(0,1fr) auto;
  gap:16px;
  align-items:center;
  width:100%;
  min-height:72px;
  padding:9px 0;
  text-align:left
}
#team2 .seat2 i {
  width:46px;
  height:46px;
  border-radius:50%;
  display:grid;
  place-items:center;
  overflow:hidden;
  font:400 18px Bahnschrift,sans-serif;
  color:var(--c);
  box-shadow:inset 0 0 0 1.8px var(--c),0 0 18px color-mix(in srgb,var(--c) 45%,transparent)
}
#team2 .seat2 i img { width:100%; height:100%; object-fit:cover }
#team2 .seat2 b { ${wg}display:block; font-size:18px; color:#f4fbff }
#team2 .seat2 small { color:#8fabc8; font-size:14px; overflow-wrap:anywhere }
#team2 .seat2 .use {
  text-align:right;
  color:#8fabc8;
  font-size:13.5px;
  line-height:1.5;
  font-variant-numeric:tabular-nums
}
#team2 .seat2 i .fig { width:44px; height:44px; object-fit:contain }
#team2 .tone { display:flex; align-items:center; gap:14px; margin-top:12px }
#team2 .seat2 em {
  display:block;
  font-style:normal;
  color:#b9d3ea;
  font-size:14px;
  line-height:1.45;
  margin-top:2px
}
#team2 .forms {
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(84px,1fr));
  gap:4px 6px;
  margin-top:6px
}
#team2 .forms button {
  display:grid;
  justify-items:center;
  gap:4px;
  padding:8px 2px;
  color:#8fabc8;
  font-size:13px;
  min-height:92px;
  border-radius:14px
}
#team2 .forms .fig { width:76px; height:76px; opacity:.8 }
#team2 .forms button:hover .fig,#team2 .forms [aria-pressed=true] .fig { opacity:1 }
#team2 .forms [aria-pressed=true] { color:#fff; box-shadow:inset 0 0 0 1px var(--c) }
#team2 .seat2.off { opacity:.55 }
#team2 .seat2:hover b { text-shadow:0 0 18px var(--c) }
#team2 .warn { color:#ffb9a8!important }
#team2 form { padding:4px 0 26px 68px; display:grid; gap:16px }
#team2 form.new { padding-left:0; margin-top:10px }
#team2 .kinds { display:flex; flex-wrap:wrap; gap:0 }
#team2 label { margin:0; font-weight:400; color:#8fabc8; font-size:14px }
#team2 label input { margin-top:2px }
#team2 .two { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:24px; align-items:end }
#team2 input[type=color] {
  width:44px;
  height:44px;
  padding:0;
  border:0!important;
  border-radius:50%;
  overflow:hidden;
  cursor:pointer
}
#team2 input[type=color]::-webkit-color-swatch-wrapper { padding:0 }
#team2 input[type=color]::-webkit-color-swatch { border:0; border-radius:50% }
#team2 .tip { color:#8fabc8; font-size:14px; line-height:1.55 }
#team2 .say { min-height:1.5em; color:#ffb9a8 }
#team2 .say.good { color:#6ff0c0 }
@media(max-width:760px) {
  #team2 form { padding-left:0 }
  #team2 .seat2 { grid-template-columns:48px minmax(0,1fr) auto; gap:12px }
}
`;
  document.head.append(css);
  const page = StudioPage(
    "team2",
    "Team",
    "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M2.500 20a6.500 6.500 0 0 1 13 0 M16 4.500a3.500 3.500 0 0 1 0 6.500 M18 14.500a6.500 6.500 0 0 1 3.500 5.500",
    open
  );
  const box = page.box;
  const here = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const KIND = {
    claude: { name: "Claude", tip: "Uses the Claude Code program and account on this PC." },
    codex: { name: "ChatGPT", tip: "Uses the Codex program and your ChatGPT account on this PC." },
    gemini: {
      name: "Gemini",
      tip: 'Uses Google\'s Gemini CLI. Install it and sign in once in a terminal first: <a href="https://geminicli.com/docs/" target=_blank rel="noopener noreferrer">how to</a>.'
    },
    api: {
      name: "Any model",
      tip: "Any service or local model that speaks the common chat format. It gets its own tools to read and change files in your Studio folder and in the other folders you allow under Personalize."
    },
    program: {
      name: "Any program",
      tip: "Any agent that runs from a command, reads the request on its input and prints the answer. Write {file} where it wants the request as a file. The Studio cannot limit what that program may do, so use one you trust."
    }
  };
  const PLACES = [
    ["OpenRouter", "https://openrouter.ai/api/v1", "Hundreds of models with one key"],
    ["Ollama", "http://localhost:11434/v1", "Free, on this PC, no key"],
    ["LM Studio", "http://localhost:1234/v1", "Free, on this PC, no key"]
  ];
  let data = null;
  let at = "";
  let f = null;
  let said = "";
  let good = false;
  let busy = false;
  let sure = false;
  let dirty = false;
  const ask = async d => {
    const r = (await api("team", d)).result;
    if (r.agents) window.StudioIcons?.dress(r.agents);
    return r;
  };
  const SHAPES = {
    block: "Block",
    pyramid: "Pyramid",
    visor: "Visor",
    drop: "Drop",
    star: "Star",
    gem: "Gem",
    gyro: "Gyro",
    stack: "Stack"
  };
  const MOODS = { calm: "Calm", curious: "Curious", playful: "Playful", bold: "Bold" };
  const thousand = n =>
    n < 1000
      ? String(n)
      : (n / 1000).toLocaleString("en-US", { maximumFractionDigits: n < 1e4 ? 1 : 0 }) + "k";
  const runs = a =>
    KIND[a.app].name +
      (a.model ? " · " + a.model : "") +
      (a.app === "api"
        ? " · " + a.url.replace(/^https?:\/\//, "").split("/")[0]
        : a.app === "program"
        ? " · " + a.command.slice(0, 40)
        : "");
  function fields() {
    const k = f.app;
    return "<div><div class=kinds role=group aria-label='Runs on'>" +
        Object
          .entries(KIND)
          .map(([id, x]) =>
            '<button type=button class=word data-kind=' +
              id +
              " aria-pressed=" +
              (id === k) +
              ">" +
              x.name +
              "</button>")
          .join("") +
        "</div><p class=tip>" +
        KIND[k].tip +
        "</p></div>" +
        '<div class=two><label>Name<input name=name maxlength=14 autocomplete=off value="' +
        esc(f.name) +
        '" placeholder="One word"></label>' +
        (at === "+" ? '<input type=color name=color aria-label=Color value="' + f.color + '">' : "") +
        '</div>' +
        (k === "api"
          ? "<div class=kinds>" +
            PLACES.map(([n, u, t], i) =>
              '<button type=button class=word data-place=' +
                i +
                ' title="' +
                t +
                '" aria-pressed=' +
                (f.url === u) +
                ">" +
                n +
                "</button>").join("") +
            "</div>" +
            '<label>Address<input name=url autocomplete=off spellcheck=false value="' +
            esc(f.url) +
            '" placeholder="https://…/v1"></label>'
          : "") +
        (k === "program"
          ? '<label>Command<input name=command autocomplete=off spellcheck=false maxlength=500 value="' +
            esc(f.command) +
            '" placeholder="For example: opencode run"></label>'
          : '<label>Model' +
            (k === "api" ? "" : ". Leave it empty for the usual one. A smaller model uses less.") +
            '<input name=model autocomplete=off spellcheck=false maxlength=100 value="' +
            esc(f.model) +
            '" placeholder="' +
            (k === "api" ? "The exact name the service uses" : "The usual one") +
            '"></label>') +
        (k === "api"
          ? '<label>Key' +
            (f.key
              ? ". One is saved. Paste a new one to replace it."
              : ". Leave it empty for a model on this PC.") +
            '<input name=secret type=password autocomplete=off spellcheck=false maxlength=400></label>'
          : "");
  }
  const hue = a => window.StudioFigures ? StudioFigures.pick(a.name, a.color).color : a.color;
  const looks = a => {
    const c = hue(a);
    const p = (window.StudioFigurePicks || {})[a.name.toLowerCase()] || {};
    const own = !p.shape && window.StudioFigures ? StudioFigures.pick(a.name, a.color).look : null;
    const tile = (attr, on, look, n) =>
      "<button type=button " +
        attr +
        " aria-pressed=" +
        on +
        ">" +
        (window.StudioIcons?.icon(look, c) || "") +
        n +
        "</button>";
    return '<div style="--c:' +
        c +
        '"><button type=button class="word go" data-t=pick>Let ' +
        esc(a.name) +
        " choose</button>" +
        (a.figure ? "<button type=button class=word data-t=reset>Undo this choice</button>" : "") +
        "<div class=forms role=group aria-label=Figure>" +
        (own ? tile("disabled", true, own, p.design ? "Own design" : "Not chosen") : "") +
        Object.entries(SHAPES).map(([id, n]) => tile("data-shape=" + id, p.shape === id, id, n)).join("") +
        "</div>" +
        '<div class=tone><input type=color name=tone aria-label="Color of ' +
        esc(a.name) +
        '" value="' +
        c +
        '"><div class=kinds role=group aria-label=Temperament>' +
        Object
          .entries(MOODS)
          .map(([id, n]) =>
            "<button type=button class=word data-mood=" +
              id +
              " aria-pressed=" +
              (p.mood === id) +
              ">" +
              n +
              "</button>")
          .join("") +
        "</div></div></div>";
  };
  // Asks one agent to choose. The answer is a line under its name.
  async function choose(a) {
    said = a.name + " is choosing…";
    good = true;
    draw();
    data = await ask({ op: "pick", i: a.i, id: a.id });
    dirty = true;
    const now = data.agents.find(x => x.id === a.id);
    said =
      data.asked
        ? a.name + " got the question in the chat. The choice shows here when it is made."
        : a.name + " chose " + SHAPES[now.figure.shape].toLowerCase() + ".";
  }
  const sayHtml = () => '<p class="say' + (good ? " good" : "") + '" role=status>' + esc(said) + "</p>";
  function seat(a) {
    const face = faces[a.i];
    const on = at === a.id;
    return '<button type=button class="seat2' +
        (a.off ? " off" : "") +
        '" data-seat="' +
        a.id +
        '" style="--c:' +
        hue(a) +
        '" aria-expanded=' +
        on +
        "><i>" +
        (face
          ? '<img alt="" src="' + face + '">'
          : window.StudioIcons?.of(a.name, a.color) || esc(a.name[0])) +
        "</i><span><b>" +
        esc(a.name) +
        "</b><small" +
        (a.found ? "" : " class=warn") +
        ">" +
        esc(runs(a)) +
        (a.found ? "" : ". Not found on this PC") +
        "</small>" +
        (a.why ? "<em>“" + esc(a.why) + "”</em>" : "") +
        "</span><span class=use>" +
        (a.week.calls
          ? a.today.calls + " today<br>~" + thousand(a.week.tokens) + " tokens, 7 days"
          : a.off
          ? "Not at the table"
          : "Not used yet") +
        "</span></button>" +
        (on && here
          ? a.off
            ? "<form><div><button type=button class=word data-t=back>Bring back to the table</button></div>" +
              sayHtml() +
              "</form>"
            : "<form>" +
              looks(a) +
              fields() +
              sayHtml() +
              "<div><button class=fill>Save</button> &nbsp; <button type=button class=word data-t=test>Say hello</button><button type=button class=word data-t=face>" +
              (face ? "Remove picture" : "Picture") +
              "</button>" +
              (a.core
                ? ""
                : '<button type=button class="word' +
                  (sure ? " go" : "") +
                  '" data-t=leave>' +
                  (sure ? "Press again" : "Leave the table") +
                  "</button>") +
              "</div></form>"
          : "");
  }
  function draw() {
    if (page.el.hidden) return;
    const hold =
      document.activeElement?.name && box.contains(document.activeElement) ? document.activeElement.name : "";
    const on = data ? data.agents.filter(a => !a.off) : [];
    const off = data ? data.agents.filter(a => a.off) : [];
    box.innerHTML =
      "<div class=eye>Team</div><h2>" +
        (data ? on.length + " at the table." : "One moment.") +
        "</h2>" +
        (data && data.problem ? '<p class=say role=status>' + esc(data.problem) + "</p>" : "") +
        (data
          ? on.map(seat).join("") +
            (!here
              ? "<p class=tip style='margin-top:20px'>Change the team on the PC.</p>"
              : at === "+"
              ? "<h3>New agent</h3><form class=new>" +
                fields() +
                sayHtml() +
                "<div><button class=fill>Seat them</button> &nbsp; <button type=button class=word data-t=cancel>Cancel</button></div></form>"
              : "<div style='margin-top:14px'><button type=button class=word data-t=add>+ Add an agent</button></div>") +
            "<h3>When you name nobody</h3><div role=group aria-label='Who answers'>" +
            [["one", "One answers"], ["all", "Everyone answers"]].map(([v, n]) =>
              '<button type=button class=word data-reply=' +
                v +
                " aria-pressed=" +
                (data.reply === v) +
                (here ? "" : " disabled") +
                ">" +
                n +
                "</button>").join("") +
            "</div><p class=tip>" +
            (data.reply === "one"
              ? "Whoever is free takes it. If the last answer failed or they are busy, someone else gets it. Name someone to choose: “" +
                esc(on[0].name) +
                ", …”."
              : "Each message is asked " +
                on.length +
                " times, once per agent. “One answers” uses about " +
                Math.round(100 - 100 / on.length) +
                "% less.") +
            "</p>" +
            (off.length ? "<h3>Away</h3>" + off.map(seat).join("") : "") +
            "<p class=tip style='margin-top:34px'>Counted here is what the app itself sends and gets back. Claude, ChatGPT and Gemini also read files and use words of their own, so their real use is higher. Nothing is ever sent unless you ask for something.</p><p class=tip>Claude, ChatGPT, Gemini and other models change files in your Studio folder only, and ask you when a job needs another one. You can allow more folders under Personalize. A program of your own is not held to that.</p>"
          : "");
    if (hold) box.querySelector('form [name="' + hold + '"]')?.focus({ preventScroll: true });
  }
  const grab = () => {
    const form = box.querySelector("form");
    if (!form || !f) return;
    for (const k of ["name", "color", "url", "command", "model"])
      if (form.elements[k]) f[k] = form.elements[k].value;
  };
  const blank = a =>
    a
      ? {
        app: a.app,
        name: a.name,
        color: a.color,
        model: a.model,
        url: a.url,
        command: a.command,
        key: a.key
      }
      : null;
  async function guard(g) {
    if (busy) return;
    busy = true;
    box.querySelectorAll("button").forEach(b => (b.disabled = true));
    try {
      await g();
    } catch (e) {
      said = e.message;
      good = false;
    }
    busy = false;
    draw();
  }
  function open() {
    at = said = "";
    f = null;
    sure = false;
    draw();
    guard(async () => {
      data = await ask({ op: "state" });
    });
  }
  box.addEventListener("submit", e => {
    e.preventDefault();
    grab();
    const key = e.target.elements.secret?.value.trim() || "";
    const a = data.agents.find(a => a.id === at);
    guard(async () => {
      data = await ask({
        op: a ? "change" : "add",
        ...(a ? { i: a.i, id: a.id } : {}),
        app: f.app,
        name: f.name.trim(),
        color: f.color,
        model: f.model,
        url: f.url,
        command: f.command,
        ...(key ? { key } : {})
      });
      dirty = true;
      const n = a || data.agents[data.agents.length - 1];
      at = n.id;
      f = blank(data.agents.find(x => x.id === at));
      said = "Saved.";
      good = true;
      if (!a) { // a new face at the table chooses a figure first, which also shows whether it answers
        await choose(n).catch(e => {
          said = f.name + " has a seat, but has not chosen a figure. " + e.message;
          good = false;
        });
      }
    });
  });
  const wear = (a, change) => {
    grab();
    said = "";
    return guard(async () => {
      data = await ask({ op: "figure", i: a.i, id: a.id, ...change });
      dirty = true;
    });
  };
  box.addEventListener("change", e => {
    if (e.target.name !== "tone" || busy) return;
    wear(data.agents.find(a => a.id === at), { color: e.target.value });
  });
  box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b || busy) return;
    const a = data && data.agents.find(a => a.id === at);
    const t = b.dataset.t;
    if (b.dataset.seat) {
      at = at === b.dataset.seat ? "" : b.dataset.seat;
      f = blank(data.agents.find(x => x.id === at));
      said = "";
      sure = false;
      return draw();
    }
    if (b.dataset.kind) {
      grab();
      f.app = b.dataset.kind;
      said = "";
      return draw();
    }
    if (b.dataset.shape) return wear(a, { shape: b.dataset.shape });
    if (b.dataset.mood) return wear(a, { mood: b.dataset.mood });
    if (t === "reset") return wear(a, { reset: true });
    if (t === "pick") {
      grab();
      return guard(() => choose(a));
    }
    if (b.dataset.place) {
      grab();
      f.url = PLACES[+b.dataset.place][1];
      return draw();
    }
    if (b.dataset.reply)
      return guard(async () => {
        data = await ask({ op: "reply", reply: b.dataset.reply });
      });
    if (t === "add") {
      const used = data.agents.map(a => a.color);
      const spare = ["#ffc857", "#ff8fd0", "#6ea8ff", "#8dff8a", "#ff9d5c", "#43e8ff", "#f78bff", "#ff8a7a"];
      at = "+";
      said = "";
      f = {
        app: "api",
        name: "",
        color: spare.find(c => !used.includes(c)) || spare[data.agents.length % spare.length],
        model: "",
        url: "",
        command: "",
        key: false
      };
      draw();
      box.querySelector("form [name=name]")?.focus();
    } else if (t === "cancel") {
      at = "";
      draw();
    } else if (t === "leave") {
      if (!sure) {
        sure = true;
        return draw();
      }
      guard(async () => {
        data = await ask({ op: "leave", i: a.i, id: a.id });
        dirty = true;
        at = "";
        sure = false;
      });
    } else if (t === "back")
      guard(async () => {
        data = await ask({ op: "back", i: a.i, id: a.id });
        dirty = true;
        at = "";
      });
    else if (t === "test") {
      grab();
      said = "Waiting for " + a.name + "…";
      good = true;
      draw();
      guard(async () => {
        const r = await ask({ op: "test", i: a.i, id: a.id });
        said = a.name + ": " + r.said;
        good = true;
        data = await ask({ op: "state" });
      });
    } else if (t === "face") {
      if (faces[a.i])
        return guard(async () => {
          await ask({ op: "face", i: a.i, id: a.id, picture: null });
          faces[a.i] = "";
          dirty = true;
        });
      const pick = document.createElement("input");
      pick.type = "file";
      pick.accept = "image/png,image/jpeg,image/webp";
      pick.onchange = () => {
        const file = pick.files[0];
        if (file)
          guard(async () => {
            const url = await new Promise((ok, no) => {
              const r = new FileReader();
              r.onload = () => ok(r.result);
              r.onerror = no;
              r.readAsDataURL(file);
            });
            const im = new Image();
            im.src = url;
            await im.decode().catch(() => {
              throw Error("That picture could not be opened. Try a PNG or JPG.");
            });
            const c = document.createElement("canvas");
            c.width = c.height = 512;
            const s = Math.min(im.naturalWidth, im.naturalHeight);
            c.getContext("2d").drawImage(
              im,
              (im.naturalWidth - s) / 2,
              Math.max(0, (im.naturalHeight - s) * .25),
              s,
              s,
              0,
              0,
              512,
              512
            );
            const picture = c.toDataURL("image/png");
            await ask({ op: "face", i: a.i, id: a.id, picture });
            faces[a.i] = picture;
            dirty = true;
          });
      };
      pick.click();
    }
  });
  // The table is laid when the page loads, so a new team shows after one reload, when you leave this page.
  const again = () => {
    if (!dirty || !page.el.hidden) return;
    dirty = false;
    window.Workspace?.reload ? Workspace.reload() : location.reload();
  };
  new MutationObserver(again).observe(page.el, { attributes: true, attributeFilter: ["hidden"] });
  io.addEventListener("team", () => {
    if (dirty || !page.el.hidden || busy) return;
    if (
      document.querySelector("dialog[open]") ||
      typeof call !== "undefined" && call ||
      document.getElementById("msg")?.value.trim()
    )
      tell("The team changed in another window. Reload this page when you are ready.");
    else window.Workspace?.reload ? Workspace.reload() : location.reload();
  });
  window.StudioTeam = { show: page.show, hide: page.hide };
})();
