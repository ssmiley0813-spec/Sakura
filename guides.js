/* 操作の案内。画面を初めて開いたとき、説明する場所だけを明るく残し、ほかを暗くして短く説明する。
   足すとき: GUIDES に1つ書くだけ。「設定」の見返す一覧にも自動で出る。
   title=一覧の名前  on=出す画面  when=出す条件(省略可)  steps=[光らせる場所, セリフ]  also=いっしょに説明ずみにする案内  open=見返すときに開く画面
   1回の画面の切り替えで出る案内は1つだけで、上にあるものが先。見た案内は state.guides に残る。
   前からの記録で説明ずみにする分は、save.js の guidesOf が決める。 */
const has = q => !!document.querySelector(q);
const GUIDES = {
  course: { title: "科目のえらび方", on: "course", open: () => go("course", {}, true), steps: [
    ["[data-course]", ["mio", "4つの科目が、それぞれ別の旅になってる。迷ったら、数学Ⅰから始めよう。物語も、そこから始まるよ。あとで変えるときは、ロードマップの左下にある科目の名前を押してね。"]] ] },
  home: { title: "秘密基地のきほん", on: "home", when: () => has(".cockpit"), also: ["sound", "chat"], open: () => go("home", { room: 0 }, true), steps: [
    [".ship", ["mio", "ここは秘密基地「ORBIT」。木の上にある、私たちの家みたいな場所だよ。出かけるときも、帰ってくるときも、ここから。", "smile"]],
    [".ship", ["roku", "歩いている仲間に触れると、なにか話しますも。タンタにも、どうぞですも。", "smile"]],
    ["#sound", ["roku", "音楽と効果音は、ここで入れたり消したりできますも。静かな場所でも安心ですも。"]],
    [".win [data-nav=map]", ["mio", "準備ができたら、ここから地図へ出発しよう。"]] ] },
  today: { title: "今日の任務", on: "home", when: () => state.done.length && has(".today-link"), open: () => go("home", { room: 0 }, true), steps: [
    [".today-link", ["mio", "ここに、私とシンとタンタからの小さなお願いが、毎日3つ届くよ。ぜんぶで5分くらい。やってもやらなくても、だいじょうぶだからね。", "smile"]] ] },
  edit: { title: "もようがえ", on: "home", when: () => has(".ship.editing"), open: async () => { await go("home", { room: 0 }, true); Home.click({ home: "edit" }); }, steps: [
    [".goods-grid", ["ao", "飾りたい品物をえらんで、光ったますをタップすると置けるよ。どこに飾ろうかな？", "smile"]],
    [".ship", ["mio", "置いた家具をタップすると、動かす、向きを変える、しまう、ができる。何度やり直してもいいからね。"]],
    ["[data-home=done]", ["roku", "終わったら「できた！」ですも。置いた場所は、自動でセーブされますも。"]] ] },
  rooms: { title: "増える部屋", on: "home", when: () => state.done.length && has(".room-tabs"), open: () => go("home", { room: 0 }, true), steps: [
    [".room-tabs", ["roku", "科目の任務をぜんぶ解決すると、基地の部屋が1つ増えますも。鍵のついたボタンを押すと、どんな部屋か、のぞけますも。"]] ] },
  save: { title: "セーブと引き継ぎ", on: "home", when: () => state.done.length, open: () => go("home", { room: 0 }, true), steps: [
    [".save-btn", ["mio", "任務を解決したり、買い物をしたりすると、自動でセーブされる。自分で残したいときは、このボタンだよ。"]],
    ["#tabs [data-nav=set]", ["mio", "データは3つまで持てる。別の端末に引き継ぐときは、「設定」のいちばん上から、セーブデータの一覧を開いてね。"]] ] },
  chat: { title: "仲間に話しかける", on: "home", when: () => has(".touch"), open: () => go("home", { room: 0 }, true), steps: [
    [".ship", ["roku", "歩いている仲間に触れると、なにか話しますも。タンタにも、どうぞですも。", "smile"]] ] },
  live: { title: "季節と時間", on: "home", when: () => has(".cockpit"), open: () => go("home", { room: 0 }, true), steps: [
    [".ship", ["mio", "基地の外は、本当の時間と季節に合わせて変わるよ。朝、昼、夕方、夜で、空の色がちがうんだ。行事の日には、飾りと、もらえる品物もあるからね。", "smile"]] ] },
  toys: { title: "家具で遊ぶ", on: "home", when: () => has(".cockpit"), open: () => go("home", { room: 0 }, true), steps: [
    [".ship", ["ao", "家具に触ると、しかけが動くようになったよ！ ラジオで曲が変わったり、ランプで部屋が暗くなったり。いろいろ触ってみて！", "smile"]] ] },
  care: { title: "タンタのお世話", on: "home", when: () => has(".care-link"), open: () => go("home", { room: 0 }, true), steps: [
    [".care-link", ["roku", "ここから、おやつをあげたり、なでたりできますも。なかよくなると、着せかえが増えますも。", "smile"]] ] },
  sound: { title: "音の入り切り", on: "home", open: () => go("home", { room: 0 }, true), steps: [
    ["#sound", ["roku", "音楽と効果音は、ここで入れたり消したりできますも。音の大きさは「設定」で変えられますも。"]] ] },
  map: { title: "地図の見方", on: "map", also: ["chip", "back"], open: () => go("map", { pick: here() }, true), steps: [
    ["#roadmap", ["mio", "上にあるのが冒険のロードマップ。小さい{name}が立っている所が、いまいる場所だよ。「つづきへ」を押すと、次の任務がある町へすぐ行ける。"]],
    ["[data-land]", ["ao", "町をタップすると、困りごとが見られる！ 行き先が決まったら、このボタンか、もう一度タップで出発しよう！ どの町から行ってもいいんだって。", "smile"]] ] },
  back: { title: "町への行き方", on: "map", open: () => go("map", { pick: here() }, true), steps: [
    [".resume, #roadmap", ["mio", "町へは、この地図から行くようになったよ。続きの任務なら、「つづきへ」ですぐに行ける。"]] ] },
  chip: { title: "科目の変え方", on: "map", when: () => !state.guides.includes("course"), open: () => go("map", { pick: here() }, true), steps: [
    [".course-chip", ["mio", "冒険の行き先は、数学A、Ⅱ、Bもあるよ。科目を変えるときは、ここを押してね。名前もコインも、そのまま持っていける。", "smile"]] ] },
  planet: { title: "任務と★", on: "planet", also: ["star"], open: () => go("planet", { ci: here() }, true), steps: [
    [".mission-row.next, .mission-row", ["ao", "困ってる人がいるみたい。「次はここ！」の任務をタップして、話を聞きに行こう！", "smile"]],
    [".lv-guide", ["mio", "★は難しさの目安だよ。★1つから慣らして、力がついたら★3つに挑戦しよう。"]],
    [".to-map", ["roku", "ほかの町へ行くときは、ここから地図にもどれますも。下の「地図」でも、だいじょうぶですも。"]] ] },
  formula: { title: "公式ヒントと公式集", on: "planet", open: () => go("planet", { ci: here() }, true), steps: [
    [".mission-row.next, .mission-row", ["mio", "公式を忘れても大丈夫。問題の画面の上にある「公式ヒント」を押すと、使う公式と例が見られるよ。何度見ても、XPは減らないからね。"]],
    [".book-link", ["mio", "ぜんぶの公式をまとめて見返したいときは、この「公式集」を開いてね。「データ」の画面からも開けるよ。"]] ] },
  star: { title: "★の見方", on: "planet", open: () => go("planet", { ci: here() }, true), steps: [
    [".lv-guide", ["mio", "任務に、難しさの目安の★がついたよ。★1つから慣らして、力がついたら★3つに挑戦しよう。"]] ] },
  mode: { title: "問題の解き方", on: "planet", when: () => has(".mode-card"), open: () => go("planet", { ci: 0 }, true), steps: [
    [".mode-card", ["mio", "同じ問題を、3つの解き方から選べるよ。迷ったら「きほん」。1歩ずつ、いっしょに進もう。", "smile"]],
    [".mode-card", ["roku", "慣れたら「ひょうじゅん」や「チャレンジ」もどうぞも。問題のとちゅうでも変えられますも。解き方ごとに、銅、銀、金の王冠が手に入りますも。"]] ] },
  crown: { title: "王冠集め", on: "planet", when: () => state.done.length && has(".crown-card"), open: () => go("planet", { ci: here() }, true), steps: [
    [".mission-row .crowns", ["mio", "任務には、王冠が3つずつあるよ。「きほん」で銅、「ひょうじゅん」で銀、「チャレンジ」で金。むずかしいほうで解くと、下の王冠もいっしょにもらえるよ。", "smile"]],
    [".crown-card", ["ao", "町の王冠がそろうと、町の見た目が豪華になるんだって！ 解決した任務は「本番だけ解く」でも、王冠が取れるよ。", "smile"]] ] },
  boss: { title: "町のボス", on: "planet", when: () => Boss.open(params.ci) && has(".boss-row"), open: () => go("planet", { ci: list().find(Boss.open) ?? here() }, true), steps: [
    [".boss-row", ["mio", "任務をぜんぶ解決した町には、さいごにボスがいるよ。計算して作戦を立てると、すごく強い攻撃ができるんだ。負けることはないから、気軽にためしてみて。", "smile"]] ] },
  raid: { title: "ナゼナシ再襲来", on: "planet", when: () => has(".raid-card"), open: () => go("planet", { ci: list().find(Raid.open) ?? here() }, true), steps: [
    [".raid-card", ["shin", "解決した町に、ナゼナシがまた来るみたいだ。問題の数字は毎回変わるから、答えをおぼえるだけでは追いはらえないよ。"]],
    [".raid-list", ["mio", "強さは「問題の解き方」と同じ3つ。一度もまちがえずに追いはらうと「ノーミス」の記録が残るよ。ためしたいときに、いつでもどうぞ。", "smile"]] ] },
  coin: { title: "コインとお店", on: "planet", when: () => state.done.length, open: () => go("planet", { ci: here() }, true), steps: [
    ["#coinLabel", ["roku", "任務を解決すると、XPといっしょにコインがたまりますも。使っても、XPは減りませんも。"]],
    [".shop-link", ["ao", "コインはお店で使えるんだって！ 町ごとに、ちがうお店があるよ。秘密基地に飾るもの、さがしに行こう！", "smile"]] ] },
  shop: { title: "買い物のしかた", on: "shop", open: () => go("shop", { ci: Home.shopOf(here()) }, true), steps: [
    [".shelf li", ["roku", "ほしい品物のボタンを押すと買えますも。買った品物は「秘密基地で飾る」から、すぐに置けますも。"]],
    [".shelf li:has(.rare)", ["mio", "「限定品」は、その店がある町の任務をぜんぶ解決すると買えるよ。がんばったごほうびだね。"]] ] },
  lab: { title: "ラボのえらび方", on: "lab", when: () => has(".lab-card"), open: () => go("lab", {}, true), steps: [
    [".lab-card", ["roku", "ラボは、図をさわって遊ぶ場所ですも。任務を解決していなくても、ぜんぶ使えますも。気になるカードをタップしてくださいも。"]] ] },
  labroom: { title: "ラボの動かし方", on: "lab", when: () => has(".lab-room"), open: () => go("lab", { lab: Labs.LABS[0].id }, true), steps: [
    [".lab-stage", ["ao", "オレンジのつまみを動かしてみて！ 式と値も、いっしょに変わるよ。", "smile"]],
    [".lab-goal", ["mio", "お題は3つ。できると「発見」が1つもらえるよ。計算しなくても大丈夫。まずは動かして、感じをつかんでみよう。"]] ] },
  db: { title: DB.name, on: "quest", when: () => has("#dbList"), open: () => go("quest", {}, true), steps: [
    [".db-card", ["roku", `任務を1つ解決すると、カードが1枚開きますも。その数学が、世の中のどこで使われているかを読めますも。下の「${DB.tab}」に NEW が付いたら、増えた合図ですも。`]],
    [".db-find", ["roku", "カードが増えたら、ことばや分野でさがせますも。タンタのじまんの検索ですも！"]] ] },
  log: { title: "記録でできること", on: "log", open: () => go("log", {}, true), steps: [
    [".unit-list", ["mio", "どの単元をどこまで解決したか、ここで見られるよ。下の冒険日記では、見た場面をもう一度見られるからね。"]] ] },
  story: { title: "ストーリーを読む", on: "log", when: () => has(".story-link"), open: () => go("log", {}, true), steps: [
    [".story-link", ["mio", "ここを押すと、問題を解かなくても、物語だけを読めるよ。読んだところから再開できるから、移動中にもどうぞ。先の話もわかっちゃうから、そこは気をつけてね。", "smile"]] ] },
  setting: { title: "設定でできること", on: "set", open: () => go("set", {}, true), steps: [
    [".save-in", ["mio", "名前や音の大きさは、この「設定」で変えられるよ。いちばん上がセーブデータだよ。"]],
    [".profile", ["mio", "名前と見た目は、ここでいつでも変えられるよ。"]],
    ["#backColor", ["mio", "うしろの背景の色も、4つから選べるよ。目が楽な色や、好きな色にしてみて。", "smile"]],
    ["#guideList", ["roku", "タンタたちの案内を忘れたら、ここから何度でも見返してくださいも。"]] ] },
  link: { title: "PCとスマホの連携", on: "set", when: () => Link.on && has("#linkPanel"), open: () => go("set", {}, true), steps: [
    ["#linkPanel", ["mio", "PCとスマホで、同じ冒険の続きができるようになったよ。片方で合言葉を作って、もう片方に入れるだけ。", "smile"]] ] },
  saves: { title: "セーブデータの使い方", on: "save", when: () => state.player, open: () => go("save", { from: "set" }, true), steps: [
    [".slot", ["mio", "データは3つ。「はじめから」や「消す」を押すと、前の記録はもどせない。きょうだいや友だちと使うときは、別のデータにしてね。"]],
    [".save-in", ["roku", "別の端末へ引っこすときは、前の端末で「書き出す」、新しい端末でここに読み込みますも。"]] ] }
};

const Guide = (() => {
  let now = null; // 出している案内 { steps, i }
  const spot = q => q.split(", ").map(x => document.querySelector(x)).find(Boolean); // 「, 」で区切ると、先に見つかったほう
  const dim = document.createElement("div"), ring = document.createElement("div"); dim.className = "coach-dim"; ring.className = "coach-ring";
  let el = null, frame = 0, last = "";
  function close() { now = null; cancelAnimationFrame(frame); [dim, ring, el].forEach(x => x?.remove()); el = null; }
  // 明るく残す場所。スクロールする枠の外にはみ出した分は入れない
  function area(t) {
    const a = t.getBoundingClientRect(), v = view.contains(t) ? view.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, m = 6;
    return { l: Math.max(a.left - m, v.left, 3), t: Math.max(a.top - m, v.top, 3), r: Math.min(a.right + m, v.right, innerWidth - 3), b: Math.min(a.bottom + m, v.bottom, innerHeight - 3) };
  }
  // 吹き出しを、明るい場所の下、上、右、左の順に、入るところへ置く。どこにも入らなければ画面の下に、横向きのスマホなら細くして横に置いて、明るい場所を吹き出しの手前までにする。すきまに入ったら true
  function place(t) {
    el.style.width = ""; const h = area(t), w = el.offsetWidth, k = el.offsetHeight, g = 14, e = 8, W = innerWidth, H = innerHeight;
    const x = Math.min(Math.max((h.l + h.r - w) / 2, e), W - w - e), y = Math.min(Math.max((h.t + h.b - k) / 2, e), H - k - e);
    const at = h.b + g + k + e <= H ? [x, h.b + g] : h.t - g - k >= e ? [x, h.t - g - k] : h.r + g + w + e <= W ? [h.r + g, y] : h.l - g - w >= e ? [h.l - g - w, y] : null;
    let [left, top] = at || [x, H - k - e];
    if (!at && Math.min(h.b, top - g) - h.t >= 60) h.b = Math.min(h.b, top - g);
    else if (!at && W < H) h.b = Math.min(h.b, top - g); // とても小さい縦の画面では、横に置くと細くなりすぎるので、吹き出しを優先する
    else if (!at) {
      const n = Math.min(360, W * .46), right = h.l + h.r < W * 1.1; el.style.width = `${n}px`;
      left = right ? W - n - e : e; top = Math.max(e, (H - el.offsetHeight) / 2); if (right) h.r = Math.min(h.r, left - g); else h.l = Math.max(h.l, left + n + g);
    }
    el.style.left = `${left}px`; el.style.top = `${top}px`;
    const some = h.r > h.l && h.b > h.t; ring.hidden = !some;
    dim.style.clipPath = some ? `path(evenodd, "M0 0H${W}V${H}H0ZM${h.l} ${h.t}V${h.b}H${h.r}V${h.t}Z")` : ""; // 切りぬいた所は、下のボタンをそのまま押せる
    Object.assign(ring.style, { left: `${h.l}px`, top: `${h.t}px`, width: `${h.r - h.l}px`, height: `${h.b - h.t}px` });
    return !!at;
  }
  // 描きなおし、スクロール、画面の大きさの変化に、毎コマついていく
  function follow() {
    if (!now) return; const t = spot(now.steps[now.i][0]); if (!t) return close();
    const size = `${innerWidth},${innerHeight}`, a = t.getBoundingClientRect(), key = [size, a.left, a.top, a.width, a.height, el.offsetHeight].join();
    if (key !== last) {
      const moved = !last.startsWith(size + ","); if (moved) t.scrollIntoView({ block: "center", inline: "nearest" }); // 画面の外にあれば、見える位置まで動かす
      if (!place(t) && moved) { t.scrollIntoView({ block: "start", inline: "nearest" }); place(t); } // 大きい場所は、上の端から見せる
      last = key;
    }
    frame = requestAnimationFrame(follow);
  }
  function show(i) {
    if (!now || i >= now.steps.length) return close();
    now.i = i; cancelAnimationFrame(frame); el?.remove(); last = "";
    const n = now.steps.length; el = document.createElement("div"); el.className = "coach"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "操作の案内");
    el.innerHTML = `${talkRow(now.steps[i][1])}<div class="row">${n > 1 ? `<small>${i + 1}/${n}</small>` : ""}${i + 1 < n ? `<button class="btn sub" data-coach="99">案内をとじる</button>` : ""}<button class="btn" data-coach="${i + 1}">${i + 1 < n ? "つぎへ" : "わかった！"}</button></div>`;
    app.append(dim, ring, el); follow();
    el?.querySelector(".btn:last-child").focus({ preventScroll: true });
  }
  function start(id) {
    const g = GUIDES[id], steps = g.steps.filter(s => spot(s[0])); if (!steps.length) return false;
    const old = state.guides.length; state.guides = [...new Set([...state.guides, id, ...(g.also || [])])]; if (state.guides.length > old) save();
    now = { steps, i: 0 }; show(0); return true;
  }
  // いまの画面で、まだ見ていない案内を1つだけ出す
  function next() { if (now || has("dialog[open]")) return; for (const [id, g] of Object.entries(GUIDES)) if (g.on === screen && !state.guides.includes(id) && (!g.when || g.when()) && start(id)) return; }
  const on = () => !!now;
  async function again(id) { if (busy) return; close(); await GUIDES[id].open(); start(id); }
  const panel = () => `<section class="win" id="guideList"><h2 class="win-head">案内を見返す</h2><div class="win-body"><p>えらぶと、その画面を開いて、もう一度案内します。秘密基地を直すチュートリアルは、「記録」の冒険日記から見られます。</p><div class="guide-list">${Object.entries(GUIDES).filter(([id]) => !["sound", "star", "chip", "back", ...(Link.on ? [] : ["link"])].includes(id)).map(([id, g]) => `<button class="btn sub" data-guide="${id}">${g.title}</button>`).join("")}</div></div></section>`;
  function click(d) { if (d.guide) { again(d.guide); return true; } if (d.coach !== undefined) { show(Number(d.coach)); return true; } return false; }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && now && !has("dialog[open]")) close(); });
  return { next, close, on, panel, click };
})();
