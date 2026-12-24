/* 配線器具拾い: オフライン対応(tools/mksw.py が作る。直接書きかえない)
   - ページ本体: まずネットから最新を取りに行き、電波が悪ければ(4秒)保存済みのものを表示
   - データ・写真: 最初に全部保存し、そのあとは保存したものを使う。版が上がったら中身の変わったものだけ取り直す(電波なしでも写真が出る)
   アプリを更新したら tools/mksw.py を実行して CACHE の番号を1つ上げる */
const CACHE = "__CACHE__";
const FILES = __FILES__;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* 中身(ハッシュ)が前の版と同じファイルは、端末に残っているものを写す。変わったものだけ取り直す */
    let old = null, oh = {};
    for (const k of (await caches.keys()).filter((k) => k.startsWith("kigu-") && k !== CACHE)) {
      const o = await caches.open(k), m = await o.match("./__hash");
      if (m) { try { oh = await m.json(); old = o; } catch (err) {} }
    }
    const todo = Object.keys(FILES);
    const BATCH = 24, miss = new Set();
    for (let i = 0; i < todo.length; i += BATCH) {
      await Promise.all(todo.slice(i, i + BATCH).map(async (u) => {
        const had = old && oh[u] === FILES[u] && u.startsWith("./ph/") && await old.match(u);
        if (had) { await c.put(u, had); return; }
        try {
          const res = await fetch(new Request(u, { cache: "reload" }));
          if (!res.ok) throw new Error(u + " " + res.status);
          await c.put(u, res);
        } catch (err) {
          /* 写真は取れなくても更新を止めない(表示のときに取り、次の版でも取り直す)。ページ本体とデータは必須 */
          if (!u.startsWith("./ph/")) throw err;
          miss.add(u);
        }
      }));
    }
    await c.put("./__hash", new Response(JSON.stringify(Object.fromEntries(todo.filter((u) => !miss.has(u)).map((u) => [u, FILES[u]])))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("kigu-") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function withTimeout(p, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (err) => { clearTimeout(t); reject(err); });
  });
}

async function pageFromCache() {
  const c = await caches.open(CACHE);
  return (await c.match("./index.html")) || (await c.match("./"));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return; // 版の番号を見るとき(index.html の ds-up)は、いつもネットの分
  const isPage = req.mode === "navigate" || /(\/|\/index\.html)$/.test(url.pathname);

  if (isPage) {
    e.respondWith((async () => {
      const net = fetch(req.url, { cache: "no-cache" }).then(async (res) => {
        if (res && res.ok && (await res.clone().text()).includes('APP_V="' + CACHE + '"')) { // 同じ版の画面だけしまう
          const c = await caches.open(CACHE);
          await c.put("./index.html", res.clone());
        }
        return res;
      });
      try {
        const res = await withTimeout(net, 4000);
        if (res && res.ok) return res;
      } catch (_) { /* 電波なし・遅い */ }
      return (await pageFromCache()) || net;
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    const v = url.searchParams.get("v"), same = !v || CACHE === "kigu-" + v; // 画面と版のちがう js は使わない(混ざると品番が狂う)
    if (hit && same) return hit;
    try {
      const res = await (hit ? withTimeout(fetch(req), 8000) : fetch(req));
      if (res && res.ok) { if (same) c.put(req, res.clone()); return res; }
      return hit || res;
    } catch (err) { if (hit) return hit; throw err; } // 電波なし・8秒待っても来ないときだけ、手元の js
  })());
});
