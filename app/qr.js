// Draws a web address as a QR code (byte mode, error level L, versions 1 to 5, mask 0).
(function () {
  "use strict";
  const DATA = [0, 19, 34, 55, 80, 108];
  const CHECK = [0, 7, 10, 15, 20, 26];
  const EXP = [];
  const LOG = [];
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 256) x ^= 285;
  }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  window.StudioQR = function (text) {
    const bytes = [...new TextEncoder().encode(text)];
    const v = DATA.findIndex((n, i) => i && bytes.length + 2 <= n);
    if (v < 1) return "";
    const n = 17 + v * 4;
    const bits = [];
    const put = (x, k) => {
      for (let i = k - 1; i >= 0; i--) bits.push(x >> i & 1);
    };
    put(4, 4);
    put(bytes.length, 8);
    bytes.forEach(b => put(b, 8));
    for (let i = 0; i < 4 && bits.length < DATA[v] * 8; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const code = [];
    for (let i = 0; i < bits.length; i += 8) code.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let i = 0; code.length < DATA[v]; i++) code.push(i % 2 ? 17 : 236);
    let gen = [1];
    for (let i = 0; i < CHECK[v]; i++) {
      const g = [...gen, 0];
      gen.forEach((c, j) => {
        g[j + 1] ^= mul(c, EXP[i]);
      });
      gen = g;
    }
    const rest = [...code, ...Array(CHECK[v]).fill(0)];
    for (let i = 0; i < code.length; i++) {
      const f = rest[i];
      if (f)
        gen.forEach((c, j) => {
          rest[i + j] ^= mul(c, f);
        });
    }
    const all = [...code, ...rest.slice(code.length)];
    const m = Array.from({ length: n }, () => Array(n).fill(null));
    const set = (y, x, on) => {
      if (y >= 0 && x >= 0 && y < n && x < n) m[y][x] = on ? 1 : 0;
    };
    for (const [y0, x0] of [[0, 0], [0, n - 7], [n - 7, 0]])
      for (let y = -1; y < 8; y++)
        for (let x = -1; x < 8; x++) {
          const d = Math.max(Math.abs(y - 3), Math.abs(x - 3));
          set(y0 + y, x0 + x, d !== 2 && d < 4);
        }
    if (v > 1)
      for (let y = -2; y < 3; y++)
        for (let x = -2; x < 3; x++) set(n - 7 + y, n - 7 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    for (let i = 8; i < n - 8; i++) {
      m[6][i] = m[i][6] = i % 2 ? 0 : 1;
    }
    const form = 0b111011111000100;
    const f = i => form >> i & 1; // level L, mask 0
    for (let i = 0; i < 6; i++) {
      m[i][8] = f(i);
      m[8][n - 1 - i] = f(i);
    }
    m[7][8] = f(6);
    m[8][8] = f(7);
    m[8][7] = f(8);
    m[8][n - 7] = f(6);
    m[8][n - 8] = f(7);
    for (let i = 9; i < 15; i++) {
      m[8][14 - i] = f(i);
    }
    for (let i = 8; i < 15; i++) m[n - 15 + i][8] = f(i);
    m[n - 8][8] = 1;
    let k = 0;
    let up = true;
    for (let x = n - 1; x > 0; x -= 2) {
      if (x === 6) x--;
      for (let j = 0; j < n; j++) {
        const y = up ? n - 1 - j : j;
        for (const c of [x, x - 1])
          if (m[y][c] === null) {
            const b = k < all.length * 8 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0;
            k++;
            m[y][c] = b ^ ((y + c) % 2 === 0 ? 1 : 0);
          }
      }
      up = !up;
    }
    let d = "";
    m.forEach((r, y) => r.forEach((on, x) => {
      if (on) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
    }));
    return '<svg viewBox="0 0 ' +
        (n + 8) +
        " " +
        (n + 8) +
        '" shape-rendering="crispEdges" role="img" aria-label="Code for the phone link"><path fill="#fff" d="M0 0h' +
        (n + 8) +
        "v" +
        (n + 8) +
        'H0z"/><path fill="#050914" d="' +
        d +
        '"/></svg>';
  };
})();
