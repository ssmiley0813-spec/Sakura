/* ナゼナシ再襲来。任務を全部解決した町に、強くなったナゼナシがまた来る。問題は raid-1.js(数学Ⅰ)、raid-2.js(AとⅡ)、raid-b.js(B)が、毎回ちがう数字で作る。
   問題を解くパネルは drill.js の work、黒板は .scene-fig。強さは「問題の解き方」(state.mode)と同じ3つ。
     きほん=5問、答えを選ぶ  ひょうじゅん=5問、答えを入力  チャレンジ=8問、答えを入力。3回まちがえると、ナゼナシに逃げられる
   記録(state): raids={ "町-強さ": 1 追いはらった | 2 ノーミス }  combo={ now: いまの連続正解, best: 最高, wins: 追いはらった回数 }  raidDay=「今日の襲来」を最後に追いはらった日
   項目を足したときは、save.js の tidy と merge.js の special も直す。追いはらったコインは保存せず、raids から計算する(今日の襲来だけは home.extra に足す)。 */
const Raid = (() => {
  const LV = [null, { n: 5, how: "5問。答えを選ぶ" }, { n: 5, how: "5問。答えを自分で入力する" }, { n: 8, how: "8問。答えを自分で入力する。3回まちがえると逃げられる", lives: 3 }];
  const WIN = 50, CLEAN = 50, DAY = 50, FACE = "nazenashi-face";
  const rank = (ci, lv) => state.raids?.[`${ci}-${lv}`] || 0, open = ci => chapterDone(ci), all = () => Object.values(state.raids || {});
  const coins = () => all().reduce((n, v) => n + (v > 0 ? WIN : 0) + (v > 1 ? CLEAN : 0), 0), combo = () => ({ now: 0, best: 0, wins: 0, ...state.combo });
  const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  // 今日の襲来。いまの科目の、解決した町から1つ。日が変わると、となりの町へうつる。もう追いはらった日は -1
  const today = () => { const l = list().filter(open); return l.length && state.raidDay !== dayNo() ? l[dayNo() % l.length] : -1; };
  const any = l => l[Math.floor(Math.random() * l.length)], mix = l => { const b = [...l]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* ===== 問題 ===== */
  // 町の任務から、かたよらないように n 問えらぶ
  function deck(ci, n) {
    const ls = mix(chapters[ci].lessons.map((_, li) => `${ci}-${li}`)), rest = Object.fromEntries(ls.map(k => [k, mix(RAID[k].map((_, i) => i))])), out = [];
    while (out.length < n) for (const k of ls) if (out.length < n) { if (!rest[k].length) rest[k] = mix(RAID[k].map((_, i) => i)); const p = raidMake(k, rest[k].pop()); if (p) out.push(p); }
    return out;
  }
  // 答えの文字を、文の中の数式にする。「1、3」のような並びは、1つずつ数式にする
  const math = s => /[\u3041-\u3096\u4e00-\u9fff]/.test(s) || s.includes("$") ? s : s.split("、").map(x => `$${x.replace(/[{}]/g, "\\$&")}$`).join("、");
  function problem(p) {
    const pick = [{ ask: "正しいものを選ぼう。", pick: [p.ans, ...p.ng.map(x => x[0])].map(math), say: p.ng.map(x => x[1]) }];
    const input = p.pick ? pick : [{ ask: "答えを入力しよう。", kind: p.kind, ans: p.ans, keys: p.keys || (p.kind === "num" ? ["-", "/", ".", "√"] : undefined), pre: p.pre, slips: p.ng }];
    return { q: p.q, ex: p.ex, card: p.card, kind: p.kind, ans: p.ans, why: p.why, steps: pick, build: input, write: input };
  }

  /* ===== 黒板。上の帯にナゼナシの元気と記録、下に問題の式を出す ===== */
  const wide = s => /[\u3041-\u3096\u4e00-\u9fff]/.test(s);
  const row = s => { const n = [...s.replace(/\\(frac|sqrt|log|rm|overline)|[\\^_{}$]/g, "")].length; return `<p class="${n > 30 ? "xs" : n > 19 ? "s" : n > 11 ? "m" : ""}">${wide(s) || s.includes("$") ? rich(Judge.text(s.includes("$") ? s : s.replace(/-(?=\d)/g, "−"))) : s.split("、").map(x => `<span>${Drill.F(x)}</span>`).join("<span>、</span>")}</p>`; };
  // 条件がいくつもある式は、1つずつ行を分ける
  const lines = p => p.board || (/[=<>≦≧].*、.*[=<>≦≧]/.test(p.ex) && !/[（(]/.test(p.ex.replace(/\([^、]*\)/g, "")) ? (a => a.length > 2 ? [a.slice(0, 2).join("、"), a.slice(2).join("、")] : a)(p.ex.split("、")) : [p.ex]);
  function strip(b) {
    return `<div class="raid-bar"><img class="raid-nazo" src="${imgSrc(FACE)}" alt=""><span class="raid-hp" role="img" aria-label="ナゼナシの元気 残り${b.n - b.hit}">${Array.from({ length: b.n }, (_, i) => `<i class="${i < b.n - b.hit ? "on" : ""}"></i>`).join("")}</span>${b.lives ? `<span class="raid-life" role="img" aria-label="あと${b.lives - b.run.miss}回まちがえられる">${Array.from({ length: b.lives }, (_, i) => `<i class="${i < b.lives - b.run.miss ? "on" : ""}">♥</i>`).join("")}</span>` : ""}<span class="raid-combo">連続正解 <b>${combo().now}</b></span></div>`;
  }
  const fig = () => document.querySelector(".scene .scene-fig");
  const redraw = (b, cls) => { const bar = fig()?.querySelector(".raid-bar"); if (!bar) return; bar.outerHTML = strip(b); if (cls) fig().querySelector(".raid-nazo").classList.add(cls); };
  function fit(el) { el.style.fontSize = ""; for (let k = 16; k > 6 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1); ) el.style.fontSize = `${--k}px`; }
  // b は対決の様子。null なら帯を出さない(今日の任務 today.js)
  function show(b, p) {
    const box = document.querySelector(".scene"), el = box.querySelector(".scene-fig"), ls = lines(p); document.querySelector(".scene .work-kept")?.remove();
    el.hidden = false; el.className = "scene-fig chalk raid-board"; box.classList.add("has-fig", "raid");
    el.innerHTML = `${b ? strip(b) : ""}<div class="raid-body"><div class="chalk-main${ls.every(wide) ? " words" : ""}">${ls.map(row).join("")}</div><div class="chalk-why"></div></div>`; fit(el);
  }
  // 正解したとき: 答えを書き足して、ナゼナシの元気を1つ減らす
  function strike(b, p) { if (b) { b.hit++; redraw(b, "hit"); } const el = fig(); el.querySelector(".chalk-why").innerHTML = row(p.pre ? `${p.pre}${p.ans}` : p.ans); fit(el);
    const body = el.querySelector(".raid-body"), size = parseFloat(el.style.fontSize || 16); if (size < 13) { body.classList.add("side"); fit(el); if (parseFloat(el.style.fontSize || 16) <= size) { body.classList.remove("side"); fit(el); } } // 下に書くと字が小さくなるときは、横に書く
    return wait(350); }

  /* ===== 対決の会話 ===== */
  const COME = [["……マタ、キタゾ。マエヨリ、ハラガ、ヘッテイル。"], ["……ナゼ。ナゼ。コノ マチノ「ナゼ」、マダ、オイシソウダ。"], ["……コノマエノ、ツヅキダ。スウジヲ、カエテ、キタ。"]];
  const HERO = ["また来た！ でも、もう一度追いはらえばいいだけだ。", "数字が変わっても、解き方は同じだよね。よし、行こう！", "この町の「なぜ」は、わたさないよ！"];
  const LEAVE = ["……ムズカシイ「ナゼ」ダッタ。ハラガ、イッパイダ。", "……キョウハ、カエル。マタ、ツクッテ、オケ。", "……コタエラレタ。ナゼダ。……ナゼ、ダロウ。"];
  const THANK = ["……さっきの空、むらさきだった。せんたくもの、とりこもうか迷ったよ。", "……もう行った？ じゃあ、お茶にしよう。", "……あの子、いつもおなかをすかせてるね。", "……ありがとう。空が、いつもの色だ。"];
  function battle(ci, lv, day, report) {
    const L = LV[lv], b = { n: L.n, hit: 0, lives: L.lives, run: { key: `${ci}-0`, miss: 0, eased: 0, used: lv, level: lv } }, run = b.run, ps = deck(ci, L.n), who = Mobs.town(ci)[0]; let slip = false, over = false;
    const count = f => { const c = combo(); f(c); c.best = Math.max(c.best, c.now); state.combo = c; save(); };
    const away = won => ({ mark: "away", do: fx => { const el = fig(); document.querySelector(".scene .work-kept")?.remove(); el.hidden = true; el.className = "scene-fig"; document.querySelector(".scene").classList.remove("has-fig"); fx.study = false; fx.step = won ? 4 : 5; fx.at = performance.now(); Sound.se(won ? "clear" : "back"); } });
    run.onMiss = p => {
      slip = true; count(c => c.now = 0); redraw(b, "laugh"); if (!L.lives || run.miss < L.lives) return null; over = true; // 逃げられた。最後の問題の答えは、ここで見せる
      return [["mio", Judge.text(`この問題の答えは ${math(p.ans)}。${p.why}`)], away(false), ["nazo", "……キョウハ、ココマデ。ゴチソウサマ。"], ["n", `ナゼナシは、行ってしまった。${b.hit}問 正解。`], ["mio", "おしかったね。だいじょうぶ、数字はまた変わるよ。「公式ヒント」も使って、もう一度やってみよう。", "smile"]];
    };
    const ask = i => { const p = ps[i], P = problem(p); return [
      { head: `再襲来 ${i + 1}/${L.n}｜${chapters[ci].lessons[p.key.split("-")[1]][0]}` },
      { mark: "board", do: fx => { fx.study = true; slip = false; cur = p; run.key = p.key; show(b, p); } },
      { work: Drill.work(P, run, { to: () => strike(b, p) }, () => { count(c => { if (!slip) c.now++; }); }, `r:${p.key}#${p.no}`) },
      { more: () => over ? [] : i + 1 < L.n ? ask(i + 1) : end() }]; };
    function end() {
      const k = `${ci}-${lv}`, had = rank(ci, lv), got = run.miss ? 1 : 2; let coin = 0;
      if (got > had) { state.raids = { ...state.raids, [k]: got }; coin += (had < 1 ? WIN : 0) + (got > 1 ? CLEAN : 0); }
      if (day) { state.raidDay = dayNo(); Home.bonus(DAY); coin += DAY; } count(c => { c.wins++; }); report(`ナゼナシを追いはらった！${coin ? ` ${Home.yen(coin)}` : ""}`);
      return [away(true), ["nazo", any(LEAVE)], ["n", `ナゼナシを追いはらった！　${run.miss ? `まちがい ${run.miss}回` : "ノーミス！"}　連続正解 ${combo().now}（最高 ${combo().best}）`],
        ["ao", got > 1 ? "一度もまちがえなかった！" : "やった！ 追いはらった！", "smile"], [who, any(THANK), "smile"]];
    }
    return { title: `ナゼナシ再襲来｜${PLANETS[ci].name}の町`, quit: "町にもどる", drill: true, steps: [{ bg: `raid${ci}`, lines: [
      ["n", `${PLANETS[ci].name}の町の空が、むらさき色になった……。`], ["nazo", ...any(COME)], ["ao", any(HERO)], ...(L.lives ? [["mio", "今日のナゼナシは手ごわいよ。3回まちがえると、逃げられるからね。"]] : []), { more: () => ask(0) }] }] };
  }
  let cur = null; // いま出している問題(試験用)
  async function start(ci) {
    let got = ""; const day = today() === ci; Guide.close(); await Scene.play(battle(ci, state.mode || 1, day, x => { got = x; }));
    const top = view.scrollTop; render(); view.scrollTop = top; view.querySelector("[data-raid]")?.focus({ preventScroll: true }); if (got) showToast(got);
  }

  /* ===== 町、地図、記録の画面 ===== */
  const MARK = ["まだ", "追いはらった", "ノーミス"];
  const record = ci => `<ul class="raid-list">${MODES.map(m => { const r = rank(ci, m.id); return `<li class="${["", "won", "clean"][r]}"><b>${m.name}</b><span>${MARK[r]}</span></li>`; }).join("")}</ul>`;
  function card(ci) {
    if (!open(ci)) return ""; const lv = state.mode || 1, day = today() === ci;
    return `<div class="win-body raid-card"><h3>ナゼナシ再襲来${day ? `<em>今日の襲来</em>` : ""}</h3><p>${day ? `今日は、この町に来ています。追いはらうと、おまけに ${Home.yen(DAY)}。` : ""}問題の数字は、毎回変わります。</p>${record(ci)}<button class="btn wide" data-raid="${ci}">むかえうつ<small>${MODES[lv - 1].name}：${LV[lv].how}</small></button></div>`;
  }
  const badge = ci => today() === ci ? `<i class="raid-pin"><img src="${imgSrc(FACE)}" alt="ナゼナシが来ている"></i>` : "";
  const note = ci => today() === ci ? `<p class="raid-note">今日は、この町にナゼナシがまた来ています。</p>` : "";
  function panel() {
    const ks = COURSES.map((_, k) => k).filter(k => COURSES[k].ready && planetsOf(k).some(open)); if (!ks.length) return "";
    const c = combo(), clean = all().filter(v => v > 1).length;
    return `<section class="win"><h2 class="win-head">ナゼナシ再襲来<span class="tag">${c.wins}回 追いはらった</span></h2><div class="win-body raid-log"><dl><div><dt>連続正解</dt><dd>${c.now}</dd></div><div><dt>最高記録</dt><dd>${c.best}</dd></div><div><dt>ノーミス</dt><dd>${clean}<small>/${PLANETS.length * 3}</small></dd></div></dl>${ks.map(k => `<h3>${COURSES[k].name}</h3><ul>${planetsOf(k).filter(open).map(ci => `<li><b>${PLANETS[ci].name}</b>${MODES.map(m => `<i class="${["", "won", "clean"][rank(ci, m.id)]}" role="img" aria-label="${m.name} ${MARK[rank(ci, m.id)]}">${["・", "○", "◎"][rank(ci, m.id)]}</i>`).join("")}</li>`).join("")}</ul>`).join("")}<p>左から、きほん、ひょうじゅん、チャレンジ。○は追いはらった町、◎はノーミスの町です。</p></div></section>`;
  }
  function click(d) { if (d.raid === undefined) return false; start(Number(d.raid)); return true; }
  return { WIN, CLEAN, DAY, coins, today, open, card, badge, note, panel, click, problem, show, strike, now: () => cur };
})();
