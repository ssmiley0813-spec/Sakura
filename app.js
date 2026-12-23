const chapters = [
  { no: "01", title: "数と式", area: "数の工房", color: "cyan", lessons: [
    ["単項式と多項式", "式を部品に分け、次数・係数・項を見分けよう。", "3x²y の次数は？", ["2", "3", "4", "6"], 2],
    ["多項式の計算", "同類項を整えて、加法・減法・乗法を自在にしよう。", "(x+2)(x+3) を展開すると？", ["x²+5x+6", "x²+6", "x²+5", "x²+6x"], 0],
    ["因数分解", "展開と逆向きに考え、式の構造を見抜こう。", "x²-9 を因数分解すると？", ["(x-3)²", "(x-3)(x+3)", "x(x-9)", "(x+9)(x-1)"], 1],
    ["実数と平方根", "有理数・無理数・絶対値と根号の計算をつなげよう。", "√49 の値は？", ["±7", "7", "49", "0"], 1],
    ["1次不等式", "数直線の向きも意識して、条件を範囲で表そう。", "-2x < 6 を解くと？", ["x < -3", "x > -3", "x < 3", "x > 3"], 1]
  ]},
  { no: "02", title: "集合と論証", area: "論理の観測所", lessons: [
    ["集合と要素", "集まりを記号で表し、要素と条件を行き来しよう。", "A={1,2,3} のとき、2 は A に？", ["属する", "属さない", "等しい", "含まれる"], 0],
    ["部分集合と演算", "共通部分・和集合・補集合で情報を整理しよう。", "A∩B は何を表す？", ["どちらかに属する", "両方に属する", "どちらにも属さない", "Aだけに属する"], 1],
    ["命題と条件", "仮定と結論を分け、真偽を丁寧に確かめよう。", "『pならばq』の p を何という？", ["仮定", "結論", "対偶", "反例"], 0],
    ["逆・裏・対偶", "対偶を使って、証明の見通しをつくろう。", "p→q の対偶は？", ["q→p", "¬p→¬q", "¬q→¬p", "p↔q"], 2]
  ]},
  { no: "03", title: "2次関数", area: "放物線ドーム", lessons: [
    ["関数とグラフ", "対応・定義域・値域をグラフとともに捉えよう。", "y=x² の値域は？", ["y≧0", "y≦0", "すべての実数", "y≠0"], 0],
    ["2次関数のグラフ", "a の符号と頂点から、放物線の形を操作しよう。", "y=(x-2)² の頂点は？", ["(0,2)", "(2,0)", "(-2,0)", "(0,-2)"], 1],
    ["最大値・最小値", "軸と定義域を手掛かりに、値の範囲を決めよう。", "上に開く放物線の頂点では？", ["最大値", "最小値", "必ず0", "値なし"], 1],
    ["2次方程式", "因数分解・平方完成・解の公式を使い分けよう。", "x²-4=0 の解は？", ["x=4", "x=-4", "x=±2", "x=2"], 2],
    ["2次不等式", "グラフと符号表で、解の範囲を読む練習をしよう。", "x²-1>0 の解は？", ["-1<x<1", "x<-1 または x>1", "x=±1", "すべての実数"], 1]
  ]},
  { no: "04", title: "図形と計量", area: "三角測量デッキ", lessons: [
    ["鋭角の三角比", "直角三角形の辺の比で、高さや距離を測ろう。", "sinθ は？", ["隣辺/斜辺", "対辺/斜辺", "対辺/隣辺", "斜辺/対辺"], 1],
    ["三角比の相互関係", "sin・cos・tan の関係から、未知の値を導こう。", "sin²θ+cos²θ は？", ["0", "1", "tanθ", "2"], 1],
    ["三角比の拡張", "単位円を使い、鈍角まで角度の世界を広げよう。", "sin 150° の値は？", ["-1/2", "√3/2", "1/2", "-√3/2"], 2],
    ["正弦定理・余弦定理", "三角形の辺と角を結び、測量問題を解こう。", "余弦定理を主に使う場面は？", ["直角三角形だけ", "2辺とその間の角が分かる", "円周角だけ", "平行線だけ"], 1]
  ]},
  { no: "05", title: "データの分析", area: "統計アーカイブ", lessons: [
    ["データの整理", "度数分布表とヒストグラムで、分布を見える化しよう。", "階級に入る値の個数を？", ["階級値", "度数", "中央値", "分散"], 1],
    ["代表値と四分位数", "平均値だけに頼らず、データの中心を読もう。", "中央に位置する値を？", ["最頻値", "中央値", "平均値", "範囲"], 1],
    ["分散と標準偏差", "散らばりを数値化し、比較の視点を増やそう。", "標準偏差が大きいときは？", ["散らばりが大きい", "平均が大きい", "人数が多い", "中央値が0"], 0],
    ["データの相関", "散布図から2つの変量の関係を考えよう。", "右上がりの傾向は？", ["負の相関", "正の相関", "無相関", "因果関係"], 1]
  ]}
];

const state = JSON.parse(localStorage.getItem("orbit-math-state") || "null") || { done: [], xp: 0, visits: 0, lastVisit: "", log: [] };
const view = document.querySelector("#view");
const dialog = document.querySelector("#lessonDialog");
const toast = document.querySelector("#toast");
let activeView = "home";
let activeLab = "parabola";

function save() { localStorage.setItem("orbit-math-state", JSON.stringify(state)); updateHeader(); }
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
  return `
    <p class="eyebrow">MATHEMATICS I / LEARNING PORTAL</p>
    <h1>数式を手がかりに、<br>世界の構造を発見しよう。</h1>
    <p class="lede">ORBIT MATH I は、数学Iの学習を「考える・試す・説明する」の3つの航路で進める学習ポータルです。</p>
    <section class="section home-grid grid">
      <article class="hero panel"><p class="eyebrow">NEXT MISSION</p><h2>${title}</h2><p>${detail}</p><button class="primary hero-action" data-next>ミッションを開く　→</button></article>
      <button class="card" data-view="lab"><span class="card-icon">⌁</span><h2>ラボ</h2><p>グラフやデータを動かし、規則を確かめる実験室。</p></button>
      <button class="card" data-view="quest"><span class="card-icon">✦</span><h2>探究</h2><p>問いを立て、数学の言葉で説明するプロジェクト。</p></button>
    </section>
    <section class="section"><div class="section-head"><div><p class="eyebrow">TODAY'S CHECK</p><h2>今日の学習ログ</h2></div><p>${state.done.length} / ${totalLessons()} ステージ修了</p></div>
      <div class="panel today"><div><strong>${state.done.length ? "続きから始めよう" : "最初の1ステージを始めよう"}</strong><span>1つのステージは、ミニクイズつきで約5分です。</span></div><button class="secondary" data-view="story">学習マップを見る</button></div>
      <div class="progress-wrap"><div class="progress-label"><span>数学I 修了率</span><span>${percent(state.done.length,totalLessons())}%</span></div><div class="progress"><span style="width:${percent(state.done.length,totalLessons())}%"></span></div></div>
    </section>`;
}
function storyTemplate() {
  return `<p class="eyebrow">MAIN STORY / MATH EXPLORER</p><h1>数学I 学習マップ</h1><p class="lede">光っているステージから始めよう。ミニクイズを解くと経験値が増え、学習の軌跡が残ります。</p>
  <div class="course-pills"><button class="chip active">数学I</button><button class="chip" data-view="lab">ラボで試す</button><button class="chip" data-view="quest">探究する</button></div>
  <section class="chapter-list">${chapters.map((chapter, ci) => chapterTemplate(chapter, ci)).join("")}</section>`;
}
function chapterTemplate(chapter, ci) {
  const complete = chapter.lessons.filter((_, li) => isDone(ci,li)).length;
  return `<article class="chapter panel"><div class="chapter-top"><span class="chapter-no">CH.${chapter.no}</span><div><div class="chapter-title">${chapter.title}</div><div class="chapter-sub">${chapter.area}</div></div><span class="chapter-count">${complete}/${chapter.lessons.length} 修了</span></div><div class="lesson-list">${chapter.lessons.map((lesson, li) => `<button class="lesson ${isDone(ci,li) ? "done" : ""}" data-lesson="${ci}-${li}"><span class="lesson-index">${chapter.no}-${String(li+1).padStart(2,"0")}</span><span class="lesson-name">${lesson[0]}</span><span class="lesson-state">${isDone(ci,li) ? "✓ 修了" : "ミッションを開く →"}</span></button>`).join("")}</div></article>`;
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
function bindView() { view.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));view.querySelectorAll("[data-lesson]").forEach(b=>b.addEventListener("click",()=>openLesson(...b.dataset.lesson.split("-").map(Number))));const next=view.querySelector("[data-next]");if(next)next.addEventListener("click",()=>{const n=getNextLesson();if(n)openLesson(n.ci,n.li);else setView("lab")});view.querySelectorAll("[data-lab]").forEach(b=>b.addEventListener("click",()=>{activeLab=b.dataset.lab;render()}));view.querySelectorAll("[data-quest]").forEach(b=>b.addEventListener("click",()=>showToast("探究カードをノートに写して、予想から書き始めよう。")));const reset=view.querySelector("#resetProgress");if(reset)reset.addEventListener("click",()=>{if(confirm("学習記録をリセットしますか？")){state.done=[];state.xp=0;state.log=[];save();render();showToast("学習記録をリセットしました")}}); }
function openLesson(ci,li) { const c=chapters[ci],l=c.lessons[li],done=isDone(ci,li);dialog.innerHTML=`<button class="lesson-close" aria-label="閉じる">×</button><div class="lesson-content"><p class="lesson-type">CH.${c.no} / ${c.title}</p><h2>${l[0]}</h2><p>${l[1]}</p><div class="callout">ミッション：説明を声に出してから、次の1問に挑戦しよう。</div><div class="mini-quiz"><h3>ミニクイズ</h3><p>${l[2]}</p><div class="answer-grid">${l[3].map((a,i)=>`<button class="answer" data-answer="${i}">${esc(a)}</button>`).join("")}</div><p class="quiz-feedback"></p></div><div class="dialog-actions"><button class="secondary dialog-close">あとで戻る</button>${done?`<button class="primary" disabled>修了済み ✓</button>`:`<button class="primary is-hidden" data-complete>ステージを修了する +10 XP</button>`}</div></div>`;dialog.showModal();dialog.querySelectorAll(".lesson-close,.dialog-close").forEach(b=>b.addEventListener("click",()=>dialog.close()));dialog.querySelectorAll("[data-answer]").forEach(b=>b.addEventListener("click",()=>{const correct=Number(b.dataset.answer)===l[4];dialog.querySelectorAll("[data-answer]").forEach(a=>a.disabled=true);b.classList.add(correct?"correct":"wrong");if(!correct)dialog.querySelector(`[data-answer="${l[4]}"]`).classList.add("correct");dialog.querySelector(".quiz-feedback").textContent=correct?"正解！ 自分の言葉でも理由を説明してみよう。":"答えを確認したら、なぜそうなるかを図や式で確かめよう。";if(!done)dialog.querySelector("[data-complete]").classList.remove("is-hidden");}));const complete=dialog.querySelector("[data-complete]");if(complete)complete.addEventListener("click",()=>completeLesson(ci,li)); }
function completeLesson(ci,li) { if(!isDone(ci,li)){state.done.push(lessonId(ci,li));state.xp+=10;state.log.push({name:`${chapters[ci].title}｜${chapters[ci].lessons[li][0]}`});save();}dialog.close();showToast("ステージ修了！ +10 XP");setView("story"); }
document.querySelectorAll(".tabs button, .brand").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));updateHeader();render();
