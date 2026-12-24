/* タンタのお世話。おやつをあげたり、なでたりすると、なかよし度(♥)が上がり、しぐさと着せかえが増える。
   しばらく来なくても、♥は減らない(さびしがらせて、通わせることはしない)。
   保存(state.home.tanta): heart=♥の合計  day=最後にお世話した日  pet, fed, free=その日に、なでた数、食べた数、無料のクッキーを食べたか  wear=着ている物の id
   項目を足すときは、save.js の tidyHome と merge.js も直す。値段や♥の数は、下の表だけで決まる。 */
const Care = (() => {
  const { INK, wave } = Home.tools, { R, disc, shade } = Field.draw, PET = 5, FED = 3, GOOD = 3, BEST = 5;
  const today = () => { const d = Live.clock(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const D = (x, y, r, col) => disc(Math.round(x), Math.round(y), r, col);
  /* なかよし度の段階。need=♥の合計、move=覚えるしぐさ、wear=もらえる着せかえ */
  const LEVELS = [
    { need: 0, name: "ともだち" }, { need: 8, name: "なかよし", move: "spin", wear: "scarf" }, { need: 25, name: "だいすき", move: "jump", wear: "straw" }, { need: 45, name: "しんゆう", move: "dance", wear: "glasses" }, { need: 70, name: "ずっといっしょ", move: "tumble", wear: "cape" }, { need: 100, name: "せかいいち", move: "sing", wear: "flower" }
  ];
  const MOVES = { spin: ["くるくる", "目が、まわりましたも。でも、もう1回ですも。"], jump: ["ぴょんぴょん", "雲まで、あと少しでしたも！"], dance: ["おしりダンス", "ここが、見せ場ですも！"], tumble: ["ころりん", "まるいので、よく転がりますも。"], sing: ["しあわせの歌", "ラ〜も〜♪ ……作詞も作曲も、タンタですも。"] };
  // 着せかえの絵。x は体のまん中、y は足もと。体は横21、縦19の点
  const WEAR = {
    scarf: ["赤いスカーフ", (x, y) => { R("#d8404a", x - 8, y - 7, 16, 2); R("#a82c3a", x - 8, y - 5, 16, 1); R("#d8404a", x + 3, y - 4, 3, 4); R("#ffffff", x + 3, y - 1, 3, 1); }], straw: ["麦わらぼうし", (x, y) => { R(INK, x - 10, y - 14, 21, 3); R("#f0cf7a", x - 9, y - 14, 19, 2); R("#f7dc95", x - 5, y - 18, 11, 4); R("#d8404a", x - 5, y - 15, 11, 1); }],
    glasses: ["まんまるめがね", (x, y) => { for (const a of [-4, 4]) { R(INK, x + a - 3, y - 12, 6, 1); R(INK, x + a - 3, y - 7, 6, 1); R(INK, x + a - 4, y - 11, 1, 4); R(INK, x + a + 3, y - 11, 1, 4); R("#ffffff", x + a + 1, y - 11, 1, 1); } R(INK, x - 1, y - 10, 2, 1); }], cape: ["ヒーローのマント", (x, y) => { R("#3f6fd0", x - 8, y - 7, 16, 2); R("#ffd36d", x - 1, y - 7, 3, 3); }, (x, y) => { for (let q = 0; q < 9; q++) { const w = 8 + Math.round(q * .8); R(INK, x - w - 1, y - 8 + q, w * 2 + 3, 1); R(q > 6 ? "#2f55a8" : "#3f6fd0", x - w, y - 8 + q, w * 2 + 1, 1); } }], // 3つめは、体のうしろにかく分
    flower: ["花かんむり", (x, y) => { R("#5bb070", x - 7, y - 14, 15, 2); [-6, -2, 2, 6].forEach((a, n) => { D(x + a, y - 14, 2, ["#ff9fb8", "#ffffff", "#ffe27a", "#c9a7e8"][n]); R("#ff8a3d", x + a, y - 14, 1, 1); }); }]
  };
  const SEASONAL = { haru: ["さくらもち", "#ffb3c4", "葉っぱも食べる派ですも。"], natsu: ["つめたいスイカ", "#ff6b6b", "しゃくしゃくですも。たねは、2つ飲みましたも。"], aki: ["ほくほくやきいも", "#c97a3a", "あちち、ほくほく、あちちですも。"], fuyu: ["あったかおしるこ", "#8a3f4a", "おなかの中から、ぽかぽかですも。"] };
  const snacks = () => [
    { name: "どんぐりクッキー", price: 0, col: "#d9a066", shape: "cookie", say: "さくさくですも。毎日食べても、毎日おいしいですも。" }, { name: "はちみつパン", price: 10, col: "#ffcf5a", shape: "bread", say: "ふわふわで、とろーりですも。手が、べたべたですも。" }, { name: "星のこんぺいとう", price: 20, col: "#b9a8ff", shape: "star", say: "お口の中で、星が、ころころしてますも。" }, (([name, col, say]) => ({ name, price: 30, col, say, shape: Live.season() }))(SEASONAL[Live.season()])
  ];
  const wish = () => (today() * 7 + 3) % 11 % 4; // きょう食べたい物。日替わり
  function data() { // その日の分をそろえて返す
    const h = Home.data(), q = h.tanta ||= { heart: 0, day: today(), pet: 0, fed: 0, free: 0, wear: "" }; if (q.day !== today()) Object.assign(q, { day: today(), pet: 0, fed: 0, free: 0 }); return q;
  }
  const heart = () => state.home?.tanta?.heart || 0, level = (n = heart()) => LEVELS.filter(l => n >= l.need).length;
  const open = key => LEVELS.slice(0, level()).map(l => l[key]).filter(Boolean);
  function gain(n) { // ♥を足す。段階が上がったら、その段階を返す
    const q = data(), was = level(q.heart); q.heart += n; save(); const up = level(q.heart); return up > was ? LEVELS[up - 1] : null;
  }
  const cheer = l => { Sound.se("solve"); showToast(`♥ ${l.name}になった！ しぐさ「${MOVES[l.move][0]}」と「${WEAR[l.wear][0]}」が増えました`); };

  /* ===== しぐさ ===== 部屋の中でも、ときどき自分からする */
  let play = null, next = 0; const now = () => performance.now() / 1000;
  function start(id) { play = { id, at: now() }; next = now() + 14 + Math.random() * 16; }
  // しぐさのあいだだけ、自分で体をかいて true を返す
  function move(x, y, t) {
    if (calm.matches) return false; const n = now(); if (!next) next = n + 8; if (n > next && open("move").length) { const l = open("move"); start(l[Math.floor(Math.random() * l.length)]); if (play.id === "sing" || play.id === "dance") Toys.puff("note", x, y - 18, .8); }
    if (!play || n - play.at > 2.4) { play = null; return false; } body(x, y, n - play.at, t); return true;
  }
  function body(x, y, q, t) {
    const c = Home.tools.ctx(), im = sprite(artOf("roku") + "-s"), id = play?.id; x = Math.round(x); if (!im.width) return; let dx = 0, dy = 0, turn = 0, flip = 1;
    if (id === "spin") flip = Math.floor(q * 9) % 2 ? -1 : 1; if (id === "jump") dy = -Math.round(Math.abs(Math.sin(q * 5.2)) * 11); if (id === "dance") { dx = Math.round(Math.sin(q * 13) * 3); dy = -Math.floor(q * 8) % 2; flip = Math.floor(q * 2.5) % 2 ? -1 : 1; } if (id === "tumble") { turn = Math.floor(q * 6) % 4; dx = Math.round(Math.sin(q / 2.4 * Math.PI * 2) * 9); if (q > 2.2) turn = 0; } if (id === "sing") dy = -Math.floor(q * 4) % 2;
    c.save(); c.translate(x + dx, Math.round(y) + dy); if (turn) { c.translate(0, -9); c.rotate(turn * Math.PI / 2); c.translate(0, 9); } c.scale(flip, 1); c.imageSmoothingEnabled = false; c.globalAlpha = .22; if (!turn) R("#000", -6, -1 - dy, 13, 3); c.globalAlpha = 1; back(0, 0); c.drawImage(im, -(im.width >> 1), -im.height); Live.wear("roku", 0, 0, 0); c.restore();
  }
  const worn = () => { const id = state.home?.tanta?.wear; return id && open("wear").includes(id) ? WEAR[id] : null; };
  const back = (x, y) => worn()?.[2]?.(Math.round(x), Math.round(y)); // 体のうしろの分
  // 着せかえをかく。何も着ていなければ false(そのときは季節の帽子になる)
  function dress(x, y) { const w = worn(); if (!w) return false; w[1](x, y); return true; }

  /* ===== なでる ===== 部屋で触れたときと、お世話の画面 */
  function pet() { const q = data(); Sound.se("purr"); if (q.pet >= PET) return null; q.pet++; const up = gain(1); if (up) cheer(up); return up; }
  function petRoom(p) { const [x, y] = Home.crew.spotOf(p, 0); Toys.puff("heart", x, y - 18, .7); pet(); }

  /* ===== お世話の画面 ===== */
  let line = null, eating = null, rub = 0;
  const hello = () => { const q = data(); return q.fed >= FED ? ["roku", "おなかいっぱいですも。しあわせですも。", "smile"] : ["roku", `おなかが鳴りましたも。きょうは「${snacks()[wish()].name}」の気分ですも。`]; };
  function page() {
    const q = data(), n = level(), l = LEVELS[n - 1], up = LEVELS[n], have = Home.coins(), full = q.fed >= FED, wearing = worn() ? q.wear : "";
    return `<h1 class="sr">タンタのお世話</h1><div class="shop-top"><button class="btn sub" data-room="0">作戦室にもどる</button></div><div class="split care"><div class="stage"><canvas class="care-view" width="160" height="112" data-anim="care" role="img" aria-label="タンタ"></canvas><button class="care-pet" data-care="pet" aria-label="タンタをなでる"></button></div>
    <section class="win"><h2 class="win-head">タンタ<span class="tag">♥ ${q.heart}　${l.name}</span></h2><div class="win-body"><div class="talks" aria-live="polite">${talkRow(line || hello())}</div>
    <div class="gauge"><span style="width:${up ? (q.heart - l.need) / (up.need - l.need) * 100 : 100}%"></span><b>${up ? `「${up.name}」まで、あと ♥${up.need - q.heart}` : "いちばんのなかよし！"}</b></div>
    <p class="note">絵のタンタを、押したり、こすったりすると、なでられます。♥が増えるのは1日${PET}回まで（きょう ${q.pet}/${PET}）。</p>
    <h3>おやつ<small>きょう ${q.fed}/${FED}</small></h3><div class="snacks">${snacks().map((s, k) => { const used = !s.price && q.free, off = full || used || s.price > have; return `<button class="snack" data-care="feed" data-arg="${k}" ${off ? "disabled" : ""}><canvas width="24" height="20" data-snack="${k}" aria-hidden="true"></canvas><b>${s.name}</b><small>${used ? "また明日" : s.price ? Home.yen(s.price) : "無料・1日1回"}${k === wish() ? "<em>食べたい！</em>" : ""}</small></button>`; }).join("")}</div>
    <h3>しぐさ</h3><div class="row care-row">${LEVELS.filter(x => x.move).map(x => open("move").includes(x.move) ? `<button class="btn sub" data-care="move" data-arg="${x.move}">${MOVES[x.move][0]}</button>` : `<button class="btn sub" disabled>？ ♥${x.need}</button>`).join("")}</div>
    <h3>着せかえ</h3><div class="row care-row"><button class="btn ${wearing ? "sub" : ""}" data-care="wear" data-arg="" aria-pressed="${!wearing}">そのまま</button>${LEVELS.filter(x => x.wear).map(x => open("wear").includes(x.wear) ? `<button class="btn ${wearing === x.wear ? "" : "sub"}" data-care="wear" data-arg="${x.wear}" aria-pressed="${wearing === x.wear}">${WEAR[x.wear][0]}</button>` : `<button class="btn sub" disabled>？ ♥${x.need}</button>`).join("")}</div>
    <p class="note">お休みしても、♥は減りません。</p></div></section></div>`;
  }
  // おやつの絵。(x, y) は真ん中。bite は食べた大きさ
  const FOOD = {
    cookie: (x, y, q) => { D(x, y, 6, INK); D(x, y, 5, q); [[-2, -2], [2, 0], [-1, 2], [3, -3]].forEach(([a, b]) => R("#7a4a2a", x + a, y + b, 2, 1)); }, bread: (x, y, q) => { R(INK, x - 7, y - 5, 15, 11); R("#c98a4a", x - 6, y - 4, 13, 9); R("#fff0cc", x - 5, y - 3, 11, 7); R(q, x - 3, y - 3, 7, 4); R(q, x + 1, y, 2, 4); },
    star: (x, y, q) => { [[-5, 2], [4, 3], [0, -4]].forEach(([a, b], n) => { const k = [q, "#ff9fb8", "#ffe27a"][n]; D(x + a, y + b, 3, INK); R(k, x + a - 2, y + b - 1, 5, 3); R(k, x + a - 1, y + b - 2, 3, 5); }); }, haru: (x, y, q) => { D(x, y, 6, INK); D(x, y, 5, q); R("#5b8a4a", x - 5, y, 11, 4); R("#7fae5f", x - 5, y, 11, 1); },
    natsu: (x, y, q) => { for (let n = 0; n < 9; n++) R(n > 6 ? "#4fa06a" : n === 6 ? "#f4ffe0" : q, x - n, y - 5 + n, n * 2 + 1, 1); [[-2, 0], [2, 0], [0, -2]].forEach(([a, b]) => R(INK, x + a, y + b, 1, 1)); }, aki: (x, y, q) => { for (let n = -7; n <= 7; n++) { const h = Math.round(4 * Math.sqrt(1 - n * n / 60)); R("#8a3f5a", x + n, y - h, 1, h * 2 + 1); if (n > 1) R("#ffd36d", x + n, y - h + 1, 1, h * 2 - 1); } },
    fuyu: (x, y, q) => { R(INK, x - 8, y - 3, 17, 9); R("#d8495a", x - 7, y - 2, 15, 7); R(q, x - 6, y - 3, 13, 3); R("#ffffff", x - 3, y - 4, 5, 3); R("#ffffff", x - 2, y - 8, 1, 2); R("#ffffff", x + 2, y - 9, 1, 3); }
  };
  const food = (s, x, y, bite = 0) => { FOOD[s.shape](x, y, s.col); if (bite) D(x + 6, y - 3, bite * 2, "#f79a7a"); };
  function paint(c, t) {
    const n = now(); c.imageSmoothingEnabled = false; view.querySelectorAll("canvas[data-snack]").forEach(x => { if (x.dataset.ok) return; x.dataset.ok = 1; Field.draw.use(x.getContext("2d")); food(snacks()[x.dataset.snack], 12, 11); }); Field.draw.use(c);
    for (let k = 0; k < 8; k++) R(k % 2 ? "#f3e3c8" : "#efdcbc", k * 20, 0, 20, 74); R("#a97b4a", 0, 72, 160, 3); R("#c4915e", 0, 75, 160, 37); for (let k = 0; k < 4; k++) R("#a9774a", 0, 84 + k * 9, 160, 1);
    c.save(); c.beginPath(); c.rect(14, 12, 36, 34); c.clip(); Live.sky(t, 14, 12, 36, 34); c.restore(); R("#8a5a3c", 11, 9, 42, 3); R("#8a5a3c", 11, 46, 42, 3); R("#8a5a3c", 11, 9, 3, 40); R("#8a5a3c", 50, 9, 3, 40); R("#8a5a3c", 31, 12, 2, 34);
    for (let d = -46; d <= 46; d++) { const q = Math.round(Math.sqrt(46 * 46 - d * d) / 4); R("#d97a6a", 80 + d, 98 - q, 1, q * 2); if (q > 3) R("#f0a58f", 80 + d, 98 - q + 2, 1, q * 2 - 4); }
    if (play && n - play.at > 2.4) play = null; const chew = eating && n - eating.at < 1.6, happy = n - rub < .5;
    c.save(); c.translate(80, 100); c.scale(3, 3); if (chew) c.translate(0, -Math.floor(n * 8) % 2 ? 1 : 0); if (happy) c.translate(Math.round(Math.sin(n * 20)), 0); body(0, play ? 0 : Math.round(wave(t, 2.4) * .4), play ? n - play.at : 0, t); c.restore();
    if (chew) food(eating.s, 80, 82, 1 + Math.floor((n - eating.at) * 2.4)); else eating = null;
    Toys.bits();
  }
  function click(d) {
    if (d.care === undefined) return false; const q = data();
    if (d.care === "open") { line = null; Sound.se("move"); go("home", { room: 0, page: "care" }); return true; }
    if (d.care === "pet") { stroke(); return true; }
    if (d.care === "move" && open("move").includes(d.arg)) { start(d.arg); Sound.se(d.arg === "sing" ? "tune" : "boing"); if (d.arg === "sing" || d.arg === "dance") Toys.puff("note", 80, 40); line = ["roku", MOVES[d.arg][1], "smile"]; Home.refresh(`[data-care=move][data-arg="${d.arg}"]`); }
    if (d.care === "wear" && (!d.arg || open("wear").includes(d.arg))) { q.wear = d.arg; save(); Sound.se("put"); line = ["roku", d.arg ? "にあいますも？ にあいますも！" : "すっぽんぽんですも。これが、いちばん楽ですも。", "smile"]; Home.refresh(`[data-care=wear][data-arg="${d.arg}"]`); }
    if (d.care === "feed") {
      const k = Number(d.arg), s = snacks()[k]; if (!s || q.fed >= FED || s.price > Home.coins() || (!s.price && q.free)) return true;
      const love = k === wish(); q.fed++; if (s.price) Home.data().spent = (Home.data().spent || 0) + s.price; else q.free = 1; const up = gain(love ? BEST : GOOD); play = null; eating = { s, at: now() }; Sound.se("eat"); if (up) setTimeout(() => cheer(up), 700);
      Toys.puff("heart", 80, 44, love ? 2 : 1); line = ["roku", love ? `これですも！ 食べたかったんですも！ ${s.say}` : s.say, "smile"]; Home.refresh(`[data-care=feed][data-arg="${k}"]`);
    }
    if (view.querySelector(".care .stage")?.getBoundingClientRect().bottom < view.getBoundingClientRect().top + 90) view.scrollTop = 0; // 小さいスマホで、タンタが見えるところまでもどる
    return true;
  }
  const PURR = ["もっとですも。そこですも。", "ふにゃあ……とけますも。", "耳のうしろが、いちばんですも。", "なでるの、じょうずですも。", "ぽかぽかしてきましたも。"];
  let last = 0;
  function stroke() { // 1回なでた分。続けてこすっても、早く数えすぎない
    if (now() - last < .55) return; last = rub = now(); const old = data().pet, up = pet(); Toys.puff("heart", 80 + Math.random() * 30 - 15, 44, .6); line = ["roku", PURR[Math.floor(Math.random() * PURR.length)], "smile"]; if (up || old !== data().pet || old >= PET) soft();
  }
  // こすっている途中で絵を作り直すと指が外れるので、右の窓だけを入れかえる
  function soft() { const x = document.createElement("template"); x.innerHTML = page(); const a = view.querySelector(".care .win"), b = x.content.querySelector(".care .win"); if (a && b) a.replaceWith(b); }
  // こすってなでる。押したまま動かした長さを数える
  let from = null, far = 0;
  document.addEventListener("pointerdown", e => { from = e.target.closest?.(".care-pet") ? [e.clientX, e.clientY] : null; far = 0; }, { passive: true });
  document.addEventListener("pointermove", e => { if (!from) return; far += Math.hypot(e.clientX - from[0], e.clientY - from[1]); from = [e.clientX, e.clientY]; if (far > 90) { far = 0; stroke(); } }, { passive: true });
  ["pointerup", "pointercancel"].forEach(n => document.addEventListener(n, () => { from = null; }, { passive: true }));
  const button = () => `<button class="btn sub wide care-link" data-care="open">タンタのお世話<small>♥ ${heart()}　${LEVELS[level() - 1].name}</small></button>`;
  return { page, paint, click, button, move, dress, back, pet: petRoom, LEVELS, wish, snacks, level };
})();
