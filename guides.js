/* 操作の案内。画面を初めて開いたとき、実際のボタンを光らせて短く説明する。
   足すとき: GUIDES に1つ書くだけ。「記録」の見返す一覧にも自動で出る。
   title=一覧の名前  on=出す画面  when=出す条件(省略可)  steps=[光らせる場所, セリフ]  also=いっしょに説明ずみにする案内  open=見返すときに開く画面
   1回の画面の切り替えで出る案内は1つだけで、上にあるものが先。見た案内は state.guides に残る。
   前からの記録で説明ずみにする分は、save.js の guidesOf が決める。 */
const has = q => !!document.querySelector(q);
const GUIDES = {
  course: { title: "科目のえらび方", on: "course", open: () => go("course", {}, true), steps: [
    ["[data-course]", ["mio", "4つの科目が、それぞれ別の旅になってる。迷ったら、数学Ⅰから始めよう。あとで変えるときは、ロードマップの左下にある科目の名前を押してね。"]] ] },
  home: { title: "船内のきほん", on: "home", when: () => has(".cockpit"), also: ["sound"], open: () => go("home", { room: 0 }, true), steps: [
    [".ship", ["mio", "ここは ORBIT の船内、私たちのホームだよ。旅に出るときも、帰ってくるときも、ここからだ。", "smile"]],
    ["#sound", ["roku", "音楽と効果音は、ここで入れたり消したりできマス〜。静かな場所でも安心デス。"]],
    [".win [data-nav=map]", ["mio", "準備ができたら、ここから星図へ出発しよう。"]] ] },
  edit: { title: "もようがえ", on: "home", when: () => has(".ship.editing"), open: async () => { await go("home", { room: 0 }, true); Home.click({ home: "edit" }); }, steps: [
    [".goods-grid", ["ao", "飾りたい品物をえらんで、光ったマスをタップすると置けるよ。どこに飾ろうかな？", "smile"]],
    [".ship", ["mio", "置いた家具をタップすると、動かす、向きを変える、しまう、ができる。何度やり直してもいいからね。"]],
    ["[data-home=done]", ["roku", "終わったら「できた！」デス〜。置いた場所は、自動でセーブされマス。"]] ] },
  rooms: { title: "増える部屋", on: "home", when: () => state.done.length && has(".room-tabs"), open: () => go("home", { room: 0 }, true), steps: [
    [".room-tabs", ["roku", "科目の任務をぜんぶ解決すると、船の部屋が1つ増えマス〜。鍵のついたボタンを押すと、どんな部屋か、のぞけマスヨ。"]] ] },
  save: { title: "セーブと引き継ぎ", on: "home", when: () => state.done.length, open: () => go("home", { room: 0 }, true), steps: [
    [".save-btn", ["mio", "任務を解決したり、買い物をしたりすると、自動でセーブされる。自分で残したいときは、このボタンだよ。"]],
    ["#tabs [data-nav=log]", ["mio", "データは3つまで持てる。別の端末に引き継ぐときは、「記録」のいちばん下から、セーブデータの一覧を開いてね。"]] ] },
  sound: { title: "音の入り切り", on: "home", open: () => go("home", { room: 0 }, true), steps: [
    ["#sound", ["roku", "音楽と効果音は、ここで入れたり消したりできマス〜。音の大きさは「記録」で変えられマス。"]] ] },
  map: { title: "星図の見方", on: "map", also: ["chip"], open: () => go("map", { pick: here() }, true), steps: [
    ["#roadmap", ["mio", "上にあるのが旅のロードマップ。宇宙船のしるしと「いまここ」で、いる場所がわかるよ。"]],
    ["[data-land]", ["ao", "惑星をタップすると、困りごとが見られる！ 行き先が決まったら、このボタンで着陸しよう！ どの星から行ってもいいんだって。", "smile"]] ] },
  chip: { title: "科目の変え方", on: "map", when: () => !state.guides.includes("course"), open: () => go("map", { pick: here() }, true), steps: [
    [".course-chip", ["mio", "旅先に、数学A、Ⅱ、Bが増えたよ。科目を変えるときは、ここを押してね。名前もコインも、そのまま持っていける。", "smile"]] ] },
  planet: { title: "任務と★", on: "planet", also: ["star"], open: () => go("planet", { ci: here() }, true), steps: [
    [".mission-row.next, .mission-row", ["ao", "困ってる人がいるみたい。「次はここ！」の任務をタップして、話を聞きに行こう！", "smile"]],
    [".lv-guide", ["mio", "★は難しさの目安だよ。★1つから慣らして、力がついたら★3つに挑戦しよう。"]] ] },
  star: { title: "★の見方", on: "planet", open: () => go("planet", { ci: here() }, true), steps: [
    [".lv-guide", ["mio", "任務に、難しさの目安の★がついたよ。★1つから慣らして、力がついたら★3つに挑戦しよう。"]] ] },
  coin: { title: "コインとお店", on: "planet", when: () => state.done.length, open: () => go("planet", { ci: here() }, true), steps: [
    ["#coinLabel", ["roku", "任務を解決すると、XPといっしょにコインがたまりマス〜。使っても、XPは減りマセン。"]],
    [".shop-link", ["ao", "コインはお店で使えるんだって！ 船内に飾るもの、さがしに行こう！", "smile"]] ] },
  shop: { title: "買い物のしかた", on: "shop", open: () => go("shop", { ci: Home.shopOf(here()) }, true), steps: [
    [".shelf li", ["roku", "ほしい品物のボタンを押すと買えマス〜。買った品物は「船内で飾る」から、すぐに置けマスヨ。"]],
    [".shelf .rare", ["mio", "「限定品」は、その店がある惑星の任務をぜんぶ解決すると買えるよ。がんばったごほうびだね。"]] ] },
  lab: { title: "ラボのえらび方", on: "lab", when: () => has(".lab-card"), open: () => go("lab", {}, true), steps: [
    [".lab-card", ["roku", "ラボは、図をさわって遊ぶ場所デス〜。任務を解決していなくても、ぜんぶ使えマス。気になるカードをタップしてクダサイ。"]] ] },
  labroom: { title: "ラボの動かし方", on: "lab", when: () => has(".lab-room"), open: () => go("lab", { lab: Labs.LABS[0].id }, true), steps: [
    [".lab-stage", ["ao", "オレンジのつまみを動かしてみて！ 式と値も、いっしょに変わるよ。", "smile"]],
    [".lab-goal", ["mio", "お題は3つ。できると「発見」が1つもらえるよ。計算しなくても大丈夫。まずは動かして、感じをつかんでみよう。"]] ] },
  db: { title: DB.name, on: "quest", when: () => has("#dbList"), open: () => go("quest", {}, true), steps: [
    [".db-card", ["roku", "任務を1つ解決すると、カードが1枚開きマス〜。その数学が、地球のどこで使われているかを読めマス。"]],
    [".db-find", ["roku", "カードが増えたら、ことばや分野でさがせマス。ワタシのじまんの検索デス！"]] ] },
  log: { title: "記録でできること", on: "log", open: () => go("log", {}, true), steps: [
    [".profile", ["mio", "名前と見た目は、ここでいつでも変えられるよ。"]],
    ["#guideList", ["roku", "ワタシたちの案内を忘れたら、ここから何度でも見返してクダサイ〜。"]] ] },
  saves: { title: "セーブデータの使い方", on: "save", when: () => state.player, open: () => go("save", { from: "log" }, true), steps: [
    [".slot", ["mio", "データは3つ。「はじめから」や「消す」を押すと、前の記録はもどせない。きょうだいや友だちと使うときは、別のデータにしてね。"]],
    [".save-in", ["roku", "別の端末へ引っこすときは、前の端末で「書き出す」、新しい端末でここに読み込みマス〜。"]] ] }
};

const Guide = (() => {
  let now = null; // 出している案内 { steps, i }
  const spot = q => q.split(", ").map(x => document.querySelector(x)).find(Boolean); // 「, 」で区切ると、先に見つかったほう
  function close() { now = null; document.querySelectorAll(".coached").forEach(x => x.classList.remove("coached")); document.querySelector(".coach")?.remove(); }
  function light() { document.querySelectorAll(".coached").forEach(x => x.classList.remove("coached")); const t = spot(now.steps[now.i][0]); t?.classList.add("coached"); return t; }
  function show(i) {
    if (!now || i >= now.steps.length) return close();
    now.i = i; document.querySelector(".coach")?.remove();
    const n = now.steps.length, el = document.createElement("div"); el.className = "coach"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "操作の案内");
    el.innerHTML = `${talkRow(now.steps[i][1])}<div class="row">${n > 1 ? `<small>${i + 1}/${n}</small>` : ""}${i + 1 < n ? `<button class="btn sub" data-coach="99">案内をとじる</button>` : ""}<button class="btn" data-coach="${i + 1}">${i + 1 < n ? "つぎへ" : "わかった！"}</button></div>`;
    app.append(el); const t = light(); t?.scrollIntoView({ block: "center" });
    if (t) { const a = t.getBoundingClientRect(), c = el.getBoundingClientRect(); if (a.bottom > c.top && a.top < c.bottom && a.top > c.height + 20) el.classList.add("up"); } // 光る場所に重なるときは、上に出す
    el.querySelector(".btn:last-child").focus({ preventScroll: true });
  }
  function start(id) {
    const g = GUIDES[id], steps = g.steps.filter(s => spot(s[0])); if (!steps.length) return false;
    const old = state.guides.length; state.guides = [...new Set([...state.guides, id, ...(g.also || [])])]; if (state.guides.length > old) save();
    now = { steps, i: 0 }; show(0); return true;
  }
  // いまの画面で、まだ見ていない案内を1つだけ出す
  function next() { if (now || has("dialog[open]")) return; for (const [id, g] of Object.entries(GUIDES)) if (g.on === screen && !state.guides.includes(id) && (!g.when || g.when()) && start(id)) return; }
  // 画面を描きなおしたあと、光らせる場所を付けなおす。その場所がなくなっていたら閉じる
  function refresh() { if (now && !light()) close(); }
  async function again(id) { if (busy) return; close(); await GUIDES[id].open(); start(id); }
  const panel = () => `<section class="win" id="guideList"><h2 class="win-head">案内を見返す</h2><div class="win-body"><p>えらぶと、その画面を開いて、もう一度案内します。船を直すチュートリアルは、下の航海日誌から見られます。</p><div class="guide-list">${Object.entries(GUIDES).filter(([id]) => !["sound", "star", "chip"].includes(id)).map(([id, g]) => `<button class="btn sub" data-guide="${id}">${g.title}</button>`).join("")}</div></div></section>`;
  function click(d) { if (d.guide) { again(d.guide); return true; } if (d.coach !== undefined) { show(Number(d.coach)); return true; } return false; }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && now && !has("dialog[open]")) close(); });
  return { next, close, refresh, panel, click };
})();
