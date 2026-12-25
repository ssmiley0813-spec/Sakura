/* 秘密基地ホームと、町のお店。品物を足すときは SHOPS を編集します。
   コインは経験値から計算します(1 XP = 10コイン)。買い物をしても、経験値と階級は減りません。
   保存データ state.home: own=買った品物の id  put=置いた場所 {id: [i, j, 向き]} か {id: ["L"か"R", 番号]}  wall / floor=使っている壁と床
                          extra=復習でもらったコイン  rev=その日の復習の記録
   品物の kind: floor=床に置く  rug=床にしく(上に物を置ける)  wall=壁にかける  paper=壁の模様  tile=床の模様
                          rooms=増えた部屋の飾り {部屋の番号: {put, wall, floor}}(put / wall / floor は、もとからある作戦室の分)
                          gifts、grown、pots、spent、daily、visit、seen は、増えた部屋(rooms.js)の記録  season、bare は季節の品物と飾り(live.js)  tanta はタンタのお世話(care.js)
   品物は1つずつなので、同じ物は1つの部屋にだけ置ける。秘密基地は、すべての科目で共通。
   goal: true の品物は、その町の任務をすべて解決すると買える */
const SHOPS = [
  { name: "歯車横丁", talk: ["@歯車横丁の店主", "いらっしゃい。歯車は、どこかと、かみ合うのを待ってる。わたしも、待ってる。……買う？"], items: [
    { id: "gearclock", kind: "wall", name: "歯車の時計", price: 80, text: "かみ合った歯車が、こつこつ時をきざむ。" },
    { id: "teapot", kind: "floor", name: "蒸気ティーサーバー", price: 100, text: "工場の蒸気でわかす、あつあつのお茶。" },
    { id: "blockshelf", kind: "floor", name: "x² ブロックの棚", price: 150, text: "x²、x、1 の3種類のブロックを、種類ごとに片づけられる。" },
    { id: "stove", kind: "floor", name: "ミニ溶鉱炉ストーブ", price: 200, text: "基地がぽかぽかになる、小さな溶鉱炉。" },
    { id: "brick", kind: "paper", name: "レンガの壁", price: 150, text: "フォルミナの工場と同じ赤レンガ。" },
    { id: "robot", kind: "floor", name: "見習いロボット", price: 200, goal: true, text: "倉庫から弟子入りした運搬ロボット。" } ] },
  { name: "霧の灯り屋", talk: ["@灯り屋のおばさん", "霧の町の店だからね。お客さんの顔は、よく見えないの。でも、いい人だってことは、わかるわ。だいたい。"], items: [
    { id: "mistlamp", kind: "floor", name: "霧ランプ", price: 80, text: "霧の港で使われている、やさしい明かり。" },
    { id: "pine", kind: "floor", name: "もみの木の鉢", price: 100, text: "霧の森のかおりがする、小さなもみの木。" },
    { id: "switches", kind: "wall", name: "「かつ」スイッチ", price: 120, text: "2つのスイッチが両方入ったときだけ、明かりがつく。" },
    { id: "venn", kind: "rug", w: 2, h: 2, name: "ベン図のラグ", price: 150, text: "円の重なりが「A かつ B」。上に家具も置ける。" },
    { id: "forest", kind: "paper", name: "霧の森の壁", price: 150, text: "もみの木が霧の中にならぶ、静かな壁。" },
    { id: "lighthouse", kind: "floor", name: "灯台のミニチュア", price: 200, goal: true, text: "霧の港の灯台を、そのまま小さくした。" } ] },
  { name: "浜辺のマーケット", talk: ["@浜辺の売り子の人", "ソファは、すわるとぼふーん、っていうよ。言わない日は、3回すわると、言うよ。"], items: [
    { id: "palm", kind: "floor", name: "ヤシの木", price: 100, text: "南の浜辺から届いた、元気なヤシの木。" },
    { id: "hoop", kind: "floor", name: "ボール投げゴール", price: 150, text: "ボールの通り道は放物線。いちばん高い所が頂点。" },
    { id: "sofa", kind: "floor", w: 2, name: "放物線ソファ", price: 200, text: "背もたれが、上に凸の放物線になっている。" },
    { id: "fountain", kind: "floor", name: "放物線の噴水", price: 250, text: "水が左右に放物線をえがいて落ちる。" },
    { id: "sand", kind: "tile", name: "砂浜の床", price: 150, text: "木の上なのに、足もとはさらさらの砂浜。" },
    { id: "cannon", kind: "floor", name: "ミニ発射台", price: 200, goal: true, text: "第1発射台の模型。飛ぶのは紙ふぶきだけ。" } ] },
  { name: "水晶細工の店", talk: ["@水晶細工の職人", "三角はな、くずれないんだ。四角は、おすと、ぺしゃん。人は……おしたことがないから、わからん。"], items: [
    { id: "crystal", kind: "floor", name: "水晶ランプ", price: 100, text: "大峡谷の水晶が、ゆっくり光る。" },
    { id: "triwindow", kind: "wall", name: "正三角形の窓", price: 120, text: "高さは1辺の √3/2 倍。外の空が見える。" },
    { id: "stairshelf", kind: "floor", name: "三角定規の棚", price: 150, text: "30°、60°、90° の三角定規を立てた飾り棚。" },
    { id: "tent", kind: "floor", w: 2, h: 2, name: "谷のテント", price: 200, text: "基地の中でキャンプができる、2マス四方のテント。" },
    { id: "crystaltile", kind: "tile", name: "水晶の床", price: 150, text: "歩くと夜空の上にいるような、すき通った床。" },
    { id: "pyramid", kind: "floor", name: "浮かぶ水晶", price: 200, goal: true, text: "水晶の塔からゆずってもらった、宙に浮く結晶。" } ] },
  { name: "風の市場", talk: ["@風の市場の少年", "きのうの店は、となり町まで飛んだんだ。だから、きょうの品は、きょう買ったほうがいいよ。"], items: [
    { id: "cactus", kind: "floor", name: "サボテンの鉢", price: 80, text: "水やりは、たまにでだいじょうぶ。" },
    { id: "vane", kind: "wall", name: "風の温度計", price: 120, text: "スタティアの今日の風を知らせる、壁かけの計器。" },
    { id: "equalizer", kind: "floor", name: "棒グラフのスピーカー", price: 200, text: "音楽に合わせて、棒グラフがおどる。" },
    { id: "boxbed", kind: "floor", w: 2, name: "箱ひげ図のベッド", price: 250, text: "毛布の線が中央値。箱の中に、データのおよそ半分が入る。" },
    { id: "skywall", kind: "paper", name: "風の空の壁", price: 150, text: "雲がゆっくり流れていく、青空の壁。" },
    { id: "hologram", kind: "floor", name: "くるくる町もけい", price: 200, goal: true, text: "夏の冒険で行った5つの町が、くるくる回る。" } ] },
  { name: "石と灯りの店", talk: ["@石と灯りの店の人", "石は重いです。灯りは軽いです。ふたつ合わせると、石どうろう。……ほら、いいところで、つり合ってる。"], items: [
    { id: "stonelamp", kind: "floor", name: "石どうろう", price: 100, text: "三角広場の石から作った、小さな灯ろう。" },
    { id: "stonetile", kind: "tile", name: "石だたみの床", price: 150, text: "ジオメラの広場と同じ、すきまのない石だたみ。" },
    { id: "ballamp", kind: "floor", name: "まんまる大灯籠", price: 200, goal: true, text: "五角形12枚と六角形20枚。作った本人は、にげた。" } ] },
  { name: "おもちゃの屋台", talk: ["@屋台のおじさん", "いらっしゃい。当たりもはずれも、ないよ。買ったら、もらえる。……これはこれで、いいもんだ。"], items: [
    { id: "dicestool", kind: "floor", name: "さいころのいす", price: 100, text: "1の目が上。すわると、見えなくなる。" },
    { id: "bunting", kind: "wall", name: "3色の旗かざり", price: 100, text: "5色から3色をえらんだ、60種類のうちの1枚。" },
    { id: "gacha", kind: "floor", name: "ガチャガチャ", price: 200, goal: true, text: "中身はぜんぶ、ビー玉。はずれなし、確率1。" } ] },
  { name: "遺跡の売店", talk: ["@遺跡の売店の人", "おみやげなら、古い石まんじゅうだね。古いのは、石のほう。まんじゅうは、けさ、むしたよ。"], items: [
    { id: "manju", kind: "floor", name: "石まんじゅうの皿", price: 80, text: "12個入り。2人でも、3人でも、4人でも、6人でも分けられる。" },
    { id: "fivelamp", kind: "wall", name: "5つの明かり", price: 120, text: "0から31までを、つくか消えるかだけで数えつづける。" },
    { id: "bells", kind: "floor", name: "ゴーンとカーン", price: 200, goal: true, text: "大小2つの鐘。ときどき、いっしょに鳴る。" } ] },
  { name: "3時の時計店", talk: ["@3時の時計店の人", "この店は、ずっと3時だったのよ。いまは、ちゃんと、しまる時間があるの。しあわせよ。"], items: [
    { id: "youkan", kind: "floor", name: "ようかんの山", price: 80, text: "おやつの時間が長すぎて、あまったぶん。" },
    { id: "cuckoo", kind: "wall", name: "はと時計", price: 120, text: "はとは、いそがしい日は、かわりにスズメが出る。" },
    { id: "pendulum", kind: "floor", name: "大時計のふりこ", price: 200, goal: true, text: "チクタク、チクタク。タンタも、つられてゆれる。" } ] },
  { name: "なんとなく商店", talk: ["@なんとなく商店の主人", "なんとなく店を開けて、20年。なんとなく、つぶれない。……おかげさまで、とは、このことだな。"], items: [
    { id: "anchor", kind: "floor", name: "船のいかり", price: 100, text: "木の上の基地が、風で流されない。もともと流されないけど。" },
    { id: "porthole", kind: "wall", name: "まるい窓", price: 120, text: "半径いっぱいの海が見える。山の中なのに。" },
    { id: "treasure", kind: "floor", name: "沈没船の宝箱", price: 200, goal: true, text: "中身は昔のビスケット。食べるかどうかは、よく考えよう。" } ] },
  { name: "ひかりごけの店", talk: ["@ひかりごけの店の人", "きのう仕入れたこけが、きょうは2倍。あしたは4倍。……ねえ、おねがい。はやく買って。"], items: [
    { id: "mosschair", kind: "floor", name: "こけのイス", price: 100, text: "もとは、ふつうのイス。ふかふかで、ちょっとくすぐったい。" },
    { id: "mossrug", kind: "rug", w: 2, h: 2, name: "こけのじゅうたん", price: 150, text: "うすぼんやり光る、2マス四方のじゅうたん。上に家具も置ける。" },
    { id: "mosslamp", kind: "floor", name: "こけのランプ", price: 200, goal: true, text: "水をあげると、明るくなる。" } ] },
  { name: "ゆらゆら堂", talk: ["@ゆらゆら堂のおばさん", "いらっしゃい、ゆらゆら。きょうは、いい波、ゆらゆら。……このしゃべりかた、つかれるわ。ふつうに買ってって。"], items: [
    { id: "horse", kind: "floor", name: "回らない木馬", price: 150, text: "メリーゴーランドを、引退した馬。もう、目が回らない。" },
    { id: "wavewall", kind: "paper", name: "波の壁", price: 150, text: "sin のグラフの形をした波が、ずっと寄せてくる。" },
    { id: "miniwheel", kind: "floor", name: "観覧車のもけい", price: 200, goal: true, text: "1周 2π。けしきは、部屋の中。" } ] },
  { name: "あったか雪どけ屋", talk: ["@雪どけ屋のおじいさん", "寒い町ほど、あったかい物が売れる。暑い町に店を出したことも、あるがの。……3日で、とけた。"], items: [
    { id: "snowman", kind: "floor", name: "雪だるまのあきら", price: 100, text: "基地の中でもとけない、ふしぎな雪だるま。名前は、あきら。" },
    { id: "icetile", kind: "tile", name: "氷の床", price: 150, text: "つるつるに見えて、ちゃんと止まれる。" },
    { id: "kotatsu", kind: "floor", name: "こたつ", price: 200, goal: true, text: "入る速さは、一瞬。出る速さは、かぎりなく0に近い。" } ] },
  { name: "ならびや", talk: ["@ならびやの人", "お買い物は、列にならんで、おねがいします。……はい、どうぞ。いまの、1番目が、あなたでした。"], items: [
    { id: "domino", kind: "floor", name: "ドミノのとびら", price: 100, text: "1枚目がたおれると、どこまでも、たおれる。" },
    { id: "stepshelf", kind: "floor", name: "階段のたな", price: 150, text: "1段ごとに同じ数ずつ、高くなっていく。" },
    { id: "balltower", kind: "floor", name: "星くず玉の塔", price: 200, goal: true, text: "上から1個、4個、9個。くしゃみは、きんし。" } ] },
  { name: "だいたい雑貨店", talk: ["@だいたい雑貨店の人", "ねだんは、だいたいです。……うそです。ちゃんと書いてあります。気持ちだけ、だいたいです。"], items: [
    { id: "fruit", kind: "floor", name: "金色の実のかご", price: 80, text: "400個の中から、かたよりなく選んだ実。" },
    { id: "bellwall", kind: "wall", name: "山のグラフの絵", price: 120, text: "まん中が高くて、はしが低い。正規分布という名前の山。" },
    { id: "stump", kind: "floor", name: "切り株のテーブル", price: 200, goal: true, text: "年輪は、数えてもいいし、だいたいでもいい。" } ] },
  { name: "はじめての店", talk: ["@はじめての店の人", "この町で、はじめての店です。あなたが、はじめてのお客さんです。……つり銭を、まちがえたら、ごめんなさい。"], items: [
    { id: "bike", kind: "floor", name: "貸し自転車", price: 150, text: "港Aと港Bを行ったり来たりして、ここに落ち着いた。" },
    { id: "sunwall", kind: "paper", name: "朝やけの壁", price: 150, text: "モデリアの、いちばん最初の朝の色。" },
    { id: "townmodel", kind: "floor", name: "あしたの町のもけい", price: 200, goal: true, text: "まだ書きかけの町。よく見ると、毎日どこかがちがう。" } ] }
];

const Home = (() => {
  const W = 272, H = 184, N = 7, WALL = 48, INK = "#2b2140", COIN_PER_XP = 10, SHARD = 100, REVIEW = 20, REVIEW_MAX = 3;
  const STARTER = [
    { id: "bunk", kind: "floor", w: 2, name: "基地のベッド", text: "はじめから基地にあるベッド。" },
    { id: "toolbox", kind: "floor", name: "リツの工具箱", text: "なんでも直せる、頼れる工具箱。" },
    { id: "table", kind: "floor", name: "丸テーブル", text: "作戦会議とおやつの場所。" }
  ];
  const BASIC = { paper: { id: "", kind: "paper", name: "もとの壁", text: "板をはっただけの、木の壁。" }, tile: { id: "", kind: "tile", name: "もとの床", text: "歩くと、ときどき、きゅっと鳴る。" } };
  const GOODS = SHOPS.flatMap(s => s.items), ITEMS = Object.fromEntries([...STARTER, ...GOODS].map(x => [x.id, x]));
  const EXTRA = []; // 部屋でもらえる、売っていない品物(rooms.js が足す)
  const KIND = { floor: "床に置く", rug: "床にしく", wall: "壁にかける", paper: "壁の模様", tile: "床の模様" };
  /* 部屋。0 は作戦室、1 からは rooms.js が足す。course=この科目をぜんぶ解決すると開く  fixed=物を置けないマス  shut=物を飾れない壁 */
  const ROOMS = [{ name: "作戦室", fixed: [[2, 0], [3, 0], [4, 0]], shut: { L: [], R: [2, 3, 4] }, back: t => cockpit(t), solids: t => [{ a: [2, 0, 5, 1], f: () => consoleDesk(t) }] }];
  let cur = 0; // いま見ている部屋
  const roomOpen = k => k === 0 || allDone(ROOMS[k].course);
  const slotOf = kind => kind === "paper" ? "wall" : "floor";

  /* ===== 記録とコイン ===== */
  const newHome = () => ({ own: [], put: { bunk: [0, 4, 1], toolbox: [6, 0, 0], table: [3, 3, 0] }, wall: "", floor: "", extra: 0, rev: null, rooms: {} });
  function data() {
    if (!state.home) state.home = newHome();
    const h = state.home; if (h.ok) return h;
    Object.defineProperty(h, "ok", { value: true }); // この起動中に点検ずみの印(保存はされない)
    h.own = [...new Set(h.own)].filter(id => GOODS.some(g => g.id === id)); h.rooms ||= {}; const keep = cur, used = new Set();
    for (cur = 0; cur < ROOMS.length; cur++) { // 部屋ごとに、持っている物が置ける場所にあるかを確かめる
      const s = spot(), old = s.put; s.put = {};
      for (const id in old) if (!used.has(id) && has(id) && (ITEMS[id].kind === "wall" ? wallFree(id, ...old[id]) : fits(id, ...old[id]))) { s.put[id] = old[id]; used.add(id); }
      for (const k of ["wall", "floor"]) if (s[k] && !h.own.includes(s[k])) s[k] = "";
    }
    cur = keep;
    return h;
  }
  const spot = () => cur ? state.home.rooms[cur] ||= { put: {}, wall: "", floor: "" } : state.home; // いまの部屋の飾り
  const whereIs = id => ROOMS.findIndex((_, k) => (k ? state.home.rooms[k]?.put : state.home.put)?.[id]);
  function putAt(id, to) { const k = whereIs(id); if (k >= 0) delete (k ? state.home.rooms[k] : state.home).put[id]; if (to) spot().put[id] = to; save(); }
  const has = id => STARTER.some(s => s.id === id) || state.home.own.includes(id) || EXTRA.some(x => x.id === id && x.got());
  const coins = () => Math.max(0, state.xp * COIN_PER_XP + shards() * SHARD + Crown.coins() + Raid.coins() + Boss.coins() + data().extra - (data().spent || 0) - data().own.reduce((n, id) => n + ITEMS[id].price, 0));
  const yen = n => `${n.toLocaleString("ja-JP")}コイン`;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const bonus = n => { data().extra += n; save(); }; // 今日の襲来(raid.js)のコイン
  /* 任務を解いたときのコイン。初めてなら経験値の分、2回目からは1日3つの任務まで復習の分。もらった額を言葉で返す */
  function reward(ci, li, first) {
    const h = data(), key = `${ci}-${li}`; if (h.rev?.day !== today()) h.rev = { day: today(), ids: [], fresh: [] };
    if (first) h.rev.fresh.push(key);
    else if (h.rev.ids.includes(key) || h.rev.fresh.includes(key) || h.rev.ids.length >= REVIEW_MAX) return "";
    else { h.rev.ids.push(key); h.extra += REVIEW; }
    save(); return yen(!first ? REVIEW : 10 * COIN_PER_XP) + (first && clearedNow === ci ? `、町ぜんぶ解決のお礼 ${yen(SHARD)}` : "");
  }

  /* ===== 置ける場所 ===== */
  const sizeOf = (id, turn) => { const { w = 1, h = 1 } = ITEMS[id]; return turn ? [h, w] : [w, h]; };
  function cellsOf(id, [i, j, turn]) { const [w, h] = sizeOf(id, turn), out = []; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) out.push([i + a, j + b]); return out; }
  const placed = kind => Object.keys(spot().put).filter(id => ITEMS[id].kind === kind);
  const at = (i, j, kind) => placed(kind).find(id => cellsOf(id, spot().put[id]).some(c => c[0] === i && c[1] === j));
  const isFixed = (i, j) => ROOMS[cur].fixed.some(c => c[0] === i && c[1] === j);
  function fits(id, i, j, turn) {
    const kind = ITEMS[id].kind;
    return cellsOf(id, [i, j, turn]).every(([a, b]) => { if (!(a >= 0 && b >= 0 && a < N && b < N) || isFixed(a, b)) return false; const who = at(a, b, kind); return !who || who === id; });
  }
  // タップしたマスをふくむ置き方を探す
  function anchor(id, i, j, turn) { const [w, h] = sizeOf(id, turn); for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (fits(id, i - a, j - b, turn)) return [i - a, j - b, turn]; return null; }
  const onWall = (side, k) => placed("wall").find(id => spot().put[id][0] === side && spot().put[id][1] === k);
  const wallFree = (id, side, k) => (side === "L" || side === "R") && k >= 0 && k < N && !ROOMS[cur].shut[side].includes(k) && [undefined, id].includes(onWall(side, k));

  /* ===== 絵。座標は、床のマス(i は右下、j は左下へ進む)と高さ z ===== */
  let c, ox, oy;
  const { R, shade, disc, line, person } = Field.draw;
  const P = (i, j, z = 0) => [ox + (i - j) * 16, oy + (i + j) * 8 - z];
  function poly(col, pts) { // 角のはっきりした多角形
    const xs = pts.map(p => p[0]), end = Math.round(Math.max(...xs));
    for (let x = Math.round(Math.min(...xs)); x < end; x++) {
      let lo = 1e9, hi = -1e9; const m = x + .5;
      pts.forEach((a, n) => { const b = pts[(n + 1) % pts.length]; if ((a[0] <= m) === (b[0] <= m)) return; const y = a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); lo = Math.min(lo, y); hi = Math.max(hi, y); });
      if (hi > lo) { const y = Math.round(lo); R(col, x, y, 1, Math.max(1, Math.round(hi) - y)); }
    }
  }
  const edge = (pts, col = INK) => pts.forEach((a, n) => { const b = pts[(n + 1) % pts.length]; line(col, a[0], a[1], b[0], b[1], 1); });
  function prism(i0, j0, i1, j1, z0, z1, col, top, rim = true) {
    const t = [P(i0, j0, z1), P(i1, j0, z1), P(i1, j1, z1), P(i0, j1, z1)], b = [P(i1, j0, z0), P(i1, j1, z0), P(i0, j1, z0)];
    poly(shade(col, .84), [t[3], t[2], b[1], b[2]]); poly(shade(col, .64), [t[2], t[1], b[0], b[1]]); poly(top || shade(col, 1.12), t);
    if (rim) edge([t[0], t[1], b[0], b[1], b[2], t[3]]);
  }
  /* 品物を描く道具。u は横、v は手前。向きを変えると左右が入れかわる */
  function kit(i, j, turn) {
    const p = (u, v, z = 0) => turn ? P(i + v, j + u, z) : P(i + u, j + v, z);
    return { p, turn,
      box: (u0, v0, u1, v1, z0, z1, col, top, rim) => turn ? prism(i + v0, j + u0, i + v1, j + u1, z0, z1, col, top, rim) : prism(i + u0, j + v0, i + u1, j + v1, z0, z1, col, top, rim),
      face: (v, u0, z0, u1, z1, col) => poly(turn ? shade(col, .85) : col, [p(u0, v, z1), p(u1, v, z1), p(u1, v, z0), p(u0, v, z0)]),
      flat: (z, pts, col) => poly(col, pts.map(([u, v]) => p(u, v, z))),
      dot: (u, v, z, r, col) => { const [x, y] = p(u, v, z); disc(Math.round(x), Math.round(y), r, col); },
      px: (u, v, z, w, h, col) => { const [x, y] = p(u, v, z); R(col, x - w / 2, y - h, w, h); },
      seg: (u0, v0, z0, u1, v1, z1, col, s = 2) => { const a = p(u0, v0, z0), b = p(u1, v1, z1); line(col, a[0], a[1], b[0], b[1], s); } };
  }
  function wallKit(side, k) {
    const p = (u, z) => side === "L" ? P(0, k + 1 - u, z) : P(k + u, 0, z);
    const pts = (n, f) => Array.from({ length: n }, (_, a) => f(a / n * Math.PI * 2));
    return { p, quad: (u0, z0, u1, z1, col) => poly(col, [p(u0, z1), p(u1, z1), p(u1, z0), p(u0, z0)]),
      shape: (list, col) => poly(col, list.map(q => p(...q))),
      round: (u, z, r, col) => poly(col, pts(20, a => p(u + Math.cos(a) * r / 16, z + Math.sin(a) * r))),
      seg: (u0, z0, u1, z1, col, s = 1) => { const a = p(u0, z0), b = p(u1, z1); line(col, a[0], a[1], b[0], b[1], s); } };
  }
  const wave = (t, s, a = 0) => Math.sin(t * s + a);
  function glow(x, y, r, col, a) { c.globalAlpha = a; disc(Math.round(x), Math.round(y), r, col); c.globalAlpha = 1; }
  const pot = (k, col = "#c8683a") => { k.box(.28, .28, .72, .72, 0, 8, col, "#5a3d2e"); };

  const ART = {
    bunk: k => { k.box(.05, .1, 1.95, .9, 0, 6, "#8a7fb0"); k.box(.1, .14, 1.9, .86, 6, 10, "#f6f0ff"); k.box(.75, .12, 1.92, .88, 9, 12, "#ff8a3d"); k.box(.15, .25, .55, .75, 10, 13, "#6de2ff", "#d9f8ff"); k.box(0, .05, .1, .95, 0, 17, "#eee6f5"); },
    toolbox: k => { k.box(.18, .25, .82, .75, 0, 11, "#f0762b"); k.face(.75, .18, 5, .82, 7, "#5a3560"); k.face(.75, .43, 4, .57, 8, "#ffd36d"); k.seg(.3, .5, 16, .7, .5, 16, INK); k.seg(.3, .5, 11, .3, .5, 16, INK); k.seg(.7, .5, 11, .7, .5, 16, INK); },
    table: (k, t) => { k.dot(.5, .5, 1, 5, "#6b5f8c"); k.px(.5, .5, 0, 4, 10, "#8a7fb0"); const [x, y] = k.p(.5, .5, 11); for (let d = -14; d <= 14; d++) { const q = Math.round(Math.sqrt(196 - d * d) / 2); R(INK, x + d, y - q - 1, 1, q * 2 + 5); R("#c9bfe0", x + d, y - q + 2, 1, q * 2 + 1); R("#f6f0ff", x + d, y - q, 1, q * 2); } R("#ff8a3d", x - 6, y - 5, 5, 5); R("#fff", x - 5, y - 5, 3, 1); R("#ffd36d", x + 2, y - 1, 6, 3); },
    teapot: (k, t) => { k.box(.12, .12, .88, .88, 0, 9, "#8a5535", "#d9a066"); const [x, y] = k.p(.5, .5, 9); R(INK, x - 7, y - 15, 14, 17); R("#e8743b", x - 6, y - 14, 12, 14); R("#ffb27d", x - 5, y - 13, 3, 11); R("#ffd36d", x - 6, y - 6, 12, 2); R(INK, x + 6, y - 9, 6, 3); R("#ffd36d", x - 2, y - 18, 4, 4); for (let n = 0; n < 3; n++) { const q = (t * .6 + n / 3) % 1; c.globalAlpha = .8 * (1 - q); R("#fff", x + 8 + wave(t, 2, n) * 2, y - 12 - q * 20, 4, 4); c.globalAlpha = 1; } },
    blockshelf: k => { k.box(.05, .1, .95, .55, 0, 32, "#a4663c"); k.face(.55, .12, 2, .88, 15, "#5a3426"); k.face(.55, .12, 18, .88, 30, "#5a3426"); k.face(.55, .16, 18, .5, 29, "#6db7ff"); k.face(.55, .56, 18, .66, 29, "#71d99a"); k.face(.55, .72, 18, .82, 29, "#71d99a"); [.16, .32, .48, .64].forEach(u => k.face(.55, u, 2, u + .12, 6, "#ffd36d")); k.face(.55, .16, 7, .3, 14, "#71d99a"); },
    stove: (k, t) => { k.box(.62, .15, .82, .35, 18, 40, "#5a4a66"); k.box(.1, .1, .9, .9, 0, 20, "#7d4a3a", "#a8684a"); k.face(.9, .2, 4, .8, 16, INK); k.face(.9, .26, 5, .74, 14, "#ff7a2b"); const f = Math.floor(t * 7) % 3; k.face(.9, .34, 5, .64, 8 + f, "#ffd36d"); k.face(.9, .44, 5, .55, 7 + f, "#fff6d6"); const [x, y] = k.p(.5, 1, 6); glow(x, y, 9 + f, "#ffb050", .2); },
    robot: (k, t) => { const y0 = Math.abs(wave(t, 3)) * 2; k.box(.2, .25, .8, .75, 1, 6, "#4a4468"); k.box(.22, .27, .78, .73, 6 + y0, 18 + y0, "#ffd36d"); k.face(.73, .32, 10 + y0, .68, 16 + y0, "#14234a"); const on = Math.floor(t * 1.5) % 5 ? 3 : 1; [.4, .56].forEach(u => k.face(.73, u, 12 + y0, u + .06, 12 + on + y0, "#5ff2ff")); k.px(.5, .5, 18 + y0, 2, 6, INK); k.dot(.5, .5, 25 + y0, 2, "#ff7d5e"); },
    mistlamp: (k, t) => { k.box(.3, .3, .7, .7, 0, 3, "#46605a"); k.px(.5, .5, 3, 3, 24, "#46605a"); const [x, y] = k.p(.5, .5, 32); glow(x, y, 15 + Math.round(wave(t, 1.6)), "#fff3b0", .2); disc(Math.round(x), Math.round(y), 7, INK); disc(Math.round(x), Math.round(y), 6, "#fff0b0"); R("#fff", x - 3, y - 4, 3, 3); },
    pine: k => { pot(k, "#6f63c9"); const [x, y] = k.p(.5, .5, 8); R("#5a3d2e", x - 1, y - 5, 3, 6); [[11, 4], [9, 11], [6, 18]].forEach(([w, z], n) => { for (let q = 0; q < 9; q++) { const s = Math.round(w * (1 - q / 9)); R(n % 2 ? "#3f7c66" : "#4b8d74", x - s, y - z - q, s * 2 + 1, 1); R("#2f6350", x + 1, y - z - q, s, 1); } }); R("#ffe27a", x - 1, y - 30, 3, 3); },
    lighthouse: (k, t) => { k.box(.15, .15, .85, .85, 0, 5, "#8f8aa0"); k.box(.32, .32, .68, .68, 5, 30, "#f6efe2"); [[9, 14], [19, 24]].forEach(([a, b]) => k.box(.31, .31, .69, .69, a, b, "#e0564f", 0, false)); k.box(.36, .36, .64, .64, 30, 37, "#ffe27a"); k.box(.3, .3, .7, .7, 37, 39, "#d8495a"); const [x, y] = k.p(.5, .5, 34), s = Math.cos(t * 1.5); c.globalAlpha = .4; R("#fff3b0", s > 0 ? x + 5 : x - 5 - s * -26, y - 2, Math.abs(s) * 26, 4); c.globalAlpha = 1; },
    palm: (k, t) => { pot(k, "#3fa7e0"); const [x, y] = k.p(.5, .5, 8); for (let n = 0; n < 20; n++) R(n % 4 ? "#a8724a" : "#7d4f33", x - 1 + n * n / 110, y - n, 4, 1); const w = wave(t, 1.4), tx = x + 4, ty = y - 20; [[-13, 6], [-11, -4], [0, -8], [11, -4], [13, 6]].forEach(([a, b], n) => { line("#2f8f52", tx, ty, tx + a * .6, ty + Math.min(b, 0) - 2, 3); line(n % 2 ? "#55bd68" : "#3ba55b", tx + a * .6, ty + Math.min(b, 0) - 2, tx + a + w, ty + b, 3); }); disc(Math.round(tx - 2), Math.round(ty + 3), 2, "#8a5a3a"); },
    hoop: (k, t) => { k.box(.3, .1, .7, .5, 0, 3, "#5b6387"); k.px(.5, .3, 3, 3, 26, "#8f98bd"); k.box(.12, .22, .88, .32, 24, 40, "#ffffff"); k.face(.32, .36, 27, .64, 34, "#3fa7e0"); k.face(.32, .4, 28, .6, 32, "#ffffff"); const [x, y] = k.p(.5, .6, 26); R("#ff7a3d", x - 6, y - 1, 13, 2); for (let n = 0; n < 4; n++) R("#ffffff", x - 5 + n * 3, y + 1, 1, 6); const q = t * .5 % 1.6; if (q < 1) { const u = 1 - q, z = 26 + 22 * q * (1 - q) * 2.2 - (1 - q) * 22; k.dot(.5, .6 + u * .9, z, 3, "#ff8a3d"); } },
    sofa: k => { k.box(.08, .1, 1.92, .9, 0, 7, "#2f86c0", "#6cc4f0"); for (let n = 0; n < 9; n++) { const u = .08 + n * .204, m = (n - 4) / 4; k.box(u, .1, u + .206, .32, 7, 22 - m * m * 11, "#3fa7e0", "#8bd5f7", false); } k.box(.05, .12, .24, .92, 0, 11, "#3fa7e0"); k.box(1.76, .12, 1.95, .92, 0, 11, "#3fa7e0"); k.box(.4, .4, .72, .62, 7, 13, "#ff8fa8"); },
    fountain: (k, t) => { k.box(.05, .05, .95, .95, 0, 6, "#d9d3e8", "#4fc3ee"); k.box(.4, .4, .6, .6, 6, 16, "#f3eefc"); const [x, y] = k.p(.5, .5, 16); for (const s of [-1, 1]) for (let n = 0; n < 12; n++) { const q = ((n + t * 9) % 12) / 12; R(n % 3 ? "#8fe8ff" : "#fff", x + s * q * 11, y - 12 * (4 * q * (1 - q)) + q * q * 9, 2, 2); } },
    cannon: (k, t) => { k.box(.08, .08, .92, .92, 0, 5, "#c7cde4"); k.box(.3, .3, .7, .7, 5, 11, "#3fa7e0"); const [x, y] = k.p(.5, .5, 11), s = k.turn ? -1 : 1; for (let n = -3; n <= 3; n++) line(n < -1 ? "#a8e0fb" : n > 2 ? INK : "#3fa7e0", x - 5 * s + n * s, y + n, x + 8 * s + n * s, y - 14 + n, 2); const q = t * .5 % 1.8; if (q < 1) for (let n = 0; n < 7; n++) { c.globalAlpha = 1 - q; R(["#ff8fa8", "#ffd36d", "#71edb5"][n % 3], x + s * (9 + q * (6 + n * 3)), y - 17 - q * (4 + n % 3 * 7) + q * q * 24, 2, 2); c.globalAlpha = 1; } },
    crystal: (k, t) => { k.box(.2, .2, .8, .8, 0, 4, "#5b5394"); const g = .16 + wave(t, 1.3) * .08, [x, y] = k.p(.5, .5, 14); glow(x, y, 15, "#8ff4ff", g); [[.35, .4, 15, "#f3b8ea"], [.62, .38, 20, "#5fd0d8"], [.5, .65, 12, "#8fe4ea"]].forEach(([u, v, z, col]) => { k.box(u - .11, v - .11, u + .11, v + .11, 4, z, col); const [a, b] = k.p(u, v, z); for (let q = 0; q < 5; q++) R(shade(col, 1.25), a - 3 + q * .6, b - q - 1, 6 - q * 1.2, 1); }); },
    stairshelf: k => { k.box(.05, .2, .95, .5, 0, 3, "#7f74c0"); const v = .5, tri = (a, b, z, col) => poly(col, [k.p(a, v, 3), k.p(b, v, 3), k.p(a, v, z)]); tri(.08, .92, 3 + .84 * 17.9 * 1.732, INK); tri(.12, .84, 3 + .72 * 17.9 * 1.732, "#5fd0d8"); tri(.24, .5, 3 + .26 * 17.9 * 1.732, "#e9fbff"); k.face(v, .12, 3, .2, 7, "#fff"); k.box(.7, .3, .88, .48, 3, 9, "#ffd36d"); },
    tent: k => { const A = k.p(.1, .1), B = k.p(1.9, .1), C = k.p(1.9, 1.9), D = k.p(.1, 1.9), T = k.p(1, 1, 36); poly("#7fd9df", [D, C, T]); poly("#3fa0b0", [C, B, T]); poly("#a8eef0", [A, D, T]); const M = k.p(1, 1.9), a = k.p(.7, 1.9), b = k.p(1.35, 1.9), top = k.p(1, 1.45, 18); poly("#3b2c78", [a, b, top]); poly("#f3b8ea", [M, b, top]); edge([D, C, B, T]); line(INK, C[0], C[1], T[0], T[1], 1); R("#ffd36d", T[0], T[1] - 7, 7, 4); R(INK, T[0], T[1] - 8, 1, 9); },
    pyramid: (k, t) => { k.box(.2, .2, .8, .8, 0, 4, "#5b5394", "#cdbdf3"); const z = 20 + Math.round(wave(t, 1.6) * 3), [x, y] = k.p(.5, .5, z); c.globalAlpha = .3; const s = k.p(.5, .5, 4); R(INK, s[0] - 5, s[1] - 2, 10, 4); c.globalAlpha = 1; poly("#c58ce8", [[x - 9, y], [x, y - 14], [x, y + 3]]); poly("#8a5fd0", [[x, y - 14], [x + 9, y], [x, y + 3]]); poly("#9d74dc", [[x - 9, y], [x, y + 3], [x, y + 13]]); poly("#5f43a8", [[x, y + 3], [x + 9, y], [x, y + 13]]); R("#fff", x - 4, y - 5, 2, 4); },
    cactus: k => { pot(k, "#ef6f6c"); const [x, y] = k.p(.5, .5, 8); R(INK, x - 4, y - 20, 9, 21); R("#4fa56e", x - 3, y - 19, 7, 19); R("#7cc994", x - 3, y - 19, 2, 19); R("#4fa56e", x - 9, y - 11, 6, 3); R("#4fa56e", x - 9, y - 16, 3, 6); R("#4fa56e", x + 4, y - 8, 6, 3); R("#4fa56e", x + 7, y - 14, 3, 7); R("#ff8fa8", x - 1, y - 22, 4, 3); },
    equalizer: (k, t) => { k.box(.05, .2, .95, .7, 0, 28, "#4a4468"); k.face(.7, .1, 3, .9, 25, "#14182f"); for (let n = 0; n < 6; n++) { const h = 6 + Math.abs(wave(t, 3 + n * .7, n * 1.7)) * 14; k.face(.7, .13 + n * .13, 4, .22 + n * .13, 4 + h, ["#ef6f6c", "#ffd36d", "#5bb8a6"][n % 3]); } },
    boxbed: k => { k.seg(-.02, .5, 9, .3, .5, 9, INK, 2); k.box(0, .3, .08, .7, 0, 14, "#5bb8a6"); k.box(.3, .1, 1.7, .9, 0, 8, "#fff4d2"); k.box(.3, .1, 1.7, .9, 8, 12, "#ef6f6c", "#ff9c94"); k.flat(12, [[.95, .1], [1.08, .1], [1.08, .9], [.95, .9]], INK); k.face(.9, .95, 8, 1.08, 12, INK); k.box(.38, .25, .7, .75, 12, 15, "#ffffff"); k.seg(1.7, .5, 9, 1.95, .5, 9, INK, 2); k.box(1.9, .3, 1.98, .7, 0, 14, "#5bb8a6"); },
    hologram: (k, t) => { k.box(.1, .1, .9, .9, 0, 6, "#4a4468", "#1b2554"); const [x, y] = k.p(.5, .5, 22); c.globalAlpha = .2; poly("#6de2ff", [[x - 15, y - 8], [x + 15, y - 8], [x + 6, y + 15], [x - 6, y + 15]]); c.globalAlpha = 1; const list = [0, 1, 2, 3, 4].map(n => { const a = t * .8 + n * 1.257; return [Math.sin(a), Math.cos(a), n]; }).sort((a, b) => a[0] - b[0]); let sun = false; for (const [s, q, n] of list) { if (s > 0 && !sun) { disc(Math.round(x), Math.round(y), 3, "#ffe27a"); sun = true; } disc(Math.round(x + q * 13), Math.round(y + s * 5), 2, PLANETS[n].pal.disc[2]); } },
    stonelamp: (k, t) => { k.box(.15, .15, .85, .85, 0, 5, "#9a93a8"); k.box(.38, .38, .62, .62, 5, 14, "#b3acc0"); k.box(.22, .22, .78, .78, 14, 17, "#a39cb2"); k.box(.3, .3, .7, .7, 17, 26, "#ffe27a"); k.box(.14, .14, .86, .86, 26, 30, "#9a93a8"); k.box(.36, .36, .64, .64, 30, 34, "#b3acc0"); const [x, y] = k.p(.5, .5, 21); glow(x, y, 13, "#ffd98a", .2 + wave(t, 3) * .05); },
    ballamp: (k, t) => { k.box(.25, .25, .75, .75, 0, 4, "#6b4a36"); const [x, y] = k.p(.5, .5, 21); glow(x, y, 20, "#ffd98a", .2 + wave(t, 1.6) * .05); disc(Math.round(x), Math.round(y), 14, INK); disc(Math.round(x), Math.round(y), 13, "#fff0c4"); [[0, 0], [-9, -5], [9, -5], [-6, 9], [6, 9], [0, -11]].forEach(([a, b], n) => disc(Math.round(x + a), Math.round(y + b), n ? 2 : 4, "#e8743b")); },
    dicestool: k => { k.box(.18, .18, .82, .82, 0, 18, "#f6f0ff", "#ffffff"); k.dot(.5, .5, 18, 3, "#d8495a"); [[.32, 4], [.32, 13], [.66, 4], [.66, 13], [.49, 8]].forEach(([u, z]) => k.face(.82, u - .04, z - 1, u + .06, z + 2, INK)); },
    gacha: (k, t) => { k.box(.2, .2, .8, .8, 0, 15, "#d9574f"); k.face(.8, .4, 3, .62, 8, INK); k.face(.8, .44, 10, .56, 13, "#ffd36d"); const [x, y] = k.p(.5, .5, 25); disc(Math.round(x), Math.round(y), 11, INK); disc(Math.round(x), Math.round(y), 10, "#dff4ff"); for (let n = 0; n < 9; n++) disc(Math.round(x - 6 + n % 4 * 4), Math.round(y + 6 - Math.floor(n / 4) * 4 - (Math.floor(t * 2 + n) % 5 ? 0 : 1)), 2, ["#ff8fa8", "#ffd36d", "#71d99a", "#6db7ff"][n % 4]); R("#fff", x - 6, y - 7, 4, 2); },
    manju: k => { k.box(.1, .1, .9, .9, 0, 7, "#8a5535", "#c9a06a"); for (let n = 0; n < 9; n++) { const [x, y] = k.p(.26 + n % 3 * .24, .26 + Math.floor(n / 3) * .24, 9); disc(Math.round(x), Math.round(y), 4, INK); disc(Math.round(x), Math.round(y), 3, "#c3bccb"); R("#efeaf5", x - 1, y - 2, 2, 1); } },
    bells: (k, t) => { k.box(.05, .4, .95, .6, 0, 3, "#6b4530"); k.box(.05, .42, .14, .58, 3, 36, "#8a5a3c"); k.box(.86, .42, .95, .58, 3, 36, "#8a5a3c"); k.box(.05, .42, .95, .58, 36, 40, "#a4663c"); [[.35, 8, 12], [.7, 5, 18]].forEach(([u, r, s]) => { const [x, y] = k.p(u, .5, 35), a = Math.sin(t * Math.PI * 2 / (s / 6)) * 2; for (let q = 0; q < r * 2; q++) R(q > r * 2 - 3 ? "#b8862a" : "#e0b04a", x - r * (.45 + q / r / 3.6) + a * q / r / 2, y + 2 + q, r * (.9 + q / r / 1.8), 1); R(INK, x + a, y + 2 + r * 2, 2, 3); }); },
    youkan: k => { k.box(.08, .08, .92, .92, 0, 5, "#e6e0ee"); [[.16, .2, 5], [.5, .2, 5], [.16, .56, 5], [.5, .56, 5], [.33, .38, 11]].forEach(([u, v, z]) => { k.box(u, v, u + .3, v + .24, z, z + 6, "#6b2f3f"); }); },
    pendulum: (k, t) => { k.box(.15, .2, .85, .8, 0, 6, "#8a5a3c"); k.box(.2, .25, .8, .75, 6, 42, "#a4663c"); k.face(.75, .28, 9, .72, 30, "#3a2a30"); const a = Math.sin(t * 3) * .14, x = k.turn ? -1 : 1; k.seg(.5, .76, 29, .5 + a, .76, 15, "#ffe27a", 1); k.dot(.5 + a, .78, 14, 3, "#ffd36d"); k.dot(.5, .76, 36, 4, "#fff6e0"); k.seg(.5, .77, 36, .5, .77, 39, INK, 1); },
    anchor: k => { k.box(.2, .3, .8, .7, 0, 4, "#8f98bd"); const [x, y] = k.p(.5, .5, 4); R(INK, x - 2, y - 27, 5, 26); R("#5b7fb0", x - 1, y - 26, 3, 24); R("#5b7fb0", x - 7, y - 21, 15, 3); disc(Math.round(x), Math.round(y - 29), 4, INK); disc(Math.round(x), Math.round(y - 29), 2, "#d9e8f6"); for (let q = -10; q <= 10; q++) R("#3f6496", x + q, y - 2 - q * q / 14, 2, 3); },
    treasure: (k, t) => { k.box(.12, .2, .88, .8, 0, 12, "#8a5535"); k.box(.12, .2, .88, .34, 12, 24, "#a4663c"); k.flat(12, [[.18, .34], [.82, .34], [.82, .74], [.18, .74]], "#ffd36d"); [[.3, .5], [.5, .6], [.68, .46]].forEach(([u, v], n) => { k.dot(u, v, 14, 3, "#e0b070"); k.px(u, v, 14, 1, 1, INK); if (Math.floor(t * 2 + n) % 4 === 0) k.px(u, v, 18, 2, 2, "#fff"); }); k.face(.8, .44, 5, .56, 11, "#ffd36d"); },
    mosschair: (k, t) => { k.box(.15, .15, .85, .85, 0, 10, "#4b8d5a", "#8fd66a"); k.box(.15, .15, .85, .32, 10, 28, "#5ba065", "#a9e87a"); for (let n = 0; n < 7; n++) k.px(.25 + n % 3 * .22, .42 + Math.floor(n / 3) * .16, 11, 2, 2, (Math.floor(t * 2) + n) % 4 ? "#c8f06a" : "#ffffff"); },
    mosslamp: (k, t) => { k.box(.25, .25, .75, .75, 0, 7, "#7a5fd0"); const [x, y] = k.p(.5, .5, 19), g = .24 + wave(t, 1.5) * .08; glow(x, y, 17, "#c8f06a", g); [[0, 2, 9], [-6, 5, 5], [6, 5, 5], [0, -6, 6]].forEach(([a, b, r], n) => { disc(Math.round(x + a), Math.round(y + b), r, n % 2 ? "#6bbd6a" : "#8fd66a"); }); R("#f4ffd0", x - 3, y - 4, 2, 2); R("#f4ffd0", x + 3, y + 2, 2, 2); },
    horse: k => { const [x, y] = k.p(.5, .5, 0), s = k.turn ? -1 : 1, B = (c, a, b, w, h) => R(c, s > 0 ? x + a : x - a - w, y + b, w, h); B("#8f98bd", -10, -3, 21, 4); B("#d9a64a", -1, -40, 2, 38); B(INK, -11, -23, 21, 12); B("#fff6ea", -10, -22, 19, 10); B("#fff6ea", -9, -12, 3, 8); B("#fff6ea", 5, -12, 3, 8); B(INK, 5, -33, 11, 13); B("#fff6ea", 6, -32, 6, 13); B("#fff6ea", 9, -30, 6, 5); B("#e0564f", 4, -32, 3, 12); B("#e0564f", -13, -21, 3, 9); B("#3fa7e0", -4, -23, 8, 6); B(INK, 11, -29, 1, 2); },
    miniwheel: (k, t) => { k.box(.15, .3, .85, .7, 0, 4, "#c7cde4"); const [x, y] = k.p(.5, .5, 24); line("#6b6f92", x - 8, y + 20, x, y, 2); line("#6b6f92", x + 8, y + 20, x, y, 2); for (let q = 0; q < 6.28; q += .1) R("#ff8a5c", x + Math.cos(q) * 14, y + Math.sin(q) * 14, 2, 2); for (let n = 0; n < 6; n++) { const q = t * .6 + n * Math.PI / 3, a = x + Math.cos(q) * 14, b = y + Math.sin(q) * 14; line("#dfe6ff", x, y, a, b, 1); R(INK, a - 3, b - 1, 7, 6); R(n % 2 ? "#ffe27a" : "#6db7ff", a - 2, b, 5, 4); } disc(Math.round(x), Math.round(y), 2, "#ffd36d"); },
    snowman: k => { const [x, y] = k.p(.5, .5, 0); disc(Math.round(x), Math.round(y - 8), 10, INK); disc(Math.round(x), Math.round(y - 8), 9, "#f3f9ff"); disc(Math.round(x), Math.round(y - 23), 8, INK); disc(Math.round(x), Math.round(y - 23), 7, "#ffffff"); R(INK, x - 3, y - 25, 2, 2); R(INK, x + 2, y - 25, 2, 2); R("#ff8a3d", x, y - 22, 4, 2); R("#d9574f", x - 7, y - 17, 15, 3); R("#d9574f", x + 4, y - 15, 3, 7); R("#3f8fc4", x - 6, y - 33, 13, 4); R("#3f8fc4", x - 4, y - 37, 9, 5); },
    kotatsu: k => { k.box(.02, .02, .98, .98, 0, 4, "#e0564f", "#ff9c94"); k.box(.1, .1, .9, .9, 4, 11, "#e0564f", "#ffd9a8"); k.box(.14, .14, .86, .86, 11, 13, "#b5794a"); k.dot(.4, .45, 15, 3, "#ff9f3a"); k.dot(.58, .5, 15, 3, "#ffb04a"); k.dot(.5, .42, 18, 3, "#ffa63a"); k.px(.4, .45, 17, 1, 1, "#4fa06a"); },
    domino: (k, t) => { k.box(.05, .3, .95, .7, 0, 3, "#6c4a94"); const q = t * 1.2 % 9; for (let n = 0; n < 6; n++) { const f = Math.max(0, Math.min(1, q - n * .7)) * (q > 7.5 ? Math.max(0, 1 - (q - 7.5) * 2) : 1), u = .12 + n * .14; k.seg(u, .5, 3, u + f * .14, .5, 18 - f * 6, n % 2 ? "#ffd36d" : "#fff6ea", 4); } },
    stepshelf: k => { ["#c9a7e8", "#b48fe0", "#9a78d0", "#7a57b4"].forEach((col, n) => k.box(.05 + n * .225, .15, .05 + (n + 1) * .225, .7, 0, 8 + n * 7, col)); k.dot(.16, .42, 11, 3, "#ffd36d"); k.box(.32, .32, .46, .52, 15, 21, "#ff8fa8"); k.dot(.62, .42, 25, 3, "#71d99a"); k.box(.77, .3, .92, .5, 29, 36, "#6db7ff"); },
    balltower: (k, t) => { k.box(.05, .05, .95, .95, 0, 3, "#6c4a94"); for (let n = 3, z = 5; n > 0; n--, z += 7) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const [x, y] = k.p(.5 + (a - (n - 1) / 2) * .26, .5 + (b - (n - 1) / 2) * .26, z); disc(Math.round(x), Math.round(y), 4, INK); disc(Math.round(x), Math.round(y), 3, ["#ffd36d", "#c9b8ff", "#8fe8ff"][n - 1]); if ((Math.floor(t * 3) + a * 3 + b + n) % 7 === 0) R("#fff", x - 1, y - 2, 2, 2); } },
    fruit: k => { k.box(.15, .15, .85, .85, 0, 9, "#a4663c", "#7d4a2a"); [[.32, .34, 11], [.62, .32, 11], [.35, .64, 11], [.65, .64, 11], [.48, .48, 16]].forEach(([u, v, z]) => { const [x, y] = k.p(u, v, z); disc(Math.round(x), Math.round(y), 4, INK); disc(Math.round(x), Math.round(y), 3, "#ffc93e"); R("#fff6d6", x - 1, y - 2, 2, 1); R("#4fa06a", x, y - 5, 2, 2); }); },
    stump: k => { const [x, y] = k.p(.5, .5, 12); for (let d = -13; d <= 13; d++) { const q = Math.round(Math.sqrt(169 - d * d) / 2); R(INK, x + d, y - q - 1, 1, q * 2 + 14); R("#7d4f33", x + d, y - q, 1, q * 2 + 12); R("#e8c48a", x + d, y - q, 1, q * 2); } for (const r of [9, 5]) for (let a = 0; a < 6.28; a += .12) R("#b98a55", x + Math.cos(a) * r, y + Math.sin(a) * r / 2, 1, 1); R("#ff8a3d", x - 5, y - 6, 5, 5); R("#fff", x - 4, y - 6, 3, 1); },
    bike: (k, t) => { const [x, y] = k.p(.5, .5, 0), s = k.turn ? -1 : 1, w = (a, b) => { for (let q = 0; q < 6.28; q += .16) R(INK, x + a * s + Math.cos(q) * 7, y + b + Math.sin(q) * 7, 2, 2); R("#c7cde4", x + a * s, y + b, 2, 2); }; w(-10, -8); w(10, -3); line("#4fa8a0", x - 10 * s, y - 8, x - 2 * s, y - 18, 2); line("#4fa8a0", x - 2 * s, y - 18, x + 8 * s, y - 16, 2); line("#4fa8a0", x + 8 * s, y - 18, x + 10 * s, y - 3, 2); line("#4fa8a0", x - 2 * s, y - 18, x + 1 * s, y - 7, 2); R(INK, x - 5 * s - 2, y - 22, 7, 2); R(INK, x + 7 * s - 2, y - 24, 6, 2); R("#ff8fa3", x + 11 * s - 4, y - 21, 8, 6); },
    townmodel: (k, t) => { k.box(.05, .05, .95, .95, 0, 6, "#a8704e", "#8fcb90"); const f = Math.floor(t / 2) % 3; [[.2, .2, 14, "#5b7fb8"], [.5, .18, 20 + f, "#e0564f"], [.2, .55, 10, "#ffd36d"], [.6, .55, 13 + f * 2, "#7d6cc0"]].forEach(([u, v, z, col], n) => { k.box(u, v, u + .2, v + .2, 6, 6 + z, col); k.face(v + .2, u + .06, 9 + n % 2 * 3, u + .13, 12 + n % 2 * 3, "#fff3b0"); }); },
    /* 壁にかける物 */
    bunting: (k, t) => { const w = Math.sin(t * 2) * .7; k.seg(.1, 42, .1, 14, INK, 2); ["#e0564f", "#ffd36d", "#3fa7e0"].forEach((q, n) => k.quad(.14, 33 - n * 7 + w, .9, 40 - n * 7 + w, q)); },
    fivelamp: (k, t) => { const v = Math.floor(t) % 32; k.quad(.02, 22, .98, 38, INK); k.quad(.05, 23.5, .95, 36.5, "#5a4636"); for (let n = 0; n < 5; n++) k.round(.16 + n * .17, 30, 2.6, v >> (4 - n) & 1 ? "#ffe27a" : "#3a3054"); },
    cuckoo: (k, t) => { k.shape([[.12, 33], [.88, 33], [.5, 45]], "#8a3040"); k.quad(.2, 17, .8, 33, "#a4663c"); k.round(.5, 24, 5.5, "#fff6e0"); k.seg(.5, 24, .5, 28, INK, 1); k.seg(.5, 24, .5 + Math.cos(-t * .5) * .16, 24 + Math.sin(-t * .5) * 3, "#d8495a"); k.quad(.4, 33, .6, 39, INK); if (t % 6 < 1.4) { k.quad(.42, 34, .58, 38, "#ffffff"); k.quad(.56, 35.5, .66, 37, "#ff9f3a"); } const a = Math.sin(t * 3) * .1; k.seg(.5, 17, .5 + a, 9, INK); k.round(.5 + a, 8, 2, "#ffd36d"); },
    porthole: (k, t) => { k.round(.5, 28, 11, INK); k.round(.5, 28, 10, "#c9913a"); k.round(.5, 28, 7.5, "#8fd0f0"); k.quad(.12, 22 + Math.sin(t * 1.4), .88, 27 + Math.sin(t * 1.4), "#3f8fc4"); k.quad(.4, 26 + Math.sin(t * 1.4), .62, 28 + Math.sin(t * 1.4), "#e0564f"); k.quad(.5, 28 + Math.sin(t * 1.4), .54, 33 + Math.sin(t * 1.4), INK); },
    bellwall: k => { k.quad(.04, 14, .96, 42, "#8a5a3c"); k.quad(.1, 16, .9, 40, "#fffaf0"); for (let n = 0; n < 12; n++) { const u = .13 + n * .062, h = 19 * Math.exp(-(((n - 5.5) / 2.6) ** 2) / 1.1); k.quad(u, 18, u + .055, 18.5 + h, Math.abs(n - 5.5) < 3 ? "#71c98a" : "#ff9f5a"); } },
    gearclock: (k, t) => { const a = t * .5; for (let n = 0; n < 8; n++) k.round(.5 + Math.cos(a + n * .785) * .56, 28 + Math.sin(a + n * .785) * 9, 2, "#b8562a"); k.round(.5, 28, 9, "#e8743b"); k.round(.5, 28, 7, "#fff4dc"); k.seg(.5, 28, .5, 33, INK, 2); k.seg(.5, 28, .5 + Math.cos(-t) * .3, 28 + Math.sin(-t) * 5, "#d8495a"); },
    switches: (k, t) => { const s = Math.floor(t * .8) % 4, on = [s === 1 || s === 2, s === 2 || s === 3]; k.quad(.06, 16, .94, 40, INK); k.quad(.12, 18, .88, 38, "#dfe9e6"); k.round(.5, 33, 4, on[0] && on[1] ? "#ffe27a" : "#7d8795"); on.forEach((v, n) => { k.quad(.2 + n * .36, 20, .42 + n * .36, 28, "#6f63c9"); k.quad(.24 + n * .36, v ? 24 : 21, .38 + n * .36, v ? 27 : 24, "#fff"); }); },
    triwindow: (k, t) => { const s = .92, h = s * 16 * .866 * 1.118, z = 20; k.shape([[.5 - s / 2 - .06, z - 2], [.5 + s / 2 + .06, z - 2], [.5, z + h + 3]], "#f3b8ea"); k.shape([[.5 - s / 2 + .08, z], [.5 + s / 2 - .08, z], [.5, z + h - 1]], "#1d1548"); [[.4, 23], [.56, 27], [.62, 22]].forEach(([u, y], n) => { if (Math.floor(t * 2 + n) % 4) k.quad(u, y, u + .07, y + 1.5, "#fff"); }); },
    vane: (k, t) => { k.quad(.1, 15, .9, 40, INK); k.quad(.16, 17, .84, 38, "#fff4d2"); k.round(.5, 30, 6, "#5bb8a6"); k.round(.5, 30, 4.5, "#ffffff"); const a = 1.2 + wave(t, 1.7) * .9; k.seg(.5, 30, .5 + Math.cos(a) * .26, 30 + Math.sin(a) * 4, "#d8495a"); [4, 6, 3, 5].forEach((v, n) => k.quad(.24 + n * .14, 18, .34 + n * .14, 18 + v, "#ef6f6c")); }
  };
  const RUG = { venn: k => {
    const ring = (cu, r) => Array.from({ length: 28 }, (_, n) => [cu + Math.cos(n / 28 * 6.283) * r, 1 + Math.sin(n / 28 * 6.283) * r]);
    k.flat(0, [[.05, .05], [1.95, .05], [1.95, 1.95], [.05, 1.95]], "#5a4f9c"); k.flat(0, [[.13, .13], [1.87, .13], [1.87, 1.87], [.13, 1.87]], "#efe9fb");
    k.flat(0, ring(.74, .54), "#8fd3f0"); k.flat(0, ring(1.26, .54), "#ffb3c4");
    const a = Math.acos(.26 / .54), lens = []; for (let n = 0; n <= 10; n++) { const q = -a + 2 * a * n / 10; lens.push([.74 + Math.cos(q) * .54, 1 + Math.sin(q) * .54]); } for (let n = 0; n <= 10; n++) { const q = Math.PI - a + 2 * a * n / 10; lens.push([1.26 + Math.cos(q) * .54, 1 + Math.sin(q) * .54]); } k.flat(0, lens, "#ffd36d"); },
    mossrug: (k, t) => { const blob = (r, q) => Array.from({ length: 26 }, (_, n) => { const a = n / 26 * 6.283, d = r * (1 + Math.sin(a * 5 + q) * .08); return [1 + Math.cos(a) * d, 1 + Math.sin(a) * d]; }); k.flat(0, blob(.95, 0), "#3f8a55"); k.flat(0, blob(.86, 0), "#6bbd6a"); k.flat(0, blob(.5, 2), "#8fd66a"); for (let n = 0; n < 12; n++) { const a = n * 2.4, r = .25 + n % 4 * .16, [x, y] = k.p(1 + Math.cos(a) * r, 1 + Math.sin(a) * r); R((Math.floor(t * 2) + n) % 4 ? "#c8f06a" : "#ffffff", x, y, 2, 1); } } };

  /* 壁と床。n はマスの数 */
  const PAPER = {
    "": (k, m) => { for (let r = 0; r < 6; r++) { k.quad(0, r * 8, 1, r * 8 + 8, ["#d9ab74", "#cf9f68", "#dfb47e"][(r + m * 2) % 3]); k.quad(0, r * 8, 1, r * 8 + 1, "#a97b4a"); } const u = [.3, .7, .5, .15][m % 4]; for (let r = m % 2; r < 6; r += 2) k.quad(u, r * 8 + 1, u + .05, r * 8 + 8, "#b5875a"); k.quad(0, 0, 1, 4, "#8a5a3c"); },
    wavewall: (k, m, t) => { k.quad(0, 0, 1, WALL, "#d8effb"); [["#9cc4ec", 34, 1], ["#7fb0ea", 25, 1.6], ["#4a80cc", 15, 2.3], ["#2f5fb0", 6, 3]].forEach(([q, z, v], r) => { for (let n = 0; n < 4; n++) k.quad(n / 4, 0, (n + 1) / 4 + .01, z + Math.sin((m + n / 4) * 1.8 + t * v * .6 + r) * 3, q); }); },
    sunwall: (k, m) => { ["#fff0c8", "#ffd9a0", "#ffb98a", "#f0959a", "#b886b8", "#7f78b8"].forEach((q, n) => k.quad(0, n * 8, 1, n * 8 + 8.5, q)); if (m === 3) k.round(.5, 12, 8, "#fff6d6"); k.shape([[0, 0], [1, 0], [1, 5 + m % 3 * 2], [0, 5 + (m + 1) % 3 * 2]], "#7fb58a"); },
    brick: (k, m) => { k.quad(0, 0, 1, WALL, "#8a4a3a"); for (let r = 0; r < 8; r++) for (let n = 0; n < 2; n++) { const u = n * .5 + (r % 2 ? .25 : 0), col = ["#c4694a", "#b85d42", "#cf7a55"][(r * 3 + n + m) % 3]; k.quad(u, r * 6 + 1, Math.min(1, u + .44), r * 6 + 5.4, col); if (r % 2 && n) k.quad(0, r * 6 + 1, .19, r * 6 + 5.4, col); } },
    forest: (k, m) => { ["#54727a", "#6f929a", "#90b1b5", "#b9d3d2"].forEach((q, n) => k.quad(0, n * 12, 1, n * 12 + 12, q)); const h = [26, 34, 22, 30][m % 4]; k.quad(.44, 0, .56, 10, "#2f5550"); k.shape([[.05, 7], [.95, 7], [.5, h]], "#3f6f66"); k.shape([[.18, 17], [.82, 17], [.5, h + 6]], "#4b8074"); c.globalAlpha = .35; k.quad(0, 5, 1, 12, "#eef6f4"); c.globalAlpha = 1; },
    skywall: (k, m, t) => { ["#e9f8ff", "#c3e9fb", "#96d5f5", "#72c0ec"].forEach((q, n) => k.quad(0, n * 12, 1, n * 12 + 12, q)); const f = (u, z, w, s) => { const a = (((u + t * s) % 7) + 7) % 7 - m; if (a < 1 && a + w > 0) k.quad(Math.max(0, a), z, Math.min(1, a + w), z + 5, "#ffffff"); }; for (let n = 0; n < 4; n++) { f(n * 1.9, 14 + n * 7 % 22, 1, .1); f(n * 1.9 + .2, 18 + n * 7 % 22, .55, .1); } }
  };
  const tileOf = {
    "": (i, j) => [j % 2 ? "#b98654" : "#c4915e", "#8f6238"], stonetile: (i, j) => [["#b3acb8", "#a59eac", "#beb8c4"][(i * 3 + j * 2) % 3], "#857e90"], icetile: (i, j) => [(i + j) % 2 ? "#cfe9f7" : "#bfdff2", "#ffffff"], sand: (i, j) => [(i + j) % 2 ? "#f3e2ae" : "#f0dca2", "#dcc489"], crystaltile: (i, j) => [["#6a5fc0", "#5a7fd0", "#7a68cc"][(i * 2 + j) % 3], "#a9e6f5"] };
  function drawWall(id, side, k, t) { (PAPER[id] || PAPER[""])(wallKit(side, k), k, t); }
  function drawTile(id, i, j, t) {
    const [col, mark] = (tileOf[id] || tileOf[""])(i, j); poly(col, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]); const [x, y] = P(i + .5, j + .5);
    if (id === "sand") { if ((i * 5 + j * 3) % 4 === 0) R(mark, x - 5, y, 5, 1); if ((i * 7 + j * 5) % 11 === 0) { R("#ff8fa8", x + 3, y + 1, 3, 2); R("#fff", x + 4, y, 1, 1); } }
    else if (id === "crystaltile") { line(mark, ...P(i + .2, j + .25), ...P(i + .2, j + .75), 1); if ((Math.floor(t * 2) + i * 3 + j) % 7 === 0) R("#fff", x, y, 2, 1); }
    else if (id === "stonetile") { line(mark, ...P(i, j), ...P(i + 1, j), 1); line(mark, ...P(i, j), ...P(i, j + 1), 1); if ((i * 5 + j * 3) % 7 === 0) R("#7fae7a", x - 3, y, 4, 1); }
    else if (id === "icetile") { line(mark, ...P(i + .2, j + .3), ...P(i + .2, j + .8), 1); if ((i * 3 + j) % 5 === 0) line("#9cc8e4", ...P(i + .4, j + .5), ...P(i + .8, j + .6), 1); }
    else if (!id) { line(mark, ...P(i, j), ...P(i + 1, j), 1); if ((i + j * 2) % 3 === 0) line(mark, ...P(i, j), ...P(i, j + 1), 1); if ((i * 3 + j) % 5 === 0) R(shade(col, 1.1), x - 5, y, 6, 1); }
    else { R(mark, x - 9, y, 2, 1); R(mark, x + 8, y, 2, 1); R(shade(col, 1.08), x - 3, y - 3, 6, 1); }
  }
  const drawItem = (id, i, j, turn, t) => (ITEMS[id].kind === "rug" ? RUG : ART)[id](kit(i, j, turn), t);

  const leaf = (x, y, r, n) => { const [a, b] = Live.leaf(); x = Math.round(x); y = Math.round(y); disc(x, y, r, a[n % 3]); disc(x - Math.round(r * .3), y - Math.round(r * .35), Math.round(r * .5), b[n % 3]); };
  function hull(t) { // 基地の外がわ。裏山の大きな木の上。空や葉の色は、時間と季節で変わる(live.js)
    const [near, far] = Live.land(), puff = Live.cloud(); Live.sky(t); Live.moon(236, 26); for (let n = 0; n < 3; n++) { const x = (n * 110 + t * (2 + n)) % (W + 80) - 60, y = 14 + n * 17; R(puff, x, y, 36, 6); R(puff, x + 8, y - 4, 18, 4); }
    for (let x = 0; x < W; x += 2) { R(near, x, 128 - Math.sin(x * .025) * 9, 2, 60); R(far, x, 146 - Math.sin(x * .04 + 2) * 6, 2, 40); }
    [[W / 2 - 58, 40, 24], [W / 2 - 24, 20, 22], [W / 2 + 26, 18, 24], [W / 2 + 62, 38, 23]].forEach(([x, y, r], n) => leaf(x + wave(t, .8, n), y, r, n)); R("#5f4236", W / 2 - 12, 160, 24, 30); R("#7a5846", W / 2 - 12, 160, 7, 30); [[14, 162, 24], [44, 178, 22], [W - 14, 160, 25], [W - 46, 178, 22], [2, 132, 16], [W - 2, 130, 17], [78, 190, 20], [W - 80, 190, 20]].forEach(([x, y, r], n) => leaf(x + wave(t, .7, n), y, r, n + 1)); Live.dusk(); Live.yard(t); Live.air(t);
    // 床の厚みと、壁の上のふち
    poly("#a4663c", [P(0, N), P(N, N), P(N, N, -8), P(0, N, -8)]); poly("#7d4a2a", [P(N, N), P(N, 0), P(N, 0, -8), P(N, N, -8)]); for (let n = 1; n < N; n++) { line("#6b4530", ...P(n, N), ...P(n, N, -7), 1); line("#5a3822", ...P(N, n), ...P(N, n, -7), 1); }
    const q = .3; poly("#8a5a3c", [P(-q, -q, WALL + 3), P(N, -q, WALL + 3), P(N, 0, WALL), P(0, 0, WALL)]); poly("#8a5a3c", [P(-q, -q, WALL + 3), P(0, 0, WALL), P(0, N, WALL), P(-q, N, WALL + 3)]);
    edge([P(0, N, -8), P(N, N, -8), P(N, 0, -8), P(N, -q, WALL + 3), P(-q, -q, WALL + 3), P(-q, N, WALL + 3)]); const [fx, fy] = P(0, N, WALL + 3); R(INK, fx, fy - 20, 1, 22); R("#e0564f", fx + 1, fy - 20 + Math.floor(t * 3) % 2, 12, 7); R("#fff6d6", fx + 5, fy - 18 + Math.floor(t * 3) % 2, 3, 3);
  }
  function cockpit(t) { // 大きな窓。いまいる町が見える
    const g = [[2.1, 14], [4.9, 14], [4.9, 43], [2.1, 43]].map(([i, z]) => P(i, 0, z)), f = [[1.95, 11], [5.05, 11], [5.05, 46], [1.95, 46]].map(([i, z]) => P(i, 0, z));
    poly(INK, f); c.save(); c.beginPath(); g.forEach((p, n) => c[n ? "lineTo" : "moveTo"](...p)); c.clip(); const [x, y] = P(3.5, 0, 28); Live.sky(t, x - 40, y - 45, 80, 90);
    R(Live.cloud(), x - 22 + (t * 2) % 40, y - 18, 14, 4); const land = Live.land()[0]; for (let n = -40; n < 40; n += 2) R(land, x + n, y + 10 + n * .5 - Math.sin(n * .1) * 2, 2, 40); c.drawImage(Field.globe(here()), Math.round(x - 13), Math.round(y - 12), 27, 27); c.restore();
    poly("#8a5a3c", [P(3.43, 0, 44), P(3.57, 0, 44), P(3.57, 0, 13), P(3.43, 0, 13)]); poly("#8a5a3c", [P(2, 0, 30), P(5, 0, 30), P(5, 0, 28), P(2, 0, 28)]); edge(f);
  }
  function consoleDesk(t) { // 作戦机。ラジオと、地図と、ランプ
    prism(2.05, .08, 4.95, .7, 0, 11, "#a4663c", "#c4915e"); for (let n = 0; n < 3; n++) { const i = 2.2 + n * .95; poly("#7d4a2a", [P(i, .7, 9), P(i + .75, .7, 9), P(i + .75, .7, 2), P(i, .7, 2)]); poly("#ffd36d", [P(i + .32, .7, 6), P(i + .44, .7, 6), P(i + .44, .7, 5), P(i + .32, .7, 5)]); }
    prism(2.2, .16, 2.95, .5, 11, 20, "#b8433a"); poly("#3a2a30", [P(2.26, .5, 18), P(2.6, .5, 18), P(2.6, .5, 13), P(2.26, .5, 13)]); poly(Math.floor(t * 2) % 2 ? "#ffe9a8" : "#ffd36d", [P(2.68, .5, 18), P(2.88, .5, 18), P(2.88, .5, 15), P(2.68, .5, 15)]); const [ax, ay] = P(2.9, .2, 20); line(INK, ax, ay, ax + 5, ay - 12, 1);
    poly("#fff6e0", [P(3.2, .15, 11.5), P(4.3, .15, 11.5), P(4.3, .62, 11.5), P(3.2, .62, 11.5)]); poly("#8fc48a", [P(3.28, .2, 11.6), P(3.9, .2, 11.6), P(3.9, .56, 11.6), P(3.28, .56, 11.6)]); const [mx, my] = P(4.05, .4, 12); R("#d8495a", mx, my, 2, 2); const [lx, ly] = P(4.7, .35, 11); R("#b08a3a", lx - 3, ly - 2, 7, 3); R("#ffe9a8", lx - 2, ly - 9, 5, 7); glow(lx, ly - 6, 8, "#ffe9a8", .22); R(INK, lx - 2, ly - 10, 5, 1);
  }

  /* 仲間は、あいているマスを気ままに歩く。ときどき家具のところへ行って使う(goal=行き先の家具、use=使っている家具と終わる時刻。使い方は toys.js) */
  const at2 = id => spot().put[id];
  const crew = [["ao", 3, 2], ["mio", 5, 4], ["shin", 1, 2], ["roku", 2, 5]].map(([who, i, j], n) => ({ who, i, j, ti: i, tj: j, from: 0, wait: n * 1.3 })); let clock = 0, guests = [];
  const walkers = () => cur && ROOMS[cur].guests ? [...crew, ...guests] : crew;
  const open = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !isFixed(i, j) && !at(i, j, "floor");
  const spotOf = (p, t) => { const seat = p.use && at2(p.use.id) && Toys.seatAt(p.use.id, at2(p.use.id)); if (seat) return seat; const q = p.from ? Math.min(1, t - p.from) : 0; return P(p.i + (p.ti - p.i) * q + .5, p.j + (p.tj - p.j) * q + .5); }; // 立っている所(絵の座標)
  /* 仲間に触れると、ひとこと話す。セリフは chats.js。触れる所は、人の動きに合わせて動く透明なボタン */
  let talk = null; const said = {};
  const touches = () => walkers().map((p, n) => `<button class="touch ${p.ci === undefined && !cur && Today.asks(p.who) ? "asks" : ""}" ${p.ci === undefined ? `data-talk="${n}"` : `data-act="talk" data-arg="${p.ci}"`} aria-label="${safe(whoIs(p.who).name)}に話しかける"></button>`).join("") + `<div class="chat" aria-live="polite" hidden></div>`;
  function say2(p, text, face) { // 吹き出しを出す
    const box = view.querySelector(".chat"); if (!box) return; const now = performance.now(); talk = { p, at: now, end: now + 4000 + text.length * 110 };
    box.style.setProperty("--who", whoIs(p.who).color); box.innerHTML = `<b>${safe(whoIs(p.who).name)}</b><p>${safe(say(text))}</p>${emote(face)}`; box.hidden = false; bubbleAt(box.parentElement, clock);
  }
  function talkTo(p) {
    const ask = !cur && Today.hail(p.who); if (ask) return say2(p, ...ask); // 今日の任務の声かけ。1回だけ
    const list = CHATS[era][p.who], key = era + p.who, n = said[key] = ((said[key] ?? Math.floor(Math.random() * list.length)) + 1) % list.length, [text, face] = list[n]; say2(p, text, face); if (p.who === "roku") Care.pet(p);
  }
  // 家具のとなりまでの道。次の1マスを返す。もう着いていれば true、行けなければ null
  function toward(p, id) {
    const to = at2(id); if (!to) return null; const cells = cellsOf(id, to), near = (i, j) => cells.some(([a, b]) => Math.abs(a - i) + Math.abs(b - j) === 1), from = { [`${p.i},${p.j}`]: null }, line = [[p.i, p.j]];
    if (near(p.i, p.j)) return true;
    for (const [i, j] of line) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = `${x},${y}`; if (k in from || !open(x, y)) continue; from[k] = [i, j]; if (near(x, y)) { let q = [x, y]; while (from[q.join()] && (from[q.join()][0] !== p.i || from[q.join()][1] !== p.j)) q = from[q.join()]; return q; } line.push([x, y]); }
    return null;
  }
  const taken = (p, id) => crew.some(q => q !== p && (q.goal === id || q.use?.id === id));
  function wish(p) { // つぎに使う家具を選ぶ
    const list = placed("floor").filter(id => !taken(p, id)).flatMap(id => Array(Toys.weight(id)).fill(id)); return list[Math.floor(Math.random() * list.length)];
  }
  function bubbleAt(stage, t) { // 触れる所と吹き出しを、いまの立ち位置に合わせる
    const k = stage.clientWidth / W, box = stage.querySelector(".chat"), all = walkers(); if (!box) return;
    stage.querySelectorAll(".touch").forEach((b, n) => { const [x, y] = spotOf(all[n], t); b.style.left = `${x * k}px`; b.style.top = `${(y - 12) * k}px`; b.style.zIndex = Math.round(y); });
    if (talk && performance.now() > talk.end) { talk = null; box.hidden = true; } if (!talk || box.hidden) return;
    const [x, y] = spotOf(talk.p, t), w = box.offsetWidth, h = box.offsetHeight, left = Math.max(6, Math.min(stage.clientWidth - w - 6, x * k - w / 2)), up = (y - 32) * k - h - 6, below = up < 4;
    box.style.left = `${left}px`; box.style.top = `${below ? (y + 4) * k + 6 : up}px`; box.classList.toggle("below", below); box.style.setProperty("--tail", `${x * k - left}px`);
  }
  function walk(t) {
    if (t < clock) walkers().forEach(p => { p.i = p.ti; p.j = p.tj; p.from = 0; p.wait = Math.random() * 2; if (p.use) p.use.end = t + 5; }); clock = t;
    walkers().forEach(p => {
      if (p.use) { if (at2(p.use.id) && (t < p.use.end || p === talk?.p)) return; p.use = null; p.wait = t + 1; }
      if (!open(p.ti, p.tj)) { const free = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (open(i, j) && !walkers().some(q => q !== p && q.ti === i && q.tj === j)) free.push([i, j]); if (free.length) [p.i, p.j] = [p.ti, p.tj] = free.sort((a, b) => Math.hypot(a[0] - p.ti, a[1] - p.tj) - Math.hypot(b[0] - p.ti, b[1] - p.tj))[0]; p.from = 0; p.wait = t + 1; }
      if (p.from && t - p.from >= 1) { p.i = p.ti; p.j = p.tj; p.from = 0; p.wait = t + (Math.random() < .4 ? 1 + Math.random() * 3 : 0); }
      if (p === talk?.p) { p.wait = t + 1; return; } // 話しているあいだは、立ち止まる
      if (!p.from && t >= p.wait && crew.includes(p)) {
        if (!p.goal && Math.random() < .2) { p.goal = wish(p); p.tries = 0; }
        if (p.goal) {
          const q = toward(p, p.goal); if (q === true) { p.use = { id: p.goal, end: t + Toys.stay(p.goal) }; Toys.begin(p.goal); p.goal = null; return; }
          if (q && !walkers().some(o => o !== p && o.ti === q[0] && o.tj === q[1])) { [p.ti, p.tj] = q; p.from = t; return; }
          if (!q || ++p.tries > 5) p.goal = null; p.wait = t + .4; return;
        }
      }
      if (!p.from && t >= p.wait) { const to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [p.i + a, p.j + b]).filter(([a, b]) => open(a, b) && !walkers().some(q => q !== p && q.ti === a && q.tj === b)); if (!to.length) { p.wait = t + 1; return; } [p.ti, p.tj] = to[Math.floor(Math.random() * to.length)]; p.from = t; }
    });
  }
  function room(ctx, t) {
    Field.draw.use(c = ctx); ox = W / 2; oy = 62; data(); const h = spot(), def = ROOMS[cur], calmT = calm.matches ? 1.5 : t; hull(calmT);
    if (!roomOpen(cur)) return shell(t);
    for (let k = N - 1; k >= 0; k--) { drawWall(h.wall, "L", k, t); drawWall(h.wall, "R", k, t); }
    line("#8f80ae", ...P(0, 0), ...P(0, 0, WALL), 1); def.back(t); placed("wall").forEach(id => Toys.draw(id, t, u => ART[id](wallKit(...h.put[id]), u))); Live.hang(calmT);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) drawTile(h.floor, i, j, t); placed("rug").forEach(id => Toys.draw(id, t, u => drawItem(id, ...h.put[id], u)));
    walk(t);
    const list = [...def.solids(t), ...placed("floor").map(id => { const p = h.put[id], [w, d] = sizeOf(id, p[2]); return { a: [p[0], p[1], p[0] + w, p[1] + d], f: () => { const who = crew.filter(q => q.use?.id === id); who.forEach(q => Toys.seated(q, true)); Toys.draw(id, t, u => drawItem(id, ...p, u)); who.forEach(q => Toys.seated(q, false)); } }; }),
      ...walkers().filter(p => !(p.use && Toys.SEATS[p.use.id])).map(p => { const q = p.from ? Math.min(1, t - p.from) : 0, i = p.i + (p.ti - p.i) * q + .5, j = p.j + (p.tj - p.j) * q + .5, left = p.ti - p.i - p.tj + p.j < 0; return { a: [i - .15, j - .15, i + .15, j + .15], f: () => { const [x, y] = P(i, j), up = p === talk?.p && !calm.matches ? Math.max(0, Math.sin((performance.now() - talk.at) / 55)) * 4 * (performance.now() - talk.at < 340) : 0; if (p.who === "roku") { if (Care.move(x, y - up, t)) return; Care.back(x, y - up); } person(x, y - up, p.who, p.from ? t : 0, null, left); Live.wear(p.who, x, y - up, p.from ? t : 0); } }; })];
    // 奥にある物から順に描く
    while (list.length) { let n = list.findIndex(x => !list.some(y => y !== x && y.a[0] < x.a[2] - .01 && y.a[1] < x.a[3] - .01 && (y.a[2] <= x.a[0] + .01 || y.a[3] <= x.a[1] + .01))); if (n < 0) n = 0; list.splice(n, 1)[0].f(); }
    if (!edit) { crew.filter(p => p.use && p !== talk?.p).forEach(p => Toys.sign(p, t)); Toys.over(t); }
    if (edit?.id && h.put[edit.id]) mark(edit.id, t);
  }
  function shell(t) { // まだ開いていない部屋。骨組みだけの暗い部屋
    for (const [a, b] of [["L", 0], ["R", 0]]) for (let k = 0; k < N; k++) { const w = wallKit(a, k); w.quad(0, 0, 1, WALL, "#5a4234"); w.quad(0, 0, .08, WALL, "#7a5a44"); w.seg(0, 0, 1, WALL, "#6b4e3c", 1); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { poly((i + j) % 2 ? "#4a362a" : "#523c2e", [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]); }
    for (const [i, j] of [[1, 1], [5, 2], [2, 5]]) prism(i + .15, j + .15, i + .85, j + .85, 0, 12, "#7a5a3f");
    const [x, y] = P(3.5, 3.5, 6); disc(x, y, 13, INK); disc(x, y, 12, "#ffd36d"); R(INK, x - 4, y - 2, 9, 7); R(INK, x - 3, y - 6, 2, 4); R(INK, x + 2, y - 6, 2, 4); R(INK, x - 3, y - 7, 7, 2);
  }
  function mark(id, t) { if (Math.floor(t * 3) % 2 && !calm.matches) return; const p = spot().put[id]; if (ITEMS[id].kind === "wall") { const k = wallKit(...p); edge([k.p(0, 2), k.p(1, 2), k.p(1, 46), k.p(0, 46)], "#ffd36d"); } else { const [w, d] = sizeOf(id, p[2]); edge([P(p[0], p[1]), P(p[0] + w, p[1]), P(p[0] + w, p[1] + d), P(p[0], p[1] + d)], "#ffd36d"); } }
  function thumb(ctx, id, kind, t) { // 品物ひとつの絵(80×72)
    Field.draw.use(c = ctx); R("#d9e8f6", 0, 0, 80, 72); ox = 40;
    if (kind === "paper" || kind === "tile") { oy = kind === "paper" ? 50 : 34; data(); const h = spot(); for (let k = 1; k >= 0; k--) { drawWall(kind === "paper" ? id : h.wall, "L", k, t); drawWall(kind === "paper" ? id : h.wall, "R", k, t); } for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) drawTile(kind === "tile" ? id : h.floor, i, j, t); return; }
    if (kind === "wall") { oy = 62; ox = 32; const k = wallKit("R", 0); drawWall("", "R", 0, t); return ART[id](k, t); }
    const { w = 1, h = 1 } = ITEMS[id]; ox = 40 - (w - h) * 8; oy = 64 - (w + h) * 8; const m = (w + h) * 8; glow(40, 64 - m / 2, 0, "#fff", 0); poly("#bcd2e8", [P(0, 0), P(w, 0), P(w, h), P(0, h)]); drawItem(id, 0, 0, 0, t);
  }
  function shopFront(ctx, ci, t) { // お店の絵(320×100)
    Field.draw.use(c = ctx); const p = PLANETS[ci].pal, list = SHOPS[ci].items.filter(x => x.kind === "floor" && !x.w).slice(0, 4);
    p.sky.forEach((s, n) => R(s, 0, n * 16, 320, 16)); R(p.ground, 0, 62, 320, 38); R(p.ground2, 0, 84, 320, 16);
    R(INK, 46, 12, 228, 70); R("#f4ead8", 48, 14, 224, 66); R(shade(p.side, .9), 54, 34, 212, 40); R(shade(p.side, .7), 54, 34, 212, 4);
    for (let n = 0; n < 14; n++) { const col = n % 2 ? "#fff8e6" : p.a, x = 41 + n * 17; R(col, x, 10, 17, 16); disc(x + 8, 26, 8, col); R(INK, x, 9, 17, 1); }
    list.forEach((x, n) => { ox = list.length > 3 ? [76, 114, 210, 246][n] : [82, 236, 114][n]; oy = 58; drawItem(x.id, 0, 0, 0, t + n); }); R(INK, 52, 73, 216, 14); R(p.b, 53, 74, 214, 4); R("#a8724a", 53, 78, 214, 8);
    const [mx, my] = Mobs.cell(SHOPS[ci].talk[0].slice(1)), keeper = sprite("mob-shop"); if (keeper.width) c.drawImage(keeper, mx * 64, my * 58 + 1, 64, 52, 128, 22, 64, 52); R(INK, 52, 73, 216, 1); person(112, 97, "ao", 0, p); person(134, 96, "shin", 0, p); person(192, 97, "mio", 0, p, true); person(216, 97, "roku", t * .2, p, true);
    Field.draw.deco(p.deco, 22, 78, p); Field.draw.deco(p.deco, 298, 84, p);
  }

  /* ===== 画面 ===== */
  let edit = null; // もようがえ中は { id, turn }
  const pct = (x, y) => `left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%`;
  const pic = (id, kind) => `<canvas width="80" height="72" data-anim="item" data-item="${id}" data-kind="${kind}" aria-hidden="true"></canvas>`;
  const owned = () => [...STARTER, ...GOODS.filter(x => data().own.includes(x.id)), ...EXTRA.filter(x => x.got())];
  const LINES = () => {
    const h = data(), n = h.own.length, can = GOODS.some((x, k) => !h.own.includes(x.id) && x.price <= coins() && (!x.goal || chapterDone(SHOPS.findIndex(s => s.items.includes(x))))), stored = GOODS.some(x => h.own.includes(x.id) && ["floor", "wall", "rug"].includes(x.kind) && whereIs(x.id) < 0), fresh = ROOMS.findIndex((_, k) => isNew(k));
    if (fresh > 0) return ["ao", `基地に新しい部屋「${ROOMS[fresh].name}」ができてる！ 上のボタンから、見に行こう！`, "smile"];
    const now = Live.line(id => whereIs(id) >= 0); if (now) return now; // 季節の品物が届いたとき
    if (stored) return ["roku", "まだ箱に入ったままの品物がありますも。「もようがえ」で飾りましょうも。"];
    if (!state.done.length) return ["mio", "ここが秘密基地だよ。困りごとを1つ解決するたびに、100コイン。買った物を飾って、好きな基地に育てていこう。", "smile"];
    if (can) return ["ao", `コインが${coins().toLocaleString("ja-JP")}枚！ 町のお店に、行ってみよう！`, "smile"];
    if (n >= GOODS.length) return ["roku", "お店の品物が、ぜんぶそろいましたも！ 世界一ゆかいな基地ですも。"];
    return n ? ["mio", "ずいぶん{name}らしい基地になってきたね。次の任務で、またコインをためよう。", "smile"] : ["mio", "もう1つ困りごとを解決すれば、次の買い物ができるよ。"];
  };
  /* 部屋の切り替え */
  const isNew = k => k > 0 && roomOpen(k) && !(data().seen || []).includes(k);
  const roomTabs = () => `<div class="room-tabs" role="group" aria-label="秘密基地の部屋">${ROOMS.map((q, k) => `<button data-room="${k}" class="${k === cur ? "active" : ""} ${roomOpen(k) ? "" : "locked"}" ${k === cur ? 'aria-current="true"' : ""}>${roomOpen(k) ? "" : `<i aria-hidden="true"></i><span class="sr">まだ開いていない部屋、</span>`}${q.name}${isNew(k) ? "<em>NEW</em>" : ""}</button>`).join("")}</div>`;
  const stageOf = inner => `<div class="stage ship ${edit ? "editing" : ""}"><canvas width="${W}" height="${H}" data-anim="room" role="img" aria-label="${ROOMS[cur].name}の様子"></canvas>${inner}${edit || !roomOpen(cur) ? "" : Toys.pokes() + touches()}</div>`;
  function lockedPanel(k) {
    const q = ROOMS[k], c = COURSES[q.course], n = doneIn(q.course), all = totalLessons(q.course);
    return `<section class="win"><h2 class="win-head">${q.name}<span class="tag">まだ開いていない</span></h2><div class="win-body"><div class="talks">${talkRow(q.promise)}</div><p class="room-need"><b>${c.name}の任務をぜんぶ解決すると、この部屋が開きます。</b></p>${c.ready ? `<div class="gauge"><span style="width:${n / all * 100}%"></span><b>${c.name} ${n}/${all}</b></div><button class="btn wide" data-course="${q.course}">${c.name}の冒険に出る</button>` : `<p class="note">${c.name}は準備中です。公開されたら、挑戦できるようになります。</p>`}</div></section>`;
  }
  function homeTemplate() {
    const h = data(), ci = here();
    if (cur) {
      const q = ROOMS[cur]; if (!roomOpen(cur)) return `<h1 class="sr">${q.name}</h1>${roomTabs()}<div class="split">${stageOf("")}${lockedPanel(cur)}</div>`;
      if (params.page) return `<h1 class="sr">${q.name}</h1>${q.page(params.page)}`;
      if (!edit) return `<h1 class="sr">${q.name}</h1>${roomTabs()}<div class="split">${stageOf("")}<section class="win"><h2 class="win-head">${q.name}<span class="tag">${yen(coins())}</span></h2><div class="win-body">${q.panel()}<button class="btn sub wide" data-home="edit">この部屋をもようがえする</button></div></section></div>`;
    }
    if (params.page === "care") return Care.page(); if (params.page === "today") return Today.page();
    const stage = stageOf(`${edit ? spots() : `<button class="cockpit" style="${pct(...[W / 2 + 56, 66])}" data-nav="map"><span>地図へ</span></button>`}`);
    if (edit) return `<h1 class="sr">${ROOMS[cur].name}のもようがえ</h1><div class="split">${stage}${editPanel()}</div>`;
    return `<h1 class="sr">秘密基地 ORBIT</h1>${roomTabs()}<div class="split">${stage}<section class="win"><h2 class="win-head">秘密基地 ORBIT<span class="tag">${yen(coins())}</span></h2><div class="win-body"><div class="talks">${talkRow(LINES())}</div><button class="btn wide" data-nav="map">地図をひらいて出かける</button>${Today.button()}<button class="btn sub wide" data-home="edit">もようがえをする</button>${Care.button()}${Live.toggle()}<button class="btn sub wide" data-nav="course">科目をえらぶ<small>いまは${course().name}</small></button><button class="btn sub wide" data-shop="${ci}">${PLANETS[ci].name}の町のお店「${SHOPS[ci].name}」</button>
    <div class="gauge"><span style="width:${h.own.length / GOODS.length * 100}%"></span><b>集めた品物 ${h.own.length}/${GOODS.length}</b></div><details class="how"><summary>コインのもらい方</summary><ul><li>任務を初めて解決すると ${yen(10 * COIN_PER_XP)}</li><li>町の任務をぜんぶ解決すると、さらに ${yen(SHARD)}</li><li>解決ずみの任務を別の日に復習すると ${yen(REVIEW)}（1日${REVIEW_MAX}つまで）</li><li>銀と金の王冠は、1つ ${yen(Crown.COIN)}</li><li>町の王冠がそろうと、銀の町で ${yen(Crown.TOWN[2])}、金の町で ${yen(Crown.TOWN[3])}</li><li>町のボスに初めて勝つと ${yen(Boss.WIN)}。理解度がぜんぶ◎なら、さらに ${yen(Boss.FULL)}</li><li>再襲来のナゼナシを追いはらうと、町と解き方ごとに ${yen(Raid.WIN)}。ノーミスなら、さらに ${yen(Raid.CLEAN)}</li><li>「今日の襲来」を追いはらうと ${yen(Raid.DAY)}（1日1回）</li><li>「今日の任務」を達成すると、1つ ${yen(Today.COIN)}（1日3つ）</li></ul><p>買い物をしても、XPと階級は減りません。</p></details></div></section></div>`;
  }
  function spots() { // もようがえ中にタップできるマス
    const id = edit.id, kind = id && ITEMS[id].kind, out = [], h = data();
    const name = who => ITEMS[who].name;
    if (kind !== "wall") for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const who = at(i, j, "floor") || at(i, j, "rug"), target = kind ? at(i, j, kind) : who, ok = id && (!target || target === id) && anchor(id, i, j, edit.turn);
      if (!ok && !who) continue;
      out.push(`<button class="spot ${ok ? "ok" : ""}" style="${pct(W / 2 + (i - j) * 16, 62 + (i + j + 1) * 8)}" data-cell="${i},${j}" aria-label="奥から${i + j + 1}列目、左から${i - Math.max(0, i + j - N + 1) + 1}番目${who ? "、" + name(who) : ""}${ok ? "に置く" : "を選ぶ"}"></button>`);
    }
    for (const side of ["L", "R"]) for (let k = 0; k < N; k++) {
      const who = onWall(side, k), ok = kind === "wall" && wallFree(id, side, k); if (!who && !ok) continue; const x = W / 2 + (side === "L" ? -1 : 1) * (k + .5) * 16;
      out.push(`<button class="spot wall ${side} ${ok ? "ok" : ""}" style="${pct(x, 62 + k * 8 + 4 - WALL / 2)}" data-wall="${side},${k}" aria-label="${side === "L" ? "左" : "右"}の壁、角から${k + 1}番目${who ? "、" + name(who) : ""}${ok ? "に飾る" : "を選ぶ"}"></button>`);
    }
    return out.join("");
  }
  function editPanel() {
    data(); const h = spot(), x = edit.id && ITEMS[edit.id], on = x && h.put[x.id];
    const cell = (it, active, tag) => `<button class="goods ${active ? "active" : ""}" data-take="${it.id}" data-kind="${it.kind}" aria-pressed="${active}">${pic(it.id, it.kind)}<b>${it.name}</b><small>${tag}</small></button>`;
    const things = owned().filter(i => !["paper", "tile"].includes(i.kind)), skins = kind => [BASIC[kind], ...owned().filter(i => i.kind === kind)];
    return `<section class="win"><h2 class="win-head">もようがえ<button class="btn done-edit" data-home="done">できた！</button></h2><div class="win-body"><p class="edit-help" aria-live="polite">${x ? `<b>${x.name}</b>　${on ? "光っているますをタップすると動かせます。" : `光っている${x.kind === "wall" ? "壁" : "ますも"}をタップして置こう。`}` : "品物をえらぶか、秘密基地の家具をタップしよう。"}</p>
    ${x ? `<div class="row">${x.kind === "floor" || x.kind === "rug" ? `<button class="btn sub" data-home="turn">向きを変える</button>` : ""}${on ? `<button class="btn sub" data-home="store">しまう</button>` : ""}<button class="btn sub" data-home="clear">選ぶのをやめる</button></div>` : ""}
    <h3>家具と飾り</h3><div class="goods-grid">${things.map(i => cell(i, i.id === edit.id, h.put[i.id] ? "飾っている" : whereIs(i.id) >= 0 ? `${ROOMS[whereIs(i.id)].name}にある` : "しまってある")).join("")}</div>
    ${["paper", "tile"].map(kind => `<h3>${kind === "paper" ? "壁" : "床"}</h3><div class="goods-grid">${skins(kind).map(i => cell(i, h[slotOf(kind)] === i.id, h[slotOf(kind)] === i.id ? "使っている" : "使う")).join("")}</div>`).join("")}</div></section>`;
  }
  function shopTemplate() {
    const ci = params.ci, s = SHOPS[ci], h = data(), have = coins();
    return `<div class="page shop"><h1 class="sr">${s.name}</h1><div class="shop-top"><button class="btn sub" data-nav="planet">町にもどる</button><button class="btn sub" data-nav="home">秘密基地にもどる</button><p class="purse">持っているコイン<b>${have.toLocaleString("ja-JP")}</b></p></div>
    <div class="shop-tabs">${planetsOf(courseOf(ci)).map(n => `<button data-shop="${n}" class="${n === ci ? "active" : ""}" ${n === ci ? 'aria-current="true"' : ""}>${SHOPS[n].name}</button>`).join("")}</div>
    <section class="win"><h2 class="win-head">${PLANETS[ci].name}の町のお店「${s.name}」<span class="tag">${s.items.filter(x => h.own.includes(x.id)).length}/${s.items.length} 購入ずみ</span></h2><canvas class="shop-front" width="320" height="100" data-anim="shop" aria-hidden="true"></canvas><div class="win-body"><div class="talks">${talkRow(params.say || s.talk)}</div>
    <ul class="shelf">${s.items.map(x => { const own = h.own.includes(x.id), locked = x.goal && !chapterDone(ci), short = x.price - have; return `<li class="${own ? "own" : ""} ${locked ? "locked" : ""}">${pic(x.id, x.kind)}<div><h3>${x.name}${x.goal ? `<span class="rare">限定品</span>` : ""}</h3><p>${x.text}</p><small>${KIND[x.kind]}${(x.w || 1) * (x.h || 1) > 1 ? `・${(x.w || 1) * (x.h || 1)}ますも` : ""}</small></div>${own ? `<button class="btn sub" data-place="${x.id}">秘密基地で飾る</button>` : locked ? `<button class="btn" disabled>任務をぜんぶ解決すると買える</button>` : `<button class="btn" data-buy="${x.id}" ${short > 0 ? "disabled" : ""}>${short > 0 ? `${yen(x.price)}（あと${short.toLocaleString("ja-JP")}）` : `${yen(x.price)}で買う`}</button>`}</li>`; }).join("")}</ul></div></section></div>`;
  }
  const THANKS = [["roku", "お買い上げですも！ タンタが、そっと運びますも。……あ、だいじょうぶ、落としてませんも。"], ["mio", "いい買い物だね。どこに飾るか、考えるのも楽しいよ。", "smile"], ["ao", "やった！ {me}たちの基地に、大事に運ぶね！", "smile"]];

  function startEdit(id) { edit = { id: null, turn: 0 }; if (id) take(id, ITEMS[id].kind); }
  function take(id, kind) { data(); const h = spot(); if (kind === "paper" || kind === "tile") { h[slotOf(kind)] = id; edit.id = null; save(); } else { edit.id = edit.id === id ? null : id; edit.turn = h.put[id]?.[2] || 0; } }
  function refresh(sel) { talk = null; const top = view.scrollTop; render(); view.scrollTop = top; const el = sel && view.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  /* ボタンの操作。受け取ったら true を返す */
  function click(d) {
    const h = data(); if (Live.click(d) || Care.click(d) || Today.click(d)) return true; if (d.poke) { Toys.poke(d.poke); return true; }
    if (d.room !== undefined) { go("home", { room: Number(d.room) }).then(() => view.querySelector(`[data-room="${d.room}"]`)?.focus({ preventScroll: true })); return true; }
    if (d.talk !== undefined) { talkTo(walkers()[d.talk]); return true; }
    if (d.act && cur && roomOpen(cur) && ROOMS[cur].click) { ROOMS[cur].click(d.act, d.arg); return true; }
    if (d.shop !== undefined) { go("shop", { ci: Number(d.shop) }); return true; }
    if (d.buy) {
      const x = GOODS.find(g => g.id === d.buy), ci = SHOPS.findIndex(s => s.items.includes(x)); if (!x || h.own.includes(x.id) || x.price > coins() || (x.goal && !chapterDone(ci))) return true;
      h.own.push(x.id); save(); Sound.se("buy"); params.say = THANKS[h.own.length % 3]; refresh(`[data-place="${x.id}"]`); showToast(`${x.name}を買いました！`); return true;
    }
    if (d.place) { startEdit(d.place); go("home", { keep: true, room: cur }); return true; }
    if (d.home === "edit") { startEdit(); refresh("[data-home=done]"); view.scrollTop = 0; return true; }
    if (d.home === "done") { edit = null; refresh("[data-home=edit]"); view.scrollTop = 0; return true; }
    if (!edit) return false;
    if (d.take !== undefined) { take(d.take, d.kind); refresh(`[data-take="${d.take}"][data-kind="${d.kind}"]`); if (edit.id && view.querySelector(".ship").getBoundingClientRect().bottom < view.getBoundingClientRect().top + 120) view.scrollTop = 0; return true; }
    if (d.home === "clear") { edit.id = null; refresh("[data-home=done]"); return true; }
    if (d.home === "store") { putAt(edit.id); refresh("[data-home=clear]"); return true; }
    if (d.home === "turn") {
      const p = spot().put[edit.id], turn = edit.turn ? 0 : 1; if (p) { const to = anchor(edit.id, p[0], p[1], turn); if (!to) { showToast("ここでは向きを変えられません。広い場所に動かしてみよう。"); return true; } putAt(edit.id, to); }
      edit.turn = turn; refresh("[data-home=turn]"); return true;
    }
    if (d.cell || d.wall) {
      const before = JSON.stringify(spot().put);
      const [a, b] = (d.cell || d.wall).split(","), id = edit.id, kind = id && ITEMS[id].kind, sel = d.cell ? `[data-cell="${d.cell}"]` : `[data-wall="${d.wall}"]`;
      if (d.wall) { if (kind === "wall" && wallFree(id, a, Number(b))) putAt(id, [a, Number(b)]); else edit.id = onWall(a, Number(b)) || null; }
      else { const i = Number(a), j = Number(b), other = kind && at(i, j, kind), to = id && kind !== "wall" && (!other || other === id) && anchor(id, i, j, edit.turn); if (to) putAt(id, to); else { const who = at(i, j, "floor") || at(i, j, "rug"); if (who) { edit.id = who; edit.turn = spot().put[who][2] || 0; } } }
      Sound.se(JSON.stringify(spot().put) === before ? "tap" : "put"); refresh(sel); return true;
    }
    return false;
  }
  function enter(name, p) { // ほかの画面に移ったら、もようがえと、おしゃべりを終える
    talk = null;
    if (!(name === "home" && p.keep)) edit = null; if (name !== "home") return;
    data(); cur = ROOMS[p.room] ? p.room : 0; const h = state.home; Live.visit(); Toys.enter(); crew.forEach(q => { q.goal = q.use = null; });
    if (cur && roomOpen(cur)) { if (!(h.seen ||= []).includes(cur)) { h.seen.push(cur); save(); } ROOMS[cur].enter?.(p); }
  }
  /* rooms.js から部屋を足す */
  const addRoom = q => ROOMS.push({ fixed: [], shut: { L: [], R: [] }, back: () => {}, solids: () => [], ...q });
  function addItems(items, art) { items.forEach(x => { EXTRA.push(x); ITEMS[x.id] = x; }); Object.assign(ART, art); }
  const roomFor = k => ROOMS.findIndex(q => q.course === k); // 科目 k で開く部屋
  const setGuests = who => { guests = who.map(([w, ci], n) => ({ who: w, ci, i: 1 + n * 2, j: 4, ti: 1 + n * 2, tj: 4, from: 0, wait: n })); };
  const tools = { N, INK, P, poly, prism, kit, wallKit, wave, glow, edge, ctx: () => c };
  function paint(x, kind, t) { const g = x.getContext("2d"); if (kind === "care") { Field.draw.use(c = g); Care.paint(g, t); } else if (kind === "room") { room(g, t); bubbleAt(x.parentElement, t); } else if (kind === "shop") shopFront(g, params.ci, t); else if (kind === "item") thumb(g, x.dataset.item, x.dataset.kind, t); else if (kind === "art") { Field.draw.use(c = g); ox = Number(x.dataset.ox); oy = Number(x.dataset.oy); g.clearRect(0, 0, x.width, x.height); ROOMS[cur].art(x.dataset.art, t, g); } else return false; return true; }
  // toys.js と care.js から使う入り口
  const crewApi = { room: () => cur, put: () => spot().put, size: sizeOf, spotOf, send: (who, id) => { const p = crew.find(q => q.who === who); if (p && !taken(p, id) && p.use?.id !== id) { p.use = null; p.goal = id; p.tries = 0; } }, speak: (who, text, face) => say2(crew.find(p => p.who === who), text, face) };
  return { crew: crewApi, addRoom, addItems, roomFor, setGuests, tools, refresh, data, items: ITEMS, shopOf: ci => ci, homeTemplate, shopTemplate, click, enter, paint, reward, bonus, coins, yen };
})();
