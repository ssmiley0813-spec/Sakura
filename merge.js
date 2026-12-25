/* 2台で別々に進めた記録を、1つに合わせる計算(link.js が使う)。画面や通信はここに書かない。試し方: node test/merge.test.js
   base=前に合わせたときの記録(なければ null)  mine=この端末の記録  far=ネットにある記録
   決まり: 解決した任務、見た場面、品物などの「増えるだけの一覧」は両方を足す。1つしか選べないもの(現在地、名前、家具の場所など)は、
   前に合わせたときから変わったほうを使い、両方が変わっていたら、あとでセーブしたほうを使う。
   コインの数(extra、spent)と今日の1問の回数は、前に合わせたときから増えた分を足す。base がないときは大きいほう。
   state に項目を足したときは、文字や数の一覧なら両方が足され、ほかは「変わったほう」になる。別の合わせ方がいるものだけ、下の special に書く。 */
const Merge = (() => {
  const ERRAND = 20; // 「今日の任務」1つのコイン(today.js もこれを使う)
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  // 項目の順番がちがっても、中身が同じなら同じ文字になる
  const text = x => JSON.stringify(x, (_, v) => isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const same = (a, b) => text(a) === text(b);
  const union = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  const flat = x => Array.isArray(x) && x.every(v => typeof v === "string" || typeof v === "number");
  const keys = (...os) => union([], os.flatMap(o => Object.keys(o || {})));
  const num = x => Number.isFinite(x) ? x : 0;
  const count = (b, m, f) => b === undefined ? Math.max(num(m), num(f)) : num(f) + Math.max(0, num(m) - num(b));
  const dayNo = d => typeof d === "string" ? Date.UTC(...d.split("-").map((v, i) => i === 1 ? v - 1 : +v)) / 864e5 : num(d);

  function states(base, mine, far) {
    const newer = num(mine.savedAt) >= num(far.savedAt); // 両方が変わっていたときに、この端末のほうを使うか
    const choose = (known, b, m, f) => same(m, f) ? f : known && same(m, b) ? f : known && same(f, b) ? m : newer ? m : f;
    const pick = (b, m, f) => m === undefined ? f : f === undefined ? m : choose(b !== undefined, b, m, f);
    // その日だけの記録。同じ日なら合わせ、ちがう日なら新しい日のほう
    const daily = (m, f, both) => !m || !f ? m || f : dayNo(m.day) === dayNo(f.day) ? both(m, f) : dayNo(m.day) > dayNo(f.day) ? m : f;
    // 飾り。品物1つずつ、置いてある場所を比べる。base があれば「しまった」ことも伝わる
    const each = (b, m, f) => { const o = {}; for (const k of keys(m, f)) { const v = choose(!!b, b?.[k], m?.[k], f?.[k]); if (v !== undefined) o[k] = v; } return o; };
    function home(b, m, f) {
      if (!m || !f) return m || f; const o = {};
      const where = h => { if (!h) return null; const all = {}; for (const [r, x] of [[0, h], ...Object.entries(h.rooms || {})]) for (const id in x.put || {}) all[id] = [Number(r), x.put[id]]; return all; };
      const spots = each(where(b), where(m), where(f)), put = r => Object.fromEntries(Object.entries(spots).filter(([, v]) => v[0] === r).map(([id, v]) => [id, v[1]]));
      for (const k of keys(m, f)) {
        if (["extra", "spent"].includes(k)) o[k] = count(b ? num(b[k]) : undefined, m[k], f[k]);
        else if (k === "put") o.put = put(0);
        else if (k === "rooms") { o.rooms = {}; for (const r of keys(m.rooms, f.rooms)) { const [x, y, z] = [b, m, f].map(h => h?.rooms?.[r]); o.rooms[r] = { put: put(Number(r)), wall: pick(x?.wall, y?.wall, z?.wall) || "", floor: pick(x?.floor, y?.floor, z?.floor) || "" }; } }
        else if (k === "pots") o.pots = Array.from({ length: Math.max(m.pots?.length || 0, f.pots?.length || 0) }, (_, i) => choose(!!b, b?.pots?.[i] ?? null, m.pots?.[i] ?? null, f.pots?.[i] ?? null));
        else if (k === "rev") o.rev = daily(m.rev, f.rev, (x, y) => ({ day: y.day, ids: union(y.ids, x.ids), fresh: union(y.fresh, x.fresh) })) || null;
        else if (k === "visit") { const v = daily(m.visit, f.visit, (x, y) => ({ day: y.day, met: union(y.met, x.met) })); if (v) o.visit = v; }
        else if (k === "tanta") { const v = daily(m.tanta, f.tanta, (x, y) => ({ ...y, ...best({ pet: x.pet, fed: x.fed, free: x.free }, { pet: y.pet, fed: y.fed, free: y.free }) })); if (v) o.tanta = { ...v, heart: count(b ? num(b.tanta?.heart) : undefined, m.tanta?.heart, f.tanta?.heart), wear: pick(b?.tanta?.wear, m.tanta?.wear, f.tanta?.wear) || "" }; }
        else if (k === "daily") { const v = daily(m.daily, f.daily, (x, y) => x.ok && !y.ok ? x : y); if (v) o.daily = { ...v, n: count(b ? num(b.daily?.n) : undefined, m.daily?.n, f.daily?.n) }; }
        else o[k] = flat(m[k]) && flat(f[k]) ? union(f[k], m[k]) : pick(b?.[k], m[k], f[k]);
      }
      return o;
    }
    // 今日の任務の報酬。同じ日の同じ任務を、合わせる前に両方の端末で達成していたら、1回分にもどす
    const twice = () => { const [m, f] = [mine.errand, far.errand]; if (!base || !m || !f || m.day !== f.day) return 0; const old = base.errand?.day === m.day ? base.errand.got : 0; return [1, 2, 4].filter(k => m.got & f.got & ~old & k).length * ERRAND; };
    const best = (m, f) => { const o = {}; for (const k of keys(f, m)) o[k] = Math.max(num(m?.[k]), num(f?.[k])); return o; };
    const over = s => num(s.xp) - 10 * (s.done?.length || 0); // 任務1つが 10 XP。両方で同じ任務を解いても、2回分にしない
    const out = {}, done = union(far.done, mine.done);
    const special = {
      done: () => done, xp: () => Math.max(0, 10 * done.length + Math.max(over(mine), over(far))),
      log: () => mine.log || far.log, // 画面には使っていない古い項目
      modes: () => best(mine.modes, far.modes),
      // 再襲来: 記録はよいほう、連続正解はいまの数だけ「変わったほう」、追いはらった回数は増えた分を足す
      bosses: () => best(mine.bosses, far.bosses), bossMarks: () => best(mine.bossMarks, far.bossMarks),
      raids: () => best(mine.raids, far.raids), raidDay: () => Math.max(num(mine.raidDay), num(far.raidDay)),
      combo: () => { const [b, m, f] = [base?.combo, mine.combo, far.combo], top = Math.max(num(m?.best), num(f?.best)); return { now: Math.min(top, num(pick(b?.now, m?.now, f?.now))), best: top, wins: count(base ? num(b?.wins) : undefined, m?.wins, f?.wins) }; },
      at: () => { const o = {}; for (const k of keys(far.at, mine.at)) o[k] = pick(base?.at?.[k], mine.at?.[k], far.at?.[k]); return o; },
      home: () => { const h = home(base ? base.home || {} : undefined, mine.home, far.home), n = twice(); if (h && n) h.extra = Math.max(0, num(h.extra) - n); return h; },
      errand: () => daily(mine.errand, far.errand, (x, y) => ({ day: y.day, got: x.got | y.got })), dbSeen: () => Math.max(num(mine.dbSeen), num(far.dbSeen)),
      savedAt: () => Math.max(num(mine.savedAt), num(far.savedAt)), story: () => Math.max(num(mine.story), num(far.story))
    };
    for (const k of keys(far, mine)) { const v = Object.hasOwn(special, k) ? special[k]() : flat(mine[k]) && flat(far[k]) ? union(far[k], mine[k]) : pick(base?.[k], mine[k], far[k]); if (v !== undefined) out[k] = v; }
    return out;
  }
  /* 前の版を開いたままの端末が、新しい版の項目を消さないための道具。raw のうち、点検(clean)で落ちた分を out に書きもどす */
  function carry(raw, clean, out) {
    if (!isObj(raw) || !isObj(clean) || !isObj(out)) return out;
    for (const k of Object.keys(raw)) {
      if (k === "__proto__") continue;
      if (k === "put") { for (const id in raw.put) if (!Object.hasOwn(clean.put || {}, id) && out.put && !Object.hasOwn(out.put, id)) out.put[id] = raw.put[id]; continue; }
      if (!Object.hasOwn(clean, k)) { if (!Object.hasOwn(out, k)) out[k] = raw[k]; }
      else if (flat(raw[k]) && flat(clean[k]) && Array.isArray(out[k])) out[k] = union(out[k], raw[k].filter(v => !clean[k].includes(v)));
      else carry(raw[k], clean[k], out[k]);
    }
    return out;
  }
  return { states, carry, same, text, ERRAND };
})();
if (typeof module !== "undefined") module.exports = Merge;
