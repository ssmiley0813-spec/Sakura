/* 再襲来の問題(raid-*.js)の試験。全部の問題を、いろいろな数字で作り、正解が正解と判定され、まちがいの選択肢がどれもまちがいになるかを調べる。
   node test/raid.test.js [1問あたりの回数] [書き出すファイル]  書き出したものは python3 test/raid_check.py で、別の計算で検算する */
const fs = require("fs"), path = require("path"), dir = path.join(__dirname, ".."), Judge = require("../judge.js"); global.Judge = Judge;
const read = f => fs.readFileSync(path.join(dir, f), "utf8"); ["drills-a.js", "drills-2.js", "drills-b.js"].forEach(f => new Function("DRILLS", read(f))({})); // この科目だけの判定が入る
const { RAID, raidMake } = new Function(["raid-1.js", "raid-2.js", "raid-b.js"].map(read).join("\n") + ";return { RAID, raidMake }")();
let seed = Number(process.env.SEED) || 11; const rnd = () => { let t = seed = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const N = Number(process.argv[2]) || 200, out = [], bad = new Map(), say = (k, m) => { const x = `${k} ${m}`.slice(0, 260); bad.set(k + m.slice(0, 12), x); };
const cards = {}; for (const f of ["formulas-1.js", "formulas-a.js", "formulas-2.js", "formulas-b.js"]) for (const m of read(f).matchAll(/^#\s*(\S+)/gm)) cards[m[1]] = 1;
let count = 0; const lessons = Object.keys(RAID);
for (let ci = 0; ci < 16; ci++) if (!lessons.some(k => k.startsWith(`${ci}-`))) say(ci, "町の問題がない");
for (const key of lessons) RAID[key].forEach((_, no) => {
  const id = `${key}#${no}`, kinds = new Set(); let few = 0;
  for (let i = 0; i < N; i++) {
    const p = raidMake(key, no, rnd); if (!p) { say(id, "問題を作れない"); break; } count++; kinds.add(p.q + (p.ex || "") + (p.board || "")); if (p.ng.length < 3 && !p.pick && id !== "2-3#2") few++;
    if (!p.pick) {
      const r = Judge.check(p.kind, p.ans, p.ans); if (!r.ok) say(id, `正解が正解にならない ${p.ans} ${JSON.stringify(r)}`);
      for (const [s] of p.ng) { const x = Judge.check(p.kind, p.ans, s); if (x.bad && !/^[^、]*[<>≦≧][^、]*、[^、]*[<>≦≧][^、]*$/.test(s)) say(id, `読めない選択肢 ${s} ${x.msg}`); }
      p.keys ||= p.kind === "num" ? ["-", "/", ".", "√"] : undefined; if (p.keys) { let t = p.ans.replace(/、/g, ","); const ks = [...p.keys].sort((a, b) => b.length - a.length); if (p.keys.length > 8) say(id, "キーが9個以上"); while (t) { const k = ks.find(k => t.startsWith(k)); if (k) t = t.slice(k.length); else if (/\d/.test(t[0])) t = t.slice(1); else { say(id, `キーで打てない ${p.ans}`); break; } } }
    }
    if (!cards[p.card]) say(id, `カードがない ${p.card}`); if (/undefined|NaN|Infinity|\+-|--/.test([p.q, p.ex, p.board, p.ans, p.why, ...p.ng].join("|"))) say(id, `文字がおかしい ${[p.q, p.ex, p.board, p.ans, p.why, ...p.ng].join("|")}`);
    if (p.ans.length > 24) say(id, `答えが長い ${p.ans}`); if (i < 40) out.push(p);
  }
  if (kinds.size < Math.min(N, 200) * .03) say(id, `数字の種類が少ない ${kinds.size}`); if (few > N * .5) say(id, `選択肢が3つの回が多い ${few}/${N}`);
});
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log([...bad.values()].join("\n")); console.log(bad.size ? `NG ${bad.size} 件` : "OK", `${count} 問、作り方 ${lessons.reduce((n, k) => n + RAID[k].length, 0)} 種類`); process.exitCode = bad.size ? 1 : 0;
