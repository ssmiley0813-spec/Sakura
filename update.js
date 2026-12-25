/* 公開サイトが新しくなったことを知らせる。開いたままの画面や、ブラウザーが覚えている前の版(最大10分)で遊び続けないようにする。
   いま動いている版(このファイルの ?v=)と、公開中の index.html の ?v= をくらべる。読むのは自分のサイトの index.html だけで、何も送らない。
   開いてすぐで、まだタイトルにいるときは、自動で読みこみ直す。そのほかは、画面の中央に「読みこむ」のボタンを出し、まわりを薄暗くする(咲良さんの指示)。会話や問題、案内の途中は待って、終わってから出す。セーブはブラウザーの中なので消えない */
const Update = (() => {
  const now = document.currentScript.src.split("?v=")[1], KEY = "orbit-math-reload"; let last = -9e9, bar = null;
  const tried = v => { try { return sessionStorage.getItem(KEY) === v; } catch (e) { return true; } }; // 同じ版を2回は読みこみ直さない
  const load = v => { try { sessionStorage.setItem(KEY, v); } catch (e) { /* 覚えられなくても、読みこみ直しはできる */ } location.reload(); };
  async function check(first) {
    if (!now || !location.protocol.startsWith("http") || document.hidden || performance.now() - last < 60e3) return; last = performance.now();
    let v; try { const r = await fetch(location.pathname, { cache: "reload" }); if (!r.ok) return; v = (await r.text()).match(/update\.js\?v=(\w+)/)?.[1]; } catch (e) { return; } // つながらないときは、次のときに見る
    if (!v || v === now || tried(v) || bar) return;
    if (first && screen === "title" && !busy && !document.querySelector("dialog[open]")) return load(v);
    bar = document.createElement("dialog"); bar.className = "new-version"; bar.setAttribute("aria-labelledby", "newVersion");
    bar.innerHTML = `<h2 id="newVersion">ゲームが新しくなりました</h2><p>読みこむと、新しい版で遊べます。セーブは消えません。</p><button type="button" class="btn wide" data-load>読みこむ</button><button type="button" class="new-later">あとで</button>`;
    bar.onclick = e => { if (e.target.closest("[data-load]")) load(v); else if (e.target.closest(".new-later")) bar.close(); }; // 「あとで」のあとは、次に開くまで出さない
    const open = () => { if (busy || document.querySelector("dialog[open]") || Guide.on()) return setTimeout(open, 800); document.body.append(bar); bar.showModal(); }; open();
  }
  check(true); document.addEventListener("visibilitychange", () => check()); setInterval(() => check(), 5 * 60e3);
  return { check };
})();
