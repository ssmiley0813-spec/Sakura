/* 公開サイトが新しくなったことを知らせる。開いたままの画面や、ブラウザーが覚えている前の版(最大10分)で遊び続けないようにする。
   いま動いている版(このファイルの ?v=)と、公開中の index.html の ?v= をくらべる。読むのは自分のサイトの index.html だけで、何も送らない。
   開いてすぐで、まだタイトルにいるときは、自動で読みこみ直す。そのほかは「読みこむ」のボタンを出す(会話や問題の途中は、画面の後ろにあり、終わると見える)。セーブはブラウザーの中なので消えない */
const Update = (() => {
  const now = document.currentScript.src.split("?v=")[1], KEY = "orbit-math-reload"; let last = -9e9, bar = null;
  const tried = v => { try { return sessionStorage.getItem(KEY) === v; } catch (e) { return true; } }; // 同じ版を2回は読みこみ直さない
  const load = v => { try { sessionStorage.setItem(KEY, v); } catch (e) { /* 覚えられなくても、読みこみ直しはできる */ } location.reload(); };
  async function check(first) {
    if (!now || !location.protocol.startsWith("http") || document.hidden || performance.now() - last < 60e3) return; last = performance.now();
    let v; try { const r = await fetch(location.pathname, { cache: "reload" }); if (!r.ok) return; v = (await r.text()).match(/update\.js\?v=(\w+)/)?.[1]; } catch (e) { return; } // つながらないときは、次のときに見る
    if (!v || v === now || tried(v) || bar) return;
    if (first && screen === "title" && !busy && !document.querySelector("dialog[open]")) return load(v);
    bar = document.createElement("div"); bar.className = "new-version"; bar.setAttribute("role", "status"); bar.innerHTML = `<span>ゲームが新しくなりました</span><button type="button">読みこむ</button>`; document.body.append(bar);
    bar.querySelector("button").onclick = () => load(v);
  }
  check(true); document.addEventListener("visibilitychange", () => check()); setInterval(() => check(), 5 * 60e3);
  return { check };
})();
