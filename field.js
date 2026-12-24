/* 町の箱庭と地図のドット絵。320×180 のキャンバスに描きます。町の色と施設の種類は planets.js にあります。 */
const Field = (() => {
  const W = 320, H = 180, OX = 160, OY = 22;
  let c;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const iso = (i, j) => [OX + (i - j) * 16, OY + (i + j) * 8];
  const shade = (hex, k) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");
  // 任務の区画。手前の着陸場から、左回りに1周する
  const LOTS = [[1, 2], [0, 2], [0, 1], [1, 0], [2, 0]], PAD = [2, 2];
  const lotXY = ([a, b]) => [OX + (a - b) * 48, 38 + (a + b) * 24];

  // 上から見てひし形の箱。(x, y) は底面の中心、w は左右の幅の半分
  function box(x, y, w, h, col, top) {
    const L = shade(col, .82), D = shade(col, .6), T = top || shade(col, 1.18), O = "#2b2140";
    for (let d = -w; d < w; d++) {
      const e = Math.floor((w - Math.abs(d + .5)) / 2);
      R(d < 0 ? L : D, x + d, y + e - h, 1, h); R(T, x + d, y - e - h, 1, e * 2 + 1);
      R(O, x + d, y + e, 1, 1); R(O, x + d, y - e - h - 1, 1, 1);
    }
    R(O, x - w - 1, y - h, 1, h + 1); R(O, x + w, y - h, 1, h + 1);
  }
  function roof(x, y, w, h, col) { for (let k = 0; k < h; k++) { const q = Math.round(w * (1 - k / h)); for (let d = -q; d < q; d++) { const e = Math.floor((q - Math.abs(d + .5)) / 2); R(d < 0 ? col : shade(col, .72), x + d, y + e - k, 1, 2); } } }
  function windows(x, y, w, h, n, lit) { for (let i = 0; i < n; i++) { const d = 4 + i * 7; if (d + 4 > w) break; const e = d / 2; R(lit, x - w + d, y + e - h * .62, 4, 5); R(shade(lit, .85), x + w - d - 4, y + e - h * .62, 4, 5); } }
  function disc(x, y, r, col) { for (let d = -r; d <= r; d++) { const q = Math.floor(Math.sqrt(r * r - d * d)); R(col, x - q, y + d, q * 2 + 1, 1); } }
  function line(col, x1, y1, x2, y2, s = 2) { const n = Math.max(1, Math.hypot(x2 - x1, y2 - y1)); for (let i = 0; i <= n; i++) R(col, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, s, s); }
  function dome(x, y, r, col) { for (let d = 0; d <= r; d++) { const q = Math.floor(Math.sqrt(r * r - d * d)); R(shade(col, .75), x - q, y - d, q * 2, 1); R(col, x - q, y - d, q * 1.3, 1); R(shade(col, 1.25), x - q * .7, y - d, q * .35, 1); } }
  function flag(x, y, col, t) { R("#2b2140", x, y - 14, 1, 14); R(col, x + 1, y - 14 + (Math.floor(t * 3) % 2), 8, 5); }

  const SHAPES = {
    hall: (x, y, a, b, t) => { box(x, y, 25, 17, "#f4ead8"); windows(x, y, 25, 17, 3, a); box(x, y - 17, 27, 3, a); box(x + 2, y - 22, 9, 7, b); },
    plant: (x, y, a, b, t) => { box(x, y, 25, 13, "#e6e0ee"); windows(x, y, 25, 13, 3, b); roof(x - 8, y - 14, 14, 9, a); box(x + 11, y - 9, 5, 22, a); const f = t * 8 % 14; R("#ffffff", x + 8 + f * .4, y - 36 - f, 6, 4); R("#f3f3ff", x + 11 + f * .6, y - 41 - f, 4, 4); },
    cutter: (x, y, a, b, t) => { box(x, y, 26, 7, "#9aa3c0"); box(x - 9, y - 11, 9, 14, a); const p = Math.abs(Math.sin(t * 3)) * 8; R("#5b6387", x + 5, y - 32, 3, 22); disc(x + 7, y - 22 + p, 6, "#e9edff"); disc(x + 7, y - 22 + p, 2, a); R(b, x + 2, y - 8, 15, 3); },
    hatch: (x, y, a, b, t) => { box(x, y, 25, 9, "#c7cde4"); box(x, y - 9, 17, 5, a, b); R("#ffffff", x - 5, y - 15, 10, 2); R(Math.floor(t * 2) % 2 ? "#71edb5" : "#2c8f68", x - 1, y - 20, 3, 3); },
    crane: (x, y, a, b, t) => { box(x, y, 22, 8, "#c7cde4"); box(x - 7, y - 8, 7, 24, a); const k = Math.sin(t) * 5; line(b, x - 8, y - 34, x + 24, y - 42, 3); R("#2b2140", x + 19, y - 40, 1, 14 + k); box(x + 19, y - 15 + k, 6, 7, b); },
    beacon: (x, y, a, b, t) => { box(x, y, 24, 6, "#b9b3a4"); box(x, y - 6, 10, 24, "#f4ead8"); box(x, y - 14, 11, 4, a); R("#ffe27a", x - 6, y - 40, 12, 8); roof(x, y - 41, 9, 6, a); if (Math.floor(t * 2) % 3) { c.globalAlpha = .35; R("#fff3b0", x + 7, y - 39, 26, 5); R("#fff3b0", x - 33, y - 39, 26, 5); c.globalAlpha = 1; } },
    tent: (x, y, a, b, t) => { box(x, y, 26, 4, "#cbbf9f"); roof(x - 8, y - 4, 17, 19, a); roof(x + 12, y - 1, 12, 13, b); R("#2b2140", x - 11, y - 5, 5, 8); flag(x - 8, y - 22, "#ff7d8e", t); },
    bridge: (x, y, a, b, t) => { box(x - 17, y + 3, 9, 13, "#9b93a8"); box(x + 17, y - 5, 9, 13, "#9b93a8"); for (let d = -14; d <= 14; d++) { const s = Math.round((d * d) / 40) - 5; R("#6b4a36", x + d, y - 8 - d * .25 - s, 2, 4); if (d % 4 === 0) R(b, x + d, y - 18 - d * .25 - s, 1, 10); R(a, x + d, y - 19 - d * .25 - s, 2, 2); } box(x - 17, y - 10, 4, 13, a); box(x + 17, y - 18, 4, 13, a); },
    mill: (x, y, a, b, t) => { box(x, y, 22, 5, "#b9b3a4"); box(x, y - 5, 12, 24, "#f4ead8"); roof(x, y - 30, 14, 9, a); for (let k = 0; k < 4; k++) { const q = t * 1.6 + k * Math.PI / 2; line(b, x + 3, y - 27, x + 3 + Math.cos(q) * 17, y - 27 + Math.sin(q) * 17, 3); } disc(x + 4, y - 26, 2, "#2b2140"); },
    cannon: (x, y, a, b, t) => { box(x, y, 24, 7, "#c7cde4"); box(x - 5, y - 7, 11, 7, a); for (let k = 0; k < 5; k++) line(k === 2 ? shade(a, 1.3) : a, x - 6 + k, y - 18 + k, x + 13 + k, y - 34 + k, 2); const p = t * .45 % 1.6; if (p < 1) box(x + 15 + p * 30, y - 33 - Math.sin(p * Math.PI * .8) * 14, 4, 5, b); },
    ring: (x, y, a, b, t) => { box(x, y, 23, 5, "#c7cde4"); R("#6b6f92", x - 1, y - 14, 3, 12); for (let q = 0; q < 6.28; q += .06) R(q > 3.1 ? b : a, x + Math.cos(q) * 13, y - 27 + Math.sin(q) * 14, 3, 3); R("#fff", x - 1 + Math.sin(t * 2) * 2, y - 28, 3, 3); },
    dome: (x, y, a, b, t) => { box(x, y, 26, 8, "#f4ead8"); windows(x, y, 26, 10, 3, b); dome(x, y - 8, 19, a); R(b, x - 1, y - 34, 3, 7); },
    mat: (x, y, a, b, t) => { box(x, y, 27, 4, "#e6e0ee"); box(x, y - 4, 20, 4, a, b); box(x, y - 8, 10, 1, "#ffffff"); const h = Math.abs(Math.sin(t * 2.2)) * 16; box(x, y - 10 - h, 5, 6, "#d9a066"); flag(x + 21, y - 4, a, t); },
    arm: (x, y, a, b, t) => { box(x, y, 23, 9, "#c7cde4"); const s = Math.sin(t * 1.2) * 6; box(x - 9, y - 9, 6, 16, a); line(a, x - 9, y - 27, x + 6 + s, y - 41, 3); line(b, x + 6 + s, y - 41, x + 16 + s, y - 30, 3); R("#2b2140", x + 12 + s, y - 29, 10, 2); R("#2b2140", x + 12 + s, y - 27, 2, 5); R("#2b2140", x + 20 + s, y - 27, 2, 5); },
    spire: (x, y, a, b, t) => { box(x, y, 21, 5, "#8a83b8"); for (const [dx, h, w, k] of [[-10, 19, 5, b], [11, 23, 5, b], [0, 41, 8, a]]) { box(x + dx, y - 4, w, h - 8, k, shade(k, 1.3)); roof(x + dx, y - 4 - h + 8, w, 9, shade(k, 1.2)); } if (Math.floor(t * 2) % 3 === 0) { R("#fff", x - 3, y - 34, 1, 7); R("#fff", x - 6, y - 31, 7, 1); } },
    cable: (x, y, a, b, t) => { box(x - 14, y + 4, 10, 11, "#e6e0ee"); box(x + 16, y - 5, 7, 26, a); line("#2b2140", x - 14, y - 11, x + 16, y - 34, 1); const p = (Math.sin(t * .7) + 1) / 2, gx = x - 10 + p * 22, gy = y - 11 - p * 17; R("#2b2140", gx, gy, 1, 5); box(gx, gy + 13, 6, 8, b); },
    dish: (x, y, a, b, t) => { box(x, y, 24, 9, "#f4ead8"); windows(x, y, 24, 11, 3, a); R("#6b6f92", x - 1, y - 20, 3, 14); for (let k = 0; k < 11; k++) line(k < 3 ? "#ffffff" : shade(b, 1.35 - k * .04), x - 14 + k * 1.1, y - 34 + k * 1.3, x + 6 + k * .5, y - 22 + k * .1 - 14 + k, 2); line(a, x - 2, y - 26, x + 10, y - 40, 2); disc(x + 11, y - 40, 2, Math.floor(t * 2) % 2 ? "#ff7d8e" : "#ffe27a"); },
    vane: (x, y, a, b, t) => { box(x, y, 22, 7, "#cbbf9f"); box(x, y - 7, 6, 21, "#f4ead8"); const w = Math.sin(t * 4) * 2; for (let k = 0; k < 5; k++) R(k % 2 ? "#ffffff" : a, x + 3 + k * 5, y - 39 + k * .5 + w * k * .2, 5, 9 - k); R("#2b2140", x + 1, y - 42, 2, 15); },
    stall: (x, y, a, b, t) => { box(x, y, 24, 9, "#a8724a", "#d9a066"); for (const d of [-19, 18]) R("#6b4a36", x + d, y - 30, 3, 24); box(x, y - 26, 26, 3, a); for (let k = -3; k < 4; k++) R(k % 2 ? "#ffffff" : a, x + k * 7 - 3, y - 25 + (13 - Math.abs(k) * 3.5) * .9, 7, 6); [-9, 0, 9].forEach((d, i) => { disc(x + d, y - 12 + (i === 1 ? 3 : 0), 3, i % 2 ? b : "#ff7d5e"); }); },
    wheel: (x, y, a, b, t) => { box(x, y, 23, 5, "#c7cde4"); line("#6b6f92", x - 13, y - 5, x, y - 27, 3); line("#6b6f92", x + 13, y - 5, x, y - 27, 3); for (let q = 0; q < 6.28; q += .07) R(a, x + Math.cos(q) * 20, y - 27 + Math.sin(q) * 20, 2, 2); for (let k = 0; k < 6; k++) { const q = t * .5 + k * Math.PI / 3, u = x + Math.cos(q) * 20, v = y - 27 + Math.sin(q) * 20; line("#dfe6ff", x, y - 27, u, v, 1); R("#2b2140", u - 4, v - 1, 9, 8); R(k % 2 ? b : "#ffffff", u - 3, v, 7, 6); } disc(x, y - 27, 3, b); },
    stage: (x, y, a, b, t) => { box(x, y, 27, 6, "#a8724a", "#e0b37c"); box(x - 6, y - 8, 18, 3, a); for (const d of [-20, 12]) box(x + d, y - 6 - (d < 0 ? 0 : 3), 3, 24, b); line(a, x - 20, y - 31, x + 12, y - 34, 4); for (let k = 0; k < 4; k++) R((Math.floor(t * 3) + k) % 4 ? "#ffe27a" : "#fff", x - 15 + k * 8, y - 27 - k * .7, 3, 4); },
    pool: (x, y, a, b, t) => { box(x, y, 27, 6, "#d9d3e8", "#e9e4f3"); box(x, y - 4, 21, 2, a, shade(a, 1.2)); for (let k = 0; k < 4; k++) R("#ffffff", x - 13 + k * 7 + Math.sin(t * 2 + k) * 2, y - 7 + k % 2 * 4, 5, 1); box(x, y - 7, 4, 9, "#f4ead8"); for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const q = ((k + t * 8) % 9) / 9; R(k % 3 ? "#8fe8ff" : "#fff", x + s * q * 13, y - 17 - 40 * q * (1 - q) + q * 10, 2, 2); } },
    gate: (x, y, a, b, t) => { box(x, y, 26, 5, "#8f98bd"); for (let q = 0; q < 6.28; q += .05) R(Math.floor(q * 4) % 2 ? a : shade(a, 1.3), x + Math.cos(q) * 19 - 1, y - 24 + Math.sin(q) * 19, 4, 4); c.globalAlpha = .55; disc(x, y - 23, 15, b); c.globalAlpha = 1; disc(x, y - 23, Math.round(5 + Math.sin(t * 3) * 3), "#ffffff"); },
    flask: (x, y, a, b, t) => { box(x, y, 25, 6, "#c7cde4"); const h = y - 7; R("#dff4ff", x - 4, h - 34, 9, 14); roof(x, h, 17, 24, "#dff4ff"); for (let k = 0; k < 13; k++) { const q = Math.round(16 * (1 - k / 24)); R(k > 11 ? shade(a, 1.3) : a, x - q, h - k + 3, q * 2, 1); } for (let k = 0; k < 4; k++) disc(x - 6 + k * 4, h - 1 - (t * 9 + k * 5) % 15, 1, "#ffffff"); R("#2b2140", x - 5, h - 35, 11, 2); box(x + 17, y - 5, 4, 12, b); },
    clock: (x, y, a, b, t) => { box(x, y, 22, 6, "#b9b3a4"); box(x, y - 6, 12, 30, "#f4ead8"); box(x, y - 36, 13, 3, a); roof(x, y - 39, 12, 9, a); disc(x + 6, y - 22, 6, "#2b2140"); disc(x + 6, y - 22, 5, "#ffffff"); line(a, x + 6, y - 22, x + 6 + Math.cos(t) * 4, y - 22 + Math.sin(t) * 4, 1); disc(x - 6, y - 22, 6, "#2b2140"); disc(x - 6, y - 22, 5, "#fff3cf"); line("#2b2140", x - 6, y - 22, x - 6 + Math.cos(t) * 4, y - 22 + Math.sin(t) * 4, 1); },
    steps: (x, y, a, b, t) => { for (let k = 0; k < 5; k++) box(x, y - k * 7, 26 - k * 5, 7, k % 2 ? b : a); flag(x, y - 37, "#ff7d8e", t); },
    vault: (x, y, a, b, t) => { box(x, y, 24, 26, "#8f98bd"); disc(x + 12, y - 8, 9, "#2b2140"); disc(x + 12, y - 8, 8, a); const q = t * .8; for (let k = 0; k < 3; k++) line("#ffffff", x + 12, y - 8, x + 12 + Math.cos(q + k * 2.1) * 6, y - 8 + Math.sin(q + k * 2.1) * 6, 1); R(b, x - 17, y - 22, 9, 4); R(Math.floor(t * 2) % 2 ? "#71edb5" : "#2c8f68", x - 15, y - 14, 4, 4); },
    pond: (x, y, a, b, t) => { box(x, y, 27, 3, "#8a6a4a", a); for (const [d, e] of [[-12, -4], [5, 1], [-2, -9]]) { R("#3b9a58", x + d, y + e, 9, 3); R(b, x + d + 3, y + e - 3, 4, 3); } const q = (t * .6) % 1; c.globalAlpha = 1 - q; for (let k = 0; k < 6.28; k += .2) R("#ffffff", x + 9 + Math.cos(k) * q * 11, y - 5 + Math.sin(k) * q * 5, 1, 1); c.globalAlpha = 1; box(x - 15, y - 3, 7, 13, "#f4ead8"); roof(x - 15, y - 16, 9, 7, b); },
    house: (x, y, a, b, t) => { box(x - 9, y + 3, 14, 14, "#f4ead8"); windows(x - 9, y + 3, 14, 14, 2, "#ffe27a"); roof(x - 9, y - 11, 17, 11, a); box(x + 14, y - 2, 10, 22, "#dfe6ff"); windows(x + 14, y - 2, 10, 22, 1, b); roof(x + 14, y - 24, 12, 7, b); },
    train: (x, y, a, b, t) => { box(x, y, 28, 3, "#7e86a3"); const m = Math.sin(t * 1.2) * 4; for (let k = 0; k < 3; k++) { box(x - 12 + k * 12 + m, y + 3 - k * 6 - m / 2, 8, 12, k ? "#ffffff" : a, k ? "#dfe6ff" : b); R("#6de2ff", x - 17 + k * 12 + m, y - 4 - k * 6 - m / 2, 4, 4); } box(x + 17, y - 14, 4, 20, "#f4ead8"); disc(x + 17, y - 37, 3, Math.floor(t * 2) % 2 ? "#71edb5" : "#ff7d8e"); },
    runway: (x, y, a, b, t) => { box(x, y, 28, 3, "#7e86a3"); for (let k = -3; k < 4; k++) box(x + k * 6, y - 3 - k * 0, 2, 0, "#ffffff", "#ffffff"); box(x - 15, y - 5, 6, 18, "#f4ead8"); box(x - 15, y - 23, 8, 6, a); R("#8fe8ff", x - 20, y - 26, 5, 4); for (let k = 0; k < 4; k++) R((Math.floor(t * 5) + k) % 4 ? b : "#fff6b0", x - 4 + k * 7, y + 5 - k * 3, 3, 3); }
  };
  function lot(x, y, t) { // まだ困っている施設
    box(x, y, 24, 2, "#a58a6c"); box(x - 8, y - 2, 8, 9, "#8d8799"); box(x + 9, y - 1, 6, 6, "#a4764b"); line("#e8b83a", x - 18, y + 3, x - 4, y + 9, 2); line("#2b2140", x - 14, y + 5, x - 10, y + 7, 2);
    R("#6b4a36", x + 3, y - 12, 2, 12); R("#f4ead8", x - 3, y - 18, 14, 8); R("#d8495a", x + 3, y - 17, 2, 4); R("#d8495a", x + 3, y - 12, 2, 1);
  }
  function bus(x, y, t) { // バス停にとまっているバス。(x, y) は下の真ん中
    for (const [i, h, top] of [[0, 9, "#f7e3a4"], [1, 5, "#fff3cf"]]) box(x, y - 3 - i * 9, 17 - i, h + (i ? 0 : 0), i ? "#dff1fa" : "#e8a33a", top); windows(x, y - 12, 15, 7, 2, "#8fd0f0"); R("#2b2140", x - 11, y + 1, 5, 4); R("#2b2140", x + 7, y + 1, 5, 4); R("#fff6d6", x - 15, y - 4, 2, 2);
    R("#6b6f92", x + 23, y - 16, 2, 19); disc(x + 24, y - 18, 4, "#d9574f"); R("#fff", x + 22, y - 19, 5, 2);
  }
  // 空。夜の町だけ星が出て、ほかの町には雲がうかぶ
  const isNight = ci => ci === 6 || ci === 10;
  function skyOf(ci, h, t = 0) {
    PLANETS[ci].pal.sky.forEach((k, i) => R(k, 0, i * h, W, h)); if (isNight(ci)) { for (let i = 0; i < 46; i++) { c.globalAlpha = .6; R("#ffffff", (i * 97 + 13) % W, (i * 53 + i % 7 * 19) % (h * 3), i % 6 ? 1 : 2, i % 6 ? 1 : 2); } c.globalAlpha = 1; return; }
    c.globalAlpha = .75; for (let i = 0; i < 4; i++) { const x = (i * 97 + 20 + t * (2 + i)) % (W + 70) - 50, y = 12 + i * 23 % 40; R("#ffffff", x, y, 34, 5); R("#ffffff", x + 7, y - 4, 17, 4); R("#ffffff", x - 5, y + 5, 46, 3); } c.globalAlpha = 1;
  }
  function deco(kind, x, y, p) {
    if (kind === "pine") { R("#5a3d2e", x - 1, y - 3, 2, 4); roof(x, y - 3, 6, 7, "#3f7c66"); roof(x, y - 8, 5, 7, "#559a7c"); }
    else if (kind === "palm") { R("#8a5a3a", x - 1, y - 12, 2, 13); R("#3b9a58", x - 7, y - 14, 14, 2); R("#55bd68", x - 5, y - 16, 10, 2); R("#3b9a58", x - 8, y - 12, 3, 3); R("#3b9a58", x + 5, y - 12, 3, 3); }
    else if (kind === "crystal") { box(x, y, 3, 7, p.a, shade(p.a, 1.4)); box(x + 5, y + 1, 2, 4, p.b); }
    else if (kind === "cactus") { R("#3f8f5e", x - 1, y - 11, 4, 12); R("#5bb87a", x - 1, y - 11, 1, 12); R("#3f8f5e", x - 5, y - 8, 4, 2); R("#3f8f5e", x - 5, y - 11, 2, 4); R("#3f8f5e", x + 3, y - 5, 4, 2); R("#3f8f5e", x + 5, y - 8, 2, 4); }
    else if (kind === "lantern") { R("#8a3040", x - 1, y - 16, 2, 17); R("#8a3040", x - 5, y - 16, 10, 2); R("#ff7d5e", x - 6, y - 14, 5, 6); R("#ffe27a", x - 5, y - 12, 3, 3); R("#ff7d5e", x + 2, y - 14, 5, 6); R("#ffe27a", x + 3, y - 12, 3, 3); }
    else if (kind === "flower") { [[-4, 0, p.a], [3, 1, p.b], [0, -4, "#ffffff"]].forEach(([a, b, k]) => { R("#3b9a58", x + a, y + b - 4, 1, 5); R(k, x + a - 2, y + b - 7, 5, 3); R(k, x + a - 1, y + b - 8, 3, 5); R("#ffd36d", x + a, y + b - 6, 1, 1); }); }
    else if (kind === "snow") { R("#5a3d2e", x - 1, y - 3, 2, 4); roof(x, y - 3, 7, 8, "#5d93a8"); roof(x, y - 8, 5, 8, "#ffffff"); }
    else if (kind === "coral") { R(p.b, x - 1, y - 10, 3, 11); R(p.b, x - 6, y - 8, 3, 5); R(p.b, x - 6, y - 4, 5, 2); R(p.b, x + 4, y - 11, 3, 6); R(p.b, x + 2, y - 6, 5, 2); }
    else if (kind === "stone") { box(x, y, 6, 5, "#9a93a8"); box(x + 1, y - 5, 4, 4, "#b3acc0"); box(x + 1, y - 9, 2, 3, "#c9c2d6"); }
    else if (kind === "sprout") { box(x, y, 5, 3, "#a4764b"); R("#3b9a58", x - 1, y - 9, 2, 6); R("#6fcf7f", x - 5, y - 11, 4, 3); R("#6fcf7f", x + 1, y - 12, 4, 3); }
    else { box(x, y, 5, 6, "#a7adc4"); R("#ffd36d", x - 1, y - 9, 3, 3); }
  }
  // 主人公たち(ao、mio、shin、roku)は町の人と同じ2頭身のドット絵(assets の -s)、"@名前" は町の人(mob-s。だれの絵かは mobs.js)
  function person(x, y, who, t, pal, flip) {
    const b = Math.floor(t * 6) % 2; x = Math.round(x); y = Math.round(y); c.globalAlpha = .22; R("#000000", x - 6, y - 1, 13, 3); c.globalAlpha = 1; y -= b;
    if (CAST[who]) { const im = sprite(artOf(who) + "-s"), w = im.width; if (!w) return; c.save(); if (flip) { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); } c.drawImage(im, x - (w >> 1), y - im.height); c.restore(); return; }
    const im = sprite("mob-s"), [k, v] = Mobs.cell(who.slice(1)); if (!im.width) return; c.save(); if (flip) { c.translate(x, 0); c.scale(-1, 1); c.translate(-x, 0); } c.drawImage(im, k * 21, v * 27, 21, 27, x - 10, y - 27, 21, 27); c.restore();
  }
  // 道(2マス目と5マス目)を1周する
  function walk(k) { k = ((k % 12) + 12) % 12; const s = [[2.5, 2.5], [5.5, 2.5], [5.5, 5.5], [2.5, 5.5]], q = Math.floor(k / 3), f = (k % 3) / 3, a = s[q], b = s[(q + 1) % 4]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0] - b[1] + a[1] < 0]; }
  const cache = {};
  function ground(ci, gold) {
    const id = `${ci}${gold ? "g" : ""}`; if (cache[id]) return cache[id];
    const p = gold ? { ...PLANETS[ci].pal, path: "#ffd768" } : PLANETS[ci].pal, k = document.createElement("canvas"), old = c; k.width = W; k.height = H; c = k.getContext("2d");
    skyOf(ci, 45);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const [x, y] = iso(i, j), path = i % 3 === 2 && i < 8 || j % 3 === 2 && j < 8, col = path ? p.path : (i + j) % 2 ? p.ground : p.ground2;
      for (let d = -16; d < 16; d++) { const e = Math.floor((16 - Math.abs(d + .5)) / 2); R(col, x + d, y + 8 - e, 1, e * 2 + 1); if (j === 8 && d < 0) { R(p.side, x + d, y + 8 + e, 1, 9); R(shade(p.side, .8), x + d, y + 14 + e, 1, 4); } if (i === 8 && d >= 0) { R(shade(p.side, .75), x + d, y + 8 + e, 1, 9); R(shade(p.side, .6), x + d, y + 14 + e, 1, 4); } }
      if (gold && path && (i + j) % 2) { R("#fff0ae", x - 4, y + 7, 8, 1); R("#e8b23a", x - 2, y + 9, 6, 1); }
      if (!path && (i * 7 + j * 5) % 4 === 0) R(shade(col, 1.1), x - 3, y + 7, 3, 1);
    }
    c = old; return cache[id] = k;
  }
  /* 王冠がそろった町の飾り(crowns.js)。1=花だんと旗、2=噴水と街灯、3=王冠の像。list に [奥行き, 描く関数] を足す */
  function dress(list, rank, t, p) {
    const put = (i, j, f, dy = 0) => { const [x, y] = iso(i, j); list.push([y + dy, () => f(x, y)]); }, COL = ["#ff7d8e", "#ffd36d", "#ffffff", "#8fb8ff"];
    if (rank < 1) return;
    for (const [i, j] of [[3.2, 3.1], [5.1, 3.1], [3.2, 5], [5.1, 5]]) put(i, j, (x, y) => { box(x, y + 5, 8, 2, "#a4764b", "#5bb56c"); for (let k = 0; k < 5; k++) { const a = x - 6 + k * 3, b = y + 1 + (k % 2) * 3 - (k === 2 ? 2 : 0); R("#2f8a4c", a, b, 1, 2); R(COL[k % 4], a - 1, b - 2, 3, 2); } });
    for (const [i, j] of [[2.9, 2.9], [5.7, 2.9], [2.9, 5.7], [5.7, 5.7]]) put(i, j, (x, y) => { R("#6b4a36", x, y - 21, 2, 23); flag(x, y - 7, COL[(i + j) % 2 > 1 ? 0 : 1], t); });
    if (rank < 2) return put(4.2, 4.2, (x, y) => deco(p.deco, x, y + 4, p));
    for (const [i, j] of [[2.5, 4.2], [4.2, 2.5], [5.9, 4.2], [4.2, 5.9]]) put(i, j, (x, y) => { R("#33284a", x - 1, y - 20, 3, 21); R("#33284a", x - 3, y - 27, 7, 8); R("#33284a", x - 2, y - 28, 5, 1); R("#fff0a8", x - 2, y - 26, 5, 6); R("#ffd36d", x - 2, y - 21, 5, 1); c.globalAlpha = .22 + Math.sin(t * 2 + i) * .06; disc(x, y - 23, 9, "#ffe27a"); c.globalAlpha = 1; });
    put(4.2, 4.2, (x, y) => { // 噴水。金の町では、水の上に王冠の像がのる
      const Y = y + 4; box(x, Y, 19, 5, "#cfd3e6", "#e9ecf7"); box(x, Y - 4, 15, 1, "#58b6e6", "#7fd0f5"); box(x, Y - 5, 5, 9, "#dfe3f2");
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const q = ((k + t * 6) % 8) / 8; R(k % 3 ? "#bfeaff" : "#ffffff", x + s * (2 + q * 11), Y - 14 - 34 * q * (1 - q) + q * 9, 2, 2); }
      if (rank < 3) return; box(x, Y - 14, 7, 12, "#e9ecf7", "#ffe07a"); const top = Y - 26; c.save(); c.translate(Math.round(x), Math.round(top)); c.scale(2, 2); Crown.draw(R, 0, 0, 3); c.restore();
      const g = Math.floor(t * 2.5) % 4; R("#ffffff", x - 11 + g * 7, top - 13 + g % 2 * 6, 1, 5); R("#ffffff", x - 13 + g * 7, top - 11 + g % 2 * 6, 5, 1);
    }, 6);
  }
  // 空にわたした三角の旗。町の王冠の色がまざる
  function bunting(t, rank) { const col = [["#d58a4e", "#fff3d8", "#d9574f"], ["#cfd8e8", "#5f8fe0", "#ffffff"], ["#ffcf3f", "#d9455f", "#fff3d8"]][rank - 1]; for (const [x1, x2, y, dip] of [[-6, 164, 6, 15], [156, 326, 6, 15]]) for (let x = x1; x < x2; x++) { const q = (x - x1) / (x2 - x1), v = y + 4 * q * (1 - q) * dip + Math.sin(t * 1.5 + x * .05) * .8; R("#33284a", x, v, 1, 1); const k = x - x1; if (k % 11 < 7) R(col[Math.floor(k / 11) % 3], x, v + 1, 1, 7 - Math.abs(k % 11 - 3) * 2); } }
  function fireworks(t) { for (let k = 0; k < 3; k++) { const q = (t * .4 + k * .37) % 1, n = Math.floor(t * .4 + k * .37), x = [38, 282, 60][k] + n * 29 % 34 - 14, y = 22 + (n * 17 + k * 11) % 26; c.globalAlpha = 1 - q; for (let a = 0; a < 6.28; a += .42) { R(["#ff7d8e", "#ffd36d", "#71c9ff"][(k + n) % 3], x + Math.cos(a) * q * 22, y + Math.sin(a) * q * 20 + q * q * 6, 2, 2); R("#ffffff", x + Math.cos(a) * q * 13, y + Math.sin(a) * q * 12 + q * q * 6, 1, 1); } } c.globalAlpha = 1; }
  /* done: 各任務が解決ずみか  rank: 町の王冠の色(0〜3) */
  function planet(ctx, ci, t, done, rank = 0) {
    c = ctx; const p = PLANETS[ci].pal, ms = PLANETS[ci].missions, list = [];
    c.drawImage(ground(ci, rank > 2), 0, 0); if (rank > 2) fireworks(t); if (rank) bunting(t, rank);
    // 着陸場から任務の順に進む道のり。解決したところまで金色になる
    const stops = [PAD, ...LOTS.slice(0, ms.length)].map(lotXY);
    for (let k = 0; k < ms.length; k++) { const [x1, y1] = stops[k], [x2, y2] = stops[k + 1]; for (let q = 0; q <= 1; q += .09) R(done[k] ? "#ff9d1f" : "#ffffff", x1 + (x2 - x1) * q - 1, y1 + (y2 - y1) * q, 3, 2); }
    ms.forEach((m, li) => { const [x, y] = lotXY(LOTS[li]); list.push([y, () => done[li] ? SHAPES[m.shape](x, y, p.a, p.b, t + li) : lot(x, y, t)]); });
    const parks = [[0, 0], [1, 1], [2, 1]]; if (ms.length < 5) parks.push([2, 0]);
    parks.forEach(([a, b], n) => [[.4, .6], [1.5, .5], [.8, 1.6], [1.7, 1.6]].forEach(([u, v], q) => { if (n === 1 && (rank || q % 2)) return; const [x, y] = iso(a * 3 + u, b * 3 + v); list.push([y, () => deco(p.deco, x, y + 4, p)]); })); dress(list, rank, t, p);
    const [sx, sy] = lotXY(PAD); list.push([sy, () => { box(sx, sy, 28, 3, "#8790b5", "#aab2d2"); for (let q = 0; q < 6.28; q += .3) R("#ffd36d", sx + Math.cos(q) * 19, sy - 3 + Math.sin(q) * 8, 2, 1); bus(sx, sy - 4, t); }]);
    const n = done.filter(Boolean).length; ["ao", "mio", "shin", "roku", ...Mobs.town(ci).slice(0, n + 2)].forEach((who, k) => { const [i, j, f] = walk(k < 4 ? t * .5 - k * .62 : t * .35 + k * 2.3 + 1.4), [x, y] = iso(i, j); list.push([y, () => person(x, y, who, t + k * .3, p, f)]); });
    list.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    if (p.fx === "fog") for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.globalAlpha = .28 - n * .055; R("#eef6f4", (i * 71 + r * 37 + t * (3 + r)) % (W + 90) - 80, 34 + r * 34, 74, 13); } c.globalAlpha = 1;
    if (p.fx === "snow") for (let i = 0; i < 40; i++) R("#ffffff", (i * 53 + Math.sin(t + i) * 6 + 400) % W, (i * 37 + t * (9 + i % 4 * 3)) % H, i % 5 ? 1 : 2, i % 5 ? 1 : 2);
    if (p.fx === "wind") for (let i = 0; i < 7; i++) { c.globalAlpha = .55; R("#ffffff", (i * 53 + t * 60) % (W + 40) - 30, 20 + i * 23, 20, 1); } c.globalAlpha = 1;
  }
  /* 問題を解いているあいだの背景。黒板だけの教室で、式や図は .scene-fig に書く */
  function board(ctx) {
    c = ctx; R("#d9cfb8", 0, 0, W, H); for (let x = 0; x < W; x += 40) R("#cfc4ab", x, 0, 1, 156);
    R("#6b4a30", 6, 4, 308, 146); R("#8d6442", 8, 6, 304, 142); R("#1f4a3d", 12, 10, 296, 132); R("#234f41", 12, 10, 296, 4);
    R("#a87a52", 8, 146, 304, 5); R("#ffffff", 150, 144, 9, 3); R("#ffd98a", 163, 144, 7, 3); R("#ff9fae", 174, 144, 6, 3); R("#3f5f8f", 128, 142, 15, 5);
    R("#a98c6a", 0, 158, W, 22); R("#8f7354", 0, 158, W, 2); for (let x = 0; x < W; x += 46) R("#997c5c", x, 166, 30, 1);
  }
  /* 任務の会話の背景(320×180)。問題のあいだは board に切りかわるので、見えるのは依頼(step 0)と解決(step 4 で完成)のとき。s / bad は正解・不正解からの秒数 */
  function job(ctx, ci, li, t, { step = 0, s = 9, bad = 9 } = {}) {
    c = ctx; const p = PLANETS[ci].pal, from = (step - (s < .8 ? 1 : 0)) / 4, f = from + (step / 4 - from) * Math.min(1, s / .8);
    skyOf(ci, 28, t);
    for (let i = 0; i < 9; i++) R(shade(p.side, .8), i * 42 - 14, 100 - (i * 5 % 4) * 7, 46, 40);
    R(p.ground, 0, 110, W, 70); R(shade(p.ground, 1.12), 0, 110, W, 3); R(p.ground2, 0, 150, W, 30); for (let i = 0; i < 24; i++) R(shade(p.ground, i % 2 ? .88 : 1.1), i * 53 % W, 118 + i * 17 % 56, 10, 2);
    c.save(); c.translate(160 + (bad < .5 ? Math.round(Math.sin(t * 70) * 3) : 0), 134); c.scale(2, 2);
    for (const [x, y] of [[-66, -4], [-48, 5], [50, 5], [68, -4]]) deco(p.deco, x, y, p);
    if (!step) lot(0, 0, t); else {
      box(0, 0, 28, 2, "#a58a6c"); c.save(); c.beginPath(); c.rect(-80, 18 - 68 * f, 160, 100); c.clip(); SHAPES[PLANETS[ci].missions[li].shape](0, 0, p.a, p.b, t); c.restore();
      if (step < 4) { for (const q of [-31, 30]) R("#e8b83a", q, -44, 2, 50); for (const q of [-40, -24, -8]) R("#e8b83a", -31, q, 63, 1); }
    }
    if (s < .9 && step) for (let k = 0; k < 9; k++) { const a = k * .7, r = 8 + s * 46; R(k % 2 ? "#ffd36d" : "#ffffff", Math.cos(a) * r, -24 + Math.sin(a) * r * .7, 3, 3); }
    if (bad < 1.2) for (let k = 0; k < 6; k++) { c.globalAlpha = 1 - bad / 1.2; R(k % 2 ? "#8d8799" : "#c9c2d6", -20 + k * 8, -14 - bad * 26 - k % 3 * 6, 9, 8); c.globalAlpha = 1; }
    c.restore();
    if (p.fx === "fog") for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.globalAlpha = Math.max(0, .24 - step * .06); R("#eef6f4", (i * 71 + r * 37 + t * (3 + r)) % (W + 90) - 80, 40 + r * 30, 74, 13); } c.globalAlpha = 1;
  }
  const globes = {}, SIGN = [1, 3, 0, 0, 1, 0, 4, 0, 4, 2, 0, 0, 4, 0, 0, 0]; // 町の目印にする施設
  function globe(ci) { // 町の小さな絵(81×81)。丸い枠の中に、空と地面と、その町らしい建物
    if (globes[ci]) return globes[ci]; const k = document.createElement("canvas"), old = c, p = PLANETS[ci].pal, m = PLANETS[ci].missions; k.width = k.height = 81; c = k.getContext("2d");
    c.save(); c.beginPath(); for (let y = -40; y <= 40; y++) { const q = Math.floor(Math.sqrt(1600 - y * y)); c.rect(40 - q, 40 + y, q * 2 + 1, 1); } c.clip();
    p.sky.forEach((s, i) => R(s, 0, i * 14, 81, 14)); if (isNight(ci)) for (let i = 0; i < 12; i++) R("#fff", i * 37 % 81, i * 23 % 40, 1, 1); else { R("#ffffff", 8, 18, 18, 4); R("#ffffff", 12, 15, 9, 3); R("#ffffff", 56, 12, 16, 4); }
    for (let i = 0; i < 6; i++) R(shade(p.side, .95), i * 15 - 4, 46 - i * 5 % 4 * 3, 16, 14); R(p.ground, 0, 50, 81, 31); R(shade(p.ground, 1.14), 0, 50, 81, 2); R(p.path, 0, 70, 81, 7); for (let i = 0; i < 14; i++) R(p.ground2, i * 29 % 81, 53 + i * 7 % 16, 5, 2);
    deco(p.deco, 11, 63, p); deco(p.deco, 70, 65, p); SHAPES[m[SIGN[ci] || 0].shape](40, 62, p.a, p.b, 1.2); c.restore();
    for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) { const r = x * x + y * y; if (r <= 1610 && r > 38.4 ** 2) R("#2b2140", x + 40, y + 40, 1, 1); }
    c = old; return globes[ci] = k;
  }
  const small = {};
  function drawGlobe(ctx, ci, x, y, r) { const id = `${ci}-${r}`, S = r * 2; if (!small[id]) { const k = small[id] = document.createElement("canvas"); k.width = k.height = S; const g = k.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(globe(ci), 0, 0, S, S); } ctx.drawImage(small[id], Math.round(x - r), Math.round(y - r)); }
  // 地図での位置。最後はゴール。町が5つの科目と3つの科目がある
  const MAPS = { 5: [[46, 118], [104, 62], [160, 122], [216, 60], [268, 116], [297, 38]], 3: [[68, 112], [146, 62], [222, 116], [286, 46]] }, mapOf = n => MAPS[n];
  const smallGoals = {};
  function goal(ctx, k, x, y, on) { // 地図の終点の絵。goals.js の絵を、地図のドットの大きさに合わせて縮める
    const id = `${k}${on}`, S = 40;
    if (!smallGoals[id]) { const cv = smallGoals[id] = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(Goals.icon(k, on), 0, 0, S, S); }
    ctx.drawImage(smallGoals[id], Math.round(x - S / 2), Math.round(y - S / 2));
  }
  /* 地図の地面。科目ごとに季節がちがう: 夏、秋、夕ぐれ、朝 */
  const LAND = [
    { a: "#8fcf72", b: "#7fc065", c: "#a9de8a", tree: ["#3f8f57", "#5bb06c"], sea: ["#4fa5dc", "#7cc4ec"], road: "#f3e3b2", edge: "#e9d59a" },
    { a: "#dcb46a", b: "#cfa45a", c: "#eccb86", tree: ["#c4582e", "#e8853f"], sea: ["#4f8fb8", "#7fb4d0"], road: "#fbeccb", edge: "#e8cf98" },
    { a: "#6f97a8", b: "#628a9c", c: "#86adb9", tree: ["#345f78", "#4a7d90"], sea: ["#33508f", "#5472b0"], road: "#dfe3f0", edge: "#a9b7cc" },
    { a: "#cfd890", b: "#c2cc82", c: "#e2e8a8", tree: ["#5f9f68", "#86c081"], sea: ["#e6a58f", "#f5c4a4"], road: "#fff6df", edge: "#f0dfae" }
  ], lands = {};
  const HOME = [15, 158];
  function landOf(k0, MAP) {
    if (lands[k0]) return lands[k0]; const k = document.createElement("canvas"), old = c, L = LAND[k0]; k.width = W; k.height = H; c = k.getContext("2d");
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { // 右下と左上が海
      const n = Math.sin(x * .045 + k0) * 9 + Math.sin(y * .08 + k0 * 2) * 7 + Math.sin((x + y) * .13) * 3, d = Math.min((x * .55 + y) - 26 + n, 330 - x * .62 - y * .98 + n + (k0 % 2) * 6, H - y - 3 + n * .2);
      const v = Math.sin(x * .07 + k0 * 3) + Math.sin(y * .09 + x * .02); R(d < 0 ? (d > -5 || (x + y * 3) % 38 === 0 ? L.sea[1] : L.sea[0]) : d < 5 ? L.edge : v > 1.15 ? L.c : v < -.9 ? L.b : L.a, x, y, 2, 2);
    }
    const near = (x, y) => [HOME, ...MAP].some(([a, b]) => Math.hypot(a - x, b - y) < 27);
    for (let i = 0; i < 90; i++) { const x = (i * 97 + 31 + k0 * 40) % W, y = 26 + (i * 53 + i % 7 * 19) % 140, d = Math.min(x * .55 + y - 44, 312 - x * .62 - y * .98); if (d < 0 || near(x, y)) continue; if (i % 9 === 0) { for (let q = 0; q < 11; q++) R(q < 4 ? "#ffffff" : q % 2 ? shade(L.tree[0], .85) : shade(L.tree[0], .95), x - q, y - 11 + q, q * 2 + 1, 1); } else { R("#6b4a36", x - 1, y - 2, 2, 3); disc(x, y - 6, 4, L.tree[0]); disc(x - 1, y - 7, 2, L.tree[1]); } }
    c = old; return lands[k0] = k;
  }
  function homeTree(x, y) { R("#5f4236", x - 2, y - 8, 5, 10); disc(x, y - 14, 10, "#2f7d4f"); disc(x - 3, y - 17, 5, "#4b9d66"); R("#8a5a3c", x - 6, y - 15, 13, 8); R("#d9574f", x - 8, y - 18, 17, 3); R("#ffe08a", x - 3, y - 13, 3, 3); R("#3a2a30", x + 2, y - 13, 3, 6); }
  /* 地図。list=その科目の町の番号  isDone(ci)=ぜんぶ解決したか  k0=科目の番号 */
  function starmap(ctx, t, here, list, isDone, all, k0, rankOf = () => 0) {
    const MAP = mapOf(list.length), n = list.length, L = LAND[k0], P = [HOME, ...MAP];
    c = ctx; c.drawImage(landOf(k0, MAP), 0, 0); for (let i = 0; i < 9; i++) { const x = (i * 71 + t * 3) % W; if (x * .55 + 12 < 26) R(L.sea[1], x, 6 + i % 4 * 4, 6, 1); }
    for (let k = 0; k <= n; k++) { const [x1, y1] = P[k], [x2, y2] = P[k + 1], ok = k && isDone(list[k - 1]); for (let q = 0; q <= 1; q += .012) R(shade(L.road, .82), x1 + (x2 - x1) * q - 2, y1 + (y2 - y1) * q + Math.sin(q * Math.PI) * (k % 2 ? -9 : 9) - 1, 6, 5); for (let q = 0; q <= 1; q += .012) R(L.road, x1 + (x2 - x1) * q - 2, y1 + (y2 - y1) * q + Math.sin(q * Math.PI) * (k % 2 ? -9 : 9) - 1, 6, 3); if (ok) for (let q = 0; q <= 1; q += .055) R("#ff9d1f", x1 + (x2 - x1) * q, y1 + (y2 - y1) * q + Math.sin(q * Math.PI) * (k % 2 ? -9 : 9), 3, 2); }
    homeTree(HOME[0], HOME[1] + 6);
    list.forEach((ci, k) => { const [x, y] = MAP[k]; drawGlobe(c, ci, x, y, ci === here ? 22 : 18); const r = rankOf(ci); if (r) Crown.draw(R, x + (ci === here ? 17 : 14), y - 9, r); });
    const [hx, hy] = MAP[n]; goal(ctx, k0, hx, hy, all);
    const cx = (t * 7) % (W + 120) - 60; c.globalAlpha = .55; for (const [a, b] of [[cx, 24], [(cx + 190) % (W + 120) - 60, 92]]) { R("#ffffff", a, b, 40, 6); R("#ffffff", a + 8, b - 4, 20, 4); R("#ffffff", a - 6, b + 6, 52, 3); } c.globalAlpha = 1;
    const [x, y] = MAP[Math.max(0, list.indexOf(here))], hop = Math.abs(Math.sin(t * 3)) * 3, im = sprite(heroSprite()); if (im.width) { c.globalAlpha = .25; R("#000", x - 6, y - 17, 13, 3); c.globalAlpha = 1; c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - 16 - im.height - hop)); }
  }
  function arrive(ctx, ci, t) { // 町に着く場面。みんなで道を歩いてくる
    c = ctx; const p = PLANETS[ci].pal, m = PLANETS[ci].missions; skyOf(ci, 30, t); for (let i = 0; i < 9; i++) R(shade(p.side, .9), i * 42 - 14, 92 - (i * 5 % 4) * 8, 46, 50);
    R(p.ground, 0, 106, W, 74); R(shade(p.ground, 1.12), 0, 106, W, 3); for (let i = 0; i < 26; i++) R(p.ground2, i * 53 % W, 112 + i * 17 % 60, 11, 2); R(shade(p.path, .85), 0, 146, W, 24); R(p.path, 0, 146, W, 20);
    [[206, 118, 0], [262, 122, 1], [300, 114, 2], [160, 116, 3]].forEach(([x, y, k]) => { if (m[k]) SHAPES[m[k].shape](x, y, p.a, p.b, t); }); for (const [x, y] of [[20, 122], [62, 134], [112, 128], [234, 142]]) deco(p.deco, x, y, p);
    R("#6b4a36", 118, 112, 3, 34); R("#6b4a36", 96, 112, 48, 18); R("#f4ead8", 98, 114, 44, 14); c.fillStyle = "#4a3022"; c.font = '700 8px "Noto Sans JP", sans-serif'; c.textAlign = "center"; c.fillText(PLANETS[ci].name, 120, 124); c.textAlign = "left";
    const x = Math.min(178, 20 + t * 24), go = x < 178; ["ao", "mio", "shin", "roku"].forEach((who, k) => person(x - k * 20, 160 + k % 2 * 3, who, go ? t + k * .1 : 0, p));
    if (p.fx === "fog") for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.globalAlpha = .26; R("#eef6f4", (i * 71 + r * 37 + t * (3 + r)) % (W + 90) - 80, 40 + r * 28, 74, 13); } c.globalAlpha = 1;
    if (p.fx === "snow") for (let i = 0; i < 40; i++) R("#ffffff", (i * 53 + Math.sin(t + i) * 6 + 400) % W, (i * 37 + t * (9 + i % 4 * 3)) % H, 2, 2);
  }
  const draw = { use: ctx => { c = ctx; }, R, shade, disc, line, person, deco, SHAPES, homeTree }; // home.js が使う、描画の道具
  return { draw, planet, job, board, starmap, arrive, globe, LOTS, lotXY, mapOf, W, H };
})();
