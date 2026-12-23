/* 画面の本体。画面は1つずつ切り替わります: title(タイトル) → course(科目) → home(船内) → map(星図) → planet(惑星) 。任務は、会話の画面(Scene)で進みます。
   ほかに shop(お店) lab(ラボ) quest(ロクのデータベース。中身は columns.js) log(記録) save(セーブデータ)。船内とお店は home.js、ラボは labs.js、会話シーンは scenes.js、惑星の絵は field.js、惑星と任務の中身は planets.js。 */
const state = Save.first(); // いま遊んでいるセーブデータ。切り替えると中身が入れ替わる(save.js)
applyPlayer(state.player);
function setPlayer(p) { state.player = { body: "girl", ...state.player, ...p }; state.player.name = cleanName(state.player.name); applyPlayer(state.player); save(); }
const bodyButtons = () => Object.entries(BODIES).map(([id, b]) => `<button type="button" class="body-pick ${state.player?.body === id ? "active" : ""}" data-body="${id}" aria-pressed="${state.player?.body === id}"><img src="${imgSrc(b.faces.normal)}" alt=""><span>${b.label}</span></button>`).join("");
const app = document.querySelector("#app"), view = document.querySelector("#view"), wipe = document.querySelector("#wipe"), toast = document.querySelector("#toast");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
let screen = "title", params = {}, busy = false, toastTimer = 0;

const lessonId = (ci, li) => `${ci}-${li}`;
const isDone = (ci, li) => state.done.includes(lessonId(ci, li));
const doneFlags = ci => chapters[ci].lessons.map((_, li) => isDone(ci, li));
const doneCount = ci => doneFlags(ci).filter(Boolean).length;
// 惑星の解決。一度すべて解決した惑星は state.cleared に残すので、あとで任務が増えても、かけらやコインは減らない
const chapterDone = ci => (state.cleared || []).includes(ci) || doneCount(ci) === chapters[ci].lessons.length;
let clearedNow = -1; // いちばん新しい解決で、はじめて全部そろった惑星の番号。なければ -1
// 難しさ。任務の lv(1〜3)を★で見せる。lv のない任務には出さない
const LEVELS = [[1, "基本", "習った式や決まりを1回使う"], [2, "標準", "式を立てるか、2段階で考える"], [3, "挑戦", "条件を読み分けるか、3段階以上で考える"]];
const stars = m => m.lv ? "★".repeat(m.lv) + "☆".repeat(3 - m.lv) : "";
const levelTag = m => m.lv ? `<span class="lv lv${m.lv}" role="img" aria-label="難しさ${m.lv}、${LEVELS[m.lv - 1][1]}">${stars(m)}</span>` : "";
const levelGuide = ms => ms.some(m => m.lv) ? `<dl class="lv-guide" aria-label="難しさの目安">${LEVELS.map(([n, name, text]) => `<div><dt>${levelTag({ lv: n })}${name}</dt><dd>${text}</dd></div>`).join("")}</dl>` : "";
// いまの科目。list() はその科目の惑星の番号
const course = () => COURSES[courseNo()];
const courseNo = () => COURSES[state.course]?.ready ? state.course : 0;
const list = () => planetsOf(courseNo());
const allDone = (k = courseNo()) => COURSES[k].ready && planetsOf(k).every(chapterDone);
const totalLessons = (k = courseNo()) => COURSES[k].ready ? planetsOf(k).reduce((n, ci) => n + chapters[ci].lessons.length, 0) : 0;
const doneIn = (k = courseNo()) => COURSES[k].ready ? planetsOf(k).reduce((n, ci) => n + doneCount(ci), 0) : 0;
const foundIn = (k = courseNo()) => COURSES[k].ready ? planetsOf(k).filter(chapterDone).length : 0;
const nextIn = ci => doneFlags(ci).indexOf(false);
const nextPlanet = () => list().find(ci => !chapterDone(ci)) ?? list().at(-1);
const here = () => state.at?.[courseNo()] ?? (courseNo() === 0 && Number.isInteger(state.here) ? state.here : nextPlanet()); // 科目ごとの現在地
const shards = () => chapters.filter((_, ci) => chapterDone(ci)).length;
const seen = id => state.scenes.includes(id);
const esc = text => text.replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m]));
const RANKS = [[0, "見習い隊員"], [50, "探査員"], [100, "上級探査員"], [160, "副隊長"], [220, "伝説の航海士"], [330, "銀河の案内人"], [500, "銀河の探検王"], [730, "宇宙いちの航海士"]];
const rank = (xp = state.xp) => RANKS.filter(([need]) => xp >= need).pop()[1];
function save() { if (!Save.write()) showToast("この端末では学習記録を保存できません"); }
function showToast(text) { toast.textContent = text; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2800); }

function sceneOpen(id) { const k = COURSES.findIndex(c => c.end === id), ci = Number(id.replace(/\D/g, "")); if (k >= 0) return allDone(k); return !/^(open|close)\d+$/.test(id) ? true : id.startsWith("open") ? seen(id) || doneCount(ci) > 0 : chapterDone(ci); }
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
  if (guide) state.guide = ["map"]; // 初めての人には、船内のあと星図でも案内を出す
  if (state.course === undefined) { if (!seen("depart")) { save(); return go("course"); } state.course = 0; }
  await goHome();
}
// 科目を選ぶ。はじめて選んだ科目では、旅立ちの場面を見る
async function pickCourse(k) {
  if (!COURSES[k].ready) return; state.course = k; save();
  if (!seen(COURSES[k].open)) await playScene(COURSES[k].open);
  await (state.homeGuide ? go("map", { pick: here() }) : goHome());
}
async function goHome() {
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
  ["[data-land]", ["ao", "行き先が決まったら、このボタンで着陸！ 全速前進ー！", "smile"]]
] };
function coach(i = 0) {
  document.querySelectorAll(".coached").forEach(x => x.classList.remove("coached")); document.querySelector(".coach")?.remove();
  const list = COACH[screen]; if (!list || i >= list.length) return;
  const [target, line] = list[i], el = document.createElement("div"); el.className = "coach";
  el.innerHTML = `${talkRow(line)}<div class="row"><button class="btn sub" data-coach="99">案内をとじる</button><button class="btn" data-coach="${i + 1}">${i + 1 < list.length ? "つぎへ" : "わかった！"}</button></div>`;
  app.append(el); const t = document.querySelector(target); t.classList.add("coached"); t.scrollIntoView({ block: "center" }); el.querySelector(".btn:last-child").focus({ preventScroll: true });
}
async function land(ci) { state.at = { ...state.at, [courseNo()]: ci }; if (ci < 5) state.here = ci; save(); await go("planet", { ci }); if (!seen(`open${ci}`)) { await playScene(`open${ci}`); render(); } }

/* ===== いまの位置(どの画面でも上に出るロードマップ) ===== */
function roadTemplate() {
  const h = here(), m = nextIn(h), ms = PLANETS[h].missions;
  const now = m < 0 ? (allDone() ? "すべての任務を解決しました" : "この惑星の任務はすべて解決しました") : `任務 ${m + 1}/${ms.length}「${ms[m].place}」${chapters[h].lessons[m][0]} ${stars(ms[m])}`;
  return `<ol class="road" aria-label="${course().name}のロードマップ" style="--n:${list().length + 1}">${list().map(ci => [PLANETS[ci], ci]).map(([p, ci]) => `<li class="${chapterDone(ci) ? "done" : ""} ${ci === h ? "here" : ""}"><button data-road="${ci}" ${ci === h ? 'aria-current="step"' : ""}><canvas width="81" height="81" data-globe="${ci}" aria-hidden="true"></canvas>${ci === h ? `<img class="here-ship" src="${imgSrc("ship-s")}" alt="">` : ""}<span class="road-name">${p.name}</span><span class="road-unit">${p.unit}</span><span class="road-count">${chapterDone(ci) ? "解決" : `${doneCount(ci)}/${p.missions.length}`}</span></button></li>`).join("")}<li class="goal ${allDone() ? "done" : ""}">${courseNo() ? `<canvas class="goal-pic" width="40" height="40" data-goal="${courseNo()}" aria-hidden="true"></canvas>` : `<span class="goal-mark" aria-hidden="true"></span>`}<span class="road-name">${course().goal}</span><span class="road-unit">${course().token} ${foundIn()}/${list().length}</span></li></ol>
  <p class="now"><button class="course-chip" data-nav="course" aria-label="科目をえらぶ。いまは${course().name}">${course().name}<i aria-hidden="true">▼</i></button><b>いまここ</b><span>惑星${PLANETS[h].name}（${PLANETS[h].unit}）　${now}</span></p>`;
}
const NAV = [["home", "船内"], ["map", "星図"], ["planet", "惑星"], ["lab", "ラボ"], ["quest", DB.tab], ["log", "記録"]];
function renderFrame() {
  app.dataset.screen = screen; Sound.screen(screen, params.ci);
  const names = { title: "", course: "科目", home: "船内", shop: "お店", map: "星図", planet: `惑星${PLANETS[here()].name}`, lab: "ラボ", quest: DB.name, log: "記録", save: "セーブデータ" };
  document.querySelector("#screenName").textContent = names[screen];
  document.querySelector("#rankLabel").textContent = rank();
  document.querySelector("#xpLabel").textContent = `${state.xp} XP`;
  document.querySelector("#coinLabel").textContent = Home.yen(Home.coins());
  document.querySelector("#roadmap").innerHTML = screen === "title" || screen === "course" ? "" : roadTemplate();
  document.querySelector("#tabs").innerHTML = NAV.map(([id, n]) => `<button data-nav="${id}" ${id === (screen === "shop" ? "planet" : screen) ? 'class="active" aria-current="page"' : ""}>${n}</button>`).join("");
}

/* ===== 各画面 ===== */
function titleTemplate() {
  return `<div class="title-screen">${Sound.buttons()}<canvas width="320" height="180" data-anim="title" aria-hidden="true"></canvas><div class="title-copy"><h1>ORBIT MATH</h1><p>数学Ⅰ・A・Ⅱ・Bの惑星をめぐる宇宙探索</p>${Save.title()}</div></div>`;
}
function courseTemplate() {
  return `<div class="page"><h1>科目をえらぶ</h1><p class="lede">どの科目から始めても、あとで変えてもだいじょうぶ。名前、XP、コイン、船内の品物は、すべての科目で共通です。</p><section class="course-grid">${COURSES.map((c, k) => { const n = doneIn(k), all = totalLessons(k), now = state.course === k; return `<article class="win course ${c.ready ? "" : "soon"}"><h2 class="win-head">${c.name}<span class="tag">${!c.ready ? "準備中" : allDone(k) ? "すべて解決" : now ? "いまの科目" : n ? "探索中" : "未探索"}</span></h2><div class="win-body"><p class="unit-name">${c.chart}</p><p>${c.text}</p><ol class="course-units">${c.units.map((u, i) => `<li>${c.ready ? `<canvas width="81" height="81" data-globe="${c.from + i}" aria-hidden="true"></canvas>` : `<span class="no-globe" aria-hidden="true">？</span>`}<span><b>${u}</b>${c.ready ? `<small>惑星${PLANETS[c.from + i].name}　${chapterDone(c.from + i) ? "解決" : `${doneCount(c.from + i)}/${PLANETS[c.from + i].missions.length}`}</small>` : ""}</span></li>`).join("")}</ol>${c.ready ? `<div class="gauge"><span style="width:${n / all * 100}%"></span><b>解決 ${n}/${all}</b></div><button class="btn wide" data-course="${k}">${now ? "この科目をつづける" : n ? "この科目にもどる" : "この科目で旅に出る"}</button>` : `<button class="btn wide" disabled>この星図は準備中です</button>`}</div></article>`; }).join("")}</section></div>`;
}
function mapTemplate() {
  const ci = params.pick ?? here(), p = PLANETS[ci], next = nextPlanet(), st = chapterDone(ci) ? "解決ずみ" : ci === next ? "次の目的地" : doneCount(ci) ? "探索中" : "未探索";
  const ids = list(), pos = Field.mapOf(ids.length);
  return `<h1 class="sr">星図</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="map" aria-hidden="true"></canvas>${ids.map((k, n) => [PLANETS[k], k, n]).map(([q, k, n]) => `<button class="map-pin ${k === ci ? "active" : ""}" style="left:${pos[n][0] / 3.2}%;top:${pos[n][1] / 1.8}%" data-pick="${k}" aria-label="惑星${q.name}を調べる${k === here() ? "（いまここ）" : ""}"><span>${n + 1} ${q.name}</span></button>`).join("")}</div>
  <section class="win"><h2 class="win-head">${ids.indexOf(ci) + 1}. 惑星${p.name}<span class="tag">${st}</span></h2><div class="win-body"><p class="unit-name">${course().name}「${p.unit}」<small>${p.catch}</small></p><h3>困りごと</h3><p>${p.trouble}</p><h3>「${p.unit}」が必要な理由</h3><p>${p.why}</p><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>解決 ${doneCount(ci)}/${p.missions.length}</b></div>${ci > next && !doneCount(ci) ? `<p class="note">物語の順番では、次は惑星${PLANETS[next].name}です。先にこの単元を学ぶこともできます。</p>` : ""}<button class="btn wide" data-land="${ci}">この惑星に着陸する</button></div></section></div>${allDone() ? `<button class="btn wide ending-btn" data-scene="${course().end}">${course().goal}の場面を見る</button>` : ""}`;
}
function planetTemplate() {
  const ci = params.ci, p = PLANETS[ci], next = nextIn(ci);
  return `<h1 class="sr">惑星${p.name}</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="planet" aria-hidden="true"></canvas>${p.missions.map((m, li) => { const [x, y] = Field.lotXY(Field.LOTS[li]); return `<button class="lot-pin ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" style="left:${x / 3.2}%;top:${(y - 2) / 1.8}%" data-mission="${li}" aria-label="任務${li + 1} ${m.place}"><span>${isDone(ci, li) ? "✓" : li + 1}</span></button>`; }).join("")}</div>
  <section class="win"><h2 class="win-head">${p.name}の任務<span class="tag">${doneCount(ci)}/${p.missions.length} 解決</span></h2><ol class="missions">${p.missions.map((m, li) => `<li><button class="mission-row ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" data-mission="${li}"><i>${isDone(ci, li) ? "✓" : li + 1}</i><span><b>${m.place}</b><small>${chapters[ci].lessons[li][0]}${levelTag(m)}</small></span>${li === next ? `<img class="route-me" src="${imgSrc("ship-s")}" alt="">` : ""}<em>${isDone(ci, li) ? "解決" : li === next ? (chapterDone(ci) ? "新しい依頼" : "次はここ！") : "依頼あり"}</em></button></li>`).join("")}</ol>${levelGuide(p.missions)}${chapterDone(ci) ? `<div class="win-body"><button class="btn wide" data-nav="map">星図にもどって次の星へ</button></div>` : ""}<div class="win-body shop-link"><button class="btn sub wide" data-shop="${Home.shopOf(ci)}">${ci < 5 ? `お店「${SHOPS[ci].name}」をのぞく` : "通信販売で買い物をする"}<small>${Home.yen(Home.coins())}</small></button></div></section></div>`;
}

function logTemplate() {
  const ids = ["prologue", "tutorial", course().open, ...list().flatMap(ci => [`open${ci}`, `close${ci}`]), course().end], met = seen("close4");
  return `<div class="page"><h1>記録</h1><section class="win"><h2 class="win-head">探索の成果<span class="tag">${rank()}</span></h2><div class="win-body"><p class="big-number">${state.xp}<small> XP　${COURSES.filter(c => c.ready).length}科目で解決 ${state.done.length}</small></p>${COURSES.map((c, k) => c.ready ? `<h3>${c.name}　${c.token} ${foundIn(k)}/${c.size}</h3><ul class="unit-list">${planetsOf(k).map(ci => [PLANETS[ci], ci]).map(([p, ci]) => `<li><span>${p.unit}</span><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>${doneCount(ci)}/${p.missions.length}</b></div></li>`).join("")}</ul>` : "").join("")}</div></section>
  <section class="win"><h2 class="win-head">主人公の設定</h2><div class="win-body profile"><label>名前（8文字まで）<input id="playerName" maxlength="16" autocomplete="off" value="${state.player ? esc(CAST.ao.name) : ""}" placeholder="アオ"></label><div class="bodies">${bodyButtons()}</div><button class="btn" id="saveProfile">この設定にする</button><p>名前は、この端末のブラウザの中だけに保存されます。</p></div></section>
  ${Sound.panel()}
  <section class="win"><h2 class="win-head">航海日誌（${course().name}）<span class="tag">${ids.filter(sceneOpen).length}/${ids.length}話</span></h2><div class="win-body scene-grid">${ids.map(id => sceneOpen(id) ? `<button class="scene-card" data-scene="${id}"><canvas width="320" height="180" data-still="${id}" aria-hidden="true"></canvas><span>${SCENES[id].title}</span></button>` : `<div class="scene-card locked"><div class="scene-lock">？</div><span>物語を進めるとひらく</span></div>`).join("")}</div></section>
  <section class="win"><h2 class="win-head">ORBIT の乗員</h2><div class="win-body crew-grid">${Object.entries(CAST).map(([id, p]) => { const core = id === "sigma" && met; return `<article class="crew ${id === "sigma" && !met ? "unknown" : ""}"><img class="${p.full ? "full" : ""}" src="${faceSrc(id)}" alt=""><div><h3>${esc(p.name)}<small>${core ? "航法コア" : p.role}</small></h3><p>${core ? "ORBIT そのもの。衝突を防ぐために船を止め、理由を確かめられる人を412日間待っていた。" : esc(say(p.bio))}</p></div></article>`; }).join("")}</div></section>
  ${Save.panel()}</div>`;
}

function render() {
  view.innerHTML = { title: titleTemplate, course: courseTemplate, home: Home.homeTemplate, shop: Home.shopTemplate, map: mapTemplate, planet: planetTemplate, lab: () => Labs.template(params), quest: Columns.template, log: logTemplate, save: Save.template }[screen]();
  renderFrame();
  document.querySelectorAll("canvas[data-globe]").forEach(x => x.getContext("2d").drawImage(Field.globe(Number(x.dataset.globe)), 0, 0));
  document.querySelectorAll("canvas[data-goal]").forEach(x => Field.goal(x.getContext("2d"), Number(x.dataset.goal), 20, 24, allDone()));
  view.querySelectorAll("canvas[data-still]").forEach(x => Scene.still(x, x.dataset.still));
  t0 = performance.now(); paint(t0);
  if (screen === "lab") Labs.mount(view); else if (screen === "planet") Labs.link(view, params.ci);
}
/* ===== 任務 =====
   チュートリアルと同じ会話の画面で、依頼 → 準備3問 → 本番 → 解決と進む。セリフは planets.js と talks.js、本番の図は figures.js */
const any = list => list[Math.floor(Math.random() * list.length)];
const shuffled = n => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function missionScene(ci, li, onSolve) {
  const m = PLANETS[ci].missions[li], l = chapters[ci].lessons[li], key = `${ci}-${li}`;
  const answer = (text, ok) => ["ao", any(TALK.answer).replace("{ans}", () => text), ok ? "smile" : "serious"];
  // 問題1つ分。選択肢の順番は、任務を始めるたびに変わる。ok と ng には元の番号を渡す
  const quiz = ([text, choices, right, why], { ok, ng, pick }) => {
    const order = shuffled(choices.length);
    return { ask: [text, order.map(i => choices[i]), order.indexOf(right)], pick: pick && ((i, root) => pick(order[i], root)),
      ok: i => [answer(choices[order[i]], true), ...ok(order[i], ["mio", `正解は「${choices[right]}」。${why}`, "smile"])],
      ng: (i, miss) => [answer(choices[order[i]], false), ...ng(order[i], miss), ...(miss > 1 ? [["mio", `いっしょに確かめよう。正解は「${choices[right]}」。${why}`], ["mio", "わかったら、もう一度選んでみな。"]] : [])] };
  };
  const prep = stageQuestions(ci, li, l.slice(2)).flatMap((x, n) => [
    { head: `準備 ${n + 1}/3｜${l[0]}` }, QTALK[key][n],
    quiz(x, { ok: (_, why) => [why], ng: (_, miss) => miss > 1 ? [any(TALK.wrong)] : [any(TALK.wrong), ["mio", HINT[key][n]]] })
  ]);
  const say = Fig.all[key].say, real = quiz(m.real, {
    pick: (i, root) => Fig.play(root, ci, li, i),
    ok: (i, why) => { const first = onSolve(), coin = Home.reward(ci, li, first); return [["n", say[i]], any(TALK.correct), why, { head: `解決｜${m.place}`, fig: null, do: () => Sound.se("solve") }, m.after, ["n", first ? `「${m.place}」の任務を解決した！ 10 XP と、${coin}を手に入れた。` : `「${m.place}」の復習が完了した！${coin && ` 復習のお礼に、${coin}をもらった。`}`], ...(first ? Columns.news(ci, li) : [])]; },
    ng: i => [["n", say[i]], any(TALK.wrong), { fig: [ci, li] }]
  });
  return { title: `依頼${li + 1}｜${m.place}`, quit: "惑星にもどる", steps: [{ bg: `job${key}`, lines: [
    ...(isDone(ci, li) ? [["mio", `「${m.place}」は、もう解決ずみだよ。復習するかい？`, "smile"], { choice: [["はじめから解く", []], ["本番だけ解く", [], "real"]] }] : []),
    ...m.talk, ["n", m.why], ...prep,
    { mark: "real", do: fx => { fx.step = 3; } }, { head: `本番${stars(m)}｜${m.place}`, fig: [ci, li] }, QTALK[key][3], real
  ] }] };
}
async function startMission(ci, li) {
  let first = false;
  const how = await Scene.play(missionScene(ci, li, () => first = complete(ci, li)));
  if (first && clearedNow === ci) { Sound.se("clear"); await playScene(`close${ci}`); if (allDone()) { await playScene(course().end); return go("home", { room: Home.roomFor(courseNo()) }); } return go("map", { pick: nextPlanet() }); }
  render(); if (how !== "quit") view.querySelector(".mission-row.next")?.focus({ preventScroll: true });
}
// 解決を記録する。はじめて解決したときだけ XP を足して true を返す
function complete(ci, li) {
  if (isDone(ci, li)) return false;
  const before = chapterDone(ci); state.done.push(lessonId(ci, li));
  clearedNow = !before && chapterDone(ci) ? ci : -1; if (clearedNow === ci) (state.cleared ||= []).push(ci);
  state.xp += 10; (state.log ||= []).push({ name: `${COURSES[courseOf(ci)].name} ${chapters[ci].title}｜${chapters[ci].lessons[li][0]}` }); save(); return true;
}

/* キャンバスの動き */
let t0 = performance.now(), last = 0;
function paint(now) {
  const t = calm.matches ? 1.5 : (now - t0) / 1000;
  view.querySelectorAll("canvas[data-anim]").forEach(x => {
    const g = x.getContext("2d"), kind = x.dataset.anim;
    if (Home.paint(x, kind, t)) return;
    if (kind === "map" || kind === "title") Field.starmap(g, t, here(), list(), chapterDone, allDone(), courseNo());
    else if (kind === "planet") Field.planet(g, params.ci, t, doneFlags(params.ci));
  });
}
requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); if (document.hidden || now - last < (calm.matches ? 1000 : 50) || document.querySelector(".scene")) return; last = now; paint(now); });

/* 操作はすべてここで受ける */
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || busy) return; const d = b.dataset;
  if (Save.click(d) || Home.click(d) || Columns.click(d) || Labs.click(d)) return;
  if (d.coach !== undefined) return coach(Number(d.coach));
  if (d.body) { view.querySelectorAll("[data-body]").forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); }); return; }
  if (b.id === "saveProfile") { setPlayer({ name: view.querySelector("#playerName").value, body: view.querySelector(".body-pick.active")?.dataset.body || "girl" }); render(); return showToast(`${CAST.ao.name}の設定を保存しました`); }
  if (d.course !== undefined) return pickCourse(Number(d.course));
  if (d.nav) return go(d.nav, d.nav === "planet" ? { ci: here() } : d.nav === "map" ? { pick: nextPlanet() } : {});
  if (d.road !== undefined) return go("map", { pick: Number(d.road) });
  if (d.pick !== undefined) { params.pick = Number(d.pick); render(); view.querySelector(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); return; }
  if (d.land !== undefined) return land(Number(d.land));
  if (d.mission !== undefined) return startMission(params.ci, Number(d.mission));
  if (d.scene) return playScene(d.scene).then(render);
  if (b.classList.contains("brand")) return go("title");
});
document.querySelector("#sound").innerHTML = Sound.buttons();
render();
