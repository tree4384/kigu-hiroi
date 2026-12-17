/* 配線器具拾い: オフライン対応(tools/mksw.py が作る。直接書きかえない)
   - ページ本体: まずネットから最新を取りに行き、電波が悪ければ(4秒)保存済みのものを表示
   - データ・写真: 最初に全部保存し、そのあとは保存したものを使う(電波なしでも写真が出る)
   アプリを更新したら tools/mksw.py を実行して CACHE の番号を1つ上げる */
const CACHE = "__CACHE__";
const FILES = __FILES__;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* 版を上げたら全部取り直す(同じ名前でも中身が変わっていることがあるため) */
    const todo = FILES.slice();
    const BATCH = 24;
    for (let i = 0; i < todo.length; i += BATCH) {
      await Promise.all(todo.slice(i, i + BATCH).map(async (u) => {
        const res = await fetch(new Request(u, { cache: "reload" }));
        if (!res.ok) throw new Error(u + " " + res.status);
        await c.put(u, res);
      }));
    }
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
  const isPage = req.mode === "navigate" || /(\/|\/index\.html)$/.test(url.pathname);

  if (isPage) {
    e.respondWith((async () => {
      const net = fetch(req.url, { cache: "no-cache" }).then(async (res) => {
        if (res && res.ok) {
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
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) c.put(req, res.clone());
    return res;
  })());
});
