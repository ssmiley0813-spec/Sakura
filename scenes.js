/* 会話シーンの再生と背景のドット絵。セリフは scenario.js、画面の本体は app.js にあります。 */
const safe = s => s.replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
// 問題とセリフの文字。x^{2} は上付き、a_{n} は下付き、$...$ は数式(math.js)にする
const atoms = s => (s.match(/\$[^$]+\$|[\^_]\{[^}]*\}|[^]/gu) || []).map(a => a[0] === "$" && a.length > 2 ? MathText.html(a) : a[1] === "{" && a.length > 2 ? (t => `<${t}>${safe(a.slice(2, -1))}</${t}>`)(a[0] === "^" ? "sup" : "sub") : safe(a));
const rich = s => atoms(s).join("");
const plain = s => (s.includes("$") ? MathText.read(s) : s).replace(/_\{([^}]*)\}/g, "$1").replace(/\^\{([^}]*)\}/g, "の$1乗");
const imgSrc = name => `assets/${name}.png?v=k1225p`;
const faceSrc = who => who[0] === "!" ? Boss.src(who.slice(1)) : who[0] === "@" ? Folk.src(who.slice(1)) : imgSrc(artOf(who) + (/^(mio|shin)$/.test(who) ? "-l" : "")); // 立ち絵。左の人は右を、右の人(リツ、シン、町の人)は左を向いて、向かい合う
const iconSrc = who => who[0] === "!" ? Boss.src(who.slice(1), true) : who[0] === "@" ? Folk.src(who.slice(1), true) : imgSrc(artOf(who) + "-face");          // 会話の横に出す顔
const EMOTE = { smile: "♪", shock: "！", serious: "…" }; // 表情のしるし
const emote = face => EMOTE[face] ? `<i class="emote ${face}" aria-hidden="true">${EMOTE[face]}</i>` : "";
const sprites = {}; // キャンバスに描く小さな絵
const sprite = name => { if (!sprites[name]) { sprites[name] = new Image(); sprites[name].src = imgSrc(name); } return sprites[name]; };
const heroSprite = () => `${era}-${CAST.ao.art}-s`; // 「いまここ」の目印
function talkRow([who, text, face]) {
  const p = whoIs(who); return `<div class="talk-row"><span class="talk-face"><img src="${iconSrc(who)}" alt="">${emote(face)}</span><div style="--who:${p.color}"><b>${safe(p.name)}</b><p>${safe(say(text))}</p></div></div>`;
}

/* 町の人の絵。名前から髪形や服の色を決めて、40×72 のドット絵にする。名前のことば(おじいさん、少年など)で年ごろも変わる */
const Folk = (() => {
  let url = "";
  function radio() {
    const cv = document.createElement("canvas"); cv.width = 40; cv.height = 40; const g = cv.getContext("2d"), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    R("#2b2140", 4, 11, 32, 24); R("#8a5632", 5, 12, 30, 22); R("#b5794a", 7, 14, 26, 18); R("#4a2f22", 9, 16, 12, 14); for (let y = 17; y < 30; y += 3) R("#d9a066", 10, y, 10, 1); R("#ffe9a8", 23, 17, 8, 5); R("#d9574f", 26, 17, 1, 5); R("#f4ead8", 23, 25, 3, 3); R("#f4ead8", 28, 25, 3, 3); for (let k = 0; k < 9; k++) R("#5b6387", 26 + Math.round(k * .6), 11 - k, 1, 1);
    return cv.toDataURL();
  }
  return { src: (name, face) => /ラジオ/.test(name) ? url ||= radio() : imgSrc(`${Mobs.id(name)}${face ? "-face" : "-l"}`), radio: name => /ラジオ/.test(name) };
})();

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
  const put = (name, x, y, w) => { const im = sprite(name); if (im.width) { const k = (w || im.width) / im.width; c.drawImage(im, Math.round(x), Math.round(y), Math.round(im.width * k), Math.round(im.height * k)); } };
  const party = (x, y, t, gap = 20) => [["mio", -1.6], ["ao", -.5], ["shin", .5], ["roku", 1.5]].forEach(([who, k], i) => { const im = sprite(artOf(who) + "-s"); put(artOf(who) + "-s", x + k * gap - 7, y - (im.height || 28) - (Math.floor(t * 3 + i) % 4 ? 0 : 1)); });
  const lights = (n, y0, t) => { for (let i = 0; i < n; i++) { const x = (i * 41 + 9) % W, y = y0 + i * 13 % 16; R("#4a4a86", x - 7, y - 6, 15, 10); R("#7a4a78", x - 6, y - 10, 13, 2); R("#7a4a78", x - 8, y - 8, 17, 3); R((Math.floor(t * .5) + i) % 9 ? "#ffd98a" : "#6b5a7a", x - 4, y - 4, 3, 4); R("#ffd98a", x + 2, y - 4, 3, 4); } };
  const hills = (col, y, amp, ph = 0) => { for (let x = 0; x < W; x += 2) { const h = Math.sin(x * .017 + ph) * amp + Math.sin(x * .041 + ph * 2) * amp * .4; R(col, x, y - h, 2, H); } };
  function stuckStar(x, y, r, t) { c.globalAlpha = .18; for (let k = 3; k > 0; k--) for (let a = 0; a < 6.28; a += .16) R("#b07cff", x + Math.cos(a) * (r + k * 5 + Math.sin(t * 2) * 2), y + Math.sin(a) * (r + k * 5 + Math.sin(t * 2) * 2), 3, 3); c.globalAlpha = 1; for (let d = -r; d <= r; d++) { const q = Math.floor(Math.sqrt(r * r - d * d)); R("#6a3fb0", x - q, y + d, q * 2 + 1, 1); R("#b58aff", x - q, y + d, q * .8, 1); } R("#f4e6ff", x - r * .4, y - r * .5, 2, 2); const b = Math.floor(t * 2) % 3; if (b) { R("#fff", x - r - 6, y, 4, 1); R("#fff", x + r + 3, y, 4, 1); R("#fff", x, y - r - 6, 1, 4); } }
  function treeHouse(x, y, lit, t, k = 1) { // 裏山の大きな木と、秘密基地
    R("#3f2a28", x - 9 * k, y - 60 * k, 18 * k, 62 * k); R("#5f4236", x - 9 * k, y - 60 * k, 5 * k, 62 * k); R("#3f2a28", x - 16 * k, y - 4 * k, 32 * k, 6 * k);
    [[0, -92, 40], [-30, -74, 28], [30, -76, 28], [-14, -104, 26], [18, -102, 24]].forEach(([a, b, r], i) => { for (let d = -r; d <= r; d += 2) { const q = Math.sqrt(r * r - d * d); R(lit ? ["#2f7d4f", "#2a7048", "#34885a"][i % 3] : ["#1f4a44", "#1b403f", "#235249"][i % 3], x + (a - q) * k, y + (b + d) * k, q * 2 * k, 2 * k + 1); } });
    R("#6b4530", x - 34 * k, y - 48 * k, 68 * k, 5 * k); R("#8a5a3c", x - 25 * k, y - 80 * k, 50 * k, 33 * k); for (let i = 0; i < 5; i++) R("#70472f", x - 25 * k, y - (76 - i * 7) * k, 50 * k, 1); for (let i = 0; i < 9; i++) R("#c9574a", x - (30 - i * 2) * k, y - (80 + i * 1.8) * k, (60 - i * 4) * k, 2 * k + 1); R("#3a2a30", x - 4 * k, y - 68 * k, 11 * k, 20 * k); R(lit ? "#ffe08a" : "#2b3558", x - 19 * k, y - 71 * k, 11 * k, 10 * k); R("#5a3a2a", x - 14 * k, y - 71 * k, 1, 10 * k); R(lit ? "#ffe08a" : "#2b3558", x + 12 * k, y - 71 * k, 9 * k, 10 * k);
    for (let i = 0; i < 8; i++) R("#c9a06a", x + 14 * k, y - (43 - i * 6) * k, 10 * k, 2); R("#a57c4a", x + 13 * k, y - 44 * k, 2, 46 * k); R("#a57c4a", x + 24 * k, y - 44 * k, 2, 46 * k); R("#2b2140", x + 21 * k, y - 112 * k, 1, 20 * k); R(Math.floor(t * 2) % 2 ? "#ffd36d" : "#d9574f", x + 20 * k, y - 114 * k, 3, 3);
  }
  function balloon(x, y, t) { y += Math.sin(t * 1.2) * 3; for (let d = -20; d <= 20; d++) { const q = d < 8 ? Math.sqrt(400 - d * d) : 18.3 - (d - 8) * 1.05; for (let k = 0; k < 6; k++) R(k % 2 ? "#fff3d8" : "#e0564f", x - q + q * k / 3, y + d, q / 3 + 1, 1); } R("#c9a06a", x - 6, y + 21, 1, 9); R("#c9a06a", x + 6, y + 21, 1, 9); R("#6b4530", x - 10, y + 30, 21, 11); R("#a4663c", x - 10, y + 30, 21, 3); }
  function room(wall, dark, line) { R(wall, 0, 0, W, H); for (let x = 0; x < W; x += 40) R(dark, x, 0, 2, 132); R(dark, 0, 40, W, 2); R(line, 0, 130, W, 3); R(dark, 0, 133, W, 47); for (let x = -20; x < W; x += 34) R(wall, x, 146, 20, 3); }
  function panel(x, y, w, h, col = "#0a1230") { R("#6a73ad", x - 3, y - 3, w + 6, h + 6); R(col, x, y, w, h); }
  function bridge(t, on) { // 秘密基地の中。on は夜でなく、明かりのついた朝
    R("#9a6b45", 0, 0, W, H); for (let y = 0; y < 132; y += 15) { R("#83583a", 0, y, W, 1); for (let x = (y * 7) % 60; x < W; x += 74) R("#83583a", x, y, 1, 15); }
    R("#5f3f2c", 0, 130, W, 50); for (let y = 134; y < H; y += 10) R("#6f4b34", 0, y, W, 7);
    R("#5a3a2a", 108, 14, 104, 72); c.save(); c.beginPath(); c.rect(113, 19, 94, 62); c.clip(); if (on) { ["#8fd0f0", "#b4e2f2", "#dcf2ee"].forEach((k, i) => R(k, 108, 14 + i * 24, 104, 24)); R("#fff", 122 + (t * 3) % 60, 30, 20, 5); } else sky(t); for (let x = 108; x < 212; x += 2) R(on ? "#6fae78" : "#1c2f4a", x, 66 - Math.sin(x * .06) * 6, 2, 30); [[126, 68], [150, 72], [178, 67]].forEach(([x, y]) => { R(on ? "#e0564f" : "#3a2a55", x - 1, y - 3, 13, 3); R(on ? "#f4ead8" : "#2a2145", x, y, 11, 7); R("#ffd98a", x + 4, y + 2, 3, 3); }); c.restore(); R("#5a3a2a", 158, 14, 4, 72); R("#5a3a2a", 108, 48, 104, 3);
    // ポスター、棚、机、ラジオ、ランプ
    R("#f4ead8", 22, 22, 58, 42); R("#8fc48a", 25, 25, 52, 36); R("#6db7e0", 58, 25, 19, 20); [[30, 52], [42, 38], [54, 50], [66, 40]].forEach(([x, y], i) => { R("#d9574f", x, y, 4, 4); if (i) R("#fff6d6", x - 6, y + 2, 4, 1); });
    R("#6b4530", 240, 34, 62, 4); R("#6b4530", 240, 62, 62, 4); [["#d9574f", 9, 18], ["#3f8fc4", 7, 21], ["#ffd36d", 8, 16], ["#4fa06a", 9, 20], ["#8a6cc0", 6, 18]].reduce((x, [k, w, h]) => (R(k, x, 34 - h, w, h), x + w + 1), 244); R("#c7cde4", 246, 48, 15, 14); R("#ffb27d", 270, 52, 12, 10); R("#4fa06a", 288, 45, 6, 10); R("#c8683a", 286, 55, 10, 7);
    R("#4a3022", 92, 108, 136, 32); R("#b5794a", 88, 104, 144, 7); R("#8a5a3c", 96, 111, 128, 26); R("#6b4530", 158, 111, 2, 26); R("#7a3f34", 178, 86, 34, 18); R("#a5574a", 180, 88, 30, 14); R("#3a2a30", 182, 90, 13, 10); R(on ? "#ffe9a8" : "#ff9f6a", 198, 91, 9, 4); R("#2b2140", 208, 72, 1, 14); R("#f4ead8", 104, 100, 34, 4); R("#8fd0f0", 110, 99, 14, 3);
    if (!on) { c.globalAlpha = .34; R("#141038", 0, 0, W, H); c.globalAlpha = .16; for (let k = 4; k > 0; k--) { const r = k * 22; for (let d = -r; d < r; d += 2) { const q = Math.sqrt(r * r - d * d); R("#ffd98a", 146 - q, 92 + d, q * 2, 2); } } c.globalAlpha = 1; } R("#d9b04a", 142, 98, 10, 6); R(Math.floor(t * 7) % 2 ? "#fff0b0" : "#ffd36d", 144, 88, 6, 10);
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
    R("#d9cfb8", 0, 0, W, H); R("#6b4a30", 80, 4, 160, 128); R("#8d6442", 82, 6, 156, 124); R("#1f4a3d", 88, 10, 144, 116); R("#a98c6a", 0, 150, W, 30); R("#8f7354", 0, 150, W, 2); const ox = 94, oy = 88, u = 22, v = 14, X = x => ox + x * u, Y = y => oy - y * v;
    for (let x = 0; x <= 6; x++) R("#2d6352", X(x), 12, 1, 112); for (let y = -2; y <= 5; y++) R("#2d6352", 90, Y(y), 140, 1);
    if (mode) { c.globalAlpha = .45; R("#8a5c3a", 90, oy + 1, 140, 36); c.globalAlpha = 1; } R("#a9c4ee", 90, oy, 140, 1);
    const cv = (q, col, gap) => dots(col, x => [X(x), Y((x - 3) ** 2 + q)], q < 0 ? .55 : .9, q < 0 ? 5.45 : 5.1, 2, gap);
    if (!mode) { dots("#6de2ff", x => [X(x), Y((x - 3) ** 2 - 2)], .55, .55 + (calm.matches ? 2 : (t * .7) % 5), 2, .03);  return; }
    cv(-2, "#ff7d8e", mode === 2 ? .14 : .03); R("#ff7d8e", X(3) - 2, Y(-2) - 2, 6, 6); text("#ffc2ca", "(3, −2)", X(3) + 8, Y(-2) + 6, 9); text("#ffd9b8", "地面 y＝0", 92, oy + 11, 9);
    if (mode === 2) { cv(1, "#71edb5", .03); R("#71edb5", X(3) - 2, Y(1) - 2, 6, 6); text("#b9ffdf", "(3, 1)", X(3) - 12, Y(1) - 7, 9); }
  }
  function lighthouse(x, y, t) { R("#0a0e2c", x - 5, y - 2, 13, 26); R("#e8ecff", x - 3, y, 9, 22); R("#ff7d8e", x - 3, y + 6, 9, 4); R("#ff7d8e", x - 3, y + 15, 9, 4); R("#ffd36d", x - 2, y - 7, 7, 6); c.globalAlpha = .35 + Math.sin(t * 3) * .2; R("#fff0b0", x - 24, y - 5, 50, 2); c.globalAlpha = 1; }
  function triangle(t) {
    ["#2f6fa0", "#2b6797", "#275f8d", "#235682"].forEach((k, i) => R(k, 0, i * 45, W, 45)); for (let i = 0; i < 60; i++) R("#4f8fbc", (i * 97 + 13 + Math.sin(t + i) * 3 + W) % W, (i * 53 + i % 7 * 19) % H, 6, 1); R("#d9c48f", 0, 118, 190, 62); R("#7fb06a", 0, 124, 184, 56); const A = [104, 118], B = [158, 118]; // AB=54px → 角A=45°, 角B=105°, 角C=30°
    const AC = 54 * Math.sin(105 * Math.PI / 180) / Math.sin(Math.PI / 6), C = [A[0] + AC * Math.SQRT1_2, A[1] - AC * Math.SQRT1_2];
    seg("#6de2ff", ...A, ...B); seg("#5d79b8", ...A, ...C, 1, 4); seg("#ffd36d", ...B, ...C); [A, B].forEach(p => R("#ffffff", p[0] - 2, p[1] - 2, 6, 6));
    R("#8a8578", C[0] - 16, C[1] + 12, 36, 10); R("#a39d8d", C[0] - 12, C[1] + 9, 28, 6); lighthouse(C[0], C[1] - 6, t); text("#ffffff", "A", A[0] - 14, 124, 11); text("#ffffff", "B", B[0] + 8, 126, 11); text("#ffffff", "C", C[0] + 12, C[1] + 14, 11);
    text("#234a2e", "100m", 118, 132, 9); text("#a8eaff", "45°", 118, 113, 8); text("#a8eaff", "105°", 139, 110, 8); text("#ffe7a8", "100√2 m", 190, 86, 10); text("#a8eaff", "30°", C[0] - 22, C[1] + 26, 8);
  }
  function archive(t, sc) {
    room("#1c3047", "#122236", "#5d9a9c"); for (const x of [8, 272]) for (let y = 14; y < 120; y += 22) { R("#0c1828", x, y, 40, 18); for (let i = 0; i < 6; i++) R(["#6de2ff", "#a58bff", "#71edb5", "#ffd36d"][(i + y) % 4], x + 3 + i * 6, y + 4 + (i % 2) * 2, 4, 14 - (i % 2) * 2); }
    panel(66, 14, 188, 108, "#081a2a"); R("#4f7f91", 80, 106, 160, 1); R("#4f7f91", 80, 24, 1, 82);
    if (sc) { for (let i = 0; i < 26; i++) R("#ffd36d", 86 + i * 5.6, 98 - i * 2.5 + ((i * 37) % 23) - 11, 3, 3); text("#a9c9d4", "夜空の明るさ", 84, 26, 8); text("#a9c9d4", "「なぜ」の数", 194, 118, 8); }
    else [8, 15, 27, 22, 12, 6].forEach((v, i) => { const h = v * 2.5 * (calm.matches ? 1 : Math.min(1, t / 1.2)); R(i === 2 ? "#ffd36d" : "#6de2ff", 88 + i * 24, 106 - h, 22, h); });
  }
  function core(t) { // ナゼナシとの対決
    R("#120824", 0, 0, W, H); for (let k = 9; k > 0; k--) { c.globalAlpha = .1; const r = k * 21 + Math.sin(t * 1.5 + k) * 4; for (let d = -r; d < r; d += 3) { const q = Math.sqrt(r * r - d * d); R(k % 2 ? "#7a3fc0" : "#c05aa8", 160 - q * 1.3 + Math.sin(d * .06 + t * 2) * 5, 78 + d * .8, q * 2.6, 3); } } c.globalAlpha = 1;
    put("nazenashi-m", 112 + Math.sin(t * .8) * 4, 22 + Math.sin(t * 1.4) * 5); for (let k = 0; k < 5; k++) { const a = t * .6 + k * Math.PI * .4, x = 160 + Math.cos(a) * 100, y = 82 + Math.sin(a) * 40; shard(x, y, k); }
  }
  // 再襲来(raid.js)。町の空が、むらさき色になる。step 4=追いはらった、5=行ってしまった。s はそれからの秒数
  function raid(ci, t, { study, step, s } = {}) {
    if (study) return Field.board(c); Field.planet(c, ci, t, doneFlags(ci), Crown.rank(ci)); const go = step > 3 ? Math.min(1, s / 1.8) : 0;
    c.globalAlpha = .5 * (1 - go); R("#2a1050", 0, 0, W, H); for (let k = 0; k < 6; k++) { c.globalAlpha = .13 * (1 - go); for (let x = 0; x < W; x += 3) R("#c98aff", x, 12 + k * 20 + Math.sin(x * .04 + t * 2 + k) * 7, 3, 4); } c.globalAlpha = 1;
    if (go < 1) put("nazenashi-m", 112 + Math.sin(t) * 5 + go * go * 190, 14 + Math.sin(t * 1.7) * 5 - go * 130);
    if (step === 4) for (let i = 0; i < 18; i++) R(["#ffd36d", "#ff9bab", "#8fe8ff"][i % 3], (i * 47 + Math.sin(t * 2 + i) * 6 + W) % W, (i * 31 + t * 26) % H, 3, 3);
  }
  // ボス戦(boss.js)の背景。ゆらゆらゆれる、町の色の模様。手下の絵は boss.js が上に重ねるので、物語を読む画面(fx なし)のときだけ、ここでかく
  function boss(ci, t, fx) {
    if (fx?.study) return Field.board(c); const [a, b, e] = BOSSES[ci].cols, kind = ci % 4; R(a, 0, 0, W, H);
    for (let y = 0; y < H; y += 3) {
      const s = Math.sin(y * .045 + t * 1.1) * 22 + Math.sin(y * .1 - t * .7) * 7, n = Math.floor((y + Math.sin(t * .8) * 9 + 40) / 20);
      for (let i = -2; i < 9; i++) { const x = i * 44 + s + (kind === 1 ? y * .7 % 44 : n % 2 * (kind === 3 ? 0 : 22)); c.globalAlpha = .62; if (kind !== 2 || (n + i) % 3) R(b, x, y, 22, 3); c.globalAlpha = .3; R(e, x + (kind === 2 ? 9 : 20), y, 3, 3); }
    }
    c.globalAlpha = .45; for (let y = 0; y < H; y += 3) { const w = 34 + Math.sin(y * .05 + t) * 8 + Math.abs(y - 80) * .45; R("#0a0718", 0, y, w, 3); R("#0a0718", W - w, y, w, 3); } c.globalAlpha = 1;
    if (!fx) { const im = sprite(BOSSES[ci].art || "boss-shadow"); if (im.width) { const h = 130; put(BOSSES[ci].art || "boss-shadow", 160 - im.width / im.height * h / 2, 22 + Math.sin(t * 1.4) * 3, im.width / im.height * h); } }
  }
  function shard(x, y, k) { const col = ["#ffd36d", "#71edb5", "#6de2ff", "#ff9bab", "#c9b8ff"][k % 5]; c.globalAlpha = .25; R(col, x - 7, y - 7, 15, 15); c.globalAlpha = 1; for (let d = -6; d <= 6; d++) R(d < 0 ? "#ffffff" : col, x - (6 - Math.abs(d)) * .6, y + d, (6 - Math.abs(d)) * 1.2 + 1, 1); }
  /* チュートリアルの秘密基地。step は直した数、s は直してからの秒数、bad はまちがえてからの秒数 */
  function cabin(t, { step = 0, s = 9, bad = 9 } = {}) {
    const grow = n => step === n + 1 ? Math.min(1, s / 1.2) : step > n ? 1 : 0, j = bad < .5 ? Math.sin(t * 70) * 3 : 0;
    R("#9a6b45", 0, 0, W, H); for (let y = 0; y < 130; y += 15) { R("#83583a", 0, y, W, 1); for (let x = (y * 7) % 60; x < W; x += 74) R("#83583a", x, y, 1, 15); } R("#5f3f2c", 0, 130, W, 50); for (let y = 134; y < H; y += 10) R("#6f4b34", 0, y, W, 7);
    panel(118, 10, 84, 30); c.save(); c.beginPath(); c.rect(118, 10, 84, 30); c.clip(); sky(t); for (let i = 0; i < 12; i++) R("#dfe6ff", 118 + i * 29 % 84, 12 + i * 7 % 27, 1, 1); c.restore();
    // 電池だな: 赤3個、青5個
    const e = grow(0); panel(84 + (step === 0 ? j : 0), 54, 44, 58); for (let i = 0; i < 8; i++) { const on = e * 8 > i, x = 90 + i % 4 * 9, y = 66 + Math.floor(i / 4) * 24; R("#1b2554", x, y, 7, 14); if (on) { const fall = Math.max(0, 1 - (e * 8 - i)) * 26; R(i < 3 ? "#ff7d6e" : "#6db7ff", x, y - fall, 7, 14); R("#fff", x + 2, y - 2 - fall, 3, 2); } } R(e === 1 ? "#71edb5" : "#ff5d6c", 102, 57, 8, 4);
    // 水のタンク: 6 → 10
    const a = 6 + 4 * grow(1); R("#0a0e2c", 142 + (step === 1 ? j : 0), 52, 34, 62); R("#dfe6ff", 144, 54, 30, 58); R("#1b2554", 147, 57, 24, 52); R(a >= 10 ? "#5bc4f0" : "#3f8fc4", 147, 109 - a * 5.2, 24, a * 5.2); for (let i = 1; i < 10; i++) R("#0a0e2c", 147, 109 - i * 5.2, i % 5 ? 6 : 12, 1); if (a < 10 && a > 6) for (let i = 0; i < 4; i++) R("#fff", 150 + i * 5, 104 - (t * 40 + i * 13) % 40, 2, 2);
    // かべの穴に、板3枚(ねじ4本ずつ)
    const d = grow(2) * 12; for (let i = 0; i < 3; i++) { const y = 52 + i * 22, x = 190 + (step === 2 ? j : 0), on = d > i * 4; R("#0a0e2c", x, y, 46, 20); if (!on) { R("#141b44", x + 8, y + 3, 28, 13); R("#dfe6ff", x + 14 + (t * 9 + i * 7) % 16, y + 8, 5, 1); } else { R("#aeb6de", x + 1, y + 1, 44, 18); for (let n = 0; n < 4; n++) if (d > i * 4 + n) R("#ffb11f", x + 4 + n % 2 * 34, y + 3 + Math.floor(n / 2) * 11, 4, 4); } }
    // ランプ3つに、油を5さじずつ
    const e2 = grow(3) * 15; for (let i = 0; i < 3; i++) { const x = 116 + i * 32 + (step === 3 ? j : 0); if (step > 3) { c.globalAlpha = .22; R("#ffe9a8", x - 6, 112, 40, 34); c.globalAlpha = 1; } R("#0a0e2c", x, 122, 28, 32); R("#dff4ff", x + 5, 124, 18, 26); R("#b08a3a", x + 2, 150, 24, 4); R("#b08a3a", x + 9, 118, 10, 5); for (let n = 0; n < 5; n++) if (e2 > n * 3 + i) R("#ffb84a", x + 6, 147 - n * 3, 16, 3); if (step > 3) { R("#ff9f3a", x + 11, 126 - Math.floor(t * 9 + i) % 2, 6, 9); R("#fff6d6", x + 13, 129, 2, 5); } }
    if (!step) { c.globalAlpha = .5; R("#050818", 0, 0, W, H); c.globalAlpha = .18 + Math.sin(t * 6) * .14; R("#ff3040", 0, 0, W, H); c.globalAlpha = 1; } else if (step === 1 && s < .5) { c.globalAlpha = 1 - s * 2; R("#ffffff", 0, 0, W, H); c.globalAlpha = 1; }
    if (step < 2) for (let i = 0; i < 4; i++) R(["#ffd36d", "#ff9bab", "#8fe8ff"][i % 3], (i * 67 + t * 9) % W, 158 + i * 5, 6, 5);
    if (s < 1 && step) for (let i = 0; i < 9; i++) R(i % 2 ? "#ffd36d" : "#fff", [0, 106, 159, 212, 146][step] + Math.cos(i * .7) * s * 48, (step > 3 ? 135 : 80) + Math.sin(i * .7) * s * 36, 3, 3);
  }
  /* 裏山の夜。空に星がひっかかっている */
  function night(t, cols) { sky(t, cols || ["#0d1238", "#161d52", "#232a68", "#39397c"]); }
  function bedroom(t) { R("#2a2a5a", 0, 0, W, H); for (let x = 0; x < W; x += 20) R("#30306a", x, 0, 10, 130); R("#4a3040", 98, 16, 124, 92); c.save(); c.beginPath(); c.rect(104, 22, 112, 80); c.clip(); night(t); stuckStar(184, 44, 7, t); for (let x = 100; x < 220; x += 2) R("#17244a", x, 86 - Math.sin(x * .05) * 8, 2, 40); c.restore(); R("#4a3040", 158, 16, 4, 92); R("#d9a7b8", 86, 12, 20, 104); R("#d9a7b8", 214, 12, 20, 104); for (let k = 0; k < 4; k++) { R("#b98298", 90 + k * 5, 12, 1, 104); R("#b98298", 218 + k * 5, 12, 1, 104); } R("#3a2838", 0, 130, W, 50); R("#6b4530", 20, 122, 280, 50); R("#6db7e0", 26, 132, 268, 34); for (let x = 34; x < 290; x += 26) R("#8fd0f0", x, 138 + x % 3 * 7, 8, 8); R("#fff6ea", 30, 120, 62, 18); }
  const BG = {
    cabin,
    wake: t => { bedroom(t); const open = calm.matches ? 1 : Math.min(1, Math.max(.06 + Math.abs(Math.sin(t * 2)) * .16, (t - 2) / 1.5)), h = 90 * (1 - open); R("#050716", 0, 0, W, h); R("#050716", 0, H - h, W, h); },
    drift: t => { night(t); hills("#1c2a58", 118, 16, 1); hills("#16224a", 140, 8, 3); lights(9, 146, t); stuckStar(232, 48, 6, t); R("#20407a", 24, 166, 70, 8); for (let i = 0; i < 4; i++) R("#4f78c0", 30 + i * 15 + Math.sin(t + i) * 3, 168 + i % 2 * 3, 8, 1); },
    hill: t => { night(t); stuckStar(236, 40, 8, t); hills("#1c2a58", 120, 14, 1); hills("#1d3a4a", 146, 6, 2); treeHouse(150, 150, false, t); R("#2a4c50", 0, 150, W, 30); for (let i = 0; i < 40; i++) R("#3b6660", i * 53 % W, 152 + i * 17 % 26, 1, 4); },
    hillStar: t => { night(t); stuckStar(160, 58, 19, t); hills("#1d3a4a", 142, 10, 2); for (let i = 0; i < 60; i++) R(i % 3 ? "#2f5a58" : "#3f7468", i * 53 % W, 146 + i * 17 % 32, 2, 5); },
    nazo: t => { sky(t, ["#1a0a34", "#2f1150", "#4d1f6b", "#6d3078"]); for (let k = 0; k < 7; k++) { c.globalAlpha = .16; for (let x = 0; x < W; x += 3) R("#c98aff", x, 18 + k * 17 + Math.sin(x * .04 + t * 2 + k) * 7, 3, 3); } c.globalAlpha = 1; put("nazenashi-m", 112 + Math.sin(t) * 5, 14 + Math.sin(t * 1.7) * 5); hills("#1a1238", 146, 7, 2); lights(8, 158, t * 3); },
    bridge: t => bridge(t, true), bridgeOn: t => bridge(t, true), engine: t => engine(t, false), engineOn: t => engine(t, true), tower: t => tower(t, false), towerOn: t => tower(t, true),
    signal: t => { bridge(t, false); c.globalAlpha = .3 + Math.sin(t * 6) * .12; R("#6a2fb8", 0, 0, W, H); c.globalAlpha = .3; for (let y = Math.floor(t * 20) % 7; y < H; y += 7) R("#120824", 0, y, W, 2); c.globalAlpha = 1; dots("#e9d2ff", x => [x, 58 + Math.sin(x * .13 + t * 7) * 14 * Math.sin(x * .02)], 60, 260, 2, 2); },
    base: (t, fx) => fx?.study ? Field.board(c) : bridge(t, true), // 今日の任務(today.js)
    dome: t => graph(t, 0), curveOld: t => graph(t, 1), curveNew: t => graph(t, 2), triangle, archive: t => archive(t, 0), scatter: t => archive(t, 1), core,
    // ほかの科目のエンディング: 星まつり、星の門、未来の町
    fest: t => { sky(t, ["#14103c", "#2a1a5c", "#4a2a72", "#7d3f7c"]); for (let k = 0; k < 4; k++) { const q = calm.matches ? .6 : (t * .45 + k * .27) % 1, x = 50 + k * 74, y = 44 + k % 2 * 24; c.globalAlpha = 1 - q; for (let a = 0; a < 6.28; a += .26) R(["#ffd36d", "#ff8fa8", "#8fe8ff", "#a9f0b8"][k], x + Math.cos(a) * q * 34, y + Math.sin(a) * q * 34, 3, 3); c.globalAlpha = 1; } R("#2c1d48", 0, 138, W, 42); R("#8a3040", 142, 84, 5, 56); R("#8a3040", 174, 84, 5, 56); R("#e0564f", 132, 78, 57, 7); R("#ffd36d", 140, 68, 41, 10); R("#f4ead8", 136, 108, 49, 5); for (let i = 0; i < 17; i++) { const x = i * 20, y = 100 + Math.sin(i * 1.05) * 6 + Math.abs(i - 8) * 1.5; R("#5a3d5e", x, y - 5, 20, 1); R("#ff7d5e", x + 6, y - 4, 8, 10); R(Math.floor(t * 2 + i) % 6 ? "#ffe27a" : "#fff6d6", x + 8, y - 1, 4, 5); } for (let i = 0; i < 22; i++) R(["#6f63c9", "#e8743b", "#3f9e98", "#d8495a"][i % 4], i * 15 + 2, 150 + i % 3 * 8 - (Math.floor(t * 4 + i) % 2), 7, 9); },
    stargate: t => { sky(t, ["#050716", "#0b0f30", "#141a4a", "#1f2a66"]); for (let k = 7; k > 0; k--) { c.globalAlpha = .13; for (let a = 0; a < 6.28; a += .05) R(k % 2 ? "#6de2ff" : "#b99cff", 200 + Math.cos(a + t * .3 * k) * k * 9, 82 + Math.sin(a + t * .3 * k) * k * 9, 5, 5); } c.globalAlpha = 1; for (let a = 0; a < 6.28; a += .035) R(Math.floor(a * 5) % 2 ? "#ffd36d" : "#aeb6de", 198 + Math.cos(a) * 68, 80 + Math.sin(a) * 68, 6, 6); R("#ffffff", 194, 76, 13, 13); balloon(Math.min(84, 20 + (calm.matches ? 9 : t) * 9), 78, t); },
    town: t => { sky(t, ["#24407a", "#4f78b0", "#9dbcd8", "#fbd9b0"]); R("#ffe9a8", 246, 70, 26, 26); [[14, 46], [48, 70], [84, 38], [118, 86], [156, 58], [192, 76], [230, 44], [268, 64], [298, 40]].forEach(([x, h], i) => { R(["#5b7fb8", "#7d9cd0", "#6a8fc4"][i % 3], x - 14, 146 - h, 30, h); for (let y = 6; y < h - 4; y += 9) for (let k = 0; k < 3; k++) R((Math.floor(t) + i * 3 + y + k) % 4 ? "#ffe9a8" : "#3f5c90", x - 10 + k * 8, 146 - h + y, 5, 5); }); R("#6fae78", 0, 142, W, 38); R("#8fcb90", 0, 142, W, 4); for (let i = 0; i < 9; i++) { R("#6b4a36", i * 38 + 10, 150, 3, 9); R("#3f8f5e", i * 38 + 5, 140 + i % 2 * 3, 13, 12); } R("#7e86a3", 0, 163, W, 9); for (let i = 0; i < 8; i++) R("#ffffff", (i * 44 + t * 30) % (W + 20) - 14, 167, 14, 2); },
    clear: t => { sky(t, ["#3f5fa8", "#7a7cc0", "#c98fb0", "#f6bf96"]); R("#fff0c0", 238, 74, 26, 26); for (let y = 104; y < 150; y += 4) R(y % 8 ? "#4a7fb0" : "#5a92c0", 0, y, W, 4); for (let i = 0; i < 26; i++) R("#ffe9c8", (i * 47 + Math.sin(t + i) * 4 + W) % W, 106 + i * 11 % 40, 9, 1); R("#6f7a68", 30, 98, 66, 12); R("#8a957c", 36, 94, 54, 8); lighthouse(62, 72, t); hills("#5b9a68", 156, 5, 4); for (let i = 0; i < 40; i++) R("#7fbf84", i * 53 % W, 158 + i * 17 % 22, 2, 4); party(160, 166, t, 24); c.globalAlpha = .8 * Math.max(0, 1 - (calm.matches ? 9 : t) * .5); R("#ffffff", 0, 0, W, H); c.globalAlpha = 1; }
  };

  PLANETS.forEach((p, ci) => { BG["star" + ci] = t => Field.starmap(c, t, ci, planetsOf(courseOf(ci)), chapterDone, false, courseOf(ci)); BG["arrive" + ci] = t => Field.arrive(c, ci, t); BG["raid" + ci] = (t, fx) => raid(ci, t, fx); BG["boss" + ci] = (t, fx) => boss(ci, t, fx); BG["land" + ci] = t => Field.planet(c, ci, t, doneFlags(ci), Crown.rank(ci)); p.missions.forEach((_, li) => { BG[`job${ci}-${li}`] = (t, fx) => fx?.study ? Field.board(c) : Field.job(c, ci, li, t, fx); }); });

  /* 場面の時代。導入は少年期、ほかは科目で決まる */
  const eraFor = id => { if (typeof id !== "string") id = id.steps[0].bg; if (/^(prologue|tutorial)$/.test(id)) return "kid"; if (id === "base") return eraOf(courseNo()); const n = id.match(/^(?:open|close|job|land|raid|boss)(\d+)/), k = n ? courseOf(Number(n[1])) : COURSES.findIndex(x => x.open === id || x.end === id); return eraOf(Math.max(0, k)); };
  const SLOT = { ao: ".left", roku: ".left2", shin: ".right2" }; // そのほかの人(リツ、町の人、ナゼナシ)は右の端
  let box = null;
  /* 立ち絵の大きさと位置。絵ごとに頭の大きさがちがうので、全身の高さではなく、頭の大きさと目の高さをそろえて、全員が同じ距離に立って見えるようにする。
     絵の名前: [顔の中心のx, 目の高さy, 頭の大きさ, 体の左はし, 右はし]。どれも、高さ620の絵の上で測った値。絵を足したら、ここにも足す */
  const HEAD = {
    "kid-girl": [190, 135, 197, 0, 330], "kid-boy": [190, 133, 200, 0, 320], "kid-mio": [88, 150, 168, 0, 320], "kid-shin": [125, 143, 175, 5, 255],
    "teen-girl": [205, 112, 134, 75, 310], "teen-boy": [210, 112, 140, 70, 300], "teen-mio": [170, 132, 119, 68, 348], "teen-shin": [205, 95, 130, 78, 315],
    "mob-boy": [78, 95, 122, 0, 178], "mob-uncle": [110, 90, 140, 0, 246], "mob-woman": [82, 88, 122, 0, 195], "mob-granny": [78, 105, 122, 0, 200], "mob-grandpa": [108, 82, 138, 0, 244], "mob-youth": [80, 88, 122, 0, 192],
    "mob-baker": [85, 82, 120, 0, 200], "mob-girl": [78, 88, 127, 0, 178], "mob-worker": [100, 85, 118, 0, 224], "mob-teacher": [85, 83, 122, 0, 195], "mob-braid": [72, 85, 120, 0, 185], "mob-lady": [82, 83, 121, 0, 205],
    "mob-wrench": [105, 130, 158, 0, 241], "mob-sleuth": [112, 108, 128, 0, 267], "mob-postie": [110, 110, 132, 0, 237], "mob-hood": [121, 143, 150, 0, 273], "mob-captain": [176, 135, 172, 0, 378],
    "mob-bag": [77, 104, 128, 0, 264], "mob-lookout": [97, 102, 126, 0, 249], "mob-potion": [121, 133, 128, 0, 265], "mob-spiral": [119, 112, 128, 0, 235]
  };
  function layout() {
    const stage = box?.querySelector(".scene-stage"); if (!stage) return; const W = stage.clientWidth, H = stage.clientHeight, fig = box.querySelector(".scene-fig"), study = box.classList.contains("has-fig"), kid = era === "kid";
    fig.style.width = fig.style.height = ""; const tall = study && getComputedStyle(stage).getPropertyValue("--tall").trim() === "1"; // iPad(tablet.css): 図を上に大きく出し、人物はその下に立つ
    if (study && innerWidth > 700 && !fig.classList.contains("chalk")) { const w = tall ? Math.min(H * 1.08, W * .92) : Math.min(H * 1.56, W * .58); fig.style.width = `${w}px`; fig.style.height = `${w / 2}px`; }
    if (study && fig.classList.contains("chalk") && fig.firstElementChild) Chalk.fit(fig); // 黒板の大きさが変わったら、字の大きさも合わせなおす
    const waist = getComputedStyle(stage).getPropertyValue("--waist").trim() === "1"; // iPad: 絵が縦に長くても、腰から上だけを見せる
    const under = tall ? fig.offsetTop + fig.offsetHeight : 0; // 図の下のはし
    const side = tall ? W * .46 : study ? (W - fig.offsetWidth) / 2 - 6 : 0, head = Math.min(H * (kid ? .34 : .3), tall ? (H - under) * .5 : W, study ? side * (kid ? .53 : .42) : W * .2), at = {}; // head: 頭の大きさ。図が出ているあいだは、両はしのすき間に入る大きさにする
    const duel = !study && !!box.querySelector(".boss-stage"); // ボス戦: まん中の手下をかくさないよう、話している人だけを、左右のはしに出す(boss.css)
    for (const k of ["left", "right", "left2", "right2"]) {
      const a = box.querySelector(`.scene-actor.${k}`), who = a.dataset.who; if (!who) continue; const left = k.startsWith("left"); let h, x, y, ex, ey;
      const m = HEAD[(a.firstChild.getAttribute("src").match(/assets\/((?:kid|teen)-[a-z]+|mob-[a-z]+)/) || [])[1]];
      if (m) {
        const [cx, eye, size, l, r] = m, folk = who === "folk"; h = head * (folk ? .95 : 1) / size * 620; const z = h / 620;
        if (study) x = (left ? side / 2 : W - side / 2) - (l + r) / 2 * z;
        else if (k === "right2" && at.right && !duel) x = at.right - head * 1.12 - cx * z;
        else x = left ? W * .015 - l * z : W * .985 - r * z;
        y = H * (kid ? .53 : .49) - (folk ? head * .08 : 0) - eye * z; if (waist && !study) y = Math.max(y, H - head * (kid ? 1.42 : 1.75) - eye * z); if (tall) y = Math.max(under + head * .72, H - head * (kid ? 1.42 : 1.75)) - eye * z; else if (study) y = Math.max(y, H * .42 - eye * z); at[k] = x + cx * z; ex = cx * z + head * .52; ey = eye * z - head * .75;
      } else { // タンタ、ナゼナシ、ラジオは、絵の大きさだけで決める
        const [part, hide] = who === "roku" ? [.54, .08] : who === "nazo" ? [.8, 0] : [.6, 0], wide = who === "nazo" ? .95 : 1; h = Math.min(H * part, tall ? (H - under) * .96 : W, study ? side * .98 : W); y = who === "nazo" && !tall ? H * .1 : H - h * (1 - hide);
        x = study ? (left ? side / 2 : W - side / 2) - h * wide / 2 : left ? (duel ? W * .02 : (at.left ?? W * .1) + head * .72) : W * .97 - h * wide; ex = h * wide * .8; ey = 0;
      }
      a.style.cssText = `height:${h}px;left:${x}px;top:${y}px;--ex:${ex}px;--ey:${ey}px`;
    }
  }
  /* id は SCENES の名前か、同じ形の場面そのもの(任務は app.js が組み立てる)。quit があると、途中でやめるボタンが出て、「とばす」は次の問題まで進む。
     場面の中には、セリフと入力のほかに { head: 上の見出し }、{ fig: [章, 任務] または null }、{ mark: 目印, do: 処理 }、{ card: 公式ヒントで先に開くカード }、{ more: 続きの会話を返す関数 }、{ bg: 背景を変える }、{ work: 3段階の問題 } を置ける。hint: "章-任務" があると、「公式ヒント」のボタンが出る */
  function play(id) {
    if (box) return Promise.resolve();
    const def = typeof id === "string" ? SCENES[id] : id; setEra(eraFor(id));
    return new Promise(resolve => {
      const back = document.activeElement;
      box = document.createElement("dialog"); box.className = `scene${def.quit ? " mission" : ""}${def.drill ? " drill" : ""}`; box.setAttribute("aria-label", def.title);
      box.innerHTML = `<div class="scene-frame"><div class="scene-head"><span>${def.title}</span>${def.quit ? `<button class="scene-quit" type="button">${def.quit}</button>` : ""}${def.hint ? Formula.button(def.hint).replace("hint-btn", "hint-btn scene-hint") : ""}${Sound.buttons()}<button class="scene-skip" type="button">${def.quit ? "会話をとばす" : "とばす"}</button></div><div class="scene-stage"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas>${["left", "left2", "right2", "right"].map(k => `<div class="scene-actor ${k}" hidden><img alt=""><i class="emote"></i></div>`).join("")}<div class="scene-fig" hidden></div></div><div class="scene-box"><img class="scene-face" alt="" hidden><b class="scene-name"></b><p class="scene-text" aria-hidden="true"></p><p class="scene-live" aria-live="polite"></p><div class="scene-choice"></div><button class="scene-next" type="button">つぎへ ▼</button></div></div>`;
      document.body.append(box); box.showModal();
      new Set(JSON.stringify(def.steps).match(/"@[^"]+"/g)).forEach(w => { new Image().src = faceSrc(w.slice(1, -1)); }); // この場面に出る町の人の絵を、先に読み込む
      const q = s => box.querySelector(s), ctx = q("canvas").getContext("2d"), next = q(".scene-next");
      let queue = def.steps.flatMap(s => s.lines.map((l, i) => i ? { l } : { l, bg: s.bg })), bg = def.steps[0].bg, t0 = performance.now(), timer = 0, full = "", raf = 0, last = -1; const fx = { step: 0, at: -9e9, bad: -9e9 };
      const watch = new ResizeObserver(layout); watch.observe(q(".scene-stage")); new MutationObserver(layout).observe(box, { attributeFilter: ["class"] }); // 舞台の大きさが変わったときと、図が出たり消えたりしたときに、ならべなおす
      Sound.scene(bg);
      const frame = now => { raf = requestAnimationFrame(frame); if (now - last < (calm.matches ? 500 : 50)) return; last = now; c = ctx; BG[bg](calm.matches ? 1.5 : (now - t0) / 1000, { study: fx.study, step: fx.step, s: calm.matches ? 9 : (now - fx.at) / 1000, bad: calm.matches ? 9 : (now - fx.bad) / 1000 }); };
      raf = requestAnimationFrame(frame);
      const end = how => { cancelAnimationFrame(raf); watch.disconnect(); clearInterval(timer); box.close(); box.remove(); box = null; Sound.scene(null); if (back && back.isConnected) back.focus({ preventScroll: true }); resolve(how); };
      // 選択肢を出して、選ばれた番号を then に渡す
      const choose = (labels, then, cls = "") => {
        clearInterval(timer); timer = 0; next.hidden = true; const slot = q(".scene-choice"); slot.className = "scene-choice " + cls;
        slot.innerHTML = labels.map((o, i) => `<button type="button" data-pick="${i}">${rich(say(o))}</button>`).join(""); slot.querySelector("button").focus({ preventScroll: true });
        slot.onclick = e => { const b = e.target.closest("[data-pick]"); if (!b) return; e.stopPropagation(); slot.innerHTML = ""; slot.onclick = null; next.hidden = false; next.focus({ preventScroll: true }); then(Number(b.dataset.pick)); show(); };
      };
      // 会話ではない項目(見出し、図、処理)を行う
      const place = b => { if (b === bg) return; bg = b; Sound.scene(bg); t0 = performance.now(); box.querySelectorAll(".scene-actor").forEach(a => a.hidden = true); };
      const run = l => {
        if (l.bg) place(l.bg);
        if (l.head) q(".scene-head span").textContent = l.head;
        if (l.fig !== undefined) { const f = q(".scene-fig"); f.hidden = !l.fig; f.classList.remove("chalk"); f.innerHTML = l.fig ? Fig.html(...l.fig) : ""; box.classList.toggle("has-fig", !!l.fig); }
        if (l.do) { l.do(fx); last = -9e9; } // 動きを減らす設定でも、背景をすぐに描き直す
        if (l.card !== undefined && q(".scene-hint")) q(".scene-hint").dataset.card = l.card; // 公式ヒントで、先に開くカード(formulas.js)
      };
      const show = () => {
        while (queue.length && (queue[0].l.head || queue[0].l.fig !== undefined || queue[0].l.mark || queue[0].l.more || queue[0].l.bg || queue[0].l.card !== undefined)) { const l = queue.shift().l; if (l.more) queue = l.more().map(x => ({ l: x })).concat(queue); else run(l); }
        const item = queue.shift(); if (!item) return end();
        q(".scene-box").classList.remove("asking");
        if (item.bg) place(item.bg);
        if (item.l.input) {
          clearInterval(timer); timer = 0; next.hidden = true; q(".scene-box").classList.add("asking"); const slot = q(".scene-choice"), isName = item.l.input === "name";
          const pick = v => { setPlayer(isName ? { name: v } : { body: v }); slot.innerHTML = ""; slot.onclick = null; next.hidden = false; next.focus(); show(); };
          if (isName) {
            slot.innerHTML = `<form class="name-form"><label>主人公の名前（8文字まで）<input name="n" maxlength="16" autocomplete="off" placeholder="カイ"></label><button>この名前にする</button></form>`;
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
        const [who, raw, face] = item.l, cast = who === "n" ? null : whoIs(who), s = say(raw), cut = atoms(s); full = cut.join("");
        q(".scene-name").textContent = cast ? cast.name : ""; q(".scene-box").classList.toggle("narration", !cast); q(".scene-box").style.setProperty("--who", cast ? cast.color : "#eaf3ff");
        box.querySelectorAll(".scene-actor").forEach(a => { a.classList.remove("on"); a.lastChild.className = "emote"; a.lastChild.textContent = ""; });
        if (cast && !cast.boss) { const a = q(SLOT[who] || ".right"); a.firstChild.src = faceSrc(who); a.dataset.who = cast.folk ? Folk.radio(cast.name) ? "radio" : "folk" : who; a.hidden = who === "nazo" && /^(nazo|core|raid\d+)$/.test(bg); /* 背景に大きく描いてある場面では重ねない */ a.classList.add("on"); if (EMOTE[face]) { a.lastChild.className = `emote ${face}`; a.lastChild.textContent = EMOTE[face]; } layout(); }
        q(".scene-face").hidden = !cast; if (cast) q(".scene-face").src = iconSrc(who);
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
  /* 背景を1枚だけかく。e は絵の時代、t は場面が始まってからの秒数 */
  function draw(canvas, bg, e, t) { const keep = era; setEra(e); c = canvas.getContext("2d"); BG[bg](t); setEra(keep); }
  const still = (canvas, id) => draw(canvas, SCENES[id].steps[0].bg, eraFor(id), 1.5);
  return { play, still, draw };
})();
// 切り替えで画像がちらつかないよう、先に読み込んでおく。町の地図や秘密基地の絵で使う小さい絵は、sprite に入れる
["kid", "teen"].forEach(e => { ["girl", "boy", "mio", "shin", "kemon"].forEach(n => { ["", "-face"].forEach(x => { new Image().src = imgSrc(`${e}-${n}${x}`); }); sprite(`${e}-${n}-s`); }); ["mio-l", "shin-l"].forEach(n => { new Image().src = imgSrc(`${e}-${n}`); }); });
["nazenashi", "nazenashi-face"].forEach(n => { new Image().src = imgSrc(n); }); sprite("nazenashi-m"); sprite("boss-shadow"); BOSSES.forEach(b => b.art && sprite(b.art)); sprite("mob-s"); sprite("mob-shop");
