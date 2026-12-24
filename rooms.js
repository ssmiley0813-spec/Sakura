/* 秘密基地に増える部屋。科目を1つぜんぶ解決すると、1つ開く。部屋の飾り方や切り替えは home.js、ここには部屋ごとの絵と、そこでできることを書く。
   Home.addRoom の順番が部屋の番号(1〜4)で、保存に使うので並べ替えない。
   保存(state.home): seen=入ったことのある部屋  visit=今日の来客 {day, met}  gifts=記念旗をくれた町の番号
                     pots=植木鉢6つ {s: 植物の番号, day: 植えた日}  grown=育てきった植物の番号  spent=種に使ったコイン  daily=今日の1問 {day, key, ok, n}
   項目を足すときは、save.js の tidyHome にも足す(引き継ぎコードで運ぶため)。 */
{
  const { N, INK, P, poly, prism, kit, wave, glow, edge, ctx } = Home.tools, { R, shade, disc, line, person } = Field.draw;
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }; // 日付の通し番号
  const pickBy = seed => { let h = Math.imul(seed + 7, 0x9E3779B1) >>> 0; return n => { h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h % n; }; }; // 日付が同じなら、同じ結果になるくじ
  const art = (name, w, h, ox, oy, cls = "") => `<canvas class="room-art ${cls}" width="${w}" height="${h}" data-anim="art" data-art="${name}" data-ox="${ox}" data-oy="${oy}" aria-hidden="true"></canvas>`;
  const wallAt = (side, a, z) => side === "L" ? P(0, a, z) : P(a, 0, z);
  // 壁の大きな窓。draw は窓の中の絵
  function bigWindow(side, a, b, z0, z1, frame, draw) {
    const c = ctx(), q = (d, e) => [wallAt(side, a - d, z0 - e), wallAt(side, b + d, z0 - e), wallAt(side, b + d, z1 + e), wallAt(side, a - d, z1 + e)];
    poly(INK, q(.12, 3)); poly(frame, q(.06, 2)); c.save(); c.beginPath(); q(0, 0).forEach((p, n) => c[n ? "lineTo" : "moveTo"](...p)); c.clip(); draw(); c.restore();
  }
  const wallBox = side => { const [x0, y0] = wallAt(side, 1, 46), [x1, y1] = wallAt(side, 6, 10); return [Math.min(x0, x1) - 2, Math.min(y0, y1) - 40, 90, 130]; };

  /* ===== 1. 屋上の見はり台(数学Ⅰ)。助けた町の住民が、日替わりで遊びに来る ===== */
  const FOLKS = [
    ["工場長のネジ", "昨日の x は3、今日の x は7。それでも設計図は1枚のまま。式って、すごいな！", "荷札に「3x²y」と書いてあったら、次数は3。いまでは工場のみんなが知ってるよ。"],
    ["灯台守のモヤ", "霧の日は「もし〜ならば」で考えると、迷わないのよ。", "「かつ」は両方、「または」は少なくとも片方。港の合言葉なの。"],
    ["配達員のポン", "いちばん高い所が頂点。荷物を飛ばすたびに、みんなで確かめてるんだ！", "放物線は、軸をはさんで左右対称。だから、片側がわかれば反対側もわかるんだ。"],
    ["登山家のカド", "高い塔も、登らずに測れる。角度と、塔までの距離があればね。", "sin と cos で迷ったら、直角三角形をかいてみるといいよ。"],
    ["気象係のソヨ", "平均が同じでも、散らばりがちがえば、ぜんぜん別の風なのさ。", "箱ひげ図の箱の中には、データのおよそ半分が入ってるんだよ。"],
    ["石工のカナメ", "円に内接する四角形は、向かい合う角の和が180°。広場の石は、みんなそれで並べたんだ。", "三角形の重心は、中線を2対1に分ける点。やぐらを立てるときの決まりさ。"],
    ["屋台主のコロ", "公平なゲームなら、負けてもまた遊びたくなる。確率は、お客さんとの約束さ。", "「少なくとも1回当たる」は、「1回も当たらない」を1から引くと早いよ。"],
    ["学者のカゾエ", "大きな数も、割り算をくり返せば最大公約数にたどり着くんじゃ。", "のろし台は、ついているか、消えているか。0と1だけで話せるんじゃよ。"],
    ["からくり職人のギア", "x に数を入れて0になったら、式はそこで割り切れる。因数定理は、からくりの合いかぎさ。", "むずかしい等式も、左右の差が0になると示せば証明できる。職人の仕上げだよ。"],
    ["船乗りのナギサ", "2点の距離は、三平方の定理で出せる。霧の海でも、座標があればこわくない。", "円の方程式は、中心からの距離がいつも同じ、というだけのことさ。"],
    ["こけ番のヒカリ", "2倍、4倍、8倍。増え始めはゆっくりでも、すぐにびっくりする量になるの。", "log は「何乗したらその数になるか」を答えるしるし。桁の多い数も、こわくないよ。"],
    ["時計台のユラ", "sin と cos は、くるくる回る点の、高さと横の位置なんだ。", "180° は π ラジアン。1周すると 2π で、もとの場所にもどってくるよ。"],
    ["氷職人のツララ", "微分は、その瞬間のかたむきを見ること。そりの速さも、それでわかる。", "うすく切って、ぜんぶ足す。氷の面積は、積分で量るのさ。"],
    ["石段づくりのダン", "同じ数ずつ増えるなら、最初と最後を足して、段の数をかけて、半分にする。大階段の石は、それで数えたよ。", "最初の1つで成り立つ。次へも必ずつながる。だから、どこまでも成り立つ。とびらの証明は、気持ちがいいね。"],
    ["果樹園のミノリ", "ぜんぶの実を量らなくても、かたよりなく選んだ標本があれば、全体の平均を見積もれるよ。", "くじの当たりが多いとき、それが偶然で起こる確率を考えてみる。検定は、あわてんぼうを止めてくれるの。"],
    ["町長のミライ", "予測には、仮定がつきもの。どんな仮定をおいたか、いっしょに伝えるのが町長の約束です。", "毎日の数は上がったり下がったり。何日分かを平均していくと、町のほんとうの動きが見えてきます。"]
  ];
  const nameOf = ci => FOLKS[ci]?.[0] || `${PLANETS[ci].name}の町の住民`;
  const faceOf = ci => "@" + nameOf(ci); // 絵は mobs.js で決まる
  const visitors = () => { // 解決した町から、1日3人まで
    const all = PLANETS.map((_, ci) => ci).filter(ci => PLANETS[ci] && chapterDone(ci)), pick = pickBy(today()), out = []; while (all.length && out.length < 3) out.push(all.splice(pick(all.length), 1)[0]); return out;
  };
  const visit = () => { const h = Home.data(); if (h.visit?.day !== today()) h.visit = { day: today(), met: [] }; return h.visit; };
  function chat(ci, gift) {
    const p = PLANETS[ci], pick = pickBy(today() * 31 + ci), lines = [...(FOLKS[ci]?.slice(1) || []), `あの「${p.missions[pick(p.missions.length)].place}」は、あれからずっと町のみんなの自慢だよ。`];
    return gift ? `${CAST.ao.name}さん、${p.name}の町を助けてくれてありがとう！ お礼に、町の記念旗をどうぞ。` : lines[pick(lines.length)];
  }
  let told = null; // いま話している来客
  Home.addRoom({
    name: "屋上の見はり台", course: 0, guests: true, fixed: [[0, 0]], shut: { L: [1, 2, 3, 4, 5], R: [1, 2, 3, 4, 5] },
    promise: ["roku", "ここは屋上の見はり台になる予定ですも。助けた町の人たちが、遊びに来られるようになりますも。"],
    enter() { told = null; Home.setGuests(visitors().map(ci => [faceOf(ci), ci])); },
    back(t) {
      const done = PLANETS.map((_, ci) => ci).filter(ci => PLANETS[ci] && chapterDone(ci)), first = Math.floor(Math.max(0, t) / 14);
      ["L", "R"].forEach((side, s) => bigWindow(side, 1, 6, 10, 45, "#a4663c", () => {
        const [x, y, w, h] = wallBox(side), c = ctx(); ["#6fb8e6", "#98cff0", "#c2e4f2", "#e8f3e4"].forEach((k, n) => R(k, x, y + n * h / 4, w, h / 4 + 1)); for (let n = 0; n < 3; n++) { const q = x + (n * 40 + t * 3) % (w + 30) - 20; R("#ffffff", q, y + 40 + n * 14, 18, 4); R("#ffffff", q + 4, y + 37 + n * 14, 9, 3); }
        poly("#7fbf7a", [wallAt(side, 1, 17), wallAt(side, 3.4, 21), wallAt(side, 6, 16), wallAt(side, 6, 8), wallAt(side, 1, 8)]);
        [2.2, 4.7].forEach((a, n) => { const k = done.length && done[(first + s * 2 + n) % done.length]; if (done.length <= s * 2 + n) return; const [gx, gy] = wallAt(side, a, 24 - n * 2), r = n ? 9 : 13; c.drawImage(Field.globe(k), Math.round(gx - r), Math.round(gy - r), r * 2, r * 2); });
      }));
      for (const side of ["L", "R"]) for (const a of [2.65, 4.3]) poly("#a4663c", [wallAt(side, a, 10), wallAt(side, a + .1, 10), wallAt(side, a + .1, 45), wallAt(side, a, 45)]);
    },
    solids: () => [{ a: [0, 0, 1, 1], f: () => { const k = kit(0, 0, 0); k.box(.3, .3, .7, .7, 0, 4, "#5b4f7c"); const [x, y] = k.p(.5, .5, 4); R(INK, x - 1, y - 14, 3, 14); for (let n = -3; n <= 3; n++) line(n < -1 ? "#ffb27d" : n > 2 ? INK : "#f0762b", x - 9 + n * .4, y - 13 + n, x + 7 + n * .4, y - 23 + n, 2); disc(x + 9, y - 23, 3, "#46dff2"); } }],
    art(name, t) { person(12, 21, faceOf(Number(name)), t * .5); },
    panel() {
      const v = visit(), who = visitors(), gifts = Home.data().gifts || [];
      return `<div class="talks">${talkRow(["mio", "今日のお客さんだよ。{name}に会いに、遠くから来てくれたんだ。話しかけてみよう。", "smile"])}</div>
      <ul class="guest-list">${who.map(ci => `<li>${art(ci, 24, 24, 0, 0)}<div><b>${nameOf(ci)}</b><small>${PLANETS[ci].name}の町</small></div><button class="btn sub" data-act="talk" data-arg="${ci}">${v.met.includes(ci) ? "もう一度話す" : "話す"}</button></li>`).join("")}</ul>
      <div class="guest-say" aria-live="polite">${told ? `<b>${nameOf(told.ci)}</b><p>${esc(chat(told.ci, told.gift))}</p>${told.gift ? `<button class="btn" data-act="flag" data-arg="${told.ci}">「${PLANETS[told.ci].name}の記念旗」を飾る</button>` : ""}` : ""}</div>
      <p class="note">来るお客さんは、日替わりです。もらった記念旗 ${gifts.length}/${PLANETS.filter(Boolean).length}</p>`;
    },
    click(act, arg) {
      const ci = Number(arg), h = Home.data();
      if (act === "flag") return Home.click({ place: `flag${ci}` });
      if (act !== "talk" || !visitors().includes(ci)) return;
      const gift = !(h.gifts ||= []).includes(ci); if (gift) { h.gifts.push(ci); Sound.se("solve"); } if (!visit().met.includes(ci)) h.visit.met.push(ci); save();
      told = { ci, gift }; Home.refresh(`[data-act=talk][data-arg="${ci}"]`); view.querySelector(".guest-say").scrollIntoView({ block: "nearest" });
    }
  });
  const flags = Array.from({ length: 16 }, (_, ci) => ({ id: `flag${ci}`, kind: "wall", get name() { return `${PLANETS[ci]?.name || "町"}の記念旗`; }, text: "助けた町からのお礼。", got: () => !!PLANETS[ci] && !!state.home?.gifts?.includes(ci) }));
  Home.addItems(flags, Object.fromEntries(flags.map((x, ci) => [x.id, (k, t) => {
    const p = PLANETS[ci].pal, w = Math.sin(t * 2 + ci) * .8; k.quad(.08, 40, .92, 42, INK); k.shape([[.12, 40], [.88, 40], [.88, 17 + w], [.5, 11 + w], [.12, 17 + w]], INK); k.shape([[.18, 40], [.82, 40], [.82, 18 + w], [.5, 13 + w], [.18, 18 + w]], p.a); k.quad(.18, 36, .82, 39, p.b); k.round(.5, 27, 5, "#fff8e6"); k.round(.5, 27, 4, p.disc[2]); k.round(.42, 28.5, 1.5, p.disc[3]);
  }])));

  /* ===== 2. あそび部屋(数学A)。コインは使わない、確率と整数のミニゲーム ===== */
  const GAMES = {
    race: { name: "サイコロ徒競走", color: "#ff8a3d", text: "サイコロ2個の和で進むレース。勝ちそうな走者を応援しよう。" },
    boxes: { name: "3つの箱", color: "#5fd0d8", text: "星の入った箱はどれ？ 途中で箱を変えるほうが得かどうかを確かめよう。" },
    stones: { name: "星石とり", color: "#a58bff", text: "タンタと交代で星石を取り、最後の1個を取ったほうが勝ち。" }
  };
  const roll = n => Math.floor(Math.random() * n), ways = n => 6 - Math.abs(7 - n), GOAL = 5;
  let g = {};
  const back = `<div class="shop-top"><button class="btn sub" data-room="2">あそび部屋にもどる</button></div>`;
  const game = (key, body) => `<div class="page game">${back}<section class="win"><h2 class="win-head">${GAMES[key].name}</h2><div class="win-body">${body}</div></section></div>`;
  const die = n => `<svg class="die" viewBox="0 0 30 30" aria-label="${n}"><rect x="1.5" y="1.5" width="27" height="27" rx="5"/>${[[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n].map(k => `<circle cx="${8 + k % 3 * 7}" cy="${8 + Math.floor(k / 3) * 7}" r="2.6" ${n === 1 ? 'class="one"' : ""}/>`).join("")}</svg>`;
  const newRace = () => ({ key: "race", pick: 0, at: Array(13).fill(0), dice: null, win: 0, count: 0, run: false });
  const newBoxes = () => ({ key: "boxes", star: roll(3), pick: -1, shown: -1, last: -1, tally: g.tally || { stay: [0, 0], swap: [0, 0] }, sim: g.sim });
  const newStones = () => ({ key: "stones", left: 0, start: 0, turn: "", log: [], strong: g.strong ?? false, over: "" });
  function racePage() {
    const lanes = Array.from({ length: 11 }, (_, k) => k + 2);
    return game("race", `<div class="talks">${talkRow(!g.pick ? ["roku", "2から12のタンタが走りますも。サイコロ2個の和と同じ番号のタンタが、1マス進みますも。どのタンタを応援しますか？"] : g.win ? (g.win === g.pick ? ["ao", `やった！ 応援してた${g.win}番が、いちばん乗り！`, "smile"] : ["ao", `ああっ、${g.win}番に先をこされちゃった。もう1回！`, "shock"]) : ["ao", `がんばれ、${g.pick}番！`, "smile"])}</div>
    <div class="race-dice" aria-live="polite">${g.dice ? `${die(g.dice[0])}${die(g.dice[1])}<b>和は ${g.dice[0] + g.dice[1]}</b>` : "<span>先に5マス進んだタンタの勝ち</span>"}</div>
    <ol class="race">${lanes.map(n => `<li class="${n === g.pick ? "mine" : ""} ${n === g.win ? "win-lane" : ""}">${!g.pick ? `<button data-act="race-pick" data-arg="${n}" aria-label="${n}番を応援する">${n}</button>` : `<b>${n}</b>`}<div class="track"><i style="left:${g.at[n] / GOAL * 100}%"><img src="${imgSrc(`${era}-kemon-s`)}" alt=""></i></div>${g.win ? `<small>${ways(n)}通り</small>` : `<small>${g.at[n]}/${GOAL}</small>`}</li>`).join("")}</ol>
    ${g.win ? `<div class="why"><h3>どうして差がつくの？</h3><p>サイコロ2個の目の出方は、全部で 6×6＝36通り。和が7になるのは (1,6)、(2,5)、(3,4)、(4,3)、(5,2)、(6,1) の6通りで、確率は 6/36＝1/6。和が2になるのは (1,1) の1通りだけ。右の数が、その和になる出方の数です。</p><p>それでも、7がいつも勝つとは限りません。確率は「起こりやすさ」で、1回ごとの結果は決められないからです。</p></div><button class="btn wide" data-act="again">もう一度レースをする</button>` : g.pick ? `<div class="row"><button class="btn" data-act="race-roll" ${g.run ? "disabled" : ""}>サイコロをふる</button><button class="btn sub" data-act="race-run" ${g.run ? "disabled" : ""}>最後まで続けてふる</button></div>` : ""}`);
  }
  function step() { g.dice = [1 + roll(6), 1 + roll(6)]; const n = g.dice[0] + g.dice[1]; g.count++; if (++g.at[n] >= GOAL) { g.win = n; g.run = false; Sound.se(n === g.pick ? "clear" : "ng"); } }
  const rate = ([win, all]) => all ? `${all}回中 ${win}回（${Math.round(win / all * 100)}%）` : "まだ0回";
  function boxesPage() {
    const end = g.last >= 0, won = end && g.last === g.star, other = [0, 1, 2].find(k => k !== g.pick && k !== g.shown);
    const say = end ? (won ? ["ao", "星、見つけた！ 大成功！", "smile"] : ["ao", `からっぽだ！ 星は箱${g.star + 1}だったのか。`, "shock"]) : g.pick < 0 ? ["roku", "星が入っている箱は、1つだけですも。まずは1つ、選んでくださいも。どこに星があるか、タンタは知ってますも。"] : ["roku", `では、残りの2つから、からっぽの箱${g.shown + 1}を開けますも。箱${g.pick + 1}のままにするか、箱${other + 1}に変えるか、選べますも。`];
    return game("boxes", `<div class="talks">${talkRow(say)}</div><div class="boxes">${[0, 1, 2].map(k => { const open = k === g.shown || end; return `<button class="box3 ${open ? "open" : ""} ${k === (end ? g.last : g.pick) ? "mine" : ""}" data-act="box" data-arg="${k}" ${g.pick >= 0 ? "disabled" : ""} aria-label="箱${k + 1}${open ? (k === g.star ? "、星" : "、からっぽ") : ""}"><span>${open ? (k === g.star ? "★" : "") : "？"}</span><b>箱${k + 1}</b></button>`; }).join("")}</div>
    ${g.pick >= 0 && !end ? `<div class="row"><button class="btn sub" data-act="box-end" data-arg="stay">箱${g.pick + 1}のまま</button><button class="btn sub" data-act="box-end" data-arg="swap">箱${other + 1}に変える</button></div>` : end ? `<button class="btn wide" data-act="again">もう一度遊ぶ</button>` : ""}
    <h3>これまでの結果</h3><ul class="tally"><li><b>そのまま</b>${rate(g.tally.stay)}</li><li><b>変える</b>${rate(g.tally.swap)}</li></ul>
    <button class="btn sub" data-act="box-sim">タンタにまとめて300回ずつ試してもらう</button>${g.sim ? `<ul class="tally"><li><b>そのまま</b>${rate(g.sim.stay)}</li><li><b>変える</b>${rate(g.sim.swap)}</li></ul>` : ""}
    ${g.sim || g.tally.stay[1] + g.tally.swap[1] >= 3 ? `<div class="why"><h3>変えたほうが得？</h3><p>最初に選んだ箱が当たりの確率は 1/3。はずれの確率は 2/3 です。はずれを選んでいたときは、タンタがもう1つのはずれを開けるので、残った箱が必ず当たり。だから、変えると当たる確率は 2/3 になります。</p><p>タンタが答えを知っていて、必ずからっぽの箱を開けることが大切です。知らずに開けて、たまたまからっぽだった場合は、どちらも 1/2 になります。</p></div>` : ""}`);
  }
  function stonesPage() {
    const mine = g.turn === "me", rest = g.left % 4;
    const say = !g.start ? ["roku", "1回に取れるのは、1個から3個までですも。最後の1個を取ったほうが勝ち。石の数を見て、先か後かを選んでくださいも。"] : g.over === "me" ? ["roku", "ま、負けましたも！ {name}、おみごとですも。", "shock"] : g.over ? ["roku", "タンタの勝ちですも。最後の1個、いただきましたも。"] : mine ? ["mio", `あと${g.left}個。タンタに何個残せばいいか、考えてみよう。`] : ["roku", "ムムム、考え中ですも。"];
    return game("stones", `<div class="talks">${talkRow(say)}</div><div class="stones" role="img" aria-label="星石 残り${g.left || g.next}個">${Array.from({ length: g.start || g.next }, (_, k) => `<i class="${g.start && k >= g.left ? "gone" : ""}"></i>`).join("")}</div>
    <p class="stone-count" aria-live="polite"><b>残り ${g.start ? g.left : g.next}個</b>${g.log.length ? `　${g.log.slice(-2).join("、")}` : ""}</p>
    ${!g.start ? `<div class="row strength" role="group" aria-label="タンタの強さ">${[[false, "のんびりタンタ"], [true, "本気のタンタ"]].map(([v, l]) => `<button class="btn ${g.strong === v ? "" : "sub"}" data-act="strong" data-arg="${v ? 1 : ""}" aria-pressed="${g.strong === v}">${l}</button>`).join("")}</div><div class="row"><button class="btn sub" data-act="stone-start" data-arg="me">先に取る</button><button class="btn sub" data-act="stone-start" data-arg="roku">タンタに先をゆずる</button></div>`
      : g.over ? `<div class="why"><h3>必勝法は、4で割った余り</h3><p>相手が取った数と自分が取る数の和を、いつも4にできます（1個なら3個、2個なら2個、3個なら1個）。だから、相手の番に4の倍数を残せば、最後の1個は必ず自分のもの。</p><p>今回は${g.start}個で始まり、${g.start} ÷ 4 の余りは ${g.start % 4}。${g.start % 4 ? `先に取って、まず${g.start % 4}個取れば勝てました。` : "4の倍数なので、先をゆずれば勝てました。"}</p></div><button class="btn wide" data-act="again">もう一度遊ぶ</button>`
      : `<div class="row">${[1, 2, 3].map(n => `<button class="btn" data-act="take" data-arg="${n}" ${!mine || n > g.left ? "disabled" : ""}>${n}個取る</button>`).join("")}</div>`}`);
  }
  function takeStones(who, n) { g.left -= n; g.log.push(`${who === "me" ? CAST.ao.name : "タンタ"}が${n}個`); if (!g.left) { g.over = who; Sound.se(who === "me" ? "clear" : "ng"); } else g.turn = who === "me" ? "roku" : "me"; }
  function rokuTurn() { const now = g; setTimeout(() => { if (g !== now || g.turn !== "roku" || g.over) return; const best = g.left % 4; takeStones("roku", best && (g.strong || g.left <= 3) ? best : 1 + roll(Math.min(3, g.left))); show(now); }, 900); }
  const show = (now, sel) => { if (g === now && screen === "home" && params.page === g.key) Home.refresh(sel); };
  const again = { race: newRace, boxes: newBoxes, stones: () => ({ ...newStones(), next: 13 + roll(9) }) };
  Home.addRoom({
    name: "あそび部屋", course: 1, fixed: [[1, 0], [3, 0], [5, 0]], shut: { L: [], R: [1, 2, 3, 4, 5] },
    promise: ["ao", "ここ、ゲームの部屋になるんだって！ 確率のゲームで、タンタと勝負だ！", "smile"],
    back(t) { for (let n = 0; n < 16; n++) { const a = .5 + n * .4, z = 43 - Math.abs(Math.sin(a * 1.9)) * 4, [x, y] = P(a, 0, z); R(INK, x - 1, y - 1, 5, 4); R((n + Math.floor(t * 2)) % 3 ? ["#ffd36d", "#ff8fa8", "#6de2ff"][n % 3] : "#fff", x, y, 3, 2); } },
    solids: t => Object.values(GAMES).map((q, n) => ({ a: [1 + n * 2, 0, 2 + n * 2, 1], f: () => { const k = kit(1 + n * 2, 0, 0); k.box(.1, .1, .9, .6, 0, 34, q.color); k.box(.1, .55, .9, .85, 0, 13, shade(q.color, .85), "#3a3054"); k.face(.6, .18, 16, .82, 29, INK); k.face(.6, .24, 17, .76, 28, "#14234a"); const w = Math.floor(t * 3 + n) % 4; k.face(.6, .3 + w * .1, 19, .4 + w * .1, 23, "#8ff4ff"); k.face(.6, .5, 24, .62, 26, "#ffd36d"); k.face(.6, .18, 30, .82, 33, "#fff6d6"); k.dot(.35, .7, 14, 1, "#ff5d6c"); k.dot(.6, .7, 14, 1, "#ffd36d"); } })),
    panel: () => `<div class="talks">${talkRow(["roku", "あそび部屋へ、ようこそですも！ コインはいりませんも。何回でも遊べますも。"])}</div><ul class="game-list">${Object.entries(GAMES).map(([k, q]) => `<li><button data-act="play" data-arg="${k}" style="--c:${q.color}"><b>${q.name}</b><small>${q.text}</small></button></li>`).join("")}</ul>`,
    page: key => { if (g.key !== key) g = again[key](); return { race: racePage, boxes: boxesPage, stones: stonesPage }[key](); },
    click(act, arg) {
      if (act === "play") { if (!Object.hasOwn(GAMES, arg)) return; g = again[arg](); return go("home", { room: 2, page: arg }); }
      const n = Number(arg), now = g;
      if (act === "again") { g = again[g.key](); Home.refresh(); view.scrollTop = 0; return; }
      if (act === "race-pick" && !g.pick) { g.pick = n; return show(g, "[data-act=race-roll]"); }
      if (act === "race-roll" && g.pick && !g.win && !g.run) { step(); return show(g, g.win ? "[data-act=again]" : "[data-act=race-roll]"); }
      if (act === "race-run" && g.pick && !g.win && !g.run) { g.run = true; const loop = () => { if (g !== now || !g.run || screen !== "home" || params.page !== "race") { now.run = false; return; } step(); show(now, g.win ? "[data-act=again]" : ""); if (!g.win) setTimeout(loop, 260); }; return loop(); }
      if (act === "box" && g.pick < 0) { g.pick = n; const empty = [0, 1, 2].filter(k => k !== n && k !== g.star); g.shown = empty[roll(empty.length)]; return show(g, "[data-act=box-end]"); }
      if (act === "box-end" && g.pick >= 0 && g.last < 0) { g.last = arg === "stay" ? g.pick : [0, 1, 2].find(k => k !== g.pick && k !== g.shown); const won = g.last === g.star, q = g.tally[arg]; q[1]++; if (won) q[0]++; Sound.se(won ? "ok" : "ng"); return show(g, "[data-act=again]"); }
      if (act === "box-sim") { const q = { stay: [0, 300], swap: [0, 300] }; for (let k = 0; k < 300; k++) { if (roll(3) === roll(3)) q.stay[0]++; if (roll(3) !== roll(3)) q.swap[0]++; } g.sim = q; return show(g, "[data-act=box-sim]"); }
      if (act === "strong" && !g.start) { g.strong = !!arg; return show(g, `[data-act=strong][data-arg="${arg}"]`); }
      if (act === "stone-start" && !g.start) { g.start = g.left = g.next; g.turn = arg === "me" ? "me" : "roku"; show(g, "[data-act=take]"); if (g.turn === "roku") rokuTurn(); return; }
      if (act === "take" && g.turn === "me" && !g.over && n >= 1 && n <= 3 && n <= g.left) { takeStones("me", n); show(g, g.over ? "[data-act=again]" : ""); if (!g.over) rokuTurn(); }
    }
  });

  /* ===== 3. 温室(数学Ⅱ)。種を植えると、日がたつにつれて育つ ===== */
  const PLANTS = [
    { name: "ほしみ草", price: 30, days: 1, text: "5枚の花びらは、72°回すたびにぴったり重なる。" },
    { name: "なみ花", price: 40, days: 2, text: "茎が、三角関数のグラフのように波打つ。" },
    { name: "ばいばいツル", price: 50, days: 3, text: "葉の数が1日ごとに2倍。1枚、2枚、4枚、8枚。" },
    { name: "うずまきシダ", price: 60, days: 4, text: "葉の先が、くるくると規則正しいうずをまく。" },
    { name: "まんまる果", price: 80, days: 5, text: "実を輪切りにすると、切り口は円になる。" }
  ];
  const BEDS = [[1, 1], [3, 1], [5, 1], [1, 4], [3, 4], [5, 4]];
  const pots = () => Home.data().pots ||= Array(6).fill(null);
  const age = p => Math.max(0, today() - p.day), ripe = p => age(p) >= PLANTS[p.s].days;
  function plant(x, y, s, f, t) { // f は育ち具合 0〜1
    x = Math.round(x); y = Math.round(y); const G = "#3f9a5b", L = "#6cc47f", sway = Math.round(Math.sin(t * 1.3 + x)); if (f <= 0) { R("#8a5a3a", x - 3, y - 1, 7, 2); R(L, x, y - 4, 1, 3); R(L, x + 1, y - 5, 2, 1); return; }
    const h = Math.round(6 + f * 20), done = f >= 1;
    if (s === 0) { R(G, x, y - h, 2, h); R(L, x - 5, y - h * .4, 5, 2); R(L, x + 2, y - h * .55, 5, 2); if (done) for (let n = 0; n < 5; n++) { const a = n * 1.2566 - Math.PI / 2; disc(Math.round(x + 1 + sway + Math.cos(a) * 5), Math.round(y - h + Math.sin(a) * 5), 2, "#ffe27a"); } disc(x + 1 + (done ? sway : 0), y - h, done ? 2 : 1, done ? "#ff8a3d" : "#ffe27a"); }
    if (s === 1) { for (let n = 0; n < h; n++) R(n % 5 ? G : L, x + Math.sin(n * .5 + (done ? t : 0)) * 4, y - n, 2, 1); if (done) { disc(Math.round(x + Math.sin(h * .5 + t) * 4), y - h, 4, "#8f7bf0"); disc(Math.round(x + Math.sin(h * .5 + t) * 4), y - h, 2, "#e4dcff"); } }
    if (s === 2) { R("#7a5a3f", x + 5, y - 28, 1, 28); for (let n = 0; n < h; n++) R(G, x + 5 + Math.sin(n * .45) * 3, y - n, 2, 1); const leaves = 2 ** Math.round(f * 3); for (let n = 0; n < leaves; n++) { const z = 4 + n * (h - 4) / leaves, q = n % 2 ? 1 : -1; R(L, x + 5 + q * 6 - 2, y - z, 5, 3); R(G, x + 5 + q * 6 - 2, y - z + 2, 5, 1); } }
    if (s === 3) { R(G, x, y - h, 2, h); const turns = 2 + f * 9; for (let a = 0; a < turns; a += .12) { const r = 7 * Math.exp(-a * .2) * (.4 + f * .6); R(a < turns * .5 ? G : L, x + 1 + r - Math.cos(a) * r * 1 - 1, y - h - Math.sin(a) * r, 2, 2); } R(L, x - 6, y - h * .5, 6, 2); R(L, x - 4, y - h * .3, 4, 2); }
    if (s === 4) { R("#8a5a3a", x, y - h * .8, 3, h * .8); disc(x + 1, Math.round(y - h * .85), Math.round(3 + f * 7), G); disc(x, Math.round(y - h * .9), Math.round(2 + f * 5), L); if (done) [[-5, -2], [4, 1], [1, -8]].forEach(([a, b]) => { disc(x + a, y - Math.round(h * .8) + b, 3, "#d8495a"); R("#ffc3c9", x + a - 1, y - Math.round(h * .8) + b - 2, 1, 1); }); }
  }
  const growth = p => ripe(p) ? 1 : age(p) / PLANTS[p.s].days;
  let bed = 0; // 選んでいる鉢
  Home.addRoom({
    name: "温室", course: 2, fixed: BEDS, shut: { L: [1, 2, 3, 4, 5], R: [1, 2, 3, 4, 5] },
    promise: ["mio", "ここは温室にするつもりだよ。種を植えて、毎日少しずつ育てるんだ。", "smile"],
    enter() { bed = Math.max(0, pots().findIndex(p => !p || ripe(p))); },
    back(t) { for (const side of ["L", "R"]) { bigWindow(side, 1, 6, 14, 45, "#e9f7ee", () => { const [x, y, w, h] = wallBox(side); ["#bfeef0", "#a5e3dc", "#8fd6c0", "#74c49c"].forEach((k, n) => R(k, x, y + n * h / 4, w, h / 4 + 1)); for (let n = 0; n < 9; n++) { const [a, b] = wallAt(side, 1 + n * .62, 14); disc(Math.round(a), Math.round(b), 5 + n % 3 * 2, n % 2 ? "#4fa06a" : "#3d8a5b"); } for (let n = 0; n < 5; n++) { const [a, b] = wallAt(side, 1.3 + n, 44); R("#ffffff", a, b + (t * 5 + n * 9) % 26, 1, 3); } }); for (const a of [2.2, 3.45, 4.7]) poly("#e9f7ee", [wallAt(side, a, 14), wallAt(side, a + .1, 14), wallAt(side, a + .1, 45), wallAt(side, a, 45)]); } },
    solids: t => BEDS.map(([i, j], n) => ({ a: [i, j, i + 1, j + 1], f: () => { const k = kit(i, j, 0), p = pots()[n]; k.box(.12, .12, .88, .88, 0, 8, "#c8683a", "#5a3d2e"); if (n === bed) edge([k.p(.05, .05), k.p(.95, .05), k.p(.95, .95), k.p(.05, .95)], "#ffd36d"); const [x, y] = k.p(.5, .5, 8); if (p) plant(x - 1, y, p.s, growth(p), t + n); } })),
    art(name, t) { const [s, f] = name.split(","); R("#d9f1e4", 0, 0, 48, 48); R("#c8683a", 15, 38, 18, 8); R("#e0885a", 13, 36, 22, 3); if (s !== "") plant(23, 36, Number(s), Number(f), t); },
    panel() {
      const h = Home.data(), list = pots(), p = list[bed], have = Home.coins(), left = p && PLANTS[p.s].days - age(p);
      return `<div class="talks">${talkRow(list.some(q => q && ripe(q)) ? ["ao", "育ってる！ すごいね、近くで見てくるよ。", "smile"] : list.some(Boolean) ? ["mio", "あわてなくていいよ。明日になれば、また少し育ってる。"] : ["roku", "鉢が6つありますも。種を植えたら、あとは日がたつのを待つだけですも。"])}</div>
      <ul class="pots">${list.map((q, n) => `<li><button data-act="bed" data-arg="${n}" class="${n === bed ? "active" : ""}" aria-pressed="${n === bed}">${art(q ? `${q.s},${growth(q)}` : ",0", 48, 48, 0, 0)}<small>${!q ? "空き" : ripe(q) ? "そだった！" : `あと${PLANTS[q.s].days - age(q)}日`}</small></button></li>`).join("")}</ul>
      ${p ? `<div class="bed"><h3>${bed + 1}番の鉢：${PLANTS[p.s].name}</h3><p>${PLANTS[p.s].text}</p>${ripe(p) ? `<button class="btn wide" data-act="harvest">鉢ごと秘密基地に飾れるようにする</button>` : `<p class="note">植えてから${age(p)}日。あと${left}日で育ちます。</p>`}</div>`
        : `<div class="bed"><h3>${bed + 1}番の鉢に植える種</h3><ul class="seeds">${PLANTS.map((q, s) => `<li>${art(`${s},1`, 48, 48, 0, 0)}<div><b>${q.name}</b><p>${q.text}</p><small>${q.days}日で育つ${h.grown?.includes(s) ? "・育てたことがある" : ""}</small></div><button class="btn" data-act="sow" data-arg="${s}" ${have < q.price ? "disabled" : ""}>${Home.yen(q.price)}</button></li>`).join("")}</ul></div>`}
      <p class="note">育てた植物 ${(h.grown || []).length}/${PLANTS.length}種類</p>`;
    },
    click(act, arg) {
      const h = Home.data(), n = Number(arg), list = pots();
      if (act === "bed" && n >= 0 && n < 6) { bed = n; return Home.refresh(`[data-act=bed][data-arg="${n}"]`); }
      if (act === "sow" && !list[bed] && PLANTS[n] && Home.coins() >= PLANTS[n].price) { h.spent = (h.spent || 0) + PLANTS[n].price; list[bed] = { s: n, day: today() }; save(); Sound.se("buy"); showToast(`${PLANTS[n].name}の種を植えました`); return Home.refresh(`[data-act=bed][data-arg="${bed}"]`); }
      if (act === "harvest" && list[bed] && ripe(list[bed])) { const s = list[bed].s, first = !(h.grown ||= []).includes(s); if (first) h.grown.push(s); list[bed] = null; save(); Sound.se("solve"); showToast(first ? `${PLANTS[s].name}の鉢を、もようがえで飾れます` : `${PLANTS[s].name}は、もう飾れます。空いた鉢に次の種を植えられます`); return Home.refresh(`[data-act=bed][data-arg="${bed}"]`); }
    }
  });
  const grownPots = PLANTS.map((q, s) => ({ id: `plant${s}`, kind: "floor", name: `${q.name}の鉢`, text: q.text, got: () => !!state.home?.grown?.includes(s) }));
  Home.addItems(grownPots, Object.fromEntries(grownPots.map((x, s) => [x.id, (k, t) => { k.box(.26, .26, .74, .74, 0, 8, "#c8683a", "#5a3d2e"); const [a, b] = k.p(.5, .5, 8); plant(a - 1, b, s, 1, t); }])));

  /* ===== 4. 無線室(数学B)。クリアした科目から、1日1問の復習が届く ===== */
  const DAILY = 20;
  const pool = () => COURSES.flatMap((_, k) => allDone(k) ? planetsOf(k).flatMap(ci => chapters[ci].lessons.flatMap((_, li) => [0, 1, 2].map(n => `${ci}-${li}-${n}`))) : []);
  const questionOf = key => { const [ci, li, n] = key.split("-").map(Number); return stageQuestions(ci, li, chapters[ci].lessons[li].slice(2))[n]; };
  function daily() {
    const h = Home.data(), all = pool(); if (h.daily?.day !== today() || !all.includes(h.daily.key)) { const key = all[pickBy(today())(all.length)]; h.daily = { day: today(), key, ok: h.daily?.day === today() && h.daily.ok, n: h.daily?.n || 0 }; save(); } return h.daily;
  }
  let missed = [];
  Home.addRoom({
    name: "無線室", course: 3, fixed: [[2, 0], [3, 0], [4, 0]], shut: { L: [], R: [1, 2, 3, 4, 5] },
    promise: ["roku", "ここは無線室の予定地ですも。助けた町から、1日1問、復習の通信が届きますも。"],
    enter() { missed = []; },
    back(t) { const ok = Home.data().daily, got = ok?.day === today() && ok.ok; bigWindow("R", 1, 6, 12, 45, "#5b4f7c", () => { const [x, y, w, h] = wallBox("R"); R("#071430", x, y, w, h); for (let n = 0; n < 6; n++) { const a = P(1, 0, 14 + n * 6), b = P(6, 0, 14 + n * 6); line("#17305c", ...a, ...b, 1); } for (let n = 0; n < 80; n++) { const a = 1 + n / 16, z = 28 + Math.sin(n * .3 + t * 4) * (got ? 3 : 9) * Math.sin(n * .04 + .2), [px, py] = P(a, 0, z); R(got ? "#71edb5" : "#ffd36d", px, py, 2, 2); } }); },
    solids: t => [{ a: [2, 0, 5, 1], f: () => { prism(2.05, .1, 4.95, .7, 0, 11, "#a4663c", "#5a3a2a"); for (let n = 0; n < 12; n++) { const [x, y] = P(2.25 + n * .22, .4, 11); R(["#ffd36d", "#71edb5", "#ff7d8e"][(n + Math.floor(t * 3)) % 3], x, y, 2, 1); } const [x, y] = P(4.5, .4, 11); R(INK, x - 1, y - 9, 2, 9); for (let q = 0; q < 6; q++) line(q < 2 ? "#fff" : "#cbbfdc", x - 8 + q, y - 16 + q, x + 4 + q * .4, y - 9 + q * .3 - 6 + q, 2); disc(x + 3, y - 17, 2, Math.floor(t * 2) % 2 ? "#ff7d8e" : "#ffe27a"); } }],
    panel() {
      const d = daily(), [ci, li] = d.key.split("-").map(Number), [text, choices, right, why] = questionOf(d.key), pick = pickBy(today() + 99), order = choices.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = pick(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      return `<div class="talks">${talkRow(d.ok ? ["roku", "今日の通信は、ばっちり解読ですも！ 明日もお待ちしてますも。"] : missed.length ? ["mio", "おしいね。下の考え方を読んで、もう一度選んでみよう。"] : ["roku", `${PLANETS[ci].name}の町から、通信が届きましたも。今日の1問ですも。`])}</div>
      <p class="daily-from">${COURSES[courseOf(ci)].name}「${chapters[ci].title}」｜${chapters[ci].lessons[li][0]}</p><p class="daily-q">${rich(text)}</p>
      <div class="daily-a">${order.map(i => `<button class="answer ${d.ok && i === right ? "correct" : missed.includes(i) ? "wrong" : ""}" data-act="answer" data-arg="${i}" ${d.ok || missed.includes(i) ? "disabled" : ""}>${rich(choices[i])}</button>`).join("")}</div>
      ${d.ok || missed.length ? `<div class="why" role="status"><h3>${d.ok ? "正解！" : "考え方"}</h3><p>${rich(why)}</p></div>` : ""}
      <p class="note">毎日1問、正解すると ${Home.yen(DAILY)}。これまでに解読した通信 ${d.n}件</p>`;
    },
    click(act, arg) {
      const d = daily(), i = Number(arg), q = questionOf(d.key); if (act !== "answer" || d.ok || !q[1][i]) return;
      if (i === q[2]) { const h = Home.data(); d.ok = true; d.n++; h.extra += DAILY; save(); Sound.se("solve"); showToast(`正解！ +${Home.yen(DAILY)}`); } else { missed.push(i); Sound.se("ng"); }
      Home.refresh(); view.querySelector(".why")?.scrollIntoView({ block: "nearest" });
    }
  });
}
