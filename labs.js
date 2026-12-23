/* ラボ。図の中の丸いつまみを直接動かして、式や値がどう変わるかを確かめる画面です。
   ラボを足すときは、LABS に1つ書き足すだけで、一覧、操作、お題、記録、惑星からの入り口が付きます。
     id … 記録に使う名前(公開後は変えない)  course … 0=数学I 1=数学A 2=数学Ⅱ 3=数学B  planet … 惑星の番号(PLANETS の並び)
     w, h … 図の大きさ  init() … はじめの状態 s を返す
     draw(s, g) … 図の中身(SVG)。g はいまのお題の番号(なければ -1)。お題の目標を図に描くときに使う
     handles(s) … つまみ [{ id, x, y, label, text, dir, step, key }]。dir は "x" "y" "xy"。step は矢印キー1回分、key(s, ±1) は角度のような特別な動き
     move(s, id, x, y) … つまみを動かしたとき(x, y は図の中の位置)  tap(s, x, y) … 図をたたいたとき
     formula(s) … 式  read(s) … 値 [[名前, 値]]  extra(s) … 式の下に足す表示
     sliders(s) / slide(s, id, 値)、buttons(s) / press(s, id) … つまみ以外の操作  tick(s) … 動きの1コマ。続くあいだ true を返す
     thumb … 一覧の小さな絵だけ、はじめの状態から変えたい値
     goals … お題3つ [{ q: お題, ok(s): 達成か, found: わかったこと }]。指をはなしたとき(動きがあるときは止まったとき)に確かめる
   達成したお題は state.labs に "id-番号" で残る。計算は sum や quart など下の道具にまとめ、test/labs.test.js で別の求め方と照らし合わせている。 */
const Labs = (() => {
  /* ===== 計算と表示の道具 ===== */
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), snap = (v, step) => Math.round(v / step) * step;
  const rad = d => d * Math.PI / 180, near = (a, b, e = 1e-9) => Math.abs(a - b) < e, mod = (a, n) => (a % n + n) % n;
  const num = (v, d = 2) => { const t = String(Number(v.toFixed(d))); return t === "-0" ? "0" : t.replace("-", "−"); };
  const eq = (v, d = 2) => `${near(v, Number(v.toFixed(d)), 1e-7) ? "=" : "≒"} ${num(v, d)}`; // 丸めた値には ≒ を付ける
  const shift = v => v === 0 ? "" : ` ${v > 0 ? "−" : "+"} ${num(Math.abs(v))}`;          // (x − p) の − p
  const plus = (v, tail = "") => v === 0 ? "" : ` ${v < 0 ? "−" : "+"} ${tail && Math.abs(v) === 1 ? "" : num(Math.abs(v))}${tail}`;
  const lead = v => v === 1 ? "" : v === -1 ? "−" : num(v);
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const frac = (n, d) => { const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? num(n) : `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`; };
  const sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length;
  const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
  const median = a => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
  // 四分位数は教科書の決め方: 個数が奇数のとき、中央値をのぞいて前半と後半に分ける
  const quart = a => { const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length < 2 ? [b[0], b[0], b[0]] : [median(b.slice(0, k)), median(b), median(b.slice(b.length - k))]; };
  const corr = ps => { const X = ps.map(p => p[0]), Y = ps.map(p => p[1]), mx = mean(X), my = mean(Y), sx = sd(X), sy = sd(Y); return sx < 1e-9 || sy < 1e-9 ? null : mean(ps.map(([x, y]) => (x - mx) * (y - my))) / (sx * sy); };
  const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };
  // 「3、5、7」や全角の数字、読点、最後のコンマも読む。読めない言葉は bad に入れて画面で知らせる
  function parseData(text) {
    const words = text.normalize("NFKC").replace(/[−‐–ー]/g, "-").split(/[,、，､。;\/\s]+/).filter(Boolean), nums = [], bad = [];
    for (const w of words) { const v = Number(w); (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(w) && Math.abs(v) <= 1000 ? nums : bad).push(/^[-+]?(\d+\.?\d*|\.\d+)$/.test(w) && Math.abs(v) <= 1000 ? v : w); }
    return { nums: nums.slice(0, 20), bad, over: nums.length > 20 };
  }

  /* ===== 図の部品 ===== */
  const f = v => Number(v.toFixed(2));
  const line = (x1, y1, x2, y2, c = "ax") => `<line class="${c}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
  const text = (x, y, t, c = "", at = "middle") => `<text class="${c}" x="${f(x)}" y="${f(y)}" text-anchor="${at}">${t}</text>`;
  const rect = (x, y, w, h, c) => `<rect class="${c}" x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}"/>`;
  const dot = (x, y, r = 4, c = "pt") => `<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
  const path = (d, c) => `<path class="${c}" d="${d}"/>`;
  const poly = (pts, c) => `<polygon class="${c}" points="${pts.map(p => p.map(f).join(",")).join(" ")}"/>`;
  const clip = (x, y, w, h, inner) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${inner}</svg>`; // はみ出しを切る
  const plot = (fn, x0, x1, X, Y, c = "curve", n = 120) => path(Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return `${i ? "L" : "M"}${f(X(x))} ${f(clamp(Y(fn(x)), -2000, 2000))}`; }).join(""), c);
  function axes(X, Y, x0, x1, y0, y1, every = 2) {
    let o = ""; for (let x = x0; x <= x1; x++) o += line(X(x), Y(y0), X(x), Y(y1), "gr"); for (let y = y0; y <= y1; y++) o += line(X(x0), Y(y), X(x1), Y(y), "gr");
    o += line(X(x0), Y(0), X(x1), Y(0)) + line(X(0), Y(y0), X(0), Y(y1));
    for (let x = x0; x <= x1; x++) if (x && x % every === 0) o += text(X(x), Y(0) + 13, num(x), "sm");
    for (let y = y0; y <= y1; y++) if (y && y % every === 0) o += text(X(0) - 5, Y(y) + 4, num(y), "sm", "end");
    return o;
  }
  // 角のしるし。a0 から a1 (度、左回り)
  const arc = (x, y, r, a0, a1, c = "ang") => { const p = a => `${f(x + r * Math.cos(rad(a)))} ${f(y - r * Math.sin(rad(a)))}`; return path(`M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${p(a1)}`, c); };
  const star = (x, y, c = "goal") => poly(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4 : 9, a = rad(90 + i * 36); return [x + r * Math.cos(a), y - r * Math.sin(a)]; }), c);
  const bar = t => `<span class="ol">${t}</span>`;

  /* ===== 数学I ===== */
  const LABS = [];
  {
    const u = 17, ox = 52, oy = 34;
    LABS.push({
      id: "tiles", thumb: { a: 4, b: 1 }, course: 0, planet: 0, name: "パネル展開機", catch: "たてとよこを引っぱって、長方形を式にする", w: 360, h: 266,
      init: () => ({ a: 1, b: 1, x: 4.6 }),
      draw({ a, b, x }) {
        const X = x * u; let o = rect(ox, oy, X, X, "blue") + text(ox + X / 2, oy + X / 2 + 5, "x²", "lg");
        for (let i = 0; i < a; i++) o += rect(ox + X + i * u, oy, u, X, "yel") + text(ox + X + (i + .5) * u, oy + X / 2 + 4, "x");
        for (let i = 0; i < b; i++) o += rect(ox, oy + X + i * u, X, u, "yel") + text(ox + X / 2, oy + X + (i + .5) * u + 4, "x");
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) o += rect(ox + X + i * u, oy + X + j * u, u, u, "org") + text(ox + X + (i + .5) * u, oy + X + (j + .5) * u + 4, "1", "sm");
        return o + text(ox + (X + a * u) / 2, oy - 13, `x${plus(a)}`, "b") + text(ox - 8, oy + (X + b * u) / 2 + 4, `x${plus(b)}`, "b", "end");
      },
      handles: ({ a, b, x }) => [
        { id: "a", x: ox + (x + a) * u + 15, y: oy + x * u / 2, dir: "x", step: [u, 0], label: "よこの長さ", text: `x + ${a}` },
        { id: "b", x: ox + x * u / 2, y: oy + (x + b) * u + 15, dir: "y", step: [0, u], label: "たての長さ", text: `x + ${b}` }],
      move(s, id, x, y) { if (id === "a") s.a = clamp(Math.round((x - 15 - ox) / u - s.x), 0, 6); else s.b = clamp(Math.round((y - 15 - oy) / u - s.x), 0, 6); },
      sliders: s => [{ id: "x", min: 3.3, max: 5.9, step: .1, value: s.x, label: "x の長さそのものを変える", text: "" }], slide(s, id, v) { s.x = v; },
      formula: ({ a, b }) => `${a === b ? (a ? `(x + ${a})²` : "x²") : `${a ? `(x + ${a})` : "x"}${b ? `(x + ${b})` : " × x"}`} = x²${plus(a + b, "x")}${plus(a * b)}`,
      read: ({ a, b }) => [["青 x²", "1枚"], ["黄 x", `${a + b}枚`], ["橙 1", `${a * b}枚`]],
      goals: [
        { q: "パネルぜんぶで x² + 5x + 6 になる長方形を作ろう。", ok: s => s.a + s.b === 5 && s.a * s.b === 6, found: "たして5、かけて6になる2と3が、はみ出した長さになる。だから x² + 5x + 6 = (x + 2)(x + 3)。因数分解は、パネルを長方形に並べ直すことなんだ。" },
        { q: "こんどは x² + 8x + 12。黄色8枚、橙12枚にしよう。", ok: s => s.a + s.b === 8 && s.a * s.b === 12, found: "たして8になる組は、3と5や4と4もある。でも、かけて12になるのは2と6だけ。だから (x + 2)(x + 6) に決まるんだよ。" },
        { q: "黄色はちょうど6枚。そのまま橙をいちばん多くするには？", ok: s => s.a === 3 && s.b === 3, found: "正方形のときが最大だ。x² + 6x + 9 = (x + 3)²。6の半分の3を2乗すると9。この形は、あとで平方完成にも使うよ。" }]
    });
  }
  {
    const u = 20, X = x => 180 + x * u, by = 206, T = [[-1, 5], [-5, -1], [-5, -1, 3]];
    LABS.push({
      id: "abs", course: 0, planet: 0, name: "きょりレーダー", catch: "絶対値の不等式を、届くきょりで見る", w: 360, h: 266,
      init: () => ({ a: 0, r: 4 }),
      draw({ a, r }, g) {
        let o = clip(10, 6, 340, by - 6, rect(X(a - r), 6, 2 * r * u, by - 6, "beam") + plot(x => Math.abs(x - a), -8.5, 8.5, X, y => by - y * u, "curve", 340) + line(10, by - r * u, 350, by - r * u, "dash")) + line(10, by, 350, by);
        for (let x = -8; x <= 8; x++) o += line(X(x), by - 3, X(x), by + 3) + (x % 2 ? "" : text(X(x), by + 17, num(x), "sm"));
        o += line(X(a - r), by, X(a + r), by, "seg") + dot(X(a - r), by, 4) + text(X(a), 20, `y = |x${shift(a)}|`, "b") + text(14, by - r * u - 5, `きょり ${r}`, "sm", "start");
        if (g >= 0) T[g].forEach(x => o += star(X(x), by - 14)); return o;
      },
      handles: ({ a, r }) => [{ id: "a", x: X(a), y: by + 34, dir: "x", step: [u, 0], label: "レーダーの中心", text: num(a) }, { id: "r", x: X(a + r), y: by, dir: "x", step: [u, 0], label: "届くきょり", text: num(r) }],
      move(s, id, x) { const v = Math.round((x - 180) / u); if (id === "a") { s.a = clamp(v, -7, 7); s.r = Math.min(s.r, 8 - Math.abs(s.a)); } else s.r = clamp(v - s.a, 1, 8 - Math.abs(s.a)); },
      formula: ({ a, r }) => `|x${shift(a)}| ≦ ${r}　⇔　${num(a - r)} ≦ x ≦ ${num(a + r)}`,
      read: ({ a, r }) => [["中心", num(a)], ["きょり", r], ["はば", 2 * r]],
      goals: [
        { q: "2つの星 −1 と 5 が、ちょうど両はしになるように照らそう。", ok: s => s.a === 2 && s.r === 3, found: "中心は −1 と 5 のまん中の 2、きょりは 3。だから −1 ≦ x ≦ 5 は |x − 2| ≦ 3 と書ける。" },
        { q: "|x + 3| ≦ 2 の範囲を照らそう。中心はどこ？", ok: s => s.a === -3 && s.r === 2, found: "x + 3 は x − (−3) と同じ。だから中心は 3 ではなく −3 だ。|x − a| は「x と a のきょり」と読めばいいんだよ。" },
        { q: "3つの星 −5、−1、3 を、いちばんせまい範囲でぜんぶ照らそう。", ok: s => s.a === -1 && s.r === 4, found: "決め手は、いちばん遠い両はしの −5 と 3。まん中が −1 で、きょり 4。|x + 1| ≦ 4 だ。" }]
    });
  }
  {
    const A = [140, 130], B = [220, 130], R = 78, SPOT = { 2: [100, 92], 4: [84, 124], 8: [92, 158], 10: [118, 178], 6: [180, 108], 12: [180, 152], 3: [262, 104], 9: [262, 156], 1: [26, 34], 5: [334, 34], 7: [26, 236], 11: [334, 236] };
    const zone = n => (n % 2 === 0) ? (n % 3 === 0 ? 2 : 1) : (n % 3 === 0 ? 4 : 8), at = (x, y) => { const a = Math.hypot(x - A[0], y - A[1]) < R, b = Math.hypot(x - B[0], y - B[1]) < R; return a ? (b ? 2 : 1) : b ? 4 : 8; };
    const NAMES = ["∅（空集合）", `A ∩ ${bar("B")}`, "A ∩ B", "A", `${bar("A")} ∩ B`, "どちらか一方だけ", "B", "A ∪ B", `${bar("A ∪ B")}`, bar("B"), "両方に入る、または両方に入らない", `A ∪ ${bar("B")}`, bar("A"), bar("A ∩ B"), `${bar("A")} ∪ B`, "U（全体）"];
    const dy = 39 * Math.sqrt(R * R - 40 * 40) / 39, lens = `M180 ${f(130 - dy)}A${R} ${R} 0 0 1 180 ${f(130 + dy)}A${R} ${R} 0 0 1 180 ${f(130 - dy)}Z`, c = (p, s) => `M${p[0]} ${p[1] - R}A${R} ${R} 0 1 ${s} ${p[0]} ${p[1] + R}A${R} ${R} 0 1 ${s} ${p[0]} ${p[1] - R}Z`;
    const left = `M180 ${f(130 - dy)}A${R} ${R} 0 1 0 180 ${f(130 + dy)}A${R} ${R} 0 0 1 180 ${f(130 - dy)}Z`, right = `M180 ${f(130 - dy)}A${R} ${R} 0 1 1 180 ${f(130 + dy)}A${R} ${R} 0 0 0 180 ${f(130 - dy)}Z`;
    LABS.push({
      id: "venn", thumb: { on: 2 }, course: 0, planet: 1, name: "霧はらいスイッチ", catch: "ベン図をたたいて、集合を光らせる", w: 360, h: 260,
      init: () => ({ on: 0 }),
      draw({ on }) {
        let o = rect(4, 4, 352, 252, on & 8 ? "lit" : "fog") + path(left, on & 1 ? "lit" : "fog") + path(right, on & 4 ? "lit" : "fog") + path(lens, on & 2 ? "lit" : "fog") + path(c(A, 1), "ring") + path(c(B, 1), "ring2") + text(76, 48, "A：2の倍数", "b") + text(284, 48, "B：3の倍数", "b");
        for (const n in SPOT) { const [x, y] = SPOT[n], lit = on & zone(Number(n)); o += dot(x, y, 12, lit ? "chip on" : "chip") + text(x, y + 5, n, "b"); } return o;
      },
      handles: () => [], tap(s, x, y) { s.on ^= at(x, y); },
      buttons: s => [[1, "Aだけ"], [2, "重なり"], [4, "Bだけ"], [8, "円の外"]].map(([id, n]) => ({ id, label: n, on: !!(s.on & id) })), press(s, id) { s.on ^= Number(id); },
      formula: ({ on }) => NAMES[on],
      read: ({ on }) => { const ns = Object.keys(SPOT).map(Number).filter(n => on & zone(n)); return [["光っている数", ns.length ? ns.join(", ") : "なし"], ["個数", `${ns.length}個`]]; },
      goals: [
        { q: "「2の倍数だけど、3の倍数ではない数」だけを光らせよう。", ok: s => s.on === 1, found: `2、4、8、10 だね。「3の倍数ではない」は B の外側。だから A と「B の外」の重なり、A ∩ ${bar("B")} になる。` },
        { q: "「2の倍数、または3の倍数」をぜんぶ光らせよう。", ok: s => s.on === 7, found: "数学の「または」は、両方に当てはまる 6 と 12 も入れるんだ。個数は 6 + 4 − 2 = 8。重なりを2回数えないように引くんだよ。" },
        { q: "「2の倍数でなく、3の倍数でもない数」だけを光らせよう。", ok: s => s.on === 8, found: `「A でない」と「B でない」の両方だから、残るのは円の外だけ。${bar("A")} ∩ ${bar("B")} と ${bar("A ∪ B")} は、まったく同じ場所だ。これがド・モルガンの法則だよ。` }],
      zone, at
    });
  }
  {
    const Q = [200, 126, 62];
    const rel = s => { const d = Math.hypot(s.x - Q[0], s.y - Q[1]); return { d, pq: d + s.r <= Q[2] + 1e-6, qp: d + Q[2] <= s.r + 1e-6 }; };
    // 反例: 円1の中で、円2の外にある点
    const spot = (c1, c2) => { const d = Math.hypot(c1[0] - c2[0], c1[1] - c2[1]), k = (Math.max(c2[2], d - c1[2]) + d + c1[2]) / 2, e = d < 1e-6 ? [0, -1] : [(c1[0] - c2[0]) / d, (c1[1] - c2[1]) / d]; return [c2[0] + e[0] * k, c2[1] + e[1] * k]; };
    LABS.push({
      id: "cond", course: 0, planet: 1, name: "ならばの円", catch: "円を重ねて、「p ならば q」の真偽をためす", w: 360, h: 260,
      init: () => ({ x: 105, y: 126, r: 50 }),
      draw(s) {
        const { pq, qp } = rel(s), P = [s.x, s.y, s.r]; let o = dot(Q[0], Q[1], Q[2], "setq") + dot(s.x, s.y, s.r, "setp") + text(Q[0], Q[1] + Q[2] + 15, "q をみたすもの", "b") + text(s.x, s.y - s.r - 6, "p をみたすもの", "b");
        if (!pq) { const [x, y] = spot(P, Q); o += star(x, y, "bad"); } if (!qp) { const [x, y] = spot(Q, P); o += star(x, y, "bad2"); } return o;
      },
      handles: s => [{ id: "c", x: s.x, y: s.y, dir: "xy", step: [8, 8], label: "p の円の位置", text: `よこ${Math.round(s.x)}、たて${Math.round(s.y)}` }, { id: "r", x: s.x + s.r, y: s.y, dir: "x", step: [6, 0], label: "p の円の大きさ", text: String(Math.round(s.r)) }],
      move(s, id, x, y) { if (id === "r") { s.r = clamp(x - s.x, 24, Math.min(105, 346 - s.x)); if (Math.hypot(s.x - Q[0], s.y - Q[1]) < 1 && Math.abs(s.r - Q[2]) < 7) s.r = Q[2]; } else { s.x = clamp(x, 40, 346 - s.r); s.y = clamp(y, 40, 220); if (Math.hypot(s.x - Q[0], s.y - Q[1]) < 9) [s.x, s.y] = Q; if (s.x === Q[0] && s.y === Q[1] && Math.abs(s.r - Q[2]) < 7) s.r = Q[2]; } },
      formula: s => { const { pq, qp } = rel(s); return pq && qp ? "p は q の必要十分条件" : pq ? "p は q の十分条件（必要条件ではない）" : qp ? "p は q の必要条件（十分条件ではない）" : "p は q の必要条件でも十分条件でもない"; },
      read: s => { const { pq, qp } = rel(s); return [["p ならば q", pq ? "真" : "偽（赤い星が反例）"], ["q ならば p", qp ? "真" : "偽（紫の星が反例）"]]; },
      goals: [
        { q: "「p ならば q」が真になるように、p の円を動かそう。", ok: s => rel(s).pq && !rel(s).qp, found: "p の円が q の円にすっぽり入ると、反例の置き場所がなくなる。たとえば p が「6の倍数」、q が「3の倍数」のとき。p であれば十分、だから十分条件だ。" },
        { q: "こんどは、「q ならば p」だけを真にしよう。", ok: s => rel(s).qp && !rel(s).pq, found: "p の円が q をまるごと包んだね。q であるためには、まず p の中にいることが必要。だから必要条件なんだ。" },
        { q: "両方とも真にできるかな？", ok: s => rel(s).qp && rel(s).pq, found: "ぴったり重なったときだけだ。p と q は中身が同じ条件。これが必要十分条件で、「同値」とも言うよ。" }],
      rel, spot, Q
    });
  }
  {
    const u = 20, X = x => 180 + x * u, Y = y => 130 - y * u;
    const roots = ({ a, p, q }) => q === 0 ? [p] : -q / a > 0 ? [p - Math.sqrt(-q / a), p + Math.sqrt(-q / a)] : [];
    LABS.push({
      id: "parabola", course: 0, planet: 2, name: "放物線スキャナ", catch: "頂点と開きを、指でつまんで動かす", w: 360, h: 260,
      init: () => ({ a: 1, p: -2, q: 1 }),
      draw(s, g) {
        const { a, p, q } = s; return axes(X, Y, -8, 8, -6, 6) + clip(20, 10, 320, 240, line(X(p), 10, X(p), 250, "dash") + plot(x => a * (x - p) ** 2 + q, -8, 8, X, Y, "curve", 320)) + roots(s).filter(x => Math.abs(x) <= 8).map(x => dot(X(x), Y(0), 5, "hit")).join("") + (g === 0 ? star(X(2), Y(-3)) : "");
      },
      handles: ({ a, p, q }) => [{ id: "v", x: X(p), y: Y(q), dir: "xy", step: [u, u], label: "頂点", text: `(${num(p)}, ${num(q)})` }, { id: "a", x: X(p + 1), y: clamp(Y(q + a), 12, 248), dir: "y", step: [0, u / 2], label: "開き a", text: num(a) }],
      move(s, id, x, y) { if (id === "v") { s.p = clamp(Math.round((x - 180) / u), -6, 6) + 0; s.q = clamp(Math.round((130 - y) / u), -5, 5) + 0; } else { const v = clamp(snap((130 - y) / u - s.q, .5), -3, 3); if (v) s.a = v; else s.a = s.a > 0 ? -.5 : .5; } },
      formula: ({ a, p, q }) => `y = ${lead(a)}${p ? `(x${shift(p)})²` : "x²"}${plus(q)}`,
      read: s => { const r = roots(s); return [["頂点", `(${num(s.p)}, ${num(s.q)})`], ["軸", `x = ${num(s.p)}`], ["x軸との共有点", r.length ? `${r.length}個（x = ${r.map(v => num(v)).join(", ")}）` : "なし"]]; },
      goals: [
        { q: "頂点を星の (2, −3) に置こう。式の ( ) の中はどうなる？", ok: s => s.p === 2 && s.q === -3, found: "右へ2動かしたのに、式は (x − 2)²。x = 2 のとき ( ) の中が0になって、そこが頂点になるからだよ。" },
        { q: "上に凸で、x軸と2点で交わる放物線を作ろう。", ok: s => s.a < 0 && s.q > 0, found: "a がマイナスだと上に凸。頂点が x軸より上にあれば、下がっていくとちゅうで必ず2回、x軸を横切る。" },
        { q: "x軸に、ちょうど1点だけでふれさせよう。", ok: s => s.q === 0, found: "頂点が x軸の上に乗ったときだね。2つの交点が1つに重なった形で、方程式で言えば重解、判別式 D = 0 だ。" }],
      roots
    });
  }
  {
    const u = 29, X = x => 24 + x * u, Y = y => 226 - y * u, fy = ({ p, q }, x) => -q / (p * p) * (x - p) ** 2 + q;
    LABS.push({
      id: "cannon", course: 0, planet: 2, name: "荷物キャノン", catch: "いちばん高い点を決めて、荷物を飛ばす", w: 360, h: 262,
      init: () => ({ p: 3, q: 3, t: 1 }),
      draw(s, g) {
        let o = ""; for (let x = 0; x <= 11; x++) o += line(X(x), Y(0), X(x), Y(7), "gr") + text(X(x), Y(0) + 15, x, "sm"); for (let y = 1; y <= 7; y++) o += line(X(0), Y(y), X(11), Y(y), "gr") + text(X(0) - 6, Y(y) + 4, y, "sm", "end");
        o += line(X(0), Y(0), X(11.2), Y(0)) + line(X(0), Y(0), X(0), Y(7));
        if (g === 1) o += poly([[X(4), Y(0)], [X(5), Y(5)], [X(6), Y(0)]], "hill") + star(X(10), Y(0)); if (g === 0) o += star(X(8), Y(0)); if (g === 2) o += star(X(2), Y(3)) + star(X(6), Y(3));
        const x = 2 * s.p * s.t; return o + plot(v => fy(s, v), 0, 2 * s.p, X, Y, "dash") + line(X(s.p), Y(s.q), X(s.p), Y(0), "dash") + (x > 0 ? plot(v => fy(s, v), 0, x, X, Y) : "") + rect(X(x) - 7, Y(fy(s, x)) - 7, 14, 14, "box");
      },
      handles: ({ p, q }) => [{ id: "v", x: X(p), y: Y(q), dir: "xy", step: [u / 2, u / 2], label: "いちばん高い点", text: `(${num(p)}, ${num(q)})` }],
      move(s, id, x, y) { s.p = clamp(snap((x - 24) / u, .5), 1, 5.5); s.q = clamp(snap((226 - y) / u, .5), 1, 7); s.t = 0; },
      tick(s) { s.t = Math.min(1, s.t + .025); return s.t < 1; },
      formula: ({ p, q }) => `y = ${frac(-4 * q, 4 * p * p)} (x${shift(p)})²${plus(q)}`,
      read: ({ p, q }) => [["最高点", `(${num(p)}, ${num(q)})`], ["着地点", `x = ${num(2 * p)}`], ["最大値", num(q)]],
      goals: [
        { q: "星の x = 8 に、荷物を着地させよう。", ok: s => s.p === 4, found: "最高点の x は 4。発射地点 0 と着地点 8 の、ちょうどまん中だ。放物線は軸で左右対称だから、高さを変えても着地点は動かないよ。" },
        { q: "高さ5の山をこえて、x = 10 に着地させよう。", ok: s => s.p === 5 && s.q > 5, found: "頂点の y座標が、そのまま高さの最大値になる。上に凸の2次関数では、頂点を見れば最大値がわかるんだ。" },
        { q: "2つの星 (2, 3) と (6, 3) を、両方通るように飛ばそう。", ok: s => near(fy(s, 2), 3) && near(fy(s, 6), 3), found: "同じ高さの2点のまん中、x = 4 が軸。あとは高さを合わせると、y = −1/4 (x − 4)² + 4 に決まる。" }],
      fy
    });
  }
  {
    const cx = 160, cy = 172, R = 122, P = t => [cx + R * Math.cos(rad(t)), cy - R * Math.sin(rad(t))];
    const EX = { 0: ["0", "1", "0"], 30: ["1/2", "√3/2", "1/√3"], 45: ["1/√2", "1/√2", "1"], 60: ["√3/2", "1/2", "√3"], 90: ["1", "0", "なし"], 120: ["√3/2", "−1/2", "−√3"], 135: ["1/√2", "−1/√2", "−1"], 150: ["1/2", "−√3/2", "−1/√3"], 180: ["0", "−1", "0"] };
    LABS.push({
      id: "circle", course: 0, planet: 3, name: "三角比メーター", catch: "円の上の点を回して、sin・cos・tan を長さで見る", w: 360, h: 290,
      init: () => ({ t: 35 }),
      draw({ t }) {
        const [x, y] = P(t), tan = Math.tan(rad(t)); let o = path(`M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}`, "ring") + line(14, cy, 346, cy) + line(cx, 20, cx, 280) + line(cx + R, 6, cx + R, 284, "dash");
        o += text(cx + R + 6, cy + 15, "1", "sm", "start") + text(cx - R, cy + 15, "−1", "sm") + text(cx - 8, cy - R - 4, "1", "sm", "end");
        if (t !== 90) o += clip(0, 0, 360, 290, line(cx, cy, cx + R, cy - R * tan, "thin") + line(cx + R, cy, cx + R, cy - R * tan, "tan"));
        return o + line(cx, cy, x, y, "rad") + line(cx, cy, x, cy, "cos") + line(x, cy, x, y, "sin") + (t ? arc(cx, cy, 24, 0, t) : "") + text(cx + 38 * Math.cos(rad(t / 2)), cy - 38 * Math.sin(rad(t / 2)) + 4, `${t}°`, "b");
      },
      handles: ({ t }) => { const [x, y] = P(t); return [{ id: "p", x, y, dir: "xy", key: (s, k) => { s.t = clamp(s.t + k, 0, 180); }, label: "円の上の点", text: `${t}度` }]; },
      move(s, id, x, y) { let t = Math.atan2(cy - y, x - cx) * 180 / Math.PI; if (t < 0) t = x < cx ? 180 : 0; t = Math.round(t); for (const k in EX) if (Math.abs(t - k) <= 1) t = Number(k); s.t = t; },
      formula: ({ t }) => EX[t] ? `sin ${t}° = ${EX[t][0]}　cos ${t}° = ${EX[t][1]}　tan ${t}°${EX[t][2] === "なし" ? " はない" : ` = ${EX[t][2]}`}` : `点の座標 (cos ${t}°, sin ${t}°)`,
      read: ({ t }) => [["sin θ（赤・高さ）", num(Math.sin(rad(t)), 3)], ["cos θ（青・よこ）", num(Math.cos(rad(t)), 3)], ["tan θ（緑・傾き）", t === 90 ? "なし" : num(Math.tan(rad(t)), 3)]],
      goals: [
        { q: "赤（sin）と青（cos）を、同じ長さにしよう。", ok: s => s.t === 45, found: "45°だね。たてとよこが同じ長さだから、傾きの tan はちょうど1になる。" },
        { q: "cos θ を −1/2 にしよう。点はどこへ行く？", ok: s => s.t === 120, found: "90°をこえると、点は左がわへ。だから cos がマイナスになる。120°の cos は、60°の cos に − をつけた値だよ。" },
        { q: "sin 30° と同じ高さになる角が、もう1つある。どこかな？", ok: s => s.t === 150, found: "150°だ。左右をひっくり返しても高さは同じ。だから sin(180° − θ) = sin θ。三角形の問題で、角の答えが2つ出ることがあるのは、これが理由だよ。" }],
      EX
    });
  }
  {
    const u = 22, C = [138, 212], pos = s => ({ A: [C[0] + s.b * u, C[1]], B: [C[0] + s.a * u * Math.cos(rad(s.c)), C[1] - s.a * u * Math.sin(rad(s.c))] });
    const c2 = s => s.a ** 2 + s.b ** 2 - 2 * s.a * s.b * Math.cos(rad(s.c));
    LABS.push({
      id: "triangle", course: 0, planet: 3, name: "三角形ドック", catch: "辺と角を動かして、測れない辺の長さを知る", w: 360, h: 250,
      init: () => ({ a: 5, b: 6, c: 50 }),
      draw(s) {
        const { A, B } = pos(s), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], cb = mid(C, B), ab = mid(A, B);
        return poly([A, B, C], "tri") + line(B[0], B[1], B[0], C[1], "dash") + (B[0] < C[0] ? line(B[0], C[1], C[0], C[1], "dash") : "") + line(A[0], A[1], B[0], B[1], "sin") + (s.c === 90 ? path(`M${C[0] + 12} ${C[1]}v-12h-12`, "ang") : arc(C[0], C[1], 22, 0, s.c))
          + text(C[0] - 4, C[1] + 18, "C", "b") + text(A[0], A[1] + 28, "A", "b") + text(B[0], B[1] - 18, "B", "b") + text(cb[0] - 14, cb[1] - 4, `a = ${num(s.a)}`, "b", "end") + text((C[0] + A[0]) / 2, C[1] + 18, `b = ${num(s.b)}`, "b") + text(ab[0] + 9, ab[1] - 5, `c = ${num(Math.sqrt(c2(s)))}`, "red", "start") + text(C[0] + 40 * Math.cos(rad(s.c / 2)), C[1] - 34 * Math.sin(rad(s.c / 2)) + 4, `${s.c}°`, "b");
      },
      handles: s => { const { A, B } = pos(s); return [{ id: "B", x: B[0], y: B[1], dir: "xy", key: (s, k) => { s.c = clamp(s.c + k * 5, 15, 165); }, label: "頂点B（角C）", text: `a ${num(s.a)}、角C ${s.c}度` }, { id: "A", x: A[0], y: A[1], dir: "x", step: [u / 2, 0], label: "頂点A（辺b）", text: num(s.b) }]; },
      move(s, id, x, y) { if (id === "A") s.b = clamp(snap((x - C[0]) / u, .5), 2, 9); else { s.a = clamp(snap(Math.hypot(x - C[0], y - C[1]) / u, .5), 2, 6); let t = Math.atan2(C[1] - y, x - C[0]) * 180 / Math.PI; if (t < 0) t = x < C[0] ? 180 : 0; s.c = clamp(snap(t, 5), 15, 165); } },
      sliders: s => [{ id: "a", min: 2, max: 6, step: .5, value: s.a, label: "辺 a", text: num(s.a) }], slide(s, id, v) { s.a = v; },
      formula: s => `c² = a² + b² − 2ab cos C = ${num(s.a ** 2 + s.b ** 2)} ${Math.cos(rad(s.c)) < -1e-9 ? "+" : "−"} ${num(Math.abs(2 * s.a * s.b * Math.cos(rad(s.c))))} ${eq(c2(s))}`,
      read: s => [["辺 c", num(Math.sqrt(c2(s)))], ["角 C", `${s.c}°`], ["面積 ½ab sin C", num(s.a * s.b * Math.sin(rad(s.c)) / 2)]],
      extra: s => `<div class="versus"><p><span>a² + b²</span><i style="width:${f((s.a ** 2 + s.b ** 2) / 2.3)}%"></i><b>${num(s.a ** 2 + s.b ** 2)}</b></p><p class="r"><span>c²</span><i style="width:${f(c2(s) / 2.3)}%"></i><b>${num(c2(s))}</b></p></div>`,
      goals: [
        { q: "下の2本の帯 a² + b² と c² を、同じ長さにしよう。角Cは何度？", ok: s => s.c === 90, found: "90°のときだけ、c² = a² + b²。三平方の定理だね。cos 90° = 0 だから、余弦定理の − 2ab cos C が消えるんだ。" },
        { q: "c² が a² + b² より大きくなる三角形を作ろう。", ok: s => s.c > 90, found: "角Cが鈍角だと cos C はマイナス。引くはずの分が足し算に変わって、c がぐんと長くなる。" },
        { q: "a = 4、b = 6、角C = 60° の三角形を作ろう。c は測らずに求められる？", ok: s => s.a === 4 && s.b === 6 && s.c === 60, found: "c² = 16 + 36 − 2 × 4 × 6 × 1/2 = 28。だから c = 2√7 で、およそ 5.29。2辺とその間の角がわかれば、谷の向こうへ渡らなくてもいいんだよ。" }],
      c2, pos
    });
  }
  {
    const x0 = 22, W = 316, X = (s, v) => x0 + (v - s.lo) / (s.hi - s.lo) * W, by = 146;
    const range = s => { const lo = Math.min(0, ...s.v), hi = Math.max(30, ...s.v); s.lo = lo < 0 ? Math.floor(lo / 10) * 10 : 0; s.hi = Math.ceil(hi / 10) * 10; };
    const stack = v => v.map((a, i) => v.slice(0, i).filter(b => Math.abs(a - b) < 1e-9).length);
    LABS.push({
      id: "data", course: 0, planet: 4, name: "データ望遠鏡", catch: "データの点を動かして、平均と散らばりを変える", w: 360, h: 250,
      init: () => ({ v: [3, 5, 5, 7, 8, 10, 12], lo: 0, hi: 30, note: "" }),
      draw(s) {
        const m = mean(s.v), [q1, q2, q3] = quart(s.v), d = sd(s.v), lo = Math.min(...s.v), hi = Math.max(...s.v), P = v => X(s, v); let o = rect(P(m - d), 26, P(m + d) - P(m - d), by - 26, "beam") + text(P(m), 18, "平均 ± 標準偏差", "sm") + line(x0 - 8, by, x0 + W + 8, by);
        const st = (s.hi - s.lo) / 6; for (let i = 0; i <= 6; i++) o += line(P(s.lo + st * i), by - 3, P(s.lo + st * i), by + 3) + text(P(s.lo + st * i), by + 15, num(s.lo + st * i, 0), "sm");
        o += poly([[P(m), by + 18], [P(m) - 9, by + 34], [P(m) + 9, by + 34]], "goal") + text(clamp(P(m), 30, 330), by + 47, "平均", "b");
        const y = 216; return o + line(P(lo), y, P(q1), y) + line(P(q3), y, P(hi), y) + line(P(lo), y - 7, P(lo), y + 7) + line(P(hi), y - 7, P(hi), y + 7) + rect(P(q1), y - 11, P(q3) - P(q1), 22, "blue") + line(P(q2), y - 11, P(q2), y + 11, "sin") + text(clamp(P(q2), 30, 330), y + 27, "中央値", "red");
      },
      handles: s => { const k = stack(s.v); return s.v.map((v, i) => ({ id: String(i), x: X(s, v), y: by - 11 - k[i] * 14, dir: "dot", step: [(W / (s.hi - s.lo)), 0], label: `データ${i + 1}`, text: num(v) })); },
      move(s, id, x) { s.v[id] = clamp(Math.round(s.lo + (x - x0) / W * (s.hi - s.lo)), s.lo, s.hi) + 0; s.note = ""; },
      buttons: s => [{ id: "add", label: "点をふやす", off: s.v.length >= 20 }, { id: "del", label: "点をへらす", off: s.v.length <= 2 }],
      press(s, id) { if (id === "add") s.v.push(15); else s.v.pop(); s.note = ""; },
      input: s => ({ label: "数を直接入れる（コンマや読点で区切る）", value: s.v.map(v => String(v)).join(", ") }),
      type(s, t) { const { nums, bad, over } = parseData(t); s.note = [bad.length ? `「${bad.slice(0, 3).join("」「")}」は読めないので、のぞいています。` : "", over ? "使えるのは20個までです。" : "", nums.length ? "" : "数を1つ以上入れてください。"].join(""); if (nums.length) { s.v = nums; range(s); } },
      formula: s => { const m = mean(s.v); return `平均値 = ${num(sum(s.v))} ÷ ${s.v.length} ${eq(m)}`; },
      read: s => { const [q1, q2, q3] = quart(s.v); return [["平均値", num(mean(s.v))], ["中央値", num(q2)], ["標準偏差", num(sd(s.v))], ["個数", s.v.length], ["第1・第3四分位数", `${num(q1)}・${num(q3)}`], ["四分位範囲", num(q3 - q1)]]; },
      goals: [
        { q: "点を1つか2つだけ動かして、平均値と中央値を2以上ひきはなそう。", ok: s => Math.abs(mean(s.v) - median(s.v)) >= 2, found: "とびぬけた値が1つあるだけで、平均は引っぱられる。順番のまん中を見る中央値は、ほとんど動かない。だから両方見るんだよ。" },
        { q: "点をよせ集めて、標準偏差を2以下にしよう。", ok: s => s.v.length > 2 && sd(s.v) <= 2, found: "標準偏差は、平均からの離れ具合。点が平均の近くに集まるほど小さくなって、黄色い帯もせまくなる。" },
        { q: "平均値をちょうど10にしよう。ぜんぶ10にはしないこと！", ok: s => near(mean(s.v), 10) && sd(s.v) > 0, found: "平均は、シーソーがつり合う支点の位置。右にずれた分の合計と、左にずれた分の合計が同じになる場所だ。" }],
      range
    });
  }
  {
    const X = x => 48 + x * 27, Y = y => 226 - y * 21, inv = (x, y) => [clamp(snap((x - 48) / 27, .5), 0, 10), clamp(snap((226 - y) / 21, .5), 0, 10)];
    LABS.push({
      id: "corr", course: 0, planet: 4, name: "相関レーダー", catch: "散布図の点を動かして、相関係数をあやつる", w: 360, h: 260,
      init: () => ({ p: [[1, 4], [2, 7], [3, 2], [5, 6], [6, 3], [7, 8], [8, 5], [9, 7]] }),
      draw(s) {
        const mx = mean(s.p.map(p => p[0])), my = mean(s.p.map(p => p[1])); let o = rect(X(mx), Y(10), X(10) - X(mx), Y(my) - Y(10), "plus") + rect(X(0), Y(my), X(mx) - X(0), Y(0) - Y(my), "plus") + rect(X(0), Y(10), X(mx) - X(0), Y(my) - Y(10), "minus") + rect(X(mx), Y(my), X(10) - X(mx), Y(0) - Y(my), "minus");
        for (let i = 0; i <= 10; i += 2) o += text(X(i), Y(0) + 15, i, "sm") + text(X(0) - 7, Y(i) + 4, i, "sm", "end");
        return o + line(X(0), Y(0), X(10), Y(0)) + line(X(0), Y(0), X(0), Y(10)) + line(X(mx), Y(0), X(mx), Y(10), "dash") + line(X(0), Y(my), X(10), Y(my), "dash") + text(X(10) - 4, Y(10) + 14, "＋", "b", "end") + text(X(0) + 4, Y(0) - 5, "＋", "b", "start") + text(X(0) + 4, Y(10) + 14, "−", "b", "start") + text(X(10) - 4, Y(0) - 5, "−", "b", "end");
      },
      handles: s => s.p.map(([x, y], i) => ({ id: String(i), x: X(x), y: Y(y), dir: "dot", step: [13.5, 10.5], label: `点${i + 1}`, text: `(${num(x)}, ${num(y)})` })),
      move(s, id, x, y) { s.p[id] = inv(x, y); },
      formula: s => { const r = corr(s.p); return r === null ? "相関係数は求められない（ばらつきが0）" : `相関係数 r ${eq(r)}`; },
      read: s => { const r = corr(s.p); return [["ようす", r === null ? "—" : r >= .7 ? "強い正の相関" : r >= .2 ? "正の相関" : r > -.2 ? "ほとんど相関がない" : r > -.7 ? "負の相関" : "強い負の相関"]]; },
      extra: s => { const r = corr(s.p); return `<div class="rmeter" aria-hidden="true"><i style="left:${f(((r ?? 0) + 1) * 50)}%"></i><span>−1</span><span>0</span><span>1</span></div>`; },
      goals: [
        { q: "点を右上がりに並べて、相関係数を 0.9 以上にしよう。", ok: s => corr(s.p) >= .9, found: "点が「＋」の部屋に集まると、r は1に近づく。平均より大きいものどうし、小さいものどうしが組になっているからだ。" },
        { q: "こんどは r を −0.8 以下にしよう。", ok: s => corr(s.p) !== null && corr(s.p) <= -.8, found: "右下がりだと、一方が大きいとき、もう一方は小さい。点は「−」の部屋に集まる。" },
        { q: "r を −0.1 から 0.1 のあいだにしよう。どんな並べ方がある？", ok: s => corr(s.p) !== null && Math.abs(corr(s.p)) <= .1, found: "ばらばらでも、きれいな山の形でも0に近くなる。r が見ているのは「直線にどれだけ近いか」だけ。だから、図もいっしょに見ないとね。" }]
    });
  }

  /* ===== 数学A ===== */
  {
    const by = 214, H = 170;
    const faces = s => s.two ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6], pr = (s, k) => s.two ? (6 - Math.abs(k - 7)) / 36 : 1 / 6, cell = s => 320 / faces(s).length, X = (s, k) => 24 + (k - faces(s)[0] + .5) * cell(s);
    const total = s => sum(s.c), gap = s => total(s) ? Math.max(...faces(s).map(k => Math.abs(s.c[k] / total(s) - pr(s, k)))) : 1;
    const throwOne = s => { const d = () => 1 + Math.floor(Math.random() * 6); s.last = s.two ? [d(), d()] : [d()]; s.c[sum(s.last)]++; };
    const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    LABS.push({
      id: "dice", thumb: { c: [0, 8, 11, 9, 14, 7, 12, 0, 0, 0, 0, 0, 0], last: [4] }, course: 1, planet: 6, unit: "場合の数と確率", name: "サイコロ工場", catch: "何千回も投げて、確率に近づくようすを見る", w: 360, h: 256,
      init: () => ({ two: false, c: Array(13).fill(0), last: [], q: 0, k: 0, flag: 4 }),
      draw(s) {
        const n = total(s), w = cell(s), Yp = p => by - Math.min(1, p / .4) * H; let o = ""; for (const p of [.1, .2, .3, .4]) o += line(24, Yp(p), 344, Yp(p), "gr") + text(26, Yp(p) - 3, `${p * 100}%`, "sm", "start");
        for (const k of faces(s)) { const p = n ? s.c[k] / n : 0; o += rect(X(s, k) - w * .36, Yp(p), w * .72, by - Yp(p), "blue") + line(X(s, k) - w * .46, Yp(pr(s, k)), X(s, k) + w * .46, Yp(pr(s, k)), "sin") + text(X(s, k), by + 15, k, "b"); }
        o += line(24, by, 344, by); s.last.forEach((d, i) => { const x = 326 - i * 34, y = 22; o += `<rect class="die" x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5"/>` + PIP[d].map(([a, b]) => dot(x + a * 7, y + b * 7, 2.7, "pip")).join(""); }); return o;
      },
      handles: s => s.two ? [{ id: "f", x: X(s, s.flag), y: by + 29, dir: "x", step: [cell(s), 0], label: "予想の旗", text: `和が${s.flag}` }] : [],
      move(s, id, x) { s.flag = clamp(Math.floor((x - 24) / cell(s)) + 2, 2, 12); },
      buttons: s => [...[1, 10, 100, 1000].map(n => ({ id: `n${n}`, label: `${n}回`, off: s.q > 0 })), { id: "two", label: s.two ? "1個にもどす" : "2個の和にする" }, { id: "clear", label: "はじめから" }],
      press(s, id) { if (id[0] === "n") { s.q = Number(id.slice(1)); s.k = Math.max(1, Math.ceil(s.q / 50)); } else { if (id === "two") s.two = !s.two; s.c.fill(0); s.last = []; s.q = 0; } },
      tick(s) { for (let i = 0; i < s.k && s.q > 0; i++, s.q--) throwOne(s); return s.q > 0; },
      formula: s => `${total(s)}回投げた　${s.two ? `旗の予想：和が${s.flag}（${(6 - Math.abs(s.flag - 7))}/36）` : "赤い線は、確率 1/6"}`,
      read: s => { const n = total(s); return [["青い棒", "出た割合"], ["赤い線", "計算した確率"], ["いちばん大きいずれ", n ? `${num(gap(s) * 100, 1)}%` : "—"]]; },
      goals: [
        { q: "サイコロ1個を、まず10回投げよう。赤い線（1/6）にそろうかな？", ok: s => !s.two && total(s) >= 10, found: "でこぼこだね。確率 1/6 は「6回投げれば必ず1回出る」という意味ではないんだ。" },
        { q: "1個のまま投げ続けて、いちばん大きいずれを2%未満にしよう。", ok: s => !s.two && total(s) >= 100 && gap(s) < .02, found: "回数をふやすほど、出た割合は 1/6 に落ち着いていく。確率は、たくさん続けたときの割合の予想なんだよ。" },
        { q: "「2個の和にする」を押そう。いちばん出やすい和に旗を立てて、1000回投げよう。", ok: s => s.two && total(s) >= 1000 && s.flag === 7, found: "正解は7！ 1と6、2と5、3と4と、その逆で6通り。36通りのうちの6通りだから、確率は 1/6 だ。" }],
      pr, faces
    });
  }
  {
    const O = [180, 134], R = 104, at = t => [O[0] + R * Math.cos(rad(t)), O[1] - R * Math.sin(rad(t))];
    const arcOf = s => { const w = mod(s.B - s.A, 360); return mod(s.P - s.A, 360) < w ? { from: s.B, w: 360 - w } : { from: s.A, w }; };
    LABS.push({
      id: "inscribed", course: 1, planet: 5, unit: "図形の性質", name: "円周角ステーション", catch: "円の上を歩いて、見える角度の変わり方を調べる", w: 360, h: 268,
      init: () => ({ A: 210, B: 330, P: 100 }),
      draw(s) {
        const a = at(s.A), b = at(s.B), p = at(s.P), { from, w } = arcOf(s), out = (t, r = 20) => [O[0] + (R + r) * Math.cos(rad(t)), O[1] - (R + r) * Math.sin(rad(t)) + 5], dir = q => Math.atan2(p[1] - q[1], q[0] - p[0]) * 180 / Math.PI;
        let t0 = dir(a), t1 = dir(b); if (mod(t1 - t0, 360) > 180) [t0, t1] = [t1, t0]; t1 = t0 + mod(t1 - t0, 360);
        const m = from + w / 2, c = [O[0] + 38 * Math.cos(rad(m)), O[1] - 38 * Math.sin(rad(m)) + 4], pm = (t0 + t1) / 2;
        return dot(O[0], O[1], R, "ringp") + arc(O[0], O[1], R, from, from + w, "seg") + line(O[0], O[1], a[0], a[1], "cos") + line(O[0], O[1], b[0], b[1], "cos") + arc(O[0], O[1], 17, from, from + w, "ang") + text(c[0], c[1], `${num(w, 0)}°`, "b") + line(p[0], p[1], a[0], a[1], "sin") + line(p[0], p[1], b[0], b[1], "sin") + arc(p[0], p[1], 24, t0, t1, "ang")
          + text(p[0] + 42 * Math.cos(rad(pm)), p[1] - 42 * Math.sin(rad(pm)) + 4, `${num(w / 2, 1)}°`, "red") + dot(O[0], O[1], 3) + text(...out(s.A), "A", "b") + text(...out(s.B), "B", "b") + text(...out(s.P), "P", "b");
      },
      handles: s => ["A", "B", "P"].map(k => { const [x, y] = at(s[k]); return { id: k, x, y, dir: "xy", key: (s, d) => { let t = mod(s[k] + d * 2, 360); while (["A", "B", "P"].some(j => j !== k && Math.min(mod(t - s[j], 360), mod(s[j] - t, 360)) < 8)) t = mod(t + d, 360); s[k] = t; }, label: `点${k}`, text: `${s[k]}度の位置` }; }),
      move(s, id, x, y) { const t = mod(Math.round(Math.atan2(O[1] - y, x - O[0]) * 180 / Math.PI), 360); if (["A", "B", "P"].every(k => k === id || Math.min(mod(t - s[k], 360), mod(s[k] - t, 360)) >= 8)) s[id] = t; },
      formula: s => { const { w } = arcOf(s); return `∠APB = ${num(w)}° ÷ 2 = ${num(w / 2)}°`; },
      read: s => { const { w } = arcOf(s); return [["円周角（赤）", `${num(w / 2)}°`], ["中心角（青）", `${num(w)}°`]]; },
      goals: [
        { q: "点Pだけを動かそう。角の大きさが変わるのは、どこへ行ったとき？", ok: s => arcOf(s).w > 180, found: "同じ弧の上にいるあいだは、どこから見ても同じ角度。A か B をこえて反対がわへ行くと変わって、2つの角の合計は180°になる。" },
        { q: "A か B を動かして、赤い角 ∠APB を 90° にしよう。", ok: s => arcOf(s).w === 180, found: "AとBを結ぶ線が、円の中心を通って直径になったね。半円の弧に対する円周角は、いつでも 90° だ。" },
        { q: "赤い角を、ちょうど 30° にしよう。中心角は何度になる？", ok: s => arcOf(s).w === 60, found: "中心角は 60°。円周角は、いつも中心角の半分になる。これが円周角の定理だよ。" }],
      at, arcOf
    });
  }

  {
    const u = 19, ox = 28, oy = 24, COL = ["blue", "yel", "org", "grn", "pnk", "blue", "yel"];
    // 長い辺から短い辺の正方形を切り取り続ける(互除法)。[x, y, 一辺, 何回目の大きさか]
    const cut = (w, h) => { const out = [], kinds = []; let x = 0, y = 0; while (w > 0 && h > 0) { const k = Math.min(w, h); if (kinds.at(-1) !== k) kinds.push(k); out.push([x, y, k, kinds.length - 1]); if (w >= h) { x += k; w -= k; } else { y += k; h -= k; } } return { out, kinds }; };
    LABS.push({
      id: "euclid", course: 1, planet: 7, unit: "数学と人間の活動", name: "正方形カッター", catch: "床を正方形で切り取って、最大公約数を見つける", w: 360, h: 270,
      init: () => ({ w: 10, h: 6 }),
      draw({ w, h }) {
        let o = ""; for (const [x, y, k, n] of cut(w, h).out) o += rect(ox + x * u, oy + y * u, k * u, k * u, COL[n]) + text(ox + (x + k / 2) * u, oy + (y + k / 2) * u + 4, k, k > 1 ? "b" : "sm"); return o + text(ox + w * u / 2, oy - 8, `よこ ${w}`, "b") + text(ox - 8, oy + h * u / 2 + 4, h, "b", "end");
      },
      handles: ({ w, h }) => [{ id: "c", x: ox + w * u + 11, y: oy + h * u + 11, dir: "xy", step: [u, u], label: "床の大きさ", text: `よこ${w}、たて${h}` }],
      move(s, id, x, y) { s.w = clamp(Math.round((x - 11 - ox) / u), 1, 16); s.h = clamp(Math.round((y - 11 - oy) / u), 1, 12); },
      formula: ({ w, h }) => `${w} と ${h} の最大公約数は ${cut(w, h).kinds.at(-1)}`,
      read: ({ w, h }) => { const { out, kinds } = cut(w, h); return [["正方形の一辺", kinds.join(" → ")], ["最後の正方形", kinds.at(-1)], ["枚数", `${out.length}枚`]]; },
      goals: [
        { q: "よこ12、たて8の床を作ろう。最後に残る正方形は、どんな大きさ？", ok: s => s.w === 12 && s.h === 8, found: "一辺が4。12 と 8 の最大公約数だ。この大きさのタイルなら、床ぜんぶをすきまなくしきつめられるよ。" },
        { q: "最後の正方形の一辺が 3 になる床を作ろう。ただし、床は正方形にしないこと。", ok: s => s.w !== s.h && cut(s.w, s.h).kinds.at(-1) === 3, found: "たてもよこも3の倍数だね。大きい方から小さい方を引き続けると、最後に最大公約数が残る。これがユークリッドの互除法だ。" },
        { q: "大きさのちがう正方形が、5種類出てくる床をさがそう。", ok: s => cut(s.w, s.h).kinds.length >= 5, found: "13 と 8 だと、8 → 5 → 3 → 2 → 1 と切れていく。となり合う2つを足すと次の数になる、フィボナッチ数列だ。互除法がいちばん長く続く組み合わせなんだよ。" }],
      cut
    });
  }

  /* ===== 数学Ⅱ ===== */
  {
    const k = 320 / 540, X = t => 22 + (t + 180) * k, cy = 118, Y = y => cy - y * 44, fn = (s, t) => s.a * Math.sin(rad(s.b * (t - s.c)));
    const T = [t => 2 * Math.sin(rad(t)), t => Math.sin(rad(2 * t)), t => Math.cos(rad(t))], same = (s, g) => { for (let t = -180; t <= 360; t += 7) if (!near(fn(s, t), T[g](t), 1e-6)) return false; return true; };
    LABS.push({
      id: "wave", course: 2, planet: 11, unit: "三角関数", name: "通信波メーカー", catch: "波の山をつまんで、サインカーブを作り変える", w: 360, h: 240,
      init: () => ({ a: 1, b: 1, c: 0 }),
      draw(s, g) {
        let o = ""; for (let t = -180; t <= 360; t += 90) o += line(X(t), 20, X(t), 216, "gr") + text(X(t), 231, `${num(t)}°`, "sm"); for (const y of [-2, -1, 1, 2]) o += line(22, Y(y), 342, Y(y), "gr") + text(18, Y(y) + 4, num(y), "sm", "end");
        o += line(22, cy, 342, cy) + line(X(0), 20, X(0), 216); if (g >= 0) o += plot(T[g], -180, 360, X, Y, "target", 270); return o + plot(t => fn(s, t), -180, 360, X, Y, "curve", 270);
      },
      handles: s => [{ id: "m", x: X(s.c + 90 / s.b), y: Y(s.a), dir: "xy", step: [15 * k, 22], label: "波の山", text: `高さ${num(s.a)}、ずれ${num(s.c)}度` }],
      move(s, id, x, y) { s.c = clamp(snap((x - 22) / k - 180 - 90 / s.b, 15), -180, 180) + 0; const a = clamp(snap((cy - y) / 44, .5), -2, 2); s.a = a || (s.a > 0 ? -.5 : .5); },
      sliders: s => [{ id: "b", min: 1, max: 3, step: 1, value: s.b, label: "θ にかける数", text: num(s.b) }], slide(s, id, v) { s.b = v; },
      formula: ({ a, b, c }) => `y = ${lead(a)}${a === 1 || a === -1 ? "" : " "}sin ${b === 1 ? (c ? `(θ${shift(c)}°)` : "θ") : c ? `${b}(θ${shift(c)}°)` : `${b}θ`}`,
      read: ({ a, b, c }) => [["値の範囲", `−${num(Math.abs(a))} 〜 ${num(Math.abs(a))}`], ["周期", `${num(360 / b)}°`], ["よこのずれ", `${num(c)}°`]],
      goals: [
        { q: "山を動かして、点線の波にぴったり重ねよう。", ok: s => same(s, 0), found: "sin の前の数は、波の高さ。y = 2 sin θ だと、高さは2倍、周期は 360° のままだ。" },
        { q: "点線の波は、もっと細かくゆれている。重ねてみよう。", ok: s => same(s, 1), found: "y = sin 2θ は、θ が2倍の速さで進む。だから、ひと山ぶんの周期は半分の 180° になる。" },
        { q: "この点線は y = cos θ。sin の波を、どれだけずらせば重なる？", ok: s => same(s, 2), found: "左へ 90° ずらすと重なる。sin(θ + 90°) = cos θ。サインとコサインは、スタートの位置がちがうだけの同じ波なんだ。" }],
      fn, same
    });
  }
  {
    const fx = x => (x ** 3 - 12 * x) / 8, df = x => (3 * x * x - 12) / 8, X = x => 180 + x * 40, Y = y => 78 - y * 27, Yd = y => 246 - y * 14;
    const slope = s => s.h === 0 ? df(s.x) : (fx(s.x + s.h) - fx(s.x)) / s.h;
    LABS.push({
      id: "tangent", course: 2, planet: 12, unit: "微分・積分の考え", name: "接線ローバー", catch: "坂道を走って、傾きのグラフを描く", w: 360, h: 278,
      init: () => ({ x: -3, h: 2 }),
      draw(s) {
        const m = slope(s), y = fx(s.x), q = s.x + s.h; let o = ""; for (let x = -4; x <= 4; x++) o += line(X(x), 6, X(x), 268, "gr") + text(X(x), 151, num(x), "sm");
        o += line(16, Y(0), 344, Y(0)) + clip(16, 4, 328, 134, plot(fx, -4.1, 4.1, X, Y) + line(X(-5), Y(y + m * (-5 - s.x)), X(5), Y(y + m * (5 - s.x)), s.h ? "dash" : "sin")) + line(X(q), Y(fx(q)), X(q), 164, "thin") + dot(X(q), Y(fx(q)), 5, "hit");
        o += line(16, Yd(0), 344, Yd(0)) + text(180, 190, "傾きの記録", "sm"); if (s.h === 0) o += clip(16, 176, 328, 98, plot(df, -4, s.x, X, Yd, "tan")) + dot(X(s.x), Yd(m), 5, "hit"); else o += text(180, 210, "h を 0 にすると、記録がはじまる", "b"); return o;
      },
      handles: s => [{ id: "p", x: X(s.x), y: Y(fx(s.x)), dir: "x", step: [4, 0], label: "ローバーの位置", text: `x = ${num(s.x)}` }, { id: "h", x: X(s.x + s.h), y: 170, dir: "x", step: [4, 0], label: "もう1つの点までのはば h", text: num(s.h) }],
      move(s, id, x) { const v = Number(snap((x - 180) / 40, .1).toFixed(1)); if (id === "p") { s.x = clamp(v, -4, 4) + 0; s.h = Number(Math.min(s.h, 4 - s.x).toFixed(1)); } else s.h = Number(clamp(v - s.x, 0, Math.min(3, 4 - s.x)).toFixed(1)); },
      formula: s => s.h ? `2点を通る直線の傾き ${eq(slope(s), 3)}` : `接線の傾き f′(${num(s.x)}) ${eq(slope(s), 3)}`,
      read: s => [["x", num(s.x)], ["はば h", num(s.h)], ["坂のようす", s.h ? "—" : near(slope(s), 0) ? "平ら" : slope(s) > 0 ? "のぼり" : "くだり"]],
      goals: [
        { q: "下のつまみで、2つの点のはば h を 0 まで縮めよう。直線はどうなる？", ok: s => s.h === 0, found: "2点を通る直線が、1点でふれる接線に変わった。その傾きが微分係数。「はばを0に近づける」が、微分の考え方だ。" },
        { q: "h は 0 のまま走って、坂が平らになる場所に止まろう。", ok: s => s.h === 0 && near(s.x ** 2, 4), found: "傾き 0 は、山の頂上か谷の底。x = −2 で極大、x = 2 で極小になる。だから、f′(x) = 0 をとけば山と谷が見つかるんだ。" },
        { q: "h は 0 のまま、くだり坂がいちばん急な場所をさがそう。", ok: s => s.h === 0 && near(s.x, 0), found: "x = 0 で、傾きは −1.5。下の「傾きの記録」が放物線の底になっているね。3次関数の傾きを集めると、2次関数になるんだ。" }],
      fx, df, slope
    });
  }

  /* ===== 数学B ===== */
  {
    const cw = 22, ch = 8, ox = 62, by = 226, term = (s, i) => s.a + (i - 1) * s.d, total = s => { let t = 0; for (let i = 1; i <= s.n; i++) t += term(s, i); return t; };
    LABS.push({
      id: "stairs", thumb: { a: 2, d: 2, n: 9 }, course: 3, planet: 13, unit: "数列", name: "段つみクレーン", catch: "ブロックの階段で、数列の和をいっきに数える", w: 360, h: 266,
      init: () => ({ a: 2, d: 1, n: 5, flip: false }),
      draw(s) {
        let o = ""; for (let i = 1; i <= s.n; i++) { const t = term(s, i), x = ox + (i - 1) * cw; for (let j = 0; j < t; j++) o += rect(x, by - (j + 1) * ch, cw, ch, "blue"); if (s.flip) for (let j = 0; j < term(s, s.n + 1 - i); j++) o += rect(x, by - (t + j + 1) * ch, cw, ch, "yel"); if (!s.flip) o += text(x + cw / 2, by - t * ch - 4, t, "b"); }
        if (s.flip) o += text(ox + s.n * cw / 2, by - (s.a + term(s, s.n)) * ch - 5, `たて ${s.a + term(s, s.n)} × よこ ${s.n}`, "b"); return o + line(24, by, 340, by);
      },
      handles: s => [{ id: "a", x: ox - 17, y: by - s.a * ch, dir: "y", step: [0, ch], label: "初項", text: num(s.a) }, { id: "d", x: ox + s.n * cw + 17, y: by - term(s, s.n) * ch, dir: "y", step: [0, ch * Math.max(1, s.n - 1)], label: "公差", text: num(s.d) }, { id: "n", x: ox + s.n * cw, y: by + 21, dir: "x", step: [cw, 0], label: "項数", text: num(s.n) }],
      move(s, id, x, y) { if (id === "a") s.a = clamp(Math.round((by - y) / ch), 1, 4); else if (id === "n") s.n = clamp(Math.round((x - ox) / cw), 2, 10); else s.d = clamp(Math.round(((by - y) / ch - s.a) / (s.n - 1)), 0, 2); },
      buttons: s => [{ id: "flip", label: s.flip ? "重ねた階段をどける" : "同じ階段を逆さに重ねる", on: s.flip }], press(s) { s.flip = !s.flip; },
      formula: s => s.flip ? `(${s.a} + ${term(s, s.n)}) × ${s.n} ÷ 2 = ${total(s)}` : s.n > 5 ? `${s.a} + ${term(s, 2)} + ${term(s, 3)} + … + ${term(s, s.n)} = ${total(s)}` : `${Array.from({ length: s.n }, (_, i) => term(s, i + 1)).join(" + ")} = ${total(s)}`,
      read: s => [["初項", s.a], ["公差", s.d], ["項数", s.n], ["末項", term(s, s.n)], ["和", total(s)]],
      goals: [
        { q: "つまみを動かして、1 + 2 + 3 + … + 10 の階段を作ろう。", ok: s => s.a === 1 && s.d === 1 && s.n === 10, found: "合計は 55。でも、1つずつ足すのは大変だよね。もっとうまい数え方があるんだ。" },
        { q: "「同じ階段を逆さに重ねる」を押そう。どんな形になる？", ok: s => s.flip, found: "ぴったり長方形！ たては「初項 + 末項」、よこは項数。その半分が階段だから、和は (初項 + 末項) × 項数 ÷ 2 だ。" },
        { q: "初項が 3 で、6番目がちょうど 13、そこで終わる階段を作ろう。", ok: s => s.a === 3 && s.n === 6 && term(s, 6) === 13, found: "6番目までに段は5回上がる。3 + 5 × 2 = 13 だから、公差は 2。回数が「n − 1」になるのは、1番目では上がっていないからだ。" }],
      term, total
    });
  }
  {
    const N = 8, sx = 34, X = k => 180 + (k - N / 2) * sx, Yr = r => 26 + r * 12, by = 238, H = 104;
    const total = s => sum(s.c), avg = s => s.c.reduce((t, c, k) => t + c * k, 0) / total(s), dev = s => { const m = avg(s); return Math.sqrt(s.c.reduce((t, c, k) => t + c * (k - m) ** 2, 0) / total(s)); }, pk = (p, k) => choose(N, k) * p ** k * (1 - p) ** (N - k);
    const roll = p => { const w = [0]; for (let i = 0; i < N; i++) w.push(w[i] + (Math.random() < p ? 1 : 0)); return w; };
    LABS.push({
      id: "galton", thumb: { c: [1, 3, 10, 24, 27, 20, 11, 3, 1] }, course: 3, planet: 14, unit: "統計的な推測", name: "流星ボード", catch: "流星を落として、分布の山を育てる", w: 360, h: 262,
      init: () => ({ p: .5, c: Array(N + 1).fill(0), q: 0, k: 0, fly: [] }),
      draw(s) {
        const n = total(s), Yp = p => by - Math.min(1, p / .42) * H; let o = ""; for (let r = 0; r < N; r++) for (let i = 0; i <= r; i++) o += dot(180 + (i - r / 2) * sx, Yr(r), 2.5);
        for (let k = 0; k <= N; k++) { const p = n ? s.c[k] / n : 0; o += rect(X(k) - 14, Yp(p), 28, by - Yp(p), "blue") + text(X(k), by + 15, k, "b") + (s.c[k] ? text(X(k), Yp(p) - 4, s.c[k], "sm") : ""); }
        o += line(26, by, 334, by); if (n >= 100) o += path(Array.from({ length: N + 1 }, (_, k) => `${k ? "L" : "M"}${X(k)} ${f(Yp(pk(s.p, k)))}`).join(""), "sin");
        for (const b of s.fly) { const r = Math.min(N, Math.floor(b.t)), e = Math.min(1, b.t - r), at = i => 180 + (b.w[i] - i / 2) * sx, x = r < N ? at(r) + (at(r + 1) - at(r)) * e : at(N); o += dot(x, r < N ? Yr(b.t) - 7 - 5 * Math.sin(Math.PI * e) : Yr(b.t) - 7, 5, "hit"); } return o;
      },
      handles: () => [],
      sliders: s => [{ id: "p", min: .1, max: .9, step: .05, value: s.p, label: "右へはねる確率 p", text: num(s.p) }], slide(s, id, v) { s.p = Number(v.toFixed(2)); s.c.fill(0); s.fly = []; s.q = 0; },
      buttons: s => [...[1, 10, 100, 1000].map(n => ({ id: `n${n}`, label: `${n}個`, off: s.q > 0 || s.fly.length > 0 })), { id: "clear", label: "はじめから" }],
      press(s, id) { if (id === "clear") { s.c.fill(0); s.fly = []; s.q = 0; } else { s.q = Number(id.slice(1)); s.k = Math.max(1, Math.ceil(s.q / 60)); s.wait = 0; } },
      tick(s) { // 見えるのは一部の流星だけ。残りは同じ計算で、すぐ受け皿に入れる
        for (const b of s.fly) { b.t += .22; if (b.t >= N + 1) s.c[b.w[N]]++; } s.fly = s.fly.filter(b => b.t < N + 1);
        if (s.q > 0 && (s.q > 60 || s.wait-- <= 0)) { s.wait = 4; for (let i = 0; i < s.k && s.q > 0; i++, s.q--) { const w = roll(s.p); if (i === 0) s.fly.push({ w, t: 0 }); else s.c[w[N]]++; } } return s.q > 0 || s.fly.length > 0;
      },
      formula: s => `二項分布 B(8, ${num(s.p)})　平均 np = ${num(8 * s.p)}`,
      read: s => { const n = total(s); return [["落とした数", `${n}個`], ["受け皿の平均", n ? num(avg(s)) : "—"], ["標準偏差", n ? num(dev(s)) : "—"]]; },
      goals: [
        { q: "流星を 100個以上落とそう。どの受け皿に集まる？", ok: s => s.p === .5 && total(s) >= 100, found: "まん中の4だね。4へ行く道すじは70通り、はしの0や8は1通りだけ。道の多いところが高くなるんだ。" },
        { q: "p を変えて 100個以上落とし、平均を 6 くらいにしよう。", ok: s => near(s.p, .75) && total(s) >= 100, found: "p = 0.75。8段だから、平均は 8 × 0.75 = 6 だ。二項分布の平均は np で、実際に落とした結果もその近くになる。" },
        { q: "p を 0.5 にもどして、1000個以上落とそう。山は何の形に見える？", ok: s => s.p === .5 && total(s) >= 1000, found: "左右対称の、つりがねの形。段の数をふやすほど、正規分布の曲線に近づいていく。標準偏差は √(8 × 0.5 × 0.5) で、およそ 1.41 だよ。" }],
      pk, avg, dev, roll
    });
  }

  /* ===== 画面 ===== */
  const COURSE = COURSES.map(c => c.name), byId = id => LABS.find(l => l.id === id), key = (l, i) => `${l.id}-${i}`;
  const got = id => (state.labs || []).includes(id), stars = l => l.goals.filter((_, i) => got(key(l, i))).length;
  const place = l => { const p = PLANETS[l.planet]; return p ? `惑星${p.name}｜${p.unit}` : l.unit; }; // 惑星がまだない科目は、単元の名前だけ
  const marks = l => `<span class="lab-stars" aria-label="発見 ${stars(l)}/${l.goals.length}">${l.goals.map((_, i) => `<i class="${got(key(l, i)) ? "on" : ""}"></i>`).join("")}</span>`;
  const figure = (l, inner, attr = "") => `<svg class="lab-fig" viewBox="0 0 ${l.w} ${l.h}" ${attr}>${inner}</svg>`;
  function template(params) {
    const l = byId(params.lab); if (l) return detail(l);
    const all = LABS.reduce((n, l) => n + l.goals.length, 0), have = LABS.reduce((n, l) => n + stars(l), 0);
    return `<div class="page labs"><h1>ラボ</h1><p class="lede">オレンジのつまみを動かすと、式と値がすぐに変わります。お題をためして「発見」を集めよう。<b class="lab-total">発見 ${have}/${all}</b></p>${[courseNo(), ...COURSE.keys()].filter((c, i, a) => a.indexOf(c) === i).map(c => { const name = COURSE[c], ls = LABS.filter(l => l.course === c); return ls.length ? `<h2 class="lab-course">${name}</h2><div class="lab-cards">${ls.map(card).join("")}</div>` : ""; }).join("")}</div>`;
  }
  const card = l => `<button class="lab-card" data-lab="${l.id}">${figure(l, l.draw({ ...l.init(), ...l.thumb }, -1), 'aria-hidden="true"')}<span><b>${l.name}</b>${marks(l)}<small>${l.catch}</small><em>${place(l)}</em></span></button>`;
  function detail(l) {
    const i = LABS.indexOf(l), next = LABS[(i + 1) % LABS.length];
    return `<div class="lab-room" data-room="${l.id}"><header><button class="btn sub" data-nav="lab">ラボの一覧</button><div><h1>${l.name}</h1><p>${COURSE[l.course]}　${place(l)}</p></div><button class="btn sub" data-lab="${next.id}">次のラボ</button></header>
    <section class="lab-goal win"><div class="lab-tabs">${l.goals.map((_, k) => `<button data-labgoal="${k}"></button>`).join("")}<button data-labgoal="-1">自由に動かす</button></div><p class="lab-q" aria-live="polite"></p></section>
    <section class="lab-stage win">${figure(l, '<g class="art"></g><g class="grip"></g>', `role="group" aria-label="${l.catch}"`)}<p class="lab-formula"></p><div class="lab-extra"></div><div class="lab-ctl"></div></section>
    <section class="lab-found" aria-live="polite"></section>
    <section class="lab-read win"><h2 class="win-head">いまの値</h2><div class="win-body"><dl></dl><button class="btn sub wide" data-labreset>はじめの形にもどす</button></div></section></div>`;
  }

  /* ===== 操作 ===== */
  let run = null; // いま開いているラボ
  function mount(root) {
    run = null; const room = root.querySelector("[data-room]"); if (!room) return;
    const l = byId(room.dataset.room), $ = q => room.querySelector(q), svg = $(".lab-stage svg"), art = $(".art"), grip = $(".grip"), ctl = $(".lab-ctl");
    let s = l.init(), goal = l.goals.findIndex((_, i) => !got(key(l, i))), hs = [], drag = null, ctlSig = "", looping = false;
    const point = e => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
    const nearest = (x, y) => { let b = null, d = 30; hs.forEach(h => { const k = Math.hypot(h.x - x, h.y - y); if (k < d) { d = k; b = h; } }); return b; };
    const ARROW = { x: "M-4-4L-9 0L-4 4M4-4L9 0L4 4", y: "M-4-4L0-9L4-4M-4 4L0 9L4 4", xy: "M-3-6L0-9L3-6M-3 6L0 9L3 6M-6-3L-9 0L-6 3M6-3L9 0L6 3", dot: "" };
    function paint() {
      art.innerHTML = l.draw(s, goal); hs = l.handles(s);
      if (grip.children.length !== hs.length) grip.innerHTML = hs.map(h => `<g class="knob ${h.dir}" tabindex="0" role="slider" data-knob="${h.id}"><circle class="halo" r="${h.dir === "dot" ? 11 : 17}"/><circle class="core" r="${h.dir === "dot" ? 6.5 : 12}"/><path d="${ARROW[h.dir]}"/></g>`).join("");
      hs.forEach((h, i) => { const g = grip.children[i]; g.setAttribute("transform", `translate(${f(h.x)} ${f(h.y)})`); g.setAttribute("aria-label", h.label); g.setAttribute("aria-valuetext", h.text); g.classList.toggle("held", drag?.id === h.id); });
      $(".lab-formula").innerHTML = l.formula(s); $("dl").innerHTML = l.read(s).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(""); $(".lab-extra").innerHTML = l.extra ? l.extra(s) : ""; controls();
    }
    function controls() {
      const bs = l.buttons?.(s) || [], ss = l.sliders?.(s) || [], inp = l.input?.(s), sig = `${bs.length},${ss.length}`;
      if (sig !== ctlSig) {
        ctlSig = sig; ctl.innerHTML = ss.map(x => `<label class="lab-slide"><span>${x.label}<b></b></span><input type="range" data-slide="${x.id}" min="${x.min}" max="${x.max}" step="${x.step}"></label>`).join("") + (bs.length ? `<div class="lab-btns">${bs.map(b => `<button class="btn sub" data-labpress="${b.id}"></button>`).join("")}</div>` : "") + (inp ? `<label class="lab-input"><span>${inp.label}</span><input type="text" inputmode="text" autocomplete="off"></label><p class="lab-note" role="status"></p>` : "");
      }
      ss.forEach(x => { const el = ctl.querySelector(`[data-slide="${x.id}"]`); if (document.activeElement !== el || Number(el.value) !== x.value) el.value = x.value; el.parentElement.querySelector("b").textContent = x.text; });
      bs.forEach(b => { const el = ctl.querySelector(`[data-labpress="${b.id}"]`); el.textContent = b.label; el.disabled = !!b.off; if (b.on !== undefined) el.setAttribute("aria-pressed", b.on); });
      if (inp) { const el = ctl.querySelector(".lab-input input"); if (document.activeElement !== el) el.value = inp.value; ctl.querySelector(".lab-note").textContent = s.note || ""; }
    }
    function tabs() {
      room.querySelectorAll("[data-labgoal]").forEach(b => { const i = Number(b.dataset.labgoal), on = i === goal; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); if (i >= 0) { b.classList.toggle("done", got(key(l, i))); b.textContent = `お題${i + 1}${got(key(l, i)) ? " ✓" : ""}`; } });
      $(".lab-q").textContent = goal < 0 ? "好きなように動かして、気づいたことをさがそう。" : l.goals[goal].q;
    }
    // 操作がひと区切りしたら、お題を確かめる。通りすぎただけでは達成にしない
    function check() {
      if (goal < 0 || !l.goals[goal].ok(s)) return; const id = key(l, goal), first = !got(id), k = goal;
      if (first) { (state.labs ||= []).push(id); save(); }
      goal = first ? l.goals.findIndex((_, i) => !got(key(l, i))) : -1; const full = first && goal < 0;
      Sound.se(full ? "solve" : "ok"); tabs(); paint();
      const plain = talkRow(["mio", "@@", "smile"]).replace("@@", () => l.goals[k].found);
      $(".lab-found").innerHTML = `<div class="win found"><h2 class="win-head">発見！　お題${k + 1}${full ? "<span class=\"tag\">コンプリート！</span>" : ""}</h2><div class="win-body">${plain}${goal < 0 ? "" : `<button class="btn wide" data-labgoal="${goal}">次のお題へ</button>`}</div></div>`;
      $(".lab-found").scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
    }
    function settle() { if (!l.tick) return check(); if (looping) return; looping = true; if (calm.matches) { while (l.tick(s)); looping = false; paint(); return check(); } requestAnimationFrame(step); }
    let prev = 0;
    function step(now) { if (!svg.isConnected || run !== me) return; if (now - prev < 15) return requestAnimationFrame(step); prev = now; const more = !drag && l.tick(s); paint(); if (more) return requestAnimationFrame(step); looping = false; if (!drag) check(); }
    const act = (fn, end = true) => { fn(); paint(); if (end) settle(); };

    svg.addEventListener("touchstart", e => { const t = e.changedTouches[0], [x, y] = point(t); if (nearest(x, y)) e.preventDefault(); }, { passive: false }); // つまみの上だけ、画面のスクロールを止める
    svg.addEventListener("pointerdown", e => {
      if (drag || e.button > 0) return; const [x, y] = point(e), h = nearest(x, y); if (!h) return; e.preventDefault();
      drag = { id: h.id, dx: h.x - x, dy: h.y - y, pid: e.pointerId, was: JSON.stringify(s) }; try { svg.setPointerCapture(e.pointerId); } catch (_) { /* 続けられる */ } grip.querySelector(`[data-knob="${h.id}"]`)?.focus({ preventScroll: true }); paint();
    });
    svg.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.pid) return; const [x, y] = point(e), old = JSON.stringify(s); l.move(s, drag.id, x + drag.dx, y + drag.dy); if (JSON.stringify(s) !== old) paint(); });
    const drop = e => { if (!drag || e.pointerId !== drag.pid) return; const moved = JSON.stringify(s) !== drag.was; drag = null; paint(); if (moved) settle(); };
    svg.addEventListener("pointerup", drop); svg.addEventListener("pointercancel", drop);
    svg.addEventListener("click", e => { if (!l.tap) return; const [x, y] = point(e); Sound.se("tap"); act(() => l.tap(s, x, y)); });
    grip.addEventListener("keydown", e => {
      const D = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], h = hs.find(h => h.id === e.target.dataset?.knob); if (!D || !h) return; e.preventDefault();
      act(() => h.key ? h.key(s, D[0] - D[1]) : l.move(s, h.id, h.x + D[0] * h.step[0], h.y + D[1] * h.step[1]));
    });
    ctl.addEventListener("input", e => { if (e.target.dataset.slide) act(() => l.slide(s, e.target.dataset.slide, Number(e.target.value)), false); else if (l.type) act(() => l.type(s, e.target.value), false); });
    ctl.addEventListener("change", e => { if (e.target.dataset.slide || l.type) settle(); });
    const me = run = {
      goal(i) { goal = i; $(".lab-found").innerHTML = ""; tabs(); paint(); $(".lab-goal").scrollIntoView({ block: "nearest" }); }, press(id) { act(() => l.press(s, id)); }, reset() { s = l.init(); $(".lab-found").innerHTML = ""; paint(); }
    };
    tabs(); paint();
  }
  // app.js の click から呼ばれる。ラボのボタンなら true
  function click(d) {
    if (d.lab) { go("lab", { lab: d.lab }); return true; }
    if (d.labgoal !== undefined) { run?.goal(Number(d.labgoal)); return true; }
    if (d.labpress !== undefined) { run?.press(d.labpress); return true; }
    if (d.labreset !== undefined) { run?.reset(); return true; }
    return false;
  }
  // 惑星の画面に、その単元のラボへの入り口を付ける
  function link(root, ci) {
    const ls = LABS.filter(l => l.planet === ci), win = root.querySelector(".split .win"); if (!ls.length || !win) return;
    win.insertAdjacentHTML("beforeend", `<div class="win-body lab-link"><h3>触ってためせるラボ</h3><div class="row">${ls.map(l => `<button class="btn sub" data-lab="${l.id}">${l.name}${marks(l)}</button>`).join("")}</div></div>`);
  }
  return { template, mount, click, link, LABS, math: { mean, sd, median, quart, corr, choose, parseData, frac, num } };
})();
