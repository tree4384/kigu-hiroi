/* 配線器具拾い: オフライン対応(tools/mksw.py が作る。直接書きかえない)
   - ページ本体: まずネットから最新を取りに行き、電波が悪ければ(4秒)保存済みのものを表示
   - データ・写真: 最初に全部保存し、そのあとは保存したものを使う(電波なしでも写真が出る)
   アプリを更新したら tools/mksw.py を実行して CACHE の番号を1つ上げる */
const CACHE = "kigu-1";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./amx.js", "./spx.js", "./phx1.js", "./phx2.js", "./phx3.js", "./phx4.js", "./phx5.js", "./phx6.js", "./phx7.js", "./phx8.js", "./phx9.js", "./phx10.js", "./phx11.js", "./phx12.js", "./phx13.js", "./phx14.js", "./phx15.js", "./phx16.js", "./phx17.js", "./phx18.js", "./ph/1141A.jpg", "./ph/1141N-100.jpg", "./ph/1141N-200.jpg", "./ph/1161A.jpg", "./ph/1161N-100.jpg", "./ph/1161N-200.jpg", "./ph/1161N-400.jpg", "./ph/3110-L5.jpg", "./ph/3120.jpg", "./ph/3210-L5.jpg", "./ph/3220-L6.jpg", "./ph/3240-L8.jpg", "./ph/3310-L5.jpg", "./ph/3320-L6.jpg", "./ph/4240-L16.jpg", "./ph/4310-L14.jpg", "./ph/4320-L15.jpg", "./ph/7110GD.jpg", "./ph/7120GD.jpg", "./ph/7210GD.jpg", "./ph/BS-C.jpg", "./ph/CS-55GE.jpg", "./ph/CS-5GE.jpg", "./ph/CS-ITGE.jpg", "./ph/DC1111E_W_.jpg", "./ph/DC1121_W_.jpg", "./ph/DC1133_W_.jpg", "./ph/DC1171E.jpg", "./ph/DC1271EET_W_.jpg", "./ph/DC1272EET_W_.jpg", "./ph/DC1272E_W_.jpg", "./ph/DC1272_W_.jpg", "./ph/DC1282E_W_.jpg", "./ph/DC1292.jpg", "./ph/DC2042E.jpg", "./ph/DG6128N.jpg", "./ph/DS1071_W_.jpg", "./ph/DS1073_W_.jpg", "./ph/HBP-1U_PW.jpg", "./ph/JE-55G.jpg", "./ph/JE-5G.jpg", "./ph/JEC-BN-1.jpg", "./ph/JEC-BN-1CR.jpg", "./ph/JEC-BN-1GR.jpg", "./ph/JEC-BN-2.jpg", "./ph/JEC-BN-3.jpg", "./ph/JEC-BN-3GR.jpg", "./ph/JEC-BN-3MLCR.jpg", "./ph/JEC-BN-4.jpg", "./ph/JEC-BN-4GR.jpg", "./ph/JEC-BN-55.jpg", "./ph/JEC-BN-555.jpg", "./ph/JEC-BN-55E.jpg", "./ph/JEC-BN-55G.jpg", "./ph/JEC-BN-55GE.jpg", "./ph/JEC-BN-55GEF.jpg", "./ph/JEC-BN-5E.jpg", "./ph/JEC-BN-5GE.jpg", "./ph/JEC-BN-9.jpg", "./ph/JEC-BN-99G.jpg", "./ph/JEC-BN-9G.jpg", "./ph/JEC-BN-ITGE.jpg", "./ph/JEC-BN-LIG.jpg", "./ph/JEC-BN-LIGE.jpg", "./ph/NDG1111_K_.jpg", "./ph/NDG1111_WW_.jpg", "./ph/NDG1112_WW_.jpg", "./ph/NDG1113_K_.jpg", "./ph/NDG1113_WW_.jpg", "./ph/NDG1114_WW_.jpg", "./ph/NDG1314_WW_.jpg", "./ph/NDG1321_WW_.jpg", "./ph/NDG1323_WW_.jpg", "./ph/NDG1421_WW_.jpg", "./ph/NDG1423_WW_.jpg", "./ph/NDG2111E_CW_.jpg", "./ph/NDG2111E_WW_.jpg", "./ph/NDG2111_CW_.jpg", "./ph/NDG2111_HT_.jpg", "./ph/NDG2111_K_.jpg", "./ph/NDG2111_WW_.jpg", "./ph/NDG2113_CW_.jpg", "./ph/NDG2113_HT_.jpg", "./ph/NDG2113_WW_.jpg", "./ph/NDG2122E_CW_.jpg", "./ph/NDG2122E_HT_.jpg", "./ph/NDG2122E_K_.jpg", "./ph/NDG2122E_WW_.jpg", "./ph/NDG2122S_CW_.jpg", "./ph/NDG2122S_WW_.jpg", "./ph/NDG2122_CW_.jpg", "./ph/NDG2122_HT_.jpg", "./ph/NDG2122_K_.jpg", "./ph/NDG2122_WW_.jpg", "./ph/NDG2181E_CW_.jpg", "./ph/NDG2181E_WW_.jpg", "./ph/NDG2181_CW_.jpg", "./ph/NDG2181_HT_.jpg", "./ph/NDG2181_WW_.jpg", "./ph/NDG2182_CW_.jpg", "./ph/NDG2182_HT_.jpg", "./ph/NDG2182_WW_.jpg", "./ph/NDG2187E_CW_.jpg", "./ph/NDG2187E_HT_.jpg", "./ph/NDG2187E_WW_.jpg", "./ph/NDG2311E_WW_.jpg", "./ph/NDG2311_CW_.jpg", "./ph/NDG2311_WW_.jpg", "./ph/NDG2322E_CW_.jpg", "./ph/NDG2322E_WW_.jpg", "./ph/NDG2411E_CW_.jpg", "./ph/NDG2411E_WW_.jpg", "./ph/NDG2481E_CW_.jpg", "./ph/NDG2481E_HT_.jpg", "./ph/NDG2486E_WW_.jpg", "./ph/NDG2711E_CW_.jpg", "./ph/NDG2711E_WW_.jpg", "./ph/NDG2781E_CW_.jpg", "./ph/NDG2781E_WW_.jpg", "./ph/NDG4303.jpg", "./ph/NKP-1UF_PW.jpg", "./ph/NKP-1UF_SB.jpg", "./ph/NKP-1UF_SG.jpg", "./ph/NKP-2UF_PW.jpg", "./ph/NKP-2UF_SB.jpg", "./ph/NKP-2UF_SG.jpg", "./ph/NKP-3UF-2_PW.jpg", "./ph/NKP-3UF-3_PW.jpg", "./ph/NKP-3UF_PW.jpg", "./ph/NKP-3UF_SB.jpg", "./ph/NKP-3UF_SG.jpg", "./ph/NKW01008_PW.jpg", "./ph/NKW01008_SB.jpg", "./ph/NKW01008_SG.jpg", "./ph/NKW01009_PW.jpg", "./ph/NKW01009_SB.jpg", "./ph/NKW01009_SG.jpg", "./ph/NKW01014_PW.jpg", "./ph/NKW01014_SB.jpg", "./ph/NKW01014_SG.jpg", "./ph/NKW02008_PW.jpg", "./ph/NKW02008_SB.jpg", "./ph/NKW02008_SG.jpg", "./ph/NKW02014_PW.jpg", "./ph/NKW02014_SB.jpg", "./ph/NKW02014_SG.jpg", "./ph/NKW03008_PW.jpg", "./ph/NKW03008_SB.jpg", "./ph/NKW03008_SG.jpg", "./ph/NKW03905_PW.jpg", "./ph/NKW03905_SB.jpg", "./ph/NKW03905_SG.jpg", "./ph/NWP-1.jpg", "./ph/NWP-2.jpg", "./ph/NWP-3.jpg", "./ph/NWS-C.jpg", "./ph/QWD-1-BK.jpg", "./ph/QWD-2-BK.jpg", "./ph/QWD-3-BK.jpg", "./ph/QWP-1-BK.jpg", "./ph/QWP-1.jpg", "./ph/QWP-2-BK.jpg", "./ph/QWP-2.jpg", "./ph/QWP-3-BK.jpg", "./ph/QWP-3.jpg", "./ph/SLP1000.jpg", "./ph/SLP3000.jpg", "./ph/SLP4000.jpg", "./ph/TFB50113.jpg", "./ph/TFB55613.jpg", "./ph/TFB55713.jpg", "./ph/V41A.jpg", "./ph/V41N-100.jpg", "./ph/V41N-200.jpg", "./ph/WDG1111NB.jpg", "./ph/WDG1112.jpg", "./ph/WDG1113NB.jpg", "./ph/WDG1114.jpg", "./ph/WDG1311NB.jpg", "./ph/WDG1313NB.jpg", "./ph/WDG1314N.jpg", "./ph/WDG1431NB.jpg", "./ph/WDG1473NB.jpg", "./ph/WDG1611LNA_WW_.jpg", "./ph/WDG1611L_CW_.jpg", "./ph/WDG1611L_KT_.jpg", "./ph/WDG1611L_ST_.jpg", "./ph/WDG1611MNA_WW_.jpg", "./ph/WDG1611M_CW_.jpg", "./ph/WDG1611M_KT_.jpg", "./ph/WDG1611M_ST_.jpg", "./ph/WDG1611S_CW_.jpg", "./ph/WDG1611S_KT_.jpg", "./ph/WDG1611S_ST_.jpg", "./ph/WDG1611S_WW_.jpg", "./ph/WDG1621L_CW_.jpg", "./ph/WDG1621L_KT_.jpg", "./ph/WDG1621L_ST_.jpg", "./ph/WDG1621L_WW_.jpg", "./ph/WDG1621M_CW_.jpg", "./ph/WDG1621M_KT_.jpg", "./ph/WDG1621M_ST_.jpg", "./ph/WDG1621M_WW_.jpg", "./ph/WDG1621S_CW_.jpg", "./ph/WDG1621S_KT_.jpg", "./ph/WDG1621S_ST_.jpg", "./ph/WDG1621S_WW_.jpg", "./ph/WDG4303N.jpg", "./ph/WDG5111H_WW_.jpg", "./ph/WDG5111_CW_.jpg", "./ph/WDG5111_KU_.jpg", "./ph/WDG5111_SS_.jpg", "./ph/WDG5111_WW_.jpg", "./ph/WDG5122H_WW_.jpg", "./ph/WDG5122_CW_.jpg", "./ph/WDG5122_SS_.jpg", "./ph/WDG5122_WW_.jpg", "./ph/WDG5133H_WW_.jpg", "./ph/WDG5133_CW_.jpg", "./ph/WDG5133_SS_.jpg", "./ph/WDG5133_WW_.jpg", "./ph/WDG5144_CW_.jpg", "./ph/WDG5144_WW_.jpg", "./ph/WDG5155_CW_.jpg", "./ph/WDG5155_WW_.jpg", "./ph/WDG5323H_WW_.jpg", "./ph/WDG5323_CW_.jpg", "./ph/WDG5323_WW_.jpg", "./ph/WDG5411H_WW_.jpg", "./ph/WDG5411_WW_.jpg", "./ph/WDG5412H_WW_.jpg", "./ph/WDG5412_WW_.jpg", "./ph/WDG5413H_WW_.jpg", "./ph/WDG5413_KU_.jpg", "./ph/WDG5413_SS_.jpg", "./ph/WDG5413_WW_.jpg", "./ph/WDG5414H_WW_.jpg", "./ph/WDG5414_WW_.jpg", "./ph/WDG5415HR_WW_.jpg", "./ph/WDG5415H_WW_.jpg", "./ph/WDG5415_WW_.jpg", "./ph/WDG5416H_WW_.jpg", "./ph/WDG5416_WW_.jpg", "./ph/WDG5417H_WW_.jpg", "./ph/WDG5417_WW_.jpg", "./ph/WDG5418H_WW_.jpg", "./ph/WDG5418_WW_.jpg", "./ph/WDG5419H_WW_.jpg", "./ph/WDG5419_WW_.jpg", "./ph/WDG5422_WW_.jpg", "./ph/WDG5423HR_WW_.jpg", "./ph/WDG5423H_WW_.jpg", "./ph/WDG5423_WW_.jpg", "./ph/WDG5424HR_WW_.jpg", "./ph/WDG5424H_WW_.jpg", "./ph/WDG5424_WW_.jpg", "./ph/WDG5425_WW_.jpg", "./ph/WDG5426H_WW_.jpg", "./ph/WDG5426_WW_.jpg", "./ph/WDG5427H_WW_.jpg", "./ph/WDG5427_WW_.jpg", "./ph/WDG5428H_WW_.jpg", "./ph/WDG5428_WW_.jpg", "./ph/WDG5436H_WW_.jpg", "./ph/WDG5436_WW_.jpg", "./ph/WDG5437H_WW_.jpg", "./ph/WDG5437_WW_.jpg", "./ph/WDG5442H_WW_.jpg", "./ph/WDG5442_WW_.jpg", "./ph/WDG5443H_WW_.jpg", "./ph/WDG5443_WW_.jpg", "./ph/WDG5445H_WW_.jpg", "./ph/WDG5445_WW_.jpg", "./ph/WJD-1.jpg", "./ph/WJD-2.jpg", "./ph/WJD-3.jpg", "./ph/WJN-D-BK.jpg", "./ph/WJN-D.jpg", "./ph/WJN-D1-BK.jpg", "./ph/WJN-D1.jpg", "./ph/WJN-GD-BK.jpg", "./ph/WJN-GD.jpg", "./ph/WJN-GS-BK.jpg", "./ph/WJN-GS.jpg", "./ph/WJN-GT-BK.jpg", "./ph/WJN-GT.jpg", "./ph/WJN-S-BK.jpg", "./ph/WJN-S.jpg", "./ph/WJN-S1-BK.jpg", "./ph/WJN-S1.jpg", "./ph/WJN-T-BK.jpg", "./ph/WJN-T.jpg", "./ph/WJN-T1-BK.jpg", "./ph/WJN-T1.jpg", "./ph/WK1012W.jpg", "./ph/WK1021W.jpg", "./ph/WK1022W.jpg", "./ph/WK3001W.jpg", "./ph/WK3004W.jpg", "./ph/WK3005.jpg", "./ph/WK3012.jpg", "./ph/WK3064.jpg", "./ph/WK3821.jpg", "./ph/WKS117.jpg", "./ph/WKS216.jpg", "./ph/WKS286.jpg", "./ph/WKS296.jpg", "./ph/WN1001010.jpg", "./ph/WN1001CW.jpg", "./ph/WN1001MB.jpg", "./ph/WN1001MCW.jpg", "./ph/WN1001MH.jpg", "./ph/WN1031K.jpg", "./ph/WN1061.jpg", "./ph/WN1061CW.jpg", "./ph/WN1061F.jpg", "./ph/WN1061H.jpg", "./ph/WN1061MB.jpg", "./ph/WN1061MCW.jpg", "./ph/WN1061MH.jpg", "./ph/WN1061SW.jpg", "./ph/WN1062.jpg", "./ph/WN1101.jpg", "./ph/WN1101B.jpg", "./ph/WN1101CW.jpg", "./ph/WN1101F.jpg", "./ph/WN1101H.jpg", "./ph/WN1101MB.jpg", "./ph/WN1101MCW.jpg", "./ph/WN1101MH.jpg", "./ph/WN1112K.jpg", "./ph/WN1131.jpg", "./ph/WN11329.jpg", "./ph/WN1152K.jpg", "./ph/WN1161.jpg", "./ph/WN1161CW.jpg", "./ph/WN1161H.jpg", "./ph/WN1162.jpg", "./ph/WN1302010.jpg", "./ph/WN1302H.jpg", "./ph/WN1352K.jpg", "./ph/WN1503.jpg", "./ph/WN1512K.jpg", "./ph/WN1532K.jpg", "./ph/WN19214.jpg", "./ph/WN1922.jpg", "./ph/WN1932.jpg", "./ph/WN6001W010.jpg", "./ph/WN65029.jpg", "./ph/WN7502010.jpg", "./ph/WN7602K.jpg", "./ph/WNH5151.jpg", "./ph/WNS3730.jpg", "./ph/WNS5052B.jpg", "./ph/WNS5052H.jpg", "./ph/WNS5052W.jpg", "./ph/WNS5242B.jpg", "./ph/WNS5242H.jpg", "./ph/WNS5242W.jpg", "./ph/WNS6001B.jpg", "./ph/WNS6002B.jpg", "./ph/WNS6003B.jpg", "./ph/WNS6005B.jpg", "./ph/WNS6006B.jpg", "./ph/WNS6009B.jpg", "./ph/WNS6009W.jpg", "./ph/WNS6012B.jpg", "./ph/WNS6074B.jpg", "./ph/WS3001W.jpg", "./ph/WS3902W.jpg", "./ph/WT3001W.jpg", "./ph/WT3002W.jpg", "./ph/WT3003W.jpg", "./ph/WT3021W.jpg", "./ph/WT3022W.jpg", "./ph/WT3023W.jpg", "./ph/WT3700020.jpg", "./ph/WT5001.jpg", "./ph/WT50519.jpg", "./ph/WT8101W.jpg", "./ph/WTA3001WK.jpg", "./ph/WTA3002WK.jpg", "./ph/WTA3003WK.jpg", "./ph/WTA3021WK.jpg", "./ph/WTA3022WK.jpg", "./ph/WTA3023WK.jpg", "./ph/WTA3700K.jpg", "./ph/WTA5241.jpg", "./ph/WTA7101BK.jpg", "./ph/WTA7101FK.jpg", "./ph/WTA7101HK.jpg", "./ph/WTA7101WK.jpg", "./ph/WTC7101W.jpg", "./ph/WTF11313WK.jpg", "./ph/WTF113238W.jpg", "./ph/WTF13033WK.jpg", "./ph/WTF13123WK.jpg", "./ph/WTF133139W.jpg", "./ph/WTF135239W.jpg", "./ph/WTF1502WK.jpg", "./ph/WTF1532WK.jpg", "./ph/WTF19214WK.jpg", "./ph/WTF19223WK.jpg", "./ph/WTF19313WK.jpg", "./ph/WTF19324WK.jpg", "./ph/WTF3710K.jpg", "./ph/WTF7001W.jpg", "./ph/WTF7003W.jpg", "./ph/WTF8003W.jpg", "./ph/WTL10623F.jpg", "./ph/WTL10623H.jpg", "./ph/WTL10623W.jpg", "./ph/WTL11313B.jpg", "./ph/WTL11313F.jpg", "./ph/WTL11313H.jpg", "./ph/WTL11313MB.jpg", "./ph/WTL11313MH.jpg", "./ph/WTL11313MW.jpg", "./ph/WTL11313W.jpg", "./ph/WTL11323B.jpg", "./ph/WTL11323F.jpg", "./ph/WTL11323H.jpg", "./ph/WTL11323MB.jpg", "./ph/WTL11323MH.jpg", "./ph/WTL11323MW.jpg", "./ph/WTL11323W.jpg", "./ph/WTL11523B.jpg", "./ph/WTL11523F.jpg", "./ph/WTL11523H.jpg", "./ph/WTL11523W.jpg", "./ph/WTL11623F.jpg", "./ph/WTL11623H.jpg", "./ph/WTL11623W.jpg", "./ph/WTL13033F.jpg", "./ph/WTL13033H.jpg", "./ph/WTL13033MB.jpg", "./ph/WTL13033MH.jpg", "./ph/WTL13033MW.jpg", "./ph/WTL13033W.jpg", "./ph/WTL13123B.jpg", "./ph/WTL13123F.jpg", "./ph/WTL13123H.jpg", "./ph/WTL13123MB.jpg", "./ph/WTL13123MH.jpg", "./ph/WTL13123MW.jpg", "./ph/WTL13123W.jpg", "./ph/WTL13523BK.jpg", "./ph/WTL13523FK.jpg", "./ph/WTL13523HK.jpg", "./ph/WTL13523WK.jpg", "./ph/WTL1502B.jpg", "./ph/WTL1502F.jpg", "./ph/WTL1502H.jpg", "./ph/WTL1502MH.jpg", "./ph/WTL1502MW.jpg", "./ph/WTL1502W.jpg", "./ph/WTL1532B.jpg", "./ph/WTL1532F.jpg", "./ph/WTL1532H.jpg", "./ph/WTL1532MB.jpg", "./ph/WTL1532MH.jpg", "./ph/WTL1532MW.jpg", "./ph/WTL1532W.jpg", "./ph/WTL19223B.jpg", "./ph/WTL19223F.jpg", "./ph/WTL19223H.jpg", "./ph/WTL19223MB.jpg", "./ph/WTL19223MH.jpg", "./ph/WTL19223MW.jpg", "./ph/WTL19223W.jpg", "./ph/WTL19313B.jpg", "./ph/WTL19313F.jpg", "./ph/WTL19313H.jpg", "./ph/WTL19313MB.jpg", "./ph/WTL19313MH.jpg", "./ph/WTL19313MW.jpg", "./ph/WTL19313W.jpg", "./ph/WTL193249F.jpg", "./ph/WTL193249H.jpg", "./ph/WTL193249W.jpg", "./ph/WTL3710K.jpg", "./ph/WTL7001WK.jpg", "./ph/WTL7003BK.jpg", "./ph/WTL7003FK.jpg", "./ph/WTL7003HK.jpg", "./ph/WTL7003WK.jpg"];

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
