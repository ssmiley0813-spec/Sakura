/* 「本番」の問題に付ける図(SVG)。答えの数値は図に書かない。 */
const Fig = (() => {
  const wrap = (body, w = 300, h = 150) => `<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" aria-label="問題の図">${body}</svg>`;
  const T = (s, x, y, cls = "") => `<text x="${x}" y="${y}" class="${cls}">${s}</text>`;
  // 高さのグラフ。f は放物線、x0〜x1 を描く。extra は (X, Y) を受けとって追加の図を返す
  function para(f, x0, x1, ymax, extra = () => "", xLabel = "x") {
    const X = x => 34 + (x / Math.max(x1, 1)) * 230, Y = y => 124 - y / ymax * 104, pts = [];
    for (let i = 0; i <= 60; i++) { const x = x0 + (x1 - x0) * i / 60; pts.push(`${X(x).toFixed(1)},${Y(f(x)).toFixed(1)}`); }
    return wrap(`<path class="axis" d="M24 124H284M34 136V10"/>${extra(X, Y)}<polyline class="curve" points="${pts.join(" ")}"/><circle class="dot" cx="${X(x0)}" cy="${Y(f(x0))}" r="4"/>${T(xLabel, 286, 128)}${T("y", 22, 14)}`);
  }
  const rad = d => d * Math.PI / 180;
  return {
    floor: () => wrap(`<rect class="fill" x="70" y="18" width="160" height="112"/><rect class="hole" x="70" y="18" width="80" height="80"/>${T("機械 x²", 88, 62)}${T("x+3", 140, 146)}${T("x+2", 34, 78)}${T("x", 106, 112)}${T("x", 156, 62)}`),
    plate: () => wrap(`<rect class="fill" x="70" y="22" width="170" height="96"/>${T("面積 x²+7x+10", 106, 74)}${T("x+2", 34, 74)}${T("？", 148, 138, "ask")}`),
    venn: () => wrap(`<rect class="box" x="16" y="8" width="268" height="134"/><circle class="fill" cx="120" cy="78" r="50"/><circle class="fill2" cx="180" cy="78" r="50"/>${T("全体 40人", 24, 26)}${T("マスク", 78, 82)}${T("25人", 82, 98)}${T("ライト", 188, 82)}${T("22人", 192, 98)}${T("12人", 137, 82)}${T("？", 262, 132, "ask")}`),
    para0: () => para(x => -x * x + 6 * x, 0, 6, 13, (X, Y) => `<path class="guide" d="M${X(2)} 124V${Y(8)}"/><path class="warn" d="M34 ${Y(12)}H284"/>${T("鳥の群れ 12m", 200, Y(12) - 4)}${T("2秒後", X(2) - 14, 140)}`),
    para1: () => para(x => -((x - 4) ** 2) + 10, .85, 7.15, 11.5, (X, Y) => `<circle class="ringo" cx="${X(4)}" cy="${Y(10)}" r="9"/>${T("輪 (？, ？)", X(4) + 14, Y(10) + 2, "ask")}`),
    para2: () => para(x => -x * x + 6 * x + 2, 0, 6.3, 13, (X, Y) => `<path class="warn" d="M34 ${Y(12)}H284"/>${T("天井 12m", 226, Y(12) - 4)}<path class="guide" d="M${X(3)} 124V${Y(11)}"/>${T("？", X(3) + 5, 80, "ask")}`),
    para3: () => para(x => -x * x + 6 * x + 7, 0, 7, 18, (X, Y) => `<rect class="fill" x="${X(7) - 16}" y="124" width="32" height="7"/>${T("？", X(7) - 5, 146, "ask")}`),
    para4: () => para(x => -x * x + 8 * x, 0, 8, 18, (X, Y) => `<rect class="fill" x="34" y="${Y(17.5)}" width="240" height="${Y(12) - Y(17.5)}"/><path class="guide" d="M34 ${Y(12)}H284"/>${T("12m以上", 226, Y(12) - 5)}`),
    tower: () => wrap(`<path class="tri" d="M80 130H150V8.8Z"/><path class="guide" d="M150 130V9"/>${T("60°", 92, 126)}${T("20 m", 102, 145)}${T("？", 158, 74, "ask")}${T("塔", 158, 22)}`),
    rope: () => wrap(`<path class="tri" d="M60 130H220V10Z"/>${T("θ", 88, 125)}${T("ロープ 20 m", 66, 66)}${T("？", 136, 147, "ask")}`),
    arm: () => { const x = 170 + 100 * Math.cos(rad(120)), y = 122 - 100 * Math.sin(rad(120)); return wrap(`<path class="axis" d="M50 122H280"/><path class="tri" d="M170 122L${x} ${y}"/><path class="guide" d="M${x} ${y}V122"/><path class="curve" d="M196 122A26 26 0 0 0 ${170 + 26 * Math.cos(rad(120))} ${122 - 26 * Math.sin(rad(120))}"/>${T("120°", 194, 100)}${T("10 m", 154, 62)}${T("？", 138, 142, "ask")}${T("根元", 164, 140)}`); },
    canyon: () => { const s = 1.9, B = [70 + 80 * s, 130], C = [70 + 50 * s * Math.cos(rad(60)), 130 - 50 * s * Math.sin(rad(60))]; return wrap(`<path class="tri" d="M70 130L${B} L${C}Z"/>${T("A", 54, 134)}${T("B", B[0] + 6, 134)}${T("C", C[0] - 4, C[1] - 6)}${T("60°", 88, 125)}${T("80 m", 134, 147)}${T("50 m", 54, 88)}${T("橋 ？", 172, 82, "ask")}`); },
    freq: () => `<table class="figtable"><caption>40日分の風速</caption><tr><th>風速（以上〜未満）</th><td>0〜10</td><td>10〜20</td><td>20〜30</td><td>30〜40</td></tr><tr><th>度数（日）</th><td>6</td><td>18</td><td>12</td><td>4</td></tr></table>`,
    scatter: () => wrap(`<path class="axis" d="M40 128H280M40 128V10"/>${[[1, 9], [1.6, 8.2], [2, 8.8], [2.7, 7], [3.2, 7.6], [4, 6], [4.4, 6.6], [5, 5], [5.8, 5.4], [6.3, 4], [7, 4.3], [7.5, 2.8], [8.2, 3.1], [9, 1.8]].map(([x, y]) => `<circle class="dot" cx="${40 + x * 24}" cy="${128 - y * 12}" r="4"/>`).join("")}${T("明るさ →", 226, 145)}${T("風速", 8, 16)}`)
  };
})();
