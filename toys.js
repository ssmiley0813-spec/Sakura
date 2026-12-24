/* 秘密基地の家具で遊ぶ。家具に触るとしかけが動き、仲間がひとこと話す。仲間は、置いてある家具を自分からも使う。
   しかけを足すとき: POKE に、品物の id で1行書く。 [動き, 音, 話す人, セリフ, 表情]  動き: hop(はねる) shake(ゆれる) run(早回し) と、PUFF にある粒の名前を、空白で並べる
     セリフは文字か、文字を返す関数。書いていない品物は、はねて、買ったときの説明(text)を話す。
   仲間の使い方は SEATS。pose: sit(すわる) sleep(ねる) in(うしろに入る) hide(中にかくれる)。ここにない家具は、となりに立って眺める。
   何も保存しない。部屋の中を歩く計算と、触れる所の位置合わせは home.js にある。 */
const Toys = (() => {
  const { INK, P, wave, glow, ctx } = Home.tools, { R, disc } = Field.draw, W = 272, H = 184, PX = 16;
  const roll = n => Math.floor(Math.random() * n), now = () => performance.now() / 1000;
  const clock = () => { const d = Live.clock(); return `${d.getHours()}時${d.getMinutes() ? d.getMinutes() + "分" : "ちょうど"}`; };

  const POKE = {
    // もとからある物
    bunk: ["shake", "boing", "ao", "ちょっとだけ、横になろうかな。……5分だけ。ほんとに5分だけ。"], toolbox: ["shake spark", "clank", "mio", "いちばん下の段は、あけないでね。……なにが入ってるか、私も知らないんだ。", "serious"], table: ["hop crumb", "pop", "roku", "クッキーのかけら、発見ですも。……もう、ありませんも。", "smile"],
    radio: ["note", "tune", "roku", () => { const s = Sound.radio(); return s ? `ラジオの曲を変えましたも。いまの曲は「${s}」ですも。` : "BGMが切れてますも。上の♪のボタンで、つけられますも。"; }, "smile"],
    // 数学Ⅰの町
    gearclock: ["run", "clank", "shin", () => `いま、${clock()}。歯車は、休まず回ってる。えらいと思う。`], teapot: ["steam run", "puff", "mio", "お茶がわいたよ。熱いから、3回ふーってしてから飲んでね。", "smile"], blockshelf: ["shake", "clank", "shin", "x² は x² の段、x は x の段。まぜると……気になって、ねむれない。", "serious"], stove: ["ember run", "puff", "roku", "ぽかぽかですも。このまま、とけてもいいですも。", "smile"], robot: ["hop spark run", "beep", "ao", "手をふったら、ふり返してくれた！ ……いまの、ふり返したよね？", "smile"],
    mistlamp: ["light", "light", "mio", "霧の町の明かりだよ。暗いところほど、やさしく見えるね。"], pine: ["shake leaf", "rustle", "roku", "森のにおいがしますも。くんくん……くしゅんですも！", "shock"], switches: ["spark", "light", "shin", "両方入ると、明かりがつく。片方だけだと、つかない。これが「かつ」。"], venn: ["heart", "pop", "ao", "円が重なってる所に立つと、なんだか得した気分。", "smile"], lighthouse: ["light", "light", "ao", "小さいけど、ちゃんと光るんだ。ここから船が見えたら、どうしよう。", "smile"],
    palm: ["shake leaf", "rustle", "roku", "ゆらすと、実が落ちてくる……と聞きましたも。落ちてきませんも。", "serious"], hoop: ["ball", "boing", "ao", () => roll(3) ? "入った！ 投げた角度が、よかったんだな。" : "おしい！ もうちょっと、上に投げればよかった。"], sofa: ["shake", "boing", "roku", "ぼふーん、って言いましたも。いい声のソファですも。", "smile"], fountain: ["drop run", "water", "mio", "水の通り道、ちゃんと放物線になってるよ。横から見ると、よくわかるんだ。", "smile"], cannon: ["paper hop", "boom", "ao", "発射！ ……出たのは、紙ふぶきだけ。そうじは、あとで。", "shock"],
    crystal: ["light", "light", "shin", "光が中で何度もはね返って、外に出てくる。迷路みたいだ。"], triwindow: ["star", "twinkle", "mio", "三つの角が、ぜんぶ60°。どこから見ても、いい形だよね。"], stairshelf: ["shake", "clank", "shin", "30°、60°、90°。3まい足すと180°。……毎日たしかめてる。", "smile"], tent: ["shake", "rustle", "ao", "家の中でキャンプ！ 雨の心配がない。天才だと思う。", "smile"], pyramid: ["star hop", "twinkle", "shin", "ういてる。糸は、ない。下も見た。……やっぱり、ない。", "shock"],
    cactus: ["shake", "pop", "roku", "いたっ、ですも！ ……さわってませんも。気持ちの話ですも。", "shock"], vane: ["run", "tick", "shin", "風、よわめ。気温、ふつう。きょうは、ふつうの日だ。いい日だと思う。"], equalizer: ["note run", "tune", "ao", "体が勝手に動く！ タンタも、おしりがゆれてるよ！", "smile"], boxbed: ["shake", "boing", "mio", "毛布の線が中央値だよ。まん中でねると、よくねむれる……気がする。", "smile"], hologram: ["star run", "twinkle", "ao", "5つの町が、くるくる回ってる。また行きたくなってきた。", "smile"],
    // 数学A
    stonelamp: ["light", "light", "mio", "石は冷たいのに、明かりはあたたかい。いい組み合わせだね。"], ballamp: ["light", "light", "roku", "まんまるですも。タンタと、いい勝負ですも。", "smile"], dicestool: ["hop", "roll", "shin", () => { const n = 1 + roll(6); return n === 1 ? "1が出た。……いすに戻るときも、1が上。" : `${n}が出た。確率は、6分の1。どの目でも、6分の1。`; }], bunting: ["shake paper", "rustle", "ao", "3色ならぶと、それだけでお祭りみたい！", "smile"], gacha: ["marble shake", "roll", "roku", () => `${["赤い", "青い", "黄色い", "みどりの", "とうめいな"][roll(5)]}ビー玉が出ましたも。はずれなしですも！`, "smile"],
    manju: ["hop", "pop", "roku", "見てるだけですも。……ひとつ、へってますも？ 風ですも。", "serious"], fivelamp: ["spark", "light", "shin", () => { const n = roll(32), b = [16, 8, 4, 2, 1].filter(v => n & v); return n ? `ついた明かりを足すと、${n}。${b.length > 1 ? b.join("たす") + "だ。" : "1つだけだから、すぐわかる。"}` : "ぜんぶ消えると、0。0も、ちゃんと数だ。"; }], bells: ["shake", "bell", "ao", "ゴーン！ ……カーン！ となりの町まで聞こえたかな。", "smile"], youkan: ["hop", "pop", "mio", "きれいに切り分けるコツは、先に人数を数えること。……タンタは、2人分ね。"], cuckoo: ["run note", "cuckoo", "roku", () => `ぽっぽー！ いま、${clock()}ですも。はとさん、おつかれさまですも。`, "smile"],
    // 数学Ⅱ
    pendulum: ["run", "tick", "shin", "行って、もどる。行って、もどる。……見てると、ねむくなる。"], anchor: ["shake", "clank", "ao", "これがあれば、基地が風で飛ばされない！ ……飛ぶことが、あるのかな。", "serious"], porthole: ["drop", "water", "mio", "のぞくと海が見えるんだ。しくみは、ひみつ。私にも、ひみつ。", "smile"], treasure: ["coin hop", "coin", "ao", "金貨ざくざく！ ……と思ったら、チョコだった。もっといい！", "smile"], mosschair: ["leaf", "rustle", "roku", "ふかふかですも。おしりに、葉っぱがつきますも。", "smile"], mossrug: ["leaf", "rustle", "mio", "くつをぬいで歩くと、気持ちいいよ。", "smile"], mosslamp: ["light", "light", "roku", "こけが光ってますも。昼も夜も、がんばりやさんですも。"], horse: ["shake note", "tune", "ao", "回らない木馬。でも、心の中では、全力で走ってる。", "smile"], miniwheel: ["run note", "tune", "shin", "いちばん高い所は、中心の高さに、半径を足した高さ。……ちょっとこわい。", "serious"], snowman: ["snow hop", "puff", "mio", "あきらは、部屋の中でもとけないんだ。根性だって、本人が。"], kotatsu: ["hop", "puff", "roku", "出られませんも。これは、わなですも。しあわせな、わなですも。", "smile"],
    // 数学B
    domino: ["run", "roll", "ao", "1枚たおすと、ぜんぶたおれる！ 最初の1枚が、だいじなんだ。", "smile"], stepshelf: ["hop", "clank", "shin", "1段ごとに、同じ高さずつ上がる。何段目でも、高さが言える。"], balltower: ["shake star", "roll", "roku", "下から9個、4個、1個で、14個ですも。……ぜんぶ数えましたも！", "smile"], fruit: ["hop star", "pop", "mio", "金色の実は、ひと月に1つだけ味見していいの。今月は……もう、だれか食べたね。", "serious"], bellwall: ["star", "twinkle", "shin", "まん中が高くて、はしが低い。いろんなものが、この山の形になる。"], stump: ["hop", "drum", "ao", "年輪を数えたら、いくつまでいったか忘れた。木のほうが、年上だ。"], bike: ["run shake", "ring", "mio", "チリンチリン。基地の中では、おして歩いてね。", "smile"], townmodel: ["star run", "twinkle", "ao", "町が、すこしずつ大きくなってる。……見てないときに、だけど。", "shock"],
    // 季節の品物(live.js)
    seasonxmas: ["star light", "bells2", "mio", "メリークリスマス。明かりを消して見ると、もっときれいだよ。", "smile"], seasonnewyear: ["hop", "drum", "roku", "みかんが上、もちが下ですも。タンタは、どっちも担当できますも。", "smile"], seasonsetsubun: ["bean", "roll", "shin", "鬼は外。福は内。……豆は、ほうきで、まん中へ。", "smile"], seasonhina: ["petal", "twinkle", "mio", "2人とも、いい顔してるね。となりに、お茶を置いておこうか。", "smile"], seasonkoi: ["run paper", "rustle", "ao", "元気に泳いでる！ 部屋の中なのに、どこから風が来てるんだろう。"], seasontana: ["shake star", "rustle", "shin", "「おやつ」と書いた短冊、字が丸い。……だれのかは、言わないでおく。", "smile"], seasonmatsuri: ["snow shake", "puff", "ao", "しゃりしゃりしゃり……。いそいで食べると、頭がキーン！", "shock"], seasontsukimi: ["hop", "pop", "roku", "1個くらい、わかりませんも。……13個になると、三角が、くずれますも。", "shock"], seasonhallo: ["light", "light", "mio", "おかしをくれないと……お茶をいれちゃうよ。", "smile"]
  };
  // 部屋にはじめからあって、品物ではない物。box=触れる所 [左, 上, 幅, 高さ](絵の座標)
  const FIXED = [
    [{ id: "radio", name: "ラジオ", at: [172, 74], box: [160, 58, 24, 24] }, { id: "desklamp", name: "机のランプ", at: [205, 88], box: [197, 80, 18, 24] }],
    [{ id: "scope", name: "望遠鏡", at: [136, 60], box: [122, 40, 32, 34] }], [], [], []
  ];
  POKE.desklamp = ["light", "light", "shin", () => dark ? "暗くなった。……ぼくは、こわくない。ぜんぜん。" : "ついた。……べつに、待ってたわけじゃない。", "serious"];
  const LAMPS = { desklamp: 24, mistlamp: 34, lighthouse: 30, crystal: 28, stonelamp: 30, ballamp: 38, mosslamp: 30, stove: 24, hologram: 24, seasonxmas: 34, seasonhallo: 30, fivelamp: 20, equalizer: 18, pyramid: 20, radio: 12 };

  /* ===== 粒 ===== [色, 数, 横の速さ, 上への速さ, 重さ, 秒, 形] */
  const PUFF = {
    note: [["#4a3a6a", "#d8495a", "#2f6fc0"], 5, 14, 26, 0, 1.6, "note"], heart: [["#ff6f91", "#ff9fb8"], 6, 16, 26, 0, 1.4, "heart"], steam: [["#ffffff", "#eef4fa"], 10, 8, 20, 0, 1.5, "puff"], star: [["#ffe27a", "#ffffff", "#8fe8ff"], 10, 28, 30, 20, 1.2, "star"], spark: [["#ffd36d", "#ffffff"], 8, 34, 34, 60, .8, 2],
    leaf: [["#5bb070", "#8fd66a", "#3a8f5a"], 9, 24, 22, 40, 1.4, 2], petal: [["#ff9fb8", "#ffd3de"], 10, 22, 22, 26, 1.7, 2], drop: [["#8fe8ff", "#ffffff"], 12, 30, 46, 110, 1, 2], snow: [["#ffffff", "#dff0fb"], 14, 30, 40, 60, 1.3, 2], paper: [["#ff6b6b", "#ffd36d", "#8fe8ff", "#8ff0a4"], 20, 46, 66, 70, 1.8, 2], ember: [["#ff8a3d", "#ffd36d"], 9, 14, 30, 0, 1.2, 2],
    coin: [["#ffd36d", "#ffb83a"], 9, 34, 54, 120, 1.1, 3], crumb: [["#d9a066", "#ffb27d"], 6, 24, 30, 110, .8, 2], marble: [["#ff6b6b", "#6db7ff", "#ffe27a", "#7ddc8f"], 1, 18, 50, 120, 1.2, "ball"], ball: [["#ff8a3d"], 1, 6, 62, 120, 1.1, "ball"], bean: [["#f0d08a", "#e0b868"], 12, 46, 50, 130, 1, 2]
  };
  const GLYPH = { note: ["0011", "0010", "0010", "1110", "1110"], heart: ["01010", "11111", "11111", "01110", "00100"], star: ["010", "111", "010"], z: ["1111", "0010", "0100", "1111"], dots: ["10101"], bang: ["1", "1", "1", "0", "1"] };
  const glyph = (name, x, y, col) => GLYPH[name].forEach((r, n) => [...r].forEach((v, m) => v === "1" && R(col, x + m, y + n, 1, 1)));
  let bits = [];
  function puff(kind, x, y, k = 1) { if (calm.matches || !PUFF[kind]) return; const [cols, n, vx, vy, g, life, shape] = PUFF[kind]; for (let m = 0; m < Math.ceil(n * k); m++) bits.push({ x: x + roll(9) - 4, y, vx: (Math.random() - .5) * 2 * vx, vy: -vy * (.6 + Math.random() * .6), g, life: life * (.7 + Math.random() * .5), at: now() + (shape === "note" || shape === "puff" || shape === "heart" ? m * .09 : 0), col: cols[m % cols.length], shape }); if (bits.length > 160) bits.splice(0, bits.length - 160); }
  function drawBits() {
    const c = ctx(), t = now(); bits = bits.filter(b => t - b.at < b.life);
    for (const b of bits) { const a = t - b.at; if (a < 0) continue; const x = b.x + b.vx * a, y = b.y + b.vy * a + b.g * a * a; c.globalAlpha = Math.min(1, (b.life - a) * 3);
      if (GLYPH[b.shape]) glyph(b.shape, Math.round(x + wave(a, 6, b.vx) * 1.5), Math.round(y), b.col); else if (b.shape === "puff") disc(Math.round(x), Math.round(y), 1 + Math.round(a * 3), b.col); else if (b.shape === "ball") { disc(Math.round(x), Math.round(y), 4, INK); disc(Math.round(x), Math.round(y), 3, b.col); R("#fff", x - 1, y - 2, 1, 1); } else R(b.col, x, y, b.shape, b.shape); }
    c.globalAlpha = 1;
  }

  /* ===== 家具の動き ===== */
  let dark = false; const live = {}, ahead = {}; // ahead=早回しで進んだ分の時間
  const RUN = 3, SPEED = 5;
  function act(id, moves, x, y, k) { live[id] = { at: now(), moves, n: k }; moves.forEach(m => puff(m, x, y, k)); }
  function draw(id, t, paint) { // 家具1つをかく。動いているあいだは、位置と時間をずらす
    const a = live[id], c = ctx(); let tt = t + (ahead[id] || 0); if (!a || calm.matches) return paint(tt);
    const q = now() - a.at; if (a.moves.includes("run")) { if (q < RUN) tt += q * SPEED; else { tt += RUN * SPEED; ahead[id] = (ahead[id] || 0) + RUN * SPEED; } } if (q > RUN) delete live[id];
    const dy = a.moves.includes("hop") ? -Math.round(Math.abs(Math.sin(q * 9)) * 7 * Math.exp(-q * 2.6)) : 0, dx = a.moves.includes("shake") ? Math.round(Math.sin(q * 34) * 2.4 * Math.exp(-q * 3)) : 0;
    c.save(); c.translate(dx, dy); paint(tt); c.restore();
  }
  const centre = (id, p) => { if (p[0] === "L") return [W / 2 - (p[1] + .5) * PX, 62 + (p[1] + .5) * 8 - 28]; if (p[0] === "R") return [W / 2 + (p[1] + .5) * PX, 62 + (p[1] + .5) * 8 - 28]; const [w, h] = Home.crew.size(id, p[2]); return [W / 2 + (p[0] + w / 2 - p[1] - h / 2) * PX, 62 + (p[0] + w / 2 + p[1] + h / 2) * 8 - (Home.items[id].kind === "rug" ? 0 : 12)]; };
  const here = () => [...Object.entries(Home.crew.put()).map(([id, p]) => [id, centre(id, p)]), ...FIXED[Home.crew.room()].map(f => [f.id, f.at])];

  /* ===== 触れる所 ===== */
  const box = (id, name, x, y, w, h, z) => `<button class="poke" data-poke="${id}" aria-label="${name}に触る" style="left:${(x / W * 100).toFixed(2)}%;top:${(y / H * 100).toFixed(2)}%;width:${(w / W * 100).toFixed(2)}%;height:${(h / H * 100).toFixed(2)}%;z-index:${Math.round(z)}"></button>`;
  function pokes() {
    return Object.entries(Home.crew.put()).map(([id, p]) => {
      const it = Home.items[id], [x, y] = centre(id, p); if (it.kind === "wall") return box(id, it.name, x - 10, y - 19, 20, 38, 2);
      const [w, h] = Home.crew.size(id, p[2]), m = (w + h) * 8; return it.kind === "rug" ? box(id, it.name, x - m * .8, y - m * .35, m * 1.6, m * .7, 1) : box(id, it.name, x - m * .85, y - 18, m * 1.7, 24 + m / 2, y + 8);
    }).join("") + FIXED[Home.crew.room()].map(f => box(f.id, f.name, ...f.box, 160)).join("");
  }
  function poke(id) {
    const e = here().find(q => q[0] === id); if (!e) return; const [, [x, y]] = e;
    if (id === "scope") return gaze();
    const it = Home.items[id], [moves, se, who, text, face] = POKE[id] || ["hop star", "pop", it.kind === "wall" ? "shin" : "mio", it.text, ""], list = moves.split(" ");
    if (list.includes("light")) dark = !dark;
    act(id, list, x, y - 8, 1); Sound.se(se); Home.crew.speak(who, typeof text === "function" ? text() : text, face); if (SEATS[id]) Home.crew.send(who, id);
  }

  /* ===== 仲間が家具を使う ===== u, v は家具の中の位置、z は高さ */
  const SEATS = {
    bunk: { pose: "sleep", u: .36, v: .5, z: 12 }, boxbed: { pose: "sleep", u: .56, v: .5, z: 14 }, sofa: { pose: "sit", u: 1, v: .62, z: 9 }, mosschair: { pose: "sit", u: .5, v: .6, z: 11 }, dicestool: { pose: "sit", u: .5, v: .5, z: 18 }, stump: { pose: "sit", u: .5, v: .5, z: 13 }, horse: { pose: "sit", u: .5, v: .5, z: 21 }, bike: { pose: "sit", u: .45, v: .5, z: 18 }, kotatsu: { pose: "in", u: .3, v: .3, z: 6 }, tent: { pose: "hide", u: 1, v: 1.5, z: 6 }
  };
  const FUN = { equalizer: "note", miniwheel: "note", horse: "note", radio: "note", bells: "note", table: "heart", manju: "heart", youkan: "heart", fruit: "heart", kotatsu: "heart", sofa: "heart", mosschair: "heart", tent: "note", bike: "note" };
  const seatAt = (id, p) => { const s = SEATS[id]; if (!s) return null; const [i, j, turn] = p; return turn ? P(i + s.v, j + s.u, s.z) : P(i + s.u, j + s.v, s.z); };
  const stay = id => { const s = SEATS[id]?.pose; return s === "sleep" ? 11 + roll(7) : s ? 7 + roll(6) : 3 + roll(4); };
  const weight = id => SEATS[id]?.pose === "sleep" ? Live.part() === "yoru" ? 5 : 1 : SEATS[id] ? 3 : 2;
  function begin(id) { if (!SEATS[id] && POKE[id] && Math.random() < .5) { const e = here().find(q => q[0] === id); if (e) act(id, POKE[id][0].split(" ").filter(m => m !== "light"), e[1][0], e[1][1] - 8, .5); } }
  // すわる、ねる、入る。家具の絵といっしょに呼ばれる。before は家具より先にかく分
  function seated(p, before) {
    const s = SEATS[p.use.id], put = Home.crew.put()[p.use.id]; if (!s || !put || (s.pose === "in") !== before) return; const [x, y] = seatAt(p.use.id, put).map(Math.round), im = sprite(artOf(p.who) + "-s"); if (!im.width || s.pose === "hide") return;
    const c = ctx(), cut = s.pose === "sleep" ? Math.round(im.height * .56) : im.height - 4, top = y - cut + (s.pose === "sleep" ? 4 : 2); if (p.who === "roku" && s.pose !== "sleep") Care.back(x, top + im.height); c.drawImage(im, 0, 0, im.width, cut, x - (im.width >> 1), top, im.width, cut);
    if (s.pose === "sleep") { R(INK, x - 5, top + cut - 4, 3, 1); R(INK, x + 2, top + cut - 4, 3, 1); } Live.wear(p.who, x, top + im.height, 0);
  }
  // 頭の上の小さなしるし
  function sign(p, t) {
    const q = Home.crew.spotOf(p, t), id = p.use.id, sleep = SEATS[id]?.pose === "sleep", kind = sleep ? "z" : FUN[id] || "dots", step = (t * .8 + p.wait) % 2; if (step > 1.6) return; const x = Math.round(q[0] + 7 + (sleep ? step * 4 : 0)), y = Math.round(q[1] - 28 - step * 5), g = GLYPH[kind];
    R("#ffffff", x - 2, y - 2, g[0].length + 4, g.length + 4); R(INK, x - 2, y + g.length + 2, g[0].length + 4, 1); glyph(kind, x, y, { z: "#4a5fa8", heart: "#e8506e", note: "#4a3a6a", dots: "#4a3a6a" }[kind]);
  }

  /* 部屋の絵の、いちばん最後。明かりを消したときの暗さと、粒 */
  function over(t) {
    const c = ctx(); if (dark) {
      c.save(); c.beginPath(); [P(0, 7, 48), P(0, 0, 48), P(7, 0, 48), P(7, 0), P(7, 7), P(0, 7)].forEach((q, n) => c[n ? "lineTo" : "moveTo"](...q)); c.clip(); c.globalCompositeOperation = "multiply"; c.fillStyle = "#4c5296"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
      for (const [id, [x, y]] of here()) { const r = id === "desklamp" ? 0 : LAMPS[id]; if (!r) continue; const g = c.createRadialGradient(x, y - 6, 1, x, y - 6, r + wave(t, 2, x) * 1.5); g.addColorStop(0, "rgba(255,214,130,.62)"); g.addColorStop(1, "rgba(255,190,90,0)"); c.fillStyle = g; c.fillRect(x - r - 2, y - r - 8, r * 2 + 4, r * 2 + 4); } c.restore();
      for (let n = 0; n < 16; n++) if ((Math.floor(t * 1.4) + n) % 5) { const a = .4 + n * 41 % 62 / 10, [x, y] = n % 2 ? P(a, 0, 14 + n * 17 % 28) : P(0, a, 14 + n * 17 % 28); R("#f2ffb8", x, y, n % 3 ? 1 : 2, n % 3 ? 1 : 2); } // 暗いときだけ光る、壁の星
    }
    drawBits();
  }

  /* ===== 望遠鏡 ===== 夜は季節の星座、昼は町が見える */
  const STARS = {
    haru: ["北斗七星", "ひしゃくの先の2つの星を結んで、5倍のばすと、北極星が見つかる。", [[20, 40], [38, 34], [52, 42], [66, 50], [70, 68], [96, 70], [98, 48]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]], natsu: ["夏の大三角", "ベガ、アルタイル、デネブ。3つの明るい星で、大きな三角ができる。", [[36, 28], [84, 92], [90, 30]], [[0, 1], [1, 2], [2, 0]]],
    aki: ["秋の四辺形", "ペガスス座の胴のところ。秋の空に、大きな四角がうかぶ。", [[34, 36], [84, 30], [90, 80], [38, 84]], [[0, 1], [1, 2], [2, 3], [3, 0]]], fuyu: ["オリオン座", "まん中に、3つの星が、ほぼ同じ間でならんでいる。冬の空の目じるし。", [[40, 24], [82, 28], [52, 60], [60, 57], [68, 54], [44, 96], [84, 90]], [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]]] };
  function gaze() {
    const night = Live.part() === "yoru", [name, text, pts, lines] = STARS[Live.season()], got = PLANETS.map((_, ci) => ci).filter(ci => PLANETS[ci] && chapterDone(ci)), ci = got.length ? got[roll(got.length)] : 0; Sound.se("twinkle");
    Save.ask("望遠鏡をのぞく", `<canvas class="scope" width="120" height="120" aria-hidden="true"></canvas><p><b>${night ? name : `${PLANETS[ci].name}の町`}</b></p><p>${night ? text : "きょうも、にぎやか。夜にのぞくと、星が見える。"}</p>`, [["ok", "もどる", ""]], root => {
      const x = root.querySelector("canvas"), c = x.getContext("2d"); Field.draw.use(c); c.fillStyle = "#101634"; c.fillRect(0, 0, 120, 120); c.save(); c.beginPath(); c.arc(60, 60, 56, 0, 7); c.clip();
      if (night) { R("#1a2352", 0, 0, 120, 120); for (let n = 0; n < 60; n++) R("#8f9cd6", n * 73 % 120, n * 41 % 119, 1, 1); c.strokeStyle = "#6f86d8"; lines.forEach(([a, b]) => { c.beginPath(); c.moveTo(...pts[a]); c.lineTo(...pts[b]); c.stroke(); }); pts.forEach(([a, b]) => { disc(a, b, 3, "#5a6cc0"); disc(a, b, 2, "#fffbe0"); }); } else { Live.sky(0, 0, 0, 120, 120); c.imageSmoothingEnabled = false; c.drawImage(Field.globe(ci), 14, 18, 92, 92); }
      c.restore();
    });
  }
  function enter() { dark = false; bits = []; }
  return { POKE, SEATS, bits: drawBits, pokes, poke, draw, over, puff, act, begin, stay, weight, seatAt, seated, sign, enter, isDark: () => dark };
})();
