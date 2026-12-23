/* 数式の答えの判定。画面には関係しない計算だけのファイル(検算: node test/drill.test.js)。
   Judge.check(種類, 正しい答え, 入力, もとの式) → { ok: true } / { form: true, msg }(値は合っているが、問いの形ではない) / { bad: true, msg }(式として読めない) / { ok: false, msg? }(まちがい。msg は確かめ方)
   種類: expand=展開・整理した形  desc=expand で、降べきの順  factor=因数分解した形  root=√を簡単にした数  num=数  value=同じ値ならどんな形でもよい  open=かっこを外した式(同類項はまとめなくてよい)
         ineq=x の範囲  list=並びを問わない答え(2、-5)  tuple=座標(3,5)  set=集合{2,3}  union=2つに分かれた範囲(x<2、6<x)  square=a(x-p)²+q の形  rel=問題文から立てた等式・不等式(同じ意味ならよい)
   書き方: x² x³ √12 √(x) 3/4 −2≦x<5。× は省ける。項の順番、因数の順番、不等式の左右の書き方のちがいは、どれも正解になる。 */
const Judge = (() => {
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", REL = { "<": 1, ">": 1, "≦": 1, "≧": 1, "=": 1 };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const clean = s => s.replace(/[−ー–]/g, "-").replace(/＋/g, "+").replace(/[＜]/g, "<").replace(/[＞]/g, ">").replace(/≤|<=/g, "≦").replace(/≥|>=/g, "≧").replace(/[*・]/g, "×").replace(/\^(\d)/g, (_, d) => SUP[d]).replace(/\s/g, "");

  /* ===== 分数 [分子, 分母] と、式の値 ===== */
  const fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const fadd = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), fmul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
  // √n を 外に出る数 と 残る数 に分ける
  function pull(n) { let out = 1, rest = n; for (let k = 2; k * k <= rest; k++) while (rest % (k * k) === 0) { rest /= k * k; out *= k; } return [out, rest]; }
  // 式の値は Map("√の中|文字" → 係数)。文字は a:1,x:2 のように並べる
  const key = (r, v) => `${r}|${Object.keys(v).filter(k => v[k]).sort().map(k => `${k}${v[k]}`).join(",")}`;
  const parts = k => { const [r, v] = k.split("|"); return [Number(r), Object.fromEntries(v ? v.split(",").map(x => [x[0], Number(x.slice(1))]) : [])]; };
  const poly = (c, r = 1, v = {}) => new Map(c[0] ? [[key(r, v), c]] : []);
  function add(p, q, k = 1) { const o = new Map(p); for (const [m, c] of q) { const s = fadd(o.get(m) || [0, 1], fmul(c, [k, 1])); if (s[0]) o.set(m, s); else o.delete(m); } return o; }
  function mul(p, q) {
    let o = new Map();
    for (const [m, c] of p) for (const [n, d] of q) { const [r1, v1] = parts(m), [r2, v2] = parts(n), [a, b] = pull(r1 * r2), v = { ...v1 }; for (const k in v2) v[k] = (v[k] || 0) + v2[k]; o = add(o, poly(fmul(fmul(c, d), [a, 1]), b, v)); }
    return o;
  }
  class Bad extends Error {}
  const same = (p, q) => add(p, q, -1).size === 0;
  const degree = v => Object.values(v).reduce((a, b) => a + b, 0);

  /* ===== 読み取り ===== */
  function parse(text) {
    const s = clean(text); let i = 0;
    const bad = msg => { throw new Bad(msg); };
    const starts = () => i < s.length && /[0-9a-zα-ω(√|]/.test(s[i]);
    function sum(stop) {
      const items = []; let first = true;
      for (;;) {
        let sign = 1, got = false; if (s[i] === "+" || s[i] === "-") { sign = s[i] === "-" ? -1 : 1; got = true; i++; }
        if (!first && !got) break;
        if (!starts() || (s[i] === "|" && stop === "|" && !got && first)) bad(i >= s.length ? "式が途中で終わっているよ。" : "記号の並びを見直してみよう。");
        items.push({ sign, node: product(stop) }); first = false;
        if (i >= s.length || s[i] === stop || REL[s[i]] || s[i] === ")") break;
      }
      return { t: "sum", items };
    }
    function product(stop) {
      const f = [{ node: power(stop) }];
      while (i < s.length) {
        if (s[i] === "×" || s[i] === "/" || s[i] === "÷") { const op = s[i++]; if (!starts()) bad("記号の後ろに、数か文字を入れよう。"); f.push({ op: op === "×" ? "×" : "/", node: power(stop) }); }
        else if (starts() && !(s[i] === "|" && stop === "|")) f.push({ op: "", node: power(stop) }); else break;
      }
      return { t: "mul", f };
    }
    function power(stop) {
      let n = atom(stop), e = "";
      while (SUP.includes(s[i]) && i < s.length) e += SUP.indexOf(s[i++]);
      if (e) { if (+e < 1 || +e > 9) bad("指数を見直してみよう。"); n = { t: "pow", a: n, e: +e }; }
      return n;
    }
    function atom() {
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (m) { i += m[0].length; if (m[0].length > 9) bad("数が大きすぎるよ。"); return { t: "num", v: m[0] }; }
      const c = s[i++];
      if (/[a-zα-ω]/.test(c)) return { t: "var", v: c };
      if (c === "(") { if (s[i] === ")") bad("かっこの中が空だよ。"); const a = sum(")"); if (s[i] !== ")") bad("かっこを閉じよう。"); i++; return { t: "group", a }; }
      if (c === "|") { const a = sum("|"); if (s[i] !== "|") bad("絶対値の記号を閉じよう。"); i++; return { t: "abs", a }; }
      if (c === "√") { const n = /^\d+/.exec(s.slice(i)); if (n) { i += n[0].length; return { t: "root", a: { t: "num", v: n[0] } }; } if (s[i] === "(") return { t: "root", a: atom() }; bad("√ の中に数を入れよう。"); }
      bad("記号の並びを見直してみよう。");
    }
    if (!s) bad("まだ何も入っていないよ。");
    const sides = [sum("")], rels = [];
    while (i < s.length) { if (!REL[s[i]]) bad(s[i] === ")" ? "かっこの数が合っていないよ。" : "記号の並びを見直してみよう。"); rels.push(s[i++]); sides.push(sum("")); }
    return { sides, rels };
  }
  function value(n) {
    switch (n.t) {
      case "num": { const d = (n.v.split(".")[1] || "").length; return poly(fr(Math.round(Number(n.v) * 10 ** d), 10 ** d)); }
      case "var": return poly([1, 1], 1, { [n.v]: 1 });
      case "group": return value(n.a);
      case "pow": { let o = poly([1, 1]); for (let k = 0; k < n.e; k++) o = mul(o, value(n.a)); return o; }
      case "sum": return n.items.reduce((o, x) => add(o, value(x.node), x.sign), new Map());
      case "abs": { const c = value(n.a), v = number(c); if (v === null) throw new Bad("絶対値の中は数にしよう。"); return v < 0 ? mul(c, poly([-1, 1])) : c; }
      case "root": { const c = value(n.a), k = c.size === 0 ? [0, 1] : c.size === 1 && c.get("1|"); if (!k || k[0] < 0) throw new Bad("√ の中を見直してみよう。"); if (!k[0]) return new Map(); const [a, b] = pull(k[0] * k[1]); return poly(fr(a, k[1]), b); }
      case "mul": return n.f.reduce((o, x) => {
        const v = value(x.node); if (x.op !== "/") return o ? mul(o, v) : v;
        if (!v.size) throw new Bad("0 では割れないよ。"); if (v.size > 1) throw new Bad("その割り算は読めないよ。");
        const [m, c] = [...v][0], [r, w] = parts(m); if (degree(w)) throw new Bad("文字で割る形は使わないよ。"); return mul(o, poly(fr(c[1], c[0] * r), r)); // 1/(c√r)=√r/(cr)
      }, null);
    }
  }
  const number = p => { let s = 0; for (const [m, c] of p) { const [r, v] = parts(m); if (degree(v)) return null; s += c[0] / c[1] * Math.sqrt(r); } return s; };
  const at = (p, x) => { let s = 0; for (const [m, c] of p) { const [r, v] = parts(m); let k = c[0] / c[1] * Math.sqrt(r); for (const n in v) k *= x[n] ** v[n]; s += k; } return s; };
  const letters = p => [...new Set([...p.keys()].flatMap(k => Object.keys(parts(k)[1])))].sort();

  /* ===== 形の点検。よければ ""、だめならひとこと ===== */
  const only = n => n.t === "sum" && n.items.length === 1 ? n.items[0] : null; // 項が1つだけの式
  // 1つの項。数は1つ、文字は1種類ずつ、√ は1つまで
  function term(mulNode) {
    let nums = 0, roots = 0, c = 0; const vars = {};
    for (const [k, { op, node }] of mulNode.f.entries()) {
      if (op === "×") return { msg: "かけ算の × は省いて、まとめて書こう。" };
      if (op === "/") {
        if (node.t !== "num") return { msg: node.t === "root" || node.t === "group" ? "分母に √ を残さない形にしよう。" : "分数の形を見直してみよう。" };
        const top = mulNode.f[0].node, coef = top.t === "num" ? Number(top.v) : 1; if (node.v === "1" || gcd(coef, Number(node.v)) > 1) return { msg: "分数を約分できるよ。" }; continue;
      }
      if (node.t === "num") { if (++nums > 1) return { msg: "数どうしのかけ算が残っているよ。" }; if (k) return { msg: "数は、文字や √ の前に書こう。" }; c = Number(node.v); if (c === 1 && mulNode.f[1] && mulNode.f[1].op === "") return { msg: "係数の 1 は省いて書こう。" }; }
      else if (node.t === "var" || (node.t === "pow" && node.a.t === "var")) { const v = node.t === "var" ? node.v : node.a.v; if (vars[v]) return { msg: `${v} のかけ算は、指数を使ってまとめよう。` }; vars[v] = node.t === "var" ? 1 : node.e; if (node.e === 1) return { msg: "指数の 1 は省いて書こう。" }; }
      else if (node.t === "root") {
        if (++roots > 1) return { msg: "√ どうしのかけ算が残っているよ。" };
        if (node.a.t !== "num") return { msg: "√ の中を計算しよう。" }; const [a, b] = pull(Number(node.a.v)); if (a > 1 || b === 1) return { msg: b === 1 ? "その √ は、外せるよ。" : "√ の中を、もっと小さくできるよ。" };
      }
      else if (node.t === "group" || node.t === "abs" || (node.t === "pow" && node.a.t === "group")) return { msg: "かっこが残っているよ。最後まで計算しよう。", open: true };
      else return { msg: "まだ計算できるところがあるよ。" };
    }
    return { msg: "" };
  }
  function simple(sum) { // 展開して、同類項もまとめた形
    const seen = new Set();
    for (const { node } of sum.items) {
      const t = term(node); if (t.msg) return t.msg;
      const v = value(node); if (!v.size) return "0 の項は書かなくていいよ。";
      const k = [...v.keys()][0]; if (seen.has(k)) return k.startsWith("1|") ? (k === "1|" ? "数の項が、まだまとめられるよ。" : "同類項が、まだまとめられるよ。") : "√ の部分が同じ項を、まとめられるよ。"; seen.add(k);
    }
    return "";
  }
  const hasGroup = n => !n || typeof n !== "object" ? false : n.t === "group" || Object.values(n).some(x => Array.isArray(x) ? x.some(hasGroup) : hasGroup(x));
  const hasNeg = n => n.t === "sum" && only(n) && only(n).sign < 0;
  // 降べきの順(次数の高い項から)
  const falling = sum => { const d = sum.items.map(x => degree(parts([...value(x.node).keys()][0])[1])); return d.every((x, k) => !k || d[k - 1] >= x); };
  function content(p) { // すべての項に共通する因数があるか
    const cs = [...p.values()], ks = [...p.keys()].map(k => parts(k)[1]);
    return cs.reduce((g, c) => gcd(g, c[0]), 0) > 1 || cs.some(c => c[1] > 1) || Object.keys(ks[0]).some(v => ks.every(k => k[v]));
  }
  function splits(p) { // 有理数の範囲で、まだ因数分解できるか(2次まで)
    const vs = letters(p); if (vs.length !== 1) return null;
    const c = [0, 0, 0]; for (const [k, q] of p) { const d = degree(parts(k)[1]); if (d > 2) return null; c[d] = q[0] / q[1]; }
    if (!c[2]) return false; const D = c[1] * c[1] - 4 * c[2] * c[0]; return D >= 0 && Number.isInteger(Math.sqrt(D));
  }
  function factored(sum) {
    const top = only(sum); if (!top) return "まだ、足し算の形だよ。全体を、かけ算の形にしよう。";
    let nums = 0, groups = 0; const seen = {};
    for (const { op, node } of top.node.f) {
      if (op === "/") return "分数を使わない形にしよう。";
      const base = node.t === "pow" ? node.a : node;
      if (base.t === "num") { if (node.t === "pow" || ++nums > 1) return "数どうしのかけ算が残っているよ。"; if (base.v === "1") return "1 は省いて書こう。"; }
      else if (base.t === "var") { if (seen[base.v]) return `${base.v} のかけ算は、指数を使ってまとめよう。`; seen[base.v] = 1; }
      else if (base.t === "group") {
        const v = value(base); groups++; if (v.size < 2) { if (hasGroup(base.a) || simple(base.a)) return "かっこの中を整理しよう。"; if (letters(v).length === 0 && ++nums > 1) return "数どうしのかけ算が残っているよ。"; continue; }
        const m = simple(base.a); if (m) return "かっこの中を整理しよう。" + m;
        if (content(v)) return "かっこの中に、まだ共通因数が残っているよ。";
        if (splits(v)) return "かっこの中が、まだ因数分解できるよ。";
      } else return "かけ算の形を見直してみよう。";
    }
    return groups ? "" : "まだ、かけ算の形になっていないよ。";
  }

  /* ===== 不等式 ===== */
  // 1次式どうしの不等式を、x の範囲 { lo, hi, lc, hc }(lc / hc は端を含むか)にする
  function range({ sides, rels }) {
    let out = { lo: -Infinity, hi: Infinity, lc: false, hc: false }, name = null;
    rels.forEach((r, k) => {
      if (r === "=") throw new Bad("不等号を使って書こう。");
      const p = add(value(sides[k]), value(sides[k + 1]), -1), vs = letters(p); if (vs.length !== 1) throw new Bad("x を1つ使って書こう。"); if (name && name !== vs[0]) throw new Bad("使う文字は x だけだよ。"); name = vs[0];
      let a = 0, b = 0; for (const [m, c] of p) { const [root, v] = parts(m), d = degree(v), n = c[0] / c[1] * Math.sqrt(root); if (d > 1) throw new Bad("x の1次の式にしよう。"); if (d) a += n; else b += n; }
      const x = -b / a + 0, less = (r === "<" || r === "≦") === a > 0, c = r === "≦" || r === "≧";
      if (less) { if (x < out.hi || (x === out.hi && !c)) { out = { ...out, hi: x, hc: c }; } } else if (x > out.lo || (x === out.lo && !c)) out = { ...out, lo: x, lc: c };
    });
    return { ...out, name };
  }
  const sameRange = (a, b) => Math.abs(a.lo - b.lo) < 1e-9 === true || a.lo === b.lo ? (Math.abs(a.hi - b.hi) < 1e-9 || a.hi === b.hi) && a.lc === b.lc && a.hc === b.hc : false;
  const inside = (r, x) => (x > r.lo || (r.lc && x === r.lo)) && (x < r.hi || (r.hc && x === r.hi));
  const isX = s => { const o = only(s); return !!o && o.sign > 0 && o.node.f.length === 1 && o.node.f[0].node.t === "var"; };
  function solved({ sides, rels }) {
    const k = sides.findIndex(isX), dir = r => (r === "<" || r === "≦" ? 1 : -1);
    if (k < 0 || sides.filter(isX).length > 1) return "x だけを片方に残した形にしよう。";
    if (sides.length > 3 || (sides.length === 3 && (k !== 1 || dir(rels[0]) !== dir(rels[1])))) return "小さい数、x、大きい数の順にならべてみよう。";
    for (const [j, s] of sides.entries()) if (j !== k) { if (letters(value(s)).length) return "x だけを片方に残した形にしよう。"; if (value(s).size && simple(s)) return "数を、計算しきった形にしよう。"; }
    return "";
  }
  // 2つの範囲で、片方にだけ入る数。分かりやすい整数から探す
  function witness(a, b) {
    const pool = []; for (let k = 0; k <= 60; k++) pool.push(k, -k);
    for (const r of [a, b]) for (const x of [r.lo, r.hi]) if (Number.isInteger(x)) pool.push(x);
    return pool.find(x => inside(a, x) !== inside(b, x)) ?? null;
  }

  /* ===== まちがいの確かめ方(正しい答えは言わない) ===== */
  const near = v => Number.isInteger(+v.toFixed(6)) ? String(+v.toFixed(6)).replace("-", "−") : `約 ${v.toFixed(2).replace("-", "−")}`;
  function proof(kind, want, got) {
    const vs = [...new Set([...letters(want), ...letters(got)])];
    if (!vs.length) { const a = number(want), b = number(got); return kind === "root" ? `小数にすると、もとの式は ${near(a)}、いまの答えは ${near(b)}。同じ数ではないみたい。` : ""; }
    if (kind === "factor") return `展開してもどすと $${show(got)}$ になる。もとの式と見くらべてみよう。`;
    for (const n of [1, 2, 3, 4, 5]) { const x = Object.fromEntries(vs.map((v, k) => [v, n + k])); if (Math.abs(at(want, x) - at(got, x)) > 1e-9) return `$${vs.map(v => `${v}=${x[v]}`).join("$、$")}$ を入れてみると、もとの式は ${near(at(want, x))}、いまの答えは ${near(at(got, x))}。同じ式ではないみたい。`; }
    return "";
  }
  // 式の値を、降べきの順の文字にもどす
  function show(p) {
    const list = [...p].map(([k, c]) => [...parts(k), c]).sort((a, b) => degree(b[1]) - degree(a[1]) || (key(1, a[1]) < key(1, b[1]) ? -1 : 1) || a[0] - b[0]);
    return list.map(([r, v, c], n) => { const m = (r > 1 ? `√${r}` : "") + Object.keys(v).sort().map(k => k + (v[k] > 1 ? SUP[v[k]] : "")).join(""), a = Math.abs(c[0]); return (c[0] < 0 ? "-" : n ? "+" : "") + (a === 1 && c[1] === 1 && m ? "" : a) + (c[1] > 1 ? `/${c[1]}` : "") + m; }).join("") || "0";
  }

  // 科目ごとの判定を足す道具。Judge.add("種類", (正しい答え, 入力) => check と同じ形の結果)。judge.js は直さず、drills-*.js の中で足す
  const EXTRA = {}, addKind = (kind, f) => { EXTRA[kind] = f; };
  const pieces = s => { const out = [""]; let n = 0; for (const c of clean(s)) { if ("({".includes(c)) n++; if (")}".includes(c)) n--; if (!n && (c === "、" || c === ",")) out.push(""); else out[out.length - 1] += c; } return out; };
  function each(a, t) {
    const r = check(/[a-zα-ω]/.test(a) ? "expand" : "num", a, t), m = r.form && /^\((-?\d+)[+-](\d*)√(\d+)\)\/(\d+)$/.exec(clean(t));
    return m && gcd(gcd(+m[1], +(m[2] || 1)), +m[4]) === 1 && pull(+m[3])[0] === 1 ? { ok: true } : r; // 解の公式の形 (-3+√13)/2 は、約分ずみなら正解
  }
  // いくつかの答えを、1つずつくらべる。sorted なら順番どおり、そうでなければ並びを問わない
  function group(want, got, sorted, few) {
    if (got.some(t => !t)) return { bad: true, msg: "「,」の前後に、数を入れよう。" };
    const rest = [...got]; let form = null;
    for (const w of want) {
      const rs = (sorted ? rest.slice(0, 1) : rest).map(t => each(w, t)), wrong = rs.find(r => r.bad); let k = rs.findIndex(r => r.ok);
      if (k < 0) { k = rs.findIndex(r => r.form); if (k >= 0) form = rs[k]; }
      if (k < 0) return wrong || { ok: false, msg: got.length < want.length ? few : "" };
      rest.splice(k, 1);
    }
    return rest.length ? { ok: false, msg: "合っているものに、ちがうものがまざっているよ。" } : form || { ok: true };
  }
  // 「-1±√3」は2つの答えに分ける
  const both = list => list.flatMap(t => t.includes("±") ? [t.replace("±", "+"), t.replace("±", "-")].map(s => s.replace(/^\+/, "")) : [t]);
  const peel = (s, a, b) => { const t = clean(s); return t[0] === a && t.at(-1) === b ? pieces(t.slice(1, -1)) : null; };
  addKind("list", (a, t) => { const cut = s => pieces(clean(s).replace(/(^|[、,])[a-z]=/g, "$1")); return group(both(cut(a)), both(cut(t)), false, "答えは、ほかにもあるよ。"); });
  addKind("tuple", (a, t) => { const p = peel(t, "(", ")"); return p ? group(peel(a, "(", ")"), p, true, "数を「,」で区切ってならべよう。") : { bad: true, msg: "(1,2) のように、かっこと「,」で書こう。" }; });
  addKind("union", (a, t) => { const p = pieces(t.replace(/または/g, "、")), w = pieces(a); if (p.some(q => !q)) return { bad: true, msg: "2つの範囲を「,」で区切って書こう。" }; const rest = [...p]; let form = null; // x<2、6<x のような、2つに分かれた範囲
    for (const v of w) { const rs = rest.map(q => check("ineq", v, q)), k = rs.findIndex(r => r.ok || r.form); if (k < 0) return rs.find(r => r.bad) || { ok: false, msg: p.length < w.length ? "範囲は、もう1つあるよ。" : "" }; if (rs[k].form) form = rs[k]; rest.splice(k, 1); } return rest.length ? { ok: false } : form || { ok: true }; });
  addKind("square", (a, t) => { const r = check("value", a, t); return !r.ok || /^-?\d*(\/\d+)?\(-?x[+-][\d/]+\)²([+-][\d/]+)?$/.test(clean(t)) ? r : { form: true, msg: "$a(x-p)²+q$ の形にしよう。" }; }); // 平方完成した形
  // 部品をならべた答え。list のときは、えらんだ要素を { } の中にカンマで並べる
  const joined = (s, picked) => s.list ? `{${picked.map(i => s.parts[i]).join(",")}}` : (s.lead || "") + picked.map(i => s.parts[i]).join("");
  addKind("set", (a, t) => { const p = peel(t, "{", "}"); return p ? group(peel(a, "{", "}"), p, false, "まだ入っていない要素があるよ。") : { bad: true, msg: "集合は { } で囲もう。" }; });

  function check(kind, answer, text) {
    if (EXTRA[kind]) return EXTRA[kind](answer, text);
    try {
      const got = parse(text), want = parse(answer), set = kind === "ineq" || kind === "rel";
      if (!set && got.rels.length) return { bad: true, msg: "= や不等号は使わずに、式だけを書こう。" };
      if (set && !got.rels.length) return { bad: true, msg: kind === "ineq" ? "不等号を使って、x の範囲を書こう。" : "= か不等号を使って、左と右をつなごう。" };
      if (kind === "rel" && want.rels[0] === "=") { // 等式。両辺の差が、定数倍のちがいだけなら同じ意味
        if (got.rels.length !== 1 || got.rels[0] !== "=") return { ok: false, msg: "左と右が等しい、という式だよ。= を使おう。" };
        const p = add(value(want.sides[0]), value(want.sides[1]), -1), q = add(value(got.sides[0]), value(got.sides[1]), -1); if (!q.size) return { ok: false, msg: "左と右が、いつも同じになる式だよ。" };
        const [k, c] = [...p][0], d = q.get(k); return d && same(mul(p, poly(fr(d[0] * c[1], d[1] * c[0]))), q) ? { ok: true } : { ok: false };
      }
      if (kind === "rel" && want.rels.length === 1 && got.rels.length === 1) { // 2次の不等式。右辺を 0 に移した形が、正の数の倍だけちがうなら同じ意味
        const move = q => { const up = /[<≦]/.test(q.rels[0]); return add(value(q.sides[up ? 0 : 1]), value(q.sides[up ? 1 : 0]), -1); }, p = move(want), g2 = move(got);
        if ([...p.keys()].some(m => degree(parts(m)[1]) > 1)) {
          const [k, c] = [...p][0], d = g2.get(k), r = d && fr(d[0] * c[1], d[1] * c[0]);
          return { ok: !!r && r[0] > 0 && same(mul(p, poly(r)), g2) && /[≦≧]/.test(want.rels[0]) === /[≦≧]/.test(got.rels[0]) };
        }
      }
      if (set) {
        const a = range(want), b = range(got);
        if (a.name !== b.name) return { ok: false, msg: `文字は ${a.name} を使おう。` };
        if (sameRange(a, b)) { const m = solved(got); return kind === "ineq" ? (m ? { form: true, msg: m } : { ok: true }) : m ? { ok: true } : { form: true, msg: "もう解けているね！ ここでは、問題の文をそのまま不等式にしてみよう。" }; }
        const x = witness(a, b); if (x === null) return { ok: false };
        const n = near(x), edge = [a.lo, a.hi].includes(x);
        return { ok: false, msg: kind === "rel" ? "" : `$x=${n}$ は、もとの条件に${inside(a, x) ? "合うのに、いまの答えに入っていない" : "合わないのに、いまの答えに入っている"}よ。${edge ? "端の数を含むかどうか、見直そう。" : ""}` };
      }
      const v = value(got.sides[0]), w = value(want.sides[0]);
      if (!same(v, w)) return { ok: false, msg: proof(kind, w, v) };
      const s = got.sides[0];
      const m = kind === "value" ? "" : kind === "open" ? (hasGroup(s) ? "かっこを外した形にしよう。" : "") : kind === "factor" ? factored(s) : v.size ? simple(s) : s.items.length === 1 && s.items[0].node.f.length === 1 && s.items[0].node.f[0].node.v === "0" ? "" : "計算しきった形にしよう。";
      if (m) return { form: true, msg: m };
      if (kind === "desc" && !falling(s)) return { form: true, msg: "項は合っているよ。次数の高い項から順にならべよう。" };
      return { ok: true };
    } catch (e) { if (e instanceof Bad) return { bad: true, msg: e.message }; throw e; }
  }

  // ふつうの書き方(x²、√12、3/4)を、math.js の $...$ の中の書き方に直す。入力の途中でも、そのまま使える
  const tex = s => clean(s).replace(/\(([^()]*√[^()]*)\)\/\(([^()]*)\)/g, (_, a, b) => `\\frac{${a}}{${b}}`).replace(/√(\d+)/g, "\\sqrt{$1}").replace(/√\(([^()]*)\)/g, "\\sqrt{$1}").replace(/(\d*(?:\\sqrt\{\d+\})?)\/((?:\d|\\sqrt\{\d+\})+)/g, (_, a, b) => `\\frac{${a || " "}}{${b}}`).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏ⁺⁻]+/g, m => `^{${[...m].map(c => ({ "ⁿ": "n", "ᵏ": "k", "⁺": "+", "⁻": "-" })[c] || SUP.indexOf(c)).join("")}}`) // 3ⁿ⁻¹ のような文字の指数も
    .replace(/(\d+)([CP])(\d+)/g, "_{$1}\\rm{$2}_{$3}").replace(/([A-Z]{2})\/([A-Z]{2})/g, "\\frac{\\rm{$1}}{\\rm{$2}}").replace(/(?<![{A-Z])[A-Z]{2,}/g, "\\rm{$&}") // 7C3 と 5P3、線分 AB と比 AB/CD
    .replace(/\(([^()]*\\frac[^()]*)\)/g, "\\left($1\\right)");
  // 文の中の $...$ だけを直す
  // 文字の入った分数、sin、log、π、添え字などは chalk.js の変換を使う。\ が入っていれば math.js の書き方として、そのまま通す
  const HARD = /[α-ωΣ∫^_°]|sin|cos|tan|log|[a-z)²³]\/|\/[a-z(√]/;
  const whole = s => { let n = 0; for (const c of s) { n += (c === "(") - (c === ")"); if (n < 0) return false; } return !n && s.split("{").length === s.split("}").length && !/[/√^_]$/.test(s); };
  const best = m => m.includes("\\") ? m : typeof Chalk !== "undefined" && HARD.test(m) && whole(m) ? Chalk.tex(clean(m)) : tex(m);
  const text = s => s.replace(/\$([^$]*)\$/g, (_, m) => `$${best(m)}$`);
  const calc = s => { const p = parse(s).sides[0]; return value(p); };
  return { joined, check, add: addKind, tex, text, show, calc, product: (a, b) => show(mul(calc(a), calc(b))) };
})();
if (typeof module !== "undefined") module.exports = Judge;
