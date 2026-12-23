/* 数式の表示。文の中の $...$ を、教科書と同じ形(分数、ルート、指数、添え字)の HTML にする。見た目は math.css。
   使い方: MathText.html("解は $x=\\frac{-b±\\sqrt{b^{2}-4ac}}{2a}$")   MathText.read(同じ文字列) は読み上げ用の文
   書ける形: \frac{a}{b}  \sqrt{x}  \sqrt[3]{x}  x^{2}  a_{n}  \overline{A}  \rm{AB}(立てた文字)  \sin \cos \tan \log \lim_{h→0}
             \sum_{k=1}^{n}  \int_{a}^{b}  \left( ... \right)(中身の高さに合うかっこ。| [ { も可)  \box{ア}(空らん)  \{ \}(波かっこ)  \, (すきま)
   × ÷ ± ≦ ≧ π θ などは、そのままの文字で書く。JS の文字列では \ を2つ重ねるか、String.raw を使う。 */
const MathText = (() => {
  const FN = ["sin", "cos", "tan", "log", "lim"], REL = "=≦≧<>≠≒→⇔⇒∈⊂", BIN = "+-×÷±∩∪";
  const esc = s => s.replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);

  /* ===== 読み取り。{ t: 種類, ... } の木にする ===== */
  function parse(src) {
    let i = 0;
    const fail = why => { throw new Error(`数式の書きまちがい(${why}): ${src}`); };
    const group = () => { if (src[i] !== "{") fail("{ がない"); i++; const r = row("}"); i++; return r; };
    const script = () => src[i] === "{" ? group() : [{ t: "ch", v: src[i++] }];
    function row(stop) {
      const out = [];
      for (;;) {
        if (i >= src.length) { if (stop) fail(`${stop} がない`); return out; }
        if (stop === "\\right" ? src.startsWith("\\right", i) : src[i] === stop) return out;
        const c = src[i];
        if (c === " ") { i++; continue; }
        if (c === "}") fail("} が多い");
        if (c === "{") { out.push({ t: "row", a: group() }); continue; }
        if (c === "^" || c === "_") { i++; out.push({ t: c === "^" ? "sup" : "sub", a: script() }); continue; }
        if (c !== "\\") { const n = /^\d+(\.\d+)?/.exec(src.slice(i)); i += n ? n[0].length : 1; out.push(n ? { t: "num", v: n[0] } : { t: "ch", v: c }); continue; }
        i++; const name = /^[a-z]+/.exec(src.slice(i))?.[0];
        if (!name) { const v = src[i++]; out.push(v === "," ? { t: "gap" } : { t: "ch", v }); continue; }
        i += name.length;
        if (name === "frac") out.push({ t: "frac", a: group(), b: group() });
        else if (name === "sqrt") { let n = null; if (src[i] === "[") { i++; n = row("]"); i++; } out.push({ t: "sqrt", n, a: group() }); }
        else if (name === "overline" || name === "box") out.push({ t: name, a: group() });
        else if (name === "rm") { const e = src.indexOf("}", i); out.push({ t: "rm", v: src.slice(i + 1, e) }); i = e + 1; }
        else if (name === "sum" || name === "int" || name === "lim") { const n = { t: name }; while (src[i] === "_" || src[i] === "^") { const k = src[i++] === "_" ? "lo" : "hi"; n[k] = script(); } out.push(n); }
        else if (name === "left") { const l = src[i++] === "\\" ? src[i++] : src[i - 1], a = row("\\right"); i += 6; const r = src[i++] === "\\" ? src[i++] : src[i - 1]; const n = { t: "paren", l, r, a }; while (src[i] === "_" || src[i] === "^") { const k = src[i++] === "_" ? "lo" : "hi"; n[k] = script(); } out.push(n); }
        else if (FN.includes(name)) out.push({ t: "fn", v: name });
        else fail("\\" + name);
      }
    }
    return row("");
  }

  /* ===== 表示 ===== */
  const PAREN = { "(": "M8 1Q-3 50 8 99", ")": "M2 1Q13 50 2 99", "|": "M5 1V99", "[": "M9 1H3V99H9", "]": "M1 1H7V99H1", "{": "M9 1Q4 1 5 25Q6 48 1 50Q6 52 5 75Q4 99 9 99", "}": "M1 1Q6 1 5 25Q4 48 9 50Q4 52 5 75Q6 99 1 99" };
  const bar = k => `<span class="m-par"><svg viewBox="0 0 10 100" preserveAspectRatio="none"><path d="${PAREN[k]}"/></svg></span>`;
  function one(n, prev) {
    const s = x => x ? show(x) : "";
    switch (n.t) {
      case "num": return n.v;
      case "ch": {
        if (/[A-Za-zα-ωΑ-Ω]/.test(n.v)) return n.v === "π" ? "π" : `<i>${n.v}</i>`;
        const v = n.v === "-" ? "−" : n.v === "'" ? "′" : esc(n.v);
        if (REL.includes(n.v)) return `<span class="m-rel">${v}</span>`;
        if (BIN.includes(n.v)) return !prev || prev.t === "gap" || (prev.t === "ch" && (REL + BIN + "(,、|{").includes(prev.v)) ? v : `<span class="m-bin">${v}</span>`; // 先頭の − は「負の数」なので、間をあけない
        return n.v === "," || n.v === "、" ? v + `<span class="m-gap"></span>` : v;
      }
      case "gap": return `<span class="m-gap"></span>`;
      case "row": return s(n.a);
      case "rm": return esc(n.v);
      case "fn": return `<span class="m-fn">${n.v}</span>`;
      case "sup": return `<sup${n.a.some(x => x.t === "frac") ? ' class="m-up"' : ""}>${s(n.a)}</sup>`;
      case "sub": return `<sub>${s(n.a)}</sub>`;
      case "frac": return `<span class="m-frac"><span>${s(n.a)}</span><b></b><span>${s(n.b)}</span></span>`;
      case "sqrt": return `<span class="m-root">${n.n ? `<small>${s(n.n)}</small>` : ""}<b><svg viewBox="0 0 10 20" preserveAspectRatio="none"><path d="M0 12L2.5 10.5L6 19L10 .4"/></svg></b><span>${s(n.a)}</span></span>`;
      case "overline": return `<span class="m-over">${s(n.a)}</span>`;
      case "box": return `<span class="m-box">${s(n.a) || "&#8203;"}</span>`;
      case "paren": return `<span class="m-tall">${bar(n.l)}<span>${s(n.a)}</span>${bar(n.r)}${n.lo || n.hi ? `<span class="m-ends"><small>${s(n.hi)}</small><small>${s(n.lo)}</small></span>` : ""}</span>`;
      case "sum": return `<span class="m-sum"><small>${s(n.hi)}</small><span>∑</span><small>${s(n.lo)}</small></span>`;
      case "lim": return `<span class="m-sum m-lim"><small></small><span>lim</span><small>${s(n.lo)}</small></span>`;
      case "int": return `<span class="m-int"><span>∫</span>${n.lo ? `<span class="m-ends"><small>${s(n.hi)}</small><small>${s(n.lo)}</small></span>` : ""}</span>`;
    }
  }
  const show = row => row.map((n, k) => one(n, row[k - 1])).join("");
  // 長い式は、= や ⇔ などの前で折り返せるようにする
  function lines(row, tail) {
    if (row.length < 9 && !row.some(n => ["frac", "sum", "int", "paren"].includes(n.t))) return `<span class="m-part">${show(row)}${tail}</span>`; // 短い式は折り返さない
    const parts = [[]]; let depth = 0;
    row.forEach((n, k) => { if (n.t === "ch") { if ("([{".includes(n.v)) depth++; if (")]}".includes(n.v)) depth--; } if (k && !depth && n.t === "ch" && ("=≦≧<>≒→⇔⇒".includes(n.v) || (n.v === "+" && parts.at(-1).length > 9 && row.length > 28))) parts.push([]); // とても長い式だけ、+ の前でも折り返せる
       parts.at(-1).push([n, row[k - 1]]); if (!depth && n.t === "ch" && n.v === "、") parts.push([]); });
    return parts.filter(p => p.length).map((p, k, all) => `<span class="m-part">${p.map(([n, prev]) => one(n, prev)).join("")}${k === all.length - 1 ? tail : ""}</span>`).join("<wbr>");
  }

  /* ===== 読み上げ ===== */
  const SAY = { "=": "イコール", "-": "マイナス", "+": "プラス", "×": "かける", "÷": "わる", "±": "プラスマイナス", "≦": "以下", "≧": "以上", "<": "小なり", ">": "大なり", "≠": "ノットイコール", "≒": "ほぼ等しい", "∩": "かつ", "∪": "または", "|": "絶対値の線" };
  function tell(row) {
    return (row || []).map(n => {
      switch (n.t) {
        case "num": case "rm": return n.v;
        case "ch": return SAY[n.v] ? ` ${SAY[n.v]} ` : n.v;
        case "fn": return ` ${{ sin: "サイン", cos: "コサイン", tan: "タンジェント", log: "ログ" }[n.v]} `;
        case "row": return tell(n.a);
        case "sup": return `の${tell(n.a)}乗`;
        case "sub": return ` ${tell(n.a)} `;
        case "frac": return ` ${tell(n.b)}分の${tell(n.a)} `;
        case "sqrt": return ` ${n.n ? tell(n.n) + "乗" : ""}ルート${tell(n.a)} `;
        case "overline": return ` ${tell(n.a)}バー `;
        case "box": return ` 空らん${tell(n.a)} `;
        case "paren": return ` ${n.l === "|" ? "絶対値" : "かっこ"} ${tell(n.a)} ${n.hi && !n.lo ? `の${tell(n.hi)}乗 ` : ""}`;
        case "sum": return ` シグマ ${tell(n.lo)}から${tell(n.hi)}まで `;
        case "lim": return ` リミット ${tell(n.lo)} `;
        case "int": return n.lo ? ` インテグラル ${tell(n.lo)}から${tell(n.hi)}まで ` : " インテグラル ";
        default: return " ";
      }
    }).join("").replace(/ +/g, " ").trim();
  }

  const split = text => text.split("$"); // 奇数番目が数式
  const formula = (src, tail) => { const row = parse(src); if (tail) tail = `<span class="m-tail">${tail}</span>`; return `<span class="math" role="img" aria-label="${esc(tell(row))}">${lines(row, tail)}</span>`; };
  const STOP = /^[、。」)]+/; // 式のすぐ後の 、や 。が、次の行の頭に来ないように、式の最後につなげる
  const html = text => split(text).map((s, k, all) => k % 2 ? formula(s, STOP.exec(all[k + 1] || "")?.[0] || "") : esc(k ? s.replace(STOP, "") : s)).join("");
  const read = text => split(text).map((s, k) => k % 2 ? tell(parse(s)) : s).join("");
  return { html, read, parse };
})();
