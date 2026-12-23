/* 公式ヒント。問題を解いている間にいつでも開ける、公式と定理のカード。中身は formulas-1.js(中学の復習と数学Ⅰ) formulas-a.js formulas-2.js formulas-b.js、図は formula-figs.js、数式の表示は math.js。
   まちがえたときのミオのひとこと(talks.js の HINT)とは別のもの。使っても、XP やコインは変わらない。

   呼び出し方:
     Formula.open("0-1")                       惑星0、任務1のカードを、いまの画面の上に重ねて開く。閉じると、下の画面はそのまま
     Formula.open("0-1", { card: "expand1" })  先に開いておくカードを選ぶ
     <button class="hint-btn" data-hint="0-1" data-card="expand1">公式ヒント</button>   と書くだけでも開く
     Formula.first("0-1", 2)                   今の準備3問と本番(0〜3番)で、先に開くカードの名前

   カードの書き方(空の行で区切る):
     == 惑星の番号、または「中学」
     # 名前 見出し          名前は半角。同じ公式は1か所だけに書いて、使い回す
     使う: どんなときに使うか    図: 図の名前    式: 公式(何行でも)    条件: 成り立つ条件
     意味: 記号の意味    例: 数字の例(何行でも)    注意: まちがえやすい点
     @ 任務 カードの名前…  ← 準備1、2、3、本番で先に開くカードが、何番目か
   例には、問題と同じ数字を使わない。直したら node test/formulas.test.js で、式と例の計算を確かめる。 */
const Formula = (() => {
  const cards = new Map(), units = [], hints = {}, KEYS = { 使う: "use", 図: "fig", 式: "f", 条件: "when", 意味: "mean", 例: "ex", 注意: "ng" }, MANY = ["f", "ex"];
  const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);

  function add(text) {
    let unit = null, card = null;
    text.split("\n").map(s => s.trim()).filter(Boolean).forEach(s => {
      let m;
      if (s.startsWith("== ")) { const id = s.slice(3); unit = { id: id === "中学" ? "j" : Number(id), cards: [] }; units.push(unit); }
      else if (s.startsWith("# ")) { const [, id, title] = /^# (\S+) (.+)$/.exec(s); if (cards.has(id)) throw new Error(`公式カードの名前が重なっています: ${id}`); card = { id, title, unit: unit.id, f: [], ex: [] }; cards.set(id, card); unit.cards.push(card); }
      else if ((m = /^@ (\S+) (.+?) ← ([\d ]+)$/.exec(s))) hints[m[1]] = { cards: m[2].split(" "), first: m[3].split(" ").map(n => n - 1) };
      else if ((m = /^(.+?): (.+)$/.exec(s)) && KEYS[m[1]]) { const k = KEYS[m[1]]; if (MANY.includes(k)) card[k].push(m[2]); else card[k] = m[2]; }
      else throw new Error(`公式カードの書きまちがい: ${s}`);
    });
  }

  /* ===== カードの表示 ===== */
  const row = (cls, name, list) => list.length ? `<div class="fx-row ${cls}"><b>${name}</b><div>${list.map(t => `<p>${MathText.html(t)}</p>`).join("")}</div></div>` : "";
  function cardHtml(c, open) {
    return `<details class="fx-card" data-fx="${c.id}" ${open ? "open" : ""}><summary><b>${MathText.html(c.title)}</b><small>${MathText.html(c.use || "")}</small></summary><div class="fx-in">
      ${c.f.length || c.when ? `<div class="fx-main">${c.f.map(t => `<p>${MathText.html(t)}</p>`).join("")}${c.when ? `<small>条件: ${MathText.html(c.when)}</small>` : ""}</div>` : ""}
      ${c.fig ? `<svg class="fx-fig" viewBox="0 0 300 170" role="img" aria-label="${esc(MathText.read(c.title))}の図">${FormulaFigs[c.fig]()}</svg>` : ""}
      ${row("", "意味", c.mean ? [c.mean] : [])}${row("ex", "例", c.ex)}${row("ng", "注意", c.ng ? [c.ng] : [])}</div></details>`;
  }

  /* ===== 問題の上に重ねる画面 ===== */
  let box = null;
  const nameOf = key => { const [ci, li] = key.split("-").map(Number); return chapters[ci]?.lessons[li]?.[0] || ""; };
  function open(key, { card, back } = {}) {
    const h = hints[key]; if (!h || box) return false;
    const from = back || document.activeElement, list = h.cards.map(id => cards.get(id)), now = h.cards.includes(card) ? card : h.cards[0], old = c => c.unit === "j";
    const part = f => list.filter(f).map(c => cardHtml(c, c.id === now)).join("");
    box = document.createElement("dialog"); box.className = "fx"; box.setAttribute("aria-labelledby", "fxTitle");
    box.innerHTML = `<div class="fx-head"><h2 id="fxTitle" tabindex="-1">公式ヒント</h2><p>${esc(nameOf(key))}で使う公式と言葉。何度見ても、XP は減らないよ。</p></div><div class="fx-body"><div class="fx-list">${part(c => !old(c))}${list.some(old) ? `<p class="fx-sub">中学の復習</p>${part(old)}` : ""}</div></div><div class="fx-foot"><button type="button" class="btn wide" data-fx-close>とじて問題にもどる</button></div>`;
    const el = box, close = () => el.open && el.close();
    // 下の会話の画面に、クリックやキーを伝えない
    el.addEventListener("click", e => { e.stopPropagation(); if (e.target === el || e.target.closest("[data-fx-close]")) close(); });
    el.addEventListener("cancel", e => e.stopPropagation());
    el.addEventListener("keydown", e => e.stopPropagation());
    el.addEventListener("close", () => { el.remove(); box = null; if (from && from.isConnected) from.focus({ preventScroll: true }); });
    document.body.append(el); el.showModal(); el.querySelector("h2").focus({ preventScroll: true });
    const at = el.querySelector(".fx-card[open]"), body = el.querySelector(".fx-body"); body.scrollTop = at && at !== el.querySelector(".fx-card") ? at.offsetTop - body.offsetTop - 8 : 0;
    return true;
  }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-hint]"); if (!b) return; e.stopPropagation(); Sound.se("next"); open(b.dataset.hint, { card: b.dataset.card, back: b }); }, true);
  const button = (key, card) => hints[key] ? `<button type="button" class="hint-btn" data-hint="${key}"${card ? ` data-card="${card}"` : ""}>公式ヒント</button>` : "";
  const first = (key, n) => hints[key]?.cards[hints[key].first[n]];

  /* ===== 公式集。科目ごとに、全部のカードを見返す画面 ===== */
  function book({ k = courseNo() } = {}) {
    const mine = k === "j" ? units.filter(u => u.id === "j") : units.filter(u => u.id !== "j" && courseOf(u.id) === k);
    const tab = (id, name) => `<button data-book="${id}" ${id === k ? 'class="active" aria-current="true"' : ""}>${name}</button>`;
    return `<div class="page"><h1>公式集</h1><p class="lede">問題の「公式ヒント」で見られるカードを、単元ごとにまとめたよ。はじめから、ぜんぶ見られます。</p><div class="fx-tabs">${COURSES.map((c, i) => tab(i, c.name)).join("")}${tab("j", "中学の復習")}</div>
      ${mine.map(u => `<section class="win"><h2 class="win-head">${u.id === "j" ? "中学の復習" : PLANETS[u.id].unit}<span class="tag">${u.cards.length}枚</span></h2><div class="fx-book fx-list">${u.cards.map(c => cardHtml(c)).join("")}</div></section>`).join("")}</div>`;
  }
  return { add, open, button, first, book, cards, hints, units };
})();
