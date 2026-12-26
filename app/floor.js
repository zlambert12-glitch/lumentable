// The studio floor, drawn with three.js: a dark room, a table, the team's figures around it, and the current project as a hologram.
// While a project is worked on, its hologram is taken apart and rebuilt. Work has six looks in shuffled order: weld, print,
// drones, blocks, arc and weave. The walls show lines of the project's own code, sent by builds.cjs.
// Loads after studio.js and before home.js.
(function () {
  "use strict";
  const stage = document.getElementById("stage");
  if (typeof THREE === "undefined" || !stage || typeof jump !== "function") return;
  const T = THREE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // A phone, upright or sideways, draws fewer pixels: it saves battery, and on a small sharp screen it looks the same.
  const pocket = matchMedia("(max-width:760px),(max-height:520px) and (pointer:coarse)").matches;
  const N = 8600;
  const lookOf = n => {
    const r = rooms.indexOf(n);
    return r > 0 ? ["planet", "gem", "city", "track", "rocket"][(r - 1) % 5] : "Studio";
  };

  const css = document.createElement("style");
  css.textContent = `
#stage>canvas:not(.table),
#stage #labels,
#stage #tracking,
#stage #sceneTitle,
#stage .hint,
#stage .reticle {
  display:none!important
}
#stage { background:#050914!important }
#stage canvas.table {
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  display:block;
  cursor:grab;
  filter:none;
  animation:none
}
#stage canvas.table:active { cursor:grabbing }
#stage .holo {
  position:absolute;
  left:50%;
  top:22px;
  transform:translateX(-50%);
  text-align:center;
  pointer-events:none;
  font-family:Bahnschrift,'Segoe UI Variable','Segoe UI',sans-serif;
  width:min(560px,80%)
}
#stage .holo b {
  display:block;
  font-size:27px;
  font-weight:500;
  letter-spacing:.3px;
  color:#eefaff;
  text-shadow:0 0 26px var(--c)
}
#stage .holo span { display:block; margin-top:5px; font-size:15px; line-height:1.4; color:#9fbad6 }
#stage .holo.in { animation:holoin .8s cubic-bezier(.2,.8,.2,1) }
@keyframes holoin {
  from { opacity:0; transform:translate(-50%,10px) }
}
#stage .seat {
  position:absolute;
  left:0;
  top:0;
  transform:translate(-50%,-50%);
  background:none;
  border:0;
  color:#dff1ff;
  font:500 16px Bahnschrift,'Segoe UI',sans-serif;
  text-align:center;
  cursor:pointer;
  padding:4px 10px;
  box-shadow:none
}
#stage .seat { white-space:nowrap; text-shadow:0 0 8px #030812,0 0 4px #030812 }
#stage .seat small { display:block; font-size:12.5px; color:#a3bfd9 }
#stage .seat:hover { text-shadow:0 0 14px var(--c) }
#stage .seat.live small { color:var(--c) }
#stage .picks {
  position:absolute;
  left:50%;
  bottom:16px;
  transform:translateX(-50%);
  display:flex;
  gap:4px;
  align-items:flex-end;
  max-width:calc(100% - 190px)
}
#stage .picks button {
  position:relative;
  width:34px;
  height:34px;
  border:0;
  background:none;
  box-shadow:none;
  cursor:pointer;
  padding:0
}
#stage .picks button.set {
  width:auto;
  padding:0 9px;
  font:400 12.5px Bahnschrift,'Segoe UI',sans-serif;
  letter-spacing:.5px;
  color:#8fb3d2;
  white-space:nowrap
}
#stage .picks button.set:hover { color:#fff; text-shadow:0 0 14px #43e8ff }
#stage .picks button.set:before { display:none }
#stage .picks button:before {
  content:"";
  position:absolute;
  left:50%;
  top:50%;
  width:10px;
  height:10px;
  margin:-5px;
  border-radius:50%;
  background:var(--c);
  box-shadow:0 0 12px var(--c);
  transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s
}
#stage .picks i { width:1px; height:18px; margin:8px 8px; background:#43608a }
#stage .picks button:hover:before { transform:scale(1.35) }
#stage .picks button.on:before {
  transform:scale(1.5);
  box-shadow:0 0 0 4px #050914,0 0 0 5.5px var(--c),0 0 22px var(--c)
}
#stage .picks button span {
  position:absolute;
  left:50%;
  bottom:36px;
  transform:translate(-50%,6px);
  white-space:nowrap;
  font:500 13px Bahnschrift,'Segoe UI',sans-serif;
  color:#e8f6ff;
  background:#081224ee;
  border:1px solid var(--c);
  border-radius:20px;
  padding:4px 11px;
  opacity:0;
  pointer-events:none;
  transition:opacity .2s,transform .2s;
  z-index:3
}
#stage .picks button:hover span,#stage .picks button:focus-visible span {
  opacity:1;
  transform:translate(-50%,0)
}
/* what an agent says, beside them */
#stage .words {
  position:absolute;
  z-index:2;
  display:block;
  text-align:left;
  padding:0 4px 6px 18px;
  background:radial-gradient(ellipse 62% 62% at 50% 50%,#030812d9 30%,#03081200 100%);
  border:0;
  border-radius:0;
  box-shadow:none;
  cursor:pointer;
  color:#f4fffe;
  pointer-events:auto
}
#stage .words.left { text-align:right; padding:0 18px 6px 4px }
#stage .words[hidden],#stage .thread[hidden] { display:none }
#stage>canvas.thread:not([hidden]) { display:block!important; filter:none; animation:none }
#stage .words,#stage .thread { transition:none!important }
#stage .thread { position:absolute; z-index:2; pointer-events:none }
#stage .words .who { display:flex; align-items:center; gap:11px; height:18px; color:var(--c) }
#stage .words.left .who { flex-direction:row-reverse }
#stage .words .who b { font:400 12.5px Bahnschrift,sans-serif; letter-spacing:.4px }
#stage .words .say {
  display:block;
  margin-top:9px;
  font:400 17px/1.45 'Segoe UI Variable','Segoe UI',sans-serif;
  text-shadow:0 0 16px color-mix(in srgb,var(--c) 45%,transparent),0 1px 6px #000,0 0 3px #000;
  overflow-wrap:anywhere
}
#stage .words .rest { visibility:hidden }
#stage .words em {
  display:inline-block;
  width:2px;
  height:1em;
  margin:0 -4px 0 2px;
  vertical-align:-.14em;
  background:#fff;
  box-shadow:0 0 8px #fff,0 0 16px var(--c)
}
#stage .words .wave { display:flex; align-items:center; gap:2.4px; opacity:0; transition:opacity .4s }
#stage .words.on .wave { opacity:1 }
#stage .words .wave u {
  width:1.6px;
  height:var(--h);
  border-radius:1px;
  background:var(--c);
  animation:talk .62s ease-in-out infinite alternate
}
@keyframes talk {
  from { transform:scaleY(.25) }
}
#stage .words:hover .say { color:#fff }
#stage .words:focus-visible { outline:1px solid var(--c) }
@media(prefers-reduced-motion:reduce) {
  #stage .words .wave u { animation:none }
}
/* Tasks and messages live in a drawer on every screen. Open, it moves the page over instead of covering it. */
@media(min-width:900px) {
  body.tuck #agents,
  body.tuck main>.row,
  body.tuck #team,
  body.tuck #rail .eyebrow:has(+#team),
  body.tuck #rail>button[data-a=addproject],
  body.tuck main>.sub,
  body.tuck>main>footer,
  body.floor-on #stage .tools {
    display:none!important
  }
  body.tuck { --drawer:min(410px,92vw) }
  body.tuck main {
    transition:padding-right .45s cubic-bezier(.2,.8,.2,1);
    padding-top:14px!important;
    padding-bottom:14px!important
  }
  body.tuck.floor-dock main { padding-right:calc(var(--drawer) + 16px)!important }
  body.tuck #layout { --height:calc(100dvh - var(--bar,62px) - 28px)!important; margin-top:0!important }
  body.tuck #floorPanel { grid-column:2/-1!important }
  body.floor-on #floorPanel {
    background:none!important;
    border-color:transparent!important;
    box-shadow:none!important
  }
  body.floor-on #stage { border-radius:18px; overflow:hidden }
  body.floor-on #cmd { background:none!important; border:0!important }
  body.tuck #dock {
    position:fixed!important;
    right:0;
    top:var(--bar,62px);
    bottom:0;
    width:var(--drawer)!important;
    height:auto!important;
    max-height:none!important;
    margin:0!important;
    z-index:41;
    border-width:0 0 0 1px!important;
    border-radius:0!important;
    background:#060b15!important;
    transform:translateX(105%);
    visibility:hidden;
    transition:transform .45s cubic-bezier(.2,.8,.2,1),visibility .45s
  }
  body.tuck.floor-dock #dock { transform:none; visibility:visible }
  header>.badge { margin-left:14px; font-weight:400 }
  header>button.primary {
    margin-left:10px;
    padding:9px 18px;
    border-radius:20px;
    color:#04101d!important;
    background:#6df0ff!important
  }
  header>button.primary:hover { color:#04101d!important; text-shadow:none }
}
#switch { display:flex!important; gap:6px }
#switch>button { flex:1 }
#dockHide {
  flex:0 0 auto!important;
  width:auto!important;
  border:0!important;
  background:none!important;
  box-shadow:none!important;
  color:#8fb0cf;
  font:500 14px Bahnschrift,'Segoe UI',sans-serif;
  padding:8px 6px 8px 14px!important;
  cursor:pointer
}
#dockHide:hover { color:#dffbff; text-shadow:0 0 14px #43e8ff }
@media(max-width:899px) {
  #dockHide { display:none }
}
#floorEdge {
  display:none;
  position:fixed;
  right:0;
  top:50%;
  transform:translateY(-50%);
  z-index:42;
  width:20px;
  height:84px;
  padding:0;
  place-items:center;
  border:1px solid #43e8ff55;
  border-right:0;
  border-radius:12px 0 0 12px;
  background:#0a1526e6;
  color:#9ff1ff;
  font:18px/1 'Segoe UI',sans-serif;
  cursor:pointer;
  transition:right .45s cubic-bezier(.2,.8,.2,1)
}
@media(min-width:900px) {
  body.tuck #floorEdge { display:grid }
  body.tuck.floor-dock #floorEdge { right:var(--drawer) }
}
/* the run bar sits at the top, so the project name moves below it */
#stage:has(#runbar:not([hidden])) .holo { top:68px }
#stage .holo.building span {
  color:var(--c);
  text-shadow:0 0 14px color-mix(in srgb,var(--c) 60%,transparent)
}
#stage .picks button.building:after {
  content:"";
  position:absolute;
  left:50%;
  top:50%;
  width:18px;
  height:18px;
  margin:-10px;
  border-radius:50%;
  border:1.5px solid transparent;
  border-top-color:var(--c);
  border-right-color:var(--c);
  animation:pickspin 1.1s linear infinite
}
@keyframes pickspin {
  to { transform:rotate(360deg) }
}
@media(prefers-reduced-motion:reduce) {
  #stage .picks button.building:after { animation:none; border-color:var(--c) }
  body.tuck #dock,body.tuck main,#floorEdge { transition:none }
  #stage .holo.in { animation:none }
}
`;
  document.head.append(css);

  const canvas = document.createElement("canvas");
  canvas.className = "table";
  canvas.setAttribute("aria-label", "The studio table. The current project floats in the middle.");
  const title = document.createElement("div");
  title.className = "holo";
  const picks = document.createElement("div");
  picks.className = "picks";
  stage.append(canvas, title, picks);
  let gl;
  try {
    gl = new T.WebGLRenderer({ canvas, antialias: true });
  } catch {
    canvas.remove();
    title.remove();
    picks.remove();
    css.remove();
    return;
  }
  gl.setClearColor(0x050914, 1);
  gl.setPixelRatio(Math.min(pocket ? 1.5 : 2, Math.max(1.25, devicePixelRatio || 1)));
  const S = new T.Scene();
  const cam = new T.PerspectiveCamera(36, 1, .1, 200);
  S.fog = new T.Fog(0x050914, 17, 42);
  const glowMap = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, "#fff");
    f.addColorStop(.22, "rgba(255,255,255,.75)");
    f.addColorStop(.5, "rgba(255,255,255,.14)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const add = (geo, color, o, extra) => {
    const m = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: o,
        depthWrite: false,
        blending: T.AdditiveBlending,
        ...extra
      })
    );
    S.add(m);
    return m;
  };
  const dots = (n, size, o) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3));
    return new T.Points(
      g,
      new T.PointsMaterial({
        map: glowMap,
        size,
        vertexColors: true,
        transparent: true,
        opacity: o,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    );
  };

  // ---- The room, the floor and the table. Lines are drawn by shader, so they stay sharp at any size. ----
  const flat = m => {
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const colorOne = tints[0];
  const colorTwo = tints[1];
  const light = {
    tint: { value: new T.Color("#58caff") },
    t: { value: 0 },
    tintOne: { value: new T.Color(colorOne) },
    tintTwo: { value: new T.Color(colorTwo) },
    cl: { value: 0 },
    sl: { value: 0 },
    g: { value: 0 },
    code: { value: null },
    was: { value: null },
    sw: { value: 1 },
    flow: { value: 0 },
    b: { value: 0 },
    res: { value: new T.Vector2(1, 1) },
    quiet: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 1, 1)) }
  };
  const GL = `
uniform vec3 tint, tintOne, tintTwo;
uniform float t, cl, sl, g, flow, b, sw;
uniform sampler2D code, was;
uniform vec2 res;
uniform vec4 quiet[3];
varying vec3 w, n;
const float TAU = 6.2831853;
float ln(float d, float wd) {
  float f = fwidth(d);
  return (1.-smoothstep(wd, wd+f*1.5, abs(d)))*min(1., (wd*2.+f)/(f*2.));
}
float arc(float a, float c, float h) {
  float d = abs(mod(a-c+TAU*.5, TAU)-TAU*.5);
  return 1.-smoothstep(h*.55, h, d);
}
`;
  const draw = (geo, frag, o) => {
    const m = new T.Mesh(
      geo,
      new T.ShaderMaterial({ uniforms: light, extensions: { derivatives: true }, vertexShader: `
varying vec3 w, n;
void main() {
  vec4 q = modelMatrix*vec4(position, 1.);
  w = q.xyz;
  n = normalize(mat3(modelMatrix)*normal);
  gl_Position = projectionMatrix*viewMatrix*q;
}
`, fragmentShader: GL + frag, ...o })
    );
    S.add(m);
    return m;
  };
  // Floor: polished and dark, one inlaid ring, seams that fade out, and light falling from the table and the team.
  const SEATS = [[-4.9, -1.2], [4.9, -1.2]];
  const FLOW =
    `
float h1(float q) {
  return fract(sin(q*78.233)*43758.5453);
}
float hn(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  f = f*f*(3.-2.*f);
  float n = dot(i, vec2(1., 57.));
  return mix(mix(h1(n), h1(n+1.), f.x), mix(h1(n+57.), h1(n+58.), f.x), f.y);
}
` +
      // x: across the strands, y: along them, z: how tightly they are packed here
      `
vec3 field(vec2 p) {
  vec2 pc = p-vec2(-4.9, -1.2), ps = p-vec2(4.9, -1.2);
  float a = atan(p.y, p.x), c = atan(pc.y, pc.x), d = atan(ps.y, ps.x);
  float r2 = dot(p, p), c2 = max(.4, dot(pc, pc)), s2 = max(.4, dot(ps, ps));
  float psi = a-.25*(c+d), phi = -.5*log(r2)+.125*(log(c2)+log(s2));
  vec2 g = p/r2-.25*(pc/c2+ps/s2);
  return vec3(psi, phi, length(g));
}
` +
      `
vec3 mood(vec2 p) {
  float c = exp(-max(0., length(p-vec2(-4.9, -1.2))-1.2)*.62), d = exp(-max(0., length(p-vec2(4.9, -1.2))-1.2)*.62);
  return mix(mix(tint, tintOne, c), tintTwo, d);
}
`;
  const WAY = [
    , // three ways for the light to travel
    { n: 96, tw: 0, warp: 0 },
    { n: 72, tw: 0, warp: 1 },
    { n: 80, tw: .85, warp: 0 }
  ][1];
  // One path of light for the whole room. U runs along it: 0 at the table's foot, 1 at the rim where floor and wall meet,
  // above 1 up the wall, below 0 up the table's base. Every part of the room reads the same path, so light that comes
  // down the code reaches the rim, flashes there, runs over the floor and climbs into the table.
  const R0 = 3.3;
  const RW = 21.9;
  const WAY2 = { n: 26, tw: .10 };
  const PATH = `const float R0=${R0.toFixed(2)},RW=${RW.toFixed(2)},NT=${WAY2.n}.;const vec3 base=vec3(.0196,.0353,.0784);
    float hh(float q){return fract(sin(q*78.233)*43758.5453);}float sq(float x){return x*x;}
    float ease(float a,float b,float x){return smoothstep(a,b,x);}
    // x: angle from the nearest cable, y: its trunk, z: its branch, w: angle from the trunk's middle, in trunk widths
    vec4 path(float a,float u){float c=(a+${WAY2.tw.toFixed(2)}*u*(1.6-.6*u))/TAU*NT,id=mod(floor(c),NT),o=fract(c)-.5,o0=o,leaf=0.;
      leaf=step(0.,o)*2.;o=abs(o)-.25*ease(.04,.30,u);leaf+=step(0.,o);o=abs(o)-.125*ease(.30,.68,u);return vec4(o/NT*TAU,id,leaf,o0);}
    float headOf(float id){float x=fract(t*.105+hh(id+3.));return 1.75-2.35*x;}
    // Light on its way in: a sharp head and a long tail behind it
    float lightIn(float U,float H){return step(H,U)*exp(-(U-H)*5.);}
    float spark(float U,float H,float s){return exp(-sq((U-H)*s));}
    float rimHit(float H){return step(H,1.)*exp(-(1.-H)*5.);}
    float wake2(vec2 p){return 1.+.5*b+.6*cl*exp(-length(p-vec2(-4.9,-1.2))*.4)+.6*sl*exp(-length(p-vec2(4.9,-1.2))*.4);}
    vec3 mood(vec2 p){float c=exp(-max(0.,length(p-vec2(-4.9,-1.2))-1.2)*.55),d=exp(-max(0.,length(p-vec2(4.9,-1.2))-1.2)*.55);return mix(mix(tint,tintOne,c),tintTwo,d);}
    vec3 cable(vec4 q,float U,float rad,float wd,float fw,vec3 k,float awake){float d=q.x*rad,ad=abs(d),X=clamp(d/wd,-1.,1.),H=headOf(q.y),h=hh(q.y*4.+q.z),det=smoothstep(.9,.3,fw/wd);
      float cov=(1.-smoothstep(wd-fw*.4,wd+fw*.6,ad))*min(1.,(wd*2.+fw)/(fw*2.)),dome=sqrt(max(0.,1.-X*X)),core=exp(-X*X*14.),pl=lightIn(U,H)*awake,hd=spark(U,H,26.)*awake;
      float a=U*150.+h*9.,tw=exp(-sq((X-.6*sin(a))/.2))+exp(-sq((X+.6*sin(a))/.2));
      vec3 c=k*(.10+.16*dome+.42*core+.12*tw*det)+vec3(.75,.88,1.)*exp(-sq((X+.5)/.14))*.16*det;
      c+=(mix(k,vec3(1.),.55)*core*2.6+k*dome*.9)*pl+mix(k,vec3(1.),.8)*(core+.4*dome)*hd*2.4;
      return c*cov*(.7+.3*h)+k*exp(-d*d/(wd*wd*11.+fw*fw))*(.045+.55*pl+.9*hd);}`;
  // The floor: dark glass tiles. Light starts at the rim, runs along the seams, turns onto the four main lanes and reaches the table.
  const SEAMS = PATH + `const float G=2.2,LANE=4.4,RING=5.1;
    float headT(float id){return 1.8-2.5*fract(t*.10+hh(id));}
    // one family of seams: q.x along the seam, q.y across it
    vec4 seam(vec2 q,float fam){float j=floor(q.y/G+.5),z=abs(j)*G,s=step(0.,q.x),lane=step(z,LANE+.1),inn=lane>.5?sqrt(max(0.,RING*RING-z*z)):LANE,out1=sqrt(max(.01,RW*RW-z*z)),U=(abs(q.x)-inn)/max(.5,out1-inn),id=j*2.+s+fam;float go=max(lane,step(.3,hh(id+.5)));return vec4(q.y-j*G,U,headT(id),go);}
    vec3 seamLight(vec4 q,float fw,vec3 k,float aw){float d=abs(q.x),wd=.020,cov=(1.-smoothstep(wd-fw*.4,wd+fw*.7,d))*min(1.,(wd*2.+fw)/(fw*2.)),on=step(0.,q.y)*q.w,pl=lightIn(q.y,q.z)*on*aw,hd=spark(q.y,q.z,30.)*on*aw,far=min(1.,.05/max(fw,.001));
      return k*cov*(.34+2.4*pl)+vec3(1.)*cov*(pl*pl*1.6+hd*2.)+k*exp(-d*d/(.018+fw*fw))*(.05+.75*pl+1.1*hd)*far+k*exp(-d*1.9)*.10*pl;}
    float seamHit(vec4 q,float wide){return rimHit(q.z)*q.w*exp(-q.x*q.x*wide);}`;
  // The deck under the light. 1: machined plates that follow the cables. 2: deep glass over a honeycomb.
  const DECK = SEAMS + `
    float hexd(vec2 p,out vec2 id){vec2 s=vec2(1.,1.7320508),h=s*.5,a=mod(p,s)-h,b=mod(p-h,s)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;id=p-g;g=abs(g);return .5-max(dot(g,normalize(s)),g.x);}
    float thin(float d,float wd,float fw){return (1.-smoothstep(wd,wd+fw*1.2,abs(d)))*min(1.,(wd*2.+fw)/(fw*2.2));}
    vec3 deck(vec2 p,float r,float a,float U,vec3 v,vec3 k,vec4 q,float fw){float fr=fwidth(r)*.8,sw=${WAY2.tw.toFixed(2)}*U*(1.6-.6*U),fx=max(fw,fr);
      vec2 pc=p-vec2(-4.9,-1.2),ps=p-vec2(4.9,-1.2);vec3 pool=tintOne*exp(-length(pc)*.42)*(.5+.4*cl)+tintTwo*exp(-length(ps)*.42)*(.5+.4*sl)+tint*(.55*exp(-max(0.,r-3.2)*.42)+.42*exp(-max(0.,RW-r)*.22));
      float fres=pow(1.-max(0.,v.y),3.);
      float e[6];e[0]=3.3;e[1]=5.0;e[2]=7.6;e[3]=11.2;e[4]=15.8;e[5]=RW;float lo=0.,hi=RW,n=0.;for(int i=0;i<5;i++){if(r>=e[i]&&r<e[i+1]){lo=e[i];hi=e[i+1];n=float(i);}}
      float parts=NT*(n<1.?.5:n<3.?1.:2.),c=(a+sw)/TAU*parts+.5*step(.5,mod(n,2.)),id=mod(floor(c),parts),o=(fract(c)-.5),side=(.5-abs(o))/parts*TAU*r,near=min(r-lo,hi-r),h=hh(id*3.1+n*17.),h2=hh(id*7.7+n*5.);
      float d=min(side,near);
      // brushed metal: fine grain across the plate, each plate turned a little so it catches the light its own way
      float gr=hh(floor(r*46.)+id*13.)*.5+hh(floor(r*17.)+id*3.)*.5,fine=min(1.,.02/fr);vec3 c0=vec3(.030,.044,.074)*(.62+.85*h)*(1.+(gr-.5)*.42*fine);
      c0+=pool*(.085+.11*h2)+mix(tint,vec3(.7,.85,1.),.4)*fres*(.10+.34*h2*h);
      // some plates carry a honeycomb, some a row of fine vents
      vec2 hid;float hx=hexd(p*3.2,hid)/3.2,hin=smoothstep(.16,.22,d);if(h>.68)c0+=k*thin(hx,.006,fx)*.17*hin+k*step(.88,hh(dot(hid,vec2(3.1,7.3))))*.09*hin*(.5+.5*sin(t*.7+hid.x*3.));
      else if(h<.26){float vx=fract(r*3.)-.5,inb=step(abs(o),.27)*step(.34,near);c0*=1.-.55*inb*smoothstep(.12+fr*3.,.12,abs(vx));c0+=k*thin((abs(vx)-.13)/3.,.004,fr)*.22*inb;}
      // seam: a dark gap, a lit bevel, and an engraved line inside each plate
      c0*=smoothstep(.012,.012+fx*1.5+.012,d);c0+=mix(k,vec3(.75,.88,1.),.45)*thin(d-.045,.007,fx)*(.20+.30*h2)+k*thin(d-.15,.004,fx)*.15;
      // corner studs and small index marks along the ring
      vec2 st=vec2(side,near)-.27;c0+=mix(k,vec3(1.),.4)*(1.-smoothstep(.028,.028+fx*1.2,length(st)))*.42;
      float mk=fract((a+sw)/TAU*NT*16.)-.5;c0+=k*step(abs(mk),.16)*step(.055,near)*step(near,.115)*step(r-lo,.12)*.32*min(1.,.03/fr);
      // each cable lies in its own channel
      float ch=abs(q.x)*r,cw=.075+.0042*r;
      return c0;}
    // The team's own line: three strands from each station straight into the table
    vec3 link(vec2 p,vec2 s,vec3 k,float on,float fw){vec2 d=normalize(-s),q=p-s;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),L=length(s)-R0,u=(x-1.3)/(L-1.3);if(u<-.05||u>1.05)return vec3(0.);float g=0.,b0=smoothstep(0.,.06,u)*smoothstep(1.05,.9,u);
      vec3 c=vec3(0.);for(int i=-1;i<2;i++){float yy=y-float(i)*.13,run1=fract(u*.55-t*(.22+.05*float(i))+float(i)*.37);c+=k*(thin(yy,.016,fw)*(.45+(1.6+1.2*on)*pow(run1,7.))+exp(-yy*yy*160.)*(.10+.5*pow(run1,7.)));}return c*b0;}`;
  const ground = flat(draw(new T.PlaneGeometry(60, 60, 1, 1), DECK + `
    void main(){vec2 p=w.xz;float r=length(p),a=atan(p.y,p.x),U=(r-R0)/(RW-R0);vec3 v=normalize(cameraPosition-w),k=mood(p);vec2 tg=vec2(-p.y,p.x)/max(r,.01);float fw=(abs(dot(dFdx(p),tg))+abs(dot(dFdy(p),tg)))*.75;
      vec4 q=path(a,U);float aw=wake2(p),H=headOf(q.y),pd0=min(length(p-vec2(-4.9,-1.2)),length(p-vec2(4.9,-1.2)));vec3 c=deck(p,r,a,U,v,k,q,fw);
      c=mix(vec3(.010,.017,.034),c,0.3);c+=mood(p)*(.03*exp(-pd0*.35));
      float n2=NT*8.,c2=(a+${WAY2.tw.toFixed(2)}*U*(1.6-.6*U))/TAU*n2,i2=mod(floor(c2),n2),d2=abs(fract(c2)-.5)/n2*TAU*r,l2=(1.-smoothstep(.004,.004+fw*1.2,d2))*min(1.,(.008+fw)/(fw*2.2)),H2=headOf(i2+40.);
      c+=link(p,vec2(-4.9,-1.2),tintOne,cl,fw)+link(p,vec2(4.9,-1.2),tintTwo,sl,fw);
      
      // the rim: a steady line of light that flares where a cable takes its light
      float hit=rimHit(H)*exp(-q.w*q.w*9.),e=RW-r;c+=mix(tint,vec3(1.),.3)*(exp(-e*e*30.)*(.55+2.4*hit)+exp(-max(0.,e)*.55)*(.07+.55*hit))*step(0.,e);
      vec2 pc=p-vec2(-4.9,-1.2),ps=p-vec2(4.9,-1.2);float pd=min(length(pc),length(ps));c*=smoothstep(1.50,1.78,pd)*.65+.35;
      gl_FragColor=vec4(c,1.);}`));
  // ---- The currents. Light leaves the rim where a cable from the wall meets it, runs over the floor and gathers in the
  // base of the nearest AI, turning from the room's color into that AI's own on the way. SEATS holds one entry per AI. ----
  {
    const NT = WAY2.n;
    const trunkAt = a => {
      const TAU = Math.PI * 2;
      const c = (a + WAY2.tw) / TAU * NT;
      return ((Math.floor(c) % NT) + NT) % NT;
    };
    const near = a => {
      let best = 0;
      let far = 9;
      SEATS.forEach(([x, z], i) => {
        const d = Math.abs(Math.atan2(Math.sin(a - Math.atan2(z, x)), Math.cos(a - Math.atan2(z, x))));
        if (d < far) {
          far = d;
          best = i;
        }
      });
      return best;
    };
    const lanes = 0;
    // one path from the rim (u = 0) into a base (u = 1); at: rim angle, seat, spread, seed
    const WAYS = `attribute vec4 at;attribute float off;uniform float t,cl,sl,b;uniform vec3 tint,tintOne,tintTwo;varying vec4 col;const float TAU=6.2831853;
      float hh(float q){return fract(sin(q*78.233)*43758.5453);}
      vec2 seatOf(float i){return i<.5?vec2(${SEATS[0].map(n => n.toFixed(2))}):vec2(${SEATS[1].map(n => n.toFixed(2))});}
      vec3 way(vec4 q,float u){vec2 S=seatOf(q.y);float a=q.x,out1=atan(S.y,S.x),d=atan(sin(a-out1),cos(a-out1)),e=out1+d*1.62+.5*(hh(q.w*3.7)-.5),side=S.x<0.?-1.:1.;
        vec2 P0=vec2(cos(a),sin(a))*21.7,P1=vec2(cos(a+.16*side*0.+d*.10),sin(a+d*.10))*12.5,P2=S+vec2(cos(e+.55*side),sin(e+.55*side))*5.2,P3=S+vec2(cos(e+1.25*side),sin(e+1.25*side))*1.52;
        float v=1.-u;vec2 p=P0*v*v*v+P1*3.*v*v*u+P2*3.*v*u*u+P3*u*u*u,g=normalize(-3.*P0*v*v+3.*P1*(v*v-2.*v*u)+3.*P2*(2.*v*u-u*u)+3.*P3*u*u+vec2(.0001)),m=vec2(-g.y,g.x);
        // threads wander and cross inside their current, tightest where they gather
        float w0=.55*sin(3.1416*u);
        p+=m*w0*(q.z*1.2+.35*sin(u*9.+q.w*6.28+t*.22)+.22*sin(u*19.-q.w*9.+t*.31));
        // the table stands in the way: flow around it
        float r=length(p),R=3.75;p*=pow(pow(r,10.)+pow(R,10.),.1)/max(r,.01);
        float y=.035+.16*sin(3.1416*u)*hh(q.w*7.+1.)*1.6+.13*smoothstep(.93,1.,u);return vec3(p.x,y,p.y);}
      float headOf(float id){return 1.75-2.35*fract(t*.105+hh(id+3.));}
      vec3 hueAt(float s,float u){vec3 own=s<.5?tintOne:tintTwo;return mix(tint,own,smoothstep(.22,.74,u));}
      float pulse(float id,float u){float U=1.-u,H=headOf(id);return step(H,U)*exp(-(U-H)*5.)*step(H,1.);}
      float up(float s){return 1.4+.8*(s<.5?cl:sl)+.3*b;}`;
    const mat = (vert, frag) => new T.ShaderMaterial({
      uniforms: light,
      vertexShader: WAYS + vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    let seed = 11;
    const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const TAU = Math.PI * 2;
    const start = () => {
      if (!lanes) {
        const a = rn() * TAU;
        return [a, near(a), (rn() - .5) * 2, rn()];
      }
      const n = lanes;
      const k = Math.floor(rn() * n);
      const a = ((k + .5 + (rn() - .5) * (.82)) / n) * TAU;
      return [a, near((k + .5) / n * TAU), (rn() + rn() - 1), rn()];
    };
    // threads: fine continuous lines, the quiet layer
    const count = 420;
    const cut = 64;
    const at = [];
    const off = [];
    const idx = [];
    for (let i = 0; i < count; i++) {
      const q = start();
      for (let j = 0; j <= cut; j++) {
        at.push(...q);
        off.push(j / cut);
        if (j < cut) idx.push(i * (cut + 1) + j, i * (cut + 1) + j + 1);
      }
    }
    const geo = (A, O) => {
      const g = new T.BufferGeometry();
      g.setAttribute("at", new T.Float32BufferAttribute(A, 4));
      g.setAttribute("off", new T.Float32BufferAttribute(O, 1));
      g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(O.length * 3), 3));
      return g;
    };
    const trunk = `float id=mod(floor((at.x+${WAY2.tw.toFixed(2)})/TAU*${NT}.),${NT}.);`;
    {
      const g = geo(at, off);
      g.setIndex(idx);
      const m = new T.LineSegments(g, mat(`
void main() {
  float u = off;
  ${trunk}vec3 p = way(at, u);
  float pl = pulse(id, u), h = hh(at.w*31.);
  vec3 k = hueAt(at.y, u);
  col = vec4(mix(k, vec3(1.), .35*pl), .040*(.35+1.3*h*h)*(1.+6.*pl)*(1.7-1.0*smoothstep(.05, .6, u))*smoothstep(0., .03, u)*up(at.y));
  gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}
`, `
varying vec4 col;
void main() {
  gl_FragColor = vec4(col.rgb*col.a, 1.);
}
`));
      m.frustumCulled = false;
      S.add(m);
    }
    // particles: grains of light with a short tail, each at its own pace
    const N = 30000;
    const A = [];
    const O = [];
    for (let i = 0; i < N; i++) {
      A.push(...start());
      O.push(rn());
    }
    {
      const m = new T.Points(geo(A, O), mat(`
uniform vec2 res;
void main() {
  ${trunk}float h = hh(at.w*17.+off*5.), u = fract(off+t*(.030+.035*h));
  u = pow(u, .86);
  vec3 p = way(at, u);
  float pl = pulse(id, u), big = step(.93, h);
  vec3 k = hueAt(at.y, u);
  col = vec4(mix(k, vec3(1.), .10+.34*pl+.18*big), (.46+1.3*pl+.5*big)*(.45+.75*hh(at.w*3.+off))*smoothstep(0., .05, u)*smoothstep(1., .97, u)*(1.75-1.25*smoothstep(.05, .62, u))*(1.-.45*smoothstep(.72, .97, u))*up(at.y));
  vec4 e = viewMatrix*vec4(p, 1.);
  gl_Position = projectionMatrix*e;
  gl_PointSize = clamp(res.y*(.030+.026*big+.024*pl)*(.6+.8*h)/-e.z*2.1, 2.2, 20.);
}
`, `
varying vec4 col;
void main() {
  float d = length(gl_PointCoord-.5)*2.;
  float a = exp(-d*d*7.)+.25*exp(-d*d*2.2)*(1.-d);
  gl_FragColor = vec4(col.rgb*col.a*max(0., a), 1.);
}
`));
      m.frustumCulled = false;
      S.add(m);
      m.layers.enable(1);
    }
    // From each AI the dust, now in its color, runs under the table, circles in and rises into the tabletop, turning back into the room's light.
    {
      const N2 = 12000;
      const A2 = [];
      const O2 = [];
      for (let i = 0; i < N2; i++) {
        A2.push(rn(), i % 2, (rn() - .5) * 2, rn());
        O2.push(rn());
      }
      const m = new T.Points(geo(A2, O2), mat(`
uniform vec2 res;
void main() {
  float h = hh(at.w*17.+off*5.), u = fract(off+t*(.028+.03*h));
  vec2 S = seatOf(at.y);
  float side = S.x<0.?-1.:1., a0 = atan(S.y, S.x), L = length(S);
  float r = mix(4.05, .75, pow(smoothstep(.04, 1., u), .8))+.55*(hh(at.w*5.)-.5)*(1.-u*.6), a = a0+at.z*(.55+1.75*smoothstep(.02, .4, u))-side*(u*4.6+.25*sin(u*7.+at.w*6.));
  vec2 q = vec2(cos(a), sin(a))*r, s0 = S*(1.-1.55/L)+vec2(-S.y, S.x)/L*at.z*1.1;
  q = mix(s0, q, smoothstep(0., .16, u));
  float y = .04+.10*h+1.35*pow(smoothstep(.72, 1., u), 1.6);
  vec3 own = at.y<.5?tintOne:tintTwo, k = mix(own, tint, smoothstep(.12, .70, u));
  float big = step(.94, h);
  col = vec4(mix(k, vec3(1.), .12+.25*big), (.40+.55*big)*(.5+.7*hh(at.w*3.+off))*smoothstep(0., .05, u)*smoothstep(1., .9, u)*(1.+.9*(at.y<.5?cl:sl)));
  vec4 e = viewMatrix*vec4(q.x, y, q.y, 1.);
  gl_Position = projectionMatrix*e;
  gl_PointSize = clamp(res.y*(.034+.028*big)*(.6+.8*h)/-e.z*2.1, 2.2, 20.);
}
`, `
varying vec4 col;
void main() {
  float d = length(gl_PointCoord-.5)*2.;
  float a = exp(-d*d*7.)+.25*exp(-d*d*2.2)*(1.-d);
  gl_FragColor = vec4(col.rgb*col.a*max(0., a), 1.);
}
`));
      m.frustumCulled = false;
      m.renderOrder = -3;
      S.add(m);
      m.layers.enable(1);
    }
    // Stardust on the tabletop: two arms turning slowly around the lens, each leaving its own AI's side
    // Under the glass the floor glows softly, so the table never sits on a black hole
    {
      const m = flat(draw(new T.CircleGeometry(4.6, 128), `
void main() {
  vec2 p = w.xz;
  float r = length(p), a = atan(p.y, p.x);
  float cx = smoothstep(3.2, -3.2, p.x);
  vec3 k = mix(tint, mix(tintTwo, tintOne, cx), smoothstep(.9, 3.4, abs(p.x))*.65);
  float sw = .5+.5*sin(a*2.+log(max(r, .2))*4.2-t*.5);
  gl_FragColor = vec4(k*(.075+.10*sw*exp(-r*.35))*smoothstep(4.6, 2.6, r), 1.);
}
`, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      m.position.y = .025;
      m.renderOrder = -4;
    }
    // where the currents arrive: a ring of light around each base
    for (const [i, [x, z]] of SEATS.entries()) {
      const m = flat(draw(new T.RingGeometry(1.45, 3.4, 128, 1), `
void main() {
  vec2 p = w.xz-vec2(${x.toFixed(2)}, ${z.toFixed(2)});
  float r = length(p), a = atan(p.y, p.x);
  vec3 k = ${i ? "tintTwo" : "tintOne"};
  float on = ${i ? "sl" : "cl"}, sw = .5+.5*sin(a*3.${x < 0 ? "+" : "-"}r*3.4+t*1.1);
  gl_FragColor = vec4(k*exp(-(r-1.5)*2.6)*(.16+.16*sw+.3*on), 1.);
}
`, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      m.position.set(x, .02, z);
    }
  }
  // Back wall: a soft horizon and a few thin upright lights.
  draw(new T.CylinderGeometry(22, 22, 16, 96, 1, true), SEAMS + `
void main() {
  float a = atan(w.z, w.x), y = w.y;
  vec4 q = path(a, 1.);
  float U = 1.+y/9., H = headOf(q.y), hit = rimHit(H)*exp(-q.w*q.w*9.);
  float s = abs(fract(a/TAU*28.)-.5)/28.*TAU*22.;
  float k = floor(a/TAU*28.), h = 3.+2.6*fract(sin(k*12.98)*437.5);
  vec3 c = vec3(.0196, .0353, .0784)+tint*(.05*exp(-y*.42)+ln(y-.12, .022)*.2);
  c += mix(tint, vec3(1.), .15)*ln(s, .018)*smoothstep(h, 0., y)*.13;
  vec3 tg = vec3(-w.z, 0., w.x)/22.;
  float fw = (abs(dot(dFdx(w), tg))+abs(dot(dFdy(w), tg)))*.75;
  vec2 sc = gl_FragCoord.xy/res*2.-1.;
  float hush = 1.;
  for(int i = 0;i<3;i++) {
    vec2 e = (sc-quiet[i].xy)/quiet[i].zw;
    hush *= mix(.08, 1., smoothstep(.5, 1.15, length(e)));
}
  c += cable(q, U, 22., .06, fw, tint, 1.)*exp(-y*.42)*.8*hush;
  c += mix(tint, vec3(1.), .3)*(exp(-y*y*30.)*(.7+2.6*hit)+exp(-y*.9)*(.10+.75*hit)+exp(-y*.35)*.12*hit);
  gl_FragColor = vec4(c, 1.);
}
`, { side: T.BackSide }).position.y = 8;
  // Walls of code: two layers of clear panels, one behind the other, each panel running at its own pace.
  const codeWall = (radius, count, bright, pace) => {
    const m = draw(
      new T.CylinderGeometry(radius, radius, 10.9, 128, 1, true, Math.PI * .4, Math.PI * 1.2),
      PATH + `float h1(float q){return fract(sin(q*91.7+${pace.toFixed(1)})*437.58);}
    void main(){float a=atan(w.z,w.x)/TAU+.5,u=a*${count.toFixed(1)}+.5,k=mod(floor(u),${count.toFixed(1)}),x=fract(u),wide=TAU*${radius.toFixed(1)}/${count.toFixed(1)};float in0=(x-.06)/.88;
    float speed=.5+.8*h1(k),dir=h1(k+7.)<.3?-1.:1.,row=.36,y=w.y-dir*flow*speed*${pace.toFixed(1)};
    vec2 q=vec2((floor(h1(k+3.)*4.)+clamp(in0,0.,1.))*.25,y/(row*64.));
    // Quiet spots behind the team and the project, so nothing is written across a face.
    vec2 sc=gl_FragCoord.xy/res*2.-1.;float hush=1.;for(int i=0;i<3;i++){vec2 e=(sc-quiet[i].xy)/quiet[i].zw;hush*=mix(.1,1.,smoothstep(.55,1.25,length(e)));}
    // New code climbs from the floor to the top, with a bright front.
    float front=sw*13.-w.y+.5*h1(k+11.),newer=smoothstep(0.,.5,front);
    float ink=in0<0.||in0>1.?0.:hush*mix(texture2D(was,q).r,texture2D(code,q).r,newer)*(1.+2.2*step(sw,.999)*newer*exp(-max(0.,front-.5)*.9));
    float n1=floor(y/row),lit=.45+.55*h1(n1*1.7+k*13.);float run=fract(flow*.09*speed+h1(k+n1*.37)),head=in0-run*2.2;lit+=1.5*smoothstep(-.45,0.,head)*step(head,0.)*step(.72,h1(n1+k*5.3));
    float fade=smoothstep(.1,1.6,w.y)*smoothstep(11.,5.,w.y);float edge=(ln((x-.03)*wide,.008)+ln((x-.97)*wide,.008))*.5;
    float sheet=.05*smoothstep(9.,0.,w.y);gl_FragColor=vec4(mix(tint,vec3(1.),.12)*(ink*lit*(1.+.5*b+3.4*lightIn(1.+w.y/9.,headOf(path(atan(w.z,w.x),1.).y)))+edge*.55+sheet)*fade*${bright.toFixed(2)},1.);}`,
      {
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        extensions: { derivatives: true }
      }
    );
    m.position.y = 5.55;
    m.renderOrder = -1;
    return m;
  };
  codeWall(21, 30, .1, 1.0);
  codeWall(17, 18, .26, 1.6);
  // Table: a turned body with a chamfered edge, and a dark glass top.
  const turned = pts => {
    const g = new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), 160).toNonIndexed();
    return g;
  };
  const shell = `
void main() {
  vec3 v = normalize(cameraPosition-w), m = normalize(n);
  if(dot(m, v)<0.)m = -m;
  float f = pow(1.-max(0., dot(m, v)), 3.);
  vec3 c = mix(vec3(.018, .030, .056), vec3(.055, .085, .135), smoothstep(-.4, 1., m.y));
  c += tint*(f*.22+.10*smoothstep(1.3, 0., w.y)*(1.-abs(m.y)));
  gl_FragColor = vec4(c, 1.);
}
`;
  const smoothBody = pts => {
    const cv = new T.SplineCurve(pts.map(q => new T.Vector2(q[0], q[1])));
    const g = new T.LatheGeometry(cv.getPoints(120), 200);
    g.computeVertexNormals();
    return g;
  };
  const FOOT = [
    [R0, .002],
    [2.85, .02],
    [2.3, .085],
    [1.75, .22],
    [1.36, .44],
    [1.2, .7],
    [1.32, .95],
    [1.75, 1.17],
    [2.5, 1.32],
    [3.25, 1.41],
    [3.72, 1.47]
  ];

  for (const [r0, y0, r1, y1] of [[3.78, 1.46, 3.8, 1.55], [3.8, 1.55, 3.7, 1.6]]) {
    const g = turned([[r0, y0], [r1, y1]]);
    g.computeVertexNormals();
    draw(g, shell, { side: T.DoubleSide });
  }
  const top = flat(draw(new T.CircleGeometry(3.7, 160), `
vec3 hue(float an) {
  vec3 k = mix(tint, tintOne, smoothstep(1.1, .0, abs(abs(an)-3.0)));
  return mix(k, tintTwo, smoothstep(1.1, .0, abs(an+.24)));
}
float hh(float q) {
  return fract(sin(q*78.23)*4375.85);
}
float hn(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  f = f*f*(3.-2.*f);
  float n = dot(i, vec2(1., 57.));
  return mix(mix(hh(n), hh(n+1.), f.x), mix(hh(n+57.), hh(n+58.), f.x), f.y);
}
` + `
void main() {
  vec2 p = w.xz;
  float r = length(p), a = atan(p.y, p.x);
  vec3 v = normalize(cameraPosition-w);
  vec3 c = mix(vec3(.022, .040, .072), vec3(.036, .062, .105), smoothstep(-3.5, -1., -p.y*.6-r*.4))+vec3(.05, .08, .12)*pow(1.-v.y, 4.);
  c += mix(tint, vec3(1.), .12)*(.26*exp(-r*r*.9)+.04*exp(-r*.7));
  for(int L = 0;L<3;L++) {
    float dep = .12+.26*float(L);
    vec2 q = p-v.xz/max(.25, v.y)*dep;
    float rr = length(q);
    vec2 z = q*(1.05+.35*float(L))+float(L)*7.;
    z += vec2(hn(z*1.3), hn(z*1.3+19.))*1.5;
    float e1 = abs(hn(z*1.5)-.5), e2 = abs(hn(z*3.1+5.)-.5);
    float vein = smoothstep(.035, .0, e1)+.45*smoothstep(.03, .0, e2);
    float soft = smoothstep(.16, .0, e1);
    float beat = .55+.45*sin(rr*2.4+t*1.7+hn(z)*5.);
    vec3 k = mix(tint, hue(atan(q.y, q.x)), smoothstep(1.2, 3.4, rr));
    c += k*(vein*.62*beat+soft*.12)*1.*smoothstep(3.66, 3.3, rr)*smoothstep(.9, 1.5, rr)*(1.-.28*float(L));
}
  c += tint*pow(abs(sin(a*9.+floor(r*2.)*1.7)), 40.)*.05*smoothstep(3.6, 2., r);
  c += vec3(.5, .75, 1.)*pow(1.-max(0., v.y), 6.)*.10;
  c += tint*(ln(r-1.15, .014)*.95+ln(r-1.27, .005)*.4+ln(r-2.05, .005)*.22+ln(r-3.62, .012)*.55);
  float st = fract(a/TAU*120.+.5)-.5, big = fract(a/TAU*12.+.5)-.5;
  float td = abs(st)/120.*TAU*r, bd = abs(big)/12.*TAU*r;
  c += tint*(ln(td, .006)*smoothstep(2.86, 2.87, r)*smoothstep(2.96, 2.95, r)*.42+ln(bd, .009)*smoothstep(2.76, 2.77, r)*smoothstep(2.96, 2.95, r)*.8);
  float sw = mod(-(a-t*.35), TAU)/TAU;
  c += tint*ln(r-1.62, .012)*pow(1.-sw, 5.)*(.7+g*.6);
  float sw2 = mod(a+t*.22, TAU)/TAU;
  c += tint*ln(r-2.4, .008)*pow(1.-sw2, 9.)*(.5+g*.5);
  float seat = ln(r-3.34, .028);
  c += tintOne*seat*arc(a, 3.38, .2)*(.75+.6*cl)+tintTwo*seat*arc(a, -.24, .2)*(.7+.6*sl)+mix(tint, vec3(1.), .75)*seat*arc(a, 1.5708, .2)*.85;
  c += (tintOne*exp(-length(p-vec2(-3.5, -.85))*1.5)*(.1+.12*cl)+tintTwo*exp(-length(p-vec2(3.5, -.85))*1.5)*(.08+.1*sl));
  gl_FragColor = vec4(c, 1.);
}
`, {}));
  top.position.y = 1.601;
  // 3: the same collar the AI stands have, at table size: dark metal cut into segments, a small light in each, a gap of light below the top
  {
    const body = (pts, frag) => {
      const m = draw(turned(pts), `
float th(float d, float w0) {
  float f = fwidth(d);
  return (1.-smoothstep(w0, w0+f*1.4, abs(d)))*min(1., (w0*2.+f)/(f*2.2));
}
void main() {
  vec3 v = normalize(cameraPosition-w), m = normalize(n);
  if(dot(m, v)<0.)m = -m;
  vec2 p = w.xz;
  float r = length(p), a = atan(p.y, p.x), y = w.y, d = max(0., dot(m, v)), f = pow(1.-d, 3.), key = pow(max(0., dot(m, normalize(v+vec3(.3, 1., .2)))), 22.), cx = p.x/max(r, .01);
  vec3 k = mix(tint, mix(tintTwo, tintOne, step(cx, 0.)), smoothstep(.72, .99, abs(cx)));
  vec3 c = vec3(.026, .038, .064)*(.55+.9*max(0., m.y));
  c += mix(k, vec3(.8, .9, 1.), .5)*key*.20+k*f*.22;
  ${frag}gl_FragColor = vec4(c, 1.);
}
`, { side: T.DoubleSide });
      m.layers.enable(1);
      return m;
    };
    const seg = `float s8=fract(a/TAU*24.)-.5,cut=smoothstep(.488,.482,abs(s8));c*=.35+.65*cut;`;
    body([[3.79, 1.41], [3.85, 1.41]], `c=mix(k,vec3(1.),.25)*1.05;`);
    body(
      [[3.85, 1.36], [4.10, 1.33], [4.17, 1.39], [4.15, 1.47], [4.08, 1.52], [3.90, 1.53], [3.86, 1.47]],
      seg +
        `c+=k*(th(r-4.082,.006)*.75*cut+th(r-3.912,.005)*.5);float slot=step(abs(s8),.20)*step(3.965,r)*step(r,4.01)*step(1.5,y);c+=mix(k,vec3(1.),.3)*slot*(.8+.3*sin(t*1.1+floor(a/TAU*24.)));float tick=step(abs(fract(a/TAU*288.)-.5),.14)*step(4.035,r)*step(r,4.06)*step(1.5,y);c+=k*tick*.32;`
    );
    // and its foot: a low ring on the floor that the dust runs under
    body(
      [[2.95, .0], [2.93, .08], [2.82, .13], [2.50, .14], [2.46, .06]],
      seg +
        `c+=k*(th(r-2.83,.007)*.8*cut+th(r-2.53,.006)*.5);float slot=step(abs(s8),.20)*step(2.64,r)*step(r,2.70);c+=mix(k,vec3(1.),.3)*slot*.8;`
    );
  }
  const rim = flat(add(new T.TorusGeometry(3.812, .017, 8, 260), 0x43e8ff, 1));
  rim.position.y = 1.505;
  const foot = flat(add(new T.TorusGeometry(1.96, .011, 8, 200), 0x43e8ff, .75));
  foot.position.y = .06;
  foot.visible = false;
  // Soft light around the edge: brightest at the strip, gone a hand's width away.
  const aura = (inner, mid, outer) => {
    const g = new T.RingGeometry(inner, outer, 200, 12);
    const a = g.getAttribute("position");
    const c = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const r = Math.hypot(a.getX(i), a.getY(i));
      const k = Math.max(0, r < mid ? (r - inner) / (mid - inner) : (outer - r) / (outer - mid)) ** 2.4;
      c.fill(k, i * 3, i * 3 + 3);
    }
    g.setAttribute("color", new T.BufferAttribute(c, 3));
    return g;
  };
  const rimGlow = flat(add(aura(3.45, 3.82, 4.7), 0x43e8ff, .16, { vertexColors: true }));
  rimGlow.position.y = 1.49;
  // Light rising from the lens and from the two pads. It fades at its own outline, so there is no hard cone.
  const rays = (geo, color, o) => {
    const m = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { c: { value: new T.Color(color) }, o: { value: o } },
        vertexShader: `
varying vec3 n, v;
varying float h;
void main() {
  h = uv.y;
  vec4 m = modelViewMatrix*vec4(position, 1.);
  n = normalMatrix*normal;
  v = -m.xyz;
  gl_Position = projectionMatrix*m;
}
`,
        fragmentShader: `
uniform vec3 c;
uniform float o;
varying vec3 n, v;
varying float h;
void main() {
  float f = abs(dot(normalize(n), normalize(v)));
  gl_FragColor = vec4(c*o*pow(f, 1.6)*pow(1.-h, 1.5), 1.);
}
`
      })
    );
    S.add(m);
    return m;
  };
  const beam = rays(new T.CylinderGeometry(2.15, 1.12, 3.7, 96, 1, true), 0x43e8ff, .15);
  beam.position.y = 3.46;
  {
    const pads = [["c", -4.9, -1.2], ["s", 4.9, -1.2]];
    // Stations: a raised glass step with light moving inside, instead of a flat ring.
    for (const [who, x, z] of pads) {
      const own = who === "c" ? "tintOne" : "tintTwo";
      const lit = who === "c" ? "cl" : "sl";
      const part = (pts, frag, o) => {
        const g = turned(pts);
        const m = draw(g, `
float th(float d, float w0) {
  float f = fwidth(d);
  return (1.-smoothstep(w0, w0+f*1.4, abs(d)))*min(1., (w0*2.+f)/(f*2.2));
}
void main() {
  vec3 v = normalize(cameraPosition-w), m = normalize(n);
  if(dot(m, v)<0.)m = -m;
  vec2 p = w.xz-vec2(${x.toFixed(2)}, ${z.toFixed(2)});
  float r = length(p), a = atan(p.y, p.x), y = w.y, d = max(0., dot(m, v)), f = pow(1.-d, 3.), key = pow(max(0., dot(m, normalize(v+vec3(${x > 0 ? "-" : ""}.7, 1., .2)))), 22.);
  vec3 k = ${own}, c = vec3(.026, .038, .064)*(.55+.9*max(0., m.y));
  c += mix(k, vec3(.8, .9, 1.), .5)*key*.20+k*f*.22;
  ${frag}gl_FragColor = vec4(c, 1.);
}
`, { side: T.DoubleSide, ...o });
        m.position.set(x, 0, z);
        return m;
      };
      // collar: low, dark, chamfered, cut into eight segments with a small light in each
      part(
        [[1.62, .0], [1.60, .07], [1.50, .115], [1.24, .125], [1.20, .06]],
        `float s8=fract(a/TAU*8.+.0625)-.5,cut=smoothstep(.485,.478,abs(s8));c*=.35+.65*cut;c+=k*(th(r-1.505,.006)*.7*cut+th(r-1.26,.005)*.45);float slot=step(abs(s8),.19)*step(1.345,r)*step(r,1.40);c+=mix(k,vec3(1.),.3)*slot*(.75+.6*${lit}+.35*sin(t*1.3+floor(a/TAU*8.+.5625)));float tick=step(abs(fract(a/TAU*96.)-.5),.14)*step(1.425,r)*step(r,1.465);c+=k*tick*.30;`
      ).layers.enable(1);
      // the gap: light spilling up between collar and lens
      part([[1.21, .05], [1.10, .05]], `c=mix(k,vec3(1.),.25)*(1.0+.5*${lit});`).layers.enable(1);
      // lens: a raised glass dish with fine rings, an iris under the glass and a bright emitter edge
      part(
        [[1.10, .03], [1.10, .20], [1.07, .245], [1.0, .255], [.97, .235]],
        `c+=k*(th(y-.13,.006)*.8+f*.3)+mix(k,vec3(1.),.45)*th(r-1.035,.013)*(1.1+.5*${lit});`
      ).layers.enable(1);
      part(
        [[.975, .236], [.6, .222], [.001, .215]],
        `float ir=a+.9*r+t*.05,bl=abs(fract(ir/TAU*12.)-.5)/12.*TAU*r;c=vec3(.012,.020,.038)+k*(.05+.20*pow(r/.97,5.)+.05*${lit});c+=k*(th(bl,.004)*.22*smoothstep(.62,.95,r)+th(r-.90,.005)*.55+th(r-.80,.004)*.28*step(.35,fract((a-t*.12)/TAU*3.))+th(r-.70,.003)*.16);c+=vec3(.8,.92,1.)*pow(max(0.,dot(m,normalize(v+vec3(${x > 0 ? "-" : ""}.5,1.,-.6)))),60.)*.16;c+=mix(tint,k,.4)*f*.25;`
      ).layers.enable(1);
      // two thin hoops of light that hold the figure, slowly turning against each other
      for (const [rad, y, sp, seg, o] of [[1.02, .62, .22, 3, .55], [1.13, .98, -.15, 2, .30]]) {
        const m = flat(draw(new T.RingGeometry(rad - .011, rad + .011, 160), `
void main() {
  vec2 p = w.xz-vec2(${x.toFixed(2)}, ${z.toFixed(2)});
  float a = atan(p.y, p.x), u = fract((a+t*${sp.toFixed(2)})/TAU*${seg}.);
  gl_FragColor = vec4(${own}*smoothstep(0., .5, u)*smoothstep(.8, .55, u)*${o.toFixed(2)}*(1.+.6*${lit}), 1.);
}
`, { side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        m.position.set(x, y, z);
        m.layers.enable(1);
      }
    }
  }
  // A little dust in the light gives the room depth.
  const dust = dots(150, .035, .5);
  {
    const a = dust.geometry.getAttribute("position");
    const c = dust.geometry.getAttribute("color");
    for (let i = 0; i < a.count; i++) {
      a.setXYZ(i, (Math.random() - .5) * 20, .4 + Math.random() * 7, (Math.random() - .5) * 13 - 1);
      const l = .15 + Math.random() * .5;
      c.setXYZ(i, l, l, l);
    }
  }
  dust.frustumCulled = false;
  S.add(dust);

  // Hologram glass: clear in the middle, lit along the outline, with fine scan lines.
  const glass = (geo, color) => {
    const m = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { c: { value: new T.Color(color) }, t: { value: 0 }, k: { value: 1 } },
        vertexShader: `
varying vec3 n, v, p;
void main() {
  p = position;
  vec4 m = modelViewMatrix*vec4(position, 1.);
  n = normalMatrix*normal;
  v = -m.xyz;
  gl_Position = projectionMatrix*m;
}
`,
        fragmentShader: `
uniform vec3 c;
uniform float t, k;
varying vec3 n, v, p;
void main() {
  float f = 1.-abs(dot(normalize(n), normalize(v)));
  float s = .8+.2*sin(p.y*95.-t*2.5);
  float sweep = pow(max(0., cos((p.y-mod(t*.55, 6.)+2.)*2.2)), 40.)*.3;
  float fade = smoothstep(-1.02, -.15, p.y);
  vec3 l = mix(c, vec3(1.), pow(f, 6.)*.7);
  gl_FragColor = vec4(l*(.07+pow(f, 2.1)*1.05+sweep)*s*fade*k, 1.);
}
`
      })
    );
    return m;
  };
  const lathe = (pts, sq) => {
    const c = new T.SplineCurve(pts.map(a => new T.Vector2(a[0], a[1])));
    const g = new T.LatheGeometry(c.getPoints(90), 72);
    g.scale(1, 1, sq);
    g.computeVertexNormals();
    return g;
  };

  // ---- Shapes. Each one is a list of N points around the origin, about 2 units in radius. ----
  let seed = 5;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const tau = 6.28319;
  const line = (a, b) => V3().copy(a).lerp(b, rnd());
  const pick = l => l[Math.floor(rnd() * l.length)];
  const boxEdge = (w, h, d) => {
    const s = () => rnd() < .5 ? -1 : 1;
    const p = V3(s() * w, s() * h, s() * d);
    const k = pick("xyz");
    p[k] *= rnd() * 2 - 1;
    return p;
  };
  const outline = new T.SplineCurve(
    [
      [.02, 1.9],
      [.2, 1.86],
      [.37, 1.66],
      [.41, 1.38],
      [.36, 1.12],
      [.22, .9],
      [.15, .8],
      [.145, .6],
      [.2, .47],
      [.5, .36],
      [.82, .2],
      [.95, -.08],
      [.88, -.45],
      [.72, -.95]
    ].map(a => new T.Vector2(a[0], a[1]))
  );
  function bust(p, i) { // one turned outline, in fine contour lines so she reads as drawn, not finished
    const k = i % 3 ? Math.round(rnd() * 44) / 44 : rnd();
    const a = i % 3 ? rnd() * tau : Math.round(rnd() * 16) / 16 * tau;
    const q = outline.getPointAt(k);
    return p.set(Math.sin(a) * q.x, q.y, Math.cos(a) * q.x * .6);
  }
  // Drawn shapes: a list of lines, each point lands somewhere along them. w makes a line denser or thinner.
  const drawn = make => {
    let seg;
    let all;
    return (p, i) => {
      if (!seg) {
        seg = [];
        all = 0;
        for (const [pts, w = 1] of make())
          for (let k = 1; k < pts.length; k++) {
            const l = pts[k].distanceTo(pts[k - 1]) * w;
            if (l > 0) seg.push([pts[k - 1], pts[k], all += l]);
          }
      }
      const q = rnd() * all;
      let lo = 0;
      let hi = seg.length - 1;
      while (lo < hi) {
        const m = lo + hi >> 1;
        seg[m][2] < q ? lo = m + 1 : hi = m;
      }
      return p.copy(seg[lo][0]).lerp(seg[lo][1], rnd());
    };
  };
  const hoop = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n * tau, k / n));
  const walk = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n));
  const box = (x, y, z, w, h, d, k = 1) => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [
    [[V3(x - w, y + a * h, z + b * d), V3(x + w, y + a * h, z + b * d)], k],
    [[V3(x + a * w, y - h, z + b * d), V3(x + a * w, y + h, z + b * d)], k],
    [[V3(x + a * w, y + b * h, z - d), V3(x + a * w, y + b * h, z + d)], k]
  ]));
  const shapes = {
    "Studio"(p) {
      const u = rnd() * 2 - 1;
      const a = rnd() * tau;
      const s = Math.sqrt(1 - u * u);
      const x = Math.abs(s * Math.cos(a));
      const z = s * Math.sin(a);
      const l = rnd() < .5 ? -1 : 1;
      const f = 1 + .06 * Math.sin(x * 9 + z * 5) * Math.sin(z * 8 - u * 6);
      return p.set(l * (.1 + x * 1.25 * f), (u < 0 ? u * .9 : u * 1.25) * f, z * 1.75 * f);
    },
    "planet"(p, i) {
      const ball = (u, a, r) => {
        const s = Math.sqrt(1 - u * u);
        return p.set(s * Math.cos(a) * r, u * r, s * Math.sin(a) * r);
      };
      if (i % 14 === 0) {
        const a = rnd() * tau;
        if (i % 28) return ball(rnd() * 2 - 1, a, .24).add(V3(2.2, .95, .3));
        const w = .42 + .1 * rnd();
        return p.set(
          Math.cos(a) * w,
          Math.sin(a) * w * .42 + Math.cos(a) * w * .25,
          Math.sin(a) * w * .9
        ).add(V3(2.2, .95, .3));
      }
      if (i % 30 === 7) return ball(rnd() * 2 - 1, rnd() * tau, .1).add(V3(-2.15, -.5, .5));
      if (i % 13 === 1) {
        const a = rnd() * tau;
        const up = i % 2 ? 1 : -1;
        const r = .56 + .05 * Math.sin(a * 5);
        const h = rnd() ** 2.4 * (.13 + .06 * Math.sin(a * 7));
        const y = Math.sqrt(1.45 * 1.45 - r * r);
        return p.set(Math.cos(a) * (r + h * .4), up * (y + h), Math.sin(a) * (r + h * .4));
      }
      const seas = [
        [.35, 1.2, .42],
        [-.2, 2.0, .34],
        [.1, .45, .27],
        [-.55, 1.15, .3],
        [.62, 2.1, .24],
        [.2, 4.4, .5],
        [-.4, 5.3, .36],
        [.55, 3.4, .28]
      ];
      for (let n = 0;; n++) {
        const u = rnd() * 2 - 1;
        const a = rnd() * tau;
        const c = Math.sqrt(1 - u * u);
        const x = c * Math.cos(a);
        const z = c * Math.sin(a);
        let sea =
          Math.sin(x * 3.1 + 1.3) * Math.sin(u * 2.7 + .4) +
            .6 * Math.sin(z * 4.3 + u * 3.9) +
            .35 * Math.sin(x * 9 + z * 7) <
            -.28;
        let rim = 1;
        for (const [q, b, r] of seas) {
          const s = Math.sqrt(1 - q * q);
          const d = Math.acos(Math.min(1, x * s * Math.cos(b) + u * q + z * s * Math.sin(b)));
          if (d < r) sea = true;
          if (Math.abs(d - r) < .022) rim = 1.012;
        }
        if (rim > 1 || !sea || n > 5 && i % 4 === 0)
          return p.set(x, u, z).multiplyScalar(1.42 * rim * (sea ? 1 : 1.01));
      }
    },
    "gem"(p) {
      const on = (r, y, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
      const k = Math.floor(rnd() * 8);
      const a = k / 8 * tau;
      const b = (k + 1) / 8 * tau;
      const edges = [
        [on(.95, 1, a), on(.95, 1, b)],
        [on(1.65, .35, a), on(1.65, .35, b)],
        [on(.95, 1, a), on(1.65, .35, a)],
        [on(1.65, .35, a), [0, -1.7, 0]],
        [on(1.65, .35, a), [0, -1.7, 0]]
      ];
      const [p0, p1] = edges[Math.floor(rnd() * 5)];
      const u = rnd();
      const at = p0.map((v, n) => v + (p1[n] - v) * u);
      return p.set(...at);
    },
    "rocket"(p, i) {
      const a = rnd() * tau;
      let x;
      let y;
      let z;
      if (i % 5 === 0) {
        const side = Math.floor(rnd() * 4) / 4 * tau;
        const u = rnd();
        const r = .5 + u * .6;
        x = Math.cos(side) * r;
        y = -1.6 + rnd() * .95 * (1 - u * .6);
        z = Math.sin(side) * r;
      } else {
        const q = i % 3 ? Math.round(rnd() * 26) / 26 : rnd();
        const r =
          q < .55 ? .5 + .06 * Math.sin(q / .55 * Math.PI) : .5 * Math.cos((q - .55) / .45 * Math.PI / 2);
        x = Math.cos(a) * r;
        y = -1.4 + q * 3.3;
        z = Math.sin(a) * r;
      }
      return p.set(x, y, z);
    },
    "city": drawn(() => {
      const out = [];
      const tower = (x, z, w, d, h, o = {}) => {
        let y = -1.45;
        let a = w;
        let b = d;
        const steps = o.steps || [1];
        steps.forEach((f, n) => {
          const hh = h * f / 2;
          out.push(...box(x, y + hh, z, a, hh, b, 1.5));
          const floors = Math.round(hh * 2 / .13);
          for (let k = 1; k < floors; k++) {
            const yy = y + k * .13;
            if ((k + n) % 4)
              out.push(
                [[V3(x - a, yy, z + b), V3(x + a, yy, z + b)], .28],
                [[V3(x - a, yy, z - b), V3(x + a, yy, z - b)], .28],
                [[V3(x + a, yy, z - b), V3(x + a, yy, z + b)], .28],
                [[V3(x - a, yy, z - b), V3(x - a, yy, z + b)], .28]
              );
          }
          y += hh * 2;
          a *= .72;
          b *= .72;
        });
        if (o.mast) out.push([[V3(x, y, z), V3(x, y + o.mast, z)], 2.4]);
        return y;
      };
      tower(0, -.1, .36, .36, 3.0, { steps: [.62, .24, .14], mast: .55 });
      tower(-.92, .1, .27, .3, 2.25, { steps: [.8, .2], mast: .3 });
      tower(.88, -.2, .3, .26, 2.5, { steps: [.7, .3] });
      tower(-.45, -.95, .3, .25, 2.05);
      tower(.5, -1.0, .25, .25, 1.75, { steps: [.75, .25], mast: .35 });
      tower(.55, .72, .24, .22, 1.35, { steps: [.8, .2] });
      tower(-.5, .8, .27, .2, 1.05);
      tower(-1.3, -.65, .18, .2, 1.3);
      tower(1.32, .4, .17, .2, 1.1);
      out.push(
        [hoop(50, a => V3(.88 + Math.cos(a) * .42, 1.12, -.2 + Math.sin(a) * .42)), 2],
        [hoop(40, a => V3(.88 + Math.cos(a) * .3, 1.12, -.2 + Math.sin(a) * .3)), 1]
      );

      for (const [x, y, z, h, f] of [[-.92, .02, .46, .62, 1], [.36, .35, .34, .85, 1], [
          -.36, .5, -.5, .75, -1
        ]]) {
        out.push([
          [
            V3(x - .13, y - h / 2, z),
            V3(x + .13, y - h / 2, z),
            V3(x + .13, y + h / 2, z),
            V3(x - .13, y + h / 2, z),
            V3(x - .13, y - h / 2, z)
          ],
          3.4
        ]);
        const n = Math.round(h / .19);
        for (let k = 0; k < n; k++) {
          const c = y + h / 2 - .1 - k * .185;
          out.push(
            [[V3(x - .07, c + .05, z), V3(x + .07, c + .05, z)], 3],
            [
              [
                V3(x + (k % 2 ? .07 : -.07) * f, c + .05, z),
                V3(x + (k % 2 ? .07 : -.07) * f, c - .05, z),
                V3(x + (k % 3 ? .07 : -.02) * f, c - .05, z)
              ],
              3
            ]
          );
        }
      }

      const R = 2.02;
      const Y = -.92;
      const on = (a, r = R, y = Y) => V3(Math.cos(a) * r, y + .05 * Math.sin(a * 2), Math.sin(a) * r);
      out.push([hoop(120, a => on(a, R - .17)), 1.5], [hoop(120, a => on(a, R + .17)), 1.5]);
      for (let k = 0; k < 40; k += 1) out.push([[on(k / 40 * tau), on(k / 40 * tau + .07)], .8]);
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * tau;
        out.push([[on(a), V3(Math.cos(a) * R, -1.45, Math.sin(a) * R)], .8]);
      }
      for (const [a0, r] of [[1.15, R + .085], [2.05, R - .085]]) {
        const car = (x, y, z) => {
          const a = a0 - x / R;
          const q = on(a, r + z, Y + .02 + y);
          return q;
        };
        const side = [
          [-.36, .04],
          [-.37, .13],
          [-.2, .15],
          [-.08, .235],
          [.08, .235],
          [.2, .14],
          [.38, .095],
          [.39, .04],
          [-.36, .04]
        ];
        for (const z of [-.085, .085]) out.push([side.map(([x, y]) => car(x, y, z)), 5]);
        for (const [x, y] of side) out.push([[car(x, y, -.085), car(x, y, .085)], 3.4]);
        for (const x of [-.22, .24])
          for (const z of [-.09, .09])
            out.push([hoop(16, a => car(x + Math.cos(a) * .06, .05 + Math.sin(a) * .06, z)), 3]);
        for (const z of [-.06, .06]) out.push([walk(26, u => car(-.38 - u * 1.0, .1, z)), 1.6]);
      }
      return out;
    }),
    "track"(p, i) {
      const a = i % 9 === 0 ? 0 : rnd() * tau;
      const r = 1.5 + .42 * Math.sin(a * 3 + .6) + .2 * Math.cos(a * 5);
      const w = i % 9 === 0 ? (rnd() * 2 - 1) * .15 : i % 2 ? .15 : -.15;
      return p.set(Math.cos(a) * (r + w) * 1.12, .16 * Math.sin(a * 2), Math.sin(a) * (r + w) * .95);
    },
    other(p, i) {
      const y = 1 - 2 * (i + .5) / N;
      const s = Math.sqrt(1 - y * y);
      return p.set(Math.cos(i * 2.39996) * s, y, Math.sin(i * 2.39996) * s).multiplyScalar(1.5);
    }
  };
  const made = {};
  const shape = name =>
    made[name] ||
      (made[name] = (() => {
        seed = 5;
        const f = shapes[lookOf(name)] || shapes.other;
        const a = new Float32Array(N * 3);
        const p = V3();
        for (let i = 0; i < N; i++) f(p, i).toArray(a, i * 3);
        return a;
      })());

  const holo = dots(N, .085, 1);
  holo.position.y = 3.95;
  S.add(holo);
  const pos = holo.geometry.getAttribute("position");
  const col = holo.geometry.getAttribute("color");
  const lag = Float32Array.from({ length: N }, () => rnd());
  let from = shape("Studio").slice();
  let to = shape("Studio");
  let blend = 1;
  let tint = new T.Color("#58caff");
  let tintTo = tint.clone();
  let current3 = "Studio";
  let glow = 0;
  let turn = -.35;
  pos.array.set(to);

  // ---- The team: each seat holds a figure made of light ----
  const body = lathe(
    [
      [.02, 1.9],
      [.2, 1.86],
      [.37, 1.66],
      [.41, 1.38],
      [.36, 1.12],
      [.22, .9],
      [.15, .8],
      [.145, .6],
      [.2, .47],
      [.5, .36],
      [.82, .2],
      [.95, -.08],
      [.88, -.45],
      [.72, -1.02]
    ],
    .6
  );
  const portraitGeo = new T.PlaneGeometry(1, 1.5, 24, 1);
  {
    const a = portraitGeo.getAttribute("position");
    for (let i = 0; i < a.count; i++) a.setZ(i, -.55 * a.getX(i) * a.getX(i));
  }
  const portrait = (map, color) => new T.Mesh(
    portraitGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { m: { value: map }, c: { value: new T.Color(color) }, t: { value: 0 }, k: { value: 1 } },
      vertexShader: `
varying vec2 u;
void main() {
  u = uv;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.);
}
`,
      fragmentShader: `
uniform sampler2D m;
uniform vec3 c;
uniform float t, k;
varying vec2 u;
void main() {
  vec2 q = u;
  q.x += .0035*step(.996, fract(t*.23+floor(u.y*46.)*.137));
  vec4 x = texture2D(m, q);
  float e = .0045;
  float n = min(min(texture2D(m, q+vec2(e, 0.)).a, texture2D(m, q-vec2(e, 0.)).a), texture2D(m, q+vec2(0., e)).a);
  float rim = clamp(x.a-n, 0., 1.);
  float l = dot(x.rgb, vec3(.3, .55, .15));
  vec3 h = mix(x.rgb, c*(.12+l*1.25), .55);
  float s = .86+.14*sin(u.y*520.-t*3.);
  float w = pow(max(0., cos((u.y-mod(t*.16, 1.6)+.3)*3.1)), 90.)*.35;
  float col = floor(u.x*150.), hs = fract(sin(col*12.99)*4375.5), f = smoothstep(.24+.20*hs, .40+.17*hs, u.y);
  float th = smoothstep(.5, .2, abs(fract(u.x*150.)-.5))*step(.45, hs)*x.a*smoothstep(.16, .30, u.y)*smoothstep(.56, .34, u.y)*(.35+.65*pow(fract(u.y*2.2-t*(.12+.16*hs)+hs*7.), 3.));
  gl_FragColor = vec4(((h*(1.+w)*1.06+mix(c, vec3(1.), .25)*rim*1.15)*x.a*s*f+c*th*.55)*k, 1.);
}
`
    })
  );
  // The first two have their places left and right. Everyone else sits behind the table between them, four in a row and then
  // three in the gaps of that row, each row a little higher, so every face stays in view.
  const more = seated.filter(i => i > 1);
  const round = [];
  for (let row = 0; more.length; row++) {
    const group = more.splice(0, row % 2 ? 3 : 4);
    const step = Math.min(row, 6);
    group.forEach((i, slot) => {
      const k = group.length;
      const u =
        row % 2
          ? (k === 3 ? slot - 1 : k === 2 ? slot * 2 - 1 : 0) * .667
          : k === 1
          ? .8
          : k === 2
          ? slot * 1.6 - .8
          : slot / (k - 1) * 2 - 1;
      const r = 6.7 + step * 1.7;
      round.push([
        names[i],
        tints[i],
        u * (3.9 + step * .45),
        -r + Math.abs(u) * .9 + .4,
        i,
        k > 2 || row ? .86 : .95,
        step
      ]);
    });
  }
  const SHAPE_Y = 3.55;
  const seats = [[names[0], colorOne, -4.9, -1.2, 0], [names[1], colorTwo, 4.9, -1.2, 1], ...round].map((
    [name, color, x, z, i, size = 1, row = 0]
  ) => {
    const up = row * 1.35;
    const f = glass(body, color);
    f.position.set(x, 2.35 - (1 - size) * 1.3 + up, z);
    f.rotation.y = Math.atan2(-x, 3 - z);
    f.scale.setScalar(1.22 * size);
    f.material.side = T.DoubleSide;
    S.add(f);
    const spot = rays(new T.CylinderGeometry(1.5, 1.14, 2.9, 72, 1, true), color, .2);
    spot.position.set(x, 1.66 + up, z);
    spot.scale.set(size, 1, size);
    if (i > 1) { // a pad of light of their own under the ones who joined
      const pad = new T.Mesh(
        new T.RingGeometry(1.0 * size, 1.09 * size, 72),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: .75,
          side: T.DoubleSide,
          depthWrite: false,
          blending: T.AdditiveBlending
        })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, .24 + up, z);
      S.add(pad);
    }
    const el = document.createElement("button");
    el.type = "button";
    el.className = "seat";
    el.style.setProperty("--c", color);
    el.innerHTML = "<span>" + name + "</span><small></small>";
    stage.append(el);
    el.onclick = () => action("person", i);
    const seat = {
      name,
      i,
      id: recipients[i],
      color: new T.Color(color),
      up,
      size,
      f,
      spot,
      el,
      base: f.position.clone(),
      lit: 0,
      face: null
    };
    if (window.StudioFigures) {
      try {
        const mine = StudioFigures.pick(name, color);
        seat.shape = StudioFigures.make(T, mine.look, color, mine.mood);
        seat.shapeY = (i < 2 ? SHAPE_Y : 3.5) + up;
        // Two agents at the back stand between the brain and the front seats, so all four make room: the brain is widest when it
        // faces you. A phone has less space, so the back two are smaller there.
        const aside = n => x + Math.sign(x) * n;
        seat.shapeAt =
          round.length !== 2
            ? () => [x, i < 2 ? 1 : .86 * size]
            : i < 2
            ? () => [aside(.35), 1]
            : narrow => narrow ? [aside(0), .5] : [aside(.62), .56];
        seat.shape.group.scale.setScalar(seat.shapeAt(false)[1]);
        seat.shape.group.position.set(x, seat.shapeY, z);
        S.add(seat.shape.group);
        f.visible = false;
        return seat;
      } catch (e) {
        console.warn("The figure could not be made:", e.message);
        seat.shape = null;
      }
    }
    if (faces[i]) {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas");
        const g = cv.getContext("2d");
        const s = Math.max(500 / im.width, 500 / im.height);
        cv.width = 512;
        cv.height = 768;
        g.beginPath();
        g.arc(256, 256, 250, 0, tau);
        g.clip();
        g.drawImage(im, 256 - im.width * s / 2, 256 - im.height * s / 2, im.width * s, im.height * s);
        const map = new T.CanvasTexture(cv);
        map.minFilter = T.LinearFilter;
        map.generateMipmaps = false;
        const p = portrait(map, color);
        p.scale.setScalar(3.2 * size);
        p.position.set(x, 3.05 - (1 - size) * 1.6 + up, z);
        S.add(p);
        seat.face = p;
        seat.faceY = p.position.y - .1;
        f.visible = false;
      };
      im.src = faces[i];
    }
    return seat;
  });

  // ---- What is being built right now. Only real signals count: the task the task runner reports, a desk that says
  // "Working | project | what", and files saved in the project's folder (server.cjs sends those as "build" events). ----
  const saves = new Map();
  const FRESH = 150000;
  const STALE = 3.5 * 3600e3;
  const nameOf = id => id ? id[0].toUpperCase() + id.slice(1) : "";
  function runRoom(run) {
    const t = tickets.find(t => t.id === run.task || t.posted === run.post);
    if (t) return t.r;
    const p = log.find(p => p.name === run.post);
    return p ? p.r : -1;
  }
  function building(r) {
    if (r < 0) return null;
    const run = host && host.run;
    const save = saves.get(r);
    const recent = save && Date.now() - save.at < FRESH ? save : null;
    if (
      run &&
      run.post &&
      /^(plan|work|wrap)/.test(run.phase) &&
      Date.now() - Date.parse(run.updated || run.started) < STALE &&
      runRoom(run) === r
    )
      return {
        phase: /^wrap/.test(run.phase) ? "wrap" : run.phase,
        who: (run.team || []).filter(m => m.state === "working").map(m => m.id),
        save: recent
      };
    // The task runner also writes "Working | Studio | Answering ..." for plain chat. That is not building.
    const who = seated.filter(i => {
      const s = signals[i];
      return s && s.state === "Working" && s.r === r && !/\|\s*answering\b/i.test(s.body || "");
    }).map(i => recipients[i]);
    return who.length || recent ? { phase: "work", who, save: recent } : null;
  }
  const ago = t => {
    const s = Math.max(0, Math.round((Date.now() - t) / 1000));
    return s < 5 ? "just now" : s < 60 ? s + " seconds ago" : Math.floor(s / 60) + " min ago";
  };
  function buildLine(b) {
    const who = b.who.map(nameOf).join(" and ");
    const verb = { plan: "planning", work: "building", wrap: "finishing up" }[b.phase];
    return (who
        ? who + (b.who.length > 1 ? " are " : " is ") + verb
        : b.save
        ? "Being changed"
        : nameOf(verb)) +
        (b.save ? " · " + b.save.file + " saved " + ago(b.save.at) : "");
  }

  // ---- The effects: a patch of the hologram comes apart and is rebuilt, each time with the next tool from a shuffled set. ----
  const METHODS = { weld: 5.2, print: 6, drones: 7, blocks: 5.6, arc: 5.2, weave: 5.6 }; // seconds each one takes
  const R = 1.15;
  const patch = { x: 0, y: 0, z: 0, t: 9, len: 5.2, kind: "weld", cells: [] };
  const weld = V3();
  const weldW = V3();
  const tmp = V3();
  const smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const WHITE = new T.Color("#fff");
  const EMBER = new T.Color("#ff9a45");
  const mixC = new T.Color();
  const clamp = x => Math.max(0, Math.min(1, x));
  let form = 0;
  let level = 1;
  let low = 0;
  let work = 0;
  let plan = 0;
  let wrap = 0;
  let flash = 0;
  let loose = false;
  let now = null;
  let nowRoom = -1;
  let sparkAt = 0;
  let trace = 1;
  let scanOn = 0;
  let measure = 0;
  let sliceX = 0;
  let wave = 9;
  let bag = [];
  let lastKind = "";
  let saveKind = 0;
  const glowing = o => {
    o.layers.enable(1);
    return o;
  };
  glowing(holo); // layer 1 is what the soft glow is made from

  // Light strokes: every beam, spark, bolt, thread and glint is a soft ribbon that always faces the camera. One mesh, one draw.
  const QMAX = 2200;
  const inkGeo = new T.BufferGeometry();
  const inkA = (name, n) => {
    const a = new T.BufferAttribute(new Float32Array(QMAX * 4 * n), n);
    a.setUsage(T.DynamicDrawUsage);
    inkGeo.setAttribute(name, a);
    return a;
  };
  const iPos = inkA("position", 3);
  const iCol = inkA("ink", 4);
  const iUv = inkA("q", 4);
  {
    const ix = new Uint16Array(QMAX * 6);
    for (let i = 0; i < QMAX; i++) ix.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6);
    inkGeo.setIndex(new T.BufferAttribute(ix, 1));
  }
  const ink = glowing(
    new T.Mesh(
      inkGeo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { t: light.t },
        vertexShader: `
attribute vec4 ink, q;
varying vec4 c, u;
void main() {
  c = ink;
  u = q;
  gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.);
}
`,
        fragmentShader: `
uniform float t;
varying vec4 c, u;
void main() {
  float core, a;
  if(u.w>.5) {
    float r = length(u.xy);
    core = exp(-r*r*46.);
    a = core+pow(max(0., 1.-r), 3.)*.5;
}  else {
    float d = abs(u.x);
    core = exp(-d*d*42.);
    a = core+pow(max(0., 1.-d), 3.)*.3;
    a *= 1.+u.z*(1.6*pow(.5+.5*cos(u.y*7.-t*26.), 8.)-.25);
}
  gl_FragColor = vec4(mix(c.rgb, vec3(1.), core*.6)*a*c.a, 1.);
}
`
      })
    )
  );
  ink.frustumCulled = false;
  S.add(ink);
  let quads = 0;
  const ds = V3();
  const dv = V3();
  const dn = V3();
  function quad(v, x, y, z, r, g, b, p, ux, uy, pulse, round) {
    iPos.array.set([x, y, z], v * 3);
    iCol.array.set([r, g, b, p], v * 4);
    iUv.array.set([ux, uy, pulse, round], v * 4);
  }
  // A path of points [x,y,z,...] in the room. With "tail" it fades toward its first point.
  function stroke(a, wide, color, power, pulse = 0, tail = false) {
    const n = a.length / 3;
    if (power < .004) return;
    let run = 0;
    let lx;
    let ly;
    let lz;
    let rx;
    let ry;
    let rz;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      const b = Math.max(0, i - 1) * 3;
      const e = Math.min(n - 1, i + 1) * 3;
      ds.set(a[e] - a[b], a[e + 1] - a[b + 1], a[e + 2] - a[b + 2]);
      dv.set(cam.position.x - a[j], cam.position.y - a[j + 1], cam.position.z - a[j + 2]);
      dn.crossVectors(ds, dv).normalize();
      const taper = tail ? i / (n - 1) : 1;
      const w = wide * (tail ? .3 + .7 * taper : 1);
      const p = power * taper;
      const x1 = a[j] - dn.x * w;
      const y1 = a[j + 1] - dn.y * w;
      const z1 = a[j + 2] - dn.z * w;
      const x2 = a[j] + dn.x * w;
      const y2 = a[j + 1] + dn.y * w;
      const z2 = a[j + 2] + dn.z * w;
      const was = run;
      if (i) run += Math.hypot(a[j] - a[j - 3], a[j + 1] - a[j - 2], a[j + 2] - a[j - 1]);
      if (i && quads < QMAX) {
        const v = quads++ * 4;
        const { r, g, b: bl } = color;
        quad(v, lx, ly, lz, r, g, bl, lp, -1, was, pulse, 0);
        quad(v + 1, rx, ry, rz, r, g, bl, lp, 1, was, pulse, 0);
        quad(v + 2, x1, y1, z1, r, g, bl, p, -1, run, pulse, 0);
        quad(v + 3, x2, y2, z2, r, g, bl, p, 1, run, pulse, 0);
      }
      lx = x1;
      ly = y1;
      lz = z1;
      rx = x2;
      ry = y2;
      rz = z2;
      lp = p;
    }
  }
  function glint(at, size, color, power) { // a round point of light
    if (quads >= QMAX || power < .004) return;
    dv.copy(cam.position).sub(at).normalize();
    ds.set(dv.z, 0, -dv.x).normalize();
    dn.crossVectors(dv, ds);
    const v = quads++ * 4;
    for (let i = 0; i < 4; i++) {
      const a = i & 1 ? 1 : -1;
      const b = i & 2 ? 1 : -1;
      quad(
        v + i,
        at.x + (ds.x * a + dn.x * b) * size,
        at.y + (ds.y * a + dn.y * b) * size,
        at.z + (ds.z * a + dn.z * b) * size,
        color.r,
        color.g,
        color.b,
        power,
        a,
        b,
        0,
        1
      );
    }
  }
  const world = (x, y, z, o = V3()) => o.set(x, y, z).applyMatrix4(holo.matrixWorld);
  const path = (...v) => v.flatMap(p => [p.x, p.y, p.z]);

  // Sparks fly as short streaks, fall, and bounce on the table.
  const SP = 420;
  const sPos = new Float32Array(SP * 3);
  const sVel = new Float32Array(SP * 3);
  const sLife = new Float32Array(SP);
  const sCol = Array.from({ length: SP }, () => new T.Color());
  let sNext = 0;
  function spark(at, n, force, color) {
    if (calm) return;
    for (let q = 0; q < n; q++) {
      const i = sNext = (sNext + 1) % SP;
      const j = i * 3;
      const a = Math.random() * tau;
      const u = Math.random() * 2 - 1;
      const s = Math.sqrt(1 - u * u);
      const v = force * (.35 + Math.random());
      sPos[j] = at.x;
      sPos[j + 1] = at.y;
      sPos[j + 2] = at.z;
      sVel[j] = Math.cos(a) * s * v;
      sVel[j + 1] = u * v + force * .5;
      sVel[j + 2] = Math.sin(a) * s * v;
      sLife[i] = .5 + Math.random() * .7;
      sCol[i].copy(color).lerp(WHITE, .2 + Math.random() * .4);
    }
  }
  function flySparks(dt) {
    for (let i = 0; i < SP; i++) {
      if (sLife[i] <= 0) continue;
      const j = i * 3;
      const a = sPos;
      const v = sVel;
      sLife[i] -= dt;
      v[j + 1] -= 4.6 * dt;
      for (let q = 0; q < 3; q++) a[j + q] += v[j + q] * dt;
      if (a[j + 1] < 1.64 && Math.hypot(a[j], a[j + 2]) < 3.7) {
        a[j + 1] = 1.64;
        v[j + 1] = Math.abs(v[j + 1]) * .35;
        v[j] *= .7;
        v[j + 2] *= .7;
      }
      const s = .045;
      stroke(
        [a[j] - v[j] * s, a[j + 1] - v[j + 1] * s, a[j + 2] - v[j + 2] * s, a[j], a[j + 1], a[j + 2]],
        .026,
        sCol[i],
        clamp(sLife[i] * 1.9),
        0,
        true
      );
    }
  }
  // Three emitters on the table. The welding beams and the bolts start here.
  const emitters = [0, 1, 2].map(i => {
    const a = i / 3 * tau + .5;
    const foot3 = V3(Math.cos(a) * 2.4, 1.64, Math.sin(a) * 2.4);
    const e = glowing(flat(add(new T.RingGeometry(.09, .14, 32), 0xffffff, 0)));
    e.position.copy(foot3);
    return { foot3, e };
  });
  // Rings that run out over the table when a file is saved or a task is finished.
  const rings = [0, 1, 2].map(() => {
    const m = glowing(flat(add(aura(.9, .98, 1.12), 0xffffff, 0, { vertexColors: true })));
    m.position.y = 1.63;
    return { m, t: 9 };
  });
  let ringNext = 0;
  const ring = wait => {
    const q = rings[ringNext++ % 3];
    q.t = -(wait || 0);
  };
  // A scan ring that travels up and down the hologram while it is traced or polished.
  const scan = glowing(
    flat(add(aura(1.7, 2.05, 2.16), 0xffffff, 0, { vertexColors: true, side: T.DoubleSide }))
  );
  const fx = (geo, u, vert, frag) => {
    const m = glowing(
      new T.Mesh(
        geo,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          extensions: { derivatives: true },
          uniforms: { c: light.tint, t: light.t, k: { value: 0 }, ...u },
          vertexShader: vert,
          fragmentShader: `
uniform vec3 c;
uniform float t, k;
` + frag
        })
      )
    );
    m.visible = false;
    return m;
  };
  // Print: the layer being laid down, a fine grid with a hot spot under the nozzle.
  const sheet = flat(
    fx(new T.PlaneGeometry(2.6, 2.6), { spot: { value: new T.Vector2() }, r: { value: 1 } }, `
varying vec2 p;
void main() {
  p = position.xy;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.);
}
`, `
uniform vec2 spot;
uniform float r;
varying vec2 p;
float g(float v) {
  float f = fwidth(v);
  return 1.-smoothstep(0., f*1.4, abs(fract(v+.5)-.5));
}
void main() {
  float d = length(p), e = fwidth(d);
  float inside = 1.-smoothstep(r-e, r, d);
  float line = max(g(p.x*9.), g(p.y*9.));
  float rim = 1.-smoothstep(.012, .012+e*1.6, abs(d-r));
  float hot = exp(-dot(p-spot, p-spot)*9.);
  gl_FragColor = vec4((mix(c, vec3(1.), hot*.5)*(line*(.16+hot*1.1)+.05+hot*.35)*inside+c*rim*.95)*k, 1.);
}
`)
  );
  holo.add(sheet);
  // Wrap-up: a faceted shell closes around the finished shape and light runs over its facets.
  const shell3 = (() => {
    const g = new T.IcosahedronGeometry(2.28, 2);
    const n = g.getAttribute("position").count;
    const b = new Float32Array(n * 3);
    const id = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      b[i * 3 + i % 3] = 1;
      id[i] = Math.floor(i / 3) * .618 % 1;
    }
    g.setAttribute("bar", new T.BufferAttribute(b, 3));
    g.setAttribute("id", new T.BufferAttribute(id, 1));
    return fx(g, { up: { value: 0 } }, `
attribute vec3 bar;
attribute float id;
varying vec3 b, p, n, v;
varying float f;
void main() {
  b = bar;
  f = id;
  p = position;
  vec4 m = modelViewMatrix*vec4(position, 1.);
  n = normalMatrix*normal;
  v = -m.xyz;
  gl_Position = projectionMatrix*m;
}
`, `
uniform float up;
varying vec3 b, p, n, v;
varying float f;
void main() {
  float d = min(b.x, min(b.y, b.z)), w = fwidth(d);
  float line = 1.-smoothstep(w*.5, w*1.7, d);
  float face = 1.-abs(dot(normalize(n), normalize(v)));
  float y = p.y/4.56+.5, on = smoothstep(0., .06, up*1.25-y-f*.16), edge = on*(1.-smoothstep(0., .22, up*1.25-y-f*.16));
  float run = pow(.5+.5*sin(t*1.7+f*6.28+p.y*2.), 14.);
  gl_FragColor = vec4(mix(c, vec3(1.), edge*.5)*(line*(.1+.4*face)+run*.1+edge*.45+pow(face, 4.)*.16)*on*k, 1.);
}
`);
  })();
  holo.add(shell3);
  // A saved file: its code pours up through the hologram, or a wave of light runs out from the middle.
  const pour = fx(
    new T.CylinderGeometry(1.75, 1.15, 4.3, 72, 1, true),
    { code: light.code, up: { value: 0 } },
    `
varying vec2 q;
varying vec3 n, v;
void main() {
  q = uv;
  vec4 m = modelViewMatrix*vec4(position, 1.);
  n = normalMatrix*normal;
  v = -m.xyz;
  gl_Position = projectionMatrix*m;
}
`,
    `
uniform sampler2D code;
uniform float up;
varying vec2 q;
varying vec3 n, v;
void main() {
  float s = texture2D(code, vec2(q.x*1.5, q.y*.34-t*.16)).r;
  float head = up*1.9-q.y, body = smoothstep(0., .05, head)*exp(-max(0., head)*1.9);
  float front = exp(-head*head*900.);
  float f = abs(dot(normalize(n), normalize(v)));
  gl_FragColor = vec4(mix(c, vec3(1.), front*.6)*((s*1.5+.07)*body*(.35+.65*f)+front*.5)*smoothstep(1., .8, q.y)*k, 1.);
}
`
  );
  pour.position.y = 3.78;
  S.add(pour);
  const bubble = fx(new T.SphereGeometry(1, 64, 40), {}, `
varying vec3 n, v;
void main() {
  vec4 m = modelViewMatrix*vec4(position, 1.);
  n = normalMatrix*normal;
  v = -m.xyz;
  gl_Position = projectionMatrix*m;
}
`, `
varying vec3 n, v;
void main() {
  float f = 1.-abs(dot(normalize(n), normalize(v)));
  gl_FragColor = vec4(mix(c, vec3(1.), pow(f, 8.)*.6)*(pow(f, 5.)*1.1+.015)*k, 1.);
}
`);
  S.add(bubble);
  let pourT = 9;
  // Drones: small craft that fetch loose pieces and set them in place.
  const DR = 6;
  const drones = Array.from(
    { length: DR },
    (_, i) => {
      const m = glowing(new T.Group());
      const a = i / DR * tau + .2;
      const hull = glowing(add(new T.OctahedronGeometry(.085), 0xffffff, .95, { wireframe: true }));
      const hoop = glowing(flat(add(new T.TorusGeometry(.15, .008, 6, 36), 0xffffff, .9)));
      hull.scale.y = .6;
      m.add(hull, hoop);
      S.add(m);
      m.visible = false;
      return {
        m,
        hull,
        hoop,
        dock: V3(Math.cos(a) * 3.05, 1.72, Math.sin(a) * 3.05),
        at: V3(),
        trail: [],
        hold: null
      };
    }
  );
  const bolts = [];
  // Light that flows from whoever is working into the hologram.
  const FL = 56;
  const flows = seats.map(() => {
    const d = glowing(dots(FL, .19, 1));
    d.frustumCulled = false;
    S.add(d);
    return { d, k: 0, to: new Int32Array(FL).fill(-1), was: new Float32Array(FL) };
  });
  function landing(s) { // a built point on the side that faces this AI, in the part being worked on
    let best = 1e9;
    let bi = -1;
    const from3 = work > .3 && patch.idx && patch.idx.length ? patch.idx : null;
    for (let q = 0; q < 14; q++) {
      const i = from3 ? from3[Math.random() * from3.length | 0] : Math.random() * N | 0;
      if (!solid(i) || away[i]) continue;
      surface(i, tmp);
      const d = Math.abs(tmp.x - s.base.x) + Math.abs(tmp.z - s.base.z) * .5 + Math.random() * .8;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    return bi;
  }
  // Saves take turns: sparks and a ring, code pouring up, a wave of light. A finished task gets all three.
  function burst(big) {
    if (calm) {
      flash = .6;
      return;
    }
    flash = big ? 1 : .8;
    const v = big ? 3 : saveKind++ % 3;
    if (v !== 1) ring(0);
    if (big) {
      ring(.18);
      ring(.36);
    }
    if (v === 1 || big) pourT = 0;
    if (v === 2 || big) wave = 0;
    if (v === 0 || big) spark(tmp.copy(holo.position), big ? 220 : 110, big ? 3.4 : 2.6, tint);
    if (!big && work > .3 && patch.t > patch.len * .5) patch.t = patch.len;
  }
  // How much of the hologram is built, 0 to 1. Finished stages set the floor of it and every saved file adds a slice.
  const counts = new Map();
  function builtTo(b, r) {
    const c = counts.get(r);
    const n = c && c.run === (b.run || "") ? c.n : 0;
    return b.phase === "plan" ? .12 : b.phase === "wrap" ? .92 : Math.min(.86, .34 + n * .065);
  }
  function span(a) {
    if (a.lo === undefined) {
      let lo = 9;
      let hi = -9;
      for (let i = 1; i < a.length; i += 3) {
        if (a[i] < lo) lo = a[i];
        if (a[i] > hi) hi = a[i];
      }
      a.lo = lo;
      a.hi = hi;
    }
    return a;
  }
  // The real surface. Tools only touch points that are part of this room's shape and already in place.
  const solid = i => form < .02 || (to[i * 3 + 1] - to.lo) / (to.hi - to.lo) < level - .035;
  const surface = (i, o) => world(pos.array[i * 3], pos.array[i * 3 + 1], pos.array[i * 3 + 2], o);
  const SLABS = 16;
  function fitPatch() { // the points of the patch that can be touched, and how wide the shape is at each height
    const idx = patch.idx = [];
    const g = patch.slabs = Array.from({ length: SLABS }, () => ({ x: 0, z: 0, r: 0, n: 0 }));
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const x = to[j] - patch.x;
      const y = to[j + 1] - patch.y;
      const z = to[j + 2] - patch.z;
      if (x * x + y * y + z * z > R * R || !solid(i)) continue;
      idx.push(i);
      const q = g[Math.min(SLABS - 1, Math.floor((y + R) / (2 * R) * SLABS))];
      q.x += to[j];
      q.z += to[j + 2];
      q.n++;
    }
    for (const q of g)
      if (q.n) {
        q.x /= q.n;
        q.z /= q.n;
      }
    for (const i of idx) {
      const j = i * 3;
      const q = g[Math.min(SLABS - 1, Math.floor((to[j + 1] - patch.y + R) / (2 * R) * SLABS))];
      q.r += ((to[j] - q.x) ** 2 + (to[j + 2] - q.z) ** 2) / q.n;
    }
    for (const q of g) q.r = Math.min(R, Math.sqrt(q.r) * 1.45 + .05);
    let top = 0;
    g.forEach((q, i) => {
      if (q.n > 3) top = i;
    });
    patch.top = (top + 1) / SLABS; // where the built part of the patch ends
    for (let i = 0; i < SLABS; i++)
      if (g[i].n < 4) {
        let a = 1;
        while (a < SLABS && !(g[i - a] && g[i - a].n > 3) && !(g[i + a] && g[i + a].n > 3)) a++;
        const q = g[i - a] && g[i - a].n > 3 ? g[i - a] : g[i + a];
        if (q) g[i] = { x: q.x, z: q.z, r: q.r, n: 0 };
      }
  }
  const slabAt = (h, o) => {
    const v = clamp(h) * (SLABS - 1);
    const a = patch.slabs[Math.floor(v)];
    const b = patch.slabs[Math.ceil(v)];
    const f = v % 1;
    o.x = a.x + (b.x - a.x) * f;
    o.z = a.z + (b.z - a.z) * f;
    o.r = a.r + (b.r - a.r) * f;
    return o;
  };
  const slab = {};
  // The point of the patch nearest to a place in the hologram; height counts double so a tool stays on its layer.
  function touch(x, y, z) {
    let best = 1e9;
    let bi = -1;
    for (const i of patch.idx || []) {
      const j = i * 3;
      const d = (to[j] - x) ** 2 + (to[j + 1] - y) ** 2 * 4 + (to[j + 2] - z) ** 2;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    return bi;
  }
  // Work happens at the edge of the built part.
  function pickPatch(kind) {
    span(to);
    let i = 0;
    let best = 9;
    for (let q = 0; q < 24; q++) {
      const c = Math.floor(Math.random() * N) * 3;
      const d =
        Math.abs((to[c + 1] - to.lo) / (to.hi - to.lo) - Math.min(1, level) + .15) + Math.random() * .12;
      if (d < best) {
        best = d;
        i = c;
      }
    }
    patch.x = to[i];
    patch.y = to[i + 1];
    patch.z = to[i + 2];
    patch.t = 0;
    if (!bag.length) {
      bag = Object.keys(METHODS);
      for (let q = bag.length - 1; q > 0; q--) {
        const w = Math.floor(Math.random() * (q + 1));
        [bag[q], bag[w]] = [bag[w], bag[q]];
      }
      if (bag[bag.length - 1] === lastKind) bag.unshift(bag.pop());
    }
    patch.kind = lastKind = METHODS[kind] ? kind : bag.pop();
    patch.len = METHODS[patch.kind];
    bolts.length = 0;
    fitPatch();
    cutCells();
  }
  // Drones, blocks and bolts work on whole pieces: the patch is cut into small cubes that move as one.
  const cellOf = new Int16Array(N).fill(-1);
  const heat = new Float32Array(N);
  const away = new Uint8Array(N);
  function cutCells() {
    cellOf.fill(-1);
    const size = { drones: .5, blocks: .62, arc: .4 }[patch.kind];
    const cells = patch.cells = [];
    if (!size) return;
    const seen = new Map();
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const x = to[j] - patch.x;
      const y = to[j + 1] - patch.y;
      const z = to[j + 2] - patch.z;
      if (x * x + y * y + z * z > R * R || !solid(i)) continue;
      const a = Math.round(x / size);
      const b = Math.round(y / size);
      const c = Math.round(z / size);
      const id = a + "," + b + "," + c;
      let n = seen.get(id);
      if (n === undefined) {
        n = cells.length;
        seen.set(id, n);
        cells.push({
          n,
          m: [],
          x: patch.x + a * size,
          y: patch.y + b * size,
          z: patch.z + c * size,
          e: 0,
          hot: 0,
          set: false
        });
      }
      cellOf[i] = n;
      cells[n].m.push(i);
    }
    // Each piece knows the middle of its own points and the point nearest to it, so beams and bolts end on the shape.
    for (const c of cells) {
      let x = 0;
      let y = 0;
      let z = 0;
      let best = 1e9;
      for (const i of c.m) {
        x += to[i * 3];
        y += to[i * 3 + 1];
        z += to[i * 3 + 2];
      }
      x /= c.m.length;
      y /= c.m.length;
      z /= c.m.length;
      for (const i of c.m) {
        const d = (to[i * 3] - x) ** 2 + (to[i * 3 + 1] - y) ** 2 + (to[i * 3 + 2] - z) ** 2;
        if (d < best) {
          best = d;
          c.i = i;
        }
      }
      if (patch.kind !== "blocks") {
        c.x = x;
        c.y = y;
        c.z = z;
      }
    }
    const order = [...cells].sort((a, b) => a.y - b.y + (Math.random() - .5) * .5);
    const rounds = Math.ceil(cells.length / DR);
    patch.size = size;
    patch.dur = .64 / Math.max(1, rounds);
    patch.order = order;
    order.forEach((c, q) => {
      const l = Math.hypot(c.x, c.z) || 1;
      const s = Math.random() * 1.3 - .65;
      const far = patch.kind === "blocks" ? 1 + Math.random() * .7 : .8 + Math.random() * .8;
      c.dx = (c.x / l + s) * far;
      c.dz = (c.z / l - s) * far;
      c.dy = (Math.random() - .25) * far * .7;
      c.spin = (Math.random() - .5) * 3;
      c.key =
        patch.kind === "drones"
          ? .24 + Math.floor(q / DR) * patch.dur + (q % DR) * .008
          : patch.kind === "arc"
          ? .24 + Math.floor(q / order.length * 9) * .07
          : .24 + q / order.length * .54;
    });
  }
  function moveCells(k) {
    const open = smooth(0, .18, k);
    for (const c of patch.cells) {
      const u =
        patch.kind === "drones"
          ? smooth(.5, 1, (k - c.key) / patch.dur)
          : patch.kind === "blocks"
          ? clamp((k - c.key) / .11) ** 3
          : k >= c.key
          ? 1
          : 0;
      c.e = open * (1 - u);
      if (u >= 1 && !c.set) {
        c.set = true;
        c.hot = 1;
        if (work > .3) spark(surface(c.i, tmp), patch.kind === "blocks" ? 7 : 3, 1.2, tint);
      }
    }
  }
  // How far point i is from its place, 0 to 1. The patch closes from the bottom up.
  function gap(i, x, y, z) {
    const dx = x - patch.x;
    const dy = y - patch.y;
    const dz = z - patch.z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d > R * R) return 0;
    const k = patch.t / patch.len;
    const h = (dy + R) / (2 * R);
    const key =
      patch.kind === "print"
        ? .15 + .6 * Math.floor(h * 16) / 16 + .02 * lag[i]
        : (patch.kind === "weld" ? .21 : .3) + .5 * h + .07 * lag[i];
    return smooth(0, .2, k) * (1 - smooth(key, key + .1, k));
  }
  // Where a loose point waits, for each way of building. The answer is left in "spot3"; welding keeps the plain drift.
  const spot3 = [0, 0, 0];
  function carry(i, x, y, z) {
    spot3[0] = x;
    spot3[1] = y;
    spot3[2] = z;
    const kind = patch.kind;
    const n = cellOf[i];
    if (n >= 0) {
      const c = patch.cells[n];
      const e = c.e * work;
      if (e < .001) return 0;
      if (kind === "arc") {
        const s = clock * 9 + i;
        const w = e * (.12 + lag[i] * .5);
        const l = Math.hypot(x, z) || 1;
        spot3[0] = x + x / l * w + Math.sin(s * 1.3) * .05 * e;
        spot3[1] = y + Math.sin(i * 7.7) * w * .7 + Math.sin(s) * .05 * e;
        spot3[2] = z + z / l * w + Math.cos(s * 1.7) * .05 * e;
        return e;
      }
      const a = c.spin * e;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const rx = x - c.x;
      const rz = z - c.z;
      const bob = Math.sin(clock * 1.6 + n) * .05 * e;
      spot3[0] = c.x + rx * ca - rz * sa + c.dx * e;
      spot3[1] = y + c.dy * e + bob;
      spot3[2] = c.z + rx * sa + rz * ca + c.dz * e;
      return e;
    }
    if (kind !== "print" && kind !== "weave") return 0;
    const e = gap(i, x, y, z) * work;
    if (e < .001) return 0;
    const rx = x - patch.x;
    const rz = z - patch.z;
    if (kind === "print") {
      const h1 = i * .7548777 % 1;
      const a = clock * 1.4 + (i * .5698403 % 1) * 6.283;
      const w = .3 * Math.sqrt(1 - (h1 * 2 - 1) ** 2);
      const q = e * e;
      spot3[0] = x + (patch.x + Math.cos(a) * w - x) * e;
      spot3[1] = y + (patch.y + R + .62 + (h1 - .5) * .5 - y) * (.4 * e + .6 * q);
      spot3[2] = z + (patch.z + Math.sin(a) * w - z) * e;
    } else {
      const a = e * (1.5 + lag[i] * 1.3);
      const g = 1 + e * (.25 + lag[i] * .5);
      const ca = Math.cos(a) * g;
      const sa = Math.sin(a) * g;
      spot3[0] = patch.x + rx * ca - rz * sa;
      spot3[1] = y + e * (.1 + lag[i] * .5);
      spot3[2] = patch.z + rx * sa + rz * ca;
    }
    return e;
  }
  // The tool that goes with each way of building. k runs from 0 to 1 over one patch.
  const TOOLS = {
    weld(k, on, dt) { // three beams meet where the edge closes
      if (on < .01) return;
      const h = clamp((k - .43) / .5) * Math.min(1, patch.top);
      const y = (h * 2 - 1) * R;
      const a = clock * 3.1;
      const q3 = slabAt(h, slab);
      const hit = touch(q3.x + Math.cos(a) * q3.r, patch.y + y, q3.z + Math.sin(a) * q3.r);
      if (hit < 0) return;
      surface(hit, weldW);
      heat[hit] = 1;
      patch.hit = hit;
      sparkAt -= dt;
      if (sparkAt <= 0) {
        sparkAt = .03 + Math.random() * .06;
        spark(weldW, 5 + Math.random() * 7 | 0, 1.6, mixC.copy(tint).lerp(EMBER, .45));
      }
      const flick = .8 + .2 * Math.sin(clock * 41) * Math.sin(clock * 23);
      for (const q of emitters) {
        stroke(path(q.foot3, weldW), .055, tint, on * flick * .85, 1);
        glint(q.foot3, .28, tint, on * .7);
      }
      glint(weldW, .55 + .12 * flick, mixC.copy(tint).lerp(EMBER, .35), on * flick);
      glint(weldW, .16, WHITE, on);
    },
    print(k, on) { // layer by layer, fed from a small cloud above
      const h = Math.floor(clamp((k - .24) / .6) * 16) / 16;
      const y = (h * 2 - 1) * R;
      const q3 = slabAt(Math.min(h, patch.top), slab);
      const r = Math.max(.16, q3.r);
      const hit = touch(q3.x + Math.sin(clock * 7.3) * r, patch.y + y, q3.z + Math.sin(clock * 1.9 + 1) * r);
      patch.hit = hit;
      sheet.visible = on > .01 && hit >= 0 && h <= patch.top;
      if (!sheet.visible) return;
      const nx = to[hit * 3] - q3.x;
      const nz = to[hit * 3 + 2] - q3.z;
      sheet.position.set(q3.x, patch.y + y, q3.z);
      const u = sheet.material.uniforms;
      u.r.value += (r - u.r.value) * .25;
      u.k.value = on;
      u.spot.value.set(nx, -nz);
      const from3 = world(patch.x, patch.y + R + .62, patch.z);
      const tip3 = world(to[hit * 3], to[hit * 3 + 1], to[hit * 3 + 2]);
      const head = V3(tip3.x, tip3.y + .2, tip3.z);
      stroke(path(from3, head), .03, tint, on * .5, 1);
      stroke(path(head, tip3), .05, tint, on, 1);
      glint(tip3, .3, tint, on);
      glint(from3, .5, tint, on * .4);
      if (Math.random() < .25) spark(tip3, 1, .7, tint);
    },
    drones(k, on, dt) {
      drones.forEach((d, q) => {
        const mine = patch.order.filter((_, i) => i % DR === q);
        const t = (k - .24 - q * .008) / patch.dur;
        const j = Math.floor(t);
        const u = t - j;
        const lift = c => world(c.x + c.dx, c.y + c.dy + .22, c.z + c.dz);
        const put = c => world(c.x + c.dx * .12, c.y + .22, c.z + c.dz * .12);
        const go = tmp;
        d.hold = null;
        if (!mine.length) go.copy(d.dock);
        else if (t < 0) {
          go.copy(d.dock).lerp(lift(mine[0]), smooth(.03, .22, k));
          go.y += Math.sin(smooth(.03, .22, k) * Math.PI) * .5;
        } else if (j < mine.length) {
          const c = mine[j];
          if (u < .5) go.copy(j ? put(mine[j - 1]) : lift(c)).lerp(lift(c), smooth(0, .46, u));
          else {
            go.copy(lift(c)).lerp(put(c), smooth(.5, 1, u));
            d.hold = c;
          }
        } else {
          const s = smooth(0, .12, k - (.24 + q * .008 + mine.length * patch.dur));
          go.copy(put(mine[mine.length - 1])).lerp(d.dock, s);
          go.y += Math.sin(s * Math.PI) * .6;
        }
        if (!d.m.visible) {
          d.at.copy(d.dock);
          d.trail.length = 0;
        }
        d.m.visible = true;
        d.at.lerp(go, 1 - Math.exp(-dt * 18));
        d.m.position.copy(d.at);
        d.hoop.rotation.z = clock * 5;
        d.m.rotation.set(Math.sin(clock * 3 + q) * .25, clock * 1.4 + q, Math.cos(clock * 2.6 + q) * .25);
        const show = work * smooth(0, .06, k) * (1 - smooth(.95, 1, k));
        d.hull.material.opacity = d.hoop.material.opacity = show;
        d.hull.material.color.copy(tint).lerp(WHITE, .55);
        d.hoop.material.color.copy(tint);
        d.trail.push(d.at.x, d.at.y, d.at.z);
        if (d.trail.length > 54) d.trail.splice(0, 3);
        if (d.trail.length > 6) stroke(d.trail, .035, tint, show * .55, 0, true);
        glint(d.at, .34, tint, show * .75);
        if (d.hold) {
          const c = d.hold;
          const p = surface(c.i);
          stroke(path(d.at, p), .03, tint, show * .9, 1);
          glint(p, .3, tint, show * .45);
        }
      });
    },
    blocks(k) { // framed blocks fly in, turn into line and lock
      const s = patch.size * .5;
      const P = [];
      for (const c of patch.cells) {
        const near = c.set ? c.hot * .8 : smooth(-.14, .02, k - c.key) * .75 + .1 * smooth(0, .18, k);
        const p = near * work;
        if (p < .02) continue;
        const e = c.e * work;
        const a = c.spin * e;
        const ca = Math.cos(a) * s;
        const sa = Math.sin(a) * s;
        const X = c.x + c.dx * e;
        const Y = c.y + c.dy * e;
        const Z = c.z + c.dz * e;
        for (let q = 0; q < 8; q++) {
          const u = q & 1 ? 1 : -1;
          const v = q & 4 ? 1 : -1;
          P[q] = world(X + u * ca - v * sa, Y + (q & 2 ? s : -s), Z + u * sa + v * ca, P[q] || V3());
        }
        for (const [u, v] of [
          [0, 1],
          [2, 3],
          [4, 5],
          [6, 7],
          [0, 2],
          [1, 3],
          [4, 6],
          [5, 7],
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7]
        ])
          stroke(
            [P[u].x, P[u].y, P[u].z, P[v].x, P[v].y, P[v].z],
            .016 + c.hot * .016,
            mixC.copy(tint).lerp(WHITE, c.hot * .5),
            p * .8
          );
        if (!c.set && k > c.key) {
          const o = world(c.x, c.y, c.z, tmp);
          glint(o, .3, tint, p * .5);
        }
      }
    },
    arc(k, on, dt) { // each strike locks a handful of pieces
      const step9 = Math.floor((k - .24) / .07);
      if (k > .24 && step9 < 9 && patch.struck !== step9 && on > .1) {
        patch.struck = step9;
        const hit = patch.order.filter((_, q) => Math.floor(q / patch.order.length * 9) === step9);
        const q = emitters[step9 % 3];
        hit.slice(0, 3).forEach((c, i) => bolts.push({
          a: i ? V3().copy(bolts[bolts.length - i].b) : q.foot3,
          ai: i ? hit[0].i : -1,
          i: c.i,
          b: surface(c.i),
          t: 0,
          wide: i ? .06 : .11
        }));
        if (hit.length) {
          flash = Math.max(flash, .22);
          spark(surface(hit[0].i), 16, 1.9, tint);
        }
      }
      for (const b of bolts) {
        b.t += dt;
        const l = clamp(1 - b.t / .42);
        if (!l) continue;
        surface(b.i, b.b);
        if (b.ai >= 0) surface(b.ai, b.a);
        if (!b.p || (b.next -= dt) <= 0) {
          b.next = .05;
          b.p = jag(b.a, b.b, 13, .2);
          const m = 3 * (4 + Math.random() * 5 | 0);
          const f = V3(b.p[m], b.p[m + 1], b.p[m + 2]);
          b.side = jag(
            f,
            V3(f.x + (Math.random() - .5) * 1.3, f.y + Math.random() * .7, f.z + (Math.random() - .5) * 1.3),
            6,
            .13
          );
        }
        const p = l * (.7 + .3 * Math.random()) * work;
        stroke(b.p, b.wide, tint, p * 1.3);
        stroke(b.side, b.wide * .5, tint, p * .6);
        glint(b.b, .6 * l + .15, tint, p);
        glint(b.a, .4, tint, p * .8);
      }
      if (Math.random() < .3 && on > .2) {
        const c = patch.cells[Math.random() * patch.cells.length | 0];
        if (c && !c.set) {
          const a = surface(c.i);
          stroke(
            jag(
              a,
              V3(
                a.x + (Math.random() - .5) * .9,
                a.y + (Math.random() - .5) * .9,
                a.z + (Math.random() - .5) * .9
              ),
              6,
              .1
            ),
            .022,
            tint,
            on * .8
          );
        }
      }
    },
    weave(k, on) { // three threads wind upward and pull the points in with them
      if (on < .01) return;
      const top3 = clamp((k - .28) / .58) * patch.top;
      for (let q = 0; q < 3; q++) {
        const a = [];
        const M = 44;
        let end;
        for (let i = 0; i < M; i++) {
          const h = top3 - (1 - i / (M - 1)) * .34;
          if (h < 0) continue;
          const y = (h * 2 - 1) * R;
          const q3 = slabAt(h, slab);
          const r = q3.r + .06;
          const w = h * 21 + q * tau / 3;
          end = world(q3.x + Math.cos(w) * r, patch.y + y, q3.z + Math.sin(w) * r, tmp);
          a.push(end.x, end.y, end.z);
        }
        if (a.length > 6) {
          stroke(a, .06, tint, on * 1.2, .5, true);
          glint(end, .34, tint, on);
          glint(end, .1, WHITE, on);
          if (Math.random() < .2) spark(end, 1, .6, tint);
        }
      }
    }
  };
  function jag(a, b, n, rough) {
    const l = a.distanceTo(b);
    const v = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const w = Math.sin(u * Math.PI) * rough * Math.min(1.4, l * .6);
      v.push(
        a.x + (b.x - a.x) * u + (Math.random() - .5) * 2 * w,
        a.y + (b.y - a.y) * u + (Math.random() - .5) * 2 * w,
        a.z + (b.z - a.z) * u + (Math.random() - .5) * 2 * w
      );
    }
    return v;
  }
  function reach(y) { // how far out the shape reaches at this height
    span(to);
    if (!to.wide) {
      const w = new Float32Array(24);
      for (let i = 0; i < to.length; i += 3) {
        const q = Math.min(23, Math.max(0, Math.floor((to[i + 1] + 2.3) / 4.6 * 24)));
        w[q] = Math.max(w[q], Math.hypot(to[i], to[i + 2]));
      }
      to.wide = w.map((v, i) => Math.max(.25, ((w[i - 1] ?? v) + v * 2 + (w[i + 1] ?? v)) / 4));
    }
    const v = clamp((y + 2.3) / 4.6) * 23;
    const a = Math.floor(v);
    const b = Math.ceil(v);
    return to.wide[a] + (to.wide[b] - to.wide[a]) * (v % 1);
  }
  // Planning, second look: a measuring frame around the shape, with a slice moving through it.
  function measuring(p) {
    if (p < .01) return;
    span(to);
    if (to.wx === undefined) {
      to.wx = to.wz = 0;
      for (let i = 0; i < to.length; i += 3) {
        to.wx = Math.max(to.wx, Math.abs(to[i]));
        to.wz = Math.max(to.wz, Math.abs(to[i + 2]));
      }
    }
    const X = to.wx + .14;
    const Z = to.wz + .14;
    const lo = to.lo - .12;
    const hi = to.hi + .12;
    const L = .34;
    const line3 = (x, y, z, x2, y2, z2, w, o) => stroke(
      path(world(x, y, z), world(x2, y2, z2)),
      w,
      tint,
      p * o
    );
    for (const x of [-X, X])
      for (const y of [lo, hi])
        for (const z of [-Z, Z]) {
          line3(x, y, z, x - Math.sign(x) * L, y, z, .02, .9);
          line3(x, y, z, x, y + (y === lo ? L : -L), z, .02, .9);
          line3(x, y, z, x, y, z - Math.sign(z) * Math.min(L, Z * .8), .02, .9);
        }
    for (let i = 0; i <= 20; i++) {
      const y = lo + (hi - lo) * i / 20;
      const big = i % 5 ? .07 : .16;
      line3(X, y, Z, X + big, y, Z, .011, .7);
      line3(-X, y, -Z, -X - big, y, -Z, .011, .7);
    }
    sliceX = Math.sin(clock * .9) * X;
    const c = [
      world(sliceX, lo, -Z),
      world(sliceX, hi, -Z),
      world(sliceX, hi, Z),
      world(sliceX, lo, Z),
      world(sliceX, lo, -Z)
    ];
    stroke(path(...c), .022, tint, p * .8, .6);
  }
  function effects(dt, k) {
    const b = now;
    const live = ! !b && nowRoom === onTable;
    const p = live ? b.phase : "";
    work += ((p === "work" ? 1 : 0) - work) * k;
    plan += ((p === "plan" ? 1 : 0) - plan) * k;
    wrap += ((p === "wrap" ? 1 : 0) - wrap) * k;
    flash = Math.max(0, flash - dt * 1.1);
    form += ((live ? 1 : 0) - form) * k * .6;
    level += ((live ? builtTo(b, onTable) : 1.2) - level) * (1 - Math.exp(-dt * 1.1));
    light.b.value = form;
    if (!calm) light.flow.value += dt * (.55 + form * .9);
    light.sw.value = calm ? 1 : Math.min(1, light.sw.value + dt / 2.6);
    fillWalls();
    holo.updateMatrixWorld();
    if (!calm && work > .02) {
      patch.t += dt;
      if (patch.t >= patch.len) pickPatch();
    }
    const f = patch.t / patch.len;
    const on = calm ? 0 : work * smooth(.2, .28, f) * (1 - smooth(.88, .94, f));
    const busy = !calm && work > .02 && f < 1;
    quads = 0;
    sheet.visible = false;
    for (const c of patch.cells) c.hot = Math.max(0, c.hot - dt * 1.8);
    if (busy) {
      moveCells(f);
      TOOLS[patch.kind](f, on, dt);
    }
    if (!busy || patch.kind !== "drones") for (const d of drones) d.m.visible = false;
    for (const q of emitters) {
      q.e.material.color.copy(tint);
      q.e.material.opacity =
        Math.max(work, plan, wrap) * (.45 + .4 * (patch.kind === "weld" || patch.kind === "arc" ? on : 0));
    }
    // Planning and wrap-up each have two looks that take turns: the scan ring, then the measuring frame or the shell.
    trace += ((calm || Math.floor(clock / 6.5) % 2 === 0 ? 1 : 0) - trace) * k;
    scanOn = Math.max(plan, wrap) * trace;
    measure = plan * (1 - trace);
    measuring(measure);
    const y = calm ? 0 : Math.sin(clock * (plan > wrap ? 1.1 : 1.9)) * 1.75;
    scan.visible = scanOn > .01;
    scan.position.set(0, holo.position.y + y, 0);
    scan.scale.setScalar(
      lookOf(current3) === "track" ? .62 + .38 * Math.sqrt(Math.max(0, 1 - y * y / 5)) : (reach(y) + .2) / 2.1
    );
    scan.material.opacity = scanOn * .8;
    scan.material.color.copy(tint);
    {
      const s = wrap * (1 - trace);
      shell3.visible = s > .01;
      shell3.material.uniforms.k.value = Math.min(1, s * 1.6);
      shell3.material.uniforms.up.value = clamp(s * 1.1);
    }
    for (const q of rings) {
      q.t += dt;
      const e = q.t / 1.25;
      const live2 = e > 0 && e < 1;
      q.m.visible = live2;
      if (live2) {
        q.m.scale.setScalar(1 + 2.6 * (1 - (1 - e) ** 2.4));
        q.m.material.opacity = (1 - e) ** 1.4;
        q.m.material.color.copy(tint).lerp(WHITE, .3);
      }
    }
    pourT += dt;
    {
      const e = pourT / 1.9;
      pour.visible = e < 1;
      pour.material.uniforms.up.value = e;
      pour.material.uniforms.k.value = 1 - smooth(.7, 1, e);
    }
    wave += dt;
    {
      const e = wave / 1.1;
      bubble.visible = e < 1;
      bubble.position.copy(holo.position);
      bubble.scale.setScalar(.3 + 2.7 * (1 - (1 - Math.min(1, e)) ** 2));
      bubble.material.uniforms.k.value = (1 - Math.min(1, e)) ** 1.3;
    }
    flySparks(dt);
    ink.visible = quads > 0;
    inkGeo.setDrawRange(0, quads * 6);
    if (quads)
      for (const [a, n] of [[iPos, 3], [iCol, 4], [iUv, 4]]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, quads * 4 * n);
        a.needsUpdate = true;
      }
    flows.forEach((q, i) => {
      const s = seats[i];
      const on = live && !calm && b.who.includes(s.id);
      q.k += ((on ? 1 : 0) - q.k) * k;
      q.d.visible = q.k > .01;
      if (!q.d.visible) return;
      const a = q.d.geometry.getAttribute("position");
      const c = q.d.geometry.getAttribute("color");
      const t = s.color;
      for (let n = 0; n < FL; n++) {
        const u = (n / FL + clock * .32) % 1;
        const v = 1 - u;
        if (u < q.was[n] || q.to[n] < 0) {
          if (q.to[n] >= 0 && u < q.was[n]) heat[q.to[n]] = Math.max(heat[q.to[n]], .85);
          q.to[n] = landing(s);
        }
        q.was[n] = u;
        if (q.to[n] < 0) {
          c.setXYZ(n, 0, 0, 0);
          continue;
        }
        const e = surface(q.to[n], tmp);
        const z = Math.sin(n * 7.3 + clock * 2) * .09 * v;
        const x0 = s.base.x * .8;
        const my = Math.max(3, e.y) + .75 + z;
        const m = smooth(.12, .88, u);
        const l = smooth(0, .12, u) * (.8 + .7 * lag[n]) * (1 + .6 * smooth(.85, 1, u)) * q.k;
        a.setXYZ(
          n,
          v * v * x0 + 2 * u * v * (x0 * .45 + e.x * .55) + u * u * e.x,
          v * v * 3 + 2 * u * v * my + u * u * e.y + z,
          v * v * -.7 + 2 * u * v * (z + e.z * .5) + u * u * e.z
        );
        c.setXYZ(
          n,
          (t.r + (tint.r - t.r) * m) * l,
          (t.g + (tint.g - t.g) * m) * l,
          (t.b + (tint.b - t.b) * m) * l
        );
      }
      a.needsUpdate = c.needsUpdate = true;
    });
  }
  function watchBuild() { // the state is read twice a second. The drawing itself never asks for anything.
    const before = now && nowRoom === onTable ? now : null;
    const ran = before && before.run;
    now = building(onTable);
    nowRoom = onTable;
    const run = host && host.run;
    if (now) now.run = run && runRoom(run) === onTable && /^(plan|work|wrap)/.test(run.phase) ? run.post : "";
    if (ran && run && run.post === ran && run.phase === "done")
      burst(true); // finished: the whole hologram locks in
    title.classList.toggle("building", ! !now);
    const span = title.lastChild;
    const words = now ? buildLine(now) : title.dataset.line || "";
    if (span && span.textContent !== words) span.textContent = words;
    for (const el of picks.querySelectorAll("button")) {
      const on = ! !building(+el.dataset.r);
      el.classList.toggle("building", on);
    }
  }
  // Studio servers from before this update do not send these; everything else still works.
  const wallCode = new Map();
  function saved(e) {
    try {
      const d = JSON.parse(e.data);
      if (!Number.isInteger(d.r)) return;
      if (Array.isArray(d.code) && d.code.length) {
        wallCode.set(d.r, { lines: d.code, fresh: d.fresh | 0 });
        if (d.r === onTable) fillWalls();
      }
      if (!d.file) return;
      {
        const run = host && host.run;
        const id = run && runRoom(run) === d.r && /^(plan|work|wrap)/.test(run.phase) ? run.post : "";
        const c = counts.get(d.r);
        const old = saves.get(d.r);
        counts.set(
          d.r,
          c && c.run === id && (id || old && Date.now() - old.at < FRESH)
            ? { run: id, n: c.n + 1 }
            : { run: id, n: 1 }
        );
      }
      saves.set(d.r, { file: String(d.file).slice(0, 60), at: Date.parse(d.time) });
      watchBuild();
      if (d.r === onTable && !d.old && shown()) burst(false);
    } catch {}
  }
  if (typeof io !== "undefined") io.addEventListener("build", saved);

  // ---- Which project is on the table ----
  const first = r => {
    const n = notes.find(n => n.r === r && /^current state$/i.test(n.title));
    if (!n) return "";
    const m =
      n.text.match(/\*\*What it is:\*\*\s*(.+)/i) ||
        n.text.match(/\*\*Goal:\*\*\s*(.+)/i) ||
        n.text.match(/^- (.+)$/m);
    return m
        ? m[1]
          .replace(/\*\*|\[\[|\]\]/g, "")
          .split(/(?<=\.)\s/)[0]
          .slice(0, 130)
          .replace(/^./, c => c.toUpperCase())
        : "";
  };
  let onTable = 0;
  let openSet = "";
  function show(name, color, line2) {
    if (current3 !== name) {
      from = pos.array.slice();
      to = shape(name);
      blend = 0;
      current3 = name;
      turn = -.35;
      patch.t = 99;
      patch.cells = [];
      patch.idx = [];
      for (const q of flows) q.to.fill(-1);
      cellOf.fill(-1);
      heat.fill(0);
      away.fill(0);
    }
    tintTo.set(color);
    title.style.setProperty("--c", color);
    const sig = name + "|" + (line2 || "");
    if (title.dataset.sig !== sig) {
      title.dataset.sig = sig;
      title.dataset.line = line2 || "";
      title.innerHTML = "<b>" + esc(name) + "</b><span>" + esc(line2 || "") + "</span>";
      title.classList.remove("in");
      void title.offsetWidth;
      title.classList.add("in");
    }
    marks();
    watchBuild();
    wake();
  }
  function table(r) {
    onTable = r > 0 ? r : 0;
    show(rooms[onTable], colors[onTable], onTable ? first(onTable) : "Pick a project below");
  }
  function marks() {
    // With many rooms the dots show one group at a time, and the other groups wait as names beside them.
    const sets = roomGroups().filter(([, l]) => l.length);
    const many = sets.reduce((n, [, l]) => n + l.length, 0) > 14 && sets.length > 1;
    const mine = projectList[onTable]?.group || "";
    if (onTable && mine !== openSet) openSet = mine;
    if (!sets.some(([g]) => g === openSet)) openSet = "";
    const list = sets
      .filter(([g]) => !many || g === openSet || !g)
      .flatMap(([g, l]) => many && !g && openSet ? l.filter(r => !r) : l)
      .map(r => [rooms[r], r]);
    const sig =
      list.map(([n, r]) => n + colors[r]).join() + onTable + many + openSet + sets.map(([g]) => g).join();
    if (picks.dataset.sig === sig) return;
    picks.dataset.sig = sig;
    picks.innerHTML =
      list.map(([n, r]) =>
        '<button type=button data-r=' +
          r +
          ' class="' +
          (r === onTable ? "on" : "") +
          '" style="--c:' +
          colors[r] +
          '" aria-label="' +
          esc(n) +
          '"><span>' +
          esc(n) +
          "</span></button>").join("") +
        (many
          ? "<i></i>" +
            sets
              .filter(([g]) => g !== openSet)
              .map(([g]) =>
                '<button type=button class=set data-set="' + esc(g) + '">' + esc(g || "Other") + "</button>")
              .join("")
          : "");
  }
  picks.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.set !== undefined) {
      openSet = b.dataset.set;
      if (onTable) onTable = 0;
      return action("home"), marks();
    }
    const r = +b.dataset.r;
    r ? action("room", r) : action("home");
  });

  // ---- The text on the walls ----
  const ownCode = (() => {
    let depth = 0;
    const lines = [];
    for (const part of [building, gap, effects, watchBuild, step, runRoom, spark, burst, table, buildLine]
      .map(String)
      .join("\n")
      .split(/\n|(?<=[;{}])\s*/)) {
      const v = part.trim();
      if (!v) continue;
      if (v[0] === "}") depth = Math.max(0, depth - 1);
      lines.push("  ".repeat(Math.min(4, depth)) + v);
      if (v.endsWith("{")) depth++;
      if (lines.length % 9 === 0) lines.push("");
    }
    return { lines, fresh: 0 };
  })();
  const sheets = [0, 1].map(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 2048;
    const g = c.getContext("2d");
    g.font = "600 29px Consolas,'Cascadia Mono',monospace";
    g.textBaseline = "middle";
    const m = new T.CanvasTexture(c);
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.anisotropy = Math.min(2, gl.capabilities.getMaxAnisotropy());
    return { g, m };
  });
  // The first `fresh` lines are the ones that just changed: they come up often and at full strength.
  function writeSheet({ g, m }, { lines, fresh }) {
    g.globalAlpha = 1;
    g.fillStyle = "#000";
    g.fillRect(0, 0, 2048, 2048);
    g.fillStyle = "#fff";
    const rest = lines.slice(fresh);
    const some = fresh && rest.length;
    let a = 0;
    let z = 0;
    for (let i = 0; i < 256; i++) {
      const hot = fresh && (!some || (i >> 3) % 3 === 0);
      const v = hot ? lines[a++ % fresh] : rest[z++ % rest.length];
      g.globalAlpha = hot ? 1 : .6 + .4 * ((i * 37 % 10) / 10);
      g.fillText(String(v).slice(0, 29), (i >> 6) * 512 + 6, (i & 63) * 32 + 16, 500);
    }
    m.needsUpdate = true;
  }
  let face = 0;
  let onWalls = ownCode;
  let wallsAt = -9;
  // Called on every save and room change, and from the draw loop while a change is still waiting its turn.
  function fillWalls() {
    const want = wallCode.get(onTable) || ownCode;
    if (
      want === onWalls ||
      light.sw.value < 1 ||
      clock - wallsAt < 4 && onWalls !== ownCode && wallsRoom === onTable
    )
      return;
    onWalls = want;
    wallsRoom = onTable;
    wallsAt = clock;
    light.was.value = sheets[face].m;
    face ^= 1;
    writeSheet(sheets[face], want);
    light.code.value = sheets[face].m;
    light.sw.value = calm ? 1 : 0;
  }
  let wallsRoom = 0;
  writeSheet(sheets[0], ownCode);
  light.code.value = light.was.value = sheets[0].m;

  // ---- Camera: the owner's seat, with a gentle look around ----
  let yaw = 0;
  let tilt = 0;
  let near = 1;
  let wy = 0;
  let wt = 0;
  let wn = 1;
  let drag = null;
  let clock = 0;
  let lastT = 0;
  let alive = false;
  let manual = false;
  canvas.onpointerdown = e => {
    drag = [e.clientX, e.clientY, wy, wt];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (drag) {
      wy = Math.max(-.9, Math.min(.9, drag[2] - (e.clientX - drag[0]) * .004));
      wt = Math.max(-.12, Math.min(.5, drag[3] + (e.clientY - drag[1]) * .003));
    }
  };
  // The figures notice the pointer, wherever it is on the page
  addEventListener(
    "pointermove",
    e => {
      const r = canvas.getBoundingClientRect();
      if (r.width)
        for (const s of seats)
          if (s.shape)
            s.shape.watch(
              cam,
              (e.clientX - r.left) / r.width * 2 - 1,
              1 - (e.clientY - r.top) / r.height * 2
            );
    },
    { passive: true }
  );
  canvas.onpointerup = canvas.onpointercancel = () => drag = null;
  canvas.addEventListener(
    "wheel",
    e => {
      e.preventDefault();
      wn = Math.max(.6, Math.min(1.25, wn * (e.deltaY > 0 ? 1.07 : .93)));
    },
    { passive: false }
  );
  setView = v => {
    if (v === "reset") {
      wy = wt = 0;
      wn = 1;
    } else wn = Math.max(.6, Math.min(1.25, wn * (v === "in" ? .85 : 1.18)));
    wake();
  };
  jump = r => {
    table(r);
  };
  move = () => {};
  redraw = () => wake();

  const edge = document.createElement("button");
  edge.id = "floorEdge";
  edge.type = "button";
  document.body.append(edge);
  const side = v => {
    document.body.classList.toggle("floor-dock", v);
    edge.textContent = v ? "›" : "‹";
    edge.setAttribute("aria-expanded", v);
    edge.setAttribute("aria-label", v ? "Hide tasks and messages" : "Show tasks and messages");
  };
  side(false);
  edge.onclick = () => side(!document.body.classList.contains("floor-dock"));
  // The Tasks and Messages buttons open the drawer, and a second press tucks it away again.
  document.addEventListener(
    "click",
    e => {
      const b = e.target.closest("[data-a=chat],[data-a=work],[data-a=tasks]");
      if (!b || b.closest("#dock") || !document.body.classList.contains("tuck")) return;
      const same = document.getElementById(b.dataset.a === "chat" ? "cmode" : "qmode");
      side(!(document.body.classList.contains("floor-dock") && same && same.classList.contains("on")));
    },
    true
  );
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]")) side(false);
  });
  const hide = document.createElement("button");
  hide.id = "dockHide";
  hide.type = "button";
  hide.textContent = "Hide ›";
  hide.setAttribute("aria-label", "Hide tasks and messages");
  document.getElementById("switch").append(hide);
  hide.onclick = e => {
    e.stopPropagation();
    const b = document.body.classList.contains("brain-dock") && document.querySelector("#brain .edge");
    b ? b.click() : side(false);
  };
  // One bar at the top: the office light and New task move up into it, so the screen below stays clear.
  const bar = document.querySelector("header");
  const wideEnough = matchMedia("(min-width:900px)");
  const light0 = document.getElementById("connection");
  const fresh = document.querySelector("main>.row [data-a=new]");
  const row0 = fresh && fresh.parentElement;
  const seatBar = () => {
    if (light0 && fresh) {
      if (wideEnough.matches) {
        bar.querySelector(".brand").after(light0);
        bar.append(fresh);
      } else row0.append(light0, fresh);
    }
    document.body.style.setProperty("--bar", bar.offsetHeight + "px");
  };
  seatBar();
  wideEnough.addEventListener("change", seatBar);
  addEventListener("resize", () => document.body.style.setProperty("--bar", bar.offsetHeight + "px"));
  const place = () => {
    const l = document.getElementById("library");
    const c = document.body.classList;
    const free = !c.contains("home-on") && !c.contains("brain-full");
    c.toggle("tuck", free);
    c.toggle("floor-on", free && !stage.hidden && (!l || l.hidden));
  };
  new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(place).observe(stage, { attributes: true, attributeFilter: ["hidden"] });
  place();

  // Soft glow: the hologram and its effects are drawn once more, small, blurred at two sizes and laid over the picture.
  const wash = (() => {
    const o = { depthBuffer: false, type: T.HalfFloatType };
    const a = [4, 12].map(d => [new T.WebGLRenderTarget(2, 2, o), new T.WebGLRenderTarget(2, 2, o), d]);
    const src = new T.WebGLRenderTarget(2, 2, o);
    const sc = new T.Scene();
    const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = `
varying vec2 u;
void main() {
  u = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}
`;
    const blur = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { m: { value: null }, d: { value: new T.Vector2() } },
      vertexShader: vs,
      fragmentShader: `
uniform sampler2D m;
uniform vec2 d;
varying vec2 u;
void main() {
  vec3 c = texture2D(m, u).rgb*.227;
  c += (texture2D(m, u+d*1.385).rgb+texture2D(m, u-d*1.385).rgb)*.316;
  c += (texture2D(m, u+d*3.231).rgb+texture2D(m, u-d*3.231).rgb)*.0703;
  gl_FragColor = vec4(min(c, vec3(4.)), 1.);
}
`
    });
    const lay = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { a: { value: a[0][0].texture }, b: { value: a[1][0].texture }, k: { value: 0 } },
      vertexShader: vs,
      fragmentShader: `
uniform sampler2D a, b;
uniform float k;
varying vec2 u;
void main() {
  vec3 c = (texture2D(a, u).rgb*.55+texture2D(b, u).rgb*.6)*k;
  gl_FragColor = vec4(c/(1.+max(c.r, max(c.g, c.b))*.6), 1.);
}
`
    });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), blur);
    q.frustumCulled = false;
    sc.add(q);
    return { a, src, sc, oc, blur, lay, q, w: 0, h: 0 };
  })();
  function softGlow(k) {
    const g = wash;
    const w = gl.domElement.width;
    const h = gl.domElement.height;
    if (g.w !== w || g.h !== h) {
      g.w = w;
      g.h = h;
      g.done = false;
      g.src.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
      for (const [x, y, d] of g.a) for (const t of [x, y]) t.setSize(Math.ceil(w / d), Math.ceil(h / d));
    }
    if (pocket && (g.odd = !g.odd) && g.done)
      return layGlow(k); // a phone renews the glow every other picture
    g.done = true;
    gl.setClearColor(0, 1);
    cam.layers.set(1);
    gl.setRenderTarget(g.src);
    gl.render(S, cam);
    cam.layers.set(0);
    g.q.material = g.blur;
    let m = g.src;
    for (const [x, y] of g.a)
      for (let i = 0; i < 2; i++) {
        for (const [from2, to2, dx, dy] of [[m, y, 1, 0], [y, x, 0, 1]]) {
          g.blur.uniforms.m.value = from2.texture;
          g.blur.uniforms.d.value.set(dx / x.width, dy / x.height);
          gl.setRenderTarget(to2);
          gl.render(g.sc, g.oc);
        }
        m = x;
      }
    gl.setRenderTarget(null);
    gl.setClearColor(0x050914, 1);
    layGlow(k);
  }
  function layGlow(k) {
    const g = wash;
    g.lay.uniforms.k.value = k;
    g.q.material = g.lay;
    gl.autoClear = false;
    gl.render(g.sc, g.oc);
    gl.autoClear = true;
  }

  const out = V3();
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function step(dt) {
    clock += calm ? 0 : dt;
    const k = 1 - Math.exp(-dt * 3);
    yaw += (wy - yaw) * k;
    tilt += (wt - tilt) * k;
    near += (wn - near) * k;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const wide = w / h;
    const dist = 13.2 * near * (wide < .95 ? 1.8 : 1) * Math.max(1, wide < .95 ? 1 / wide : 1.5 / wide);
    const sway = calm || drag ? 0 : Math.sin(clock * .16) * .05;
    cam.position.set(Math.sin(yaw + sway) * dist, 4.5 + tilt * 9, Math.cos(yaw + sway) * dist);
    {
      const bar = document.getElementById("runbar");
      low += ((bar && !bar.hidden ? 1 : 0) - low) * k;
    }
    cam.lookAt(0, 3 + low * .3, -.3);
    holo.scale.setScalar(1 - low * .17); // room for the run bar and the title
    if (
      gl.domElement.width !== Math.floor(w * gl.getPixelRatio()) ||
      gl.domElement.height !== Math.floor(h * gl.getPixelRatio())
    ) {
      gl.setSize(w, h, false);
      cam.aspect = wide;
      cam.updateProjectionMatrix();
    }
    const run = host && host.run && host.run.post && !/^(done|failed)$/.test(host.run.phase);
    glow += ((run ? 1 : 0) - glow) * k;
    tint.lerp(tintTo, 1 - Math.exp(-dt * 2.6));
    const morph = blend < 1;
    if (morph) blend = Math.min(1, blend + dt / 2);
    light.res.value.set(gl.domElement.width, gl.domElement.height);
    [seats[0].base, seats[1].base, holo.position].forEach((b, i) => {
      const mid = i < 2 ? 2.9 : b.y;
      const tall = i < 2 ? 2.6 : 2.3;
      const near = tmp.set(b.x, mid, b.z).distanceTo(cam.position);
      const half = near * Math.tan(cam.fov * Math.PI / 360);
      cam.updateMatrixWorld();
      tmp.project(cam);
      light.quiet.value[i].set(tmp.x, tmp.y, 2.1 / (half * cam.aspect), tall / half);
    });
    turn += calm ? 0 : dt * .2;
    holo.rotation.y = FLAT.includes(current3) ? .12 + .62 * Math.sin(turn * 1.5) : turn;
    holo.rotation.x = lookOf(current3) === "track" ? .75 : .12;
    holo.position.y = 3.95 + Math.sin(clock * .8) * .06;
    effects(dt, k);
    // Pieces come out of place only once the shape itself has settled.
    const lo = span(to).lo;
    const tall = to.hi - lo;
    const open = !calm && !morph && (work > .01 || form > .01);
    const restore = loose && !open && !morph;
    loose = open || loose && morph;
    const waveAt = wave < 1.1 && !calm ? 3 * (1 - (1 - wave / 1.1) ** 2) : 0;
    const waveUp = .16 * (1 - Math.min(1, wave / 1.1));
    const melts = patch.kind === "weld";
    const sw3 = scanOn;
    const scanY = scan.position.y - holo.position.y;
    const c = col.array;
    const p = pos.array;
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      if (morph) {
        const e = ease(Math.max(0, Math.min(1, blend * 1.5 - lag[i] * .5)));
        const puff = Math.sin(e * Math.PI) * .28;
        for (let q = 0; q < 3; q++) {
          const m = from[j + q] + (to[j + q] - from[j + q]) * e;
          p[j + q] = m * (1 + puff * (lag[i] - .2));
        }
      }
      let out1 = 0;
      let hit = 0;
      let raw = 0;
      let seam = 0;
      if (open) {
        const x = to[j];
        const y = to[j + 1];
        const z = to[j + 2];
        const f = (y - lo) / tall + (lag[i] - .5) * .07 - level;
        raw = form * smooth(0, .1, f);
        seam = form * Math.max(0, 1 - Math.abs(f) * 22);
        const e1 = work > .01 ? melts ? gap(i, x, y, z) * work : carry(i, x, y, z) : 0;
        const drift = raw * (.55 + .2 * Math.sin(clock * .9 + i));
        const e = melts ? Math.max(e1, drift) : drift;
        out1 = Math.max(e1, drift);
        let X = x;
        let Y = y;
        let Z = z;
        if (!melts && e1) {
          X = spot3[0];
          Y = spot3[1];
          Z = spot3[2];
        }
        if (e1 > .25) away[i] = 1;
        else if (away[i] && e1 < .03) {
          away[i] = 0;
          heat[i] = 1;
        }
        if (heat[i] > 0) heat[i] = Math.max(0, heat[i] - dt * .75);
        if (e > .001) {
          const s = e * (.22 + lag[i] * .6);
          const a = e * (.15 + lag[i] * .45);
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const g = 1 + s;
          const q = X;
          X = (q * ca - Z * sa) * g;
          Y = Y * g + e * Math.sin(clock * 1.7 + i) * .07;
          Z = (q * sa + Z * ca) * g;
        }
        if (waveAt) {
          const r = Math.sqrt(X * X + Y * Y + Z * Z);
          const g = 1 + waveUp * Math.exp(-(((r - waveAt) * 3.2) ** 2));
          X *= g;
          Y *= g;
          Z *= g;
        }
        p[j] = X;
        p[j + 1] = Y;
        p[j + 2] = Z;
        hit = e1 > .001 && e1 < .6 && patch.t > patch.len * .25 ? 1 : 0;
      } else if (restore) {
        p[j] = to[j];
        p[j + 1] = to[j + 1];
        p[j + 2] = to[j + 2];
        heat[i] = away[i] = 0;
      }
      let l = .62 + .38 * Math.sin(clock * 1.5 + i * 12.9898);
      if (out1) l += out1 * .55;
      if (raw > .01) l *= 1 - raw * .74;
      l += seam * .9;
      if (hit) l += .9;
      if (plan > .01) l *= 1 - plan * .5;
      if (measure > .01) l += measure * 1.5 * Math.exp(-(((to[j] - sliceX) * 7) ** 2));
      if (sw3 > .01) l += sw3 * 1.5 * Math.exp(-(((p[j + 1] - scanY) * 5) ** 2));
      if (flash) l += flash * 1.1;
      if (glow > .02)
        l += glow * .7 * Math.max(0, Math.cos((p[j + 1] - ((clock * 1.3) % 5 - 2.5)) * 2.4)) ** 8;
      const hot = lag[i] > .93 ? .55 : .12;
      c[j] = (tint.r + (1 - tint.r) * hot) * l;
      c[j + 1] = (tint.g + (1 - tint.g) * hot) * l;
      c[j + 2] = (tint.b + (1 - tint.b) * hot) * l;
      if (open && heat[i] > 0) {
        const h = heat[i];
        const w = h * h * h * 1.3;
        const m = melts ? h * (1 - h) * 2.6 : h * .35;
        const q = melts ? EMBER : tint;
        c[j] += w + q.r * m;
        c[j + 1] += w + q.g * m;
        c[j + 2] += w + q.b * m;
      } // just set: white hot, then it cools
    }
    if (morph || open || restore) pos.needsUpdate = true;
    col.needsUpdate = true;
    for (const m of [rim, rimGlow, foot, dust]) m.material.color.copy(tint);
    light.tint.value.copy(tint);
    light.t.value = clock;
    light.g.value = glow;
    beam.material.uniforms.c.value.copy(tint);
    beam.material.uniforms.o.value = .15 + .02 * Math.sin(clock * 1.7) + glow * .22;
    dust.rotation.y = clock * .008;
    dust.position.y = Math.sin(clock * .11) * .3;
    for (const s of seats) {
      const a = host && host.agents && host.agents[s.id];
      const live = ! !a && a.state === "working";
      s.lit += ((live ? 1 : 0) - s.lit) * k;
      s.f.position.y = s.base.y + Math.sin(clock * .9 + s.base.x) * .035;
      s.f.material.uniforms.t.value = clock + s.i * 2;
      s.f.material.uniforms.k.value = 1.05 + s.lit * (.55 + .2 * Math.sin(clock * 3.4));
      s.spot.material.uniforms.o.value = .2 + s.lit * .22;
      if (s.i < 2) light[s.i ? "sl" : "cl"].value = s.lit;
      if (s.shape) {
        const g = s.shape.group;
        const [gx, gs] = s.shapeAt(cam.aspect < 1);
        g.position.x = gx;
        if (s.i > 1)
          s.base.x = gx; // the name and the words go along
        g.scale.setScalar(gs);
        g.position.y = s.shapeY + Math.sin(clock * .9 + s.base.x) * .07;
        g.rotation.y = Math.atan2(cam.position.x - s.base.x, cam.position.z - s.base.z) * .85;
        s.shape.tick(clock, s.lit);
      }
      if (s.face) {
        s.face.position.y = s.faceY + Math.sin(clock * .9 + s.base.x) * .035;
        s.face.rotation.y = Math.atan2(cam.position.x - s.base.x, cam.position.z - s.base.z) * .8;
        s.face.material.uniforms.t.value = clock + s.i * 2;
        s.face.material.uniforms.k.value = .72 + s.lit * (.38 + .1 * Math.sin(clock * 3.4));
      }
      out.copy(s.base);
      if (s.i < 2) out.x *= 1.14;
      out.y = s.i < 2 ? .3 : .5 + s.up;
      out.project(cam);
      const x = (out.x + 1) * .5 * w;
      const y = (1 - out.y) * .5 * h;
      s.el.hidden = out.z > 1 || x < 20 || x > w - 20;
      const half = Math.min(w / 4, s.el.offsetWidth / 2 + 4);
      s.el.style.left = Math.max(half, Math.min(w - half, x)).toFixed(1) + "px";
      s.el.style.top = y.toFixed(1) + "px";
      const word =
        live
          ? "Working"
          : a && a.state === "failed"
          ? (handheld.matches && seats.length > 2 ? "" : "No answer")
          : (handheld.matches ? seats.length > 2 : seats.length > 4 && s.i > 1)
          ? ""
          : "Standing by";
      const small = s.el.lastChild;
      if (small.textContent !== word) small.textContent = word;
      s.el.classList.toggle("live", live);
    }
    placeWords(w, h);
    gl.render(S, cam);
    softGlow(Math.min(1.25, .3 + form * .45 + flash * .4));
  }
  const shown = () =>
    !stage.hidden &&
      !document.hidden &&
      !document.body.classList.contains("home-on") &&
      !document.body.classList.contains("brain-full") &&
      stage.clientWidth;
  function frame(t) {
    if (manual || !shown()) {
      alive = false;
      lastT = 0;
      return;
    }
    requestAnimationFrame(frame);
    // Sixty pictures a second at most, also on faster screens. A phone gets thirty while nothing is going on.
    const quiet =
      handheld.matches && !drag && glow < .05 && blend >= 1 && Math.abs(wy - yaw) + Math.abs(wn - near) < .01;
    if (lastT && t - lastT < (quiet ? 31 : 15)) return;
    const dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016;
    if (pocket && lastT && !quiet) ease2(t - lastT);
    lastT = t;
    step(dt);
  }
  // A phone that cannot keep up gets a slightly softer picture instead of a stuttering one.
  let took = 0;
  let counted = 0;
  function ease2(ms) {
    took += Math.min(ms, 200);
    if (++counted < 60) return;
    if (took / counted > 27 && gl.getPixelRatio() > 1)
      gl.setPixelRatio(Math.max(1, gl.getPixelRatio() - .25));
    took = counted = 0;
  }
  const handheld = matchMedia("(max-width:760px)");
  function wake() {
    if (!alive && !manual && shown()) {
      alive = true;
      lastT = 0;
      requestAnimationFrame(frame);
    }
  }
  setInterval(() => {
    wake();
    if (shown()) watchBuild();
  }, 500); // picks up again after the home screen, the brain or a hidden window
  const inner = paint;
  paint = function () {
    const r = inner.apply(this, arguments);
    listenIn();
    if (onTable >= 0) table(room >= 0 ? room : 0);
    return r;
  };
  document.addEventListener(
    "click",
    e => {
      if (onTable === -2 && e.target.closest("[data-a=home],[data-a=room]")) onTable = 0;
    },
    true
  );
  // ---- Just light: what an agent says appears beside them as words, with one thin line of light and no box ----
  const FLAT = [];
  const speech = seats.map(s => {
    const el = document.createElement("button");
    const left = s.base.x < 0;
    el.type = "button";
    el.className = "words" + (left ? " left" : "");
    el.hidden = true;
    el.style.setProperty("--c", s.el.style.getPropertyValue("--c"));
    el.innerHTML =
      '<span class=who><b>' +
        s.name +
        '</b><i class=wave>' +
        "<u></u>".repeat(16) +
        '</i></span><span class=say></span>';
    el.querySelectorAll("u").forEach((u, k) => {
      u.style.animationDelay = -(k * 137 % 900) + "ms";
      u.style.setProperty("--h", 5 + (k * 7 + 3) % 11 + "px");
    });
    const thread = document.createElement("canvas");
    thread.className = "thread";
    thread.hidden = true;
    stage.append(thread, el);
    el.onclick = () => {
      if (el.dataset.post) {
        openThread(el.dataset.room, el.dataset.post);
        if (typeof dock === "function" && !document.body.classList.contains("floor-dock"))
          document.getElementById("floorEdge")?.click();
      }
    };
    return { s, el, thread, left, text: "", at: 0, shown: -1, k: 0 };
  });
  const wordsOf = t => {
    let b = typeof address === "function" ? address(String(t)).body : String(t);
    b = b
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/^\s*(task:|\[[^\]\n]{1,40}\]|START\b.*)\s*/gim, "")
      .replace(/^\s*(#+|[-*>]|\d+\.)\s+/gm, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (b.length <= 170) return b;
    const cut = b.slice(0, 170);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
    return end > 60 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, "") + "…";
  };
  let heardAll = null;
  function listenIn() { // only new posts are spoken into the room, never the old ones that are there when the page opens
    if (!log.length) return;
    if (!heardAll) {
      heardAll = new Set(log.map(p => p.name));
      return;
    }
    for (const p of log) {
      if (heardAll.has(p.name)) continue;
      heardAll.add(p.name);
      const q = speech.find(q => q.s.id === p.who);
      if (!q || Date.now() - Date.parse(p.time) > 120000) continue;
      speak(q, p);
    }
  }
  function speak(q, p) {
    const t = wordsOf(p.body);
    if (!t) return;
    q.text = t;
    q.at = clock;
    q.shown = -1;
    q.el.dataset.post = p.name || "";
    q.el.dataset.room = p.room || "";
    q.el.title = p.name ? "Open this message" : "";
    q.el.lastChild.textContent = "";
  }
  function placeWords(w, h) {
    const other = speech.map(q => q.text && clock - q.at < 60 ? q.at : -1);
    speech.forEach((q, n) => {
      if (!q.text) return;
      const len = q.text.length;
      const age = clock - q.at;
      const talk = len / 34;
      const life = talk + 4 + len * .05;
      const over = q.el.matches(":hover,:focus-visible");
      if (over && age > life - .6) q.at = clock - life + .6;
      const a =
        calm ? (age < life ? 1 : 0) : Math.min(1, age / .5) * Math.min(1, Math.max(0, (life - age) / .8));
      if (age >= life) {
        q.text = "";
        q.el.hidden = q.thread.hidden = true;
        return;
      }
      const upto = calm ? len : Math.min(len, Math.floor(age * 34));
      if (upto !== q.shown) {
        q.shown = upto;
        q.el.lastChild.innerHTML =
          esc(q.text.slice(0, upto)) +
            (upto < len ? "<em></em>" : "") +
            '<span class=rest aria-hidden=true>' +
            esc(q.text.slice(upto)) +
            "</span>";
        q.el.classList.toggle("on", upto < len);
      }
      const side = q.left ? -1 : 1;
      const pt = (dx, y) => {
        out.copy(q.s.base);
        out.x += side * dx;
        out.y = y;
        out.project(cam);
        return [(out.x + 1) * .5 * w, (1 - out.y) * .5 * h];
      };
      const [hx, hy] = pt(1.0, 5.0);
      const [mx, my] = pt(.42, 3.05);
      const wide = Math.min(290, Math.max(178, q.left ? hx - 22 : w - hx - 22));
      const x = q.left ? Math.max(12, hx - wide) : Math.min(w - wide - 12, hx);
      const y = Math.max(74, hy);
      q.el.hidden = q.thread.hidden = false;
      const quiet = other.some((t, k) => k !== n && t > q.at) ? .62 : 1;
      q.el.style.cssText +=
        ";left:" +
          x.toFixed(1) +
          "px;top:" +
          y.toFixed(1) +
          "px;width:" +
          wide +
          "px;opacity:" +
          (a * quiet).toFixed(3);
      // the thin line runs down beside the words and bends to the one who is speaking
      const tall = q.el.offsetHeight;
      const bx = q.left ? x + wide : x;
      const x0 = Math.min(bx, mx) - 14;
      const y0 = y - 6;
      const W = Math.abs(bx - mx) + 28;
      const H = Math.max(tall, my - y) + 26;
      const d = Math.min(2, devicePixelRatio || 1);
      const c = q.thread;
      if (c.width !== Math.ceil(W * d) || c.height !== Math.ceil(H * d)) {
        c.width = Math.ceil(W * d);
        c.height = Math.ceil(H * d);
      }
      c.style.cssText =
        "left:" +
          x0 +
          "px;top:" +
          y0 +
          "px;width:" +
          W +
          "px;height:" +
          H +
          "px;opacity:" +
          (a * quiet).toFixed(3);
      const g = c.getContext("2d");
      const hue = q.el.style.getPropertyValue("--c");
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, W, H);
      const X = v => v - x0;
      const Y = v => v - y0;
      const end = y + tall;
      const grow = calm ? 1 : Math.min(1, age / .7);
      const v = g.createLinearGradient(0, Y(y), 0, Y(end));
      v.addColorStop(0, "rgba(255,255,255,0)");
      v.addColorStop(.35, "#f2ffff");
      v.addColorStop(.7, hue);
      v.addColorStop(1, "rgba(255,255,255,0)");
      for (const [lw, k] of [[6, .16], [1.4, 1]]) {
        g.globalAlpha = k * grow;
        g.lineWidth = lw;
        g.strokeStyle = v;
        g.beginPath();
        g.moveTo(X(bx), Y(y));
        g.lineTo(X(bx), Y(end));
        g.stroke();
        g.strokeStyle = hue;
        g.globalAlpha = k * .75 * grow;
        const jy = Math.min(end - 12, y + tall * .72);
        g.beginPath();
        g.moveTo(X(mx), Y(my));
        g.bezierCurveTo(
          X(mx + (bx - mx) * .5),
          Y(my),
          X(bx - (bx - mx) * .1),
          Y(jy + (my - jy) * .4),
          X(bx),
          Y(jy)
        );
        g.stroke();
      }
      g.globalAlpha = 1;
      for (const [px, py] of [[mx, my], [bx, Math.min(end - 12, y + tall * .72)]]) {
        const f = g.createRadialGradient(X(px), Y(py), 0, X(px), Y(py), 9);
        f.addColorStop(0, "#fff");
        f.addColorStop(.25, hue);
        f.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = f;
        g.fillRect(X(px) - 9, Y(py) - 9, 18, 18);
      }
    });
  }
  window.StudioFloor = {
    speak: (who, body) => {
      const q = speech.find(q => q.s.id === who);
      if (q) speak(q, { body });
    },
    show: r => typeof r === "string" ? show(r) : table(r),
    step,
    building,
    method: kind => {
      pickPatch(kind);
      return patch.kind;
    },
    probe: () => ({
      kind: patch.kind,
      k: patch.t / patch.len,
      touchable: (patch.idx || []).length,
      flows,
      bolts,
      hit: patch.hit,
      surface,
      holo,
      to,
      solid
    }),
    burst,
    walls: () => ({
      room: wallsRoom,
      first: onWalls.lines[0],
      own: onWalls === ownCode,
      sweep: light.sw.value
    }),
    pixels: () => gl.getPixelRatio(),
    saved: d => saved({ data: JSON.stringify(d) }),
    manual: v => {
      manual = v;
      if (!v) wake();
    }
  };
  table(room >= 0 ? room : 0);
  wake();
})();
