// The assistants' figures, drawn with three.js: eight ready shapes, or one grown from the name until a figure is chosen.
(function () {
  "use strict";
  const mulberry = h => () => {
    h = h + 0x6D2B79F5 | 0;
    let x = Math.imul(h ^ h >>> 15, 1 | h);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
  const VERT = `
uniform vec3 mid;
uniform float size;
varying vec3 p, n, e;
varying float near;
void main() {
  p = position;
  n = normalMatrix*normal;
  vec4 v = modelViewMatrix*vec4(position, 1.);
  e = -v.xyz;
  near = clamp((v.z-(viewMatrix*vec4(mid, 1.)).z)/size*.55+.5, 0., 1.); // 0 at the far side, 1 at the near side
  gl_Position = projectionMatrix*v;
}`;
  // Colors are laid over the room with their own share of cover (alpha), so the figure is light with a little body, never a wall.
  const FRAG = `
uniform vec3 c;
uniform vec4 eyes; // half the gap, height, half width, half height
uniform vec4 mouth; // height, half width, half height, bend
uniform float t, lit, tilt, round, open, kind, faced, smile, brow;
uniform vec2 gaze, lids; // where it looks (-1 to 1), how open each eye is
varying vec3 p, n, e;
varying float near;
float box(vec2 q, vec2 b, float r) { q = abs(q)-b+r; return length(max(q, 0.))+min(max(q.x, q.y), 0.)-r; }
float ink(float d) { float f = fwidth(d)*.75+1e-5; return 1.-smoothstep(-f, f, d); }
void main() {
  vec3 N = normalize(n), E = normalize(e), white = mix(c, vec3(1.), .78);
  float face = dot(N, E);
  if (kind > 1.5) {
    float g = pow(max(0., face), 2.6);
    gl_FragColor = vec4(c*g*(.03+.11*near)*(1.+.9*lit), 0.);
    return;
  }
  if (kind > .5) { // a line of light: bright on the near side, a ghost on the far side
    float g = .35+.65*max(0., face), k = mix(.10, .72, smoothstep(.28, .72, near));
    gl_FragColor = vec4(mix(c, vec3(1.), .10+.38*near)*g*k*(.92+.45*lit), .15*k);
    return;
  }
  bool back = face < 0.;
  if (back) { N = -N; face = -face; }
  float f = 1.-face, rim = pow(f, 3.2), veil = pow(f, 1.5);
  // Threads: thin wandering lines around the shape, like the ones on the brain. They thin out before they could blur together.
  float y = p.y*4.6+.34*sin(p.x*3.1+p.z*2.3+t*.10)+.20*sin(p.x*6.7-p.z*5.1-t*.07), fy = fwidth(y);
  float d0 = abs(fract(y)-.5), thread = (1.-smoothstep(fy*.55, fy*1.7, d0))*(1.-smoothstep(.16, .40, fy));
  thread *= .35+.65*smoothstep(-.35, .75, sin(floor(y)*2.4+p.x*1.6+t*.25)); // each one fades in and out along its way
  float sweep = exp(-pow((p.y-2.2+mod(t*.5, 7.))*5., 2.));
  if (back) { // the far wall
    gl_FragColor = vec4(c*(.012+.07*veil+.12*thread)*(1.+.5*lit), 0.);
    return;
  }
  vec3 col = c*(.035+.05*veil)+mix(c, vec3(1.), .30)*(rim*.34+thread*(.20+.16*lit))+white*sweep*.05;
  float a = .10;
  if (faced > .5) {
    float front = step(.02, p.z);
    float far = eyes.x < .001 ? .10 : min(.06, eyes.z*.5);
    vec2 at = p.xy-vec2(0., eyes.y)-gaze*vec2(far, far*.7), q = vec2(abs(at.x)-eyes.x, at.y);
    float lean = tilt*(1.-smile)+brow;
    q = vec2(q.x*cos(lean)+q.y*sin(lean), -q.x*sin(lean)+q.y*cos(lean));
    vec2 b = vec2(eyes.z, max(.010, eyes.w*open*(at.x < 0. ? lids.x : lids.y)*(1.+.45*lit)));
    b.y = mix(b.y, min(b.y, .030), smile); // happy eyes are thin arches
    q.y -= smile*b.x*.75*(.45-min(1.3, q.x*q.x/(b.x*b.x)));
    float d = box(q, b, mix(min(b.x, b.y)*.55, min(b.x, b.y), round));
    // No mouth while standing by. While working, a thin voice line moves under the eyes.
    float v = mouth.y > 0. ? smoothstep(.15, .6, lit) : 0., h0 = sin(p.x*34.+t*11.)*.5+sin(p.x*21.-t*7.)*.5;
    float m = v > 0. ? max(abs(p.y-mouth.x-h0*.045*v*(1.-smoothstep(mouth.y*.3, mouth.y*1.5, abs(p.x))))-.008, abs(p.x)-mouth.y*1.5) : 9.;
    float g = min(d, m), bed = front*exp(-max(d, 0.)*6.);
    a += .55*bed; // a dark, quiet place around the eyes, so nothing behind muddles them
    col *= 1.-.75*bed;
    // Eyes are lights: a white-hot middle in a wide soft glow of the agent's color
    col += c*front*(exp(-max(d, 0.)*20.)*.75+exp(-max(d, 0.)*6.5)*.20)*(1.+.5*lit);
    float on = front*max(ink(d), ink(m)*v*.8);
    col = mix(col, mix(c, vec3(1.), .86)*1.2, on);
    a = mix(a, 1., on);
  }
  gl_FragColor = vec4(col*(1.+.45*lit), a);
}`;
  // Stardust, drawn like the dots of the brain. While working it lifts a little off the shape and glitters faster.
  const DUST = `
uniform vec3 mid;
uniform float size, high, t, lit;
attribute vec3 seed; // when it glitters, how big it is, how white it is
varying float glow, pale;
void main() {
  float beat = .5+.5*sin(t*(.6+seed.x*1.5)*(1.+.8*lit)+seed.x*40.);
  vec3 q = position+normal*(.010+.018*sin(t*.5+seed.x*50.)+lit*(.025+.085*seed.y*beat));
  vec4 v = modelViewMatrix*vec4(q, 1.);
  float near = clamp((v.z-(viewMatrix*vec4(mid, 1.)).z)/size*.55+.5, 0., 1.);
  float edge = 1.-abs(dot(normalize(normalMatrix*normal), normalize(-v.xyz)));
  glow = (.30+.70*beat)*mix(.30, 1., near)*(.50+.95*edge*edge)*(1.+.55*lit);
  pale = seed.z;
  gl_Position = projectionMatrix*v;
  float px = seed.y*size*high*projectionMatrix[1][1]*.5/gl_Position.w;
  gl_PointSize = max(px, 1.6);
  glow *= min(1., px/1.6);
}`;
  const SPECK = `
uniform vec3 c;
varying float glow, pale;
void main() {
  float r = length(gl_PointCoord-.5)*2.;
  float k = exp(-r*r*5.)*(1.-smoothstep(.75, 1., r));
  gl_FragColor = vec4(mix(c, vec3(1.), pale+.5*exp(-r*r*22.)*(1.-pale))*k*glow*1.5, 0.);
}
`;
  // A solid with softly rounded edges, from corner points and faces (listed all the way round). Every face is moved in by r,
  // then a ball of size r is rolled around the result, so the light runs smoothly over each edge and corner.
  function solid(T, v, faces, r = .05) {
    const V = q => new T.Vector3(...q);
    const P = v.map(V);
    const mid = P.reduce((m, q) => m.addScaledVector(q, 1 / P.length), new T.Vector3());
    const F = faces.map(f => {
      const n = new T.Vector3();
      const c = new T.Vector3();
      f.forEach((a, i) => {
        const A = P[a];
        const B = P[f[(i + 1) % f.length]];
        n.add(new T.Vector3().crossVectors(A, B));
        c.addScaledVector(A, 1 / f.length);
      });
      n.normalize();
      const out = n.dot(c.clone().sub(mid)) > 0;
      return { f: out ? f : [...f].reverse(), n: out ? n : n.negate() };
    });
    // Each corner moves in to where its own faces, moved in by r, meet
    const inner = P.map((q, i) => {
      const ns = F.filter(x => x.f.includes(i)).map(x => x.n);
      const d = new T.Vector3();
      for (let k = 0; k < 400; k++) for (const n of ns) d.addScaledVector(n, (-r - n.dot(d)) * .9);
      return d.length() > r * 5 ? d.setLength(r * 5).add(q) : d.add(q);
    });
    const pos = [];
    const nor = [];
    const line = [];
    const join = [];
    const ends = P.map(() => []);
    const put = (i, n) => {
      const q = inner[i];
      pos.push(q.x + n.x * r, q.y + n.y * r, q.z + n.z * r);
      nor.push(n.x, n.y, n.z);
    };
    const mark = (i, n, to = line) => to.push(
      inner[i].x + n.x * r,
      inner[i].y + n.y * r,
      inner[i].z + n.z * r
    );
    const mix = (a, b, k) => a.clone().lerp(b, k).normalize();
    const STEPS = r > .04 ? 5 : 3;
    const CORNER = r > .04 ? 4 : 1;
    const seen = new Map();
    const around = P.map(() => []);
    for (const { f, n } of F) {
      for (let i = 1; i < f.length - 1; i++) {
        put(f[0], n);
        put(f[i], n);
        put(f[i + 1], n);
      }
      f.forEach((a, i) => {
        const b = f[(i + 1) % f.length];
        const other = seen.get(b + "_" + a);
        if (!other) return seen.set(a + "_" + b, n);
        for (let k = 0; k < STEPS; k++) {
          const p = mix(n, other, k / STEPS);
          const q = mix(n, other, (k + 1) / STEPS);
          put(b, p);
          put(a, p);
          put(a, q);
          put(b, p);
          put(a, q);
          put(b, q);
          around[a].push([p, q]);
          around[b].push([q, p]);
        }
        if (n.dot(other) < .985) {
          const m = mix(n, other, .5);
          for (const e of [a, b]) {
            mark(e, m);
            ends[e].push(m);
          }
        }
      });
    }
    around.forEach((arcs, i) => { // the rounded corner itself
      const top = arcs.reduce((m, [p]) => m.add(p), new T.Vector3()).normalize();
      if (r > .06)
        for (const m of ends[i])
          for (let k = 0; k < 2; k++) {
            mark(i, mix(m, top, k / 2), join);
            mark(i, mix(m, top, (k + 1) / 2), join);
          } // the lines follow the round corner and meet
      for (const [p, q] of arcs)
        for (let k = 0; k < CORNER; k++) {
          const a = mix(top, p, k / CORNER);
          const b = mix(top, q, k / CORNER);
          const c = mix(top, p, (k + 1) / CORNER);
          const d = mix(top, q, (k + 1) / CORNER);
          const turn = new T.Vector3().crossVectors(c.clone().sub(a), d.clone().sub(a)).dot(top) > 0;
          for (const x of turn ? [a, c, d, a, d, b] : [a, d, c, a, b, d]) put(i, x);
        }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    const lines = a => new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(a, 3));
    g.userData.nodes = around.flatMap((arcs, i) => {
      const top = arcs.reduce((m, [p]) => m.add(p), new T.Vector3()).normalize();
      return [inner[i].clone().addScaledVector(top, r)];
    });
    g.userData.line = lines(line);
    g.userData.full = lines([...line, ...join]);
    return g;
  }
  const both = (g, move) => {
    move(g);
    move(g.userData.line);
    move(g.userData.full);
    const m = new g.constructor().setFromPoints(g.userData.nodes);
    move(m);
    const a = m.getAttribute("position");
    g.userData.nodes.forEach((n, i) => n.fromBufferAttribute(a, i));
    return g;
  };
  // Rings of corners from bottom to top, closed at both ends. A radius of 0 is a point.
  function cut(T, n, rings, turn = 0, flat = 1, r = .05) {
    const v = [];
    const rows = [];
    const faces = [];
    for (const [r, y] of rings) {
      const row = [];
      for (let i = 0; i < (r ? n : 1); i++) {
        const a = (i + .5) / n * Math.PI * 2 + turn;
        row.push(v.push([Math.sin(a) * r, y, Math.cos(a) * r * flat]) - 1);
      }
      rows.push(row);
    }
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [rows[j], rows[j + 1]];
        const k = (i + 1) % n;
        if (a.length < 2) faces.push([a[0], b[k], b[i]]);
        else if (b.length < 2) faces.push([a[i], a[k], b[0]]);
        else faces.push([a[i], a[k], b[k], b[i]]);
      }
    for (const row of [rows[0], rows[rows.length - 1]]) if (row.length > 1) faces.push(row);
    return solid(T, v, faces, r);
  }
  // A long thin spike: a flat diamond section that runs out to a point
  const spike = (T, len, wide, deep, at = .28) => solid(
    T,
    [
      [0, 0, 0],
      [-wide, len * at, 0],
      [0, len * at, deep],
      [wide, len * at, 0],
      [0, len * at, -deep],
      [0, len, 0]
    ],
    [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]],
    .014
  );
  // Lines of light along the edges: round rods with ball ends, so they join cleanly and stay smooth on any screen
  function rods(T, line, w, N = 8, caps = 2) {
    const e = line.getAttribute("position");
    const pos = [];
    const nor = [];
    const A = new T.Vector3();
    const B = new T.Vector3();
    const d = new T.Vector3();
    const u = new T.Vector3();
    const s = new T.Vector3();
    const n = new T.Vector3();
    const prof = []; // place along the rod: which end, how far past it, how wide, and the lean of the normal
    for (let i = 0; i <= caps; i++) {
      const a = (1 - i / caps) * Math.PI / 2;
      prof.push([0, -Math.sin(a), Math.cos(a)]);
    }
    for (let i = 0; i <= caps; i++) {
      const a = i / caps * Math.PI / 2;
      prof.push([1, Math.sin(a), Math.cos(a)]);
    }
    for (let i = 0; i < e.count; i += 2) {
      A.fromBufferAttribute(e, i);
      B.fromBufferAttribute(e, i + 1);
      d.subVectors(B, A).normalize();
      const up = Math.abs(d.y) > .9;
      u.set(up ? 1 : 0, up ? 0 : 1, 0).cross(d).normalize();
      s.crossVectors(d, u);
      const put = ([end, along, wide], k) => {
        const a = k / N * Math.PI * 2;
        const q = end ? B : A;
        n
          .set(0, 0, 0)
          .addScaledVector(u, Math.cos(a) * wide)
          .addScaledVector(s, Math.sin(a) * wide)
          .addScaledVector(d, along);
        pos.push(q.x + n.x * w, q.y + n.y * w, q.z + n.z * w);
        nor.push(n.x, n.y, n.z);
      };
      for (let j = 0; j + 1 < prof.length; j++)
        for (let k = 0; k < N; k++) {
          put(prof[j], k);
          put(prof[j], k + 1);
          put(prof[j + 1], k + 1);
          put(prof[j], k);
          put(prof[j + 1], k + 1);
          put(prof[j + 1], k);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    return g;
  }
  // A band around a ball. lip(a) gives its lower and upper edge at angle a, where 0 is the front.
  function band(T, r, lip) {
    const N = 128;
    const M = 6;
    const v = [];
    const f = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N + .5) * Math.PI * 2;
      const s = Math.atan2(Math.sin(a), Math.cos(a));
      const [lo, hi] = lip(s);
      for (let j = 0; j <= M; j++) {
        const y = lo + (hi - lo) * j / M;
        const k = Math.sqrt(Math.max(.05, r * r - y * y * .55));
        v.push(Math.sin(a) * k, y, Math.cos(a) * k);
      }
      if (i < N)
        for (let j = 0; j < M; j++) {
          const q = i * (M + 1) + j;
          f.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2);
        }
    }
    const g = new T.BufferGeometry();
    const edge = k => new T.CatmullRomCurve3(
      [...Array(N)].map((_, i) => {
        const q = (i * (M + 1) + k * M) * 3;
        return new T.Vector3(v[q], v[q + 1], v[q + 2]);
      }),
      true
    );
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(f);
    g.computeVertexNormals();
    return [g, ...[0, 1].map(k => new T.TubeGeometry(edge(k), 200, .0065, 8, true))];
  }
  const LOOKS = {
    // A leaning slab
    block(k) {
      const v = [];
      for (const y of [-1, 1])
        for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]])
          v.push([x * (y > 0 ? .80 : .92) + y * .20, y * .92 + x * (y > 0 ? .10 : -.05), z * .62 - y * .10]);
      const g = solid(k.T, v, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [
            1, 2, 6, 5
          ], [2, 3, 7, 6], [3, 0, 4, 7]], .10);
      k.body(g, { eyes: [.33, .10, .19, .045], tilt: .0, mouth: [-.32, .15, .016, 0] });
      k.edge(g, .0065);
      k.yaw = -.42;
    },
    // A four-sided peak over a shallow keel
    pyramid(k) {
      const g = cut(k.T, 4, [[0, -1.12], [1.42, -.62], [0, 1.35]], 0, 1, .07);
      k.body(g, { eyes: [.27, -.18, .13, .052], tilt: -.10, mouth: [-.44, .13, .015, 0] });
      k.edge(g, .0065);
      k.yaw = .38;
    },
    // A ball with a wraparound visor
    visor(k) {
      k.body(new k.T.SphereGeometry(1, 64, 44), {});
      const lip = a => {
        const f = Math.abs(a);
        const d = Math.max(0, 1 - f / 1.15);
        return [-.20 - .22 * d, .30 - .12 * d + .07 * Math.exp(-Math.pow((f - 1.35) * 2.2, 2))];
      };
      const [g, ...rims] = band(k.T, 1.13, lip);
      k.body(g, { eyes: [.30, -.02, .13, .105], round: 1, mouth: [-.27, .10, .014, .9] });
      rims.forEach(r => k.glow(r));
      for (const s of [-1, 1]) { // ear pods
        const pod = cut(k.T, 6, [[.20, -.10], [.27, 0], [.20, .10]], 0, 1, .03);
        both(pod, q => q.rotateZ(Math.PI / 2).translate(s * 1.16, .06, 0));
        k.body(pod, {});
        k.edge(pod, .0045);
      }
      k.yaw = .16;
    },
    // A seed, wide above and narrow below, with floating brackets
    drop(k) {
      const seed = new k.T.SphereGeometry(1, 64, 52);
      const a = seed.getAttribute("position");
      const n = seed.getAttribute("normal");
      for (let i = 0; i < a.count; i++) {
        const y = a.getY(i);
        const r = .62 + .24 * y;
        const x = a.getX(i);
        const z = a.getZ(i);
        // The slope of the outline gives the true normal, so the light has no seam
        const q = Math.sqrt(Math.max(1e-6, 1 - y * y));
        const dr = (.24 * q - y / q * r) / 1.32;
        const m = new k.T.Vector3(x / q, -dr, z / q);
        if (q < .01) m.set(0, Math.sign(y), 0);
        m.normalize();
        a.setXYZ(i, x * r, y * 1.32, z * r);
        n.setXYZ(i, m.x, m.y, m.z);
      }
      k.body(seed, { eyes: [.25, .42, .125, .062], tilt: .06 });
      const g = k.part((o, t, lit) => {
        o.position.y = .05 * Math.sin(t * 1.3);
        o.rotation.y = .10 * Math.sin(t * .7);
      });
      for (const s of [-1, 1])
        for (const [y, h] of [[.62, .30], [-.10, .20]]) {
          const pts = [[.10, h], [0, h - .10], [0, -h + .10], [.10, -h]].map(([x, q]) => new k.T.Vector3(
            s * (1.10 - x - (y < 0 ? .16 : 0)),
            y + q,
            .1
          ));
          const path = new k.T.CurvePath();
          for (let i = 0; i < 3; i++) path.add(new k.T.LineCurve3(pts[i], pts[i + 1]));
          k.glow(new k.T.TubeGeometry(path, 30, .0075, 8), g);
        }
      k.yaw = -.12;
    },
    // A sharp mask in a burst of blades
    star(k) {
      const v = [
        [0, .72, .22],
        [-.46, .42, .06],
        [.46, .42, .06],
        [0, .20, .52],
        [-.40, -.02, .10],
        [.40, -.02, .10],
        [0, -.20, .46],
        [0, -1.30, .04],
        [0, .1, -.30]
      ];
      const g = solid(
        k.T,
        v,
        [
          [0, 1, 3],
          [0, 3, 2],
          [1, 4, 3],
          [2, 3, 5],
          [4, 6, 3],
          [5, 3, 6],
          [4, 7, 6],
          [5, 6, 7],
          [0, 8, 1],
          [0, 2, 8],
          [1, 8, 4],
          [2, 5, 8],
          [4, 8, 7],
          [5, 7, 8]
        ],
        .028
      );
      k.body(g, { eyes: [.20, .13, .115, .024], tilt: .34, mouth: [-.30, .075, .014, -5] });
      k.edge(g, .0055);
      const blades = [
        [0, 1.62, .115, .09, .24, 0],
        [.40, .92, .07, .05, .24, -.05],
        [1.12, 1.36, .23, .10, .10, 0],
        [1.72, 1.02, .16, .08, .02, -.05],
        [2.42, 1.30, .075, .05, -.10, -.05]
      ];
      blades.forEach(([a, len, w, d, y, z], i) => {
        for (const s of a ? [-1, 1] : [1]) {
          const o = k.part((o, t, lit) => {
            const out = .10 + .035 * Math.sin(t * 1.4 - i * .9) + .13 * lit * (.6 + .4 * Math.sin(t * 5 - i));
            o.position.set(Math.sin(a * s) * out, y + Math.cos(a) * out, z);
          });
          const b = spike(k.T, len, w, d);
          both(b, q => q.translate(0, .16, 0).rotateZ(-a * s));
          k.body(b, {}, o);
          k.edge(b, .0045, o);
        }
      });
      k.yaw = 0;
    },
    // A tall cut crystal, with splinters that keep station around it
    gem(k) {
      const g = cut(k.T, 6, [[0, -1.46], [.98, .22], [1.02, .40], [.64, 1.0]], 0, .92);
      k.body(g, { eyes: [.20, .04, .115, .026], tilt: -.05, mouth: [-.19, .075, .011, 0] });
      k.edge(g, .0065);
      const crown = k.part((o, t, lit) => {
        o.position.y = 1.16 + .05 * Math.sin(t * 1.1) + .10 * lit;
        o.rotation.y = -t * .25;
      });
      const top = cut(k.T, 6, [[.40, 0], [.0, .30]], 0, 1, .025);
      k.body(top, {}, crown);
      k.edge(top, .005, crown);
      const ring = k.part((o, t) => {
        o.rotation.y = t * .32;
        o.position.y = .02 * Math.sin(t * 1.7);
      });
      for (let i = 0; i < 6; i++) {
        const b = cut(k.T, 4, [[0, -.24], [.075, .04], [0, .17]], 0, 1, .012);
        both(b, q => q.translate(0, i % 2 ? .72 : .52, 1.34).rotateY(i / 6 * Math.PI * 2));
        k.body(b, {}, ring);
        k.edge(b, .004, ring);
      }
      k.yaw = .06;
    },
    // One eye inside turning rings
    gyro(k) {
      k.body(new k.T.SphereGeometry(.64, 56, 40), { eyes: [0, .0, .20, .20], round: 1 });
      [[.90, .075, 1, 0], [1.10, .06, -.7, 1.1], [1.30, .05, .5, 2.2]].forEach(([r, w, sp, ph]) => {
        const o = k.part((o, t, lit) => {
          o.rotation.set(
            .35 + ph * .55 + .30 * Math.sin(t * .35 * sp + ph),
            t * .4 * sp,
            ph * .9 + .3 * Math.sin(t * .27 + ph)
          );
        });
        const pts = [
          [r - .02, -w],
          [r + .02, -w],
          [r + .02, w],
          [r - .02, w],
          [r - .02, -w]
        ].map(q => new k.T.Vector2(...q));
        k.body(new k.T.LatheGeometry(pts, 128).toNonIndexed(), {}, o);
        for (const y of [-w, w]) {
          const b = new k.T.TorusGeometry(r + .01, .006, 8, 128);
          b.rotateX(Math.PI / 2);
          b.translate(0, y, 0);
          k.glow(b, o);
        }
      });
      k.yaw = .1;
    },
    // Six-sided plates that shift against each other
    stack(k) {
      [[.62, 1.12, .20], [.92, .62, .20], [1.02, .02, .32], [.86, -.58, .20], [.52, -1.06, .16]].forEach((
        [r, y, h],
        i
      ) => {
        const o = k.part((o, t, lit) => {
          o.rotation.y =
            i === 2 ? 0 : (i % 2 ? 1 : -1) * (.35 * Math.sin(t * .5 + i) + .25 * lit * Math.sin(t * 2.4 + i));
          o.position.y = y * (1 + .05 * Math.sin(t * 1.2) + .08 * lit);
        });
        const g = cut(k.T, 6, [[r * .93, -h], [r, -h * .72], [r, h * .72], [r * .93, h]], 0, 1, .035);
        k.body(g, i === 2 ? { eyes: [.25, .04, .10, .10], mouth: [-.17, .10, .013, 0] } : {}, o);
        k.edge(g, .0055, o);
      });
      k.yaw = .05;
    }
  };
  // ---- An agent's own design. It is a short list of numbers, never code, and every number is kept inside the house rules. ----
  const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
  const one = (v, list) => list.includes(v) ? v : list[0];
  function rules(d) {
    const o = x => x && typeof x === "object" ? x : {};
    const c = o(o(d).core);
    const e = o(o(d).eyes);
    const a = o(o(d).around);
    let rows = (Array.isArray(c.profile) ? c.profile : []).filter(r =>
      Array.isArray(r) && r.length === 2 && r.every(Number.isFinite))
      .slice(0, 7)
      .map(([r, y]) => [r < .03 ? 0 : num(r, .12, 1.2, 1), num(y, -1.5, 1.4, 0)])
      .sort((p, q) => p[1] - q[1]);
    rows = rows.filter((r, i) => !i || r[1] - rows[i - 1][1] >= .06).filter((r, i, l) =>
      r[0] || i === 0 || i === l.length - 1);
    if (rows.length < 2 || !rows.some(r => r[0])) rows = [[0, -1.2], [.9, .2], [.5, .95]];
    const form = one(c.form, ["cut", "round"]);
    const sides = Math.round(num(c.sides, 3, 10, 6));
    const eye = {
      style: one(e.style, ["slits", "round", "single"]),
      height: num(e.height, rows[0][1] + .12, rows[rows.length - 1][1] - .12, .1),
      gap: num(e.gap, .10, .45, .24),
      width: num(e.width, .06, .24, .13),
      tall: num(e.tall, .015, .20, .03),
      tilt: num(e.tilt, -.5, .5, 0)
    };
    // The eyes have to fit on the front of the shape at their height
    let k = rows.findIndex(r => r[1] > eye.height);
    k = k < 1 ? rows.length - 1 : k;
    const [p, q] = [rows[k - 1], rows[k]];
    const wide = p[0] + (q[0] - p[0]) * num((eye.height - p[1]) / (q[1] - p[1]), 0, 1, .5);
    const room = wide * (form === "round" ? .72 : Math.sin(Math.PI / sides) * .88);
    const need = eye.style === "single" ? eye.width : eye.gap + eye.width;
    const fit = Math.min(1, room / need);
    eye.gap *= fit;
    eye.width *= fit;
    return {
      core: { form, sides, profile: rows, lean: num(c.lean, -.3, .3, 0) },
      eyes: eye,
      around: {
        form: one(a.form, ["none", "shards", "blades", "rings"]),
        count: Math.round(num(a.count, 1, a.form === "rings" ? 3 : 10, 3)),
        size: num(a.size, .12, .8, .3),
        reach: num(a.reach, 1, 1.45, 1.25),
        height: num(a.height, -.9, .9, 0)
      }
    };
  }
  function own(k, design) {
    const { core, eyes: e, around: a } = rules(design);
    const T = k.T;
    const face =
      e.style === "single"
        ? { eyes: [0, e.height, e.width, e.width], round: 1 }
        : {
          eyes: [e.gap, e.height, e.width, e.style === "round" ? e.width : e.tall],
          round: e.style === "round" ? 1 : 0,
          tilt: e.tilt
        };
    if (e.height - .24 > core.profile[0][1] + .1) face.mouth = [e.height - .22, .09, .01, 0];
    if (core.form === "round") {
      const rows = core.profile.map(q => new T.Vector2(Math.max(.0001, q[0]), q[1]));
      if (rows[0].x > .01) rows.unshift(new T.Vector2(.0001, rows[0].y - .10));
      if (rows[rows.length - 1].x > .01) rows.push(new T.Vector2(.0001, rows[rows.length - 1].y + .10));
      const g = new T.LatheGeometry(
        new T.SplineCurve(rows).getPoints(48).map(q => new T.Vector2(Math.max(.0001, q.x), q.y)),
        64
      );
      k.body(g, face);
    } else {
      const g = cut(T, core.sides, core.profile, 0, 1, .04);
      k.body(g, face);
      k.edge(g, .0065);
    }
    if (a.form === "shards" && Math.abs(a.height - e.height) < .1 + a.size * .55 + .12)
      a.height = e.height + .22 + a.size * .55; // never across the eyes
    const spin = k.part((o, t) => {
      o.rotation.y = a.form === "blades" ? 0 : t * .28;
      o.position.y = .03 * Math.sin(t * 1.3);
    });
    if (a.form === "shards")
      for (let i = 0; i < a.count; i++) {
        const b = cut(T, 4, [[0, -a.size * .55], [a.size * .16, .02], [0, a.size * .4]], 0, 1, .010);
        both(
          b,
          q => q.translate(0, a.height + (i % 2 ? .1 : -.1), a.reach).rotateY(i / a.count * Math.PI * 2)
        );
        k.body(b, {}, spin);
        k.edge(b, .004, spin);
      }
    if (a.form === "blades")
      for (let i = 0; i < a.count; i++) {
        const at = (i + .5) / a.count * Math.PI * 2;
        const o = k.part((o, t, lit) => {
          const out = .05 + .03 * Math.sin(t * 1.4 + i) + .10 * lit;
          o.position.set(Math.sin(at) * out, a.height + Math.cos(at) * out, -.12);
        });
        const b = spike(T, a.size * 1.3, .10, .06);
        both(b, q => q.translate(0, a.reach * .72, 0).rotateZ(-at));
        k.body(b, {}, o);
        k.edge(b, .0045, o);
      }
    if (a.form === "rings")
      for (let i = 0; i < a.count; i++) {
        const o = k.part((o, t) => {
          o.position.y = a.height;
          o.rotation.set(.3 + i * .7 + .25 * Math.sin(t * .3 + i), t * .3 * (i % 2 ? -1 : 1), i * .9);
        });
        const b = new T.TorusGeometry(a.reach - i * .12, .007, 8, 128);
        b.rotateX(Math.PI / 2);
        k.glow(b, o);
        k.orbit(a.reach - i * .12, o);
      }
    k.yaw = .05;
    k.lean = core.lean;
  }
  // A design for an agent that has not made one yet. It grows from the name, so it is always the same one.
  const hue = v => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
    const m = Math.max(r, g, b);
    const d = m - Math.min(r, g, b) || 1;
    return ((m === r ? (g - b) / d : m === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
  };
  const shade = h =>
    "#" +
      [0, 8, 4].map(n => {
        const k = (n + h / 30) % 12;
        return Math
          .round(255 * (.72 - .28 * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
          .toString(16)
          .padStart(2, "0");
      }).join("");
  // Colors that stay clear of the ones other agents have already chosen
  const free = () => {
    const used = Object
      .values(window.StudioFigurePicks || {})
      .map(p => p && p.color)
      .filter(c => /^#[0-9a-f]{6}$/i.test(c))
      .map(hue);
    const all = [...Array(24)].map((_, i) => i * 15);
    const ok = all.filter(h => used.every(u => Math.abs((h - u + 540) % 360 - 180) >= 24));
    return ok.length ? ok : all;
  };
  function fresh(name) {
    let h = 2166136261;
    for (const x of String(name).toLowerCase()) h = Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0;
    const r = () => {
      h = h + 0x6D2B79F5 >>> 0;
      let x = Math.imul(h ^ h >>> 15, 1 | h);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
    const f = (a, b) => a + (b - a) * r();
    const any = l => l[Math.floor(r() * l.length)];
    const wide = f(.78, 1);
    const waist = f(0, .4);
    const low = f(-1.4, -1);
    const kind = any(["kite", "crystal", "lantern", "crown"]);
    // The widest part is a band, and the eyes sit on it
    const band = [[wide * f(.88, 1), waist - f(.24, .32)], [wide, waist + .14]];
    const rows = {
      kite: [[0, low], ...band, [0, f(.95, 1.25)]],
      crystal: [[0, low], [wide * .62, low + .4], ...band, [wide * .55, .95], [0, 1.25]],
      lantern: [[f(.25, .45), low + .15], ...band, [f(.25, .5), f(.8, 1)]],
      crown: [[0, low], ...band, [wide * f(.55, .8), f(.75, .95)]]
    }[kind];
    const mood = any(Object.keys(MOODS));
    return {
      mood,
      color: shade(any(free())),
      design: {
        core: { form: r() < .25 ? "round" : "cut", sides: any([4, 5, 6, 6, 8]), profile: rows },
        eyes: {
          style: any(["slits", "slits", "round", "single"]),
          height: waist - .07,
          gap: f(.18, .27),
          width: f(.10, .14),
          tall: f(.022, .045),
          tilt: f(-.15, .3)
        },
        around: {
          form: any(["shards", "blades", "rings"]),
          count: Math.floor(f(2, 8)),
          size: f(.28, .7),
          reach: f(1.15, 1.35),
          height: f(-.3, .5)
        }
      }
    };
  }
  // The screens are dark, so a dark color is lifted until it can be seen, the same way the Personalize page does it.
  function lift(v, or) {
    if (typeof v !== "string" || !/^#[0-9a-f]{6}$/i.test(v)) return or;
    const c = [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
    const l = (Math.max(...c) + Math.min(...c)) / 2;
    if (l >= .6) return v.toLowerCase();
    const k = (1 - .6) / (1 - l);
    return "#" + c.map(x => Math.round(255 * (1 - (1 - x) * k)).toString(16).padStart(2, "0")).join("");
  }
  // ---- Temperament: a ready one by name, or an agent's own. Everything runs from 0 to 1. ----
  // energy: how often and how big it moves; curiosity: how much it looks around; warmth: how often its eyes come back to you
  // favorites: gestures it makes by itself; hello: when your pointer comes close; start and done: when work begins and ends
  const MOODS = {
    calm: {
      energy: .25,
      curiosity: .3,
      warmth: .6,
      favorites: ["nod", "tilt", "drift", "softblink", "look"],
      hello: "nod",
      start: "nod",
      done: "softblink"
    },
    curious: {
      energy: .6,
      curiosity: .95,
      warmth: .4,
      favorites: ["tilt", "look", "peer", "perk", "nod"],
      hello: "perk",
      start: "peer",
      done: "perk"
    },
    playful: {
      energy: .9,
      curiosity: .7,
      warmth: .7,
      favorites: ["hop", "wink", "wiggle", "spin", "tilt"],
      hello: "cheer",
      start: "hop",
      done: "cheer"
    },
    bold: {
      energy: .55,
      curiosity: .4,
      warmth: .35,
      favorites: ["squint", "nod", "shake", "peer", "stretch"],
      hello: "wink",
      start: "squint",
      done: "spin"
    }
  };
  const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  // Any temperament, kept inside the house rules. What is missing comes from the one it is like, or from calm.
  function temper(m) {
    if (has(MOODS, m)) return { name: m, ...MOODS[m] };
    const o = m && typeof m === "object" ? m : {};
    const base = MOODS[has(MOODS, o.like) ? o.like : "calm"];
    const g = (v, or) => has(GESTURES, v) ? v : or;
    const likes = [
      ...new Set((Array.isArray(o.favorites) ? o.favorites : []).filter(x => has(GESTURES, x)))
    ].slice(0, 6);
    return {
      name:
        typeof o.name === "string"
          ? o.name.replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 24) || "own"
          : "own",
      energy: num(o.energy, 0, 1, base.energy),
      curiosity: num(o.curiosity, 0, 1, base.curiosity),
      warmth: num(o.warmth, 0, 1, base.warmth),
      favorites: likes.length ? likes : base.favorites,
      hello: g(o.hello, base.hello),
      start: g(o.start, base.start),
      done: g(o.done, base.done)
    };
  }
  const S = Math.sin;
  const PI = Math.PI;
  const hold = (u, a = .2) => {
    const k = Math.min(1, Math.min(u, 1 - u) / a);
    return k * k * (3 - 2 * k);
  }; // in, stay, out
  // Each gesture: how many seconds, and what it does to the pose at u (0 to 1). All of them begin and end at rest.
  const GESTURES = {
    nod: [
      1.3,
      (p, u) => {
        p.rx += .24 * S(u * PI * 4) * hold(u, .3);
      }
    ],
    shake: [
      1.3,
      (p, u) => {
        p.ry += .34 * S(u * PI * 5) * hold(u, .3);
        p.brow -= .15 * hold(u);
      }
    ],
    tilt: [
      2.6,
      (p, u, o) => {
        const k = hold(u, .16);
        p.rz += .24 * o * k;
        p.gy += .4 * k;
        p.l += .35 * k;
        p.r += .35 * k;
      }
    ],
    look: [
      3.4,
      (p, u) => {
        const g = S(Math.min(1, u * 1.15) * PI * 2);
        const k = Math.max(-1, Math.min(1, g * 1.8));
        p.gx += k;
        p.ry += .30 * k;
      }
    ],
    peer: [
      2.4,
      (p, u) => {
        const k = hold(u, .22);
        p.z += .55 * k;
        p.rx += .12 * k;
        p.l -= .35 * k;
        p.r -= .35 * k;
      }
    ],
    perk: [
      1.3,
      (p, u) => {
        const k = hold(u, .14);
        p.y += .12 * k;
        p.sy += .05 * k;
        p.l += .6 * k;
        p.r += .6 * k;
      }
    ],
    wink: [
      1.1,
      (p, u, o) => {
        const k = hold(u, .22);
        p[o > 0 ? "r" : "l"] -= k;
        p.rz += .11 * o * k;
        p.gy += .2 * k;
      }
    ],
    hop: [
      1.2,
      (p, u) => {
        const k = Math.abs(S(u * PI * 2)) * (1 - .35 * u);
        p.y += .30 * k;
        p.sy += .10 * (k - .5) * hold(u, .1);
        p.smile += hold(u);
      }
    ],
    wiggle: [
      1.4,
      (p, u) => {
        p.rz += .17 * S(u * PI * 6) * hold(u, .25);
        p.smile += hold(u);
      }
    ],
    spin: [
      1.7,
      (p, u, o) => {
        const k = u * u * u * (u * (u * 6 - 15) + 10);
        p.ry += PI * 2 * o * k;
        p.y += .16 * S(u * PI);
      }
    ],
    cheer: [
      2.1,
      (p, u) => {
        p.smile += hold(u, .12);
        p.y += .26 * Math.abs(S(u * PI * 3)) * (1 - .4 * u);
        p.rz += .10 * S(u * PI * 6) * hold(u);
      }
    ],
    squint: [
      2.2,
      (p, u) => {
        const k = hold(u);
        p.l -= .5 * k;
        p.r -= .5 * k;
        p.brow += .22 * k;
        p.z += .2 * k;
      }
    ],
    stretch: [
      2,
      (p, u) => {
        const k = hold(u, .35);
        p.sy += .10 * k;
        p.rx -= .10 * k;
        p.l -= .6 * k;
        p.r -= .6 * k;
      }
    ],
    drift: [
      4,
      (p, u, o) => {
        const k = hold(u, .4);
        p.x += .14 * o * k;
        p.rz -= .07 * o * k;
        p.gx += .5 * o * k;
      }
    ],
    softblink: [
      1.6,
      (p, u) => {
        const k = hold(u, .4);
        p.l -= .92 * k;
        p.r -= .92 * k;
        p.rx += .05 * k;
      }
    ]
  };
  function pick(name, color) {
    const p = (window.StudioFigurePicks || {})[String(name).toLowerCase()];
    const mine = p && typeof p === "object" ? p : { shape: p };
    const auto = fresh(name);
    const known = Object.prototype.hasOwnProperty.call(LOOKS, mine.shape);
    return {
      look: mine.design && typeof mine.design === "object" ? mine.design : known ? mine.shape : auto.design,
      color: lift(mine.color, color || auto.color),
      mood: temper(
        has(MOODS, mine.mood) || mine.mood && typeof mine.mood === "object" ? mine.mood : auto.mood
      ),
      chosen: ! !(mine.design || known)
    };
  }
  function make(T, look, color, mood = "calm") {
    const custom = look && typeof look === "object";
    if (!custom && !Object.prototype.hasOwnProperty.call(LOOKS, look)) look = "gem";
    const group = new T.Group();
    const inner = new T.Group();
    const parts = [];
    group.add(inner);
    const all = {
      c: { value: new T.Color(color) },
      t: { value: 0 },
      lit: { value: 0 },
      open: { value: 1 },
      smile: { value: 0 },
      brow: { value: 0 },
      gaze: { value: new T.Vector2() },
      lids: { value: new T.Vector2(1, 1) },
      mid: { value: new T.Vector3() },
      size: { value: 1 },
      high: { value: 900 }
    };
    const add = (g, own, to, side, order) => {
      const uniforms = {
        ...all,
        kind: { value: 0 },
        faced: { value: 0 },
        eyes: { value: new T.Vector4() },
        mouth: { value: new T.Vector4() },
        tilt: { value: 0 },
        round: { value: 0 },
        ...own
      };
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          uniforms,
          vertexShader: VERT,
          fragmentShader: FRAG,
          side,
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor
        })
      );
      m.renderOrder = order;
      (to || inner).add(m);
      return m;
    };
    const grain = mulberry(custom ? 7 : look.length * 31 + look.charCodeAt(0));
    // at: a list of [point, normal, size, paleness]
    const dust = (at, to) => {
      const g = new T.BufferGeometry();
      const put = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
      put("position", at.flatMap(q => [q[0].x, q[0].y, q[0].z]), 3);
      put("normal", at.flatMap(q => [q[1].x, q[1].y, q[1].z]), 3);
      put("seed", at.flatMap(q => [grain(), q[2], q[3]]), 3);
      const m = new T.Points(
        g,
        new T.ShaderMaterial({
          uniforms: all,
          vertexShader: DUST,
          fragmentShader: SPECK,
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor
        })
      );
      m.onBeforeRender = r => {
        const to = r.getRenderTarget();
        all.high.value = to ? to.height : r.domElement.height;
        m.material.uniformsNeedUpdate = true;
      };
      m.renderOrder = 4.2;
      m.layers.enable(1);
      (to || inner).add(m);
    };
    const kit = {
      T,
      yaw: 0,
      lean: 0,
      // Dust all over a shape, evenly by area, with a brighter light on each corner
      sprinkle(g, to) {
        const src = g.index ? g.toNonIndexed() : g;
        const P = src.getAttribute("position");
        const N = src.getAttribute("normal");
        const v = [0, 1, 2].map(() => new T.Vector3());
        const sum = [];
        let area = 0;
        const u = new T.Vector3();
        const w = new T.Vector3();
        for (let i = 0; i < P.count; i += 3) {
          v.forEach((q, k) => q.fromBufferAttribute(P, i + k));
          area += u.subVectors(v[1], v[0]).cross(w.subVectors(v[2], v[0])).length() / 2;
          sum.push(area);
        }
        const at = [];
        const n = Math.min(3200, Math.max(46, Math.round(area * 230)));
        for (let k = 0; k < n; k++) {
          const x = grain() * area;
          let lo = 0;
          let hi = sum.length - 1;
          while (lo < hi) {
            const m = lo + hi >> 1;
            if (sum[m] < x) lo = m + 1;
            else hi = m;
          }
          let a = grain();
          let b = grain();
          if (a + b > 1) {
            a = 1 - a;
            b = 1 - b;
          }
          const mixed = A => {
            v.forEach((q, j) => q.fromBufferAttribute(A, lo * 3 + j));
            return v[0].clone().multiplyScalar(1 - a - b).addScaledVector(v[1], a).addScaledVector(v[2], b);
          };
          const big = grain();
          at.push([mixed(P), mixed(N).normalize(), .026 + .040 * big ** 4, grain() < .16 ? .75 : .12]);
        }
        const E = g.userData.line && g.userData.line.getAttribute("position"); // more of it gathers along the edges
        if (E)
          for (let i = 0; i < E.count; i += 2) {
            u.fromBufferAttribute(E, i);
            w.fromBufferAttribute(E, i + 1);
            const L = u.distanceTo(w);
            for (let k = 0; k < L * 26; k++) {
              const q = u.clone().lerp(w, grain());
              at.push([q, q.clone().normalize(), .022 + .034 * grain() ** 3, .45]);
            }
          }
        const grown = g.userData.nodes ? Math.min(.20, .07 + area * .012) : 0;
        for (const q of g.userData.nodes || []) at.push([q.clone(), q.clone().normalize(), grown, .55]);
        dust(at, to);
      },
      orbit(r, to) {
        dust(
          [...Array(150)].map(() => {
            const a = grain() * Math.PI * 2;
            const q = new T.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r);
            return [q, q.clone().normalize(), .024 + .05 * grain() ** 4, .4];
          }),
          to
        );
      },
      body(g, f, to) { // the far wall first, then the near one over it, then the dust
        kit.sprinkle(g, to);
        add(g, {}, to, T.BackSide, 3);
        add(
          g,
          f.eyes
            ? {
              faced: { value: 1 },
              eyes: { value: new T.Vector4(...f.eyes) },
              mouth: { value: new T.Vector4(...(f.mouth || [0, 0, 0, 0])) },
              tilt: { value: f.tilt || 0 },
              round: { value: f.round || 0 }
            }
            : {},
          to,
          T.FrontSide,
          f.eyes ? 4.5 : 4
        ); // the face goes on top, so nothing dims the eyes
      },
      glow(g, to, glow2) {
        add(g, { kind: { value: 1 } }, to, T.FrontSide, 5).layers.enable(1); // the Floor's own soft glow picks up layer 1
        if (glow2) add(glow2, { kind: { value: 2 } }, to, T.FrontSide, 5);
      },
      edge(g, w, to) {
        kit.glow(rods(T, g.userData.full, w), to, rods(T, g.userData.line, w * 4.5));
      },
      part(move) {
        const o = new T.Group();
        inner.add(o);
        parts.push([o, move]);
        return o;
      }
    };
    if (custom) own(kit, look);
    else LOOKS[look](kit);
    if (custom) look = "own";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seed = [...look].reduce((s, x) => s + x.charCodeAt(0), 0) % 17;
    const M = temper(mood);
    const every = 17 - 11 * M.energy;
    const look2 = 4.2 - 2.9 * M.curiosity;
    const large = .7 + .5 * M.energy;
    const luck = mulberry(
      [...look + JSON.stringify(M)].reduce((h, x) => Math.imul(h, 31) + x.charCodeAt(0) | 0, 7)
    );
    const eye = new T.Vector2();
    const aim = new T.Vector2();
    const body = new T.Vector2();
    const at = new T.Vector3();
    let turns = 0;
    let last = null;
    let now = 0;
    let act = null;
    let queue = null;
    let next = 2 + luck() * 4;
    let glance = 0;
    let seen = -99;
    let met = -99;
    let was = null;
    const play = name => {
      if (!has(GESTURES, name) || still.matches) return false;
      if (act) {
        queue = name;
        return true;
      }
      act = { name, from: now, way: luck() < .5 ? -1 : 1 }; // one at a time, so nothing snaps
      next = now + GESTURES[name][0] + every * (.6 + .8 * luck());
      return true;
    };
    return {
      group,
      look,
      mood: M,
      play,
      // Look at a point on the screen (x and y from -1 to 1). Call it when the pointer moves; it loses interest by itself.
      watch(cam, x, y) {
        group.getWorldPosition(at).project(cam);
        const dx = (x - at.x) * cam.aspect;
        const dy = y - at.y;
        const d = Math.hypot(dx, dy);
        aim.set(dx, dy).divideScalar(d + .22);
        seen = now;
        if (d < .17 && now - met > 9 && !act) {
          met = now;
          play(M.hello);
        }
      },
      tick(time, lit) {
        const t = still.matches ? 0 : time;
        const dt = last === null || still.matches ? 0 : Math.max(0, Math.min(.1, t - last));
        now = t;
        // Moving parts keep a clock of their own, so they speed up smoothly while working and never jump
        turns += dt * (1 + 1.6 * lit);
        last = t;
        const b = (t + seed) % 4.7;
        const wink = still.matches ? 9 : Math.min(Math.abs(b - .12), Math.abs((t + seed) % 13.3 - .55));
        const p = {
          x: 0,
          y: 0,
          z: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          sy: 0,
          gx: 0,
          gy: 0,
          l: 1,
          r: 1,
          smile: 0,
          brow: 0
        };
        if (still.matches) {
          eye.set(0, 0);
          body.set(0, 0);
          act = queue = null;
        } else {
          // Its own way of starting and finishing work
          if (was !== null && was < .5 && lit >= .5)
            play(M.start);
          else if (was !== null && was >= .5 && lit < .5) play(M.done);
          if (now - seen > 2.5 && now > glance) { // eyes hop from place to place, and come back to you often
            glance = now + look2 * (.45 + luck());
            if (lit > .5)
              aim.set((luck() - .5) * 1.1, -.75 + luck() * .3); // working: down at the table
            else if (luck() < .15 + .65 * M.warmth) aim.set(0, 0);
            else
              aim.set(
                (luck() * 2 - 1) * (.55 + .4 * M.curiosity),
                (luck() * 2 - 1) * (.4 + .3 * M.curiosity)
              );
          }
          if (!act && now > next)
            lit > .5
              ? play(luck() < .5 ? "nod" : "squint")
              : play(M.favorites[Math.floor(luck() * M.favorites.length)]);
          eye.lerp(aim, 1 - Math.exp(-dt * 17));
          body.lerp(aim, 1 - Math.exp(-dt * 3.2)); // the eyes go first, the body follows
          if (act) {
            const [d, f] = GESTURES[act.name];
            const u = (now - act.from) / d;
            if (u >= 1 || u < 0) {
              act = null;
              if (queue) {
                play(queue);
                queue = null;
              }
            } else f(p, u, act.way);
          }
        }
        was = lit;
        const big = act && act.name !== "spin" ? large : 1;
        all.t.value = t;
        all.lit.value = lit;
        all.open.value = Math.min(1, wink / .11);
        all.gaze.value.set(Math.max(-1, Math.min(1, eye.x + p.gx)), Math.max(-1, Math.min(1, eye.y + p.gy)));
        all.lids.value.set(Math.max(0, p.l), Math.max(0, p.r));
        all.smile.value = Math.min(1, p.smile);
        all.brow.value = p.brow;
        inner.rotation.set(
          .05 * Math.sin(t * .53 + seed) - .13 * body.y + p.rx * big,
          kit.yaw + .06 * Math.sin(t * .37 + seed) + .24 * body.x + p.ry * big,
          kit.lean + .035 * Math.sin(t * .61 + seed) + p.rz * big
        );
        inner.position.set(p.x * big, p.y * big, p.z * big);
        inner.scale.set(1 - p.sy * .5, 1 + p.sy, 1 - p.sy * .5);
        for (const [o, move] of parts) move(o, turns, lit);
        group.getWorldPosition(all.mid.value);
        all.size.value = group.scale.x;
      }
    };
  }
  window.StudioFigures = {
    make,
    pick,
    rules,
    temper,
    fresh,
    moods: Object.keys(MOODS),
    gestures: Object.keys(GESTURES),
    looks: Object.keys(LOOKS)
  };
})();
