'use strict';
// Data for the Money page. Holdings stay on this PC. CoinGecko is asked for prices by coin name; amounts are never sent.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
// Shown to watch until the owner makes the list their own.
const START = [['bitcoin', 'Bitcoin', 'BTC'], ['ethereum', 'Ethereum', 'ETH'], ['solana', 'Solana', 'SOL']];
const FRESH = { now: 120e3, week: 15 * 60e3, year: 6 * 3600e3 };
module.exports = function (
  home,
  changed = () => {},
  {
    base = 'https://api.coingecko.com/api/v3',
    gap = 5000,
    get = globalThis.fetch,
    stocks: stockSource = {},
    live: liveSource = {},
    tick = () => {}
  } = {}
) {
  const stocks = require('./stocks.cjs')(home, changed, stockSource); // stocks keep their own files, so nothing there can upset the coins
  const live = require('./live.cjs')(home, d => d ? tick(d) : changed(), liveSource);
  const file = path.join(home, 'money.json');
  const cacheFile = path.join(home, 'prices.json');
  const fail = (m, status = 400) => {
    throw Object.assign(new Error(m), { status });
  };
  const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  function write(f, d) {
    fs.mkdirSync(home, { recursive: true });
    const tmp = f + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(d, null, 1), { flag: 'wx' });
    fs.renameSync(tmp, f);
  }
  // now: {id:{price,day,at}}, week and year: {id:{at,p:[[time,price]]}}
  let cache = { now: {}, week: {}, year: {} };
  try {
    const c = read(cacheFile);
    for (const k in cache) if (c[k] && typeof c[k] === 'object') cache[k] = c[k];
  } catch {}
  function holdings() {
    if (!fs.existsSync(file))
      return START.map(([coin, name, symbol]) => ({
        id: 'start-' + coin,
        kind: 'coin',
        coin,
        name,
        symbol,
        amount: 0,
        at: null
      }));
    try {
      const l = read(file).holdings;
      if (!Array.isArray(l)) throw 0;
      return l;
    } catch {
      fail('Your saved holdings could not be read, so nothing was changed. The file is ' + file, 409);
    }
  }
  let queue = [];
  let busy = false;
  let problem = '';
  let retryAt = 0;
  let timer;
  let last = 0;
  let closed = false;
  async function ask(url) {
    const res = await get(base + url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20000)
    });
    last = Date.now();
    if (res.status === 429) {
      const s = Number(res.headers.get('retry-after'));
      throw Object.assign(new Error('CoinGecko is limiting requests. Trying again shortly.'), {
        wait: Math.min(300, Math.max(30, s || 60)) * 1000
      });
    }
    if (!res.ok)
      throw Object.assign(new Error('CoinGecko did not answer (' + res.status + ').'), {
        skip: res.status === 404
      });
    return res.json();
  }
  const points = d => (d.prices || []).filter(p =>
    Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(p => [Math.round(p[0]), p[1]]);
  async function job(j) {
    if (j.k === 'now') {
      const list = await ask(
        '/coins/markets?vs_currency=usd&per_page=250&price_change_percentage=24h&ids=' +
          j.ids.map(encodeURIComponent).join(',')
      );
      const at = Date.now();
      for (const id of j.ids) {
        const c = Array.isArray(list) && list.find(c => c.id === id);
        const ok = c && Number.isFinite(c.current_price);
        if (ok)
          cache.now[id] = {
            price: c.current_price,
            day: Number.isFinite(c.price_change_percentage_24h) ? c.price_change_percentage_24h : null,
            at,
            seen: Date.parse(c.last_updated) || at
          };
        else cache.now[id] = { ...cache.now[id], at };
      }
    } else {
      const p = points(
        await ask(
          '/coins/' +
            encodeURIComponent(j.id) +
            '/market_chart?vs_currency=usd&days=' +
            (j.k === 'week' ? 7 : 365)
        )
      );
      cache[j.k][j.id] = { at: Date.now(), p };
    }
  }
  async function work() {
    if (busy || closed) return;
    busy = true;
    clearTimeout(timer);
    try {
      while (queue.length && !closed) {
        const wait = Math.max(retryAt, last + gap) - Date.now();
        if (wait > 0) {
          if (wait > gap) {
            timer = setTimeout(work, wait);
            timer.unref?.();
            return;
          }
          await new Promise(r => setTimeout(r, wait));
        }
        const j = queue[0];
        try {
          await job(j);
          problem = '';
          queue.shift();
        } catch (e) {
          if (e.skip) {
            cache[j.k][j.id] = { at: Date.now(), p: [] };
            queue.shift();
          } else {
            problem =
              e.wait
                ? e.message
                : /^CoinGecko/.test(e.message)
                ? e.message
                : 'No connection to CoinGecko. Prices may be old.';
            retryAt = Date.now() + (e.wait || 60000);
          }
        }
        try {
          write(cacheFile, cache);
        } catch {}
        changed();
      }
    } finally {
      busy = false;
    }
  }
  // Only asks for what is out of date, and only while the Money page is open.
  function refresh(list) {
    const ids = [...new Set(list.filter(h => h.kind === 'coin').map(h => h.coin))];
    const old = (k, id) => !cache[k][id] || Date.now() - cache[k][id].at > FRESH[k];
    const key = j => j.k + ':' + (j.id || '');
    const add = j => {
      const at = queue.findIndex(q => key(q) === key(j));
      if (at < 0) queue.push(j);
      else if (j.ids) queue[at] = j;
    };
    queue = queue.filter(j => j.ids || ids.includes(j.id));
    if (ids.some(id => old('now', id))) add({ k: 'now', ids });
    for (const k of ['year', 'week']) for (const id of ids) if (old(k, id)) add({ k, id });
    queue.sort((a, b) => (b.k === 'now') - (a.k === 'now'));
    if (queue.length) work();
  }
  function state() {
    const list = holdings();
    refresh(list);
    const prices = {};
    for (const h of list)
      if (h.kind === 'coin') {
        const n = cache.now[h.coin] || {};
        prices[h.coin] = {
          price: n.price ?? null,
          day: n.day ?? null,
          seen: n.seen || null,
          week: cache.week[h.coin]?.p || null,
          year: cache.year[h.coin]?.p || null
        };
      }
    let st;
    try {
      st = stocks.state();
    } catch (e) {
      st = { list: [], prices: {}, ready: false, waiting: 0, problem: e.message, broken: true };
    }
    // Live prices lie over the slower ones. History keeps coming from the slower ones.
    live.want(
      list.filter(h => h.kind === 'coin').map(h => ({
        id: h.coin,
        symbol: h.symbol,
        ref: cache.now[h.coin]?.price
      })),
      st.list.map(h => h.symbol)
    );
    for (const id in prices) {
      const l = live.at.coins[id];
      if (l && l.at > (prices[id].seen || 0) - 60e3)
        Object.assign(
          prices[id],
          { price: l.price, seen: l.at, live: true },
          l.day == null ? {} : { day: l.day }
        );
    }
    for (const s in st.prices) {
      const l = live.at.stocks[s];
      const p = st.prices[s];
      if (!l || l.at < (p.seen || 0)) continue;
      const t = (live.trail[s] || []).filter(x => x[0] > (p.seen || 0));
      const before = l.prev && p.seen && l.at - p.seen > 36e5 ? [p.seen, l.prev] : p.prev;
      Object.assign(p, { price: l.price, day: l.day, seen: l.at, live: true, prev: before || null });
      if (t.length) p.week = (p.week || []).concat(t);
    }
    return {
      holdings: list,
      prices,
      waiting: queue.length,
      problem,
      file,
      stocks: { ...st, past: st.ready, ready: st.ready || live.ready },
      live: { ready: live.ready, problem: live.problem }
    };
  }
  const amount = v => {
    const n = typeof v === 'string' ? Number(v.replace(/[$,\s]/g, '')) : v;
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0 || n > 1e15 || v === '')
      fail('Type an amount above zero.');
    return n;
  };
  // A coin may be on the page only to watch it.
  const held = v => v === undefined || v === null || v === '' || Number(v) === 0 ? 0 : amount(v);
  const words = (v, n) => {
    if (typeof v !== 'string' || !v.trim() || v.length > n) fail('Use a name up to ' + n + ' characters.');
    return v.trim();
  };
  async function request(d) {
    if (d.op === 'state') return state();
    if (d.op === 'live-key') {
      await live.setKey(d.key);
      return state();
    }
    if (d.op === 'live-forget') {
      live.forget();
      return state();
    }
    if (d.op === 'stock-find' && live.ready) return live.find(words(d.q, 60));
    if (typeof d.op === 'string' && d.op.startsWith('stock-')) {
      const r = await stocks.request(d);
      return d.op === 'stock-find' ? r : state();
    }
    if (d.op === 'find') {
      const q = words(d.q, 60);
      let r;
      try {
        r = await ask('/search?query=' + encodeURIComponent(q));
      } catch (e) {
        fail(e.wait ? 'CoinGecko is busy. Try again in a minute.' : 'CoinGecko could not be reached.', 503);
      }
      return (r.coins || []).slice(0, 8).map(c => ({
        coin: String(c.id),
        name: String(c.name),
        symbol: String(c.symbol || '').toUpperCase(),
        rank: c.market_cap_rank || null
      }));
    }
    const list = holdings();
    if (d.op === 'add') {
      if (list.length >= 60) fail('The page holds 60 entries.');
      const h = {
        id: crypto.randomUUID(),
        kind: d.kind,
        amount: d.kind === 'coin' ? held(d.amount) : amount(d.amount),
        at: new Date().toISOString()
      };
      if (d.kind === 'coin') {
        if (typeof d.coin !== 'string' || !/^[\p{L}\p{N}._-]{1,120}$/u.test(d.coin))
          fail('Pick a coin from the list.');
        if (list.some(x => x.coin === d.coin))
          fail('That coin is already on the page. Change its amount instead.', 409);
        h.coin = d.coin;
        h.name = words(d.name, 80);
        h.symbol = words(d.symbol, 30);
      } else if (d.kind === 'cash' || d.kind === 'other') h.name = words(d.name, 80);
      else fail('Choose what to add.');
      list.push(h);
    } else if (d.op === 'change' || d.op === 'remove') {
      const i = list.findIndex(h => h.id === d.id);
      if (i < 0) fail('That entry is no longer there. Reopen the page.', 409);
      if (d.op === 'remove') list.splice(i, 1);
      else {
        list[i].amount = list[i].kind === 'coin' ? held(d.amount) : amount(d.amount);
        list[i].at = new Date().toISOString();
      }
    } else fail('Unknown action.');
    if (fs.existsSync(file)) fs.copyFileSync(file, path.join(home, 'money.before.json'));
    write(file, { holdings: list });
    return state();
  }
  return {
    request,
    close() {
      closed = true;
      clearTimeout(timer);
      stocks.close();
      live.close();
    }
  };
};
