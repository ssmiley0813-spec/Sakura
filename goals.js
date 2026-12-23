/* ロードマップと星図の終点の絵(81×81)。惑星の球と同じ細かさのドット絵です。
   Goals.icon(k, on)  k=科目の番号(0=帰還の灯台 1=星まつりのちょうちん 2=星の門 3=未来の町)  on=着いたか */
const Goals = (() => {
  const N = 81, M = 40, cache = {};
  let g;
  const P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x) + M, Math.round(y) + M, w, h); };
  const pick = (pal, v, x, y) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length + ((x + y) & 1) * .45 - .2)))]; // v は 0〜1。色の境目を市松でなじませる
  const each = (x1, y1, x2, y2, f) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { const col = f(x, y); if (col) P(col, x, y); } };
  const sky = pal => each(-M, -M, M, M, (x, y) => pick(pal, (y + M) / N, x, y));
  const stars = (list, col) => list.forEach(([x, y, big]) => { P(col, x, y, 2, 2); if (big) { P(col, x - 2, y, 6, 2); P(col, x, y - 2, 2, 6); } });
  const spark = (x, y, r, col) => { for (let a = 0; a < 8; a++) for (let q = r * .5; q <= r; q += 3) P(col[q > r * .7 ? 1 : 0], x + Math.cos(a * Math.PI / 4) * q, y + Math.sin(a * Math.PI / 4) * q, 2, 2); };
  const O = "#1d1636";

  // 数学Ⅰ: ふるさとの青い星に立つ、帰還の灯台
  function lighthouse(on) {
    sky(on ? ["#1b2a6b", "#34469a", "#6a63b4", "#b57fb4", "#f0a68c"] : ["#1c2555", "#253064", "#303d74", "#3c4a82"]);
    stars([[-26, -20], [24, -27], [-16, -32], [30, 2], [-31, 0]], on ? "#fff6d6" : "#66709f");
    if (on) each(-M, -M, M, M, (x, y) => { const d = Math.abs(x), e = Math.abs(y + 19 + d * .1); return d > 7 && e < 2 + d * .24 ? (e < d * .13 ? "#fff3b4" : (x + y) & 1 ? "#ffd970" : null) : null; });
    each(-M, 12, M, M, (x, y) => { // 青い星
      const r = Math.hypot(x, y - 64); if (r > 47) return null; if (r > 45.4) return on ? "#c4f4ff" : "#5b6fa4";
      const land = Math.sin(x * .17 + 1.2) + Math.sin(y * .3 + x * .09) > .55, v = .95 - (x + M) / N * .6 - (y - 16) / 70;
      return pick(on ? (land ? ["#2b7d58", "#45a865", "#83d67c"] : ["#1f5fb8", "#2f86d8", "#5bb8f0"]) : (land ? ["#3a6468", "#4b7a74"] : ["#2f4a8a", "#3d5da0", "#4d70b2"]), v, x, y);
    });
    each(-13, -11, 13, 24, (x, y) => { // 赤と白の塔
      const w = 7.5 + (y + 11) * .13, a = Math.abs(x); if (a > w + 1.6) return null; if (a > w) return O;
      const red = Math.floor((y + 11 + (x * x) / 40) / 7) % 2 === 0, v = 1 - (x + w) / (2 * w);
      return pick(on ? (red ? ["#8f2438", "#c93a48", "#ee5a58", "#ff8a78"] : ["#a99bc4", "#ddd4ea", "#fffaf0", "#ffffff"]) : (red ? ["#6b3550", "#8f4a62", "#ab5d6e"] : ["#7c84ac", "#a3abcc", "#c3c9e0"]), v, x, y);
    });
    P(O, -4, 14, 9, 11); P(on ? "#ffd36d" : "#30355c", -2, 16, 5, 9);
    P(O, -12, -13, 25, 4); P(on ? "#f6eefa" : "#b4bbd8", -11, -12, 23, 2);
    P(O, -8, -26, 17, 13); P(on ? "#ffd34f" : "#3b4470", -6, -25, 13, 12); if (on) { P("#fff6c4", -4, -24, 9, 10); P("#ffffff", -2, -22, 5, 6); } else P("#56608f", -5, -24, 3, 8);
    P(O, -3, -25, 1, 12); P(O, 3, -25, 1, 12);
    for (let d = 0; d < 9; d++) { const q = Math.round(10 * Math.sqrt(1 - (d / 9) ** 2)); P(O, -q - 1, -26 - d, q * 2 + 3, 1); P(on ? "#c93a48" : "#8f4a62", -q, -26 - d, q * 2 + 1, 1); P(on ? "#ff8a78" : "#ab5d6e", -q + 1, -26 - d, Math.ceil(q * .7), 1); }
    P(O, -1, -38, 3, 4);
  }

  // 数学A: 花火の夜にともる、まつりのちょうちん
  function lantern(on) {
    sky(on ? ["#1a1250", "#33206e", "#5c3085", "#96468a"] : ["#201d50", "#2a275e", "#35316c", "#413a78"]);
    if (on) { spark(-25, -17, 13, ["#fff0a8", "#ffd36d"]); spark(26, -20, 12, ["#d2f7ff", "#7fdcff"]); spark(28, 18, 10, ["#ffd0dc", "#ff8fa8"]); spark(-28, 19, 10, ["#d8ffd8", "#8fe8a8"]); }
    else stars([[-27, -16], [26, -20], [30, 14], [-30, 16]], "#5e5f94");
    P(O, -1, -M, 3, 10);
    if (on) each(-32, -32, 32, 34, (x, y) => { const q = Math.hypot(x / 25, y / 27); return q < 1.13 && (x + y) & 1 ? "#ffb35e" : null; });
    each(-24, -25, 24, 25, (x, y) => { // 紙の胴。横のひだと、中の明かり
      const q = Math.hypot(x / 23, y / 25), rib = (y + 60) % 7 === 0; if (q > 1) return null; if (q > .93) return on ? "#7c1f34" : O;
      const v = on ? 1.08 - Math.hypot(x / 25, (y - 2) / 27) * .95 : .85 - (x + 23) / 46 * .7;
      return pick(on ? ["#b32a3e", "#dd4545", "#f5683f", "#ff9a4a"] : ["#5e3052", "#80405f", "#a0526c"], v - (rib ? .26 : 0), x, y);
    });
    each(-13, -13, 13, 13, (x, y) => { const a = Math.atan2(x, -y), r = Math.hypot(x, y), k = Math.PI / 5, b = Math.abs(((a % (2 * k)) + 3 * k) % (2 * k) - k), lim = 13 * Math.sin(k * .5) / Math.sin(Math.PI - k * .5 - (k - b)); return r < lim || r < 6 ? (on ? (r < 5 ? "#ffffff" : "#fff3b4") : "#c9b3c4") : null; }); // 星の紋
    for (const y of [-31, 24]) { P(O, -13, y, 27, 8); P(on ? "#f0b63e" : "#8582a6", -11, y + 2, 23, 4); P(on ? "#ffe59a" : "#a5a2c4", -11, y + 2, 12, 2); }
    for (const x of [-4, 0, 4]) P(on ? "#ffd36d" : "#8582a6", x, 32, 2, 7);
  }

  // 数学Ⅱ: 5つの鍵で開く、星の門。輪そのものが絵の外わくになる
  function gate(on) {
    each(-M, -M, M, M, (x, y) => {
      const r = Math.hypot(x, y), a = Math.atan2(y, x); if (r > 40) return null;
      if (r > 38.6 || (r > 25.6 && r < 27.2)) return O;
      if (r >= 27.2) { const seam = Math.abs(((a + 7) * 15 / Math.PI) % 2 - 1) < .1; return pick(on ? ["#5f6aa6", "#8c98cc", "#bcc6ec", "#eef2ff"] : ["#343c66", "#465080", "#5a6595", "#6e79a8"], .5 - (x + y) / 105 + (r > 35 ? -.14 : r < 30 ? -.2 : .1) - (seam ? .35 : 0), x, y); }
      if (!on) return r < 24 && Math.abs(Math.sin(a * 3 + r * .05)) < .1 ? "#39427a" : pick(["#0d1130", "#141a42", "#1c2454"], r / 34, x, y); // 閉じたとびら
      const s = Math.sin(a * 3 + r * .34); return r < 5 ? "#ffffff" : pick(["#ffffff", "#c8fbff", "#6de2ff", "#4a9cf0", "#6a5fe0", "#3d2f9c"], r / 29 + s * .16, x, y);
    });
    if (on) stars([[-13, -10], [12, 13], [14, -9]], "#ffffff");
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * .4, cx = Math.cos(a) * 33, cy = Math.sin(a) * 33; each(-7, -7, 7, 7, (x, y) => { const q = Math.abs(x) + Math.abs(y); if (q < 8) P(q > 5 ? O : on ? (x + y < -1 ? "#fff6c4" : "#ffc23e") : (x + y < -1 ? "#8d7f86" : "#5f5468"), cx + x, cy + y); }); }
  }

  // 数学B: 着くまでは設計図、着くと明かりのともる町
  const TOWN = [[-33, 24, 16, 0], [-15, 46, 15, 1], [2, 33, 14, 2], [18, 40, 14, 0]]; // 左、高さ、幅、色
  function town(on) {
    if (!on) {
      each(-M, -M, M, M, (x, y) => (x + 80) % 10 === 0 || (y + 80) % 10 === 0 ? "#3a5fa0" : "#274a87");
      const L = "#d3e6ff"; TOWN.forEach(([x, h, w], n) => { P(L, x, 22 - h, w, 2); P(L, x, 22 - h, 2, h); P(L, x + w - 2, 22 - h, 2, h); for (let y = 28 - h; y < 16; y += 9) P("#8fb4e6", x + 5, y, w - 10, 3); if (n === 1) P(L, x + 6, 12 - h, 2, 10); });
      P(L, -M, 22, N, 2); return;
    }
    sky(["#28407f", "#4a6cb0", "#8c8fcb", "#f0a99a", "#ffd79a"]); stars([[-28, -22], [27, -28], [8, -32]], "#fff6d6");
    each(-M, -M, M, M, (x, y) => { const r = Math.hypot(x - 6, y - 6); return r < 17 ? "#fff0b8" : r < 21 && (x + y) & 1 ? "#ffe3a0" : null; });
    TOWN.forEach(([x, h, w, k], n) => {
      const pal = [["#33508f", "#4a6fb5", "#7ba0dc"], ["#5a4a9a", "#8168c2", "#b49be8"], ["#23707c", "#36989c", "#74cfc4"]][k];
      P(O, x - 1, 21 - h, w + 2, h + 4); P(pal[1], x, 22 - h, w, h); P(pal[2], x, 22 - h, 3, h); P(pal[2], x, 22 - h, w, 2); P(pal[0], x + w - 4, 24 - h, 4, h);
      for (let y = 27 - h, r = 0; y < 17; y += 7, r++) for (let q = 0; q < 2; q++) P((r * 2 + q + n) % 5 === 3 ? pal[0] : "#ffe98a", x + 3 + q * 5, y, 3, 4);
      if (n === 1) { P(O, x + 6, 11 - h, 2, 10); P("#ff6d6d", x + 5, 9 - h, 4, 4); }
    });
    each(-M, 18, M, M, (x, y) => { const top = 22 + (x * x) / 500; return y < top ? null : y < top + 2 ? "#a8e58c" : pick(["#2f7d55", "#46a065", "#69c076"], 1 - (y - 22) / 20, x, y); });
    for (const x of [-26, -8, 10, 25]) { P("#5e4232", x + 2, 27, 2, 5); P("#1f5f48", x - 1, 19, 8, 9); P("#4fb06a", x, 20, 5, 5); }
  }

  const DRAW = [lighthouse, lantern, gate, town];
  function icon(k, on) {
    const id = k * 2 + (on ? 1 : 0); if (cache[id]) return cache[id];
    const cv = document.createElement("canvas"); cv.width = cv.height = N; g = cv.getContext("2d"); DRAW[k](on);
    for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) { const r = x * x + y * y; if (r > M * M - 9) g.clearRect(x + M, y + M, 1, 1); else if (r > 38.6 ** 2) P(O, x, y); }
    return cache[id] = cv;
  }
  return { icon };
})();
