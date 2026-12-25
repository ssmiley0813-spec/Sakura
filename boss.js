/* 各町のボス戦。町の任務を全部解決すると、町をおかしくしていた、ナゼナシの手下が出てくる。手下とセリフは bosses.js、作戦の問題は boss-1.js と boss-2.js。
   1ターンの流れ: 式で決まる場面を見て、つまみや札で手を決めて、攻撃する。勘でも攻撃できる。「作戦を立てる」で問題を解くと、いちばん効く手がわかり、会心の一撃(2倍)になる。負けはなく、問題をまちがえても損はしない。
   町の3つの単元が1回ずつ出て、会心を出せなかった単元は、もう一度出る。最後に、単元ごとの理解度を ◎ ○ △ で見せる。△の単元は、任務の復習をすすめる。
     ◎=1回目で会心(作戦の問題もまちがえなかった)  ○=2回目からで会心、または作戦でまちがえてから会心  △=会心を出せなかった
   記録(state): bosses={ 町: 1 たおした | 2 ぜんぶ◎でたおした }  bossMarks={ "町-任務": 1 △ | 2 ○ | 3 ◎ }(いちばんよかったもの)
   項目を足したときは、save.js の tidy と merge.js の special も直す。コインは保存せず、bosses から計算する。任務の解決(chapterDone)とは別なので、ボスをたおさなくても次の町へ行ける。 */
const Boss = (() => {
  const HP = 90, WIN = 50, FULL = 50, HELP = 8, TIRED = 6, SIGN = ["", "△", "○", "◎"], NAME = ["", "もう一度復習しよう", "だいたい身についた", "ばっちり"];
  const T = s => MathText.html(Judge.text(s)), any = l => l[Math.floor(Math.random() * l.length)], mix = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const skills = Object.keys(BOSSQ).reduce((o, k) => { (o[k.split("-")[0]] ||= []).push(k); return o; }, {});
  const rank = ci => state.bosses?.[ci] || 0, won = ci => rank(ci) > 0, open = ci => chapterDone(ci), waiting = ci => open(ci) && !won(ci), mark = k => state.bossMarks?.[k] || 0;
  const coins = () => Object.values(state.bosses || {}).reduce((n, v) => n + WIN + (v > 1 ? FULL : 0), 0);
  const src = (ci, face) => imgSrc(`${BOSSES[ci].art || "boss-shadow"}${face ? "-face" : ""}`), unit = k => { const [c, l] = k.split("-"); return chapters[c].lessons[l][0]; };

  /* ===== 戦いの画面。背景はキャンバス(scenes.js の boss)、手下と体力は、その上に重ねる ===== */
  const box = () => document.querySelector(".scene"), at = q => box()?.querySelector(q);
  function enter(ci) {
    box().classList.add("boss"); const el = document.createElement("div"); el.className = "boss-stage";
    el.innerHTML = `<div class="boss-hud"><b>${BOSSES[ci].name}</b><span class="boss-hp" role="img" aria-label="${BOSSES[ci].name}の体力"><i></i></span></div><img class="boss-art${BOSSES[ci].art ? "" : " shadow"}" src="${src(ci)}" alt=""><b class="boss-pop" aria-hidden="true"></b>`;
    at(".scene-fig").before(el);
  }
  const replay = (el, cls) => { el.classList.remove("hit", "crit", "gone"); void el.offsetWidth; el.classList.add(cls); };
  function hurt(b, n, crit) {
    b.hp = Math.max(b.left.length ? 1 : 0, b.hp - n); const pop = at(".boss-pop"); at(".boss-hp i").style.width = `${b.hp / HP * 100}%`; // まだ試していない単元があるうちは、たおれない
    at(".boss-hp").setAttribute("aria-label", `${BOSSES[b.ci].name}の体力 残り${b.hp}`); pop.textContent = n; replay(pop, crit ? "crit" : "hit"); replay(at(".boss-art"), crit ? "crit" : "hit"); Sound.se(crit ? "boom" : "pop");
  }
  const clearBoard = fx => { at(".work-kept")?.remove(); const f = at(".scene-fig"); f.hidden = true; f.className = "scene-fig"; f.innerHTML = ""; box().classList.remove("has-fig"); fx.study = false; };

  /* ===== 1つの手を決めるパネル ===== */
  const same = (a, b) => String(a) === String(b), isBest = (q, v) => (Array.isArray(q.best) && !q.pair ? q.best : [q.best]).some(x => same(x, v));
  const first = c => c.k === "pair" ? [0, 0] : c.k === "pick" ? -1 : c.k === "bits" ? 0 : c.min;
  // つまみの上のグラフ。つまみの目もりと、左右の位置をそろえる
  function graph(q, v) {
    const c = q.ctl, n = 60, xs = Array.from({ length: n + 1 }, (_, i) => c.min + (c.max - c.min) * i / n).filter(x => Number.isFinite(q.curve(x))), whole = []; for (let x = c.min; x <= c.max; x += c.step) if (Number.isFinite(q.curve(x))) whole.push(q.curve(x));
    const hi = Math.max(...whole), lo = Math.min(...whole), mid = q.curve(Array.isArray(q.best) ? q.best[0] : q.best), low = Math.max(lo, mid - 60), top = Math.min(hi, mid + 60), X = x => (x - c.min) / (c.max - c.min) * 100, Y = y => 38 - (Math.min(Math.max(y, low - 9), top + 9) - low) / (top - low || 1) * 34;
    const y0 = low < 0 && top > 0 ? `<line x1="0" x2="100" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>` : "", y = q.curve(v), dot = Number.isFinite(y) ? `<i style="left:${X(v)}%;top:${Math.min(97, Math.max(3, Y(y) / 42 * 100))}%"></i>` : "";
    return `<svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">${y0}<path d="${xs.map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(2)} ${Y(q.curve(x)).toFixed(2)}`).join("")}"/></svg>${dot}`;
  }
  function control(q, v) {
    const c = q.ctl, range = (id, label, unit, min, max, step, x) => `<div class="boss-slide"><button type="button" data-nudge="${id},${-step}" aria-label="${label}を減らす">−</button><label><span>${label}<b data-now="${id}">${x}</b>${unit}</span><input type="range" data-hand="${id}" min="${min}" max="${max}" step="${step}" value="${x}"></label><button type="button" data-nudge="${id},${step}" aria-label="${label}を増やす">＋</button></div>`;
    if (c.k === "pick") return `<div class="boss-cards${c.opts.some(o => o.replace(/[$\\]/g, "").length > 14) ? " long" : ""}" role="group" aria-label="手をえらぶ">${c.opts.map((o, i) => `<button type="button" data-hand="${i}" aria-pressed="${i === v}">${T(o)}</button>`).join("")}</div>`;
    if (c.k === "bits") return `<div class="boss-bits" role="group" aria-label="明かり">${Array.from({ length: c.n }, (_, i) => 2 ** (c.n - 1 - i)).map(w => `<button type="button" data-hand="${w}" aria-pressed="${!!(v & w)}"><i></i>${w}</button>`).join("")}</div>`;
    if (c.k === "pair") return [c.x, c.y].map(([label, max], i) => range(i, label, "", 0, max, 1, v[i])).join("");
    return range(0, c.label, c.unit, c.min, c.max, c.step, v);
  }
  function panel(b, q) {
    return (ui, done) => {
      const { slot } = ui, c = q.ctl; let v = q.hand ?? first(c); slot.className = `scene-choice work boss-turn${q.plan.done ? " planned" : ""}`; at(".scene-name").textContent = q.plan.done ? "作戦どおりに、手を決めよう" : "どうする？"; ui.text.innerHTML = T(q.tell); ui.live.textContent = `${MathText.read(Judge.text(q.tell))} ${q.show.map(s => MathText.read(Judge.text(s))).join("。")}`;
      slot.innerHTML = `<div class="boss-facts">${q.show.map(s => `<p>${T(s)}</p>`).join("")}</div>${q.plan.done ? `<div class="boss-memo"><b>作戦メモ</b><p>${T(q.plan.why)}</p></div>` : ""}<div class="boss-hand">${q.plan.done && q.curve ? `<div class="boss-graph"></div>` : ""}${control(q, v)}</div><div class="boss-go">${q.plan.done ? "" : `<button type="button" data-plan>作戦を立てる<small>計算して、いちばん効く手を見つける</small></button>`}<button type="button" data-fire class="go">${q.act}</button></div>`;
      const fire = slot.querySelector("[data-fire]"), g = slot.querySelector(".boss-graph"), draw = () => {
        fire.disabled = v === -1; if (g) g.innerHTML = graph(q, v);
        if (c.k === "pick") slot.querySelectorAll("[data-hand]").forEach(x => x.setAttribute("aria-pressed", Number(x.dataset.hand) === v));
        else if (c.k === "bits") slot.querySelectorAll("[data-hand]").forEach(x => x.setAttribute("aria-pressed", !!(v & Number(x.dataset.hand))));
        else slot.querySelectorAll("input").forEach((x, i) => { const n = c.k === "pair" ? v[i] : v; x.value = n; slot.querySelector(`[data-now="${i}"]`).textContent = n; });
      };
      const set = (i, n) => { const [lo, hi] = c.k === "pair" ? [0, [c.x, c.y][i][1]] : [c.min, c.max], x = Math.min(hi, Math.max(lo, n)); v = c.k === "pair" ? v.map((y, k) => k === i ? x : y) : x; q.hand = v; draw(); };
      slot.oninput = e => { if (e.target.matches("input")) { Sound.se("tick"); set(Number(e.target.dataset.hand), Number(e.target.value)); } };
      slot.onclick = e => {
        const x = e.target.closest("button"); if (!x) return; e.stopPropagation(); const d = x.dataset;
        if (d.nudge) { const [i, n] = d.nudge.split(",").map(Number); Sound.se("tick"); return set(i, (c.k === "pair" ? v[i] : v) + n); }
        if (d.hand !== undefined) { Sound.se("light"); v = c.k === "bits" ? v ^ Number(d.hand) : Number(d.hand); q.hand = v; return draw(); }
        slot.oninput = null; if (d.plan !== undefined) return done(plan(b, q)); if (d.fire !== undefined) return done(shoot(b, q, v));
      };
      draw(); (c.k === "pick" ? ui.text : slot.querySelector("input, [data-hand]")).focus?.({ preventScroll: true });
    };
  }

  /* ===== 作戦を立てる(問題を解く)。黒板と解き方のパネルは、任務や再襲来と同じもの ===== */
  function plan(b, q) {
    const P = q.plan, run = { key: q.key, miss: 0, eased: 0, used: 3 }, end = P.steps.at(-1).pick, note = { board: q.show, ans: P.ans || end?.[0] || "", pre: P.pre }; b.log[q.key].planned = true; cur = { ...q, planning: true };
    return [{ head: `作戦｜${unit(q.key)}` }, { mark: "board", do: fx => { fx.study = true; Raid.show(null, note); box().classList.remove("raid"); } },
      { work: Drill.work(P, run, { to: k => k > 8 ? Raid.strike(null, note) : wait(0) }, () => { P.done = true; if (run.miss || run.eased) b.log[q.key].slip = true; }) },
      { mark: "back", do: fx => { clearBoard(fx); cur = q; } }, { head: b.head }, { work: panel(b, q) }];
  }

  /* ===== 攻撃と、ターンの進め方 ===== */
  function shoot(b, q, v) {
    const log = b.log[q.key], best = isBest(q, v), power = Math.max(3, Math.round(q.power(v))), tired = b.turn > TIRED ? HELP : 0, n = (best ? power * 2 : power) + tired, name = BOSSES[b.ci].name, read = q.read ? q.read(v) : "";
    log.tries++; if (best) log.crit ||= log.tries; else b.miss++; b.left = b.left.filter(k => k !== q.key); if (!best) b.again.push(q.key); else b.again = b.again.filter(k => k !== q.key);
    return [{ mark: "hit", do: () => hurt(b, n, best) }, ["n", Judge.text(`${read}${best ? " 会心の一撃！" : ""} ${name}に ${n} のダメージ${best ? "！" : "。"}${tired ? "（みんなの応援で ＋8）" : ""}`)],
      ...(best ? [] : q.plan.done ? [["mio", "作戦でわかった数と、もう一度見くらべてみて。次は、きっと当たるよ。"]] : b.miss === 2 ? [["mio", "「作戦を立てる」で計算すれば、いちばん効く手がわかるよ。勘より、ずっと強いからね。", "smile"]] : []),
      { more: () => b.hp > 0 ? turn(b) : win(b) }];
  }
  function turn(b) {
    b.turn++; const key = b.left[0] || b.again.shift() || any(skills[b.ci]), q = bossMake(key); cur = q; q.plan = { ...q.plan }; b.head = `ボス戦 ${b.turn}ターン目｜${unit(key)}`; if (!b.idle.length) b.idle = mix(BOSSES[b.ci].idle);
    return [...(b.turn > 1 ? [["n", b.idle.pop()]] : []), ...(b.turn === TIRED + 1 ? [["roku", "そろそろ、相手もつかれてますも。みんなで応援しますも！", "smile"]] : []), { head: b.head }, { work: panel(b, q) }];
  }
  const grade = x => !x.crit ? 1 : x.crit === 1 && !x.slip ? 3 : 2;
  function win(b) {
    const B = BOSSES[b.ci], got = skills[b.ci].map(k => [k, grade(b.log[k])]), all = got.every(([, g]) => g === 3), was = rank(b.ci), now = Math.max(was, all ? 2 : 1), coin = (was ? 0 : WIN) + (now > 1 && was < 2 ? FULL : 0);
    state.bosses = { ...state.bosses, [b.ci]: now }; state.bossMarks = { ...state.bossMarks }; got.forEach(([k, g]) => { state.bossMarks[k] = Math.max(mark(k), g); }); save(); news = `${B.name}に勝った！${coin ? ` ${Home.yen(coin)}` : ""}`;
    const bye = { mark: "gone", do: () => { replay(at(".boss-art"), "gone"); at(".boss-hud").hidden = true; Sound.se("clear"); } }, out = { bg: `land${b.ci}` }, off = { mark: "off", do: () => at(".boss-stage").remove() };
    return [["n", `${B.name}に、勝った！`], ...(b.memory ? [bye, ["n", `${B.name}の思い出は、にっこりして、消えていった。`], off, out] : [...B.exit.slice(0, 1), bye, ...B.exit.slice(1, 2), off, out, ...B.exit.slice(2)]), { head: "この町のまとめ" }, { work: report(b.ci, got, all) }];
  }
  function report(ci, got, all) {
    return (ui, done) => {
      ui.slot.className = "scene-choice work boss-report"; at(".scene-name").textContent = "リツのまとめ"; const weak = got.filter(([, g]) => g === 1);
      ui.text.innerHTML = all ? "ぜんぶ、1回目で決まったね。この町の数学は、もうばっちりだよ！" : weak.length ? "おつかれさま！ △の単元は、任務をもう一度解いておくと安心だよ。" : "おつかれさま！ ちゃんと使えてるね。◎をめざすなら、またいつでもどうぞ。";
      ui.slot.innerHTML = `${marks(got)}<div class="boss-go"><button type="button" data-end class="go">つぎへ</button></div>`; ui.live.textContent = got.map(([k, g]) => `${unit(k)}、${NAME[g]}`).join("。");
      const b = ui.slot.querySelector("[data-end]"); b.focus({ preventScroll: true }); b.onclick = e => { e.stopPropagation(); done([]); };
    };
  }
  const marks = got => `<ul class="boss-marks">${got.map(([k, g]) => `<li class="g${g}"><i role="img" aria-label="${NAME[g] || "まだ"}">${SIGN[g] || "−"}</i><b>${unit(k)}</b><span>${NAME[g] || "まだ"}</span></li>`).join("")}</ul>`;

  let cur = null, news = ""; // いまの場面(試験用)と、もどった画面で知らせること
  function battle(ci) {
    const B = BOSSES[ci], memory = won(ci), b = { ci, hp: HP, turn: 0, miss: 0, left: mix(skills[ci]), again: [], idle: [], memory, log: Object.fromEntries(skills[ci].map(k => [k, { tries: 0, crit: 0 }])) };
    const how = Object.keys(state.bosses || {}).length ? [] : [["mio", "勘で攻めてもいいし、「作戦を立てる」で、いちばん効く手を計算してもいいよ。負けることはないから、安心してね。", "smile"]];
    return { title: `ボス戦｜${PLANETS[ci].name}の町`, quit: "町にもどる", drill: true, steps: [{ bg: `land${ci}`, lines: [
      ...(memory ? [["n", `町のすみで、${B.name}の思い出が、こっちを見ている。もう一回、やりたいらしい。`]] : B.come), { bg: `boss${ci}` }, { mark: "enter", do: () => enter(ci) },
      ...(memory ? [["n", `${B.name}の思い出が、あらわれた！`]] : B.show), ...how, { more: () => turn(b) }] }] };
  }
  // 戦う。勝ったときの知らせ(文字)を返す
  async function play(ci) { news = ""; Guide.close(); await Scene.play(battle(ci)); return news; }

  /* ===== 町、地図、記録の画面 ===== */
  const row = ci => { const B = BOSSES[ci], on = open(ci), w = won(ci); return `<li><button class="mission-row boss-row ${w ? "done" : on ? "next" : "locked"}" data-boss="${ci}" ${on ? "" : "disabled"}><i>${w ? "✓" : "！"}</i><span><b>${w ? `ボス　${B.name}` : on ? "なにかが、いる……" : "？？？"}</b><small>${w ? "もう一度たたかって、理解度をためせる" : on ? "町をおかしくしていたのは、だれ？" : "任務をぜんぶ解決すると、わかる"}</small></span>${w || on ? `<img class="boss-mini" src="${w ? src(ci, true) : imgSrc("boss-shadow-face")}" alt="">` : ""}<em>${w ? "勝った" : on ? "次はここ！" : "まだ"}</em></button></li>`; };
  function card(ci) {
    if (!won(ci)) return ""; const l = skills[ci].map(k => [k, mark(k)]);
    return `<div class="win-body boss-card"><h3>この町の理解度</h3>${marks(l)}${l.some(([, g]) => g < 3) ? `<p>ボス戦の結果です。もう一度たたかうと、よくなった分だけ書きかわります。</p>${l.filter(([, g]) => g === 1).map(([k]) => `<button class="btn sub wide" data-mission="${k.split("-")[1]}">「${unit(k)}」を復習する</button>`).join("")}` : `<p>ぜんぶ◎です。おみごと！</p>`}</div>`;
  }
  const badge = ci => waiting(ci) ? `<i class="boss-pin">ボス</i>` : "", note = ci => waiting(ci) ? `<p class="raid-note">任務はぜんぶ解決したのに、この町には、まだなにかがいるようです。</p>` : "";
  function records() {
    const ks = COURSES.map((_, k) => k).filter(k => COURSES[k].ready && planetsOf(k).some(won)); if (!ks.length) return "";
    return `<section class="win"><h2 class="win-head">ボス戦と理解度<span class="tag">${Object.keys(state.bosses).length}/${BOSSES.length}体に勝った</span></h2><div class="win-body raid-log boss-log">${ks.map(k => `<h3>${COURSES[k].name}</h3><ul>${planetsOf(k).filter(won).map(ci => `<li><b>${PLANETS[ci].name}</b>${skills[ci].map(x => `<i class="g${mark(x)}" role="img" aria-label="${unit(x)} ${NAME[mark(x)]}">${SIGN[mark(x)]}</i>`).join("")}</li>`).join("")}</ul>`).join("")}<p>◎はばっちり、○はだいたい身についた、△はもう一度復習したい単元です。くわしくは、町の画面で見られます。</p></div></section>`;
  }
  // 物語を読む画面(story.js)に出す会話
  const story = ci => [{ part: `ボス　${BOSSES[ci].name}` }, { bg: `land${ci}` }, ...BOSSES[ci].come, { bg: `boss${ci}` }, ...BOSSES[ci].show, ["n", `みんなで作戦を立てて、${BOSSES[ci].name}に勝った！`], ...BOSSES[ci].exit];
  return { WIN, FULL, coins, open, won, waiting, play, src, row, card, badge, note, records, story, now: () => cur, isBest };
})();
