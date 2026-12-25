// 今日の任務の試験(playwright が必要)。選び方をたくさんの記録で調べ、3つの依頼をブラウザで最後まで解く。node test/play-today.js [画像の名前] [幅] [高さ]
// 画像の名前を付けると /tmp に残す。SITE=公開URL を付けると公開サイトで試す。MODE=1〜3 で解き方、TURNS=日数
const { chromium } = require("playwright"), assert = require("assert"); const [, , SHOT, W = 1080, H = 810] = process.argv, MODE = +process.env.MODE || 1, TURNS = +process.env.TURNS || 3;
(async () => {
  const b = await chromium.launch(), touch = +W < 1200, p = await b.newPage({ viewport: { width: +W, height: +H }, reducedMotion: "reduce", hasTouch: touch, isMobile: touch, deviceScaleFactor: SHOT ? 2 : 1 }), errs = [], sent = []; p.on("pageerror", e => errs.push(e.message)); p.on("request", r => { if (r.method() !== "GET") sent.push(r.url()); });
  await p.addInitScript(m => { if (!localStorage.getItem("orbit-math-state")) localStorage.setItem("orbit-math-state", JSON.stringify({ done: ["0-0", "0-1", "0-2", "0-3", "1-0", "2-1", "8-0"], cleared: [], xp: 70, log: [], scenes: ["prologue", "tutorial", "depart"], guides: ["home", "map", "planet", "coin", "save", "db", "rooms", "sound", "chat", "live", "care", "toys", "today"], story: 4, course: 0, mode: m, player: { name: "カイ", body: "girl" } })); }, MODE);
  const web = require("http").createServer((q, r) => { const f = require("path").join(__dirname, "..", new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); require("fs").readFile(f, (e, x) => { r.writeHead(e ? 404 : 200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png" }[require("path").extname(f)] || "text/plain" }); r.end(x); }); }); await new Promise(r => web.listen(0, r)); // file:// は、保存が消えることがある
  await p.goto(process.env.SITE || `http://localhost:${web.address().port}/`); await p.waitForTimeout(400); let shots = 0;
  const shot = async t => { if (SHOT) await p.screenshot({ path: `/tmp/${SHOT}-${String(shots++).padStart(2, "0")}${t}.png` }); };

  // 選び方: でたらめな記録で、数、範囲、重なり、復習の優先を調べる
  const pick = await p.evaluate(() => {
    const keep = [state.done, state.modes, state.mode], all = Object.keys(DRILLS), R = n => Math.floor(Math.random() * n), bad = new Set(), tally = {}; const lesson = x => x.g || x.d, id = x => x.g ? `r:${x.g}#${x.no}` : `d:${x.d}:${x.i}`;
    for (let t = 0; t < 1500; t++) {
      state.done = all.filter(() => Math.random() < [.03, .2, 1][t % 3]); if (!state.done.length) state.done = [all[R(76)]]; state.modes = Object.fromEntries(state.done.map(k => [k, 1 + R(3)])); state.mode = 1 + R(3); const q = {}, day = 20000 + R(900);
      for (let n = R(60); n--;) { const k = all[R(76)], miss = R(3), help = !R(3); q[R(2) ? `r:${k}#${R(RAID[k].length)}` : `d:${k}:${R(5) ? R(DRILLS[k].set.length) : "r"}`] = Study.add(undefined, { miss, help, end: true, day: day - R(30) }); }
      const d = Today.make(day, q), flat = d.sets.flat(), due = Object.entries(q).filter(([i, x]) => x.w && state.done.includes(Study.lessonOf(i)));
      if (d.sets.map(l => l.length).join() !== "2,2,1") bad.add("数"); if (!flat.every(x => state.done.includes(lesson(x)))) bad.add("解決していない任務の問題"); if (flat.some(x => x.g ? !raidMake(x.g, x.no) || ![1, 2].includes(x.lv) : ![1, 2, 3].includes(x.from))) bad.add("作れない問題");
      if (due.length && !(d.sets[0][0].src && q[d.sets[0][0].src]?.w)) bad.add("復習が、まちがえた問題になっていない"); if (due.some(([, x]) => x.w === 2) && q[d.sets[0][0].src]?.w !== 2) bad.add("まちがえた問題が先でない"); if (state.done.length > 6 && new Set(flat.map(id)).size < 4) bad.add("同じ問題が多い");
      if (JSON.stringify(Today.make(day, q)) !== JSON.stringify(d)) bad.add("同じ日なのに変わる"); for (const [n, l] of d.sets.entries()) for (const x of l) { const k = `${n}${x.g ? "類題" : "任務"}${x.lv || x.from}`; tally[k] = (tally[k] || 0) + 1; }
    }
    [state.done, state.modes, state.mode] = keep; return { bad: [...bad], tally };
  });
  console.log("選び方", JSON.stringify(pick)); assert.equal(pick.bad.length, 0);

  const over = () => p.evaluate(() => { const R = innerWidth + 1, box = document.querySelector(".scene-box"), fig = document.querySelector(".scene-fig"), f = fig.getBoundingClientRect(), out = [...box.querySelectorAll("button, .work-line, .scene-text, .work-ex")].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > R || r.left < -1 || e.scrollWidth > e.clientWidth + 3); }).map(e => e.textContent.slice(0, 30)); for (const e of fig.querySelectorAll("p")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > f.right + 3 || r.left < f.left - 3 || r.bottom > f.bottom + 3)) out.push("黒板:" + e.textContent.slice(0, 40)); } const go = box.querySelector("[data-go]"); if (go && innerHeight > 700 && go.getBoundingClientRect().bottom > innerHeight + 1) out.push(`「こたえる」が下に ${Math.round(go.getBoundingClientRect().bottom - innerHeight)}px はみ出し`); return out; });
  const type = async s => { let t = s.replace(/、/g, ","); const keys = await p.$$eval(".keys [data-key]", l => l.map(x => x.dataset.key).filter(k => k !== "clear" && k !== "⌫")); while (t) { const k = keys.filter(k => t.startsWith(k)).sort((a, b) => b.length - a.length)[0]; if (!k) throw Error("キーがない " + s); await p.click(`.keys [data-key="${k}"]`); t = t.slice(k.length); } };
  const solve = async () => { // いまの1手を正しく答える
    if (await p.$(".work [data-pick]")) return p.click('.work [data-pick="0"]');
    const s = await p.evaluate(() => { const { P, run } = Today.now(), use = run.level || run.from, l = (use === 1 ? P.steps : use === 2 ? P.build : P.write) || [{ kind: P.kind, ans: P.ans }], s = l[document.querySelectorAll(".work .work-log li").length]; if (!s.parts) return s; let f = null; (function go(u) { if (f) return; const t = Judge.joined(s, u); if (u.length && (s.list || !/^\+?\d+$/.test(t) || t === s.ans) && Judge.check(s.kind, s.ans, t).ok) { f = u; return; } if (u.length < 7) for (let i = 0; i < s.parts.length; i++) if (!u.includes(i)) go([...u, i]); })([]); return { seq: f }; });
    if (s.seq) for (const i of s.seq) await p.click(`[data-part="${i}"]`); else if (s.fill) for (const [i, m] of [...s.fill.matchAll(/\[([^\]]*)\]/g)].entries()) { await p.click(`[data-slot="${i}"]`); await type(m[1]); } else await type(s.ans);
    await p.click(".work [data-go]");
  };
  const before = await p.evaluate(() => Home.coins()); await p.evaluate(() => go("home", {}, true)); await p.waitForTimeout(500); await shot("home");
  for (let day = 0; day < TURNS; day++) {
    await p.evaluate(n => { Live.clock = () => new Date(2027, 0, 5 + n, 10); return go("home", { room: 0 }, true); }, day); await p.waitForTimeout(300); await p.click(".today-link"); await p.waitForTimeout(600); await shot("page");
    const wide = await p.evaluate(() => [...document.querySelectorAll(".today *, .today-link")].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length); assert.equal(wide, 0, "画面の右にはみ出し");
    for (let k = 0; k < 3; k++) {
      await p.click(`[data-today="${k}"]`); let n = 0, wrong = k === 1 ? 1 : 0, quit = day === 0 && k === 0;
      for (let g = 0; g < 200; g++) {
        if (!await p.$(".scene")) break;
        if (await p.$(".work .work-now *")) {
          await p.waitForTimeout(SHOT ? 500 : 40); const o = await over(); if (o.length) console.log("はみ出し", day, k, n, o.join(" ｜ ")); await shot(`d${day}k${k}q`);
          if (wrong) { wrong--; const was = await p.evaluate(() => Today.now().P); if (await p.$(".work [data-pick]")) { await p.click('.work [data-pick="1"]'); await shot("miss"); } }
          const left = await p.evaluate(() => document.querySelectorAll(".work .work-log li").length); await solve(); await p.waitForFunction(l => !document.querySelector(".work") || document.querySelectorAll(".work .work-log li").length > l, left, { timeout: 9000 });
          if (await p.$(".work .work-now *")) continue; await p.waitForFunction(() => !document.querySelector(".work"), null, { timeout: 9000 }); n++; await shot("ok");
          if (quit) { quit = false; await p.click(".scene-quit"); await p.waitForTimeout(100); assert.match(await p.textContent('[data-today="0"]'), /1\/2/); await p.click('[data-today="0"]'); }
          continue;
        }
        if (await p.$(".scene-next:not([hidden])")) { if (!n) { await p.waitForTimeout(SHOT ? 300 : 0); await shot("talk"); } await p.click(".scene-next"); await p.waitForTimeout(5); }
      }
      await p.waitForTimeout(80); assert.equal(await p.textContent(`[data-today="${k}"]`), "達成！");
    }
    await shot("done"); const s = await p.evaluate(() => ({ e: state.errand, coins: Home.coins(), leak: /"q"|study|orbit/.test(JSON.stringify(state)), q: Object.keys(Study.data().q).length })); console.log("日", day + 1, JSON.stringify(s)); assert.equal(s.e.got, 7); assert.equal(s.coins, before + 60 * (day + 1)); assert.equal(s.leak, false);
  }
  await p.reload(); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => state.errand.got), 7); console.log(errs.length ? errs : "エラーなし", sent.length ? sent : "外への送信なし"); assert.equal(errs.length, 0); await b.close(); web.close();
})().catch(e => { console.log("NG", e.stack.slice(0, 900)); process.exit(1); });
