'use strict';
// Spotify sign-in (PKCE, so there is no secret) and playback control. The owner registers a free Spotify app and types its Client ID.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');
const SCOPES = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative user-library-read';
const CALLBACK = '/spotify-callback';
module.exports = function (
  home,
  changed = () => {},
  {
    accounts = 'https://accounts.spotify.com',
    web = 'https://api.spotify.com/v1',
    sdk = 'https://sdk.scdn.co/spotify-player.js',
    get = globalThis.fetch
  } = {}
) {
  const file = path.join(home, 'spotify.json');
  const fail = (m, status = 400) => {
    throw Object.assign(new Error(m), { status });
  };
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
  } catch {}
  function keep(d) {
    saved = d;
    fs.mkdirSync(home, { recursive: true });
    const tmp = file + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(d), { flag: 'wx', mode: 0o600 });
    fs.renameSync(tmp, file);
  }
  let access = '';
  let until = 0;
  let signin = null;
  let renewing = null;
  let origin = '';
  let playerOrigin = '';
  let note = '';
  const signedOut = m => {
    access = '';
    until = 0;
    keep({ client: saved.client });
    note = m;
    changed();
  };
  async function token(form) {
    let res;
    let d;
    try {
      res = await get(accounts + '/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ ...form, client_id: saved.client }),
        signal: AbortSignal.timeout(20000)
      });
      d = await res.json().catch(() => ({}));
    } catch {
      fail('Spotify could not be reached.', 503);
    }
    if (!res.ok) {
      if (d.error === 'invalid_grant' && form.grant_type === 'refresh_token')
        signedOut('Spotify asks you to connect again. It does this about every six months.');
      fail(
        d.error === 'invalid_client'
          ? 'Spotify does not know that Client ID.'
          : d.error === 'invalid_grant'
          ? 'Connect Spotify again.'
          : 'Spotify could not sign in right now.',
        d.error ? 409 : 503
      );
    }
    access = d.access_token;
    until = Date.now() + (d.expires_in || 3600) * 1000 - 60000;
    if (d.refresh_token && d.refresh_token !== saved.refresh) keep({ ...saved, refresh: d.refresh_token });
  }
  async function fresh() {
    if (!saved.refresh) fail('Connect Spotify first.', 409);
    if (Date.now() < until) return access;
    if (!renewing)
      renewing = token({ grant_type: 'refresh_token', refresh_token: saved.refresh }).finally(() => {
        renewing = null;
      });
    await renewing;
    return access;
  }
  async function call(method, url, body, again) {
    const t = await fresh();
    let res;
    try {
      res = await get(web + url, {
        method,
        headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000)
      });
    } catch {
      fail('Spotify could not be reached.', 503);
    }
    if (res.status === 401 && !again) {
      until = 0;
      return call(method, url, body, true);
    }
    if (res.status === 429) fail('Spotify is limiting requests. Try again in a minute.', 503);
    if (res.status === 403)
      fail('Spotify refused that. Playing needs Premium, and not a mobile-only plan.', 409);
    if (res.status === 404) fail('Spotify lost the player. Press play again.', 409);
    if (!res.ok) fail('Spotify answered with an error (' + res.status + ').', 502);
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : null;
    } catch {
      return null;
    }
  }
  const art = l => {
    const u = Array.isArray(l) && l.length ? (l.find(i => i.width && i.width <= 320) || l[0]).url : '';
    return typeof u === 'string' && /^https:\/\//.test(u) ? u : '';
  };
  const song = t =>
    t && t.name
      ? {
        name: t.name,
        by: (t.artists || []).map(a => a.name).join(', ') || t.show?.name || '',
        ms: t.duration_ms || 0,
        art: art(t.album?.images || t.images),
        uri: t.uri || '',
        link: t.external_urls?.spotify || ''
      }
      : null;
  const device = v => {
    if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(v)) fail('The player is not ready yet.', 409);
    return v;
  };
  const redirect = () => origin + CALLBACK;
  async function request(d) {
    const op = d.op;
    if (op === 'state')
      return {
        client: saved.client || '',
        connected: ! !saved.refresh,
        redirect: redirect(),
        player: playerOrigin,
        note
      };
    if (op === 'connect') {
      const id = String(d.client || saved.client || '').trim();
      if (!/^[0-9a-f]{32}$/i.test(id))
        fail('The Client ID is 32 letters and numbers. Copy it from your Spotify app page.');
      if (id !== saved.client) keep({ client: id });
      const verifier = crypto.randomBytes(48).toString('base64url');
      const state = crypto.randomBytes(24).toString('base64url');
      signin = { verifier, state, until: Date.now() + 10 * 60e3 };
      note = '';
      return accounts +
          '/authorize?' +
          new URLSearchParams({
            client_id: id,
            response_type: 'code',
            redirect_uri: redirect(),
            state,
            scope: SCOPES,
            code_challenge_method: 'S256',
            code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url')
          });
    }
    if (op === 'disconnect') {
      access = '';
      until = 0;
      keep({ client: saved.client });
      note = '';
      changed();
      return true;
    }
    if (op === 'token') return fresh();
    if (op === 'library') {
      const [lists, liked] = await Promise.all([
        call('GET', '/me/playlists?limit=50'),
        call('GET', '/me/tracks?limit=1').catch(() => null)
      ]);
      return {
        liked: liked?.total ?? null,
        playlists: (lists?.items || []).filter(p => p && p.uri).map(p => ({
          name: p.name,
          uri: p.uri,
          total: (p.items || p.tracks)?.total ?? null,
          art: art(p.images),
          link: p.external_urls?.spotify || ''
        }))
      };
    }
    if (op === 'queue')
      return ((await call('GET', '/me/player/queue'))?.queue || []).map(song).filter(Boolean).slice(0, 8);
    if (op === 'shuffle') {
      await call('PUT', '/me/player/shuffle?state=' + (d.on === true) + '&device_id=' + device(d.device));
      return true;
    }
    if (op === 'play') {
      const id = device(d.device);
      let body;
      if (d.uri === 'liked') {
        const l = await call('GET', '/me/tracks?limit=50');
        const uris = (l?.items || []).map(i => (i.track || i.item)?.uri).filter(Boolean);
        if (!uris.length) fail('You have no liked songs yet.', 409);
        body = { uris };
      } else if (typeof d.uri === 'string' && /^spotify:playlist:[A-Za-z0-9]{10,40}$/.test(d.uri))
        body = { context_uri: d.uri };
      else fail('Pick a playlist.');
      await call('PUT', '/me/player/play?device_id=' + id, body);
      return true;
    }
    fail('Unknown action.');
  }
  // The page Spotify sends the browser back to. Only the sign-in that was just started here is accepted.
  async function callback(q) {
    const s = signin;
    if (!s || Date.now() > s.until || q.get('state') !== s.state)
      return 'This sign-in has expired. Go back to the Studio and press Connect again.';
    signin = null;
    if (q.get('error') || !q.get('code')) return 'Spotify was not connected. You can close this window.';
    try {
      await token({
        grant_type: 'authorization_code',
        code: q.get('code'),
        redirect_uri: redirect(),
        code_verifier: s.verifier
      });
    } catch (e) {
      note = e.message;
      changed();
      return e.message + ' You can close this window.';
    }
    note = '';
    changed();
    return 'Spotify is connected. You can close this window.';
  }
  const server = http.createServer((req, res) => {
    const head = (c, t) => res.writeHead(c, {
      'Content-Type': t,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'self' " +
          new URL(sdk).origin +
          "; frame-src https://sdk.scdn.co; connect-src " +
          (sdk.startsWith('https://sdk.scdn.co') ? '' : new URL(sdk).origin + ' ') +
          "https://*.spotify.com wss://*.spotify.com https://*.scdn.co https://*.spotifycdn.com; img-src https://*.scdn.co; media-src blob: https://*.scdn.co https://*.spotifycdn.com; frame-ancestors " +
          origin
    });
    if (req.method !== 'GET' || 'http://' + req.headers.host !== playerOrigin) {
      head(403, 'text/plain');
      return res.end();
    }
    if (req.url === '/') {
      head(200, 'text/html; charset=utf-8');
      return res.end(
        '<!doctype html><meta charset=utf-8><title>Studio player</title><meta name=studio content="' +
          origin +
          '"><script src="/player.js"></script><script src="' +
          sdk +
          '"></script>'
      );
    }
    if (req.url === '/player.js') {
      head(200, 'text/javascript; charset=utf-8');
      return res.end(fs.readFileSync(path.join(__dirname, 'player.js')));
    }
    head(404, 'text/plain');
    res.end();
  });
  const ready = new Promise(ok => server.listen(0, '127.0.0.1', () => {
    playerOrigin = 'http://127.0.0.1:' + server.address().port;
    ok();
  }));
  return {
    request,
    callback,
    CALLBACK,
    ready,
    start(o) {
      origin = o;
    },
    get player() {
      return playerOrigin;
    },
    close() {
      server.close();
      server.closeAllConnections?.();
    }
  };
};
