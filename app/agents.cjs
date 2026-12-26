'use strict';
// What an assistant can run on: Claude Code, Codex, Gemini, any model with the common chat format, or a program of the owner's.
// Models without a program of their own get file tools here, held to the Studio folder and the folders the owner allowed.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const KINDS = ['claude', 'codex', 'gemini', 'api', 'program'];
const oops = (m, status = 400) => Object.assign(new Error(m), { status });
const MODEL = /^[\w.:\/@+-]{1,100}$/;
// What an agent runs on. Everything comes from the owner's own window on this PC.
function engine(d) {
  const app = d && d.app;
  if (!KINDS.includes(app)) throw oops('Choose what this agent runs on.');
  const out = { app };
  const model = typeof d.model === 'string' ? d.model.trim() : '';
  if (model && !MODEL.test(model)) throw oops('That model name has characters it should not have.');
  if (model) out.model = model;
  if (app === 'api') {
    let u;
    try {
      u = new URL(String(d.url || '').trim());
    } catch {
      throw oops('Type the address of the service, for example https://openrouter.ai/api/v1');
    }
    const near = /^(localhost|127\.0\.0\.1|\[::1\]|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+)$/.test(
      u.hostname
    );
    if (u.username || u.password || u.search || u.hash)
      throw oops('Leave keys and extras out of the address.');
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && near))
      throw oops('Use an https address. Only a model on your own network may use http.');
    if (!model) throw oops('Type the name of the model.');
    out.url = u.href.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  }
  if (app === 'program') {
    const c = typeof d.command === 'string' ? d.command.trim() : '';
    if (!c || c.length > 500 || /[\r\n\0]/.test(c)) throw oops('Type the command that starts the program.');
    out.command = c;
  }
  return out;
}
// "a b" and plain words. No shell is involved, so nothing else has a meaning.
const split = s => (s.match(/"[^"]*"|[^\s"]+/g) || []).map(x => x.replace(/^"|"$/g, ''));

// ---- Models without a program of their own get these tools, held to the Studio folder ----
// This Studio shares its folder with other things, so a model may change files in two places only, and hidden folders are not read.
const MAY_CHANGE = /^(projects|office\/studio-data)\/./i;
const KEEP_OUT = /^office\/(posts|desks|profile\.json|look|studio-data\/(host|queue|projects)\.json|studio-data\/\.versions)(\/|$)/i;
function tools(cwd, { work, commands, signal, folders = [] }) {
  const own = fs.realpathSync(cwd);
  const within = (a, b) => {
    const r = path.relative(a, b);
    return !r || !r.startsWith('..') && !path.isAbsolute(r);
  };
  const place = (p, writing) => {
    if (typeof p !== 'string' || !p.trim() || p.includes('\0')) throw Error('Give a path inside the folder.');
    const f = path.resolve(own, p.replace(/\\/g, '/'));
    const root = within(own, f) ? own : folders.find(x => within(x, f)) || own;
    const rel = path.relative(root, f).split(path.sep).join('/');
    if (rel.startsWith('..') || path.isAbsolute(rel)) throw Error('That is outside the folder.');
    let at = root;
    for (const x of rel.split('/').filter(Boolean)) {
      at = path.join(at, x);
      let st;
      try {
        st = fs.lstatSync(at);
      } catch {
        break;
      }
      if (st.isSymbolicLink()) throw Error('Links are not followed.');
    }
    if (/(^|\/)\.(?!\.)/.test(rel)) throw Error('Hidden folders are not open to you.');
    if (writing && root === own && !MAY_CHANGE.test(rel))
      throw Error('You may change files in projects and office/studio-data only.');
    if (writing && root === own && KEEP_OUT.test(rel)) throw Error('The app keeps that file itself.');
    return f;
  };
  const skip = n => /^(\..*|node_modules|\.versions|__pycache__)$/.test(n);
  function* walk(dir, depth = 0) {
    let l = [];
    try {
      l = fs.readdirSync(dir, { withFileTypes: true });
    } catch {}
    for (const e of l) {
      if (skip(e.name) || e.isSymbolicLink()) continue;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (depth < 12) yield* walk(f, depth + 1);
      } else if (e.isFile()) yield f;
    }
  }
  const short = f => (within(own, f) ? path.relative(own, f) : f).split(path.sep).join('/');
  const all = {
    list_files: {
      about: 'List the files below a folder.',
      needs: { folder: 'Folder, "." for the top' },
      run({ folder }) {
        const out = [];
        for (const f of walk(place(folder || '.'))) {
          out.push(short(f));
          if (out.length >= 400) {
            out.push('(more files are not shown; name a deeper folder)');
            break;
          }
        }
        return out.join('\n') || '(empty)';
      }
    },
    search_files: {
      about: 'Find lines that contain a text, in all text files below a folder.',
      needs: { text: 'Text to find, not a pattern', folder: 'Folder, "." for the top' },
      run({ text, folder }) {
        if (!text) throw Error('Give a text to find.');
        const want = String(text).toLowerCase();
        const out = [];
        for (const f of walk(place(folder || '.'))) {
          if (out.length >= 80) break;
          let s;
          try {
            if (fs.statSync(f).size > 1e6) continue;
            s = fs.readFileSync(f, 'utf8');
          } catch {
            continue;
          }
          if (s.includes('\0')) continue;
          s.split('\n').forEach((l, i) => {
            if (out.length < 80 && l.toLowerCase().includes(want))
              out.push(short(f) + ':' + (i + 1) + ': ' + l.trim().slice(0, 200));
          });
        }
        return out.join('\n') || 'Nothing found.';
      }
    },
    read_file: {
      about: 'Read a text file. Long files come in parts.',
      needs: { file: 'Path of the file', from_line: 'First line, 1 for the start' },
      run({ file, from_line }) {
        const f = place(file);
        if (fs.statSync(f).size > 5e6) throw Error('That file is too large to read.');
        const s = fs.readFileSync(f, 'utf8');
        if (s.includes('\0')) throw Error('That is not a text file.');
        const l = s.split('\n');
        const at = Math.max(1, Number(from_line) || 1);
        let out = '';
        let i = at - 1;
        for (; i < l.length && out.length < 24000; i++) out += l[i] + '\n';
        return out + (i < l.length ? '(continues at line ' + (i + 1) + ' of ' + l.length + ')' : '');
      }
    }
  };
  if (work) {
    const put = (f, s) => {
      fs.mkdirSync(path.dirname(f), { recursive: true });
      const t = f + '.' + crypto.randomUUID() + '.tmp';
      fs.writeFileSync(t, s, { flag: 'wx' });
      fs.renameSync(t, f);
    };
    all.write_file = {
      about: 'Create a file, or replace all of it.',
      needs: { file: 'Path of the file', content: 'The whole new content' },
      run({ file, content }) {
        if (typeof content !== 'string') throw Error('Give the content as text.');
        put(place(file, true), content);
        return 'Saved ' + file;
      }
    };
    all.edit_file = {
      about: 'Replace one exact piece of a file. The old text must occur exactly once.',
      needs: {
        file: 'Path of the file',
        old_text: 'Exact text that is there now',
        new_text: 'Text to put in its place'
      },
      run({ file, old_text, new_text }) {
        const f = place(file, true);
        const s = fs.readFileSync(f, 'utf8');
        const n = old_text ? s.split(old_text).length - 1 : 0;
        if (n !== 1)
          throw Error(
            n ? 'That text occurs ' + n + ' times. Give more of it.' : 'That text is not in the file.'
          );
        put(f, s.replace(old_text, () => String(new_text ?? '')));
        return 'Changed ' + file;
      }
    };
    if (commands)
      all.run_command = {
        about:
          process.platform === 'win32'
            ? 'Run a PowerShell command in the folder.'
            : 'Run a shell command in the folder.',
        needs: { command: 'The command' },
        run({ command }) {
          return new Promise(done => {
            const [exe, args] =
              process.platform === 'win32'
                ? ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', String(command)]]
                : ['sh', ['-c', String(command)]];
            cp.execFile(
              exe,
              args,
              { cwd: own, timeout: 300e3, maxBuffer: 4e6, windowsHide: true, signal },
              (e, out, err) => done(
                ((out || '') + (err ? '\n' + err : '')).slice(-16000) +
                  (e ? '\n(ended with an error' + (e.killed ? ', out of time' : '') + ')' : '') ||
                  '(no output)'
              )
            );
          });
        }
      };
  }
  return all;
}
async function model(
  agent,
  key,
  prompt,
  {
    cwd,
    work = false,
    commands = false,
    folders = [],
    minutes = 5,
    onChild = () => {},
    onUsage = () => {},
    get = globalThis.fetch
  }
) {
  const stop = new AbortController();
  onChild({ abort: () => stop.abort() });
  const t = setTimeout(() => stop.abort(), minutes * 60000);
  const kit = tools(cwd, { work, commands, folders, signal: stop.signal });
  const list = Object.entries(kit).map(([name, x]) => ({
    type: 'function',
    function: {
      name,
      description: x.about,
      parameters: {
        type: 'object',
        properties: Object.fromEntries(
          Object.entries(x.needs).map(([k, d]) => [
            k,
            { type: k === 'from_line' ? 'integer' : 'string', description: d }
          ])
        ),
        required: Object.keys(x.needs).filter(k => !['folder', 'from_line'].includes(k))
      }
    }
  }));
  const messages = [{ role: 'user', content: prompt }];
  let withTools = true;
  const total = { in: 0, out: 0 };
  async function turn() {
    for (let n = 0;; n++) {
      let res;
      try {
        res = await get(agent.url + '/chat/completions', {
          method: 'POST',
          redirect: 'error', // the key goes to the address the owner typed and nowhere else
          headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) },
          body: JSON.stringify({
            model: agent.model,
            messages,
            stream: false,
            ...(withTools ? { tools: list } : {})
          }),
          signal: stop.signal
        });
      } catch (e) {
        if (stop.signal.aborted) throw Error('It ran out of time.');
        throw Error('The model could not be reached at ' + new URL(agent.url).host + '.');
      }
      if (res.ok) return res.json();
      const why = (await res.text().catch(() => '')).slice(0, 2000);
      if (res.status === 401 || res.status === 403)
        throw Error('The service did not accept the key. Open Team and paste it again.');
      if (res.status === 402)
        throw Error('The service says the account is out of credit. Its limit is reached.');
      if (res.status === 404) throw Error('The service does not know the model "' + agent.model + '".');
      if (withTools && res.status === 400 && /tool|function/i.test(why)) {
        withTools = false; // it can still answer, only without looking at files
        continue;
      }
      if ((res.status === 429 || res.status >= 500) && n < 2) {
        const s = Number(res.headers.get('retry-after'));
        await new Promise(r => setTimeout(r, Math.min(60, Math.max(2, s || 4 * (n + 1))) * 1000));
        if (stop.signal.aborted) throw Error('It ran out of time.');
        continue;
      }
      throw Error(
        res.status === 429
          ? 'The service says its usage limit is reached.'
          : 'The service answered with an error (' + res.status + ').'
      );
    }
  }
  try {
    const most = work ? 80 : 16;
    for (let n = 0; n < most; n++) {
      const d = await turn();
      total.in += d.usage?.prompt_tokens || 0;
      total.out += d.usage?.completion_tokens || 0;
      const m = d.choices?.[0]?.message;
      if (!m) throw Error('The service gave no answer.');
      const calls = Array.isArray(m.tool_calls) ? m.tool_calls : [];
      if (!calls.length) {
        const text = String(m.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
        if (!text) throw Error('The model stopped without an answer.');
        if (work && !withTools)
          throw Error('This model cannot use tools, so it can answer but not change files.');
        return text;
      }
      messages.push({ role: 'assistant', content: m.content || '', tool_calls: calls });
      for (const c of calls) {
        let said;
        try {
          const x = Object.hasOwn(kit, c.function?.name) && kit[c.function.name];
          if (!x) throw Error('There is no such tool.');
          said = String(await x.run(JSON.parse(c.function.arguments || '{}') || {}));
        } catch (e) {
          said = 'That did not work: ' + (e.code === 'ENOENT' ? 'there is no such file.' : e.message);
        }
        messages.push({ role: 'tool', tool_call_id: c.id, content: said });
      }
      // Old tool results are the bulk of a long task. Only the newest stay whole, which saves most of the repeated tokens.
      const old = messages.filter(x => x.role === 'tool').slice(0, -8);
      for (const x of old)
        if (x.content.length > 600)
          x.content = x.content.slice(0, 400) + '\n(shortened; read it again if you need it)';
    }
    throw Error('It took too many steps without finishing.');
  } finally {
    clearTimeout(t);
    onChild(null);
    onUsage(total.in || total.out ? total : null);
  }
}

// ---- Keys and the usage count stay on this PC, outside the Studio folder and out of the backups ----
module.exports = function (home) {
  const keyFile = path.join(home, 'agent-keys.json');
  const useFile = path.join(home, 'usage.json');
  const read = (f, d) => {
    try {
      return JSON.parse(fs.readFileSync(f, 'utf8')) || d;
    } catch {
      return d;
    }
  };
  function write(f, d) {
    fs.mkdirSync(home, { recursive: true });
    const t = f + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(t, JSON.stringify(d), { flag: 'wx', mode: 0o600 });
    fs.renameSync(t, f);
  }
  const keys = read(keyFile, {});
  const use = read(useFile, {});
  const day = () => {
    const d = new Date();
    return d.getFullYear() +
        '-' +
        String(d.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.getDate()).padStart(2, '0');
  };
  return {
    engine,
    split,
    model: (agent, prompt, o) => model(agent, Object.hasOwn(keys, agent.id) ? keys[agent.id] : '', prompt, o),
    hasKey: id => Object.hasOwn(keys, id),
    setKey(id, k) {
      k = typeof k === 'string' ? k.trim() : '';
      if (!k) delete keys[id];
      else if (!/^[\x21-\x7e]{4,400}$/.test(k)) throw oops('That does not look like a key.');
      else keys[id] = k;
      write(keyFile, keys);
    },
    count(id, sent, got, tokens) {
      const d = (use[day()] ||= {});
      const u = (d[id] ||= { calls: 0, in: 0, out: 0 });
      u.calls++;
      u.in += tokens ? tokens.in : Math.round(sent / 4);
      u.out += tokens ? tokens.out : Math.round(got / 4);
      for (const k of Object.keys(use).sort().slice(0, -31)) delete use[k];
      try {
        write(useFile, use);
      } catch {}
    },
    used(id) {
      const days = Object.keys(use).sort().slice(-7);
      const sum = l => l.reduce(
        (s, k) => {
          const u = use[k][id];
          return u ? { calls: s.calls + u.calls, tokens: s.tokens + u.in + u.out } : s;
        },
        { calls: 0, tokens: 0 }
      );
      const from = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
      return { today: sum([day()].filter(k => use[k])), week: sum(days.filter(k => k >= from)) };
    }
  };
};
module.exports.engine = engine;
module.exports.split = split;
module.exports.KINDS = KINDS;
module.exports.tools = tools;
