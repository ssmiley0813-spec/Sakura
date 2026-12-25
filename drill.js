/* 3段階(きほん、ひょうじゅん、チャレンジ)で問題を解くパネルと、その任務の組み立て。
   問題は drills.js、判定は judge.js、図は boards.js。会話の画面(scenes.js)の { work: 関数 } の項目として出る。
   段階は state.mode(1〜3。なければ 1)。任務の★(内容の難しさ)とは別のもので、同じ問題の「解き方」を変える。どの段階でも修了になる。
   state.modes = { "0-1": 2 } は、その任務を解決したいちばん上の段階。 */
const MODES = [
  { id: 1, name: "きほん", short: "1歩ずつ", text: "式を選ぶ、空らんをうめる、と1歩ずつ進む" },
  { id: 2, name: "ひょうじゅん", short: "組み立てる", text: "部品をならべて、式と答えを組み立てる" },
  { id: 3, name: "チャレンジ", short: "自分で書く", text: "式と答えを、全部自分で入力する" }
];
const Drill = (() => {
  const T = s => MathText.html(Judge.text(s)), read = s => MathText.read(Judge.text(s)), dash = s => s.replace(/-/g, "−"), F = s => T(`$${/\\|[_^]\{/.test(s) ? s : s.replace(/[{}]/g, "\\$&")}$`);
  const mode = () => state.mode || 1, has = (ci, li) => !!DRILLS[`${ci}-${li}`], pickOne = a => a[Math.floor(Math.random() * a.length)];
  const mix = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const YES = ["そのとおり！", "うん、合ってる！", "いいね、正解！", "その調子！"], TRY = ["おしい！ もう一度見てみよう。", "だいじょうぶ、もう一度考えてみよう。", "あと少し。見直してみよう。"];

  /* ===== 段階のえらび方(町の画面と記録) ===== */
  const picker = () => `<div class="modes" role="group" aria-label="解き方">${MODES.map(m => `<button type="button" class="mode m${m.id}" data-mode="${m.id}" aria-pressed="${mode() === m.id}"><b>${m.name}</b><small>${m.short}</small></button>`).join("")}</div><p class="mode-note">${MODES[mode() - 1].text}。${mode() === 1 ? "迷ったら、ここから始めよう。" : ""}</p>`;
  const card = () => `<div class="win-body mode-card"><h3>問題の解き方</h3>${picker()}</div>`;
  const panel = () => `<section class="win"><h2 class="win-head">問題の解き方</h2><div class="win-body mode-card">${picker()}<p>どれでも任務は解決でき、もらえる XP は同じです。「きほん」で銅、「ひょうじゅん」で銀、「チャレンジ」で金の王冠が手に入ります。いまは、${PLANETS.filter((_, ci) => has(ci, 0)).map(p => p.name).join("、")}で使えます。</p></div></section>`;
  function set(n) { state.mode = n; save(); }
  function click(d) { if (d.mode === undefined) return false; set(Number(d.mode)); render(); view.querySelector(`[data-mode="${d.mode}"]`)?.focus({ preventScroll: true }); return true; }

  /* ===== 入力のキー ===== */
  const KEYS = { union: ["x", "<", ">", ",", "≦", "≧", "-", "/", "⌫"], square: ["x", "²", "/", "+", "-", "(", "a", ")", "⌫"], list: ["√", ",", "-", "(", ")", "/", "+", "±", "⌫"], tuple: ["(", ",", ")", "-", "/", "√", "+", "x", "⌫"], set: ["{", ",", "}", "-", "(", ")", "+", "x", "⌫"], poly: ["x", "²", "³", "+", "-", "(", "y", ")", "⌫"], root: ["√", "+", "-", "(", ")", "/", "x", "²", "⌫"], ineq: ["x", "+", "-", "<", ">", "(", "≦", "≧", "⌫"], eq: ["x", "²", "=", "+", "-", "√", "(", ")", "⌫"] };
  const NAME = { ",": "カンマ", "{": "波かっこ", "}": "波かっこ閉じる", "π": "パイ", "±": "プラスマイナス", "⌫": "1つ消す", "²": "2乗", "³": "3乗", "-": "マイナス", "/": "分数の線", "≦": "以下", "≧": "以上", "<": "小なり", ">": "大なり", "√": "ルート", ".": "小数点", "ⁿ": "n乗", "ⁿ⁻¹": "n−1乗" };
  const key = k => !k ? "<span></span>" : `<button type="button" data-key="${k}" ${NAME[k] ? `aria-label="${NAME[k]}"` : ""} class="${/\d/.test(k) ? "num" : k === "⌫" ? "del" : "op"}">${k === "²" || k === "³" ? `<i>x</i><sup>${k === "²" ? 2 : 3}</sup>` : /^ⁿ/.test(k) ? `<i>r</i><sup>${k === "ⁿ" ? "<i>n</i>" : "<i>n</i>−1"}</sup>` : /[xyankm]/.test(k) ? `<i>${k}</i>` : dash(k)}</button>`;
  const nine = k => { const a = k.filter(x => x !== "⌫").slice(0, 8); while (a.length < 8) a.push(""); return [...a, "⌫"]; }; // 足りないところは、すきまにする
  const fullKeys = s => { const op = s.keys ? nine(s.keys) : KEYS[s.kind === "root" ? "root" : s.kind === "ineq" ? "ineq" : s.kind === "rel" ? (s.ans.includes("=") ? "eq" : "ineq") : KEYS[s.kind] ? s.kind : "poly"]; return `<div class="keys">${[0, 1, 2].map(r => [[7, 8, 9], [4, 5, 6], [1, 2, 3]][r].map(n => key(String(n))).join("") + op.slice(r * 3, r * 3 + 3).map(key).join("")).join("")}${key("0")}<button type="button" data-key="clear" class="del">全部消す</button><button type="button" data-go class="go">こたえる</button></div>`; };
  const fewKeys = letters => `<div class="keys few">${[1, 2, 3, 4, 5].map(n => key(String(n))).join("")}${key("-")}${[6, 7, 8, 9, 0].map(n => key(String(n))).join("")}${key("⌫")}${letters.map(key).join("")}<button type="button" data-go class="go">こたえる</button></div>`;

  /* ===== 1つの問題 ===== */
  // 段階ごとの手順。書いていない段階は、答えの入力1つにする
  const stepsOf = (P, m) => (m === 1 ? P.steps : m === 2 ? P.build : P.write) || [{ ask: "答えを入力しよう。", kind: P.kind, ans: P.ans, go: 9 }];
  const exOf = P => !P.ex ? "" : P.kind === "ineq" && P.ex.includes("、") ? `<div class="work-ex sys">${P.ex.split("、").map(x => `<span>${F(x)}</span>`).join("")}</div>` : P.ex.includes("、") ? `<div class="work-ex tags">${P.ex.split("、").map(x => `<span>${F(x)}</span>`).join("")}</div>` : `<div class="work-ex">${F(P.ex)}</div>`;

  // 空らんの文を「、」で区切る。区切りごとに折り返すので、「、」が行の頭に来ない
  const chunks = t => t.split(/(?<=\][^[]*、)/);

  /* ui = { box, slot, text, live, fx }  done(会話)を呼ぶと、会話にもどる。
     run = 任務のあいだ持ちまわる記録 { key, miss: まちがえた数, eased: 1歩ずつに切りかえた数 }。from=はじめの段階、who=解説する人(今日の任務 today.js)
     id = 学習の記録(study.js)に残す、問題の番号
     再襲来(raid.js)では、level=変えられない段階、onMiss=まちがえたときの処理(会話を返すと、そこで問題をやめる)も入る */
  function work(P, run, board, last, id) {
    return (ui, done) => {
      let use = run.level || run.from || mode(), at = 0, miss = 0, log = [], list, s, val, slots, cur, dead = false; const rec = Study.open(id);
      const { slot, box } = ui, q = x => slot.querySelector(x), alive = () => slot.isConnected && !dead;
      ui.text.innerHTML = T(P.q); slot.className = "scene-choice work"; box.dataset.lesson = run.key;
      slot.innerHTML = `${exOf(P)}<ol class="work-log" aria-label="ここまでに解いたところ"></ol><div class="work-now"></div><div class="work-note" role="status" hidden></div><div class="work-tools"><button type="button" class="mode-btn" data-tool="mode" aria-expanded="false"></button><button type="button" class="hint-btn" data-hint="${run.key}"${P.card ? ` data-card="${P.card}"` : ""}>公式ヒント</button><div class="mode-row" hidden>${MODES.map(m => `<button type="button" class="mode m${m.id}" data-use="${m.id}"><b>${m.name}</b><small>${m.short}</small></button>`).join("")}</div></div>`;
      const note = (html, cls = "") => { const n = q(".work-note"); n.hidden = !html; n.className = "work-note " + cls; n.innerHTML = html; };
      const drawLog = () => { q(".work-log").innerHTML = log.join(""); };
      // 解き終わった手を、問いと答えの組で残す。答えと同じ途中の式は、くり返さない
      function record() {
        const bare = t => t.replace(/[\s$]/g, ""), text = s.pick ? s.pick[0] : s.fill ? s.fill : `$${s.pre || ""}${s.parts ? Judge.joined(s, val) : val}$`, a = bare(text.replace(/\[([^\]]*)\]/g, "$1")), l = bare(s.line || "");
        const answer = s.fill ? filled(i => `<b class="mine">${F(slots[i].v)}</b>`) : s.pick ? T(text) : (s.pre ? F(s.pre) : "") + F(s.parts ? Judge.joined(s, val) : val);
        const rows = [...(l && l.includes(a) ? [] : [answer]), ...(l && (l.includes(a) || !a.includes(l)) ? [T(s.line)] : [])];
        log.push(`<li><span class="log-ask">${T(s.ask || "")}</span>${rows.map(x => `<span class="log-ans">${x}</span>`).join("")}</li>`); drawLog();
      }
      // 空らんの文。空らんのところは put(番号) で作る
      const filled = put => { let n = 0; return chunks(s.fill).map(c => `<span>${c.split(/\[[^\]]*\]/).map((t, i, all) => T(t) + (i < all.length - 1 ? put(n++) : "")).join("")}</span>`).join(""); };

      function begin(m) { use = m; at = 0; log = []; list = stepsOf(P, use); drawLog(); const b = q(".mode-btn"); b.innerHTML = `解き方：<b>${MODES[use - 1].name}</b> ▾`; b.className = `mode-btn m${use}`; note(""); step(); }
      function step() {
        s = list[at]; miss = 0; val = s.parts ? [] : ""; const now = q(".work-now"), count = list.length > 1 ? `<span class="work-count" aria-label="${list.length}つのうち${at + 1}つ目">${list.map((_, i) => `<i class="${i < at ? "done" : i === at ? "on" : ""}"></i>`).join("")}</span>` : "";
        now.className = "work-now"; let body;
        if (s.pick) body = `<div class="work-picks${s.pick.some(o => o.replace(/[$\\]/g, "").length > 13) ? " long" : ""}${s.pick.some(o => o.split("$").some((t, i) => i % 2 && t.replace(/\\frac|\\sqrt|[\\{}]/g, "").length > 15)) ? " tall" : ""}">${mix(s.pick.map((_, i) => i)).map(i => `<button type="button" data-pick="${i}">${T(s.pick[i])}</button>`).join("")}</div>`;
        else if (s.fill) {
          slots = [...s.fill.matchAll(/\[([^\]]*)\]/g)].map(m => ({ ans: m[1], v: "" })); cur = 0;
          const letters = [...new Set(slots.flatMap(x => x.ans.match(/[a-z]/g) || []))]; if (s.keys) letters.splice(0, 99, ...s.keys); else if (letters.length) letters.push("x"); else if (slots.some(x => /[√/.]/.test(x.ans))) letters.push("√", "/", "."); // どれか1つだけを出すと、答えの形がわかってしまう
          body = `<p class="work-fill">${filled(i => `<button type="button" class="blank" data-slot="${i}"></button>`)}</p>${fewKeys(letters)}`;
        } else if (s.parts) body = `<div class="work-line" aria-live="polite"></div><div class="work-parts">${mix(s.parts.map((_, i) => i)).map(i => `<button type="button" data-part="${i}">${F(s.parts[i])}</button>`).join("")}</div><div class="work-row"><button type="button" data-key="⌫" class="del">1つもどす</button><button type="button" data-go class="go">こたえる</button></div>`;
        else body = `<div class="work-line" tabindex="-1" aria-live="polite"></div>${fullKeys(s)}`;
        now.innerHTML = `<p class="work-ask" tabindex="-1">${count}<span>${T(s.ask || "")}</span></p>${body}`; draw();
        ui.live.textContent = `${at ? "正解。" : `問題。${read(P.q)}${P.ex ? "、" + read(P.ex.split("、").map(x => `$${x}$`).join("、")) : ""}。`}${read(s.ask || "")}`;
        (q("div.work-line[tabindex]") || q(".work-ask")).focus({ preventScroll: true }); // 選択肢に合わせると、答えの目印に見えてしまう
        q(".work-now").scrollIntoView({ block: "nearest" });
      }
      // 入力したものを表示する
      function draw() {
        if (s.pick) return;
        if (s.fill) return slot.querySelectorAll(".blank").forEach((b, i) => { b.innerHTML = slots[i].v ? F(slots[i].v) : "&#8203;"; b.classList.toggle("on", i === cur); b.setAttribute("aria-label", `空らん${i + 1}${slots[i].v ? "、" + read(`$${slots[i].v}$`) : ""}`); });
        const line = q(".work-line"), lead = (s.pre ? F(s.pre) : "") + (s.lead ? F(s.lead) : "");
        if (s.parts) { line.innerHTML = lead + (s.list ? "<span>{</span>" : "") + (val.length ? val.map((p, i) => `<button type="button" data-back="${i}" aria-label="${read(`$${s.parts[p]}$`)}をもどす">${F(s.parts[p])}</button>`).join("") : `<span class="work-empty">${s.list ? "要素をタップして、えらぼう" : "部品をタップして、ならべよう"}</span>`) + (s.list ? "<span>}</span>" : ""); slot.querySelectorAll("[data-part]").forEach(b => b.disabled = val.includes(Number(b.dataset.part))); }
        else line.innerHTML = lead + (val ? F(val) : "") + `<span class="caret"></span>`;
      }
      const near = P.ex && (!P.ex.includes("、") || P.kind === "ineq"); // もとの式が画面にあるときだけ、「もとの式は…」の確かめ方を見せる
      function wrong(msg, form) {
        Sound.se("ng"); if (!form) { miss++; run.miss++; rec.miss(); const out = run.onMiss?.(P); if (out) { dead = true; return done(out); } }
        const help = use > 1 && miss > 1 && run.level !== 3 && list !== P.steps && P.steps !== P.build ? `<div class="work-help"><p>ここは、つまずきやすいところだよ。${run.level ? "この問題は、答えを選ぶ形にする？" : "いっしょに1歩ずつ解いてみる？"}</p><button type="button" data-tool="ease">${run.level ? "答えを選ぶ形にする" : "この問題は1歩ずつ解く"}</button>${run.eased && !run.level ? `<button type="button" data-tool="stay">このあとも、ずっと1歩ずつにする</button>` : ""}<button type="button" data-tool="close">このまま続ける</button></div>` : "";
        note(`<p><b>${form ? "値は合っているよ！ あとは書き方だけ。" : pickOne(TRY)}</b> ${T(msg || s.tip || P.tip || "式をもう一度見直してみよう。「公式ヒント」も使えるよ。")}</p>${help}`, form ? "form" : "ng");
      }
      function right() {
        Sound.se("ok"); record(); const end = ++at >= list.length;
        const moving = board.to(end ? 9 : s.go || 0); const yes = pickOne(YES);
        if (!end) { note(""); q(".work-log li:last-child .log-ask").insertAdjacentHTML("afterend", `<em>${yes}</em>`); return step(); } // 次の手へ進むときは、残した手の横でほめる
        note(`<p><b>${yes}</b></p>`, "ok");
        dead = true; q(".work-now").innerHTML = ""; q(".work-tools").hidden = true; ui.live.textContent = "正解。"; const alone = rec.done(); if (last) last(use, alone);
        const word = `正解！ ${Judge.text(P.why)}`; Promise.race([Promise.all([moving, wait(500)]), wait(5200)]).then(() => { if (!slot.isConnected) return; const kept = `<div class="work-kept"><p>${T(P.q)}</p>${exOf(P)}<ol class="work-log" aria-label="解いたところ">${log.join("")}</ol></div>`; done([[run.who || "mio", word, "smile"]]); slot.insertAdjacentHTML("afterend", kept); }); // 解説を読むあいだも、問題と解いたところを残す
      }
      function answer() {
        if (dead || s.pick) return;
        if (s.fill) {
          const empty = slots.findIndex(x => !x.v); if (empty >= 0) { cur = empty; draw(); return note("<p>空らんが、まだ残っているよ。</p>", "form"); }
          const fits = (v, a) => !!Judge.check(/[a-zα-ω]/.test(a) ? "expand" : "num", a, v).ok; let ok = slots.map(x => fits(x.v, x.ans));
          if (s.any && !ok.every(Boolean)) { const rest = slots.map(x => x.ans); ok = slots.map(x => { const k = rest.findIndex(a => fits(x.v, a)); if (k < 0) return false; rest.splice(k, 1); return true; }); }
          if (ok.every(Boolean)) return right();
          slot.querySelectorAll(".blank").forEach((b, i) => b.classList.toggle("miss", !ok[i])); const k = ok.indexOf(false); cur = k;
          if (!s.any) { const how = slots.map((x, i) => ok[i] || /[a-zα-ω]/.test(x.ans) ? {} : Judge.check("num", x.ans, x.v)), m = how.find(r => r.form); if (m && how.every((r, i) => ok[i] || r.form)) { wrong(m.msg, true); return draw(); } } // 値は合っていて、書き方だけちがう
          wrong(s.tip);
          slots.forEach((x, i) => { if (!ok[i]) x.v = ""; });
          if (miss > 2) q(".work-note p").innerHTML += ` ${T(`正しくは ${slots.map(x => `$${x.ans}$`).join("、")}。入れて、先へ進もう。`)}`;
          return draw();
        }
        const text = s.parts ? Judge.joined(s, val) : val, r = Judge.check(s.kind, s.ans, text);
        if (r.ok && s.parts && !s.list && /^\+?\d+$/.test(text) && text !== s.ans) return note("<p>値は合っているよ！ 部品をならべて、式の形にしてみよう。</p>", "form"); // 数を1つ置いただけのとき
        if (r.ok) return right();
        if (r.bad) return note(`<p>${T(r.msg)}</p>`, "form");
        const slip = !r.form && s.slips?.find(([v]) => Judge.check(s.kind, v, text).ok); // よくあるまちがいと同じ答えなら、そのわけを言う
        wrong(slip ? slip[1] : r.form ? r.msg : near && !s.tip && r.msg && s.kind !== "rel" ? r.msg : s.tip, r.form);
      }
      function press(k) {
        if (dead || s.pick) return;
        if (s.parts) { if (k === "⌫") val.pop(); return draw(); }
        const put = v => k === "clear" ? "" : k === "⌫" ? v.replace(/(ⁿ⁻¹|.)$/, "") : v.length < 24 ? v + k : v;
        if (s.fill) { const x = slots[cur]; slot.querySelectorAll(".blank")[cur].classList.remove("miss"); x.v = k === "-" ? (x.v[0] === "-" ? x.v.slice(1) : "-" + x.v) : put(x.v).slice(0, 8); } else val = put(val);
        draw();
      }
      slot.onpointerdown = e => { if (e.target.closest("[data-key], [data-slot]")) e.preventDefault(); }; // キーを押しても、読み上げと入力の位置を動かさない
      slot.onclick = e => {
        const b = e.target.closest("button"); if (!b || dead) return; const d = b.dataset; if (d.hint) return; e.stopPropagation();
        if (d.pick !== undefined) { const i = Number(d.pick); if (!i) return right(); b.disabled = true; b.classList.add("miss"); return wrong(s.say?.[i - 1]); }
        if (d.slot !== undefined) { cur = Number(d.slot); return draw(); }
        if (d.part !== undefined) { Sound.se("tick"); val.push(Number(d.part)); note(""); return draw(); }
        if (d.back !== undefined) { val.splice(Number(d.back), 1); return draw(); }
        if (d.key) { Sound.se("tick"); return press(d.key); }
        if (d.go !== undefined) { if (s.fill && slots.some((x, i) => i > cur && !x.v) && slots[cur].v) { cur = slots.findIndex((x, i) => i > cur && !x.v); return draw(); } return answer(); }
        if (d.tool === "mode") { const r = q(".mode-row"); r.hidden = !r.hidden; b.setAttribute("aria-expanded", !r.hidden); if (!r.hidden) r.scrollIntoView({ block: "nearest" }); return; }
        if (d.use) { q(".mode-row").hidden = true; q(".mode-btn").setAttribute("aria-expanded", false); set(Number(d.use)); return begin(mode()); }
        if (d.tool === "ease" || d.tool === "stay") { run.eased++; rec.help(); if (d.tool === "stay") set(1); return begin(1); }
        if (d.tool === "close") return note("");
      };
      // パソコンのキーボードでも入力できる
      const typed = e => {
        if (!slot.isConnected || dead) return box.removeEventListener("keydown", typed);
        if (s.pick || s.parts || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]:not(.scene)")) return;
        const k = { Backspace: "⌫", "*": "×", "<": "<", ">": ">" }[e.key] || e.key;
        if (e.key === "Enter") { if (e.target.closest("button:not(.blank)")) return; e.preventDefault(); return q("[data-go]").click(); }
        if (!s.fill && k === "=" && /[<>]$/.test(val)) val = val.slice(0, -1) + (val.endsWith("<") ? "≦" : "≧");
        else if (!s.fill && /^\^?[23]$/.test(k) && val.endsWith("^")) val = val.slice(0, -1) + (k === "2" ? "²" : "³");
        else if (/^[0-9a-z+\-()=<>/×^.,⌫]$/.test(k) && (!s.fill || /[0-9a-z\-./⌫]/.test(k))) press(k); else return;
        e.preventDefault(); draw();
      };
      box.addEventListener("keydown", typed); begin(use);
    };
  }

  /* ===== 任務の組み立て。依頼 → 例題(見るかどうか選べる) → 練習 → 本番 → 解決 ===== */
  function scene(ci, li, onSolve) {
    const key = `${ci}-${li}`, D = DRILLS[key], m = PLANETS[ci].missions[li], l = chapters[ci].lessons[li], run = { key, miss: 0, eased: 0, used: 3 }, tell = x => x && [x[0], Judge.text(x[1]), ...x.slice(2)];
    const clear = () => { const kept = document.querySelector(".scene .work-kept"); if (kept) kept.remove(); };
    const board = {}, put = fig => ({ mark: "board", do: fx => { fx.study = true; const box = document.querySelector(".scene"), el = box.querySelector(".scene-fig"); el.hidden = false; box.classList.add("has-fig"); clear(); Object.assign(board, Boards.mount(el, fig)); } });
    const one = (P, head, last, no = "r") => [{ head }, put(P.fig), ...(P.talk ? [tell(P.talk)] : []), { work: work(P, run, { to: k => board.to(k) }, use => { run.used = Math.min(run.used, use); if (last) last(); }, `d:${key}:${no}`) }];
    const demo = [{ head: `例題｜${l[0]}` }, put(D.demo.fig), ["n", Judge.text(D.demo.q)], ...D.demo.talk.flatMap(x => typeof x[0] === "number" ? [{ mark: "move", do: () => board.to(x[0]) }, tell(x.slice(1))] : [tell(x)])];
    const finish = () => { onSolve(); const best = state.modes?.[key] || 0; if (run.used > best) { state.modes = { ...state.modes, [key]: run.used }; save(); } };
    const start = [["例題を見てから始める", demo], ["すぐに練習を始める", []], ...(isDone(ci, li) ? [["本番だけ解く", [], "real"]] : [])];
    return { title: `依頼${li + 1}｜${m.place}`, quit: "町にもどる", drill: true, hint: key, steps: [{ bg: `job${key}`, lines: [
      ...(isDone(ci, li) ? [["mio", `「${m.place}」は、もう解決ずみだよ。復習する？`, "smile"]] : [...m.talk, ["n", m.why], ["mio", "本番の前に、必要な計算を練習しよう。はじめに、例題を見ておく？"]]),
      { choice: start },
      ...D.set.flatMap((P, n) => one(P, `練習 ${n + 1}/${D.set.length}｜${l[0]}`, null, n)),
      { mark: "real", do: () => {} }, ...one(D.real, `本番｜${m.place}`, finish),
      { head: `解決｜${m.place}`, fig: null, do: fx => { clear(); fx.study = false; fx.step = 4; fx.at = performance.now(); Sound.se("solve"); } }, m.after,
      { more: () => !run.miss && !run.eased && run.used < 3 ? [["mio", `まちがいなしだったね。次は「${MODES[run.used].name}」でも解けそうだよ。気が向いたら、ためしてみて。`, "smile"]] : [] }
    ] }] };
  }
  return { mode, has, scene, card, panel, click, picker, work, F };
})();
