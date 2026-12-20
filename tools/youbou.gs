// 「開発者への要望」を受け取るスクリプト(Google Apps Script)
// 5つのアプリ(配線器具拾い・電圧降下・配管選定・区画貫通選定・施工写真台帳)の「開発者への要望」から届いた文を、
// このスプレッドシートの1枚目に1行ずつ書き、持ち主のGmailにお知らせを送る。
// 送った人には、受け取った人の名前もメールアドレスも見えない(返事は「送信しました」だけ)。
//
// 入れ方: script.google.com で「新しいプロジェクト」(またはスプレッドシートの 拡張機能 → Apps Script)→ このファイルの中身を全部貼る → 保存
//        → デプロイ → 新しいデプロイ → 種類「ウェブアプリ」、実行ユーザー「自分」、アクセスできるユーザー「全員」→ デプロイ
//        (直したときは、デプロイ → デプロイを管理 → 鉛筆 → バージョン「新バージョン」→ デプロイ。URL は変わらない)
//        → 出てきた「ウェブアプリのURL」(https://script.google.com/macros/s/…/exec)をClaudeに送る。

const SHEET_ID = '1pI42Brh4LrMGz_0gW4I1o1u9aJ_hqvRMUZGG7ZTh3XA'; // スプレッドシート「アプリへの要望」
const MAX_LEN = 3000;      // 1件の長さの上限(文字)
const MAX_PER_HOUR = 30;   // 1時間に受け付ける件数の上限(いたずら対策)

function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return res(false); }
  if (p.hp) return res(true);                       // 人には見えない欄に何か入っていたら機械のいたずら(受けたふりをして捨てる)
  const msg = clean(p.msg, MAX_LEN);
  if (!msg) return res(false);
  const app = clean(p.app, 40), name = clean(p.name, 60), ver = clean(p.ver, 40), ua = clean(p.ua, 200);

  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (err) { return res(false); }
  try {
    const props = PropertiesService.getScriptProperties();
    const key = 'n' + Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMddHH');
    const n = Number(props.getProperty(key) || 0);
    if (n >= MAX_PER_HOUR) return res(false, 'limit');
    props.setProperty(key, String(n + 1));

    const sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    if (sh.getLastRow() === 0) sh.appendRow(['受け取った日時', 'アプリ', '要望', 'お名前(任意)', 'アプリの版', '端末']);
    sh.appendRow([new Date(), safe(app), safe(msg), safe(name), safe(ver), safe(ua)]);
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: '【アプリへの要望】' + (app || 'アプリ'),
      body: msg + '\n\n―――\nアプリ: ' + app + '\nお名前: ' + (name || '(なし)') + '\n版: ' + ver +
            '\n\n一覧: ' + SpreadsheetApp.openById(SHEET_ID).getUrl()
    });
  } catch (err) { /* お知らせが送れなくても、スプレッドシートには残っている */ }
  return res(true);
}

// ?hl=1: お金の流れアプリの「ニュース」用に、ヤフーニュース・トピックス(国内・国際・経済)の今の見出しを返す(2026-12-20)。
// GitHub の予定実行が何時間も遅れることがあるため、アプリを開いたとき・引っ張ったときにここから最新を取る。
// 入れるのは 見出し・記事のURL・時刻・代表写真のURL・コメント数だけ(本文は入れない)。同じ結果を5分覚えて、取りに行く回数を増やさない。
function doGet(e) {
  if (e && e.parameter && e.parameter.hl) return headlines();
  return res(true);
}
function headlines() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('hl2');
  if (hit) return json(hit);
  const CATS = ['domestic', 'world', 'business'];
  const opt = u => ({ url: u, muteHttpExceptions: true, followRedirects: true });
  const iso = d => Utilities.formatDate(d, 'UTC', "yyyy-MM-dd'T'HH:mm") + '+00:00';
  const rss = UrlFetchApp.fetchAll(CATS.map(k => opt('https://news.yahoo.co.jp/rss/topics/' + k + '.xml')));
  const cats = {}, all = [];
  CATS.forEach((k, i) => {
    if (rss[i].getResponseCode() !== 200) return;
    try {
      const ch = XmlService.parse(rss[i].getContentText('UTF-8')).getRootElement().getChild('channel');
      cats[k] = ch.getChildren('item').map(it => {
        const t = (it.getChildText('title') || '').trim(), u = (it.getChildText('link') || '').trim().replace(/\?source=rss$/, '');
        let d = new Date(it.getChildText('pubDate') || ''); if (isNaN(d)) d = new Date();
        return { t: t.slice(0, 80), u: u, d: iso(d), img: '' };
      }).filter(x => x.t && /^https:\/\/news\.yahoo\.co\.jp\//.test(x.u)).slice(0, 20);
      cats[k].forEach(x => all.push(x));
    } catch (err) { delete cats[k]; }
  });
  if (!Object.keys(cats).length) return json(JSON.stringify({ ok: false }));
  // トピックのページから 代表写真 と コメント数(同じ記事は1回だけ)
  const us = Array.from(new Set(all.map(x => x.u)));
  let pages = [];
  try { pages = UrlFetchApp.fetchAll(us.map(opt)); } catch (err) { pages = []; }
  const info = {};
  pages.forEach((r, i) => {
    if (r.getResponseCode() !== 200) return;
    const h = r.getContentText('UTF-8');
    const m = h.match(/<meta[^>]+property="og:image"[^>]+content="(https:\/\/[^"]+)"/);
    const c = h.match(/"totalCommentCount":(\d+)/) || h.match(/コメント(?:<!-- -->)?(\d+)(?:<!-- -->)?件/);
    info[us[i]] = { img: m ? m[1].replace(/&amp;/g, '&') : '', n: c ? Number(c[1]) : null };
  });
  all.forEach(x => { const o = info[x.u]; if (!o) return; x.img = o.img; if (o.n != null) x.n = o.n; });
  const s = JSON.stringify({ ok: true, live: 1, updated: iso(new Date()), src: 'Yahoo!ニュース・トピックス', cats: cats });
  if (s.length < 95000) cache.put('hl2', s, 300);
  return json(s);
}
function json(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }

function clean(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n); }
// 「=」などで始まる文が数式として動かないようにする
function safe(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function res(ok, why) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, why: why || '' })).setMimeType(ContentService.MimeType.JSON);
}
