'use strict';
// Tells the floor when a project's own files are saved, and sends a few lines of its code for the walls. Only code files are
// opened, and lines that could hold a password or key are left out.
const fs = require('node:fs');
const path = require('node:path');
// Caches, logs, backups and hidden folders change by themselves and say nothing about building.
const skip = /(^|[\\/])(\.[^\\/]*|~[^\\/]*|node_modules|__pycache__|Saved|Intermediate|DerivedDataCache|logs?|backup[^\\/]*)([\\/]|$)|\.(log|tmp|temp|part|pyc|lock|etl|crdownload)$|[\\/]?(log|notify)\.txt$|~$/i;
const codeFile = /\.(js|cjs|mjs|jsx|ts|tsx|py|cs|c|cc|cpp|h|hpp|go|rs|java|lua|gd|gdshader|glsl|hlsl|usf|ush|shader|psc|html|css|sql|sh|ps1|bat)$/i;
// Not the project's own code, or a file named after something private.
const notCode = /\.min\.|(^|[\\/])(vendor|third.?party|external|dist|bin|obj|Binaries|venv|site-packages|Content)([\\/])|secret|token|credential|passw|apikey|api_key|private.?key/i;
const secretLine = /secret|token|passw|credential|api.?key|private|bearer|authorization|webhook|client.?id|@[\w-]+\.\w|[\\/]Users[\\/]|[A-Za-z0-9+/_=-]{28,}/i;
const MOST = 256;
const BIG = 600000;
function usable(text) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\t/g, '  ').replace(/[^\x20-\x7e]/g, '').trimEnd();
    const deep = line.length - line.trimStart().length;
    if (!line.trim() || secretLine.test(line)) continue;
    out.push((' '.repeat(Math.min(6, deep)) + line.trim()).slice(0, 40));
  }
  return out;
}
module.exports = function (work, studioCode, projects, tell) {
  const watching = new Map();
  const last = new Map();
  const sent = new Map();
  const walls = new Map();
  const before = new Map();
  const looked = new Set();
  let open = true;
  function home(p) {
    if (p.i === 0) return studioCode;
    const m = /projects[\\/]([^\\/.\r\n`"*]+)/i.exec(p.note || '');
    const name = m ? m[1].trim() : p.folder;
    if (!name || /[\\/]|\.\./.test(name)) return '';
    const dir = path.join(work, 'projects', name);
    try {
      return fs.statSync(dir).isDirectory() ? dir : '';
    } catch {
      return '';
    }
  }
  // The lines that changed since the last look come first; `fresh` says how many they are.
  async function lines(dir, file, size) {
    if (!codeFile.test(file) || notCode.test(file) || !size || size > BIG) return null;
    const full = path.join(dir, file);
    const all = usable(await fs.promises.readFile(full, 'utf8'));
    const old = before.get(full);
    if (!all.length) return null;
    before.delete(full);
    before.set(full, new Set(all));
    if (before.size > 60) before.delete(before.keys().next().value);
    const changed = old ? all.filter(x => !old.has(x)).slice(0, 64) : [];
    return { code: [...changed, ...all.slice(0, MOST - changed.length)], fresh: changed.length };
  }
  function saved(i, dir, file) {
    if (!file || skip.test(file)) return;
    fs.stat(path.join(dir, file), async (e, st) => {
      // Cloud backup and virus scans touch files without changing them, so the save time itself has to be new.
      if (e || !st.isFile() || Math.abs(Date.now() - st.mtimeMs) > 15000)
        return;
      const now = { r: i, file: path.basename(file), time: new Date(st.mtimeMs).toISOString() };
      last.set(i, now);
      if (Date.now() - (sent.get(i) || 0) < 1500) return;
      sent.set(i, Date.now());
      const wall = await lines(dir, file, st.size).catch(() => null);
      if (!open) return;
      if (wall) walls.set(i, wall);
      tell({ ...now, ...wall });
    });
  }
  // At the start the walls get the project's newest code file. One careful walk, in small steps, so nothing waits for it.
  async function look(i, dir) {
    let seen = 0;
    let best = null;
    const todo = [['', 0]];
    while (todo.length && seen < 8000 && open) {
      const [sub, deep] = todo.shift();
      let list;
      try {
        list = await fs.promises.readdir(path.join(dir, sub), { withFileTypes: true });
      } catch {
        continue;
      }
      for (const x of list) {
        const f = path.join(sub, x.name);
        seen++;
        if (skip.test(f) || notCode.test(f + (x.isDirectory() ? path.sep : ''))) continue;
        if (x.isDirectory()) {
          if (deep < 6) todo.push([f, deep + 1]);
          continue;
        }
        if (!x.isFile() || !codeFile.test(f)) continue;
        try {
          const st = await fs.promises.stat(path.join(dir, f));
          if (st.size > 400 && st.size < BIG && (!best || st.mtimeMs > best.at))
            best = { f, at: st.mtimeMs, size: st.size };
        } catch {}
      }
    }
    const wall = best && await lines(dir, best.f, best.size).catch(() => null);
    if (wall && open && !walls.has(i)) {
      wall.fresh = 0;
      walls.set(i, wall);
      tell({ r: i, ...wall });
    }
  }
  let queue = Promise.resolve();
  function drop(i) {
    const w = watching.get(i);
    if (w) {
      watching.delete(i);
      walls.delete(i);
      w.watcher.close();
    }
  }
  return {
    // Called at the start and after project or note changes. Folders that stay the same are left alone.
    refresh() {
      const list = projects();
      for (const i of [...watching.keys()]) if (!list.some(p => p.i === i)) drop(i);
      for (const p of list) {
        const dir = home(p);
        const old = watching.get(p.i);
        if (old && old.dir === dir) continue;
        drop(p.i);
        if (!dir) continue;
        try {
          const watcher = fs.watch(
            dir,
            { recursive: true },
            (_, file) => saved(p.i, dir, file && String(file))
          );
          watcher.on('error', () => drop(p.i));
          watching.set(p.i, { dir, watcher });
        } catch {}
        if (!looked.has(p.i + dir)) {
          looked.add(p.i + dir);
          queue = queue.then(() => look(p.i, dir)).catch(() => {});
        }
      }
    },
    // What a page needs when it opens: the walls of every project, and the saves of the last minutes.
    recent: () => [
      ...[...walls].map(([r, w]) => ({ r, code: w.code, fresh: 0 })),
      ...[...last.values()].filter(x => Date.now() - Date.parse(x.time) < 150000)
    ],
    folders: () => Object.fromEntries([...watching].map(([i, w]) => [i, w.dir])),
    close() {
      open = false;
      for (const i of [...watching.keys()]) drop(i);
    }
  };
};
