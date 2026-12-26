'use strict';
// A dated copy of notes, messages, tasks and settings once a day, kept outside the Studio folder. Keys are never copied.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const KEEP = 30; // daily copies
const EXTRA = 10; // the ones made just before a restore; those made by hand stay until the owner deletes them
const PARTS = ['studio-data', 'posts', 'look', 'START-HERE.md', 'profile.json'];
const OWN = ['own/team.json', 'own/team-pictures', 'own/money.json', 'own/stocks.json']; // from the private folder, by name, so no key can slip in
const LISTS = { 'own/team.json': 'assistants', 'own/money.json': 'holdings', 'own/stocks.json': 'stocks' };
const DAILY = /^\d{4}-\d\d-\d\d$/;
const ANY = /^\d{4}-\d\d-\d\d( \d{6}( before restore)?)?$/;
module.exports = function (
  office,
  home,
  { now = () => new Date(), busy = () => false, restored = () => {}, say = () => {} } = {}
) {
  const root = path.join(home, 'backups');
  const fail = (m, status = 400) => {
    throw Object.assign(new Error(m), { status });
  };
  const two = n => String(n).padStart(2, '0');
  const day = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  const time = d => two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds());
  let problem = '';
  const place = (base, rel) =>
    base === office && rel.startsWith('own/') ? path.join(home, rel.slice(4)) : path.join(base, rel);
  // Every file below a folder, as paths with "/" between the parts. Links, half-written files and old versions are left out.
  function files(base) {
    const out = [];
    const walk = rel => {
      const f = place(base, rel);
      let st;
      try {
        st = fs.lstatSync(f);
      } catch (e) {
        if (e.code === 'ENOENT') return;
        throw e;
      }
      if (st.isSymbolicLink()) return;
      if (st.isDirectory()) {
        for (const n of fs.readdirSync(f)) if (n !== '.versions' && !/\.tmp$/i.test(n)) walk(rel + '/' + n);
      } else if (st.isFile() && !/(^|\/)host\.json$/.test(rel))
        out.push({ rel, size: st.size, ms: st.mtimeMs });
    };
    [...PARTS, ...OWN].forEach(walk);
    return out;
  }
  const list = () => {
    try {
      return fs.readdirSync(root).filter(n => ANY.test(n)).sort();
    } catch {
      return [];
    }
  };
  const near = (a, b) => a && a.size === b.size && Math.abs(a.ms - b.ms) < 3;
  function make(name) {
    const to = path.join(root, name);
    if (fs.existsSync(to)) return name;
    const all = files(office);
    if (!all.some(f => f.rel === 'profile.json' || f.rel.startsWith('studio-data/')))
      fail('There is nothing to copy yet.');
    fs.mkdirSync(root, { recursive: true });
    for (const n of fs.readdirSync(root))
      if (n.startsWith('.making-')) fs.rmSync(path.join(root, n), { recursive: true, force: true });
    const last = list().pop();
    const before = new Map(last ? files(path.join(root, last)).map(f => [f.rel, f]) : []);
    const tmp = path.join(root, '.making-' + crypto.randomUUID().slice(0, 8));
    try {
      for (const f of all) {
        const dest = path.join(tmp, f.rel);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        if (near(before.get(f.rel), f))
          try {
            fs.linkSync(path.join(root, last, f.rel), dest);
            continue;
          } catch {}
        try {
          fs.copyFileSync(place(office, f.rel), dest);
        } catch (e) {
          if (e.code === 'ENOENT')
            continue; // removed while this ran
          throw e;
        }
        fs.utimesSync(dest, new Date(), new Date(f.ms));
      }
      fs.renameSync(tmp, to);
    } catch (e) {
      fs.rmSync(tmp, { recursive: true, force: true });
      throw e;
    }
    // Old ones go only after a new one is safely there.
    const names = list();
    const drop = [
      ...names.filter(n => DAILY.test(n)).slice(0, -KEEP),
      ...names.filter(n => / before restore$/.test(n)).slice(0, -EXTRA)
    ];
    for (const n of drop) fs.rmSync(path.join(root, n), { recursive: true, force: true });
    return name;
  }
  function daily() {
    try {
      const had = list().includes(day(now()));
      make(day(now()));
      if (problem || !had) {
        problem = '';
        say();
      }
    } catch (e) {
      problem =
        e.code === 'ENOSPC'
          ? 'The disk is full, so today has no copy.'
          : 'Today has no copy yet. ' + (e.status ? e.message : 'A file could not be read or saved.');
      say();
    }
  }
  const pick = name => {
    if (typeof name !== 'string' || !ANY.test(name) || !list().includes(name))
      fail('That copy is no longer there.', 404);
    return path.join(root, name);
  };
  const same = (a, b) => {
    try {
      return fs.readFileSync(a).equals(fs.readFileSync(b));
    } catch {
      return false;
    }
  };
  // What a restore would bring back: gone since then, or changed since then.
  function compare(name) {
    const from = pick(name);
    const out = { gone: [], changed: [] };
    for (const f of files(from)) {
      const here = place(office, f.rel);
      if (!fs.existsSync(here)) out.gone.push(f.rel);
      else if (!same(here, path.join(from, f.rel))) out.changed.push(f.rel);
    }
    return out;
  }
  const label = rel => {
    const m = /^studio-data\/([^/]+)\/(?:Attachments\/)?(.+)$/.exec(rel);
    return m
        ? m[1] + ': ' + m[2].replace(/\.md$/i, '')
        : rel === 'studio-data/queue.json'
        ? 'Tasks'
        : rel === 'studio-data/projects.json'
        ? 'The list of rooms'
        : rel.startsWith('own/team')
        ? 'The team'
        : rel.startsWith('own/')
        ? 'Finances'
        : rel.startsWith('posts/')
        ? 'Messages'
        : 'Names and look';
  };
  const words = l => [...new Set(l.map(label))];
  const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  function put(rel, data) {
    const to = place(office, rel);
    const own = rel.startsWith('own/');
    let dir = own ? home : office;
    for (const p of path.dirname(own ? rel.slice(4) : rel).split('/')) {
      dir = path.join(dir, p);
      if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink()) fail('Linked folders are not supported.');
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const tmp = to + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(tmp, data, { flag: 'wx' });
    fs.renameSync(tmp, to);
  }
  // Rooms, tasks and settings made since the copy stay. Room numbers never move, because tasks point at them.
  function merged(rel, from) {
    const old = json(path.join(from, rel));
    let cur = null;
    try {
      cur = json(place(office, rel));
    } catch {}
    if (LISTS[rel]) { // whoever joined or was added since stays, in the same order, because tasks point at seats
      const k = LISTS[rel];
      if (!cur || !Array.isArray(cur[k]) || !Array.isArray(old[k]))
        return k === 'assistants' ? { ...old, commands: false, folders: [] } : old;
      const key = (x, i) =>
        k === 'assistants' && i < 2 ? i : x.id || x.symbol || String(x.name).toLowerCase(); // the first two seats never move
      const was = new Map(old[k].map((x, i) => [key(x, i), x]));
      const here = new Set(cur[k].map(key));
      return {
        ...old,
        ...(k === 'assistants' ? { commands: cur.commands === true, folders: cur.folders || [] } : {}), // what they may do is never brought back from a copy
        [k]:
          old[k].some((x, i) => !here.has(key(x, i)))
            ? [...old[k], ...cur[k].filter((x, i) => !was.has(key(x, i)))]
            : cur[k].map((x, i) => was.get(key(x, i)) || x)
      };
    }
    if (rel === 'studio-data/projects.json' && cur && Array.isArray(cur.projects)) {
      const key = p => String(p.folder || p.name).toLowerCase();
      const was = new Map(old.projects.map(p => [key(p), p]));
      const here = new Set(cur.projects.map(key));
      const back = old.projects.filter(p => !here.has(key(p)));
      // The usual case: the copy is the beginning of today's list. If today's list lost rooms, the copy's order is the right one.
      return {
        projects:
          back.length
            ? [...old.projects, ...cur.projects.filter(p => !was.has(key(p)))]
            : cur.projects.map(p => was.get(key(p)) || p)
      };
    }
    if (rel === 'studio-data/queue.json' && cur && Array.isArray(cur.tasks)) {
      const ids = new Set(old.tasks.map(t => t.id));
      const seen = new Set((old.log || []).map(l => l.time + l.id + l.op));
      return {
        ...old,
        tasks: [...cur.tasks.filter(t => !ids.has(t.id)), ...old.tasks],
        log: [...(cur.log || []).filter(l => !seen.has(l.time + l.id + l.op)), ...(old.log || [])]
      };
    }
    if (rel === 'profile.json' && cur) return { ...old, port: cur.port };
    return old;
  }
  function restore(name) {
    if (busy()) fail('A task is running. Restore when it is done.', 409);
    const from = pick(name);
    const d = compare(name);
    const all = [...d.gone, ...d.changed];
    if (!all.length) return { back: 0 };
    // Everything is read and checked before the first file is written.
    const ready = all.map(rel =>
      ['studio-data/projects.json', 'studio-data/queue.json', 'profile.json', ...Object.keys(LISTS)].includes(
        rel
      )
        ? [rel, JSON.stringify(merged(rel, from), null, rel === 'profile.json' ? 1 : 2)]
        : [rel, fs.readFileSync(path.join(from, rel))]);
    const safe = make(day(now()) + ' ' + time(now()) + ' before restore');
    for (const [rel, data] of ready) put(rel, data);
    restored();
    return { back: all.length, safe };
  }
  function state() {
    const names = list();
    return {
      copies: names.map(n => ({
        name: n,
        at: fs.statSync(path.join(root, n, '.')).birthtimeMs || 0
      })).reverse(),
      today: names.some(n => n.startsWith(day(now()))),
      problem,
      folder: root
    };
  }
  async function request(d) {
    if (d.op === 'state') return state();
    if (d.op === 'now') {
      try {
        make(day(now()) + ' ' + time(now()));
      } catch (e) {
        fail(
          e.code === 'ENOSPC'
            ? 'The disk is full.'
            : e.status
            ? e.message
            : 'The copy could not be made. Check that the disk can be written to.',
          500
        );
      }
      problem = '';
      return state();
    }
    if (d.op === 'look') {
      const c = compare(d.name);
      return {
        gone: words(c.gone).slice(0, 40),
        changed: words(c.changed).slice(0, 40),
        count: c.gone.length + c.changed.length
      };
    }
    if (d.op === 'restore') return { ...restore(d.name), ...state() };
    fail('Unknown action.');
  }
  const soon = setTimeout(daily, 15e3);
  const often = setInterval(daily, 30 * 60e3);
  soon.unref?.();
  often.unref?.();
  return {
    request,
    make,
    daily,
    state,
    close() {
      clearTimeout(soon);
      clearInterval(often);
    }
  };
};
