// 「開発者への要望」を受け取るスクリプト(Google Apps Script)
// 5つのアプリ(配線器具拾い・電圧降下・配管選定・区画貫通選定・施工写真台帳)の「開発者への要望」から届いた文を、
// このスプレッドシートの1枚目に1行ずつ書き、持ち主(タイチ)のGmailにお知らせを送る。
// 送った人には、受け取った人の名前もメールアドレスも見えない(返事は「送信しました」だけ)。
//
// 入れ方: script.google.com で「新しいプロジェクト」(またはスプレッドシートの 拡張機能 → Apps Script)→ このファイルの中身を全部貼る → 保存
//        → デプロイ → 新しいデプロイ → 種類「ウェブアプリ」、実行ユーザー「自分」、アクセスできるユーザー「全員」→ デプロイ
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

function doGet() { return res(true); }

function clean(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n); }
// 「=」などで始まる文が数式として動かないようにする
function safe(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function res(ok, why) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, why: why || '' })).setMimeType(ContentService.MimeType.JSON);
}
