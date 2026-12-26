'use strict';
// The first-run setup, and the "Personalize" page later on. Only a window on this PC can open it.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const crypto = require('node:crypto');
const profile = require('./profile.cjs');
const ai = require('./ai.cjs');
const phone = require('./phone.cjs');
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const CSP = "default-src 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self'; form-action 'none'; base-uri 'none'";
const page = (token, p) => fs
  .readFileSync(path.join(__dirname, 'setup.html'), 'utf8')
  .replace('SETUP_TOKEN', token)
  .replace(
    'SETUP_PROFILE',
    attr(
      JSON.stringify(
        p
          ? {
            ...p,
            has: profile.has(),
            faces: JSON.parse(profile.team(p)).slice(0, 2).map(a => a.face || '')
          }
          : null
      )
    )
  );
async function request(d, now) {
  if (d.op === 'check') return ai.check();
  if (d.op === 'signin') return ai.signIn(d.app);
  if (d.op === 'install') return ai.install(d.app);
  if (d.op === 'save' && now) {
    const { owner, studio, accent, named, commands, folders } = d;
    const p = profile.clean({ ...now, owner, studio, accent, named, commands, folders }, now);
    const put = profile.pictures({ logo: (d.pictures || {}).logo }); // the team has its own page
    put();
    profile.keep(p);
    return p;
  }
  throw Object.assign(new Error('Unknown setup action.'), { status: 400 });
}
const free = port => new Promise(ok => {
  const s = net.createServer();
  s.once('error', () => ok(false));
  s.listen(port, '127.0.0.1', () => s.close(() => ok(true)));
});
async function pickPort() {
  for (let p = 48741; p < 48781; p++) if (await free(p)) return p;
  throw new Error('No free place on this PC for the Studio.');
}
// Shows the setup page until it is filled in, then hands over to the Studio in the same window.
async function first(onReady) {
  const port = await pickPort();
  const token = crypto.randomBytes(32).toString('hex');
  const origin = 'http://127.0.0.1:' + port;
  let busy = false;
  return new Promise((done, no) => {
    let idle;
    const rest = () => {
      clearTimeout(idle);
      idle = setTimeout(() => process.exit(0), 45 * 60000);
    };
    const server = http.createServer(async (req, res) => {
      const send = (code, d, type = 'application/json; charset=utf-8') => {
        res.writeHead(code, {
          'Content-Type': type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': CSP,
          Connection: 'close'
        });
        res.end(Buffer.isBuffer(d) || typeof d === 'string' ? d : JSON.stringify(d));
      };
      try {
        rest();
        const key = req.url.split('?')[0];
        if (
          'http://' + req.headers.host !== origin ||
          req.headers.origin && req.headers.origin !== origin ||
          !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])
        )
          return send(403, { error: 'Local access only.' });
        if (req.method === 'GET' && key === '/')
          return send(200, page(token, null), 'text/html; charset=utf-8');
        if (req.method === 'GET' && key === '/setup.js')
          return send(
            200,
            fs.readFileSync(path.join(__dirname, 'setup.js'), 'utf8'),
            'text/javascript; charset=utf-8'
          );
        if (req.method === 'GET' && key === '/sora.woff2')
          return send(200, fs.readFileSync(path.join(__dirname, 'sora.woff2')), 'font/woff2');
        if (req.method === 'GET' && key === '/favicon.ico')
          return send(200, fs.readFileSync(path.join(__dirname, 'studio-icon.png')), 'image/png');
        if (
          req.method !== 'POST' ||
          key !== '/setup' ||
          req.headers.origin !== origin ||
          req.headers['content-type'] !== 'application/json' ||
          req.headers['x-studio'] !== token
        )
          return send(403, { error: 'Reopen the setup.' });
        let raw = '';
        for await (const c of req) {
          raw += c;
          if (raw.length > 7500000) return send(413, { error: 'That is too long.' });
        }
        const d = JSON.parse(raw);
        if (d.op !== 'save') return send(200, { ok: true, result: await request(d) });
        if (busy) return send(409, { error: 'Already saving.' });
        busy = true;
        try {
          const p = profile.clean({ ...d, port, folders: [], reply: 'one' }, null);
          const names = profile.projectNames(d.projects);
          const code = typeof d.passcode === 'string' ? d.passcode : '';
          const put = profile.pictures(d.pictures);
          if (code) phone.good(code);
          profile.create(p, names);
          put();
          if (code) await phone.choose(profile.privateHome(), code);
          profile.keep(p);
          send(200, { ok: true, result: { studio: p.studio } });
          clearTimeout(idle);
          res.on('finish', () => {
            server.close(() => done(p));
            setTimeout(() => server.closeAllConnections(), 300);
          });
        } catch (e) {
          busy = false;
          throw e;
        }
      } catch (e) {
        if (!res.headersSent)
          send(e.status || 500, {
            error:
              e.status
                ? e.message
                : 'The setup could not be saved. Check that your Studio folder can be written to.'
          });
      }
    });
    server.once('error', no);
    server.listen(port, '127.0.0.1', () => {
      rest();
      onReady(origin + '/');
    });
  });
}
module.exports = { first, page, request, CSP };
