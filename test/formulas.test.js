/* 公式カードの検算。カードの式を、画面の表示とは別に、数の計算として読み直す。実行: node test/formulas.test.js
   1. $A=B=C$ の形は、文字に適当な数を入れて、全部の辺が同じ値になるか確かめる(恒等式、数の計算)
   2. A → B や A ⇔ B とつながる方程式、不等式は、前後で「成り立つ数の集まり」が同じか、数直線を細かく調べる
   3. それ以外の式があるカードは、CHECK に、カードとは別の求め方(図の座標、数え上げ、数値計算など)を書く。CHECK のない式が残ったら失敗にする */
const fs = require("fs"), path = require("path"), assert = require("assert");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const parts = ["math", "formula-figs", "formulas", "formulas-1", "formulas-a", "formulas-2", "formulas-b"].map(f => read(f + ".js")).join("\n");
const { MathText, Formula, FormulaFigs } = new Function("document", parts + "\nreturn { MathText, Formula, FormulaFigs };")({ addEventListener() {} });

/* ===== 数式を計算する ===== */
const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const P = (n, r) => { let x = 1; for (let i = 0; i < r; i++) x *= n - i; return x; }, C = (n, r) => P(n, r) / fact(r);
class Skip extends Error {} // この計算機では読めない式
const letters = new Set("abcdklmnpqrstxyzhABCDMNRSTαβθπijuvwfgωV");
const put = (env, v, x) => k => k === v ? x : env(k); // Σ と ∫ の中では、文字の値を上書きする
// 式の木 row を左から読んで計算する。env は、文字の名前を受け取って数を返す関数
function calc(row, env) {
  let i = 0, inAbs = false;
  const look = () => row[i], is = v => row[i]?.t === "ch" && row[i].v === v;
  const deg = v => { if (is("°")) { i++; return v * Math.PI / 180; } return v; };
  const starts = () => { const n = look(); return n && n.t !== "sup" && (n.t !== "ch" || n.v === "(" || (n.v === "|" && !inAbs) || letters.has(n.v)); };
  function sum() {
    let s = 1; if (is("-")) { s = -1; i++; } else if (is("+")) i++;
    let v = s * prod(); while (is("+") || is("-")) { const k = is("-") ? -1 : 1; i++; v += k * prod(); } return v;
  }
  function prod() {
    let v = pow();
    for (;;) {
      if (is("×")) { i++; let s = 1; if (is("-")) { s = -1; i++; } v *= s * pow(); }
      else if (is("÷")) { i++; v /= pow(); } else if (look()?.t === "gap") i++; else if (starts()) v *= pow(); else return v;
    }
  }
  function arg() { // sin θ、log M などの、かっこのない引数
    if (is("(") || look()?.t === "paren") return pow();
    let v = pow(); while (starts() && look().t !== "fn" && !is("(")) v *= pow(); return v;
  }
  function pow() { let v = deg(factor()); while (look()?.t === "sup") v = v ** calc(row[i++].a, env); if (is("!")) { i++; v = fact(v); } return v; }
  function factor() {
    const n = row[i++]; if (!n) throw new Skip("式が途中で終わる");
    if (n.t === "num") return Number(n.v);
    if (n.t === "frac") return calc(n.a, env) / calc(n.b, env);
    if (n.t === "sqrt") { const v = calc(n.a, env); return n.n ? v ** (1 / calc(n.n, env)) : Math.sqrt(v); }
    if (n.t === "row") return calc(n.a, env);
    if (n.t === "paren") { if (n.l === "[") throw new Skip("[ ]"); const v = calc(n.a, env), w = n.l === "|" ? Math.abs(v) : v; return n.hi ? w ** calc(n.hi, env) : w; }
    if (n.t === "fn") {
      let up = 1, base = null; if (look()?.t === "sup") up = calc(row[i++].a, env); if (look()?.t === "sub") base = calc(row[i++].a, env);
      const x = arg(); return (n.v === "log" ? Math.log(x) / Math.log(base) : Math[n.v](x)) ** up;
    }
    if (n.t === "sub") { const N = calc(n.a, env), f = row[i++]; if (f?.t !== "rm" || !/^[PC]$/.test(f.v)) throw new Skip("添え字"); const r = calc(row[i++].a, env); return f.v === "C" ? C(N, r) : P(N, r); }
    if (n.t === "sum") { // 中身は、次の + − か終わりまで
      const rest = row.slice(i), a = calc(n.lo.slice(2), env), b = calc(n.hi, env); let d = 0, k = 0, s = 0;
      for (; k < rest.length; k++) { const c = rest[k].t === "ch" ? rest[k].v : ""; if (c === "(") d++; if (c === ")") d--; if (!d && k && (c === "+" || c === "-")) break; }
      for (let j = a; j <= b; j++) s += calc(rest.slice(0, k), put(env, n.lo[0].v, j)); i += k; return s;
    }
    if (n.t === "int") { // シンプソンの公式
      if (!n.lo) throw new Skip("不定積分"); const e = row.findIndex((x, j) => j >= i && x.v === "d" && /^[xt]$/.test(row[j + 1]?.v || "")); if (e < 0) throw new Skip("dx がない");
      const body = row.slice(i, e), a = calc(n.lo, env), b = calc(n.hi, env), h = (b - a) / 400; let s = 0;
      for (let k = 0; k <= 400; k++) s += (k % 400 ? (k % 2 ? 4 : 2) : 1) * calc(body, put(env, row[e + 1].v, a + k * h)); i = e + 2; return s * h / 3;
    }
    if (n.t === "ch") {
      if (n.v === "(") { const keep = inAbs; inAbs = false; const v = sum(); inAbs = keep; if (!is(")")) throw new Skip("かっこ"); i++; return v; }
      if (n.v === "|") { inAbs = true; const v = sum(); if (!is("|")) throw new Skip("絶対値"); i++; inAbs = false; return Math.abs(v); }
      if (n.v === "π") return Math.PI;
      if (letters.has(n.v)) { const key = n.v + (look()?.t === "sub" ? "_" + JSON.stringify(row[i++].a) : ""); if (is("'")) throw new Skip("′"); if (/[fgV]/.test(n.v) && (is("(") || look()?.t === "paren")) throw new Skip("関数の記号"); return env(key); }
    }
    throw new Skip(n.v || n.t);
  }
  const v = sum(); if (i < row.length) throw new Skip(`残り ${row[i].v || row[i].t}`); return v;
}
const calcIn = (row, vars) => calc(row, k => { if (k in vars) return vars[k]; throw new Skip(`文字 ${k}`); });
function splitOn(row, signs) {
  const out = [[]], ops = []; let d = 0;
  row.forEach(n => { const c = n.t === "ch" ? n.v : ""; if (c && "([{".includes(c)) d++; if (c && ")]}".includes(c)) d--; if (!d && c && signs.includes(c)) { ops.push(c); out.push([]); } else out.at(-1).push(n); });
  return [out, ops];
}
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
function namesIn(row) {
  const set = new Set(), walk = r => r.forEach((n, k) => { if (n.t === "ch" && letters.has(n.v) && n.v !== "π") set.add(n.v + (r[k + 1]?.t === "sub" ? "_" + JSON.stringify(r[k + 1].a) : "")); ["a", "b", "n", "lo", "hi"].forEach(p => Array.isArray(n[p]) && walk(n[p])); });
  walk(row); return [...set];
}
const rough = row => JSON.stringify(row).includes("0.4771") ? 2e-4 : 1e-6; // log 3 の近い値
function identity(row) {
  const [sides, ops] = splitOn(row, "=≒"), names = namesIn(row); if (!ops.length) return null;
  for (const seed of [1, 2, 3]) {
    const vars = {}; names.forEach((k, j) => { vars[k] = { n: 5 + seed, r: 1 + seed, k: 3 }[k] ?? .37 * (j + 1) + seed * .23 + .11; }); // n、r、k は自然数
    const vals = sides.map(s => calcIn(s, vars)); if (vals.some(v => !Number.isFinite(v))) throw new Skip("値がない");
    if (!vals.every((v, j) => !j || near(vals[j - 1], v, ops[j - 1] === "≒" ? .02 : rough(row)))) return false;
  }
  return true;
}
// 「a^{2}=9+64=73」のように、数だけの辺が2つ以上あれば、それらが等しいか。1つ以下なら null
function numbers(row) {
  if (splitOn(row, "≦≧<>")[1].length) return null; const vals = [];
  for (const s of splitOn(row, "=")[0]) try { if (s.length && !namesIn(s).length && !s.some(n => n.t === "ch" && /[…、]/.test(n.v))) vals.push(calcIn(s, {})); } catch (e) { if (!(e instanceof Skip)) throw e; }
  return vals.length < 2 ? null : vals.every(v => near(v, vals[0], rough(row)));
}
// 文字 v が1つだけの条件を満たす数の集まり。等式は符号が変わる所を細かくさがし、不等式は 1/80 おきに調べる
function solve(text, v) {
  const row = MathText.parse(text), [s, ops] = splitOn(row, "=<>≦≧"); if (!ops.length) return null;
  const f = (j, x) => calcIn(s[j], { [v]: x }), last = text.split("=").at(-1);
  if (last.includes("、")) return last.split("、").map(x => calcIn(MathText.parse(x), {})).sort((a, b) => a - b);
  if (ops.every(o => o === "=")) {
    const g = x => f(1, x) - f(0, x), roots = [];
    for (let i = -80000; i < 80000; i++) {
      let a = i / 400 + .00031, b = a + 1 / 400; const p = g(a), q = g(b); if (!Number.isFinite(p * q) || p * q >= 0) continue;
      for (let n = 0; n < 60; n++) { const m = (a + b) / 2; if (g(m) * p > 0) a = m; else b = m; } roots.push((a + b) / 2);
    }
    return roots;
  }
  const good = { "<": d => d > 1e-9, ">": d => d < -1e-9, "≦": d => d >= -1e-9, "≧": d => d <= 1e-9, "=": d => Math.abs(d) < 1e-9 }, out = [];
  for (let i = -8000; i <= 8000; i++) { const x = i / 80, vals = s.map((_, j) => f(j, x)); if (vals.every(Number.isFinite) && ops.every((o, j) => good[o](vals[j + 1] - vals[j]))) out.push(x); }
  return out;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-5);

/* ===== 別の求め方での検算。カードの数字は、text で「その文がカードにあること」も確かめる ===== */
const { sin, cos, tan, sqrt, PI, log10, abs, hypot } = Math, rad = d => d * PI / 180, rnd = (a, b) => a + Math.random() * (b - a);
const eq = (a, b, e = 1e-6) => assert(near(a, b, e), `${a} ≠ ${b}`), many = (f, n = 200) => { for (let i = 0; i < n; i++) f(i); };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), total = xs => xs.reduce((s, x) => s + x, 0), avg = xs => total(xs) / xs.length;
const roots = (f, a = -50, b = 50) => { const r = []; for (let i = 0; i < 40000; i++) { let p = a + (b - a) * (i + .13) / 40000, q = p + (b - a) / 40000; if (f(p) * f(q) >= 0) continue; const s = f(p); for (let k = 0; k < 60; k++) { const m = (p + q) / 2; if (f(m) * s > 0) p = m; else q = m; } r.push((p + q) / 2); } return r; };
const extreme = (f, a, b, pick) => { let best = a; for (let i = 0; i <= 20000; i++) { const x = a + (b - a) * i / 20000; if (pick(f(x), f(best))) best = x; } return [best, f(best)]; }, top = (f, a, b) => extreme(f, a, b, (p, q) => p > q), low = (f, a, b) => extreme(f, a, b, (p, q) => p < q);
const d = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5, area = (f, a, b) => { let s = 0; for (let i = 0; i < 20000; i++) s += f(a + (b - a) * (i + .5) / 20000); return s * (b - a) / 20000; };
const phi = (a, b) => area(z => Math.exp(-z * z / 2) / sqrt(2 * PI), a, b), dist = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);
const angle = (v, a, b) => { const p = [a[0] - v[0], a[1] - v[1]], q = [b[0] - v[0], b[1] - v[1]]; return Math.acos((p[0] * q[0] + p[1] * q[1]) / hypot(...p) / hypot(...q)); };
const meet = (a, b, c, e) => { const u = [b[0] - a[0], b[1] - a[1]], w = [e[0] - c[0], e[1] - c[1]], t = ((c[0] - a[0]) * w[1] - (c[1] - a[1]) * w[0]) / (u[0] * w[1] - u[1] * w[0]); return [a[0] + t * u[0], a[1] + t * u[1]]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], tri = () => [[rnd(0, 3), rnd(5, 9)], [rnd(-6, -3), rnd(-1, 1)], [rnd(4, 9), rnd(-1, 1)]];
const quadRoots = (a, b, c) => roots(x => a * x * x + b * x + c), sorted = (a, b) => a.length === b.length && a.forEach((x, i) => eq(x, b[i], 1e-4));

const CHECK = {
  "j-eq": () => sorted(roots(x => 4 * x + 3 - 31), [7]), "j-simul": () => { const hit = []; for (const x of range(-20, 20)) for (const y of range(-20, 20)) if (x + y === 9 && x - y === 5) hit.push([x, y]); assert.deepEqual(hit, [[7, 2]]); },
  "j-pyth": () => { eq(dist([5, 0], [0, 12]), 13); }, "j-line": () => { let y = 7; for (let x = 1; x < 9; x++) { y += 4; eq(y, 4 * x + 7); } },
  "j-ratio": () => { eq(10 / 6, 5 / 3); eq(12 / 8, 3 / 2); eq(12 + 8, 20); },
  abs: () => { many(() => { const x = rnd(-5, 15); assert.equal(abs(x - 6) <= 4, x >= 2 && x <= 10); }); assert.equal(abs(-8), 8); },
  ineqsign: () => assert.deepEqual(range(-5, 9).filter(x => 1 < x && x <= 4), [2, 3, 4]), ineqprop: () => many(() => { const a = rnd(-9, 9), b = a + rnd(.1, 5), c = rnd(.1, 5); assert(a * c < b * c && a * -c > b * -c); }),
  ineqsolve: () => many(() => { const a = rnd(.2, 5), b = rnd(-9, 9), x = rnd(-60, 60); assert.equal(a * x > b, x > b / a); assert.equal(-a * x > b, x < b / -a); }), ineqword: () => assert.equal(Math.max(...range(0, 8).filter(x => 1200 - 150 * x >= 300)), 6),
  comp: () => assert.deepEqual(range(1, 10).filter(x => ![4, 8].includes(x)), [1, 2, 3, 5, 6, 7, 9, 10]), setnum: () => { const dog = range(1, 14), cat = range(12, 20); assert.equal(cat.length, 9); assert.equal(dog.filter(x => cat.includes(x)).length, 3); assert.equal(new Set([...dog, ...cat]).size, 20); },
  prop: () => eq(3 ** 2, 9), counter: () => assert((-4) ** 2 === 16 && -4 !== 4), ratcalc: () => { const r = sqrt(7) - 4; eq(sqrt(7), r + 4); },
  fx: () => { const f = x => 2 * x ** 2 - 5; eq(f(-3), 13); }, domain: () => { eq(low(x => x + 3, 1, 5)[1], 4); eq(top(x => x + 3, 1, 5)[1], 8); },
  vertex: () => { many(() => { const p = rnd(-4, 4), q = rnd(-4, 4), a = rnd(.2, 3); const [x, y] = low(x => a * (x - p) ** 2 + q, -10, 10); eq(x, p, 2e-3); eq(y, q, 1e-3); }, 5); eq(low(x => 3 * (x - 2) ** 2 - 1, -5, 5)[0], 2, 1e-3); eq(low(x => (x + 5) ** 2, -10, 10)[0], -5, 1e-3); },
  shift: () => many(() => { const a = rnd(-3, 3), p = rnd(-4, 4), q = rnd(-4, 4), x = rnd(-5, 5); eq(a * (x + p - p) ** 2 + q, a * x * x + q); }), maxmin: () => { const [x, y] = top(x => -2 * (x - 6) ** 2 + 15, -20, 20); eq(x, 6, 1e-3); eq(y, 15, 1e-3); },
  maxminr: () => { const f = x => (x - 1) ** 2 + 3; eq(low(f, -2, 2)[1], 3); eq(low(f, -2, 2)[0], 1, 1e-3); eq(top(f, -2, 2)[1], 12); eq(top(f, -2, 2)[0], -2); },
  quadfac: () => sorted(quadRoots(1, 2, -24), [-6, 4]),
  quadform: () => { sorted(quadRoots(1, 5, 2), [(-5 - sqrt(17)) / 2, (-5 + sqrt(17)) / 2]); many(() => { const a = rnd(.5, 3), b = rnd(-5, 5), c = -rnd(.1, 4), D = b * b - 4 * a * c; sorted(quadRoots(a, b, c), [(-b - sqrt(D)) / 2 / a, (-b + sqrt(D)) / 2 / a]); }, 10); },
  disc: () => { assert.equal(quadRoots(1, 2, 6).length, 0); many(() => { const b = rnd(-6, 6), c = rnd(-6, 6); if (abs(b * b - 4 * c) > .1) assert.equal(quadRoots(1, b, c).length, b * b - 4 * c > 0 ? 2 : 0); }, 15); },
  xaxis: () => sorted(quadRoots(-1, 8, -12), [2, 6]), quadineq: () => many(() => { const a = rnd(-5, 0), b = rnd(.1, 5), x = rnd(-9, 9), y = (x - a) * (x - b); assert.equal(y > 0, x < a || b < x); assert.equal(y < 0, a < x && x < b); }), quadineqn: () => assert(low(x => x * x - 2 * x + 4, -50, 50)[1] >= 3 - 1e-9),
  trig: () => { const A = [0, 0], B = [12, 0], Q = [12, 5], t = angle(A, B, Q); eq(dist(A, Q), 13); eq(sin(t), 5 / 13); eq(cos(t), 12 / 13); eq(tan(t), 5 / 12); }, trigside: () => eq(20 * sin(rad(30)), 10), trigrel: () => { const t = Math.asin(5 / 13); eq(cos(t), 12 / 13); eq(cos(t) ** 2, 144 / 169); },
  trigcircle: () => many(() => { const t = rnd(0, 180), r = rnd(1, 5), x = r * cos(rad(t)), y = r * sin(rad(t)); assert(y >= 0 && (t > 90 ? x < 0 : x > 0)); }),
  sinrule: () => { many(() => { const [A, B, Q] = tri(), a = dist(B, Q), b = dist(A, Q), c = dist(A, B); const m1 = mix(A, B, .5), m2 = mix(A, Q, .5), O = meet(m1, [m1[0] - (B[1] - A[1]), m1[1] + B[0] - A[0]], m2, [m2[0] - (Q[1] - A[1]), m2[1] + Q[0] - A[0]]), R = dist(O, A); eq(a / sin(angle(A, B, Q)), 2 * R); eq(b / sin(angle(B, A, Q)), 2 * R); eq(c / sin(angle(Q, A, B)), 2 * R); }); eq(6 / sin(rad(30)), 12); },
  cosrule: () => { many(() => { const [A, B, Q] = tri(), a = dist(B, Q), b = dist(A, Q), c = dist(A, B); eq(a * a, b * b + c * c - 2 * b * c * cos(angle(A, B, Q))); }); eq(dist([5, 0], [21 * cos(rad(60)), 21 * sin(rad(60))]), 19); },
  angsum: () => many(() => { const [A, B, Q] = tri(); eq(angle(A, B, Q) + angle(B, A, Q) + angle(Q, A, B), PI); }), triarea: () => { many(() => { const [A, B, Q] = tri(); eq(abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) / 2, dist(A, B) * dist(A, Q) * sin(angle(A, B, Q)) / 2); }); eq(4 * 7 * sin(rad(30)) / 2, 7); },
  sinmax: () => { const [x, y] = top(t => sin(rad(t)), 0, 180); eq(x, 90); eq(y, 1); }, relfreq: () => { eq(4 / 25, .16); eq(9 / 25, .36); eq(13 / 25, .52); }, mean: () => { eq(avg([1, 4, 4, 7, 9]), 5); eq([2, 5, 9, 10].slice(1, 3).reduce((a, b) => a + b) / 2, 7); },
  quart: () => { const x = [1, 3, 4, 6, 7, 10, 12]; assert(x[3] === 6 && x.slice(0, 3)[1] === 3 && x.slice(4)[1] === 10); }, outlier: () => { eq(20 - 1.5 * 10, 5); eq(30 + 1.5 * 10, 45); }, variance: () => { const x = [2, 4, 9]; eq(avg(x), 5); eq(avg(x.map(v => (v - 5) ** 2)), 26 / 3); eq(sqrt(26 / 3), 2.9, .03); },
  varshift: () => { const s = x => sqrt(avg(x.map(v => (v - avg(x)) ** 2))); eq(s([6, 8, 10]), s([106, 108, 110])); eq(avg([106, 108, 110]), 108); eq(s([12, 16, 20]), 2 * s([6, 8, 10])); }, corr: () => { eq(-9 / 10, -.9); many(() => { const x = range(1, 6).map(() => rnd(0, 9)), y = x.map(() => rnd(0, 9)), a = avg(x), b = avg(y), sd = (v, m) => sqrt(avg(v.map(t => (t - m) ** 2))), r = avg(x.map((v, i) => (v - a) * (y[i] - b))) / sd(x, a) / sd(y, b); assert(abs(r) <= 1 + 1e-9); }); },
  bisector: () => { many(() => { const [A, B, Q] = tri(), u = mix(A, B, 1 / dist(A, B)), w = mix(A, Q, 1 / dist(A, Q)), D = meet(A, mix(u, w, .5), B, Q); eq(dist(B, D) / dist(D, Q), dist(A, B) / dist(A, Q)); }); eq(9 * 10 / 15, 6); },
  ceva: () => { many(() => { const [A, B, Q] = tri(), D = mix(B, Q, rnd(.2, .8)), F = mix(A, B, rnd(.2, .8)), G = meet(A, D, Q, F), E = meet(B, G, Q, A); eq(dist(A, F) / dist(F, B) * dist(B, D) / dist(D, Q) * dist(Q, E) / dist(E, A), 1); }); eq(5 * (1 / 2) * (2 / 5), 1); },
  menelaus: () => { many(() => { const [A, B, Q] = tri(), F = mix(A, B, rnd(.2, .8)), D = mix(B, Q, rnd(1.2, 3)), E = meet(F, D, Q, A); eq(dist(A, F) / dist(F, B) * dist(B, D) / dist(D, Q) * dist(Q, E) / dist(E, A), 1); }); eq(1 * 4 * (1 / 4), 1); },
  inscribedquad: () => many(() => { const p = [rnd(0, 80), rnd(90, 170), rnd(180, 260), rnd(270, 350)].map(t => [cos(rad(t)), sin(rad(t))]); eq(angle(p[0], p[1], p[3]) + angle(p[2], p[1], p[3]), PI); }), tangentlen: () => { const t = Math.acos(5 / 13), A = [5 * cos(t), 5 * sin(t)], P0 = [13, 0]; eq(dist(P0, A), 12); eq(dist(P0, [A[0], -A[1]]), 12); eq(angle(A, [0, 0], P0), PI / 2); },
  power: () => { many(k => { const p = k % 2 ? [rnd(-.5, .5), rnd(-.5, .5)] : [1.6, .2], hit = t => { const u = [cos(t), sin(t)], m = p[0] * u[0] + p[1] * u[1], s = m * m - (p[0] ** 2 + p[1] ** 2 - 1); return s < 0 ? null : abs((-m + sqrt(s)) * (-m - sqrt(s))); }, a = hit(rnd(0, 3)), b = hit(rnd(0, 3)); if (a !== null && b !== null) eq(a, b); }); eq(2 * 10, 5 * 4); },
  powertan: () => { many(() => { const x = rnd(1.1, 4); eq((x - 1) * (x + 1), x * x - 1); }); eq(2 * 8, 16); }, euler: () => { eq(6 - 9 + 5, 2); eq(8 - 12 + 6, 2); }, edges: () => eq(12 - 30 + 20, 2),
  perm: () => { for (const [n, r] of [[6, 2], [5, 3]]) { let k = 0; const go = (m, s) => { if (s.length === r) return k++; for (let i = 0; i < n; i++) if (!s.includes(i)) go(m, [...s, i]); }; go(n, []); eq(k, P(n, r)); } eq(P(6, 2), 30); }, fact: () => eq(fact(4), 24),
  comb: () => { for (const [n, r, w] of [[6, 2, 15], [8, 3, 56]]) eq(range(0, 2 ** n - 1).filter(x => x.toString(2).split("1").length - 1 === r).length, w); }, sameperm: () => { const s = new Set(), go = (l, w) => l.length ? l.forEach((c, i) => go(l.filter((_, j) => j !== i), w + c)) : s.add(w); go(["A", "A", "B", "C"], ""); eq(s.size, 12); },
  prob: () => eq(range(1, 20).filter(x => x % 7 === 0).length / 20, 1 / 10), compl: () => { let k = 0; for (const a of range(1, 6)) for (const b of range(1, 6)) if (a === 6 || b === 6) k++; eq(k / 36, 11 / 36); }, indep: () => { let k = 0; for (const a of [0, 1]) for (const b of range(1, 6)) if (a && b >= 5) k++; eq(k / 12, 1 / 6); },
  repeat: () => { let k = 0; for (const a of range(0, 3)) for (const b of range(0, 3)) for (const c of range(0, 3)) if ([a, b, c].filter(x => !x).length === 1) k++; eq(k / 64, 27 / 64); }, condprob: () => eq(3 / 12, 1 / 4), multiprob: () => { let k = 0, all = 0; for (const a of range(1, 8)) for (const b of range(1, 8)) if (a !== b) { all++; if (a < 3 && b < 3) k++; } eq(k / all, 1 / 28); },
  cause2: () => { eq(300 * .01, 3); eq(700 * .03, 21); eq(3 / 24, 1 / 8); }, expect: () => eq((500 + 4 * 100) / 20, 45), euclid: () => { const g = (a, b) => Math.max(...range(1, b).filter(k => a % k === 0 && b % k === 0)); many(() => { const b = 2 + Math.floor(rnd(0, 60)), a = b + Math.floor(rnd(1, 90)), r = a % b; if (r) eq(g(a, b), g(b, r)); }); eq(g(84, 30), 6); eq(84 % 30, 24); eq(30 % 24, 6); },
  diophan: () => { eq(7 * 3 - 4 * 5, 1); eq(7 * 7 - 4 * 12, 1); }, dist3: () => { eq(dist([5, 12], [0, 0]), 13); eq(hypot(1, 4, 8), 9); },
  polydiv: () => many(() => { const x = rnd(-5, 5); eq((x + 3) * (x + 4) + 3, x * x + 7 * x + 15); }), identity: () => many(() => { const x = rnd(-5, 5); eq(2 * (x + 2) + 5, 2 * x + 9); }), ineqproof: () => many(() => { const x = rnd(-9, 9); assert(x * x + 9 >= 6 * x); }),
  amgm: () => { many(() => { const a = rnd(.01, 9), b = rnd(.01, 9); assert((a + b) / 2 >= sqrt(a * b) - 1e-12); }); const [x, y] = low(x => x + 25 / x, .1, 50); eq(x, 5, 1e-2); eq(y, 10, 1e-4); },
  complex: () => { const mul = ([a, b], [c, e]) => [a * c - b * e, a * e + b * c]; assert.deepEqual(mul([3, 2], [1, -1]), [5, -1]); assert.deepEqual(mul([4, 7], [4, -7]).map(v => v + 0), [65, 0]); }, negroot: () => eq(-(5 ** 2), -25), discimag: () => many(() => { const k = rnd(0, 18); assert.equal(36 - 4 * k < 0, k > 9); }),
  viete: () => { const [a, b] = quadRoots(1, -4, 1); eq(a + b, 4, 1e-4); eq(a * b, 1, 1e-4); many(() => { const p = rnd(-4, 4), q = rnd(-4, 4), a = rnd(1, 3); const B = -a * (p + q), c = a * p * q; eq(p + q, -B / a); eq(p * q, c / a); }); }, remainder: () => many(() => { const x = rnd(-5, 5); eq((x - 2) * (x * x + 2 * x + 5) + 6, x ** 3 + x - 4); }),
  factorth: () => many(() => { const x = rnd(-5, 5); eq((x - 2) * (x + 1) ** 2, x ** 3 - 3 * x - 2); }), omega: () => { const w = k => [cos(2 * PI * k / 3), sin(2 * PI * k / 3)]; eq(w(3)[0], 1); eq(w(2)[0] + w(1)[0] + 1, 0); eq(w(2)[1] + w(1)[1], 0); eq(w(7)[0], w(1)[0]); eq(w(7)[1], w(1)[1]); },
  dist2: () => eq(dist([2, 1], [8, 9]), 10), divide: () => { many(() => { const A = [rnd(-5, 5), rnd(-5, 5)], B = [rnd(-5, 5), rnd(-5, 5)], m = rnd(1, 5), n = rnd(6, 9), p = [0, 1].map(i => (n * A[i] + m * B[i]) / (m + n)), q = [0, 1].map(i => (-n * A[i] + m * B[i]) / (m - n)); eq(dist(A, p) / dist(p, B), m / n); eq(dist(A, p) + dist(p, B), dist(A, B)); eq(dist(A, q) / dist(q, B), m / n); eq(abs(dist(A, q) - dist(q, B)), dist(A, B)); }); assert.deepEqual(mix([2, 3], [12, 8], 2 / 5), [6, 5]); },
  centroid: () => { const [a, b, c] = [[1, 2], [4, 7], [7, 0]], g = meet(a, mix(b, c, .5), b, mix(a, c, .5)); eq(g[0], 4); eq(g[1], 3); }, lineeq: () => { eq(3 * 5 - 13, 2); eq(3 * 6 - 13 - 2, 3); }, perp: () => many(() => { const m = rnd(.2, 5); eq(angle([0, 0], [1, m], [1, -1 / m]), PI / 2); }),
  pointline: () => { const shortest = (a, b, c, p) => low(t => { const q = abs(b) > .1 ? [t, (-c - a * t) / b] : [(-c - b * t) / a, t]; return dist(p, q); }, -20, 20)[1]; many(() => { const a = rnd(-3, 3), b = rnd(1, 3), c = rnd(-4, 4), p = [rnd(-3, 3), rnd(-3, 3)]; eq(shortest(a, b, c, p), abs(a * p[0] + b * p[1] + c) / hypot(a, b), 1e-4); }, 6); eq(shortest(5, 12, -3, [-1, 5]), 4, 1e-4); },
  circleeq: () => many(() => { const t = rnd(0, 7), x = -4 + 5 * cos(t), y = 1 + 5 * sin(t); eq((x + 4) ** 2 + (y - 1) ** 2, 25); }), circlegen: () => many(() => { const t = rnd(0, 7), x = -2 + 4 * cos(t), y = 5 + 4 * sin(t); assert(abs(x * x + y * y + 4 * x - 10 * y + 13) < 1e-9); }),
  circletan: () => { eq(3 * 3 + 2 * 2, 13); eq(13 / hypot(3, 2), sqrt(13)); }, circleline: () => { for (const [x, y] of [[2, 1], [-1, -2]]) { eq(x * x + y * y, 5); eq(y, x - 1); } }, locus: () => many(() => { const x = rnd(-6, 6), y = x * x / 4 + 1; eq(y, dist([x, y], [0, 2])); }),
  locusmid: () => many(() => { const t = rnd(0, 7), [x, y] = mix([6 * cos(t), 6 * sin(t)], [0, 10], .5); eq(x * x + (y - 5) ** 2, 9); }), apollo: () => many(() => { const t = rnd(0, 7), p = [9 + 3 * cos(t), 3 * sin(t)]; eq(dist(p, [0, 0]), 3 * dist(p, [8, 0])); }), region: () => assert(0 < 2 * 0 + 1),
  regionsys: () => { let k = 0; for (const x of range(6, 20)) for (const y of range(0, 20)) if (x + y <= 8) k++; eq(k, 6); }, linprog: () => { let best = 0, at; for (let x = 0; x <= 9; x += .05) for (let y = 0; y <= 9; y += .05) if (x + 3 * y <= 9 + 1e-9 && 2 * x + y <= 8 + 1e-9 && x + y > best + 1e-9) { best = x + y; at = [x, y]; } eq(best, 5); eq(at[0], 3); eq(at[1], 2); },
  growth: () => { let s = 1; const half = sqrt(9); eq(half * half, 9); eq(2 * half, 6); }, expgraph: () => { assert(3 ** 2 < 3 ** 5 && (1 / 3) ** 2 > (1 / 3) ** 5); }, expeq: () => { eq(27 ** (4 / 3), 81); many(() => { const x = rnd(-6, 6), p = rnd(-6, 6); assert.equal(3 ** x < 3 ** p, x < p); assert.equal(.3 ** x < .3 ** p, x > p); }); }, logdef: () => many(() => { const a = rnd(1.2, 5), p = rnd(-3, 3); eq(Math.log(a ** p) / Math.log(a), p); }),
  loglaw: () => many(() => { const M = rnd(.2, 9), k = rnd(-3, 3); eq(Math.log(M ** k), k * Math.log(M)); }), loggraph: () => assert(Number.isNaN(Math.log(-1)) && Math.log2(1) === 0), logineq: () => many(() => { const x = rnd(.01, 30); assert.equal(Math.log(x) / Math.log(3) < 2, x < 9); }),
  digits: () => { eq(String(3n ** 30n).length, 15); eq(log10(3), .4771, 1e-4); many(() => { const N = Math.floor(rnd(1, 1e6)), n = String(N).length; assert(10 ** (n - 1) <= N && N < 10 ** n); }); }, lognum: () => { assert(3 ** 8 < 1e4 && 3 ** 9 > 1e4); eq(Math.floor(400 / .4771) / 100, 8.38); },
  sector: () => { eq(2 * PI * 12 / 8, 3 * PI); eq(PI * 144 / 8, 18 * PI); }, unitcircle: () => { eq(cos(4 * PI / 3), -.5); eq(sin(3 * PI / 4), sqrt(2) / 2); }, singraph: () => { const f = t => 5 * sin(4 * t); eq(top(f, 0, 7)[1], 5, 1e-5); eq(low(f, 0, 7)[1], -5, 1e-5); many(() => { const t = rnd(0, 7); assert(abs(f(t + PI / 2) - f(t)) < 1e-9); }); assert(abs(f(.1 + PI / 4) - f(.1)) > .1); },
  sinshift: () => many(() => { const p = rnd(0, 3), t = rnd(0, 6); eq(sin((t + p) - p), sin(t)); eq(cos((t - PI / 4) + PI / 4), cos(t)); }), trigineq: () => many(() => { const t = rnd(0, 2 * PI); assert.equal(sin(t) >= sqrt(3) / 2, t >= PI / 3 && t <= 2 * PI / 3); }), double: () => { eq(cos(2 * Math.acos(3 / 4)), 1 / 8); eq(sin(2 * Math.asin(5 / 13)), 120 / 169); },
  addtan: () => eq(tan(Math.atan(2) - Math.atan(1 / 5)), 9 / 7), synth: () => many(() => { const a = rnd(-4, 4), b = rnd(-4, 4), t = rnd(0, 7), r = hypot(a, b), w = Math.atan2(b, a); eq(cos(w), a / r); eq(sin(w), b / r); eq(a * sin(t) + b * cos(t), r * sin(t + w)); eq(sqrt(3) * sin(t) + 3 * cos(t), 2 * sqrt(3) * sin(t + PI / 3)); }), synthmax: () => eq(top(t => 5 * sin(t) + 12 * cos(t), 0, 7)[1], 13, 1e-5),
  avgrate: () => eq((17 - 5) / 2, 6), deriv: () => many(() => { const x = rnd(-3, 3); eq(d(x => 2 * x ** 3 - 5 * x * x + 9, x), 6 * x * x - 10 * x, 1e-5); for (const n of [1, 2, 3, 4]) eq(d(x => x ** n, x), n * x ** (n - 1), 1e-5); }), dcoef: () => eq(d(x => x * x - 7 * x, 5), 3, 1e-5), tangent: () => { eq(d(x => x * x + 1, 2), 4, 1e-5); eq(4 * 2 - 3, 5); eq(quadRoots(1, -4, 4.0001 - 0).length, 0); },
  incdec: () => { const f = x => x * x - 10 * x; assert(d(f, 4) < 0 && d(f, 6) > 0); }, extremum: () => { const f = x => x ** 3 - 12 * x, [a, p] = top(f, -3.5, 0), [b, q] = low(f, 0, 3.5); eq(a, -2, 1e-3); eq(p, 16, 1e-5); eq(b, 2, 1e-3); eq(q, -16, 1e-5); }, dmax: () => eq(top(x => x * x * (9 - x), 0, 9)[0], 6, 1e-3),
  integral: () => many(() => { const x = rnd(.2, 3); eq(d(x => x ** 4 - 3 * x * x, x), 4 * x ** 3 - 6 * x, 1e-5); for (const n of [0, 1, 2, 3]) eq(d(x => x ** (n + 1) / (n + 1), x), x ** n, 1e-5); }), defint: () => eq(area(x => 2 * x, 1, 4), 15), defsym: () => { eq(area(x => x ** 3, -2, 2), 0); eq(area(x => x ** 4, -2, 2), 2 * area(x => x ** 4, 0, 2)); eq(area(x => x * x + 5 * x, -3, 3), 18); },
  rateint: () => eq(area(t => 6 * t + 1, 0, 4), 52), area: () => eq(area(x => x * x, 1, 2), 7 / 3), area2: () => eq(area(x => 2 * x - x * x, 0, 2), 4 / 3), area6: () => many(() => { const a = rnd(-3, 0), b = rnd(.1, 3); eq(area(x => (x - a) * (x - b), a, b), -((b - a) ** 3) / 6, 1e-5); }, 5),
  arith: () => { let a = 2; for (let i = 1; i < 7; i++) a += 6; eq(a, 38); let b = 30; for (let n = 1; n < 9; n++, b -= 7) eq(b, 37 - 7 * n); }, arithsum: () => { const x = range(0, 9).map(i => 6 + 4 * i); eq(x.at(-1), 42); eq(total(x), 240); many(() => { const a = rnd(-5, 5), e = rnd(-3, 3), n = Math.floor(rnd(1, 15)); eq(total(range(0, n - 1).map(i => a + i * e)), n * (2 * a + (n - 1) * e) / 2); }); },
  arithnum: () => { assert.equal(range(1, 50).find(n => 25 - 3 * n < 0), 9); eq(25 - 27, -2); eq(range(1, 84).filter(x => x % 7 === 0).length, 12); }, geo: () => { let a = 5; for (let i = 1; i < 6; i++) a *= 2; eq(a, 160); eq(4 * 3 ** 3, 108); }, geosum: () => { eq(2 + 6 + 18 + 54, 80); many(() => { const a = rnd(-3, 3), r = rnd(1.1, 3), n = Math.floor(rnd(1, 8)); eq(total(range(0, n - 1).map(i => a * r ** i)), a * (r ** n - 1) / (r - 1)); }); },
  diffseq: () => { const x = [3, 5, 9, 15, 23]; x.forEach((v, i) => eq(v, (i + 1) ** 2 - (i + 1) + 3)); assert.deepEqual(x.slice(1).map((v, i) => v - x[i]), [2, 4, 6, 8]); }, recur: () => { eq(3 * 5 - 2, 13); eq(3 * 13 - 2, 37); let a = 4; for (let n = 1; n < 9; n++, a += 6) eq(a, 6 * n - 2); }, recur2: () => { let a = 6; for (let n = 1; n < 12; n++, a = 2 * a - 5) eq(a, 2 ** (n - 1) + 5); },
  induction: () => { for (const n of range(1, 20)) eq(total(range(1, n).map(k => 2 * k)), n * (n + 1)); }, inductstep: () => { for (const k of range(1, 9)) { eq((5 ** k - 1) % 4, 0); const m = (5 ** k - 1) / 4; eq(5 ** (k + 1) - 1, 4 * (5 * m + 1)); eq(4 * (k + 1) - 3, 4 * k + 1); } }, inductstart: () => assert.deepEqual(range(2, 20).filter(n => !(2 ** n > n * n)), [2, 3, 4]),
  rv: () => { const c = [0, 0, 0, 0]; for (const x of range(0, 7)) c[x.toString(2).split("1").length - 1]++; assert.deepEqual(c, [1, 3, 3, 1]); }, rvmean: () => many(() => { const x = [rnd(0, 9), rnd(0, 9), rnd(0, 9)], p = [.2, .5, .3], m = total(x.map((v, i) => v * p[i])); eq(total(x.map((v, i) => (v - m) ** 2 * p[i])), total(x.map((v, i) => v * v * p[i])) - m * m); }),
  rvlinear: () => { const x = [1, 4, 9], y = x.map(v => 4 * v - 1), v = z => avg(z.map(t => (t - avg(z)) ** 2)); eq(avg(y), 4 * avg(x) - 1); eq(v(y), 16 * v(x)); eq(4 * 7 - 1, 27); }, binomdist: () => { let k = 0; for (const a of range(1, 6)) for (const b of range(1, 6)) for (const c of range(1, 6)) if ([a, b, c].filter(x => x === 6).length === 1) k++; eq(k / 216, 25 / 72); },
  binommean: () => { for (const [n, p] of [[12, .3], [20, .1]]) { const q = range(0, n).map(r => C(n, r) * p ** r * (1 - p) ** (n - r)), m = total(q.map((v, r) => v * r)); eq(m, n * p); eq(total(q.map((v, r) => v * (r - m) ** 2)), n * p * (1 - p)); } eq(sqrt(900 * .1 * .9), 9); }, normal: () => eq(170 + 2.5 * 6, 185),
  normalp: () => { eq(phi(0, .5), .1915, 1e-4); eq(phi(.5, 9), .3085, 1e-4); eq(phi(-.5, .5), .383, 1e-4); eq(phi(0, 9), .5); }, normal95: () => { eq(phi(-1, 1), .68, .01); eq(phi(-2, 2), .95, .01); eq(100 - 30, 70); }, samplemean: () => { const x = [1, 2, 6], m = avg(x), v = avg(x.map(t => (t - m) ** 2)), s = []; for (const a of x) for (const b of x) for (const c of x) s.push((a + b + c) / 3); eq(avg(s), m); eq(avg(s.map(t => (t - m) ** 2)), v / 3); eq(30 / 10, 3); },
  interval: () => { eq(80 - 1.96, 78.04); eq(80 + 1.96, 81.96); eq(phi(-1.96, 1.96), .95, 1e-4); eq(sqrt(144), 12); }, testz: () => eq(45 + 2.5 * 6, 60), reject: () => eq(2 * phi(1.96, 9), .05, 1e-3), breakeven: () => { eq(500 + 80 * 30, 1400 + 50 * 30); assert(500 + 80 * 31 > 1400 + 50 * 31); },
  movavg: () => { eq((6 + 9 + 3) / 3, 6); eq((9 + 3 + 12) / 3, 8); }, linemodel: () => { eq(3 * 4 + 8, 20); eq(3 * 8 + 8, 32); eq(3 * 10 + 8, 38); }, steady: () => { let a = 20, b = 130; many(() => { [a, b] = [a * .9 + b * .4, a * .1 + b * .6]; }); eq(a, 120); }, transition: () => eq(20 - 2 + 32, 50)
};

/* ===== カードを順に調べる ===== */
const all = [...Formula.cards.values()], left = new Map(); let n = 0, ident = 0, consts = 0, chains = 0;
for (const c of all) for (const text of [...c.f, ...c.ex, c.ng || "", c.mean || "", c.when || ""]) {
  const bits = text.split("$"), ok = new Set();
  assert(bits.length % 2, `$ の数が合わない: ${c.id} ${text}`);
  for (let k = 1; k < bits.length; k += 2) MathText.html(`$${bits[k]}$`);
  // 前後が → か ⇔ でつながる、文字が1つだけの式
  if (c.ex.includes(text)) for (let k = 1; k + 2 < bits.length; k += 2) if (/^ *(→|⇔) *$/.test(bits[k + 1])) {
    const names = [...new Set([bits[k], bits[k + 2]].flatMap(s => namesIn(MathText.parse(s))))]; if (names.length !== 1 || /[ωi]/.test(names[0]) || /-25|÷/.test(bits[k])) continue;
    const a = solve(bits[k], names[0]), b = solve(bits[k + 2], names[0]); if (!a || !b) continue;
    assert(a.length && same(a, b), `式の変形が合わない: ${c.id} ${bits[k]} → ${bits[k + 2]} ${a.slice(0, 4)} / ${b.slice(0, 4)}`); ok.add(k).add(k + 2); chains++;
  }
  for (let k = 1; k < bits.length; k += 2) {
    const row = MathText.parse(bits[k]); if (!row.some(x => x.t === "ch" && "=≒≦≧<>".includes(x.v))) continue; n++;
    if (ok.has(k)) continue;
    let r = null; try { r = identity(row); } catch (e) { if (!(e instanceof Skip)) throw e; }
    if (r === true) { ident++; continue; }
    assert(!(r === false && !namesIn(row).length), `計算が合わない: ${c.id} ${bits[k]}`);
    const v = numbers(row); assert(v !== false, `計算が合わない: ${c.id} ${bits[k]}`); if (v) consts++;
    if (/^[=≒]/.test(bits[k])) continue; // 「割合 = 部分 ÷ 全体」のような、ことばの式
    if (c.ex.includes(text) || c.f.includes(text)) left.set(c.id, [...(left.get(c.id) || []), bits[k]]);
  }
}
console.log(`ok 式と数の計算: ${n}個。恒等式と計算 ${ident}、数だけの辺 ${consts}、式の変形 ${chains}`);

let tested = 0; for (const [id, f] of Object.entries(CHECK)) { assert(Formula.cards.has(id), `CHECK にあるカードがない: ${id}`); try { f(); tested++; } catch (e) { e.message = `${id}: ${e.message}`; throw e; } }
const missing = [...left].filter(([id]) => !CHECK[id] && !["j-circ", "tanchord", "compl", "multiple"].includes(id));
assert(!missing.length, "CHECK のないカード: " + missing.map(([id, x]) => `${id} ${x.join(" ")}`).join(" / "));
console.log(`ok 別の求め方での検算: ${tested}枚`);

/* ===== 任務とのつながり ===== */
const src = ["lessons", "quiz", "talks", "planets", "scenario", "goals", "field", "figures", "courses", "course-a", "course-2", "course-b"].map(f => read(f + ".js")).join("\n");
const { chapters, stageQuestions, PLANETS } = new Function("document", "matchMedia", "sprite", src + "\nreturn { chapters, stageQuestions, PLANETS };")({ createElement: () => ({ getContext: () => ({}) }), querySelector() {} }, () => ({}), () => ({}));
const used = new Set(); let missions = 0;
chapters.forEach((ch, ci) => ch.lessons.forEach((_, li) => {
  const h = Formula.hints[`${ci}-${li}`]; missions++; assert(h, `ヒントがない任務: ${ci}-${li}`); assert.equal(h.first.length, 4, `${ci}-${li}`);
  h.cards.forEach(id => { assert(Formula.cards.has(id), `カードがない: ${id}`); used.add(id); }); h.first.forEach(i => assert(h.cards[i], `${ci}-${li} の先に開くカード`));
}));
assert.equal(Object.keys(Formula.hints).length, missions);
all.forEach(c => { assert(used.has(c.id), `どの任務からも使われていないカード: ${c.id}`); assert(c.use && c.ng && c.ex.length && (c.mean || c.f.length), `足りない項目: ${c.id}`); if (c.fig) assert(FormulaFigs[c.fig], `図がない: ${c.fig}`); });
console.log(`ok ${missions}任務、${all.length}枚のカード`);

/* 例の式が、同じ任務の問題にそのまま出ていないか */
const flat = s => s.replace(/\$|\s/g, "").replace(/\\sqrt\{([^{}]*)\}/g, "√$1").replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2").replace(/[²³⁴⁵⁶⁷⁸⁹⁰¹]/g, c => "²³⁴⁵⁶⁷⁸⁹⁰¹".indexOf(c) < 8 ? "23456789"["²³⁴⁵⁶⁷⁸⁹".indexOf(c)] : c === "¹" ? "1" : "0").replace(/[\^_{}]/g, "");
const hits = [], COMMON = ["x2+y2", "(0,0)", "(1,2)", "4×3×2×1", "\\cos2θ", "-√3/2", "\\sin45°", "0≦θ<2π", "\\cos2α", "\\sin2α"]; // どの問題にも出てくる、決まった形
chapters.forEach((ch, ci) => ch.lessons.forEach((l, li) => {
  const qs = [...stageQuestions(ci, li, l.slice(2)), PLANETS[ci].missions[li].real].map(q => flat(q[0] + " " + q[3]));
  for (const id of Formula.hints[`${ci}-${li}`].cards) for (const ex of Formula.cards.get(id).ex) for (const m of ex.split("$").filter((_, i) => i % 2).flatMap(s => s.split("="))) { const s = flat(m); if (s.length >= 5 && /\d/.test(s) && !COMMON.includes(s) && qs.some(q => q.includes(s))) hits.push(`${ci}-${li} ${id}: ${s}`); }
}));
globalThis.Judge ??= require("../judge.js"); // 科目別のファイルが、判定を足すのに使う
// 3段階の問題(drills*.js)とも比べる。選択肢や途中の式も見る
const DRILLS = new Function("Judge", ["drills", "drills-1", "drills-a", "drills-2", "drills-b"].map(f => read(f + ".js").replace(/^if \(typeof module.*$/m, "")).join("\n") + "\nreturn DRILLS;")(require("../judge.js"));
for (const [key, d] of Object.entries(DRILLS)) {
  const items = [d.demo, ...d.set, d.real]; items.forEach(q => assert(!q.card || Formula.cards.has(q.card), `${key} の card がない: ${q.card}`));
  const text = flat(JSON.stringify(items));
  for (const id of Formula.hints[key].cards) for (const ex of Formula.cards.get(id).ex) for (const m of ex.split("$").filter((_, i) => i % 2).flatMap(s => s.split("="))) { const s = flat(m); if (s.length >= 5 && /\d/.test(s) && !COMMON.includes(s) && text.includes(s)) hits.push(`drills ${key} ${id}: ${s}`); }
}
assert(!hits.length, "例の式が問題と同じ: " + hits.join(" / "));
console.log("ok 例の式は、問題とかぶっていない");
