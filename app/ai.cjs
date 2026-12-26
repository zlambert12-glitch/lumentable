'use strict';
// Finds and runs the owner's own Claude Code, Codex or Gemini. The Studio never sees or stores their passwords.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const { split } = require('./agents.cjs');
const APPS = {
  claude: { label: 'Claude Code', status: ['auth', 'status'], login: 'auth login' },
  codex: { label: 'Codex', status: ['login', 'status'], login: 'login' },
  gemini: {
    label: 'Gemini',
    status: null,
    login: ''
  } // it has no command that tells whether it is signed in
};
const shell = () => path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'cmd.exe');
// A program installed a moment ago is on the user's saved PATH, not yet on the one this Studio started with.
let saved = '';
let asked = 0;
function savedPath() {
  if (Date.now() - asked < 4000) return saved;
  asked = Date.now();
  try {
    const r = cp.spawnSync(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe'),
      ['query', 'HKCU\\Environment', '/v', 'Path'],
      { encoding: 'utf8', windowsHide: true, timeout: 5000 }
    );
    const m = /REG_(?:EXPAND_)?SZ\s+(.*)/.exec(r.stdout || '');
    saved = m ? m[1].trim().replace(/%([^%]+)%/g, (_, n) => process.env[n] || '') : '';
  } catch {}
  return saved;
}
function find(app, list) {
  for (const d of list)
    for (const end of ['.exe', '.cmd']) {
      const f = path.join(d, app + end);
      try {
        if (fs.statSync(f).isFile() && !/["%]/.test(f)) return f;
      } catch {}
    }
  return '';
}
function locate(app) {
  if (!Object.hasOwn(APPS, app)) return '';
  const split = t => t.split(';').map(d => d.trim().replace(/^"|"$/g, '')).filter(d => path.isAbsolute(d));
  const dirs = [
    ...split(process.env.PATH || process.env.Path || ''),
    path.join(os.homedir(), '.local', 'bin'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs', 'OpenAI', 'Codex', 'bin'),
    process.env.APPDATA && path.join(process.env.APPDATA, 'npm')
  ].filter(Boolean);
  return find(app, dirs) || (process.env.STUDIO_NO_SAVED_PATH ? '' : find(app, split(savedPath())));
}
function start(exe, args, { more, ...options }) {
  const env = { ...process.env, ...more };
  for (const k of Object.keys(env))
    if (/^(CLAUDECODE|CLAUDE_CODE_(ENTRYPOINT|SESSION.*|CHILD.*|SSE_PORT))$/i.test(k)) delete env[k];
  const o = { windowsHide: true, ...options, env };
  // An npm install is a .cmd file and needs the Windows shell. The arguments are fixed words, a checked model name or the owner's
  // own command, never a message. Signs the shell would act on are refused.
  const word = x => {
    if (/[&|<>^%!"\r\n]/.test(x))
      throw new Error(
        'The command has a sign that Windows would act on. Use the full path of an .exe instead.'
      );
    return /\s/.test(x) ? '"' + x + '"' : x;
  };
  return /\.cmd$/i.test(exe)
      ? cp.spawn(
        shell(),
        ['/d', '/s', '/c', '""' + exe + '" ' + args.map(word).join(' ') + '"'],
        { ...o, windowsVerbatimArguments: true }
      )
      : cp.spawn(exe, args, o);
}
// A program the owner named: a full path, or a word that is looked up like the shell would.
function program(name) {
  if (path.isAbsolute(name)) return fs.existsSync(name) ? name : '';
  const word = name.replace(/\.(exe|cmd)$/i, '');
  if (!/^[\w.-]+$/.test(word)) return '';
  const dirs = (process.env.PATH || process.env.Path || '').split(path.delimiter).filter(d => path.isAbsolute(
    d
  ));
  if (process.env.APPDATA) dirs.push(path.join(process.env.APPDATA, 'npm'));
  dirs.push(path.join(os.homedir(), '.local', 'bin'));
  if (process.platform === 'win32')
    return find(word, dirs) || find(word, savedPath().split(';').filter(d => path.isAbsolute(d)));
  return dirs.map(d => path.join(d, word)).find(f => fs.existsSync(f)) || '';
}
function kill(child) {
  if (child && child.abort) return child.abort();
  if (child && child.pid && child.exitCode === null)
    cp.spawn(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'),
      ['/F', '/T', '/PID', String(child.pid)],
      { windowsHide: true, stdio: 'ignore' }
    ).on('error', () => {});
}
// Programs of ours that outlived a crash of the Studio. Windows gives old numbers to new programs, so the time each one started
// has to match as well. Windows ends the program we started ourselves; one started through a .cmd file lives on one step below it.
function stopLeft(list) {
  const want = list.filter(x => x && Number.isInteger(x.pid) && x.pid > 4 && Number.isFinite(x.at));
  if (!want.length || process.platform !== 'win32') return Promise.resolve(0);
  const ask =
    "Get-CimInstance Win32_Process -Filter '" +
      want.map(x => 'ProcessId=' + x.pid + ' OR ParentProcessId=' + x.pid).join(' OR ') +
      "' | ForEach-Object { \"$($_.ProcessId) $($_.ParentProcessId) $(([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds())\" }";
  return new Promise(done => cp.execFile(
    path.join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    ),
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(ask, 'utf16le').toString('base64')],
    { windowsHide: true, timeout: 60000 },
    (e, out) => {
      const seen = String(out || '').trim().split(/\r?\n/).map(l => l.split(' ').map(Number));
      const ours = (x, pid, born) => x.pid === pid && Math.abs(x.at - born) < 10000;
      const mine = seen.filter(([pid, parent, born]) => want.some(x =>
        ours(x, pid, born) ||
          x.pid === parent &&
            born > x.at - 2000 &&
            born < x.at + 15000 &&
            !seen.some(s => s[0] === x.pid && !ours(x, s[0], s[2]))));
      if (!mine.length) return done(0);
      cp.execFile(
        path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'),
        ['/F', '/T', ...mine.flatMap(([pid]) => ['/PID', String(pid)])],
        { windowsHide: true, timeout: 20000 },
        () => done(mine.length)
      );
    }
  ));
}
function status(app) {
  return new Promise(done => {
    const exe = locate(app);
    if (!exe) return done({ found: false, signedIn: false });
    if (!APPS[app].status) return done({ found: true, signedIn: true });
    let out = '';
    let over = false;
    const end = v => {
      if (over) return;
      over = true;
      clearTimeout(t);
      done({ found: true, signedIn: v });
    };
    const c = start(exe, APPS[app].status, { stdio: ['ignore', 'pipe', 'ignore'] });
    const t = setTimeout(() => {
      kill(c);
      end(false);
    }, 20000);
    c.stdout.on('data', d => {
      out = (out + d).slice(-20000);
    });
    c.on('error', () => end(false));
    c.on('close', code => {
      let yes = code === 0;
      if (app === 'claude')
        try {
          yes = JSON.parse(out).loggedIn === true;
        } catch {}
      end(yes);
    });
  });
}
const check = async () => {
  const [claude, codex] = await Promise.all([status('claude'), status('codex')]);
  return { claude, codex };
};
// Opens a normal window with the program's own sign-in, so the owner signs in there and not in the Studio.
function signIn(app) {
  const exe = locate(app);
  if (!exe) return false;
  cp.spawn(
    shell(),
    ['/d', '/s', '/c', 'start "Sign in" "' + shell() + '" /d /s /k ""' + exe + '" ' + APPS[app].login + '"'],
    { windowsVerbatimArguments: true, detached: true, stdio: 'ignore', windowsHide: true }
  ).unref();
  return true;
}
// Opens a normal window that runs the maker's own installer and then its sign-in. The owner sees all of it and can close it.
function install(app) {
  if (!Object.hasOwn(APPS, app)) return false;
  if (locate(app)) return signIn(app);
  if (app === 'gemini')
    return false; // its maker offers no installer; the Team page links to the steps
  const test = process.argv.includes('--try-install') && process.env.STUDIO_INSTALLER;
  if (test) {
    cp.spawn(process.execPath, [test, app], { stdio: 'ignore', windowsHide: true });
    return true;
  }
  cp.spawn(
    shell(),
    [
      '/d',
      '/s',
      '/c',
      'start "Install" "' +
        path.join(
          process.env.SystemRoot || 'C:\\Windows',
          'System32',
          'WindowsPowerShell',
          'v1.0',
          'powershell.exe'
        ) +
        '" -NoProfile -NoExit -ExecutionPolicy Bypass -File "' +
        path.join(__dirname, 'install-ai.ps1') +
        '" -App ' +
        app
    ],
    { windowsVerbatimArguments: true, detached: true, stdio: 'ignore', windowsHide: true }
  ).unref();
  return true;
}
// One answer from one program. `work` may change files in `cwd`; otherwise it can only read there.
function ask(
  agent,
  prompt,
  { cwd, work = false, commands = false, folders = [], minutes = 5, onChild = () => {} }
) {
  if (typeof agent === 'string') agent = { app: agent };
  const app = agent.app;
  return new Promise((yes, no) => {
    // Any other program: the owner's own command, without a shell in between. It gets the prompt on its input, or as a file
    // where the command says {file}.
    const own = app === 'program' ? split(agent.command) : null;
    let given = '';
    if (own && own.some(x => x.includes('{file}'))) {
      given = path.join(os.tmpdir(), 'studio-' + crypto.randomUUID() + '.txt');
      fs.writeFileSync(given, prompt, { mode: 0o600 });
      own.forEach((x, i) => {
        own[i] = x.replaceAll('{file}', given);
      });
    }
    const exe = own ? program(own[0]) : locate(app);
    const label = own ? agent.name || 'The program' : APPS[app].label;
    if (own && !exe)
      return no(new Error('"' + own[0] + '" was not found on this PC. Open Team to change the command.'));
    if (!exe)
      return no(
        new Error(
          label +
            (app === 'gemini'
              ? ' is not installed on this PC. Open Team to see what it needs.'
              : ' is not installed on this PC. Open Personalize to install it.')
        )
      );
    const tools =
      work ? 'Read,Glob,Grep,Edit,Write' + (commands ? ',Bash,PowerShell' : '') : 'Read,Glob,Grep';
    const which = agent.model ? ['--model', agent.model] : [];
    // Outside the Studio folder they may change files only where the owner said so on the Personalize page.
    const also = flag => work ? folders.flatMap(f => [flag, f]) : [];
    const args =
      own
        ? own.slice(1)
        : app === 'gemini'
        ? [
          '--output-format',
          'text',
          '--approval-mode',
          work ? (commands ? 'yolo' : 'auto_edit') : 'default',
          ...which,
          ...also('--include-directories')
        ]
        : app === 'claude'
        ? [
          '-p',
          '--output-format',
          'text',
          ...which,
          '--strict-mcp-config',
          '--tools',
          tools,
          '--allowedTools',
          work && commands ? 'Read,Glob,Grep,Bash,PowerShell' : 'Read,Glob,Grep',
          ...(work ? ['--permission-mode', 'acceptEdits'] : []),
          ...also('--add-dir')
        ]
        : [
          'exec',
          '--skip-git-repo-check',
          ...which,
          '--sandbox',
          work ? 'workspace-write' : 'read-only',
          ...also('--add-dir'),
          '-'
        ];
    const c = start(exe, args, {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      more: {
        STUDIO_STEP: work ? 'work' : 'read',
        ...(app === 'gemini' ? { GEMINI_CLI_TRUST_WORKSPACE: 'true' } : {})
      }
    });
    onChild(c);
    let out = '';
    let err = '';
    let over = false;
    const end = (f, v) => {
      if (over) return;
      over = true;
      clearTimeout(t);
      onChild(null);
      if (given) fs.rm(given, { force: true }, () => {});
      f(v);
    };
    const t = setTimeout(() => {
      kill(c);
      end(no, new Error('It ran out of time.'));
    }, minutes * 60000);
    c.stdout.setEncoding('utf8');
    c.stderr.setEncoding('utf8');
    c.stdout.on('data', d => {
      out = (out + d).slice(-200000);
    });
    c.stderr.on('data', d => {
      err = (err + d).slice(-8000);
    });
    c.on('error', () => end(no, new Error(label + ' could not be started.')));
    c.on('close', async code => {
      const said = out.trim();
      if (code === 0 && said) return end(yes, said);
      if (over) return;
      const s = own ? null : await status(app).catch(() => null);
      if (s && !s.signedIn)
        return end(no, new Error(label + ' is not signed in. Open Personalize and choose Sign in.'));
      end(
        no,
        new Error(
          /\blimit|quota|out of (credit|usage)/i.test(said + err)
            ? label + ' says its usage limit is reached.'
            : label + ' stopped without an answer.'
        )
      );
    });
    c.stdin.on('error', () => {});
    c.stdin.end(given ? '' : prompt);
  });
}
module.exports = { APPS, program, locate, check, status, signIn, install, ask, kill, stopLeft };
