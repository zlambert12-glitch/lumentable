// The setup steps and the Personalize page: names, look, AI accounts and assistants.
// The first-run setup in three short steps, and the same fields on one page as "Personalize" later on.
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const meta = n => $("meta[name=" + n + "]").content;
  const was = JSON.parse(meta("setup-profile"));
  const say = $("#say");
  const go = $(".go");
  const send = async d => {
    const r = await fetch("/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-studio": meta("studio-session") },
      body: JSON.stringify(d)
    });
    const x = await r.json().catch(() => ({ error: "The Studio did not answer." }));
    if (!r.ok) throw Error(x.error);
    return x.result;
  };
  const tell = (t, good) => {
    say.textContent = t;
    say.classList.toggle("good", ! !good);
  };
  const make = (tag, set, ...kids) => {
    const e = Object.assign(document.createElement(tag), set);
    e.append(...kids);
    return e;
  };
  {
    const f = new FontFace("Sora", "url(/sora.woff2)", { weight: "100 800" });
    document.fonts.add(f);
    f.load().catch(() => {});
  }

  const COLORS = [
    ["#43e8ff", "Ice blue"],
    ["#6ea8ff", "Blue"],
    ["#c194ff", "Violet"],
    ["#ff8fd0", "Pink"],
    ["#ff8a7a", "Coral"],
    ["#ffc857", "Gold"],
    ["#8dff8a", "Green"],
    ["#5affee", "Mint"]
  ];
  const mates =
    was
      ? was.assistants.slice(0, 2).map(a => ({ ...a }))
      : [
        { name: "Nova", app: "claude", color: "#c194ff" },
        { name: "Atlas", app: "claude", color: "#5affee" }
      ];
  const KEYS = ["one", "two"];
  const it = { accent: was ? was.accent : "#43e8ff" };
  const pics = {};
  const changed = {};
  let step = 0;
  let named = ! !was;
  let picked = ! !was;
  if (was)
    for (const [k, url] of [
      ["logo", was.has.logo && "/logo.png"],
      ["one", was.faces[0]],
      ["two", was.faces[1]]
    ])
      if (url) pics[k] = url;

  // Same rule as profile.cjs: a color too dark for these screens is lifted.
  function lift(c) {
    const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
    const l = (Math.max(...v) + Math.min(...v)) / 2;
    if (l >= .6) return c;
    const d = Math.max(...v) - Math.min(...v);
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const k = d ? s * .8 / d : 0;
    return "#" +
        v.map(x => Math
          .round(255 * Math.min(1, Math.max(0, .6 + (x - l) * k)))
          .toString(16)
          .padStart(2, "0")).join("");
  }
  function colors(box, name, get, set) {
    const mark = () => {
      const c = get();
      box.querySelectorAll("input[type=radio]").forEach(r => {
        r.checked = r.value === c;
      });
      const own = box.querySelector(".own");
      const mine = !COLORS.some(x => x[0] === c);
      own.classList.toggle("picked", mine);
      own.style.setProperty("--c", c);
      own.firstChild.value = c;
    };
    for (const [c, word] of COLORS) {
      const r = make("input", { type: "radio", name, value: c, ariaLabel: word, title: word });
      r.onchange = () => {
        set(c);
        mark();
        draw();
      };
      const l = make("label", {}, r, make("span"));
      l.style.setProperty("--c", c);
      box.append(l);
    }
    const own = make("input", { type: "color", ariaLabel: "Your own color", title: "Your own color" });
    own.oninput = () => {
      set(lift(own.value));
      draw();
    };
    own.onchange = mark;
    box.append(make("label", { className: "own" }, own, make("span")));
    mark();
  }

  // ---- Pictures: made small right here, so only a plain PNG ever reaches the Studio ----
  let forKey = "";
  const file = $("#file");
  const choose = k => {
    forKey = k;
    file.value = "";
    file.click();
  };
  file.onchange = () => {
    if (file.files[0]) take(forKey, file.files[0]);
  };
  async function take(k, f) {
    tell("");
    const url = URL.createObjectURL(f);
    try {
      if (f.size > 30e6) throw 0;
      const im = new Image();
      im.src = url;
      await im.decode();
      let w = im.naturalWidth || 512;
      let h = im.naturalHeight || 512;
      let x = 0;
      let y = 0;
      if (/svg/.test(f.type)) {
        const m = 512 / Math.max(w, h);
        w *= m;
        h *= m;
      }
      const c = document.createElement("canvas");
      const g = c.getContext("2d", { willReadFrequently: true });
      if (k === "logo") {
        // Empty edges are cut off, so the logo fills its place.
        const m = Math.min(1, 1024 / Math.max(w, h));
        c.width = Math.max(1, Math.round(w * m));
        c.height = Math.max(1, Math.round(h * m));
        g.drawImage(im, 0, 0, c.width, c.height);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let l = c.width;
        let t = c.height;
        let r = -1;
        let b = -1;
        for (let j = 0; j < c.height; j++)
          for (let i = 0; i < c.width; i++)
            if (d[(j * c.width + i) * 4 + 3] > 8) {
              l = Math.min(l, i);
              r = Math.max(r, i);
              t = Math.min(t, j);
              b = Math.max(b, j);
            }
        if (r < 0) throw 0;
        const cw = r - l + 1;
        const ch = b - t + 1;
        const z = Math.min(1, 512 / Math.max(cw, ch));
        const o = document.createElement("canvas");
        o.width = Math.max(1, Math.round(cw * z));
        o.height = Math.max(1, Math.round(ch * z));
        const q = o.getContext("2d");
        q.imageSmoothingQuality = "high";
        q.drawImage(c, l, t, cw, ch, 0, 0, o.width, o.height);
        pics[k] = changed[k] = o.toDataURL("image/png");
      } else {
        const s = Math.min(w, h);
        const k2 = im.naturalWidth ? im.naturalWidth / w : 1;
        x = (w - s) / 2;
        y = Math.max(0, (h - s) * .25);
        c.width = c.height = 512;
        g.imageSmoothingQuality = "high";
        g.drawImage(im, x * k2, y * k2, s * k2, s * k2, 0, 0, 512, 512);
        pics[k] = changed[k] = c.toDataURL("image/png");
      }
      draw();
    } catch {
      tell("That picture could not be opened. Try a PNG or JPG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const drop = k => {
    delete pics[k];
    changed[k] = null;
    draw();
  };
  function landing(el, k) {
    el.addEventListener("dragover", e => {
      e.preventDefault();
      el.classList.add("over");
    });
    el.addEventListener("dragleave", () => el.classList.remove("over"));
    el.addEventListener("drop", e => {
      e.preventDefault();
      el.classList.remove("over");
      const f = e.dataTransfer.files[0];
      if (f) take(k, f);
    });
  }
  for (const t of ["dragover", "drop"])
    addEventListener(t, e => e.preventDefault()); // a picture dropped beside its place must not replace the page
  $("#logoPick").onclick = () => choose("logo");
  $("#logoOff").onclick = () => drop("logo");
  landing($("#logoDrop"), "logo");

  // ---- The two assistants ----
  mates.forEach((a, i) => {
    const k = KEYS[i];
    const face = make("button", {
      type: "button",
      className: "face",
      ariaLabel: "Picture for assistant " + (i + 1)
    });
    const off = make("button", { type: "button", className: "small" });
    const name = make("input", { id: "n" + i, maxLength: 14, value: a.name });
    const seg = make("div", { className: "seg", role: "radiogroup", ariaLabel: "Runs on" });
    const box = make("div", { className: "colors", role: "radiogroup", ariaLabel: "Color" });
    for (const [app, word] of [["claude", "Claude"], ["codex", "Codex"]]) {
      const r = make("input", { type: "radio", name: "app" + i, value: app, checked: a.app === app });
      r.onchange = () => {
        a.app = app;
        picked = true;
      };
      seg.append(make("label", {}, r, make("span", { textContent: word })));
    }
    face.onclick = () => choose(k);
    off.onclick = () => pics[k] ? drop(k) : choose(k);
    name.oninput = () => {
      a.name = name.value.trim();
      draw();
    };
    const right = make(
      "div",
      {},
      make(
        "div",
        { className: "two" },
        make(
          "div",
          {},
          make("label", { htmlFor: "n" + i, textContent: i ? "Second assistant" : "First assistant" }),
          name
        ),
        make("div", {}, make("div", { className: "lab", textContent: "Runs on" }), seg)
      ),
      box
    );
    const row = make("div", { className: "mate" }, make("div", {}, face, off), right);
    landing(row, k);
    $("#mates").append(row);
    colors(
      box,
      "color" + i,
      () => a.color,
      c => {
        a.color = c;
      }
    );
  });
  colors(
    $("#accent"),
    "accent",
    () => it.accent,
    c => {
      it.accent = c;
    }
  );

  // ---- The preview, and everything that follows from the fields ----
  const ring = '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor"><circle cx="20" cy="20" r="13" stroke-width="2.4"/><circle cx="20" cy="20" r="4.500" fill="currentColor" stroke="none"/></svg>';
  function fillFace(el, i) {
    el.style.setProperty("--c", mates[i].color);
    const src = pics[KEYS[i]];
    el.replaceChildren(src ? make("img", { src, alt: "" }) : (mates[i].name[0] || "?").toUpperCase());
  }
  const studioName = () => $("#studio").value.trim() || "My Studio";
  function draw() {
    document.body.style.setProperty("--a", it.accent);
    const logo = pics.logo;
    const show = !logo || $("#named").checked;
    const b = $(".brand");
    b.innerHTML = logo ? "" : ring;
    if (logo) b.append(make("img", { src: logo, alt: "" }));
    if (show) b.append(make("span", { className: "brandName", textContent: studioName() }));
    $("#logoPic").innerHTML = logo ? "" : ring;
    $("#logoPic").style.color = "#5d7894";
    if (logo) $("#logoPic").append(make("img", { src: logo, alt: "Your logo" }));
    $("#logoOff").hidden = $("#namedRow").hidden = !logo;
    $("#logoPick").textContent = logo ? "Change picture" : "Choose a picture";
    const h = new Date().getHours();
    const who = $("#owner").value.trim();
    $(".hello").textContent =
      "Good " + (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening") + (who ? ", " + who : "") + ".";
    $(".people").replaceChildren(
      ...mates.map((a, i) => {
        const f = make("div", { className: "face" });
        fillFace(f, i);
        return make(
          "div",
          { className: "person" },
          f,
          make(
            "div",
            { style: "min-width:0" },
            make("b", { textContent: a.name || "…" }),
            make("small", { textContent: "Standing by" })
          )
        );
      })
    );
    all(".mate").forEach((m, i) => {
      fillFace(m.querySelector(".face"), i);
      m.querySelector(".small").textContent = pics[KEYS[i]] ? "Remove" : "Add picture";
    });
  }
  $("#owner").oninput = () => {
    if (!named)
      $("#studio").value =
        $("#owner").value.trim() ? ($("#owner").value.trim().slice(0, 17) + " Studio") : "";
    draw();
  };
  $("#studio").oninput = () => {
    named = true;
    draw();
  };
  $("#named").onchange = draw;

  // ---- AI accounts: checked again by themselves while a sign-in is open ----
  let watch = 0;
  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    try {
      const got = await send({ op: "check" });
      for (const el of all(".app")) {
        const s = got[el.dataset.app];
        const t = el.querySelector("span");
        const word =
          s.signedIn
            ? "Ready"
            : el.dataset.busy
            ? "Finish in the window that opened. This updates by itself."
            : s.found
            ? "Installed. Sign in to use it."
            : "Not on this PC yet";
        if (t.textContent !== word) t.textContent = word;
        t.classList.toggle("ok", s.signedIn);
        el.querySelector(".do").hidden = s.signedIn;
        el.querySelector("button").textContent = s.found ? "Sign in" : "Install";
        el.querySelector("button").dataset.op = s.found ? "signin" : "install";
        el.querySelector("a").hidden = s.found;
        if (s.signedIn) delete el.dataset.busy;
      }
      if (!picked) {
        const c = got.claude.signedIn || !got.codex.signedIn && (got.claude.found || !got.codex.found);
        const x = got.codex.signedIn || !c;
        mates[0].app = c ? "claude" : "codex";
        mates[1].app = x ? "codex" : "claude";
        mates.forEach((a, i) => all("[name=app" + i + "]").forEach(r => {
          r.checked = r.value === a.app;
        }));
      }
      it.ready = got.claude.signedIn || got.codex.signedIn;
    } catch (e) {
      if (step === 1) tell(e.message);
    }
    checking = false;
    clearTimeout(watch);
    if (all(".app").some(e => e.dataset.busy)) watch = setTimeout(check, 4000);
  }
  for (const el of all(".app"))
    el.querySelector("button").onclick = async e => {
      tell("");
      try {
        const ok = await send({ op: e.target.dataset.op, app: el.dataset.app });
        if (!ok) throw Error("That window could not be opened. Use How to install instead.");
        el.dataset.busy = 1;
        el.querySelector("span").textContent = "Finish in the window that opened. This updates by itself.";
        clearTimeout(watch);
        watch = setTimeout(check, 4000);
      } catch (x) {
        tell(x.message);
      }
    };
  addEventListener("focus", check);
  check();

  // ---- Steps ----
  const parts = all(".step");
  const marks = all(".steps li");
  function to(n) {
    step = n;
    tell("");
    parts.forEach((p, i) => {
      p.hidden = i !== n;
    });
    marks.forEach((m, i) => {
      m.className = i < n ? "done" : i === n ? "now" : "";
      if (i === n) m.setAttribute("aria-current", "step");
      else m.removeAttribute("aria-current");
    });
    $("#prev").hidden = !n;
    go.textContent = n === 2 ? "Open my Studio" : "Continue";
    scrollTo(0, 0);
    if (!n) $("#owner").focus();
    else {
      const h = parts[n].querySelector("h1");
      h.tabIndex = -1;
      h.style.outline = "0";
      h.focus();
    }
  }
  $("#prev").onclick = () => to(step - 1);
  if (was) {
    document.title = "Personalize";
    document.body.classList.add("edit");
    $(".steps").hidden = $("#projectPart").hidden = $("#passPart").hidden = $("#mates").hidden = $(
      "#more summary"
    ).hidden = true;
    $("#folderPart").hidden = false;
    $("#more").open = true;
    $("#back").hidden = false;
    $("#back").onclick = () => location.href = "/";
    go.textContent = "Save";
    all(".step h1").forEach((h, i) => {
      h.textContent = ["Your Studio", "Your AI", "What your assistants may do"][i];
    });
    $("#owner").value = was.owner;
    $("#studio").value = was.studio;
    $("#named").checked = was.named;
    $("#commands").checked = was.commands;
    $("#folders").value = was.folders.join("\n");
    $("#mateNote").textContent = "Who is on the team, their names, colors and figures are on the Team page.";
  } else to(0);
  draw();
  $("form").onsubmit = async e => {
    e.preventDefault();
    tell("");
    if (go.disabled) return;
    if (!$("#owner").value.trim()) {
      if (!was) to(0);
      tell("Type your name first.");
      return $("#owner").focus();
    }
    if (!was && step < 2) {
      if (step === 1 && !it.ready && !it.warned) {
        it.warned = true;
        go.textContent = "Continue without it";
        return tell(
          "No AI account is ready yet. Your assistants cannot answer until one is. You can also connect it later under Personalize."
        );
      }
      return to(step + 1);
    }
    if (!was && $("#p0").value !== $("#p1").value) {
      $("#more").open = true;
      return tell("The two passcodes are not the same.");
    }
    go.disabled = true;
    try {
      await send({
        op: "save",
        owner: $("#owner").value,
        studio: studioName(),
        accent: it.accent,
        named: $("#named").checked,
        projects: $("#projects").value.split("\n"),
        assistants: mates.map(a => ({ name: a.name, app: a.app, color: a.color })),
        pictures: changed,
        commands: $("#commands").checked,
        folders: $("#folders").value.split("\n"),
        passcode: was ? "" : $("#p0").value
      });
      if (was) {
        location.href = "/";
        return;
      }
      tell("Opening your Studio…", true);
      for (let i = 0; i < 60; i++) {
        await new Promise(r => setTimeout(r, 500));
        try {
          const r = await fetch("/");
          if (r.ok && (await r.text()).includes("studio-projects")) return location.replace("/");
        } catch {}
      }
      tell("Your setup is saved. Close this window and open the Studio again.", true);
    } catch (x) {
      tell(x.message);
      go.disabled = false;
    }
  };
})();
