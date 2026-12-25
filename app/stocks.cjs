'use strict';
// Closing prices for the Money page, from Massive (massive.com) with the owner's own free key. Only ticker symbols are sent.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const START = [
  ['AAPL', 'Apple'],
  ['MSFT', 'Microsoft'],
  ['NVDA', 'Nvidia'],
  ['AMZN', 'Amazon'],
  ['GOOGL', 'Google'],
  ['META', 'Meta'],
  ['TSLA', 'Tesla'],
  ['SPY', 'S&P 500', true]
];
const DAY = 864e5;
const HOUR = 36e5;
const MOST = 30;
const TICKER = /^[A-Z][A-Z0-9]{0,6}([.][A-Z]{1,3})?$/;
const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit'
});
const newYork = t => {
  const p = Object.fromEntries(clock.formatToParts(t).map(x => [x.type, x.value]));
  return { date: p.year + '-' + p.month + '-' + p.day, mins: +p.hour * 60 + +p.minute };
};
const shift = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
// The moment the regular session ends on a New York date, 4 PM there.
const closing = date => {
  for (const h of [20, 21]) {
    const t = Date.parse(date) + h * HOUR;
    if (newYork(t).mins === 960) return t;
  }
  return Date.parse(date) + 21 * HOUR;
};
module.exports = function (
  home,
  changed = () => {},
  { base = 'https://api.massive.com', get = globalThis.fetch, span = 61e3, now = Date.now } = {}
) {
  const listFile = path.join(home, 'stocks.json');
  const keyFile = path.join(home, 'stocks-key.json');
  const cacheFile = path.join(home, 'stock-prices.json');
  const fail = (m, status = 400) => {
    throw Object.assign(new Error(m), { status });
  };
  const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  function write(f, d) {
    fs.mkdirSync(home, { recursive: true });
    const tmp = f + '.' + crypto.randomUUID() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(d), { flag: 'wx', mode: 0o600 });
    fs.renameSync(tmp, f);
  }
  let key = '';
  try {
    const k = read(keyFile).key;
    if (typeof k === 'string') key = k;
  } catch {}
  // year and week: {symbol:{at,to,p:[[time,price]]}}
  let cache = { year: {}, week: {} };
  try {
    const c = read(cacheFile);
    for (const k in cache) if (c[k] && typeof c[k] === 'object') cache[k] = c[k];
  } catch {}
  function list() {
    if (!fs.existsSync(listFile))
      return START.map(([symbol, name, fund]) => ({
        symbol,
        name,
        shares: 0,
        ...fund ? { fund: true } : {}
      }));
    try {
      const l = read(listFile).stocks;
      if (!Array.isArray(l)) throw 0;
      return l;
    } catch {
      fail('Your saved stocks could not be read, so nothing was changed. The file is ' + listFile, 409);
    }
  }
  function save(l) {
    if (fs.existsSync(listFile)) fs.copyFileSync(listFile, path.join(home, 'stocks.before.json'));
    write(listFile, { stocks: l });
  }
  let queue = [];
  let busy = false;
  let problem = '';
  let retryAt = 0;
  let timer;
  let closed = false;
  let sent = [];
  let refused = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Four a minute for prices, so that one is always free for a search or a new key.
  const room = n => {
    sent = sent.filter(t => now() - t < span);
    return sent.length < n ? 0 : sent[sent.length - n] + span - now() + 20;
  };
  async function ask(url, k = key) {
    sent.push(now());
    const res = await get(base + url, {
      headers: { accept: 'application/json', authorization: 'Bearer ' + k },
      signal: AbortSignal.timeout(20000)
    });
    if (res.ok) return res.json();
    if (res.status === 401) throw Object.assign(new Error('Massive did not accept the key.'), { key: true });
    if (res.status === 429)
      throw Object.assign(new Error('Massive is limiting requests. Trying again in a minute.'), {
        wait: span
      });
    throw Object.assign(new Error('Massive did not answer (' + res.status + ').'), { code: res.status });
  }
  // The newest weekday whose close should be out. The free plan gets a day's prices after that day ends, so today is only tried in the evening,
  // and not again for an hour when it was too soon.
  let tooSoon = 0;
  function target() {
    const n = newYork(now());
    let d = n.mins >= 1080 && now() - tooSoon > HOUR ? n.date : shift(n.date, -1);
    while ([0, 6].includes(new Date(d).getUTCDay())) d = shift(d, -1);
    return d;
  }
  const old = (k, s) => {
    const c = cache[k][s];
    return !c || c.to < target();
  };
  const bars = d => (Array.isArray(d.results) ? d.results : []).filter(b =>
    Number.isFinite(b.t) && Number.isFinite(b.c) && b.c > 0);
  async function load(k, s, to) {
    const url =
      '/v2/aggs/ticker/' +
        encodeURIComponent(s) +
        '/range/' +
        (k === 'year' ? '1/day/' + shift(to, -380) : '30/minute/' + shift(to, -11)) +
        '/' +
        to +
        '?adjusted=true&sort=asc&limit=50000';
    const b = bars(await ask(url));
    // A daily bar may start at midnight or at 9 PM the evening before, so four hours are added to land on its own date.
    if (k === 'year')
      return b.map(x => [closing(newYork(x.t + 4 * HOUR).date), x.c]);
    return b.filter(x => {
      const m = newYork(x.t).mins;
      return m >= 570 && m < 960;
    }).map(x => [x.t + HOUR / 2, x.c]);
  }
  async function job({ k, s }) {
    const to = target();
    const today = newYork(now()).date;
    let p;
    try {
      p = await load(k, s, to);
    } catch (e) {
      if (e.code !== 403 && e.code !== 404) throw e;
      if (to === today) {
        tooSoon = now();
        return !old(k, s);
      }
      p = cache[k][s]?.p || [];
    }
    let have = to;
    if (to === today && (!p.length || newYork(p[p.length - 1][0]).date !== today)) {
      tooSoon = now();
      have = shift(today, -1);
    }
    cache[k][s] = { at: now(), to: have, p };
    return true;
  }
  async function work() {
    if (busy || closed) return;
    busy = true;
    clearTimeout(timer);
    try {
      while (queue.length && key && !refused && !closed) {
        const ms = Math.max(retryAt - now(), room(4));
        if (ms > 0) {
          timer = setTimeout(work, ms);
          timer.unref?.();
          return;
        }
        const j = queue[0];
        const used = key;
        try {
          const done = await job(j);
          problem = '';
          if (done) queue = queue.filter(q => q !== j);
        } catch (e) {
          if (used !== key) continue;
          if (e.key) {
            refused = true;
            problem = 'Massive no longer accepts your key. Paste a new one.';
          } else {
            problem =
              e.wait || /^Massive/.test(e.message)
                ? e.message
                : 'No connection to Massive. Stock prices may be old.';
            retryAt = now() + (e.wait || 60e3);
          }
        }
        if (used === key)
          try {
            write(cacheFile, cache);
          } catch {}
        changed();
      }
    } finally {
      busy = false;
    }
  }
  // Only asks for what is out of date, and only while the Money page is open. Prices come first, then the finer lines.
  function refresh(l) {
    if (!key || refused) {
      queue = [];
      return;
    }
    const names = l.map(h => h.symbol);
    queue = queue.filter(j => names.includes(j.s));
    for (const k of ['year', 'week'])
      for (const s of names) if (old(k, s) && !queue.some(q => q.k === k && q.s === s)) queue.push({ k, s });
    queue.sort((a, b) => (b.k === 'year') - (a.k === 'year'));
    if (queue.length) work();
  }
  function state() {
    const l = list();
    refresh(l);
    const prices = {};
    for (const h of l) {
      const y = cache.year[h.symbol]?.p || [];
      const a = y[y.length - 2];
      const b = y[y.length - 1];
      prices[h.symbol] = {
        price: b ? b[1] : null,
        seen: b ? b[0] : null,
        prev: a || null,
        day: a && b ? (b[1] / a[1] - 1) * 100 : null,
        week: cache.week[h.symbol]?.p || null,
        year: cache.year[h.symbol]?.p || null
      };
    }
    return { list: l, prices, ready: ! !key && !refused, waiting: queue.length, problem };
  }
  const shares = v => {
    if (v === undefined || v === null || v === '') return 0;
    const n = typeof v === 'string' ? Number(v.replace(/[,\s]/g, '')) : v;
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 1e12)
      fail('Type a number of shares, or leave it empty.');
    return n;
  };
  async function direct(url, k) {
    const ms = room(5);
    if (ms > 0)
      fail(
        'The free plan allows five requests a minute. Try again in ' + Math.ceil(ms / 1000) + ' seconds.',
        429
      );
    try {
      return await ask(url, k);
    } catch (e) {
      fail(
        e.key
          ? 'Massive did not accept that key. Copy it again from your Massive dashboard.'
          : e.wait
          ? 'Massive is busy. Try again in a minute.'
          : /^Massive/.test(e.message)
          ? e.message
          : 'Massive could not be reached.',
        e.key ? 400 : 503
      );
    }
  }
  async function request(d) {
    if (d.op === 'stock-key') {
      const k = typeof d.key === 'string' ? d.key.trim() : '';
      if (!/^[\w-]{16,100}$/.test(k)) fail('That does not look like a Massive key.');
      await direct('/v3/reference/tickers?ticker=AAPL&limit=1', k);
      write(keyFile, { key: k });
      key = k;
      refused = false;
      problem = '';
      retryAt = 0;
      return;
    }
    if (d.op === 'stock-forget') {
      key = '';
      refused = false;
      problem = '';
      queue = [];
      cache = { year: {}, week: {} };
      for (const f of [keyFile, cacheFile]) fs.rmSync(f, { force: true });
      return;
    }
    if (d.op === 'stock-find') {
      if (!key) fail('Add your Massive key first.');
      const q = typeof d.q === 'string' ? d.q.trim() : '';
      if (!q || q.length > 60) fail('Type a company name or ticker.');
      const up = q.toUpperCase();
      const low = q.toLowerCase();
      const r = await direct(
        '/v3/reference/tickers?market=stocks&active=true&limit=1000&search=' + encodeURIComponent(q)
      );
      const rank = t =>
        t.ticker === up
          ? 0
          : (String(t.name).toLowerCase().startsWith(low) ? 1 : 3) +
            (['CS', 'ADRC', 'ETF'].includes(t.type) ? 0 : 1);
      return (Array.isArray(r.results) ? r.results : []).filter(t => t && TICKER.test(t.ticker) && t.name)
        .map(t => [rank(t), t])
        .sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length)
        .slice(0, 8)
        .map(([, t]) => ({
          symbol: t.ticker,
          name: String(t.name).slice(0, 80),
          fund: ['ETF', 'ETV', 'ETN', 'FUND'].includes(t.type)
        }));
    }
    const l = list();
    const i = l.findIndex(h => h.symbol === d.symbol);
    if (d.op === 'stock-add') {
      if (l.length >= MOST) fail('The watch list holds ' + MOST + ' stocks.');
      if (
        typeof d.symbol !== 'string' ||
        !TICKER.test(d.symbol) ||
        typeof d.name !== 'string' ||
        !d.name.trim() ||
        d.name.length > 80
      )
        fail('Pick a stock from the list.');
      if (i >= 0) fail('That one is already on the list.', 409);
      l.push({
        symbol: d.symbol,
        name: d.name.trim(),
        shares: shares(d.shares),
        ...d.fund === true ? { fund: true } : {}
      });
    } else if (d.op === 'stock-change' || d.op === 'stock-remove') {
      if (i < 0) fail('That stock is no longer on the list. Reopen the page.', 409);
      if (d.op === 'stock-remove') l.splice(i, 1);
      else l[i].shares = shares(d.shares);
    } else fail('Unknown action.');
    save(l);
  }
  return {
    request,
    state,
    close() {
      closed = true;
      clearTimeout(timer);
    }
  };
};
