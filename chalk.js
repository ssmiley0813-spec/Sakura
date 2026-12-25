/* 問題のあいだ、2人のあいだの黒板に書く内容。専用の図(boards.js、figures.js)がまだない問題で使う。
   問題文の中の式や値だけを大きく書き、正解のあとは、解説の中の式を書き足す。式は文から自動で取り出すので、問題を直しても、ここは直さなくてよい。
   Chalk.pick(問題文, 選択肢) → { lines: [黒板に書く行], cards: 選択肢を札にするか }  答えは含めない
   Chalk.steps(解説) → 解説の中の式  Chalk.ask / Chalk.why は、画面に書く */
const Chalk = (() => {
  const RUN = /(?:[\^_]\{[^}]*\}|\s?のとき\s?|\s?あまり\s?|[A-Za-zα-ωθπΣ0-9.+\-×÷=≦≧<>≠≒∈∉⊂∩∪∠△√∫∑²³⁰¹⁴-⁹⁻ⁿ()[\]{}|/°'’%!:…→⇒⇔]|[、,](?=\s?[-+0-9…(A-Za-z√])|\s(?![^\x21-\x7eα-ω√∫∑²³⁰-⁹⁻×÷=≦≧<>≠∈∉⊂∩∪∠△°π]))+/g;
  const REL = /[=≦≧<>≠≒∈∉⊂⇒⇔]/, OP = /[+×÷∩∪√∫∑²³⁰¹⁴-⁹⁻ⁿ^/°()|!]|\d-|[a-z]-|sin|cos|tan|log|_\{/;
  // かっこの数が合わない端は切り落とす
  const trim = raw => {
    let s = raw.replace(/^(?:[\s、,.:→=]|のとき)+|(?:[\s、,.:→+×÷=-]|のとき|、[A-Za-z]$|\s?あまり)+$/g, "");
    for (const [a, b] of ["()", "{}", "[]"]) {
      const n = s.split(a).length - s.split(b).length;
      if (n > 0) s = s[0] === a ? s.slice(1) : s.slice(0, s.lastIndexOf(a));
      else if (n < 0) { const k = s.lastIndexOf(b); s = s.slice(0, k) + s.slice(k + 1); }
    }
    return s.trim();
  };
  // かっこが正しく閉じている式だけを使う
  const whole = s => { let n = 0; for (const k of s) { n += "({[".includes(k) - ")}]".includes(k); if (n < 0) return false; } return !!s && !n; };
  const runs = s => (s.match(RUN) || []).map(trim).filter(whole), once = a => [...new Set(a)];
  // 長いほかの式の一部になっているものは、書かない
  const alone = a => once(a).filter((x, i, all) => !all.some((y, j) => j !== i && y.length > x.length && y.includes(x)));
  function pick(text, choices) {
    const math = alone(runs(text).filter(x => REL.test(x) || OP.test(x) || /\d、-?\d/.test(x)));
    // 文字も等号もない「60°」や「(3, 5)」だけでは何の値かわからないので、そのときは問題文をそのまま書く
    if (math.some(x => /.[=≦≧<>≠≒∈∉⊂⇒⇔]./.test(x) || /[a-zα-ωΣ√∫^]|[A-Z]\(/.test(x.replace(/ (?:m|cm|km|L)[²³]?$/, "")) || /(?:\d、){3}/.test(x))) return { lines: math.slice(0, 4).reduce((a, x) => a.length && (a.at(-1) + x).length < 15 ? [...a.slice(0, -1), `${a.at(-1)}、${x}`] : [...a, x], []) };
    const quote = [...text.matchAll(/「([^」]+)」/g)].map(m => m[1]);
    if (quote.length) return { lines: once(quote).slice(0, 2), words: true };
    return { lines: [text], words: true };
  }
  // 「〜ではない」「〜では、数えすぎ」のような、まちがいを説明する文の式は書かない
  const steps = why => alone(why.replace(/、(?=\d+つ)/g, "。").split("。").filter(x => !/ない|ません|では|まちが|なら、/.test(x)).flatMap(runs).filter(x => REL.test(x) && x.length > 2)).slice(0, 3);
  /* ふつうの書き方の式を、math.js の書き方に直す。a/b は分数に、√ は長い線に、sin などは立てた文字に、Σ と ∫ は上下に範囲の付く形にする。
     item = { tex, atom: 数や文字か(false は記号), inner: かっこの中身 }。/ があれば、左右のひと続きを分子と分母にする */
  function tex(s) {
    const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", out = []; let i = 0, over = null;
    const group = (a, b) => { let n = 0, k = i; do { n += (s[k] === a) - (s[k] === b); k++; } while (n && k < s.length); const inner = s.slice(i + 1, k - 1); i = k; return inner; };
    const body = list => list.map(x => x.tex).join("");
    const close = () => { if (!over || !out[over.at]) return; const den = out.splice(over.at), one = den.length === 1 && den[0].inner; out.push({ tex: `\\frac{${over.num}}{${one || body(den)}}`, atom: true }); over = null; };
    const put = (tex, atom, inner) => { if (!atom) close(); out.push({ tex, atom, inner }); };
    const hang = t => { const last = out.at(-1); if (last && !(over && over.at === out.length)) { last.tex += t; last.inner = null; } else put(t, true); };
    while (i < s.length) {
      const c = s[i], rest = s.slice(i), fn = /^(sin|cos|tan|log)/.exec(rest), num = /^\d+(\.\d+)?/.exec(rest), unit = /^ (km|cm|m|L)([²³]?)(?![A-Za-z(])/.exec(rest), pow = /^(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+|ⁿ)/.exec(rest);
      if (unit) { put(`\\,\\rm{${unit[1]}}${unit[2] ? `^{${SUP.indexOf(unit[2])}}` : ""}`, false); i += unit[0].length; }
      else if (pow) { hang(`^{${pow[1] ? "-" : ""}${[...pow[2]].map(k => k === "ⁿ" ? "n" : SUP.indexOf(k)).join("")}}`); i += pow[0].length; }
      else if (c === "^" || c === "_") { i++; hang(`${c}{${tex(group("{", "}"))}}`); }
      else if ("!°'’".includes(c)) { hang(c); i++; }
      else if (c === "√") { i++; const n = /^(\d+|[a-z])/.exec(s.slice(i)); put(`\\sqrt{${n ? (i += n[0].length, n[0]) : s[i] === "{" ? tex(group("{", "}")) : tex(group("(", ")"))}}`, true); }
      else if (c === "(" || c === "{") { const t = tex(group(c, c === "(" ? ")" : "}")); put(t.includes("\\frac") ? `\\left(${t}\\right)` : `(${t})`, true, t); }
      else if (c === "|" && s.indexOf("|", i + 1) > 0) { const k = s.indexOf("|", i + 1), t = tex(s.slice(i + 1, k)); put(`|${t}|`, true); i = k + 1; }
      else if (fn) { put(`\\${fn[0]} `, true); i += 3; }
      else if (num) { put(num[0], true); i += num[0].length; }
      else if (c === "/") { close(); let k = out.length; if (out[k - 1]?.inner) k--; else while (k && out[k - 1].atom && !out[k - 1].inner) k--; const n = out.splice(k); over = { num: n.length === 1 && n[0].inner || body(n), at: k }; i++; }
      else { put(c === "Σ" || c === "∑" ? "\\sum" : c === "∫" && s[i + 1] === "_" ? "\\int" : c, /[A-Za-zα-ω]/.test(c)); i++; }
    }
    close(); return body(out);
  }
  const html = (s, words) => { if (words) return rich(s); try { return MathText.html(`$${tex(s)}$`); } catch { return rich(s); } };
  const panel = () => { const box = document.querySelector(".scene"), el = box.querySelector(".scene-fig"); el.hidden = false; el.classList.add("chalk"); box.classList.add("has-fig"); return el; };
  const size = s => { const n = [...s.replace(/[\^_{}]/g, "")].length; return n > 34 ? "xs" : n > 22 ? "s" : n > 12 ? "m" : ""; };
  // 黒板からはみ出すときは、入るまで文字を小さくする
  const fit = el => { el.style.fontSize = ""; for (let k = 16; k > 6 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1); ) el.style.fontSize = `${--k}px`; };
  const row = (s, words, long = s) => `<p class="${size(long)}">${html(s, words)}</p>`;
  function ask(title, text, choices) {
    const p = pick(text, choices);
    const el = panel(); el.innerHTML = `<small>${safe(title)}</small><div class="chalk-main${p.words ? " words" : ""}">${p.lines.map(x => row(x, p.words)).join("")}</div><div class="chalk-why"></div>`; fit(el);
  }
  // 長い計算は、教科書のように = の前で行を変える
  const lines = s => { const p = s.split("="); return s.length < 18 || p.length < 3 || /[、≦≧<>]| のとき/.test(s) ? [s] : [p[0] + "=" + p[1], ...p.slice(2).map(x => "=" + x)]; };
  // 正解(または、いっしょに確かめるとき)に、解説の式を書き足す。式のない解説では、正解を書く
  function why(text, right) {
    const k = steps(text), el = panel(), out = el.querySelector(".chalk-why");
    const split = k.flatMap(lines).length < 5 ? lines : s => [s];
    if (out) out.innerHTML = k.length ? k.flatMap(s => split(s).map((x, _, all) => row(x, false, all.reduce((a, b) => b.length > a.length ? b : a)))).join("") : row(right, true);
    fit(el);
  }
  return { pick, steps, tex, ask, why, fit };
})();
