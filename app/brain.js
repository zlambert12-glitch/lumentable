// The brain view, drawn with three.js. Each project owns a region of the brain. Click a region and it opens into its notes
// and the links between them; "Whole brain" goes back. Nothing runs while the view is closed.
(function () {
  "use strict";
  if (typeof THREE === "undefined" || typeof paint !== "function" || !document.getElementById("stage"))
    return;
  const T = THREE;
  const stageEl = document.getElementById("stage");
  const panel = stageEl.parentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const css = document.createElement("style");
  css.textContent = `
#brain {
  position:absolute;
  inset:0;
  z-index:4;
  border-radius:inherit;
  overflow:hidden;
  background:#070c1c;
  opacity:0;
  transition:opacity .45s ease
}
#brain.in { opacity:1 }
#brain::after {
  content:"";
  position:absolute;
  inset:0;
  pointer-events:none;
  background:radial-gradient(ellipse at 50% 46%,transparent 35%,#04070fcc 100%)
}
#brain[hidden] { display:none }
#brain canvas { width:100%; height:100%; display:block; cursor:grab }
#brain canvas:active { cursor:grabbing }
#brain .bar {
  z-index:2;
  position:absolute;
  left:16px;
  top:14px;
  right:16px;
  display:flex;
  gap:10px;
  align-items:center;
  pointer-events:none
}
#brain .bar>* { pointer-events:auto }
#brain .crumb {
  font:500 22px/1.2 Bahnschrift,'Segoe UI Variable','Segoe UI',sans-serif;
  letter-spacing:.3px;
  color:#e6fbff;
  text-shadow:0 0 18px #43e8ff66
}
#brain .crumb b { font-weight:500 }
#brain .bar button {
  background:#101929ec;
  border:1px solid #43597a;
  color:#eaf6ff;
  border-radius:9px;
  padding:6px 12px;
  font:600 13px 'Segoe UI',sans-serif;
  cursor:pointer;
  transition:border-color .2s,color .2s,opacity .3s
}
#brain .bar button:hover { border-color:#60eaff; color:#86ecff }
#brain .bar .sp { flex:1 }
#brain .flip {
  display:flex;
  border:1px solid #2a4664;
  border-radius:20px;
  padding:3px;
  background:#0a1424cc;
  margin-left:10px
}
#brain .flip button { border:0; background:none; border-radius:16px; padding:5px 16px; color:#8fb0cf }
#brain .flip button.on {
  background:#43e8ff22;
  color:#d8fbff;
  box-shadow:inset 0 0 0 1px #43e8ff88,0 0 14px #43e8ff44
}
#brain .bt {
  z-index:1;
  position:absolute;
  left:0;
  top:0;
  pointer-events:none;
  white-space:nowrap;
  padding:10px;
  font:600 12px 'Segoe UI',sans-serif;
  color:#eaf6ff;
  text-shadow:0 1px 5px #000,0 0 12px #000;
  will-change:transform,opacity
}
#brain .bt.big { font-size:14px; letter-spacing:.3px }
#brain .bt.big i {
  display:inline-block;
  width:8px;
  height:8px;
  border-radius:50%;
  margin-right:7px;
  background:var(--c);
  box-shadow:0 0 9px var(--c)
}
#brain .bt.core { font:600 11px Consolas,monospace; letter-spacing:3px; color:#bff6ff }
#brain .bt small { display:block; font-weight:400; font-size:11px; color:#9fb6d4 }
#brain .card {
  z-index:2;
  position:absolute;
  right:16px;
  bottom:16px;
  width:min(340px,42%);
  background:#0b1626ee;
  border:1px solid #2c4a66;
  border-radius:12px;
  padding:13px 15px;
  color:#dcebfa;
  font:13px/1.5 'Segoe UI',sans-serif;
  box-shadow:0 8px 30px #000a
}
#brain .card[hidden] { display:none }
#brain .card h4 { margin:0 0 2px; font-size:15px }
#brain .card p { margin:6px 0 10px; color:#b4c6de; max-height:96px; overflow:hidden; white-space:pre-wrap }
#brain .card small { color:#8fa6c4 }
#brain .card button {
  background:linear-gradient(115deg,#85f4e4,#57cdff);
  color:#061324;
  font-weight:650;
  border:0;
  border-radius:8px;
  padding:7px 12px;
  cursor:pointer;
  margin-right:6px
}
#brain .card button.ghost { background:none; border:1px solid #43597a; color:#d5e6f8 }
#brain .legend {
  z-index:2;
  position:absolute;
  left:16px;
  bottom:14px;
  font:12px 'Segoe UI',sans-serif;
  color:#8fa6c4
}
/* Outside the home screen the brain fills the window. Tasks and messages wait behind the edge handle. */
body.brain-full { overflow:hidden }
body.brain-full>#brain { position:fixed; inset:0; z-index:45; border-radius:0 }
#brain .edge { display:none }
body.brain-full>#brain .edge {
  display:grid;
  place-items:center;
  z-index:3;
  position:absolute;
  right:0;
  top:50%;
  transform:translateY(-50%);
  width:20px;
  height:96px;
  border:1px solid #43e8ff77;
  border-right:0;
  border-radius:12px 0 0 12px;
  background:#0a1526e6;
  color:#9ff1ff;
  font:18px/1 'Segoe UI',sans-serif;
  cursor:pointer;
  box-shadow:0 0 18px #43e8ff44;
  transition:right .45s cubic-bezier(.2,.8,.2,1),width .2s
}
#brain .edge:hover { width:28px }
body.brain-full #dock {
  position:fixed!important;
  right:0;
  top:0;
  bottom:0;
  width:min(410px,92vw);
  height:auto!important;
  max-height:none!important;
  z-index:46;
  border-radius:16px 0 0 16px;
  transform:translateX(105%);
  visibility:hidden;
  transition:transform .45s cubic-bezier(.2,.8,.2,1),visibility .45s
}
body.brain-full.brain-dock #dock { transform:none; visibility:visible }
body.brain-dock.brain-full>#brain .edge,
body.brain-dock.brain-full>#brain .bar,
body.brain-dock.brain-full>#brain .card {
  right:min(410px,92vw)
}
body.brain-dock.brain-full>#brain .card { margin-right:16px }
@media(prefers-reduced-motion:reduce) {
  #brain,body.brain-full #dock { transition:none }
}
`;
  document.head.append(css);
  if (getComputedStyle(panel).position === "static") panel.style.position = "relative";

  const el = document.createElement("section");
  el.id = "brain";
  el.hidden = true;
  el.innerHTML =
    '<canvas aria-label="Shared brain. A 3D map of projects, notes and links."></canvas><div class=bts></div>' +
      '<div class=bar><span class=crumb></span><span class=flip role=group aria-label="View"><button data-b=brain>Brain</button><button data-b=map>Map</button></span><span class=sp></span><button data-b=all>Whole brain</button><button data-b=close>Back to floor</button></div><button class=edge data-b=dock aria-label="Show tasks and messages" aria-expanded=false>‹</button>' +
      '<div class=card hidden></div><div class=legend></div>';
  panel.append(el);
  const q = s => el.querySelector(s);
  const canvas = q("canvas");
  const tags = q(".bts");
  const card = q(".card");

  let renderer;
  let scene;
  let cam;
  let glowTex;
  let stars;
  let cloud;
  let mesh;
  let lines;
  let sparks;
  let group = [];
  let folds = [];
  let nodes = [];
  let edges = [];
  let regions = [];
  let tall = false;
  let grown = 1; // the brain's size: it follows how much the notes hold, and has no upper end
  let region = {};
  let fill = [];
  let sparkAt = [];
  let focus = -1;
  let picked = null;
  let open = false;
  let sig = "";
  let clock = 0;
  let lastT = 0;
  let spin = true;
  let drag = null;
  const view = { yaw: .55, tilt: .2, dist: 60, tx: 0, ty: 0, tz: 0 };
  const want = { yaw: .55, tilt: .2, dist: 25, tx: 0, ty: 0, tz: 0 };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  // A point on the brain's surface for a direction, lobe -1 (left) or 1 (right). Two lobes with a
  // gap between them, a flatter underside and shallow folds.
  function surface(dx, dy, dz, lobe, depth) {
    const fold =
      1 + .05 * Math.sin(dx * 9 + dz * 5) * Math.sin(dz * 8 - dy * 6) + .03 * Math.sin(dy * 13 + dx * 4);
    const r = fold * (depth == null ? 1 : depth);
    return new T.Vector3(
      lobe * (.55 + Math.abs(dx) * 5.6 * r) * grown,
      ((dy < 0 ? dy * 4.1 : dy * 5.6) * r + .6) * grown,
      dz * 8.2 * r * (1 - .12 * Math.max(0, dy)) * grown
    );
  }
  // It visibly takes up more room first. Once it fills the view, the camera steps back as it goes on growing.
  const stand = () => Math.max(1, grown / 1.3);
  function glow() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, "rgba(255,255,255,1)");
    f.addColorStop(.16, "rgba(255,255,255,.9)");
    f.addColorStop(.38, "rgba(255,255,255,.2)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  function setup() {
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setClearColor(0x070c1c, 1);
    const pocket = matchMedia("(max-width:760px),(max-height:520px) and (pointer:coarse)").matches; // a phone saves battery
    renderer.setPixelRatio(Math.min(pocket ? 1.75 : 2.5, Math.max(1.5, devicePixelRatio || 1)));
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(42, 1, .1, 500);
    glowTex = glow();
    const n = 600;
    const p = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const r = 70 + rnd() * 110;
      const a = rnd() * 6.283;
      const b = Math.acos(2 * rnd() - 1);
      p[i * 3] = r * Math.sin(b) * Math.cos(a);
      p[i * 3 + 1] = r * Math.cos(b);
      p[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
    }
    const sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.BufferAttribute(p, 3));
    stars = new T.Points(
      sg,
      new T.PointsMaterial({ color: 0x7fa8e8, size: .45, transparent: true, opacity: .5, depthWrite: false })
    );
    scene.add(stars);
    new ResizeObserver(size).observe(el);
    canvas.onpointerdown = e => {
      drag = [e.clientX, e.clientY, want.yaw, want.tilt, false];
      canvas.setPointerCapture(e.pointerId);
      spin = false;
    };
    canvas.onpointermove = e => {
      if (!drag) {
        if (map) {
          const o = under(e);
          hover = o ? o.group : -1;
          canvas.style.cursor = o ? "pointer" : "";
        }
        return;
      }
      if (Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 4) drag[4] = true;
      if (map) {
        const s = view.dist * .768 / el.clientHeight;
        want.tx -= (e.clientX - (drag[5] ?? drag[0])) * s;
        want.ty += (e.clientY - (drag[6] ?? drag[1])) * s;
        drag[5] = e.clientX;
        drag[6] = e.clientY;
        return;
      }
      want.yaw = drag[2] - (e.clientX - drag[0]) * .006;
      want.tilt = Math.max(-1.2, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * .005));
    };
    canvas.onpointerup = e => {
      const moved = drag && drag[4];
      drag = null;
      if (!moved) click(e);
    };
    canvas.onpointercancel = () => drag = null;
    canvas.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        want.dist = Math.max(8, Math.min(80, want.dist * (e.deltaY > 0 ? 1.12 : .89)));
      },
      { passive: false }
    );
  }
  function size() {
    if (!renderer || el.hidden || !el.clientWidth) return;
    renderer.setSize(el.clientWidth, el.clientHeight, false);
    cam.aspect = el.clientWidth / el.clientHeight;
    cam.updateProjectionMatrix();
    if (regions.length && tall !== el.clientWidth < el.clientHeight * .8) { // the phone was turned
      const f = focus;
      build();
      laid = -1;
      go(region[f] ? f : -1);
    }
  }
  function clear() {
    for (const o of group) {
      scene.remove(o);
      if (o.geometry) o.geometry.dispose();
    }
    group = [];
    tags.innerHTML = "";
  }
  const put = o => {
    scene.add(o);
    group.push(o);
    return o;
  };

  function build() {
    clear();
    nodes = [];
    edges = [];
    regions = [];
    region = {};
    fill = [];
    let seed = 11;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    tall = el.clientWidth < el.clientHeight * .8;
    // One region per project, spread over the two lobes front to back.
    const live =
      typeof roomGroups === "function"
        ? roomGroups().flatMap(([, l]) => l) // rooms of one group lie next to each other
        : rooms.map((_, r) => r).filter(r => visibleRoom(r));
    const n = live.length;
    const wide = Math.ceil(Math.sqrt(n * 2.2));
    const kept = notes.filter(m => visibleRoom(m.r));
    const known =
      kept.reduce((s, m) => s + 1 + Math.min(3, m.text.length / 2500), 0) +
        tickets.filter(t => t.s === "Done").length / 2;
    grown = 1 + .15 * Math.log2(1 + known / 24);
    live.forEach((r, slot) => {
      const name = rooms[r];
      const lobe = slot % 2 ? 1 : -1;
      const row = Math.floor(slot / 2);
      const rows = Math.ceil(n / 2);
      const z = rows > 1 ? .72 - 1.44 * row / (rows - 1) : 0;
      const y = .42 + .25 * Math.cos(row * 2.1);
      const side = (row * .618034 + .31) % 1 * 2 - 1; // with many rooms they spread over the whole surface
      const up = .93 - 1.25 * (row + .5) / rows;
      const flat2 = Math.sqrt(1 - up * up);
      const d =
        n > 14
          ? new T.Vector3(Math.cos(side * 1.45) * flat2, up, Math.sin(side * 1.45) * flat2)
          : new T.Vector3(.62, y, z).normalize();
      const at = surface(d.x, d.y, d.z, lobe);
      regions.push(
        region[r] = {
          r,
          name,
          color: new T.Color(colors[r]),
          at,
          out: at.clone().multiplyScalar(2.15).add(new T.Vector3(0, 1.5, 0)),
          k: 0,
          want: 0,
          m:
            tall // two staggered columns, so names have room on a narrow screen
              ? new T.Vector3(
                n > 1 ? lobe * 5.6 : 0,
                (rows / 2 - row - .5) * 8.8 + (lobe < 0 ? 1.6 : -1.6),
                0
              )
              : n > 14
              ? new T.Vector3(
                (slot % wide - (Math.min(wide, n) - 1) / 2) * 8.4,
                (Math.ceil(n / wide) / 2 - Math.floor(slot / wide) - .5) * 8.6,
                0
              )
              : new T.Vector3(
                Math.sin(slot / n * 6.2832) * (n > 1 ? 22 : 0),
                Math.cos(slot / n * 6.2832) * (n > 1 ? 12.4 : 0),
                0
              ),
          mr:
            (tall ? 1.35 : 2.05) +
              Math.min(
                1.25,
                .13 *
                  (notes.filter(m => m.r === r).length +
                    tickets.filter(t => t.r === r && t.s !== "Done").length)
              )
        }
      );
    });
    const nearest = p => {
      let b = regions[0].r;
      let bd = 1e9;
      for (const g of regions) {
        const d = g.at.distanceToSquared(p);
        if (d < bd) {
          bd = d;
          b = g.r;
        }
      }
      return b;
    };

    // The brain itself: fine points on both lobes, each coloured by the region it belongs to.
    const count = Math.round(Math.min(el.clientWidth < 760 ? 4600 : 7600, 3400 + known * 18)); // denser as it grows
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const base = new T.Color(0x6f9fd8);
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * 6.283;
      const s = Math.sqrt(1 - u * u);
      const d = new T.Vector3(Math.abs(s * Math.cos(a)), u, s * Math.sin(a));
      const p =
        i < count - 260
          ? surface(d.x, d.y, d.z, i % 2 ? 1 : -1, .96 + rnd() * .06)
          : new T.Vector3(
            (rnd() - .5) * 5.4 * s,
            -3.6 + u * 1.5,
            -6.2 + s * Math.sin(a) * 1.7
          ).multiplyScalar(grown); // the small lobe at the back
      const r = nearest(p);
      const g = region[r];
      const near = Math.max(0, 1 - g.at.distanceTo(p) / (7.5 * grown));
      const c = base.clone().lerp(g.color, .35 + .65 * near);
      p.toArray(pos, i * 3);
      c.toArray(col, i * 3);
      fill.push({
        p,
        r,
        c,
        q: g.out.clone().add(p.clone().sub(g.at).normalize().multiplyScalar(6.4 + rnd() * 1.6)),
        wait: Math.min(1, g.at.distanceTo(p) / 9),
        m: new T.Vector3(Math.cos(i * 2.39996), Math.sin(i * 2.39996), 0).multiplyScalar(
          g.mr + (i % 8 ? 0 : .5 * rnd())
        ).add(g.m)
      });
    }
    const cg = new T.BufferGeometry();
    cg.setAttribute("position", new T.BufferAttribute(pos, 3));
    cg.setAttribute("color", new T.BufferAttribute(col, 3));
    cloud = put(
      new T.Points(
        cg,
        new T.PointsMaterial({
          map: glowTex,
          size: .34,
          vertexColors: true,
          transparent: true,
          opacity: .95,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    );
    // The folds: long smooth curves that run front to back over each lobe.
    const lp = [];
    const lc = [];
    folds = [];
    const bands = 15 + Math.min(15, Math.floor(known / 30));
    for (const lobe of [-1, 1])
      for (let k = 0; k < bands; k++) {
        const lat0 = -.95 + k * 2.55 / bands;
        const p1 = rnd() * 6.28;
        const p2 = rnd() * 6.28;
        let prev = null;
        for (let i = 0; i <= 110; i++) {
          const a = .04 + (Math.PI - .08) * i / 110;
          const lat = lat0 + .075 * Math.sin(a * 7 + p1) + .04 * Math.sin(a * 15 + p2);
          const p = surface(
            Math.sin(a) * Math.cos(lat),
            Math.sin(lat),
            Math.cos(a) * Math.cos(lat),
            lobe,
            1.01
          );
          const r = nearest(p);
          if (prev) {
            const g = region[r];
            const near = Math.max(0, 1 - g.at.distanceTo(p) / (7.5 * grown));
            lp.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
            lc.push(0, 0, 0, 0, 0, 0);
            folds.push({ r, c: base.clone().lerp(g.color, .35 + .65 * near) });
          }
          prev = p;
        }
      }
    // Every note grows a shoot of its own out of its region, longer the more it says. New ones are still bright.
    for (const m of kept.slice(-900)) {
      const g = region[m.r];
      const dir = g.at.clone().normalize();
      const p = g.at.clone().add(
        new T.Vector3((rnd() - .5) * 4.6, (rnd() - .5) * 2.6, (rnd() - .5) * 4.6).multiplyScalar(grown * .8)
      );
      const age = (Date.now() - Date.parse(m.time)) / 864e5;
      const c = g.color.clone().lerp(new T.Color("#ffffff"), age < 7 ? .55 : .1);
      const long = .07 + Math.min(.2, m.text.length / 16000);
      const bend = new T.Vector3((rnd() - .5) * .5, (rnd() - .2) * .5, (rnd() - .5) * .5);
      for (let i = 0; i < 12; i++) {
        const a = p.clone();
        p.add(dir.clone().addScaledVector(bend, i / 5).normalize().multiplyScalar(long * grown));
        lp.push(a.x, a.y, a.z, p.x, p.y, p.z);
        lc.push(0, 0, 0, 0, 0, 0);
        folds.push({ r: m.r, c });
      }
    }
    const mg = new T.BufferGeometry();
    mg.setAttribute("position", new T.Float32BufferAttribute(lp, 3));
    mg.setAttribute("color", new T.Float32BufferAttribute(lc, 3));
    mesh = put(
      new T.LineSegments(
        mg,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: .8,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    );

    // On the map each project sits inside one crisp ring.
    for (const g of regions) {
      const c0 = [];
      for (let i = 0; i <= 128; i++)
        c0.push(g.m.x + Math.cos(i / 64 * Math.PI) * g.mr, g.m.y + Math.sin(i / 64 * Math.PI) * g.mr, 0);
      const rg = new T.BufferGeometry();
      rg.setAttribute("position", new T.Float32BufferAttribute(c0, 3));
      g.ring = put(
        new T.Line(
          rg,
          new T.LineBasicMaterial({
            color: g.color,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: T.AdditiveBlending
          })
        )
      );
    }
    // Nodes: the core, a marker per region, and each region's notes and open tasks.
    const add = o => {
      o.i = nodes.length;
      o.pos = new T.Vector3();
      nodes.push(o);
      return o;
    };
    const core = add({
      kind: "core",
      label: "SHARED BRAIN",
      color: "#bff6ff",
      r: 1.5,
      group: -1,
      a: new T.Vector3(0, -.4, -1),
      b: new T.Vector3(0, -.4, -1),
      m: new T.Vector3()
    });
    const mark = regions.map(g => add({
      kind: "project",
      label: g.name,
      color: colors[g.r],
      r: 1.25,
      group: g.r,
      ref: g.r,
      a: g.at.clone().multiplyScalar(1.06),
      b: g.out.clone(),
      m: g.m.clone()
    }));
    const markOf = Object.fromEntries(regions.map((g, k) => [g.r, mark[k].i])); // by room, whatever order they stand in
    const inside = [];
    const member = (o, r, idx, total) => {
      const g = region[r];
      const k = (idx + .5) / total;
      const phi = idx * 2.39996;
      const y = 1 - 2 * k;
      const s = Math.sqrt(1 - y * y);
      const dir = new T.Vector3(s * Math.cos(phi), y, s * Math.sin(phi));
      o.a = g.at.clone().multiplyScalar(.9).add(dir.clone().multiplyScalar(.9 + .5 * rnd()));
      o.b = g.out.clone().add(
        dir.multiplyScalar(3.1 + Math.min(2.2, total * .16) + (o.kind === "task" ? 1.4 : 0))
      );
      const near = total > 9 && idx % 2 ? .52 : .82;
      const turn = idx / total * 6.2832 + .5;
      o.m = new T.Vector3(Math.cos(turn), Math.sin(turn), 0).multiplyScalar(g.mr * near).add(g.m);
      return add(o);
    };
    live.forEach(r => {
      const mine = notes.map((m, k) => [m, k]).filter(([m]) => m.r === r);
      const jobs = tickets.map((t, k) => [t, k]).filter(([t]) => t.r === r && t.s !== "Done");
      const total = mine.length + jobs.length;
      mine.forEach(([m, k], idx) => {
        const st = /#state/i.test(m.text) || /^current state$/i.test(m.title);
        inside[k] = member(
          {
            kind: "note",
            label: m.title,
            color: /#decision/i.test(m.text) ? "#ffb347" : st ? "#ffffff" : colors[r],
            r: st ? .95 : .68,
            group: r,
            ref: k
          },
          r,
          idx,
          total
        );
        edges.push({ a: markOf[r], b: inside[k].i, kind: "branch" });
      });
      jobs.forEach(([t, k], idx) => {
        const o = member(
          { kind: "task", label: t.t, color: "#8fdcff", r: .46, group: r, ref: k },
          r,
          mine.length + idx,
          total
        );
        edges.push({ a: markOf[r], b: o.i, kind: "branch" });
      });
    });
    notes.forEach((m, k) => {
      for (const j of links(m))
        if (inside[j] && (j > k || !links(notes[j]).includes(k)))
          edges.push({ a: inside[k].i, b: inside[j].i, kind: "link" });
    });
    mark.forEach(m => edges.push({ a: core.i, b: m.i, kind: "trunk" }));

    for (const o of nodes) {
      o.sprite = put(
        new T.Sprite(
          new T.SpriteMaterial({
            map: glowTex,
            color: o.color,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending
          })
        )
      );
      if (o.kind === "core" || o.kind === "project") {
        o.aura = put(
          new T.Sprite(
            new T.SpriteMaterial({
              map: glowTex,
              color: o.color,
              transparent: true,
              opacity: .2,
              depthWrite: false,
              blending: T.AdditiveBlending
            })
          )
        );
      }
      o.tag = document.createElement("div");
      o.tag.className = "bt" + (o.kind === "project" ? " big" : o.kind === "core" ? " core" : "");
      o.tag.style.opacity = 0;
      const text = o.label.length > 30 ? o.label.slice(0, 29) + "…" : o.label;
      if (o.kind === "project") {
        o.tag.style.setProperty("--c", o.color);
        o.tag.innerHTML =
          "<i></i>" +
            esc(text) +
            "<small>" +
            ((n, k) => n + (n === 1 ? " note" : " notes") + (k ? " · " + k + " open" : ""))(notes.filter(m =>
              m.r === o.ref).length,tickets.filter(t => t.r === o.ref && t.s !== "Done").length) +
            "</small>";
      } else o.tag.textContent = text;
      tags.append(o.tag);
    }
    const eg = new T.BufferGeometry();
    eg.setAttribute("position", new T.BufferAttribute(new Float32Array(edges.length * 6), 3));
    eg.setAttribute("color", new T.BufferAttribute(new Float32Array(edges.length * 6), 3));
    lines = put(
      new T.LineSegments(
        eg,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    );
    const sg = new T.BufferGeometry();
    sg.setAttribute("position", new T.BufferAttribute(new Float32Array(edges.length * 3), 3));
    sparks = put(
      new T.Points(
        sg,
        new T.PointsMaterial({
          map: glowTex,
          color: 0xd6f8ff,
          size: .5,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      )
    );
    sparkAt = edges.map(() => rnd());
    crumb();
  }
  function crumb() {
    q(".crumb").innerHTML = "<b>" + (focus >= 0 ? esc(rooms[focus]) : map ? "Map" : "Brain") + "</b>";
    q("[data-b=all]").textContent = map ? "Whole map" : "Whole brain";
    for (const b of el.querySelectorAll(".flip button"))
      b.classList.toggle("on", (b.dataset.b === "map") === map);
    q("[data-b=all]").style.opacity = focus < 0 ? 0 : 1;
    q("[data-b=all]").style.pointerEvents = focus < 0 ? "none" : "auto";
    q(".legend").textContent =
      map
        ? (focus < 0
          ? "Drag to move · Scroll to zoom · Click a project"
          : "Click a note to read it · Click outside to go back")
        : focus < 0
        ? "Drag to turn · Scroll to zoom · Click a region to open it"
        : "Click a note to read it · Click the core or Whole brain to go back";
  }
  // Open a region (or -1 for the whole brain). Everything eases toward the new state in step().
  function go(r) {
    focus = r;
    picked = null;
    card.hidden = true;
    spin = r < 0;
    for (const g of regions) g.want = !map && g.r === r ? 1 : 0;
    if (map) {
      const g = region[r];
      const t = Math.round(view.yaw / 6.2832) * 6.2832;
      spin = false;
      Object.assign(want, {
        tx: g ? g.m.x : 0,
        ty:
          g
            ? g.m.y - .5
            : tall
            ? Math.max(0, regions.length / 2 - 6) * 4.4 + (regions.length > 12 ? 2.6 : 1)
            : -.7,
        tz: 0,
        dist:
          g
            ? 12.5
            : tall
            ? Math.max(
              44,
              Math.min(6, Math.ceil(regions.length / 2)) * 10.2
            ) // six rows fit; drag to see the rest
            : regions.length > 14
            ? Math.max(
              46,
              Math.ceil(regions.length / Math.ceil(Math.sqrt(regions.length * 2.2))) * 8.6 * 1.55
            ) *
              Math.max(1, 1.75 / (cam ? cam.aspect : 1.75))
            : 46 * Math.max(1, 1.75 / (cam ? cam.aspect : 1.75)),
        tilt: 0,
        yaw: t
      });
      return crumb();
    }
    if (r < 0) Object.assign(want, { tx: 0, ty: 0, tz: 0, dist: far * stand(), tilt: .2 });
    else {
      const g = region[r];
      let yaw = Math.atan2(g.out.x, g.out.z) + .25;
      while (yaw - view.yaw > Math.PI) yaw -= 6.2832;
      while (view.yaw - yaw > Math.PI) yaw += 6.2832;
      Object.assign(want, { tx: g.out.x, ty: g.out.y, tz: g.out.z, dist: 17, tilt: .28, yaw });
    }
    crumb();
  }
  function show(o) {
    picked = o;
    const m = o.kind === "note" ? notes[o.ref] : null;
    const t = o.kind === "task" ? tickets[o.ref] : null;
    card.innerHTML =
      "<h4>" +
        esc(o.label) +
        "</h4><small>" +
        esc(rooms[o.group]) +
        " · " +
        (m ? "Note · " + fmt(m.time) : "Task · " + esc(t.s)) +
        "</small><p>" +
        esc((m ? m.text : t.body || "").slice(0, 260)) +
        "</p>" +
        (m ? "<button data-b=read>Open note</button>" : "<button data-b=task>Show task</button>") +
        "<button class=ghost data-b=hide>Close</button>";
    card.hidden = false;
    const at = map ? o.m : o.b;
    Object.assign(want, { tx: at.x, ty: at.y, tz: at.z, dist: map ? 10 : 11 });
  }
  // Another view can take over clicks: StudioBrain.on = { open(r), note(k), task(k) }.
  const tellHost = (k, x) => {
    const f = window.StudioBrain && window.StudioBrain.on && window.StudioBrain.on[k];
    if (f) f(x);
    return ! !f;
  };
  function under(e) {
    const r = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      { x: (e.clientX - r.x) / r.width * 2 - 1, y: 1 - (e.clientY - r.y) / r.height * 2 },
      cam
    );
    let best = null;
    let bd = 1e9;
    for (const o of nodes) {
      if (o.kind !== "core" && o.kind !== "project" && focus !== o.group && !(map && view.dist < 26))
        continue;
      const reach = (o.kind === "project" && focus < 0 ? map ? region[o.ref].mr : 2.6 : o.r * .8 + .3);
      const d = ray.ray.distanceToPoint(o.pos) / reach;
      if (d < 1 && d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }
  function click(e) {
    const best = under(e);
    if (!best) {
      if (map && focus >= 0) {
        go(-1);
        tellHost("open", -1);
      }
      return;
    }
    if (best.kind === "core") {
      go(-1);
      tellHost("open", -1);
    } else if (best.kind === "project") {
      go(focus === best.ref ? -1 : best.ref);
      tellHost("open", focus);
    } else if (!tellHost(best.kind, best.ref)) show(best);
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-b]");
    if (!b) return;
    e.stopPropagation();
    const k = b.dataset.b;
    if (k === "map" || k === "brain") setMode(k === "map");
    else if (k === "dock") dockOpen(!document.body.classList.contains("brain-dock"));
    else if (k === "close") hide();
    else if (k === "all") go(-1);
    else if (k === "hide") {
      card.hidden = true;
      picked = null;
    } else if (k === "read" && picked) {
      const i = picked.ref;
      hide();
      action("read", i);
    } else if (k === "task" && picked) {
      const i = picked.ref;
      hide();
      action("ticket", i);
    }
  });

  // Names stay inside the screen and never lie over each other: the nearest one wins, the others step down or fade.
  function label() {
    const W = el.clientWidth;
    const set = [];
    const list = nodes.filter(o => o.a2 > 0).sort((a, b) =>
      (b.kind === "project") - (a.kind === "project") ||
        Math.round(b.a2 * 4) - Math.round(a.a2 * 4) ||
        a.i - b.i);
    for (const o of nodes) if (!(o.a2 > 0) && o.seen !== 0) o.tag.style.opacity = o.seen = 0;
    for (const o of list) {
      if (!o.tw || o.tfor !== W) {
        o.tw = o.tag.offsetWidth;
        o.th = o.tag.offsetHeight;
        o.tfor = W;
      }
      const half = o.tw / 2;
      const x =
        o.kind === "project" && !(focus >= 0 && !map)
          ? Math.max(half - 4, Math.min(W - half + 4, o.tx))
          : o.tx;
      const hit = y => set.some(s =>
        Math.abs(s.x - x) < s.w + half - 16 && y < s.y + s.h - 14 && s.y < y + o.th - 14);
      let y = o.ty;
      if (o.a2 > .3 && hit(y)) y = [y + 16, y - 16, y + 28].find(t => !hit(t)) ?? NaN;
      else if (o.a2 <= .3 && hit(y)) y = NaN;
      const free = !Number.isNaN(y);
      if (free && o.a2 > .3) set.push({ x, y, w: half, h: o.th });
      o.fade = (o.fade ?? 0) + ((free ? 1 : 0) - (o.fade ?? 0)) * .12;
      if (!free) y = o.ty;
      o.off = (o.off ?? y - o.ty) + (y - o.ty - (o.off ?? y - o.ty)) * .12;
      o.seen = o.a2 * o.fade;
      o.tag.style.opacity = o.seen.toFixed(2);
      o.tag.style.transform =
        "translate(-50%,0) translate(" + x.toFixed(1) + "px," + (o.ty + o.off - 10).toFixed(1) + "px)";
    }
  }
  const v = new T.Vector3();
  const c = new T.Color();
  // Draw one frame, dt seconds after the last.
  function step(dt) {
    lively += (energy - lively) * (1 - Math.exp(-dt * 4));
    clock += dt * (1 + 1.6 * lively);
    const glide = 1 - Math.exp(-dt * 1.7); // slow, smooth camera
    if (spin && !drag && !calm) want.yaw += dt * (.09 + .22 * lively);
    for (const k of ["yaw", "tilt", "dist", "tx", "ty", "tz"])
      view[k] += (want[k] - view[k]) * (drag ? .5 : glide);
    const room_ = 1 + Math.max(0, .95 / Math.max(.4, cam.aspect) - 1) * (map ? .12 : focus >= 0 ? .5 : .75);
    const D = view.dist * room_; // a tall narrow screen needs to stand further back
    cam.position.set(
      view.tx + Math.sin(view.yaw) * Math.cos(view.tilt) * D,
      view.ty + Math.sin(view.tilt) * D,
      view.tz + Math.cos(view.yaw) * Math.cos(view.tilt) * D
    );
    cam.lookAt(view.tx, view.ty, view.tz);
    flat += Math.sign((map ? 1 : 0) - flat) * Math.min(Math.abs((map ? 1 : 0) - flat), dt / 1.9);
    const F = ease(flat);
    let any = 0;
    for (const g of regions) {
      g.k += Math.sign(g.want - g.k) * Math.min(Math.abs(g.want - g.k), dt / 2.2);
      any = Math.max(any, g.k);
    }
    // The brain dims while a region is open, its own region least.
    const col = cloud.geometry.getAttribute("color");
    const cp = cloud.geometry.getAttribute("position");
    const mc = mesh.geometry.getAttribute("color");
    const still = laid === F && (F === 1 || F === 0);
    fill.forEach((f, i) => {
      const g = region[f.r];
      const own = ease(g.k);
      const w = (1 - .8 * ease(any)) * (1 - own) + .55 * own;
      const tw = calm ? 1 : .82 + .3 * lively + (.18 + .3 * lively) * Math.sin(clock * 1.3 + i * 12.9898);
      col.array[i * 3] = f.c.r * w * tw;
      col.array[i * 3 + 1] = f.c.g * w * tw;
      col.array[i * 3 + 2] = f.c.b * w * tw;
      if (F > 0) {
        const m = 1 - (focus >= 0 && focus !== f.r ? .72 : 0) - w * tw;
        col.array[i * 3] += (f.c.r * .8 - 0) * m * F * .6;
        col.array[i * 3 + 1] += f.c.g * .8 * m * F * .6;
        col.array[i * 3 + 2] += f.c.b * .8 * m * F * .6;
      }
      if (g.k > 0 || g.moved || !still) {
        const k = ease(Math.max(0, Math.min(1, g.k * 1.5 - f.wait * .5)));
        v.copy(f.p).lerp(f.q, k);
        if (F > 0) v.lerp(f.m, ease(Math.max(0, Math.min(1, flat * 1.4 - f.wait * .4))));
        v.toArray(cp.array, i * 3);
      }
    });
    laid = F;
    for (const g of regions) {
      g.moved = g.k > 0;
      const o =
        Math.max(0, F * 2 - 1) *
          (focus >= 0 && focus !== g.r ? .15 : hover === g.r || focus === g.r ? 1 : .6);
      g.ring.material.opacity += (o - g.ring.material.opacity) * Math.min(1, dt * 8);
      g.ring.visible = F > .5;
    }
    cloud.material.size = .34 - .1 * F;
    mesh.visible = F < .98;
    folds.forEach((f, i) => {
      const m = .62 * (1 - F) * (1 - .8 * ease(any)) * (1 - .7 * ease(region[f.r].k));
      const o = i * 6;
      for (let j = 0; j < 2; j++) {
        mc.array[o + j * 3] = f.c.r * m;
        mc.array[o + j * 3 + 1] = f.c.g * m;
        mc.array[o + j * 3 + 2] = f.c.b * m;
      }
    });
    col.needsUpdate = cp.needsUpdate = mc.needsUpdate = true;
    for (const o of nodes) {
      const k = o.group < 0 ? 0 : ease(region[o.group].k);
      const inner = o.kind === "note" || o.kind === "task";
      o.pos.copy(o.a).lerp(o.b, k);
      if (F > 0) o.pos.lerp(o.m, F);
      o.sprite.position.copy(o.pos);
      const beat = calm ? 1 : 1 + .07 * Math.sin(clock * 1.6 + o.i * 1.3);
      const lit = focus < 0 || o.group === focus || o.group < 0 ? 1 : .22;
      o.vis =
        inner
          ? Math.max(k, F * lit)
          : F > .5
          ? lit
          : o.kind === "project"
          ? (focus < 0 || o.group === focus ? 1 : 1 - .8 * ease(any))
          : 1;
      const s =
        o.r * (o === picked ? 2.2 : 1.6) * beat * (inner ? .35 + .65 * Math.max(k, F) : 1) * (1 - .22 * F);
      o.sprite.scale.set(s, s, 1);
      o.sprite.material.opacity = o.vis;
      if (o.aura) {
        o.aura.position.copy(o.pos);
        const h = o.r * 5.5 * beat;
        o.aura.scale.set(h, h, 1);
        o.aura.material.opacity = .2 * o.vis * (1 - .55 * F);
      }
      if (o.kind === "core" && (tall || regions.length > 14)) { // no spokes there, so no hub either
        o.sprite.material.opacity *= 1 - F;
        o.aura.material.opacity *= 1 - F;
      }
      v.copy(o.pos).project(cam);
      const far = cam.position.distanceTo(o.pos);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      const front =
        o.kind !== "project" || k > .5
          ? 1
          : Math.max(
            0,
            Math.min(
              1,
              (o.pos.x * (cam.position.x - view.tx) + o.pos.z * (cam.position.z - view.tz)) /
                (view.dist * 3) +
                .55
            )
          );
      const a =
        !on
          ? 0
          : F > .5
          ? (inner
            ? (o.group === focus ||
              o.group === hover && focus < 0 && view.dist < 40 ||
              focus < 0 && view.dist < 26
              ? 1
              : 0)
            : o.kind === "core"
            ? 0
            : lit < 1
            ? .35
            : 1) *
            (F * 2 - 1)
          : (inner ? Math.max(0, k * 2 - 1) : o.kind === "core" ? 1 - ease(any) : o.vis > .5 ? front : 0) *
            (1 - F * 2);
      if (o.kind === "project" && F < .5) {
        o.sprite.material.opacity = o.vis * (.35 + .65 * front);
        o.aura.material.opacity = .2 * o.vis * front;
      }
      o.a2 = a;
      if (a > 0) {
        o.tx = (v.x + 1) * .5 * el.clientWidth;
        o.ty = ((1 - v.y) * .5 * el.clientHeight +
          (o.kind === "project"
            ? o.r * 420 * (1 - F) + region[o.ref].mr * 1.31 * el.clientHeight * F
            : o.r * 420) /
            far +
          10);
      }
    }
    label();
    const lp = lines.geometry.getAttribute("position");
    const lc = lines.geometry.getAttribute("color");
    const sp = sparks.geometry.getAttribute("position");
    edges.forEach((e, i) => {
      const a = nodes[e.a];
      const b = nodes[e.b];
      const w =
        e.kind === "trunk"
          ? .28 * (1 - .6 * ease(any)) * Math.max(.25, b.vis) * (tall || regions.length > 14 ? 1 - F : 1)
          : Math.min(a.vis, b.vis) * (e.kind === "link" ? .9 : .42);
      a.pos.toArray(lp.array, i * 6);
      b.pos.toArray(lp.array, i * 6 + 3);
      c.set(e.kind === "trunk" ? b.color : e.kind === "link" ? "#dff6ff" : a.color).multiplyScalar(w);
      c.toArray(lc.array, i * 6);
      c.toArray(lc.array, i * 6 + 3);
      if (!calm) sparkAt[i] = (sparkAt[i] + dt * (e.kind === "link" ? .3 : .18)) % 1;
      if (w > .2 && (e.kind !== "trunk" || F > .9)) v.copy(a.pos).lerp(b.pos, sparkAt[i]);
      else v.set(0, -999, 0);
      v.toArray(sp.array, i * 3);
    });
    lp.needsUpdate = lc.needsUpdate = sp.needsUpdate = true;
    stars.rotation.y = clock * .004;
    renderer.render(scene, cam);
  }
  function frame(t) {
    if (!open || manualClock) return;
    requestAnimationFrame(frame);
    if (document.hidden) {
      lastT = 0;
      return;
    }
    // Full speed only while something moves on purpose. The slow turning in between looks the same at half the work.
    const moving =
      drag ||
        Math.abs(want.dist - view.dist) > .6 ||
        flat > 0 && flat < 1 ||
        lively > .3 ||
        regions.some(g => g.k !== g.want);
    if (lastT && t - lastT < (moving ? 15 : 31)) return;
    const dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016;
    lastT = t;
    step(dt);
  }
  let manualClock = false;
  let energy = 0;
  let lively = 0;
  let far = 25;
  // The map: the same notes laid flat, one lit ring per project. flat runs 0 (brain) to 1 (map).
  let map = false;
  let flat = 0;
  let hover = -1;
  let laid = -1;
  const stamp = () =>
    rooms.map((n, r) => n + (typeof visibleRoom !== "function" || visibleRoom(r))).join("|") +
      colors.join("|") +
      notes.map(n => n.r + n.title + n.rev).join("|") +
      tickets.map(t => t.id + t.s).join("|");
  function dockOpen(v) {
    document.body.classList.toggle("brain-dock", v);
    const h = q(".edge");
    h.textContent = v ? "›" : "‹";
    h.setAttribute("aria-expanded", v);
    h.setAttribute("aria-label", v ? "Hide tasks and messages" : "Show tasks and messages");
  }
  function showBrain(manual) {
    const full = !el.closest("#home");
    if (full) document.body.append(el);
    document.body.classList.toggle("brain-full", full);
    dockOpen(false);
    if (!renderer) setup();
    manualClock = manual === true;
    el.hidden = false;
    open = true;
    size();
    if (sig !== stamp()) {
      sig = stamp();
      build();
    }
    map = false;
    flat = 0;
    laid = -1;
    focus = -1;
    for (const g of regions) {
      g.k = 0;
      g.want = 0;
    }
    Object.assign(view, { yaw: .2, tilt: .35, dist: 58, tx: 0, ty: 0, tz: 0 });
    Object.assign(want, { yaw: .55, tilt: .2, dist: far * stand(), tx: 0, ty: 0, tz: 0 });
    spin = true;
    crumb();
    requestAnimationFrame(() => el.classList.add("in"));
    lastT = 0;
    if (!manualClock) requestAnimationFrame(frame);
  }
  function setMode(m) {
    map = ! !m;
    card.hidden = true;
    picked = null;
    hover = -1;
    for (const g of regions) if (map) g.want = 0;
    go(focus);
    if (!map && focus < 0) spin = true;
  }
  function hide() {
    open = false;
    document.body.classList.remove("brain-full");
    dockOpen(false);
    el.classList.remove("in");
    el.hidden = true;
    btn.classList.remove("on");
  }

  // A "Brain" entry in the rail, under Graph view. Any other navigation closes the view.
  const rail = document.getElementById("rail");
  const after = rail && rail.querySelector("[data-a=map]");
  const btn = document.createElement("button");
  btn.id = "brainBtn";
  btn.type = "button";
  btn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a3 3 0 0 0-5 1 3 3 0 0 0-2 5 3 3 0 0 0 1 5 3 3 0 0 0 6 1z M12 4a3 3 0 0 1 5 1 3 3 0 0 1 2 5 3 3 0 0 1-1 5 3 3 0 0 1-6 1 M12 4v12"/></svg>Brain';
  if (after) after.after(btn);
  else if (rail) rail.prepend(btn);
  btn.addEventListener("click", e => {
    e.stopPropagation();
    if (open) hide();
    else {
      showBrain();
      btn.classList.add("on");
    }
  });
  document.addEventListener(
    "click",
    e => {
      const b = open && !el.contains(e.target) && e.target.closest("[data-a]");
      // Switching tabs, reading or answering inside the side panel keeps the brain open.
      if (
        b &&
        !(b.closest("#dock") &&
          /^(work|chat|tab|expand|more|clearTasks|postmsg|dictate|allowdict|voice|startvoice|approve|return)$/.test(
            b.dataset.a
          ))
      )
        hide();
    },
    true
  );
  document.addEventListener("keydown", e => {
    if (
      e.key !== "Escape" ||
      !document.body.classList.contains("brain-full") ||
      document.querySelector("dialog[open]")
    )
      return;
    if (document.body.classList.contains("brain-dock")) dockOpen(false);
    else if (focus >= 0) go(-1);
    else hide();
  });
  const inner = paint;
  paint = function () {
    inner.apply(this, arguments);
    if (open && sig !== stamp()) {
      sig = stamp();
      const f = focus;
      build();
      laid = -1;
      go(region[f] ? f : -1);
    }
  };
  // Graph view is this map now: one place for notes and links. A project's own Graph button opens it there.
  const plainAction = action;
  action = function (a, i, b) {
    if (a !== "map" && a !== "graph") return plainAction.apply(this, arguments);
    dlg.close();
    const r = a === "graph" || b && b.closest("#library") ? +i : -1;
    if (!open) showBrain();
    setMode(true);
    if (r >= 0 && region[r]) go(r);
  };
  window.StudioBrain = {
    map: setMode,
    get flat() {
      return map;
    },
    show: showBrain,
    hide,
    open: go,
    step,
    on: null,
    get grown() {
      return grown;
    },
    distance: d => {
      far = d;
    },
    energy: e => {
      energy = Math.max(0, Math.min(1, e));
    },
    get focus() {
      return focus;
    }
  };
})();
