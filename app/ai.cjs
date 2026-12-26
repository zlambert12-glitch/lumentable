'use strict';
// Finds and runs the owner's own Claude Code or Codex. The Studio never sees or stores an AI password:
// each program keeps its own sign-in, and the Studio only asks it "are you signed in?".
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const APPS = {
  claude: { label: 'Claude Code', status: ['auth', 'status'], login: 'auth login' },
  codex: { label: 'Codex', status: ['login', 'status'], login: 'login' }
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
function start(exe, args, options) {
  const env = { ...process.env };
  for (const k of Object.keys(env))
    if (/^(CLAUDECODE|CLAUDE_CODE_(ENTRYPOINT|SESSION.*|CHILD.*|SSE_PORT))$/i.test(k)) delete env[k];
  const o = { windowsHide: true, ...options, env };
  // An npm install is a .cmd file and needs the Windows shell. The arguments are fixed words from this file, never a message.
  return /\.cmd$/i.test(exe)
      ? cp.spawn(shell(), ['/d', '/s', '/c', '""' + exe + '" ' + args.join(' ') + '"'], {
        ...o,
        windowsVerbatimArguments: true
      })
      : cp.spawn(exe, args, o);
}
function kill(child) {
  if (child && child.pid && child.exitCode === null)
    cp.spawn(
      path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'),
      ['/F', '/T', '/PID', String(child.pid)],
      { windowsHide: true, stdio: 'ignore' }
    ).on('error', () => {});
}
function status(app) {
  return new Promise(done => {
    const exe = locate(app);
    if (!exe) return done({ found: false, signedIn: false });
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
function ask(app, prompt, { cwd, work = false, commands = false, minutes = 5, onChild = () => {} }) {
  return new Promise((yes, no) => {
    const exe = locate(app);
    const label = APPS[app].label;
    if (!exe) return no(new Error(label + ' is not installed on this PC. Open Personalize to install it.'));
    const tools =
      work ? 'Read,Glob,Grep,Edit,Write' + (commands ? ',Bash,PowerShell' : '') : 'Read,Glob,Grep';
    const args =
      app === 'claude'
        ? [
          '-p',
          '--output-format',
          'text',
          '--strict-mcp-config',
          '--tools',
          tools,
          '--allowedTools',
          work && commands ? 'Read,Glob,Grep,Bash,PowerShell' : 'Read,Glob,Grep',
          ...(work ? ['--permission-mode', 'acceptEdits'] : [])
        ]
        : ['exec', '--skip-git-repo-check', '--sandbox', work ? 'workspace-write' : 'read-only', '-'];
    const c = start(exe, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    onChild(c);
    let out = '';
    let err = '';
    let over = false;
    const end = (f, v) => {
      if (over) return;
      over = true;
      clearTimeout(t);
      onChild(null);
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
      const s = await status(app).catch(() => null);
      if (s && !s.signedIn)
        return end(no, new Error(label + ' is not signed in. Open Personalize and choose Sign in.'));
      end(
        no,
        new Error(
          /limit/i.test(said + err)
            ? label + ' says its usage limit is reached.'
            : label + ' stopped without an answer.'
        )
      );
    });
    c.stdin.on('error', () => {});
    c.stdin.end(prompt);
  });
}
module.exports = { APPS, locate, check, status, signIn, install, ask, kill };
