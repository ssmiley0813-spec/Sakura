// 再襲来を、ブラウザで最後まで解いてみる(playwright が必要)。node test/play-raid.js <段階 1〜3> <町,町,…> [画像の名前] [幅] [高さ] [まちがえる回数]
// 町ごとに、解けた数、エラー、はみ出しを出す。画像の名前を付けると /tmp に残す。iPadの画面は、TOUCH=1 を付けて幅と高さを入れる(例 1080 735)。SITE=公開URL を付けると公開サイトで試す
const { chromium } = require("playwright"); const [, , MODE, TOWNS, SHOT, W, H, MISS] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W || 1280, height: +H || 800 }, reducedMotion: "reduce", hasTouch: !!process.env.TOUCH || (+W || 1280) < 900, isMobile: !!process.env.TOUCH || (+W || 1280) < 900 }), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.addInitScript(m => { const done = [], modes = {}; for (let c = 0; c < 16; c++) for (let l = 0; l < 5; l++) if (c !== 7 && c !== 15 || l < 4) done.push(`${c}-${l}`); if (!localStorage.getItem("orbit-math-state")) localStorage.setItem("orbit-math-state", JSON.stringify({ done, cleared: [...Array(16).keys()], xp: 500, log: [], scenes: ["prologue", "tutorial", "depart"], guides: ["home", "map", "planet", "star", "coin", "mode", "save", "db", "crown", "raid", "formula", "rooms", "sound", "chat", "chip", "back", "log", "story", "shop", "live", "care", "toys"], story: 4, course: 0, mode: m, modes, player: { name: "カイ", body: "girl" } })); }, +MODE);
  await p.goto(process.env.SITE || "file://" + require("path").resolve(__dirname, "../index.html")); await p.waitForTimeout(300); let shots = 0;
  const shot = async t => { if (SHOT) await p.screenshot({ path: `/tmp/${SHOT}-${String(shots++).padStart(2, "0")}${t}.png` }); };
  const over = () => p.evaluate(() => { const box = document.querySelector(".scene-box"), fig = document.querySelector(".scene-fig"), out = [], R = innerWidth + 1; const f = fig.getBoundingClientRect(); for (const e of fig.querySelectorAll("p, .raid-bar")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > f.right + 3 || r.left < f.left - 3 || r.bottom > f.bottom + 3)) out.push("黒板:" + e.textContent.slice(0, 40)); } if (parseFloat(fig.style.fontSize || 16) < 9) out.push("黒板の字が小さい " + fig.style.fontSize); for (const e of box.querySelectorAll("button, .work-line, .scene-text")) { const r = e.getBoundingClientRect(); if (r.width && (r.right > R || r.left < -1 || e.scrollWidth > e.clientWidth + 3)) out.push(e.textContent.slice(0, 30)); } return out; });
  for (const ci of TOWNS.split(",").map(Number)) {
    await p.evaluate(ci => { state.course = courseOf(ci); return go("planet", { ci }, true); }, ci); await p.waitForTimeout(400); if (SHOT && !shots) { await p.evaluate(() => document.querySelector(".raid-card").scrollIntoView()); await shot("card"); }
    await p.click("[data-raid]"); const bad = []; let n = 0, miss = +MISS || 0;
    for (let g = 0; g < 400; g++) {
      if (!await p.$(".scene")) break;
      if (await p.$(".work .work-now *")) {
        if (!n || SHOT) await p.waitForTimeout(60); const o = await over(); if (o.length) bad.push(`${n + 1}: ${o.join(" / ")}`); await shot("q");
        if (miss) { miss--; if (await p.$("[data-pick]")) await p.click('.work [data-pick="1"]'); else { await p.click('.keys [data-key="9"]'); await p.click('.keys [data-key="9"]'); await p.click('.keys [data-key="9"]'); await p.click("[data-go]"); } await shot("miss"); await p.waitForTimeout(100); if (!await p.$(".work .work-now *")) continue; }
        if (await p.$(".work [data-pick]")) await p.click('.work [data-pick="0"]');
        else { const s = await p.evaluate(() => Raid.now().ans), keys = await p.$$eval(".keys [data-key]", l => l.map(x => x.dataset.key)); let t = s.replace(/、/g, ","); await p.evaluate(() => document.querySelector('.keys [data-key="clear"]').click()); while (t) { const k = keys.filter(k => t.startsWith(k)).sort((a, b) => b.length - a.length)[0]; if (!k) { bad.push(`キーがない ${s}`); break; } await p.click(`.keys [data-key="${k}"]`); t = t.slice(k.length); } await shot("in"); await p.click("[data-go]"); }
        n++; await p.waitForFunction(() => !document.querySelector(".work"), null, { timeout: 9000 }); await shot("ok"); continue;
      }
      if (await p.$(".scene-next:not([hidden])")) { if (SHOT && !await p.$(".has-fig")) { await p.waitForTimeout(100); await shot("talk"); } await p.click(".scene-next"); await p.waitForTimeout(3); }
    }
    await p.waitForTimeout(100); console.log(MODE, ci, "問", n, JSON.stringify(await p.evaluate(() => ({ r: state.raids, c: state.combo, toast: document.querySelector("#toast").textContent, coins: Home.coins() }))), bad.join(" ｜ "));
  }
  console.log(errs.length ? errs : "エラーなし"); await b.close();
})().catch(e => { console.log("NG", MODE, TOWNS, e.message.slice(0, 600)); process.exit(1); });
