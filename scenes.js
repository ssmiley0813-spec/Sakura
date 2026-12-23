/* 会話シーンの再生と背景のドット絵。セリフは scenario.js、画面の本体は app.js にあります。 */
const safe = s => s.replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
// 問題とセリフの文字。x^{2} は上付き、a_{n} は下付き、$...$ は数式(math.js)にする
const atoms = s => (s.match(/\$[^$]+\$|[\^_]\{[^}]*\}|[^]/gu) || []).map(a => a[0] === "$" && a.length > 2 ? MathText.html(a) : a[1] === "{" && a.length > 2 ? (t => `<${t}>${safe(a.slice(2, -1))}</${t}>`)(a[0] === "^" ? "sup" : "sub") : safe(a));
const rich = s => atoms(s).join("");
const plain = s => (s.includes("$") ? MathText.read(s) : s).replace(/_\{([^}]*)\}/g, "$1").replace(/\^\{([^}]*)\}/g, "の$1乗");
const imgSrc = name => `assets/${name}.png?v=20261224a165642`;
const faceName = (who, face) => CAST[who].faces[face] || CAST[who].faces.normal;
const faceSrc = (who, face) => imgSrc(faceName(who, face));                                 // 立ち絵
const iconSrc = (who, face) => imgSrc(faceName(who, face) + (CAST[who].icon ? "-face" : "")); // 会話の横に出す顔
const sprites = {}; // キャンバスに描く小さな絵
const sprite = name => { if (!sprites[name]) { sprites[name] = new Image(); sprites[name].src = imgSrc(name); } return sprites[name]; };
function talkRow([who, text, face]) {
  return `<div class="talk-row"><img src="${iconSrc(who, face)}" alt=""><div style="--who:${CAST[who].color}"><b>${safe(CAST[who].name)}</b><p>${safe(say(text))}</p></div></div>`;
}

const Scene = (() => {
  const W = 320, H = 180;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: 70 }, (_, i) => [(i * 97 + 13) % W, (i * 53 + (i % 7) * 19) % 130, i % 5]);
  let c;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function dots(col, fn, from, to, size = 2, gap = 1) { for (let x = from; x <= to; x += gap) { const [px, py] = fn(x); R(col, px, py, size, size); } }
  function seg(col, x1, y1, x2, y2, size = 2, gap = 2) { const n = Math.max(1, Math.hypot(x2 - x1, y2 - y1) / gap); for (let i = 0; i <= n; i++) R(col, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, size, size); }
  function text(col, s, x, y, size = 10) { c.fillStyle = col; c.font = `700 ${size}px "Noto Sans JP", sans-serif`; c.fillText(s, x, y); }
  function sky(t, cols = ["#070b24", "#0c1438", "#141d4f", "#22285f"]) { cols.forEach((k, i) => R(k, 0, i * 45, W, 45)); stars.forEach(([x, y, k]) => { if ((Math.floor(t * 1.5) + k) % 5) R(k === 1 ? "#8fd8ff" : "#dfe6ff", x, y, k === 2 ? 2 : 1, k === 2 ? 2 : 1); }); }
  function fog(t, a = 1, base = 95) { for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = ((i * 46 + r * 21 + t * (4 + r * 2)) % (W + 80)) - 60; c.globalAlpha = a * (.16 + r * .05); R(r % 2 ? "#8c7bd8" : "#5f78c9", x, base + r * 15 + Math.sin(i * 2 + r) * 5, 62, 15); } c.globalAlpha = 1; }
  function ship(x, y, on, t) { // 絵は assets/ship-m.png(94×48)
    y += Math.round(Math.sin(t * 1.3) * 2);
    if (on) { const f = Math.floor(t * 9) % 3; R("#6de2ff", x - 12 - f * 4, y + 15, 16 + f * 4, 5); R("#ffffff", x - 5, y + 16, 8, 2); }
    c.globalAlpha = 1; c.drawImage(sprite("ship-m"), Math.round(x), Math.round(y - 12));
  }
  function room(wall, dark, line) { R(wall, 0, 0, W, H); for (let x = 0; x < W; x += 40) R(dark, x, 0, 2, 132); R(dark, 0, 40, W, 2); R(line, 0, 130, W, 3); R(dark, 0, 133, W, 47); for (let x = -20; x < W; x += 34) R(wall, x, 146, 20, 3); }
  function panel(x, y, w, h, col = "#0a1230") { R("#6a73ad", x - 3, y - 3, w + 6, h + 6); R(col, x, y, w, h); }
  function bridge(t, on) {
    room("#1d2652", "#121a3e", "#5e6bb0"); panel(50, 18, 220, 78); c.save(); c.beginPath(); c.rect(50, 18, 220, 78); c.clip(); sky(t); fog(t, on ? .35 : 1.3, 22); if (on) { R("#ffd36d", 226, 42, 4, 4); R("#fff3c4", 227, 38, 2, 12); R("#fff3c4", 222, 43, 12, 2); } c.restore();
    R("#6a73ad", 122, 18, 3, 78); R("#6a73ad", 196, 18, 3, 78);
    R("#323d78", 30, 112, 260, 24); R("#46539b", 30, 112, 260, 4);
    for (let i = 0; i < 14; i++) R(on ? ["#71edb5", "#6de2ff", "#ffd36d"][(i + Math.floor(t * 2)) % 3] : (Math.floor(t * 2) + i) % 6 ? "#1a2350" : "#ff7d8e", 42 + i * 17, 122, 9, 5);
  }
  function engine(t, on) {
    room("#33254b", "#231737", "#8b5d52"); R("#1a1030", 104, 24, 112, 104); R("#6d5380", 108, 28, 104, 96); R("#896a99", 108, 28, 104, 6);
    const p = on ? Math.sin(t * 5) * .5 + .5 : 0; R("#140b28", 130, 42, 60, 66); R(on ? "#ff9b4a" : "#3a2b52", 136, 48, 48, 54); if (on) { R("#ffd36d", 144 - p * 3, 58 - p * 3, 32 + p * 6, 34 + p * 6); R("#fff6d6", 152, 66, 16, 18); }
    [["x²", 28, 46], ["3x", 60, 78], ["(x+2)", 232, 50], ["√49", 262, 86]].forEach(([s, x, y], i) => { const yy = on ? y : y + 24 + (i % 2) * 14; R("#120b26", x - 5, yy - 13, s.length * 7 + 12, 19); R(on ? "#ffd36d" : "#6b5b86", x - 4, yy - 12, s.length * 7 + 10, 17); text("#231737", s, x, yy, 11); });
    for (const x of [100, 216]) for (let y = 40; y < 120; y += 16) R(on && (Math.floor(t * 6) + y / 16) % 3 < 1 ? "#ffd36d" : "#543d69", x, y, 6, 8);
  }
  function tower(t, on) {
    sky(t); fog(t, .7, 105); for (let i = 0; i < 9; i++) { seg("#8c98d8", 160 - 6 - i * 4, 42 + i * 13, 160 + 6 + i * 4, 42 + i * 13); } seg("#8c98d8", 156, 34, 118, 160); seg("#8c98d8", 164, 34, 202, 160); R(on ? "#71edb5" : "#ff7d8e", 157, 24, 8, 8);
    for (let k = 1; k < 5; k++) { const rad = (k * 24 + (on ? t * 18 % 24 : 0)); c.globalAlpha = 1 - k * .19; for (let a = -40; a <= 40; a += on ? 4 : 13) { const q = a * Math.PI / 180; const j = on ? 0 : (a * 7 + k * 11) % 9; R(on ? "#71edb5" : "#ff9bab", 160 + Math.cos(q) * rad + j, 28 + Math.sin(q) * rad, 2, 2); R(on ? "#71edb5" : "#ff9bab", 160 - Math.cos(q) * rad - j, 28 + Math.sin(q) * rad, 2, 2); } } c.globalAlpha = 1;
  }
  function graph(t, mode) {
    room("#152a52", "#0d1c3d", "#4b78b8"); panel(88, 10, 144, 116, "#071430"); const ox = 94, oy = 88, u = 22, v = 14, X = x => ox + x * u, Y = y => oy - y * v;
    for (let x = 0; x <= 6; x++) R("#17305c", X(x), 12, 1, 112); for (let y = -2; y <= 5; y++) R("#17305c", 90, Y(y), 140, 1);
    if (mode) { c.globalAlpha = .45; R("#a8604f", 90, oy + 1, 140, 36); c.globalAlpha = 1; } R("#a9c4ee", 90, oy, 140, 1);
    const cv = (q, col, gap) => dots(col, x => [X(x), Y((x - 3) ** 2 + q)], q < 0 ? .55 : .9, q < 0 ? 5.45 : 5.1, 2, gap);
    if (!mode) { dots("#6de2ff", x => [X(x), Y((x - 3) ** 2 - 2)], .55, .55 + (calm.matches ? 2 : (t * .7) % 5), 2, .03); text("#9eafc9", "航路データ", 136, 24, 9); return; }
    cv(-2, "#ff7d8e", mode === 2 ? .14 : .03); R("#ff7d8e", X(3) - 2, Y(-2) - 2, 6, 6); text("#ffc2ca", "(3, −2)", X(3) + 8, Y(-2) + 6, 9); text("#ffd9b8", "地表 y＝0", 92, oy + 11, 9);
    if (mode === 2) { cv(1, "#71edb5", .03); R("#71edb5", X(3) - 2, Y(1) - 2, 6, 6); text("#b9ffdf", "(3, 1)", X(3) - 12, Y(1) - 7, 9); }
  }
  function lighthouse(x, y, t) { R("#0a0e2c", x - 5, y - 2, 13, 26); R("#e8ecff", x - 3, y, 9, 22); R("#ff7d8e", x - 3, y + 6, 9, 4); R("#ff7d8e", x - 3, y + 15, 9, 4); R("#ffd36d", x - 2, y - 7, 7, 6); c.globalAlpha = .35 + Math.sin(t * 3) * .2; R("#fff0b0", x - 24, y - 5, 50, 2); c.globalAlpha = 1; }
  function deck(t) { sky(t); fog(t, .9, 92); const b = Math.floor(t * 2) % 3; R("#ffd36d", 206, 48, 3, 3); if (b) { R("#fff3c4", 201, 49, 13, 1); R("#fff3c4", 207, 43, 1, 13); } R("#232c5e", 0, 140, W, 40); R("#5e6bb0", 0, 138, W, 3); for (let x = 12; x < W; x += 38) R("#5e6bb0", x, 122, 3, 18); R("#5e6bb0", 0, 120, W, 2); seg("#aeb6de", 128, 118, 120, 140); seg("#aeb6de", 128, 118, 138, 140); R("#0a0e2c", 114, 106, 34, 12); R("#aeb6de", 116, 108, 28, 8); R("#6de2ff", 142, 107, 5, 10); }
  function triangle(t) {
    sky(t, ["#070b24", "#0a1130", "#0d163c", "#111c48"]); const A = [104, 118], B = [158, 118]; // AB=54px → 角A=45°, 角B=105°, 角C=30°
    const AC = 54 * Math.sin(105 * Math.PI / 180) / Math.sin(Math.PI / 6), C = [A[0] + AC * Math.SQRT1_2, A[1] - AC * Math.SQRT1_2];
    seg("#6de2ff", ...A, ...B); seg("#5d79b8", ...A, ...C, 1, 4); seg("#ffd36d", ...B, ...C); [A, B].forEach(p => R("#ffffff", p[0] - 2, p[1] - 2, 6, 6));
    lighthouse(C[0], C[1] - 4, t); text("#ffffff", "A", A[0] - 14, 124, 11); text("#ffffff", "B", B[0] + 8, 126, 11); text("#ffffff", "C", C[0] + 12, C[1] + 14, 11);
    text("#a8eaff", "100万km", 116, 132, 9); text("#a8eaff", "45°", 118, 113, 8); text("#a8eaff", "105°", 139, 110, 8); text("#ffe7a8", "100√2万km", 190, 86, 10); text("#a8eaff", "30°", C[0] - 22, C[1] + 26, 8);
  }
  function archive(t, sc) {
    room("#1c3047", "#122236", "#5d9a9c"); for (const x of [8, 272]) for (let y = 14; y < 120; y += 22) { R("#0c1828", x, y, 40, 18); for (let i = 0; i < 6; i++) R(["#6de2ff", "#a58bff", "#71edb5", "#ffd36d"][(i + y) % 4], x + 3 + i * 6, y + 4 + (i % 2) * 2, 4, 14 - (i % 2) * 2); }
    panel(66, 14, 188, 108, "#081a2a"); R("#4f7f91", 80, 106, 160, 1); R("#4f7f91", 80, 24, 1, 82);
    if (sc) { for (let i = 0; i < 26; i++) R("#ffd36d", 86 + i * 5.6, 98 - i * 2.5 + ((i * 37) % 23) - 11, 3, 3); text("#a9c9d4", "霧のうすさ", 84, 26, 8); text("#a9c9d4", "鼻歌の長さ", 196, 118, 8); }
    else [8, 15, 27, 22, 12, 6].forEach((v, i) => { const h = v * 2.5 * (calm.matches ? 1 : Math.min(1, t / 1.2)); R(i === 2 ? "#ffd36d" : "#6de2ff", 88 + i * 24, 106 - h, 22, h); });
  }
  function core(t) { R("#0b0a26", 0, 0, W, H); for (let k = 6; k > 0; k--) { const r = k * 22 + Math.sin(t * 1.5 + k) * 3; c.globalAlpha = .1; R("#a58bff", 160 - r, 78 - r * .7, r * 2, r * 1.4); } c.globalAlpha = 1; for (let k = 0; k < 5; k++) { const a = t * .5 + k * Math.PI * .4, x = 160 + Math.cos(a) * 96, y = 78 + Math.sin(a) * 42; seg("#4e429a", 160, 78, x, y, 1, 5); R("#0b0a26", x - 6, y - 6, 14, 14); R(["#ffd36d", "#71edb5", "#6de2ff", "#ff9bab", "#c9b8ff"][k], x - 4, y - 4, 10, 10); } }
  /* チュートリアルの船内。step は直した数、s は直してからの秒数、bad はまちがえてからの秒数 */
  function cabin(t, { step = 0, s = 9, bad = 9 } = {}) {
    const grow = n => step === n + 1 ? Math.min(1, s / 1.2) : step > n ? 1 : 0, j = bad < .5 ? Math.sin(t * 70) * 3 : 0;
    room("#24306a", "#161f4c", "#6a78c4");
    panel(118, 10, 84, 30); c.save(); c.beginPath(); c.rect(118, 10, 84, 30); c.clip(); sky(t); for (let i = 0; i < 12; i++) R("#dfe6ff", 118 + ((i * 29 - (step > 3 ? t * 60 : 0)) % 84 + 84) % 84, 12 + i * 7 % 27, step > 3 ? 7 : 1, 1); c.restore();
    // 電池だな: 赤3個、青5個
    const e = grow(0); panel(84 + (step === 0 ? j : 0), 54, 44, 58); for (let i = 0; i < 8; i++) { const on = e * 8 > i, x = 90 + i % 4 * 9, y = 66 + Math.floor(i / 4) * 24; R("#1b2554", x, y, 7, 14); if (on) { const fall = Math.max(0, 1 - (e * 8 - i)) * 26; R(i < 3 ? "#ff7d6e" : "#6db7ff", x, y - fall, 7, 14); R("#fff", x + 2, y - 2 - fall, 3, 2); } } R(e === 1 ? "#71edb5" : "#ff5d6c", 102, 57, 8, 4);
    // 空気タンク: 6 → 10
    const a = 6 + 4 * grow(1); R("#0a0e2c", 142 + (step === 1 ? j : 0), 52, 34, 62); R("#dfe6ff", 144, 54, 30, 58); R("#1b2554", 147, 57, 24, 52); R(a >= 10 ? "#71edb5" : "#ffd36d", 147, 109 - a * 5.2, 24, a * 5.2); for (let i = 1; i < 10; i++) R("#0a0e2c", 147, 109 - i * 5.2, i % 5 ? 6 : 12, 1); if (a < 10 && a > 6) for (let i = 0; i < 4; i++) R("#fff", 150 + i * 5, 104 - (t * 40 + i * 13) % 40, 2, 2);
    // かべの穴に、板3枚(ねじ4本ずつ)
    const d = grow(2) * 12; for (let i = 0; i < 3; i++) { const y = 52 + i * 22, x = 190 + (step === 2 ? j : 0), on = d > i * 4; R("#0a0e2c", x, y, 46, 20); if (!on) { R("#141b44", x + 8, y + 3, 28, 13); R("#dfe6ff", x + 14 + (t * 9 + i * 7) % 16, y + 8, 5, 1); } else { R("#aeb6de", x + 1, y + 1, 44, 18); for (let n = 0; n < 4; n++) if (d > i * 4 + n) R("#ffb11f", x + 4 + n % 2 * 34, y + 3 + Math.floor(n / 2) * 11, 4, 4); } }
    // エンジン3つに、燃料5個ずつ
    const e2 = grow(3) * 15; for (let i = 0; i < 3; i++) { const x = 116 + i * 32 + (step === 3 ? j : 0); R("#0a0e2c", x, 122, 28, 30); R("#46539b", x + 2, 124, 24, 26); for (let n = 0; n < 5; n++) R(e2 > n * 3 + i ? "#ffd36d" : "#1b2554", x + 5, 144 - n * 5, 18, 4); if (step > 3) R(Math.floor(t * 9) % 2 ? "#6de2ff" : "#ffffff", x + 10, 153, 8, 6 + Math.floor(t * 12 + i) % 3 * 3); }
    if (!step) { c.globalAlpha = .5; R("#050818", 0, 0, W, H); c.globalAlpha = .18 + Math.sin(t * 6) * .14; R("#ff3040", 0, 0, W, H); c.globalAlpha = 1; } else if (step === 1 && s < .5) { c.globalAlpha = 1 - s * 2; R("#ffffff", 0, 0, W, H); c.globalAlpha = 1; }
    if (step < 2) for (let i = 0; i < 4; i++) R(["#ffd36d", "#ff9bab", "#8fe8ff"][i % 3], (i * 67 + t * 9) % W, 158 + i * 5, 6, 5);
    if (s < 1 && step) for (let i = 0; i < 9; i++) R(i % 2 ? "#ffd36d" : "#fff", [0, 106, 159, 212, 160][step] + Math.cos(i * .7) * s * 48, (step > 3 ? 135 : 80) + Math.sin(i * .7) * s * 36, 3, 3);
  }
  function crash(t) { // はじまりの星プリマ。船が地面にめりこんでいる
    sky(t, ["#1a1540", "#2b2058", "#4a2f6e", "#7d4a78"]); R("#ffe9c2", 264, 14, 12, 20); R("#ffe9c2", 260, 18, 20, 12); R("#e0c49c", 265, 19, 4, 4); R("#e0c49c", 271, 26, 3, 3);
    for (let i = 0; i < 9; i++) R("#3b2a58", i * 40 - 12, 108 - (i * 7 % 4) * 9, 44, 60);
    ship(112, 92, false, 0); const f = calm.matches ? 1 : t; for (let i = 0; i < 6; i++) { const k = (f * .35 + i / 6) % 1; c.globalAlpha = .6 * (1 - k); R("#cfc4dc", 122 + i % 3 * 4 + k * 26, 88 - k * 70, 8 + k * 14, 7 + k * 10); } c.globalAlpha = 1;
    R("#8a5c6e", 0, 126, W, 54); R("#9d6c7c", 0, 126, W, 4); R("#744a60", 100, 124, 112, 9); for (let i = 0; i < 26; i++) R(i % 3 ? "#744a60" : "#b18392", (i * 53) % W, 136 + i * 17 % 40, 9, 3); for (const [x, y] of [[60, 126], [236, 128], [90, 150]]) R("#46539b", x, y, 12, 8);
  }
  const BG = {
    cabin, crash,
    wake: t => { crash(t); const open = calm.matches ? 1 : Math.min(1, Math.max(.06 + Math.abs(Math.sin(t * 2)) * .16, (t - 2) / 1.5)), h = 90 * (1 - open); R("#050716", 0, 0, W, h); R("#050716", 0, H - h, W, h); },
    drift: t => { sky(t); fog(t, .6, 40); ship(112, 66, false, t); fog(t * 1.4, 1.2, 82); },
    bridge: t => bridge(t, false), bridgeOn: t => bridge(t, true), engine: t => engine(t, false), engineOn: t => engine(t, true), tower: t => tower(t, false), towerOn: t => tower(t, true),
    signal: t => { bridge(t, false); c.globalAlpha = .35 + Math.sin(t * 6) * .15; R("#7d4bd8", 0, 0, W, H); c.globalAlpha = .4; for (let y = Math.floor(t * 20) % 7; y < H; y += 7) R("#0b0a26", 0, y, W, 2); c.globalAlpha = 1; dots("#e9e2ff", x => [x, 58 + Math.sin(x * .13 + t * 7) * 14 * Math.sin(x * .02)], 60, 260, 2, 2); },
    dome: t => graph(t, 0), curveOld: t => graph(t, 1), curveNew: t => graph(t, 2), deck, triangle, archive: t => archive(t, 0), scatter: t => archive(t, 1), core,
    // ほかの科目のエンディング: 星まつり、星の門、未来の町
    fest: t => { sky(t, ["#14103c", "#2a1a5c", "#4a2a72", "#7d3f7c"]); for (let k = 0; k < 4; k++) { const q = calm.matches ? .6 : (t * .45 + k * .27) % 1, x = 50 + k * 74, y = 44 + k % 2 * 24; c.globalAlpha = 1 - q; for (let a = 0; a < 6.28; a += .26) R(["#ffd36d", "#ff8fa8", "#8fe8ff", "#a9f0b8"][k], x + Math.cos(a) * q * 34, y + Math.sin(a) * q * 34, 3, 3); c.globalAlpha = 1; } R("#2c1d48", 0, 138, W, 42); R("#8a3040", 142, 84, 5, 56); R("#8a3040", 174, 84, 5, 56); R("#e0564f", 132, 78, 57, 7); R("#ffd36d", 140, 68, 41, 10); R("#f4ead8", 136, 108, 49, 5); for (let i = 0; i < 17; i++) { const x = i * 20, y = 100 + Math.sin(i * 1.05) * 6 + Math.abs(i - 8) * 1.5; R("#5a3d5e", x, y - 5, 20, 1); R("#ff7d5e", x + 6, y - 4, 8, 10); R(Math.floor(t * 2 + i) % 6 ? "#ffe27a" : "#fff6d6", x + 8, y - 1, 4, 5); } for (let i = 0; i < 22; i++) R(["#6f63c9", "#e8743b", "#3f9e98", "#d8495a"][i % 4], i * 15 + 2, 150 + i % 3 * 8 - (Math.floor(t * 4 + i) % 2), 7, 9); },
    stargate: t => { sky(t, ["#050716", "#0b0f30", "#141a4a", "#1f2a66"]); for (let k = 7; k > 0; k--) { c.globalAlpha = .13; for (let a = 0; a < 6.28; a += .05) R(k % 2 ? "#6de2ff" : "#b99cff", 200 + Math.cos(a + t * .3 * k) * k * 9, 82 + Math.sin(a + t * .3 * k) * k * 9, 5, 5); } c.globalAlpha = 1; for (let a = 0; a < 6.28; a += .035) R(Math.floor(a * 5) % 2 ? "#ffd36d" : "#aeb6de", 198 + Math.cos(a) * 68, 80 + Math.sin(a) * 68, 6, 6); R("#ffffff", 194, 76, 13, 13); ship(Math.min(96, 8 + (calm.matches ? 9 : t) * 12), 64, true, t); },
    town: t => { sky(t, ["#24407a", "#4f78b0", "#9dbcd8", "#fbd9b0"]); R("#ffe9a8", 246, 70, 26, 26); [[14, 46], [48, 70], [84, 38], [118, 86], [156, 58], [192, 76], [230, 44], [268, 64], [298, 40]].forEach(([x, h], i) => { R(["#5b7fb8", "#7d9cd0", "#6a8fc4"][i % 3], x - 14, 146 - h, 30, h); for (let y = 6; y < h - 4; y += 9) for (let k = 0; k < 3; k++) R((Math.floor(t) + i * 3 + y + k) % 4 ? "#ffe9a8" : "#3f5c90", x - 10 + k * 8, 146 - h + y, 5, 5); }); R("#6fae78", 0, 142, W, 38); R("#8fcb90", 0, 142, W, 4); for (let i = 0; i < 9; i++) { R("#6b4a36", i * 38 + 10, 150, 3, 9); R("#3f8f5e", i * 38 + 5, 140 + i % 2 * 3, 13, 12); } R("#7e86a3", 0, 163, W, 9); for (let i = 0; i < 8; i++) R("#ffffff", (i * 44 + t * 30) % (W + 20) - 14, 167, 14, 2); },
    clear: t => { sky(t, ["#1b2a6b", "#3f4f9f", "#8a72b8", "#f0a68c"]); lighthouse(216, 54, t); R("#2a2a5e", 190, 76, 56, 6); R("#3d3c78", 198, 82, 40, 5); ship(Math.min(92, 10 + (calm.matches ? 9 : t) * 11), 62, true, t); fog(t * 2, Math.max(0, 1.2 - (calm.matches ? 9 : t) * .22), 70); }
  };

  PLANETS.forEach((p, ci) => { BG["star" + ci] = t => Field.starmap(c, t, ci, planetsOf(courseOf(ci)), chapterDone, false, courseOf(ci)); BG["arrive" + ci] = t => Field.arrive(c, ci, t); BG["land" + ci] = t => Field.planet(c, ci, t, doneFlags(ci)); p.missions.forEach((_, li) => { BG[`job${ci}-${li}`] = (t, fx) => fx?.study ? Field.board(c) : Field.job(c, ci, li, t, fx); }); });

  let box = null;
  /* id は SCENES の名前か、同じ形の場面そのもの(任務は app.js が組み立てる)。quit があると、途中でやめるボタンが出て、「とばす」は次の問題まで進む。
     場面の中には、セリフと入力のほかに { head: 上の見出し }、{ fig: [章, 任務] または null }、{ mark: 目印, do: 処理 }、{ card: 公式ヒントで先に開くカード }、{ more: 続きの会話を返す関数 }、{ work: 3段階の問題 } を置ける。hint: "章-任務" があると、「公式ヒント」のボタンが出る */
  function play(id) {
    if (box) return Promise.resolve();
    const def = typeof id === "string" ? SCENES[id] : id;
    return new Promise(resolve => {
      const back = document.activeElement;
      box = document.createElement("dialog"); box.className = `scene${def.quit ? " mission" : ""}${def.drill ? " drill" : ""}`; box.setAttribute("aria-label", def.title);
      box.innerHTML = `<div class="scene-frame"><div class="scene-head"><span>${def.title}</span>${def.quit ? `<button class="scene-quit" type="button">${def.quit}</button>` : ""}${def.hint ? Formula.button(def.hint).replace("hint-btn", "hint-btn scene-hint") : ""}${Sound.buttons()}<button class="scene-skip" type="button">${def.quit ? "会話をとばす" : "とばす"}</button></div><div class="scene-stage"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas><img class="scene-actor left" alt="" hidden><img class="scene-actor right" alt="" hidden><div class="scene-fig" hidden></div></div><div class="scene-box"><img class="scene-face" alt="" hidden><b class="scene-name"></b><p class="scene-text" aria-hidden="true"></p><p class="scene-live" aria-live="polite"></p><div class="scene-choice"></div><button class="scene-next" type="button">つぎへ ▼</button></div></div>`;
      document.body.append(box); box.showModal();
      const q = s => box.querySelector(s), ctx = q("canvas").getContext("2d"), next = q(".scene-next");
      let queue = def.steps.flatMap(s => s.lines.map((l, i) => i ? { l } : { l, bg: s.bg })), bg = def.steps[0].bg, t0 = performance.now(), timer = 0, full = "", raf = 0, last = -1; const fx = { step: 0, at: -9e9, bad: -9e9 };
      Sound.scene(bg);
      const frame = now => { raf = requestAnimationFrame(frame); if (now - last < (calm.matches ? 500 : 50)) return; last = now; c = ctx; BG[bg](calm.matches ? 1.5 : (now - t0) / 1000, { study: fx.study, step: fx.step, s: calm.matches ? 9 : (now - fx.at) / 1000, bad: calm.matches ? 9 : (now - fx.bad) / 1000 }); };
      raf = requestAnimationFrame(frame);
      const end = how => { cancelAnimationFrame(raf); clearInterval(timer); box.close(); box.remove(); box = null; Sound.scene(null); if (back && back.isConnected) back.focus({ preventScroll: true }); resolve(how); };
      // 選択肢を出して、選ばれた番号を then に渡す
      const choose = (labels, then, cls = "") => {
        clearInterval(timer); timer = 0; next.hidden = true; const slot = q(".scene-choice"); slot.className = "scene-choice " + cls;
        slot.innerHTML = labels.map((o, i) => `<button type="button" data-pick="${i}">${rich(say(o))}</button>`).join(""); slot.querySelector("button").focus({ preventScroll: true });
        slot.onclick = e => { const b = e.target.closest("[data-pick]"); if (!b) return; e.stopPropagation(); slot.innerHTML = ""; slot.onclick = null; next.hidden = false; next.focus({ preventScroll: true }); then(Number(b.dataset.pick)); show(); };
      };
      // 会話ではない項目(見出し、図、処理)を行う
      const run = l => {
        if (l.head) q(".scene-head span").textContent = l.head;
        if (l.fig !== undefined) { const f = q(".scene-fig"); f.hidden = !l.fig; f.classList.remove("chalk"); f.innerHTML = l.fig ? Fig.html(...l.fig) : ""; box.classList.toggle("has-fig", !!l.fig); }
        if (l.do) l.do(fx);
        if (l.card !== undefined && q(".scene-hint")) q(".scene-hint").dataset.card = l.card; // 公式ヒントで、先に開くカード(formulas.js)
      };
      const show = () => {
        while (queue.length && (queue[0].l.head || queue[0].l.fig !== undefined || queue[0].l.mark || queue[0].l.more || queue[0].l.card !== undefined)) { const l = queue.shift().l; if (l.more) queue = l.more().map(x => ({ l: x })).concat(queue); else run(l); }
        const item = queue.shift(); if (!item) return end();
        q(".scene-box").classList.remove("asking");
        if (item.bg && item.bg !== bg) { bg = item.bg; Sound.scene(bg); t0 = performance.now(); box.querySelectorAll(".scene-actor").forEach(a => a.hidden = true); }
        if (item.l.input) {
          clearInterval(timer); timer = 0; next.hidden = true; q(".scene-box").classList.add("asking"); const slot = q(".scene-choice"), isName = item.l.input === "name";
          const pick = v => { setPlayer(isName ? { name: v } : { body: v }); slot.innerHTML = ""; slot.onclick = null; next.hidden = false; next.focus(); show(); };
          if (isName) {
            slot.innerHTML = `<form class="name-form"><label>主人公の名前（8文字まで）<input name="n" maxlength="16" autocomplete="off" placeholder="アオ"></label><button>この名前にする</button></form>`;
            const f = slot.firstChild; if (state.player) f.n.value = CAST.ao.name; f.n.focus(); f.addEventListener("submit", e => { e.preventDefault(); pick(f.n.value); });
          } else {
            slot.innerHTML = bodyButtons(); slot.querySelector("button").focus();
            slot.onclick = e => { const b = e.target.closest("[data-body]"); if (b) { e.stopPropagation(); pick(b.dataset.body); } };
          }
          return;
        }
        if (item.l.work) { // 3段階の問題(drill.js)。解き終わると、続きの会話を受けとる
          clearInterval(timer); timer = 0; next.hidden = true; const slot = q(".scene-choice"), frame = q(".scene-box");
          frame.classList.add("asking"); frame.classList.remove("narration"); frame.style.setProperty("--who", "#ffd36d"); q(".scene-face").hidden = true; q(".scene-text").style.minHeight = "";
          box.querySelectorAll(".scene-actor").forEach(a => a.classList.add("on")); q(".scene-name").textContent = "問題";
          return item.l.work({ box, slot, text: q(".scene-text"), live: q(".scene-live"), fx }, lines => { slot.className = "scene-choice"; slot.innerHTML = ""; slot.onclick = slot.onpointerdown = null; next.hidden = false; next.focus({ preventScroll: true }); queue = lines.map(l => ({ l })).concat(queue); show(); });
        }
        if (item.l.ask) { // 会話の途中の問題。まちがえたら、会話のあとにもう一度きく。ok と ng は、選んだ番号とまちがえた回数を受けとる関数でもよい
          const [ask, opts, right] = item.l.ask, lines = (x, i) => typeof x === "function" ? x(i, item.l.miss) : x;
          q(".scene-box").classList.add("asking"); q(".scene-box").classList.remove("narration"); q(".scene-box").style.setProperty("--who", "#ffd36d");
          box.querySelectorAll(".scene-actor").forEach(a => a.classList.add("on")); q(".scene-face").hidden = true;
          q(".scene-name").textContent = "問題"; q(".scene-text").style.minHeight = ""; q(".scene-text").innerHTML = rich(ask); q(".scene-live").textContent = "問題。" + plain(ask);
          choose(opts, i => {
            const ok = i === right; Sound.se(ok ? "ok" : "ng"); if (ok) { fx.step++; fx.at = performance.now(); } else { fx.bad = performance.now(); item.l.miss = (item.l.miss || 0) + 1; }
            queue = (ok ? lines(item.l.ok, i) : [...lines(item.l.ng, i), item.l]).map(l => ({ l })).concat(queue); if (item.l.pick) item.l.pick(i, box);
          }, opts.length > 3 ? (opts.some(o => [...o.replace(/[\^_]\{([^}]*)\}/g, "$1")].length > 11) ? "four long" : "four") : "");
          return;
        }
        if (item.l.choice) return choose(item.l.choice.map(o => o[0]), i => { const [, lines, mark] = item.l.choice[i]; if (mark) queue = queue.slice(queue.findIndex(x => x.l.mark === mark)); queue = lines.map(l => ({ l })).concat(queue); });
        const [who, raw, face] = item.l, cast = CAST[who], s = say(raw), cut = atoms(s); full = cut.join("");
        q(".scene-name").textContent = cast ? cast.name : ""; q(".scene-box").classList.toggle("narration", !cast); q(".scene-box").style.setProperty("--who", cast ? cast.color : "#eaf3ff");
        box.querySelectorAll(".scene-actor").forEach(a => a.classList.remove("on"));
        if (cast) { const a = q(who === "ao" || who === "sigma" ? ".left" : ".right"); a.src = faceSrc(who, face); a.classList.toggle("full", !!cast.full); a.hidden = false; a.classList.add("on"); }
        q(".scene-face").hidden = !cast; if (cast) q(".scene-face").src = iconSrc(who, face);
        q(".scene-live").textContent = (cast ? cast.name + "。" : "") + plain(s);
        const el = q(".scene-text"); clearInterval(timer); timer = 0; el.style.minHeight = ""; el.innerHTML = full; el.style.minHeight = el.offsetHeight + "px"; // 文字を送る間に箱の高さが変わらないようにする
        if (calm.matches) return;
        let n = 0; el.textContent = ""; timer = setInterval(() => { el.innerHTML = cut.slice(0, ++n).join(""); if (n >= cut.length) { clearInterval(timer); timer = 0; } }, 28);
      };
      const advance = () => { if (next.hidden) return; Sound.se("next"); if (timer) { clearInterval(timer); timer = 0; q(".scene-text").innerHTML = full; } else show(); };
      q(".scene-frame").addEventListener("click", e => { if (!e.target.closest(".scene-skip, .scene-quit, .scene-choice, .hint-btn")) advance(); });
      const skip = () => {
        if (q(".name-form") || q("[data-body]") || (def.quit && (q("[data-pick]") || q(".work")))) return;
        const k = queue.findIndex(i => i.l.input || (def.quit && (i.l.ask || i.l.choice || i.l.work)));
        if (def.quit) { queue = (k < 0 ? queue : queue.slice(0, k)).filter(i => !Array.isArray(i.l)).concat(k < 0 ? [] : queue.slice(k)); return show(); } // 任務では、次の問題まで進む
        if (k < 0) return end("skip"); queue = queue.slice(Math.max(0, k - 1)); bg = "wake"; Sound.scene(bg); t0 = performance.now() - 5000; show(); // 名前と見た目の入力だけは飛ばさない
      };
      if (def.quit) q(".scene-quit").addEventListener("click", () => end("quit"));
      q(".scene-skip").addEventListener("click", skip); box.addEventListener("cancel", e => { e.preventDefault(); skip(); });
      show(); next.focus();
    });
  }
  function still(canvas, id) { c = canvas.getContext("2d"); BG[SCENES[id].steps[0].bg](1.5); }
  return { play, still };
})();
// 表情の切り替えで画像がちらつかないよう、先に読み込んでおく
Object.entries(CAST).forEach(([id, p]) => Object.keys(p.faces).forEach(f => { new Image().src = faceSrc(id, f); }));
["ship-s", "ship-m"].forEach(sprite);
