// ボス戦を、ブラウザで最後まで戦ってみる(playwright が必要)。node test/play-boss.js <段階 1〜3> <町,町,…> [画像の名前] [幅] [高さ] [勘]
// 作戦を立てて、いちばん効く手で攻める。最後に「勘」を付けると、作戦を立てずにでたらめな手で攻める。町ごとに、ターンの数、記録、エラー、はみ出しを出す
// 画像の名前を付けると /tmp に残す。iPadの画面は、TOUCH=1 を付けて幅と高さを入れる(例 1080 735)。SITE=公開URL を付けると公開サイトで試す
const { chromium } = require("playwright"); const [, , MODE, TOWNS, SHOT, W, H, GUESS] = process.argv;
(async () => {
  const touch = !!process.env.TOUCH || (+W || 1280) < 900, b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W || 1280, height: +H || 800 }, reducedMotion: "reduce", hasTouch: touch, isMobile: touch }), errs = []; p.on("pageerror", e => errs.push(e.message)); p.setDefaultTimeout(9000);
  await p.addInitScript(m => { const done = []; for (let c = 0; c < 16; c++) for (let l = 0; l < 5; l++) if (c !== 7 && c !== 15 || l < 4) done.push(`${c}-${l}`); if (!localStorage.getItem("orbit-math-state")) localStorage.setItem("orbit-math-state", JSON.stringify({ done, cleared: [...Array(16).keys()], xp: 500, log: [], scenes: ["prologue", "tutorial", "depart", ...[...Array(16).keys()].flatMap(i => [`open${i}`, `close${i}`])], guides: ["home", "map", "planet", "star", "coin", "mode", "save", "db", "crown", "raid", "boss", "formula", "rooms", "sound", "chat", "chip", "back", "log", "story", "shop", "live", "care", "toys", "today"], story: 4, course: 0, mode: m, modes: {}, player: { name: "カイ", body: "girl" } })); }, +MODE);
  await p.goto(process.env.SITE || "file://" + require("path").resolve(__dirname, "../index.html")); await p.waitForTimeout(300); let shots = 0;
  const shot = async t => { if (SHOT) await p.screenshot({ path: `/tmp/${SHOT}-${String(shots++).padStart(2, "0")}${t}.png` }); };
  const over = () => p.evaluate(() => { // 画面の右や、枠の外にはみ出したものと、下まで送らないと押せないボタン
    const box = document.querySelector(".scene"), fig = box.querySelector(".scene-fig"), out = [], R = innerWidth + 1, f = fig.getBoundingClientRect(); for (const e of fig.querySelectorAll("p")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > f.right + 3 || r.left < f.left - 3 || r.bottom > f.bottom + 3)) out.push("黒板:" + e.textContent.slice(0, 40)); }
    if (parseFloat(fig.style.fontSize || 16) < 9) out.push("黒板の字が小さい " + fig.style.fontSize); for (const e of box.querySelectorAll(".scene-box button, .work-line, .scene-text, .boss-facts p, .boss-memo, .boss-hud")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > R || r.left < -1 || e.scrollWidth > e.clientWidth + 3)) out.push(e.textContent.slice(0, 30)); }
    const go = box.querySelector(".boss-turn [data-fire]"); if (go) { const r = go.getBoundingClientRect(); if (r.bottom > innerHeight + 1) out.push(`送る ${Math.round(r.bottom - innerHeight)}px`); } return out; });
  const type = async (text, bad) => { let t = text.replace(/、/g, ","); const keys = await p.$$eval(".keys [data-key]", l => l.map(x => x.dataset.key)); while (t) { const k = keys.filter(k => t.startsWith(k)).sort((a, b) => b.length - a.length)[0]; if (!k) { bad.push(`キーがない ${text}`); break; } await p.click(`.keys [data-key="${k}"]`); t = t.slice(k.length); } };
  for (const ci of TOWNS.split(",").map(Number)) {
    await p.evaluate(ci => { state.course = courseOf(ci); return go("planet", { ci }, true); }, ci); await p.waitForTimeout(150); if (SHOT) { await p.evaluate(() => document.querySelector(".boss-row").scrollIntoView({ block: "center" })); await shot("row"); }
    await p.click("[data-boss]"); const bad = [], add = async t => { const o = await over(); if (o.length) bad.push(`${t}: ${o.join(" / ")}`); }; let turns = 0, plans = 0, ended = false;
    for (let g = 0; g < 600; g++) {
      if (!await p.$(".scene")) { ended = true; break; }
      if (await p.$("[data-end]")) { await add("まとめ"); await shot("report"); await p.click("[data-end]"); continue; }
      if (await p.$(".boss-turn")) {
        await p.waitForTimeout(30); await add(`${turns + 1}ターン`); await shot("turn");
        if (!GUESS && await p.$("[data-plan]")) { await p.click("[data-plan]"); plans++; continue; }
        const v = await p.evaluate(guess => { const q = Boss.now(), c = q.ctl; if (guess) return c.k === "pick" ? [q.best === 0 ? 1 : 0] : c.k === "pair" ? [1, 1] : c.k === "bits" ? [1] : [c.max]; return c.k === "pair" ? q.best : [].concat(q.best).slice(0, 1); }, !!GUESS), k = await p.evaluate(() => Boss.now().ctl.k);
        if (k === "pick") await p.click(`[data-hand="${v[0]}"]`); else if (k === "bits") { for (const w of [16, 8, 4, 2, 1]) if (v[0] & w) await p.click(`[data-hand="${w}"]`); } else for (let i = 0; i < v.length; i++) await p.$eval(`input[data-hand="${i}"]`, (e, x) => { e.value = x; e.dispatchEvent(new Event("input", { bubbles: true })); }, v[i]);
        await shot("set"); await p.click("[data-fire]"); turns++; await shot("fire"); continue;
      }
      if (await p.$(".work .work-now *")) {
        await add("作戦"); await shot("plan"); const s = await p.evaluate(() => { const P = Boss.now().plan, at = document.querySelectorAll(".work .work-log li").length, l = [null, P.steps, P.build, P.write][state.mode] || [{ ans: P.ans }]; return l[at]; });
        if (await p.$(".work [data-pick]")) await p.click('.work [data-pick="0"]'); else { if (s.fill) for (const m of s.fill.matchAll(/\[([^\]]*)\]/g)) { const i = await p.evaluate(() => [...document.querySelectorAll(".blank")].findIndex(b => !b.textContent.trim() || b.innerHTML === "\u200b")); await p.click(`[data-slot="${i}"]`); await type(m[1], bad); } else await type(s.ans, bad); await p.click("[data-go]"); }
        await p.waitForTimeout(20); const end = await p.evaluate(() => !document.querySelector(".work .work-now *")); if (end) { await p.waitForFunction(() => !document.querySelector(".work"), null, { timeout: 9000 }); await add("解説"); await shot("why"); } continue;
      }
      if (await p.$(".scene-next:not([hidden])")) { if (SHOT) await p.waitForTimeout(60); await shot("talk"); await p.click(".scene-next"); }
    }
    await p.waitForTimeout(80); if (SHOT) await shot("after"); console.log(ended ? "OK" : "NG 終わらない", MODE, ci, `ターン ${turns} 作戦 ${plans}`, JSON.stringify(await p.evaluate(ci => ({ b: state.bosses[ci], m: Object.entries(state.bossMarks).filter(([k]) => k.startsWith(`${ci}-`)).map(x => x.join(":")).join(" "), toast: document.querySelector("#toast").textContent }), ci)), bad.join(" ｜ "));
  }
  console.log(errs.length ? errs : "エラーなし"); await b.close();
})().catch(e => { console.log("NG", MODE, TOWNS, e.message.slice(0, 500)); process.exit(1); });
