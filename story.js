/* ストーリーを読む画面(画面の名前は story)。問題を解かなくても、4科目の物語を最初から最後まで、縦に送りながら読める。
   中身は scenario.js、planets.js、course-*.js のセリフをそのまま使うので、セリフを直せば、ここも自動で変わる。
   学習の記録(state)は読むだけで、書きかえない。場面を「見た」ことにもしない。
   読んだ所は、セーブデータとは別に端末に保存する(localStorage の orbit-math-story): { ep: 話, n: 行の番号, end: その話を最後まで読んだ, read: [最後まで読んだ話], ok: 先の話を読むと決めた }
   アドレスの最後に #story を付けて開くと、この画面から始まる。 */
const Story = (() => {
  const KEY = "orbit-math-story";
  /* 話の一覧。場面の名前か、町("t"+番号)。町は、着いたとき → 任務ごとの会話 → かけらを見つけたとき を1話にまとめる */
  const PARTS = [{ name: "はじまり", era: 0, eps: ["prologue", "tutorial"] }, ...COURSES.map((c, k) => ({ name: c.name, sub: c.chart, era: k, eps: [c.open, ...planetsOf(k).map(ci => `t${ci}`), c.end] }))];
  const EPS = PARTS.flatMap(p => p.eps), partOf = id => PARTS.find(p => p.eps.includes(id));
  const townOf = id => /^t\d+$/.test(id) ? Number(id.slice(1)) : -1;
  const half = (id, i) => SCENES[id].title.split("｜")[i];
  const nameOf = id => { const ci = townOf(id); return ci < 0 ? [half(id, 1), half(id, 0)] : [half(`open${ci}`, 1), `${PLANETS[ci].name}の町`]; }; // [題, 場所]

  let mark = { ep: "", n: 0, read: [], ok: false, end: false };
  try {
    const r = JSON.parse(localStorage.getItem(KEY)) || {};
    mark = { ep: EPS.includes(r.ep) ? r.ep : "", n: Number.isInteger(r.n) && r.n >= 0 ? r.n : 0, read: Array.isArray(r.read) ? EPS.filter(id => r.read.includes(id)) : [], ok: r.ok === true, end: r.end === true };
  } catch (e) { /* 読めないときは、はじめから */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mark)); } catch (e) { /* 保存できなくても、読むことはできる */ } };

  // 任務や場面でもう見た話かどうか。まだなら「先の話」
  const known = id => { const ci = townOf(id); return ci >= 0 ? chapterDone(ci) : /^(prologue|tutorial)$/.test(id) || seen(id); };

  /* 1話分を、画面に出す項目の列にする */
  function itemsOf(id) {
    const scene = s => SCENES[s].steps.flatMap(x => [{ bg: x.bg }, ...x.lines]), ci = townOf(id);
    if (ci < 0) return scene(id);
    return [...scene(`open${ci}`), ...PLANETS[ci].missions.flatMap((m, li) => [{ part: `依頼${li + 1}　${m.place}` }, { bg: `job${ci}-${li}` }, ...m.talk, ["n", m.why], { solve: chapters[ci].lessons[li][0] }, m.after]), ...Boss.story(ci), { part: "町の困りごとが、ぜんぶ解決した" }, ...scene(`close${ci}`)];
  }
  const textOf = x => Array.isArray(x) ? (Array.isArray(x[0]) ? x.map(textOf).join("") : x[1]) : x.ask ? x.ask[0] + textOf(x.ok) : x.choice ? x.choice.map(c => c[0] + textOf(c[1])).join("") : "";
  const minutes = id => Math.max(1, Math.round([...itemsOf(id).map(textOf).join("")].length / 450));

  function html(items) {
    let n = 0;
    const words = s => rich(say(s)), row = cls => `class="story-row ${cls}" data-n="${n++}"`;
    const line = x => {
      if (Array.isArray(x)) {
        const [who, text, face] = x; if (who === "n") return `<p ${row("tell")}>${words(text)}</p>`;
        const p = whoIs(who); return `<div ${row("")}><span class="talk-face"><img src="${iconSrc(who)}" alt="" width="46" height="46">${emote(face)}</span><div><b style="--who:${p.color}">${esc(p.name)}</b><p>${words(text)}</p></div></div>`;
      }
      if (x.bg) return `<canvas width="320" height="180" data-story-bg="${x.bg}" aria-hidden="true"></canvas>`;
      if (x.part) return `<h2>${esc(x.part)}</h2>`;
      if (x.solve) return `<p class="story-solve">「${esc(x.solve)}」の問題を解いて、解決！</p>`;
      if (x.input) return `<p ${row("tell")}>（ここで、${x.input === "name" ? "主人公の名前を決める" : "女の子か男の子かを選ぶ"}）</p>`;
      if (x.ask) return `<p ${row("quiz")}><b>問題</b>${words(x.ask[0])}<br>答えは「${words(x.ask[1][x.ask[2]])}」。</p>${x.ok.map(line).join("")}<details><summary>まちがえたときの会話</summary>${x.ng.map(line).join("")}</details>`;
      if (x.choice) return x.choice.map(([label, lines]) => `<section class="story-if"><h3>「${words(label)}」を選ぶと</h3>${lines.map(line).join("")}</section>`).join("");
      return "";
    };
    return items.map(line).join("");
  }

  /* ===== 画面 ===== */
  const to = (id, label, cls = "", off = false) => `<button class="btn ${cls}" data-story="${id}" ${off ? "disabled" : ""}>${label}</button>`;
  // つづきの場所。最後まで読んだ話なら、次の話のはじめ
  function next() {
    if (!mark.ep) return { ep: EPS[0], n: 0 };
    if (!mark.end) return mark;
    const ep = EPS[EPS.indexOf(mark.ep) + 1]; return ep ? { ep, n: 0 } : null;
  }
  function index() {
    const at = next(), no = at && EPS.indexOf(at.ep) + 1;
    return `<div class="page story-page"><div class="shop-top"><button class="btn sub" data-nav="${params.from || "title"}">もどる</button></div><h1>ストーリーを読む</h1>
    <p class="lede">問題を解かなくても、4科目の物語をぜんぶ読めます。ここで読んでも、任務の解決、XP、コインは変わりません。読んだ所は、この端末が覚えています。</p>
    ${at ? to("resume", `${mark.ep ? "つづきから読む" : "はじめから読む"}<small>第${no}話　${esc(nameOf(at.ep)[0])}</small>`, "wide story-resume") : `<p class="lede">最後の話まで読みました。</p>`}
    <p class="lede story-note"><i>先の話</i>は、まだ冒険していない話です。自分で解きながら知りたい人は、読まずに取っておいてください。</p>
    ${PARTS.map(p => `<section class="win"><h2 class="win-head">${p.name}${p.sub ? `<small>${p.sub}</small>` : ""}<span class="tag">${p.eps.filter(id => mark.read.includes(id)).length}/${p.eps.length} 読んだ</span></h2><ol class="story-list">${p.eps.map(id => { const [title, place] = nameOf(id), done = mark.read.includes(id); return `<li><button data-story="${id}" class="${done ? "done" : ""}"><i>${done ? "✓" : EPS.indexOf(id) + 1}</i><span><small>${esc(place)}${known(id) ? "" : "<em>先の話</em>"}</small><b>${esc(title)}</b></span><small>約${minutes(id)}分</small></button></li>`; }).join("")}</ol></section>`).join("")}</div>`;
  }
  function episode(id) {
    const i = EPS.indexOf(id), [title, place] = nameOf(id), part = partOf(id), after = EPS[i + 1];
    const head = `<header class="story-head"><p>${part.name}　第${i + 1}話　${esc(place)}</p><h1>${esc(title)}</h1></header>`;
    if (!mark.ok && !known(id)) return `<div class="page story-page">${head}<section class="win"><h2 class="win-head">ここから先は、まだ冒険していない話です</h2><div class="win-body"><p>読むと、町でこれから起きることや、物語の結末がわかります。自分で解きながら知りたい人は、取っておくのがおすすめです。</p>${to("ok", "先の話も読む", "wide")}${to("index", "もくじにもどる", "sub wide")}</div></section></div>`;
    setEra(eraOf(part.era));
    return `<div class="page story-page">${head}<article class="win story-text">${html(itemsOf(id))}<p class="story-end">${after ? "この話は、ここまで" : "おしまい"}</p>${after ? to(after, `次の話へ<small>${esc(nameOf(after)[0])}</small>`, "wide") : to("index", "もくじにもどる", "wide")}</article>
    <nav class="story-bar" aria-label="話の移動"><div class="story-gauge"><span></span></div>${to(EPS[i - 1] || "", "前の話", "sub", !i)}${to("index", "もくじ", "sub")}${to(after || "", "次の話", "sub", !after)}</nav></div>`;
  }
  const template = () => params.ep ? episode(params.ep) : index();

  // 描いたあとに呼ぶ。場面の絵をかき、読んでいた行まで送る
  let ready = false;
  function mount() {
    ready = false; if (!params.ep) return; const part = partOf(params.ep);
    view.querySelectorAll("[data-story-bg]").forEach(x => Scene.draw(x, x.dataset.storyBg, eraOf(part.era), 4));
    if (!view.querySelector(".story-text")) return;
    const n = params.n || 0;
    queueMicrotask(() => { if (n) view.querySelector(`[data-n="${n}"]`)?.scrollIntoView({ block: "start" }); ready = true; track(); }); // go() が先頭にもどしたあとに動かす
  }
  // いちばん上に見えている行を、読んでいる所として覚える
  function track() {
    if (screen !== "story" || !params.ep || !ready) return;
    const box = view.getBoundingClientRect(), bar = view.querySelector(".story-bar"), end = view.querySelector(".story-end"); if (!end) return;
    const rows = [...view.querySelectorAll(".story-row")].filter(r => r.offsetParent), top = rows.find(r => r.getBoundingClientRect().bottom > box.top + 12) || rows.at(-1);
    const done = end.getBoundingClientRect().top < bar.getBoundingClientRect().top, room = view.scrollHeight - view.clientHeight;
    bar.querySelector(".story-gauge span").style.width = `${done ? 100 : room > 0 ? Math.min(100, view.scrollTop / room * 100) : 0}%`;
    Object.assign(mark, { ep: params.ep, n: Number(top.dataset.n), end: done }); if (done && !mark.read.includes(params.ep)) mark.read.push(params.ep);
    keep();
  }
  let timer = 0;
  view.addEventListener("scroll", () => { if (screen === "story" && !timer) timer = setTimeout(() => { timer = 0; track(); }, 150); }, { passive: true });

  function click(d) {
    if (d.story === undefined) return false; const from = screen === "story" ? params.from : screen;
    if (d.story === "ok") { mark.ok = true; keep(); go("story", params, true); }
    else if (d.story === "resume") { const at = next(); if (at) go("story", { ep: at.ep, n: at.n, from }, true); }
    else if (EPS.includes(d.story)) go("story", { ep: d.story, from }, true);
    else go("story", { from }, true);
    return true;
  }
  const link = (label, cls) => `<button class="${cls}" data-story="index">${label}</button>`;
  return { template, mount, click, link };
})();
