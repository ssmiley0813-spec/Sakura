/* 画面の本体。画面は1つずつ切り替わります: title(タイトル) → course(科目) → home(秘密基地) → map(地図) → planet(町) 。任務は、会話の画面(Scene)で進みます。
   ほかに shop(お店) lab(ラボ) quest(タンタのデータベース。中身は columns.js) log(記録) set(設定) save(セーブデータ) story(ストーリーを読む。story.js)。秘密基地とお店は home.js、ラボは labs.js、会話シーンは scenes.js、町の絵は field.js、町と任務の中身は planets.js。 */
const state = Save.first(); // いま遊んでいるセーブデータ。切り替えると中身が入れ替わる(save.js)
applyPlayer(state.player);
function setPlayer(p) { state.player = { body: "girl", ...state.player, ...p }; state.player.name = cleanName(state.player.name); applyPlayer(state.player); save(); }
const bodyButtons = () => Object.entries(BODIES).map(([id, b]) => `<button type="button" class="body-pick ${state.player?.body === id ? "active" : ""}" data-body="${id}" aria-pressed="${state.player?.body === id}"><img src="${imgSrc(`${era}-${id}`)}" alt=""><span>${b.label}</span></button>`).join("");
const app = document.querySelector("#app"), view = document.querySelector("#view"), wipe = document.querySelector("#wipe"), toast = document.querySelector("#toast");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
let screen = "title", params = {}, busy = false, toastTimer = 0;

const lessonId = (ci, li) => `${ci}-${li}`;
const isDone = (ci, li) => state.done.includes(lessonId(ci, li));
const doneFlags = ci => chapters[ci].lessons.map((_, li) => isDone(ci, li));
const doneCount = ci => doneFlags(ci).filter(Boolean).length;
// 町の解決。一度すべて解決した町は state.cleared に残すので、あとで任務が増えても、かけらやコインは減らない
const chapterDone = ci => (state.cleared || []).includes(ci) || doneCount(ci) === chapters[ci].lessons.length;
let clearedNow = -1; // いちばん新しい解決で、はじめて全部そろった町の番号。なければ -1
// 難しさ。任務の lv(1〜3)を★で見せる。lv のない任務には出さない
const LEVELS = [[1, "", "習った式や決まりを1回使う"], [2, "", "式を立てるか、2段階で考える"], [3, "", "条件を読み分けるか、3段階以上で考える"]];
const stars = m => m.lv ? "★".repeat(m.lv) + "☆".repeat(3 - m.lv) : "";
const levelTag = m => m.lv ? `<span class="lv lv${m.lv}" role="img" aria-label="内容の難しさ、3つのうち${m.lv}">${stars(m)}</span>` : "";
const levelGuide = ms => ms.some(m => m.lv) ? `<dl class="lv-guide" aria-label="内容の難しさの目安">${LEVELS.map(([n, name, text]) => `<div><dt>${levelTag({ lv: n })}${name}</dt><dd>${text}</dd></div>`).join("")}</dl>` : "";
// いまの科目。list() はその科目の町の番号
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
const RANKS = [[0, "見習い団員"], [50, "団員"], [100, "うでききの団員"], [160, "副団長"], [220, "団長"], [330, "町の有名人"], [500, "伝説の探検家"], [730, "なぜの博士"]];
const rank = (xp = state.xp) => RANKS.filter(([need]) => xp >= need).pop()[1];
function save() { if (!Save.write()) showToast("この端末では学習記録を保存できません"); }
function showToast(text) { toast.textContent = text; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2800); }

function sceneOpen(id) { const k = COURSES.findIndex(c => c.end === id), ci = Number(id.replace(/\D/g, "")); if (k >= 0) return allDone(k); return !/^(open|close)\d+$/.test(id) ? true : id.startsWith("open") ? seen(id) || doneCount(ci) > 0 : chapterDone(ci) && (Boss.won(ci) || seen(id)); }
async function playScene(id) { Guide.close(); const how = await Scene.play(id); if (!seen(id)) { state.scenes.push(id); save(); } return how; }

/* 画面の切り替え。いったん暗くして、次の画面だけを出す。quiet なら、初めての画面の案内(guides.js)を出さない */
async function go(name, p = {}, quiet = false) {
  if (busy) return; busy = true; Guide.close();
  wipe.classList.add("on"); await wait(260);
  try { Home.enter(name, p); screen = name; params = p; render(); view.scrollTop = 0; window.scrollTo(0, 0); }
  finally { wipe.classList.remove("on"); await wait(200); busy = false; } // 描画に失敗しても、暗いままにしない
  const head = view.querySelector("h1"); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
  if (!quiet) Guide.next();
}
async function start() {
  if (!state.player || !seen("prologue")) await playScene("prologue");
  if (!state.player) setPlayer({});
  if (!seen("tutorial")) await playScene("tutorial");
  if (state.course === undefined) { if (!seen("depart")) { save(); return go("course"); } state.course = 0; }
  if (!seen(course().open)) await playScene(course().open);
  await go("home");
}
// 科目を選ぶ。その科目の任務を1つも解決していないうちは、選ぶたびに旅立ちの場面を見る
async function pickCourse(k) {
  if (!COURSES[k].ready) return; state.course = k; save();
  if (!seen(COURSES[k].open) || !doneIn(k)) await playScene(COURSES[k].open);
  await (state.guides.includes("home") ? go("map", { pick: here() }) : go("home"));
}
async function land(ci) { state.at = { ...state.at, [courseNo()]: ci }; if (ci < 5) state.here = ci; save(); const fresh = !seen(`open${ci}`); await go("planet", { ci }, fresh); if (fresh) { await playScene(`open${ci}`); render(); Guide.next(); } }

/* ===== いまの位置(どの画面でも上に出るロードマップ) ===== */
function roadTemplate() {
  const h = here(), m = nextIn(h), ms = PLANETS[h].missions;
  const now = m < 0 ? (allDone() ? "すべての任務を解決しました" : Boss.waiting(h) ? "任務はすべて解決。でも、この町には、まだなにかが……" : "この町の任務はすべて解決しました") : `任務 ${m + 1}/${ms.length}「${ms[m].place}」${chapters[h].lessons[m][0]} ${stars(ms[m])}`;
  return `<ol class="road" aria-label="${course().name}のロードマップ" style="--n:${list().length + 1}">${list().map(ci => [PLANETS[ci], ci]).map(([p, ci]) => `<li class="${chapterDone(ci) ? "done" : ""} ${ci === h ? "here" : ""}"><button data-road="${ci}" ${ci === h ? 'aria-current="step"' : ""}><canvas width="81" height="81" data-globe="${ci}" aria-hidden="true"></canvas>${ci === h ? `<img class="here-ship" src="${imgSrc(heroSprite())}" alt="">` : ""}<span class="road-name">${p.name}</span><span class="road-unit">${p.unit}</span><span class="road-count">${chapterDone(ci) ? "解決" : `${doneCount(ci)}/${p.missions.length}`}</span></button></li>`).join("")}<li class="goal ${allDone() ? "done" : ""}"><canvas class="goal-pic" width="81" height="81" data-goal="${courseNo()}" aria-hidden="true"></canvas><span class="road-name">${course().goal}</span><span class="road-unit">${course().token} ${foundIn()}/${list().length}</span></li></ol>
  <p class="now"><button class="course-chip" data-nav="course" aria-label="科目をえらぶ。いまは${course().name}">${course().name}<i aria-hidden="true">▼</i></button><b>いまここ</b><span>${PLANETS[h].name}の町<i class="now-unit">（${PLANETS[h].unit}）</i>　${now}</span>${m < 0 ? (allDone() || screen === "map" ? "" : `<button class="btn resume" data-nav="map">次の町へ</button>`) : screen === "planet" ? "" : `<button class="btn resume" data-resume>つづきへ</button>`}</p>`;
}
const NAV = [["home", "秘密基地"], ["map", "地図"], ["lab", "ラボ"], ["quest", DB.tab], ["log", "記録"], ["set", "設定"]];
function renderFrame() {
  app.dataset.screen = screen; Sound.screen(screen, params.ci);
  const names = { title: "", course: "科目", home: "秘密基地", shop: "お店", map: "地図", planet: `${PLANETS[here()].name}の町`, lab: "ラボ", quest: DB.name, book: "公式集", log: "記録", set: "設定", save: "セーブデータ", story: "ストーリー" };
  document.title = `${TITLE.name} 〜${TITLE.sub}〜｜${TITLE.lede}`; document.querySelector(".brand").textContent = TITLE.name;
  document.querySelector("#screenName").textContent = names[screen];
  document.querySelector("#rankLabel").textContent = rank();
  document.querySelector("#xpLabel").textContent = `${state.xp} XP`;
  document.querySelector("#coinLabel").textContent = Home.yen(Home.coins());
  document.querySelector("#roadmap").innerHTML = ["title", "course", "story"].includes(screen) ? "" : roadTemplate();
  if (screen === "quest") Columns.visit();
  document.querySelector("#tabs").innerHTML = NAV.map(([id, n]) => `<button data-nav="${id}" ${id === (screen === "shop" || screen === "planet" ? "map" : screen === "book" ? "quest" : screen) ? 'class="active" aria-current="page"' : ""}>${n}${id === "quest" && Columns.fresh() ? "<em>NEW</em>" : ""}</button>`).join("");
}

/* ===== 各画面 ===== */
function titleTemplate() {
  return `<div class="title-screen">${Sound.buttons()}<canvas width="320" height="180" data-anim="title" aria-hidden="true"></canvas><div class="title-copy"><h1 aria-label="${TITLE.name} ${TITLE.sub}">${TITLE.logo ? `<img class="logo" src="${imgSrc(TITLE.logo)}" alt="">` : `<span aria-hidden="true">${TITLE.name}</span>`}<small aria-hidden="true">〜${TITLE.sub}〜</small></h1><p>${TITLE.lede}</p>${Save.title()}${Story.link("ストーリーだけを読む", "title-link")}</div></div>`;
}
function courseTemplate() {
  return `<div class="page"><h1>科目をえらぶ</h1><p class="lede">どの科目から始めても、あとで変えてもだいじょうぶ。名前、XP、コイン、秘密基地の品物は、すべての科目で共通です。</p><section class="course-grid">${COURSES.map((c, k) => { const n = doneIn(k), all = totalLessons(k), now = state.course === k; return `<article class="win course ${c.ready ? "" : "soon"}"><h2 class="win-head">${c.name}<span class="tag">${!c.ready ? "準備中" : allDone(k) ? "すべて解決" : !n ? "まだ" : now ? "いまの科目" : "冒険中"}</span></h2><div class="win-body"><p class="unit-name">${c.chart}</p><p>${esc(say(c.text))}</p><ol class="course-units">${c.units.map((u, i) => `<li>${c.ready ? `<canvas width="81" height="81" data-globe="${c.from + i}" aria-hidden="true"></canvas>` : `<span class="no-globe" aria-hidden="true">？</span>`}<span><b>${u}</b>${c.ready ? `<small>${PLANETS[c.from + i].name}の町　${chapterDone(c.from + i) ? "解決" : `${doneCount(c.from + i)}/${PLANETS[c.from + i].missions.length}`}</small>` : ""}</span></li>`).join("")}</ol>${c.ready ? `<div class="gauge"><span style="width:${n / all * 100}%"></span><b>解決 ${n}/${all}</b></div><button class="btn wide" data-course="${k}">${!n ? "この科目で冒険に出る" : now ? "この科目をつづける" : "この科目にもどる"}</button>` : `<button class="btn wide" disabled>この冒険は準備中です</button>`}</div></article>`; }).join("")}</section></div>`;
}
function mapTemplate() {
  const ci = params.pick ?? here(), p = PLANETS[ci], next = nextPlanet(), st = chapterDone(ci) ? "解決ずみ" : ci === next ? "次の目的地" : doneCount(ci) ? "冒険中" : "まだ行っていない";
  const ids = list(), pos = Field.mapOf(ids.length);
  return `<h1 class="sr">地図</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="map" aria-hidden="true"></canvas>${ids.map((k, n) => [PLANETS[k], k, n]).map(([q, k, n]) => `<button class="map-pin ${k === ci ? "active" : ""}" style="left:${pos[n][0] / 3.2}%;top:${pos[n][1] / 1.8}%" data-pick="${k}" aria-label="${q.name}の町を調べる${k === here() ? "（いまここ）" : ""}"><span>${n + 1} ${q.name}</span>${Raid.badge(k)}${Boss.badge(k)}</button>`).join("")}</div>
  <section class="win"><h2 class="win-head">${ids.indexOf(ci) + 1}. ${p.name}の町<span class="tag">${st}</span></h2><div class="win-body"><p class="unit-name">${course().name}「${p.unit}」<small>${p.catch}</small></p><button class="btn wide" data-land="${ci}">この町へ行く</button>${Boss.note(ci)}${Raid.note(ci)}<h3>困りごと</h3><p>${p.trouble}</p><h3>「${p.unit}」が必要な理由</h3><p>${p.why}</p><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>解決 ${doneCount(ci)}/${p.missions.length}</b></div>${ci > next && !doneCount(ci) ? `<p class="note">物語の順番では、次は${PLANETS[next].name}の町です。先にこの単元を学ぶこともできます。</p>` : ""}</div></section></div>${allDone() ? `<button class="btn wide ending-btn" data-scene="${course().end}">${course().goal}の場面を見る</button>` : ""}`;
}
function planetTemplate() {
  const ci = params.ci, p = PLANETS[ci], next = nextIn(ci);
  return `<h1 class="sr">${p.name}の町</h1><div class="split"><div class="stage"><canvas width="320" height="180" data-anim="planet" aria-hidden="true"></canvas><button class="btn sub to-map" data-nav="map">地図にもどる</button>${p.missions.map((m, li) => { const [x, y] = Field.lotXY(Field.LOTS[li]); return `<button class="lot-pin ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" style="left:${x / 3.2}%;top:${(y - 2) / 1.8}%" data-mission="${li}" aria-label="任務${li + 1} ${m.place}"><span>${isDone(ci, li) ? "✓" : li + 1}</span></button>`; }).join("")}</div>
  <section class="win"><h2 class="win-head">${p.name}の任務<span class="tag">${doneCount(ci)}/${p.missions.length} 解決</span></h2>${Drill.has(ci, 0) ? Drill.card() : ""}<ol class="missions">${p.missions.map((m, li) => `<li><button class="mission-row ${isDone(ci, li) ? "done" : li === next ? "next" : ""}" data-mission="${li}"><i>${isDone(ci, li) ? "✓" : li + 1}</i><span><b>${m.place}</b><small>${chapters[ci].lessons[li][0]}${levelTag(m)}${Crown.row(ci, li)}</small></span>${li === next ? `<img class="route-me" src="${faceSrc("ao")}" alt="">` : ""}<em>${isDone(ci, li) ? "解決" : li === next ? (chapterDone(ci) ? "新しい依頼" : "次はここ！") : "依頼あり"}</em></button></li>`).join("")}${Boss.row(ci)}</ol>${levelGuide(p.missions)}${Boss.card(ci)}${Crown.card(ci)}${Raid.card(ci)}${chapterDone(ci) ? `<div class="win-body"><button class="btn wide" data-nav="map">地図にもどって次の町へ</button></div>` : ""}<div class="win-body book-link"><button class="btn sub wide" data-nav="book">${course().name}の公式集を見る</button></div><div class="win-body shop-link"><button class="btn sub wide" data-shop="${Home.shopOf(ci)}">お店「${SHOPS[Home.shopOf(ci)].name}」をのぞく<small>${Home.yen(Home.coins())}</small></button></div></section></div>`;
}

function logTemplate() {
  const ids = ["prologue", "tutorial", course().open, ...list().flatMap(ci => [`open${ci}`, `close${ci}`]), course().end];
  return `<div class="page"><h1>記録</h1>${Story.link("ストーリーを読む<small>問題を解かなくても、ぜんぶ読めます</small>", "btn wide story-link")}<section class="win"><h2 class="win-head">冒険の成果<span class="tag">${rank()}</span></h2><div class="win-body"><p class="big-number">${state.xp}<small> XP　${COURSES.filter(c => c.ready).length}科目で解決 ${state.done.length}</small></p>${COURSES.map((c, k) => c.ready ? `<h3>${c.name}　${c.token} ${foundIn(k)}/${c.size}</h3><ul class="unit-list">${planetsOf(k).map(ci => [PLANETS[ci], ci]).map(([p, ci]) => `<li><span>${p.unit}</span><div class="gauge"><span style="width:${doneCount(ci) / p.missions.length * 100}%"></span><b>${doneCount(ci)}/${p.missions.length}</b></div></li>`).join("")}</ul>` : "").join("")}</div></section>
  ${Boss.records()}
  ${Crown.panel()}
  ${Raid.panel()}
  <section class="win"><h2 class="win-head">冒険日記（${course().name}）<span class="tag">${ids.filter(sceneOpen).length}/${ids.length}話</span></h2><div class="win-body scene-grid">${ids.map(id => sceneOpen(id) ? `<button class="scene-card" data-scene="${id}"><canvas width="320" height="180" data-still="${id}" aria-hidden="true"></canvas><span>${SCENES[id].title}</span></button>` : `<div class="scene-card locked"><div class="scene-lock">？</div><span>物語を進めるとひらく</span></div>`).join("")}</div></section>
  <section class="win"><h2 class="win-head">秘密基地の仲間</h2><div class="win-body crew-grid">${Object.entries(CAST).map(([id, p]) => `<article class="crew"><img src="${faceSrc(id)}" alt=""><div><h3>${esc(p.name)}<small>${p.role[era]}</small></h3><p>${esc(say(p.bio[era]))}</p></div></article>`).join("")}</div></section></div>`;
}
function setTemplate() {
  return `<div class="page"><h1>設定</h1>${Save.panel()}
  ${Link.panel()}
  <section class="win"><h2 class="win-head">主人公の設定</h2><div class="win-body profile"><label>名前（8文字まで）<input id="playerName" maxlength="16" autocomplete="off" value="${state.player ? esc(CAST.ao.name) : ""}" placeholder="カイ"></label><div class="bodies">${bodyButtons()}</div><button class="btn" id="saveProfile">この設定にする</button><p>${Link.has(Save.now()) ? "連携しているので、名前もネットに保存されます。本名は使わないでください。" : "名前は、この端末のブラウザの中だけに保存されます。"}</p></div></section>
  ${Drill.panel()}
  ${Sound.panel()}
  ${Theme.panel()}
  ${Guide.panel()}</div>`;
}

function render() {
  setEra(eraOf(courseNo())); // 数学ⅠとAは少年期、ⅡとBは青年期の絵
  view.innerHTML = { title: titleTemplate, course: courseTemplate, home: Home.homeTemplate, shop: Home.shopTemplate, map: mapTemplate, planet: planetTemplate, lab: () => Labs.template(params), quest: Columns.template, book: () => Formula.book(params), log: logTemplate, set: setTemplate, save: Save.template, story: Story.template }[screen]();
  renderFrame();
  document.querySelectorAll("canvas[data-globe]").forEach(x => x.getContext("2d").drawImage(Field.globe(Number(x.dataset.globe)), 0, 0));
  document.querySelectorAll("canvas[data-goal]").forEach(x => x.getContext("2d").drawImage(Goals.icon(Number(x.dataset.goal), allDone()), 0, 0));
  view.querySelectorAll("canvas[data-still]").forEach(x => Scene.still(x, x.dataset.still));
  t0 = performance.now(); paint(t0);
  if (screen === "lab") Labs.mount(view); else if (screen === "planet") Labs.link(view, params.ci); else if (screen === "story") Story.mount();
}
/* ===== 任務 =====
   チュートリアルと同じ会話の画面で、依頼 → 準備3問 → 本番 → 解決と進む。セリフは planets.js と talks.js、本番の図は figures.js */
const any = list => list[Math.floor(Math.random() * list.length)];
const shuffled = n => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function missionScene(ci, li, onSolve) {
  if (Drill.has(ci, li)) return Drill.scene(ci, li, onSolve); // 3段階の解き方を選べる任務
  const m = PLANETS[ci].missions[li], l = chapters[ci].lessons[li], key = `${ci}-${li}`;
  const answer = (text, ok) => ["ao", any(TALK.answer).replace("{ans}", () => text), ok ? "smile" : "serious"];
  // 問題1つ分。選択肢の順番は、任務を始めるたびに変わる。ok と ng には元の番号を渡す
  const quiz = ([text, choices, right, why], { ok, ng, pick }) => {
    const order = shuffled(choices.length);
    return { ask: [text, order.map(i => choices[i]), order.indexOf(right)], pick: pick && ((i, root) => pick(order[i], root)),
      ok: i => [answer(choices[order[i]], true), ...ok(order[i], ["mio", `正解は「${choices[right]}」。${why}`, "smile"])],
      ng: (i, miss) => [answer(choices[order[i]], false), ...ng(order[i], miss), ...(miss > 1 ? [["mio", `いっしょに確かめよう。正解は「${choices[right]}」。${why}`], ["mio", "わかったら、もう一度選んでみて。"]] : [])] };
  };
  const prep = stageQuestions(ci, li, l.slice(2)).flatMap((x, n) => {
    const board = { mark: "board", do: fx => { fx.study = true; Chalk.ask(l[0], x[0], x[1]); } }, more = { mark: "why", do: () => Chalk.why(x[3], x[1][x[2]]) };
    const item = quiz(x, { ok: (_, why) => [more, why], ng: (_, miss) => miss > 1 ? [any(TALK.wrong), more] : [any(TALK.wrong), ["mio", HINT[key][n]]] }), ng = item.ng;
    item.ng = (i, miss) => [...ng(i, miss), board]; // もう一度きくときは、黒板を問題の式だけにもどす
    return [{ head: `準備 ${n + 1}/3｜${l[0]}`, card: Formula.first(key, n) }, board, QTALK[key][n], item];
  });
  const say = Fig.all[key].say, real = quiz(m.real, {
    pick: (i, root) => Fig.play(root, ci, li, i),
    ok: (i, why) => { onSolve(); return [["n", say[i]], any(TALK.correct), why, { head: `解決｜${m.place}`, fig: null, do: fx => { fx.study = false; fx.at = performance.now(); Sound.se("solve"); } }, m.after]; },
    ng: i => [["n", say[i]], any(TALK.wrong), { fig: [ci, li] }]
  });
  return { title: `依頼${li + 1}｜${m.place}`, quit: "町にもどる", hint: key, steps: [{ bg: `job${key}`, lines: [
    ...(isDone(ci, li) ? [["mio", `「${m.place}」は、もう解決ずみだよ。復習する？`, "smile"], { choice: [["はじめから解く", []], ["本番だけ解く", [], "real"]] }] : []),
    ...m.talk, ["n", m.why], ...prep,
    { mark: "real", do: fx => { fx.step = 3; fx.study = true; } }, { head: `本番${stars(m)}｜${m.place}`, fig: [ci, li], card: Formula.first(key, 3) }, QTALK[key][3], real
  ] }] };
}
/* 町の終わり。ボス戦(boss.js)に勝つと、かけらを手に入れる場面へ進む。途中でやめたときは、町の「ボス」の行からいつでも戦える。
   [ほかの画面へ動いたか, 知らせる文字] を返す */
async function closeTown(ci) {
  let news = "";
  if (!Boss.won(ci)) { Sound.se("solve"); news = await Boss.play(ci); if (!Boss.won(ci)) return [false, news]; }
  if (seen(`close${ci}`)) return [false, news];
  Sound.se("clear"); await playScene(`close${ci}`);
  if (allDone() && !seen(course().end)) { await playScene(course().end); await go("home", { room: Home.roomFor(courseNo()) }); } else await go("map", { pick: nextPlanet() });
  return [true, news];
}
async function startBoss(ci) {
  const again = Boss.won(ci), [moved, news] = again ? [false, await Boss.play(ci)] : await closeTown(ci);
  if (!moved) { render(); view.querySelector(Boss.won(ci) ? ".boss-card" : ".boss-row")?.scrollIntoView({ block: "center" }); view.querySelector(".boss-row").focus({ preventScroll: true }); } if (news && !Guide.on()) showToast(news);
}
async function startMission(ci, li) {
  let first = false, got = ""; const had = Crown.snap(ci, li); Guide.close();
  const how = await Scene.play(missionScene(ci, li, () => { first = complete(ci, li); const coin = Home.reward(ci, li, first); got = first ? `任務を解決！ 10 XP と ${coin}` : `復習が完了！${coin && ` ${coin}`}`; }));
  const crown = Crown.news(ci, li, had), party = Crown.party(ci, had); if (crown) got = `${got} ${crown}`.trim();
  if (party) { Sound.se("clear"); await Scene.play(party); }
  const tell = () => { if (got && !Guide.on()) showToast(got); }; // もらったものは、会話を止めずに、もどった画面で短く知らせる
  if (first && clearedNow === ci) { const [moved, more] = await closeTown(ci); got = `${got} ${more}`.trim(); if (moved) return tell(); }
  render(); if (how !== "quit") view.querySelector(".mission-row.next")?.focus({ preventScroll: true });
  if (first) Guide.next();
  tell();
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
// 端末の「視差効果を減らす」では、空や雪、画面の切り替えの大きな動きだけを止める。秘密基地と町の、小さな人や家具は動かす
const lively = () => !calm.matches || screen === "home" || screen === "planet";
function paint(now) {
  const t = lively() ? (now - t0) / 1000 : 1.5;
  view.querySelectorAll("canvas[data-anim]").forEach(x => {
    const g = x.getContext("2d"), kind = x.dataset.anim;
    if (Home.paint(x, kind, t)) return;
    if (kind === "map" || kind === "title") Field.starmap(g, t, here(), list(), chapterDone, allDone(), courseNo(), Crown.rank);
    else if (kind === "planet") Field.planet(g, params.ci, t, doneFlags(params.ci), Crown.rank(params.ci));
  });
}
requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); if (document.hidden || now - last < (lively() ? 50 : 1000) || document.querySelector(".scene")) return; last = now; paint(now); });

/* 操作はすべてここで受ける */
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || busy) return; const d = b.dataset;
  if (Link.click(d) || Guide.click(d) || Drill.click(d) || Raid.click(d) || Theme.click(d)) return;
  if (d.home === "edit") { Home.click(d); return Guide.next(); }
  if (Save.click(d) || Home.click(d) || Columns.click(d) || Labs.click(d) || Story.click(d)) return;
  if (d.body) { view.querySelectorAll("[data-body]").forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); }); return; }
  if (b.id === "saveProfile") { setPlayer({ name: view.querySelector("#playerName").value, body: view.querySelector(".body-pick.active")?.dataset.body || "girl" }); render(); return showToast(`${CAST.ao.name}の設定を保存しました`); }
  if (d.course !== undefined) return pickCourse(Number(d.course));
  if (d.nav) return go(d.nav, d.nav === "planet" ? { ci: here() } : d.nav === "map" ? { pick: chapterDone(here()) ? nextPlanet() : here() } : {});
  if (d.resume !== undefined) return land(here()).then(() => { if (!Guide.on()) view.querySelector(".mission-row.next")?.scrollIntoView({ block: "nearest" }); }); // 続きの任務がある町へ
  if (d.road !== undefined) return seen(`open${d.road}`) ? land(Number(d.road)) : go("map", { pick: Number(d.road) }); // 行ったことのある町へは、そのまま入る
  if (d.pick !== undefined) { if (Number(d.pick) === (params.pick ?? here())) return land(Number(d.pick)); params.pick = Number(d.pick); render(); view.querySelector(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); return; }
  if (d.land !== undefined) return land(Number(d.land));
  if (d.mission !== undefined) return startMission(params.ci, Number(d.mission));
  if (d.boss !== undefined) return startBoss(Number(d.boss));
  if (d.book) { params = { k: d.book === "j" ? "j" : Number(d.book) }; render(); view.querySelector(`[data-book="${d.book}"]`).focus({ preventScroll: true }); return; }
  if (d.scene) return playScene(d.scene).then(render);
  if (b.classList.contains("brand")) return go("title");
});
document.querySelector("#sound").innerHTML = Sound.buttons();
render();
Link.boot();
if (location.hash === "#story") go("story", {}, true); // 物語を読む画面から始める(ホーム画面やブックマーク用)
