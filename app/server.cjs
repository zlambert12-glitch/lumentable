'use strict';
// The local server. It listens on 127.0.0.1 only, keeps everything as plain files in the owner's Studio folder, and hands
// the pages out with the owner's own names filled in.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const profiles = require('./profile.cjs');
const ai = require('./ai.cjs');
const setups = require('./setup.cjs');
const base = profiles.office();
const join = path.join;
const store = join(base, 'studio-data');
const projects = ['Studio'];
const projectColors = ['#58caff'];
const spare = ['#ffc857', '#8dff8a', '#ff9d5c', '#7aa2ff', '#f78bff', '#5ef0c0'];
const maxProjects = 13;
const maxSaved = 24;
const folders = [...projects];
const archived = projects.map(() => false);
const formerly = projects.map(() => []);
const people = [];
const roomNames = ['main', 'handoffs', 'builds', 'direction'];
const read = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const exists = fs.existsSync;
const stamp = () => new Date().toISOString();
const error = (msg, status = 400) => {
  throw Object.assign(new Error(msg), { status });
};
const digest = d => crypto.createHash('sha256').update(d).digest('hex');
function safeFile(f) {
  const rel = path.relative(base, f);
  if (rel.startsWith('..') || path.isAbsolute(rel)) error('Outside office.');
  let dir = base;
  for (let piece of rel.split(path.sep)) {
    dir = join(dir, piece);
    if (exists(dir) && fs.lstatSync(dir).isSymbolicLink()) error('Linked paths are not supported.');
  }
  return f;
}
function folder(...args) {
  let f = safeFile(join(...args));
  fs.mkdirSync(f, { recursive: true });
  return f;
}
function atomic(f, d) {
  safeFile(f);
  let tmp = f + '.' + crypto.randomUUID() + '.tmp';
  fs.writeFileSync(tmp, d, { flag: 'wx' });
  fs.renameSync(tmp, f);
}
function integer(i, limit) {
  if (!Number.isInteger(i) || i < 0 || i >= limit) error('Invalid selection.');
  return i;
}
function text(v, n = 5000) {
  if (typeof v !== 'string' || v.length > n || !v.trim())
    error('Use a non-empty value up to ' + n + ' characters.');
  return v.trim();
}
function filename(v) {
  let s = text(v, 90);
  if (
    !/^[\p{L}\p{N}_][\p{L}\p{N} ._()'-]*$/u.test(s) ||
    /[. ]$/.test(s) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)
  )
    error('Use a plain filename without special characters.');
  return s;
}
const vault = r => join(store, folders[integer(r, projects.length)]);
const notePath = (r, name) => safeFile(join(vault(r), filename(name) + '.md'));
function putNote(r, title, body, rev) {
  const f = notePath(r, title);
  if (typeof body !== 'string' || Buffer.byteLength(body) > 300000) error('Markdown limit is 300 KB.');
  if (exists(f)) {
    const old = read(f);
    if (!rev || digest(old) !== rev)
      error('This note exists or changed elsewhere. Copy your edits and reopen it.', 409);
    const saved = folder(store, '.versions', folders[r]);
    atomic(join(saved, crypto.randomUUID() + '.md'), old);
    atomic(f, body);
  } else {
    if (rev) error('The note moved. Save it as a new note.', 409);
    fs.writeFileSync(f, body, { flag: 'wx' });
  }
}
function notes() {
  let list = [];
  for (let r = 0; r < projects.length; r++) {
    for (let n of fs.readdirSync(safeFile(vault(r)))) {
      if (!/\.md$/i.test(n)) continue;
      try {
        let title = n.slice(0, -3);
        let file = notePath(r, title);
        if (!fs.statSync(file).isFile() || fs.statSync(file).size > 300000) continue;
        let body = read(file);
        list.push({ title, r, text: body, rev: digest(body), time: fs.statSync(file).mtime.toISOString() });
      } catch {}
    }
  }
  return list;
}
let me = null;
let runner = null;
function belong(p) {
  me = p;
  people.splice(0, 2, ...p.assistants.map(a => a.id));
  postRE = new RegExp(
    '^(\\d{8})T(\\d{6})Z_(owner|' + people.join('|') + ')_(main|handoffs|builds|direction)\\.(?:md|txt)$',
    'i'
  );
}
const wordRE = n => new RegExp(
  '(^|[^\\p{L}\\p{N}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\p{N}])',
  'iu'
);
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const matchers = new Map();
function matcher(n) {
  let k = n.toLowerCase();
  if (!matchers.has(k)) matchers.set(k, wordRE(n));
  return matchers.get(k);
}
function project(s) {
  s = String(s);
  let tag = s.match(/\[([^\]\n]{1,40})\]/);
  if (tag) {
    let n = tag[1].trim();
    let i = projects.findIndex(x => same(x, n));
    if (i < 0) i = formerly.findIndex(l => l.some(x => same(x, n)));
    if (i >= 0) return i;
  }
  return projects.findIndex((n, i) => [n, ...formerly[i]].some(x => matcher(x).test(s)));
}
const projectFile = join(store, 'projects.json');
const hexColor = /^#[0-9a-f]{6}$/i;
let projectsBroken = false;
const nextColor = i => spare[(i - 1 + spare.length) % spare.length];
function projectName(v) {
  let n = filename(text(v, 40));
  if (/\.(json|md)$/i.test(n)) error('Use a name that does not look like a file.');
  return n;
}
function useProjects(list) {
  list.forEach((p, i) => {
    projects[i] = p.name;
    folders[i] = p.folder;
    projectColors[i] = p.color;
    archived[i] = i > 0 && p.archived;
    formerly[i] = p.was;
  });
}
const projectList = () => projects.map((name, i) => ({
  name,
  folder: folders[i],
  color: projectColors[i],
  archived: archived[i],
  was: [...formerly[i]]
}));
const publicProjects = () => projects.map((name, i) => ({
  name,
  color: projectColors[i],
  archived: archived[i]
}));
function loadProjects() {
  if (!exists(projectFile)) return;
  try {
    let saved = JSON.parse(read(safeFile(projectFile))).projects;
    let list = projectList();
    for (let p of saved) {
      let name = filename(p.name);
      let dir = filename(p.folder || p.name);
      let i = list.findIndex(x => same(x.folder, dir));
      if (i < 0) i = list.length;
      list[i] = {
        name,
        folder: dir,
        color: hexColor.test(p.color) ? p.color : list[i]?.color || nextColor(i),
        archived: p.archived === true,
        was: Array.isArray(p.was) ? p.was.filter(x => typeof x === 'string' && x) : []
      };
    }
    useProjects(list);
  } catch {
    projectsBroken = true;
  }
}
function saveProjects(list) {
  if (projectsBroken)
    error(
      'The project list file could not be read, so nothing was changed. Check studio-data/projects.json.',
      409
    );
  if (exists(projectFile))
    atomic(
      join(
        folder(store, '.versions'),
        'projects-' + stamp().replace(/[:.]/g, '-') + '-' + crypto.randomUUID().slice(0, 8) + '.json'
      ),
      read(safeFile(projectFile))
    );
  atomic(projectFile, JSON.stringify({ projects: list }, null, 2));
  useProjects(list);
}
function changeProject(data) {
  const op = data.op || 'add';
  const list = projectList();
  const room = () => {
    if (list.filter(p => !p.archived).length >= maxProjects)
      error('The floor holds ' + maxProjects + ' projects. Archive one first.');
  };
  const free = (n, own) => {
    for (let p of list)
      if (p !== own) {
        if (same(p.name, n))
          error(
            'A project called ' + p.name + ' already exists' + (p.archived ? ' in the archive.' : '.'),
            409
          );
        if (same(p.folder, n) || p.was.some(x => same(x, n)))
          error(
            n + ' is an earlier name of ' + p.name + ', so their messages would mix. Choose another name.',
            409
          );
      }
  };
  if (op === 'add') {
    const n = projectName(data.name);
    free(n);
    room();
    if (list.length >= maxSaved) error('Studio can keep ' + maxSaved + ' projects, including archived ones.');
    const color = hexColor.test(data.color) ? data.color : nextColor(list.length);
    if (projectsBroken) saveProjects(list);
    folder(store, n);
    folder(store, n, 'Attachments');
    fs.mkdirSync(join(profiles.home(), 'projects', n), { recursive: true });
    list.push({ name: n, folder: n, color, archived: false, was: [] });
    saveProjects(list);
    return n;
  }
  const i = integer(data.i, list.length);
  const p = list[i];
  if (p.name !== data.name) error('Another view changed this project. Reload and retry.', 409);
  if (op === 'rename') {
    const n = projectName(data.to);
    free(n, p);
    if (n === p.name) return n;
    p.was = [p.name, ...p.was].filter((x, k, all) => !same(x, n) && all.findIndex(y => same(x, y)) === k);
    p.name = n;
  } else if (op === 'color') {
    if (!hexColor.test(data.color)) error('Choose a color.');
    p.color = data.color;
  } else if (op === 'archive') {
    if (!i) error(p.name + ' is the shared hub, so it stays on the floor.');
    p.archived = true;
  } else if (op === 'restore') {
    if (p.archived) room();
    p.archived = false;
  } else error('Unknown project action.');
  saveProjects(list);
  return p.name;
}
let postRE = /^$/;
const postCache = new Map();
// Newest first. Bodies stay in memory until the file changes, so a refresh does not read every post again.
function* eachPost() {
  let dir = safeFile(join(base, 'posts'));
  for (let day of fs.readdirSync(dir).filter(s => /^\d{4}-\d\d-\d\d$/.test(s)).sort().reverse()) {
    let sub = safeFile(join(dir, day));
    for (let name of fs.readdirSync(sub).sort().reverse()) {
      let m = postRE.exec(name);
      if (!m) continue;
      let body = '';
      try {
        let f = safeFile(join(sub, name));
        let st = fs.statSync(f);
        if (st.size > 200000) continue;
        let old = postCache.get(f);
        if (old && old.time === st.mtimeMs && old.size === st.size) body = old.body;
        else {
          body = read(f).trim();
          postCache.set(f, { time: st.mtimeMs, size: st.size, body });
        }
      } catch {
        continue;
      }
      if (body)
        yield {
          name,
          body,
          who: m[3].toLowerCase(),
          room: m[4].toLowerCase(),
          time: day + 'T' + m[2].match(/../g).join(':') + 'Z'
        };
    }
  }
}
const recentPosts = 180;
function posts(limit = recentPosts) {
  let all = [];
  for (let p of eachPost()) {
    all.push({ ...p, r: project(p.body) });
    if (all.length >= limit) break;
  }
  return all;
}
// Search messages older than the ones every window already holds.
function searchOlder(q) {
  let words = text(q, 200).toLowerCase().split(/\s+/);
  let found = [];
  let seen = 0;
  for (let p of eachPost()) {
    if (++seen <= recentPosts) continue;
    if (seen > 6000 || found.length >= 40) break;
    let hay = (p.who + ' ' + p.body).toLowerCase();
    if (words.every(w => hay.includes(w))) found.push({ ...p, r: project(p.body) });
  }
  return found;
}
function post(room, to, body, before) {
  if (!roomNames.includes(room) || !['both', ...people, 'none'].includes(to)) error('Invalid destination.');
  let message = text(body, 10000);
  if (to !== 'none') message = (to === 'both' ? '@' + people.join(' @') : '@' + to) + ' ' + message;
  for (let i = 0; i < 60; i++) {
    let iso = new Date(Date.now() + i * 1000).toISOString();
    let dir = folder(base, 'posts', iso.slice(0, 10));
    let name = iso.slice(0, 19).replace(/[-:]/g, '') + 'Z_owner_' + room + '.md';
    if (exists(join(dir, name))) continue;
    if (before) before(name);
    try {
      fs.writeFileSync(join(dir, name), message + '\n', { flag: 'wx' });
      if (runner)
        setImmediate(() => runner.hear({ name, room, body: message, time: iso.slice(0, 19) + 'Z' }));
      return name;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
  error('Could not reserve a message name.');
}
function desk(i, log) {
  let id = people[i];
  let f = safeFile(join(base, 'desks', id + '.txt'));
  let s = '';
  let t = 0;
  if (exists(f)) {
    s = read(f).split(/\r?\n/)[0].trim().slice(0, 900);
    t = fs.statSync(f).mtimeMs;
  }
  let last = log.find(p => p.who === id);
  let recent = last && Date.parse(last.time) > t;
  let age = Date.now() - t;
  let explicit = s.match(/^(working|idle|needs you|waiting|offline|done|blocked)\s*[|:—-]\s*(.*)/i);
  let state = 'Unknown';
  let r = 0;
  let source = 'No recent activity';
  if (explicit && !recent && age < 15 * 60000) {
    state = ({
      'working': 'Working',
      'idle': 'Idle',
      'needs you': 'Needs you',
      waiting: 'Waiting',
      offline: 'Offline',
      blocked: 'Blocked',
      done: 'Done'
    })[explicit[1].toLowerCase()];
    r = Math.max(0, project(explicit[2].split('|')[0]));
    source = 'Desk status';
  } else if (recent) {
    r = Math.max(0, last.r);
    source = 'Last office post';
    state = Date.now() - Date.parse(last.time) < 120000 ? 'Replied' : 'Unknown';
  } else if (s) {
    r = Math.max(0, project(s));
    source = 'Last desk note';
  }
  let when = recent ? Date.parse(last.time) : t;
  return {
    state,
    r,
    source,
    time: when ? new Date(when).toISOString() : null,
    body: s,
    post: last?.name,
    expires: source === 'Desk status' ? t + 900000 : state === 'Replied' ? when + 120000 : null
  };
}
// Minimizes the Studio's own Chrome or Edge window, found by its exact title. The one in front goes first. Nothing else is touched.
const minimizeScript = () => `$t='${me.studio}';$c='Chrome_WidgetWin_1'
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindowEx(IntPtr p,IntPtr a,string c,string t);[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int n);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);'
$f=[W.U]::GetForegroundWindow();$h=[IntPtr]::Zero;$first=[IntPtr]::Zero
while(($h=[W.U]::FindWindowEx([IntPtr]::Zero,$h,$c,$t)) -ne [IntPtr]::Zero){if([W.U]::IsWindowVisible($h)){if($h -eq $f){$first=$h;break};if($first -eq [IntPtr]::Zero){$first=$h}}}
if($first -eq [IntPtr]::Zero){exit 3}
[void][W.U]::ShowWindow($first,6)`;
function minimize() {
  return new Promise((ok, no) => {
    const fail = () => no(Object.assign(new Error('Windows did not minimize the window.'), { status: 409 }));
    const exe = join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    );
    cp.execFile(
      exe,
      [
        '-NoProfile',
        '-NonInteractive',
        '-EncodedCommand',
        Buffer.from(minimizeScript(), 'utf16le').toString('base64')
      ],
      { windowsHide: true, timeout: 15000 },
      e => e ? fail() : ok()
    );
  });
}
const board = join(store, 'queue.json');
function getBoard() {
  let b = JSON.parse(read(safeFile(board)));
  if (!Array.isArray(b.tasks) || !Array.isArray(b.log)) error('Invalid queue file.', 409);
  return b;
}
function task(data) {
  let b = getBoard();
  let o = data.op;
  let t = b.tasks.find(t => t.id === data.id);
  if (o === 'team') {
    const brief = text(data.brief, 4000);
    const r = integer(data.r, projects.length);
    const id = crypto.randomUUID();
    const time = stamp();
    t = {
      id,
      r,
      a: 0,
      team: true,
      time,
      t: brief.slice(0, 95),
      body: brief.length > 95 ? brief : '',
      version: 1,
      pin: true,
      s: 'Posted'
    };
    b.tasks.unshift(t);
    b.log.unshift({ id, time, r, a: t.a, op: 'team', s: 'Posted', title: t.t });
    const original = read(board);
    try {
      post('handoffs', 'both', 'Task: [' + projects[r] + '] ' + brief, name => {
        t.posted = name;
        atomic(board, JSON.stringify(b, null, 2));
      });
    } catch (e) {
      atomic(board, original);
      throw e;
    }
    return t;
  }
  if (o === 'create') {
    t = {
      id: crypto.randomUUID(),
      t: text(data.title, 120),
      body: String(data.brief || '').slice(0, 2000),
      r: integer(data.r, projects.length),
      a: integer(data.a, 2),
      s: 'Queued',
      pin: true,
      version: 0
    };
    b.tasks.unshift(t);
  } else if (!t || t.version !== data.version)
    error('Another view changed this item. Refresh and retry.', 409);
  if (o === 'pin') t.pin = !t.pin;
  else if (o === 'handoff') {
    t.a = 1 - t.a;
    t.s = 'Handoff';
  } else if (o === 'review') t.s = 'Needs you';
  else if (o === 'approve' || o === 'return') {
    if (t.s !== 'Needs you') error('No open decision.');
    t.s = o === 'approve' ? 'Approved' : 'Changes requested';
  } else if (o === 'done') t.s = 'Done';
  else if (o === 'post') {
    if (t.posted) error('Already posted.');
    t.posted = post('handoffs', people[t.a], '[' + projects[t.r] + '] ' + t.t + '\n' + t.body);
    t.s = 'Posted';
  } else if (o !== 'create') error('Unknown task action.');
  if (o === 'handoff') {
    delete t.posted;
    delete t.team;
  }
  t.version++;
  t.time = stamp();
  b.log.unshift({ time: t.time, r: t.r, a: t.a, id: t.id, op: o, s: t.s, title: t.t });
  atomic(board, JSON.stringify(b, null, 2));
  return t;
}
// Holdings and the Spotify sign-in stay on this PC, outside the Studio folder. A test copy uses its own folder.
const privateHome = profiles.privateHome;
// Lets a test copy talk to stand-ins instead of Spotify. The real Studio ignores it.
const standIns = () =>
  process.argv.includes('--verify') && process.env.STUDIO_SPOTIFY
    ? {
      accounts: process.env.STUDIO_SPOTIFY,
      web: process.env.STUDIO_SPOTIFY + '/v1',
      sdk: process.env.STUDIO_SPOTIFY + '/sdk.js'
    }
    : {};
const phoneStandIn = () =>
  process.argv.includes('--verify')
    ? { exe: process.env.STUDIO_TUNNEL || 'none', later: 300, loose: true }
    : {};
const stockStandIn = () =>
  process.argv.includes('--verify') && process.env.STUDIO_STOCKS
    ? { stocks: { base: process.env.STUDIO_STOCKS, span: 4000 } }
    : {};
function setup() {
  if (!exists(join(base, 'START-HERE.md')) || !exists(join(base, 'desks')) || !exists(join(base, 'posts')))
    error('Office folder missing.');
  folder(store);
  loadProjects();
  for (let r = 0; r < projects.length; r++) {
    folder(vault(r));
    folder(vault(r), 'Attachments');
  }
  if (!exists(board)) fs.writeFileSync(board, '{"tasks":[],"log":[]}', { flag: 'wx' });
}
function attach(data) {
  let { r, name, body } = data;
  let n = filename(name);
  if (!/\.(png|jpe?g|webp|pdf|txt|md)$/i.test(n) || typeof body !== 'string')
    error('Choose PNG, JPG, WebP, PDF, TXT or MD.');
  let bin = Buffer.from(body, 'base64');
  if (!bin.length || bin.length > 5242880) error('Attachment limit is 5 MB.');
  let f = safeFile(join(vault(r), 'Attachments', n));
  if (exists(f)) error('Attachment already exists. Rename the file first.', 409);
  fs.writeFileSync(f, bin, { flag: 'wx' });
  return n;
}
function hostState() {
  const f = safeFile(join(store, 'host.json'));
  if (!exists(f)) return null;
  try {
    const host = JSON.parse(read(f));
    if (host.v !== 1 || !host.agents) return null;
    const clean = e =>
      e && ['working', 'replied', 'quiet', 'failed'].includes(e.state) && typeof e.post === 'string'
        ? {
          post: path.basename(e.post),
          state: e.state,
          task: String(e.task || ''),
          phase: typeof e.phase === 'string' ? e.phase : '',
          error: e.state === 'failed' ? 'Host reported a failure' : '',
          reply: typeof e.reply === 'string' ? path.basename(e.reply) : '',
          since: e.since,
          agent: e.agent || e.id || e.who
        }
        : null;
    return {
      agents: Object.fromEntries(people.map(id => [id, clean(host.agents[id])])),
      run: host.run && typeof host.run === 'object' && typeof host.run.post === 'string' ? host.run : null,
      events: (Array.isArray(host.events) ? host.events : []).slice(0, 50).map(clean).filter(Boolean)
    };
  } catch {
    return null;
  }
}
function snapshot() {
  let log = posts();
  let b = getBoard();
  return {
    teamQueue: true,
    log,
    host: hostState(),
    board: b,
    projects: publicProjects(),
    people: people.map((_, i) => desk(i, log)),
    notes: notes(),
    files: projects.map((_, r) => fs.readdirSync(
      safeFile(join(vault(r), 'Attachments'))
    ).filter(n => /\.(png|jpe?g|webp|pdf|txt|md)$/i.test(n)))
  };
}

// Saved project files, for the building effects on the floor.
const stateNote = i => {
  try {
    return read(notePath(i, 'Current state'));
  } catch {
    return '';
  }
};
const buildList = () => projects.map((name, i) => ({
  i,
  name,
  folder: folders[i],
  note: archived[i] ? '' : stateNote(i)
})).filter(p => !archived[p.i]);

function serve(onReady) {
  belong(me || profiles.load());
  setup();
  const token = crypto.randomBytes(32).toString('hex');
  const clients = new Set();
  const watchers = [];
  const mine = f => profiles.fill(read(join(__dirname, f)), me);
  const page = () => mine('Studio.html').replace('OFFICE_LOCAL_SESSION', token).replace(
    'OFFICE_PROJECTS',
    JSON.stringify(publicProjects()).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  );
  let origin;
  let timer;
  let shutdown;
  runner = require('./runner.cjs')({
    profile: me,
    work: profiles.home(),
    store,
    ai,
    projectOf: project,
    projectAt: i => ({ name: projects[i], folder: folders[i], note: stateNote(i) }),
    desk: (id, line, post) => atomic(join(folder(base, 'desks'), id + '.txt'), line + '\n' + post + '\n'),
    recent: (room, n) => {
      const l = [];
      for (const p of eachPost()) {
        if (p.room === room) l.push(p);
        if (l.length >= n) break;
      }
      return l.reverse();
    },
    publish(id, room, body) {
      for (let i = 0; i < 60; i++) {
        const iso = new Date(Date.now() + i * 1000).toISOString();
        const name = iso.slice(0, 19).replace(/[-:]/g, '') + 'Z_' + id + '_' + room + '.md';
        try {
          fs.writeFileSync(
            join(folder(base, 'posts', iso.slice(0, 10)), name),
            body.slice(0, 20000) + '\n',
            { flag: 'wx' }
          );
          return name;
        } catch (e) {
          if (e.code !== 'EEXIST') throw e;
        }
      }
      error('Could not reserve a message name.');
    }
  });
  const builds = require('./builds.cjs')(join(base, '..'), __dirname, buildList, x => {
    for (let c of clients) c.write('event: build\ndata: ' + JSON.stringify(x) + '\n\n');
  });
  builds.refresh();
  const say = what => {
    for (let c of clients) c.write('event: ' + what + '\ndata: changed\n\n');
  };
  const money = require('./money.cjs')(privateHome(), () => say('money'), stockStandIn());
  const real = require.main === module && !process.argv.includes('--verify');
  const phone = require('./phone.cjs')(privateHome(), me.port, () => say('phone'), phoneStandIn());
  const music = require('./music.cjs')(privateHome(), () => say('music'), standIns());
  const boxes = new Map();
  // With the phone link on, the Studio stays up after its window closes, so the phone can still open it.
  // If its own files were updated meanwhile, it starts itself again with the new ones, without a window.
  const parts = fs.readdirSync(__dirname).filter(n => /\.cjs$/.test(n));
  const age = () => parts.map(n => {
    try {
      return fs.statSync(join(__dirname, n)).mtimeMs;
    } catch {
      return 0;
    }
  }).join();
  const born = age();
  function finishLater() {
    clearTimeout(shutdown);
    if (clients.size) return;
    shutdown = setTimeout(() => {
      if (clients.size) return;
      const again = phone.on && age() !== born;
      if ((phone.on || runner.busy) && !again || runner.busy) return finishLater();
      for (let c of clients) c.end();
      runner.close();
      money.close();
      music.close();
      phone.close();
      server.close();
      server.closeAllConnections();
      builds.close();
      watchers.forEach(w => w.close());
      if (require.main === module) {
        if (again && real)
          cp.spawn(process.execPath, [__filename, '--quiet'], {
            cwd: __dirname,
            detached: true,
            stdio: 'ignore',
            windowsHide: true
          }).unref();
        process.exit(0);
      }
    }, Number(process.argv.includes('--verify') && process.env.STUDIO_LINGER) || 180000);
  }
  function notify() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      builds.refresh();
      for (let res of clients) res.write('event: change\ndata: refresh\n\n');
    }, 100);
  }
  for (let folder of ['desks', 'posts', 'studio-data']) {
    let watcher = fs.watch(join(base, folder), { recursive: true }, notify);
    watcher.on('error', () => {
      for (let res of clients) res.write('event: warning\ndata: watcher\n\n');
    });
    watchers.push(watcher);
  }
  const server = http.createServer(async (req, res) => {
    function send(code, d, type = 'application/json; charset=utf-8', to = res) {
      to.writeHead(code, { 'Content-Type': type });
      to.end(Buffer.isBuffer(d) || typeof d === 'string' ? d : JSON.stringify(d));
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');
      const from = origin ? phone.from(req, origin) : '';
      const here = from === 'local' ? origin : phone.origin;
      const opening =
        from !== 'local' &&
          req.method === 'GET' &&
          req.url.split('?')[0] === '/' &&
          req.headers['sec-fetch-mode'] === 'navigate' &&
          req.headers['sec-fetch-dest'] === 'document';
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: https://*.scdn.co https://*.spotifycdn.com; frame-src " +
          (from === 'local' ? music.player : "'none'") +
          "; form-action 'none'; base-uri 'none'"
      );
      // Spotify sends the browser back here after sign-in, from its own site. music.cjs accepts only the sign-in it started.
      if (from === 'local' && req.method === 'GET' && req.url.split('?')[0] === music.CALLBACK) {
        const words = await music.callback(new URL(req.url, origin).searchParams);
        return send(
          200,
          '<!doctype html><meta charset=utf-8><title>StudioName</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#050914;color:#e6f3ff;font:20px Segoe UI,sans-serif"><p style="padding:30px;text-align:center">' +
            words.replace(/[&<]/g, '') +
            '</p>',
          'text/html; charset=utf-8'
        );
      }
      if (from && from !== 'local') {
        if (req.headers['x-forwarded-proto'] === 'http') {
          res.writeHead(308, {
            Location: here + (req.method === 'GET' ? req.url.replace(/^\/+/, '/') : '/')
          });
          return res.end();
        }
        res.setHeader('Strict-Transport-Security', 'max-age=31536000');
      }
      if (
        !from ||
        req.headers.origin && req.headers.origin !== here ||
        !opening && !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])
      )
        return send(403, { error: 'Local access only.' });
      let u = new URL(req.url, here);
      let key = u.pathname;
      // From the website: nothing but the passcode page until the passcode is right.
      if (from === 'door') {
        if (req.method === 'GET' && key === '/')
          return send(
            200,
            read(join(__dirname, 'door.html')).replace('DOOR_MARK', phone.mark),
            'text/html; charset=utf-8'
          );
        if (req.method === 'GET' && key === '/door.js')
          return send(200, read(join(__dirname, 'door.js')), 'text/javascript; charset=utf-8');
        if (req.method === 'GET' && key === '/favicon.ico')
          return send(200, fs.readFileSync(join(__dirname, 'studio-icon.png')), 'image/png');
        if (
          req.method === 'POST' &&
          key === '/door' &&
          req.headers.origin === here &&
          req.headers['content-type'] === 'application/json'
        ) {
          let raw = '';
          for await (let c of req) {
            raw += c;
            if (raw.length > 2000) error('Request too large.', 413);
          }
          let d;
          try {
            d = JSON.parse(raw);
          } catch {
            error('Unsupported request.');
          }
          res.setHeader('Set-Cookie', await phone.enter(d || {}));
          say('phone');
          return send(200, { ok: true });
        }
        return send(401, { error: 'Sign in again.' });
      }
      if (req.method === 'GET' && key === '/') return send(200, page(), 'text/html; charset=utf-8');
      if (
        req.method === 'GET' &&
        [
          '/voice.js', '/studio.js', '/workspace.js', '/progress.js', '/brain.js', '/look.js', '/floor.js',
          '/home.js', '/money.js', '/music.js', '/phone.js', '/qr.js', '/remote.js', '/three.min.js'
        ].includes(key)
      )
        return send(200, mine(key.slice(1)), 'text/javascript; charset=utf-8');
      if (key === '/sora.woff2' && req.method === 'GET')
        return send(200, fs.readFileSync(join(__dirname, 'sora.woff2')), 'font/woff2');
      if (key === '/brand.svg') return send(200, profiles.brand(me), 'image/svg+xml');
      if (key === '/face-one.png' || key === '/face-two.png' || key === '/logo.png') {
        const b = profiles.readPicture(key === '/logo.png' ? 'logo' : key.slice(6, 9));
        return b ? send(200, b, 'image/png') : send(404, { error: 'No picture.' });
      }
      if (key === '/favicon.ico')
        return send(
          200,
          profiles.readPicture('logo') || fs.readFileSync(join(__dirname, 'studio-icon.png')),
          'image/png'
        );
      if (key === '/events' && req.method === 'GET' && u.searchParams.get('key') === token) {
        clearTimeout(shutdown);
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Connection': 'keep-alive' });
        clients.add(res);
        res.write('event: change\ndata: connected\n\n');
        for (let x of builds.recent())
          res.write('event: build\ndata: ' + JSON.stringify({ ...x, old: true }) + '\n\n');
        res.on('close', () => {
          clients.delete(res);
          finishLater();
        });
        return;
      }
      if (from === 'local' && req.method === 'GET' && key === '/setup') {
        res.setHeader('Content-Security-Policy', setups.CSP);
        return send(200, setups.page(token, me), 'text/html; charset=utf-8');
      }
      if (from === 'local' && req.method === 'GET' && key === '/setup.js')
        return send(200, read(join(__dirname, 'setup.js')), 'text/javascript; charset=utf-8');
      if (req.headers['x-studio'] !== token) return send(403, { error: 'Reopen Studio.' });
      // The website cannot carry a live stream, so the phone asks and the answer waits until something happens.
      if (key === '/wait' && req.method === 'GET') {
        const id = String(u.searchParams.get('id') || '');
        if (!/^[0-9a-f-]{8,40}$/.test(id)) error('Invalid window.');
        let box = boxes.get(id);
        if (!box) {
          if (boxes.size >= 12) error('Too many windows are open.', 429);
          box = {
            text: 'event: change\ndata: connected\n\n',
            res: null,
            write(s) {
              this.text = (this.text + s).slice(-200000);
              if (this.res) this.flush();
            },
            flush() {
              const r = this.res;
              const t = this.text;
              clearTimeout(this.hold);
              this.res = null;
              this.text = '';
              if (r) send.call(null, 200, t, 'text/plain; charset=utf-8', r);
              this.rest();
            },
            rest() {
              clearTimeout(this.idle);
              this.idle = setTimeout(() => {
                boxes.delete(id);
                clients.delete(this);
                finishLater();
              }, 90000);
            },
            end() {
              clearTimeout(this.idle);
              if (this.res) this.flush();
              clearTimeout(this.idle);
            }
          };
          boxes.set(id, box);
          clients.add(box);
          clearTimeout(shutdown);
        }
        if (box.res) box.flush();
        clearTimeout(box.idle);
        box.res = res;
        box.hold = setTimeout(() => box.flush(), 25000);
        res.on('close', () => {
          if (box.res === res) {
            box.res = null;
            clearTimeout(box.hold);
            box.rest();
          }
        });
        if (box.text) box.flush();
        return;
      }
      if (req.method === 'GET' && key === '/state') return send(200, snapshot());
      if (req.method === 'GET' && key === '/search') return send(200, searchOlder(u.searchParams.get('q')));
      if (req.method === 'GET' && key === '/file') {
        let name = filename(u.searchParams.get('name'));
        let r = Number(u.searchParams.get('r'));
        if (!/\.(png|jpe?g|webp|pdf|txt|md)$/i.test(name)) error('Unsupported file.');
        let f = safeFile(join(vault(r), 'Attachments', name));
        if (fs.statSync(f).size > 5242880) error('File too large.');
        return send(200, fs.readFileSync(f), 'application/octet-stream');
      }
      if (
        req.method !== 'POST' ||
        req.headers.origin !== here ||
        req.headers['content-type'] !== 'application/json'
      )
        return send(405, { error: 'Unsupported request.' });
      let raw = [];
      let size = 0;
      for await (let chunk of req) {
        size += chunk.length;
        if (size > 7500000) error('Request too large.', 413);
        raw.push(chunk);
      }
      let data = JSON.parse(Buffer.concat(raw).toString());
      let result;
      if (key === '/post') result = post(data.room, data.to, data.body);
      else if (key === '/task') result = task(data);
      else if (key === '/note') putNote(data.r, data.title, data.body, data.rev);
      else if (key === '/attach') result = attach(data);
      else if (key === '/money') return send(200, { ok: true, result: await money.request(data) });
      else if (key === '/music') {
        const result = await music.request(data);
        if (from !== 'local' && result && result.player) result.player = '';
        return send(200, { ok: true, result });
      } else if (key === '/phone') {
        if (from !== 'local' && data.op !== 'state') error('Change this on the PC.', 403);
        return send(200, { ok: true, result: await phone.request(data) });
      } else if (key === '/setup') {
        if (from !== 'local') error('Change this on the PC.', 403);
        const r = await setups.request(data, me);
        if (data.op === 'save') {
          Object.assign(me, r);
          say('change');
        }
        return send(200, { ok: true, result: r });
      } else if (key === '/window') {
        if (data.op !== 'minimize' || from !== 'local') error('Unknown window action.');
        await minimize();
        return send(200, { ok: true });
      } else if (key === '/project') {
        result = changeProject(data);
        for (let c of clients) c.write('event: projects\ndata: changed\n\n');
      } else return send(404, { error: 'Unknown action.' });
      notify();
      send(200, { ok: true, result });
    } catch (e) {
      if (!res.headersSent)
        send(e.status || 500, {
          error:
            e.status ? e.message : 'The local file could not be read or saved. Check the folder and retry.'
        });
    }
  });
  const port = require.main === module && !process.argv.includes('--verify') ? me.port : 0;
  if (port)
    server.once('error', e => {
      if (e.code !== 'EADDRINUSE') throw e;
      server.listen(0, '127.0.0.1');
    });
  server.once('listening', () => {
    origin = 'http://127.0.0.1:' + server.address().port;
    music.start(origin);
    phone.start(server.address().port);
    finishLater();
    onReady(origin);
  });
  music.ready.then(() => server.listen(port, '127.0.0.1'));
  return {
    server,
    busy: () => runner.busy,
    close() {
      runner.close();
      money.close();
      music.close();
      phone.close();
      builds.close();
      watchers.forEach(w => w.close());
      for (let c of clients) c.end();
      clearTimeout(timer);
      clearTimeout(shutdown);
      server.close();
    }
  };
}
module.exports = { serve };
if (require.main === module) {
  const pipe = '\\\\.\\pipe\\MyStudio-' + digest(base).slice(0, 18);
  let url = '';
  let test = process.argv.includes('--verify');
  function open() {
    if (test || process.env.STUDIO_NO_BROWSER) {
      console.log(url);
      return;
    }
    const win = process.env.SystemRoot || 'C:\\Windows';
    let edge = join(
      process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)',
      'Microsoft',
      'Edge',
      'Application',
      'msedge.exe'
    );
    let chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
      .filter(Boolean)
      .map(p => join(p, 'Google', 'Chrome', 'Application', 'chrome.exe'))
      .find(exists);
    let browser = chrome || edge;
    if (!exists(browser)) browser = join(win, 'explorer.exe');
    cp.spawn(browser, [browser.endsWith('explorer.exe') ? url : '--app=' + url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    }).unref();
  }
  const begin = async quiet => {
    me = profiles.load();
    if (!me)
      me = await setups.first(o => {
        url = o;
        open();
      }).then(p => {
        quiet = true;
        return p;
      });
    return serve(o => {
      url = o;
      if (!quiet || test) open();
    });
  };
  const failed = e => {
    console.error(e.message);
    process.exit(1);
  };
  if (test) begin(false).catch(failed);
  else {
    const quiet = process.argv.includes('--quiet');
    const stop = process.argv.includes('--stop');
    let running = null;
    const knock = () => {
      const c = net.connect(pipe, () => c.end(stop ? 'stop' : 'open'));
      c.on('error', () => process.exit(stop ? 0 : 1));
      c.on('close', () => process.exit(0));
    };
    if (stop) knock();
    else {
      const gate = net.createServer(s => {
        let word = '';
        s.on('error', () => {});
        s.on('data', d => {
          word = (word + d).slice(0, 20);
        });
        s.on('end', () => {
          s.end();
          if (word === 'stop') {
            if (running && running.busy()) return;
            if (running) running.close();
            setTimeout(() => process.exit(0), 400);
          } else if (url) open();
        });
      });
      gate.on('error', e => {
        if (e.code !== 'EADDRINUSE') throw e;
        if (quiet) process.exit(0);
        knock();
      });
      gate.listen(
        pipe,
        () => begin(quiet).then(r => {
          running = r;
        }).catch(failed)
      );
    }
  }
}
