const chapters = [
  { no: "01", title: "数と式", area: "数式エンジン室", act: "ACT 01 / 失われた演算コード", mission: "停止したエンジンに、式を正しく変形するための演算コードを戻そう。", dialogue: "式はただの記号じゃない。部品の役割が見えれば、エンジンはまた動き出すよ。", lessons: [
    ["単項式と多項式", "式を部品に分け、次数・係数・項を見分けよう。", "3x²y の次数は？", ["2", "3", "4", "6"], 1, "次数は文字に付いた指数の和。3 は係数なので数えず、x² の 2 と y の 1 を足して 3 になる。"],
    ["多項式の計算", "同類項を整えて、加法・減法・乗法を自在にしよう。", "(x+2)(x+3) を展開すると？", ["x²+5x+6", "x²+6", "x²+5", "x²+6x"], 0, "分配法則で x(x+3)+2(x+3) とする。x²+3x+2x+6 となり、同類項 3x と 2x をまとめて x²+5x+6。"],
    ["因数分解", "展開と逆向きに考え、式の構造を見抜こう。", "x²-9 を因数分解すると？", ["(x-3)²", "(x-3)(x+3)", "x(x-9)", "(x+9)(x-1)"], 1, "x²-9 は x²-3² と見られる。a²-b²=(a-b)(a+b) を使うので、(x-3)(x+3)。"],
    ["実数と平方根", "有理数・無理数・絶対値と根号の計算をつなげよう。", "√49 の値は？", ["±7", "7", "49", "0"], 1, "√49 は『2乗して49になる正の数』を表す記号。7²=49 だから √49=7。±7 となるのは x²=49 を解くとき。"],
    ["1次不等式", "数直線の向きも意識して、条件を範囲で表そう。", "-2x < 6 を解くと？", ["x < -3", "x > -3", "x < 3", "x > 3"], 1, "両辺を -2 で割るときは、不等号の向きが反対になる。-2x<6 より x>-3。" ]
  ]},
  { no: "02", title: "集合と論証", area: "論理通信塔", act: "ACT 02 / 途切れた信号", mission: "散らばった情報を分類し、確かな論理だけを次の区画へ送信しよう。", dialogue: "迷ったら、条件をひとつずつ分けてみな。論理の道は、必ずつながるから。", lessons: [
    ["集合と要素", "集まりを記号で表し、要素と条件を行き来しよう。", "A={1,2,3} のとき、2 は A に？", ["属する", "属さない", "等しい", "含まれる"], 0, "2 は A の要素として並んでいるので 2∈A。『属する』は要素と集合の関係を表す言葉。"],
    ["部分集合と演算", "共通部分・和集合・補集合で情報を整理しよう。", "A∩B は何を表す？", ["どちらかに属する", "両方に属する", "どちらにも属さない", "Aだけに属する"], 1, "∩ は共通部分。A にも B にも属する要素だけを集めた集合を表す。『どちらか』なら和集合 A∪B。"],
    ["命題と条件", "仮定と結論を分け、真偽を丁寧に確かめよう。", "『pならばq』の p を何という？", ["仮定", "結論", "対偶", "反例"], 0, "p→q では、出発点の p が仮定、そこから導かれる q が結論。証明ではまず仮定を置いて考える。"],
    ["逆・裏・対偶", "対偶を使って、証明の見通しをつくろう。", "p→q の対偶は？", ["q→p", "¬p→¬q", "¬q→¬p", "p↔q"], 2, "p→q の対偶は『qでないならpでない』、つまり ¬q→¬p。元の命題と対偶は必ず同じ真偽になる。" ]
  ]},
  { no: "03", title: "2次関数", area: "軌道制御ドーム", act: "ACT 03 / ずれた帰還軌道", mission: "放物線の軌道を読み、船を正しい座標へ戻そう。", dialogue: "グラフは、変化をひと目で見せてくれる地図だ。頂点を見つければ、航路が読めるよ。", lessons: [
    ["関数とグラフ", "対応・定義域・値域をグラフとともに捉えよう。", "y=x² の値域は？", ["y≧0", "y≦0", "すべての実数", "y≠0"], 0, "x² はどんな実数 x でも 0 以上。x=0 のとき最小の 0 をとるため、値域は y≧0。"],
    ["2次関数のグラフ", "a の符号と頂点から、放物線の形を操作しよう。", "y=(x-2)² の頂点は？", ["(0,2)", "(2,0)", "(-2,0)", "(0,-2)"], 1, "y=(x-p)²+q の頂点は (p,q)。ここでは p=2、q=0 なので (2,0)。"],
    ["最大値・最小値", "軸と定義域を手掛かりに、値の範囲を決めよう。", "上に開く放物線の頂点では？", ["最大値", "最小値", "必ず0", "値なし"], 1, "上に開く放物線では、頂点がいちばん低い位置になる。定義域に頂点が含まれれば、そこで最小値をとる。"],
    ["2次方程式", "因数分解・平方完成・解の公式を使い分けよう。", "x²-4=0 の解は？", ["x=4", "x=-4", "x=±2", "x=2"], 2, "x²=4 なので、2乗して4になる数を考える。2²=4 と (-2)²=4 の両方があるため x=±2。"],
    ["2次不等式", "グラフと符号表で、解の範囲を読む練習をしよう。", "x²-1>0 の解は？", ["-1<x<1", "x<-1 または x>1", "x=±1", "すべての実数"], 1, "x²-1=(x-1)(x+1)。上に開く放物線は根 -1 と 1 の外側で正になるので、x<-1 または x>1。" ]
  ]},
  { no: "04", title: "図形と計量", area: "星間測量デッキ", act: "ACT 04 / 遠い灯台の座標", mission: "見えない距離と角度を手掛かりに、帰還ビーコンの位置を測ろう。", dialogue: "直接届かない場所でも、角度と辺の比がわかれば距離は測れる。落ちついていこう。", lessons: [
    ["鋭角の三角比", "直角三角形の辺の比で、高さや距離を測ろう。", "sinθ は？", ["隣辺/斜辺", "対辺/斜辺", "対辺/隣辺", "斜辺/対辺"], 1, "sinθ は『対辺÷斜辺』。SOH（Sine=Opposite/Hypotenuse）と覚えると、図から選びやすい。"],
    ["三角比の相互関係", "sin・cos・tan の関係から、未知の値を導こう。", "sin²θ+cos²θ は？", ["0", "1", "tanθ", "2"], 1, "直角三角形の三平方の定理から、sin²θ+cos²θ=1 が成り立つ。sin または cos が分かれば、もう一方も求められる。"],
    ["三角比の拡張", "単位円を使い、鈍角まで角度の世界を広げよう。", "sin 150° の値は？", ["-1/2", "√3/2", "1/2", "-√3/2"], 2, "150°=180°-30°。第2象限では sin は正で、sin150°=sin30°=1/2。"],
    ["正弦定理・余弦定理", "三角形の辺と角を結び、測量問題を解こう。", "余弦定理を主に使う場面は？", ["直角三角形だけ", "2辺とその間の角が分かる", "円周角だけ", "平行線だけ"], 1, "余弦定理 a²=b²+c²-2bc cosA は、2辺 b,c とその間の角 A から残りの辺 a を求めるときに便利。" ]
  ]},
  { no: "05", title: "データの分析", area: "観測記録庫", act: "ACT 05 / 明日への観測記録", mission: "航海で集めたデータから、次の目的地を予測する最終記録を完成させよう。", dialogue: "数字の並びには、手がかりがある。急がず分布を見れば、答えが見えてくるよ。", lessons: [
    ["データの整理", "度数分布表とヒストグラムで、分布を見える化しよう。", "階級に入る値の個数を？", ["階級値", "度数", "中央値", "分散"], 1, "ある階級に入っているデータの個数を度数という。階級の真ん中の値は階級値なので区別しよう。"],
    ["代表値と四分位数", "平均値だけに頼らず、データの中心を読もう。", "中央に位置する値を？", ["最頻値", "中央値", "平均値", "範囲"], 1, "データを小さい順に並べたとき中央にある値が中央値。外れ値の影響を受けにくく、平均値と使い分ける。"],
    ["分散と標準偏差", "散らばりを数値化し、比較の視点を増やそう。", "標準偏差が大きいときは？", ["散らばりが大きい", "平均が大きい", "人数が多い", "中央値が0"], 0, "標準偏差はデータが平均値からどれくらい離れているかの目安。大きいほど、値は広く散らばっている。"],
    ["データの相関", "散布図から2つの変量の関係を考えよう。", "右上がりの傾向は？", ["負の相関", "正の相関", "無相関", "因果関係"], 1, "一方が大きくなるほどもう一方も大きくなる傾向を正の相関という。相関があっても、ただちに因果関係とは限らない。" ]
  ]}
];

const STORAGE_KEY = "orbit-math-state";
const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || { done: [], xp: 0, visits: 0, lastVisit: "", log: [] };
if (!Array.isArray(state.scenes)) state.scenes = [];
const view = document.querySelector("#view");
const dialog = document.querySelector("#lessonDialog");
const toast = document.querySelector("#toast");
let activeView = "home";
let activeLab = "parabola";

const seen = id => state.scenes.includes(id);
const chapterDone = ci => chapters[ci].lessons.every((_, li) => isDone(ci, li));
const allDone = () => chapters.every((_, ci) => chapterDone(ci));
function sceneOpen(id) { if (id === "prologue") return true; if (id === "ending") return allDone(); const ci = Number(id.slice(-1)); return id.startsWith("open") ? seen(id) || chapters[ci].lessons.some((_, li) => isDone(ci, li)) : chapterDone(ci); }
async function playScene(id) { await Scene.play(id); if (!seen(id)) { state.scenes.push(id); save(); } }
async function startLesson(ci, li) {
  if (!seen("prologue")) await playScene("prologue");
  if (!seen(`open${ci}`)) { await playScene(`open${ci}`); render(); }
  openLesson(ci, li);
  const quote = dialog.querySelector(".story-quote");
  if (quote) quote.outerHTML = `<div class="lesson-talk">${TALKS[ci][li].lead.map(talkRow).join("")}</div>`;
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); updateHeader(); }
function updateHeader() { document.querySelector("#xpLabel").textContent = `XP ${state.xp}`; document.querySelector("#streakLabel").textContent = `修了 ${state.done.length} / ${totalLessons()}`; }
function totalLessons() { return chapters.reduce((n, c) => n + c.lessons.length, 0); }
function lessonId(c, l) { return `${c}-${l}`; }
function isDone(c, l) { return state.done.includes(lessonId(c, l)); }
function esc(text) { return text.replace(/[&<>"']/g, m => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"}[m])); }
function showToast(text) { toast.textContent = text; toast.classList.add("show"); setTimeout(() => toast.classList.remove("show"), 2600); }
function setView(name) { activeView = name; render(); document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b.dataset.view === name)); window.scrollTo({ top: 0, behavior: "smooth" }); }
function percent(done, all) { return all ? Math.round(done / all * 100) : 0; }

function homeTemplate() {
  const next = getNextLesson();
  const title = next ? `${next.chapter.title}｜${next.lesson[0]}` : "全ステージ修了";
  const detail = next ? next.lesson[1] : "すべての数学Iステージをクリアしました。ラボや探究で理解を深めよう。";
  const hint = next ? TALKS[next.ci][next.li].lead[0] : ["ao", "おかえり！ ねえねえ、次はどこを冒険する？"];
  return `
    <p class="eyebrow">MATHEMATICS I / LEARNING PORTAL</p>
    <h1>数式を手がかりに、<br>失われた航路を取り戻そう。</h1>
    <p class="lede">観測船 ORBIT は、未知の「変数の霧」に迷い込んだ。アオ、ミオ、ロクと5つの数学エリアを復旧し、帰還座標を見つけよう。</p>
    <section class="section home-grid grid">
      <article class="hero panel"><img class="guide-sprite hero-guide" src="assets/ao-v2-normal.png" alt="ナビゲーター・アオのドット絵"><img class="guide-sprite hero-roku" src="assets/roku-normal.png" alt="整備ロボット・ロクのドット絵"><img class="guide-sprite hero-mio" src="assets/mio-v2-normal.png" alt="機関士・ミオのドット絵"><div class="hero-copy"><p class="eyebrow">TRANSMISSION 00 / NAVIGATION LOST</p><h2>${title}</h2><p>${detail}</p><div class="guide-line"><b>${CAST[hint[0]].name}</b>「${hint[1]}」</div><button class="primary hero-action" data-next>ミッションを開く　→</button></div></article>
      <button class="card" data-view="lab"><span class="card-icon">⌁</span><h2>ラボ</h2><p>グラフやデータを動かし、規則を確かめる実験室。</p></button>
      <button class="card" data-view="quest"><span class="card-icon">✦</span><h2>探究</h2><p>問いを立て、数学の言葉で説明するプロジェクト。</p></button>
    </section>
    ${crewTemplate()}
    <section class="section"><div class="section-head"><div><p class="eyebrow">TODAY'S CHECK</p><h2>今日の学習ログ</h2></div><p>${state.done.length} / ${totalLessons()} ステージ修了</p></div>
      <div class="panel today"><div><strong>${state.done.length ? "続きから始めよう" : "最初の1ステージを始めよう"}</strong><span>1つのステージは、ミニクイズつきで約5分です。</span></div><button class="secondary" data-view="story">学習マップを見る</button></div>
      <div class="progress-wrap"><div class="progress-label"><span>数学I 修了率</span><span>${percent(state.done.length,totalLessons())}%</span></div><div class="progress"><span style="width:${percent(state.done.length,totalLessons())}%"></span></div></div>
    </section>`;
}
function crewTemplate() {
  const met = seen("close4");
  return `<section class="section"><div class="section-head"><div><p class="eyebrow">CREW</p><h2>ORBIT の乗員</h2></div></div><div class="crew-grid">${Object.entries(CAST).map(([id, p]) => { const known = id !== "sigma" || met; return `<article class="card crew ${known ? "" : "unknown"}"><img src="${faceSrc(id)}" alt=""><div><span class="tag">${known && id === "sigma" ? "航法コア" : p.role}</span><h3>${p.name}</h3><p>${known && id === "sigma" ? "ORBIT そのもの。412日間、ひとりで霧を観測しながら、理由を確かめる人を待っていた。" : p.bio}</p></div></article>`; }).join("")}</div></section>`;
}
function logTemplate() {
  const ids = Object.keys(SCENES);
  return `<section class="section"><div class="section-head"><div><p class="eyebrow">VOYAGE LOG</p><h2>航海日誌</h2></div><p>${ids.filter(sceneOpen).length} / ${ids.length} 話</p></div><div class="scene-grid">${ids.map(id => sceneOpen(id) ? `<button class="card scene-card" data-scene="${id}"><canvas width="320" height="180" data-still="${id}" aria-hidden="true"></canvas><span>${SCENES[id].title}</span></button>` : `<div class="card scene-card locked"><div class="scene-lock">？</div><span>物語を進めるとひらく</span></div>`).join("")}</div></section>`;
}
function storyTemplate() {
  const restored = chapters.filter((c, ci) => c.lessons.every((_, li) => isDone(ci,li))).length;
  return `<p class="eyebrow">MAIN STORY / MATH EXPLORER</p><h1>ORBIT航行記録</h1><p class="lede">光っているステージから始めよう。数学の知識は、失われた航路ログを1つずつ復元する鍵になる。</p>
  <section class="story-brief panel"><img class="guide-sprite brief-guide" src="assets/ao-v2-smile.png" alt="ナビゲーター・アオのドット絵"><div><p class="eyebrow">MISSION BRIEF</p><h2>変数の霧を越えて</h2><p>航法コアは5つの数学エリアに分断された。全章を修了すると、ORBITの帰還ルートが完成する。</p><div class="progress-wrap"><div class="progress-label"><span>復旧したエリア</span><span>${restored} / 5</span></div><div class="progress"><span style="width:${percent(restored,5)}%"></span></div></div></div></section>
  <div class="course-pills"><button class="chip active">数学I</button><button class="chip" data-view="lab">ラボで試す</button><button class="chip" data-view="quest">探究する</button></div>
  <section class="chapter-list">${chapters.map((chapter, ci) => chapterTemplate(chapter, ci)).join("")}</section>${logTemplate()}`;
}
function chapterTemplate(chapter, ci) {
  const complete = chapter.lessons.filter((_, li) => isDone(ci,li)).length;
  return `<article class="chapter panel"><div class="chapter-top"><span class="chapter-no">CH.${chapter.no}</span><div><div class="chapter-title">${chapter.title}</div><div class="chapter-sub">${chapter.area}</div></div><span class="chapter-count">${complete}/${chapter.lessons.length} 修了</span></div><div class="chapter-story"><span>${chapter.act}</span><b>${chapter.mission}</b><p>ミオ「${chapter.dialogue}」</p><div class="scene-links">${[["open","はじまりの場面"],["close","章のおわりの場面"]].filter(([k])=>sceneOpen(k+ci)).map(([k,n])=>`<button class="chip" data-scene="${k}${ci}">▶ ${n}</button>`).join("")}</div></div><div class="lesson-list">${chapter.lessons.map((lesson, li) => `<button class="lesson ${isDone(ci,li) ? "done" : ""}" data-lesson="${ci}-${li}"><span class="lesson-index">${chapter.no}-${String(li+1).padStart(2,"0")}</span><span class="lesson-name">${lesson[0]}</span><span class="lesson-state">${isDone(ci,li) ? "✓ 修了" : "ミッションを開く →"}</span></button>`).join("")}</div></article>`;
}
function getNextLesson() { for (let ci=0; ci<chapters.length; ci++) for (let li=0; li<chapters[ci].lessons.length; li++) if (!isDone(ci,li)) return {ci, li, chapter: chapters[ci], lesson: chapters[ci].lessons[li]}; return null; }

function labTemplate() {
  return `<p class="eyebrow">MATH LAB / TRY & OBSERVE</p><h1>動かして、見つける。</h1><p class="lede">数値を変えたとき、図形やグラフはどう変わる？ 予想してから操作してみよう。</p>
  <section class="section lab-grid grid"><div class="lab-menu panel"><button class="${activeLab === "parabola" ? "active" : ""}" data-lab="parabola"><b>01　放物線スキャナ</b><br>係数と頂点を動かす</button><button class="${activeLab === "trig" ? "active" : ""}" data-lab="trig"><b>02　三角比メーター</b><br>角度と辺の比を観察する</button><button class="${activeLab === "data" ? "active" : ""}" data-lab="data"><b>03　データ望遠鏡</b><br>平均と散らばりを比べる</button><div class="callout">答えを先に見るよりも、「何が変わり、何が変わらないか」を言葉にしてから確かめよう。</div></div><div class="panel lab-area" id="labArea"></div></section>`;
}
function parabolaLab() { return `<h2>放物線スキャナ</h2><p>a, p, q を変えて <span class="formula" id="parabolaFormula">y = x²</span> の形を観察しよう。</p><canvas id="graphCanvas" aria-label="2次関数のグラフ"></canvas><div class="control"><label>a（開きと向き）<span id="aValue">1</span></label><input id="aRange" type="range" min="-3" max="3" step="0.5" value="1"></div><div class="control"><label>p（x方向の移動）<span id="pValue">0</span></label><input id="pRange" type="range" min="-4" max="4" step="1" value="0"></div><div class="control"><label>q（y方向の移動）<span id="qValue">0</span></label><input id="qRange" type="range" min="-4" max="4" step="1" value="0"></div><div class="values"><div class="value">頂点<b id="vertexValue">(0, 0)</b></div><div class="value">軸<b id="axisValue">x = 0</b></div><div class="value">開き<b id="openValue">上向き</b></div></div>`; }
function trigLab() { return `<h2>三角比メーター</h2><p>直角三角形で角 θ を動かし、sin・cos・tan の変化を確かめよう。</p><canvas id="trigCanvas" aria-label="三角比の図"></canvas><div class="control"><label>角 θ <span id="thetaValue">35°</span></label><input id="thetaRange" type="range" min="5" max="85" step="1" value="35"></div><div class="values"><div class="value">sin θ<b id="sinValue"></b></div><div class="value">cos θ<b id="cosValue"></b></div><div class="value">tan θ<b id="tanValue"></b></div></div>`; }
function dataLab() { return `<h2>データ望遠鏡</h2><p>整数をコンマ区切りで入力し、平均値と標準偏差を観察しよう。</p><input class="data-input" id="dataInput" value="3, 5, 5, 7, 8, 10, 12" aria-label="データ入力"><div class="values"><div class="value">個数<b id="dataCount"></b></div><div class="value">平均値<b id="meanValue"></b></div><div class="value">標準偏差<b id="sdValue"></b></div></div><canvas id="dataCanvas" aria-label="データの棒グラフ"></canvas><div class="callout" id="dataNote"></div>`; }
function renderLabArea() { const area = document.querySelector("#labArea"); if (!area) return; area.innerHTML = activeLab === "parabola" ? parabolaLab() : activeLab === "trig" ? trigLab() : dataLab(); if (activeLab === "parabola") initParabola(); if (activeLab === "trig") initTrig(); if (activeLab === "data") initData(); }
function setupCanvas(canvas) { const scale = window.devicePixelRatio || 1; const rect = canvas.getBoundingClientRect(); canvas.width = Math.floor(rect.width * scale); canvas.height = Math.floor(rect.height * scale); const ctx=canvas.getContext("2d"); ctx.scale(scale,scale); return {ctx,w:rect.width,h:rect.height}; }
function drawGrid(ctx,w,h,cx,cy,unit) { ctx.clearRect(0,0,w,h); ctx.strokeStyle="rgba(157,202,255,.12)"; ctx.lineWidth=1; for(let x=cx%unit;x<w;x+=unit){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();} for(let y=cy%unit;y<h;y+=unit){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();} ctx.strokeStyle="rgba(180,220,255,.5)";ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(w,cy);ctx.moveTo(cx,0);ctx.lineTo(cx,h);ctx.stroke(); }
function initParabola() { const ids=["aRange","pRange","qRange"]; const redraw=()=>{ const a=Number(document.querySelector("#aRange").value)||.1,p=Number(document.querySelector("#pRange").value),q=Number(document.querySelector("#qRange").value); document.querySelector("#aValue").textContent=a;document.querySelector("#pValue").textContent=p;document.querySelector("#qValue").textContent=q; document.querySelector("#parabolaFormula").textContent=`y = ${a}(x ${p<0?"+":"-"} ${Math.abs(p)})² ${q<0?"-":"+"} ${Math.abs(q)}`;document.querySelector("#vertexValue").textContent=`(${p}, ${q})`;document.querySelector("#axisValue").textContent=`x = ${p}`;document.querySelector("#openValue").textContent=a>0?"上向き":"下向き"; const {ctx,w,h}=setupCanvas(document.querySelector("#graphCanvas")); const u=Math.min(w/14,h/10),cx=w/2,cy=h/2;drawGrid(ctx,w,h,cx,cy,u);ctx.strokeStyle="#6de2ff";ctx.lineWidth=2.5;ctx.beginPath();for(let px=0;px<=w;px++){const x=(px-cx)/u;const y=a*(x-p)**2+q;const py=cy-y*u;if(px===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.stroke();ctx.fillStyle="#71edb5";ctx.beginPath();ctx.arc(cx+p*u,cy-q*u,4,0,Math.PI*2);ctx.fill(); }; ids.forEach(id=>document.querySelector(`#${id}`).addEventListener("input",redraw));redraw(); }
function initTrig() { const redraw=()=>{const theta=Number(document.querySelector("#thetaRange").value), rad=theta*Math.PI/180;document.querySelector("#thetaValue").textContent=`${theta}°`;document.querySelector("#sinValue").textContent=Math.sin(rad).toFixed(3);document.querySelector("#cosValue").textContent=Math.cos(rad).toFixed(3);document.querySelector("#tanValue").textContent=Math.tan(rad).toFixed(3);const {ctx,w,h}=setupCanvas(document.querySelector("#trigCanvas"));const o={x:44,y:h-35},r=Math.min(w-90,h-65);const p={x:o.x+r*Math.cos(rad),y:o.y-r*Math.sin(rad)};ctx.strokeStyle="rgba(157,202,255,.14)";ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,o.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle="#6de2ff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,o.y);ctx.lineTo(p.x,p.y);ctx.closePath();ctx.stroke();ctx.strokeStyle="#a58bff";ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle="#eaf3ff";ctx.font="13px DM Mono";ctx.fillText("θ",o.x+26,o.y-10);ctx.fillText("adjacent",o.x+r/2-25,o.y+21);ctx.fillText("opposite",p.x+7,(p.y+o.y)/2);ctx.fillText("hypotenuse",o.x+r*Math.cos(rad)/2-27,o.y-r*Math.sin(rad)/2-10);};document.querySelector("#thetaRange").addEventListener("input",redraw);redraw(); }
function initData() { const redraw=()=>{let nums=document.querySelector("#dataInput").value.split(/[,\s]+/).map(Number).filter(n=>Number.isFinite(n));if(!nums.length) nums=[0];const mean=nums.reduce((a,b)=>a+b,0)/nums.length;const sd=Math.sqrt(nums.reduce((s,n)=>s+(n-mean)**2,0)/nums.length);document.querySelector("#dataCount").textContent=nums.length;document.querySelector("#meanValue").textContent=mean.toFixed(2);document.querySelector("#sdValue").textContent=sd.toFixed(2);document.querySelector("#dataNote").textContent=sd > mean*.45 ? "値の散らばりが比較的大きいデータです。平均との差に注目してみよう。" : "値が平均の近くに集まっています。別の値を足して変化を観察してみよう。";const {ctx,w,h}=setupCanvas(document.querySelector("#dataCanvas"));ctx.clearRect(0,0,w,h);const max=Math.max(...nums,1),gap=8,bw=Math.max(10,(w-gap*(nums.length+1))/nums.length);nums.forEach((n,i)=>{const bh=(n/max)*(h-35);const x=gap+i*(bw+gap),y=h-22-bh;ctx.fillStyle="rgba(109,226,255,.76)";ctx.fillRect(x,y,bw,bh);ctx.fillStyle="#9eafc9";ctx.font="10px DM Mono";ctx.fillText(String(n),x+2,h-6)});const y=h-22-(mean/max)*(h-35);ctx.strokeStyle="#ffd36d";ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);};document.querySelector("#dataInput").addEventListener("input",redraw);redraw(); }

function questTemplate() { const qs=[["数と式","学校の売店で、2種類の商品を組み合わせたときの利益をどう式で表せる？","変数の置き方、条件、不等式までを1枚にまとめよう。"],["2次関数","放物線を使って、校庭にボールを投げる軌道を設計できる？","頂点とx切片が何を表すか、グラフで説明しよう。"],["図形と計量","校舎の高さを直接測らずに求めるには？","安全な場所から角度と距離を測り、三角比で見積もろう。"],["データの分析","クラスの学習時間の『典型』は平均値だけで表せる？","平均値・中央値・箱ひげ図の役割を比べよう。"],["集合と論証","『偶数の2乗は偶数』を、誰もが納得する形で示せる？","仮定・結論・証明の筋道を言葉と式で書こう。"],["横断ミッション","身の回りの疑問を1つ、数学Iの道具で分析しよう。","問い、予想、調べる方法、結論の4段階で記録しよう。 "]];return `<p class="eyebrow">INQUIRY / ASK & EXPLAIN</p><h1>問いを、数学のことばに。</h1><p class="lede">探究では正解を急がず、観察・予想・検証・説明を行き来します。好きなテーマを選んで、ノートに記録してみよう。</p><section class="section quest-grid grid">${qs.map((q,i)=>`<article class="card quest"><span class="tag">QUEST ${String(i+1).padStart(2,"0")} / ${q[0]}</span><h2>${q[1]}</h2><p>${q[2]}</p><button class="secondary" data-quest="${i}">探究カードを使う</button></article>`).join("")}</section>`; }
function mypageTemplate() { const byChapter = chapters.map((c,ci)=>`${c.title} ${c.lessons.filter((_,li)=>isDone(ci,li)).length}/${c.lessons.length}`).join("　・　");return `<p class="eyebrow">MY PAGE / LEARNING RECORD</p><h1>あなたの航路</h1><p class="lede">できたことを可視化して、次に取り組むステージを選ぼう。</p><section class="section mypage-grid grid"><article class="panel meter"><p class="eyebrow">TOTAL EXPERIENCE</p><div class="big-number">${state.xp}<small> XP</small></div><p class="lede">ステージを修了すると 10 XP。ラボで確かめ、探究で説明すると理解が深まります。</p><div class="progress-wrap"><div class="progress-label"><span>ステージ修了</span><span>${state.done.length}/${totalLessons()}</span></div><div class="progress"><span style="width:${percent(state.done.length,totalLessons())}%"></span></div></div></article><article class="panel log"><h2>修了の記録</h2>${state.log.length ? state.log.slice(-6).reverse().map(x=>`<div class="log-row"><span>${x.name}</span><b>+10 XP</b></div>`).join("") : `<div class="log-row"><span>まだ修了記録はありません。</span><b>最初のミッションへ</b></div>`}</article></section><section class="section"><div class="callout">${byChapter}</div><div style="margin-top:14px"><button class="secondary" id="resetProgress">学習記録をリセット</button></div></section>`; }
function render() { view.innerHTML = activeView === "home" ? homeTemplate() : activeView === "story" ? storyTemplate() : activeView === "lab" ? labTemplate() : activeView === "quest" ? questTemplate() : mypageTemplate(); bindView(); if(activeView === "lab") renderLabArea(); }
function bindView() { view.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));view.querySelectorAll("[data-lesson]").forEach(b=>b.addEventListener("click",()=>startLesson(...b.dataset.lesson.split("-").map(Number))));const next=view.querySelector("[data-next]");if(next)next.addEventListener("click",()=>{const n=getNextLesson();if(n)startLesson(n.ci,n.li);else setView("lab")});view.querySelectorAll("[data-scene]").forEach(b=>b.addEventListener("click",()=>playScene(b.dataset.scene).then(render)));view.querySelectorAll("canvas[data-still]").forEach(x=>Scene.still(x,x.dataset.still));view.querySelectorAll("[data-lab]").forEach(b=>b.addEventListener("click",()=>{activeLab=b.dataset.lab;render()}));view.querySelectorAll("[data-quest]").forEach(b=>b.addEventListener("click",()=>showToast("探究カードをノートに写して、予想から書き始めよう。")));const reset=view.querySelector("#resetProgress");if(reset)reset.addEventListener("click",()=>{if(confirm("学習記録をリセットしますか？")){state.done=[];state.xp=0;state.log=[];state.scenes=[];save();render();showToast("学習記録をリセットしました")}}); }
function openLesson(ci,li) {
  const c = chapters[ci], l = c.lessons[li], done = isDone(ci,li);
  dialog.innerHTML = `<button class="lesson-close" aria-label="閉じる">×</button><div class="lesson-content"><p class="lesson-type">${c.act} / CH.${c.no}</p><h2>${l[0]}</h2><p>${l[1]}</p><div class="story-quote"><b>ミオの航行メモ</b><span>${c.mission}</span></div><div class="mini-quiz"></div><div class="dialog-actions"><button class="secondary dialog-close">あとで戻る</button>${done ? `<button class="primary" disabled>修了済み ✓</button>` : `<button class="primary is-hidden" data-complete>ステージを修了する +10 XP</button>`}</div></div>`;
  dialog.showModal();
  dialog.querySelectorAll(".lesson-close,.dialog-close").forEach(b => b.addEventListener("click", () => dialog.close()));
  const complete = dialog.querySelector("[data-complete]");
  if (complete) complete.addEventListener("click", () => completeLesson(ci,li));
  mountQuiz(dialog.querySelector(".mini-quiz"), stageQuestions(ci, li, l.slice(2)), () => { if (complete) complete.classList.remove("is-hidden"); });
}
async function completeLesson(ci,li) {
  const first = !isDone(ci,li);
  if (first) { state.done.push(lessonId(ci,li)); state.xp += 10; state.log.push({name:`${chapters[ci].title}｜${chapters[ci].lessons[li][0]}`}); save(); }
  dialog.close(); setView("story");
  const [who, text] = TALKS[ci][li].after;
  showToast(`+10 XP　${CAST[who].name}「${text}」`);
  if (first && chapterDone(ci)) { await playScene(`close${ci}`); if (allDone()) await playScene("ending"); render(); }
}
// 答えを選んだあと、キャラクターがひとこと返す
dialog.addEventListener("click", e => {
  const b = e.target.closest("[data-answer]"); if (!b) return;
  const kind = b.classList.contains("correct") ? "correct" : b.classList.contains("wrong") ? "wrong" : ""; if (!kind) return;
  dialog.querySelectorAll(".quiz-reaction").forEach(x => x.remove());
  const list = REACTIONS[kind], box = document.createElement("div"); box.className = "quiz-reaction"; box.innerHTML = talkRow(list[Math.floor(Math.random() * list.length)]);
  (b.closest(".answer-grid") || b).after(box);
});
document.querySelectorAll(".tabs button, .brand").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));updateHeader();setView("home");
if (!seen("prologue")) playScene("prologue").then(render);
