# ORBIT MATH I

数学Iの教科書範囲をベースにした、ブラウザだけで動く学習サイトです。`index.html` を開くと動きます。

公開先: https://ssmiley0813-spec.github.io/Sakura/ (`main` を更新すると反映されます)

- `scenario.js`: 登場人物、全12場面のセリフ、22ステージの会話。セリフはここだけを編集します。
- `scenes.js`: 会話シーンの再生と背景のドット絵
- `quiz.js`: 各ステージの追加問題と、3問正解で修了にする仕組み
- `app.js`: 画面、ラボ、探究、学習記録(ブラウザの localStorage に保存)
- `styles.css`: デザイン
- `assets/`: キャラクターの画像

`scenario.js` の `TALKS` と `quiz.js` の問題は、`app.js` の `chapters` の並び順に対応しています。ステージの順番を変えるときは、合わせて直してください。

JS や CSS を更新したら、`index.html` の `?v=` の番号も変えると、見る人にすぐ新しい版が届きます。

教材本文・図版・設問は転載せず、章・節の範囲をもとにオリジナルで作成しています。
