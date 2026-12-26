'use strict';
// This Studio as its owner's private website. cloudflared gives this PC a free https address that leads here and nowhere else.
// The website is a window into this one PC: there is no shared server or account, so it can only ever show this Studio.
// A passcode, chosen on the PC, stands in front. Five wrong tries lock it, longer each time. A visitor can never set the passcode.
// The address changes with every start, unless the owner saved a fixed one on a domain of their own.
// The Studio itself listens on this PC only. Settings stay in the private folder, outside the Studio folder.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const DAYS = 30;
const LEAST = 10;
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const oops = (m, status = 400) => Object.assign(new Error(m), { status });
const scrypt = (p, salt) => new Promise((ok, no) => crypto.scrypt(
  p,
  salt,
  32,
  { N: 32768, maxmem: 67108864 },
  (e, k) => e ? no(e) : ok(k)
));
const good = code => {
  if (typeof code !== 'string' || code.length < LEAST || code.length > 200)
    throw oops('Use a passcode of at least ' + LEAST + ' characters.');
  if (new Set(code).size < 4) throw oops('That passcode is too easy to guess.');
  return code;
};
const locked = async code => {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(good(code), salt)).toString('hex');
};
const load = file => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return {};
  }
};
const write = (file, d) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const t = file + '.tmp';
  fs.writeFileSync(t, JSON.stringify(d, null, 1), { mode: 0o600 });
  fs.renameSync(t, file);
};
module.exports = function (home, port, changed = () => {}, { exe, later = 5000, loose = false } = {}) {
  const file = path.join(home, 'phone.json');
  const tool = exe || path.join(__dirname, '..', 'cloudflared.exe');
  const keyFile = path.join(home, 'tunnel-key.txt');
  let save = { on: false, ...load(file) };
  let child = null;
  let host = '';
  let open = false;
  let note = '';
  let timer = null;
  let tries = 0;
  let odd = 0;
  let closed = false;
  let target = port;
  const keep = () => write(file, save);
  const say = n => {
    note = n;
    changed();
  };
  const keyed = () => {
    try {
      return fs.statSync(keyFile).size > 0;
    } catch {
      return false;
    }
  };
  // Accepts the bare key or the whole install command Cloudflare shows, and takes only the key out of it.
  function keyIn(text) {
    const m = /eyJ[A-Za-z0-9+/_=-]{40,}/.exec(typeof text === 'string' ? text.slice(0, 5000) : '');
    if (m)
      try {
        const k = JSON.parse(Buffer.from(m[0], 'base64').toString());
        if (k.a && k.t && k.s) return m[0];
      } catch {}
    return '';
  }
  const siteName = t => {
    const h = String(t || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return h.length < 254 &&
        /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(h) &&
        !/(^|\.)(trycloudflare|cfargotunnel)\.com$/.test(h)
        ? h
        : '';
  };
  // The door, tried from outside like a stranger: 403 before it is opened, then only the login page and nothing else.
  // `mark` is new at every start. It proves that the address leads to this copy and not to someone else's Studio.
  const mark = crypto.randomBytes(16).toString('hex');
  const outside = async (url, want) => {
    const get = async p => {
      const r = await fetch(url + p, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
      return [r.status, await r.text()];
    };
    const [c, t] = await get('state');
    if (c >= 500) return null;
    if (c !== want || !/^\{"error":/.test(t)) return false;
    if (want !== 401) return true;
    const [d, page] = await get('');
    const [e] = await get('studio.js');
    return d === 200 &&
        page.includes('name="door" content="' + mark + '"') &&
        !page.includes('studio-session') &&
        e === 401;
  };
  function start() {
    if (closed || !save.on || child) return;
    if (!fs.existsSync(tool)) return say('missing');
    if (!save.pass) return say('pass');
    const fixed = save.fixed || '';
    if (fixed && !keyed()) return say('key');
    if (fixed && !loose && target !== port) return say('port');
    fs.mkdirSync(home, { recursive: true });
    const blank = path.join(home, 'tunnel.yml');
    fs.writeFileSync(
      blank,
      ''
    ); // so another cloudflared setup on this PC is left alone
    note = 'starting';
    host = '';
    open = false;
    let words = '';
    let begun = false;
    let seen = false;
    let lost = 'waiting';
    const me = child = cp.spawn(
      tool,
      [
        'tunnel',
        '--no-autoupdate',
        '--config',
        blank,
        '--url',
        'http://127.0.0.1:' + target,
        ...(fixed ? ['run', '--token-file', keyFile] : [])
      ],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const begin = () => {
      if (begun || child !== me) return;
      begun = true;
      host = fixed;
      check(me, 0, () => {
        if (seen) lost = 'route';
      });
    };
    if (fixed) setTimeout(begin, later * 4).unref();
    const hear = d => {
      if (fixed) {
        words = (words + d).slice(-6000);
        if (/token is not valid|unauthorized|invalid tunnel secret|tunnel not found/i.test(words))
          lost = 'key';
        else if (/registered tunnel connection/i.test(words)) {
          seen = true;
          begin();
        }
        return;
      }
      if (host) return;
      words = (words + d).slice(-6000);
      const m = words.match(/https:\/\/([a-z0-9-]+\.trycloudflare\.com)/);
      if (m && m[1] !== 'api.trycloudflare.com') {
        host = m[1];
        check(me, 0);
      }
    };
    me.stdout.on('data', hear);
    me.stderr.on('data', hear);
    me.on('error', () => {
      if (child === me) {
        child = null;
        say('failed');
      }
    });
    me.on('close', () => {
      if (child !== me) return;
      child = null;
      host = '';
      open = false;
      if (closed || !save.on) return;
      say(lost);
      timer = setTimeout(start, Math.min(300000, later * 2 ** tries++));
    });
    changed();
  }
  async function check(me, n, gone = () => {}) {
    if (child !== me) return;
    let ok = null;
    const at = 'https://' + host + '/';
    try {
      ok = await outside(at, 403);
    } catch {}
    if (ok === true && child === me) {
      open = true;
      try {
        ok = await outside(at, 401);
      } catch {
        ok = null;
      }
      if (ok !== true) open = false;
    } else if (ok === false && n < 3)
      ok = null; // a new address can answer oddly for a moment; the door is still shut
    if (child !== me) return;
    if (ok === true) {
      open = true;
      tries = odd = 0;
      note = '';
      return changed();
    }
    // A fixed address that did not check out is tried again by itself: after 1 minute, then 2, 4, 8 and every 15.
    if (ok === false) {
      stop();
      if (save.fixed) timer = setTimeout(start, Math.min(180, 12 * 2 ** odd++) * later);
      return say('route');
    }
    if (n < 40) return setTimeout(() => check(me, n + 1, gone), Math.min(3000, later));
    gone();
    me.kill();
  }
  function stop() {
    clearTimeout(timer);
    const c = child;
    child = null;
    host = '';
    open = false;
    if (c) c.kill();
  }

  // Wrong tries are counted here, not per visitor, so asking from many places does not help.
  let wrong = 0;
  let until = 0;
  let busy = false;
  async function enter(d) {
    if (busy) throw oops('Try again in a moment.', 429);
    if (Date.now() < until)
      throw oops('Too many tries. Wait ' + Math.ceil((until - Date.now()) / 60000) + ' min.', 429);
    const code = typeof d.code === 'string' ? d.code : '';
    if (code.length > 200) throw oops('That is too long.');
    if (!save.pass) throw oops('Choose a passcode on the PC first.', 409);
    busy = true;
    try {
      const [salt, want] = save.pass.split(':');
      const got = await scrypt(code, Buffer.from(salt, 'hex'));
      if (!crypto.timingSafeEqual(got, Buffer.from(want, 'hex'))) {
        if (++wrong >= 5) until = Date.now() + Math.min(86400000, 900000 * 2 ** (wrong - 5));
        throw oops('That is not it.', 401);
      }
      wrong = 0;
      const key = crypto.randomBytes(32).toString('hex');
      const keys = Object.entries(save.keys || {}).filter(([, t]) => t > Date.now()).slice(-9);
      save.keys = { ...Object.fromEntries(keys), [hash(key)]: Date.now() + DAYS * 864e5 };
      keep();
      return '__Host-studio=' +
          key +
          '; Path=/; Max-Age=' +
          DAYS * 86400 +
          '; HttpOnly; Secure; SameSite=Lax';
    } finally {
      busy = false;
    }
  }
  const known = req => {
    const m = /(?:^|;\s*)__Host-studio=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '');
    return ! !m && ! !save.pass && (save.keys || {})[hash(m[1])] > Date.now();
  };
  const state = () => ({
    on: save.on,
    link: open ? 'https://' + host : '',
    note,
    fixed: save.fixed || '',
    chosen: ! !save.pass,
    ready: fs.existsSync(tool),
    port
  });
  return {
    state,
    enter,
    mark,
    get on() {
      return save.on;
    },
    get origin() {
      return open ? 'https://' + host : '';
    },
    start(p) {
      target = p;
      start();
    },
    // 'local' for a window on this PC, 'phone' for the owner signed in, 'door' for someone who still needs the passcode, '' for anyone else.
    from(req, local) {
      const h = req.headers;
      const passed = Object.keys(h).some(k => /^(x-forwarded|forwarded$|cf-|cdn-loop|via$|x-real-ip)/.test(
        k
      ));
      if (!passed && 'http://' + h.host === local) return 'local';
      if (!open || String(h.host || '').toLowerCase() !== host) return '';
      return known(req) ? 'phone' : 'door';
    },
    async request(d) {
      if (d.op === 'state') return state();
      if (d.op === 'pass') {
        save.pass = await locked(d.code);
        save.keys = {};
        wrong = until = 0;
        keep();
        if (save.on && !child) start();
        return state();
      }
      if (d.op === 'on') {
        if (!save.pass) throw oops('Choose a passcode first.', 409);
        stop();
        save.on = true;
        keep();
        tries = 0;
        start();
        return state();
      }
      if (d.op === 'off') {
        save.on = false;
        save.keys = {};
        keep();
        stop();
        note = '';
        return state();
      }
      if (d.op === 'fix') {
        const name = siteName(d.host);
        const key = keyIn(d.key);
        if (!name) throw oops('Type the address like studio.yourdomain.com.');
        if (!key && (d.key || !keyed()))
          throw oops('That is not a tunnel key. Copy the whole command from Cloudflare and paste it here.');
        if (key) {
          fs.mkdirSync(home, { recursive: true });
          fs.writeFileSync(keyFile, key, { mode: 0o600 });
        }
        stop();
        save.fixed = name;
        keep();
        tries = 0;
        note = '';
        start();
        return state();
      }
      if (d.op === 'unfix') {
        stop();
        delete save.fixed;
        keep();
        try {
          fs.unlinkSync(keyFile);
        } catch {}
        tries = 0;
        note = '';
        start();
        return state();
      }
      throw oops('Unknown phone action.');
    },
    close() {
      closed = true;
      stop();
    }
  };
};
module.exports.good = good;
// Used by the first-run setup, before the Studio itself is running.
module.exports.choose = async (home, code) => {
  const f = path.join(home, 'phone.json');
  write(f, { on: false, ...load(f), pass: await locked(code), keys: {} });
};
