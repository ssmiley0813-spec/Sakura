/* いちばん後ろの背景の色。「設定」で選ぶ。開いた瞬間から選んだ色で出すため、index.html の先頭(head)で読み込む。
   色を足す、変えるときは COLORS だけを直す(先頭が標準の色)。上に白い文字がのるので、白との明るさの比が 4.5 以上になる濃さにする。
   選んだ色は、音の設定と同じく、セーブデータとは別に端末に保存する(localStorage の orbit-math-back)。 */
const Theme = (() => {
  const KEY = "orbit-math-back", COLORS = { ai: ["藍色", "#3e5196"], mori: ["森の緑", "#3b6a5c"], fuji: ["藤色", "#64568f"], ume: ["梅色", "#874f63"] };
  let now = "ai";
  try { const old = localStorage.getItem(KEY); if (Object.hasOwn(COLORS, old)) now = old; } catch (e) { /* 読めないときは標準の色 */ }
  function paint() { const c = COLORS[now][1]; document.documentElement.style.setProperty("--back", c); document.querySelector("meta[name=theme-color]")?.setAttribute("content", c); }
  const panel = () => `<section class="win" id="backColor"><h2 class="win-head">背景の色</h2><div class="win-body"><div class="back-colors">${Object.entries(COLORS).map(([id, [name, c]]) => `<button type="button" data-back="${id}" aria-pressed="${id === now}"><i style="background:${c}" aria-hidden="true"></i><span>${name}</span></button>`).join("")}</div><p>押すと、すぐに変わります。問題や会話の画面のまわりも、同じ色になります。色は、この端末のブラウザに保存されます。</p></div></section>`;
  function click(d) {
    if (!Object.hasOwn(COLORS, d.back ?? "")) return false;
    now = d.back; paint(); try { localStorage.setItem(KEY, now); } catch (e) { /* 保存できなくても、閉じるまでは変わる */ }
    document.querySelectorAll("[data-back]").forEach(b => b.setAttribute("aria-pressed", b.dataset.back === now)); return true;
  }
  paint(); return { panel, click };
})();
