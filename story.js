/* ストーリーを見る画面(画面の名前は story)。問題を解かなくても、4科目の物語を最初から最後まで、ゲームと同じ会話の場面(Scene)で見られる。
   もくじで「文字で読む」を選ぶと、縦に送って読む形にもなる。つづきの場所は、どちらの見方でも同じ。
   中身は scenario.js、planets.js、course-*.js のセリフをそのまま使うので、セリフを直せば、ここも自動で変わる。
   学習の記録(state)は読むだけで、書きかえない。場面を「見た」ことにもしない。
   読んだ所は、セーブデータとは別に端末に保存する(localStorage の orbit-math-story): { ep: 話, n: itemsOf の何番目か, text: 文字で読む, end: その話を最後まで読んだ, read: [最後まで読んだ話], ok: 先の話を読むと決めた }
   アドレスの最後に #story を付けて開くと、この画面から始まる。 */
const Story = (() => {
  const KEY = "orbit-math-story";
  /* 話の一覧。場面の名前か、町("t"+番号)。町は、着いたとき → 任務ごとの会話 → かけらを見つけたとき を1話にまとめる */
  const PARTS = [{ name: "はじまり", era: 0, eps: ["prologue", "tutorial"] }, ...COURSES.map((c, k) => ({ name: c.name, sub: c.chart, era: k, eps: [c.open, ...planetsOf(k).map(ci => `t${ci}`), c.end] }))];
  const EPS = PARTS.flatMap(p => p.eps), partOf = id => PARTS.find(p => p.eps.includes(id));
  const townOf = id => /^t\d+$/.test(id) ? Number(id.slice(1)) : -1;
  const half = (id, i) => SCENES[id].title.split("｜")[i];
  const nameOf = id => { const ci = townOf(id); return ci < 0 ? [half(id, 1), half(id, 0)] : [half(`open${ci}`, 1), `${PLANETS[ci].name}の町`]; }; // [題, 場所]

  let mark = { ep: "", n: 0, read: [], ok: false, end: false, text: false };
  try {
    const r = JSON.parse(localStorage.getItem(KEY)) || {};
    mark = { ep: EPS.includes(r.ep) ? r.ep : "", n: Number.isInteger(r.n) && r.n >= 0 ? r.n : 0, read: Array.isArray(r.read) ? EPS.filter(id => r.read.includes(id)) : [], ok: r.ok === true, end: r.end === true, text: r.text === true };
  } catch (e) { /* 読めないときは、はじめから */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mark)); } catch (e) { /* 保存できなくても、読むことはできる */ } };

  // 任務や場面でもう見た話かどうか。まだなら「先の話」
  const known = id => { const ci = townOf(id); return ci >= 0 ? chapterDone(ci) : /^(prologue|tutorial)$/.test(id) || seen(id); };

  /* 1話分を、画面に出す項目の列にする */
  function itemsOf(id) {
    const scene = s => SCENES[s].steps.flatMap(x => [{ bg: x.bg }, ...x.lines]), ci = townOf(id);
    if (ci < 0) return scene(id);
    return [...scene(`open${ci}`), ...PLANETS[ci].missions.flatMap((m, li) => [{ part: `依頼${li + 1}　${m.place}` }, { bg: `job${ci}-${li}` }, ...m.talk, ["n", m.why], { solve: chapters[ci].lessons[li][0] }, m.after]), { part: "町の困りごとが、ぜんぶ解決した" }, ...scene(`close${ci}`)];
  }
  const textOf = x => Array.isArray(x) ? (Array.isArray(x[0]) ? x.map(textOf).join("") : x[1]) : x.ask ? x.ask[0] + textOf(x.ok) : x.choice ? x.choice.map(c => c[0] + textOf(c[1])).join("") : "";
  const minutes = id => Math.max(1, Math.round([...itemsOf(id).map(textOf).join("")].length / 450));

  function html(items) {
    let n = 0; // 選択肢などの中の行も、もとの項目と同じ番号にする
    const words = s => rich(say(s)), row = cls => `class="story-row ${cls}" data-n="${n}"`;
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
    return items.map((x, i) => { n = i; return line(x); }).join("");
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
    return `<div class="page story-page"><div class="shop-top"><button class="btn sub" data-nav="${params.from || "title"}">もどる</button></div><h1>ストーリー</h1>
    <p class="lede">問題を解かなくても、4科目の物語をぜんぶ見られます。ここで見ても、任務の解決、XP、コインは変わりません。見た所は、この端末が覚えています。</p>
    <div class="story-mode" role="group" aria-label="見方">${[["scene", "場面で見る", !mark.text], ["text", "文字で読む", mark.text]].map(([id, label, on]) => `<button data-story="${id}" aria-pressed="${on}">${label}</button>`).join("")}</div>
    ${at ? to("resume", `${mark.ep ? "つづきから" : "はじめから"}<small>第${no}話　${esc(nameOf(at.ep)[0])}</small>`, "wide story-resume") : `<p class="lede">最後の話まで見ました。</p>`}
    <p class="lede story-note"><i>先の話</i>は、まだ冒険していない話です。自分で解きながら知りたい人は、見ずに取っておいてください。</p>
    ${PARTS.map(p => `<section class="win"><h2 class="win-head">${p.name}${p.sub ? `<small>${p.sub}</small>` : ""}<span class="tag">${p.eps.filter(id => mark.read.includes(id)).length}/${p.eps.length} 見た</span></h2><ol class="story-list">${p.eps.map(id => { const [title, place] = nameOf(id), done = mark.read.includes(id); return `<li><button data-story="${id}" class="${done ? "done" : ""}"><i>${done ? "✓" : EPS.indexOf(id) + 1}</i><span><small>${esc(place)}${known(id) ? "" : "<em>先の話</em>"}</small><b>${esc(title)}</b></span><small>約${minutes(id)}分</small></button></li>`; }).join("")}</ol></section>`).join("")}</div>`;
  }
  function episode(id) {
    const i = EPS.indexOf(id), [title, place] = nameOf(id), part = partOf(id), after = EPS[i + 1];
    const head = `<header class="story-head"><p>${part.name}　第${i + 1}話　${esc(place)}</p><h1>${esc(title)}</h1></header>`;
    if (!mark.ok && !known(id)) return `<div class="page story-page">${head}<section class="win"><h2 class="win-head">ここから先は、まだ冒険していない話です</h2><div class="win-body"><p>見ると、町でこれから起きることや、物語の結末がわかります。自分で解きながら知りたい人は、取っておくのがおすすめです。</p>${to("ok", "先の話も見る", "wide")}${to("index", "もくじにもどる", "sub wide")}</div></section></div>`;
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
    queueMicrotask(() => { if (n) [...view.querySelectorAll(".story-row")].find(r => Number(r.dataset.n) >= n)?.scrollIntoView({ block: "start" }); ready = true; track(); }); // go() が先頭にもどしたあとに動かす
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
    if (d.story === "ok") { mark.ok = true; keep(); if (mark.text) go("story", params, true); else watch(params.ep, params.n); }
    else if (d.story === "scene" || d.story === "text") { mark.text = d.story === "text"; keep(); render(); view.querySelector(`[data-story="${d.story}"]`).focus({ preventScroll: true }); }
    else if (d.story === "resume") { const at = next(); if (at) open(at.ep, at.n, from); }
    else if (EPS.includes(d.story)) open(d.story, 0, from);
    else go("story", { from }, true);
    return true;
  }
  /* ===== ゲームと同じ会話の場面で見る ===== */
  // 1話分を Scene.play の形にする。名前の入力はのぞき、問題は、問題文と正解のときの会話だけにする。from は始める項目の番号
  function sceneOf(id, from, more) {
    const items = itemsOf(id), i = EPS.indexOf(id), after = EPS[i + 1], [title, place] = nameOf(id), steps = [], at = n => ({ mark: "at", do: () => { Object.assign(mark, { ep: id, n, end: false }); keep(); } });
    const finish = { mark: "end", do: () => { Object.assign(mark, { ep: id, n: items.length - 1, end: true }); if (!mark.read.includes(id)) mark.read.push(id); keep(); } };
    let head = `第${i + 1}話　${place}`, bg = "";
    items.forEach((x, n) => {
      if (x.bg) bg = x.bg; else if (x.part) { head = x.part; return; } else if (x.input) return;
      if (n < from && !x.bg) return;
      if (x.bg) { if (steps.at(-1)?.lines.length === 0) steps.pop(); steps.push({ bg, lines: [] }); return; }
      const now = steps.at(-1).lines; now.push(at(n), { head });
      if (x.solve) now.push(["n", `「${x.solve}」の問題を解いて、解決した。`]); else if (x.ask) now.push(["n", `${x.ask[0]}　……答えは「${x.ask[1][x.ask[2]]}」。`], ...x.ok); else now.push(x);
    });
    steps.at(-1).lines.push(finish, { head: after ? "この話は、ここまで" : "おしまい" }, { choice: [...(after ? [[`次の話へ｜${nameOf(after)[0]}`, [{ mark: "next", do: more }]]] : []), ["もくじにもどる", []]] });
    return { title: `第${i + 1}話｜${title}`, quit: "もくじ", era: eraOf(partOf(id).era), steps: steps.filter(s => s.lines.length) };
  }
  async function watch(id, from = 0) {
    while (id) { let on = false; await Scene.play(sceneOf(id, from, () => { on = true; })); id = on ? EPS[EPS.indexOf(id) + 1] : ""; from = 0; if (id && !mark.ok && !known(id)) { Object.assign(mark, { ep: id, n: 0, end: false }); keep(); return go("story", { ep: id, from: params.from }, true); } }
    if (params.ep) await go("story", { from: params.from }, true); else { const top = view.scrollTop; render(); view.scrollTop = top; view.querySelector("[data-story=resume]")?.focus({ preventScroll: true }); }
  }
  // 話を開く。場面で見るときも、先の話の断りは、もくじと同じ画面で出す
  function open(id, n, from) { if (mark.text || (!mark.ok && !known(id))) go("story", { ep: id, n, from }, true); else watch(id, n); }

  const link = (label, cls) => `<button class="${cls}" data-story="index">${label}</button>`;
  return { template, mount, click, link };
})();
