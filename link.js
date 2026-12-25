/* PCとスマホの連携。セーブデータ1つを、合言葉でネットの保存場所(Firebase の Firestore)につなぎ、どの端末でも続きから遊べるようにする。
   FIREBASE が空のあいだは、画面に何も出さず、通信もしない。projectId と apiKey は、Firebase の「プロジェクトの設定」にある値
   (この2つは公開してよい値。守っているのは firestore.rules のルール)。
   - 合言葉は16文字(80ビット)をゲームが作る。書類の名前と暗号のかぎを合言葉から計算し、中身は暗号にして送る。合言葉そのものは送らない。
   - つながりは端末の localStorage の orbit-math-link-1〜3 に、データの番号ごとに残す: pass=合言葉 tag=この端末の印 base=ネットに届いている、この端末の記録
     sent=送ったが、届いたか分からない記録 at=最後に合った時刻。引き継ぎコードには入らない。
   - 合わせ方は merge.js。送る前に必ず今の中身を読み、読んだあとにほかの端末が書いていたら、送らずに読みなおす(updateTime の条件)。 */
const Link = (() => {
  const FIREBASE = { projectId: "kyozai-a3e89", apiKey: "AIzaSyDWyHdPb7y_lqOpkY-XYx12SGWEvtlYBaQ" };
  const HOST = "https://firestore.googleapis.com";
  const on = !!FIREBASE.projectId && !!globalThis.crypto?.subtle;
  const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", KEY = "orbit-math-link-", EVERY = 60000;
  const copy = x => JSON.parse(JSON.stringify(x));

  /* ===== 合言葉と暗号 ===== */
  const newPass = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => LETTERS[b & 31]).join("");
  const show = p => p.match(/.{4}/g).join("-");
  function clean(text) { const p = text.normalize("NFKC").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1"); return p.length === 16 && [...p].every(c => LETTERS.includes(c)) ? p : null; }
  const hash = async t => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  const idOf = async pass => [...await hash("root-save-id:" + pass)].map(b => b.toString(16).padStart(2, "0")).join("");
  const keyOf = async pass => crypto.subtle.importKey("raw", await hash("root-save-key:" + pass), "AES-GCM", false, ["encrypt", "decrypt"]);
  async function lock(pass, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyOf(pass), new TextEncoder().encode(JSON.stringify(data))));
    let bin = ""; for (const b of [...iv, ...body]) bin += String.fromCharCode(b); return btoa(bin);
  }
  async function unlock(pass, text) { const all = Uint8Array.from(atob(text), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await keyOf(pass), all.slice(12)))); }

  /* ===== 通信 ===== */
  class Trouble extends Error { constructor(kind) { super(kind); this.kind = kind; } } // net=つながらない full=今日の回数がいっぱい gone=ネットの記録がない new=新しい版の記録 other
  const DOCS = `projects/${FIREBASE.projectId}/databases/(default)/documents`, nameOf = async pass => `${DOCS}/saves/${await idOf(pass)}`;
  async function call(path, method, body) {
    let r, j; const text = body && JSON.stringify(body);
    try {
      r = await fetch(`${HOST}/v1/${path}?key=${encodeURIComponent(FIREBASE.apiKey)}`, { method, body: text, headers: text ? { "Content-Type": "application/json" } : {}, cache: "no-store", referrerPolicy: "strict-origin-when-cross-origin", signal: AbortSignal.timeout(15000), keepalive: !text || text.length < 60000 });
      j = await r.json().catch(() => ({}));
    } catch (e) { throw new Trouble("net"); }
    if (r.ok) return j;
    const st = j.error?.status;
    if (st === "FAILED_PRECONDITION" || st === "ALREADY_EXISTS" || st === "ABORTED") return null; // ほかの端末が先に書いた
    throw new Trouble(r.status === 404 ? "gone" : r.status === 429 ? "full" : r.status >= 500 ? "net" : "other");
  }
  async function load(pass) {
    const doc = await call(await nameOf(pass), "GET"); let data;
    try { data = await unlock(pass, doc.fields.body.stringValue); } catch (e) { throw new Trouble("other"); }
    if (data.v !== 1 || !(data.state?.story <= Save.fresh().story)) throw new Trouble("new");
    return { data, time: doc.updateTime };
  }
  // when=書いてよい条件。読んだときから変わっていない { updateTime } か、まだ何もない { exists: false }。合わなければ null
  const send = async (pass, data, when) => call(`${DOCS}:commit`, "POST", { writes: [{ update: { name: await nameOf(pass), fields: { v: { integerValue: "1" }, body: { stringValue: await lock(pass, data) } } }, currentDocument: when }] });

  /* ===== つながりの記録 ===== */
  function get(n) { if (!on) return null; try { const l = JSON.parse(Save.store.get(KEY + n)); return l && clean(l.pass || "") ? l : null; } catch (e) { return null; } }
  const keep = (n, l) => Save.store.set(KEY + n, JSON.stringify(l));
  const has = n => !!get(n);
  function cut(n) { if (on) Save.store.del(KEY + n); delete notes[n]; }
  const note = n => has(n) ? "このデータの連携も、この端末では切れます。ネットの記録は残ります。" : "";
  const bare = ({ log, ...s }) => s; // log は done から作りなおせるので、送らない
  const still = s => bare({ ...s, savedAt: 0 });
  // 両方の端末でコインを使って足りなくなったときは、0 にそろえる。先の分から引かれないようにするため
  function settle(s) {
    const h = s.home; if (!h) return s; const price = Object.fromEntries(SHOPS.flatMap(x => x.items).map(x => [x.id, x.price]));
    const less = (h.own || []).reduce((n, id) => n + (price[id] || 0), 0) + (h.spent || 0) - (h.extra || 0) - s.xp * 10 - (s.cleared || []).length * 100;
    if (less > 0) h.extra = (h.extra || 0) + less; return s;
  }

  /* ===== 合わせる ===== */
  // いま、画面の中身を入れ替えてもよいか。会話、入力、確認の窓、もようがえのとちゅうは待つ
  const idle = () => !busy && !Guide.on() && !document.querySelector(".scene, dialog[open], .ship.editing") && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
  const snap = n => copy(n === Save.now() ? state : Save.read(n) || Save.fresh());
  const notes = {}; // データごとの、いまの様子 { kind, busy }
  let line = Promise.resolve(), timer = 0, later = 0;
  const sync = n => { const p = line.then(() => run(n)); line = p.catch(() => {}); return p; }; // 1つずつ順番に
  async function run(n) {
    const first = get(n); if (!first) return; notes[n] = { busy: true }; paintState();
    try { await meet(n, first.pass); if (has(n)) notes[n] = {}; }
    catch (e) {
      const kind = e.kind || "other"; if (!e.kind) console.error(e); notes[n] = { kind };
      if (kind === "gone" && get(n)?.pass === first.pass) { cut(n); showToast(`データ${n}の連携は終わりました。記録はこの端末に残っています`); if (idle() && ["set", "save"].includes(screen)) redraw(); }
    } finally { paintState(); }
  }
  async function meet(n, pass) {
    const mineNow = () => { const l = get(n); return l?.pass === pass ? l : null; }; // 待っているあいだに連携を切ったら null
    for (let k = 0; k < 5; k++) {
      const { data: far, time } = await load(pass); let l = mineNow(); if (!l) return;
      const reached = (l.sent || []).find(x => x.n === far.tags?.[l.tag]); if (reached) { l.base = reached.state; l.sent = []; } // 返事は来なかったが、届いていた
      const theirs = Save.tidy(far.state, true); if (!theirs) throw new Trouble("other");
      const mine = snap(n), both = settle(Merge.states(l.base, mine, theirs));
      const raw = far.state.story === Save.fresh().story ? far.state : { ...far.state, scenes: [] }, out = Merge.carry(raw, theirs, copy(bare(both)));
      if (!Merge.same(still(out), still(far.state))) {
        const turn = Math.max(far.tags?.[l.tag] || 0, ...(l.sent || []).map(x => x.n)) + 1;
        l.sent = [...(l.sent || []), { n: turn, state: bare(mine) }].slice(-3); keep(n, l);
        const ok = await send(pass, { v: 1, state: out, tags: { ...far.tags, [l.tag]: turn } }, { updateTime: time });
        l = mineNow(); if (!l) return;
        if (!ok) continue; // 書く前に、ほかの端末が書いた。もう一度読むところから
      }
      l.sent = []; l.at = Date.now();
      if (n === Save.now() && !idle()) { l.base = bare(mine); keep(n, l); clearTimeout(later); later = setTimeout(waitIdle, 3000, n); return; } // 送るだけにして、画面が空いたら受け取る
      const now = snap(n), final = Merge.same(now, mine) ? both : Merge.states(bare(mine), now, both), was = state.course;
      l.base = bare(both); keep(n, l);
      if (Merge.same(still(now), still(final))) return;
      Save.replace(n, final);
      if (n === Save.now()) { if (state.course !== was && ["map", "planet", "shop"].includes(screen)) go("home", {}, true); else redraw(); if (screen !== "title") showToast("別の端末の続きを読み込みました"); }
      else if (screen === "save" || screen === "title") redraw();
      return;
    }
    throw new Trouble("net");
  }
  function waitIdle(n) { if (!has(n) || n !== Save.now()) return; if (idle()) sync(n); else later = setTimeout(waitIdle, 3000, n); }
  function redraw() { if (busy) return; if (screen === "lab" || screen === "story") return renderFrame(); // 動かしている図と、読んでいる所はそのままにする
    const top = view.scrollTop; render(); view.scrollTop = top; }
  // セーブのたびに呼ばれる。続けてセーブしたときは、まとめて1回にする
  function touch() { if (!has(Save.now())) return; clearTimeout(timer); timer = setTimeout(() => { timer = 0; sync(Save.now()); }, 1500); }
  // 「つづきから」の前に、合わせているとちゅうなら少しだけ待つ
  const ready = () => has(Save.now()) ? Promise.race([line, new Promise(r => setTimeout(r, 2500))]) : null;
  function boot() {
    if (!on) return; Save.slots.filter(has).forEach(sync);
    const again = () => { if (!document.hidden && has(Save.now()) && notes[Save.now()]?.kind !== "full") sync(Save.now()); };
    setInterval(again, EVERY); addEventListener("online", again);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) again(); else if (timer) { clearTimeout(timer); timer = 0; sync(Save.now()); } });
  }

  /* ===== 画面 ===== */
  const TELL = { net: "いまはネットにつながりません。記録はこの端末にあります。つながったら、自動で合わせます。", full: "今日の保存の回数がいっぱいになりました。記録はこの端末にあります。明日また合わせます。", new: "ゲームが新しくなっています。このページを読み込みなおしてください。", other: "保存場所につながりませんでした。記録はこの端末にあります。", gone: "この合言葉の記録は見つかりませんでした。文字がちがっていないか、確かめてください。" };
  function stateText(n) { const s = notes[n] || {}, at = get(n)?.at; return s.busy ? "合わせています……" : s.kind ? TELL[s.kind] : at ? `${new Date(at).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" })} に合わせました` : ""; }
  function paintState() { const p = document.querySelector(".link-state"), n = Save.now(); if (p) { p.textContent = stateText(n); p.classList.toggle("bad", !!notes[n]?.kind); } }
  function panel() {
    if (!on) return ""; const n = Save.now(), l = get(n);
    const btn = (act, label, cls = "sub") => `<button class="btn ${cls}" data-link="${act}">${label}</button>`;
    return `<section class="win" id="linkPanel"><h2 class="win-head">PCとスマホの連携<span class="tag">${l ? `データ${n} 連携中` : "まだ"}</span></h2><div class="win-body save-in">${l
      ? `<p>もう1台の端末でこの画面を開き、「合言葉を入れる」に、この合言葉を入れてください。3台以上でも使えます。</p><p class="link-pass">${show(l.pass)}</p><p>合言葉を知っている人は、この記録を見たり変えたりできます。ほかの人には教えず、なくさないように控えておいてください。</p><p class="link-state ${notes[n]?.kind ? "bad" : ""}" role="status">${stateText(n)}</p><div class="row">${btn("copy", "合言葉をコピー", "")}${btn("now", "いま合わせる")}${btn("stop", "連携をやめる")}</div>`
      : `<p>同じ合言葉を入れた端末どうしで、続きから遊べます。登録はいりません。記録は自動で合わさり、ネットがないときも遊べます。</p><div class="row">${btn("make", "合言葉を作る", "")}${btn("join", "合言葉を入れる")}</div>`}</div></section>`;
  }
  const newTag = () => newPass().slice(0, 8);
  let working = false;
  async function make() {
    const n = Save.now(), s = Save.look(n); if (!s) return showToast("まだ記録がありません。冒険をはじめてから、合言葉を作ってください");
    if (await Save.ask("合言葉を作る", `${Save.who(s)}<p>データ${n}の記録を、ネットの保存場所にも置きます。主人公の名前もいっしょに保存されます。</p><p><b>名前に本名を使っているときは、先に「設定」で別の名前に変えてください。</b></p>`, [["no", "やめる"], ["yes", "合言葉を作る", ""]]) !== "yes") return;
    const pass = newPass(), tag = newTag(), mine = bare(snap(n));
    try { if (!await send(pass, { v: 1, state: mine, tags: { [tag]: 1 } }, { exists: false })) throw new Trouble("other"); } catch (e) { return showToast(TELL[e.kind] ? `合言葉を作れませんでした。${e.kind === "net" ? "ネットにつながっているか確かめてください" : "少し待ってから、もう一度ためしてください"}` : "合言葉を作れませんでした"); }
    keep(n, { pass, tag, base: mine, sent: [], at: Date.now() }); notes[n] = {}; Sound.se("put"); redraw(); showToast("合言葉ができました");
  }
  async function join() {
    let pass = null, theirs = null;
    const how = await Save.ask("合言葉を入れる", `<p>もう1台の端末の「設定」に出ている合言葉を入れてください。小文字でも、「-」がなくても読めます。</p><label>合言葉<input name="pass" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="XXXX-XXXX-XXXX-XXXX"></label><p class="ask-note bad" role="alert"></p>`, [["no", "やめる"]], box => {
      box.querySelector(".row").insertAdjacentHTML("beforeend", `<button type="button" class="btn" data-check>つなぐ</button>`);
      const input = box.querySelector("input"), tell = box.querySelector(".ask-note"), go = box.querySelector("[data-check]"); input.focus();
      const check = async () => {
        if (go.disabled) return; const p = clean(input.value); if (!p) { tell.textContent = "合言葉は、数字とアルファベットの16文字です。"; return; }
        const used = Save.slots.find(n => get(n)?.pass === p); if (used) { tell.textContent = `この合言葉は、もうデータ${used}で使っています。`; return; }
        go.disabled = true; tell.textContent = "";
        try { const s = Save.tidy((await load(p)).data.state, true); if (!s) throw new Trouble("other"); pass = p; theirs = s; box.dispatchEvent(new Event("cancel", { cancelable: true })); }
        catch (e) { tell.textContent = e.kind === "net" ? "ネットにつながりません。つながる場所で、もう一度ためしてください。" : TELL[e.kind] || TELL.other; }
        go.disabled = false;
      };
      go.addEventListener("click", check); input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); check(); } });
    });
    if (how === "no" || !pass) return;
    let n = Save.slots.find(k => !Save.look(k));
    if (Save.slots.some(Save.look)) {
      const open = Save.slots.filter(k => !has(k) || !Save.look(k)); if (!open.length) return showToast("3つのデータが、どれも別の合言葉で連携中です");
      n = Number(await Save.ask("どのデータで遊びますか？", `${Save.who(theirs)}<p>この記録を入れる場所を選んでください。</p><p>「合わせる」は、解決した任務や品物を両方とも残します。名前や家具の場所は、あとでセーブしたほうになります。あとから2つには分けられません。</p>`, [...open.map(k => { const s = Save.look(k); return [k, s ? `データ${k}と合わせる<small>${esc(s.player ? cleanName(s.player.name) : "名前はまだない")} の記録</small>` : `データ${k}<small>空き</small>`, s ? "sub" : ""]; }), ["0", "やめる"]]));
    }
    if (!n) return;
    if (!Save.look(n)) { Save.store.del(`orbit-math-state${n === 1 ? "" : "-" + n}`); Study.drop(n); Save.open(n, Save.fresh()); } else if (n !== Save.now()) Save.open(n);
    keep(n, { pass, tag: newTag(), base: null, sent: [] }); await sync(n); redraw(); Sound.se("put");
    showToast(notes[n]?.kind ? TELL[notes[n].kind] : `データ${n}を連携しました`);
  }
  async function stop() {
    const n = Save.now(), l = get(n); if (!l) return;
    const how = await Save.ask("連携をやめる", `<p>どちらを選んでも、この端末の記録は残ります。</p><p>「ネットの記録も消す」を選ぶと、この合言葉は使えなくなり、ほかの端末の連携も終わります。ほかの端末の記録も、それぞれに残ります。</p>`, [["no", "やめない"], ["here", "この端末だけやめる"], ["all", "ネットの記録も消す", "danger"]]);
    if (how !== "here" && how !== "all") return;
    if (how === "all") try { await call(await nameOf(l.pass), "DELETE"); } catch (e) { if (e.kind !== "gone") return showToast("ネットの記録を消せませんでした。つながる場所で、もう一度ためしてください"); }
    cut(n); redraw(); showToast("連携をやめました");
  }
  async function act(d) {
    const l = get(Save.now());
    if (d.link === "copy" && l) { try { await navigator.clipboard.writeText(show(l.pass)); showToast("合言葉をコピーしました"); } catch (e) { getSelection().selectAllChildren(view.querySelector(".link-pass")); showToast("合言葉を選びました。長押しか Ctrl+C でコピーしてください"); } return; }
    if (working) return; working = true;
    try { if (d.link === "now") await sync(Save.now()); else if (d.link === "make") await make(); else if (d.link === "join") await join(); else if (d.link === "stop") await stop(); } finally { working = false; }
  }
  function click(d) { if (d.link === undefined) return false; act(d); return true; }
  return { on, has, cut, note, touch, ready, boot, panel, click };
})();
