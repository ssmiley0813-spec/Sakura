/* 王冠集め。任務ごとに、解き方の3段階(きほん=銅、ひょうじゅん=銀、チャレンジ=金)の王冠が1つずつある。
   王冠の数は保存せず、state.modes(その任務を解決したいちばん上の段階。drill.js)から計算する。上の段階で解くと、下の段階の王冠もいっしょに手に入る。
   3段階ができる前に解決した任務は、銅の王冠を持っていることにする。
   町の色(rank): 町の任務が全部、銅以上=1、銀以上=2、金=3。町の絵の飾りは field.js の dress が描く。
   王冠のコインも、ここで計算する(保存しないので、2台を連携しても二重にならない)。 */
const Crown = (() => {
  const NAMES = ["", "銅", "銀", "金"], FACE = ["", "#d58a4e", "#cfd8e8", "#ffcf3f"], DARK = ["", "#7d4420", "#66718c", "#a06a00"];
  const COIN = 30, TOWN = [0, 0, 100, 200]; // 銀と金の王冠1つ、銀の町と金の町になったとき
  const GIFT = ["", "広場に花だんと旗がならぶ", "広場に噴水と街灯ができる", "道が金色になり、王冠の像が立って花火が上がる"];
  const of = (ci, li) => isDone(ci, li) ? Math.min(3, Math.max(1, state.modes?.[lessonId(ci, li)] || 1)) : 0;
  const each = ci => chapters[ci].lessons.map((_, li) => of(ci, li));
  const sum = a => a.reduce((x, y) => x + y, 0), town = ci => sum(each(ci)), size = ci => chapters[ci].lessons.length * 3, rank = ci => Math.min(...each(ci));
  const towns = () => COURSES.flatMap((c, k) => c.ready ? planetsOf(k) : []), inCourse = k => sum(planetsOf(k).map(town)), allIn = k => sum(planetsOf(k).map(size));
  const coins = () => towns().reduce((n, ci) => n + sum(each(ci).map(v => Math.max(0, v - 1) * COIN)) + TOWN.slice(0, rank(ci) + 1).reduce((a, b) => a + b, 0), 0);

  /* ===== 絵 ===== */
  const icon = (n, on = true) => `<svg class="crown ${on ? "on" : ""}" viewBox="0 0 20 16" aria-hidden="true"><path d="M3 14 1.2 4.2 6.2 8 10 1.4 13.8 8l5-3.8L17 14z" fill="${on ? FACE[n] : "#f3ead2"}" stroke="${on ? DARK[n] : "#b3a68c"}" stroke-width="1.6" stroke-linejoin="round"/>${on ? `<path d="M4.4 11.6h11.2" stroke="${DARK[n]}" stroke-width="1.2"/><path d="M4 7.6l.6 2.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>` : ""}</svg>`;
  const row = (ci, li) => { const n = of(ci, li); return `<span class="crowns" role="img" aria-label="王冠 3つのうち${n}つ">${[1, 2, 3].map(k => icon(k, k <= n)).join("")}</span>`; };

  /* ===== 町の画面の、王冠の窓 ===== */
  function card(ci) {
    const r = rank(ci), next = r + 1, left = each(ci).filter(v => v < next).length;
    return `<div class="win-body crown-card"><h3>町の王冠</h3><div class="crown-sum">${icon(Math.max(1, r), r > 0)}<div class="gauge"><span style="width:${town(ci) / size(ci) * 100}%"></span><b>${town(ci)}/${size(ci)}</b></div></div><p>${r ? `いまは「${NAMES[r]}の町」。` : ""}${r < 3 ? `あと${left}つの任務で${NAMES[next]}の王冠を取ると「${NAMES[next]}の町」になり、${GIFT[next]}。` : "王冠が全部そろった！"}</p></div>`;
  }
  /* 記録の画面 */
  const panel = () => { const ks = COURSES.map((_, k) => k).filter(k => COURSES[k].ready), n = sum(ks.map(inCourse)), all = sum(ks.map(allIn)); return `<section class="win"><h2 class="win-head">王冠<span class="tag">${n}/${all}</span></h2><div class="win-body crown-log">${ks.map(k => `<h3>${COURSES[k].name}　${inCourse(k)}/${allIn(k)}</h3><ul>${planetsOf(k).map(ci => { const r = rank(ci); return `<li>${icon(Math.max(1, r), r > 0)}<b>${PLANETS[ci].name}</b><span>${town(ci)}/${size(ci)}</span></li>`; }).join("")}</ul>`).join("")}<p>「きほん」で銅、「ひょうじゅん」で銀、「チャレンジ」で金の王冠が手に入ります。上の段階で解くと、下の王冠もいっしょにもらえます。</p></div></section>`; };

  /* ===== 任務のあとの知らせ。before は、任務の前の snap の値 ===== */
  const snap = (ci, li) => ({ n: of(ci, li), rank: rank(ci) });
  function news(ci, li, before) {
    const n = of(ci, li); if (n <= before.n) return "";
    const coin = Math.max(0, n - 1) * COIN - Math.max(0, before.n - 1) * COIN;
    return `${n - before.n > 1 ? `${NAMES.slice(before.n + 1, n + 1).join("と")}の王冠` : `${NAMES[n]}の王冠`}をゲット！${coin ? ` ${Home.yen(coin)}` : ""}`;
  }
  // 町の色が銀か金に上がったときの、短い場面。銅は町の解決と同じときなので、そちらの場面にまかせる
  function party(ci, before) {
    const r = rank(ci); if (r < 2 || r <= before.rank) return null; const who = Mobs.town(ci)[0], p = PLANETS[ci], gift = TOWN.slice(before.rank + 1, r + 1).reduce((a, b) => a + b, 0);
    return { title: `${p.name}｜${NAMES[r]}の町`, steps: [{ bg: `land${ci}`, lines: [
      ["n", `${p.name}の任務で、${NAMES[r]}の王冠がぜんぶそろった！`],
      ["n", `${r === 3 ? "道が金色にかがやき、広場に王冠の像が立った" : "広場に噴水ができ、道に街灯がともった"}。${p.name}は「${NAMES[r]}の町」になった！`],
      [who, r === 3 ? "……まぶしい。せんたくものが、金色に見える。いい日だ。" : "……噴水だ。朝から見てるけど、ずっと水だ。すごい。", "smile"],
      ["ao", r === 3 ? "やった！ この町の王冠、ぜんぶそろった！" : "町がにぎやかになった！ 金の王冠も、集めてみたいな。", "smile"],
      ["roku", `お祝いのコイン${gift}枚も、もらえましたも！`, "smile"]] }] };
  }
  /* 小さい絵(地図と町)。(x, y) は下の真ん中。#=ふち、o=地、w=光、r=宝石 */
  const DOTS = ["      #      ", "     #o#     ", "#    #o#    #", "##  #ooo#  ##", "#o##ooooo##o#", "#woooooooooo#", "#woooorooooo#", " #ooooooooo# ", " ########### "];
  function draw(R, x, y, n) { x = Math.round(x) - 6; y = Math.round(y) - DOTS.length; DOTS.forEach((row, j) => [...row].forEach((k, i) => { if (k !== " ") R({ "#": DARK[n], o: FACE[n], w: "#ffffff", r: "#d9455f" }[k], x + i, y + j, 1, 1); })); }
  return { NAMES, COIN, TOWN, of, rank, town, coins, icon, row, card, panel, snap, news, party, draw };
})();
