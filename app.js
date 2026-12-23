/* 画面の本体。画面は1つずつ切り替わります: title(タイトル) → home(船内) → map(星図) → planet(惑星) → mission(任務)。
   ほかに shop(お店) lab(ラボ) quest(探究) log(記録)。船内とお店は home.js、会話シーンは scenes.js、惑星の絵は field.js、惑星と任務の中身は planets.js。 */
const STORAGE_KEY = "orbit-math-state";
const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || { done: [], xp: 0, log: [] };
if (state.story !== 3) { // 導入が変わった版。古い導入だけ見ていない扱いにする(修了、XP、ほかの場面は残す)
  state.scenes = state.story === 2 ? (state.scenes || []).filter(id => id !== "prologue" && id !== "tutorial") : []; state.story = 3;
}
applyPlayer(state.player);
function setPlayer(p) { state.player = { body: "girl", ...state.player, ...p }; state.player.name = cleanName(state.player.name); applyPlayer(state.player); save(); }
const bodyButtons = () => Object.entries(BODIES).map(([id, b]) => `<button type="button" class="body-pick ${state.player?.body === id ? "active" : ""}" data-body="${id}" aria-pressed="${state.player?.body === id}"><img src="${imgSrc(b.faces.normal)}" alt=""><span>${b.label}</span></button>`).join("");
const app = document.querySelector("#app"), view = document.querySelector("#view"), wipe = document.querySelector("#wipe"), toast = document.querySelector("#toast");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
let screen = "title", params = {}, activeLab = "parabola", busy = false, toastTimer = 0;

const lessonId = (ci, li) => `${ci}-${li}`;
const isDone = (ci, li) => state.done.includes(lessonId(ci, li));
const doneFlags = ci => chapters[ci].lessons.map((_, li) => isDone(ci, li));
const doneCount = ci => doneFlags(ci).filter(Boolean).length;
const chapterDone = ci => doneCount(ci) === chapters[ci].lessons.length;
const allDone = () => chapters.every((_, ci) => chapterDone(ci));
const totalLessons = () => chapters.reduce((n, c) => n + c.lessons.length, 0);
const nextIn = ci => doneFlags(ci).indexOf(false);
const nextPlanet = () => { const k = chapters.findIndex((_, ci) => !chapterDone(ci)); return k < 0 ? 4 : k; };
const here = () => Number.isInteger(state.here) ? state.here : nextPlanet();
const shards = () => chapters.filter((_, ci) => chapterDone(ci)).length;
const seen = id => state.scenes.includes(id);
const esc = text => text.replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m]));
const RANKS = [[0, "見習い隊員"], [50, "探査員"], [100, "上級探査員"], [160, "副隊長"], [220, "伝説の航海士"]];
const rank = () => RANKS.filter(([xp]) => state.xp >= xp).pop()[1];
function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { showToast("この端末では学習記録を保存できません"); } }
function showToast(text) { toast.textContent = text; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2800); }

function sceneOpen(id) { if (["prologue", "tutorial", "depart"].includes(id)) return true; if (id === "ending") return allDone(); const ci = Number(id.slice(-1)); return id.startsWith("open") ? seen(id) || doneCount(ci) > 0 : chapterDone(ci); }
async function playScene(id) { const how = await Scene.play(id); if (!seen(id)) { state.scenes.push(id); save(); } return how; }

/* 画面の切り替え。いったん暗くして、次の画面だけを出す */
async function go(name, p = {}) {
  if (busy) return; busy = true; coach(99);
  wipe.classList.add("on"); await wait(260);
  Home.enter(name, p); screen = name; params = p; render(); view.scrollTop = 0; window.scrollTo(0, 0);
  wipe.classList.remove("on"); await wait(200); busy = false;
  const head = view.querySelector("h1"); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
  if (state.guide?.includes(name)) { state.guide = []; save(); coach(); }
}
async function start() {
  if (!state.player || !seen("prologue")) await playScene("prologue");
  if (!state.player) setPlayer({});
  let guide = false;
  if (!seen("tutorial")) guide = await playScene("tutorial") !== "skip" && !state.done.length;
  if (!seen("depart")) await playScene("depart");
  if (guide) state.guide = ["map"]; // 初めての人には、船内のあと星図でも案内を出す
  await go("home");
  if (!state.homeGuide) { state.homeGuide = true; coach(); } save();
}
/* 操作の案内。実際のボタンを光らせて、順に説明する */
const COACH = { home: [
  [".ship", ["mio", "ここは ORBIT の船内、私たちのホームだよ。旅に出るときも、帰ってくるときも、ここからだ。", "smile"]],
  ["#coinLabel", ["roku", "任務を解決すると、XPといっしょにコインがたまりマス〜。使っても、XPは減りマセン。"]],
  ["[data-home=edit]", ["ao", "惑星のお店で買ったものは、ここから好きな場所に飾れるんだって！ {me}の船にするぞー！", "smile"]],
  [".win [data-nav=map]", ["mio", "準備ができたら、ここから星図へ出発だ。"]]
], map: [
  ["#roadmap", ["mio", "上にあるのが旅のロードマップ。宇宙船のしるしと「いまここ」で、いる場所がわかるよ。"]],
  [".stage", ["roku", "惑星をタップすると、困りごとが見られマス〜。ダイジョーブ、どの星から行っても怒られマセン。"]],
  ["[data-land]", ["ao", "行き先が決まったら、このボタンで着陸！ まずはフォルミナへ、全速前進ー！", "smile"]]
] };
function coach(i = 0) {
  document.querySelectorAll(".coached").forEach(x => x.classList.remove("coached")); document.querySelector(".coach")?.remove();
  const list = COACH[screen]; if (!list || i >= list.length) return;
  const [target, line] = list[i], el = document.createElement("div"); el.className = "coach";
  el.innerHTML = `${talkRow(line)}<div class="row"><button class="btn sub" data-coach="99">案内をとじる</button><button class="btn" data-coach="${i + 1}">${i + 1 < list.length ? "つぎへ" : "わかった！"}</button></div>`;
  app.append(el); const t = document.querySelector(target); t.classList.add("coached"); t.scrollIntoView({ block: "center" }); el.querySelector(".btn:last-child").focus({ preventScroll: true });
}
async function land(ci) { state.here = ci; save(); await go("planet", { ci }); if (!seen(`open${ci}`)) { await playScene(`open${ci}`); render(); } }

/* ===== いまの位置(どの画面でも上に出るロードマップ) ===== */
function roadTemplate() {
  const h = here(), m = screen === "mission" ? params.li : nextIn(h), ms = PLANETS[h].missions;
  const now = m < 0 ? (allDone() ? "すべての任務を解決しました" : "この惑星の任務はすべて解決しました") : `任務 ${m + 1}/${ms.length}「${ms[m].place}」${chapters[h].lessons[m][0]}`;
  return `<ol class="road" aria-label="5つの惑星のロードマップ">${PLANETS.map((p, ci) => `<li class="${chapterDone(ci) ? "done" : ""} ${ci === h ? "here" : ""}"><button data-road="${ci}" ${ci === h ? 'aria-current="step"' : ""}><canvas width="81" height="81" data-globe="${ci}" aria-hidden="true"></canvas>${ci === h ? `<canvas class="here-ship" width="42" height="24" aria-hidden="true"></canvas>` : ""}<span class="road-name">${p.name}</span><span class="road-unit">${p.unit}</span><span class="road-count">${chapterDone(ci) ? "解決" : `${doneCount(ci)}/${p.missions.length}`}</span></button></li>`).join("")}<li class="goal ${allDone() ? "done" : ""}"><span class="goal-mark" aria-hidden="true"></span><span class="road-name">帰還</span><span class="road-unit">かけら ${shards()}/5</span></li></ol>
  <p class="now"><b>いまここ</b><span>惑星${PLANETS[h].name}（${PLANETS[h].unit}）　${now}</span></p>`;
}
const NAV = [["home", "船内"], ["map", "星図"], ["planet", "惑星"], ["lab", "ラボ"], ["quest", "探究"], ["log", "記録"]];
function renderFrame() {
  app.dataset.screen = screen;
  const names = { title: "", home: "船内", shop: "お店", map: "星図", planet: `惑星${PLANETS[here()].name}`, mission: "任務", lab: "ラボ", quest: "探究", log: "記録" };
  document.querySelector("#screenName").textContent = names[screen];
  document.querySelector("#rankLabel").textContent = rank();
  document.querySelector("#xpLabel").textContent = `${state.xp} XP`;
  document.querySelector("#coinLabel").textContent = Home.yen(Home.coins());
  document.querySelector("#roadmap").innerHTML = screen === "title" ? "" : roadTemplate();
  document.querySelector("#tabs").innerHTML = NAV.map(([id, n]) => `<button data-nav="${id}" ${id === (screen === "mission" || screen === "shop" ? "planet" : screen) ? 'class="active" aria-current="page"' : ""}>${n}</button>`).join("");
  document.querySelectorAll("#roadmap .here-ship").forEach(x => Field.shipIcon(x.getContext("2d")));
}

/* ===== 各画面 ===== */
function titleTemplate() {
  const fresh = !state.done.length && !state.player;
  return `<div class="title-screen"><canvas width="320" height="180" data-anim="title" aria-hidden="true"></canvas><div class="title-copy"><h1>ORBIT MATH I</h1><p>5つの惑星をめぐる、数学Iの宇宙探索</p><button class="btn big" id="startGame">${fresh ? "探索をはじめる" : "つづきから"}</button>${fresh ? "" : `<p class="title-save">${state.player ? esc(CAST.ao.name) + "　" : ""}惑星${PLANETS[here()].name}　解決 ${state.done.length}/${totalLessons()}　${rank()}</p>`}</div></div>`;
}
function mapTemplate() {
  const ci = params.pick ?? here(), p = PLANETS[ci], next = nextPlanet(), st = chapterDone(ci) ? "解決ずみ" : ci === next ? "次の目的地" : doneCount(ci) ? "探索中" : "未探索";
  const pos = Field.MAP;
  return `<h1 class="sr">星図</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="map" aria-hidden="true"></canvas>${PLANETS.map((q, k) => `<button class="map-pin ${k === ci ? "active" : ""}" style="left:${pos[k][0] / 3.2}%;top:${pos[k][1] / 1.8}%" data-pick="${k}" aria-label="惑星${q.name}を調べる${k === here() ? "（いまここ）" : ""}"><span>${k + 1} ${q.name}</span></button>`).join("")}</div>
  <section class="win"><h2 class="win-head">${ci + 1}. 惑星${p.name}<span class="tag">${st}</span></h2><div class="win-body"><p class="unit-name">数学I「${p.unit}」<small>${p.catch}</small></p><h3>困りごと</h3><p>${p.trouble}</p><h3>「${p.unit}」が必要な理由</h3><p>${p.why}</p><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>解決 ${doneCount(ci)}/${p.missions.length}</b></div>${ci > next && !doneCount(ci) ? `<p class="note">物語の順番では、次は惑星${PLANETS[next].name}です。先にこの単元を学ぶこともできます。</p>` : ""}<button class="btn wide" data-land="${ci}">この惑星に着陸する</button></div></section></div>${allDone() ? `<button class="btn wide ending-btn" data-scene="ending">帰還の場面を見る</button>` : ""}`;
}
function planetTemplate() {
  const ci = params.ci, p = PLANETS[ci], next = nextIn(ci);
  return `<h1 class="sr">惑星${p.name}</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="planet" aria-hidden="true"></canvas>${p.missions.map((m, li) => { const [x, y] = Field.lotXY(Field.LOTS[li]); return `<button class="lot-pin ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" style="left:${x / 3.2}%;top:${(y - 2) / 1.8}%" data-mission="${li}" aria-label="任務${li + 1} ${m.place}"><span>${isDone(ci, li) ? "✓" : li + 1}</span></button>`; }).join("")}</div>
  <section class="win"><h2 class="win-head">${p.name}の任務<span class="tag">${doneCount(ci)}/${p.missions.length} 解決</span></h2><ol class="missions">${p.missions.map((m, li) => `<li><button class="mission-row ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" data-mission="${li}"><i>${isDone(ci, li) ? "✓" : li + 1}</i><span><b>${m.place}</b><small>${chapters[ci].lessons[li][0]}</small></span>${li === next ? `<img class="route-me" src="${markerSrc()}" alt="">` : ""}<em>${isDone(ci, li) ? "解決" : li === next ? "次はここ！" : "依頼あり"}</em></button></li>`).join("")}</ol>${chapterDone(ci) ? `<div class="win-body"><button class="btn wide" data-nav="map">星図にもどって次の星へ</button></div>` : ""}<div class="win-body shop-link"><button class="btn sub wide" data-shop="${ci}">お店「${SHOPS[ci].name}」をのぞく<small>${Home.yen(Home.coins())}</small></button></div></section></div>`;
}
const STEPS = ["依頼", "準備", "本番", "解決"];
function missionTemplate() {
  const { ci, li, step } = params, m = PLANETS[ci].missions[li], l = chapters[ci].lessons[li];
  const steps = `<ol class="steps">${STEPS.map((s, i) => `<li class="${i < step ? "done" : i === step ? "now" : ""}" ${i === step ? 'aria-current="step"' : ""}>${s}</li>`).join("")}</ol>`;
  const head = `<div class="mission-top"><button class="btn sub" data-back>惑星にもどる</button>${steps}</div>`;
  const pic = built => `<canvas class="fac" width="96" height="72" data-anim="${built ? "built" : "broken"}" aria-hidden="true"></canvas>`;
  if (step === 0) return `${head}<section class="win mission"><h1 class="win-head">依頼${li + 1}　${m.place}</h1><div class="win-body brief">${pic(isDone(ci, li))}<div class="talks" id="briefTalk" aria-live="polite"></div><div class="why"><h2>なぜ「${l[0]}」が必要？</h2><p>${m.why}</p></div><div class="row"><button class="btn" data-step="1">準備をはじめる（3問）</button>${isDone(ci, li) ? '<button class="btn sub" data-step="2">本番だけ解く</button>' : ""}</div></div></section>`;
  if (step === 3) return `${head}<section class="win mission clear"><h1 class="win-head">${m.place}、解決！</h1><div class="win-body">${pic(true)}<p class="reward">${params.first ? "+10 XP" : "復習完了"}<small>使った数学：${l[0]}</small></p><div class="talks">${talkRow(m.after)}</div><button class="btn wide" id="missionEnd">${params.first && chapterDone(ci) ? "星図のかけらを受けとる" : nextIn(ci) < 0 ? "惑星にもどる" : "惑星にもどって次の任務へ"}</button></div></section>`;
  return `${head}<section class="win mission"><h1 class="win-head">${step === 1 ? `準備　${l[0]}` : `本番　${m.place}`}</h1><div class="win-body"><p class="goal-line">${step === 1 ? `めあて：${l[1]}` : `準備で確かめた「${l[0]}」を使って、困りごとを解決しよう。`}</p>${step === 1 ? `<canvas class="work" width="320" height="92" data-anim="work" aria-hidden="true"></canvas>` : Fig.html(ci, li)}<div class="mini-quiz"></div><button class="btn wide" id="stepNext" hidden>${step === 1 ? "本番へ進む" : "解決した様子を見る"}</button></div></section>`;
}
function labTemplate() {
  const tab = (id, n, d) => `<button class="${activeLab === id ? "active" : ""}" data-lab="${id}"><b>${n}</b><small>${d}</small></button>`;
  return `<div class="page"><h1>ラボ</h1><p class="lede">数値を変えたとき、図形やグラフはどう変わる？ 予想してから操作してみよう。</p><section class="lab-grid"><div class="lab-menu">${tab("parabola", "放物線スキャナ", "惑星パラボ｜係数と頂点を動かす")}${tab("trig", "三角比メーター", "惑星トリゴナ｜角度と辺の比を観察する")}${tab("data", "データ望遠鏡", "惑星スタティア｜平均と散らばりを比べる")}</div><div class="lab-area" id="labArea"></div></section></div>`;
}
function parabolaLab() { return `<h2>放物線スキャナ</h2><p>a, p, q を変えて <span class="formula" id="parabolaFormula">y = x²</span> の形を観察しよう。</p><canvas id="graphCanvas" aria-label="2次関数のグラフ"></canvas><div class="control"><label>a（開きと向き）<span id="aValue">1</span></label><input id="aRange" type="range" min="-3" max="3" step="0.5" value="1"></div><div class="control"><label>p（x方向の移動）<span id="pValue">0</span></label><input id="pRange" type="range" min="-4" max="4" step="1" value="0"></div><div class="control"><label>q（y方向の移動）<span id="qValue">0</span></label><input id="qRange" type="range" min="-4" max="4" step="1" value="0"></div><div class="values"><div class="value">頂点<b id="vertexValue">(0, 0)</b></div><div class="value">軸<b id="axisValue">x = 0</b></div><div class="value">開き<b id="openValue">上向き</b></div></div>`; }
function trigLab() { return `<h2>三角比メーター</h2><p>直角三角形で角 θ を動かし、sin・cos・tan の変化を確かめよう。</p><canvas id="trigCanvas" aria-label="三角比の図"></canvas><div class="control"><label>角 θ <span id="thetaValue">35°</span></label><input id="thetaRange" type="range" min="5" max="85" step="1" value="35"></div><div class="values"><div class="value">sin θ<b id="sinValue"></b></div><div class="value">cos θ<b id="cosValue"></b></div><div class="value">tan θ<b id="tanValue"></b></div></div>`; }
function dataLab() { return `<h2>データ望遠鏡</h2><p>整数をコンマ区切りで入力し、平均値と標準偏差を観察しよう。</p><input class="data-input" id="dataInput" value="3, 5, 5, 7, 8, 10, 12" aria-label="データ入力"><div class="values"><div class="value">個数<b id="dataCount"></b></div><div class="value">平均値<b id="meanValue"></b></div><div class="value">標準偏差<b id="sdValue"></b></div></div><canvas id="dataCanvas" aria-label="データの棒グラフ"></canvas><div class="callout" id="dataNote"></div>`; }
function renderLabArea() { const area = document.querySelector("#labArea"); if (!area) return; area.innerHTML = activeLab === "parabola" ? parabolaLab() : activeLab === "trig" ? trigLab() : dataLab(); if (activeLab === "parabola") initParabola(); if (activeLab === "trig") initTrig(); if (activeLab === "data") initData(); }
function setupCanvas(canvas) { const scale = window.devicePixelRatio || 1; const rect = canvas.getBoundingClientRect(); canvas.width = Math.floor(rect.width * scale); canvas.height = Math.floor(rect.height * scale); const ctx=canvas.getContext("2d"); ctx.scale(scale,scale); return {ctx,w:rect.width,h:rect.height}; }
function drawGrid(ctx,w,h,cx,cy,unit) { ctx.clearRect(0,0,w,h); ctx.strokeStyle="rgba(157,202,255,.12)"; ctx.lineWidth=1; for(let x=cx%unit;x<w;x+=unit){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();} for(let y=cy%unit;y<h;y+=unit){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();} ctx.strokeStyle="rgba(180,220,255,.5)";ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(w,cy);ctx.moveTo(cx,0);ctx.lineTo(cx,h);ctx.stroke(); }
function initParabola() { const ids=["aRange","pRange","qRange"]; const redraw=()=>{ const a=Number(document.querySelector("#aRange").value)||.1,p=Number(document.querySelector("#pRange").value),q=Number(document.querySelector("#qRange").value); document.querySelector("#aValue").textContent=a;document.querySelector("#pValue").textContent=p;document.querySelector("#qValue").textContent=q; document.querySelector("#parabolaFormula").textContent=`y = ${a}(x ${p<0?"+":"-"} ${Math.abs(p)})² ${q<0?"-":"+"} ${Math.abs(q)}`;document.querySelector("#vertexValue").textContent=`(${p}, ${q})`;document.querySelector("#axisValue").textContent=`x = ${p}`;document.querySelector("#openValue").textContent=a>0?"上向き":"下向き"; const {ctx,w,h}=setupCanvas(document.querySelector("#graphCanvas")); const u=Math.min(w/14,h/10),cx=w/2,cy=h/2;drawGrid(ctx,w,h,cx,cy,u);ctx.strokeStyle="#6de2ff";ctx.lineWidth=2.5;ctx.beginPath();for(let px=0;px<=w;px++){const x=(px-cx)/u;const y=a*(x-p)**2+q;const py=cy-y*u;if(px===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.stroke();ctx.fillStyle="#71edb5";ctx.beginPath();ctx.arc(cx+p*u,cy-q*u,4,0,Math.PI*2);ctx.fill(); }; ids.forEach(id=>document.querySelector(`#${id}`).addEventListener("input",redraw));redraw(); }
function initTrig() { const redraw=()=>{const theta=Number(document.querySelector("#thetaRange").value), rad=theta*Math.PI/180;document.querySelector("#thetaValue").textContent=`${theta}°`;document.querySelector("#sinValue").textContent=Math.sin(rad).toFixed(3);document.querySelector("#cosValue").textContent=Math.cos(rad).toFixed(3);document.querySelector("#tanValue").textContent=Math.tan(rad).toFixed(3);const {ctx,w,h}=setupCanvas(document.querySelector("#trigCanvas"));const o={x:44,y:h-35},r=Math.min(w-90,h-65);const p={x:o.x+r*Math.cos(rad),y:o.y-r*Math.sin(rad)};ctx.strokeStyle="rgba(157,202,255,.14)";ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,o.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle="#6de2ff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,o.y);ctx.lineTo(p.x,p.y);ctx.closePath();ctx.stroke();ctx.strokeStyle="#a58bff";ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle="#eaf3ff";ctx.font="13px DM Mono";ctx.fillText("θ",o.x+26,o.y-10);ctx.fillText("adjacent",o.x+r/2-25,o.y+21);ctx.fillText("opposite",p.x+7,(p.y+o.y)/2);ctx.fillText("hypotenuse",o.x+r*Math.cos(rad)/2-27,o.y-r*Math.sin(rad)/2-10);};document.querySelector("#thetaRange").addEventListener("input",redraw);redraw(); }
function initData() { const redraw=()=>{let nums=document.querySelector("#dataInput").value.normalize("NFKC").split(/[,、\s]+/).filter(Boolean).map(Number).filter(n=>Number.isFinite(n));if(!nums.length) nums=[0];const mean=nums.reduce((a,b)=>a+b,0)/nums.length;const sd=Math.sqrt(nums.reduce((s,n)=>s+(n-mean)**2,0)/nums.length);document.querySelector("#dataCount").textContent=nums.length;document.querySelector("#meanValue").textContent=mean.toFixed(2);document.querySelector("#sdValue").textContent=sd.toFixed(2);document.querySelector("#dataNote").textContent=sd > mean*.45 ? "値の散らばりが比較的大きいデータです。平均との差に注目してみよう。" : "値が平均の近くに集まっています。別の値を足して変化を観察してみよう。";const {ctx,w,h}=setupCanvas(document.querySelector("#dataCanvas"));ctx.clearRect(0,0,w,h);const max=Math.max(...nums,1),gap=8,bw=Math.max(10,(w-gap*(nums.length+1))/nums.length);nums.forEach((n,i)=>{const bh=(n/max)*(h-35);const x=gap+i*(bw+gap),y=h-22-bh;ctx.fillStyle="rgba(109,226,255,.76)";ctx.fillRect(x,y,bw,bh);ctx.fillStyle="#9eafc9";ctx.font="10px DM Mono";ctx.fillText(String(n),x+2,h-6)});const y=h-22-(mean/max)*(h-35);ctx.strokeStyle="#ffd36d";ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);};document.querySelector("#dataInput").addEventListener("input",redraw);redraw(); }


function questTemplate() { const qs=[["数と式","学校の売店で、2種類の商品を組み合わせたときの利益をどう式で表せる？","変数の置き方、条件、不等式までを1枚にまとめよう。"],["2次関数","放物線を使って、校庭にボールを投げる軌道を設計できる？","頂点とx切片が何を表すか、グラフで説明しよう。"],["図形と計量","校舎の高さを直接測らずに求めるには？","安全な場所から角度と距離を測り、三角比で見積もろう。"],["データの分析","クラスの学習時間の『典型』は平均値だけで表せる？","平均値・中央値・箱ひげ図の役割を比べよう。"],["集合と論証","『偶数の2乗は偶数』を、誰もが納得する形で示せる？","仮定・結論・証明の筋道を言葉と式で書こう。"],["横断ミッション","身の回りの疑問を1つ、数学Iの道具で分析しよう。","問い、予想、調べる方法、結論の4段階で記録しよう。 "]];return `<div class="page"><h1>探究</h1><p class="lede">正解を急がず、観察、予想、検証、説明を行き来しよう。好きなテーマを選んで、ノートに記録してみよう。</p><section class="quest-grid">${qs.map((q,i)=>`<article class="win quest"><h2 class="win-head">${q[0]}</h2><div class="win-body"><h3>${q[1]}</h3><p>${q[2]}</p><button class="btn sub" data-quest="${i}">探究カードを使う</button></div></article>`).join("")}</section></div>`; }

function logTemplate() {
  const ids = Object.keys(SCENES), met = seen("close4");
  return `<div class="page"><h1>記録</h1><section class="win"><h2 class="win-head">探索の成果<span class="tag">${rank()}</span></h2><div class="win-body"><p class="big-number">${state.xp}<small> XP　解決 ${state.done.length}/${totalLessons()}　かけら ${shards()}/5</small></p><ul class="unit-list">${PLANETS.map((p, ci) => `<li><span>${p.unit}</span><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>${doneCount(ci)}/${p.missions.length}</b></div></li>`).join("")}</ul></div></section>
  <section class="win"><h2 class="win-head">主人公の設定</h2><div class="win-body profile"><label>名前（8文字まで）<input id="playerName" maxlength="16" autocomplete="off" value="${state.player ? esc(CAST.ao.name) : ""}" placeholder="アオ"></label><div class="bodies">${bodyButtons()}</div><button class="btn" id="saveProfile">この設定にする</button><p>名前は、この端末のブラウザの中だけに保存されます。</p></div></section>
  <section class="win"><h2 class="win-head">航海日誌<span class="tag">${ids.filter(sceneOpen).length}/${ids.length}話</span></h2><div class="win-body scene-grid">${ids.map(id => sceneOpen(id) ? `<button class="scene-card" data-scene="${id}"><canvas width="320" height="180" data-still="${id}" aria-hidden="true"></canvas><span>${SCENES[id].title}</span></button>` : `<div class="scene-card locked"><div class="scene-lock">？</div><span>物語を進めるとひらく</span></div>`).join("")}</div></section>
  <section class="win"><h2 class="win-head">ORBIT の乗員</h2><div class="win-body crew-grid">${Object.entries(CAST).map(([id, p]) => { const core = id === "sigma" && met; return `<article class="crew ${id === "sigma" && !met ? "unknown" : ""}"><img class="${p.full ? "full" : ""}" src="${faceSrc(id)}" alt=""><div><h3>${esc(p.name)}<small>${core ? "航法コア" : p.role}</small></h3><p>${core ? "ORBIT そのもの。衝突を防ぐために船を止め、理由を確かめられる人を412日間待っていた。" : esc(say(p.bio))}</p></div></article>`; }).join("")}</div></section>
  <button class="btn sub" id="resetProgress">学習記録をリセット</button></div>`;
}

function render() {
  view.innerHTML = { title: titleTemplate, home: Home.homeTemplate, shop: Home.shopTemplate, map: mapTemplate, planet: planetTemplate, mission: missionTemplate, lab: labTemplate, quest: questTemplate, log: logTemplate }[screen]();
  renderFrame();
  document.querySelectorAll("canvas[data-globe]").forEach(x => x.getContext("2d").drawImage(Field.globe(Number(x.dataset.globe)), 0, 0));
  view.querySelectorAll("canvas[data-still]").forEach(x => Scene.still(x, x.dataset.still));
  t0 = performance.now(); paint(t0);
  if (screen === "lab") renderLabArea();
  if (screen === "mission" && params.step === 0) typeTalks(view.querySelector("#briefTalk"), PLANETS[params.ci].missions[params.li].talk);
  if (screen === "mission" && (params.step === 1 || params.step === 2)) startQuiz();
}
let work = { solved: 0, good: -9, bad: -9 };
function startQuiz() {
  work = { solved: 0, good: -9, bad: -9 };
  const { ci, li, step } = params, l = chapters[ci].lessons[li], next = view.querySelector("#stepNext");
  const pass = () => { if (step === 2) complete(ci, li); next.hidden = false; };
  if (step === 1) mountQuiz(view.querySelector(".mini-quiz"), stageQuestions(ci, li, l.slice(2)), pass, { label: "準備の問題", lead: i => QTALK[`${ci}-${li}`][i], passed: "準備完了！ 本番に進めます。", onAnswer: (ok, _, solved) => { const t = (performance.now() - t0) / 1000; if (ok) work = { ...work, solved, good: t }; else work = { ...work, bad: t }; } });
  else mountQuiz(view.querySelector(".mini-quiz"), [PLANETS[ci].missions[li].real], pass, { label: "本番の問題", lead: () => QTALK[`${ci}-${li}`][3], passed: "正解！ 困りごとが解決しました。", onAnswer: (ok, i) => Fig.play(view, ci, li, i), onAsk: () => { view.querySelector(".figbox").outerHTML = Fig.html(ci, li); } });
}
function complete(ci, li) {
  if (isDone(ci, li)) { params.first = params.first || false; Home.reward(ci, li, false); return updateFrame(); }
  params.first = true; state.done.push(lessonId(ci, li)); state.xp += 10; (state.log ||= []).push({ name: `${chapters[ci].title}｜${chapters[ci].lessons[li][0]}` }); save(); Home.reward(ci, li, true); updateFrame();
}
function updateFrame() { // 画面はそのままで、上の表示だけ新しくする
  renderFrame(); document.querySelectorAll("#roadmap canvas[data-globe]").forEach(x => x.getContext("2d").drawImage(Field.globe(Number(x.dataset.globe)), 0, 0));
}
async function endMission() {
  const { ci, first } = params;
  if (first && chapterDone(ci)) { await playScene(`close${ci}`); if (allDone()) await playScene("ending"); return go("map", { pick: nextPlanet() }); }
  go("planet", { ci });
}

/* キャンバスの動き */
let t0 = performance.now(), last = 0;
function paint(now) {
  const t = calm.matches ? 1.5 : (now - t0) / 1000;
  view.querySelectorAll("canvas[data-anim]").forEach(x => {
    const g = x.getContext("2d"), kind = x.dataset.anim;
    if (Home.paint(x, kind, t)) return;
    if (kind === "map" || kind === "title") Field.starmap(g, t, here(), chapters.map((_, ci) => doneCount(ci) / chapters[ci].lessons.length), allDone());
    else if (kind === "planet") Field.planet(g, params.ci, t, doneFlags(params.ci));
    else if (kind === "work") Field.work(g, params.ci, params.li, t, work);
    else Field.facility(g, params.ci, params.li, t, kind === "built");
  });
}
requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); if (document.hidden || now - last < (calm.matches ? 1000 : 50) || document.querySelector(".scene")) return; last = now; paint(now); });

/* 操作はすべてここで受ける */
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || busy) return; const d = b.dataset;
  if (Home.click(d)) return;
  if (d.coach !== undefined) return coach(Number(d.coach));
  if (d.body) { view.querySelectorAll("[data-body]").forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); }); return; }
  if (b.id === "saveProfile") { setPlayer({ name: view.querySelector("#playerName").value, body: view.querySelector(".body-pick.active")?.dataset.body || "girl" }); render(); return showToast(`${CAST.ao.name}の設定を保存しました`); }
  if (b.id === "startGame") return start();
  if (b.id === "stepNext") return go("mission", { ...params, step: params.step + 1 });
  if (b.id === "missionEnd") return endMission();
  if (b.id === "resetProgress") { if (confirm("学習記録をリセットしますか？ コインと船内の品物も消えます。")) { localStorage.removeItem(STORAGE_KEY); location.reload(); } return; }
  if (d.nav) return go(d.nav, d.nav === "planet" ? { ci: here() } : d.nav === "map" ? { pick: nextPlanet() } : {});
  if (d.road !== undefined) return go("map", { pick: Number(d.road) });
  if (d.pick !== undefined) { params.pick = Number(d.pick); render(); view.querySelector(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); return; }
  if (d.land !== undefined) return land(Number(d.land));
  if (d.mission !== undefined) return go("mission", { ci: params.ci, li: Number(d.mission), step: 0 });
  if (d.step !== undefined) return go("mission", { ...params, step: Number(d.step) });
  if (d.back !== undefined) return go("planet", { ci: params.ci });
  if (d.scene) return playScene(d.scene).then(render);
  if (d.lab) { activeLab = d.lab; return render(); }
  if (d.quest !== undefined) return showToast("探究カードをノートに写して、予想から書き始めよう。");
  if (b.classList.contains("brand")) return go("title");
});
render();
