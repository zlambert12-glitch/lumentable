'use strict';
// Uses a finished copy like a new owner would, in a hidden Chrome, and saves pictures to the folder given.
// Run: node test/screens.cjs <picture folder> [part ...] [--program <folder>] [--real-claude]
//   parts   setup (a PC without any AI: the three steps, Install, colors, logo, pictures), studio (every main screen, then Personalize), team (the Team page). They run side by side if none is named.
//   --program     a folder made by "node build.cjs --folder <folder>"; without it the setup file is installed in a throwaway folder
//   --real-claude asks the signed-in Claude on this PC one short question
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const zlib = require('node:zlib');
const args = process.argv.slice(2);
const at = args.indexOf('--program');
const given = at >= 0 ? path.resolve(args.splice(at, 2)[1]) : '';
const real = args.includes('--real-claude');
const shots = path.resolve(args[0]);
const parts = args.slice(1).filter(a => !a.startsWith('--'));
fs.mkdirSync(shots, { recursive: true });
const exe = path.join(__dirname, '..', 'out', 'Lumentable Setup.exe');
const wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
// Pictures to upload, made here: a wide logo with empty edges around it, and a round-ish face.
function png(w, h, f) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(f(x, y), y * (w * 4 + 1) + 1 + x * 4);
  const table = [...Array(256)].map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1;
    return n >>> 0;
  });
  const part = (t, d) => {
    const b = Buffer.concat([Buffer.from(t), d]);
    let c = ~0;
    for (const x of b) c = table[(c ^ x) & 255] ^ c >>> 8;
    const o = Buffer.alloc(b.length + 8);
    o.writeUInt32BE(d.length);
    b.copy(o, 4);
    o.writeUInt32BE(~c >>> 0, b.length + 4);
    return o;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    part('IHDR', head),
    part('IDAT', zlib.deflateSync(raw)),
    part('IEND', Buffer.alloc(0))
  ]);
}
async function run(part) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-look-'));
  const home = path.join(tmp, 'My Studio');
  const dir = given || path.join(tmp, 'program');
  const errors = [];
  const ok = (c, w) => {
    if (!c) bad++;
    console.log((c ? 'ok   ' : 'FAIL ') + part + ': ' + w);
  };
  const shot = async f => {
    let d;
    for (let i = 0; i < 4 && !d; i++) {
      if (i) await wait(700);
      d = (await cdp('Page.captureScreenshot', { format: 'png' })).data;
    }
    if (!d) throw new Error('no picture: ' + f);
    fs.writeFileSync(path.join(shots, part + '-' + f + '.png'), Buffer.from(d, 'base64'));
  };
  const logo = path.join(tmp, 'logo.png');
  const face = path.join(tmp, 'face.png');
  const fake = path.join(tmp, 'fake.png');
  const calls = path.join(tmp, 'installer.txt');
  fs.writeFileSync(
    logo,
    png(
      700,
      360,
      (x, y) =>
        x > 150 &&
          x < 550 &&
          y > 100 &&
          y < 260 &&
          (Math.abs((x - 150) % 200 - 100) * .8 > Math.abs(y - 180) - 4)
          ? [255, 150, 90, 255]
          : [0, 0, 0, 0]
    )
  );
  fs.writeFileSync(
    face,
    png(
      400,
      500,
      (x, y) =>
        Math.hypot(x - 200, y - 190) < 95
          ? [250, 215, 190, 255]
          : Math.hypot((x - 200) * .8, y - 430) < 150
          ? [90, 120, 220, 255]
          : [40, 60 - y / 20, 110, 255]
    )
  );
  fs.writeFileSync(fake, 'not a picture');
  const extra = path.join(tmp, 'Other work');
  const bot = path.join(tmp, 'bot.js');
  fs.mkdirSync(extra);
  fs.writeFileSync(
    bot,
    `let t='';process.stdin.on('data',d=>t+=d).on('end',()=>{const n=/You are (\\w+)/.exec(t)[1];console.log(/FIGURE:/.test(t)?'FIGURE: '+(n==='Sage'?'gyro':'star')+' | '+(n==='Sage'?'#8dff8a':'#ff8fd0')+' | curious | It suits me':'Hello from '+n)})`
  );
  const env = {
    ...process.env,
    STUDIO_HOME: home,
    STUDIO_PRIVATE: path.join(tmp, 'private'),
    STUDIO_NO_BROWSER: '1'
  };
  if (part === 'setup') {
    for (const k of Object.keys(env)) if (k.toLowerCase() === 'path') delete env[k];
    fs.writeFileSync(
      path.join(tmp, 'install.js'),
      `require('fs').writeFileSync(${JSON.stringify(calls)},process.argv[2])`
    );
    Object.assign(env, {
      PATH: path.join(process.env.SystemRoot, 'System32'),
      USERPROFILE: tmp,
      APPDATA: tmp,
      STUDIO_NO_SAVED_PATH: '1',
      STUDIO_INSTALLER: path.join(tmp, 'install.js')
    });
  }
  if (!given) {
    const i = cp.spawnSync(exe, ['/quiet', '/dir:' + dir, '/data:' + home], { windowsHide: true });
    ok(i.status === 0, 'installed');
  }
  const app = cp.spawn(
    path.join(dir, 'node.exe'),
    [path.join(dir, 'app', 'server.cjs'), '--try-install'],
    { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let words = '';
  app.stdout.on('data', d => words += d);
  app.stderr.on('data', d => words += d);
  while (!/http/.test(words)) await wait(100);
  const url = /http:\S+/.exec(words)[0];
  const chrome = cp.spawn(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    [
      '--headless=new',
      '--remote-debugging-port=0',
      '--user-data-dir=' + path.join(tmp, 'chrome'),
      '--window-size=1600,900',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      'about:blank'
    ],
    { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] }
  );
  let c = '';
  chrome.stderr.on('data', d => c += d);
  while (!/ws:\/\/\S+/.test(c)) await wait(100);
  const port = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(c)[1];
  const tab = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let n = 0;
  const open = new Map();
  const cdp = (method, params = {}) => new Promise(r => {
    open.set(++n, r);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) {
      open.get(m.id)(m.result || m);
      open.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown')
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
  };
  const js = async x => {
    const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) errors.push('test: ' + r.exceptionDetails.exception?.description);
    return r.result?.value;
  };
  const until = async (x, ms = 25000) => {
    for (let t = 0; t < ms; t += 250) {
      if (await js(x)) return true;
      await wait(250);
    }
    return false;
  };
  const upload = async (click, f) => {
    await js(click);
    const { root } = await cdp('DOM.getDocument');
    const { nodeId } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
    await cdp('DOM.setFileInputFiles', { files: [f], nodeId });
    await wait(500);
  };
  const type = (id, v) => js(`${id}.value=${JSON.stringify(v)};${id}.dispatchEvent(new Event('input'))`);
  const next = () => js("document.querySelector('.go').click()");
  const heading = () => js(
    "[...document.querySelectorAll('.step')].find(s=>!s.hidden).querySelector('h1').textContent"
  );
  const said = () => js('say.textContent');
  const size = (w, h, m = false) => cdp('Emulation.setDeviceMetricsOverride', {
    width: w,
    height: h,
    deviceScaleFactor: 1,
    mobile: m
  });
  const inside = "document.documentElement.scrollWidth<=innerWidth";
  try {
    for (const d of ['Runtime', 'Log', 'Page', 'DOM']) await cdp(d + '.enable');
    await size(1600, 900);
    await cdp('Page.navigate', { url });
    ok(
      await until("document.title==='Set up your Studio'&&!!document.querySelector('.go')"),
      'the first step shows'
    );
    await wait(500);
    if (part === 'setup') {
      await shot('1');
      await next();
      ok(
        /name/.test(await said()) && await heading() === 'Make it yours',
        'it asks for a name before going on'
      );
      await type('owner', 'Robin');
      ok(await js("studio.value==='Robin Studio'"), 'the Studio name is suggested');
      await type('studio', 'Robin Works');
      await upload('logoPick.click()', fake);
      ok(/could not be opened/.test(await said()), 'a file that is no picture is refused');
      await upload('logoPick.click()', logo);
      ok(
        await js(
          "logoPic.querySelector('img').naturalWidth>390&&logoPic.querySelector('img').naturalWidth<410"
        ),
        'the logo is taken and its empty edges are cut off'
      );
      await js("document.querySelectorAll('#accent input')[4].click()");
      await wait(300);
      await shot('2-look');
      ok(await js(inside), 'nothing sticks out');
      await next();
      await until("!document.body.innerText.includes('Checking')");
      ok(
        await js(
          "[...document.querySelectorAll('.app button')].every(b=>b.offsetWidth&&b.textContent==='Install')"
        ),
        'without any AI on the PC it offers Install'
      );
      await shot('3-ai');
      await js("document.querySelector('.app button').click()");
      await until("document.querySelector('.app span').textContent.includes('Finish in')");
      for (let i = 0; i < 40 && !fs.existsSync(calls); i++) await wait(250);
      await wait(150);
      ok(
        fs.existsSync(calls) && fs.readFileSync(calls, 'utf8') === 'claude',
        'Install starts the installer for the right program'
      );
      await wait(4500);
      fs.mkdirSync(path.join(tmp, '.local', 'bin'), { recursive: true });
      fs.writeFileSync(path.join(tmp, '.local', 'bin', 'claude.cmd'), '@echo {"loggedIn":true}\r\n');
      ok(
        await until("document.querySelector('.app span').textContent==='Ready'", 12000),
        'once installed and signed in it turns to Ready by itself'
      );
      await wait(200);
      await shot('4-ready');
      await next();
      ok(await heading() === 'Meet your assistants', 'the third step shows');
      await type('n0', 'Zed');
      await upload("document.querySelectorAll('.mate .face')[0].click()", face);
      await js("document.querySelectorAll('.mate')[1].querySelectorAll('.colors input')[5].click()");
      await type('projects', 'Garden plan\nKite map');
      await wait(200);
      await shot('5-assistants');
      await size(390, 844, true);
      await wait(300);
      ok(await js(inside), 'it fits a narrow window');
      await shot('6-narrow');
      await size(1600, 900);
      await type('n1', 'Zed');
      await next();
      await wait(600);
      ok(/different names/.test(await said()), 'two equal names are refused, in plain words');
      await type('n1', 'Atlas');
      await next();
    } else {
      await type('owner', 'Robin');
      await type('studio', 'Robin Works');
      await next();
      await until("!document.body.innerText.includes('Checking')");
      await shot('0-ai');
      await next();
      if (await heading() !== 'Meet your assistants') await next();
      await type('projects', 'Garden plan\nMy first game\nKite map');
      await js(
        "document.querySelectorAll('[name=app0],[name=app1]').forEach(r=>{if(r.value==='claude')r.click()})"
      );
      await next();
    }
    const opened = await until("!!document.querySelector('#home:not([hidden])')&&typeof rooms!=='undefined'");
    ok(opened, 'the Studio opens by itself after the setup');
    if (!opened) throw new Error('stopped here: ' + await said());
    await wait(3000);
    ok(
      await js("document.body.innerText.toUpperCase().includes('ROBIN')&&document.title==='Robin Works'"),
      'it greets the owner by name'
    );
    await shot('7-home');
    if (part === 'setup') {
      ok(
        await js(
          "faces[0].startsWith('/face/zed.png')&&!faces[1]&&[...document.querySelectorAll('#home .ag img')].some(i=>i.naturalWidth===512)"
        ),
        'the picture shows on Home'
      );
      ok(await js("tints[1]==='#ffc857'"), 'the assistant\'s own color is used');
      ok(
        await js(
          "fetch('/brand.svg').then(r=>r.text()).then(t=>t.includes('data:image/png')&&t.includes('Robin Works'))"
        ),
        'the logo is on the sign'
      );
      ok(
        await js("!/#43e8ff/i.test([...document.querySelectorAll('style')].map(s=>s.textContent).join())"),
        'no old blue is left in the styles'
      );
      await js("StudioHome.leave();action('room',1)");
      await wait(4000);
      await shot('8-floor');
      await js("action('new')");
      await wait(900);
      await shot('9-new-task');
    }
    if (part === 'studio') {
      if (real) {
        await js(
          "api('post',{room:'main',to:'nova',body:'Reply with exactly these two words: hello Robin'})"
        );
        ok(
          await until("log.some(p=>p.who==='nova'&&/hello robin/i.test(p.body))", 150000),
          'a real Claude answer arrives: ' + await js("(log.find(p=>p.who==='nova')||{}).body")
        );
      }
      await js("StudioHome.leave();action('room',1)");
      await wait(3000);
      await shot('floor');
      ok(await js("!!document.querySelector('#stage canvas.table')"), 'the floor draws');
      await js("action('taskscreen')");
      await wait(1200);
      await shot('tasks');
      for (const b of ['moneyBtn', 'musicBtn', 'phoneBtn', 'todayBtn', 'backupBtn']) {
        await js(b + '.click()');
        await wait(700);
        await shot(b);
      }
      await js("setupBtn.click()");
      await until("document.title==='Personalize'");
      await wait(1200);
      ok(
        await js("owner.value==='Robin'&&mates.hidden&&!folderPart.hidden&&projectPart.hidden"),
        'Personalize opens with the saved names'
      );
      await shot('personalize');
      await type('folders', 'C:\\Windows\\System32');
      await next();
      await wait(500);
      ok(/parts of Windows/.test(await said()), 'a Windows folder cannot be opened to the assistants');
      await type('folders', extra);
      await type('studio', 'Robin Lab');
      await js("document.querySelectorAll('#accent input')[2].click()");
      await upload('logoPick.click()', logo);
      await js("folders.scrollIntoView({block:'center'})");
      await wait(200);
      await shot('personalize-2');
      await next();
      ok(
        await until("document.title==='Robin Lab'&&typeof names!=='undefined'&&!!window.StudioHome"),
        'a changed Studio name shows at once'
      );
      await wait(1500);
    }
    if (part === 'team') {
      // The Team page: rename one, choose a figure, add two, and give one a break.
      const T = "document.querySelector('#team2')";
      const hit = s => js(`${T}.querySelector(${JSON.stringify(s)}).click()`);
      const put = (
        n,
        v
      ) => js(`{const i=${T}.querySelector('form [name=${n}]');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))}`);
      const idle = () => until(`!${T}.querySelector('button:disabled:not(.forms button)')`, 30000);
      await js('StudioHome.leave();team2Btn.click()');
      ok(await until(`${T}.querySelectorAll('.seat2').length===2`), 'the Team page shows both assistants');
      await wait(600);
      await shot('team');
      await hit('[data-seat=nova]');
      await put('name', 'Zed');
      await js(`${T}.querySelector('form').requestSubmit()`);
      ok(
        await until(`${T}.querySelector('[data-seat=nova] b')?.textContent==='Zed'`),
        'the first assistant can be renamed there'
      );
      await idle();
      ok(await js(`!${T}.querySelector('[data-t=leave]')`), 'the first two keep their seats');
      await hit('[data-shape=gem]');
      ok(
        await until(`${T}.querySelector('[data-shape=gem]').getAttribute('aria-pressed')==='true'`),
        'a figure can be chosen'
      );
      await wait(400);
      await shot('team-open');
      await hit('[data-seat=nova]');
      for (const n of ['Piper', 'Sage']) {
        await hit('[data-t=add]');
        await hit('[data-kind=program]');
        await put('name', n);
        await put('command', JSON.stringify(process.execPath) + ' ' + JSON.stringify(bot));
        await js(`${T}.querySelector('form').requestSubmit()`);
        ok(
          await until(`/chose|not chosen/.test(${T}.querySelector('.say')?.textContent||'')`, 40000) &&
            await js(`/chose /.test(${T}.querySelector('.say').textContent)`),
          n + ' joins and chooses a figure: ' + await js(`${T}.querySelector('.say').textContent`)
        );
        await idle();
        await hit('[data-seat=' + n.toLowerCase() + ']');
      }
      await wait(400);
      await shot('team-four');
      await js("StudioTeam.hide()");
      ok(
        await until("typeof names!=='undefined'&&names.length===4"),
        'the new team is at the table after leaving the page'
      );
      await wait(2500);
      await shot('home-four');
      ok(await js("names[0]==='Zed'&&recipients[0]==='nova'"), 'a renamed assistant keeps its messages');
      await js("api('post',{room:'main',to:'piper',body:'hello'})");
      ok(
        await until("log.some(p=>p.who==='piper'&&/Hello from Piper/.test(p.body))", 30000),
        'a new assistant answers'
      );
      await js("StudioHome.leave();action('home')");
      await wait(2500);
      await shot('floor-four');
      await size(390, 844, true);
      await cdp('Page.navigate', { url });
      const from = Date.now();
      ok(
        await until("document.readyState==='complete'&&!document.body.classList.contains('starting')"),
        'it opens on a phone in ' + ((Date.now() - from) / 1000).toFixed(1) + ' s'
      );
      await wait(1500);
      await shot('phone');
      await js('StudioHome.leave();StudioTeam.show()');
      await wait(900);
      await shot('phone-team');
      ok(await js(inside), 'the Team page fits a phone');
    }
    if (part === 'studio') {
      await js("StudioHome.leave();action('room',2)");
      await wait(3000);
      await shot('floor-violet');
      await js("api('post',{room:'main',to:'none',body:'Hello Zed'}).then(()=>1)");
      await js("location.href='/setup'");
      await until("document.title==='Personalize'");
      await wait(800);
      ok(await js("!!document.querySelector('#logoPic img')"), 'the logo is still there');
      ok(await js("folders.value.endsWith('Other work')"), 'the allowed folder is kept');
      await js('logoOff.click()');
      await next();
      await until("document.title==='Robin Lab'");
      ok(await js("fetch('/logo.png').then(r=>r.status===404)"), 'the logo can be removed again');
      await size(390, 844, true);
      await cdp('Page.navigate', { url: url });
      ok(
        await until("document.readyState==='complete'&&!document.body.classList.contains('starting')"),
        'it opens in a phone size'
      );
      await wait(1500);
      await shot('phone-size');
    }
    const real404 = errors.filter(e =>
      !(part !== 'team' && /status of 400 .*\/setup$/.test(e)) &&
        !/ERR_CONNECTION_REFUSED http:\S+\/$/.test(e) &&
        !/404.*logo\.png|logo\.png.*404/.test(e));
    ok(
      !real404.length,
      'no errors in the page' + (real404.length ? ': ' + [...new Set(real404)].join(' | ').slice(0, 900) : '')
    );
  } catch (e) {
    bad++;
    console.log('FAIL ' + part + ': ' + e.stack + words);
  }
  ws.close();
  chrome.kill();
  app.kill();
  await wait(1200);
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
  } catch {
    console.log('Could not remove ' + tmp);
  }
}
Promise.all(
  (parts.length ? parts : ['setup', 'studio', 'team']).map(async (p, i) => {
    await wait(i * 3000);
    return run(p);
  })
).then(() => process.exit(bad ? 1 : 0));
