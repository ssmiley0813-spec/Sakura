/* 惑星の箱庭と星図のドット絵。320×180 のキャンバスに描きます。惑星の色と施設の種類は planets.js にあります。 */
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
  function ship(x, y, on, t) { // (x, y) は船の下の真ん中。絵は assets/ship-s.png(46×24)
    const f = Math.floor(t * 9) % 3; if (on) { R("#6de2ff", x - 27 - f * 2, y - 10, 7 + f * 2, 3); R("#fff", x - 23, y - 9, 4, 1); }
    c.drawImage(sprite("ship-s"), Math.round(x - 23), Math.round(y - 23));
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
  const FOLK = { ao: ["#2f3a78", "#ff8a3d", "#27406f"], mio: ["#9c2140", "#ff8a3d", "#d8621c"], roku: null };
  function person(x, y, who, t, pal, flip) {
    const b = Math.floor(t * 6) % 2; y -= b; R("#00000033", x - 3, y + b, 7, 1);
    if (who === "roku") { R("#2b2140", x - 4, y - 11, 9, 11); R("#f6ede6", x - 3, y - 10, 7, 9); R("#14234a", x - 2, y - 8, 5, 3); R("#5ff2ff", x - 1, y - 7, 1, 1); R("#5ff2ff", x + 1, y - 7, 1, 1); R("#ff9320", x - 3, y - 4, 7, 1); R("#ffd36d", x, y - 13, 1, 2); return; }
    const f = FOLK[who]; if (!f) { R("#2b2140", x - 4, y - 8, 9, 8); R(who, x - 3, y - 7, 7, 6); R("#2b2140", x - 1, y - 5, 1, 2); R("#2b2140", x + 2, y - 5, 1, 2); R(shade(who, 1.3), x - 3, y - 10, 2, 3); R(shade(who, 1.3), x + 2, y - 10, 2, 3); return; }
    R("#2b2140", x - 4, y - 14, 9, 14); R(f[0], x - 3, y - 13, 7, 4); R("#ffd9b8", x - 2, y - 10, 5, 3); R("#2b2140", x - 1, y - 9, 1, 1); R("#2b2140", x + 1, y - 9, 1, 1); R(f[1], x - 3, y - 7, 7, 4); R(f[2], x - 2, y - 3, 2, 3); R(f[2], x + 1, y - 3, 2, 3);
    if (who === "mio") R(f[0], x + (flip ? -5 : 4), y - 12, 2, 7); if (who === "ao") R("#6de2ff", x - 2, y - 13, 5, 1);
  }
  // 道(2マス目と5マス目)を1周する
  function walk(k) { k = ((k % 12) + 12) % 12; const s = [[2.5, 2.5], [5.5, 2.5], [5.5, 5.5], [2.5, 5.5]], q = Math.floor(k / 3), f = (k % 3) / 3, a = s[q], b = s[(q + 1) % 4]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0] - b[1] + a[1] < 0]; }
  const cache = {};
  function ground(ci) {
    if (cache[ci]) return cache[ci];
    const p = PLANETS[ci].pal, k = document.createElement("canvas"), old = c; k.width = W; k.height = H; c = k.getContext("2d");
    p.sky.forEach((s, i) => R(s, 0, i * 45, W, 45)); for (let i = 0; i < 46; i++) { c.globalAlpha = .5; R("#ffffff", (i * 97 + 13) % W, (i * 53 + i % 7 * 19) % 150, i % 6 ? 1 : 2, i % 6 ? 1 : 2); } c.globalAlpha = 1;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const [x, y] = iso(i, j), path = i % 3 === 2 && i < 8 || j % 3 === 2 && j < 8, col = path ? p.path : (i + j) % 2 ? p.ground : p.ground2;
      for (let d = -16; d < 16; d++) { const e = Math.floor((16 - Math.abs(d + .5)) / 2); R(col, x + d, y + 8 - e, 1, e * 2 + 1); if (j === 8 && d < 0) { R(p.side, x + d, y + 8 + e, 1, 9); R(shade(p.side, .8), x + d, y + 14 + e, 1, 4); } if (i === 8 && d >= 0) { R(shade(p.side, .75), x + d, y + 8 + e, 1, 9); R(shade(p.side, .6), x + d, y + 14 + e, 1, 4); } }
      if (!path && (i * 7 + j * 5) % 4 === 0) R(shade(col, 1.1), x - 3, y + 7, 3, 1);
    }
    c = old; return cache[ci] = k;
  }
  /* done: 各任務が解決ずみか */
  function planet(ctx, ci, t, done) {
    c = ctx; const p = PLANETS[ci].pal, ms = PLANETS[ci].missions, list = [];
    c.drawImage(ground(ci), 0, 0);
    // 着陸場から任務の順に進む道のり。解決したところまで金色になる
    const stops = [PAD, ...LOTS.slice(0, ms.length)].map(lotXY);
    for (let k = 0; k < ms.length; k++) { const [x1, y1] = stops[k], [x2, y2] = stops[k + 1]; for (let q = 0; q <= 1; q += .09) R(done[k] ? "#ff9d1f" : "#ffffff", x1 + (x2 - x1) * q - 1, y1 + (y2 - y1) * q, 3, 2); }
    ms.forEach((m, li) => { const [x, y] = lotXY(LOTS[li]); list.push([y, () => done[li] ? SHAPES[m.shape](x, y, p.a, p.b, t + li) : lot(x, y, t)]); });
    const parks = [[0, 0], [1, 1], [2, 1]]; if (ms.length < 5) parks.push([2, 0]);
    parks.forEach(([a, b], n) => [[.4, .6], [1.5, .5], [.8, 1.6], [1.7, 1.6]].forEach(([u, v], q) => { if (n === 1 && q % 2) return; const [x, y] = iso(a * 3 + u, b * 3 + v); list.push([y, () => deco(p.deco, x, y + 4, p)]); }));
    const [sx, sy] = lotXY(PAD); list.push([sy, () => { box(sx, sy, 28, 3, "#8790b5", "#aab2d2"); for (let q = 0; q < 6.28; q += .3) R("#ffd36d", sx + Math.cos(q) * 19, sy - 3 + Math.sin(q) * 8, 2, 1); ship(sx, sy - 3, false, t); }]);
    const n = done.filter(Boolean).length; ["ao", "mio", "roku", ...[p.a, p.b, shade(p.b, .85), shade(p.a, 1.2), p.b].slice(0, n)].forEach((who, k) => { const [i, j, f] = walk(k < 3 ? t * .5 - k * .55 : t * .35 + k * 2.3 + 1.4), [x, y] = iso(i, j); list.push([y, () => person(x, y, who, t + k * .3, p, f)]); });
    list.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    if (p.fx === "fog") for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.globalAlpha = .28 - n * .055; R("#eef6f4", (i * 71 + r * 37 + t * (3 + r)) % (W + 90) - 80, 34 + r * 34, 74, 13); } c.globalAlpha = 1;
    if (p.fx === "snow") for (let i = 0; i < 40; i++) R("#ffffff", (i * 53 + Math.sin(t + i) * 6 + 400) % W, (i * 37 + t * (9 + i % 4 * 3)) % H, i % 5 ? 1 : 2, i % 5 ? 1 : 2);
    if (p.fx === "wind") for (let i = 0; i < 7; i++) { c.globalAlpha = .55; R("#ffffff", (i * 53 + t * 60) % (W + 40) - 30, 20 + i * 23, 20, 1); } c.globalAlpha = 1;
  }
  /* 任務の会話の背景(320×180)。step は正解した数で、1つ正解するたびに施設が組み上がり、4つで完成する。s / bad は正解・不正解からの秒数 */
  function job(ctx, ci, li, t, { step = 0, s = 9, bad = 9 } = {}) {
    c = ctx; const p = PLANETS[ci].pal, from = (step - (s < .8 ? 1 : 0)) / 4, f = from + (step / 4 - from) * Math.min(1, s / .8);
    p.sky.forEach((k, i) => R(k, 0, i * 28, W, 28)); for (let i = 0; i < 40; i++) { c.globalAlpha = .5; R("#ffffff", (i * 97 + 13) % W, (i * 53 + i % 7 * 19) % 104, i % 6 ? 1 : 2, i % 6 ? 1 : 2); } c.globalAlpha = 1;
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
  const globes = {};
  function globe(ci) { // 惑星の球
    if (globes[ci]) return globes[ci]; const k = document.createElement("canvas"), r = 40, d = PLANETS[ci].pal.disc, g = k.getContext("2d"); k.width = k.height = 81;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue; const n = Math.sin(x * .13 + Math.sin(y * .21 + ci) * 2 + ci * 2) + Math.sin(y * (.12 + ci * .03) + x * .05), l = (-x - y) / r * .9 + n * .55 + ((x + y) & 1) * .18; g.fillStyle = d[l > .85 ? 3 : l > .1 ? 2 : l > -.75 ? 1 : 0]; g.fillRect(x + r, y + r, 1, 1); }
    return globes[ci] = k;
  }
  function drawGlobe(ctx, ci, x, y, r) { ctx.imageSmoothingEnabled = false; ctx.drawImage(globe(ci), Math.round(x - r), Math.round(y - r), r * 2, r * 2); if (PLANETS[ci].pal.ring) { ctx.fillStyle = PLANETS[ci].pal.ring; for (let q = -.2; q < 3.4; q += .02) ctx.fillRect(Math.round(x + Math.cos(q) * r * 1.6), Math.round(y + Math.sin(q) * r * .38), 2, 1); } }
  // 星図での位置。最後はゴール。惑星が5つの科目と3つの科目がある
  const MAPS = { 5: [[46, 118], [104, 62], [160, 122], [216, 60], [268, 116], [297, 38]], 3: [[68, 112], [146, 62], [222, 116], [286, 46]] }, mapOf = n => MAPS[n];
  function goal(ctx, k, x, y, on) { // ゴールの絵。k は科目の番号
    c = ctx; const L = on ? "#ffe27a" : "#6a73ad";
    if (k === 1) { R("#c23a4a", x - 13, y - 9, 27, 4); R("#e0564f", x - 9, y - 13, 19, 4); R("#8a3040", x - 9, y - 5, 3, 17); R("#8a3040", x + 7, y - 5, 3, 17); R("#f4ead8", x - 11, y + 10, 23, 3); for (const d of [-7, -1, 5]) { R(L, x + d, y - 3, 4, 5); R("#e0564f", x + d, y - 4, 4, 1); } }
    else if (k === 2) { for (let q = 0; q < 6.28; q += .09) R(Math.floor(q * 3) % 2 ? "#aeb6de" : "#e8ecff", x + Math.cos(q) * 12, y - 1 + Math.sin(q) * 13, 3, 3); disc(x + 1, y, 9, on ? "#6de2ff" : "#26305f"); if (on) disc(x + 1, y, 4, "#ffffff"); R("#ffd36d", x - 1, y - 16, 4, 4); }
    else if (k === 3) { [[-14, 13, 8], [-5, 22, 9], [5, 17, 9]].forEach(([d, h, w], n) => { R(["#8fb8e8", "#e8ecff", "#b8a5e0"][n], x + d, y + 11 - h, w, h); for (let q = 3; q < h - 3; q += 5) R(L, x + d + 2, y + 11 - h + q, w - 4, 2); }); R("#71edb5", x - 16, y + 11, 33, 3); }
    else { R("#e8ecff", x - 4, y - 8, 9, 22); R("#ff7d8e", x - 4, y - 2, 9, 4); R("#ff7d8e", x - 4, y + 7, 9, 4); R(L, x - 3, y - 15, 7, 7); }
    if (on) { c.globalAlpha = .4; R("#fff0b0", x - 22, y - 13, 45, 3); c.globalAlpha = 1; }
  }
  /* list=その科目の惑星の番号  isDone(ci)=ぜんぶ解決したか  k=科目の番号 */
  function starmap(ctx, t, here, list, isDone, all, k0) {
    const MAP = mapOf(list.length), n = list.length;
    c = ctx; ["#0d1233", "#121a45", "#182355", "#1d2b63"].forEach((s, i) => R(s, 0, i * 45, W, 45));
    for (let i = 0; i < 110; i++) if ((Math.floor(t * 1.5) + i) % 6) R(i % 5 ? "#c9d6ff" : "#8fd8ff", (i * 97 + 13) % W, (i * 53 + i % 7 * 19) % H, i % 9 ? 1 : 2, i % 9 ? 1 : 2);
    c.globalAlpha = .2; disc(60, 40, 34, "#4a3f9c"); disc(250, 150, 40, "#2f5fa0"); c.globalAlpha = 1;
    for (let k = 0; k < n; k++) { const [x1, y1] = MAP[k], [x2, y2] = MAP[k + 1], ok = isDone(list[k]); for (let q = 0; q <= 1; q += .055) R(ok ? "#ffd36d" : "#5a68a8", x1 + (x2 - x1) * q, y1 + (y2 - y1) * q + Math.sin(q * Math.PI) * (k % 2 ? 9 : -9), ok ? 3 : 2, ok ? 3 : 2); }
    disc(14, 160, 9, "#8a5c6e"); disc(12, 157, 5, "#b18392"); for (let q = .25; q < .8; q += .14) R("#ffd36d", 14 + (MAP[0][0] - 14) * q, 160 + (MAP[0][1] - 160) * q, 2, 2); // はじまりの星プリマ
    list.forEach((ci, k) => { const [x, y] = MAP[k]; drawGlobe(c, ci, x, y, ci === here ? 22 : 18); });
    const [hx, hy] = MAP[5]; R("#e8ecff", hx - 4, hy - 8, 9, 22); R("#ff7d8e", hx - 4, hy - 2, 9, 4); R("#ff7d8e", hx - 4, hy + 7, 9, 4); R(all ? "#ffe27a" : "#6a73ad", hx - 3, hy - 15, 7, 7); if (all) { c.globalAlpha = .4; R("#fff0b0", hx - 22, hy - 13, 45, 3); c.globalAlpha = 1; }
    const [x, y] = MAP[Math.max(0, list.indexOf(here))]; ship(x, y - 22 + Math.round(Math.sin(t * 2) * 2), true, t);
  }
  function arrive(ctx, ci, t) { // 惑星に近づく場面
    c = ctx; ["#0b0f2c", "#10173d", "#16204e", "#1b295c"].forEach((s, i) => R(s, 0, i * 45, W, 45)); for (let i = 0; i < 90; i++) R("#dfe6ff", ((i * 97 + 13 - t * (4 + i % 5 * 3)) % W + W) % W, (i * 53 + i % 7 * 19) % H, i % 7 ? 1 : 2, 1);
    drawGlobe(c, ci, 214, 84, Math.round(48 + Math.min(t, 5) * 3)); ship(Math.min(108, 34 + t * 18), 88 + Math.sin(t * 1.5) * 3, true, t);
  }
  const draw = { use: ctx => { c = ctx; }, R, shade, disc, line, person, deco }; // home.js が使う、描画の道具
  return { draw, planet, job, starmap, arrive, globe, goal, LOTS, lotXY, mapOf, W, H };
})();
