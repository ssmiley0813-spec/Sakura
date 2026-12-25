/* 今日の任務(デイリークエスト)。秘密基地の仲間から、毎日3つの小さな依頼が届く。ぜんぶで5問、5分くらい。
     リツ=復習(まちがえた問題と、ヒントで解いた問題)  シン=苦手克服(できぐあいの低い任務の基礎)  タンタ=チャレンジ(解決した任務から、いまの力より少し上)
   出すのは、解決した任務(state.done)の問題だけ。数字の変わる類題(raid-*.js)があればそれを出し、なければ任務の練習の問題(DRILLS)をもう一度出す。
   やらなくても、何も減らない。続けた日数は数えない(休んだ人をさびしくさせない)。
   保存: 選んだ問題と、どこまで解いたかは study.js の day(この端末の中だけ)。報酬を受け取った印だけが state.errand = { day: 日, got: 1リツ+2シン+4タンタ }。
   依頼の1問: { g: "町-任務", no: 作り方の番号, lv: 1選ぶ|2入力, src: もとの問題 } か { d: "町-任務", i: 練習の番号か "r"(本番), from: はじめの段階, src }
   試し方: node test/play-today.js */
const Today = (() => {
  const COIN = Merge.ERRAND, FULL = [2, 2, 1];
  const WHO = [{ who: "mio", tag: "復習" }, { who: "shin", tag: "苦手克服" }, { who: "roku", tag: "チャレンジ" }];
  const mode = () => state.mode || 1, nameOf = k => { const [ci, li] = k.split("-"); return chapters[ci].lessons[li][0]; }, unitOf = k => PLANETS[k.split("-")[0]].unit;
  const dice = seed => { let h = Math.imul(seed + 11, 0x9E3779B1) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; };
  const known = () => state.done.filter(k => Object.hasOwn(RAID, k) && DRILLS[k]);

  /* ===== 問題を選ぶ ===== */
  const probes = {}, probe = k => probes[k] ||= RAID[k].map((_, i) => raidMake(k, i)); // 作り方ごとの見本(カードと答えの形を調べる)
  const drillOf = (k, i) => i === "r" ? DRILLS[k]?.real : DRILLS[k]?.set[i];
  // 記録の問題に合う出し方。いちばん近い類題があればそれを、カードだけが同じなら、類題 → もとの問題の順に出す
  function again(id, w) {
    const k = Study.lessonOf(id), lv = Math.min(2, mode()); if (id[0] === "r") { const no = Number(id.split("#")[1]); return RAID[k][no] ? { g: k, no, lv, src: id } : null; }
    const i = id.split(":")[2], P = drillOf(k, i); if (!P) return null;
    const same = probe(k).map((p, no) => ({ p, no })).filter(x => x.p?.card === P.card), best = same.find(x => x.p.kind === P.kind && !x.p.pick) || (w > 1 && same[0]);
    return best ? { g: k, no: best.no, lv, src: id } : { d: k, i: i === "r" ? "r" : Number(i), from: Math.min(2, mode()), src: id };
  }
  const idOf = x => x.g ? `r:${x.g}#${x.no}` : `d:${x.d}:${x.i}`, lessonIn = x => x.g || x.d;
  function make(day, q) {
    const rnd = dice(day), ks = known(), L = Study.lessons(q), last = k => L[k]?.d || 0, sum = f => Object.values(L).reduce((n, o) => n + f(o), 0);
    const by = (l, f) => l.map(k => [f(k), rnd(), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
    // リツ: 復習がいる問題を、まちがえたもの、前に解いたのが古いものの順に。足りなければ、しばらく解いていない任務から
    const need = Object.entries(q).filter(([id, x]) => x.w && ks.includes(Study.lessonOf(id))).sort((a, b) => b[1].w - a[1].w || a[1].d - b[1].d).map(([id, x]) => again(id, x.w)).filter(Boolean), review = [];
    for (const wide of [true, false]) for (const x of need) if (review.length < FULL[0] && !review.some(y => wide ? lessonIn(y) === lessonIn(x) : idOf(y) === idOf(x))) review.push(x);
    const old = by(ks, last); for (let n = 0; review.length < FULL[0]; n++) { const k = old.find(k => !review.some(x => lessonIn(x) === k)) || old[n % old.length]; review.push({ g: k, no: Math.floor(rnd() * RAID[k].length), lv: Math.min(2, mode()) }); }
    // シン: できぐあいの低い任務を1つ。昨日か今日に解いた任務は、少し後まわしにする
    const fresh = l => { const r = l.filter(k => !review.some(x => lessonIn(x) === k)); return r.length ? r : l; };
    const weak = by(fresh(ks), k => (L[k]?.rate ?? .5) + (last(k) >= day - 1 ? .12 : 0) - Math.min(.1, (day - (last(k) || day)) / 300))[0], rate = L[weak]?.rate ?? .5, taken = review.filter(x => x.g === weak).map(x => x.no);
    const nos = by(RAID[weak].map((_, i) => i), i => { const x = q[`r:${weak}#${i}`]; return (taken.includes(i) ? 9 : 0) - (x?.w || 0) + i * .1; }), basic = Array.from({ length: FULL[1] }, (_, n) => ({ g: weak, no: nos[n % nos.length], lv: mode() > 1 && rate >= .5 ? 2 : 1 }));
    // タンタ: よくできている任務から。まだ慣れていない人は、類題を自分で入力する。慣れた人は、任務の本番を、王冠の1つ上の解き方で
    const seen = sum(o => o.n), skill = (sum(o => o.c) + 1) / (seen + 2), up = mode() > 1 || (seen >= 8 && skill >= .6), crown = k => state.modes?.[k] || 1, rest = fresh(ks.filter(k => k !== weak).length ? ks.filter(k => k !== weak) : ks), good = l => by(l, k => rnd() * .15 - (L[k]?.rate ?? .5))[0];
    const real = up && good(rest.filter(k => crown(k) < 3 && last(k) < day)), typed = l => l.filter(k => probe(k).some(p => p && !p.pick)), star = k => PLANETS[k.split("-")[0]].missions[k.split("-")[1]].lv || 1;
    let hard; if (real) hard = { d: real, i: "r", from: crown(real) + 1 };
    else { const l = typed(rest).length ? typed(rest) : typed(ks), top = up ? l.filter(k => star(k) > 1) : l, k = good(top.length ? top : l) || rest[0], can = probe(k).map((p, i) => p && !p.pick ? i : -1).filter(i => i >= 0); hard = { g: k, no: can.length ? can.at(-1) : 0, lv: 2 }; }
    return { no: day, sets: [review, basic, [hard]], at: [0, 0, 0], low: rate < .5 && (L[weak]?.n || 0) > 1, due: Math.min(need.length, FULL[0]) };
  }
  // 端末に残した中身が、いまの問題に合っているか
  const fine = x => !!x && (typeof x.g === "string" ? Object.hasOwn(RAID, x.g) && !!RAID[x.g][x.no] && [1, 2].includes(x.lv) : typeof x.d === "string" && Object.hasOwn(DRILLS, x.d) && !!drillOf(x.d, x.i) && [1, 2, 3].includes(x.from)) && known().includes(lessonIn(x));
  function get() { // 今日の分。日が変わっていれば、新しく選ぶ
    if (!known().length) return null; const s = Study.data(), no = Study.dayNo(), d = s.day;
    if (d?.no === no && Array.isArray(d.sets) && d.sets.length === 3 && d.sets.every(l => Array.isArray(l) && l.length && l.every(fine)) && Array.isArray(d.at) && d.at.length === 3 && d.at.every((n, k) => Number.isInteger(n) && n >= 0 && n <= d.sets[k].length)) return d;
    s.day = make(no, s.q); Study.put(s); return s.day;
  }
  const got = (k, no = Study.dayNo()) => state.errand?.day === no && !!(state.errand.got & 1 << k), count = () => WHO.filter((_, k) => got(k)).length;
  // 達成の印を付けて、もらったコインを返す。もう受け取っていれば 0
  function claim(k, no) {
    const e = state.errand; if (e && (e.day > no || (e.day === no && e.got & 1 << k))) return 0;
    state.errand = { day: no, got: (e?.day === no ? e.got : 0) | 1 << k }; Home.bonus(COIN); return COIN;
  }

  /* ===== 会話 ===== {t} は任務の名前。日ごとに順番に変わる */
  const ASK = [
    { due: [["前につまずいた式を、修理ノートに残しておいたんだ。数字を変えたから、いっしょに直してくれる？"], ["工具箱を整理してたら、直しかけの式が出てきたよ。いまの{name}なら、直せると思うな。", "smile"], ["ねじは、あとからしめ直すと強くなるんだ。式も同じ。前のを、もう一度見てみない？"]],
      none: [["しばらく使ってない道具は、さびちゃうからね。前に使った式を、軽くみがいておこう。"], ["修理ノートに、直す式がないんだ。いいことだね。今日は、前の式の点検を手伝ってくれる？", "smile"], ["ひさしぶりの式、まだおぼえてるかな。わすれてても、だいじょうぶ。思い出せばいいからね。"]] },
    { due: [["ぼくの地図に、線のうすいところがあるんだ。「{t}」のあたり。いっしょに、なぞってくれる？"], ["「{t}」のところ、ぼくも3回たしかめたい。……ひとりだと、4回になるから。", "serious"], ["石橋は、たたいてわたる。今日は「{t}」の橋を、はしからゆっくりたしかめよう。"]],
      none: [["「{t}」の基本を、たしかめておきたいんだ。つきあってくれると、うれしい。"], ["出かける前の点検に、「{t}」を入れておいたよ。2問だけ。……2問で足りるかな。", "serious"], ["ノートのはしに「{t}、もう一度」って書いてあった。ぼくの字だ。いっしょにやろう。"]] },
    { due: [["すごいものを拾いましたも！ 「{t}」の、ちょっと手ごわい問題ですも。{name}なら、開けられますも？", "shock"], ["おやつを賭けて勝負ですも！ 「{t}」の問題ですも。……負けても、おやつは半分こですも。", "smile"], ["葉っぱがぴんと立ちましたも。これは「{t}」の、いい問題のにおいですも！", "shock"]] }
  ];
  const HELLO = ["うん、やってみる！", "よーし、まかせて！", "いいよ、いっしょにやろう！"];
  const NICE = [["いいね、きれいに直ってる。もう1つ、いってみよう。", "smile"], ["うん、合ってる。……ぼくも、たしかめた。もう1問、お願い。", "smile"]], NEAR = [["とちゅうで気づけたのが、いいところだよ。もう1つ、いってみよう。"], ["まちがえた所がわかると、地図がくわしくなるね。もう1問、お願い。"]];
  const THANK = [[["ありがとう。ノートに「直った」って書いておくね。", "smile"], ["助かったよ。直したところって、前より好きになるんだ。", "smile"], ["ありがとう。これで、ぐっすりねむれるよ。ノートがね。", "smile"]], [["ありがとう。線が、こくなった。もう、まよわないと思う。", "smile"], ["たすかった。ひとりより、ふたりのほうが、たしかだね。", "smile"], ["ありがとう。これで今日は、かぎの確認が2回ですみそうだ。", "smile"]], [["開きましたも！ 中から、「わかった」が出てきましたも！", "smile"], ["おみごとですも！ おやつは、半分こですも。……やっぱり、大きいほうをどうぞですも。", "smile"], ["すごいですも！ タンタの葉っぱも、1ミリのびましたも！", "smile"]]];
  const turn = (l, d) => l[d.no % l.length], asked = (d, k) => { const [text, face] = turn((k === 0 ? d.due : k === 1 ? d.low : true) ? ASK[k].due : ASK[k].none, d); return [WHO[k].who, text.replace("{t}", nameOf(lessonIn(d.sets[k][0]))), face]; };

  /* ===== 依頼を解く ===== */
  const fig = () => document.querySelector(".scene .scene-fig"), box = () => document.querySelector(".scene"), clear = () => box().querySelector(".work-kept")?.remove();
  let cur = null; // いま出している問題(試験用)
  function one(d, k, n) {
    const x = d.sets[k][n], all = d.sets[k].length, key = lessonIn(x), who = WHO[k].who, board = {}; let P, run, to, clean = true;
    const set = { mark: "board", do: fx => { // 開いたときに問題を作るので、とちゅうでやめて入り直すと、数字は変わる
      fx.study = true; const el = fig(); el.style.fontSize = ""; clear();
      if (x.g) { const p = raidMake(x.g, x.no); P = Raid.problem(p); Raid.show(null, p); to = () => Raid.strike(null, p); run = { level: x.lv }; }
      else { P = drillOf(x.d, x.i); el.hidden = false; el.className = "scene-fig"; box().classList.add("has-fig"); box().classList.remove("raid"); Object.assign(board, Boards.mount(el, P.fig)); to = g => board.to(g); run = { from: x.from }; }
      box().classList.add("errand"); Object.assign(run, { key, miss: 0, eased: 0, who: who === "shin" ? "shin" : "mio" }); cur = { P, x, run };
    } };
    const solved = (use, alone) => {
      clean = alone; if (alone && x.src && x.src !== idOf(x)) Study.settle(x.src);
      const s = Study.data(); if (s.day?.no === d.no) { s.day.at[k] = n + 1; Study.put(s); } if (n + 1 === all) { won = claim(k, d.no); }
    };
    return [{ head: `${CAST[who].name}からの依頼 ${n + 1}/${all}｜${nameOf(key)}` }, set, { work: (ui, done) => Drill.work(P, run, { to: g => to(g) }, solved, idOf(x))(ui, done) },
      { more: () => n + 1 < all ? [[who, ...(clean ? NICE : NEAR)[k]]] : [{ mark: "home", do: fx => { clear(); const el = fig(); el.hidden = true; el.className = "scene-fig"; el.style.fontSize = ""; box().classList.remove("has-fig", "raid"); fx.study = false; Sound.se("solve"); } }, [who, ...turn(THANK[k], d)]] }];
  }
  let won = 0;
  async function start(k) {
    const d = get(); if (!d || got(k)) return; won = 0; Guide.close(); const from = d.at[k] < d.sets[k].length ? d.at[k] : 0; // 解き終わったのに報酬の印がないときは、はじめから
    await Scene.play({ title: `${CAST[WHO[k].who].name}からの依頼`, quit: "基地にもどる", drill: true, steps: [{ bg: "base", lines: [...(from ? [] : [asked(d, k), ["ao", turn(HELLO, { no: d.no + k }), "smile"]]), ...d.sets[k].slice(from).flatMap((_, n) => one(d, k, from + n))] }] });
    const top = view.scrollTop; render(); view.scrollTop = top; (view.querySelector(".today-card:not(.done) [data-today]") || view.querySelector(".shop-top button"))?.focus({ preventScroll: true });
    if (won) showToast(`依頼を達成！ ${Home.yen(won)}${count() === 3 ? "　今日の任務は、ぜんぶ終わりました" : ""}`);
  }

  /* ===== 画面 ===== */
  function card(d, k) {
    const { who, tag } = WHO[k], l = d.sets[k], ok = got(k), n = d.at[k], names = [...new Set(l.map(lessonIn))];
    return `<article class="win today-card ${ok ? "done" : ""}"><h2 class="win-head">${esc(CAST[who].name)}からの依頼<span class="tag">${tag}</span></h2><div class="win-body"><div class="talks">${talkRow(ok ? [who, ...turn(THANK[k], d)] : asked(d, k))}</div><ul class="today-what">${names.map(x => `<li><b>${nameOf(x)}</b><small>${COURSES[courseOf(Number(x.split("-")[0]))].name}「${unitOf(x)}」</small></li>`).join("")}</ul><button class="btn wide" data-today="${k}" ${ok ? "disabled" : ""}>${ok ? "達成！" : n && n < l.length ? `つづきから（${n}/${l.length}）` : `引き受ける<small>${l.length}問・約${l.length}分・${Home.yen(COIN)}</small>`}</button></div></article>`;
  }
  function page() {
    const d = get(), n = count(), head = `<h1 class="sr">今日の任務</h1><div class="shop-top"><button class="btn sub" data-room="0">作戦室にもどる</button>`;
    if (!d) return `${head}</div><section class="win"><h2 class="win-head">今日の任務</h2><div class="win-body"><div class="talks">${talkRow(["mio", "まだ、お願いはないよ。町で任務を1つ解決すると、ここに私たちからのお願いが届くからね。", "smile"])}</div><button class="btn wide" data-nav="map">地図をひらいて出かける</button></div></section>`;
    return `${head}<p class="today-lead"><b>今日の任務　${n}/3</b>${n === 3 ? "今日のお願いは、これで全部。ありがとう！ 明日、また新しいお願いが届きます。" : "ぜんぶで5分くらい。1つだけでも、やらない日があっても、だいじょうぶ。"}</p></div><section class="today"><div class="today-grid">${WHO.map((_, k) => card(d, k)).join("")}</div>
    <details class="how"><summary>問題のえらび方と記録</summary><ul><li>解決した任務の中から、${esc(CAST.ao.name)}が解いたようすに合わせて選びます。</li><li>リツは、まちがえた問題やヒントを使った問題。シンは、もう少し練習したいところの基本。タンタは、いまの力より少し上の問題を持ってきます。</li><li>日が変わると、新しい依頼になります。</li></ul><p>解いたようす（正解したか、解いた回数、ヒント、日づけ）は、この端末の中だけに残します。${Link.on ? "PCとスマホを連携していても、送りません。そのため、端末ごとにちがう依頼が届くことがあります。コインをもらえるのは、どの端末でも、合わせて1日3つまでです。" : ""}</p></details></section>`;
  }
  const button = () => { const n = count(); return `<button class="btn sub wide today-link" data-today="open">今日の任務<small>${!known().length ? "任務を1つ解決すると届く" : n === 3 ? "ぜんぶ達成！" : `仲間からの依頼 ${n}/3`}</small></button>`; };
  /* 部屋にいる仲間の頭の上の「！」と、触れたときの声かけ */
  const asks = who => { const k = WHO.findIndex(x => x.who === who); return k >= 0 && known().length > 0 && !got(k); }, HAIL = { mio: "ねえ、ちょっとお願いがあるんだ。「今日の任務」を見てくれる？", shin: "あの、手があいたらでいいんだけど……「今日の任務」に、お願いを書いておいたよ。", roku: "お願いがありますも！ 「今日の任務」に書いてありますも！" }, told = {};
  function hail(who) { const no = Study.dayNo(); if (!asks(who) || told[who] === no) return null; told[who] = no; return [HAIL[who], "smile"]; }
  function click(d) { if (d.today === undefined) return false; if (d.today === "open") { Sound.se("move"); go("home", { room: 0, page: "today" }); } else start(Number(d.today)); return true; }
  return { COIN, page, button, click, asks, hail, make, get, claim, now: () => cur };
})();
