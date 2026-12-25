// ボス戦の作戦の問題を、たくさん作って確かめる。node test/boss.test.js [1種類の数=300] [書き出すJSON]
// 手をぜんぶ試して、best だけがいちばん強いこと、その強さが 16〜24 なこと、作戦の答えと空らんが判定(judge.js)を通ることを見る。書き出したJSONは boss_check.py が別の計算で確かめる
const fs = require("fs"), path = require("path"), at = f => path.join(__dirname, "..", f), Judge = global.Judge = require("../judge.js");
const { BOSSQ, bossMake } = new Function(["raid-1.js", "boss-1.js", "boss-2.js"].map(f => fs.readFileSync(at(f), "utf8")).join("\n") + ";return{BOSSQ,bossMake}")();
const cards = ["formulas.js", "formulas-1.js", "formulas-a.js", "formulas-2.js", "formulas-b.js"].map(f => fs.readFileSync(at(f), "utf8")).join("\n");
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, N = Number(process.argv[2]) || 300, bad = {}, out = [], ng = (k, m) => { (bad[`${k} ${m.slice(0, 40)}`] ||= [0, m])[0]++; };
const hands = c => c.k === "pick" ? c.opts.map((_, i) => i) : c.k === "bits" ? Array.from({ length: 2 ** c.n }, (_, i) => i) : c.k === "pair" ? Array.from({ length: (c.x[1] + 1) * (c.y[1] + 1) }, (_, i) => [i % (c.x[1] + 1), Math.floor(i / (c.x[1] + 1))]) : Array.from({ length: Math.round((c.max - c.min) / c.step) + 1 }, (_, i) => c.min + i * c.step);
const walk = (x, f, p = "") => { if (typeof x === "string") f(x, p); else if (Array.isArray(x)) x.forEach((y, i) => walk(y, f, `${p}.${i}`)); else if (x && typeof x === "object") Object.entries(x).forEach(([k, y]) => walk(y, f, `${p}.${k}`)); };
const kinds = {};
for (const key of Object.keys(BOSSQ)) {
  const seen = new Set();
  for (let n = 0; n < N; n++) {
    let q; try { q = bossMake(key, rnd); } catch (e) { ng(key, e.message); break; } seen.add(q.show.join() + JSON.stringify(q.ctl));
    const all = hands(q.ctl), best = Array.isArray(q.best) && !q.pair ? q.best : [q.best], val = v => Math.max(3, Math.round(q.power(v))), top = Math.max(...best.map(val));
    if (!best.every(v => all.some(h => String(h) === String(v)))) ng(key, `best がつまみの外 ${q.best} ${q.show}`); if (top < 16 || top > 24) ng(key, `強さ ${top} ${q.show}`); if (best.some(v => val(v) !== top)) ng(key, "best の強さがちがう");
    for (const h of all) { const p = q.power(h); if (!Number.isFinite(p)) ng(key, `強さが数でない ${h}`); if (!best.some(v => String(v) === String(h)) && val(h) >= top) ng(key, `ほかの手 ${h} も強い(${p}) ${q.show}`); if (q.read) walk(q.read(h), t => { if (/undefined|NaN|null|\+-|--|\+−|Infinity/.test(t)) ng(key, `文 ${t}`); }); }
    if (q.ctl.k === "slide" && best.includes(q.ctl.min)) ng(key, "はじめの位置が答え"); if (q.ctl.k === "pick" && new Set(q.ctl.opts).size < q.ctl.opts.length) ng(key, `札が重なる ${q.ctl.opts}`);
    walk({ tell: q.tell, show: q.show, ctl: q.ctl, act: q.act, plan: q.plan }, (t, p) => { if (/undefined|NaN|null|\+-|--|\+−|\+ -|Infinity|(?<![\d.])1x|(?<![\d.])0x/.test(t.replace(/\[([^\]]*)\]/g, "$1").replace(/\$/g, "")) && !/fill/.test(p)) ng(key, `文 ${p} ${t}`); if ((t.match(/\$/g) || []).length % 2) ng(key, `$ の数 ${p} ${t}`); });
    const P = q.plan; if (!P.q || !P.why || !P.steps || !P.build) ng(key, "作戦の項目が足りない"); if (!cards.includes(`\n# ${P.card} `)) ng(key, `カードがない ${P.card}`);
    if (P.kind !== "pick") { const r = Judge.check(P.kind, P.ans, P.ans); if (!r.ok) ng(key, `答えの判定 ${P.kind} ${P.ans}`); } else if (!P.write) ng(key, "write がない");
    for (const m of ["steps", "build", "write"]) for (const s of P[m] || []) {
      if (s.fill) { const sl = [...s.fill.matchAll(/\[([^\]]*)\]/g)].map(x => x[1]); if (!sl.length || !s.tip) ng(key, `空らんかヒントがない ${s.fill}`); for (const a of sl) if (!/^-?\d+(\.\d+)?(\/\d+)?$/.test(a) || !Judge.check("num", a, a).ok) ng(key, `空らん ${a} ${s.fill}`); if (/\+-|--/.test(s.fill.replace(/[$[\]]/g, ""))) ng(key, `符号 ${s.fill}`); }
      else if (s.pick) { if (s.say.length !== s.pick.length - 1) ng(key, `say の数 ${s.pick}`); if (new Set(s.pick).size < s.pick.length) ng(key, `選択肢が重なる ${s.pick}`); }
      else if (!s.kind || !Judge.check(s.kind, s.ans, s.ans).ok) ng(key, `手の形 ${JSON.stringify(s)}`);
    }
    if (n < 40) out.push({ key, tell: q.tell, show: q.show, ctl: q.ctl, best: q.best, top, plan: P });
  }
  kinds[key] = seen.size;
}
const few = Object.entries(kinds).filter(([, n]) => n < 8); console.log(`${Object.keys(BOSSQ).length}種類 × ${N}回`, few.length ? `場面が少ない: ${few.map(x => x.join(" ")).join("、")}` : ""); if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
const l = Object.values(bad); if (l.length) { Object.entries(bad).slice(0, 60).forEach(([k, [n, m]]) => console.log(k.split(" ")[0], `×${n}`, m)); process.exit(1); } console.log("すべて合格");
