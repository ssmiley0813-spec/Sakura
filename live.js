/* 秘密基地の季節と時間。端末の時計を見て、外の景色と飾りを変える。home.js の room と hull から呼ばれる。
   時間: asa(5〜9時) hiru(9〜16時) yuu(16〜19時) yoru(19〜5時)。季節: haru(3〜4月) natsu(5〜8月) aki(9〜11月) fuyu(12〜2月)
   行事を足すとき: EVENTS に1つ書く。from と to は [月, 日](年をまたいでもよい)。item は、その期間に基地を開くともらえる品物で、期間がすぎても残る。
   保存(state.home): season=もらった季節の品物の番号  bare=true なら季節の飾りを出さない(景色と品物はそのまま)
   項目を足すときは save.js の tidyHome にも足す。試すとき: Live.clock = () => new Date(2026, 0, 1, 20) */
const Live = (() => {
  const { N, INK, P, wave, glow, ctx } = Home.tools, { R, shade, disc, line } = Field.draw, W = 272, H = 184, WALL = 48;
  const D = (x, y, r, col) => disc(Math.round(x), Math.round(y), r, col);
  // 三角の葉を重ねた木。もみの木に使う
  const fir = (x, y, s, t, lit) => {
    R("#5a3d2e", x - 1, y - 3 * s, 3, 3 * s + 1);
    [[11, 3], [9, 11], [6, 18]].forEach(([w, z]) => { for (let q = 0; q < 9 * s; q++) { const r = Math.round(w * s * (1 - q / (9 * s))); R("#3f8a5c", x - r, y - z * s - q, r * 2 + 1, 1); R("#2d6b48", x + 1, y - z * s - q, r, 1); } });
    [[-6, 6], [3, 8], [-3, 14], [5, 15], [0, 21], [7, 5]].forEach(([a, b], n) => { const on = !lit || (Math.floor(t * 2) + n) % 3; R(on ? ["#ffd36d", "#ff6b6b", "#8fe8ff"][n % 3] : "#7a5a5a", x + a * s - 1, y - b * s, 2, 2); });
    const top = y - 28 * s; R("#ffe27a", x - 1, top - 3, 3, 5); R("#ffe27a", x - 3, top - 1, 7, 2);
  };
  const santa = (x, y) => { R(INK, x - 6, y + 2, 13, 4); R("#ffffff", x - 5, y + 3, 11, 2); for (let q = 0; q < 6; q++) R("#d8404a", x - 5 + q, y + 2 - q, 10 - q * 1.6, 1); D(x + 5, y - 3, 1, "#ffffff"); };
  const cone = (a, b) => (x, y) => { for (let q = 0; q < 7; q++) R(q % 3 ? a : b, x - 5 + q * .7, y + 4 - q, 11 - q * 1.5, 1); R("#ffe27a", x - 1, y - 4, 3, 2); };
  const ribbon = col => (x, y) => { R(col, x + 2, y + 1, 3, 4); R(col, x + 7, y + 1, 3, 4); R(shade(col, .75), x + 5, y + 2, 2, 2); };
  const paper = cols => (x, y, n) => { R(INK, x, y - 1, 1, 1); R(cols[n % cols.length], x - 2, y, 5, 5); };
  const lantern = (x, y, n) => { R(INK, x - 1, y, 3, 1); R(n % 2 ? "#ffe9b0" : "#f0685a", x - 2, y + 1, 5, 5); R(INK, x - 1, y + 6, 3, 1); };

  /* ===== 行事 ===== hang=壁の上にさげる飾り  yard=外(左手前)に置く物  hat=仲間のかぶりもの  art=品物の絵 */
  const EVENTS = [
    { id: "xmas", name: "クリスマス", from: [12, 10], to: [12, 25], item: "クリスマスツリー", text: "ひかる玉は、赤、黄、水色のじゅんばん。",
      say: ["mio", "メリークリスマス！ 基地に小さなツリーが届いてるよ。「もようがえ」で、好きな所に飾ってみてね。", "smile"],
      hang: (x, y, n, t) => { const on = (Math.floor(t * 2) + n) % 3; R(INK, x, y - 1, 1, 2); if (on) glow(x, y + 2, 4, ["#ffd36d", "#ff6b6b", "#8fe8ff", "#8ff0a4"][n % 4], .3); R(["#ffd36d", "#ff6b6b", "#8fe8ff", "#8ff0a4"][n % 4], x - 1, y + 1, 3, 3); },
      yard: (x, y, t) => { fir(x, y, 1.7, t, true); [["#d8404a", -17], ["#4a80cc", 15]].forEach(([q, a]) => { R(INK, x + a - 5, y - 8, 11, 10); R(q, x + a - 4, y - 7, 9, 8); R("#ffe27a", x + a - 1, y - 7, 2, 8); }); }, hat: santa,
      art: (k, t) => { k.box(.3, .3, .7, .7, 0, 6, "#d8404a"); const [x, y] = k.p(.5, .5, 5); fir(Math.round(x), Math.round(y), 1.1, t, true); } },
    { id: "newyear", name: "お正月", from: [12, 28], to: [1, 7], item: "かがみもち", text: "大きい円と小さい円、上にみかん。3段でおめでたい。",
      say: ["roku", "お正月のしたくですも！ かがみもちが届いてますも。「もようがえ」で飾れますも。……まだ、食べちゃだめですも。", "smile"],
      hang: (x, y, n) => { if (n % 2) R("#e8c878", x - 2, y - 1, 5, 2); else { R("#ffffff", x - 2, y, 3, 3); R("#ffffff", x, y + 3, 3, 3); R("#e0564f", x, y - 1, 2, 2); } },
      yard: (x, y) => { [[-6, 24], [0, 31], [6, 20]].forEach(([a, h]) => { R(INK, x + a - 3, y - h - 1, 7, h); R("#6fbf73", x + a - 2, y - h, 5, h); R("#e9f7c8", x + a - 2, y - h, 5, 2); R("#4b9a56", x + a - 2, y - h + 12, 5, 1); }); R("#c49a5a", x - 11, y - 10, 23, 12); R("#8a6a3a", x - 11, y - 6, 23, 1); R("#8a6a3a", x - 11, y - 1, 23, 1); D(x - 8, y - 12, 3, "#e0564f"); D(x + 9, y - 13, 3, "#ffffff"); }, hat: null,
      art: k => { k.box(.15, .15, .85, .85, 0, 7, "#d9a066"); const [x, y] = k.p(.5, .5, 7).map(Math.round); for (const [r, h, z] of [[11, 6, 0], [8, 5, 6]]) { R(INK, x - r - 1, y - z - h, r * 2 + 3, h); D(x, y - z - h + 1, 3, "#fff"); R("#fffaf0", x - r, y - z - h, r * 2 + 1, h - 1); R("#ffffff", x - r + 2, y - z - h - 1, r * 2 - 3, 2); } D(x, y - 14, 4, INK); D(x, y - 14, 3, "#ff9f3a"); R("#4fa06a", x, y - 18, 3, 2); } },
    { id: "setsubun", name: "節分", from: [1, 30], to: [2, 3], item: "豆まきのます", text: "年の数だけ豆を食べる。タンタは、数えるまえに食べる。",
      say: ["shin", "節分だから、豆とますを用意したよ。「もようがえ」で飾れる。……まくのは、片づけの計画を立ててからにしよう。", "serious"],
      hang: paper(["#e0564f", "#ffe27a", "#4a80cc"]), yard: (x, y) => { D(x, y - 11, 11, INK); D(x, y - 11, 10, "#e0564f"); for (const a of [-6, 4]) { R("#ffe27a", x + a, y - 26, 3, 6); R("#ffffff", x + a, y - 14, 3, 3); R(INK, x + a + 1, y - 13, 1, 2); } R("#ffffff", x - 4, y - 6, 9, 2); }, hat: null,
      art: k => { k.box(.2, .2, .8, .8, 0, 13, "#d9a066", "#8a5a3c"); for (let n = 0; n < 9; n++) k.dot(.32 + n % 3 * .18, .32 + Math.floor(n / 3) * .18, 14, 2, n % 2 ? "#f0d08a" : "#e0b868"); } },
    { id: "hina", name: "ひなまつり", from: [2, 20], to: [3, 3], item: "ひなかざり", text: "2人ならんで、すまし顔。",
      say: ["mio", "もうすぐ、ひなまつり。小さなひなかざりが届いたよ。「もようがえ」で飾ってあげてね。", "smile"],
      hang: paper(["#ffb3c4", "#ffffff", "#a9e8bf"]), yard: (x, y, t) => { R("#7a5846", x - 2, y - 26, 4, 28); line("#7a5846", x, y - 20, x - 13, y - 32, 2); line("#7a5846", x, y - 16, x + 13, y - 30, 2); for (let n = 0; n < 16; n++) D(x - 15 + n * 13 % 31, y - 34 + n * 7 % 17, 2, n % 3 ? "#ff9fb8" : "#ffd3de"); }, hat: ribbon("#ff8fa8"),
      art: k => { k.box(.05, .1, .95, .9, 0, 9, "#d8495a"); k.box(.05, .1, .95, .18, 9, 27, "#ffd36d"); [[.3, "#4a5fa8", INK], [.7, "#f0859c", "#ffd36d"]].forEach(([u, q, h]) => { const [x, y] = k.p(u, .55, 9).map(Math.round); for (let n = 0; n < 9; n++) R(q, x - 6 + n * .5, y - n, 12 - n, 1); D(x, y - 11, 3, "#ffe6d0"); R(INK, x - 3, y - 15, 7, 2); R(h, x - 1, y - 18, 3, 3); }); } },
    { id: "koi", name: "こどもの日", from: [4, 25], to: [5, 5], item: "ミニこいのぼり", text: "風がなくても、がんばって泳ぐ。",
      say: ["ao", "見て、こいのぼり！ 小さいのも届いてたよ。「もようがえ」で、基地の中でも泳がせよう！", "smile"],
      hang: paper(["#8fd66a", "#6db7ff", "#ff8a5c"]), yard: (x, y, t) => koi(x - 8, y, t, 56, 1.5), hat: (x, y) => { R(INK, x - 7, y + 3, 15, 3); R("#4a80cc", x - 6, y + 3, 13, 2); for (let q = 0; q < 6; q++) R("#6db7ff", x - 5 + q, y + 2 - q, 11 - q * 2, 1); },
      art: (k, t) => { k.box(.3, .3, .7, .7, 0, 4, "#8a5a3c"); const [x, y] = k.p(.4, .5, 4); koi(Math.round(x) - 4, Math.round(y), t, 32, 1); } },
    { id: "tana", name: "七夕", from: [6, 25], to: [7, 7], item: "七夕のささ", text: "短冊の1枚に「おやつ」とだけ書いてある。",
      say: ["shin", "ささが届いたよ。「もようがえ」で飾れる。願いごとは……見られると、はずかしいな。"],
      hang: paper(["#ff9fb8", "#ffe27a", "#8fe8ff", "#b9a8ff"]), yard: (x, y, t) => bamboo(x, y, t, 50), hat: null, art: (k, t) => { k.box(.3, .3, .7, .7, 0, 7, "#8a5a3c"); const [x, y] = k.p(.5, .5, 7).map(Math.round); bamboo(x, y, t, 34); } },
    { id: "matsuri", name: "夏まつり", from: [8, 8], to: [8, 16], item: "かき氷き", text: "まわすと、しゃりしゃり鳴る。",
      say: ["ao", "夏まつりだ！ かき氷きが届いてるよ。「もようがえ」で飾ろう。夜になったら、外の花火も見てね！", "smile"],
      hang: lantern, yard: (x, y, t) => { for (const a of [-13, 12]) R("#8a5a3c", x + a, y - 30, 2, 31); R("#e0564f", x - 16, y - 34, 33, 7); for (let n = 0; n < 4; n++) R("#ffffff", x - 12 + n * 8, y - 34, 4, 7); R("#a8724a", x - 15, y - 11, 31, 12); D(x - 7, y - 14, 3, "#ff8fa8"); D(x + 1, y - 14, 3, "#8fe8ff"); D(x + 9, y - 14, 3, "#ffe27a"); }, hat: (x, y) => { R("#ffffff", x - 6, y + 4, 13, 2); R("#4a80cc", x - 6, y + 5, 13, 1); R("#ffffff", x + 6, y + 6, 3, 3); },
      art: k => { k.box(.2, .2, .8, .8, 0, 4, "#4a80cc"); k.box(.25, .25, .4, .75, 4, 28, "#6db7ff"); k.box(.25, .25, .75, .75, 24, 30, "#4a80cc"); const [x, y] = k.p(.6, .55, 4).map(Math.round); R("#dff4ff", x - 5, y - 6, 11, 6); D(x, y - 9, 5, "#ffffff"); D(x, y - 11, 3, "#ff8fa8"); const [a, b] = k.p(.5, .5, 31); R(INK, a - 1, b - 5, 2, 5); R("#ffd36d", a - 1, b - 7, 9, 2); } },
    { id: "tsukimi", name: "お月見", from: [9, 10], to: [9, 30], item: "月見だんご", text: "9個、4個、1個で、14個。上から見ると、ぜんぶ正方形。",
      say: ["roku", "お月見ですも。おだんごが届きましたも。「もようがえ」で飾れますも。……タンタは、まだ1個も食べてませんも。", "serious"],
      hang: paper(["#ffe9b0", "#c9a7e8", "#ffd36d"]), yard: (x, y, t) => { for (let n = 0; n < 7; n++) { const a = -12 + n * 4, h = 30 + n * 5 % 13, w = wave(t, 1.2, n) * 2; line("#a9a05a", x + a / 2, y, x + a + w, y - h, 1); for (let q = 0; q < 6; q++) R("#f3e6c0", x + a + w + q * (a < 0 ? -.8 : .8), y - h + q, 2, 2); } }, hat: (x, y) => { for (const a of [-4, 3]) { R(INK, x + a - 1, y - 6, 4, 9); R("#ffffff", x + a, y - 5, 2, 8); R("#ffb3c4", x + a, y - 4, 1, 5); } },
      art: k => { k.box(.15, .15, .85, .85, 0, 9, "#d9a066", "#fff6e0"); [[3, 11], [2, 16], [1, 21]].forEach(([n, z]) => { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const [x, y] = k.p(.5 + (a - (n - 1) / 2) * .22, .5 + (b - (n - 1) / 2) * .22, z); D(x, y, 4, INK); D(x, y, 3, "#fffaf0"); } }); } },
    { id: "hallo", name: "ハロウィン", from: [10, 18], to: [10, 31], item: "かぼちゃのランタン", text: "こわい顔のつもり。だれも、こわがらない。",
      say: ["mio", "ハロウィンだね。かぼちゃのランタンを作っておいたよ。「もようがえ」で飾ってみて。", "smile"],
      hang: (x, y, n) => { if (n % 2) { R("#3a3054", x - 3, y, 7, 2); R("#3a3054", x - 1, y - 1, 3, 4); } else { R("#ff8a3d", x - 2, y, 5, 4); R(INK, x - 1, y + 1, 1, 1); R(INK, x + 1, y + 1, 1, 1); } },
      yard: (x, y, t) => { pumpkin(x - 8, y, 9, t); pumpkin(x + 10, y + 2, 6, t + 1); }, hat: (x, y) => { R(INK, x - 8, y + 4, 17, 2); for (let q = 0; q < 8; q++) R("#5a3f8a", x - 4 + q * .6, y + 3 - q, 9 - q * 1.1, 1); R("#ff8a3d", x - 4, y + 2, 9, 1); },
      art: (k, t) => { const [x, y] = k.p(.5, .5, 0).map(Math.round); pumpkin(x, y + 1, 11, t); } }
  ];
  function koi(x, y, t, h, s) { R(INK, x, y - h, 2, h); D(x, y - h - 1, 2, "#ffd36d"); ["#3a3a4a", "#e0564f", "#4a80cc"].forEach((q, n) => { const top = y - h + 4 + n * 9 * s; for (let a = 0; a < 16 * s; a++) { const v = wave(t, 4, a * .35 + n) * a / 16; R(q, x + 3 + a, top + v, 1, 6 * s - (a > 13 * s ? 2 : 0)); if (a % 4 === 2) R("#ffffff", x + 3 + a, top + v + 2, 1, 2); } R("#ffffff", x + 4, top + 1, 2, 2); }); }
  function bamboo(x, y, t, h) { for (let q = 0; q < h; q++) R(q % 9 ? "#6fbf73" : "#3f8a4c", x + Math.round(q * q / 220), y - q, 2, 1); for (let n = 0; n < 8; n++) { const z = h * .35 + n * h * .085, s = n % 2 ? 1 : -1, bx = x + z * z / 220; line("#4b9a56", bx, y - z, bx + s * 9, y - z - 3, 1); R("#6fbf73", bx + s * 9 - 2, y - z - 4, 5, 2); R(["#ff9fb8", "#ffe27a", "#8fe8ff", "#ffffff"][n % 4], bx + s * 7 + wave(t, 1.5, n), y - z, 3, 7); } }
  function pumpkin(x, y, r, t) { for (const a of [-.45, .45, 0]) { D(x + a * r, y - r * .8, Math.round(r * .8) + (a ? 0 : 1), a ? "#e8742b" : "#ff8f3d"); } R("#4b8d4a", x - 1, y - r * 1.9, 3, 4); const l = Math.floor(t * 5) % 4 ? "#ffe27a" : "#ffc24a"; R(l, x - r * .5, y - r, r * .3, r * .3); R(l, x + r * .25, y - r, r * .3, r * .3); R(l, x - r * .45, y - r * .5, r, 2); }

  /* ===== 時計 ===== */
  const api = { clock: () => new Date() };
  const part = () => { const h = api.clock().getHours(); return h < 5 || h >= 19 ? "yoru" : h < 9 ? "asa" : h < 16 ? "hiru" : "yuu"; };
  const season = () => ["fuyu", "fuyu", "haru", "haru", "natsu", "natsu", "natsu", "natsu", "aki", "aki", "aki", "fuyu"][api.clock().getMonth()];
  const event = () => { const d = api.clock(), n = (d.getMonth() + 1) * 100 + d.getDate(); return EVENTS.find(e => { const a = e.from[0] * 100 + e.from[1], b = e.to[0] * 100 + e.to[1]; return a <= b ? n >= a && n <= b : n >= a || n <= b; }); };
  const shown = () => state.home?.bare ? undefined : event(); // 飾りを出す行事

  /* ===== 外の景色 ===== */
  const SKY = { asa: ["#8fc6ea", "#b9dff0", "#fbe6c8", "#fdf0dc"], hiru: ["#7cc4ea", "#a0d6f0", "#c6e8f2", "#e6f3e0"], yuu: ["#7f78b8", "#d98a9c", "#f7ad7c", "#fdd9a0"], yoru: ["#1c2758", "#27356f", "#364786", "#4a5c9a"] };
  const LEAF = { haru: [["#e88fa8", "#d97a98", "#f0a0b4"], ["#ffc3d2", "#f7b0c4", "#ffd8e2"]], natsu: [["#2f7d4f", "#2a7048", "#3a8f5a"], ["#4b9d66", "#418e5c", "#5bb070"]], aki: [["#c0632f", "#a8522c", "#d07a35"], ["#e8923f", "#d97c38", "#f0ad4a"]], fuyu: [["#3b6f62", "#336357", "#467d6c"], ["#e6f1f8", "#d6e6f2", "#ffffff"]] };
  const LAND = { haru: ["#a9d08a", "#93c27c"], natsu: ["#8fc48a", "#7ab57c"], aki: ["#d0b878", "#bca066"], fuyu: ["#e3eef5", "#cfe0ec"] };
  function sky(t, x0 = 0, y0 = 0, w = W, h = H) { // 空の四角。基地の外と、部屋の窓で使う
    const p = part(); SKY[p].forEach((q, n) => R(q, x0, y0 + n * h / 4, w, h / 4 + 1));
    if (p !== "yoru") return; for (let n = 0; n < 30; n++) if ((Math.floor(t * 1.5) + n) % 9) R(n % 5 ? "#dfe6ff" : "#fff3b0", x0 + (n * 89 + 17) % w, y0 + (n * 47 + n % 7 * 13) % (h * .66), n % 6 ? 1 : 2, n % 6 ? 1 : 2);
  }
  const cloud = () => ({ asa: "#ffffff", hiru: "#ffffff", yuu: "#ffd9c0", yoru: "#5a6aa6" })[part()];
  function moon(x, y) { if (part() !== "yoru") return; const full = shown()?.id === "tsukimi"; glow(x, y, full ? 17 : 13, "#fff3c4", .2); D(x, y, full ? 11 : 8, "#fff3c4"); if (full) { R("#f0dca0", x - 4, y - 3, 3, 2); R("#f0dca0", x + 2, y + 2, 4, 2); } else D(x + 4, y - 2, 7, SKY.yoru[0]); }
  // 外に舞うもの。花びら、落ち葉、雪、ほたる、花火。部屋の中には降らない
  function air(t) {
    const s = season(), p = part();
    if (s === "natsu") {
      if (p === "yoru") for (let n = 0; n < 9; n++) { const a = (wave(t, 1.1, n * 2) + 1) / 2; if (a > .25) { const x = [14, 40, 60, 24, 232, 250, 214, 262, 6][n] + wave(t, .5, n) * 9, y = 142 + n * 5 % 30 + wave(t, .7, n * 3) * 5; glow(x, y, 3, "#e6ff8a", .3 * a); R("#f3ffb0", x, y, 1, 1); } }
      if (p === "yoru" && shown()?.id === "matsuri") for (let n = 0; n < 2; n++) { const q = t * .4 + n * .5, a = q % 1, k = Math.floor(q), x = n ? 216 + k * 17 % 40 : 18 + k * 23 % 44, y = 24 + k * 11 % 26; if (a < .25) R("#ffe9b0", x, 110 - (110 - y) * a * 4, 1, 4); else for (let m = 0; m < 16; m++) { const g = m * .3927, r = (a - .25) * 34 * (m % 2 ? 1 : .6); if (a < .85 || (m + Math.floor(t * 9)) % 2) R(["#ff8fa8", "#ffe27a", "#8fe8ff"][(k + m % 2 + n) % 3], x + Math.cos(g) * r, y + Math.sin(g) * r + a * a * 7, 2, 2); } }
      return;
    }
    const many = s === "fuyu" ? 46 : 16, v = s === "fuyu" ? 11 : 9;
    for (let n = 0; n < many; n++) { const y = (n * 61 + t * (v + n % 5 * 2)) % (H + 10) - 5, x = (n * 83 + 9 + wave(t, .9, n) * 6 + t * 3) % W; if (s === "fuyu") R("#ffffff", x, y, n % 4 ? 1 : 2, n % 4 ? 1 : 2); else R(s === "haru" ? n % 2 ? "#ffd3de" : "#ff9fb8" : n % 2 ? "#e8923f" : "#c0532f", x, y, 3, Math.floor(t * 4 + n) % 2 ? 1 : 2); }
  }
  // 夜と夕方は、景色の上にうすく色をかさねる。部屋をかく前に呼ぶので、部屋の中は明るいまま
  function dusk() { const c = ctx(), k = { yoru: ["#17204e", .45], yuu: ["#c0603a", .14] }[part()]; if (!k) return; c.globalAlpha = k[1]; R(k[0], 0, 118, W, H - 118); c.globalAlpha = 1; }
  function yard(t) { shown()?.yard(26, 178, t); }

  /* ===== 部屋の中 ===== */
  function hang(t) { // 壁の上のふちにさげる飾り
    const e = shown(); if (!e) return; let n = 0;
    for (const f of [a => P(0, N - a, 0), a => P(a, 0, 0)]) { let old = null; for (let a = .25; a < N; a += .5, n++) { const [x, y0] = f(a), y = y0 - WALL + 4 + Math.round(Math.abs(Math.sin(a * Math.PI / 2)) * 3); if (old) line(INK, ...old, x, y, 1); old = [x, y]; } for (let a = .25; a < N; a += .5, n++) { const [x, y0] = f(a); e.hang(Math.round(x), Math.round(y0 - WALL + 4 + Math.abs(Math.sin(a * Math.PI / 2)) * 3), n, t); } }
  }
  const TOP = { mio: 0, ao: 0, shin: 0, roku: 3 };
  function wear(who, x, y, t) { if (who === "roku" && Care.dress(Math.round(x), Math.round(y) - Math.floor(t * 6) % 2)) return; const e = shown(), im = CAST[who] && sprite(artOf(who) + "-s"); if (e?.hat && im?.width) e.hat(Math.round(x), Math.round(y) - im.height - 2 + TOP[who] - Math.floor(t * 6) % 2, t); }

  /* ===== 品物と、もらうところ ===== */
  const idOf = e => `season${e.id}`, mine = e => !!state.home?.season?.includes(e.id);
  Home.addItems(EVENTS.map(e => ({ id: idOf(e), kind: "floor", name: e.item, text: e.text, got: () => mine(e) })), Object.fromEntries(EVENTS.map(e => [idOf(e), e.art])));
  function visit() { const e = event(), h = Home.data(); if (!e || !state.player || mine(e)) return; (h.season ||= []).push(e.id); save(); }
  const line1 = placed => { const e = event(); return e && mine(e) && !placed(idOf(e)) ? e.say : null; };
  const toggle = () => { const e = event(); return e ? `<button class="btn sub wide" data-live="bare" aria-pressed="${!state.home?.bare}">${e.name}の飾りを${state.home?.bare ? "出す" : "しまう"}</button>` : ""; };
  function click(d) { if (d.live !== "bare") return false; const h = Home.data(); h.bare = !h.bare; save(); Sound.se("put"); Home.refresh("[data-live=bare]"); return true; }
  return Object.assign(api, { EVENTS, part, season, event, sky, cloud, moon, air, dusk, yard, hang, wear, visit, line: line1, toggle, click, leaf: () => LEAF[season()], land: () => LAND[season()] });
})();
