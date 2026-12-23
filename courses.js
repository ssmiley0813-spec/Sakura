/* 科目の一覧と、科目を足すための道具。数学Ⅰの中身は lessons.js、quiz.js、planets.js、talks.js、figures.js、scenario.js。
   数学A、数学Ⅱ、数学Bの中身は、科目ごとに1つのファイル(course-a.js、course-2.js、course-b.js)にまとめてある。
   from=最初の町の番号(修了の記録に使うので変えない)  size=町の数  token=集める物  goal=ゴールの名前  open / end=最初と最後の場面(SCENES の名前) */
const COURSES = [
  { name: "数学Ⅰ", chart: "夏の、なぜのかけら", from: 0, size: 5, token: "かけら", goal: "灯台の丘", open: "depart", end: "ending", ready: true, text: "夏の夜、空からきた「ナゼナシ」が、みんなの「なぜ」を食べてしまった。5つの町で、なぜのかけらを集める冒険。はじめての人におすすめ。", units: ["数と式", "集合と論証", "2次関数", "図形と計量", "データの分析"] },
  { name: "数学A", chart: "秋の、星まつり", from: 5, size: 3, token: "かけら", goal: "星まつり", open: "departA", end: "endingA", text: "星まつりの灯が、むらさきの影に食べられた。3つの町でかけらを集めて、灯をともしなおす冒険。", units: ["図形の性質", "場合の数と確率", "数学と人間の活動"] },
  { name: "数学Ⅱ", chart: "あれから数年、星の門", from: 8, size: 5, token: "かけら", goal: "星の門", open: "depart2", end: "ending2", text: "{name}たちは大きくなった。ナゼナシも、大きくなって帰ってきた。5つのかけらで星の門をひらき、ナゼナシに会いにいく冒険。", units: ["いろいろな式", "図形と方程式", "指数関数・対数関数", "三角関数", "微分・積分の考え"] },
  { name: "数学B", chart: "食べられた、あした", from: 13, size: 3, token: "かけら", goal: "あしたの町", open: "departB", end: "endingB", text: "ねむるナゼナシのわるい夢が、みんなの「あした」を食べてしまう。3つのかけらを集めて、まだない町を作る冒険。", units: ["数列", "統計的な推測", "数学と社会生活"] }
];
const planetsOf = k => Array.from({ length: COURSES[k].size }, (_, i) => COURSES[k].from + i);
const courseOf = ci => COURSES.findIndex(c => ci >= c.from && ci < c.from + c.size);

/* 科目を1つ足す。planets の1つは planets.js と同じ形で、任務(missions)に次の物もまとめて書く。選択肢は、正解を必ず先頭に書く(画面では順番が変わる)。
   name=ステージ名  aim=ねらい  after=解決したときのひとこと
   prep: 準備3問 [[問題の前のひとこと, 問題, 選択肢, 解説, ヒント], ...]
   real: 本番    { t: ひとこと, q: [問題, 選択肢, 解説], say: [選択肢ごとの、動きの説明], draw: 図, play: 動き }  (draw と play は figures.js と同じ形)
   問題とセリフの中では、x^{2} が上付き、a_{n} が下付きになる */
function addCourse(k, planets, scenes) {
  const ask = ([text, choices, why]) => [text, choices, 0, why];
  planets.forEach((p, n) => {
    const ci = COURSES[k].from + n;
    chapters[ci] = { title: p.unit, lessons: p.missions.map(m => [m.name, m.aim, ...ask(m.prep[0].slice(1))]) };
    p.missions.forEach((m, li) => {
      const key = `${ci}-${li}`; quizBank[key] = [ask(m.prep[1].slice(1)), ask(m.prep[2].slice(1))]; QTALK[key] = [...m.prep.map(x => x[0]), m.real.t]; HINT[key] = m.prep.map(x => x[4]);
      Fig.all[key] = { draw: m.real.draw, play: m.real.play, say: m.real.say }; m.real = ask(m.real.q);
    });
    PLANETS[ci] = p;
  });
  Object.assign(SCENES, scenes); COURSES[k].ready = true;
}

/* 図の動きの部品。play: acts(部品, 部品, ...) のように、順に動かす。i は選んだ答えの番号(0 が正解) */
const acts = (...list) => async (ui, i) => { for (const f of list) await f(ui, i); };
const Act = {
  tag: (id, words) => (ui, i) => { ui.el(id).textContent = words[i]; },                                              // 文字を、選んだ答えに変える
  move: (id, from, to, ms = 900, hop = 0) => (ui, i) => ui.move(id, from, to[i], ms, hop),                           // 物を動かす
  grow: (id, name, from, to, ms = 900) => (ui, i) => ui.run(ms, k => ui.set(id, { [name]: Fig.tools.lerp(from, to[i], Fig.tools.ease(k)) })),
  bar: (id, base, h, ms = 900) => (ui, i) => ui.run(ms, k => { const v = h[i] * Fig.tools.ease(k); ui.set(id, { y: base - v, height: v }); }), // 下から伸びる棒
  line: (id, pts, ms = 900) => (ui, i) => ui.run(ms, k => { const a = pts(i), m = Math.max(1, Math.round((a.length - 1) * k)); ui.set(id, { d: "M" + a.slice(0, m + 1).map(p => p.map(v => v.toFixed(1))).join("L") }); }), // 線をかく
  count: (q, n, color = "#2f9e5f", ms = 1000) => (ui, i) => ui.run(ms, k => ui.all(q).forEach((d, j) => { if (j < k * n[i]) d.style.fill = color; })),                                    // 点に色を付ける
  end: at => (ui, i) => { const p = Array.isArray(at[0]) ? at[i] : at; return i ? ui.bad(...p) : ui.good(...p); }     // 正解なら光り、まちがいなら×が出る
};
