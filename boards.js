/* 3段階の問題で、真ん中に出す図(SVG、300×150)。解いている問題そのものが動く。問題は drills.js、画面は drill.js。
   Boards.mount(入れ物, 図) → { n: 段の数, to(k): k 段目まで順に動かす }。0段目(はじめの図)には、問題文に書いてあることだけを出し、答えは出さない。
   図の種類(k)と段:
     box   かけ算の表。r=縦、c=横。1 部屋をうめる → 2 同類項を集めて足す。 rev: true は因数分解(1 まん中を2つに分ける → 2 縦と横が見える。1行のときは 1 縦 → 2 横)
     like  項のカード [[項, 仲間の番号], …]。(to があれば 1 項を書きかえる) → 仲間を集める → 足して1枚にする。番号 -1 は使わない項。par: かっこが始まる番号
     tiles 板で長方形を作る。x² と p+q 枚と p×q 枚。1 細長い板を2組に分ける → 2 長方形にならべる
     deg   単項式。coef と vars("xxy")。1 かけ算にばらす → 2 係数と次数を数える。keep: 着目する文字
     root  √ の中(n)を素数(f)に分ける。(from があれば 1 かけて1つにする) → 分ける → ペアが外に出る
     line  数直線。(flip: 1 マイナスをかけると左右が入れかわる)(mid: [中心, 距離]) → sets を1つずつ。sets=[下の端, 上の端, 下をふくむ, 上をふくむ]、限りがなければ null
     pic(グラフと図形) venn(集合) table(表)は、どの科目でも使える。書き方は、このファイルの下のほう
     dist  数直線の上の距離。d を1つずつ     frac 有理化。1 同じ数をかける → 2 分母の √ が消える → 3 約分     old 任務の図(figures.js)。at の図で、選択肢 i の動きを見せる */
const Boards = (() => {
  const { kit, lerp, ease } = Fig.tools;
  const COL = ["#ffe08a", "#bfe3ff", "#cdeebd", "#e6d3ff"], INK = "#33284a", RED = "#ffd3d6", PLUS = "#d8f3df";
  // 図の中の数式。√ の数には横線を引く
  const math = s => s.replace(/-/g, "−").replace(/</g, "&lt;").replace(/(?<![A-Za-z&])[a-fhijknpqrstxyz]{1,2}(?![A-Za-z;])/g, '<tspan font-style="italic">$&</tspan>').replace(/√(\d+)/g, '√<tspan text-decoration="overline">$1</tspan>');
  const M = (s, x, y, size = 15, extra = "") => `<text class="bm" x="${x}" y="${y}" dy=".35em" style="font-size:${size}px" ${extra}>${math(s)}</text>`;
  const J = (s, x, y, size = 11, extra = "") => `<text class="bj" x="${x}" y="${y}" dy=".37em" style="font-size:${size}px" ${extra}>${s}</text>`;
  const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="1.5" ${extra}/>`;
  const g = (id, x, y, body, on = true) => `<g data-id="${id}" transform="translate(${x} ${y})" opacity="${on ? 1 : 0}">${body}</g>`;
  const show = (ui, id, ms = 260) => ui.run(ms, k => ui.set(id, { opacity: k })), hide = (ui, id, ms = 200) => ui.run(ms, k => ui.set(id, { opacity: 1 - k }));
  const glide = (ui, id, a, b, ms = 520) => ui.run(ms, k => ui.at(id, lerp(a[0], b[0], ease(k)), lerp(a[1], b[1], ease(k))));
  const terms = s => s.match(/[+-]?[^+-]+/g), sign = s => /^[+-]/.test(s) ? s : "+" + s, bare = s => s.replace(/^\+/, "");
  const sum = list => Judge.show(Judge.calc(list.map(sign).join("")));
  const card = (s, fill, w = 44) => rect(-w / 2, -14, w, 28, fill, 'rx="5"') + M(s, 0, 1, 15);

  const K = {
    box({ r, c, rev }) {
      const one = r.length === 1, w = 84, h = one ? 46 : 36, x0 = 92, y0 = one ? 44 : 32, X = j => x0 + j * w + w / 2, Y = i => y0 + i * h + h / 2;
      const cells = r.flatMap((a, i) => c.map((b, j) => ({ id: `c${i}${j}`, i, j, s: Judge.product(a, b) }))), known = q => !!rev && (one || q.i === q.j);
      const tint = (ui, q) => ui.set("f" + q.i + q.j, { fill: q.s[0] === "-" ? RED : PLUS });
      const draw = c.map((s, j) => g("h" + j, X(j), y0 - 13, M(s, 0, 0, 16), !rev)).join("") + r.map((s, i) => g("v" + i, x0 - 24, Y(i), M(s, 0, 0, 16), !rev)).join("")
        + (rev ? c.map((_, j) => g("qh" + j, X(j), y0 - 13, M("？", 0, 0, 13, 'opacity=".55"'))).join("") + r.map((_, i) => g("qv" + i, x0 - 24, Y(i), M("？", 0, 0, 13, 'opacity=".55"'))).join("") : "")
        + cells.map(q => rect(x0 + q.j * w, y0 + q.i * h, w, h, known(q) ? (q.s[0] === "-" ? RED : PLUS) : "#fff", `data-id="f${q.i}${q.j}"`)).join("")
        + (rev && !one ? g("qm", X(1), Y(0), M("？", 0, 0, 13, 'opacity=".55"')) + g("qn", X(0), Y(1), M("？", 0, 0, 13, 'opacity=".55"')) : "") + cells.map(q => g(q.id, X(q.j), Y(q.i), M(q.s, 0, 0, 17), known(q))).join("");
      const head = (ui, k) => Promise.all([hide(ui, "q" + k), show(ui, k, 420)]);
      const fill = async (ui, qs) => { for (const q of qs) { tint(ui, q); await show(ui, q.id, 240); } };
      if (rev) return { draw, stages: one ? [ui => head(ui, "v0"), async ui => { await head(ui, "h0"); await head(ui, "h1"); await ui.good(X(0) + w / 2, Y(0)); }]
        : [async ui => { hide(ui, "qm"); hide(ui, "qn"); await fill(ui, cells.filter(q => q.i !== q.j)); }, async ui => { await Promise.all([head(ui, "v0"), head(ui, "v1")]); await Promise.all([head(ui, "h0"), head(ui, "h1")]); await ui.good(x0 + w, y0 + h); }] };
      const total = sum(cells.map(q => q.s)), kind = s => s.replace(/^[+-]?\d*/, ""), out = terms(total), at = k => 176 + (k - (out.length - 1) / 2) * 62;
      return { draw: draw + out.map((s, k) => g("s" + k, at(k), 129, M(k ? s : bare(s), 0, 0, 19), false)).join(""), stages: [ui => fill(ui, cells), async ui => {
        const groups = [...new Set(cells.map(q => kind(q.s)))];
        for (const n of groups) { const k = out.findIndex(s => kind(s) === n), to = k < 0 ? [176, 129] : [at(k), 129]; await Promise.all(cells.filter(q => kind(q.s) === n).map(q => glide(ui, q.id, [X(q.j), Y(q.i)], to, 480).then(() => hide(ui, q.id, 120)).then(() => { ui.at(q.id, X(q.j), Y(q.i)); ui.set(q.id, { opacity: .4 }); }))); if (k >= 0) await show(ui, "s" + k, 140); }
        await ui.good(176, 128);
      }] };
    },
    like({ t, to, par }) {
      const n = t.length, room = par ? 26 : 0, gap = Math.min(50, (284 - room) / n), w = gap - 5, X = k => 150 + (k - (n - 1) / 2) * gap + (par ? (k < par ? -room / 2 : room / 2) : 0), ids = [...new Set(t.map(x => x[1]).filter(k => k >= 0))].sort((a, b) => a - b), last = to || t.map(x => x[0]);
      const home = ids.map(q => t.map((x, k) => [x[1], k]).filter(x => x[0] === q).map(x => x[1])), lens = home.map(x => x.length), used = lens.reduce((a, b) => a + b, 0), near = Math.min(gap, (290 - (ids.length - 1) * 16) / used), all = used * near + (ids.length - 1) * 16;
      const place = {}, mid = []; let x = 150 - all / 2; home.forEach((ks, q) => { ks.forEach((k, j) => { place[k] = [x + near * (j + .5), 98]; }); mid[q] = Math.min(264, Math.max(36, x + near * ks.length / 2)); x += near * ks.length + 16; });
      const face = (s, fill) => rect(-w / 2, -15, w, 30, fill, 'rx="5" data-face="1"') + M(s, 0, 1, s.length > 4 ? 13 : 16), sums = home.map((ks, q) => { const s = sum(ks.map(k => last[k])); return q && s[0] !== "-" ? "+" + s : s; });
      const draw = t.map(([s], k) => g("t" + k, X(k), 40, face(s, "#fff"))).join("") + (par ? g("par", 0, 0, M("-(", X(par) - gap / 2 - 9, 39, 26) + M(")", X(n - 1) + gap / 2 + 3, 39, 26)) : "") + sums.map((s, q) => g("m" + q, mid[q], 98, rect(-32, -17, 64, 34, COL[q], 'rx="6"') + M(s, 0, 1, 19), false)).join("");
      const change = async ui => { if (par) await hide(ui, "par"); for (let k = 0; k < n; k++) if (to[k] !== t[k][0]) { await ui.run(130, q => ui.el("t" + k).setAttribute("transform", `translate(${X(k)} 40) scale(${1 - q} 1)`)); ui.el("t" + k).innerHTML = face(to[k], "#fff3c4"); await ui.run(130, q => ui.el("t" + k).setAttribute("transform", `translate(${X(k)} 40) scale(${q} 1)`)); } };
      const gather = ui => Promise.all(t.map(async ([, q], k) => { if (q < 0) return ui.run(400, z => ui.set("t" + k, { opacity: 1 - z * .72 })); ui.el("t" + k).querySelector("[data-face]").setAttribute("fill", COL[ids.indexOf(q)]); return glide(ui, "t" + k, [X(k), 40], place[k], 700); }));
      const merge = async ui => { for (const [q, ks] of home.entries()) { await Promise.all(ks.map(k => glide(ui, "t" + k, place[k], [mid[q], 98], 380))); ks.forEach(k => ui.set("t" + k, { opacity: 0 })); await show(ui, "m" + q, 120); } await ui.good(150, 98); };
      return { draw, stages: [...(to ? [change] : []), gather, merge] };
    },
    tiles({ p, q }) {
      const n = p + q, S = 52, u = 10, tile = (id, x, y, w, h, fill) => rect(x, y, w, h, fill, `data-id="${id}"`), strip = i => [92, 18 + i * 12, S, u], unit = i => [172 + i % 7 * 14, 18 + Math.floor(i / 7) * 14, u, u];
      const half = i => i < p ? [92, 18 + i * 12, S, u] : [92, 30 + i * 12, S, u], pair = i => [184 + i % q * 12, 18 + Math.floor(i / q) * 12, u, u];
      const ox = 150 - (S + q * u) / 2, oy = 34, end = i => i < p ? [ox, oy + S + i * u, S, u] : [ox + S + (i - p) * u, oy, u, S], cell = i => [ox + S + i % q * u, oy + S + Math.floor(i / q) * u, u, u];
      const go = (ui, id, a, b, ms = 700) => ui.run(ms, k => { const e = ease(k), v = a.map((z, i) => lerp(z, b[i], e)); ui.set(id, { x: v[0], y: v[1], width: v[2], height: v[3] }); });
      const S0 = Array.from({ length: n }, (_, i) => i), U0 = Array.from({ length: p * q }, (_, i) => i);
      const draw = tile("sq", 20, 18, S, S, "#ffb86b") + S0.map(i => tile("a" + i, ...strip(i), "#ffe08a")).join("") + U0.map(i => tile("u" + i, ...unit(i), "#bfe3ff")).join("")
        + g("cap", 0, 0, M("x²", 46, 86, 15) + J(`x の板 ${n} 枚`, 118, 132) + J(`1 の板 ${p * q} 枚`, 214, 132)) + g("two", 0, 0, J(`${p} 枚`, 161, 18 + p * 6) + J(`${q} 枚`, 161, 30 + p * 12 + q * 6), false) + g("side", 0, 0, M(`x+${q}`, ox + (S + q * u) / 2, oy - 13, 17) + M(`x+${p}`, ox - 28, oy + (S + p * u) / 2, 17), false);
      return { draw, stages: [async ui => { await hide(ui, "cap"); S0.forEach(i => ui.set("a" + i, { fill: i < p ? "#ffe08a" : "#cdeebd" })); await Promise.all([...S0.map(i => go(ui, "a" + i, strip(i), half(i), 500)), ...U0.map(i => go(ui, "u" + i, unit(i), pair(i), 500))]); await show(ui, "two"); },
        async ui => { await hide(ui, "two"); await go(ui, "sq", [20, 18, S, S], [ox, oy, S, S], 500); await Promise.all(S0.map(i => go(ui, "a" + i, half(i), end(i)))); await Promise.all(U0.map(i => go(ui, "u" + i, pair(i), cell(i)))); await show(ui, "side"); await ui.good(150, 80); }] };
    },
    deg({ coef, vars, keep }) {
      const isC = v => keep && v !== keep, list = [[coef, 0], ...[...vars].map(v => [v, isC(v) ? 0 : 1])], k0 = list.filter(x => !x[1]).length, m = list.length - k0, gap = 43, X = i => 150 + (i - (list.length - 1) / 2) * gap + (i < k0 ? -8 : 8);
      const span = (a, b, text, y = 92) => `<path d="M${X(a) - 15} ${y}v6H${X(b) + 15}v-6" fill="none" stroke="${INK}" stroke-width="2"/>` + J(text, (X(a) + X(b)) / 2, y + 22, 14);
      return { draw: g("one", 150, 60, rect(-52, -26, 104, 52, "#fff3c4", 'rx="8"') + M(Judge.show(Judge.calc(coef + vars)), 0, 1, 28)) + list.map(([s, q], i) => g("p" + i, 150, 60, card(s, q ? (s === "y" ? COL[2] : COL[1]) : COL[0], 30), false)).join("") + list.slice(1).map((_, i) => g("x" + i, (X(i) + X(i + 1)) / 2, 60, M("×", 0, 0, 12), false)).join("")
          + g("cnt", 0, 0, span(0, k0 - 1, `係数 ${Judge.show(Judge.calc(coef + [...vars].filter(isC).join(""))).replace("-", "−")}`) + span(k0, list.length - 1, `文字が ${m} 個、次数 ${m}`), false),
        stages: [async ui => { await hide(ui, "one"); await Promise.all(list.map((_, i) => { ui.set("p" + i, { opacity: 1 }); return glide(ui, "p" + i, [150, 60], [X(i), 60], 600); })); await Promise.all(list.slice(1).map((_, i) => show(ui, "x" + i))); }, async ui => { await show(ui, "cnt", 400); await ui.good(150, 60); }] };
    },
    root({ n, f, from }) {
      const count = {}; f.forEach(v => count[v] = (count[v] || 0) + 1); const out = [], stay = [], tag = []; // 同じ数2つで1組
      const seen = {}; f.forEach((v, i) => { seen[v] = (seen[v] || 0) + 1; const pairs = Math.floor(count[v] / 2); tag[i] = seen[v] <= pairs * 2 ? `${v}-${Math.ceil(seen[v] / 2)}` : ""; });
      const sets = [...new Set(tag.filter(Boolean))]; sets.forEach(s => out.push(Number(s.split("-")[0]))); f.forEach((v, i) => { if (!tag[i]) stay.push(v); });
      const X = i => 160 + (sets.length - 1) * 22 + (i - (f.length - 1) / 2) * 32, L = X(0) - 34, R = X(f.length - 1) + 20, a = out.reduce((p, v) => p * v, 1), b = stay.reduce((p, v) => p * v, 1);
      const sq = (l, r, id, on) => g(id, 0, 0, `<path d="M${l - 12} 62L${l - 6} 58L${l + 1} 82L${l + 9} 36H${r}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`, on);
      return { draw: (from ? g("from", 150, 60, M(from.join(" × "), 0, 0, 30)) : "") + g("num", 150, 60, M(`√${n}`, 0, 0, 34), !from) + sq(L, R, "sign", false) + f.map((v, i) => g("p" + i, X(i), 60, card(String(v), "#fff", 26), false)).join("") + g("res", 150, 122, M(`= ${a}√${b}`, 0, 0, 26), false),
        stages: [...(from ? [async ui => { await hide(ui, "from"); await show(ui, "num"); }] : []),
          async ui => { await hide(ui, "num"); await show(ui, "sign"); for (let i = 0; i < f.length; i++) await show(ui, "p" + i, 130); await ui.run(300, () => {}); f.forEach((_, i) => { if (tag[i]) ui.el("p" + i).firstChild.setAttribute("fill", COL[sets.indexOf(tag[i])]); }); },
          async ui => { for (const [k, s] of sets.entries()) { const two = f.map((_, i) => i).filter(i => tag[i] === s), to = [L - 30 - (sets.length - 1 - k) * 32, 60]; await Promise.all(two.map(i => glide(ui, "p" + i, [X(i), 60], to, 620))); ui.set("p" + two[0], { opacity: 0 }); } await show(ui, "res", 350); await ui.good(150, 122); }] };
    },
    line({ from, to, sets, flip, mid }) {
      const X = v => 18 + (v - from) / (to - from) * 264, A = 106, step = to - from > 12 ? 2 : 1, cols = ["#2f6fd0", "#2f9e5f", "#ef7d2d"], many = sets.length > 1;
      const ticks = Array.from({ length: to - from + 1 }, (_, i) => from + i).map(v => `<path d="M${X(v)} ${A - 4}v8" stroke="${INK}" stroke-width="1.5"/>` + (v % step ? "" : M(String(v), X(v), A + 17, 11))).join("");
      const Y = i => many ? 78 - (sets.length - 1 - i) * 23 : 78;
      const bar = ([lo, hi, lc, hc], i) => { const c = i === sets.length - 1 ? cols[2] : cols[i], y = Y(i), l = lo === null ? 8 : X(lo), r = hi === null ? 292 : X(hi), end = (v, on) => v === null ? "" : `<path d="M${X(v)} ${y}V${A}" stroke="${c}" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${X(v)}" cy="${y}" r="5" fill="${on ? c : "#fff"}" stroke="${c}" stroke-width="2.5"/>`;
        return g("s" + i, 0, 0, `<rect x="${l}" y="${y}" width="${r - l}" height="${A - y}" fill="${c}" opacity=".13"/><path d="M${l} ${y}H${r}${lo === null ? `M${l + 7} ${y - 5}L${l} ${y}l7 5` : ""}${hi === null ? `M${r - 7} ${y - 5}L${r} ${y}l-7 5` : ""}" fill="none" stroke="${c}" stroke-width="4"/>${end(lo, lc)}${end(hi, hc)}`, false); };
      const dot = (id, v, c) => g(id, X(v), A, `<circle r="6" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`, false);
      const draw = `<path d="M6 ${A}H294M288 ${A - 4}L294 ${A}l-6 4" fill="none" stroke="${INK}" stroke-width="1.5"/>${ticks}${J("x", 292, A - 12)}${sets.map(bar).join("")}`
        + (flip ? dot("d2", 2, cols[0]) + dot("d3", 3, cols[2]) + g("f1", 150, 26, M("2 < 3", 0, 0, 22), false) + g("f2", 150, 26, M("-2 > -3", 0, 0, 22) + J("両辺に −1 をかけると、大小が逆になる", 0, 26, 12), false) : "")
        + (mid ? g("mid", 0, 0, `<circle cx="${X(mid[0])}" cy="${A}" r="6" fill="${cols[0]}" stroke="${INK}" stroke-width="1.5"/>` + [-1, 1].map(k => `<path d="M${X(mid[0])} 46H${X(mid[0] + k * mid[1])}m${-k * 7} -5l${k * 7} 5l${-k * 7} 5" fill="none" stroke="${cols[0]}" stroke-width="2.5"/>` + J(`距離 ${mid[1]}`, X(mid[0] + k * mid[1] / 2), 34, 11)).join("") + `<path d="M${X(mid[0])} 46V${A}" stroke="${cols[0]}" stroke-width="1.5" stroke-dasharray="3 3"/>`, false) : "");
      return { draw, stages: [...(flip ? [async ui => { await Promise.all([show(ui, "d2"), show(ui, "d3"), show(ui, "f1")]); await ui.run(700, () => {}); await hide(ui, "f1"); await ui.run(900, k => { const e = ease(k), lift = Math.sin(k * Math.PI); ui.at("d2", X(lerp(2, -2, e)), A - lift * 22); ui.at("d3", X(lerp(3, -3, e)), A - lift * 38); }); await show(ui, "f2"); }] : []),
        ...(mid ? [ui => show(ui, "mid", 450)] : []), ...sets.map((_, i) => async ui => { if (flip) ["f2", "d2", "d3"].forEach(k => ui.set(k, { opacity: 0 })); if (many && i === sets.length - 1) sets.slice(0, -1).forEach((_, k) => ui.set("s" + k, { opacity: .45 })); await show(ui, "s" + i, 450); if (i === sets.length - 1) await ui.good(sets[i][0] !== null ? X(sets[i][0]) : X(sets[i][1]), Y(i)); })] };
    },
    dist({ d }) {
      const X = v => 18 + (v + 8) / 16 * 264, A = 104;
      return { draw: `<path d="M6 ${A}H294" stroke="${INK}" stroke-width="1.5"/>` + Array.from({ length: 17 }, (_, i) => i - 8).map(v => `<path d="M${X(v)} ${A - 4}v8" stroke="${INK}" stroke-width="1.5"/>` + (v % 2 && !d.flat().includes(v) ? "" : M(String(v), X(v), A + 17, 11))).join("")
          + d.map(([a, b], i) => g("d" + i, 0, 0, `<circle cx="${X(a)}" cy="${A}" r="5" fill="${INK}"/><circle cx="${X(b)}" cy="${A}" r="6" fill="#ef7d2d" stroke="${INK}"/><path d="M${X(a)} ${A - 8}Q${X((a + b) / 2)} ${A - 74} ${X(b)} ${A - 8}" fill="none" stroke="${COL[0]}" stroke-width="6"/><path d="M${X(a)} ${A - 8}Q${X((a + b) / 2)} ${A - 74} ${X(b)} ${A - 8}" fill="none" stroke="${INK}" stroke-width="1.5"/>` + J(`距離 ${Math.abs(a - b)}`, X((a + b) / 2), A - 54, 14), false)).join(""),
        stages: d.map((_, i) => ui => show(ui, "d" + i, 500)) };
    },
    frac({ top, bot, mid, out }) {
      const F = (id, a, b, x, on, c = INK) => g(id, x, 64, M(a, 0, -20, 24) + `<path d="M-26 0H26" stroke="${c}" stroke-width="2"/>` + M(b, 0, 22, 24), on);
      return { draw: F("a", top, bot, 96, true) + g("by", 176, 64, M("×", -46, 0, 20) + rect(-28, -40, 56, 82, "#fff3c4", 'rx="6"') + M(bot, 0, -20, 24) + `<path d="M-22 0H22" stroke="${INK}" stroke-width="2"/>` + M(bot, 0, 22, 24), false) + F("b", mid[0], mid[1], 110, false) + g("out", 190, 64, M(`= ${out}`, 0, 0, 28), false) + g("note", 150, 132, J("分母の √ が消えた", 0, 0, 13), false),
        stages: [ui => ui.run(600, k => { ui.set("by", { opacity: k }); ui.at("by", lerp(260, 176, ease(k)), 64); }), async ui => { await Promise.all([hide(ui, "by"), hide(ui, "a")]); await show(ui, "b", 350); await show(ui, "note"); }, async ui => { await hide(ui, "note"); await show(ui, "out", 350); await ui.good(200, 64); }] };
    }
  };

  function mount(el, spec) {
    let at = 0, line = Promise.resolve(), stages;
    if (spec.k === "old") { el.innerHTML = Fig.html(...spec.at); stages = [() => Fig.play(el, ...spec.at, spec.i)]; }
    else { const b = K[spec.k](spec); el.innerHTML = `<div class="figbox played"><svg class="fig board" viewBox="0 0 300 150" role="img" aria-label="問題の図">${b.draw}</svg></div>`; const ui = kit(el.firstChild); stages = b.stages.map(f => () => f(ui)); }
    const mine = el.firstChild, live = () => spec.k === "old" ? el.isConnected : mine.isConnected;
    return { n: stages.length, to(k) { while (at < Math.min(k, stages.length)) { const f = stages[at++]; line = line.then(() => live() ? f() : null); } return line; } };
  }
  const add = (k, f) => { K[k] = f; };

  /* ===== どの科目でも使える図 ===== */
  const auto = (s, x, y, size = 13, extra = "") => (/[ぁ-んァ-ヶ一-龠]/.test(s) ? J : M)(String(s), x, y, size, extra), PEN = ["#2f6fd0", "#ef7d2d", "#2f9e5f", "#8b5cc8", INK];
  const stagesOf = (list, more = () => {}) => list.map((s, i) => async ui => { more(ui, s, i); await show(ui, "a" + i, 420); });

  /* pic: グラフ、図形、数直線、柱状グラフなどの自由な図。{ k: "pic", x: [左, 右], y: [下, 上], axes: true, base: [部品…], add: [[1段目に足す部品…], [2段目…]] }
     x と y を書かないと、300×150 の点の位置(y は下向き)で書く。eq: true は縦と横の目盛りを同じ長さにする。色は 0 青 1 橙 2 緑 3 紫 4 黒
     ["f", 係数の配列か関数, 左, 右, 色, 点線]   [a,b,c] は ax²+bx+c
     ["pt", x, y, 文字, dx, dy, 色]  ["o", …] は白丸   ["txt", x, y, 文字, 大きさ, 色]   ["line", [[x,y],…], { c: 色, dash, w, close, fill, arrow }]
     ["v", x, 文字] / ["h", y, 文字] 軸まで引く点線   ["span", 左か null, 右か null, 左をふくむ, 右をふくむ, 色] x 軸の上の範囲
     ["arc", x, y, 半径(点), はじめの角, 終わりの角, 文字] 角は度で、左回り   ["rect", 左, 下, 幅, 高さ, 塗る色]   ["circ", x, y, 半径, 塗る色]   ["off", n] はじめの部品 n を消す(段の中で使う) */
  add("pic", ({ x, y, eq, axes, base, add: more = [] }) => {
    let X = v => v, Y = v => v, sx = 1, sy = 1;
    if (x) { sx = 272 / (x[1] - x[0]); sy = 134 / (y[1] - y[0]); if (eq) sx = sy = Math.min(sx, sy); const ox = 150 - sx * (x[1] + x[0]) / 2, oy = 75 + sy * (y[1] + y[0]) / 2; X = v => ox + v * sx; Y = v => oy - v * sy; }
    const up = x ? -1 : 1, n1 = v => v.toFixed(1), P = p => `${n1(X(p[0]))} ${n1(Y(p[1]))}`, cut = y ? Y(y[1]) - 2 : 0, low = y ? Y(y[0]) + 2 : 150;
    const lab = (...a) => auto(...a).replace("<text ", '<text paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round" '); // 線に重なっても読めるように、白いふちを付ける
    const one = {
      f([, f, a, b, c = 0, dash]) { const F = typeof f === "function" ? f : v => f.reduce((s, k) => s * v + k, 0); let d = "", pen = false; for (let i = 0; i <= 90; i++) { const v = a + (b - a) * i / 90, q = Y(F(v)); if (!(q >= cut && q <= low)) { pen = false; continue; } d += `${pen ? "L" : "M"}${n1(X(v))} ${n1(q)}`; pen = true; } return `<path d="${d}" fill="none" stroke="${PEN[c]}" stroke-width="2.5" ${dash ? 'stroke-dasharray="5 4"' : ""}/>`; },
      pt([, a, b, s = "", dx = 0, dy = -13, c = 1]) { return `<circle cx="${n1(X(a))}" cy="${n1(Y(b))}" r="4.5" fill="${PEN[c]}" stroke="${INK}"/>` + (s ? lab(s, X(a) + dx, Y(b) + dy, 13) : ""); },
      o([, a, b, s = "", dx = 0, dy = -13]) { return `<circle cx="${n1(X(a))}" cy="${n1(Y(b))}" r="4.5" fill="#fff" stroke="${PEN[1]}" stroke-width="2"/>` + (s ? lab(s, X(a) + dx, Y(b) + dy, 13) : ""); },
      txt([, a, b, s, size = 13, c = 4]) { return auto(s, X(a), Y(b), size, c === 4 ? "" : `fill="${PEN[c]}"`).replace("font-size:", c === 4 ? "font-size:" : `fill:${PEN[c]};font-size:`); },
      line([, ps, o = {}]) { const d = "M" + ps.map(P).join("L") + (o.close ? "Z" : ""), [p, q] = ps.slice(-2), t = Math.atan2(Y(q[1]) - Y(p[1]), X(q[0]) - X(p[0])); return `<path d="${d}" fill="${o.fill === undefined ? "none" : COL[o.fill] || o.fill}" stroke="${PEN[o.c ?? 4]}" stroke-width="${o.w || 2}" stroke-linejoin="round" ${o.dash ? 'stroke-dasharray="5 4"' : ""}/>` + (o.arrow ? `<path d="M-8 -5L0 0L-8 5" fill="none" stroke="${PEN[o.c ?? 4]}" stroke-width="2" transform="translate(${P(q)}) rotate(${n1(t * 180 / Math.PI)})"/>` : ""); },
      v([, a, s = ""]) { return `<path d="M${n1(X(a))} ${n1(cut)}V${n1(low)}" stroke="#8a83a8" stroke-dasharray="4 4" stroke-width="1.5"/>` + (s ? lab(s, X(a) + 5, cut + 9, 12, 'text-anchor="start"').replace("style=\"", 'style="text-anchor:start;') : ""); },
      h([, b, s = ""]) { return `<path d="M${n1(X(x[0]))} ${n1(Y(b))}H${n1(X(x[1]))}" stroke="#8a83a8" stroke-dasharray="4 4" stroke-width="1.5"/>` + (s ? lab(s, X(x[1]) - 4, Y(b) - 9, 12).replace("style=\"", 'style="text-anchor:end;') : ""); },
      span([, a, b, ca, cb, c = 1]) { const l = a === null ? X(x[0]) : X(a), r = b === null ? X(x[1]) : X(b), y0 = Y(0), end = (v, on) => v === null ? "" : `<circle cx="${n1(X(v))}" cy="${n1(y0)}" r="4.5" fill="${on ? PEN[c] : "#fff"}" stroke="${PEN[c]}" stroke-width="2"/>`; return `<path d="M${n1(l)} ${n1(y0)}H${n1(r)}" stroke="${PEN[c]}" stroke-width="5" opacity=".75"/>${end(a, ca)}${end(b, cb)}`; },
      arc([, a, b, r, t1, t2, s = ""]) { const q = t => { const k = t * Math.PI / 180; return [X(a) + r * Math.cos(k), Y(b) - r * Math.sin(k)]; }, [p1, p2] = [q(t1), q(t2)], m = (t1 + t2) / 2 * Math.PI / 180, far = r + 9 + String(s).length * 2.6; return `<path d="M${p1.map(n1).join(" ")}A${r} ${r} 0 ${t2 - t1 > 180 ? 1 : 0} 0 ${p2.map(n1).join(" ")}" fill="none" stroke="${PEN[1]}" stroke-width="2"/>` + (s ? lab(s, X(a) + far * Math.cos(m), Y(b) - far * Math.sin(m), 12) : ""); },
      rect([, a, b, w, h, c = 1]) { return `<rect x="${n1(X(a))}" y="${n1(x ? Y(b + h) : Y(b))}" width="${n1(w * sx)}" height="${n1(h * sy)}" fill="${COL[c] || c}" stroke="${INK}" stroke-width="1.5"/>`; },
      circ([, a, b, r, c]) { return `<circle cx="${n1(X(a))}" cy="${n1(Y(b))}" r="${n1(r * sx)}" fill="${c === undefined ? "none" : COL[c] || c}" stroke="${INK}" stroke-width="1.8"/>`; }
    };
    const put = e => { if (!one[e[0]]) throw new Error("pic にない部品: " + e[0]); return one[e[0]](e); }, off = s => s.filter(e => e[0] === "off");
    const ax = axes ? `<path d="M${n1(X(x[0]))} ${n1(Y(0))}H${n1(X(x[1]))}m-6 -4l6 4l-6 4M${n1(X(0))} ${n1(Y(y[0]))}V${n1(Y(y[1]))}m-4 6l4 -6l4 6" fill="none" stroke="${INK}" stroke-width="1.5"/>` : "";
    const names = axes ? lab("x", X(x[1]) + 6, Y(0) + 9, 12) + lab("y", X(0) - 9, Y(y[1]) + 4, 12) : "";
    return { draw: ax + base.map((e, i) => g("b" + i, 0, 0, put(e))).join("") + more.map((s, i) => g("a" + i, 0, 0, [...s].sort((p, q) => /^[vh]$/.test(q[0]) - /^[vh]$/.test(p[0])).filter(e => e[0] !== "off").map(put).join(""), false)).join("") + names, stages: stagesOf(more, (ui, s) => off(s).forEach(e => hide(ui, "b" + e[1]))) };
  });

  /* venn: 集合の図。{ k: "venn", a: "A", b: "B", u: "U", base: { a, b, ab, o }, add: [{ fill: ["ab"], put: { a: "1, 4" } }, …] }。a=A だけ、b=B だけ、ab=両方、o=どちらでもない。
     on: ["ab"] は、はじめから色をつける所（1段目で消える）。
     one: true は A だけ、nest: true は A が B の中にある図。at: { a: …} の文字は「,」のあとで折り返す */
  add("venn", ({ a = "A", b = "B", u = "U", base = {}, on = [], add: more = [], one, nest }) => {
    const A = "A52 52 0 ", up = "150 39.5", dn = "150 116.5", c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, U = "M14 12H286V142H14Z";
    const R = one ? { a: c(150, 80, 50), o: U + c(150, 80, 50) } : nest ? { ab: c(136, 86, 30), b: c(150, 80, 56) + c(136, 86, 30), o: U + c(150, 80, 56) }
      : { ab: `M${up}${A}0 1 ${dn}${A}0 1 ${up}Z`, a: `M${up}${A}1 0 ${dn}${A}0 1 ${up}Z`, b: `M${up}${A}1 1 ${dn}${A}0 0 ${up}Z`, o: `${U}M${up}${A}1 0 ${dn}${A}1 0 ${up}Z` };
    const at = one ? { a: [150, 82], o: [52, 118] } : nest ? { ab: [136, 88], b: [186, 80], o: [48, 118] } : { a: [91, 80], ab: [150, 80], b: [209, 80], o: [44, 122] };
    const word = (k, s) => { const t = String(s).split(/, ?/), rows = []; t.forEach(v => { const q = rows.at(-1); if (q && (q + ", " + v).length < 8) rows[rows.length - 1] = q + ", " + v; else rows.push(v); }); return rows.map((r, i) => auto(r, at[k][0], at[k][1] + (i - (rows.length - 1) / 2) * 15, 13)).join(""); };
    const fill = k => `<path d="${R[k]}" fill="${COL[0]}" fill-rule="evenodd"/>`, ring = one ? c(150, 80, 50) : nest ? c(136, 86, 30) + c(150, 80, 56) : c(115, 78, 52) + c(185, 78, 52);
    const wide = (s, z) => [...s].reduce((q, ch) => q + (ch.charCodeAt(0) > 255 ? 1 : .6), 0) * z, long = nest && wide(a, 14) > 30; if (long) at.ab[1] = 94;
    return { draw: g("on", 0, 0, on.map(fill).join("")) + more.map((s, i) => g("a" + i, 0, 0, (s.fill || []).map(fill).join(""), false)).join("") + `<path d="${U}${ring}" fill="none" stroke="${INK}" stroke-width="1.8"/>` + auto(u, 26, 24, 14) + (one ? auto(a, 104, 38, 15) : nest ? auto(a, 136, long ? 74 : 64, long ? 10.5 : 14) + auto(b, 184 + wide(b, 15) / 2, 28, 15) : auto(a, 82 - wide(a, 15) / 2, 32, 15) + auto(b, 218 + wide(b, 15) / 2, 32, 15))
      + Object.entries(base).map(([k, s]) => word(k, s)).join("") + more.map((s, i) => g("p" + i, 0, 0, Object.entries(s.put || {}).map(([k, v]) => word(k, v)).join(""), false)).join(""),
      stages: more.map((_, i) => ui => Promise.all([!i && on.length && hide(ui, "on"), show(ui, "a" + i, 420), show(ui, "p" + i, 420)])) };
  });

  /* table: 表やカード。{ k: "table", rows: [["階級", "度数"], ["0〜10", "4"], …], head: 1 行目の色を変えるなら true, side: 1 列目の色を変えるなら true, w: [列の幅の割合…], full: 横いっぱいに広げるなら true, note: 下の文,
     add: [{ put: [[行, 列, "文字"], …], mark: [[行, 列], …], note: "文", clear: 前の段の色を消すなら true }, …] }。空の場所は "" にして、put で入れる */
  add("table", ({ rows, head, side, w, full, note = "", add: more = [] }) => {
    const n = rows.length, cols = rows[0].length, r = w || Array(cols).fill(1), all = r.reduce((s, v) => s + v, 0), wide = full ? 280 : Math.min(280, cols * 64 * (w ? 1.4 : 1)), W = r.map(v => v / all * wide), L = i => 150 - wide / 2 + W.slice(0, i).reduce((s, v) => s + v, 0), low = note || more.some(s => s.note), H = Math.min(34, (low ? 122 : 142) / n), top = ((low ? 128 : 150) - H * n) / 2;
    const cell = (i, j, s) => auto(s, L(j) + W[j] / 2, top + H * (i + .5), Math.min(15, H * .62, W[j] / Math.max(1, [...String(s)].reduce((q, ch) => q + (ch.charCodeAt(0) > 255 ? 1.08 : .6), 0)) * .94));
    const box = (i, j, c) => `<rect x="${L(j).toFixed(1)}" y="${(top + H * i).toFixed(1)}" width="${W[j].toFixed(1)}" height="${H.toFixed(1)}" fill="${c}" stroke="${INK}" stroke-width="1.3"/>`, foot = s => auto(s, 150, 139, 13);
    return { draw: rows.map((q, i) => q.map((_, j) => box(i, j, head && !i || side && !j ? COL[1] : "#fff")).join("")).join("") + more.map((s, i) => g("m" + i, 0, 0, (s.mark || []).map(([a, b]) => box(a, b, COL[0])).join(""), false)).join("")
      + rows.map((q, i) => q.map((s, j) => s === "" ? "" : cell(i, j, s)).join("")).join("") + g("note", 0, 0, note ? foot(note) : "") + more.map((s, i) => g("a" + i, 0, 0, (s.put || []).map(p => cell(...p)).join("") + (s.note ? foot(s.note) : ""), false)).join(""),
      stages: more.map((s, i) => async ui => { if (s.note) { ui.set("note", { opacity: 0 }); more.slice(0, i).forEach((q, k) => { if (q.note) ui.el("a" + k).lastChild.setAttribute("opacity", 0); }); } if (s.clear) more.slice(0, i).forEach((_, k) => ui.set("m" + k, { opacity: 0 })); await Promise.all([show(ui, "m" + i, 350), show(ui, "a" + i, 450)]); }) };
  });

  /* 図の種類を足す道具。Boards.add("種類", 図 => ({ draw: SVG の中身, stages: [ui => 動き, …] }))。boards.js は直さず、drills-*.js の中で足す。
     描く道具は Boards.tools。1つの図は 300×150 で、g("名前", x, y, 中身, はじめから見せるか) で部品を作り、show / hide / glide で動かす */
  return { add, tools: { M, J, rect, g, show, hide, glide, lerp, ease, card, terms, sign, bare, sum, COL, INK, RED, PLUS, auto, PEN }, mount, count: spec => spec.k === "old" ? 1 : K[spec.k](spec).stages.length };
})();
