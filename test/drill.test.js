// 3段階の問題(drills.js)と判定(judge.js)の点検。node test/drill.test.js
// 別の計算(sympy)での検算は python3 test/drill_check.py
const assert = require("assert"), Judge = require("../judge.js"), DRILLS = require("../drills.js");
Object.assign(globalThis, { Judge, DRILLS }); for (const k of ["1", "a", "2", "b"]) require(`../drills-${k}.js`);
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const is = (kind, ans, text, want) => { const r = Judge.check(kind, ans, text), got = r.ok ? "ok" : r.form ? "form" : r.bad ? "bad" : "no"; ok(got === want, `${kind} ${ans} に ${text}: ${got}(正しくは ${want})`); };

/* ===== 判定 ===== */
for (const row of [
  ["expand", "x²-2x-24", { ok: ["-24+x²-2x", "-2x+x²-24", "x^2-2x-24"], form: ["(x+4)(x-6)", "x²+4x-6x-24", "1x²-2x-24", "x×x-2x-24", "x²-2x-20-4"], no: ["x²+2x-24", "x²-2x+24", "x-2x-24"], bad: ["", "x²-", "x²-2x=24", "(x²"] }],
  ["desc", "3x²-2x+4", { ok: ["3x²-2x+4"], form: ["4-2x+3x²", "-2x+3x²+4"], no: ["3x²+2x+4"] }],
  ["factor", "(x+3)(x-4)", { ok: ["(x-4)(x+3)", "(3+x)(x-4)", "(-4+x)(x+3)"], form: ["x²-x-12", "x(x-1)-12", "(x²-x-12)"], no: ["(x-3)(x+4)", "(x+2)(x-6)"] }],
  ["factor", "3x(2x+3)", { ok: ["(2x+3)3x", "3x(3+2x)", "x(2x+3)×3"], form: ["3(2x²+3x)", "x(6x+9)", "6x²+9x"], no: ["3x(2x+9)"] }],
  ["factor", "(x-6)²", { ok: ["(x-6)(x-6)", "(6-x)²"], form: ["x²-12x+36"], no: ["(x+6)²", "(x-6)"] }],
  ["root", "6√2", { ok: ["6√2"], form: ["√72", "3√8", "2√18", "√2×6", "√36√2", "12/√2"], no: ["6√3", "36√2"], bad: ["6√", "√()"] }],
  ["root", "7+2√10", { ok: ["2√10+7"], form: ["7+√40", "5+2√10+2", "7+√10+√10"], no: ["7", "9√10"] }],
  ["root", "√3/2", { ok: ["√3/2"], form: ["3/(2√3)", "2√3/4"], no: ["√3"] }],
  ["num", "3", { ok: ["3"], form: ["6-3", "6/2"], no: ["-3"] }],
  ["ineq", "x≧-3", { ok: ["-3≦x", "x>=-3"], form: ["-4x≦12", "x+3≧0", "x≧-6/2"], no: ["x>-3", "x≦-3"], bad: ["-3", "x=-3"] }],
  ["ineq", "-2≦x<4", { ok: ["4>x≧-2"], form: ["-4≦2x<8"], no: ["-2<x<4", "x<4", "-2≦x≦4"] }],
  ["rel", "28+9x≦100", { ok: ["9x+28≦100", "100≧28+9x", "9x≦100-28"], form: ["x≦8"], no: ["28+9x<100", "28x+9≦100", "28+9x≧100"] }],
  ["rel", "x²=50", { ok: ["50=x²", "x×x=50", "x²-50=0"], no: ["x=50", "2x=50", "x²=25", "x²<50"].slice(0, 3) }],
  ["list", "2、-5", { ok: ["-5,2", "x=2,x=-5", "2、-5"], form: ["4/2,-5"], no: ["2", "2,5", "2,-5,1"], bad: ["2,"] }],
  ["list", "2+√3、2-√3", { ok: ["2-√3,2+√3"], no: ["2+√3"] }],
  ["list", "(-3+√13)/2、(-3-√13)/2", { ok: ["(-3±√13)/2", "(-3-√13)/2,(-3+√13)/2", "x=(-3±√13)/2"], no: ["(3±√13)/2", "-3±√13"] }],
  ["list", "-1+√3、-1-√3", { ok: ["-1±√3", "√3-1,-1-√3"], form: ["(-2±√12)/2"], no: ["1±√3"] }],
  ["union", "x<2、6<x", { ok: ["x>6,x<2", "x<2、x>6"], form: ["2x<4,6<x"], no: ["x<2", "2<x,x<6", "x≦2,6≦x"], bad: ["x<2,"] }],
  ["square", "(x-3)²-4", { ok: ["(x-3)²-4"], form: ["x²-6x+5", "(x-3)(x-3)-4", "(x-3)²-6+2"], no: ["(x+3)²-4", "(x-3)²+5"] }],
  ["square", "-2(x+1)²+7", { ok: ["-2(x+1)²+7"], no: ["2(x+1)²+7"] }],
  ["rel", "x²-10x+30≦9", { ok: ["x²-10x+21≦0", "9≧x²-10x+30"], no: ["x²-10x+30<9", "x²-10x+30≧9", "x²-10x≦9"] }],
  ["ineq", "-3≦y≦5", { ok: ["-3≦y≦5", "5≧y≧-3"], no: ["-3≦x≦5", "-3<y<5"] }],
  ["tuple", "(3,-5)", { ok: ["(3,-5)", "(3、-5)"], form: ["(6/2,-5)"], no: ["(-5,3)", "(3,5)", "(3,-5,1)", "(3)"], bad: ["3,-5"] }],
  ["set", "{2,3,7}", { ok: ["{7,2,3}"], no: ["{2,3}", "{2,3,7,9}"], bad: ["2,3,7"] }],
  ["expand", "π/3", { ok: ["π/3"], form: ["2π/6"], no: ["π/6", "3"] }],
  ["open", "6-3", { ok: ["-3+6"], form: ["6-(3)"], no: ["6+3"] }]
]) for (const [want, list] of Object.entries(row[2])) for (const t of list) is(row[0], row[1], t, want);

/* ===== 問題の書き方 ===== */
// 部品をならべて、正しい答えを作れるか。使う数を増やしながら、全部の並べ方をためす
function buildable(s) {
  const size = s.parts.length, seen = new Set(); let found = null;
  (function go(used) { const text = Judge.joined(s, used); if (found) return; if (used.length) { if (seen.has(text)) return; seen.add(text); if (Judge.check(s.kind, s.ans, Judge.joined(s, used)).ok) { found = text; return; } } if (used.length < 7) for (let i = 0; i < size; i++) if (!used.includes(i)) go([...used, i]); })([]);
  return found;
}
const math = (t, at) => { ok(t.split("$").length % 2 === 1, `${at}: $ の数が合わない: ${t}`); };
const plain = (s, kind) => (kind === "num" ? s.replace(/^x=/, "") : s).replace(/\\([{}])/g, "$1").replace(/\\sqrt\{([^{}]*)\}/g, "√$1").replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/$2");
for (const [id, D] of Object.entries(DRILLS)) {
  ok(D.set.length >= 4 && D.real && D.demo.talk.length >= 3, id);
  for (const [k, P] of [...D.set, D.real].entries()) {
    const at = `${id} の ${k + 1}問目`; [P.q, P.why].forEach(t => math(t, at)); ok(P.steps && P.build && P.fig, at); ok(P.write || (P.kind && P.ans), `${at}: チャレンジの答えがない`);
    for (const list of [P.steps, P.build, P.write || [{ kind: P.kind, ans: P.ans, go: 9 }]]) {
      let go = 0; for (const s of list) { if (s.go) { ok(s.go > go, `${at}: 図の段が進んでいない`); go = s.go; } [s.ask, s.line, s.tip, ...(s.say || [])].filter(Boolean).forEach(t => math(t, at)); }
    }
    for (const s of [...P.steps, ...P.build, ...(P.write || [])]) {
      if (s.pick) { ok(s.say.length === s.pick.length - 1, `${at}: 説明の数「${s.ask}」`); ok(new Set(s.pick).size === s.pick.length && s.pick.length <= 4, `${at}: 選択肢「${s.ask}」`); s.pick.forEach(t => math(t, at)); }
      else if (s.fill) ok(/\[[^\]]+\]/.test(s.fill), at);
      else { ok(Judge.check(s.kind, s.ans, s.ans).ok, `${at}: 答え ${s.ans} が、判定で正解にならない`); if (s.parts) { ok(buildable(s), `${at}: 部品で ${s.ans} を作れない`); ok(s.parts.length <= 8, at); } }
    }
    if (P.ans) {
      ok(Judge.check(P.kind, P.ans, P.ans).ok, at);
      // きほんの最後の選択肢は、正解が答えと同じで、まちがいはどれも正解にならない
      const end = P.steps.at(-1); if (end.pick && /^\$[^$]*\$( 箱)?$/.test(end.pick[0])) end.pick.forEach((o, i) => { const r = Judge.check(P.kind, P.ans, plain(o.split("$")[1], P.kind)); ok(i ? !r.ok : r.ok, `${at}: 選択肢 ${o}`); });
    }
  }
}
console.log(`OK: ${n} 件`);
if (process.argv[2]) require("fs").writeFileSync(process.argv[2], JSON.stringify(DRILLS));
