// PCとスマホの連携を、2つのブラウザで試す(playwright と、Firestore の試験用の環境が必要)。画像の置き場所を付けると画面を残す: node test/link.test.js [フォルダ]
// 先に、firestore.rules を使う firebase.json のあるフォルダで: firebase emulators:start --only firestore --project demo-root (ポート 8085)
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
// LIVE=1 を付けると、本物の保存場所で試す(試した記録は最後に消える)。SITE=公開URL も付けると公開サイトで試す
const LIVE = !!process.env.LIVE, SITE = process.env.SITE, HOST = LIVE ? "https://firestore.googleapis.com" : "http://127.0.0.1:8085", PROJECT = LIVE ? "kyozai-a3e89" : "demo-root", SLOW = LIVE ? 1500 : 0;
const ROOT = path.resolve(__dirname, ".."), SHOTS = process.argv[2], TYPE = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png" };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPE[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); }); });
const save = o => ({ done: ["0-0"], cleared: [], xp: 10, log: [], scenes: ["prologue", "tutorial", "depart", "open0", "open1"], guides: ["home", "coin", "map", "planet", "star", "mode", "save", "db", "chat", "rooms", "back", "chip", "formula", "log", "setting", "saves", "link", "course", "lab"], story: 4, course: 0, player: { name: "ハル", body: "girl" }, savedAt: 1000, ...o });
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const url = SITE || `http://127.0.0.1:${server.address().port}/`, b = await chromium.launch(), errs = [];
  async function device(state, size, on = true) {
    const c = await b.newContext({ viewport: size, deviceScaleFactor: 2, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load|ERR_/.test(m.text()) && (errs.push(m.text()), console.log("画面のエラー:", m.text())));
    await c.route(/fonts\.g/, r => r.abort()); p.calls = 0; p.on("request", r => { if (/firestore|8085/.test(r.url())) p.calls++; });
    if (!on || !LIVE) await c.route(/link\.js/, r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(ROOT + "/link.js", "utf8").replace(/const FIREBASE = .*/, `const FIREBASE = { projectId: "${on ? PROJECT : ""}", apiKey: "k" };`).replace(/const HOST = .*/, `const HOST = "${HOST}";`) }));
    if (state) await p.addInitScript(s => { if (!localStorage.getItem("orbit-math-state")) localStorage.setItem("orbit-math-state", s); }, JSON.stringify(state));
    await p.goto(url); await p.waitForTimeout(300); return p;
  }
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${n}.png` }); };
  const get = (p, k) => p.evaluate(k => k.split(".").reduce((o, x) => o?.[x], state), k), now = p => p.evaluate(() => { document.activeElement?.blur(); Link.click({ link: "now" }); }).then(() => p.waitForTimeout(900 + SLOW));
  const PC = { width: 1280, height: 800 }, SP = { width: 390, height: 844 };

  // 登録がまだのときは、何も出さず、通信もしない
  const off = await device(save(), PC, false); await off.evaluate(() => go("set", {}, true)); await off.waitForTimeout(300); assert.equal(await off.locator("#linkPanel").count(), 0); assert.equal(await off.locator('[data-guide="link"]').count(), 0);
  await off.evaluate(() => go("save", {}, true)); await off.waitForTimeout(300); assert.equal(await off.locator("#linkPanel").count(), 0); await off.waitForTimeout(1800); assert.equal(off.calls, 0);

  // PC で合言葉を作り、記録のないスマホに入れる
  const pc = await device(save(), PC); await pc.evaluate(() => go("set", {}, true)); await pc.waitForTimeout(300); await shot(pc, "1-pc-before");
  await pc.click("[data-link=make]"); await shot(pc, "2-pc-ask"); await pc.click("[data-answer=yes]"); await pc.waitForSelector(".link-pass"); await shot(pc, "3-pc-pass"); const pass = await pc.textContent(".link-pass"); assert.match(pass, /^(\w{4}-){3}\w{4}$/);
  const sp = await device(null, SP); await sp.click("[data-save=page]"); await sp.waitForTimeout(300); await sp.click("[data-link=join]"); await shot(sp, "4-sp-join");
  await sp.fill(".ask input", "あいう"); await sp.click("[data-check]"); assert.match(await sp.textContent(".ask-note"), /16文字/);
  await sp.fill(".ask input", "0000-0000-0000-0000"); await sp.click("[data-check]"); await sp.waitForFunction(() => /見つかりません/.test(document.querySelector(".ask-note").textContent));
  await sp.fill(".ask input", pass.toLowerCase().replace(/-/g, " ")); await sp.click("[data-check]"); await sp.waitForSelector(".link-pass"); await sp.waitForTimeout(500); await shot(sp, "5-sp-joined");
  assert.equal(await get(sp, "player.name"), "ハル"); assert.deepEqual(await get(sp, "done"), ["0-0"]);
  await sp.evaluate(() => go("title")); await sp.waitForTimeout(200); await sp.click("#startGame"); await sp.waitForTimeout(500); assert.equal(await sp.evaluate(() => screen), "home");

  // スマホで解くと、自動で PC に届く
  await sp.evaluate(() => { complete(0, 1); Home.reward(0, 1, true); }); await sp.waitForTimeout(2600 + SLOW); await now(pc); assert.deepEqual(await get(pc, "done"), ["0-0", "0-1"]); assert.equal(await get(pc, "xp"), 20);

  // 電波のない所で両方が進めても、両方残る。端末を開きなおしても残っている
  await sp.context().setOffline(true); await sp.evaluate(() => { complete(0, 2); state.home.extra += 20; setPlayer({ name: "スマホ" }); go("set", {}, true); }); await sp.waitForTimeout(2600 + SLOW); assert.match(await sp.textContent(".link-state"), /ネットにつながりません/); await shot(sp, "6-sp-offline");
  await pc.evaluate(() => { complete(1, 0); Home.data().extra += 40; save(); }); await pc.waitForTimeout(2600 + SLOW);
  await sp.context().setOffline(false); await sp.waitForTimeout(1500); await now(sp); await now(pc);
  for (const p of [sp, pc]) { assert.deepEqual((await get(p, "done")).sort(), ["0-0", "0-1", "0-2", "1-0"]); assert.equal(await get(p, "xp"), 40); assert.equal(await get(p, "home.extra"), 60); assert.equal(await get(p, "player.name"), "スマホ"); }
  await pc.reload(); await pc.waitForTimeout(900); assert.equal((await get(pc, "done")).length, 4);

  // 送った記録は届いたのに、返事だけが消えたとき。コインが2回足されない
  let lose = true; await sp.route(/firestore|8085/, async r => { if (lose && /:commit/.test(r.request().url())) { lose = false; await r.fetch(); return r.abort(); } return r.continue(); });
  await sp.evaluate(() => { state.home.extra += 20; save(); }); await sp.waitForTimeout(2600 + SLOW); assert.equal(lose, false); await now(pc); await pc.evaluate(() => { state.home.extra += 20; save(); }); await pc.waitForTimeout(2600 + SLOW); await now(sp); await now(pc);
  assert.equal(await get(sp, "home.extra"), 100); assert.equal(await get(pc, "home.extra"), 100);

  // 会話のとちゅうは画面を入れ替えず、終わってから受け取る
  await pc.evaluate(() => { go("planet", { ci: 0 }, true); }); await pc.waitForTimeout(400); await pc.evaluate(() => { startMission(0, 3); }); await pc.waitForSelector(".scene"); await sp.evaluate(() => complete(1, 1)); await sp.waitForTimeout(2600 + SLOW);
  await pc.evaluate(() => { state.home.extra += 20; save(); }); await pc.waitForTimeout(2600 + SLOW); assert.ok(!(await get(pc, "done")).includes("1-1")); assert.equal(await pc.locator(".scene").count(), 1);
  await pc.click(".scene-quit"); await pc.waitForTimeout(4500); assert.ok((await get(pc, "done")).includes("1-1")); assert.equal(await get(pc, "home.extra"), 120); await now(sp); assert.equal(await get(sp, "home.extra"), 120);

  // 合言葉も名前も、そのままの形ではネットに出ない
  const id = await pc.evaluate(async p => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("root-save-id:" + p)))].map(x => x.toString(16).padStart(2, "0")).join(""), pass.replace(/-/g, "")), raw = await (await fetch(`${HOST}/v1/projects/${PROJECT}/databases/(default)/documents/saves/${id}`)).text(); assert.ok(raw.includes("body") && !/スマホ|ハル|"0-0"/.test(raw) && !raw.includes(pass.replace(/-/g, "")));

  // もう遊んでいるデータと合わせる
  const third = await device(save({ done: ["2-0"], xp: 10, player: { name: "三台目", body: "boy" } }), SP); await third.evaluate(() => go("set", {}, true)); await third.waitForTimeout(300); await third.click("[data-link=join]"); await third.fill(".ask input", pass); await third.click("[data-check]"); await third.waitForSelector("[data-answer='1']"); await shot(third, "7-merge"); await third.click("[data-answer='1']"); await third.waitForSelector(".link-pass"); await third.waitForTimeout(400);
  const seven = await get(third, "done"); assert.ok(seven.includes("2-0") && seven.includes("1-1")); assert.equal(await get(third, "xp"), seven.length * 10); await third.close();

  // 消しても、ほかの端末とネットの記録は残る
  await sp.evaluate(() => go("save", { from: "set" }, true)); await sp.waitForTimeout(400); await sp.click('[data-save=erase][data-slot="1"]'); await sp.waitForSelector("dialog[open]"); assert.match(await sp.textContent("dialog"), /ネットの記録は残ります/); await sp.click("[data-answer=yes]"); await sp.waitForTimeout(400); assert.equal(await sp.evaluate(() => Link.has(1)), false);
  await now(pc); assert.ok((await get(pc, "done")).includes("2-0"));
  // 同じ合言葉で、消した端末に取りもどせる
  await sp.click("[data-link=join]"); await sp.fill(".ask input", pass); await sp.click("[data-check]"); await sp.waitForSelector(".link-pass"); await sp.waitForTimeout(400); assert.ok((await get(sp, "done")).includes("2-0"));
  // ネットの記録も消すと、ほかの端末の連携が終わり、記録は残る
  await pc.evaluate(() => go("set", {}, true)); await pc.waitForTimeout(400); await pc.click("[data-link=stop]"); await pc.click("[data-answer=all]"); await pc.waitForTimeout(500); assert.equal(await pc.evaluate(() => Link.has(1)), false); await now(sp); assert.equal(await sp.evaluate(() => Link.has(1)), false); assert.ok((await get(sp, "done")).includes("2-0"));

  assert.deepEqual(errs, []); console.log("連携の試験: すべて合格"); await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
