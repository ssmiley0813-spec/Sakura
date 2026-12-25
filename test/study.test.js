// 学習の記録(study.js)と、今日の任務の報酬の合わせ方(merge.js)の試験。node test/study.test.js
const assert = require("assert"), S = require("../study.js"), M = require("../merge.js");
const box = {}; let slot = 1; global.Save = { now: () => slot, store: { get: k => box[k] ?? null, set: (k, v) => { box[k] = v; return true; }, del: k => { delete box[k]; } } }; let date = new Date(2026, 11, 25, 9); global.Live = { clock: () => date };
const q = id => S.data().q[id], day = S.dayNo();
let t = S.open("d:0-1:3"); t.done(); assert.deepEqual(q("d:0-1:3"), { f: 1, n: 1, c: 1, m: 0, h: 0, d: day, w: 0 });
t = S.open("d:0-1:3"); t.miss(); t.miss(); assert.deepEqual(q("d:0-1:3"), { f: 1, n: 2, c: 1, m: 2, h: 0, d: day, w: 2 }); // 途中でやめても、まちがえたことは残る
t.done(); assert.equal(q("d:0-1:3").n, 2); // 1回は1回として数える
t = S.open("r:0-1#2"); assert.equal(q("r:0-1#2"), undefined); t.help(); assert.equal(q("r:0-1#2"), undefined); t.done(); assert.deepEqual(q("r:0-1#2"), { f: 1, n: 1, c: 0, m: 0, h: 1, d: day, w: 1 }); // ヒントを見ただけでやめたら残さない
S.settle("d:0-1:3"); assert.equal(q("d:0-1:3").w, 1); S.open("d:0-1:3").done(); assert.equal(q("d:0-1:3").w, 0); S.settle("d:0-1:3"); assert.equal(q("d:0-1:3").w, 0);
t = S.open("d:1-0:r"); t.miss(); assert.equal(q("d:1-0:r").f, 0); const L = S.lessons(); assert.equal(L["0-1"].n, 4); assert.equal(L["1-0"].w, 1); assert.ok(L["1-0"].rate < .5);
date = new Date(2026, 11, 26, 0, 1); assert.equal(S.dayNo(), day + 1);
S.copy(1, 2); assert.equal(box["orbit-math-study-2"], box["orbit-math-study"]); S.drop(1); assert.deepEqual(S.data(1), { q: {}, day: null }); slot = 2; assert.ok(q("d:1-0:r"));
for (const bad of ["{", "null", "[]", '{"q":5}', '{"q":{"__proto__":{"n":1},"x":{"n":1},"d:0-1:0":{"n":"9","w":7}}}']) { box["orbit-math-study-2"] = bad; assert.ok(S.data().q); } assert.deepEqual(S.data().q, { "d:0-1:0": { f: 0, n: 0, c: 0, m: 0, h: 0, d: 0, w: 2 } });
console.log("学習の記録: 合格");

const st = (got, extra, d = 10, at = 1) => ({ done: [], xp: 0, savedAt: at, home: { own: [], put: {}, extra }, ...(got ? { errand: { day: d, got } } : {}) }), E = M.ERRAND, of = (b, m, f) => { const o = M.states(b, m, f); return [o.errand, o.home.extra]; };
assert.deepEqual(of(st(0, 100), st(1, 100 + E), st(1, 100 + E)), [{ day: 10, got: 1 }, 100 + E]); // 両方で同じ依頼 → 1回分
assert.deepEqual(of(st(0, 100), st(3, 100 + 2 * E), st(5, 100 + 2 * E)), [{ day: 10, got: 7 }, 100 + 3 * E]);
assert.deepEqual(of(st(1, 100 + E), st(3, 100 + 2 * E), st(5, 100 + 2 * E)), [{ day: 10, got: 7 }, 100 + 3 * E]); // 前に合わせた分は、引かない
assert.deepEqual(of(st(7, 60, 9), st(1, 80), st(7, 60, 9)), [{ day: 10, got: 1 }, 80]); // 日が変わった
assert.deepEqual(of(null, st(1, E), st(1, E)), [{ day: 10, got: 1 }, E]); assert.deepEqual(of(st(0, 0), st(0, 0), st(1, E)), [{ day: 10, got: 1 }, E]);
console.log("今日の任務の報酬の合わせ方: 合格");
