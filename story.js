(() => {
  const notes = {
    "3x²y の次数は？": ["3", "次数は文字に付いた指数の和。係数の 3 は数えず、x² の 2 と y の 1 を足して 3。"],
    "(x+2)(x+3) を展開すると？": ["x²+5x+6", "分配法則で x²+3x+2x+6 とし、同類項 3x+2x を 5x にまとめる。"],
    "x²-9 を因数分解すると？": ["(x-3)(x+3)", "x²-3² は平方差。a²-b²=(a-b)(a+b) を使う。"],
    "√49 の値は？": ["7", "√ は 0 以上の平方根を表す記号。7²=49 なので √49=7。"],
    "-2x < 6 を解くと？": ["x > -3", "両辺を -2 で割ると不等号の向きが反転し、x>-3。"],
    "A={1,2,3} のとき、2 は A に？": ["属する", "2 は集合 A の要素なので、記号では 2∈A と書く。"],
    "A∩B は何を表す？": ["両方に属する", "∩ は共通部分。A と B の両方に入る要素の集合を表す。"],
    "『pならばq』の p を何という？": ["仮定", "p→q では p が出発点の条件（仮定）、q が結論。"],
    "p→q の対偶は？": ["¬q→¬p", "結論 q を否定して仮定側へ、仮定 p を否定して結論側へ移す。"],
    "y=x² の値域は？": ["y≧0", "x² はどんな実数でも 0 以上で、x=0 のとき 0 をとる。"],
    "y=(x-2)² の頂点は？": ["(2,0)", "y=(x-p)²+q の頂点は (p,q)。ここでは p=2、q=0。"],
    "上に開く放物線の頂点では？": ["最小値", "a>0 の放物線は上に開くため、頂点が一番低く最小値になる。"],
    "x²-4=0 の解は？": ["x=±2", "x²=4 より、2²=4 かつ (-2)²=4。したがって x=±2。"],
    "x²-1>0 の解は？": ["x<-1 または x>1", "(x-1)(x+1)>0。2つの因数が同符号となる外側の範囲を選ぶ。"],
    "sinθ は？": ["対辺/斜辺", "直角三角形で sinθ は、角 θ の向かい側の辺÷斜辺。"],
    "sin²θ+cos²θ は？": ["1", "三角比の基本関係式 sin²θ+cos²θ=1 を用いる。"],
    "sin 150° の値は？": ["1/2", "sin(180°-θ)=sinθ。よって sin150°=sin30°=1/2。"],
    "余弦定理を主に使う場面は？": ["2辺とその間の角が分かる", "余弦定理 a²=b²+c²-2bc cosA は、2辺とその間の角から残りの辺を求められる。"],
    "階級に入る値の個数を？": ["度数", "各階級に属するデータの個数を度数という。"],
    "中央に位置する値を？": ["中央値", "並べたデータの中央の値が中央値。平均値とは別の代表値。"],
    "標準偏差が大きいときは？": ["散らばりが大きい", "標準偏差は平均からの散らばりの大きさを示す。大きいほど広がっている。"],
    "右上がりの傾向は？": ["正の相関", "一方が増えると他方も増える傾向を正の相関という。因果関係とは限らない。"]
  };
  const story = [["ACT 01","失われた演算コード","数式エンジン室","変数の霧で止まった演算炉を再起動する。式を部品に分け、計算の規則を取り戻そう。"],["ACT 02","途切れた信号","論理通信塔","観測基地との通信が混線中。集合と命題のルールで、正しいメッセージだけを選び出そう。"],["ACT 03","ずれた帰還軌道","軌道制御ドーム","帰還船の放物線軌道がずれている。グラフを読み、最適な進路を見つけよう。"],["ACT 04","遠い灯台の座標","星間測量デッキ","見えない灯台までの距離を測る。三角比を使い、星図に正しい座標を刻もう。"],["ACT 05","明日への観測記録","観測記録庫","集めたデータから未来の航路を考える。代表値と散らばりを読み、ORBITの旅を完成させよう。"]];
  const css = [".story-brief{display:grid;grid-template-columns:112px 1fr;gap:22px;align-items:center;margin:24px 0 30px;padding:24px;border:1px solid #40547d;border-radius:18px;background:linear-gradient(135deg,#172348,#0e1830)}.story-brief h2{margin:5px 0 8px}.story-brief p{margin:0;color:#bfd0ef}.story-quote{color:#d9caff!important;font-weight:700;margin-top:12px!important}.aoi-pixel{position:relative;width:88px;height:104px;filter:drop-shadow(0 0 14px #6de2ff88);image-rendering:pixelated}.aoi-pixel i,.aoi-pixel b,.aoi-pixel em{position:absolute;display:block}.aoi-pixel i{width:56px;height:48px;left:16px;top:2px;background:#74d9ff;border:7px solid #26345f;box-sizing:border-box;box-shadow:0 0 0 6px #0a1430,12px 6px 0 #a58bff}.aoi-pixel em{width:34px;height:10px;left:27px;top:20px;background:#13264e;box-shadow:0 0 0 4px #d8f8ff}.aoi-pixel b{width:50px;height:48px;left:19px;top:54px;background:#5365a9;border:7px solid #26345f;box-sizing:border-box;box-shadow:-8px 9px 0 -2px #a58bff,48px 9px 0 -2px #a58bff}.aoi-pixel:after{content:'AOI';position:absolute;bottom:-18px;left:17px;font:700 10px monospace;color:#aeefff;letter-spacing:2px}.hero-guide{display:flex;gap:18px;align-items:center;margin-top:18px;padding-top:14px;border-top:1px solid #435276}.hero-guide .aoi-pixel{transform:scale(.72);transform-origin:left center;width:65px;margin-right:-10px}.hero-guide p{margin:0;color:#c8d8f4}.chapter-story{margin:16px 0 0;padding:15px 17px;border-left:3px solid #a58bff;background:#131e3b;border-radius:0 10px 10px 0}.chapter-story b{color:#b9a8ff;font:700 12px monospace;letter-spacing:.08em}.chapter-story p{margin:7px 0 0;color:#ccd8ee}.aoi-note{color:#9eeaff!important;font-size:.92em}.quiz-explanation{margin-top:14px;padding:14px 16px;border:1px solid #586b9a;background:#152345;border-radius:12px;color:#eaf3ff;line-height:1.7}.quiz-explanation strong{color:#71edb5}.quiz-explanation span{display:block;color:#c9d6ea;margin-top:5px}@media(max-width:600px){.story-brief{grid-template-columns:1fr}.story-brief .aoi-pixel{margin:auto}}"].join('');
  const addStyle=()=>{if(!document.querySelector('#orbit-story-style')){const e=document.createElement('style');e.id='orbit-story-style';e.textContent=css;document.head.append(e)}};
  const sprite=()=>'<div class="aoi-pixel" aria-label="ナビゲーター・アオのドット絵"><i></i><em></em><b></b></div>';
  const decorate=()=>{addStyle();const h=document.querySelector('#view h1');if(!h)return;if(h.textContent.includes('数学I 学習マップ')){h.textContent='ORBIT 再起動航路';const l=document.querySelector('#view .lede');if(l)l.textContent='漂流した学習船 ORBIT を、数学Iの5つの航路で再起動しよう。各ミッションの解答後には、アオが理由を解説します。';if(!document.querySelector('.story-brief')){const b=document.createElement('section');b.className='story-brief';b.innerHTML=sprite()+'<div><p class="eyebrow">MISSION BRIEF</p><h2>航行データを回収せよ</h2><p>ORBITは「変数の霧」に迷い込んだ。5つの区画を修復し、帰還のための数式航路を完成させよう。</p><p class="story-quote">アオ「答えにたどり着く道筋こそ、次の星へ進む地図になるよ。」</p></div>';h.parentNode.insertBefore(b,h.nextSibling.nextSibling)}document.querySelectorAll('.chapter').forEach((c,i)=>{if(c.querySelector('.chapter-story'))return;const s=story[i];if(!s)return;const x=document.createElement('div');x.className='chapter-story';x.innerHTML='<b>'+s[0]+' / '+s[1]+'</b><p>'+s[3]+'</p><p class="aoi-note">アオ「'+s[2]+'で待っているよ。」</p>';c.append(x)})}if(h.textContent.includes('数式を手がかりに')){h.innerHTML='数式を手がかりに、<br>ORBITを帰還させよう。';const hero=document.querySelector('.hero');if(hero&&!hero.querySelector('.hero-guide'))hero.insertAdjacentHTML('beforeend','<div class="hero-guide">'+sprite()+'<p><b>ナビゲーター・アオ</b><br>「最初の答えを一緒に確かめよう。解答のあとに、考え方も表示するね。」</p></div>')}};
  const explain=()=>{const d=document.querySelector('#lessonDialog');if(!d||!d.open||d.querySelector('.quiz-explanation'))return;const q=d.querySelector('.mini-quiz p'),f=d.querySelector('.quiz-feedback'),n=q&&notes[q.textContent.trim()];if(!n||!f)return;const b=document.createElement('div');b.className='quiz-explanation';b.innerHTML='<strong>解答：'+n[0]+'</strong><span>解説：'+n[1]+'</span>';f.insertAdjacentElement('afterend',b)};
  document.addEventListener('click',e=>{if(e.target.closest('[data-view]'))setTimeout(decorate,0);if(e.target.closest('.answer'))setTimeout(explain,0)});setTimeout(decorate,0);
})();
