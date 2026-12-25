/* セーブデータ。1台の端末に3つまで持てます。app.js の state が、いま遊んでいるデータの中身です。
   保存する場所(localStorage): orbit-math-state=データ1(セーブ機能の前からの記録もここ)  orbit-math-state-2 / -3=データ2と3  orbit-math-slot=選んでいる番号
   データを切り替えても state は同じオブジェクトのまま、中身だけ入れ替わる。state の値を、起動時に別の変数へ写しておかないこと。
   state に項目を足すと、この端末では自動で保存される。引き継ぎコードで運ぶ項目は、tidy の最後の「コードで運ぶ項目」にも足す。
   引き継ぎコード: ORBIT1.中身(base64url).検査の文字。外から来る文字なので、知っている項目だけを、形を確かめて受け取る。 */
const Save = (() => {
  const KEY = "orbit-math-state", PICK = "orbit-math-slot", SLOTS = [1, 2, 3], LIMIT = 60000;
  const keyOf = n => n === 1 ? KEY : `${KEY}-${n}`;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 保存が使えない端末 */ } }
  };
  let cur = SLOTS.find(n => String(n) === store.get(PICK)) || 1;

  /* ===== 中身の点検 ===== */
  const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const own = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
  const list = x => Array.isArray(x) ? [...new Set(x.filter(v => typeof v === "string"))] : [];
  const count = (x, max) => Number.isFinite(x) ? Math.min(max, Math.max(0, Math.floor(x))) : 0;
  const lessonOf = id => { const m = /^(\d{1,2})-(\d{1,2})$/.exec(id); return m && `${+m[1]}-${+m[2]}` === id ? chapters[m[1]]?.lessons[m[2]] : null; };
  // 任務の番号。まだ公開していない科目(町は15番まで)の分も、消さずに残す
  const isLesson = id => { const m = /^(\d|1[0-5])-[0-4]$/.exec(id); return !!m && (!chapters[m[1]] || !!lessonOf(id)); };
  // すべて解決した町の番号。cleared がない古い記録は、任務を足す前の数(数学Ⅰの町 1、3、4 は4つ)で判定する
  const cleared = (r, done) => {
    const full = (ci, n) => Array.from({ length: n }, (_, li) => `${ci}-${li}`).every(id => done.includes(id)), old = Array.isArray(r.cleared) ? {} : { 1: 4, 3: 4, 4: 4 };
    const kept = Array.isArray(r.cleared) ? r.cleared.filter(ci => Number.isInteger(ci) && ci >= 0 && ci < 16) : [];
    return [...new Set([...kept, ...Object.keys(chapters).map(Number).filter(ci => full(ci, old[ci] ?? chapters[ci].lessons.length))])];
  };
  const whereOf = s => PLANETS[s.at?.[s.course ?? 0] ?? s.here ?? 0] || PLANETS[0];
  const blank = s => !s.player && !s.done.length && !s.scenes.length;
  function tidyHome(h) { // 品物そのものの点検(持っているか、置けるか)は home.js の data() がする
    const goods = Object.fromEntries(SHOPS.flatMap(s => s.items).map(x => [x.id, x])), out = { own: list(h.own).filter(id => own(goods, id)), put: {}, wall: "", floor: "", extra: count(h.extra, 99999), rev: null };
    const whole = v => Number.isInteger(v) && v >= 0 && v < 20, day = v => Number.isInteger(v) && v > 0 && v < 99999;
    const puts = from => { const to = {}; for (const [id, p] of Object.entries(isObj(from) ? from : {})) {
      if (!Array.isArray(p) || !own(Home.items, id)) continue;
      if ((p[0] === "L" || p[0] === "R") && whole(p[1])) to[id] = [p[0], p[1]]; else if (whole(p[0]) && whole(p[1])) to[id] = [p[0], p[1], p[2] ? 1 : 0];
    } return to; };
    const skin = (from, to) => { for (const [k, kind] of [["wall", "paper"], ["floor", "tile"]]) if (own(goods, from[k]) && goods[from[k]].kind === kind) to[k] = from[k]; return to; };
    const nums = (x, max) => Array.isArray(x) ? [...new Set(x.filter(v => Number.isInteger(v) && v >= 0 && v < max))] : [];
    out.put = puts(h.put); skin(h, out);
    // 増えた部屋の分(rooms.js)
    out.rooms = {}; for (const k of [1, 2, 3, 4]) if (isObj(h.rooms) && isObj(h.rooms[k])) out.rooms[k] = skin(h.rooms[k], { put: puts(h.rooms[k].put), wall: "", floor: "" });
    out.seen = nums(h.seen, 5); out.gifts = nums(h.gifts, 16); out.grown = nums(h.grown, 5); out.spent = count(h.spent, 999999);
    out.season = list(h.season).filter(id => /^[a-z]{2,12}$/.test(id)); if (typeof h.bare === "boolean") out.bare = h.bare; // 季節の品物と飾り(live.js)
    if (isObj(h.tanta)) { const q = h.tanta; out.tanta = { heart: count(q.heart, 99999), day: count(q.day, 99999), pet: count(q.pet, 99), fed: count(q.fed, 99), free: count(q.free, 1), wear: typeof q.wear === "string" && /^[a-z]{0,12}$/.test(q.wear) ? q.wear : "" }; } // タンタのお世話(care.js)
    out.pots = Array.from({ length: 6 }, (_, n) => { const p = Array.isArray(h.pots) && h.pots[n]; return isObj(p) && Number.isInteger(p.s) && p.s >= 0 && p.s < 5 && day(p.day) ? { s: p.s, day: p.day } : null; });
    if (isObj(h.visit) && day(h.visit.day)) out.visit = { day: h.visit.day, met: nums(h.visit.met, 16) };
    if (isObj(h.daily) && day(h.daily.day)) out.daily = { day: h.daily.day, key: /^\d{1,2}-\d-[0-2]$/.test(h.daily.key) ? h.daily.key : "", ok: h.daily.ok === true, n: count(h.daily.n, 99999) };
    if (isObj(h.rev) && /^\d{4}-\d{1,2}-\d{1,2}$/.test(h.rev.day)) out.rev = { day: String(h.rev.day), ids: list(h.rev.ids).filter(isLesson), fresh: list(h.rev.fresh).filter(isLesson) };
    return out;
  }
  // 見た案内(guides.js)。前からの記録では、もう知っている操作を説明ずみにして、新しい機能の案内だけを出す
  function guidesOf(r, done) {
    if (Array.isArray(r.guides)) return list(r.guides).filter(id => /^[a-z]{2,12}$/.test(id));
    return [...(r.homeGuide === true ? ["home", "coin"] : []), ...(done.length ? ["map", "planet"] : [])];
  }
  // 遊べる形にそろえる。outside は引き継ぎコードのとき。この端末の記録では、知らない項目も残す
  function tidy(r, outside) {
    if (!isObj(r) || !Array.isArray(r.done)) return null;
    const s = outside ? {} : { ...r };
    s.done = list(r.done).filter(id => outside ? isLesson(id) : true);
    s.cleared = cleared(r, s.done);
    s.xp = count(r.xp, 99999);
    s.log = outside ? s.done.filter(lessonOf).map(id => ({ name: `${chapters[id.split("-")[0]].title}｜${lessonOf(id)[0]}` })) : Array.isArray(r.log) ? r.log : [];
    s.scenes = list(r.scenes).filter(id => outside ? own(SCENES, id) || /^(open|close|depart|ending)([0-9AB]|1[0-5])$/.test(id) : true);
    if (r.story !== 4) s.scenes = []; // 物語が変わる前の記録には、新しい物語をはじめから見せる(解決した任務、XP、コイン、品物はそのまま)
    s.story = 4;
    if (isObj(r.player)) s.player = { body: own(BODIES, r.player.body) ? r.player.body : "girl", name: cleanName(typeof r.player.name === "string" ? r.player.name.slice(0, 100) : "") }; else delete s.player;
    if (isObj(r.home)) s.home = tidyHome(r.home); else delete s.home;
    if (Number.isInteger(r.here) && r.here >= 0 && r.here < PLANETS.length) s.here = r.here; else delete s.here;
    s.guides = guidesOf(r, s.done); delete s.guide; delete s.homeGuide; // guide と homeGuide は、案内が秘密基地と地図だけだったころの項目
    if (Array.isArray(r.labs)) s.labs = list(r.labs).filter(id => /^[a-z]{2,12}-[0-2]$/.test(id)); else delete s.labs; // ラボで見つけた発見(labs.js)
    s.savedAt = count(r.savedAt, 8e15);
    // コードで運ぶ項目(上のほかに、形を確かめて足すもの)。course=選んでいる科目 0〜3、at=科目ごとの現在地 { 科目: 町の番号 }
    if ([0, 1, 2, 3].includes(r.course)) s.course = r.course; else delete s.course;
    if (isObj(r.at)) s.at = Object.fromEntries(Object.entries(r.at).filter(([k, v]) => /^[0-3]$/.test(k) && Number.isInteger(v) && v >= 0 && v < 16)); else delete s.at;
    s.dbSeen = Math.min(Math.max(0, Math.floor(Number(r.dbSeen)) || 0), s.done.length); // データベースを最後に開いたときの解決数
    s.read = list(r.read).filter(isLesson); // データベースで読んだ項目(columns.js)
    if ([1, 2, 3].includes(r.mode)) s.mode = r.mode; else delete s.mode; // 問題の解き方(drill.js)と、任務ごとの解決した段階
    if (isObj(r.modes)) s.modes = Object.fromEntries(Object.entries(r.modes).filter(([id, v]) => isLesson(id) && [1, 2, 3].includes(v))); else delete s.modes;
    // ナゼナシ再襲来(raid.js)の記録
    if (isObj(r.raids)) s.raids = Object.fromEntries(Object.entries(r.raids).filter(([id, v]) => /^(\d|1[0-5])-[1-3]$/.test(id) && [1, 2].includes(v))); else delete s.raids;
    if (isObj(r.combo)) { const best = count(r.combo.best, 99999); s.combo = { now: Math.min(best, count(r.combo.now, 99999)), best, wins: count(r.combo.wins, 99999) }; } else delete s.combo;
    if (Number.isInteger(r.raidDay) && r.raidDay > 0 && r.raidDay < 99999) s.raidDay = r.raidDay; else delete s.raidDay;
    // ボス戦(boss.js)の記録
    if (isObj(r.bosses)) s.bosses = Object.fromEntries(Object.entries(r.bosses).filter(([id, v]) => /^(\d|1[0-5])$/.test(id) && [1, 2].includes(v))); else delete s.bosses;
    if (isObj(r.bossMarks)) s.bossMarks = Object.fromEntries(Object.entries(r.bossMarks).filter(([id, v]) => isLesson(id) && [1, 2, 3].includes(v))); else delete s.bossMarks;
    // 今日の任務(today.js)の、報酬を受け取った印。学習の記録(study.js)は state に入れない
    if (isObj(r.errand) && Number.isInteger(r.errand.day) && r.errand.day > 0 && r.errand.day < 99999) s.errand = { day: r.errand.day, got: count(r.errand.got, 7) }; else delete s.errand;
    return s;
  }
  const fresh = () => ({ done: [], cleared: [], xp: 0, log: [], scenes: [], guides: [], story: 4 });
  // 読めない記録は null。もとの文字は -broken に残して、あとで調べられるようにする
  function read(n) {
    const raw = store.get(keyOf(n)); if (raw === null) return null;
    try { const s = tidy(JSON.parse(raw)); if (s) return s; } catch (e) { /* 下へ */ }
    if (raw !== "null") store.set(keyOf(n) + "-broken", raw); return null;
  }

  /* ===== 開く、保存する、消す ===== */
  const first = () => read(cur) || fresh();
  function fill(s) { for (const k in state) delete state[k]; Object.assign(state, s); applyPlayer(state.player); }
  function open(n, s = read(n) || fresh()) { cur = n; store.set(PICK, String(n)); fill(s); }
  function write() { state.savedAt = Date.now(); const ok = store.set(keyOf(cur), JSON.stringify(state)); Link.touch(); return ok; }
  // 連携(link.js)で合わせた記録を入れる。セーブした時刻は変えない
  function replace(n, s) { if (n === cur) fill(s); return store.set(keyOf(n), JSON.stringify(s)); }
  const look = n => { const s = n === cur ? state : read(n); return s && !blank(s) ? s : null; }; // 遊んだ記録があれば中身、なければ null
  const used = () => SLOTS.filter(look);

  /* ===== 引き継ぎコード ===== */
  function sum(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); }
  function encode(s) {
    const { log, ...rest } = s; let bin = ""; new TextEncoder().encode(JSON.stringify(rest)).forEach(b => bin += String.fromCharCode(b));
    const body = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); return `ORBIT1.${body}.${sum(body)}`;
  }
  function decode(text) {
    const m = /^ORBIT1\.([\w-]+)\.([0-9a-z]+)$/.exec(text.replace(/[\s\u200b-\u200d\ufeff]+/g, "")); if (!m || m[1].length > LIMIT || sum(m[1]) !== m[2]) return null;
    try { const s = tidy(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0)))), true); return s && !blank(s) ? s : null; } catch (e) { return null; }
  }

  /* ===== 画面 ===== */
  const when = s => s.savedAt ? new Date(s.savedAt).toLocaleString("ja-JP", { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  const nameOf = s => s.player ? cleanName(s.player.name) : "名前はまだない";
  const line = s => `解決 ${s.done.length}　${rank(s.xp)}　${s.xp} XP`;
  const faceOf = s => `${eraOf(s.course ?? 0)}-${BODIES[s.player?.body] ? s.player.body : "girl"}-face`; // 遊んでいる科目の時代の顔
  function card(n) {
    const s = look(n), here = n === cur && s;
    const btn = (act, label, cls = "sub") => `<button class="btn ${cls}" data-save="${act}" data-slot="${n}">${label}</button>`;
    return `<li class="win slot ${here ? "now" : ""}"><h2 class="win-head">データ${n}<span class="tag">${here ? "いま遊んでいる" : s ? "記録あり" : "空き"}${s && Link.has(n) ? "・連携中" : ""}</span></h2><div class="win-body">${s ? `<div class="slot-who"><img src="${imgSrc(faceOf(s))}" alt=""><div><b>${esc(nameOf(s))}</b><p>${line(s)}</p><p>${whereOf(s).name}の町</p>${when(s) ? `<small>${when(s)} にセーブ</small>` : ""}</div></div>
    ${btn("load", here ? "つづきから" : "このデータで遊ぶ", "wide")}<div class="row">${here ? btn("keep", "セーブする") : look(cur) ? btn("copy", "いまの記録をここにセーブ") : ""}${btn("export", "書き出す")}${btn("new", "はじめから")}${btn("erase", "消す")}</div>` : `<p class="slot-empty">まだ記録がありません。</p>${btn("new", "ここではじめから", "wide")}${look(cur) ? `<div class="row">${btn("copy", "いまの記録をここにセーブ")}</div>` : ""}`}</div></li>`;
  }
  const template = () => `<div class="page save-page"><div class="shop-top"><button class="btn sub" data-nav="${params.from || "title"}">もどる</button></div><h1>セーブデータ</h1><p class="lede">任務を解決したときや買い物をしたときは、自動でセーブされます。任務の途中は記録されません。</p>
  <ul class="slots">${SLOTS.map(card).join("")}</ul>
  ${Link.panel()}
  <section class="win"><h2 class="win-head">別の端末から引き継ぐ</h2><div class="win-body save-in"><p>前の端末で「書き出す」を押し、出てきたコードかファイルを、ここで読み込みます。</p><label>引き継ぎコード<textarea id="saveCode" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="ORBIT1. からはじまる文字"></textarea></label><div class="row"><button class="btn" data-save="import">コードを読み込む</button><label class="btn sub file">ファイルを選ぶ<input type="file" id="saveFile" accept=".txt,text/plain"></label></div><p class="save-error" role="alert"></p></div></section>
  <p class="lede">${Link.on ? "連携していない記録は、" : "記録は"}この端末のブラウザの中だけにあり、外には送られません。長い間遊ばなかったり、ブラウザの履歴やデータを消したりすると、記録も消えることがあります。大切な記録は、ときどき書き出しておくと安心です。</p></div>`;
  const panel = () => `<section class="win"><h2 class="win-head">セーブデータ<span class="tag">データ${cur}</span></h2><div class="win-body save-in"><p>データの切り替え、はじめからやり直す、別の端末への引き継ぎは、ここからできます。</p><div class="row"><button class="btn" data-save="keep">セーブする</button><button class="btn sub" data-save="page">セーブデータの一覧</button></div></div></section>`;

  /* 確認の窓。押したボタンの値を返す。Esc で閉じると null */
  function ask(title, html, buttons, setup) {
    return new Promise(done => {
      const box = document.createElement("dialog"), back = document.activeElement; box.className = "ask win"; box.setAttribute("aria-label", title);
      box.innerHTML = `<h2 class="win-head">${title}</h2><div class="win-body">${html}<div class="row">${buttons.map(([v, label, cls = "sub"]) => `<button type="button" class="btn ${cls}" data-answer="${v}">${label}</button>`).join("")}</div></div>`;
      const end = v => { box.close(); box.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); done(v); };
      box.addEventListener("cancel", e => { e.preventDefault(); end(null); });
      box.addEventListener("click", e => { const b = e.target.closest("[data-answer]"); if (b) end(b.dataset.answer); });
      document.body.append(box); box.showModal(); setup?.(box);
    });
  }
  const sure = async (title, html, label) => await ask(title, html, [["no", "やめる"], ["yes", label, "danger"]]) === "yes";
  const who = s => `<p class="ask-who"><b>${esc(nameOf(s))}</b>　${line(s)}</p>`;
  const lost = n => { const s = look(n); return !s ? true : sure(`データ${n}に上書きしますか？`, `${who(s)}<p>いま入っているこの記録は消えて、もとにもどせません。${Link.note(n)}</p>`, "上書きする"); };
  const put = (n, s) => (Link.cut(n), s === state ? Study.copy(cur, n) : Study.drop(n), store.set(keyOf(n), JSON.stringify({ ...s, savedAt: Date.now() })));
  const failed = () => showToast("この端末では記録を保存できません");
  function again(n) { const top = view.scrollTop; render(); view.scrollTop = top; view.querySelector(`[data-slot="${n}"]`)?.focus({ preventScroll: true }); }

  async function showCode(n) {
    const s = look(n), code = encode(s);
    await ask(`データ${n}の書き出し`, `${who(s)}<p>このコードを別の端末に送り、「別の端末から引き継ぐ」で読み込みます。コードには主人公の名前も入っています。</p><textarea class="code" rows="4" readonly aria-label="引き継ぎコード">${code}</textarea><p class="ask-note" role="status"></p><div class="row"><button type="button" class="btn" data-code="copy">コードをコピー</button><button type="button" class="btn sub" data-code="file">ファイルに保存</button></div>`, [["ok", "とじる"]], box => box.addEventListener("click", async e => {
      const act = e.target.closest("[data-code]")?.dataset.code, note = box.querySelector(".ask-note"), area = box.querySelector(".code"); if (!act) return;
      if (act === "file") { const a = document.createElement("a"), url = URL.createObjectURL(new Blob([code], { type: "text/plain" })), d = new Date(); a.href = url; a.download = `orbit-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-data${n}.txt`; box.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 9000); note.textContent = "ファイルに書き出しました。"; return; }
      try { await navigator.clipboard.writeText(code); note.textContent = "コピーしました。"; } catch (err) { area.focus(); area.select(); note.textContent = "コードを選びました。長押しか Ctrl+C でコピーしてください。"; }
    }));
  }
  async function take(text) {
    const s = decode(text), error = view.querySelector(".save-error");
    if (!s) { error.textContent = "コードを読めませんでした。「ORBIT1.」から最後の文字まで、ぜんぶ入っているか確かめてください。いまの記録は変わっていません。"; return; }
    error.textContent = "";
    const n = Number(await ask("どこに読み込みますか？", `${who(s)}<p>この記録を入れる場所を選んでください。</p>`, [...SLOTS.map(k => [k, `データ${k}<small>${look(k) ? esc(nameOf(look(k))) + " の記録に上書き" : "空き"}</small>`, look(k) ? "sub" : ""]), ["0", "やめる"]]));
    if (!n || !await lost(n)) return;
    if (!put(n, s)) return failed(); if (n === cur) open(n); view.querySelector("#saveCode").value = ""; again(n); showToast(`データ${n}に読み込みました`);
  }
  function keep() { if (write()) { Sound.se("put"); showToast(`データ${cur}にセーブしました`); if (screen === "save") again(cur); } else failed(); }
  /* タイトルのボタン。記録が1つならすぐに始め、いくつもあれば選ぶ画面へ。連携中なら、ほかの端末の続きが届くのを少しだけ待つ */
  let waiting = false;
  async function resume() { if (waiting) return; waiting = true; await Link.ready(); waiting = false; const u = used(); if (u.length > 1) return page(); if (u.length && u[0] !== cur) open(u[0]); start(); }
  function begin() { const free = SLOTS.find(n => !look(n)); if (!free) { page(); return showToast("空きがありません。はじめからにするデータを選んでください"); } Link.cut(free); Study.drop(free); open(free, fresh()); start(); }
  const page = () => go("save", { from: screen === "save" ? params.from : screen });
  async function act(d) {
    const n = Number(d.slot), s = SLOTS.includes(n) ? look(n) : null;
    if (d.save === "page") return page(); if (d.save === "resume") return resume(); if (d.save === "begin") return begin(); if (d.save === "keep") return keep();
    if (d.save === "import") return take(view.querySelector("#saveCode").value);
    if (d.save === "load") { if (n !== cur) open(n); return start(); }
    if (d.save === "export") return showCode(n);
    if (d.save === "copy") { if (!await lost(n)) return; if (!put(n, state)) return failed(); again(n); return showToast(`データ${n}にセーブしました。いま遊んでいるのはデータ${cur}です`); }
    if (d.save === "new") { if (s && !await sure(`データ${n}をはじめからにしますか？`, `${who(s)}<p>この記録は消えて、もとにもどせません。コインと秘密基地の品物も消えます。${Link.note(n)}</p>`, "消してはじめから")) return; Link.cut(n); Study.drop(n); store.del(keyOf(n)); open(n, fresh()); return start(); }
    if (d.save === "erase") { if (!await sure(`データ${n}を消しますか？`, `${who(s)}<p>この記録は消えて、もとにもどせません。コインと秘密基地の品物も消えます。${Link.note(n)}</p>`, "消す")) return; Link.cut(n); Study.drop(n); store.del(keyOf(n)); if (n === cur) fill(fresh()); if (params.from !== "title" && n === cur) params.from = "title"; again(n); showToast(`データ${n}を消しました`); }
  }
  function click(d) { if (d.save === undefined) return false; act(d); return true; }
  document.addEventListener("change", async e => {
    if (e.target.id !== "saveFile") return; const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    take(f.size > LIMIT * 2 ? "" : await f.text().catch(() => ""));
  });
  // タイトルの下の部分
  function title() {
    const u = used(), s = u.length === 1 ? look(u[0]) : look(cur);
    return u.length ? `<div class="title-menu"><button class="btn big" id="startGame" data-save="resume">つづきから</button><button class="btn big sub" data-save="begin">はじめから</button></div><p class="title-save">${u.length > 1 ? `セーブデータ ${u.length}つ` : `${esc(nameOf(s))}　${whereOf(s).name}の町　${line(s)}`}</p><button class="title-link" data-save="page">セーブデータの一覧</button>`
      : `<button class="btn big" id="startGame" data-save="begin">探索をはじめる</button><button class="title-link" data-save="page">別の端末の記録を引き継ぐ</button>`;
  }
  return { first, write, template, panel, title, click, encode, decode, slots: SLOTS, now: () => cur, look, read, open, replace, fresh, tidy, ask, who, store };
})();
