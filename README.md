# ORBIT MATH I

5つの惑星をめぐりながら数学Iを学ぶ、宇宙探索の学習サイトです。
公開先: https://ssmiley0813-spec.github.io/Sakura/ (main に push すると GitHub Pages に反映)

## 画面
タイトル → 星図 → 惑星 → 任務(依頼 → 準備3問 → 本番1問 → 解決)。画面は1つずつ切り替わります。
どの画面でも上のロードマップに、いまの惑星と任務が出ます。

はじめての人には、プロローグのあとに船内のチュートリアル(足し算3問)と、星図の操作案内が出ます。「記録」の航海日誌からもう一度見られます。

## ファイル
- lessons.js: 5章・22ステージと、準備の1問目
- quiz.js: 準備の2・3問目と、出題の処理
- planets.js: 惑星、22の任務の依頼、その数学が必要な理由、本番の問題
- scenario.js: 登場人物と会話シーン
- scenes.js: 会話シーンの再生と背景 / field.js: 惑星と星図のドット絵 / figures.js: 本番の動く図と、選択肢ごとの説明(planets.js の選択肢を変えたら、こちらの順番もそろえる)
- app.js: 画面の切り替え、進捗の保存(localStorage) / styles.css: デザイン

lessons.js、quiz.js、planets.js の並び(章-ステージ)は同じ順番です。
JS、CSS、画像を変えたら、index.html と scenes.js の `?v=` も変えてください。
