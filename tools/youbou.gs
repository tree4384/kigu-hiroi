// 「開発者への要望」を受け取るスクリプト(Google Apps Script)
// 5つのアプリ(配線器具拾い・電圧降下・配管選定・区画貫通選定・施工写真台帳)の「開発者への要望」から届いた文を、
// このスプレッドシートの1枚目に1行ずつ書き、持ち主のGmailにお知らせを送る。
// スクショ(画像)が付いていたら、スプレッドシートと同じフォルダの「要望のスクショ」に保存し、行にリンクを書き、メールにも付ける(2026-12-20〜)。
// 送った人には、受け取った人の名前もメールアドレスも見えない(返事は「送信しました」だけ)。
//
// 入れ方: script.google.com で「新しいプロジェクト」(またはスプレッドシートの 拡張機能 → Apps Script)→ このファイルの中身を全部貼る → 保存
//        → デプロイ → 新しいデプロイ → 種類「ウェブアプリ」、実行ユーザー「自分」、アクセスできるユーザー「全員」→ デプロイ
//        → 出てきた「ウェブアプリのURL」(https://script.google.com/macros/s/…/exec)をClaudeに送る。
// 直したとき: 中身を全部貼りかえて保存 → デプロイ → デプロイを管理 → 鉛筆 → バージョン「新バージョン」→ デプロイ(URL は変わらない)。
//        画像の保存でドライブを使うので、はじめの1回は「承認」の画面が出る(自分のアカウントを選んで許可)。

const SHEET_ID = '1pI42Brh4LrMGz_0gW4I1o1u9aJ_hqvRMUZGG7ZTh3XA'; // スプレッドシート「アプリへの要望」
const MAX_LEN = 3000;      // 1件の長さの上限(文字)
const MAX_PER_HOUR = 30;   // 1時間に受け付ける件数の上限(いたずら対策)
const MAX_IMG = 3;         // 1件に付けられる画像の数
const MAX_IMG_CH = 4000000; // 画像1枚の大きさの上限(base64 の文字数。アプリ側で長辺1600pxのJPEGに縮めて送る)
const IMG_FOLDER = '要望のスクショ';

function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return res(false); }
  if (p.hp) return res(true);                       // 人には見えない欄に何か入っていたら機械のいたずら(受けたふりをして捨てる)
  const msg = clean(p.msg, MAX_LEN);
  if (!msg) return res(false);
  const app = clean(p.app, 40), name = clean(p.name, 60), ver = clean(p.ver, 40), ua = clean(p.ua, 200);

  let blobs = [];
  const lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (err) { return res(false); }
  try {
    const props = PropertiesService.getScriptProperties();
    const key = 'n' + Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMddHH');
    const n = Number(props.getProperty(key) || 0);
    if (n >= MAX_PER_HOUR) return res(false, 'limit');
    props.setProperty(key, String(n + 1));

    blobs = saveImgs(p.imgs, app);
    const sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    if (sh.getLastRow() === 0) sh.appendRow(['受け取った日時', 'アプリ', '要望', 'お名前(任意)', 'アプリの版', '端末', 'スクショ']);
    else if (sh.getRange(1, 7).getValue() === '') sh.getRange(1, 7).setValue('スクショ');
    sh.appendRow([new Date(), safe(app), safe(msg), safe(name), safe(ver), safe(ua), blobs.map(function (x) { return x.url; }).join('\n')]);
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: '【アプリへの要望】' + (app || 'アプリ'),
      body: msg + '\n\n―――\nアプリ: ' + app + '\nお名前: ' + (name || '(なし)') + '\n版: ' + ver +
            (blobs.length ? '\nスクショ: ' + blobs.length + '枚(添付)\n' + blobs.map(function (x) { return x.url; }).join('\n') : '') +
            '\n\n一覧: ' + SpreadsheetApp.openById(SHEET_ID).getUrl(),
      attachments: blobs.map(function (x) { return x.blob; })
    });
  } catch (err) { /* お知らせが送れなくても、スプレッドシートには残っている */ }
  return res(true, '', blobs.length);
}

// 画像を保存する。返す: [{blob, url}]。形がおかしいものは捨てる(文は受け付ける)。
function saveImgs(imgs, app) {
  if (!Array.isArray(imgs) || !imgs.length) return [];
  const out = [];
  let folder = null;
  const stamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMdd_HHmmss');
  imgs.slice(0, MAX_IMG).forEach(function (im, i) {
    try {
      if (!im || typeof im.d !== 'string' || im.d.length > MAX_IMG_CH || !/^[A-Za-z0-9+\/=]+$/.test(im.d)) return;
      const type = im.t === 'image/png' ? 'image/png' : 'image/jpeg';
      const bytes = Utilities.base64Decode(im.d);
      // 中身が本当に JPEG / PNG か先頭で確かめる(GAS のバイトは -128〜127)
      const jpg = bytes[0] === -1 && bytes[1] === -40, png = bytes[0] === -119 && bytes[1] === 80;
      if (!(type === 'image/jpeg' ? jpg : png)) return;
      if (!folder) folder = imgFolder();
      const blob = Utilities.newBlob(bytes, type, stamp + '_' + (app || 'アプリ').replace(/[\\\/:*?"<>|]/g, '') + '_' + (i + 1) + (type === 'image/png' ? '.png' : '.jpg'));
      const f = folder.createFile(blob);
      out.push({ blob: blob, url: f.getUrl() });
    } catch (err) { /* 1枚だめでもほかは続ける */ }
  });
  return out;
}

// 画像の置き場(スプレッドシートと同じフォルダの中の「要望のスクショ」。一度作ったら覚えておく)
function imgFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('IMG_FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) {} }
  const ps = DriveApp.getFileById(SHEET_ID).getParents();
  const parent = ps.hasNext() ? ps.next() : DriveApp.getRootFolder();
  const it = parent.getFoldersByName(IMG_FOLDER);
  const f = it.hasNext() ? it.next() : parent.createFolder(IMG_FOLDER);
  props.setProperty('IMG_FOLDER', f.getId());
  return f;
}

function doGet() { return res(true); }

function clean(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n); }
// 「=」などで始まる文が数式として動かないようにする
function safe(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function res(ok, why, img) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, why: why || '', img: img || 0 })).setMimeType(ContentService.MimeType.JSON);
}
