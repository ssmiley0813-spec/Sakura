/* 学習の記録。問題ごとに、初めて解いたときの正誤、解いた回数、ヒントを使った回数、最後に解いた日を残す。「今日の任務」(today.js)が、出す問題を選ぶのに使う。
   この端末の中だけに保存する(localStorage の orbit-math-study、-2、-3。セーブデータ1つに1つ)。
   state には入れないこと。state に入れると、PCとスマホの連携(link.js)で外へ送られ、引き継ぎコードにも入る。
   q = { 問題の番号: { f: 初めて解いたとき、まちがえずに正解したか(1か0)  n: 解いた回数  c: まちがいもヒントもなしで正解した回数  m: まちがえた回数  h: ヒントを使った回数
                      d: 最後に解いた日(通し番号)  w: 復習がいるか(2=まちがえた、1=ヒントで正解した、0=もうだいじょうぶ) } }
     問題の番号は "d:0-1:3"(任務の練習。drills の set の番号、本番は r)か、"r:0-1#2"(再襲来の作り方 raid-*.js の番号)。どちらも : のあとが「町-任務」
   day = 今日の任務の中身(today.js)
   試し方: node test/study.test.js */
const Study = (() => {
  const keyOf = n => `orbit-math-study${n === 1 ? "" : `-${n}`}`, isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
  const num = (x, max) => Number.isInteger(x) ? Math.min(max, Math.max(0, x)) : 0, ID = /^(d:\d{1,2}-\d:(\d{1,2}|r)|r:\d{1,2}-\d#\d{1,2})$/;
  const dayNo = (d = Live.clock()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  // 読んだ記録の形を確かめる。こわれている分は捨てる
  function tidy(r) {
    const out = { q: {}, day: null }; if (!isObj(r)) return out;
    for (const [id, x] of Object.entries(isObj(r.q) ? r.q : {})) if (ID.test(id) && isObj(x)) out.q[id] = { f: num(x.f, 1), n: num(x.n, 9999), c: num(x.c, 9999), m: num(x.m, 9999), h: num(x.h, 9999), d: num(x.d, 99999), w: num(x.w, 2) };
    if (isObj(r.day)) out.day = r.day; return out; // 今日の任務の形は today.js が確かめる
  }
  function data(n = Save.now()) { try { return tidy(JSON.parse(Save.store.get(keyOf(n)))); } catch (e) { return tidy(null); } }
  const put = (s, n = Save.now()) => Save.store.set(keyOf(n), JSON.stringify(s));
  const drop = n => Save.store.del(keyOf(n)), copy = (from, to) => put(data(from), to);
  const lessonOf = id => id.slice(2).split(/[:#]/)[0];

  /* 1回分の結果を、前の記録に足す。miss=まちがえた数  help=ヒントか「1歩ずつ」を使ったか  end=最後まで解いたか */
  function add(was, { miss, help, end, day }) {
    const x = was || { f: miss ? 0 : 1, n: 0, c: 0, m: 0, h: 0, d: 0, w: 0 }, clean = end && !miss && !help;
    return { f: x.f, n: x.n + 1, c: x.c + (clean ? 1 : 0), m: x.m + miss, h: x.h + (help ? 1 : 0), d: day, w: miss ? 2 : help ? Math.max(1, x.w) : clean ? Math.max(0, x.w - 1) : x.w };
  }
  let now = null; // いま解いている問題
  /* 問題を1つ始める。まちがえたら miss、ヒントを使ったら help、解き終わったら done を呼ぶ。
     まちがえた時点で書くので、途中でやめても、まちがえたことは残る。何もしないでやめたときは、何も残らない */
  function open(id) {
    now = null; if (!id) return { miss() {}, help() {}, done: () => true };
    const slot = Save.now(), was = data(slot).q[id], t = { miss: 0, help: false, end: false };
    const write = () => { const s = data(slot); s.q[id] = add(was, { ...t, day: dayNo() }); put(s, slot); };
    return now = { miss() { t.miss++; write(); }, help() { t.help = true; if (t.miss) write(); }, done() { t.end = true; write(); now = null; return !t.miss && !t.help; } };
  }
  // 類題をひとりで解けたとき、もとの問題の「復習がいる」を1つ下げる
  function settle(id) { const s = data(), x = s.q[id]; if (!x?.w) return; x.w--; put(s); }
  // 任務ごとのまとめ { "0-1": { n: 解いた回数, c: ひとりで正解した回数, d: 最後に解いた日, w: 復習がいる問題の数, rate: できぐあい } }。rate は、回数が少ないうちは 0.5 に近い
  function lessons(q = data().q) {
    const out = {}; for (const [id, x] of Object.entries(q)) { const o = out[lessonOf(id)] ||= { n: 0, c: 0, d: 0, w: 0 }; o.n += x.n; o.c += x.c; o.d = Math.max(o.d, x.d); o.w += x.w ? 1 : 0; }
    for (const o of Object.values(out)) o.rate = (o.c + 1) / (o.n + 2); return out;
  }
  // 問題の途中で「公式ヒント」を開いたら、ヒントを使ったことにする。会話のあいだに開いた分は数えない
  if (typeof document !== "undefined") document.addEventListener("click", e => { if (now && document.querySelector(".scene .work .work-now *") && e.target.closest?.("[data-hint]")) now.help(); }, true);
  return { data, put, drop, copy, open, add, tidy, settle, lessons, lessonOf, dayNo };
})();
if (typeof module !== "undefined") module.exports = Study;
