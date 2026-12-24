// 2台の記録の合わせ方(merge.js)の試験。node test/merge.test.js
const assert = require("assert"), M = require("../merge.js"), cp = x => JSON.parse(JSON.stringify(x));
const home = o => ({ own: [], put: { bunk: [0, 4, 1], table: [3, 3, 0] }, wall: "", floor: "", extra: 0, spent: 0, rev: null, rooms: {}, ...o });
const st = o => ({ done: [], cleared: [], xp: 0, scenes: [], guides: [], story: 4, savedAt: 1, ...o });

// 別々に解いた任務は両方残り、同じ任務は1回分の XP になる
let b = st({ done: ["0-0"], xp: 10, home: home({ extra: 20 }) });
let m = M.states(b, st({ done: ["0-0", "0-1", "0-2"], xp: 30, savedAt: 5, home: home({ extra: 40, own: ["sofa"], put: { bunk: [0, 4, 1], table: [1, 1, 0], sofa: [5, 5, 0] } }) }), st({ done: ["0-0", "0-1", "1-0"], xp: 30, savedAt: 9, home: home({ extra: 50, put: { table: [3, 3, 0] } }) }));
assert.deepEqual(m.done, ["0-0", "0-1", "1-0", "0-2"]); assert.equal(m.xp, 40); assert.equal(m.home.extra, 70); assert.deepEqual(m.home.own, ["sofa"]);
assert.deepEqual(m.home.put, { table: [1, 1, 0], sofa: [5, 5, 0] }); // 片方で動かし、片方でしまった
// base がないとき: コインは大きいほう(引き継ぎコードで写した記録を2倍にしない)、名前はあとでセーブしたほう
m = M.states(null, st({ savedAt: 9, player: { name: "あ", body: "girl" }, home: home({ extra: 40 }) }), st({ savedAt: 3, player: { name: "い", body: "boy" }, home: home({ extra: 60 }) }));
assert.equal(m.home.extra, 60); assert.equal(m.player.name, "あ");
// 始めたばかりの端末は、相手の記録をそのまま受け取る
const full = st({ done: ["0-0"], xp: 10, course: 1, at: { 1: 6 }, player: { name: "い", body: "boy" }, home: home({ extra: 60 }), mode: 2, modes: { "0-0": 3 } });
assert.ok(M.same(M.states(null, { done: [], cleared: [], xp: 0, scenes: [], guides: [], story: 4 }, full), full));
// 日づけは文字の順でなく日の順で比べる
m = M.states(null, st({ home: home({ rev: { day: "2026-12-9", ids: ["0-0"], fresh: [] } }) }), st({ home: home({ rev: { day: "2026-12-10", ids: [], fresh: ["0-1"] } }) })); assert.equal(m.home.rev.day, "2026-12-10");
// タンタのお世話: ♥は増えた分を足し、その日の回数は多いほう、着せかえは変わったほう
const tanta = o => ({ heart: 10, day: 5, pet: 1, fed: 1, free: 0, wear: "", ...o });
m = M.states(st({ home: home({ tanta: tanta() }) }), st({ home: home({ tanta: tanta({ heart: 13, pet: 4, wear: "scarf" }) }) }), st({ home: home({ tanta: tanta({ heart: 15, fed: 2, free: 1 }) }) }));
assert.deepEqual(m.home.tanta, tanta({ heart: 18, pet: 4, fed: 2, free: 1, wear: "scarf" }));
// 知らない項目を消さない
const raw = { done: ["0-0", "20-0"], neu: { a: 1 }, home: { own: ["x", "sofa"], put: { x: [1, 1, 0], sofa: [2, 2, 0] } } }, clean = { done: ["0-0"], home: { own: ["sofa"], put: { sofa: [2, 2, 0] } } };
assert.deepEqual(M.carry(raw, clean, { done: ["0-0", "0-1"], home: { own: ["sofa"], put: {} } }), { done: ["0-0", "0-1", "20-0"], neu: { a: 1 }, home: { own: ["sofa", "x"], put: { x: [1, 1, 0] } } });

// でたらめな順番で遊ぶ、送る、返事が来ない、をくり返しても、何も消えず、コインも増えすぎない
let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
for (let round = 0; round < 400; round++) {
  const s0 = st({ home: home() }); let cloud = { state: cp(s0), tags: {} }, extra = 0; const all = new Set();
  const dev = ["a", "b", "c"].map(tag => ({ tag, s: cp(s0), base: cp(s0), sent: [] }));
  const sync = (d, lost, keepPlaying) => {
    const hit = d.sent.find(x => x.n === cloud.tags[d.tag]); if (hit) { d.base = hit.state; d.sent = []; }
    const mine = cp(d.s), out = M.states(d.base, mine, cloud.state), n = Math.max(cloud.tags[d.tag] || 0, ...d.sent.map(x => x.n)) + 1;
    d.sent = [...d.sent, { n, state: mine }].slice(-3);
    if (lost === 1) return; cloud = { state: cp(out), tags: { ...cloud.tags, [d.tag]: n } }; if (lost === 2) return;
    d.sent = []; if (keepPlaying) play(d); const now = cp(d.s);
    d.s = M.same(now, mine) ? cp(out) : M.states(mine, now, out); d.base = cp(out);
  };
  const play = d => { const id = `${rnd(16)}-${rnd(5)}`, e = rnd(3) * 20; if (!d.s.done.includes(id)) { d.s.done.push(id); d.s.xp += 10; } all.add(id); d.s.home.extra += e; extra += e; d.s.savedAt = ++s0.savedAt; };
  for (let k = 0; k < 25; k++) { const d = dev[rnd(3)]; rnd(2) ? play(d) : sync(d, rnd(4), rnd(2)); }
  for (let k = 0; k < 2; k++) dev.forEach(d => sync(d, 0, 0));
  for (const d of dev) { assert.deepEqual([...d.s.done].sort(), [...all].sort()); assert.equal(d.s.xp, all.size * 10); assert.equal(d.s.home.extra, extra); assert.ok(M.same(d.s, dev[0].s)); }
}
console.log("合わせ方の試験: すべて合格");

// 再襲来の記録: 2台で別々に進めても、よいほうが残り、回数は足される
{
  const z = o => st({ raids: { "0-1": 1 }, combo: { now: 3, best: 5, wins: 2 }, raidDay: 10, ...o }), b = z({}), m = z({ raids: { "0-1": 2 }, combo: { now: 8, best: 8, wins: 3 }, raidDay: 11, savedAt: 5 }), f = z({ raids: { "0-1": 1, "2-3": 1 }, combo: { now: 0, best: 6, wins: 4 }, raidDay: 10, savedAt: 9 }), o = M.states(b, m, f);
  assert.deepEqual(o.raids, { "0-1": 2, "2-3": 1 }); assert.deepEqual(o.combo, { now: 0, best: 8, wins: 5 }); assert.equal(o.raidDay, 11);
  assert.deepEqual(M.states(null, z({}), st({ savedAt: 9 })).combo, { now: 3, best: 5, wins: 2 }); console.log("再襲来の合わせ方: 合格");
}
