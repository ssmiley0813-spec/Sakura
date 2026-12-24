// 再襲来の黒板に、全部の種類の問題を出して、はみ出しと小さすぎる字をさがす(playwright が必要)。node test/raid-board.js
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch(); let ng = 0;
  await Promise.all([[1280, 720], [1280, 900], [390, 664], [320, 568], [320, 410], [844, 390]].map(async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce", hasTouch: w < 900, isMobile: w < 900 }); await p.goto("file://" + require("path").resolve(__dirname, "../index.html")); await p.waitForTimeout(300);
    await p.evaluate(() => { state.done = Array.from({ length: 5 }, (_, l) => `0-${l}`); state.player = { name: "カイ", body: "girl" }; setTimeout(() => Raid.click({ raid: 0 })); }); await p.waitForSelector(".scene-skip"); await p.click(".scene-skip"); await p.waitForSelector(".raid-board");
    const out = await p.evaluate(() => { const bad = {}; for (const k in RAID) RAID[k].forEach((_, no) => { for (let i = 0; i < 3; i++) { const x = raidMake(k, no), st = { n: 8, hit: 2, lives: 3, run: { miss: 1 } }; Raid.show(st, x);
      const el = document.querySelector(".scene-fig"), look = t => { const f = el.getBoundingClientRect(), z = parseFloat(el.style.fontSize || 16), over = [...el.querySelectorAll("p, .raid-bar")].some(e => { const r = e.getBoundingClientRect(); return r.right > f.right + 2 || r.left < f.left - 2 || r.bottom > f.bottom + 2; }); if (over || z < (t ? 8 : 9) - (innerHeight < 500)) bad[`${k}#${no}`] = `${t} ${over ? "はみ出し" : ""} ${z}px ${el.innerText.replace(/\s+/g, " ").slice(-60)}`; }; look(""); Raid.strike(st, x); look("答えのあと"); } }); return bad; });
    for (const k in out) { ng++; console.log(`${w}x${h}`, k, out[k]); } await p.screenshot({ path: `/tmp/board-${w}x${h}.png` });
  }));
  console.log(ng ? `NG ${ng} 件` : "黒板は、すべて収まる"); await b.close(); process.exitCode = ng ? 1 : 0;
})();
