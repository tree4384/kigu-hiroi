#!/usr/bin/env python3
"""メーカーの品番詳細リンクの総点検(年1回)。

使い方:
  node tools/list_codes.js /tmp/codes.json        # アプリが出す全品番とリンクを書き出す
  python3 -I tools/check_links.py /tmp/codes.json [--maker 神保電器] [--limit 50] [--delay 0.6] [--out result.json]

1件ずつ curl で開き(同じサイトへは --delay 秒あけて。はじめは 0.6 秒)、その品番のページかを確かめる。
  パナソニック: <title> が「品番 | … | 品番詳細 | Panasonic」
  東芝:         <h1>商品詳細：品番</h1>(色の (CW) なども含めて一致)
  テラダ:       <h1 id="prd-detail-top-number">品番</h1>
  アメリカン電機: detail.php のまま、<title> の最初の語が品番
  神保電器: ショップ(shop/items/detail-*.html)は「品番：<ショップの品番>」、
            製品図(cad/file/*_seihin.pdf)は HTTP 200 で中身が PDF、
            カタログ頁(dbook)は品番ごとのページが無い品番なので開かずに「カタログ」と数える。
  検索ページ(result.html・list.php)は失敗として数える。
取ってきたページはその場で読むだけ(保存しない・実行しない)。
"""
import argparse, json, os, re, subprocess, sys, tempfile, time
from urllib.parse import urlparse

UA = 'Mozilla/5.0'
last = {}


def fetch(url, delay, tmp, head=False):
    host = urlparse(url).netloc
    w = last.get(host, 0) + delay - time.time()
    if w > 0:
        time.sleep(w)
    out = os.path.join(tmp, 'page')
    try:
        os.remove(out)
    except FileNotFoundError:
        pass
    r = subprocess.run(['curl', '-sSL', '-m', '30', '-A', UA, '-o', out] + (['-r', '0-1023'] if head else []) + [
                        '-w', '%{http_code}\t%{url_effective}\t%{content_type}', url],
                       capture_output=True, text=True)
    last[host] = time.time()
    code, eff, ct = (r.stdout.split('\t') + ['', '', ''])[:3]
    body = open(out, 'rb').read() if os.path.exists(out) else b''
    return code, eff, ct, body, r.stderr.strip()


def txt(b, enc='utf-8'):
    return b.decode(enc, 'replace')


def title(t):
    m = re.search(r'<title>(.*?)</title>', t, re.S)
    return re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''


def check(e, delay, tmp):
    """戻り値: (結果 ok/fail/catalog, 説明)"""
    m, code, url = e['maker'], e['code'], e.get('url')
    base = code.split()[0]
    if not url:
        return 'fail', 'リンクなし'
    if re.search(r'result\.html|list\.php', url):
        return 'fail', '検索ページ(品番のページではない)'
    if 'dbook' in url:
        return 'catalog', 'カタログ掲載頁(品番ごとのページが無い品番)'
    st, eff, ct, b, err = fetch(url, delay, tmp, head='/cad/file/' in url or url.endswith('.pdf'))  # PDF は先頭1KBだけ
    if st not in ('200', '206'):
        return 'fail', f'HTTP {st} {err}'.strip()
    if m == 'パナソニック':
        t = title(txt(b, 'cp932'))
        ok = t.split(' | ')[0] == base and '品番詳細' in t
        return ('ok' if ok else 'fail'), t[:80]
    if m == '東芝':
        h = re.search(r'<h1[^>]*>商品詳細：(.*?)</h1>', txt(b))
        ok = bool(h) and h.group(1).strip() == base and eff == url
        return ('ok' if ok else 'fail'), (h.group(1) if h else 'h1なし')
    if m == 'テラダ':
        h = re.search(r'<h1 id="prd-detail-top-number">(.*?)</h1>', txt(b))
        ok = bool(h) and h.group(1).strip().upper() == base.upper()
        return ('ok' if ok else 'fail'), (h.group(1) if h else 'h1なし')
    if m == 'アメリカン電機':
        t = title(txt(b))
        ok = '/products/detail.php' in eff and t.split(' ')[0] == base
        return ('ok' if ok else 'fail'), t[:80]
    if m == '神保電器':
        if '/shop/items/detail-' in url:
            want = re.search(r'detail-(.+)\.html', url).group(1)
            h = re.search(r'品番：\s*([^<\s]+)', txt(b))
            ok = bool(h) and h.group(1) == want
            return ('ok' if ok else 'fail'), ('品番：' + h.group(1) if h else '品番の表示なし')
        if '/cad/file/' in url:
            ok = b[:4] == b'%PDF' or 'pdf' in ct
            return ('ok' if ok else 'fail'), f'{ct} {len(b)}bytes'
    if m == '明工社':  # 2026-12-19: 品番別製品図(PDF) か、図面データの品番検索(結果の表にその品番があること)
        if url.endswith('.pdf'):
            ok = b[:4] == b'%PDF' or 'pdf' in ct
            return ('ok' if ok else 'fail'), f'{ct} {len(b)}bytes'
        if '/data/drowing/' in url:
            import unicodedata
            t = unicodedata.normalize('NFKC', txt(b))
            ok = re.search(r'(?<![A-Za-z0-9-])' + re.escape(base) + r'(?![A-Za-z0-9])', t) is not None
            return ('ok' if ok else 'fail'), ('検索結果に品番あり' if ok else '検索結果に品番なし')
    return 'fail', '確かめ方が未定義のメーカー・URL'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('codes')
    ap.add_argument('--maker')
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--delay', type=float, default=0.6)
    ap.add_argument('--out', default=os.path.join(tempfile.gettempdir(), 'check_links_result.json')  # リポジトリに結果を残さない)
    a = ap.parse_args()
    codes = json.load(open(a.codes, encoding='utf-8'))
    if a.maker:
        codes = [e for e in codes if e['maker'] == a.maker]
    if a.limit:
        codes = codes[:a.limit]
    res, n = [], {}
    with tempfile.TemporaryDirectory() as tmp:
        for i, e in enumerate(codes, 1):
            r, why = check(e, a.delay, tmp)
            res.append({'maker': e['maker'], 'code': e['code'], 'kind': e.get('kind'), 'url': e.get('url'), 'result': r, 'why': why})
            n.setdefault(e['maker'], {}).setdefault(r, 0)
            n[e['maker']][r] += 1
            if r == 'fail':
                print(f'NG {e["maker"]} {e["code"]}: {why}  {e.get("url")}', flush=True)
            if i % 100 == 0:
                print(f'... {i}/{len(codes)}', file=sys.stderr, flush=True)
    json.dump(res, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    for mk, c in n.items():
        print(mk, c)
    print('結果:', a.out)
    sys.exit(1 if any(r['result'] == 'fail' for r in res) else 0)


if __name__ == '__main__':
    main()
