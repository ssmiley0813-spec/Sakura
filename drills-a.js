/* 数学A(5-0〜7-3)の、3段階で解ける問題。書き方は drills.js の先頭と同じ。ここに "町-任務": { demo, set, real } を足すと、その任務が3段階の出題になる。
   s.keys = ["π", "/", …](8個まで。1つ消すキーは自動で付く)で、その手順だけの入力キーを決められる。検算は test/check-a.py。
   この科目だけの判定: calc=答えを出すための式(7C3、5P3、4!、分数、かけ算。値が同じならどの式でもよい)  prime=素因数分解
   図はどれも boards.js の pic と table。下の道具(図形 geo、箱 slots、札 cards、さいころ dice など)が、その部品を計算して作る。図形は、長さと角の本当の値から点の位置を出す。 */
{
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const tidy = s => s.replace(/[−ー–]/g, "-").replace(/＋/g, "+").replace(/[*・]/g, "×").replace(/÷/g, "/").replace(/\s/g, "");

  /* ===== 判定 ===== */
  // 7C3×(1/3)² のような数の式を [分子, 分母] にする。読めなければ null
  function count(text) {
    const s = tidy(text).split("=").pop(); let i = 0, bad = !s;
    const fr = (n, d) => { const g = gcd(n, d) || 1; if (!d) { bad = true; return [0, 1]; } return [n / g * Math.sign(d), Math.abs(d) / g]; }, whole = q => { if (q[1] !== 1 || q[0] < 0 || q[0] > 20) bad = true; return q[0]; };
    const fact = n => { let v = 1; for (let k = 2; k <= n; k++) v *= k; return v; }, down = (n, r) => { let v = 1; for (let k = 0; k < r; k++) v *= n - k; return v; };
    function atom() {
      const m = /^\d+/.exec(s.slice(i)); if (m) { i += m[0].length; return [Number(m[0]), 1]; }
      if (s[i] === "(") { i++; const v = sum(); if (s[i++] !== ")") bad = true; return v; }
      bad = true; i++; return [0, 1];
    }
    function power() {
      let v = atom();
      for (; !bad && i < s.length;) {
        if (s[i] === "!") { i++; v = [fact(whole(v)), 1]; }
        else if (s[i] === "C" || s[i] === "P") { const c = s[i++], n = whole(v), r = whole(atom()); if (r > n) bad = true; v = [down(n, r) / (c === "C" ? fact(r) : 1), 1]; }
        else if ("²³⁴".includes(s[i])) { const e = "²³⁴".indexOf(s[i++]) + 2; v = fr(v[0] ** e, v[1] ** e); }
        else break;
      }
      return v;
    }
    function product() { let v = power(); while (!bad && i < s.length && /[×/(]/.test(s[i])) { const c = s[i]; if (c !== "(") i++; const w = power(); v = c === "/" ? fr(v[0] * w[1], v[1] * w[0]) : fr(v[0] * w[0], v[1] * w[1]); } return v; }
    function sum() { let v = [0, 1], sign = 1; if (s[i] === "-") { sign = -1; i++; } for (;;) { const w = product(); v = fr(v[0] * w[1] + sign * w[0] * v[1], v[1] * w[1]); if (bad || (s[i] !== "+" && s[i] !== "-")) return v; sign = s[i++] === "+" ? 1 : -1; } }
    const v = sum(); return bad || i < s.length ? null : v;
  }
  Judge.add("calc", (ans, text) => {
    const a = count(ans), b = count(text); if (!b) return { bad: true, msg: text ? "式が途中か、記号の並びがちがうみたい。" : "まだ何も入っていないよ。" };
    if (a[0] !== b[0] || a[1] !== b[1]) return { ok: false };
    return /^\d+$/.test(tidy(text).split("=").pop()) ? { form: true, msg: "ここでは、計算する前の式を書こう。" } : { ok: true };
  });
  Judge.add("prime", (ans, text) => {
    const s = tidy(text), read = t => t.split("×").map(k => /^(\d+)([²³⁴⁵])?$/.exec(k)); if (!s || read(s).some(m => !m)) return { bad: true, msg: "素数のかけ算の形で書こう。" };
    const val = t => read(t).reduce((p, m) => p * m[1] ** (m[2] ? "²³⁴⁵".indexOf(m[2]) + 2 : 1), 1), base = read(s).map(m => Number(m[1])), prime = n => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return n > 1; };
    if (val(s) !== val(ans)) return { ok: false, msg: `計算してもどすと ${val(s)} になるよ。もとの数とくらべてみよう。` };
    if (base.some(n => n === 1)) return { form: true, msg: "1 は書かなくていいよ。" };
    if (!base.every(prime)) return { form: true, msg: "まだ分けられる数が残っているよ。" };
    return new Set(base).size < base.length ? { form: true, msg: "同じ素数は、指数でまとめよう。" } : { ok: true };
  });

  /* ===== 図を作る道具。どれも boards.js の図のデータを返す ===== */
  const RED = "#ff9d94", WHITE = "#ffffff", BLUE = "#a9d2ff", GOLD = "#ffd36d", GREEN = "#a5e3b4", GRAY = "#e4e0ee";
  const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), div = (p, q, m, n) => [0, 1].map(k => (p[k] * n + q[k] * m) / (m + n)), foot = (p, a, b) => { const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len(a, b) ** 2; return div(a, b, t, 1 - t); };
  const meet = (a, b, c, d) => { const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]); return [a[0] + u[0] * t, a[1] + u[1] * t]; };
  const rim = (deg, r = 1, o = [0, 0]) => [o[0] + r * Math.cos(deg * Math.PI / 180), o[1] + r * Math.sin(deg * Math.PI / 180)];
  // 3辺 BC=a、CA=b、AB=c の三角形。inner は内心
  const tri = (a, b, c) => { const x = (a * a + c * c - b * b) / (2 * a); return { A: [x, Math.sqrt(c * c - x * x)], B: [0, 0], C: [a, 0] }; }, inner = ({ A, B, C }) => { const a = len(B, C), b = len(C, A), c = len(A, B); return [0, 1].map(k => (a * A[k] + b * B[k] + c * C[k]) / (a + b + c)); };
  /* 図形。p = { A: [x, y], … }(y は上向き)。部品は文で書く:
     "AB" 線分("AB:o" 橙の太線、"AB:g" 緑の太線、"AB:d" 点線)  "△ABC" 塗った多角形  "○O 5" 中心 O、半径 5 の円  "•P" 点  "=AB 6" 長さの文字("=AB 6 -" は反対がわ)  "∠BAC 70°" 角("∠BAC 70° 20" は弧の大きさ)  "⊥ABC" B が直角の印
     base の後ろに、段ごとの部品をならべる。"!=AB" は、はじめの部品のうち "=AB" で始まるものを消す。"@文" は下の説明。大文字の点には名前が付き、小文字の点には付かない。lab は点の名前をずらす向き [右, 上]。skew: 見取図 */
  function geo(p, base, ...more) {
    const opt = more.at(-1) && !Array.isArray(more.at(-1)) ? more.pop() : {}, all = [...base, ...more.flat()], xs = [], ys = [];
    for (const [k, q] of Object.entries(p)) { const c = all.find(s => s.startsWith("○" + k + " ")), r = c ? Number(c.split(" ")[1]) : 0; xs.push(q[0] - r, q[0] + r); ys.push(q[1] - r, q[1] + r); }
    const [l, r, d, u] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], pad = opt.pad || 17, low = more.flat().some(t => t[0] === "@") ? 20 : 0, s = Math.min((272 - pad * 2) / (r - l), (134 - low - pad * 2) / (u - d)), names = Object.keys(p).filter(k => /^[A-Z]$/.test(k)), some = names.length ? names : Object.keys(p), mid = [0, 1].map(k => some.reduce((t, n) => t + p[n][k], 0) / some.length);
    const far = (q, v, px) => { const n = Math.hypot(...v) || 1; return [q[0] + v[0] / n * px / s, q[1] + v[1] / n * px / s]; };
    const one = t => {
      const [h, a = "", b = ""] = t.split(" "), c = h.split(":"), P = c[0].replace(/^[△○•=∠⊥]/, "").split("").map(k => p[k]);
      if (h[0] === "△") return ["line", P, { close: true, c: 0, fill: "#2f6fd018" }];
      if (h[0] === "○") return ["circ", ...P[0], Number(a)];
      if (h[0] === "•") return ["pt", ...P[0]];
      if (h[0] === "⊥") { const m = far(P[1], [P[0][0] - P[1][0], P[0][1] - P[1][1]], 9), n = far(P[1], [P[2][0] - P[1][0], P[2][1] - P[1][1]], 9); return ["line", [m, [m[0] + n[0] - P[1][0], m[1] + n[1] - P[1][1]], n], { w: 1.5 }]; }
      if (h[0] === "=") { const [A, B] = P, m = div(A, B, 1, 1), v = [A[1] - B[1], B[0] - A[0]], out = (v[0] * (m[0] - mid[0]) + v[1] * (m[1] - mid[1]) < 0) !== (b === "-") ? -1 : 1; return ["txt", ...far(m, [v[0] * out, v[1] * out], 10 + a.length * Math.abs(v[0]) / Math.hypot(...v) * 3), a, 14, a.includes("？") ? 1 : 4]; }
      if (h[0] === "∠") { const deg = q => Math.atan2(q[1] - P[1][1], q[0] - P[1][0]) * 180 / Math.PI; let x = deg(P[0]), y = deg(P[2]); if ((y - x + 360) % 360 > 180) [x, y] = [y, x]; if (y < x) y += 360; return ["arc", ...P[1], Number(b) || 15, x, y, a]; }
      return ["line", P, c[1] === "o" ? { c: 1, w: 3.5 } : c[1] === "g" ? { c: 2, w: 3.5 } : c[1] === "d" ? { dash: true, w: 1.5 } : {}];
    };
    const name = n => { const v = opt.lab?.[n]; return ["txt", ...(v ? [p[n][0] + v[0] / s, p[n][1] + v[1] / s] : far(p[n], [p[n][0] - mid[0], p[n][1] - mid[1]], 12)), n, 13]; };
    const hide = t => base.map((q, i) => q.startsWith(t.slice(1)) ? ["off", i] : null).filter(Boolean), wide = [(l + r) / 2 - 136 / s, (l + r) / 2 + 136 / s], tall = [(d + u) / 2 - (67 + low / 2) / s, (d + u) / 2 + (67 - low / 2) / s];
    return { k: "pic", eq: true, x: wide, y: tall, base: [...base.map(one), ...names.map(name)], add: more.map(q => q.flatMap(t => t[0] === "!" ? hide(t) : t[0] === "@" ? [["rect", (wide[0] + wide[1]) / 2 - 95 / s, tall[0] - 6 / s, 190 / s, 19 / s, WHITE], ["txt", (wide[0] + wide[1]) / 2, tall[0] + 3.5 / s, t.slice(1), 13]] : [one(t)])), geo: { p, base, more, skew: !!opt.skew } };
  }
  const T = (x, y, s, size = 14, c = 4) => ["txt", x, y, String(s), size, c], box = (x, y, w, h, c) => ["rect", x, y, w, h, c], note = s => s ? [T(150, 139, s, 13)] : [];
  // 選び方の数を入れる箱。1段目で数、(den があれば2段目で下の数)、最後に答え
  function slots(names, vals, res, { op = "×", den } = {}) {
    const n = names.length, w = 44, gap = 22, L = i => 150 - (n * w + (n - 1) * gap) / 2 + i * (w + gap), y = den ? 34 : 52, base = names.flatMap((s, i) => [T(L(i) + w / 2, y - 13, s, 12), box(L(i), y, w, 34, WHITE), T(L(i) + w / 2, y + 17, "？", 13, 1), ...(i ? [T(L(i) - gap / 2, y + 17, op, 15)] : [])]), more = [vals.flatMap((v, i) => [["off", base.findIndex(e => e[0] === "txt" && e[3] === "？" && e[1] === L(i) + w / 2)], T(L(i) + w / 2, y + 17, v, 18)])];
    if (den) more.push([["line", [[L(0) - 6, y + 40], [L(n - 1) + w + 6, y + 40]], { w: 2 }], ...den.flatMap((v, i) => [box(L(i), y + 46, w, 30, GOLD), T(L(i) + w / 2, y + 61, v, 17), ...(i ? [T(L(i) - gap / 2, y + 61, "×", 15)] : [])])]);
    return { k: "pic", base, add: [...more, note(res)] };
  }
  // 札や玉。list = [[文字, 色], …]。段 = { on: [光らせる番号], note }
  function cards(list, stages, { round, per = 10, base: head = "" } = {}) {
    const rows = Math.ceil(list.length / per), size = Math.min(26, 230 / Math.min(per, list.length) - 4), step = size + 5, top = 68 - (rows - 1) * step / 2, at = i => { const r = Math.floor(i / per), n = Math.min(per, list.length - r * per); return [150 + (i % per - (n - 1) / 2) * step, top + r * step]; };
    const one = (i, c, big) => { const [x, y] = at(i), s = size + (big ? 3 : 0); return [round ? ["circ", x, y, s / 2, c] : box(x - s / 2, y - s / 2, s, s, c), T(x, y, list[i][0], size > 20 ? 13 : 11)]; };
    return { k: "pic", base: [...list.flatMap(([, c], i) => one(i, c || WHITE)), ...(head ? [T(150, 16, head, 13)] : [])], add: stages.map((s, k) => [...stages.slice(0, k).flatMap(q => q.on || []).filter(i => s.on && !s.on.includes(i) && !s.keep).flatMap(i => one(i, WHITE, true)), ...(s.on || []).flatMap(i => one(i, s.c || GOLD, true)), ...(s.note ? [box(20, 127, 260, 22, WHITE), T(150, 138, s.note, 13)] : [])]) };
  }
  // 大小2個のさいころの表。段 = { hit: (大, 小) => 塗るか, show: (大, 小) => 文字, note }
  function dice(stages) {
    const c = 17, x = i => 62 + i * c, y = j => 26 + j * c, six = [0, 1, 2, 3, 4, 5], base = [T(x(3), 6, "大", 11), T(38, y(3), "小", 11), ...six.flatMap(i => [T(x(i) + c / 2, 18, i + 1, 11), T(52, y(i) + c / 2, i + 1, 11), ...six.map(j => box(x(i), y(j), c, c, WHITE))])];
    return { k: "pic", base, add: stages.map((s, k) => [...six.flatMap(i => six.filter(j => s.hit(i + 1, j + 1)).flatMap(j => [box(x(i), y(j), c, c, [GOLD, GREEN][k % 2]), ...(s.show ? [T(x(i) + c / 2, y(j) + c / 2, s.show(i + 1, j + 1), 10)] : [])])), ...(s.note || []).map((t, i) => T(228, 44 + k * 40 + i * 18, t, 13))]) };
  }
  // 2段の樹形図。a = 1回目の確率、b = 2回目の確率、hit = 光らせる枝
  function tree(names, a, b, stages) {
    const Y = [40, 104], Z = [25, 58, 88, 122], line = (p, q, c) => ["line", [p, q], c ? { c: 1, w: 3.5 } : { w: 1.8 }], first = i => line([34, 72], [104, Y[i]]), second = k => line([134, Y[k >> 1]], [204, Z[k]]);
    return { k: "pic", base: [T(118, 7, "1本目", 11), T(218, 7, "2本目", 11), ...[0, 1].map(first), ...[0, 1, 2, 3].map(second), ...[0, 1].map(i => T(119, Y[i], names[i], 13)), ...[0, 1, 2, 3].map(k => T(219, Z[k], names[k % 2], 13))],
      add: stages.map(s => [...(s.a ? [0, 1].map(i => T(58, [40, 104][i], a[i], 12, 0)) : []), ...(s.b ? [0, 1, 2, 3].filter(k => s.b.includes(k)).map(k => T(166, Z[k] + (k % 2 ? 7 : -7), b[k], 12, 0)) : []), ...(s.hit || []).flatMap(k => [line([34, 72], [104, Y[k >> 1]], 1), line([134, Y[k >> 1]], [204, Z[k]], 1), T(262, Z[k], s.sum[s.hit.indexOf(k)], 12, 1)]), ...note(s.note)]) };
  }
  // 素因数分解の、わり算のはしご
  function ladder(n, f) {
    let v = n; const h = Math.min(26, 116 / f.length), rows = f.slice(0, -1).map(d => { const r = [d, v]; v /= d; return r; });
    return { k: "pic", base: [T(150, 24, n, 20)], add: [[...rows.flatMap(([d, q], i) => [T(118, 24 + i * h, d, 16, 1), ["line", [[130, 14 + i * h], [130, 14 + (i + 1) * h - 2], [176, 14 + (i + 1) * h - 2]], { w: 1.8 }], ...(i ? [T(150, 24 + i * h, q, 16)] : [])]), T(150, 24 + rows.length * h, v, 16, 1)], note(`${n} = ${f.join(" × ")}`)] };
  }
  // 互除法。長方形から、できるだけ大きい正方形を切り取っていく
  function squares(a, b) {
    const s = Math.min(230 / a, 112 / b), x0 = 150 - a * s / 2, add = [], C = [BLUE, GOLD, GREEN, RED, "#e6d3ff"]; let [x, y, w, h] = [x0, 12, a, b];
    for (let k = 0; w > 0 && h > 0; k++) { const e = Math.min(w, h), n = Math.floor(Math.max(w, h) / e), left = Math.max(w, h) % e, part = []; for (let i = 0; i < n; i++) { part.push(box(x, y, e * s, e * s, C[k % 5])); if (e * s > 13) part.push(T(x + e * s / 2, y + e * s / 2, e, Math.min(14, e * s * .5))); if (w >= h) { x += e * s; } else y += e * s; } if (w >= h) w = left; else h = left; add.push([...part, box(20, 128, 260, 22, WHITE), T(150, 139, left ? `1辺 ${e} が ${n} 枚、残り ${left}` : `1辺 ${e} で、ぴったり`, 13)]); }
    return { k: "pic", base: [box(x0, 12, a * s, b * s, WHITE), T(150, 5, a, 11), T(x0 - 14, 12 + b * s / 2, b, 11)], add };
  }
  // 見取図の点。右 x、奥 y、上 z
  const deep = (x, y, z) => [x + y * .5, z + y * .32], solid = (a, b, c) => ({ E: deep(0, 0, 0), F: deep(a, 0, 0), G: deep(a, b, 0), H: deep(0, b, 0), A: deep(0, 0, c), B: deep(a, 0, c), C: deep(a, b, c), D: deep(0, b, c) });
  const EDGES = ["AB", "BC", "CD", "DA", "AE", "BF", "CG", "EF", "FG", "DH:d", "GH:d", "HE:d"], CORNER = { A: [-10, 6], B: [-9, 7], C: [11, 5], D: [-6, 10], E: [-10, -6], F: [6, -10], G: [11, -4], H: [-9, 7] };
  // 空間の座標。x は手前左、y は右、z は上
  const space = (x, y, z) => [y - x * .55, z - x * .42];

  /* ===== 町5 ジオメラ: 図形の性質 ===== */
  const old = (li, i = 0, ci = 5) => ({ k: "old", at: [ci, li], i });
  // 5-0 の図
  const T1 = tri(10, 6, 9), T2 = tri(16, 14, 15), T3 = tri(15, 8, 12), T4 = tri(7, 6, 8);
  const byAngle = (B, C) => { const p = rim(B), q = rim(180 - C, 1, [1, 0]); return { A: meet([0, 0], p, [1, 0], q), B: [0, 0], C: [1, 0] }; };
  const cut = (t, m, n) => ({ ...t, D: div(t.B, t.C, m, n) });
  // 5-1 の図。af:fb と bd:dc から、3つの点を決める(d1 が m:n の n より外なら延長)
  const ceva = (a, b, c, d) => { const A = [4, 6.4], B = [0, 0], C = [10, 0], F = div(A, B, a, b), D = div(B, C, c, d), P = meet(A, D, C, F); return { A, B, C, D, E: meet(B, P, C, A), F, p: P }; };
  const mene = (a, b, bc, cd) => { const A = [3.4, 6], B = [0, 0], C = [7, 0], F = div(A, B, a, b), D = [7 * (bc + cd) / bc, 0]; return { A, B, C, D, E: meet(F, D, C, A), F }; };
  const CEVA = ["△ABC", "AD", "BE", "CF", "•p"], LC = { F: [-11, 5], D: [0, -12], E: [11, 5], A: [0, 11], B: [-11, -4], C: [11, -4] };
  const MENE = ["△ABC", "CD:d", "FD:o"], LM = { F: [-11, 5], D: [11, -4], E: [8, 10], A: [0, 11], B: [-11, -4], C: [0, -12] };
  // 5-2 の図。円の上の点は、角で決める
  const ring = o => ({ o: [0, 0], ...Object.fromEntries(Object.entries(o).map(([k, d]) => [k, rim(d)])) });
  const TT = tri(8, 7, 9), I5 = inner(TT), TP = foot(I5, TT.B, TT.C), TQ = foot(I5, TT.C, TT.A), TR = foot(I5, TT.A, TT.B);
  const tan = { o: [0, 0], A: rim(270), T: [1.35, -1], s: [-1.2, -1], B: rim(270 + 128), C: rim(270 - 140) };
  // 5-3 の図。P からの長さを決めて、同じ円に乗る4点を出す
  const cross = (pa, pb, pc, pd, t) => ({ P: [0, 0], A: [-pa, 0], B: [pb, 0], C: rim(180 - t, pc), D: rim(-t, pd) }), fan = (pa, pb, pc, pd, t) => ({ P: [0, 0], A: rim(t, pa), B: rim(t, pb), C: [pc, 0], D: [pd, 0] });
  // 3点を通る円の中心と半径
  const round = (a, b, c) => { const m = div(a, b, 1, 1), n = div(b, c, 1, 1), O = meet(m, [m[0] + b[1] - a[1], m[1] - b[0] + a[0]], n, [n[0] + c[1] - b[1], n[1] - c[0] + b[0]]); return [O, len(O, a)]; };
  const power = (p, base, ...more) => { const [o, r] = round(p.A, p.B, p.C || p.T); return geo({ ...p, o }, ["○o " + r, ...base], ...more); };
  // 接線。PA、PB と、接点 T(長さ pt)。直線と接線の角は t 度になる円を1つ決める
  const touch = (pa, pb, r) => { const m = (pa + pb) / 2, h = Math.sqrt(r * r - ((pb - pa) / 2) ** 2), o = [m, h], d = Math.hypot(m, h), a = Math.atan2(h, m) + Math.asin(r / d), L = Math.sqrt(pa * pb); return { P: [0, 0], A: [pa, 0], B: [pb, 0], T: [L * Math.cos(a), L * Math.sin(a)] }; };
  // 5-4 の図。inside は、立方体の面のまん中を結ぶ正八面体(p が上、q が下)
  const inside = (() => { const c = Object.fromEntries(Object.entries(solid(6, 6, 6)).map(([k, v]) => [k.toLowerCase(), v])), m = (a, b) => div(c[a], c[b], 1, 1); return { ...c, p: m("a", "c"), q: m("e", "g"), r: m("a", "f"), s: m("b", "g"), t: m("d", "g"), u: m("a", "h") }; })();
  const cube = solid(3.2, 3.2, 3.2), prism = (() => { const p = {}; "abcde".split("").forEach((k, i) => { const [x, y] = rim(234 + i * 72, 1.6); p[k] = [x, y * .45 + 2.4]; p["vwxyz"[i]] = [x, y * .45]; }); return p; })();

  Object.assign(DRILLS, {
    "5-0": {
      demo: { q: "AB=9、AC=6、BC=10 の △ABC で、∠A の二等分線と辺 BC の交点を D とする。BD の長さを求めよ。", fig: geo(cut(T1, 3, 2), ["△ABC", "AD:o", "=AB 9", "=AC 6"], ["=BD ③ -", "=DC ② -"], ["BD:o", "@BD = 6"]), talk: [
        ["mio", "∠A を半分に分ける線だよ。このとき D は、辺 BC を、となりの2辺と同じ比に分けるんだ。"],
        [1, "mio", "BD:DC=AB:AC=9:6。簡単にすると 3:2 だね。"],
        [2, "mio", "BC=10 を 3:2 に分けるから、$BD=10×3/5=6$。DC は 4 になるよ。", "smile"]] },
      set: [
        { q: "△ABC の重心を G、辺 BC の中点を M とする。AM=15 のとき、AG の長さを求めよ。", card: "centers", fig: geo({ ...T2, M: div(T2.B, T2.C, 1, 1), G: div(T2.A, div(T2.B, T2.C, 1, 1), 2, 1) }, ["△ABC", "AM", "•G"], ["=AG ② -", "=GM ① -"], ["AG:o", "@AG = 10"], { lab: { G: [12, 2], M: [0, -12] } }), talk: ["roku", "中線は、頂点と、向かいの辺のまん中を結ぶ線ですも。3本が集まる点が重心ですも。"],
          steps: [
            { ask: "重心 G は、中線 AM をどんな比に分ける？", pick: ["AG:GM=2:1", "AG:GM=1:1", "AG:GM=1:2"], say: ["G は、AM のまん中ではないよ。", "長いのは、頂点 A に近いほうだよ。"], line: "AG:GM=2:1", go: 1 },
            { ask: "AG は、AM を3つに分けたうちの2つ分だよ。", fill: "$AG=15×2/3=$[10]", tip: "15 を 3 で割って、2をかけよう。", go: 2 }],
          build: [
            { ask: "AG を求める式を作ろう。", kind: "calc", lead: "AG=", ans: "15×2/3", parts: ["15", "×2/3", "×1/3", "×1/2", "×3/2"], tip: "AG:GM=2:1 だから、AG は全体の3つ分のうち、いくつ分？", line: "$AG=15×2/3$", go: 1 },
            { ask: "計算しよう。", fill: "AG = [10]", tip: "15 を 3 で割って、2をかけよう。", go: 2 }],
          write: [{ ask: "AG の長さを入れよう。", fill: "AG = [10]", tip: "重心は、中線を頂点のほうから 2:1 に分けるよ。", go: 2 }],
          why: "重心は中線を頂点のほうから 2:1 に分ける。$AG=15×2/3=10$。" },
        { q: "点 O は △ABC の外心である。∠OAB=30°、∠OBC=25° のとき、∠OCA の大きさを求めよ。", card: "centers", fig: geo({ ...byAngle(55, 60), O: round(...["A", "B", "C"].map(k => byAngle(55, 60)[k]))[0] }, ["△ABC", "OA", "OB", "OC", "•O", "∠OAB 30° 13", "∠OBC 25° 20", "∠OCA ？ 13"], ["∠OBA 30° 15", "∠OCB 25° 20"], ["!∠OCA", "∠OCA 35° 13"], { lab: { O: [12, 9] } }), talk: ["mio", "外心から3つの頂点までの距離は、どれも同じ。だから、二等辺三角形が3つできるよ。"],
          steps: [
            { ask: "OA=OB=OC だから、等しい角があるね。", fill: "∠OBA = [30]°、∠OCB = [25]°", tip: "二等辺三角形では、底にある2つの角が等しいよ。", go: 1 },
            { ask: "∠OCA=∠OAC=$x$ とすると、三角形の内角の和は？", pick: ["$2(30+25+x)=180$", "$30+25+x=180$", "$30+25+2x=180$"], say: ["同じ大きさの角が、2つずつあるよ。", "30° と 25° の角も、2つずつあるよ。"], line: "$2(30+25+x)=180$" },
            { ask: "式を解こう。", fill: "∠OCA = [35]°", tip: "両辺を2で割ると、$55+x=90$ だよ。", go: 2 }],
          build: [
            { ask: "∠OCA を $x$ 度として、内角の和の式を作ろう。", kind: "rel", ans: "2(55+x)=180", parts: ["2", "(55+x)", "=180", "=90", "=360", "(25+x)"], tip: "30°、25°、$x$ の角が、それぞれ2つずつあるよ。", line: "$2(55+x)=180$", go: 1 },
            { ask: "$x$ を求めよう。", fill: "∠OCA = [35]°", tip: "両辺を2で割ってみよう。", go: 2 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠OCA = [35]°", tip: "OA=OB=OC だから、二等辺三角形が3つあるよ。内角の和は 180°。", go: 2 }],
          why: "OA=OB=OC なので、30°、25°、$x$ の角が2つずつある。$2(30+25+x)=180$ より $x=35$。" },
        { q: "点 I は △ABC の内心である。∠IBC=24°、∠ICB=31° のとき、∠A の大きさを求めよ。", card: "centers", fig: geo({ ...byAngle(48, 62), I: inner(byAngle(48, 62)) }, ["△ABC", "IB", "IC", "•I", "∠IBC 24° 26", "∠ICB 31° 22", "∠BAC ？"], ["∠IBA 24° 30", "∠ICA 31° 26"], ["!∠BAC", "∠BAC 70°"], { lab: { I: [0, 13] } }),
          steps: [
            { ask: "内心は、何の交点？", pick: ["3つの角の二等分線", "3つの辺の垂直二等分線", "3本の中線"], say: ["それは外心だよ。", "それは重心だよ。"], go: 1 },
            { ask: "BI と CI は、角を半分にしているよ。", fill: "∠B = [48]°、∠C = [62]°", tip: "24° と 31° を、それぞれ2倍しよう。" },
            { ask: "三角形の内角の和は 180°。", fill: "∠A = 180°-48°-62° = [70]°", tip: "48 と 62 を足すと 110 だよ。", go: 2 }],
          build: [
            { ask: "∠B と ∠C を求めよう。", fill: "∠B = [48]°、∠C = [62]°", tip: "内心は、角の二等分線の交点だよ。", go: 1 },
            { ask: "∠A を求める式を作ろう。", kind: "calc", lead: "∠A=", ans: "180-48-62", parts: ["180", "-48", "-62", "-24", "-31", "90"], tip: "3つの角を足すと 180° だよ。", line: "∠A=180°-48°-62°" },
            { ask: "計算しよう。", fill: "∠A = [70]°", tip: "48 と 62 を足すと 110 だよ。", go: 2 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠A = [70]°", tip: "内心は角の二等分線の交点。∠B と ∠C を先に出そう。", go: 2 }],
          why: "内心は角の二等分線の交点なので、∠B=48°、∠C=62°。∠A=180°-48°-62°=70°。" },
        { q: "AB=12、AC=8、BC=15 の △ABC で、∠A の二等分線と辺 BC の交点を D とする。DC の長さを求めよ。", card: "bisector", fig: geo(cut(T3, 3, 2), ["△ABC", "AD:o", "=AB 12", "=AC 8", "=DC ？ -"], ["=BD ③ -", "!=DC", "=DC ② -"], ["DC:o", "@DC = 6"]),
          steps: [
            { ask: "BD:DC と等しい比は？", pick: ["AB:AC", "AC:AB", "AB:BC"], say: ["順番が逆だよ。BD は AB のほう、DC は AC のほうだね。", "使うのは、角 A をはさむ2つの辺だよ。"], line: "BD:DC=AB:AC=12:8" },
            { ask: "いちばん簡単な整数の比にしよう。", fill: "BD:DC = [3]:[2]", tip: "12 と 8 を、同じ数 4 で割ろう。", go: 1 },
            { ask: "BC=15 のうち、DC の分は？", pick: ["$15×2/5$", "$15×3/5$", "$15×2/3$"], say: ["それは BD の長さだよ。", "全体は $3+2$ で、5つ分だよ。"] },
            { ask: "計算しよう。", fill: "DC = [6]", tip: "15 を 5 で割って、2をかけよう。", go: 2 }],
          build: [
            { ask: "DC を求める式を作ろう。", kind: "calc", lead: "DC=", ans: "15×2/5", parts: ["15", "×2/5", "×3/5", "×2/3", "12"], tip: "BD:DC=12:8=3:2。DC は、5つ分のうちの2つ分だよ。", line: "$DC=15×2/5$", go: 1 },
            { ask: "計算しよう。", fill: "DC = [6]", tip: "15 を 5 で割って、2をかけよう。", go: 2 }],
          write: [{ ask: "DC の長さを入れよう。", fill: "DC = [6]", tip: "BD:DC=AB:AC を使おう。求めるのは DC のほうだよ。", go: 2 }],
          why: "BD:DC=AB:AC=12:8=3:2。$DC=15×2/5=6$。" },
        { q: "AB=8、AC=6、BC=7 の △ABC の内心を I、直線 AI と辺 BC の交点を D とする。AI:ID を求めよ。", card: "bisector", fig: geo({ ...cut(T4, 4, 3), I: inner(T4) }, ["△ABC", "AD", "BI", "•I", "=AB 8", "=AC 6"], ["=BD 4 -", "=DC 3 -"], ["BI:o", "=AI ② -", "=ID ①"], { lab: { I: [12, 5], D: [0, -13] } }), talk: ["ao", "二等分線の比を、2回使うんだね。1回目で BD を出して、次は小さい三角形 ABD だ！"],
          steps: [
            { ask: "まず BD。BD:DC=AB:AC=8:6=4:3 だよ。", fill: "$BD=7×4/7=$[4]", tip: "BC=7 を 4:3 に分けよう。", go: 1 },
            { ask: "△ABD で、BI は ∠B の二等分線。AI:ID と等しい比は？", pick: ["BA:BD", "BD:BA", "BA:BC"], say: ["順番が逆だよ。AI は BA のほう、ID は BD のほうだね。", "いま見ているのは △ABD。辺は BD だよ。"], line: "AI:ID=BA:BD=8:4" },
            { ask: "いちばん簡単な整数の比にしよう。", fill: "AI:ID = [2]:[1]", tip: "8 と 4 を、4 で割ろう。", go: 2 }],
          build: [
            { ask: "BD を求める式を作ろう。", kind: "calc", lead: "BD=", ans: "7×4/7", parts: ["7", "×4/7", "×3/7", "×4/3", "8"], tip: "BD:DC=8:6=4:3 だよ。", line: "$BD=7×4/7=4$", go: 1 },
            { ask: "△ABD で、もう一度二等分線の比を使おう。", fill: "AI:ID = [2]:[1]", tip: "AI:ID=BA:BD=8:4 だよ。", go: 2 }],
          write: [
            { ask: "先に BD の長さを求めよう。", fill: "BD = [4]", tip: "BD:DC=AB:AC だよ。", line: "BD=4", go: 1 },
            { ask: "AI:ID を、いちばん簡単な整数の比で答えよう。", fill: "AI:ID = [2]:[1]", tip: "△ABD で、BI は ∠B の二等分線だよ。", go: 2 }],
          why: "BD:DC=8:6=4:3 より BD=4。△ABD で BI は ∠B の二等分線なので、AI:ID=BA:BD=8:4=2:1。" }
      ],
      real: { q: "3本の道を辺とする三角形の広場がある。3本の道すべてから等しい距離にある点に、やぐらを立てたい。どの点を選べばよいか。", card: "centers", fig: old(0), talk: ["ao", "やぐらをかついで待ってるよ！ 3本の道から同じ遠さの点は、どれ？"],
        steps: [
          { ask: "いま等しくしたいのは、どこまでの距離？", pick: ["3つの辺まで", "3つの頂点まで", "3つの辺の中点まで"], say: ["道は三角形の「辺」だよ。角の先ではないね。", "道のまん中だけでなく、道そのものからの距離だよ。"] },
          { ask: "3つの辺から等しい距離にある点は？", pick: ["内心", "外心", "重心", "垂心"], say: ["外心から等しいのは、3つの頂点までの距離だよ。", "重心は中線の交点。辺までの距離は、ふつうばらばらだよ。", "垂心は垂線の交点。辺までの距離は、ふつうばらばらだよ。"] },
          { ask: "内心は、どうやって見つける？", pick: ["角の二等分線を引いて交わらせる", "辺の垂直二等分線を引いて交わらせる", "頂点と辺の中点を結んで交わらせる"], say: ["それで見つかるのは外心だよ。", "それで見つかるのは重心だよ。"], go: 1 }],
        build: [
          { ask: "3つの辺から等しい距離にある点は？", pick: ["内心", "外心", "重心", "垂心"], say: ["外心から等しいのは、3つの頂点までの距離だよ。", "重心は中線の交点だよ。", "垂心は垂線の交点だよ。"] },
          { ask: "その点は、何を引いて見つける？", pick: ["3つの角の二等分線", "3つの辺の垂直二等分線", "3本の中線", "頂点から辺への3本の垂線"], say: ["それは外心だよ。", "それは重心だよ。", "それは垂心だよ。"], go: 1 }],
        write: [
          { ask: "選ぶ点と、見つけ方の組み合わせは？", pick: ["内心（角の二等分線の交点）", "外心（辺の垂直二等分線の交点）", "重心（中線の交点）", "内心（中線の交点）"], say: ["外心から等しいのは、3つの頂点までの距離だよ。", "重心から辺までの距離は、ふつうばらばらだよ。", "点の名前は合っているよ。見つけ方が、ちがう点のものだね。"], go: 1 }],
        why: "3つの辺から等しい距離にあるのは内心。角の二等分線の交点で、その距離が内接円の半径になる。外心は、3つの頂点から等しい点。" }
    },

    "5-1": {
      demo: { q: "△ABC の辺 BC、CA、AB 上に点 D、E、F があり、AD、BE、CF が1点で交わる。AF:FB=3:2、BD:DC=1:2 のとき、CE:EA を求めよ。", fig: geo(ceva(3, 2, 1, 2), [...CEVA, "=AF ③", "=FB ②", "=BD ①", "=DC ②"], ["AF:o", "FB:o", "BD:o", "DC:o", "CE:o", "EA:o"], ["=CE ④", "=EA ③"], { lab: LC }), talk: [
        ["mio", "3本の線が1点で交わっているね。こういうときは、チェバの定理が使えるよ。"],
        [1, "mio", "A→F→B→D→C→E→A と、三角形を1周する。$AF/FB×BD/DC×CE/EA=1$ だよ。"],
        [2, "mio", "$3/2×1/2×CE/EA=1$ だから $CE/EA=4/3$。CE:EA=4:3 だね。", "smile"]] },
      set: [
        { q: "図で、AD、BE、CF は1点で交わり、F は辺 AB の中点である。BD:DC=3:2 のとき、CE:EA を求めよ。", card: "ceva", fig: geo(ceva(1, 1, 3, 2), [...CEVA, "=AF ①", "=FB ①", "=BD ③", "=DC ②"], ["CE:o", "EA:o"], ["=CE ②", "=EA ③"], { lab: LC }),
          steps: [
            { ask: "チェバの定理の式は？", pick: ["$AF/FB×BD/DC×CE/EA=1$", "$AF/FB×DC/BD×CE/EA=1$", "$AF/FB+BD/DC+CE/EA=1$"], say: ["A→F→B→D→C→E→A の順に、1周しよう。", "足すのではなく、かけるよ。"], go: 1 },
            { ask: "$3/2$ に何をかけると 1 になる？", pick: ["$2/3$", "$3/2$", "$-3/2$"], say: ["$3/2×3/2$ は $9/4$ になるよ。", "長さの比なので、マイナスにはならないよ。"], line: "$CE/EA=2/3$" },
            { ask: "比で答えよう。", fill: "CE:EA = [2]:[3]", tip: "$CE/EA=2/3$ は、CE が2、EA が3という意味だよ。", go: 2 }],
          build: [
            { ask: "$CE/EA$ を $x$ として、式を作ろう。", kind: "rel", ans: "3/2×x=1", parts: ["3/2", "2/3", "×x", "=1", "=0", "+x"], tip: "$AF/FB=1$、$BD/DC=3/2$ だよ。", line: "$3/2×x=1$", go: 1 },
            { ask: "比で答えよう。", fill: "CE:EA = [2]:[3]", tip: "$x=2/3$ だから、CE が2、EA が3だよ。", go: 2 }],
          write: [{ ask: "いちばん簡単な整数の比で答えよう。", fill: "CE:EA = [2]:[3]", tip: "チェバの定理。中点だから $AF/FB=1$ だよ。", go: 2 }],
          why: "$AF/FB×BD/DC×CE/EA=1$ に入れて $1×3/2×CE/EA=1$。$CE/EA=2/3$ なので、CE:EA=2:3。" },
        { q: "図で、AD、BE、CF は1点で交わる。AF:FB=2:5、BD:DC=3:4 のとき、CE:EA を求めよ。", card: "ceva", fig: geo(ceva(2, 5, 3, 4), [...CEVA, "=AF ②", "=FB ⑤", "=BD ③", "=DC ④"], ["CE:o", "EA:o"], ["=CE ⑩", "=EA ③"], { lab: LC }), talk: ["roku", "ぐるっと1周ですも。出発は A、着くのも A ですも。"],
          steps: [
            { ask: "比を式に入れると？", pick: ["$2/5×3/4×CE/EA=1$", "$5/2×3/4×CE/EA=1$", "$2/5×4/3×CE/EA=1$"], say: ["AF:FB=2:5 だから $AF/FB=2/5$ だよ。", "BD:DC=3:4 だから $BD/DC=3/4$ だよ。"], line: "$2/5×3/4×CE/EA=1$", go: 1 },
            { ask: "分かっている2つをかけて、約分しよう。", fill: "$2/5×3/4=$[3/10]", keys: ["/"], tip: "$6/20$ を、2で約分しよう。", line: "$3/10×CE/EA=1$" },
            { ask: "比で答えよう。", fill: "CE:EA = [10]:[3]", tip: "$3/10$ に何をかけると 1 になる？ 分子と分母を入れかえた数だよ。", go: 2 }],
          build: [
            { ask: "$CE/EA$ を $x$ として、式を作ろう。", kind: "rel", ans: "2/5×3/4×x=1", parts: ["2/5", "5/2", "×3/4", "×4/3", "×x", "=1"], tip: "分子と分母は、1周する順番どおりにならべよう。", line: "$2/5×3/4×x=1$", go: 1 },
            { ask: "比で答えよう。", fill: "CE:EA = [10]:[3]", tip: "$3/10×x=1$ になるよ。", go: 2 }],
          write: [{ ask: "いちばん簡単な整数の比で答えよう。", fill: "CE:EA = [10]:[3]", tip: "$2/5×3/4×CE/EA=1$ だよ。", go: 2 }],
          why: "$2/5×3/4×CE/EA=1$ より $3/10×CE/EA=1$。$CE/EA=10/3$ なので、CE:EA=10:3。" },
        { q: "図で、AD、BE、CF は1点で交わる。AF:FB=4:3、CE:EA=1:2 のとき、BD:DC を求めよ。", card: "ceva", fig: geo(ceva(4, 3, 3, 2), [...CEVA, "=AF ④", "=FB ③", "=CE ①", "=EA ②"], ["BD:o", "DC:o"], ["=BD ③", "=DC ②"], { lab: LC }),
          steps: [
            { ask: "分からないのは、どの部分？", pick: ["$BD/DC$", "$CE/EA$", "$AF/FB$"], say: ["CE:EA=1:2 と分かっているよ。", "AF:FB=4:3 と分かっているよ。"], line: "$4/3×BD/DC×1/2=1$", go: 1 },
            { ask: "分かっている2つをかけて、約分しよう。", fill: "$4/3×1/2=$[2/3]", keys: ["/"], tip: "$4/6$ を、2で約分しよう。", line: "$2/3×BD/DC=1$" },
            { ask: "比で答えよう。", fill: "BD:DC = [3]:[2]", tip: "$2/3$ の分子と分母を入れかえた数だよ。", go: 2 }],
          build: [
            { ask: "$BD/DC$ を $x$ として、式を作ろう。", kind: "rel", ans: "4/3×x×1/2=1", parts: ["4/3", "3/4", "×x", "×1/2", "×2", "=1"], tip: "AF:FB=4:3、CE:EA=1:2 を、そのままの順で分数にしよう。", line: "$4/3×x×1/2=1$", go: 1 },
            { ask: "比で答えよう。", fill: "BD:DC = [3]:[2]", tip: "$2/3×x=1$ になるよ。", go: 2 }],
          write: [{ ask: "いちばん簡単な整数の比で答えよう。", fill: "BD:DC = [3]:[2]", tip: "$4/3×BD/DC×1/2=1$ だよ。", go: 2 }],
          why: "$4/3×BD/DC×1/2=1$ より $2/3×BD/DC=1$。$BD/DC=3/2$ なので、BD:DC=3:2。" },
        { q: "直線が、△ABC の辺 AB、CA と点 F、E で交わり、辺 BC の延長と点 D で交わる。AF:FB=3:2、BD:DC=5:3 のとき、CE:EA を求めよ。", card: "menelaus", fig: geo(mene(3, 2, 2, 3), [...MENE, "=AF ③", "=FB ②"], ["BD:o"], ["=CE ② -", "=EA ⑤"], { lab: LM }), talk: ["mio", "今度は1本の直線が、三角形を横切る形。メネラウスの定理だよ。式の形は、チェバの定理と同じなんだ。"],
          steps: [
            { ask: "BD は、どこからどこまで？", pick: ["B から、C を通りこして D まで", "B から C まで", "C から D まで"], say: ["それは BC。D は、辺の外にあるよ。", "それは DC だよ。"], go: 1 },
            { ask: "メネラウスの定理に入れると？", pick: ["$3/2×5/3×CE/EA=1$", "$3/2×3/5×CE/EA=1$", "$2/3×5/3×CE/EA=1$"], say: ["BD:DC=5:3 だから $BD/DC=5/3$ だよ。", "AF:FB=3:2 だから $AF/FB=3/2$ だよ。"], line: "$3/2×5/3×CE/EA=1$" },
            { ask: "$3/2×5/3=5/2$ だから、比は？", fill: "CE:EA = [2]:[5]", tip: "$5/2×CE/EA=1$ だよ。", go: 2 }],
          build: [
            { ask: "$CE/EA$ を $x$ として、式を作ろう。", kind: "rel", ans: "3/2×5/3×x=1", parts: ["3/2", "2/3", "×5/3", "×3/5", "×x", "=1"], tip: "A→F→B→D→C→E→A の順だよ。", line: "$3/2×5/3×x=1$", go: 1 },
            { ask: "比で答えよう。", fill: "CE:EA = [2]:[5]", tip: "$5/2×x=1$ になるよ。", go: 2 }],
          write: [{ ask: "いちばん簡単な整数の比で答えよう。", fill: "CE:EA = [2]:[5]", tip: "$3/2×5/3×CE/EA=1$ だよ。", go: 2 }],
          why: "メネラウスの定理より $3/2×5/3×CE/EA=1$。$5/2×CE/EA=1$ なので、CE:EA=2:5。" },
        { q: "直線が、△ABC の辺 AB、CA と点 F、E で交わり、辺 BC の延長と点 D で交わる。AF:FB=2:3、BC:CD=3:2 のとき、CE:EA を求めよ。", card: "menelaus", fig: geo(mene(2, 3, 3, 2), [...MENE, "=AF ②", "=FB ③", "=BC ③", "=CD ②"], ["BD:o"], ["=CE ③ -", "=EA ⑤"], { lab: { ...LM, C: [-1, 13] } }), talk: ["ao", "あれ？ 書いてある比が BD:DC じゃなくて、BC:CD だ。このまま入れたら、だめだよね。"],
          steps: [
            { ask: "まず BD:DC に直そう。BD=BC+CD だよ。", fill: "BD:DC = [5]:[2]", tip: "BC が3、CD が2なら、BD は $3+2$ だね。", go: 1 },
            { ask: "メネラウスの定理に入れると？", pick: ["$2/3×5/2×CE/EA=1$", "$2/3×3/2×CE/EA=1$", "$3/2×5/2×CE/EA=1$"], say: ["$3/2$ は $BC/CD$。使うのは $BD/DC$ だよ。", "AF:FB=2:3 だから $AF/FB=2/3$ だよ。"], line: "$2/3×5/2×CE/EA=1$" },
            { ask: "$2/3×5/2=5/3$ だから、比は？", fill: "CE:EA = [3]:[5]", tip: "$5/3×CE/EA=1$ だよ。", go: 2 }],
          build: [
            { ask: "BD:DC に直そう。", fill: "BD:DC = [5]:[2]", tip: "BD は、BC と CD を合わせた長さだよ。", go: 1 },
            { ask: "$CE/EA$ を $x$ として、式を作ろう。", kind: "rel", ans: "2/3×5/2×x=1", parts: ["2/3", "×3/2", "×5/2", "×x", "=1"], tip: "$BD/DC=5/2$ を使おう。" },
            { ask: "比で答えよう。", fill: "CE:EA = [3]:[5]", tip: "$5/3×x=1$ になるよ。", go: 2 }],
          write: [{ ask: "いちばん簡単な整数の比で答えよう。", fill: "CE:EA = [3]:[5]", tip: "式に入れるのは BD:DC。BD=BC+CD で直してから使おう。", go: 2 }],
          why: "BD=BC+CD なので BD:DC=5:2。$2/3×5/2×CE/EA=1$ より $CE/EA=3/5$。CE:EA=3:5。" }
      ],
      real: { q: "天幕の三角形 ABC で、AF:FB=2:3、BD:DC=2:1 となる点 F、D に綱を留めた。3本目の綱 BE も同じ点で交わるように、長さ 14 m の辺 CA 上に点 E をとる。CE の長さを求めよ。", card: "ceva", fig: old(1), talk: ["mio", "地面の長さは測ってある。CA は14m。E をどこに留めるか、比で考えてみて。"],
        steps: [
          { ask: "3本が1点で交わるための式は？", pick: ["$2/3×2/1×CE/EA=1$", "$3/2×2/1×CE/EA=1$", "$2/3×1/2×CE/EA=1$"], say: ["AF:FB=2:3 だから $AF/FB=2/3$ だよ。", "BD:DC=2:1 だから $BD/DC=2/1$ だよ。"] },
          { ask: "$4/3×CE/EA=1$ だから、比は？", fill: "CE:EA = [3]:[4]", tip: "$4/3$ の分子と分母を入れかえた数が $CE/EA$ だよ。", line: "CE:EA=3:4" },
          { ask: "CA=14 m を 3:4 に分けると、CE は？", pick: ["6 m", "8 m", "7 m", "10.5 m"], say: ["それは EA の長さだよ。", "3:4 だから、まん中ではないよ。", "$14×3/4$ ではなく、全体を $3+4$ に分けるよ。"], go: 1 }],
        build: [
          { ask: "$CE/EA$ を $x$ として、式を立てよう。", kind: "rel", ans: "2/3×2×x=1", parts: ["2/3", "3/2", "×2", "×1/2", "×x", "=1"], tip: "$AF/FB=2/3$、$BD/DC=2$ だよ。", line: "$2/3×2×x=1$" },
          { ask: "比を出して、CA=14 を分けよう。", fill: "CE:EA = [3]:[4]、CE = [6] m", tip: "$4/3×x=1$ だよ。CE は、7つ分のうちの3つ分。", go: 1 }],
        write: [
          { ask: "$CE/EA$ を $x$ として、チェバの定理の式を立てよう。", kind: "rel", ans: "2/3×2×x=1", keys: ["x", "×", "/", "=", "(", ")"], tip: "$AF/FB×BD/DC×x=1$ だよ。", line: "$2/3×2×x=1$" },
          { ask: "CE の長さは？", fill: "CE = [6] m", tip: "$x=3/4$ だから CE:EA=3:4。CA=14 を分けよう。", go: 1 }],
        why: "$2/3×2/1×CE/EA=1$ より CE:EA=3:4。$CE=14×3/7=6$ m。" }
    },

    "5-2": {
      demo: { q: "四角形 ABCD は円に内接している。∠A=75°、∠D=112° のとき、∠B と ∠C の大きさを求めよ。", fig: (() => { const p = ring({ A: 130, B: 264, C: 354, D: 54 }); return geo(p, ["○o 1", "△ABCD", "∠DAB 75°", "∠ADC 112°"], ["∠DCB 105°"], ["∠ABC 68°"], { pad: 14 }); })(), talk: [
        ["mio", "4つの頂点が、同じ円の上にあるね。向かい合う角を足すと、いつも 180° になるんだよ。"],
        [1, "mio", "∠A の向かいは ∠C。∠C=180°-75°=105° だね。"],
        [2, "mio", "∠D の向かいは ∠B。∠B=180°-112°=68°。向かいどうしを組にするのがこつだよ。", "smile"]] },
      set: [
        { q: "3点 A、B、P は、点 O を中心とする円の周上にある。∠AOB=136° のとき、∠APB の大きさを求めよ。ただし、∠APB は小さいほうの弧 AB に対する円周角とする。", card: "j-circ", fig: geo({ ...ring({ A: 202, B: 338, P: 80 }), O: [0, 0] }, ["○o 1", "OA", "OB", "PA", "PB", "•O", "∠AOB 136° 12", "∠APB ？ 10"], ["!∠APB", "∠APB 68° 10"], { pad: 14, lab: { O: [13, 7] } }), talk: ["roku", "中学校で出た、円周角ですも。ひさしぶりの再会ですも。"],
          steps: [
            { ask: "円周角は、中心角の何倍？", pick: ["$1/2$ 倍", "2 倍", "同じ"], say: ["大きいのは、中心角のほうだよ。", "等しいのは、同じ弧に対する円周角どうしだよ。"], line: "∠APB=∠AOB×$1/2$" },
            { ask: "計算しよう。", fill: "∠APB = [68]°", tip: "136 を 2 で割ろう。", go: 1 }],
          build: [
            { ask: "∠APB を求める式を作ろう。", kind: "calc", lead: "∠APB=", ans: "136×1/2", parts: ["136", "180", "×1/2", "×2", "-136"], tip: "円周角は、中心角の半分だよ。", line: "∠APB=136°×$1/2$" },
            { ask: "計算しよう。", fill: "∠APB = [68]°", tip: "136 を 2 で割ろう。", go: 1 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠APB = [68]°", tip: "円周角は、同じ弧に対する中心角の半分だよ。", go: 1 }],
          why: "円周角は、同じ弧に対する中心角の半分。∠APB=136°÷2=68°。" },
        { q: "四角形 ABCD は円に内接している。∠B=106° のとき、∠D の大きさを求めよ。", card: "inscribedquad", fig: (() => { const p = ring({ A: 170, B: 236, C: 318, D: 66 }); return geo(p, ["○o 1", "△ABCD", "∠ABC 106° 12", "∠ADC ？"], ["!∠ADC", "∠ADC 74°"], { pad: 14 }); })(),
          steps: [
            { ask: "∠B と向かい合う角は？", pick: ["∠D", "∠A", "∠C"], say: ["∠A は、∠B のとなりだよ。", "∠C は、∠B のとなりだよ。"], line: "∠B+∠D=180°" },
            { ask: "計算しよう。", fill: "∠D = 180°-106° = [74]°", tip: "180 から 106 を引こう。", go: 1 }],
          build: [
            { ask: "∠D を求める式を作ろう。", kind: "calc", lead: "∠D=", ans: "180-106", parts: ["180", "360", "-106", "+106", "90"], tip: "向かい合う角の和は 180° だよ。", line: "∠D=180°-106°" },
            { ask: "計算しよう。", fill: "∠D = [74]°", tip: "180 から 106 を引こう。", go: 1 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠D = [74]°", tip: "向かい合う角の和は 180° だよ。", go: 1 }],
          why: "円に内接する四角形の、向かい合う角の和は 180°。∠D=180°-106°=74°。" },
        { q: "四角形 ABCD は円に内接している。辺 BC の延長上に点 E をとる。∠A=78° のとき、∠DCE の大きさを求めよ。", card: "inscribedquad", fig: (() => { const p = ring({ A: 128, B: 214, C: 326, D: 10 }), E = div(p.B, p.C, 1.5, -.5); return geo({ ...p, E }, ["○o 1", "△ABCD", "CE", "∠DAB 78°", "∠DCE ？"], ["∠BCD 102° 12"], ["!∠DCE", "∠DCE 78°"], { pad: 14, lab: { C: [0, -13], E: [11, 0] } }); })(), talk: ["ao", "四角形の外にはみ出した角だ。これも、∠A とつながってるのかな？"],
          steps: [
            { ask: "先に、∠A と向かい合う角を求めよう。", fill: "∠BCD = [102]°", tip: "向かい合う角の和は 180° だよ。", line: "∠BCD=180°-78°=102°", go: 1 },
            { ask: "B、C、E は一直線。∠DCE は？", fill: "∠DCE = 180°-102° = [78]°", tip: "一直線の角は 180° だよ。", line: "∠DCE=180°-102°" , go: 2 },
            { ask: "∠DCE と ∠A の関係は？", pick: ["等しい", "和が 180°", "和が 90°"], say: ["78° と 78° だから、和は 180° ではないね。", "78° と 78° をくらべてみよう。"] }],
          build: [
            { ask: "∠BCD を求める式を作ろう。", kind: "calc", lead: "∠BCD=", ans: "180-78", parts: ["180", "360", "-78", "+78", "90"], tip: "向かい合う角の和は 180° だよ。", line: "∠BCD=180°-78°=102°", go: 1 },
            { ask: "∠DCE を求めよう。", fill: "∠DCE = [78]°", tip: "B、C、E は一直線。180° から引こう。", go: 2 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠DCE = [78]°", tip: "∠A と向かい合う ∠BCD を先に出して、一直線の 180° から引こう。", go: 2 }],
          why: "∠BCD=180°-78°=102°、∠DCE=180°-102°=78°。外がわの角は、その内角の向かいの角 ∠A と等しくなる。" },
        { q: "△ABC の内接円が、辺 BC、CA、AB と、それぞれ点 P、Q、R で接している。AB=9、BC=8、CA=7 のとき、AR の長さを求めよ。", card: "tangentlen", fig: geo({ ...TT, P: TP, Q: TQ, R: TR, o: I5 }, ["△ABC", "○o " + len(I5, TP), "•P", "•Q", "•R"], ["=AR x", "=AQ x", "=BR 9-x", "=CQ 7-x", "=BP 9-x", "=CP 7-x"], ["AR:o", "@x = 4"], { pad: 21, lab: { P: [0, 11], Q: [-11, -6], R: [11, -7] } }), talk: ["mio", "円の外の1点から引いた2本の接線は、長さが同じ。頂点 A、B、C のそれぞれで使えるよ。"],
          steps: [
            { ask: "AR=$x$ とする。AR と同じ長さは？", pick: ["AQ", "BR", "CQ"], say: ["B から引いた接線の長さは、A からとは別だよ。", "C から引いた接線の長さだよ。"], line: "AR=AQ=$x$" },
            { ask: "BP と CP を、$x$ の式で表そう。", fill: "BP=BR=9-[x]、CP=CQ=7-[x]", tip: "AB=9 から AR を引くと BR だね。", go: 1 },
            { ask: "BC=8 だから、式は？", pick: ["$(9-x)+(7-x)=8$", "$(9-x)-(7-x)=8$", "$x+x=8$"], say: ["BC は、BP と CP を合わせた長さだよ。", "BC の上にあるのは、B と C から引いた接線だよ。"], line: "$16-2x=8$" },
            { ask: "解こう。", fill: "AR = [4]", tip: "$2x=8$ になるよ。", go: 2 }],
          build: [
            { ask: "AR=$x$ として、BC の長さの式を作ろう。", kind: "rel", ans: "(9-x)+(7-x)=8", parts: ["(9-x)", "+(7-x)", "-(7-x)", "+x", "=8", "=16"], tip: "BP=9-$x$、CP=7-$x$ だよ。", line: "$(9-x)+(7-x)=8$", go: 1 },
            { ask: "解こう。", fill: "AR = [4]", tip: "$16-2x=8$ だよ。", go: 2 }],
          write: [{ ask: "AR の長さを入れよう。", fill: "AR = [4]", tip: "AR=AQ=$x$ とすると、BP=9-$x$、CP=7-$x$ だよ。", go: 2 }],
          why: "AR=AQ=$x$ とすると、BP=9-$x$、CP=7-$x$。$(9-x)+(7-x)=8$ より $x=4$。" },
        { q: "△ABC は円に内接し、直線 AT は点 A で円に接している。∠BAT=64°、∠ABC=70° のとき、∠BAC の大きさを求めよ。", card: "tanchord", fig: geo(tan, ["○o 1", "sT", "△ABC", "•A", "∠TAB 64° 22", "∠ABC 70° 13", "∠BAC ？ 30"], ["∠ACB 64° 14"], ["!∠BAC", "∠BAC 46° 30"], { pad: 13, lab: { A: [0, -11], T: [6, -11] } }), talk: ["roku", "接線と弦の間の角は、遠くの円周角とふたごですも。"],
          steps: [
            { ask: "∠BAT と等しい角は？", pick: ["∠ACB", "∠ABC", "∠BAC"], say: ["弦 AB の向こうにある円周角をさがそう。", "∠BAC は、弦 BC に対する円周角だよ。"], line: "∠ACB=∠BAT=64°", go: 1 },
            { ask: "三角形の内角の和は 180°。", fill: "∠BAC = 180°-70°-64° = [46]°", tip: "70 と 64 を足すと 134 だよ。", go: 2 }],
          build: [
            { ask: "接弦定理で、∠ACB を求めよう。", fill: "∠ACB = [64]°", tip: "接線と弦 AB の間の角と等しいよ。", go: 1 },
            { ask: "∠BAC を求める式を作ろう。", kind: "calc", lead: "∠BAC=", ans: "180-70-64", parts: ["180", "90", "-70", "-64", "+64", "+70"], tip: "三角形の内角の和を使おう。", line: "∠BAC=180°-70°-64°" },
            { ask: "計算しよう。", fill: "∠BAC = [46]°", tip: "70 と 64 を足すと 134 だよ。", go: 2 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "∠BAC = [46]°", tip: "接弦定理で ∠ACB が分かるよ。あとは内角の和だね。", go: 2 }],
          why: "接弦定理より ∠ACB=∠BAT=64°。内角の和から ∠BAC=180°-70°-64°=46°。" }
      ],
      real: { q: "4本の柱 A、B、C、D が、同じ円の周上にこの順でならぶようにしたい。∠A=85°、∠B=100° のとき、∠C の大きさを求めよ。", card: "inscribedquad", fig: old(2), talk: ["ao", "柱をかかえて準備OK！ C での角が何度になるところに立てればいい？"],
        steps: [
          { ask: "∠C を求めるのに使う角は？", pick: ["∠A", "∠B", "∠A と ∠B の両方"], say: ["∠B の向かいは、∠D だよ。", "使うのは、向かい合う1つだけだよ。"] },
          { ask: "式を立てよう。", pick: ["85°+∠C=180°", "100°+∠C=180°", "85°+∠C=360°"], say: ["100° は ∠B。C のとなりの角だよ。", "360° は、4つの角を全部足したときだよ。"], line: "85°+∠C=180°" },
          { ask: "計算しよう。", fill: "∠C = [95]°", tip: "180 から 85 を引こう。", go: 1 }],
        build: [
          { ask: "∠C を求める式を作ろう。", kind: "calc", lead: "∠C=", ans: "180-85", parts: ["180", "360", "-85", "-100", "+85"], tip: "∠C と向かい合う角は、どれかな？", line: "∠C=180°-85°" },
          { ask: "計算しよう。", fill: "∠C = [95]°", tip: "180 から 85 を引こう。", go: 1 }],
        write: [
          { ask: "∠C を求める式を書こう。（° は付けなくてよい）", kind: "calc", ans: "180-85", keys: ["+", "-", "×", "/", "(", ")"], pre: "∠C=", tip: "∠C と向かい合う角は、どれかな？", line: "∠C=180°-85°" },
          { ask: "計算しよう。", fill: "∠C = [95]°", tip: "180 から 85 を引こう。", go: 1 }],
        why: "4点が同じ円の上にあるのは、向かい合う角の和が 180° のとき。∠C の向かいは ∠A なので、180°-85°=95°。" }
    },

    "5-3": {
      demo: { q: "円の2つの弦 AB、CD が点 P で交わっている。PA=4、PB=6、PC=3 のとき、PD の長さを求めよ。", fig: power(cross(4, 6, 3, 8, 65), ["AB", "CD", "•P", "=PA 4", "=PB 6 -", "=PC 3 -", "=PD ？"], ["PA:o", "PB:o"], ["!=PD", "=PD 8"], { pad: 14, lab: { P: [11, -9] } }), talk: [
        ["mio", "円の中で、2本の弦が交わっているね。P からの長さのかけ算が、いつも等しくなるんだよ。"],
        [1, "mio", "$PA×PB=4×6=24$。もう1本も、かけると 24 になるはず。"],
        [2, "mio", "$3×PD=24$ だから、PD=8。これが方べきの定理だよ。", "smile"]] },
      set: [
        { q: "円の2つの弦 AB、CD が点 P で交わっている。PA=5、PB=8、PC=4 のとき、PD の長さを求めよ。", card: "power", fig: power(cross(5, 8, 4, 10, 70), ["AB", "CD", "•P", "=PA 5", "=PB 8 -", "=PC 4 -", "=PD ？"], ["PA:o", "PB:o"], ["!=PD", "=PD 10"], { pad: 14, lab: { P: [11, -9] } }),
          steps: [
            { ask: "方べきの定理の式は？", pick: ["PA×PB=PC×PD", "PA+PB=PC+PD", "PA×PC=PB×PD"], say: ["足し算ではなく、かけ算だよ。", "同じ直線の上にある2つを、組にしよう。"], line: "$5×8=4×PD$", go: 1 },
            { ask: "計算しよう。", fill: "$40=4×PD$ より、PD = [10]", tip: "40 を 4 で割ろう。", go: 2 }],
          build: [
            { ask: "PD を $x$ として、式を作ろう。", kind: "rel", ans: "5×8=4×x", parts: ["5", "×8", "×4", "=4", "=8", "×x", "+x"], tip: "同じ弦の上の2つを、かけ算にしよう。", line: "$5×8=4x$", go: 1 },
            { ask: "解こう。", fill: "PD = [10]", tip: "$40=4x$ だよ。", go: 2 }],
          write: [{ ask: "PD の長さを入れよう。", fill: "PD = [10]", tip: "PA×PB=PC×PD だよ。", go: 2 }],
          why: "$PA×PB=PC×PD$ より $5×8=4×PD$。PD=10。" },
        { q: "円の外の点 P を通る2直線が、円とそれぞれ A、B と C、D で交わっている。PA=4、PB=10、PC=5 のとき、PD の長さを求めよ。", card: "power", fig: power(fan(4, 10, 5, 8, 40), ["PB", "PD", "•P", "=PA 4", "=PC 5"], ["PB:o"], ["PD:o", "@PD = 8"], { pad: 15, lab: { A: [-8, 11], B: [4, 12], C: [-5, -12], D: [8, -11] } }), talk: ["ao", "今度は P が円の外だ。でも、使う式は同じなんだって！"],
          steps: [
            { ask: "PB は、どこからどこまでの長さ？", pick: ["P から B まで", "A から B まで", "P から A まで"], say: ["それは AB。方べきの定理では、どれも P から測るよ。", "それは PA だよ。"], line: "$4×10=5×PD$", go: 1 },
            { ask: "計算しよう。", fill: "$40=5×PD$ より、PD = [8]", tip: "40 を 5 で割ろう。", go: 2 }],
          build: [
            { ask: "PD を $x$ として、式を作ろう。", kind: "rel", ans: "4×10=5×x", parts: ["4", "×10", "×6", "=5", "×x", "+x"], tip: "PA×PB=PC×PD。どれも P からの長さだよ。", line: "$4×10=5x$", go: 1 },
            { ask: "解こう。", fill: "PD = [8]", tip: "$40=5x$ だよ。", go: 2 }],
          write: [{ ask: "PD の長さを入れよう。", fill: "PD = [8]", tip: "P が外にあっても、PA×PB=PC×PD だよ。", go: 2 }],
          why: "P が円の外にあっても $PA×PB=PC×PD$。$4×10=5×PD$ より PD=8。" },
        { q: "円の外の点 P を通る2直線が、円とそれぞれ A、B と C、D で交わっている。PA=5、AB=7、PC=4 のとき、PD の長さを求めよ。", card: "power", fig: power(fan(5, 12, 4, 15, 34), ["PB", "PD", "•P", "=PA 5", "=AB 7 -", "=PC 4"], ["PB:o"], ["PD:o", "@PD = 15"], { pad: 15, lab: { A: [-9, 9], B: [0, 12], C: [10, -10], D: [9, -9] } }), talk: ["mio", "書いてある長さに気をつけて。AB は、P から測った長さではないよ。"],
          steps: [
            { ask: "PB を求めよう。", fill: "$PB=PA+AB=$[12]", tip: "5 と 7 を足そう。", line: "$PB=5+7=12$", go: 1 },
            { ask: "方べきの定理に入れると？", pick: ["$5×12=4×PD$", "$5×7=4×PD$", "$5×12=4+PD$"], say: ["7 は AB の長さ。P からの長さを使おう。", "右がわも、かけ算だよ。"], line: "$5×12=4×PD$" },
            { ask: "計算しよう。", fill: "PD = [15]", tip: "60 を 4 で割ろう。", go: 2 }],
          build: [
            { ask: "PD を $x$ として、式を作ろう。", kind: "rel", ans: "5×12=4×x", parts: ["5", "×7", "×12", "=4", "=7", "×x", "+x"], tip: "PB=PA+AB だよ。", line: "$5×12=4x$", go: 1 },
            { ask: "解こう。", fill: "PD = [15]", tip: "$60=4x$ だよ。", go: 2 }],
          write: [{ ask: "PD の長さを入れよう。", fill: "PD = [15]", tip: "使うのは P からの長さ。PB=PA+AB を先に出そう。", go: 2 }],
          why: "$PB=5+7=12$。$PA×PB=PC×PD$ より $5×12=4×PD$、PD=15。" },
        { q: "円の外の点 P から引いた接線の接点を T、P を通る直線と円の交点を A、B とする。PA=3、PB=12 のとき、PT の長さを求めよ。", card: "powertan", fig: power(touch(3, 12, 5), ["PB", "PT", "•P", "•T", "=PA 3", "=PT ？"], ["PB:o"], ["!=PT", "PT:o", "=PT 6"], { pad: 15, lab: { A: [3, -12], B: [10, -9], T: [-9, 9], P: [-10, -5] } }), talk: ["mio", "接線では、2つの交点が重なって1つになった、と考えるよ。だから、同じ長さを2回かけるんだ。"],
          steps: [
            { ask: "接線があるときの式は？", pick: ["PA×PB=PT²", "PA×PB=PT", "PA×AB=PT²"], say: ["PT を2回かけるよ。", "PB は、P から B までの長さ。AB ではないよ。"], line: "$PT²=3×12$", go: 1 },
            { ask: "計算しよう。", fill: "$PT²=$[36]", tip: "3×12 だよ。", line: "$PT²=36$" },
            { ask: "PT は長さだから、プラスの数だよ。", fill: "PT = [6]", tip: "2乗して 36 になる数だよ。", go: 2 }],
          build: [
            { ask: "PT を $x$ として、式を作ろう。", kind: "rel", ans: "x²=3×12", parts: ["x²", "2x", "=3", "×12", "×9", "+12"], tip: "PT²=PA×PB だよ。", line: "$x²=3×12$", go: 1 },
            { ask: "$x>0$ だよ。", fill: "PT = [6]", tip: "2乗して 36 になる数だよ。", go: 2 }],
          write: [{ ask: "PT の長さを入れよう。", fill: "PT = [6]", tip: "PT²=PA×PB だよ。", go: 2 }],
          why: "$PT²=PA×PB=3×12=36$。PT>0 なので PT=6。" },
        { q: "円の2つの弦 AB、CD が点 P で交わっている。PA=3、PB=8、CD=10 で、PC<PD のとき、PC の長さを求めよ。", card: "power", fig: power(cross(3, 8, 4, 6, 62), ["AB", "CD", "•P", "=PA 3", "=PB 8"], ["=PC x -", "=PD 10-x -"], ["PC:o", "@x = 4"], { pad: 14, lab: { P: [-9, -10] } }), talk: ["ao", "分かっているのは CD 全体の長さだけ？ PC を $x$ とおけば、式が作れそう！"],
          steps: [
            { ask: "PC=$x$ とすると、PD は？", pick: ["$10-x$", "$10+x$", "$10x$"], say: ["PC と PD を合わせて 10 だよ。", "全体の 10 から、PC の分を引こう。"], line: "$3×8=x(10-x)$", go: 1 },
            { ask: "整理すると、どんな2次方程式になる？", pick: ["$x²-10x+24=0$", "$x²+10x+24=0$", "$x²-10x-24=0$"], say: ["$24=10x-x²$ を、左に集めよう。", "$24=10x-x²$ の 24 は、もとから左にあるよ。"], line: "$(x-4)(x-6)=0$" },
            { ask: "$x=4$ と $x=6$ のうち、PC<PD に合うのは？", fill: "PC = [4]", tip: "PC が 6 だと、PD は 4 になってしまうよ。", go: 2 }],
          build: [
            { ask: "PC を $x$ として、式を作ろう。", kind: "rel", ans: "3×8=x(10-x)", parts: ["3", "×8", "=x", "(10-x)", "(10+x)", "+10"], tip: "PD=10-$x$ だよ。", line: "$3×8=x(10-x)$", go: 1 },
            { ask: "整理して因数分解すると？", kind: "factor", ans: "(x-4)(x-6)", parts: ["(x-4)", "(x-6)", "(x+4)", "(x+6)", "(x-3)", "(x-8)"], tip: "$x²-10x+24$ の形。足して -10、かけて 24 だよ。", line: "$(x-4)(x-6)=0$" },
            { ask: "PC<PD に合うほうは？", fill: "PC = [4]", tip: "PC が 6 だと、PD は 4 になってしまうよ。", go: 2 }],
          write: [
            { ask: "PC を $x$ として、式を立てよう。", kind: "rel", ans: "3×8=x(10-x)", keys: ["x", "²", "=", "+", "-", "×", "(", ")"], tip: "PD=10-$x$ だよ。", line: "$3×8=x(10-x)$", go: 1 },
            { ask: "解いて、PC<PD に合うほうを答えよう。", fill: "PC = [4]", tip: "$x²-10x+24=0$ を解こう。", go: 2 }],
          why: "PC=$x$、PD=$10-x$ とすると $3×8=x(10-x)$。$x²-10x+24=0$ より $x=4$、$6$。PC<PD なので PC=4。" }
      ],
      real: { q: "池の外の点 P から池にふれる直線（接線）PT は 12 m である。P からまっすぐ進むと、8 m で手前の岸 A に着き、池をわたると向こう岸 B に着く。橋 AB の長さを求めよ。", card: "powertan", fig: old(3), talk: ["roku", "接線の道は12m、手前の岸までは8mですも。橋は A から B までですも。"],
        steps: [
          { ask: "PB の長さを $x$ m として、式を立てよう。", pick: ["$8x=12²$", "$8x=12$", "$8+x=12²$"], say: ["接線の長さは、2乗するよ。", "PA と PB は、足すのではなくかけるよ。"], line: "$8x=12²$" },
          { ask: "PB を求めよう。", fill: "$x=144/8=$[18]", tip: "$12²=144$ だよ。", line: "PB=18" },
          { ask: "橋の長さは？", pick: ["10 m", "18 m", "26 m", "6 m"], say: ["それは P から B まで。橋は A から B までだよ。", "PA は足すのではなく、引くよ。", "PT ではなく、PA を引こう。"], go: 1 }],
        build: [
          { ask: "PB を $x$ m として、式を立てよう。", kind: "rel", ans: "8x=12²", parts: ["8", "x", "+x", "=12²", "=12", "=24"], tip: "PA×PB=PT² だよ。", line: "$8x=12²$" },
          { ask: "$x=18$ だね。橋 AB を求める式を作ろう。", kind: "calc", lead: "AB=", ans: "18-8", parts: ["18", "12", "-8", "+8", "-12"], tip: "PB から、PA の分を引こう。", line: "$AB=18-8$" },
          { ask: "橋の長さは？", fill: "AB = [10] m", tip: "18-8 だよ。", go: 1 }],
        write: [
          { ask: "PB を $x$ m として、式を立てよう。", kind: "rel", ans: "8x=12²", keys: ["x", "²", "=", "+", "-", "×", "(", ")"], tip: "PA×PB=PT² だよ。", line: "$8x=12²$" },
          { ask: "橋 AB の長さは？", fill: "AB = [10] m", tip: "$x$ は P から B まで。橋は A からだよ。", go: 1 }],
        why: "$PA×PB=PT²$ より $8×PB=144$、PB=18。橋は $AB=18-8=10$ m。" }
    },

    "5-4": {
      demo: { q: "立方体 ABCD-EFGH で、辺 AB と平行な辺、ねじれの位置にある辺は、それぞれ何本あるか。", fig: geo(cube, [...EDGES, "AB:o"], ["DC:o", "EF:o", "HG:o"], ["CG:g", "DH:g", "EH:g", "FG:g"], { skew: true, pad: 15, lab: CORNER }), talk: [
        ["mio", "空間の2本の直線は、「平行」「交わる」「ねじれの位置」のどれかになるよ。"],
        [1, "mio", "AB と平行なのは、DC、EF、HG の3本。向きが同じだね。"],
        [2, "mio", "のこりで、AB と交わらない CG、DH、EH、FG の4本がねじれの位置。平行でも交わりもしない、という意味だよ。", "smile"]] },
      set: [
        { q: "立方体 ABCD-EFGH で、2直線 AB、EG のなす角を求めよ。", card: "perpplane", fig: geo(cube, [...EDGES, "AB:o", "EG:o"], ["AC:o"], ["∠BAC 45° 24"], { skew: true, pad: 15, lab: { ...CORNER, B: [10, -8] } }), talk: ["ao", "AB と EG って、はなれてるよ？ 交わってないのに、角度があるの？"],
          steps: [
            { ask: "はなれた2直線の角は、平行に動かして考える。EG と平行なのは？", pick: ["AC", "BD", "AG"], say: ["BD は、もう1本の対角線。EG とは向きがちがうよ。", "AG は、立方体の中を通る線だよ。"], line: "EG と AC は平行", go: 1 },
            { ask: "だから、求めるのは ∠BAC。△ABC はどんな三角形？", pick: ["直角二等辺三角形", "正三角形", "3辺の長さがみなちがう三角形"], say: ["AC は正方形の対角線。辺より長いよ。", "AB と BC は、立方体の辺だから等しいよ。"] },
            { ask: "角の大きさは？", fill: "[45]°", tip: "正方形の角 90° を、対角線が半分に分けるよ。", go: 2 }],
          build: [
            { ask: "EG と平行な線分は？", pick: ["AC", "BD", "AG", "AH"], say: ["BD は、もう1本の対角線だよ。", "AG は、立方体の中を通る線だよ。", "AH は、左の面の対角線だよ。"], go: 1 },
            { ask: "なす角は ∠BAC。何度？", fill: "[45]°", tip: "正方形の角を、対角線が半分に分けるよ。", go: 2 }],
          write: [{ ask: "角の大きさを入れよう。", fill: "[45]°", tip: "EG を、上の面の AC まで平行に動かして考えよう。", go: 2 }],
          why: "EG と AC は平行なので、なす角は ∠BAC に等しい。AC は正方形 ABCD の対角線なので 45°。" },
        { q: "立方体 ABCD-EFGH で、辺 AE が平面 EFGH に垂直であることをいうには、何を示せばよいか。", card: "perpplane", fig: geo(cube, [...EDGES, "AE:o"], ["EF:o", "EH:o"], ["⊥AEF"], { skew: true, pad: 15, lab: CORNER }),
          steps: [
            { ask: "平面の上の直線を、何本調べればよい？", pick: ["交わる2本", "1本", "平行な2本"], say: ["1本だけだと、その線のまわりにかたむくことがあるよ。", "同じ向きの2本では、1本だけのときと同じだよ。"] },
            { ask: "点 E で交わる2本は？", pick: ["EF と EH", "EF と HG", "AB と AD"], say: ["EF と HG は平行。交わらないよ。", "それは、上の面の直線だよ。"], go: 1 },
            { ask: "示すことは？", pick: ["AE⊥EF、AE⊥EH", "AE⊥EF だけ", "AE⊥EF、AE⊥HG"], say: ["もう1本、向きのちがう直線が必要だよ。", "EF と HG は平行だから、足りないよ。"], go: 2 }],
          build: [{ ask: "示すことは？", pick: ["AE⊥EF、AE⊥EH", "AE⊥EF だけ", "AE⊥EF、AE⊥HG", "AE=EF"], say: ["もう1本、向きのちがう直線が必要だよ。", "EF と HG は平行だから、足りないよ。", "長さが同じでも、垂直とはかぎらないよ。"], go: 2 }],
          write: [{ ask: "示すことは？", pick: ["AE⊥EF、AE⊥EH", "AE⊥EF だけ", "AE⊥EF、AE⊥HG", "AE⊥AB、AE⊥AD"], say: ["もう1本、向きのちがう直線が必要だよ。", "EF と HG は平行だから、足りないよ。", "AB と AD は、平面 EFGH の上にないよ。"], go: 2 }],
          why: "平面の上の、交わる2直線に垂直なら、その平面に垂直。EF と EH は点 E で交わるので、AE⊥EF、AE⊥EH を示せばよい。" },
        { q: "へこみのない多面体がある。頂点の数は 10、面の数は 7 である。辺の数を求めよ。", card: "euler", fig: geo(prism, ["△vwxyz", "av", "bw", "cx", "dy", "ez", "△abcde"], ["@10 - e + 7 = 2"], ["@辺は 15 本"], { skew: true, pad: 16 }), talk: ["roku", "図は、頂点10、面7の立体のひとつですも。数えてもいいですが、式だと一瞬ですも。"],
          steps: [
            { ask: "オイラーの多面体定理は？", pick: ["（頂点）-（辺）+（面）= 2", "（頂点）+（辺）-（面）= 2", "（頂点）-（辺）-（面）= 2"], say: ["引くのは、辺の数だけだよ。", "面の数は、足すよ。"], line: "$10-e+7=2$", go: 1 },
            { ask: "$17-e=2$ だね。", fill: "辺の数 $e=$[15]", tip: "17 から何を引くと 2 になる？", go: 2 }],
          build: [
            { ask: "辺の数を $x$ として、式を作ろう。", kind: "rel", ans: "10-x+7=2", parts: ["10", "-x", "+x", "+7", "-7", "=2"], tip: "引くのは、辺の数だけだよ。", line: "$10-x+7=2$", go: 1 },
            { ask: "解こう。", fill: "辺は [15] 本", tip: "$17-x=2$ だよ。", go: 2 }],
          write: [{ ask: "辺の数を入れよう。", fill: "辺は [15] 本", tip: "（頂点）-（辺）+（面）= 2 だよ。", go: 2 }],
          why: "オイラーの多面体定理より $10-e+7=2$。辺は 15 本。五角柱は、この数に合う立体のひとつ。" },
        { q: "正十二面体は、12 枚の正五角形でできていて、1つの頂点に 3 枚の面が集まる。辺の数と頂点の数を求めよ。", card: "edges", fig: { k: "table", rows: [["", "ばらばらの数", "共有する面", "本当の数"], ["辺", "", "", ""], ["頂点", "", "", ""]], head: true, side: true, w: [2, 4, 3.4, 3], add: [{ put: [[1, 1, "5×12"], [2, 1, "5×12"]] }, { put: [[1, 2, "÷2"], [1, 3, "30"]], mark: [[1, 3]] }, { put: [[2, 2, "÷3"], [2, 3, "20"]], mark: [[2, 3]] }] },
          steps: [
            { ask: "面をばらばらにすると、辺は全部で何本？", fill: "$5×12=$[60]", tip: "正五角形の辺は5本。それが12枚分だよ。", go: 1 },
            { ask: "1本の辺を、2枚の面が共有しているよ。", fill: "辺は $60÷2=$[30] 本", tip: "60 の半分だよ。", go: 2 },
            { ask: "1つの頂点には、3枚の面が集まるよ。", fill: "頂点は $60÷3=$[20] 個", tip: "ばらばらの角も 60 個。3つずつまとまるよ。", go: 3 }],
          build: [
            { ask: "辺の数を求める式を作ろう。", kind: "calc", ans: "5×12/2", parts: ["5", "×12", "÷2", "÷3", "×2"], tip: "1本の辺を、2枚の面が共有しているよ。", line: "辺は 30 本", go: 2 },
            { ask: "頂点の数を求める式を作ろう。", kind: "calc", ans: "5×12/3", parts: ["5", "×12", "÷2", "÷3", "×3"], tip: "1つの頂点に、3枚の面が集まるよ。" },
            { ask: "計算しよう。", fill: "頂点は [20] 個", tip: "60 を 3 で割ろう。", go: 3 }],
          write: [{ ask: "辺の数と頂点の数を入れよう。", fill: "辺は [30] 本、頂点は [20] 個", tip: "ばらばらに数えると、どちらも $5×12$。何枚の面で共有している？", go: 3 }],
          why: "$5×12=60$。辺は2枚の面が共有するので $60÷2=30$ 本、頂点は3枚が集まるので $60÷3=20$ 個。$20-30+12=2$ で、オイラーの定理にも合う。" },
        { q: "1辺が 6 の立方体の、6つの面の対角線の交点を頂点とする正八面体がある。この正八面体の体積を求めよ。", card: "polyhedra", fig: geo(inside, [...EDGES.map(e => e.slice(0, 2).toLowerCase() + ":d"), "pr", "ps", "pt", "pu", "qr", "qs", "qt", "qu", "rs", "st", "tu", "ur", "=ef 6"], ["△rstu"], ["pq:o", "@高さ 3 の四角錐が2つ"], { skew: true, pad: 16 }), talk: ["mio", "まん中で上下に切ると、同じ四角錐が2つ。底面と高さが分かれば、体積が出せるよ。"],
          steps: [
            { ask: "切り口の正方形は、対角線の長さが 6。面積は？", fill: "$6×6÷2=$[18]", tip: "対角線が垂直な四角形の面積は、対角線×対角線÷2 だよ。", line: "底面積 18", go: 1 },
            { ask: "四角錐1つの高さは？", fill: "$6÷2=$[3]", tip: "上下の頂点の間は、立方体の1辺と同じ 6。その半分だよ。", line: "高さ 3", go: 2 },
            { ask: "体積の式は？", pick: ["$1/3×18×3×2$", "$18×3×2$", "$1/3×18×3$"], say: ["錐の体積には $1/3$ がつくよ。", "四角錐は、上と下に2つあるよ。"] },
            { ask: "計算しよう。", fill: "体積は [36]", tip: "$18×3×2=108$。それを 3 で割ろう。" }],
          build: [
            { ask: "切り口の正方形の面積は？（対角線の長さは 6）", fill: "[18]", tip: "対角線×対角線÷2 だよ。", line: "底面積 18", go: 1 },
            { ask: "高さ 3 の四角錐が2つ。体積の式を作ろう。", kind: "calc", ans: "1/3×18×3×2", parts: ["1/3", "×18", "×3", "×6", "×2"], tip: "錐の体積は $1/3$×底面積×高さ。それが2つ分だよ。", go: 2 },
            { ask: "計算しよう。", fill: "体積は [36]", tip: "$18×3×2=108$。それを 3 で割ろう。" }],
          write: [
            { ask: "体積を求める式を書こう。", kind: "calc", ans: "1/3×18×3×2", keys: ["×", "/", "(", ")", "+", "-"], tip: "上下に切ると、底面積 18、高さ 3 の四角錐が2つだよ。", go: 2 },
            { ask: "体積を入れよう。", fill: "体積は [36]", tip: "$1/3×18×3×2$ を計算しよう。" }],
          why: "切り口の正方形の面積は $6×6÷2=18$。高さ 3 の四角錐2つ分なので、$1/3×18×3×2=36$。" }
      ],
      real: { q: "正五角形 12 枚と正六角形 20 枚を、辺どうしでつなげて、へこみのない立体の灯籠をつくる。骨組みの棒（辺）は全部で何本か。", card: "edges", fig: old(4), talk: ["ao", "五角形12枚と六角形20枚！ となりの面と、棒をいっしょに使うんだよね？"],
        steps: [
          { ask: "面をばらばらにすると、辺は何本？", fill: "$5×12+6×20=$[180]", tip: "$60+120$ だよ。", line: "$5×12+6×20=180$" },
          { ask: "1本の棒は、何枚の面で使う？", pick: ["2枚", "3枚", "1枚"], say: ["3枚が集まるのは、頂点のほうだよ。", "辺どうしでつなげるから、となりの面と共有するよ。"], line: "$180÷2$" },
          { ask: "棒は全部で？", pick: ["90本", "180本", "60本", "32本"], say: ["共有している分を、2回数えているよ。", "3 で割ると、頂点の数になるよ。", "32 は、面の数だよ。"], go: 1 }],
        build: [
          { ask: "棒の数を求める式を作ろう。", kind: "calc", ans: "(5×12+6×20)/2", parts: ["(", "5×12", "+6×20", ")", "÷2", "÷3", "×2"], tip: "ばらばらの辺を全部足してから、共有する分で割ろう。", line: "$(5×12+6×20)÷2$" },
          { ask: "計算しよう。", fill: "棒は [90] 本", tip: "$180÷2$ だよ。", go: 1 }],
        write: [
          { ask: "棒の数を求める式を書こう。", kind: "calc", ans: "(5×12+6×20)/2", keys: ["×", "/", "(", ")", "+", "-"], tip: "ばらばらの辺を全部足してから、共有する分で割ろう。", line: "$(5×12+6×20)÷2$" },
          { ask: "計算しよう。", fill: "棒は [90] 本", tip: "$180÷2$ だよ。", go: 1 }],
        why: "ばらばらに数えると $5×12+6×20=180$。1本の辺を2枚の面が共有するので、$180÷2=90$ 本。" }
    }
  });

  /* ===== 町6 ダイスカ: 場合の数と確率 ===== */
  const PC = ["P", "C", "!", "×", "+", "-", "(", ")"], PR = ["C", "/", "×", "+", "-", "(", ")", "²"], FR = ["/"];
  const balls = (r, w) => [...Array(r).fill(["赤", RED]), ...Array(w).fill(["白", WHITE])], nums = n => Array.from({ length: n }, (_, i) => [String(i + 1), WHITE]), upto = (n, f) => Array.from({ length: n }, (_, i) => i).filter(i => f(i + 1));
  const seats = n => Array.from({ length: n }, (_, i) => rim(90 - i * 360 / n)), tableRound = (n, v) => { const q = seats(n).map(([x, y]) => [150 + x * 50, 70 - y * 50]), seat = (i, c, s) => [["circ", ...q[i], 13, c], T(...q[i], s, 14)]; return { k: "pic", base: [["circ", 150, 70, 32, "#f3e6c4"], ...q.flatMap((_, i) => seat(i, WHITE, "？"))], add: [seat(0, GOLD, "A"), [...v.flatMap((s, i) => seat(i + 1, BLUE, s))]] }; };
  const EIGHT = Object.fromEntries("ABCDEFGH".split("").map((k, i) => [k, rim(112.5 + i * 45)]));
  const TB = (rows, add, o = {}) => ({ k: "table", rows, add, head: true, side: true, ...o });

  Object.assign(DRILLS, {
    "6-0": {
      demo: { q: "6人の中から3人を選んで、1列に並べる。並べ方は何通りあるか。", fig: slots(["1番目", "2番目", "3番目"], [6, 5, 4], "6×5×4 = 120（通り）"), talk: [
        ["mio", "前から順に、だれが来るかを決めていこう。1番目は6人、2番目は残りの5人から選べるね。"],
        [1, "mio", "3番目は、残りの4人から。1つ決めるごとに、選べる人が1人ずつへるよ。"],
        [2, "mio", "かけ算で $6×5×4=120$ 通り。これを $6P3$ と書くよ。順番に並べる数だから、順列というんだ。", "smile"]] },
      set: [
        { q: "大小2個のさいころを同時に投げるとき、目の和が 9 以上になる場合は何通りあるか。", card: "sumprod", fig: dice([{ hit: (a, b) => a + b === 9 || a + b === 10, show: (a, b) => a + b, note: ["和が 9 …4通り", "和が 10…3通り"] }, { hit: (a, b) => a + b > 10, show: (a, b) => a + b, note: ["和が 11…2通り", "和が 12…1通り"] }]), talk: ["roku", "表を作ると、もれませんも。縦が小、横が大のさいころですも。"],
          steps: [
            { ask: "和が 9 と 10 になるのは、それぞれ何通り？", fill: "9 は [4] 通り、10 は [3] 通り", tip: "(3, 6) と (6, 3) は、ちがう出方だよ。表で数えよう。", go: 1 },
            { ask: "和が 11 と 12 になるのは？", fill: "11 は [2] 通り、12 は [1] 通り", tip: "11 は 5 と 6、12 は 6 と 6 だね。", go: 2 },
            { ask: "同時には起こらないから？", pick: ["足す", "かける", "引く"], say: ["かけるのは、続けて決めるときだよ。", "全部合わせた数を知りたいね。"], line: "$4+3+2+1$" },
            { ask: "計算しよう。", fill: "[10] 通り", tip: "4 と 3 と 2 と 1 を足そう。" }],
          build: [
            { ask: "和が 9、10、11、12 の順に、足し算の式を作ろう。", kind: "calc", ans: "4+3+2+1", parts: ["4", "+3", "+2", "+1", "×3", "+5"], tip: "和が 9 になるのは (3, 6)、(4, 5)、(5, 4)、(6, 3) だよ。", line: "$4+3+2+1$", go: 2 },
            { ask: "計算しよう。", fill: "[10] 通り", tip: "4 と 3 と 2 と 1 を足そう。" }],
          write: [{ ask: "何通りか入れよう。", fill: "[10] 通り", tip: "和が 9、10、11、12 の場合に分けて数えよう。", go: 2 }],
          why: "和が 9 は4通り、10 は3通り、11 は2通り、12 は1通り。同時には起こらないので、和の法則で $4+3+2+1=10$ 通り。" },
        { q: "A 町から B 町へ行く道は 3 本、B 町から C 町へ行く道は 5 本ある。A 町から B 町を通って C 町へ行く方法は何通りあるか。", card: "sumprod", fig: slots(["A → B", "B → C"], [3, 5], "3×5 = 15（通り）"),
          steps: [
            { ask: "A から B への道を1本決めると、そのあとは何通り？", fill: "[5] 通り", tip: "B から C への道は、いつでも全部選べるよ。" },
            { ask: "式は？", pick: ["$3×5$", "$3+5$", "$5-3$"], say: ["「続けて」決めるときは、かけ算だよ。", "3本の道それぞれに、5通りずつあるよ。"], line: "$3×5$", go: 1 },
            { ask: "計算しよう。", fill: "[15] 通り", tip: "3×5 だよ。", go: 2 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "3×5", parts: ["3", "×5", "+5", "×3", "-3"], tip: "3本の道それぞれに、5通りずつあるよ。", line: "$3×5$", go: 1 },
            { ask: "計算しよう。", fill: "[15] 通り", tip: "3×5 だよ。", go: 2 }],
          write: [{ ask: "何通りか入れよう。", fill: "[15] 通り", tip: "続けて決めるときは、積の法則だよ。", go: 2 }],
          why: "A から B の3通りのそれぞれに、B から C が5通りずつある。積の法則で $3×5=15$ 通り。" },
        { q: "次の値を求めよ。", ex: "7P3", card: "perm", fig: slots(["1つ目", "2つ目", "3つ目"], [7, 6, 5], "7×6×5 = 210"), talk: ["mio", "$7P3$ は「7から始めて、1ずつへらしながら3個かける」という意味だよ。"],
          steps: [
            { ask: "$7P3$ を、かけ算で書くと？", pick: ["$7×6×5$", "$7×3$", "$7×6×5×4×3$", "$7×7×7$"], say: ["7 と 3 をかけるのではないよ。3 は、かける個数だよ。", "かけるのは3個だけだよ。", "1つかけるごとに、1ずつへらすよ。"], line: "$=7×6×5$", go: 1 },
            { ask: "計算しよう。", fill: "[210]", tip: "7×6=42。それに 5 をかけよう。", go: 2 }],
          build: [
            { ask: "かけ算の式を作ろう。", kind: "calc", ans: "7×6×5", parts: ["7", "×6", "×5", "×4", "×3", "×7"], tip: "1ずつへらしながら、3個かけるよ。", line: "$=7×6×5$", go: 1 },
            { ask: "計算しよう。", fill: "[210]", tip: "7×6=42。それに 5 をかけよう。", go: 2 }],
          write: [{ ask: "値を入れよう。", fill: "[210]", tip: "7 から1ずつへらしながら、3個かけるよ。", go: 2 }],
          why: "$7P3=7×6×5=210$。3 は、かける個数を表している。" },
        { q: "8人の部員の中から、部長、副部長、会計を1人ずつ選ぶ。選び方は何通りあるか。ただし、兼任はしないものとする。", card: "perm", fig: slots(["部長", "副部長", "会計"], [8, 7, 6], "8×7×6 = 336（通り）"), talk: ["ao", "{me}、部長がいい！ ……あ、部長と会計が入れかわったら、ちがう選び方だよね。"],
          steps: [
            { ask: "だれがどの係かで区別する。使う式は？", pick: ["$8P3$", "$8C3$", "$3P3$", "$8!$"], say: ["係を区別しないときの数だよ。", "3人の並べ方だけの数だよ。", "8人全員を並べる数だよ。"], line: "$8P3=8×7×6$", go: 1 },
            { ask: "計算しよう。", fill: "[336] 通り", tip: "8×7=56。それに 6 をかけよう。", go: 2 }],
          build: [
            { ask: "部長、副部長、会計の順に決める式を作ろう。", kind: "calc", ans: "8×7×6", parts: ["8", "×7", "×6", "×8", "×3", "+7"], tip: "一度選ばれた人は、もう選べないよ。", line: "$8P3=8×7×6$", go: 1 },
            { ask: "計算しよう。", fill: "[336] 通り", tip: "8×7=56。それに 6 をかけよう。", go: 2 }],
          write: [{ ask: "何通りか入れよう。", fill: "[336] 通り", tip: "係を区別するから、順列だよ。", go: 2 }],
          why: "係を区別するので、順列。$8P3=8×7×6=336$ 通り。" },
        { q: "男子2人、女子3人が1列に並ぶとき、女子3人が続いて並ぶ並び方は何通りあるか。", card: "fact", fig: { k: "pic", base: [box(34, 50, 34, 34, BLUE), T(51, 67, "男"), box(78, 50, 34, 34, BLUE), T(95, 67, "男"), ...[0, 1, 2].flatMap(i => [box(146 + i * 40, 50, 34, 34, RED), T(163 + i * 40, 67, "女")])], add: [[["line", [[138, 42], [268, 42], [268, 92], [138, 92]], { close: true, c: 1, w: 3.5 }], T(203, 28, "まとめて1人と考える", 12)], [T(100, 118, "全体の並び 3!", 13)], [T(212, 118, "女子の中 3!", 13)]] }, talk: ["mio", "「続いて並ぶ」ときは、その人たちを1つのまとまりと考えるのが、こつだよ。"],
          steps: [
            { ask: "女子3人を1人分とまとめると、何人の並び方になる？", fill: "[3] 人", tip: "男子2人と、女子のまとまり1つだよ。", go: 1 },
            { ask: "まとまりをふくめた並び方は？", fill: "$3!=$[6] 通り", tip: "3×2×1 だよ。", go: 2 },
            { ask: "まとまりの中の、女子3人の並び方は？", fill: "$3!=$[6] 通り", tip: "まとまりの中でも、順番を入れかえられるよ。", line: "$3!×3!$", go: 3 },
            { ask: "続けて決めるから、かけ算。", fill: "[36] 通り", tip: "6×6 だよ。" }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "3!×3!", parts: ["3!", "×3!", "×2!", "5!", "+3!"], tip: "まとまりをふくめた並び方と、まとまりの中の並び方だよ。", line: "$3!×3!$", go: 3 },
            { ask: "計算しよう。", fill: "[36] 通り", tip: "$3!=6$ だよ。" }],
          write: [
            { ask: "式を書こう。", kind: "calc", ans: "3!×3!", keys: PC, tip: "女子3人を1つにまとめよう。まとまりの中の並び方も忘れずにね。", line: "$3!×3!$", go: 3 },
            { ask: "計算しよう。", fill: "[36] 通り", tip: "$3!=6$ だよ。" }],
          why: "女子3人を1つにまとめると、並び方は $3!=6$ 通り。まとまりの中の並び方も $3!=6$ 通り。$6×6=36$ 通り。" }
      ],
      real: { q: "5色の中から異なる3色を選び、縦に並べて旗をつくる。並べる順番がちがえば、ちがう旗とする。旗は何種類できるか。", card: "perm", fig: old(0, 0, 6), talk: ["ao", "5色のペンキ、準備よし！ 60けん分の旗、足りるかな？"],
        steps: [
          { ask: "順番を区別する？ しない？", pick: ["区別するから順列", "区別しないから組合せ"], say: ["赤青黄と黄青赤は、ちがう旗だよ。"] },
          { ask: "式は？", pick: ["$5P3$", "$5C3$", "$5³$", "$3P3$"], say: ["色を選ぶだけの数だよ。並べる順番も考えよう。", "同じ色を、くり返し使えるときの数だよ。", "選んだあとの、並べ方だけの数だよ。"], line: "$5P3=5×4×3$" },
          { ask: "計算しよう。", fill: "[60] 種類", tip: "5×4=20。それに 3 をかけよう。", go: 1 }],
        build: [
          { ask: "上から順に色を決める式を作ろう。", kind: "calc", ans: "5×4×3", parts: ["5", "×4", "×3", "×5", "×2", "+4"], tip: "同じ色は、2回使えないよ。", line: "$5P3=5×4×3$" },
          { ask: "計算しよう。", fill: "[60] 種類", tip: "5×4=20。それに 3 をかけよう。", go: 1 }],
        write: [
          { ask: "式を書こう。（$5P3$ のような記号を使ってもよい）", kind: "calc", ans: "5P3", keys: PC, tip: "順番を区別するから、順列だよ。", line: "$5P3=5×4×3$" },
          { ask: "計算しよう。", fill: "[60] 種類", tip: "5×4×3 だよ。", go: 1 }],
        why: "上から順に5通り、4通り、3通り。$5P3=5×4×3=60$ 種類で、60けんの屋台にちょうど足りる。" }
    },

    "6-1": {
      demo: { q: "9人の中から2人の当番を選ぶ。選び方は何通りあるか。", fig: slots(["1人目", "2人目"], [9, 8], "72 ÷ 2 = 36（通り）", { den: [2, 1] }), talk: [
        ["mio", "選ぶだけで、順番は考えないんだよ。まず、順番を付けて数えてみよう。"],
        [1, "mio", "順番を付けると $9×8=72$ 通り。でも「AさんとBさん」「BさんとAさん」を、別々に数えているね。"],
        [2, "mio", "同じ組を $2×1=2$ 回ずつ数えているから、それで割るんだ。"],
        [3, "mio", "$9C2=36$ 通り。順番を考えない選び方を、組合せというよ。", "smile"]] },
      set: [
        { q: "次の値を求めよ。", ex: "7C5", card: "comb", fig: slots(["1つ目", "2つ目"], [7, 6], "42 ÷ 2 = 21", { den: [2, 1] }), talk: ["mio", "7個から5個を選ぶのは、選ばない2個を決めるのと同じだよ。小さいほうで計算すると楽なんだ。"],
          steps: [
            { ask: "$7C5$ と等しいのは？", pick: ["$7C2$", "$5C7$", "$7C3$"], say: ["7より多くは選べないよ。", "選ばない個数は、$7-5$ だよ。"], line: "$=7C2$" },
            { ask: "$7C2$ を計算の形にすると、上は？", pick: ["$7×6$", "$7×2$", "$7×6×5×4×3$"], say: ["7 から1ずつへらしながら、2個かけるよ。", "かけるのは2個だよ。"], go: 1 },
            { ask: "$2×1$ で割ろう。", fill: "$42÷2=$[21]", tip: "42 の半分だよ。", go: 3 }],
          build: [
            { ask: "$7C2$ を計算する式を作ろう。", kind: "calc", ans: "7×6/2", parts: ["7", "×6", "×5", "÷2", "÷5", "×2"], tip: "上は 7×6。同じ組を2回ずつ数えているよ。", line: "$=7×6÷2$", go: 2 },
            { ask: "計算しよう。", fill: "[21]", tip: "42 の半分だよ。", go: 3 }],
          write: [{ ask: "値を入れよう。", fill: "[21]", tip: "$7C5=7C2$ だよ。", go: 3 }],
          why: "$7C5=7C2$。選ばない2個を決めると考えて、$7×6÷2=21$。" },
        { q: "10人の生徒の中から、委員3人を選ぶ。選び方は何通りあるか。", card: "comb", fig: slots(["1人目", "2人目", "3人目"], [10, 9, 8], "720 ÷ 6 = 120（通り）", { den: [3, 2, 1] }),
          steps: [
            { ask: "3人の順番は区別する？", pick: ["しないから $10C3$", "するから $10P3$", "しないから $10P3$"], say: ["3人とも同じ委員だよ。順番は関係ないね。", "区別しないのは合っているよ。使う記号は C だね。"], line: "$10C3$" },
            { ask: "上の計算をしよう。", fill: "$10×9×8=$[720]", tip: "10×9=90。それに 8 をかけよう。", go: 1 },
            { ask: "$3×2×1=6$ で割ろう。", fill: "[120] 通り", tip: "720 を 6 で割ろう。", go: 3 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "10×9×8/(3×2×1)", parts: ["10×9×8", "10×9", "÷(3×2×1)", "÷3", "×3"], tip: "同じ3人の組を、$3!$ 回ずつ数えているよ。", line: "$10C3=10×9×8÷6$", go: 2 },
            { ask: "計算しよう。", fill: "[120] 通り", tip: "720 を 6 で割ろう。", go: 3 }],
          write: [{ ask: "何通りか入れよう。", fill: "[120] 通り", tip: "順番を区別しないから、組合せだよ。", go: 3 }],
          why: "順番を区別しないので $10C3=10×9×8÷(3×2×1)=120$ 通り。" },
        { q: "男子5人、女子4人の中から、男子2人、女子2人を選ぶ。選び方は何通りあるか。", card: "comb", fig: slots(["男子", "女子"], [10, 6], "10×6 = 60（通り）"), talk: ["roku", "男子の選び方と、女子の選び方。2つに分けて考えますも。"],
          steps: [
            { ask: "男子の選び方は？", fill: "$5C2=$[10] 通り", tip: "5×4÷2 だよ。" },
            { ask: "女子の選び方は？", fill: "$4C2=$[6] 通り", tip: "4×3÷2 だよ。", go: 1 },
            { ask: "続けて選ぶから？", pick: ["$10×6$", "$10+6$", "$9C4$"], say: ["男子の選び方それぞれに、女子の選び方があるよ。", "それだと、男女の人数を決めていない選び方になるよ。"], line: "$5C2×4C2=10×6$" },
            { ask: "計算しよう。", fill: "[60] 通り", tip: "10×6 だよ。", go: 2 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "5C2×4C2", parts: ["5C2", "×4C2", "+4C2", "9C4", "×2"], tip: "男子を選んで、続けて女子を選ぶよ。", line: "$5C2×4C2$", go: 1 },
            { ask: "計算しよう。", fill: "[60] 通り", tip: "$5C2=10$、$4C2=6$ だよ。", go: 2 }],
          write: [{ ask: "何通りか入れよう。", fill: "[60] 通り", tip: "男子の選び方と、女子の選び方をかけよう。", go: 2 }],
          why: "男子は $5C2=10$ 通り、女子は $4C2=6$ 通り。続けて選ぶので、$10×6=60$ 通り。" },
        { q: "5人が円形に並ぶとき、並び方は何通りあるか。", card: "circleperm", fig: tableRound(5, [4, 3, 2, 1]), talk: ["ao", "ぐるっと回して同じになるなら、同じ並び方なんだね。じゃあ、だれか1人は動かさないでおこう。"],
          steps: [
            { ask: "回して同じになる並び方を、2回数えないためには？", pick: ["1人の席を決めてしまう", "先頭の席を5通りに変える", "2人ずつ組にする"], say: ["それだと、回しただけの並び方も数えてしまうよ。", "組にしなくても大丈夫だよ。"], go: 1 },
            { ask: "残りの4人を並べる式は？", pick: ["$4!$", "$5!$", "$4C2$"], say: ["1人は、もう席が決まっているよ。", "選ぶのではなく、並べるよ。"], line: "$(5-1)!=4!$", go: 2 },
            { ask: "計算しよう。", fill: "[24] 通り", tip: "4×3×2×1 だよ。" }],
          build: [
            { ask: "1人を固定して、残りを並べる式を作ろう。", kind: "calc", ans: "4×3×2×1", parts: ["4", "×3", "×2", "×1", "5", "×4"], tip: "1人の席を決めると、残りは4人だよ。", line: "$(5-1)!=4!$", go: 2 },
            { ask: "計算しよう。", fill: "[24] 通り", tip: "4×3×2×1 だよ。" }],
          write: [{ ask: "何通りか入れよう。", fill: "[24] 通り", tip: "1人の席を固定して、残りの4人を並べよう。", go: 2 }],
          why: "1人を固定して、残りの4人を並べる。$(5-1)!=4!=24$ 通り。" },
        { q: "A、A、A、B、B、C の6文字を1列に並べる。並べ方は何通りあるか。", card: "sameperm", fig: { k: "pic", base: "AAABBC".split("").flatMap((s, i) => [box(48 + i * 35, 22, 30, 30, { A: RED, B: BLUE, C: GREEN }[s]), T(63 + i * 35, 37, s, 16)]), add: [[T(150, 78, "6文字を並べる  6! = 720", 14)], [T(150, 100, "A の入れかえ 3! と、B の入れかえ 2! で割る", 13)], [T(150, 126, "720 ÷ 12 = 60（通り）", 14)]] },
          steps: [
            { ask: "6文字が全部ちがうとしたら、並べ方は？", fill: "$6!=$[720] 通り", tip: "6×5×4×3×2×1 だよ。", go: 1 },
            { ask: "同じ文字の入れかえは区別できない。何で割る？", pick: ["$3!×2!$", "$3+2$", "$3×2$"], say: ["入れかえ方の数は、階乗だよ。", "A の入れかえは、3通りではなく $3!$ 通りだよ。"], line: "$6!÷(3!×2!)$", go: 2 },
            { ask: "計算しよう。", fill: "$720÷12=$[60] 通り", tip: "$3!×2!=6×2=12$ だよ。", go: 3 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "6!/(3!×2!)", parts: ["6!", "÷(3!×2!)", "÷(3×2)", "×3!", "5!"], tip: "A が3個、B が2個。同じ文字の入れかえの分で割ろう。", line: "$6!÷(3!×2!)$", go: 2 },
            { ask: "計算しよう。", fill: "[60] 通り", tip: "720 を 12 で割ろう。", go: 3 }],
          write: [{ ask: "何通りか入れよう。", fill: "[60] 通り", tip: "全部の並べ方 $6!$ を、同じ文字の入れかえの分で割ろう。", go: 3 }],
          why: "$6!÷(3!×2!)=720÷12=60$ 通り。A の置き場所、B の置き場所の順に選んで $6C3×3C2=60$ としてもよい。" },
        { q: "正八角形の対角線は何本あるか。", card: "comb", fig: geo(EIGHT, ["△ABCDEFGH"], ["AC", "AD", "AE", "AF", "AG", "BD", "BE", "BF", "BG", "BH", "CE", "CF", "CG", "CH", "DF", "DG", "DH", "EG", "EH", "FH"], { pad: 16 }), talk: ["mio", "2つの頂点を選ぶと、線が1本決まるよ。でも、その中には、対角線ではないものもあるね。"],
          steps: [
            { ask: "8個の頂点から2個を選ぶと、何本の線が引ける？", fill: "$8C2=$[28] 本", tip: "8×7÷2 だよ。" },
            { ask: "その中で、対角線ではないものは？", pick: ["8本の辺", "8個の頂点", "ない"], say: ["線の話だよ。となりどうしの頂点を結ぶと、何になる？", "となりどうしの頂点を結んだ線は、対角線かな？"], line: "$8C2-8$" },
            { ask: "引こう。", fill: "$28-8=$[20] 本", tip: "28 から、辺の数を引こう。", go: 1 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "8C2-8", parts: ["8C2", "-8", "8P2", "-2", "÷2"], tip: "2点を結ぶ線から、辺の分を引こう。", line: "$8C2-8$" },
            { ask: "計算しよう。", fill: "[20] 本", tip: "$8C2=28$ だよ。", go: 1 }],
          write: [
            { ask: "式を書こう。", kind: "calc", ans: "8C2-8", keys: PC, tip: "2点を結ぶ線から、辺の分を引こう。", line: "$8C2-8$" },
            { ask: "計算しよう。", fill: "[20] 本", tip: "$8C2=28$ だよ。", go: 1 }],
          why: "2点を結ぶ線は $8C2=28$ 本。そのうち8本は辺なので、$28-8=20$ 本。" }
      ],
      real: { q: "碁盤の目のような道を、広場から神社まで、東へ4区画、北へ3区画、遠回りせずに進む。道順は何通りあるか。", card: "route", fig: old(1, 0, 6), talk: ["mio", "右へ4回、上へ3回。その並べ方が、1本の道と対応しているよ。"],
        steps: [
          { ask: "全部で何回進む？", fill: "$4+3=$[7] 回", tip: "東へ4回と、北へ3回だよ。" },
          { ask: "何を選べば、道順が1つに決まる？", pick: ["7回のうち、北へ進む3回", "7個の交差点のうち、3個", "4回のうち、3回"], say: ["通る交差点を選ぶだけでは、道がつながらないことがあるよ。", "進むのは、全部で7回だよ。"], line: "$7C3$" },
          { ask: "計算しよう。", fill: "$7×6×5÷6=$[35] 通り", tip: "210 を 6 で割ろう。", go: 1 }],
        build: [
          { ask: "式を作ろう。", kind: "calc", ans: "7C3", parts: ["7", "C", "3", "P", "×", "2"], tip: "7回のうち、北へ進む回を選ぼう。順番は関係ないよ。", line: "$7C3$" },
          { ask: "計算しよう。", fill: "[35] 通り", tip: "7×6×5÷(3×2×1) だよ。", go: 1 }],
        write: [
          { ask: "式を書こう。", kind: "calc", ans: "7C3", keys: PC, tip: "7回のうち、北へ進む回を選ぼう。", line: "$7C3$" },
          { ask: "計算しよう。", fill: "[35] 通り", tip: "7×6×5÷(3×2×1) だよ。", go: 1 }],
        why: "全部で7回進むうち、北へ進む3回を選ぶ。$7C3=7×6×5÷(3×2×1)=35$ 通り。東へ進む4回を選んでも、$7C4=35$ で同じ。" }
    },

    "6-2": {
      demo: { q: "大小2個のさいころを同時に投げるとき、目の和が 8 になる確率を求めよ。", fig: dice([{ hit: () => true, note: ["全部で 36 通り"] }, { hit: (a, b) => a + b === 8, show: () => 8, note: ["和が 8…5通り"] }]), talk: [
        ["mio", "確率は、「起こる場合の数」を「全部の場合の数」で割ったものだよ。"],
        [1, "mio", "全部の場合は $6×6=36$ 通り。どれも、同じくらい起こりやすいね。"],
        [2, "mio", "和が 8 になるのは (2, 6)、(3, 5)、(4, 4)、(5, 3)、(6, 2) の5通り。確率は $5/36$ だよ。", "smile"]] },
      set: [
        { q: "1 から 30 までの番号が1つずつ書かれた 30 枚のカードから、1枚を引く。番号が 5 の倍数である確率を求めよ。", card: "prob", fig: cards(nums(30), [{ on: upto(30, v => v % 5 === 0), note: "5 の倍数は 6 枚" }], { per: 10 }),
          steps: [
            { ask: "5 の倍数のカードは何枚？", fill: "$30÷5=$[6] 枚", tip: "5、10、15、20、25、30 だよ。", go: 1 },
            { ask: "確率は？", pick: ["$1/5$", "$1/6$", "$5/30$"], say: ["分子は 5 の倍数の枚数、分母は全部の枚数だよ。", "分子は 5 ではなく、5 の倍数の枚数だよ。"], line: "$6/30=1/5$" }],
          build: [
            { ask: "確率の式を作ろう。", kind: "calc", ans: "6/30", parts: ["6", "5", "÷30", "÷6", "÷25"], tip: "5 の倍数の枚数を、全部の枚数で割ろう。", line: "$6/30$", go: 1 },
            { ask: "約分しよう。", fill: "[1/5]", keys: FR, tip: "分子と分母を 6 で割ろう。" }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "1/5", keys: FR, tip: "5 の倍数は何枚あるかな？", go: 1 }],
          why: "5 の倍数は 6 枚。確率は $6/30=1/5$。" },
        { q: "赤玉4個、白玉3個が入った袋から、同時に2個の玉を取り出す。2個とも赤玉である確率を求めよ。", card: "prob", fig: cards(balls(4, 3), [{ note: "7個から2個 … 21 通り" }, { on: [0, 1, 2, 3], c: "#ff6f61", note: "赤4個から2個 … 6 通り" }], { round: true }), talk: ["roku", "玉は、色が同じでも1つずつ区別して数えますも。"],
          steps: [
            { ask: "7個から2個を取り出す方法は？", fill: "$7C2=$[21] 通り", tip: "7×6÷2 だよ。", go: 1 },
            { ask: "赤4個から2個を取り出す方法は？", fill: "$4C2=$[6] 通り", tip: "4×3÷2 だよ。", go: 2 },
            { ask: "確率は？", pick: ["$2/7$", "$4/7$", "$2/21$"], say: ["それは、1個だけ取り出したときの確率だよ。", "$6/21$ を約分しよう。"], line: "$6/21=2/7$" }],
          build: [
            { ask: "確率の式を作ろう。", kind: "calc", ans: "4C2/7C2", parts: ["4C2", "7C2", "÷7C2", "÷7P2", "×4C2"], tip: "赤2個の選び方を、全部の選び方で割ろう。", line: "$4C2÷7C2=6/21$", go: 2 },
            { ask: "約分しよう。", fill: "[2/7]", keys: FR, tip: "分子と分母を 3 で割ろう。" }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "2/7", keys: FR, tip: "$4C2$ と $7C2$ を使おう。", go: 2 }],
          why: "全部で $7C2=21$ 通り、2個とも赤は $4C2=6$ 通り。確率は $6/21=2/7$。" },
        { q: "大小2個のさいころを同時に投げるとき、少なくとも1個は偶数の目が出る確率を求めよ。", card: "compl", fig: dice([{ hit: (a, b) => a % 2 && b % 2, note: ["どちらも奇数", "…9通り"] }, { hit: (a, b) => a % 2 === 0 || b % 2 === 0, note: ["残りの27通り"] }]), talk: ["mio", "「少なくとも1個」を見たら、反対の「1個もない」を考えると早いよ。"],
          steps: [
            { ask: "「少なくとも1個は偶数」の余事象は？", pick: ["2個とも奇数", "2個とも偶数", "1個だけ偶数"], say: ["「偶数が1個もない」を言いかえよう。", "1個でも偶数なら、もとの事象に入るよ。"] },
            { ask: "2個とも奇数になるのは？", fill: "$3×3=$[9] 通り", tip: "奇数は 1、3、5 の3つだよ。", go: 1 },
            { ask: "その確率は $9/36=1/4$。全体の 1 から引こう。", fill: "$1-1/4=$[3/4]", keys: FR, tip: "4つに分けたうちの1つ分を取るよ。", go: 2 }],
          build: [
            { ask: "余事象を使った式を作ろう。", kind: "calc", ans: "1-9/36", parts: ["1", "-9/36", "-27/36", "+9/36", "36"], tip: "2個とも奇数は、$3×3=9$ 通りだよ。", line: "$1-9/36$", go: 1 },
            { ask: "計算しよう。", fill: "[3/4]", keys: FR, tip: "$9/36=1/4$ だよ。", go: 2 }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "3/4", keys: FR, tip: "余事象は「2個とも奇数」だよ。", go: 2 }],
          why: "余事象は「2個とも奇数」で、確率は $9/36=1/4$。$1-1/4=3/4$。" },
        { q: "袋 A には赤玉2個と白玉3個、袋 B には赤玉3個と白玉1個が入っている。それぞれの袋から1個ずつ取り出すとき、2個とも赤玉である確率を求めよ。", card: "indep", fig: { k: "pic", base: [T(80, 14, "袋 A", 13), T(220, 14, "袋 B", 13), ...[RED, RED, WHITE, WHITE, WHITE].map((c, i) => ["circ", 32 + i * 24, 42, 10, c]), ...[RED, RED, RED, WHITE].map((c, i) => ["circ", 184 + i * 24, 42, 10, c])], add: [[T(80, 78, "赤は 2/5", 14)], [T(220, 78, "赤は 3/4", 14)], [T(150, 114, "2/5 × 3/4 = 3/10", 16)]] },
          steps: [
            { ask: "袋 A から赤玉が出る確率は？", fill: "[2/5]", keys: FR, tip: "5個のうち、赤は2個だよ。", go: 1 },
            { ask: "袋 B から赤玉が出る確率は？", fill: "[3/4]", keys: FR, tip: "4個のうち、赤は3個だよ。", go: 2 },
            { ask: "2つの試行は独立。どう計算する？", pick: ["$2/5×3/4$", "$2/5+3/4$", "$5/9$"], say: ["足すと 1 をこえてしまうよ。", "2つの袋は、まぜて考えられないよ。"] },
            { ask: "約分して答えよう。", fill: "[3/10]", keys: FR, tip: "$6/20$ を約分しよう。", go: 3 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "2/5×3/4", parts: ["2/5", "3/5", "×3/4", "×1/4", "+3/4"], tip: "たがいに影響しないから、かけ算だよ。", go: 2 },
            { ask: "約分して答えよう。", fill: "[3/10]", keys: FR, tip: "$6/20$ を約分しよう。", go: 3 }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "3/10", keys: FR, tip: "それぞれの確率をかけよう。", go: 3 }],
          why: "2つの試行は独立なので、確率をかける。$2/5×3/4=6/20=3/10$。" },
        { q: "1枚の硬貨を5回投げるとき、表がちょうど2回出る確率を求めよ。", card: "repeat", fig: { k: "pic", base: [0, 1, 2, 3, 4].flatMap(i => [T(70 + i * 40, 16, `${i + 1}回`, 11), ["circ", 70 + i * 40, 44, 15, WHITE]]), add: [[0, 1, 2, 3, 4].flatMap(i => [["circ", 70 + i * 40, 44, 15, i < 2 ? GOLD : WHITE], T(70 + i * 40, 44, i < 2 ? "表" : "裏", 13)]).concat([T(150, 80, "表の回の選び方 10 通り", 13)]), [T(150, 114, "10 × 1/32 = 5/16", 16)]] }, talk: ["ao", "表表裏裏裏だけじゃなくて、表裏裏表裏もあるよね。どの回が表か、選ばなきゃ。"],
          steps: [
            { ask: "5回のうち、表が出る2回の選び方は？", fill: "$5C2=$[10] 通り", tip: "5×4÷2 だよ。", go: 1 },
            { ask: "そのうちの1通り、たとえば「表表裏裏裏」の確率は？", pick: ["$1/32$", "$1/10$", "$1/4$"], say: ["$1/2$ を5回かけよう。", "裏が出る3回分も、かけよう。"], line: "$10×1/32$" },
            { ask: "計算して約分しよう。", fill: "[5/16]", keys: FR, tip: "$10/32$ を 2 で約分しよう。", go: 2 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "5C2×1/4×1/8", parts: ["5C2", "5P2", "×(1/2)²", "×(1/2)³", "×2"], tip: "表の回の選び方 × 表2回の確率 × 裏3回の確率だよ。", line: "$5C2×(1/2)²×(1/2)³$", go: 1 },
            { ask: "計算して約分しよう。", fill: "[5/16]", keys: FR, tip: "$10/32$ を約分しよう。", go: 2 }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "5/16", keys: FR, tip: "表が出る回の選び方は $5C2$ 通りだよ。", go: 2 }],
          why: "$5C2×(1/2)²×(1/2)³=10×1/32=5/16$。" },
        { q: "1個のさいころを4回投げるとき、3 の倍数の目がちょうど2回出る確率を求めよ。", card: "repeat", fig: { k: "pic", base: [0, 1, 2, 3].flatMap(i => [T(90 + i * 40, 16, `${i + 1}回`, 11), box(75 + i * 40, 29, 30, 30, WHITE)]), add: [[T(150, 80, "3 の倍数 1/3、それ以外 2/3", 13)], [0, 1, 2, 3].flatMap(i => [box(75 + i * 40, 29, 30, 30, i < 2 ? GOLD : WHITE), T(90 + i * 40, 44, i < 2 ? "○" : "×", 14)]).concat([T(150, 100, "○の回の選び方 6 通り", 13)]), [T(150, 126, "6 × 4/81 = 8/27", 16)]] },
          steps: [
            { ask: "1回投げて、3 の倍数が出る確率は？", fill: "[1/3]", keys: FR, tip: "3 と 6 の2通り。$2/6$ を約分しよう。", go: 1 },
            { ask: "4回のうち、3 の倍数が出る2回の選び方は？", fill: "$4C2=$[6] 通り", tip: "4×3÷2 だよ。", go: 2 },
            { ask: "式は？", pick: ["$6×(1/3)²×(2/3)²$", "$6×(1/3)²$", "$(1/3)²×(2/3)²$"], say: ["3 の倍数が出ない2回の確率も、かけよう。", "どの回に出るかの選び方が、抜けているよ。"] },
            { ask: "計算して約分しよう。", fill: "[8/27]", keys: FR, tip: "$6×1/9×4/9=24/81$。3 で約分しよう。", go: 3 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "4C2×1/9×4/9", parts: ["4C2", "4P2", "×(1/3)²", "×(2/3)²", "×(2/3)"], tip: "出る2回と、出ない2回。両方の確率をかけよう。", line: "$4C2×(1/3)²×(2/3)²$", go: 2 },
            { ask: "計算して約分しよう。", fill: "[8/27]", keys: FR, tip: "$24/81$ を 3 で約分しよう。", go: 3 }],
          write: [
            { ask: "式を書こう。", kind: "calc", ans: "4C2×(1/3)²×(2/3)²", keys: PR, tip: "選び方 × 出る2回の確率 × 出ない2回の確率だよ。", line: "$4C2×(1/3)²×(2/3)²$", go: 2 },
            { ask: "計算して、約分した分数で入れよう。", kind: "num", ans: "8/27", keys: FR, tip: "$24/81$ を約分しよう。", go: 3 }],
          why: "3 の倍数が出る確率は $1/3$。$4C2×(1/3)²×(2/3)²=6×1/9×4/9=24/81=8/27$。" }
      ],
      real: { q: "1回投げて的に当たる確率は $1/3$ で、毎回変わらない。3回投げるとき、ちょうど2回当たる確率を求めよ。", card: "repeat", fig: old(2, 0, 6), talk: ["ao", "{me}も1回やりたい！ ……えっと、先に計算だよね！"],
        steps: [
          { ask: "3回のうち、当たる2回の選び方は？", fill: "$3C2=$[3] 通り", tip: "はずれる1回を選ぶのと同じだよ。" },
          { ask: "式は？", pick: ["$3×(1/3)²×(2/3)$", "$(1/3)²×(2/3)$", "$3×(1/3)²$"], say: ["どの2回で当たるかの選び方が、抜けているよ。", "はずれる1回の確率も、かけよう。"] },
          { ask: "計算しよう。", fill: "[2/9]", keys: FR, tip: "$3×1/9×2/3=6/27$。約分しよう。", go: 1 }],
        build: [
          { ask: "式を作ろう。", kind: "calc", ans: "3C2×1/9×2/3", parts: ["3C2", "×(1/3)²", "×(2/3)", "×(1/3)", "×(2/3)²"], tip: "選び方 × 当たる2回の確率 × はずれる1回の確率だよ。" },
          { ask: "計算して約分しよう。", fill: "[2/9]", keys: FR, tip: "$6/27$ を約分しよう。", go: 1 }],
        write: [
          { ask: "式を書こう。", kind: "calc", ans: "3C2×(1/3)²×(2/3)", keys: PR, tip: "選び方 × 当たる2回の確率 × はずれる1回の確率だよ。" },
          { ask: "計算して、約分した分数で入れよう。", kind: "num", ans: "2/9", keys: FR, tip: "$6/27$ を約分しよう。", go: 1 }],
        why: "$3C2×(1/3)²×(2/3)=3×2/27=2/9$。270人が来れば、$270×2/9=60$ で、およそ60人が当たる見こみ。" }
    },

    "6-3": {
      demo: { q: "1 から 10 までの番号が書かれた 10 枚のカードから、1枚を引く。番号が偶数だったとき、それが 4 の倍数である確率を求めよ。", fig: cards(nums(10), [{ on: upto(10, v => v % 2 === 0), c: BLUE, keep: true, note: "偶数の 5 枚だけを見る" }, { on: [3, 7], keep: true, note: "そのうち 4 の倍数は 2 枚" }]), talk: [
        ["mio", "「偶数だったとき」とあるね。もう偶数だと分かっているから、見るカードがへるんだよ。"],
        [1, "mio", "全体は10枚ではなく、偶数の5枚だけ。"],
        [2, "mio", "その中で 4 の倍数は、4 と 8 の2枚。だから $2/5$。これが条件付き確率だよ。", "smile"]] },
      set: [
        { q: "40人のクラスで通学方法を調べると、図の表のようになった。選んだ1人が女子だったとき、その人が自転車通学である確率を求めよ。", card: "condprob", fig: TB([["", "自転車", "その他", "計"], ["男子", "10", "12", "22"], ["女子", "6", "12", "18"], ["計", "16", "24", "40"]], [{ mark: [[2, 1], [2, 2], [2, 3]] }, { mark: [[2, 1]], note: "18 人のうち 6 人" }]),
          steps: [
            { ask: "「女子だったとき」だから、全体は何人？", fill: "[18] 人", tip: "女子の行の「計」を見よう。", go: 1 },
            { ask: "その中で、自転車通学の人は？", fill: "[6] 人", tip: "女子の行の「自転車」を見よう。", go: 2 },
            { ask: "確率は？", pick: ["$1/3$", "$3/20$", "$3/8$"], say: ["分母は、クラス全員ではないよ。", "分母は、自転車通学の人ではないよ。"] }],
          build: [
            { ask: "確率の式を作ろう。", kind: "calc", ans: "6/18", parts: ["6", "18", "÷18", "÷40", "÷16"], tip: "「女子だったとき」だから、分母は女子の人数だよ。", line: "$6/18$", go: 2 },
            { ask: "約分しよう。", fill: "[1/3]", keys: FR, tip: "分子と分母を 6 で割ろう。" }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "1/3", keys: FR, tip: "全体は女子の人数だよ。", go: 2 }],
          why: "女子18人だけを全体と考える。その中で自転車通学は6人なので、$6/18=1/3$。" },
        { q: "40人のクラスで通学方法を調べると、図の表のようになった。選んだ1人が自転車通学だったとき、その人が男子である確率を求めよ。", card: "condprob", fig: TB([["", "自転車", "その他", "計"], ["男子", "10", "12", "22"], ["女子", "6", "12", "18"], ["計", "16", "24", "40"]], [{ mark: [[1, 1], [2, 1], [3, 1]] }, { mark: [[1, 1]], note: "16 人のうち 10 人" }]), talk: ["ao", "今度は「自転車通学だったとき」だ。見る場所が、横から縦に変わった！"],
          steps: [
            { ask: "全体になるのは？", pick: ["自転車通学の16人", "男子の22人", "クラスの40人"], say: ["「男子である確率」だから、男子は分子のほうだよ。", "自転車通学だと、もう分かっているよ。"], go: 1 },
            { ask: "その中で、男子は？", fill: "[10] 人", tip: "「自転車」の列の、男子のところだよ。", go: 2 },
            { ask: "確率は？", pick: ["$5/8$", "$5/11$", "$1/4$"], say: ["分母は、男子の人数ではないよ。", "分母は、クラス全員ではないよ。"], line: "$10/16=5/8$" }],
          build: [
            { ask: "確率の式を作ろう。", kind: "calc", ans: "10/16", parts: ["10", "6", "÷16", "÷22", "÷40"], tip: "「自転車通学だったとき」だから、分母は自転車通学の人数だよ。", line: "$10/16$", go: 2 },
            { ask: "約分しよう。", fill: "[5/8]", keys: FR, tip: "分子と分母を 2 で割ろう。" }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "5/8", keys: FR, tip: "全体は自転車通学の人数だよ。", go: 2 }],
          why: "自転車通学の16人だけを全体と考える。その中で男子は10人なので、$10/16=5/8$。条件が変わると、分母が変わる。" },
        { q: "$P(A)=1/2$、$P(A∩B)=1/5$ のとき、条件付き確率 $P_{A}(B)$ を求めよ。", card: "condprob", fig: { k: "venn", base: {}, add: [{ fill: ["a", "ab"], put: { a: "全体" } }, { fill: ["ab"], put: { ab: "ここ" } }] }, talk: ["mio", "$P_{A}(B)$ の小さい A は、「A が起こったとき」という条件だよ。"],
          steps: [
            { ask: "公式は？ $P_{A}(B)=$", pick: ["$P(A∩B)÷P(A)$", "$P(A∩B)÷P(B)$", "$P(A)×P(B)$"], say: ["条件は A。割るのは A のほうだよ。", "それは独立なときの $P(A∩B)$ だよ。"], line: "$=1/5÷1/2$", go: 1 },
            { ask: "$1/2$ で割るのは、2 をかけるのと同じ。", fill: "$1/5×2=$[2/5]", keys: FR, tip: "分子だけに 2 をかけよう。", go: 2 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "(1/5)/(1/2)", parts: ["(1/5)", "(1/2)", "÷(1/2)", "÷(1/5)", "×(1/2)"], tip: "$P(A∩B)$ を $P(A)$ で割ろう。", go: 1 },
            { ask: "計算しよう。", fill: "[2/5]", keys: FR, tip: "$1/2$ で割るのは、2 をかけるのと同じだよ。", go: 2 }],
          write: [{ ask: "値を分数で入れよう。", kind: "num", ans: "2/5", keys: FR, tip: "$P(A∩B)$ を $P(A)$ で割ろう。", go: 2 }],
          why: "$P(A∩B)$ を $P(A)$ で割る。$1/5÷1/2=1/5×2=2/5$。" },
        { q: "当たり3本、はずれ7本の計10本のくじがある。引いたくじをもどさずに、A、B の2人がこの順に1本ずつ引くとき、2人とも当たる確率を求めよ。", card: "multiprob", fig: tree(["当", "外"], ["3/10", ""], ["2/9", "", "", ""], [{ a: true }, { b: [0] }, { hit: [0], sum: ["1/15"], note: "3/10 × 2/9 = 1/15" }]),
          steps: [
            { ask: "A が当たる確率は？", fill: "[3/10]", keys: FR, tip: "10本のうち、当たりは3本だよ。", go: 1 },
            { ask: "A が当たったあと、残りは9本。B が当たる確率は？", fill: "[2/9]", keys: FR, tip: "当たりも1本へっているよ。", go: 2 },
            { ask: "2つをかけて、約分しよう。", fill: "$3/10×2/9=$[1/15]", keys: FR, tip: "$6/90$ を 6 で約分しよう。", go: 3 }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "3/10×2/9", parts: ["3/10", "×2/9", "×3/10", "×3/9", "+2/9"], tip: "もどさないから、2人目は本数がへっているよ。", go: 2 },
            { ask: "約分して答えよう。", fill: "[1/15]", keys: FR, tip: "$6/90$ を約分しよう。", go: 3 }],
          write: [{ ask: "確率を、約分した分数で入れよう。", kind: "num", ans: "1/15", keys: FR, tip: "A が当たったあと、残りは何本？ 当たりは何本？", go: 3 }],
          why: "A が当たる確率は $3/10$。そのとき B が当たる確率は $2/9$。乗法定理より $3/10×2/9=1/15$。" },
        { q: "当たり3本、はずれ7本の計10本のくじがある。引いたくじをもどさずに、A、B の2人がこの順に1本ずつ引くとき、B が当たる確率を求めよ。", card: "multiprob", fig: tree(["当", "外"], ["3/10", "7/10"], ["2/9", "", "3/9", ""], [{ a: true, b: [0], hit: [0], sum: ["6/90"] }, { b: [2], hit: [2], sum: ["21/90"] }, { note: "合わせて 27/90 = 3/10" }]), talk: ["roku", "先に引くのと、あとに引くの、どちらが得でしょうか？ 計算で確かめますも。"],
          steps: [
            { ask: "A が当たり、B も当たる確率は？", fill: "$3/10×2/9=6/$[90]", tip: "分母どうしをかけよう。", go: 1 },
            { ask: "A がはずれ、B が当たる確率は？", fill: "$7/10×3/9=$[21]$/90$", tip: "A がはずれなら、当たりは3本のまま残っているよ。", go: 2 },
            { ask: "2つの場合は同時に起こらない。どうする？", pick: ["足す", "かける", "大きいほうを選ぶ"], say: ["かけるのは、続けて起こるときだよ。", "どちらの場合でも、B は当たるよ。"], go: 3 },
            { ask: "約分しよう。", fill: "[3/10]", keys: FR, tip: "分子と分母を 9 で割ろう。" }],
          build: [
            { ask: "式を作ろう。", kind: "calc", ans: "3/10×2/9+7/10×3/9", parts: ["3/10×2/9", "+7/10×3/9", "+7/10×2/9", "×7/10", "+3/10"], tip: "A が当たる場合と、はずれる場合に分けよう。", go: 2 },
            { ask: "計算して約分しよう。", fill: "[3/10]", keys: FR, tip: "$6/90+21/90$ だよ。", go: 3 }],
          write: [
            { ask: "式を書こう。", kind: "calc", ans: "3/10×2/9+7/10×3/9", keys: PR, tip: "A が当たる場合と、はずれる場合に分けて足そう。", go: 2 },
            { ask: "計算して、約分した分数で入れよう。", kind: "num", ans: "3/10", keys: FR, tip: "$6/90+21/90$ だよ。", go: 3 }],
          why: "$3/10×2/9+7/10×3/9=6/90+21/90=27/90=3/10$。A が当たる確率と同じ。くじは、引く順番で損や得がない。" }
      ],
      real: { q: "1000 個のちょうちんのうち、600 個は工房 A、400 個は工房 B の物で、つかない割合は A が 2 %、B が 7 % である。つかないちょうちんを1つ選んだとき、B の物である確率を求めよ。", card: "cause2", fig: old(3, 0, 6), talk: ["ao", "つかないちょうちんを集めてみたよ！ このうち、Bのは何個？"],
        steps: [
          { ask: "つかない物の個数を、それぞれ求めよう。", fill: "A は [12] 個、B は [28] 個", tip: "A は $600×0.02$、B は $400×0.07$ だよ。" },
          { ask: "「つかなかった」と分かっている。全体は？", pick: ["つかない40個", "全部の1000個", "B の400個"], say: ["つく物は、もう考えなくてよいよ。", "A の物かもしれないよ。"] },
          { ask: "約分して答えよう。", fill: "[7/10]", keys: FR, tip: "分子と分母を 4 で割ろう。", go: 1 }],
        build: [
          { ask: "つかない物の個数を、それぞれ求めよう。", fill: "A は [12] 個、B は [28] 個", tip: "A は $600×0.02$、B は $400×0.07$ だよ。" },
          { ask: "確率の式を作ろう。", kind: "calc", ans: "28/(12+28)", parts: ["28", "12", "÷(12+28)", "÷1000", "÷400"], tip: "分母は、つかない物の合計だよ。" },
          { ask: "約分して答えよう。", fill: "[7/10]", keys: FR, tip: "$28/40$ を約分しよう。", go: 1 }],
        write: [
          { ask: "つかない物は、それぞれ何個？", fill: "A は [12] 個、B は [28] 個", tip: "A は $600×0.02$、B は $400×0.07$ だよ。" },
          { ask: "確率を入れよう。（分数でも小数でもよい）", kind: "num", ans: "7/10", keys: ["/", "."], tip: "分母は、つかない物の合計だよ。", go: 1 }],
        why: "つかない物は、A が $600×0.02=12$ 個、B が $400×0.07=28$ 個。合わせて40個のうち B は28個なので、$28/40=7/10$。" }
    },

    "6-4": {
      demo: { q: "5枚のカードがあり、100 点が1枚、50 点が2枚、10 点が2枚である。1枚を引くとき、得点の期待値を求めよ。", fig: TB([["得点", "100", "50", "10"], ["確率", "", "", ""], ["かけると", "", "", ""]], [{ put: [[1, 1, "1/5"], [1, 2, "2/5"], [1, 3, "2/5"]] }, { put: [[2, 1, "20"], [2, 2, "20"], [2, 3, "4"]] }, { mark: [[2, 1], [2, 2], [2, 3]], note: "20 + 20 + 4 = 44（点）" }]), talk: [
        ["mio", "期待値は、「平均すると、何点くらいになりそうか」を表す数だよ。"],
        [1, "mio", "まず、それぞれの確率を表にするよ。全部足すと、ちゃんと 1 になるね。"],
        [2, "mio", "得点と確率を、縦にかける。$100×1/5=20$ のようにね。"],
        [3, "mio", "全部足して 44 点。これが期待値だよ。", "smile"]] },
      set: [
        { q: "得点とその確率が、図の表のようになるゲームがある。得点の期待値を求めよ。", card: "expect", fig: TB([["得点", "0", "8", "20"], ["確率", "1/2", "1/4", "1/4"], ["かけると", "", "", ""]], [{ put: [[2, 1, "0"], [2, 2, "2"], [2, 3, "5"]] }, { mark: [[2, 1], [2, 2], [2, 3]], note: "0 + 2 + 5 = 7（点）" }]),
          steps: [
            { ask: "期待値の求め方は？", pick: ["得点×確率を、全部足す", "得点を全部足して、3 で割る", "いちばん起こりやすい得点を選ぶ"], say: ["それだと、起こりやすさのちがいが入らないよ。", "それは、いちばん出やすい点というだけだよ。"] },
            { ask: "得点と確率をかけよう。", fill: "$8×1/4=$[2]、$20×1/4=$[5]", tip: "4 で割るのと同じだよ。", go: 1 },
            { ask: "全部足そう。", fill: "$0+2+5=$[7] 点", tip: "3つとも足すよ。", go: 2 }],
          build: [
            { ask: "期待値の式を作ろう。", kind: "calc", ans: "0×1/2+8×1/4+20×1/4", parts: ["0×1/2", "+8×1/4", "+20×1/4", "+8×1/2", "÷3"], tip: "表の上と下をかけて、全部足そう。", go: 1 },
            { ask: "計算しよう。", fill: "[7] 点", tip: "0 と 2 と 5 を足そう。", go: 2 }],
          write: [{ ask: "期待値を入れよう。", fill: "[7] 点", tip: "得点×確率を、全部足そう。", go: 2 }],
          why: "$0×1/2+8×1/4+20×1/4=0+2+5=7$ 点。" },
        { q: "1個のさいころを投げて、6 の目が出たら 60 点、2 か 4 の目が出たら 30 点、奇数の目が出たら 0 点とする。得点の期待値を求めよ。", card: "expect", fig: TB([["得点", "60", "30", "0"], ["確率", "", "", ""], ["かけると", "", "", ""]], [{ put: [[1, 1, "1/6"], [1, 2, "2/6"], [1, 3, "3/6"]] }, { put: [[2, 1, "10"], [2, 2, "10"], [2, 3, "0"]] }, { mark: [[2, 1], [2, 2], [2, 3]], note: "10 + 10 + 0 = 20（点）" }]), talk: ["ao", "6が出たら60点！ でも、いつも出るわけじゃないよね。平均すると、どれくらいだろう？"],
          steps: [
            { ask: "それぞれの確率を、分母 6 で表そう。", fill: "60点は [1]$/6$、30点は [2]$/6$、0点は [3]$/6$", tip: "当てはまる目の数を数えよう。足すと 6 になるよ。", go: 1 },
            { ask: "得点と確率をかけよう。", fill: "$60×1/6=$[10]、$30×2/6=$[10]", tip: "6 で割ってから、分子をかけよう。", go: 2 },
            { ask: "全部足そう。", fill: "[20] 点", tip: "0点の分は、足しても変わらないよ。", go: 3 }],
          build: [
            { ask: "期待値の式を作ろう。", kind: "calc", ans: "60×1/6+30×2/6", parts: ["60×1/6", "+30×2/6", "+30×1/6", "+0×3/6", "÷3"], tip: "30点になる目は、2つあるよ。", go: 2 },
            { ask: "計算しよう。", fill: "[20] 点", tip: "10 と 10 を足そう。", go: 3 }],
          write: [{ ask: "期待値を入れよう。", fill: "[20] 点", tip: "まず、得点ごとの確率を出そう。", go: 3 }],
          why: "$60×1/6+30×2/6+0×3/6=10+10+0=20$ 点。" },
        { q: "3枚の硬貨を同時に投げるとき、表が出る枚数の期待値を求めよ。", card: "expect", fig: TB([["枚数", "0", "1", "2", "3"], ["確率", "", "", "", ""], ["かけると", "", "", "", ""]], [{ put: [[1, 1, "1/8"], [1, 2, "3/8"], [1, 3, "3/8"], [1, 4, "1/8"]] }, { put: [[2, 1, "0"], [2, 2, "3/8"], [2, 3, "6/8"], [2, 4, "3/8"]] }, { mark: [[2, 1], [2, 2], [2, 3], [2, 4]], note: "12/8 = 3/2（枚）" }]),
          steps: [
            { ask: "全部で8通り。表が1枚と2枚の場合は、何通りずつ？", fill: "1枚は [3] 通り、2枚は [3] 通り", tip: "どの硬貨が表か（裏か）を考えよう。", go: 1 },
            { ask: "枚数×確率を、分母 8 で足そう。", fill: "$0+3/8+6/8+3/8=$[12]$/8$", tip: "分子どうしを足そう。", go: 2 },
            { ask: "約分すると？", pick: ["$3/2$ 枚", "$2/3$ 枚", "$1/2$ 枚"], say: ["分子と分母が逆だよ。", "12 と 8 を、それぞれ 4 で割ろう。"], go: 3 }],
          build: [
            { ask: "期待値の式を作ろう。", kind: "calc", ans: "0×1/8+1×3/8+2×3/8+3×1/8", parts: ["1×3/8", "+2×3/8", "+3×1/8", "+3×3/8", "+2×1/8"], tip: "表が1枚、2枚、3枚の確率は $3/8$、$3/8$、$1/8$ だよ。0枚の分は 0 だね。", go: 2 },
            { ask: "約分した分数で入れよう。", fill: "[3/2] 枚", keys: FR, tip: "$12/8$ を約分しよう。", go: 3 }],
          write: [{ ask: "期待値を、約分した分数で入れよう。", kind: "num", ans: "3/2", keys: FR, tip: "表が0枚、1枚、2枚、3枚の確率を先に出そう。", go: 3 }],
          why: "$0×1/8+1×3/8+2×3/8+3×1/8=12/8=3/2$ 枚。1枚あたり $1/2$ 枚の、3枚分とも考えられる。" },
        { q: "赤玉3個、白玉2個が入った袋から、同時に2個の玉を取り出す。取り出した赤玉の個数の期待値を求めよ。", card: "expect", fig: TB([["赤の個数", "0", "1", "2"], ["確率", "", "", ""], ["かけると", "", "", ""]], [{ put: [[1, 1, "1/10"], [1, 2, "6/10"], [1, 3, "3/10"]] }, { put: [[2, 1, "0"], [2, 2, "6/10"], [2, 3, "6/10"]] }, { mark: [[2, 1], [2, 2], [2, 3]], note: "12/10 = 6/5（個）" }]), talk: ["mio", "赤が0個、1個、2個の3つの場合があるよ。確率を足すと 1 になるか、途中で確かめると安心だね。"],
          steps: [
            { ask: "全部で $5C2=10$ 通り。赤1個と白1個になるのは？", fill: "$3×2=$[6] 通り", tip: "赤の選び方3通りと、白の選び方2通りだよ。" },
            { ask: "2個とも赤になるのは？", fill: "$3C2=$[3] 通り", tip: "3個から2個を選ぼう。", go: 1 },
            { ask: "個数×確率を足そう。", fill: "$1×6/10+2×3/10=$[12]$/10$", tip: "分子は $6+6$ だよ。", go: 2 },
            { ask: "約分しよう。", fill: "[6/5] 個", keys: FR, tip: "分子と分母を 2 で割ろう。", go: 3 }],
          build: [
            { ask: "期待値の式を作ろう。", kind: "calc", ans: "1×6/10+2×3/10", parts: ["1×6/10", "+2×3/10", "+2×1/10", "+3×3/10", "1×3/10"], tip: "赤1個は6通り、赤2個は3通りだよ。", go: 2 },
            { ask: "約分した分数で入れよう。", fill: "[6/5] 個", keys: FR, tip: "$12/10$ を約分しよう。", go: 3 }],
          write: [{ ask: "期待値を、約分した分数で入れよう。", kind: "num", ans: "6/5", keys: FR, tip: "赤が1個、2個になる確率を先に出そう。", go: 3 }],
          why: "赤1個の確率は $6/10$、2個の確率は $3/10$。$1×6/10+2×3/10=12/10=6/5$ 個。" },
        { q: "1個のさいころを投げて、1 の目が出たら 300 円、2 か 3 の目が出たら 90 円をもらえるゲームがある。参加料が 100 円のとき、このゲームは参加者にとって有利といえるか。", card: "expect", fig: TB([["金額", "300", "90", "0"], ["確率", "", "", ""], ["かけると", "", "", ""]], [{ put: [[1, 1, "1/6"], [1, 2, "2/6"], [1, 3, "3/6"]] }, { put: [[2, 1, "50"], [2, 2, "30"], [2, 3, "0"]], note: "期待値 80 円" }, { mark: [[2, 1], [2, 2], [2, 3]], note: "80 円 < 参加料 100 円" }]), talk: ["roku", "300円は、みりょく的ですも。でも、うかれる前に計算ですも。"],
          steps: [
            { ask: "金額と確率をかけよう。", fill: "$300×1/6=$[50]、$90×2/6=$[30]", tip: "6 で割ってから、分子をかけよう。", go: 1 },
            { ask: "もらえる金額の期待値は？", fill: "[80] 円", tip: "50 と 30 を足そう。", go: 2 },
            { ask: "参加料 100 円とくらべると？", pick: ["有利とはいえない", "有利といえる", "どちらともいえない"], say: ["平均してもらえるのは、参加料より多いかな？", "期待値と参加料の大きさで、くらべられるよ。"], go: 3 }],
          build: [
            { ask: "期待値の式を作ろう。", kind: "calc", ans: "300×1/6+90×2/6", parts: ["300×1/6", "+90×2/6", "+90×1/6", "-100", "÷2"], tip: "90円になる目は、2つあるよ。", go: 1 },
            { ask: "計算しよう。", fill: "[80] 円", tip: "50 と 30 を足そう。", go: 2 },
            { ask: "参加料 100 円とくらべると？", pick: ["有利とはいえない", "有利といえる"], say: ["平均してもらえるのは、参加料より多いかな？"], go: 3 }],
          write: [
            { ask: "もらえる金額の期待値を入れよう。", fill: "[80] 円", tip: "金額×確率を、全部足そう。", go: 2 },
            { ask: "参加料 100 円とくらべると？", pick: ["有利とはいえない", "有利といえる"], say: ["平均してもらえるのは、参加料より多いかな？"], go: 3 }],
          why: "期待値は $300×1/6+90×2/6=50+30=80$ 円。参加料の 100 円より小さいので、有利とはいえない。" }
      ],
      real: { q: "くじ 10 本のうち、1本は 1000 コイン、3本は 200 コイン、残りは 0 コインである。参加料を、もらえるコインの期待値と同じにする。参加料は何コインか。", card: "expect", fig: old(4, 0, 6), talk: ["roku", "くじは10本ですも。1000コインが1本、200コインが3本、のこりは、はずれ〜。"],
        steps: [
          { ask: "200 コインが当たる確率は？", pick: ["$3/10$", "$1/3$", "$1/10$"], say: ["分母は、くじ全部の本数だよ。", "200 コインの当たりは、3本あるよ。"] },
          { ask: "コインの数と確率を、それぞれかけよう。", fill: "$1000×1/10=$[100]、$200×3/10=$[60]", tip: "10 で割ってから、分子をかけよう。" },
          { ask: "参加料は？", fill: "[160] コイン", tip: "100 と 60 を足そう。", go: 1 }],
        build: [
          { ask: "期待値の式を作ろう。", kind: "calc", ans: "1000×1/10+200×3/10", parts: ["1000×1/10", "+200×3/10", "+200×1/10", "÷3", "+200"], tip: "コインの数×確率を、全部足そう。", line: "$1000×1/10+200×3/10$" },
          { ask: "計算しよう。", fill: "[160] コイン", tip: "100 と 60 を足そう。", go: 1 }],
        write: [
          { ask: "期待値の式を書こう。", kind: "calc", ans: "1000×1/10+200×3/10", keys: PR, tip: "コインの数×確率を、全部足そう。", line: "$1000×1/10+200×3/10$" },
          { ask: "計算しよう。", fill: "[160] コイン", tip: "100 と 60 を足そう。", go: 1 }],
        why: "$1000×1/10+200×3/10=100+60=160$ コイン。はずれの 0 コインは、足しても変わらない。" }
    }
  });

  /* ===== 町7 カゾエラ: 数学と人間の活動 ===== */
  const PK = ["×", "²", "³", "⁴"];
  // 位取りの表。top = 位、bits = 数字
  const places = (top, bits, add) => ({ k: "table", rows: [["位", ...top], ["数字", ...bits], ["位の数", ...top.map(() => "")]], add, head: true, side: true });
  const axisX = x => ["line", [[x[0], 0], [x[1], 0]], { arrow: true, w: 1.5 }], axisY = y => ["line", [[0, y[0]], [0, y[1]]], { arrow: true, w: 1.5 }];
  const plane = (x, y, base, add) => ({ k: "pic", eq: true, x, y, base: [axisX(x), axisY(y), ["txt", x[1] - .3, -.75, "x", 13], ["txt", -.6, y[1] - .3, "y", 13], ["txt", -.5, -.7, "O", 12], ...base], add });
  // 空間の座標の箱。点 P(a, b, c) を向かいの角にする
  const room = ([a, b, c], base, add, view = {}) => { const s = space, L = (p, q, o) => ["line", [s(...p), s(...q)], o || { w: 1.4 }], A = Math.max(a, 1) * 1.35, B = Math.max(b, 1) * 1.25, Q = c + .9 * Math.max(1, c / 4), D = { dash: true, w: 1.3 };
    return { k: "pic", eq: true, x: view.x || [-a * .85 - 1.2, B + 1.4], y: view.y || [-a * .72 - .9, Q + .7], base: [["line", [[0, 0], s(A, 0, 0)], { arrow: true, w: 1.5 }], ["line", [[0, 0], [B, 0]], { arrow: true, w: 1.5 }], ["line", [[0, 0], [0, Q]], { arrow: true, w: 1.5 }], ["txt", ...space(A + .5, -.1, 0), "x", 13], ["txt", B + .5, 0, "y", 13], ["txt", -.55, Q, "z", 13], ["txt", -.5, .45, "O", 12],
      L([a, 0, 0], [a, b, 0], D), L([0, b, 0], [a, b, 0], D), L([a, 0, c], [a, b, c], D), L([0, b, c], [a, b, c], D), L([0, 0, c], [a, 0, c], D), L([0, 0, c], [0, b, c], D), L([a, 0, 0], [a, 0, c], D), L([0, b, 0], [0, b, c], D), L([a, b, 0], [a, b, c], D), ...base(s)], add: add(s) }; };

  Object.assign(DRILLS, {
    "7-0": {
      demo: { q: "126 を素因数分解せよ。", fig: ladder(126, [2, 3, 3, 7]), talk: [
        ["mio", "素因数分解は、数を素数だけのかけ算にすること。小さい素数から順に割っていこう。"],
        [1, "mio", "2 で割ると 63、3 で割ると 21、もう一度 3 で割ると 7。7 は素数だから、ここで終わり。"],
        [2, "mio", "割った数と、最後に残った数をかけて $2×3²×7$。同じ素数は、指数でまとめるよ。", "smile"]] },
      set: [
        { q: "3けたの自然数 52□ が 9 の倍数になるとき、□ に入る数を求めよ。", card: "divrule", fig: { k: "pic", base: [["5", 92], ["2", 134], ["□", 176]].flatMap(([s, x], i) => [box(x, 26, 34, 38, WHITE), T(x + 17, 45, s === "□" ? "？" : s, 20, i === 2 ? 1 : 4)]), add: [[T(150, 90, "各位の数の和  5 + 2 + □", 14)], [box(176, 26, 34, 38, GOLD), T(193, 45, "2", 20), T(150, 118, "5 + 2 + 2 = 9", 15)]] }, talk: ["roku", "割り算をしなくても、数字を足すだけで、9 の倍数か分かるんですも。"],
          steps: [
            { ask: "9 の倍数の見分け方は？", pick: ["各位の数の和が 9 の倍数", "一の位が 9", "下2けたが 9 の倍数"], say: ["19 は、一の位が 9 でも 9 の倍数ではないね。", "それで分かるのは、4 や 25 の倍数だよ。"], go: 1 },
            { ask: "$5+2+$□ が 9 の倍数になるのは？", fill: "□ = [2]", tip: "$7+$□ $=9$ だよ。18 にするには、□ が大きすぎるね。", go: 2 }],
          build: [
            { ask: "□ を $x$ として、各位の数の和の式を作ろう。", kind: "rel", ans: "5+2+x=9", parts: ["5", "+2", "+x", "×x", "=9", "=18", "=52"], tip: "各位の数の和が 9 の倍数になればよいよ。□ は 0 から 9 までの数だね。", line: "$5+2+x=9$", go: 1 },
            { ask: "解こう。", fill: "□ = [2]", tip: "$7+x=9$ だよ。", go: 2 }],
          write: [{ ask: "□ に入る数を入れよう。", fill: "□ = [2]", tip: "各位の数の和が、9 の倍数になればよいよ。", go: 2 }],
          why: "各位の数の和が 9 の倍数なら、その数は 9 の倍数。$5+2+2=9$ なので □ は 2。$522=9×58$ で確かめられる。" },
        { q: "次の数を素因数分解せよ。", ex: "84", card: "j-prime", fig: ladder(84, [2, 2, 3, 7]),
          steps: [
            { ask: "小さい素数で、順に割っていこう。", fill: "$84÷2=$[42]、$42÷2=$[21]", tip: "半分、また半分にしていくよ。" },
            { ask: "21 を、さらに素数のかけ算に分けよう。", fill: "$21=3×$[7]", tip: "3 に何をかけると 21？", go: 1 },
            { ask: "答えはどれ？", pick: ["$2²×3×7$", "$2×3×7$", "$4×21$", "$2²×21$"], say: ["2 で2回割ったよ。", "4 も 21 も、素数ではないよ。", "21 は、まだ $3×7$ に分けられるよ。"], go: 2 }],
          build: [{ ask: "素因数分解した形を作ろう。", kind: "prime", ans: "2²×3×7", parts: ["2²", "2³", "×3", "×3²", "×7", "×21"], tip: "$84=2×42$、$42=2×21$、$21=3×7$ だよ。", go: 2 }],
          write: [{ ask: "素因数分解した形を書こう。", kind: "prime", ans: "2²×3×7", keys: PK, go: 2 }],
          why: "$84=2×42=2×2×21=2×2×3×7$。同じ素数をまとめて $2²×3×7$。" },
        { q: "48 の正の約数は全部で何個あるか。", card: "divnum", fig: { k: "table", rows: [["×", "1", "2", "4", "8", "16"], ["1", "", "", "", "", ""], ["3", "", "", "", "", ""]], add: [{ note: "48 = 2⁴ × 3" }, { put: [1, 2, 4, 8, 16].flatMap((v, i) => [[1, i + 1, String(v)], [2, i + 1, String(v * 3)]]), note: "5 × 2 = 10（個）" }], head: true, side: true }, talk: ["mio", "約数は、2 を何個使うか、3 を何個使うかで、1つに決まるよ。"],
          steps: [
            { ask: "まず、48 を素因数分解すると？", pick: ["$2⁴×3$", "$2³×3$", "$2⁴×3²$"], say: ["$8×3=24$ になるよ。", "$16×9=144$ になるよ。"], line: "$48=2⁴×3$", go: 1 },
            { ask: "使う個数の選び方は？ 0個の場合も数えよう。", fill: "2 は [5] 通り、3 は [2] 通り", tip: "2 は 0、1、2、3、4 個。3 は 0、1 個だよ。" },
            { ask: "2つをかけよう。", fill: "$5×2=$[10] 個", tip: "2 の使い方それぞれに、3 の使い方が2通りあるよ。", go: 2 }],
          build: [
            { ask: "$48=2⁴×3$ だね。約数の個数の式を作ろう。", kind: "calc", ans: "(4+1)×(1+1)", parts: ["(4+1)", "×(1+1)", "4", "×1", "+(1+1)"], tip: "「1個も使わない」場合があるから、1 を足すよ。", line: "$(4+1)×(1+1)$", go: 1 },
            { ask: "計算しよう。", fill: "[10] 個", tip: "5×2 だよ。", go: 2 }],
          write: [
            { ask: "まず、48 を素因数分解しよう。", kind: "prime", ans: "2⁴×3", keys: PK, line: "$48=2⁴×3$", go: 1 },
            { ask: "約数の個数を入れよう。", fill: "[10] 個", tip: "指数に 1 ずつ足して、かけよう。", go: 2 }],
          why: "$48=2⁴×3$。2 の使い方は5通り、3 の使い方は2通りなので、$(4+1)×(1+1)=10$ 個。" },
        { q: "36 と 60 の最大公約数を求めよ。", card: "gcd", fig: { k: "table", rows: [["36", "2", "2", "3", "3", ""], ["60", "2", "2", "3", "", "5"], ["共通", "", "", "", "", ""]], add: [{ mark: [[0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3]] }, { put: [[2, 1, "2"], [2, 2, "2"], [2, 3, "3"]], note: "2 × 2 × 3 = 12" }], side: true },
          steps: [
            { ask: "$36=2²×3²$、$60=2²×3×5$。両方に入っているのは？", pick: ["$2²$ と $3$", "$2²$ と $3²$", "$2²$ と $3$ と $5$"], say: ["60 には、3 は1個しか入っていないよ。", "36 には、5 は入っていないよ。"], line: "$2²×3$", go: 1 },
            { ask: "計算しよう。", fill: "[12]", tip: "4×3 だよ。", go: 2 }],
          build: [
            { ask: "最大公約数を、素数のかけ算で作ろう。", kind: "prime", ans: "2²×3", parts: ["2²", "2", "×3", "×3²", "×5"], tip: "$36=2²×3²$、$60=2²×3×5$。両方に入っている分だけだよ。", line: "$2²×3$", go: 1 },
            { ask: "計算しよう。", fill: "[12]", tip: "4×3 だよ。", go: 2 }],
          write: [{ ask: "最大公約数を入れよう。", fill: "[12]", tip: "それぞれを素因数分解して、共通する分だけをかけよう。", go: 2 }],
          why: "$36=2²×3²$、$60=2²×3×5$。共通する分をかけて $2²×3=12$。" },
        { q: "18 と 24 の最小公倍数を求めよ。", card: "gcd", fig: { k: "table", rows: [["18", "2", "", "", "3", "3"], ["24", "2", "2", "2", "3", ""], ["全部", "", "", "", "", ""]], add: [{ mark: [[0, 1], [1, 1], [1, 2], [1, 3], [0, 4], [1, 4], [0, 5]] }, { put: [[2, 1, "2"], [2, 2, "2"], [2, 3, "2"], [2, 4, "3"], [2, 5, "3"]], note: "2 × 2 × 2 × 3 × 3 = 72" }], side: true },
          steps: [
            { ask: "$18=2×3²$、$24=2³×3$。最小公倍数の作り方は？", pick: ["出てくる素数を、多いほうの個数でかける", "共通する素数だけをかける", "2つの数をそのままかける"], say: ["それは最大公約数の作り方だよ。", "$18×24=432$ も公倍数だけれど、もっと小さいものがあるよ。"], line: "$2³×3²$", go: 1 },
            { ask: "計算しよう。", fill: "[72]", tip: "8×9 だよ。", go: 2 }],
          build: [
            { ask: "最小公倍数を、素数のかけ算で作ろう。", kind: "prime", ans: "2³×3²", parts: ["2", "2³", "2⁴", "×3", "×3²"], tip: "$18=2×3²$、$24=2³×3$。多いほうの個数を使うよ。", line: "$2³×3²$", go: 1 },
            { ask: "計算しよう。", fill: "[72]", tip: "8×9 だよ。", go: 2 }],
          write: [{ ask: "最小公倍数を入れよう。", fill: "[72]", tip: "それぞれを素因数分解して、多いほうの個数でかけよう。", go: 2 }],
          why: "$18=2×3²$、$24=2³×3$。多いほうの個数でかけて $2³×3²=72$。" },
        { q: "$√(150n)$ が自然数となるような自然数 $n$ のうち、最小のものを求めよ。", card: "j-prime", fig: { k: "table", rows: [["150", "2", "3", "5", "5"], ["n", "", "", "", ""]], add: [{ mark: [[0, 3], [0, 4]], note: "5 は、もうペアがある" }, { put: [[1, 1, "2"], [1, 2, "3"]], mark: [[0, 1], [1, 1], [0, 2], [1, 2]], note: "n = 2 × 3" }], side: true }, talk: ["ao", "√ がはずれるのは、同じ数が2つずつあるときだったよね。足りない数を、$n$ であげればいいんだ！"],
          steps: [
            { ask: "$150=2×3×5²$。ペアになっていない素数は？", pick: ["2 と 3", "5 だけ", "2 と 3 と 5"], say: ["5 は2個あるから、ペアになっているよ。", "5 は $5²$ だから、もうペアだよ。"], go: 1 },
            { ask: "足りない分をかけよう。", fill: "$n=2×3=$[6]", tip: "2 と 3 を、1個ずつふやそう。", go: 2 },
            { ask: "確かめよう。", fill: "$√(150×6)=√900=$[30]", tip: "$30×30=900$ だよ。" }],
          build: [
            { ask: "$n$ を、素数のかけ算で作ろう。", kind: "prime", ans: "2×3", parts: ["2", "2²", "×3", "×3²", "×5"], tip: "$150=2×3×5²$。ペアになっていない素数を、1個ずつふやそう。", line: "$n=2×3$", go: 2 },
            { ask: "計算しよう。", fill: "$n=$[6]", tip: "2×3 だよ。" }],
          write: [{ ask: "$n$ の値を入れよう。", fill: "$n=$[6]", tip: "150 を素因数分解して、ペアになっていない素数をさがそう。", go: 2 }],
          why: "$150=2×3×5²$。2 と 3 がペアになればよいので、最小の $n$ は $2×3=6$。$√900=30$。" }
      ],
      real: { q: "12 分ごとに鳴る鐘と、18 分ごとに鳴る鐘が、いま同時に鳴った。次に同時に鳴るのは何分後か。", card: "gcd", fig: old(0, 0, 7), talk: ["ao", "いま、ゴーンとカーンが同時に鳴った！ 次はいつ？"],
        steps: [
          { ask: "求めるのは、12 と 18 の何？", pick: ["最小公倍数", "最大公約数", "和"], say: ["6 分後には、どちらの鐘もまだ鳴らないよ。", "30 分後に、12 分ごとの鐘は鳴るかな？"] },
          { ask: "$12=2²×3$、$18=2×3²$。最小公倍数の式は？", pick: ["$2²×3²$", "$2×3$", "$2³×3³$"], say: ["それは最大公約数だよ。", "それは 12 と 18 をそのままかけた数。もっと小さい公倍数があるよ。"], line: "$2²×3²$" },
          { ask: "計算しよう。", fill: "[36] 分後", tip: "4×9 だよ。", go: 1 }],
        build: [
          { ask: "12 と 18 の最小公倍数を、素数のかけ算で作ろう。", kind: "prime", ans: "2²×3²", parts: ["2", "2²", "2³", "×3", "×3²"], tip: "$12=2²×3$、$18=2×3²$。多いほうの個数を使うよ。", line: "$2²×3²$" },
          { ask: "計算しよう。", fill: "[36] 分後", tip: "4×9 だよ。", go: 1 }],
        write: [
          { ask: "12 と 18 の最小公倍数を、素因数分解した形で書こう。", kind: "prime", ans: "2²×3²", keys: PK, tip: "$12=2²×3$、$18=2×3²$ だよ。", line: "$2²×3²$" },
          { ask: "何分後か入れよう。", fill: "[36] 分後", tip: "4×9 だよ。", go: 1 }],
        why: "$12=2²×3$、$18=2×3²$ の最小公倍数は $2²×3²=36$。36 分後に、12 分ごとの鐘は3回目、18 分ごとの鐘は2回目が鳴る。" }
    },

    "7-1": {
      demo: { q: "互除法を用いて、119 と 51 の最大公約数を求めよ。", fig: squares(119, 51), talk: [
        ["mio", "縦 51、横 119 の長方形を、同じ大きさの正方形でしきつめたい。いちばん大きい正方形はどれくらいかな？"],
        [1, "mio", "まず1辺 51 の正方形を切り取ると、2枚取れて 17 残る。$119=51×2+17$ だね。"],
        [2, "mio", "残りの細長い部分は、1辺 17 の正方形でぴったり。$51=17×3$。だから最大公約数は 17 だよ。", "smile"]] },
      set: [
        { q: "100 を 7 で割った商を $q$、余りを $r$ とする。$100=7q+r$ となる $q$ と $r$ を求めよ。ただし、$0≦r<7$ とする。", card: "euclid", fig: { k: "pic", base: [box(20, 44, 260, 34, WHITE), T(150, 28, "100", 15)], add: [[...Array.from({ length: 14 }, (_, i) => box(20 + i * 18.2, 44, 18.2, 34, BLUE)), T(147, 96, "7 が 14 個", 13)], [box(274.8, 44, 5.2, 34, GOLD), T(272, 96, "2", 15), T(150, 124, "100 = 7 × 14 + 2", 16)]] }, talk: ["mio", "互除法は、割り算の「余り」を使う方法。まず、割り算を式で書くところから始めよう。"],
          steps: [
            { ask: "$7×14=98$、$7×15=105$。100 をこえない商は？", fill: "$q=$[14]", tip: "105 は、100 をこえてしまうよ。", go: 1 },
            { ask: "残りが余りだよ。", fill: "$r=100-98=$[2]", tip: "100 から 98 を引こう。", go: 2 }],
          build: [
            { ask: "100 を、7 のかけ算と余りの足し算で作ろう。", kind: "calc", lead: "100=", ans: "7×14+2", parts: ["7", "×14", "×13", "+2", "+1", "+3"], tip: "$7×14=98$ だよ。", line: "$100=7×14+2$", go: 1 },
            { ask: "商と余りを入れよう。", fill: "$q=$[14]、$r=$[2]", tip: "7 にかけた数が商だよ。", go: 2 }],
          write: [{ ask: "$q$ と $r$ を入れよう。", fill: "$q=$[14]、$r=$[2]", tip: "余りは、7 より小さくなるよ。", go: 2 }],
          why: "$100=7×14+2$。余りは割る数より小さいので、$q=14$、$r=2$。" },
        { q: "互除法を用いて、135 と 60 の最大公約数を求めよ。", card: "euclid", fig: squares(135, 60),
          steps: [
            { ask: "大きいほうを、小さいほうで割ろう。", fill: "$135=60×2+$[15]", tip: "$60×2=120$ だよ。", line: "$135=60×2+15$", go: 1 },
            { ask: "次にする割り算は？", pick: ["$60÷15$", "$135÷15$", "$15÷2$"], say: ["次は「割った数」を「余り」で割るよ。", "商の 2 は、もう使わないよ。"], line: "$60=15×4$", go: 2 },
            { ask: "割り切れたね。最大公約数は？", fill: "[15]", tip: "最後に割った数が答えだよ。" }],
          build: [
            { ask: "1回目の割り算の式を作ろう。", kind: "calc", lead: "135=", ans: "60×2+15", parts: ["60", "×2", "×3", "+15", "+45", "+5"], tip: "$60×2=120$ だよ。", line: "$135=60×2+15$", go: 1 },
            { ask: "次は 60 を 15 で割ると、割り切れるね。最大公約数は？", fill: "[15]", tip: "最後に割った数が答えだよ。", go: 2 }],
          write: [{ ask: "最大公約数を入れよう。", fill: "[15]", tip: "$135÷60$ の余りで、60 を割ってみよう。", go: 2 }],
          why: "$135=60×2+15$、$60=15×4$。割り切れたときの、割った数 15 が最大公約数。" },
        { q: "互除法を用いて、253 と 161 の最大公約数を求めよ。", card: "euclid", fig: squares(253, 161), talk: ["ao", "253 も 161 も、何で割れるか見ただけじゃ分からない！ でも、割り算をくり返せばいいんだよね。"],
          steps: [
            { ask: "割って、余りを出そう。", fill: "$253=161×1+$[92]", tip: "253 から 161 を引こう。", go: 1 },
            { ask: "次は 161 を 92 で割るよ。", fill: "$161=92×1+$[69]", tip: "161 から 92 を引こう。", go: 2 },
            { ask: "次は 92 を 69 で割るよ。", fill: "$92=69×1+$[23]", tip: "92 から 69 を引こう。", go: 3 },
            { ask: "$69=23×3$ で割り切れた。最大公約数は？", fill: "[23]", tip: "最後に割った数が答えだよ。", go: 4 }],
          build: [
            { ask: "余りを順に入れよう。", fill: "$253÷161$ は余り [92]、$161÷92$ は余り [69]", tip: "割った数を、次は余りで割るよ。", go: 2 },
            { ask: "割り切れるまで続けよう。", fill: "$92÷69$ は余り [23]、$69÷23$ は余り [0]", tip: "$23×3=69$ だよ。", go: 4 },
            { ask: "最大公約数は？", fill: "[23]", tip: "最後に割った数が答えだよ。" }],
          write: [{ ask: "最大公約数を入れよう。", fill: "[23]", tip: "「割った数」を「余り」で割る。余りが 0 になるまで続けよう。", go: 4 }],
          why: "余りは 92、69、23、0 と小さくなる。$69=23×3$ で割り切れたので、最大公約数は 23。$253=23×11$、$161=23×7$。" },
        { q: "方程式 $4x=7y$ を満たす整数 $x$、$y$ を、整数 $k$ を用いてすべて表せ。", card: "diophan", fig: { k: "table", rows: [["k", "0", "1", "2", "3"], ["x", "", "", "", ""], ["y", "", "", "", ""]], add: [{ put: [[1, 1, "0"], [1, 2, "7"], [1, 3, "14"], [1, 4, "21"]], note: "x は 7 の倍数" }, { put: [[2, 1, "0"], [2, 2, "4"], [2, 3, "8"], [2, 4, "12"]], note: "x = 7k、y = 4k" }], head: true, side: true }, talk: ["mio", "4 と 7 には、共通の約数が 1 しかないね。これを「互いに素」というよ。ここが大事なんだ。"],
          steps: [
            { ask: "$4x=7y$ の右がわは 7 の倍数。4 と 7 は互いに素だから？", pick: ["$x$ が 7 の倍数", "$x$ が 4 の倍数", "$y$ が 7 の倍数"], say: ["$4x$ が 7 で割り切れるには、$x$ に 7 が必要だよ。", "右がわには、もう 7 があるよ。左がわの $x$ を考えよう。"], line: "$x=7k$", go: 1 },
            { ask: "$x=7k$ を入れると $4×7k=7y$。$y$ は？", fill: "$y=$[4]$k$", tip: "両辺を 7 で割ろう。", go: 2 }],
          build: [
            { ask: "$k$ の前の数を入れよう。（正の数で）", fill: "$x=$[7]$k$、$y=$[4]$k$", tip: "$4x$ が 7 で割り切れるのは、$x$ が何の倍数のとき？", go: 2 }],
          write: [{ ask: "$k$ の前の数を入れよう。（正の数で）", fill: "$x=$[7]$k$、$y=$[4]$k$", tip: "4 と 7 は互いに素だよ。", go: 2 }],
          why: "4 と 7 は互いに素なので、$x$ は 7 の倍数。$x=7k$ とおくと $y=4k$（$k$ は整数）。" },
        { q: "方程式 $5x-3y=1$ の整数解をすべて求めよ。", card: "diophan", fig: { k: "table", rows: [["x", "", "", "", ""], ["y", "", "", "", ""]], add: [{ put: [[0, 1, "2"], [1, 1, "3"]], mark: [[0, 1], [1, 1]], note: "まず、1組見つける" }, { put: [[0, 2, "5"], [0, 3, "8"], [0, 4, "11"], [1, 2, "8"], [1, 3, "13"], [1, 4, "18"]], note: "x は 3 ずつ、y は 5 ずつふえる" }], side: true }, talk: ["roku", "まず1組、見つけますも。そのあと、同じ歩はばで、どこまでも進めますも。"],
          steps: [
            { ask: "$x=2$ のとき、$y$ は？", fill: "$5×2-3y=1$ より $y=$[3]", tip: "$3y=9$ だよ。", go: 1 },
            { ask: "$5×2-3×3=1$ との差を取ると、どうなる？", pick: ["$5(x-2)-3(y-3)=0$", "$5(x-2)-3(y-3)=1$", "$5(x-3)-3(y-2)=0$"], say: ["$1-1$ は 0 だよ。", "$x$ には 2、$y$ には 3 が入ったね。"], line: "$5(x-2)=3(y-3)$" },
            { ask: "5 と 3 は互いに素。$k$ を整数とすると？", fill: "$x-2=$[3]$k$、$y-3=$[5]$k$", tip: "左がわは 3 の倍数だから、$x-2$ が 3 の倍数だよ。" },
            { ask: "すべての解は？", pick: ["$x=3k+2$、$y=5k+3$", "$x=5k+2$、$y=3k+3$", "$x=3k$、$y=5k$"], say: ["$x$ は 3 ずつ、$y$ は 5 ずつ動くよ。", "見つけた1組 (2, 3) を、足すのを忘れているよ。"], go: 2 }],
          build: [
            { ask: "$x=2$ のときの $y$ は？", fill: "$y=$[3]", tip: "$10-3y=1$ だよ。", go: 1 },
            { ask: "(2, 3) から出発する形で、すべての解を表そう。", fill: "$x=$[3]$k+2$、$y=$[5]$k+3$", tip: "$5(x-2)=3(y-3)$。$x-2$ は 3 の倍数だよ。", go: 2 }],
          write: [
            { ask: "$x=2$ のときの $y$ は？", fill: "$y=$[3]", tip: "$10-3y=1$ だよ。", go: 1 },
            { ask: "その組から出発する形で、すべての解を表そう。（$k$ は整数、$k$ の前は正の数）", fill: "$x=$[3]$k+$[2]、$y=$[5]$k+$[3]", tip: "$5(x-2)=3(y-3)$。5 と 3 は互いに素だよ。", go: 2 }],
          why: "$x=2$、$y=3$ が解の1つ。$5(x-2)=3(y-3)$ で、5 と 3 は互いに素なので、$x=3k+2$、$y=5k+3$（$k$ は整数）。" }
      ],
      real: { q: "縦 323 cm、横 437 cm の床に、同じ大きさの正方形のタイルをすきまなくしきつめる。できるだけ大きいタイルを使うとき、タイルの1辺の長さを求めよ。", card: "euclid", fig: old(1, 0, 7), talk: ["ao", "437÷323 の余りは 114！ よし、この調子で割っていこう！"],
        steps: [
          { ask: "求めるのは、323 と 437 の何？", pick: ["最大公約数", "最小公倍数"], say: ["タイルは床より小さいね。縦も横も割り切れる長さだよ。"] },
          { ask: "$437=323×1+114$。次は 323 を 114 で割ろう。", fill: "$323=114×2+$[95]", tip: "$114×2=228$ だよ。" },
          { ask: "次は 114 を 95 で割ろう。", fill: "$114=95×1+$[19]", tip: "114 から 95 を引こう。" },
          { ask: "$95=19×5$ で割り切れた。1辺は？", fill: "[19] cm", tip: "最後に割った数が答えだよ。", go: 1 }],
        build: [
          { ask: "互除法で、余りを順に入れよう。", fill: "$437÷323$ は余り [114]、$323÷114$ は余り [95]", tip: "割った数を、次は余りで割るよ。" },
          { ask: "続けよう。", fill: "$114÷95$ は余り [19]、$95÷19$ は余り [0]", tip: "$19×5=95$ だよ。" },
          { ask: "タイルの1辺は？", fill: "[19] cm", tip: "最後に割った数が答えだよ。", go: 1 }],
        write: [
          { ask: "1回目の割り算の式を書こう。", kind: "calc", ans: "323×1+114", keys: ["×", "+", "-", "(", ")"], pre: "437=", tip: "$437=323×$（商）$+$（余り）の形だよ。", line: "$437=323×1+114$" },
          { ask: "続けて、タイルの1辺を求めよう。", fill: "[19] cm", tip: "割った数を余りで割る。余りが 0 になるまで続けよう。", go: 1 }],
        why: "$437=323×1+114$、$323=114×2+95$、$114=95×1+19$、$95=19×5$。最大公約数は 19 なので、1辺 19 cm。縦に17枚、横に23枚ならぶ。" }
    },

    "7-2": {
      demo: { q: "二進法で表された数 $1110_{(2)}$ を十進法で表せ。", fig: places(["8", "4", "2", "1"], ["1", "1", "1", "0"], [{ put: [[2, 1, "8"], [2, 2, "4"], [2, 3, "2"], [2, 4, "0"]] }, { note: "8 + 4 + 2 + 0 = 14" }]), talk: [
        ["mio", "二進法は、0 と 1 だけで数を表す方法。右から順に、1、2、4、8 の位になるよ。"],
        [1, "mio", "1 が立っているのは、8 の位、4 の位、2 の位だね。"],
        [2, "mio", "立っている位の数を足して $8+4+2=14$。小さい (2) は、二進法で書いてあるという目印だよ。", "smile"]] },
      set: [
        { q: "次の二進法で表された数を、十進法で表せ。", ex: "10101_{(2)}", card: "binary", fig: places(["16", "8", "4", "2", "1"], ["1", "0", "1", "0", "1"], [{ put: [[2, 1, "16"], [2, 2, "0"], [2, 3, "4"], [2, 4, "0"], [2, 5, "1"]] }, { note: "16 + 4 + 1 = 21" }]),
          steps: [
            { ask: "いちばん左の 1 は、何の位？", pick: ["16 の位", "10000 の位", "5 の位"], say: ["二進法では、位が1つ上がると2倍になるよ。", "右から 1、2、4、8、… と数えよう。"] },
            { ask: "1 が立っている位の数を足すと？", pick: ["$16+4+1$", "$16+2+1$", "$1+1+1$"], say: ["2 の位は 0 だよ。", "1 は、その位の数が1つあるという印だよ。"], line: "$16+4+1$", go: 1 },
            { ask: "計算しよう。", fill: "[21]", tip: "16 と 4 で 20 だよ。", go: 2 }],
          build: [
            { ask: "位の数を足す式を作ろう。", kind: "calc", ans: "16+4+1", parts: ["16", "+8", "+4", "+2", "+1", "32"], tip: "右から 1、2、4、8、16 の位だよ。", line: "$16+4+1$", go: 1 },
            { ask: "計算しよう。", fill: "[21]", tip: "16 と 4 で 20 だよ。", go: 2 }],
          write: [{ ask: "十進法で入れよう。", fill: "[21]", tip: "右から 1、2、4、8、16 の位だよ。", go: 2 }],
          why: "右から 1、2、4、8、16 の位。$16+4+1=21$。" },
        { q: "十進法で表された数 20 を、二進法で表せ。", card: "tobinary", fig: places(["16", "8", "4", "2", "1"], ["", "", "", "", ""], [{ put: [[2, 1, "16"], [2, 2, "0"], [2, 3, "4"], [2, 4, "0"], [2, 5, "0"]], note: "20 = 16 + 4" }, { put: [[1, 1, "1"], [1, 2, "0"], [1, 3, "1"], [1, 4, "0"], [1, 5, "0"]] }]), talk: ["ao", "20コインを、16、8、4、2、1 のコイン1枚ずつで払う感じかな？ 大きいほうから使ってみよう。"],
          steps: [
            { ask: "20 から、まず 16 を引こう。残りは？", fill: "$20-16=$[4]", tip: "引けたので、16 の位は 1 だよ。" },
            { ask: "20 を位の数で表すと？", pick: ["$16+4$", "$16+2+2$", "$8+8+4$"], say: ["同じ位は、1回しか使えないよ。", "まず、いちばん大きい 16 を使おう。"], line: "$20=16+4$", go: 1 },
            { ask: "16、8、4、2、1 の位を順にならべると？", pick: ["$10100$", "$10010$", "$1010$", "$101$"], say: ["それだと $16+2=18$ だよ。", "それだと $8+2=10$ だよ。", "使わない位にも 0 を書こう。"], go: 2 }],
          build: [
            { ask: "20 を、位の数の足し算で作ろう。", kind: "calc", lead: "20=", ans: "16+4", parts: ["16", "+8", "+4", "+2", "+1"], tip: "大きい位から順に、引けるかどうかを調べよう。", line: "$20=16+4$", go: 1 },
            { ask: "16、8、4、2、1 の位を順に入れよう。", fill: "[1][0][1][0][0]", tip: "使った位は 1、使わない位は 0 だよ。", go: 2 }],
          write: [{ ask: "二進法で入れよう。", fill: "[10100]", tip: "20 を、16、8、4、2、1 の足し算で表そう。", go: 2 }],
          why: "$20=16+4$。16 の位と 4 の位が 1、ほかは 0 なので $10100_{(2)}$。" },
        { q: "2 で割る計算をくり返して、十進法の 45 を二進法で表せ。", card: "tobinary", fig: { k: "table", rows: [["数", "45", "", "", "", "", ""], ["商", "", "", "", "", "", ""], ["余り", "", "", "", "", "", ""]], add: [{ put: [[1, 1, "22"], [2, 1, "1"], [0, 2, "22"], [1, 2, "11"], [2, 2, "0"], [0, 3, "11"]] }, { put: [[1, 3, "5"], [2, 3, "1"], [0, 4, "5"], [1, 4, "2"], [2, 4, "1"], [0, 5, "2"], [1, 5, "1"], [2, 5, "0"], [0, 6, "1"], [1, 6, "0"], [2, 6, "1"]] }, { mark: [1, 2, 3, 4, 5, 6].map(i => [2, i]), note: "右から左へ読む → 101101" }], side: true, w: [1.5, 1, 1, 1, 1, 1, 1] }, talk: ["mio", "大きい数では、2 で割った余りを使う方法が便利だよ。余りは、右の位から順に決まっていくんだ。"],
          steps: [
            { ask: "$45÷2=22$ 余り 1。次の割り算は？", fill: "$22÷2=$[11] 余り [0]", tip: "22 は偶数だよ。", go: 1 },
            { ask: "続けよう。", fill: "$11÷2=$[5] 余り [1]、$5÷2=$[2] 余り [1]", tip: "奇数を 2 で割ると、余りは 1 だよ。" },
            { ask: "最後まで続けよう。", fill: "$2÷2=1$ 余り [0]、$1÷2=0$ 余り [1]", tip: "商が 0 になったら終わりだよ。", go: 2 },
            { ask: "余りは 1、0、1、1、0、1。あとから出たほうを左にならべると？", pick: ["$101101$", "$110110$", "$111100$"], say: ["いちばんあとに出た余りが、いちばん左だよ。逆の順に読もう。", "順番を入れかえずに、逆から読もう。"], go: 3 }],
          build: [
            { ask: "2 で割った余りを、順に入れよう。", fill: "45 → [1]、22 → [0]、11 → [1]", tip: "奇数なら余り 1、偶数なら余り 0 だよ。", go: 1 },
            { ask: "続けよう。", fill: "5 → [1]、2 → [0]、1 → [1]", tip: "奇数なら余り 1、偶数なら余り 0 だよ。", go: 2 },
            { ask: "余りを、あとから出たほうを左にしてならべよう。", fill: "[101101]", tip: "余りは 1、0、1、1、0、1 の順に出たね。", go: 3 }],
          write: [{ ask: "二進法で入れよう。", fill: "[101101]", tip: "2 で割った余りを、下の位から順にならべよう。", go: 3 }],
          why: "余りは順に 1、0、1、1、0、1。逆の順に読んで $101101_{(2)}$。$32+8+4+1=45$ で確かめられる。" },
        { q: "次の三進法で表された数を、十進法で表せ。", ex: "212_{(3)}", card: "nbase", fig: places(["9", "3", "1"], ["2", "1", "2"], [{ put: [[2, 1, "9×2"], [2, 2, "3×1"], [2, 3, "1×2"]] }, { note: "18 + 3 + 2 = 23" }]), talk: ["roku", "今度は 0、1、2 の3種類を使う、三進法ですも。位は、3倍ずつ大きくなりますも。"],
          steps: [
            { ask: "三進法の位は、右から何の位？", pick: ["1、3、9", "1、2、4", "1、10、100"], say: ["それは二進法だよ。", "それは、ふだん使う十進法だよ。"] },
            { ask: "位の数に、その位の数字をかけよう。", fill: "$9×2=$[18]、$3×1=$[3]、$1×2=$[2]", tip: "左から順に、9 の位、3 の位、1 の位だよ。", go: 1 },
            { ask: "全部足そう。", fill: "[23]", tip: "$18+3+2$ だよ。", go: 2 }],
          build: [
            { ask: "位の数×数字を足す式を作ろう。", kind: "calc", ans: "9×2+3×1+1×2", parts: ["9×2", "+3×1", "+1×2", "+4×2", "+2×1"], tip: "右から 1、3、9 の位だよ。", line: "$9×2+3×1+1×2$", go: 1 },
            { ask: "計算しよう。", fill: "[23]", tip: "$18+3+2$ だよ。", go: 2 }],
          write: [{ ask: "十進法で入れよう。", fill: "[23]", tip: "右から 1、3、9 の位だよ。", go: 2 }],
          why: "三進法の位は、右から 1、3、9。$9×2+3×1+1×2=18+3+2=23$。" },
        { q: "次の計算の結果を、二進法で表せ。", ex: "1011_{(2)}+110_{(2)}", card: "binary", fig: { k: "table", rows: [["", "", "1", "0", "1", "1"], ["＋", "", "", "1", "1", "0"], ["", "", "", "", "", ""]], add: [{ put: [[2, 5, "1"], [2, 4, "0"]], note: "1 + 1 = 10 なので、1 くり上がる" }, { put: [[2, 3, "0"], [2, 2, "0"], [2, 1, "1"]], mark: [1, 2, 3, 4, 5].map(i => [2, i]), note: "十進法では 11 + 6 = 17" }] }, talk: ["ao", "二進法の足し算！ $1+1$ は 2……じゃなくて、2 は使えないから、くり上がるんだ！"],
          steps: [
            { ask: "二進法で $1+1$ は？", pick: ["$10$", "$2$", "$11$"], say: ["二進法では、2 という数字を使わないよ。", "それは十進法の 3 だよ。"], go: 1 },
            { ask: "十進法に直して確かめよう。", fill: "$1011$ は [11]、$110$ は [6]", tip: "$8+2+1$ と $4+2$ だよ。" },
            { ask: "$11+6=17=16+1$。二進法で表すと？", pick: ["$10001$", "$1121$", "$1101$", "$10011$"], say: ["二進法で使えるのは 0 と 1 だけ。くり上げよう。", "$8+4+1=13$ になるよ。", "$16+2+1=19$ になるよ。"], go: 2 }],
          build: [
            { ask: "まず、十進法に直そう。", fill: "$1011$ は [11]、$110$ は [6]", tip: "$8+2+1$ と $4+2$ だよ。", go: 1 },
            { ask: "$11+6=17$。16、8、4、2、1 の位を順に入れよう。", fill: "[1][0][0][0][1]", tip: "$17=16+1$ だよ。", go: 2 }],
          write: [{ ask: "結果を二進法で入れよう。", fill: "[10001]", tip: "$1+1=10$ とくり上がるよ。十進法に直して確かめてもいいね。", go: 2 }],
          why: "下の位から足し、$1+1=10$ でくり上げると $10001_{(2)}$。十進法では $11+6=17=16+1$ で、合っている。" }
      ],
      real: { q: "5つの明かりは、左から 16、8、4、2、1 を表す。つける明かりを 1、消す明かりを 0 として、十進法の 22 を二進法で表せ。", card: "tobinary", fig: old(2, 0, 7), talk: ["roku", "左から 16、8、4、2、1 の明かりですも。ろうそくを22本、たのんでくださいも。"],
        steps: [
          { ask: "22 から 16 を引くと、残りは？", fill: "$22-16=$[6]", tip: "16 の明かりはつけるよ。" },
          { ask: "残りの 6 を、8、4、2、1 で作ると？", pick: ["$4+2$", "$4+1+1$", "$2+2+2$"], say: ["1 の明かりは、1つしかないよ。", "2 の明かりは、1つしかないよ。"], line: "$22=16+4+2$" },
          { ask: "信号は？", pick: ["$10110$", "$11010$", "$10010$", "$01101$"], say: ["それだと $16+8+2=26$ だよ。", "それだと $16+2=18$ だよ。", "それだと $8+4+1=13$ だよ。"], go: 1 }],
        build: [
          { ask: "22 を、明かりの数の足し算で作ろう。", kind: "calc", lead: "22=", ans: "16+4+2", parts: ["16", "+8", "+4", "+2", "+1"], tip: "大きい明かりから順に、使えるかどうかを調べよう。", line: "$22=16+4+2$" },
          { ask: "信号を、左から順に入れよう。", fill: "[1][0][1][1][0]", tip: "使った明かりは 1、使わない明かりは 0 だよ。", go: 1 }],
        write: [
          { ask: "22 を、明かりの数の足し算で表そう。", kind: "calc", ans: "16+4+2", keys: ["+", "-", "×", "(", ")"], pre: "22=", tip: "使えるのは 16、8、4、2、1 を1回ずつだよ。", line: "$22=16+4+2$" },
          { ask: "信号を、5けたの二進法で入れよう。", fill: "[10110]", tip: "使った明かりは 1、使わない明かりは 0 だよ。", go: 1 }],
        why: "$22=16+4+2$。16、4、2 の明かりをつけるので $10110_{(2)}$。" }
    },

    "7-3": {
      demo: { q: "座標平面上で、原点 O と点 P(6, 8) の距離を求めよ。", fig: plane([-3, 11], [-1.4, 9.6], [["pt", 6, 8, "P", 12, -4]], [[["line", [[0, 0], [6, 0]], { c: 0, w: 3 }], ["line", [[6, 0], [6, 8]], { c: 0, w: 3 }], ["txt", 3, -.8, "6", 13], ["txt", 6.7, 4, "8", 13]], [["line", [[0, 0], [6, 8]], { c: 1, w: 3 }], ["txt", 2.1, 4.6, "10", 14, 1]]]), talk: [
        ["mio", "点の位置は、右へいくつ、上へいくつ、という数の組で表せるね。これが座標だよ。"],
        [1, "mio", "O から P へ行くのに、右へ 6、上へ 8。直角三角形ができたよ。"],
        [2, "mio", "三平方の定理で $OP=√(6²+8²)=√100=10$。まっすぐな距離が計算で出せたね。", "smile"]] },
      set: [
        { q: "点 P(4, 3) と $x$ 軸に関して対称な点の座標を求めよ。", card: "space", fig: plane([-3, 7], [-4, 4.2], [["pt", 4, 3, "P(4, 3)", 26, -4]], [[["line", [[4, 3], [4, -3]], { dash: true, c: 0 }]], [["pt", 4, -3, "(4, −3)", 28, 2, 2]]]), talk: ["roku", "x 軸を折り目にして、ぱたんと折りますも。"],
          steps: [
            { ask: "$x$ 軸で折り返すと、変わらないのは？", pick: ["$x$ 座標", "$y$ 座標", "どちらも変わる"], say: ["上にあった点が、下にうつるよ。", "左右の位置は、動かないよ。"], go: 1 },
            { ask: "$y$ 座標は、符号が変わるよ。", fill: "(4, [-3])", tip: "上へ 3 が、下へ 3 になるよ。", go: 2 }],
          build: [{ ask: "座標を作ろう。", fill: "([4], [-3])", tip: "左右の位置は変わらず、上下が反対になるよ。", go: 2 }],
          write: [{ ask: "座標を (●,●) の形で書こう。", kind: "tuple", ans: "(4,-3)", tip: "左右の位置は変わらず、上下が反対になるよ。", go: 2 }],
          why: "$x$ 軸で折り返すと、$y$ 座標の符号だけが変わる。求める点は (4, -3)。" },
        { q: "座標平面上で、原点 O と点 P(2, 4) の距離を求めよ。", card: "dist3", fig: plane([-4, 7], [-1.2, 5.4], [["pt", 2, 4, "P", 12, -4]], [[["line", [[0, 0], [2, 0]], { c: 0, w: 3 }], ["line", [[2, 0], [2, 4]], { c: 0, w: 3 }], ["txt", 1, -.65, "2", 13], ["txt", 2.5, 2, "4", 13]], [["line", [[0, 0], [2, 4]], { c: 1, w: 3 }]]]),
          steps: [
            { ask: "三平方の定理に入れよう。", fill: "$2²+4²=$[20]", tip: "$4+16$ だよ。", line: "$OP=√20$", go: 1 },
            { ask: "$√20$ を簡単にすると？", pick: ["$2√5$", "$4√5$", "$10$"], say: ["$20=4×5$。外に出るのは $√4$ だよ。", "√ は、半分にする記号ではないよ。"], go: 2 }],
          build: [
            { ask: "距離の式を作ろう。", kind: "value", ans: "√20", parts: ["√(2²+4²)", "√(2+4)", "2²", "+4²"], tip: "2乗して足してから、√ をとるよ。", line: "$OP=√(2²+4²)=√20$", go: 1 },
            { ask: "簡単にした形を作ろう。", kind: "root", ans: "2√5", parts: ["2", "4", "√5", "√10", "√2"], tip: "$20=4×5$ だよ。", go: 2 }],
          write: [{ ask: "距離を、√ の中を小さくした形で書こう。", kind: "root", ans: "2√5", tip: "$2²+4²$ の √ をとろう。√ の中は、なるべく小さくね。", go: 2 }],
          why: "$OP=√(2²+4²)=√20=2√5$。" },
        { q: "図の直方体で、A(3, 0, 0)、B(0, 5, 0)、C(0, 0, 4) である。原点 O と向かい合う頂点 P の座標を求めよ。", card: "space", fig: room([3, 5, 4], s => [["pt", ...s(3, 0, 0), "A", -12, -4], ["pt", ...s(0, 5, 0), "B", 9, 11], ["pt", ...s(0, 0, 4), "C", 12, -8], ["pt", ...s(3, 5, 4), "P", 13, 0]], s => [[["line", [s(0, 0, 0), s(3, 0, 0), s(3, 5, 0)], { c: 0, w: 3 }]], [["line", [s(3, 5, 0), s(3, 5, 4)], { c: 1, w: 3 }]]]), talk: ["ao", "手前へ、右へ、上へ。3つの数があれば、空中の点も言い表せるんだね！"],
          steps: [
            { ask: "まず、P の真下の点を考えよう。", fill: "([3], [5], 0)", tip: "$x$ は A と同じ、$y$ は B と同じだけ進むよ。", go: 1 },
            { ask: "そこから、C と同じ高さまで上がるよ。", fill: "P(3, 5, [4])", tip: "C の $z$ 座標を見よう。", go: 2 }],
          build: [{ ask: "座標を入れよう。", fill: "P([3], [5], [4])", tip: "$x$ は A、$y$ は B、$z$ は C から読み取ろう。", go: 2 }],
          write: [{ ask: "P の座標を (●,●,●) の形で書こう。", kind: "tuple", ans: "(3,5,4)", tip: "$x$ は A、$y$ は B、$z$ は C から読み取ろう。", go: 2 }],
          why: "O から $x$ 軸の向きに 3、$y$ 軸の向きに 5、$z$ 軸の向きに 4 進んだ点。P(3, 5, 4)。" },
        { q: "点 P(5, 2, 4) と $zx$ 平面に関して対称な点の座標を求めよ。", card: "space", fig: room([5, 2, 4], s => [["pt", ...s(5, 2, 4), "P", -9, 13]], s => [[["line", [s(0, 0, 0), s(5, 0, 0), s(5, 0, 4), s(0, 0, 4)], { close: true, c: 0, w: 2.5, fill: "#2f6fd018" }]], [["line", [s(5, 2, 4), s(5, -2, 4)], { dash: true, c: 1 }], ["pt", ...s(5, -2, 4), "Q", -11, 0, 2]]], { x: [-6.4, 5], y: [-3.6, 5.8] }),
          steps: [
            { ask: "$zx$ 平面に垂直なのは、どの軸？", pick: ["$y$ 軸", "$x$ 軸", "$z$ 軸"], say: ["$x$ 軸は、$zx$ 平面の中にあるよ。", "$z$ 軸は、$zx$ 平面の中にあるよ。"], go: 1 },
            { ask: "垂直な向きの座標だけ、符号が変わるよ。", fill: "(5, [-2], 4)", tip: "平面の反対がわに、同じ距離だけ行くよ。", go: 2 }],
          build: [{ ask: "座標を入れよう。", fill: "([5], [-2], [4])", tip: "名前に出てこない文字の座標だけ、符号が変わるよ。", go: 2 }],
          write: [{ ask: "座標を (●,●,●) の形で書こう。", kind: "tuple", ans: "(5,-2,4)", tip: "$zx$ 平面は $y=0$ の平面だよ。", go: 2 }],
          why: "$zx$ 平面は $y=0$ の平面。垂直な向きの $y$ 座標だけ符号が変わり、(5, -2, 4)。" },
        { q: "座標空間で、原点 O と点 P(2, 4, 4) の距離を求めよ。", card: "dist3", fig: room([2, 4, 4], s => [["pt", ...s(2, 4, 4), "P", 12, 0]], s => [[["line", [s(0, 0, 0), s(2, 4, 0)], { c: 0, w: 3 }], ["line", [s(2, 4, 0), s(2, 4, 4)], { c: 0, w: 3 }]], [["line", [s(0, 0, 0), s(2, 4, 4)], { c: 1, w: 3.5 }]]]), talk: ["mio", "床の上の距離を出して、次に高さを合わせる。三平方の定理を2回使うのと同じことだよ。"],
          steps: [
            { ask: "距離の公式は？", pick: ["$√(x²+y²+z²)$", "$x+y+z$", "$√(x+y+z)$"], say: ["それは、軸に沿って歩いた道のりだよ。", "足す前に、それぞれを2乗するよ。"] },
            { ask: "数を入れよう。", fill: "$2²+4²+4²=$[36]", tip: "$4+16+16$ だよ。", line: "$OP=√36$", go: 1 },
            { ask: "√ をはずそう。", fill: "OP = [6]", tip: "2乗して 36 になる数だよ。", go: 2 }],
          build: [
            { ask: "√ の中の式を作ろう。", kind: "calc", ans: "2²+4²+4²", parts: ["2²", "+4²", "+4²", "+4", "+2"], tip: "それぞれを2乗して、足そう。", line: "$OP=√(2²+4²+4²)$", go: 1 },
            { ask: "距離は？", fill: "OP = [6]", tip: "$√36$ だよ。", go: 2 }],
          write: [{ ask: "距離を入れよう。", fill: "OP = [6]", tip: "3つの座標を2乗して足し、√ をとろう。", go: 2 }],
          why: "$OP=√(2²+4²+4²)=√36=6$。" }
      ],
      real: { q: "入口を原点 O とすると、水晶は点 P(2, 3, 6) の位置にある。1目盛りは 1 m である。入口から水晶まで光をまっすぐ通す管の長さ OP を求めよ。", card: "dist3", fig: old(3, 0, 7), talk: ["ao", "入口が原点！ 東へ2、北へ3、上へ6のところに、水晶が光ってる！"],
        steps: [
          { ask: "管の長さの式は？", pick: ["$√(2²+3²+6²)$", "$2+3+6$", "$√(2²+3²)$"], say: ["それは、かどを曲がって進む道のりだよ。", "それは床の上だけ。高さの 6 も入れよう。"], line: "$OP=√(2²+3²+6²)$" },
          { ask: "√ の中を計算しよう。", fill: "$4+9+36=$[49]", tip: "4 と 9 で 13 だよ。" },
          { ask: "√ をはずそう。", fill: "OP = [7] m", tip: "2乗して 49 になる数だよ。", go: 1 }],
        build: [
          { ask: "√ の中の式を作ろう。", kind: "calc", ans: "2²+3²+6²", parts: ["2²", "+3²", "+6²", "+6", "+3"], tip: "東、北、上の3つを、それぞれ2乗しよう。", line: "$OP=√(2²+3²+6²)$" },
          { ask: "管の長さは？", fill: "OP = [7] m", tip: "$√49$ だよ。", go: 1 }],
        write: [
          { ask: "管の長さを、√ の式で書こう。", kind: "value", ans: "√49", keys: ["√", "(", ")", "²", "+", "-"], pre: "OP=", tip: "東、北、上の3つを2乗して足し、√ をとろう。", line: "$OP=√(2²+3²+6²)$" },
          { ask: "計算しよう。", fill: "OP = [7] m", tip: "$√49$ だよ。", go: 1 }],
        why: "$OP=√(2²+3²+6²)=√(4+9+36)=√49=7$ m。" }
    }
  });
}
