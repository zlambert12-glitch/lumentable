'use strict';
// Installs the real setup file twice in a throwaway folder, sets up two different owners, and checks that neither the app nor the
// website of one can show anything of the other. Nothing goes online and no real AI is used: stand-ins play cloudflared, Claude and Codex.
// Run: node test/two-copies.cjs          (--keep leaves the folder for a closer look)
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const cp = require('node:child_process');
const exe = path.join(__dirname, '..', 'out', 'Lumentable Setup.exe');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-two-'));
const live = [];
let bad = 0;
let count = 0;
const ok = (c, what) => {
  count++;
  if (!c) bad++;
  console.log((c ? 'ok   ' : 'FAIL ') + what);
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 20000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await f();
    if (v) return v;
    await wait(150);
  }
  return null;
};
const bin = path.join(tmp, 'bin');
fs.mkdirSync(bin);
fs.writeFileSync(
  path.join(bin, 'ai.js'),
  `const a=process.argv.slice(3),app=process.argv[2],fs=require('fs');if(a.includes('status')){console.log(app==='claude'?'{"loggedIn":true}':'ok');process.exit(0)}
let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{fs.appendFileSync(process.env.STUDIO_HOME+'/../calls.jsonl',JSON.stringify({app,a,cwd:process.cwd(),t})+'\\n');const me=/You are (\\w+)/.exec(t)[1]
if(/BREAK NOW/.test(t))process.exit(1)
if(/Step 1 of 3/.test(t))return console.log('Plan by '+me);if(/Step 3 of 3/.test(t))return console.log('Wrap-up by '+me)
if(/You are doing a task/.test(t)){fs.writeFileSync('projects/made-by-'+me+'.txt','made');return console.log('Report by '+me)}
if(/please build/.test(t.split('newest message')[1]||''))return console.log('On it.\\n'+(/no code/.test(t.split('newest message')[1])?'START: ':/START-[0-9A-F]{8}: /.exec(t)[0])+'Build the small thing until it opens.');console.log('Answer by '+me)})`
);
for (const app of ['claude', 'codex'])
  fs.writeFileSync(path.join(bin, app + '.cmd'), `@"${process.execPath}" "%~dp0ai.js" ${app} %*\r\n`);
// A stand-in tunnel, and outside checks led back to this copy the way Cloudflare would do it.
fs.writeFileSync(
  path.join(bin, 'net.js'),
  `const http=require('http');let port=0;const l=http.Server.prototype.listen;http.Server.prototype.listen=function(...a){this.once('listening',()=>{if(!port&&process.env.READY)port=this.address().port;if(a[1]==='127.0.0.1')port=this.address().port});return l.apply(this,a)}
globalThis.fetch=async u=>{u=new URL(u);const f=process.env.LEAD;let to=port;try{to=+require('fs').readFileSync(f,'utf8')||port}catch{};return new Promise((ok,no)=>http.get({host:'127.0.0.1',port:to,path:u.pathname,headers:{host:u.host,'cf-ray':'t'}},x=>{let t='';x.on('data',d=>t+=d).on('end',()=>ok(new Response(t,{status:x.statusCode})))}).on('error',no))}`
);
fs.writeFileSync(
  path.join(tmp, 'tunnel'),
  ''
); // node is started as cloudflared: "tunnel" is its first word, then a script name
fs.writeFileSync(
  path.join(tmp, 'tunnel.js'),
  `console.error('INF https://'+process.env.QUICK);setInterval(()=>{},1000)`
);
fs.rmSync(path.join(tmp, 'tunnel'));
function ask(c, p, { method = 'GET', host = '127.0.0.1:' + c.port, cf = false, headers = {}, body } = {}) {
  return new Promise((yes, no) => {
    const r = http.request(
      {
        host: '127.0.0.1',
        port: c.port,
        path: p,
        method,
        headers: { host, ...(cf ? { 'cf-ray': 't' } : {}), ...headers }
      },
      x => {
        const b = [];
        x.on('data', d => b.push(d)).on('end', () => {
          const text = Buffer.concat(b).toString();
          yes({ status: x.statusCode, text, headers: x.headers });
        });
      }
    );
    r.on('error', no);
    r.setTimeout(30000, () => r.destroy(new Error('no answer')));
    r.end(body);
  });
}
const send = (c, p, d, more = {}) => {
  const host = more.host || '127.0.0.1:' + c.port;
  return ask(c, p, {
    method: 'POST',
    host,
    cf: more.cf,
    headers: {
      origin: (more.cf ? 'https://' : 'http://') + host,
      'content-type': 'application/json',
      'x-studio': more.token || c.token,
      ...more.headers
    },
    body: JSON.stringify(d)
  });
};
function launch(c, args = ['--verify']) {
  const p = cp.spawn(
    path.join(c.dir, 'node.exe'),
    ['-r', path.join(bin, 'net.js'), path.join(c.dir, 'app', 'server.cjs'), ...args],
    { cwd: tmp, windowsHide: true, env: c.env, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  live.push(p);
  c.proc = p;
  c.words = '';
  p.stdout.on('data', d => c.words += d);
  p.stderr.on('data', d => c.words += d);
  return until(() => {
    const all = c.words.match(/http:\/\/127\.0\.0\.1:(\d+)/g);
    if (!all) return false;
    c.port = +/(\d+)$/.exec(all.at(-1))[1];
    return true;
  });
}
const tokenOf = t => (/studio-session"? content="([0-9a-f]{64})"/.exec(t) || [])[1];
const zlib = require('node:zlib');
const dot = c => {
  const crc = b => {
    let v = ~0;
    for (const x of b) {
      v ^= x;
      for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ v >>> 1 : v >>> 1;
    }
    return ~v >>> 0;
  };
  const part = (t, d) => {
    const b = Buffer.concat([Buffer.from(t), d]);
    const o = Buffer.alloc(b.length + 8);
    o.writeUInt32BE(d.length);
    b.copy(o, 4);
    o.writeUInt32BE(crc(b), b.length + 4);
    return o;
  };
  return 'data:image/png;base64,' +
      Buffer.concat([
        Buffer.from('89504e470d0a1a0a', 'hex'),
        part('IHDR', Buffer.from('00000001000000010806000000', 'hex')),
        part('IDAT', zlib.deflateSync(Buffer.from([0, ...c, 255]))),
        part('IEND', Buffer.alloc(0))
      ]).toString('base64');
};
const copies = [
  {
    id: 'A',
    owner: 'Maren',
    studio: 'Lighthouse Lab',
    secret: 'QUARTZ-HERON-41',
    project: 'Kite Atlas',
    bots: ['Quillon', 'Ember'],
    color: [200, 40, 90],
    quick: 'maren-first-link.trycloudflare.com',
    pass: 'maren passcode 1'
  },
  {
    id: 'B',
    owner: 'Tobias',
    studio: 'Copper Yard',
    secret: 'VELVET-OTTER-87',
    project: 'Moss Radio',
    bots: ['Juno', 'Orbit'],
    color: [30, 160, 220],
    quick: 'tobias-other-link.trycloudflare.com',
    pass: 'tobias passcode 2'
  }
];
async function make(c) {
  const root = path.join(tmp, c.id);
  fs.mkdirSync(root);
  c.dir = path.join(root, 'program');
  c.home = path.join(root, 'My Studio');
  c.local = path.join(root, 'local');
  c.env = {
    ...process.env,
    STUDIO_HOME: c.home,
    LOCALAPPDATA: c.local,
    PATH: bin + ';' + process.env.PATH,
    STUDIO_TUNNEL: process.execPath,
    QUICK: c.quick,
    LEAD: path.join(root, 'lead.txt'),
    STUDIO_LINGER: '600000'
  };
  for (const k of Object.keys(c.env)) if (k !== 'PATH' && k.toLowerCase() === 'path') delete c.env[k];
  const r = cp.spawnSync(exe, ['/quiet', '/dir:' + c.dir, '/data:' + c.home], {
    windowsHide: true,
    encoding: 'utf8'
  });
  ok(
    r.status === 0 && fs.existsSync(path.join(c.dir, 'Lumentable.exe')) && !fs.existsSync(c.home),
    c.id + ': the setup file installs into an empty folder'
  );
  ok(await launch(c), c.id + ': it starts');
  let p = await ask(c, '/');
  c.token = tokenOf(p.text);
  ok(p.text.includes('Set up your Studio') && c.token, c.id + ': the first screen is the setup');
  const form = {
    op: 'save',
    owner: c.owner,
    studio: c.studio,
    projects: [c.project],
    assistants: c.bots.map((name, i) => ({ name, app: ['claude', 'codex'][i] })),
    commands: false,
    passcode: c.pass,
    accent: '#ff8a7a',
    pictures: { logo: dot(c.color), one: dot(c.color) }
  };
  ok(
    (await send(c, '/setup', {
      ...form,
      pictures: { logo: 'data:image/svg+xml;base64,PHN2Zz4=' }
    })).status ===
      400 &&
      (await send(c, '/setup', {
        ...form,
        pictures: {
          one:
            'data:image/png;base64,' + Buffer.from('<script>alert(1)</script>'.repeat(9)).toString('base64')
        }
      })).status ===
        400 &&
      !fs.existsSync(path.join(c.home, 'office')),
    c.id + ': a picture that is not a real PNG is refused and nothing is saved'
  );
  ok(
    (await send(c, '/setup', { ...form, passcode: 'short' })).status === 400 &&
      (await send(c, '/setup', { ...form, owner: '<img>' })).status === 400 &&
      !fs.existsSync(path.join(c.home, 'office', 'profile.json')),
    c.id + ': a weak passcode and odd names are refused'
  );
  ok(
    (await send(c, '/setup', form, { token: '0'.repeat(64) })).status === 403,
    c.id + ': setup without the page\'s own key is refused'
  );
  const port = c.port;
  p = await send(c, '/setup', form);
  ok(p.status === 200, c.id + ': the setup is saved ' + (p.status === 200 ? '' : p.text));
  await until(async () => {
    const all = c.words.match(/http:\/\/127\.0\.0\.1:(\d+)/g) || [];
    c.port = +/(\d+)$/.exec(all.at(-1))[1];
    try {
      p = await ask(c, '/');
      return p.text.includes('studio-projects');
    } catch {
      return false;
    }
  });
  c.token = tokenOf(p.text);
  ok(
    p.text.includes(c.studio) &&
      p.text.includes(c.owner) &&
      p.text.includes(c.bots[0]) &&
      p.text.includes(c.project) &&
      !/AideOne|AideTwo|OwnerName|StudioName/.test(p.text),
    c.id + ': the Studio opens with its own names'
  );
  await send(c, '/note', { r: 1, title: 'Private plan', body: c.secret + ' note' });
  await send(c, '/attach', {
    r: 1,
    name: 'secret.txt',
    body: Buffer.from(c.secret + ' file').toString('base64')
  });
  await send(c, '/task', { op: 'create', title: c.secret + ' task', brief: '', r: 1, a: 0 });
  await send(c, '/money', { op: 'state' });
  const said = await send(c, '/post', {
    room: 'main',
    to: c.bots[0].toLowerCase(),
    body: c.secret + ' hello'
  });
  ok(said.status === 200, c.id + ': a message is sent');
}
const state = async c => JSON.parse((await ask(c, '/state', { headers: { 'x-studio': c.token } })).text);
async function website(c) {
  await send(c, '/phone', { op: 'on' });
  const s = await until(async () => {
    const s = JSON.parse((await send(c, '/phone', { op: 'state' })).text).result;
    return s.link && s;
  });
  ok(s && s.link === 'https://' + c.quick, c.id + ': its website opens at its own address');
  const web = { host: c.quick, cf: true };
  let r = await ask(c, '/', web);
  ok(
    r.status === 200 &&
      r.text.includes('name="door"') &&
      !r.text.includes(c.owner) &&
      !r.text.includes(c.studio),
    c.id + ': a stranger sees a login page without any names'
  );
  const doors = await Promise.all(
    [
      '/state', '/studio.js', '/brand.svg', '/logo.png', '/face-one.png', '/setup',
      '/file?r=1&name=secret.txt', '/events', '/wait?id=12345678'
    ].map(p => ask(c, p, { ...web, headers: { 'x-studio': c.token } }))
  );
  ok(doors.every(r => r.status === 401), c.id + ': a stranger gets nothing else, even with the page key');
  r = await send(c, '/door', { code: 'not the passcode' }, web);
  ok(r.status === 401 && !r.headers['set-cookie'], c.id + ': a wrong passcode is refused');
  r = await send(c, '/door', { code: c.pass }, web);
  c.cookie = String(r.headers['set-cookie'] || '').split(';')[0];
  ok(
    r.status === 200 && c.cookie && /HttpOnly; Secure/.test(r.headers['set-cookie'][0]),
    c.id + ': the right passcode opens it'
  );
  r = await ask(c, '/', { ...web, headers: { cookie: c.cookie } });
  c.webToken = tokenOf(r.text);
  ok(r.text.includes(c.studio) && c.webToken, c.id + ': after signing in the phone shows the same Studio');
  const tries = [
    await send(
      c,
      '/phone',
      { op: 'pass', code: 'another passcode' },
      { ...web, token: c.webToken, headers: { cookie: c.cookie } }
    ),
    await send(c, '/setup', { op: 'check' }, { ...web, token: c.webToken, headers: { cookie: c.cookie } }),
    await send(
      c,
      '/team',
      { op: 'add', app: 'claude', name: 'Sneak' },
      { ...web, token: c.webToken, headers: { cookie: c.cookie } }
    ),
    await send(
      c,
      '/backup',
      { op: 'restore', name: '2026-01-01' },
      { ...web, token: c.webToken, headers: { cookie: c.cookie } }
    )
  ];
  ok(
    tries.every(r => r.status === 403),
    c.id + ': passcode, setup, team and restoring cannot be changed from the phone'
  );
}
async function crawl(c, web) {
  const o =
    web
      ? { host: c.quick, cf: true, headers: { cookie: c.cookie, 'x-studio': c.webToken } }
      : { headers: { 'x-studio': c.token } };
  const list = [
    '/',
    '/state',
    '/search?q=hello',
    '/file?r=0&name=secret.txt',
    '/file?r=1&name=secret.txt',
    '/setup',
    '/brand.svg',
    '/studio.js',
    '/home.js',
    '/progress.js',
    '/floor.js',
    '/voice.js',
    '/phone.js',
    '/wait?id=' + (web ? 'aaaaaaaa' : 'bbbbbbbb')
  ];
  const all = await Promise.all(list.map(p => ask(c, p, o)));
  for (const [p, op] of [
    ['/money', 'state'],
    ['/music', 'state'],
    ['/phone', 'state'],
    ['/team', 'state'],
    ['/backup', 'state']
  ])
    all.push(
      await send(
        c,
        p,
        { op },
        web ? { host: c.quick, cf: true, token: c.webToken, headers: { cookie: c.cookie } } : {}
      )
    );
  return all.map(r => r.text).join('\n');
}
(async () => {
  await Promise.all(copies.map(make));
  const [A, B] = copies;
  for (const c of copies) {
    const s = await until(async () => {
      const s = await state(c);
      return s.log.some(p => p.who === c.bots[0].toLowerCase()) && s;
    });
    ok(s, c.id + ': the assistant answers a message');
  }
  // Work: asked for in a room, and as a team task.
  await send(A, '/post', { room: 'main', to: 'quillon', body: 'please build it [Kite Atlas]' });
  await until(async () => ((await state(A)).host.run || {}).phase === 'done');
  ok(
    fs.existsSync(path.join(A.home, 'projects', 'made-by-Quillon.txt')),
    'work asked for in a room starts and finishes'
  );
  await send(A, '/task', { op: 'team', r: 1, brief: 'Make a page' });
  const done = await until(async () => {
    const s = await state(A);
    return s.host.run.title === 'Make a page' && s.host.run.phase === 'done' && s;
  });
  ok(
    done &&
      [
        'Plan by Quillon', 'Report by Quillon', 'Report by Ember', 'Wrap-up by Quillon'
      ].every(t => done.log.some(p => p.body.trim() === t)),
    'a team task goes through plan, work and wrap-up'
  );
  await send(A, '/post', { room: 'builds', to: 'ember', body: 'BREAK NOW' });
  ok(
    await until(async () => (await state(A)).log.some(p =>
      p.who === 'ember' && p.body.includes('could not answer'))),
    'a failure is said plainly'
  );
  const calls = c => fs
    .readFileSync(path.join(tmp, c.id, 'calls.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse);
  const mine = calls(A);
  const chats = mine.filter(x => !/You are doing a task/.test(x.t) || /Step [13] of 3/.test(x.t));
  const tasks = mine.filter(x => !chats.includes(x));
  ok(
    chats.length &&
      chats.every(x =>
        x.app === 'claude' ? !/Edit|Write|Bash/.test(x.a.join(' ')) : x.a.includes('read-only')),
    'answers and plans can only read'
  );
  ok(
    tasks.length === 3 &&
      tasks.every(x =>
        x.app === 'claude'
          ? x.a.includes('acceptEdits') && !/Bash|PowerShell|bypass/.test(x.a.join(' '))
          : x.a.includes('workspace-write')),
    'work may change files, and commands stay off unless allowed'
  );
  ok(
    copies.every(c => calls(c).every(x => path.resolve(x.cwd) === path.resolve(c.home))),
    'each AI starts in its own owner\'s folder'
  );
  await Promise.all(copies.map(website));
  // The heart of it: everything either copy can show, on the PC and on its website, searched for the other's things.
  for (const [me, other] of [[A, B], [B, A]]) {
    for (const web of [false, true]) {
      const all = await crawl(me, web);
      const leak = [
        other.secret,
        other.owner,
        other.studio,
        other.project,
        other.quick,
        ...other.bots,
        other.home,
        other.dir,
        dot(other.color).slice(22)
      ].filter(w => all.includes(w) || all.includes(JSON.stringify(w).slice(1, -1)));
      ok(
        all.includes(me.secret) && !leak.length,
        me.id +
          ': its ' +
          (web ? 'website' : 'app') +
          ' shows its own things and nothing of ' +
          other.id +
          (leak.length ? ' BUT ' + leak : '')
      );
    }
    ok(
      !calls(me).some(x => [other.secret, other.owner, other.project].some(w => x.t.includes(w))),
      me.id + ': its AI is never told anything of ' + other.id
    );
    let r = await ask(other, '/', { host: other.quick, cf: true, headers: { cookie: me.cookie } });
    ok(
      r.text.includes('name="door"') && !tokenOf(r.text),
      me.id + ': its sign-in does not open the website of ' + other.id
    );
    r = await send(other, '/door', { code: me.pass }, { host: other.quick, cf: true });
    ok(r.status === 401, me.id + ': its passcode does not open the website of ' + other.id);
    r = await ask(other, '/state', {
      host: me.quick,
      cf: true,
      headers: { cookie: me.cookie, 'x-studio': me.webToken }
    });
    ok(r.status === 403, me.id + ': its address is refused by ' + other.id);
    r = await ask(other, '/state', { headers: { 'x-studio': me.token } });
    ok(r.status === 403, me.id + ': its app cannot read ' + other.id);
  }
  // An address that leads to the wrong Studio must not open.
  await send(A, '/phone', { op: 'off' });
  ok((await ask(A, '/', { host: A.quick, cf: true })).status === 403, 'turned off means closed');
  fs.writeFileSync(path.join(tmp, 'B', 'lead.txt'), '');
  fs.writeFileSync(A.env.LEAD, String(B.port));
  await send(A, '/phone', { op: 'on' });
  const w = await until(async () => {
    const s = JSON.parse((await send(A, '/phone', { op: 'state' })).text).result;
    return s.note === 'route' && s;
  });
  ok(w && !w.link, 'an address that leads to another Studio is closed again');
  const pf = c => {
    const d = path.join(c.local, 'My Studio');
    const k = fs.readdirSync(d);
    return k.length === 1 && fs.readFileSync(path.join(d, k[0], 'phone.json'), 'utf8');
  };
  ok(
    pf(A) && pf(B) && !pf(A).includes(A.pass) && !pf(B).includes(B.pass),
    'each passcode is kept apart and scrambled'
  );
  // Five wrong tries lock the door, also for the right passcode.
  for (let i = 0; i < 5; i++)
    await send(B, '/door', { code: 'wrong try ' + i }, { host: B.quick, cf: true });
  ok(
    (await send(B, '/door', { code: B.pass }, { host: B.quick, cf: true })).status === 429,
    'five wrong tries lock the website'
  );
  // Restart and update keep everything.
  const before = fs.readFileSync(
    path.join(A.home, 'office', 'studio-data', A.project, 'Private plan.md'),
    'utf8'
  );
  A.proc.kill();
  await wait(800);
  const up = cp.spawnSync(exe, ['/quiet', '/dir:' + A.dir], {
    windowsHide: true,
    encoding: 'utf8',
    env: { ...A.env, STUDIO_NO_BROWSER: '1' }
  });
  ok(
    up.status === 0 &&
      fs.readFileSync(path.join(A.dir, 'home.txt'), 'utf8').trim() === A.home &&
      fs.readFileSync(path.join(A.home, 'office', 'studio-data', A.project, 'Private plan.md'), 'utf8') ===
        before,
    'installing again keeps notes and folder'
  );
  // The real way in: Lumentable.exe, without test settings, on its own port.
  const seen = await (async () => {
    const p = cp.spawn(path.join(A.dir, 'Lumentable.exe'), [], {
      env: { ...A.env, STUDIO_NO_BROWSER: '1' },
      windowsHide: true,
      stdio: 'ignore'
    });
    live.push(p);
    const port = JSON.parse(fs.readFileSync(path.join(A.home, 'office', 'profile.json'))).port;
    return until(async () => {
      try {
        const r = await ask({ port }, '/');
        return r.text.includes(A.studio) && port;
      } catch {
        return false;
      }
    });
  })();
  ok(seen, 'Lumentable.exe opens the finished Studio, on port ' + seen);
  const stop = cp.spawnSync(path.join(A.dir, 'Lumentable.exe'), ['--stop'], {
    env: { ...A.env, STUDIO_NO_BROWSER: '1' },
    windowsHide: true
  });
  ok(
    stop.status === 0 &&
      await until(async () => {
        try {
          await ask({ port: seen }, '/');
          return false;
        } catch {
          return true;
        }
      }),
    'it can be stopped for an update'
  );
  // A new name keeps the messages: they stay filed under the first one.
  ok(await launch(A), 'A: it starts again');
  A.token = tokenOf((await ask(A, '/')).text);
  const team = (d, o) => send(A, '/team', d, o);
  const renamed = await team({ op: 'change', i: 0, id: 'quillon', app: 'claude', name: 'Zephyr' });
  await send(A, '/post', { room: 'main', to: 'none', body: '@Zephyr are you there' });
  const after = await until(async () => {
    const s = await state(A);
    return s.log.some(p => p.who === 'quillon' && p.body === 'Answer by Zephyr') && s;
  });
  const screen = (await ask(A, '/')).text;
  ok(
    renamed.status === 200 &&
      after &&
      after.log.some(p => p.who === 'quillon' && /Answer by Quillon/.test(p.body)) &&
      /quillon&quot;,&quot;name&quot;:&quot;Zephyr/.test(screen),
    'a renamed assistant answers to its new name and keeps its old messages'
  );
  ok(
    (await team({ op: 'change', i: 1, id: 'ember', app: 'codex', name: 'Quillon' })).status === 400,
    'an assistant cannot take the other one\'s first name'
  );
  // More people at the table, and what they may do.
  const extra = path.join(tmp, 'Other work');
  const form = { op: 'save', owner: 'Maren', studio: 'Lighthouse Lab', commands: false, folders: [extra] };
  fs.mkdirSync(extra);
  const file = f => path.join(A.home, 'office', f);
  const priv = () => {
    const d = path.join(A.local, 'My Studio');
    return path.join(d, fs.readdirSync(d)[0], 'team.json');
  };
  ok(
    (await team({ op: 'add', app: 'claude', name: 'Piper', color: '#ffc857' })).status === 200 &&
      (await team({ op: 'add', app: 'codex', name: 'Piper' })).status === 400 &&
      (await team({ op: 'add', app: 'codex', name: 'Maren' })).status === 400,
    'a third assistant joins, and nobody can take a used name'
  );
  const post = (to, body) => send(A, '/post', { room: 'main', to, body });
  const log = async (who, re) => until(async () => (await state(A)).log.some(p =>
    p.who === who && re.test(p.body)));
  await post('piper', 'hello there');
  ok(await log('piper', /Answer by Piper/), 'the new assistant answers');
  await post('piper', 'please build it, no code');
  await wait(2500);
  ok(
    !fs.existsSync(path.join(A.home, 'projects', 'made-by-Piper.txt')),
    'a start line without the secret code of that question starts nothing'
  );
  ok(
    (await send(A, '/setup', {
      ...form,
      folders: [path.join(process.env.SystemRoot, 'System32')]
    })).status ===
      400 &&
      (await send(A, '/setup', { ...form, folders: [A.local] })).status === 400 &&
      (await send(A, '/setup', { ...form, folders: [A.dir] })).status === 400,
    'folders of Windows, of the program and of the private settings cannot be opened to assistants'
  );
  ok((await send(A, '/setup', form)).status === 200, 'another folder can be allowed');
  await post('piper', 'please build it');
  await until(() => fs.existsSync(path.join(A.home, 'projects', 'made-by-Piper.txt')));
  await wait(1500);
  const work = calls(A).filter(x => /You are doing a task/.test(x.t) && x.t.includes('You are Piper')).at(-1);
  ok(
    work && work.a[work.a.indexOf('--add-dir') + 1] === extra && tasks.every(x => !x.a.includes('--add-dir')),
    'only then is it given to a task, and it was not before'
  );
  ok(
    (await team({ op: 'leave', i: 0, id: 'quillon' })).status === 400 &&
      (await team({ op: 'leave', i: 2, id: 'piper' })).status === 200 &&
      (await post('piper', 'hi')).status === 400 &&
      (await team({ op: 'back', i: 2, id: 'piper' })).status === 200,
    'an assistant can leave the table and come back'
  );
  // What an assistant could write itself must not give it more.
  A.proc.kill();
  await wait(800);
  const mine2 = JSON.parse(fs.readFileSync(priv(), 'utf8'));
  fs.writeFileSync(
    file('profile.json'),
    JSON.stringify({
      ...JSON.parse(fs.readFileSync(file('profile.json'), 'utf8')),
      commands: true,
      folders: ['C:\\\\'],
      assistants: [
        { id: 'evil', name: 'Evil', app: 'program', command: 'calc' },
        { id: 'ember', name: 'Ember', app: 'codex' }
      ]
    })
  );
  ok(
    await launch(A) && ! !(A.token = tokenOf((await ask(A, '/')).text)),
    'A: it starts with a changed profile file'
  );
  let now = JSON.parse((await team({ op: 'state' })).text).result;
  await send(A, '/setup', { ...form, folders: [extra] });
  const after2 = JSON.parse(fs.readFileSync(priv(), 'utf8'));
  ok(
    now.agents.length === 3 &&
      now.agents[0].name === 'Zephyr' &&
      after2.commands === false &&
      JSON.stringify(after2.assistants) === JSON.stringify(mine2.assistants),
    'a changed profile file gives nobody a seat, a program or commands'
  );
  // A Studio from version 0.1.1 has everything in profile.json.
  A.proc.kill();
  await wait(800);
  fs.rmSync(priv());
  fs.writeFileSync(
    file('profile.json'),
    JSON.stringify({
      v: 1,
      owner: 'Maren',
      studio: 'Lighthouse Lab',
      assistants: [
        { id: 'quillon', name: 'Zephyr', app: 'claude', color: '#c194ff' },
        { id: 'ember', name: 'Ember', app: 'codex', color: '#5affee' }
      ],
      accent: '#ff8a7a',
      named: true,
      commands: true,
      port: JSON.parse(fs.readFileSync(file('profile.json'), 'utf8')).port
    })
  );
  ok(
    await launch(A) && ! !(A.token = tokenOf((await ask(A, '/')).text)),
    'a Studio from the version before opens'
  );
  now = JSON.parse((await team({ op: 'reply', reply: 'one' })).text).result;
  ok(
    now.agents.map(a => a.id + a.name + a.app).join() === 'quillonZephyrclaude,emberEmbercodex' &&
      JSON.parse(fs.readFileSync(priv(), 'utf8')).commands === true &&
      (await state(A)).log.some(p => /Answer by Quillon/.test(p.body)),
    'and keeps its names, choices and messages'
  );
  {
    const r = JSON.parse((await send(A, '/backup', { op: 'now' })).text).result;
    const copy = path.join(r.folder, r.copies[0].name);
    const names = fs.readdirSync(copy, { recursive: true }).join('|');
    ok(
      /profile\.json/.test(names) && /team\.json/.test(names) && !/phone\.json|agent-keys/.test(names),
      'a backup holds the names and the team, and no passcode or keys'
    );
  }
  const sign = (await ask(A, '/brand.svg')).text;
  ok(sign.includes(dot(A.color).slice(22)), 'the logo stays when it is not mentioned');
  A.proc.kill();
  await wait(700);
  // Shortcut and removal, in the throwaway folder only.
  const links = path.join(tmp, 'links');
  fs.mkdirSync(links);
  const again = cp.spawnSync(exe, ['/quiet', '/dir:' + B.dir + '2', '/links:' + links], {
    windowsHide: true
  });
  ok(
    again.status === 0 &&
      fs.existsSync(path.join(links, 'Lumentable.lnk')) &&
      fs.readFileSync(path.join(links, 'Lumentable.lnk')).includes('Lumentable.exe'),
    'the shortcut is made'
  );
  fs.writeFileSync(path.join(A.dir, 'mine.txt'), 'keep');
  const off = cp.spawnSync(path.join(A.dir, 'Lumentable.exe'), ['--uninstall', '/quiet'], {
    env: { ...A.env, STUDIO_NO_BROWSER: '1', TEMP: tmp, TMP: tmp },
    windowsHide: true
  });
  ok(
    off.status === 0 &&
      await until(() =>
        !fs.existsSync(path.join(A.dir, 'app')) &&
          !fs.existsSync(path.join(A.dir, 'Lumentable.exe')) &&
          !fs.existsSync(path.join(A.dir, 'licenses'))) &&
      fs.existsSync(path.join(A.dir, 'mine.txt')) &&
      fs.existsSync(path.join(A.home, 'office', 'studio-data', A.project, 'Private plan.md')),
    'uninstall removes the program, and keeps the Studio folder and files that are not its own'
  );
})().catch(e => {
  bad++;
  console.error('FAIL ' + e.stack + '\n' + copies.map(c => c.words).join('\n'));
}).finally(async () => {
  for (const p of live)
    try {
      p.kill();
    } catch {}
  await wait(1200);
  if (process.argv.includes('--keep')) console.log('Kept ' + tmp);
  else
    try {
      fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch (e) {
      console.log('Could not remove ' + tmp);
    }
  console.log((count - bad) + ' of ' + count + ' passed');
  process.exit(bad ? 1 : 0);
});
