/* 音。BGM も効果音も、音声ファイルを使わず、ブラウザの Web Audio でその場で作る(すべて自作の曲)。
   使い方: Sound.se("ok") で効果音、Sound.screen(画面, 町の番号) と Sound.scene(背景の名前) で BGM が切り替わる。
   音が使えないブラウザでは何もしないので、学習はそのまま進められる。設定は学習記録とは別に保存する。 */
const Sound = (() => {
  const KEY = "orbit-math-sound", set = { bgm: true, se: true, bgmVol: 60, seVol: 70 };
  try { const old = JSON.parse(localStorage.getItem(KEY) || "{}"); for (const k in set) if (typeof old?.[k] === typeof set[k]) set[k] = old[k]; } catch (e) { /* 読めないときは初めの設定 */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* 保存できなくても音は使える */ } };

  /* ===== 曲 =====
     bars: 1小節ずつ「コード | メロディー(8分音符8つ。- はのばす、. は休み)」。wave: メロディーの音色、beat: 打楽器の型 */
  const TUNES = {
    title: { bpm: 104, wave: "p25", beat: "march", bars: ["C|e5 - g5 - c6 - - g5", "G|b5 - a5 g5 d5 - - .", "Am|c5 - e5 - a5 - g5 e5", "F|f5 - e5 f5 a5 - - .", "C|g5 - e5 g5 c6 - e6 -", "G|d6 - b5 - g5 - - .", "F|a5 - c6 a5 f5 - a5 -", "G|g5 - - a5 b5 - d6 -"] },
    home: { bpm: 92, wave: "tri", beat: "soft", bars: ["F|a4 c5 f5 - e5 - c5 -", "Dm|d5 - f5 d5 a4 - - .", "Gm|bb4 - d5 - g5 - f5 d5", "C|e5 - d5 e5 c5 - - .", "F|a5 - g5 f5 c5 - f5 -", "Dm|a5 - f5 - d5 - - .", "Bb|d5 f5 bb5 - a5 - f5 -", "C|g5 - e5 - c5 - - ."] },
    map: { bpm: 84, wave: "tri", beat: "", bars: ["Dm|d5 - - - a5 - - -", "Bb|f5 - - g5 f5 - d5 -", "F|c5 - - - a5 - - -", "C|g5 - - e5 c5 - - -", "Dm|d5 - f5 - a5 - d6 -", "Bb|bb5 - - a5 f5 - - -", "Gm|g5 - bb5 - d6 - - -", "C|c6 - g5 - e5 - - ."] },
    shop: { bpm: 120, wave: "p25", beat: "soft", bars: ["C|c5 . e5 g5 . e5 c5 .", "Am|a4 . c5 e5 . c5 a4 .", "Dm|d5 . f5 a5 . f5 d5 .", "G|g5 - f5 d5 b4 - - .", "C|g5 . c6 . g5 e5 c5 .", "Am|e5 . a5 . e5 c5 a4 .", "F|f5 a5 c6 . a5 . f5 .", "G|g5 . b5 . g5 - - ."] },
    tense: { bpm: 76, wave: "tri", beat: "", bars: ["Am|a4 - - - . . c5 b4", "Am|e4 - - - - - - .", "F|f4 - a4 - c5 - - -", "E|b4 - - g#4 e4 - - ."] },
    // ボス戦。すっとぼけた、うろうろする調子
    boss: { bpm: 132, wave: "p25", beat: "march", bars: ["Cm|c4 . eb4 . f#4 g4 . c5", "Cm|. bb4 . g4 eb4 . . .", "Ab|ab4 . c5 . d5 eb5 . c5", "G|. b4 . g4 f4 . d4 .", "Cm|c5 . c5 eb5 . d5 . g4", "Fm|ab4 . f4 . c5 - ab4 .", "Ab|eb5 - c5 . ab4 . f#4 .", "G|g4 . . g4 b4 . d5 ."] },
    // 町の曲。フォルミナ(工場)、ロジカ(霧)、パラボ(投げる)、トリゴナ(谷)、スタティア(風)
    planet0: { bpm: 116, wave: "p25", beat: "march", bars: ["G|g4 b4 d5 . g5 . d5 b4", "Em|e5 . e5 g5 b4 - - .", "C|c5 e5 g5 . e5 . c5 e5", "D|d5 - f#5 - a5 - - .", "G|b5 . g5 . d5 g5 b5 -", "Em|g5 - e5 - b4 - e5 -", "C|e5 g5 c6 . g5 . e5 .", "D|f#5 - d5 - a4 - - ."] },
    planet1: { bpm: 88, wave: "tri", beat: "", bars: ["Am|a4 - - c5 e5 - - -", "F|f5 - - e5 c5 - - -", "Dm|d5 - - f5 a5 - - -", "E|g#5 - - e5 b4 - - -", "Am|a5 - e5 - c5 - e5 -", "F|a5 - - f5 c5 - - -", "Dm|f5 - d5 - a4 - d5 -", "E|e5 - - - b4 - - ."] },
    planet2: { bpm: 126, wave: "p25", beat: "march", bars: ["D|d5 f#5 a5 - d6 - a5 f#5", "A|e5 - c#5 e5 a5 - - .", "Bm|b4 d5 f#5 - b5 - f#5 d5", "G|g5 - b5 - d6 - - .", "D|a5 - f#5 a5 d6 - f#6 -", "A|e6 - c#6 - a5 - - .", "G|b5 - g5 b5 d6 - b5 -", "A|c#6 - b5 - a5 - - ."] },
    planet3: { bpm: 100, wave: "p50", beat: "soft", bars: ["Em|e5 - g5 b5 - - g5 e5", "C|c5 - e5 g5 - - - .", "G|d5 - g5 b5 - - a5 g5", "D|a5 - f#5 d5 - - - .", "Em|b5 - - g5 e5 - g5 -", "C|c6 - - g5 e5 - - -", "D|d5 - f#5 - a5 - f#5 -", "Em|e5 - - - b4 - - ."] },
    planet4: { bpm: 108, wave: "p25", beat: "soft", bars: ["Bb|f5 - d5 f5 bb5 - - f5", "F|a5 - f5 - c5 - - .", "Gm|d5 - g5 - bb5 - g5 -", "Eb|g5 - eb5 - bb4 - - .", "Bb|d5 f5 bb5 - d6 - bb5 -", "F|c6 - a5 - f5 - - .", "Eb|eb5 g5 bb5 - g5 - eb5 -", "F|f5 - a5 - c6 - - ."] }
  };
  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const midi = n => { const [, l, s, o] = n.match(/^([a-g])([#b]?)(\d)$/); return SEMI[l] + (s === "#" ? 1 : s === "b" ? -1 : 0) + 12 * (Number(o) + 1); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function read(tune) { // 文字の楽譜を、鳴らす順の並びにする
    return tune.steps ||= tune.bars.flatMap(bar => {
      const [name, line] = bar.split("|"), root = midi(name.replace("m", "").toLowerCase() + "3"), minor = name.endsWith("m"), notes = line.split(" ");
      return notes.map((n, i) => { let len = 1; while (notes[i + len] === "-") len++; return { beat: i, root: root > 55 ? root - 12 : root, chord: [0, minor ? 3 : 4, 7], lead: /[a-g]/.test(n) ? midi(n) : 0, len }; });
    });
  }

  /* ===== 音を出すしくみ ===== */
  let ctx = null, bgmBus, seBus, noise, waves = {};
  const level = v => (v / 100) ** 2;
  function boot() { // ブラウザは操作の前に音を出せないので、最初に押されたときに呼ぶ
    if (ctx || boot.failed) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
      const out = ctx.createDynamicsCompressor(), soft = ctx.createBiquadFilter(); out.threshold.value = -14; out.ratio.value = 6;
      soft.type = "lowpass"; soft.frequency.value = 6500; soft.connect(out); out.connect(ctx.destination); // 耳にささる高い音をおさえる
      bgmBus = ctx.createGain(); seBus = ctx.createGain(); bgmBus.connect(soft); seBus.connect(soft); volumes();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      for (const [id, duty] of [["p25", .25], ["p50", .5]]) { const n = 24, im = new Float32Array(n), re = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * duty); waves[id] = ctx.createPeriodicWave(re, im); }
    } catch (e) { ctx = null; boot.failed = true; }
  }
  function volumes() { if (!ctx) return; bgmBus.gain.setTargetAtTime(level(set.bgmVol) * .8, ctx.currentTime, .03); seBus.gain.setTargetAtTime(level(set.seVol) * 1.8, ctx.currentTime, .03); }
  // 音ひとつ。to があると、その高さまで音がすべる
  function tone(bus, wave, m, at, len, vol, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = Math.max(at, ctx.currentTime);
    if (waves[wave]) o.setPeriodicWave(waves[wave]); else o.type = wave === "sine" ? "sine" : "triangle";
    o.frequency.setValueAtTime(hz(m), t); if (to) o.frequency.exponentialRampToValueAtTime(hz(to), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setTargetAtTime(vol * .6, t + .01, .08); g.gain.setTargetAtTime(0, t + len, .035);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .25);
  }
  function hiss(bus, at, len, vol, from, to = from, type = "bandpass") {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = Math.max(at, ctx.currentTime); s.buffer = noise; s.loop = true;
    f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }

  /* ===== 効果音 ===== */
  const run = (wave, list, gap, len, vol, t) => list.forEach((m, i) => tone(seBus, wave, m, t + i * gap, i === list.length - 1 ? len * 2.5 : len, vol));
  const SE = {
    tap: t => tone(seBus, "p50", 79, t, .035, .22, 84),
    back: t => tone(seBus, "p50", 76, t, .06, .2, 69),
    next: t => tone(seBus, "tri", 84, t, .025, .2),
    tick: t => tone(seBus, "tri", 88, t, .012, .16),
    move: t => { run("p50", [72, 79], .06, .05, .13, t); hiss(seBus, t, .28, .16, 500, 2600); },
    launch: t => { hiss(seBus, t, 1.1, .26, 180, 2400); tone(seBus, "tri", 48, t, .9, .2, 72); run("p25", [72, 76, 79, 84], .09, .08, .12, t + .55); },
    ok: t => run("p25", [76, 79, 84, 88], .075, .08, .2, t + .06),
    ng: t => { tone(seBus, "tri", 67, t + .06, .1, .2, 64); tone(seBus, "tri", 64, t + .2, .16, .17, 62); }, // 責める音にしない。やわらかく「ぽよん」
    solve: t => { run("p25", [67, 72, 76, 79], .11, .1, .2, t); run("p50", [64, 67, 72, 76], .11, .1, .1, t); [72, 76, 79, 84].forEach(m => tone(seBus, "p25", m, t + .56, .75, .09)); tone(seBus, "tri", 48, t + .56, .75, .3); duck(1.6); },
    clear: t => { run("p25", [72, 72, 72, 77, 79, 77, 79], .15, .12, .19, t); run("tri", [53, 53, 53, 58, 60, 58, 60], .15, .12, .3, t); [72, 76, 79, 84, 88].forEach((m, i) => tone(seBus, "p25", m, t + 1.2 + i * .05, 1.1, .09)); hiss(seBus, t + 1.2, .9, .14, 5000, 5000, "highpass"); duck(2.8); },
    buy: t => { tone(seBus, "p25", 83, t, .06, .2); tone(seBus, "p25", 88, t + .07, .3, .2); hiss(seBus, t + .07, .12, .1, 5200); },
    put: t => { tone(seBus, "tri", 55, t, .07, .28, 43); hiss(seBus, t, .05, .18, 900); },
    // 秘密基地の家具とタンタ(toys.js、care.js)
    boing: t => { tone(seBus, "tri", 50, t, .12, .32, 62); tone(seBus, "tri", 57, t + .13, .12, .2, 66); }, pop: t => tone(seBus, "p50", 72, t, .05, .2, 86), clank: t => { tone(seBus, "p25", 91, t, .03, .1); tone(seBus, "p25", 86, t + .07, .05, .1); hiss(seBus, t, .05, .1, 3800); }, puff: t => hiss(seBus, t, .5, .2, 2400, 700), rustle: t => [0, .11, .2].forEach(d => hiss(seBus, t + d, .1, .15, 4200, 2600)),
    water: t => { [84, 88, 81, 86].forEach((m, i) => tone(seBus, "sine", m, t + i * .07, .05, .16, m + 5)); hiss(seBus, t, .5, .07, 2600); }, light: t => { hiss(seBus, t, .02, .22, 2200); tone(seBus, "tri", 79, t, .02, .2); }, twinkle: t => run("tri", [84, 88, 91, 96], .07, .1, .14, t), bell: t => { [52, 64, 71].forEach(m => tone(seBus, "sine", m, t, 1, .2)); [64, 76].forEach(m => tone(seBus, "sine", m, t + .5, .7, .16)); }, bells2: t => run("tri", [88, 88, 88, 0, 88, 88, 88].map(m => m || 84), .15, .06, .13, t),
    beep: t => run("p50", [84, 91, 84], .08, .04, .13, t), boom: t => { tone(seBus, "tri", 45, t, .25, .4, 28); hiss(seBus, t, .4, .26, 900, 200); }, roll: t => [0, .07, .13, .22, .34].forEach((d, i) => tone(seBus, "tri", 74 - i * 2, t + d, .02, .22)), coin: t => run("p25", [88, 93, 91, 95], .06, .05, .13, t), ring: t => { tone(seBus, "sine", 96, t, .1, .18); tone(seBus, "sine", 96, t + .16, .3, .18); }, cuckoo: t => { tone(seBus, "tri", 79, t, .14, .28); tone(seBus, "tri", 75, t + .24, .26, .28); }, drum: t => [0, .2].forEach(d => tone(seBus, "tri", 50, t + d, .08, .34, 38)), tune: t => run("p25", [76, 79, 83, 79, 84], .09, .07, .12, t),
    eat: t => [0, .16, .32].forEach(d => { hiss(seBus, t + d, .06, .2, 1500, 700); tone(seBus, "tri", 60, t + d, .03, .12); }), purr: t => run("sine", [72, 76, 79], .07, .09, .18, t),
    wake: t => run("p25", [72, 79, 84], .08, .07, .16, t)
  };
  function duck(sec) { const g = bgmBus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(level(set.bgmVol) * .15, t, .04); g.setTargetAtTime(level(set.bgmVol) * .8, t + sec, .3); }
  function se(name) { if (!set.se || !ctx || document.hidden) return; try { SE[name](ctx.currentTime + .005); } catch (e) { /* 音の失敗で学習を止めない */ } }

  /* ===== BGM ===== */
  let playing = null, base = ["title"], over = null, timer = 0;
  function drum(bus, kind, beat, t) {
    if (beat % 4 === 0) tone(bus, "tri", 50, t, .06, kind === "march" ? .34 : .2, 34);
    if (kind === "march" && beat % 4 === 2) hiss(bus, t, .09, .12, 1900);
    if (kind === "march" || beat % 2 === 0) hiss(bus, t, .03, beat % 2 ? .025 : .045, 6000, 6000, "highpass");
  }
  // think は問題を解くときの静かな編成。メロディーと打楽器をひかえて、考えるじゃまをしない
  function stepAt(p, t, sec) {
    const s = p.steps[p.i % p.steps.length], pass = Math.floor(p.i / p.steps.length), { bus, tune, think } = p, rest = think ? pass % 2 === 1 : pass % 3 === 2;
    if (s.lead && !rest) { const vol = (tune.wave === "tri" ? .24 : .12) * (think ? .55 : 1), len = sec * s.len * .92; tone(bus, think ? "tri" : tune.wave, s.lead, t, len, think ? .13 : vol); if (!think) tone(bus, "tri", s.lead, t + sec * 1.5, len * .7, vol * .22); }
    const slow = !tune.beat || think;
    if (s.beat % (slow ? 4 : 2) === 0) tone(bus, "tri", s.root - 12 + (s.beat % 4 === 2 ? 7 : 0), t, sec * (slow ? 3.4 : 1.5), think ? .22 : .3);
    if (!think || s.beat % 2 === 0) tone(bus, "p50", s.root + 12 + s.chord[[0, 1, 2, 1][s.beat % 4]] + (rest && s.beat > 3 ? 12 : 0), t, sec * .6, think ? .035 : .042);
    if (tune.beat && !think) drum(bus, tune.beat, s.beat, t);
    p.i++;
  }
  function pump() {
    if (!playing || ctx.state !== "running") return; const sec = 30 / playing.tune.bpm / (playing.think ? .88 : 1);
    if (playing.at < ctx.currentTime) playing.at = ctx.currentTime + .05; // 重い処理でおくれたら、まとめて鳴らさずに続きから
    while (playing.at < ctx.currentTime + .3) { stepAt(playing, playing.at, sec); playing.at += sec; }
  }
  function stop() { if (!playing) return; const { bus } = playing; playing = null; bus.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => bus.disconnect(), 1500); }
  function sync() { // いまの画面に合う曲へ。同じ曲なら続ける
    clearTimeout(timer); timer = setTimeout(() => {
      if (!ctx) return; const [id, think = false] = over || base;
      if (!set.bgm) return stop(); if (playing && playing.id === id && playing.think === think) return;
      stop(); const bus = ctx.createGain(); bus.connect(bgmBus); playing = { id, think, bus, tune: TUNES[id], steps: read(TUNES[id]), i: 0, at: ctx.currentTime + .25 }; pump();
    }, 120);
  }
  const planetTune = ci => TUNES[`planet${ci}`] ? `planet${ci}` : `planet${(Number(ci) || 0) % 5}`; // 曲のない町が増えても、今ある曲をじゅんばんに使う
  // 秘密基地のラジオ。触るたびに次の曲へ。秘密基地にいるあいだだけ鳴り、曲の名前を返す(BGM が切れていれば空)
  const RADIO = [["home", "ひみつの基地"], ["map", "旅のしたく"], ["shop", "お買いもの"], ["title", "ぼうけんの道"], ["planet0", "歯車の町"], ["planet1", "霧の港"], ["planet2", "南の浜べ"], ["planet3", "水晶の谷"], ["planet4", "風の草原"]]; let dial = 0;
  function radio() { if (!set.bgm) return ""; dial = (dial + 1) % RADIO.length; base = [RADIO[dial][0]]; sync(); return RADIO[dial][1]; }
  function screen(name, ci) { base = name === "home" ? [RADIO[dial][0]] : name === "planet" ? [planetTune(ci)] : [{ title: "title", home: "home", map: "map", shop: "shop" }[name] || "home", name === "lab" || name === "quest" || name === "book"]; sync(); }
  // 会話の背景から曲を選ぶ。job は任務(問題を解くところ)。null で画面の曲にもどす
  function scene(bg) {
    if (!bg) over = null; else {
      const at = bg.match(/^(arrive|land|job)(\d+)/);
      over = at ? [planetTune(at[2]), at[1] === "job"] : /^boss\d+$/.test(bg) ? ["boss"] : /^(drift|wake|hill|hillStar|nazo|core|signal|raid\d+)$/.test(bg) ? ["tense"] : bg === "cabin" || bg === "base" ? ["home", true] : /^(bridgeOn|clear)$/.test(bg) ? ["title"] : [{ engineOn: "planet0", towerOn: "planet1", curveOld: "planet2", curveNew: "planet2", triangle: "planet3", scatter: "planet4" }[bg] || "map"];
    }
    sync();
  }
  setInterval(() => { if (ctx) pump(); }, 60);

  /* ===== 入り切りのボタンと音量 ===== */
  const NAMES = { bgm: "BGM", se: "効果音" }, ICON = { bgm: "M6 2h8v9h-1v1h-3v-1H9V8h3V5H8v8H7v1H4v-1H3v-3h3z", se: "M2 6h3V5h1V4h1V3h2v10H7v-1H6v-1H5v-1H2zM11 6h1v4h-1zM13 4h1v8h-1z" };
  const buttons = () => `<span class="sound">${Object.keys(NAMES).map(k => `<button type="button" data-sound="${k}" aria-pressed="${set[k]}" aria-label="${NAMES[k]}" title="${NAMES[k]}の入り切り"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[k]}"/></svg><span>${NAMES[k]}</span></button>`).join("")}</span>`;
  const panel = () => `<section class="win"><h2 class="win-head">音の設定</h2><div class="win-body sound-panel">${buttons()}${Object.keys(NAMES).map(k => `<label>${NAMES[k]}の音量<input type="range" min="10" max="100" step="10" value="${set[k + "Vol"]}" data-volume="${k}"></label>`).join("")}<p>音を消しても、学習の内容は変わりません。設定は、この端末のブラウザに保存されます。</p></div></section>`;
  function toggle(k) { set[k] = !set[k]; keep(); document.querySelectorAll(`[data-sound="${k}"]`).forEach(b => b.setAttribute("aria-pressed", set[k])); wake(); if (k === "bgm") sync(); else se("wake"); }

  function wake() { if (!set.bgm && !set.se) return; const first = !ctx; boot(); if (!ctx) return; if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {}); if (first) sync(); }
  ["pointerup", "touchend", "keydown"].forEach(n => document.addEventListener(n, wake, { capture: true, passive: true }));
  // ボタンの音は、ここでまとめて付ける。答え、買い物、かざりの音は、結果が決まる場所で鳴らす
  document.addEventListener("click", e => {
    const b = e.target.closest?.("button"); if (!b) return; const d = b.dataset;
    if (d.sound) { e.stopPropagation(); toggle(d.sound); return; } // 会話の中で押しても、話は進めない
    wake(); if (b.matches(".scene-next") || d.poke || d.care || d.buy || d.cell || d.wall) return;
    se(d.land !== undefined ? "launch" : b.matches(".scene-quit, .brand") || d.home === "done" ? "back" : d.nav || d.road !== undefined || d.shop !== undefined || d.place || b.id === "startGame" ? "move" : "tap");
  }, true);
  let ticked = 0;
  document.addEventListener("input", e => {
    if (e.target.type !== "range") return; const k = e.target.dataset.volume; if (k) { set[k + "Vol"] = Number(e.target.value); keep(); volumes(); }
    if (k !== "bgm" && performance.now() - ticked > 60) { ticked = performance.now(); se("tick"); }
  });
  // ほかのアプリやタブに移ったら止め、もどったら続きから
  document.addEventListener("visibilitychange", () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  return { se, radio, screen, scene, buttons, panel };
})();
