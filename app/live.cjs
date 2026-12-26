'use strict';
// Live prices for the Money page. Only names of coins and ticker symbols are sent, never amounts.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const IDLE = 170e3; // the page asks again every two minutes; after that the feeds are closed
const SPAN = 1100; // 60 questions a minute are free
module.exports = function (
  home,
  tell = () => {},
  {
    Socket = globalThis.WebSocket,
    get = globalThis.fetch,
    coinFeed = 'wss://ws-feed.exchange.coinbase.com',
    stockFeed = 'wss://ws.finnhub.io',
    stockBase = 'https://finnhub.io/api/v1',
    now = Date.now
  } = {}
) {
  const keyFile = path.join(home, 'live-key.json');
  let key = '';
  try {
    const k = JSON.parse(fs.readFileSync(keyFile, 'utf8')).key;
    if (typeof k === 'string') key = k;
  } catch {}
  const fail = (m, status = 400) => {
    throw Object.assign(new Error(m), { status });
  };
  let problem = '';
  let refused = false;
  let closed = false;
  let asked = 0;
  let coins = new Map(); // BTC-USD -> { id, ref }
  let stocks = [];
  const at = { coins: {}, stocks: {} }; // the newest of each: { price, day, prev, at }
  const trail = {}; // what was seen since the Studio started, for a line where there is no history yet
  let fresh = { coins: {}, stocks: {} };
  let sending = 0;
  function put(kind, id, d) {
    at[kind][id] = d;
    fresh[kind][id] = d;
    if (kind === 'stocks') {
      const t = trail[id] ||= [];
      if (!t.length || d.at - t[t.length - 1][0] > 30e3) t.push([d.at, d.price]);
      else t[t.length - 1][1] = d.price;
      if (t.length > 2000) t.shift();
    }
    if (!sending)
      sending = setTimeout(() => {
        sending = 0;
        const f = fresh;
        fresh = { coins: {}, stocks: {} };
        tell(f);
      }, 1500);
    sending.unref?.();
  }
  const good = n => Number.isFinite(n) && n > 0;
  // One feed that comes back by itself, a little later each time.
  function feed(open, hear) {
    let ws = null;
    let on = new Set();
    let slow = 2000;
    let timer = 0;
    const f = {
      sync(want, url) {
        if (closed || !Socket) return;
        if (!want.length) return f.stop();
        if (!ws) {
          clearTimeout(timer);
          let mine;
          try {
            mine = ws = new Socket(url);
          } catch {
            return;
          }
          on = new Set();
          f.want = want;
          f.url = url;
          mine.onopen = () => {
            if (ws !== mine) return mine.close();
            slow = 2000;
            f.sync(f.want, f.url);
          };
          mine.onmessage = e => {
            try {
              if (ws === mine) hear(JSON.parse(String(e.data)));
            } catch {}
          };
          mine.onerror = () => {};
          mine.onclose = () => {
            if (ws !== mine) return;
            ws = null;
            slow = Math.min(120e3, slow * 2);
            timer = setTimeout(() => now() - asked < IDLE && f.sync(f.want, f.url), slow);
            timer.unref?.();
          };
          return;
        }
        f.want = want;
        if (ws.readyState !== 1) return;
        for (const s of want) if (!on.has(s)) ws.send(open(s, true));
        for (const s of on) if (!want.includes(s)) ws.send(open(s, false));
        on = new Set(want);
      },
      stop() {
        clearTimeout(timer);
        const w = ws;
        ws = null;
        if (w) w.close();
      }
    };
    return f;
  }
  const coinLine = feed(
    // each on its own, so that one coin the exchange does not know cannot stop the rest
    (s, on) => JSON.stringify({ type: on ? 'subscribe' : 'unsubscribe', product_ids: [s], channels: ['ticker_batch'] }),
    m => {
      const c = m.type === 'ticker' && coins.get(m.product_id);
      const p = Number(m.price);
      if (!c || !good(p)) return;
      // Two coins can share a ticker. A price far from the one CoinGecko gave belongs to the other coin.
      if (!good(c.ref) || Math.abs(p / c.ref - 1) > .2) return;
      const open = Number(m.open_24h);
      put('coins', c.id, { price: p, day: good(open) ? (p / open - 1) * 100 : null, at: Date.parse(m.time) || now() });
    }
  );
  const stockLine = feed(
    (s, on) => JSON.stringify({ type: on ? 'subscribe' : 'unsubscribe', symbol: s }),
    m => {
      if (m.type !== 'trade' || !Array.isArray(m.data)) return;
      const last = {};
      for (const t of m.data) if (good(t.p) && (!last[t.s] || t.t >= last[t.s].t)) last[t.s] = t;
      for (const s in last) {
        const old = at.stocks[s];
        if (!old || !stocks.includes(s)) continue; // the first quote brings yesterday's close, which the change is measured from
        put('stocks', s, { ...old, price: last[s].p, day: old.prev ? (last[s].p / old.prev - 1) * 100 : old.day, at: last[s].t });
      }
    }
  );
  async function ask(url, k = key) {
    const res = await get(stockBase + url, {
      headers: { accept: 'application/json', 'X-Finnhub-Token': k },
      signal: AbortSignal.timeout(15000)
    });
    if (res.status === 401) throw Object.assign(new Error('Finnhub did not accept the key.'), { key: true });
    if (res.status === 429) throw Object.assign(new Error('Finnhub is limiting requests. Trying again in a minute.'), { wait: 60e3 });
    if (!res.ok) throw new Error('Finnhub did not answer (' + res.status + ').');
    return res.json();
  }
  // Every stock is asked for once, then again now and then, which also covers a quiet or closed market.
  let round = 0;
  let turn = 0;
  const quoted = {};
  async function step() {
    round = 0;
    if (closed || !key || refused || now() - asked > IDLE) return;
    const s = stocks.filter(s => !(now() - quoted[s] < 60e3))[0];
    let pause = SPAN;
    if (s) {
      quoted[s] = now();
      const used = key;
      try {
        const q = await ask('/quote?symbol=' + encodeURIComponent(s));
        if (used !== key) return go();
        problem = '';
        if (good(q.c)) {
          const t = q.t > 0 ? q.t * 1000 : now();
          const old = at.stocks[s];
          if (!old || t >= old.at || old.prev !== q.pc)
            put('stocks', s, {
              price: q.c,
              prev: good(q.pc) ? q.pc : null,
              day: good(q.pc) ? (q.c / q.pc - 1) * 100 : null,
              at: t
            });
        }
      } catch (e) {
        if (used !== key) return go();
        if (e.key) {
          refused = true;
          problem = 'Finnhub no longer accepts your key. Paste a new one.';
          stockLine.stop();
          return tell(null);
        }
        problem = /^Finnhub/.test(e.message) ? e.message : 'No connection to Finnhub. Stock prices may be old.';
        delete quoted[s];
        pause = e.wait || 15e3;
      }
    } else pause = 5000;
    turn++;
    go(pause);
  }
  function go(ms = 0) {
    if (round || closed) return;
    round = setTimeout(step, ms);
    round.unref?.();
  }
  let rest = 0;
  // The page is open and shows these.
  function want(c, s) {
    asked = now();
    clearTimeout(rest);
    rest = setTimeout(() => {
      coinLine.stop();
      stockLine.stop();
    }, IDLE);
    rest.unref?.();
    coins = new Map(
      c.filter(x => /^[A-Z0-9]{1,12}$/.test(x.symbol) && good(x.ref)).map(x => [x.symbol + '-USD', x])
    );
    stocks = s.slice(0, 50);
    coinLine.sync([...coins.keys()], coinFeed);
    if (key && !refused) {
      stockLine.sync(stocks, stockFeed + '?token=' + encodeURIComponent(key));
      if (stocks.length) go();
    }
  }
  return {
    want,
    at,
    trail,
    get ready() {
      return !!key && !refused;
    },
    get problem() {
      return problem;
    },
    async setKey(k) {
      k = typeof k === 'string' ? k.trim() : '';
      if (!/^[\w-]{16,100}$/.test(k)) fail('That does not look like a Finnhub key.');
      try {
        const q = await ask('/quote?symbol=AAPL', k);
        if (!good(q.c)) throw new Error('Finnhub gave no price for a test stock.');
      } catch (e) {
        fail(
          e.key
            ? 'Finnhub did not accept that key. Copy it again from your Finnhub dashboard.'
            : /^Finnhub/.test(e.message)
            ? e.message
            : 'Finnhub could not be reached.',
          e.key ? 400 : 503
        );
      }
      fs.mkdirSync(home, { recursive: true });
      const tmp = keyFile + '.' + crypto.randomUUID() + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify({ key: k }), { flag: 'wx', mode: 0o600 });
      fs.renameSync(tmp, keyFile);
      key = k;
      refused = false;
      problem = '';
      stockLine.stop();
    },
    forget() {
      key = '';
      refused = false;
      problem = '';
      stockLine.stop();
      at.stocks = {};
      for (const s in trail) delete trail[s];
      for (const s in quoted) delete quoted[s];
      fs.rmSync(keyFile, { force: true });
    },
    async find(q) {
      let r;
      try {
        r = await ask('/search?exchange=US&q=' + encodeURIComponent(q));
      } catch (e) {
        fail(/^Finnhub/.test(e.message) ? e.message : 'Finnhub could not be reached.', 503);
      }
      const up = q.toUpperCase();
      return (Array.isArray(r.result) ? r.result : [])
        .filter(x => x && /^[A-Z][A-Z0-9]{0,6}([.][A-Z])?$/.test(x.symbol) && x.description)
        .sort((a, b) => (b.symbol === up) - (a.symbol === up))
        .slice(0, 8)
        .map(x => ({ symbol: x.symbol, name: tidy(String(x.description)).slice(0, 80), fund: /ET[FPN]/.test(x.type || '') }));
    },
    close() {
      closed = true;
      for (const t of [sending, round, rest]) clearTimeout(t);
      coinLine.stop();
      stockLine.stop();
    }
  };
};
// Finnhub writes names in capitals.
const tidy = s =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s&.-])\p{L}/gu, x => x.toUpperCase()).replace(/\b(Etf|Us|Usa|Nv|Plc|Sa|Ag)\b/g, x => x.toUpperCase()) : s;
