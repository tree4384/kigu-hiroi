# python3 -I tools/build_mkx.py <dir of ml.json/mx.json/med.json> <out mkx.js>
# 明工社(2026-12-19 登録): 総合カタログ 2026-2027 から読み取って確かめたデータ(ml.json・mx.json・med.json)から、
# アプリの一覧データ mkx.js を作る。
#   self.SPXD.ml = ML(埋込・連用)の「特殊」一覧(表示付・カセット・医用・設備用・防雨・付属品・プレートなど)
#   self.SPXD.mh = 引掛形・平刃形の「全品番」一覧(埋込・露出・機器用・専用プレート)
#   self.MKD     = 品番 → メーカーサイトの品番別製品図(PDF)の場所(cms/wp-content/uploads/ のあと、.pdf を除く)
# 品番・定格・頁はカタログで確かめたものだけ(JSON の uncertain は lm に「要確認」と書く)。
import json, re, sys
D, OUT = sys.argv[1:3]
ml = json.load(open(D + '/ml.json', encoding='utf-8'))
mx = json.load(open(D + '/mx.json', encoding='utf-8'))
med = json.load(open(D + '/med.json', encoding='utf-8'))
# 品番別製品図(公式)の部品表で本体の色が白と確かめたもの(2026-12-24)
for x in mx['devices']:
    if x['code'] in ('MR2755', 'MR2756', 'MR2776', 'MR3020', 'MR3021', 'ME2759', 'ME2760', 'MR2757'): x['colorSrc'] = '公式図面(白)'
COL = {'白': 'ホワイト', '赤': '赤', '緑': '緑', 'チョコ': 'チョコ'}
ALL4 = ['ホワイト', '赤', '緑', 'チョコ']
DISC = '製造中止品(在庫品限り)'
up = 'https://www.meiko-g.co.jp/cms/wp-content/uploads/'

# ---- 品番別製品図(PDF) ----
MKD = {}
def pdf(code, u):
    if code and u and u.startswith(up) and u.endswith('.pdf') and code not in MKD:
        MKD[code] = u[len(up):-4]
def walk(o, code=None):
    if isinstance(o, dict):
        c = o.get('code', code)
        s = o.get('site')
        if isinstance(s, dict):
            if 'dimPdf' in s: pdf(c, s.get('dimPdf'))
            else:
                for k, v in s.items():
                    if isinstance(v, dict): pdf(k, v.get('dimPdf'))
        for k, v in o.items():
            if k != 'site': walk(v, c)
    elif isinstance(o, list):
        for x in o: walk(x, code)
walk(ml)
for x in mx['devices'] + mx['plates']:
    for u in x.get('drawing') or []:
        if u.endswith('.pdf'): pdf(x['code'], u); break

def it(i, g, n, c, **kw):
    o = {'i': '◇' + i, 'g': g, 'n': re.sub(r'(\d)コ用', r'\1個用', n), 'y': kw.pop('y', '') or '', 'c': c}
    for k, v in kw.items():
        if v not in (None, '', 0, False): o[k] = v
    return o
def same4(code): return {k: code for k in ALL4}

ML = []
dev = {tuple(sorted(d['code_by_colour'].values()))[0]: d for d in ml['devices']}
def mlc(d): return {COL[k]: v for k, v in d['code_by_colour'].items()}
def pg(p): return 'カタログ P.' + str(p).replace('P.', '').replace('p.', '')
def lm(d, *extra):
    a = [x for x in extra if x]
    if d.get('discontinued'): a.append(DISC)
    if d.get('caution'): a.append(d['caution'])
    return '。'.join(a)

# 1) 表示付(-N)スイッチ ほか、b に入れていない ML の器具
for d in ml['devices']:
    c = mlc(d); code = c.get('ホワイト')
    key = d.get('symKey')
    inB = code in ('ML1111W','ML1113W','ML1114W','ML1112W','ML1311W','ML1313W','ML1314W-N','ML1351W','ML1211W','ML1244W','ML1249W','ML1217W',
                   'ML1288W','ML1259W','ML1287W','ML1257W','ML1226W','ML1286W','ML1255W','ML1256W','ML1219W','ML1224W','ML1411W','ML1287T2W')
    if inB: continue
    k = d.get('koma'); md = '1個' if k == 1 else '1連占有' if k == 3 else ''
    nm = d['name']; y = d.get('catSym') or ''
    if y in ('(なし)', 'None'): y = ''
    nt = d.get('note') or ''
    if re.search(r'-N$', code or '') and code.startswith('ML1'): g = 'n'
    elif '-C' in (code or ''): g = 'v'
    elif code in ('ML1215W', 'ML1287T2W', 'ML1214W', 'ML1274W', 'ML1221W', 'ML1240W', 'ML1250W', 'ML1223W', 'ML1418W'): g = 'v'
    else: g = 'o'
    kw = dict(y=y, md=md, rt=d.get('rating'), pg=pg(d['page']))
    if '-C' in (code or ''): nt = (nt + '。' if nt else '') + 'カセット(絶縁取付枠付)'
    if k == 3 and code not in ('ML1119', 'ML1223W'): kw['m'] = 1
    if code == 'ML1119': kw['x'] = 1; kw['nd'] = 'プレート付(赤プレート付属)'
    elif code == 'ML1117': kw['nd'] = 'プレートは ML の3個用プレート(カタログ P.155)'
    elif code == 'ML1223W': kw['nd'] = 'コンセント用プレート角形 MLE1671-L(ステンレスのみ。カタログ P.157)'; kw['pp'] = {'エレガント': '-', '新金属': '-', 'ステンレス': 'MLE1671-L'}
    elif code in ('MJ2442W', 'MJ2443W'): kw['x'] = 1; kw['md'] = '天井用(プレート・取付枠なし)'
    elif code == 'ML1551W': nt = (nt + '。' if nt else '')
    kw['lm'] = lm(d, nt)
    ML.append(it(code, g, nm, c, **kw))

# 2) 防雨・防水
for w in ml['waterproof']:
    if 'code' not in w: continue
    if w['code'] == 'ML1284':
        ML.append(it('ML1284', 'w', w['name'], {'ホワイト': 'ML1284'}, y='2ELK・ET(防雨)', x=1, q=1, rt=w['rating'], pg=pg(w['page']),
                     md='1連占有', cl='ベージュ(公式図面。透明カバーはブラウン)', nd='プレートの要否は記載なし(要確認)', lm='IPX3相当。シャッター付・抜け止め式・アースターミナル付。露出・埋込用。絶縁取付台・マット・取付ねじは本体の部品。取付ピッチ 83.5mm・101mm'))
    else:
        ML.append(it(w['code'], 'w', w['name'], {'ホワイト': w['code']}, y=w.get('catSym'), x=1, rt=w['rating'], pg=pg(w['page']), md='1連占有',
                     cl='グレー(カタログの写真による。文字の表記なし。アプリの色の選択はホワイトの欄に入れている)',
                     lm='IPX3相当(防雨)。東芝 ' + re.search(r'NDG\d+', w['name']).group(0) + ' の扱い(特注品・購買品)。プレート一体は写真からの判断(要確認)'))

# 3) カタログ P.162(コード用品)
for o in ml['otherP162']:
    ML.append(it(o['code'], 'o', o['name'], same4(o['code']), x=1, rt=o.get('rating'), pg=pg(o['page']), lm=o.get('note')))

# 4) 取付金具・付属品(ML1511・ML1516 はシリーズの取付枠として自動表示)
for f in ml['frames']:
    if f['code'] in ('ML1511', 'ML1516'): continue
    ML.append(it(f['code'], 'a', f['name'], same4(f['code']), x=1, pg=pg(f['page']), lm=f.get('note') or ('写真は 2LB(カタログの写真)' if '1.25LB' in f['name'] else '')))
fu = [p for p in ml['plates'] if p.get('items')][0]
for nm, code in fu['items'].items():
    ML.append(it(code, 'a', 'ML家具・機器用 ' + nm, same4(code), x=1, pg=pg(fu['page']), lm=fu.get('note')))

# 5) プレート(ブランク・丸穴・角形・テレホン・防滴)
for p in ml['plates']:
    if 'byPK' not in p: continue
    for grp in ('blank', 'round', 'other'):
        for nm, code in (p.get(grp) or {}).items():
            if code in ('MFE6785',): continue
            n = 'ML' + p['type'] + 'プレート ' + {'blank': 'ブランク ' + nm, 'round': '1個用コンセント ' + nm}.get(grp, nm)
            ML.append(it(code, 'p', n, same4(code), x=1, pg=pg(p['page']), lm=DISC if code in (p.get('discontinued') or []) else ''))
wp = [w for w in ml['waterproof'] if 'byPK' in w][0]
for nm, code in wp['other'].items():
    ML.append(it(code, 'p', 'ML防滴プレート ' + nm, same4(code), x=1, pg=pg(wp['page']), lm='IPX2(カバーを閉じた状態)。取付金具付'))
for nm, code in wp['otherKey'].items():
    ML.append(it(code, 'p', 'ML防滴プレート キー付 ' + nm, same4(code), x=1, pg=pg(wp['page']), lm='IPX2(カバーを閉じた状態)。取付金具付'))
ML.append(it('MF6753', 'p', '医用接地センター用ステンレスプレート 5個用', same4('MF6753'), x=1, pg='カタログ P.136', lm='ME2468 用'))
ML.append(it('MFE6785', 'p', 'ダブルコンセント用プレート(新金属)', same4('MFE6785'), x=1, pg='カタログ P.157', lm='ME2817・MH2864AT01・ME2830・ME2851 用'))

# 6) 医用・設備用(カタログ P.134-145)
CM = {'白': 'ホワイト', '赤': '赤', '緑': '緑', 'チョコ': 'チョコ'}
def medc(d): return {CM[re.match(r'(白|赤|緑|チョコ)', x['color']).group(1)]: x['hinban'] for x in d['colors']}
def price(d):
    p = [x.get('price') for x in d.get('colors', [])] or [d.get('price')]
    p = [x for x in p if x]
    return ('標準価格 ' + p[0] + '(税抜)') if p and len(set(p)) == 1 else ''
UNC_PL = ('ML1415', 'ML1215', 'ML1283')
for d in med['devices']:
    s = d['series']
    if s in ('ML1287T2', 'ML1287', 'ML1286', 'ML1288', 'ML1259'):
        if s == 'ML1287T2':
            ML.append(it('ML1287T2W', 'c', 'ML接地ダブルコンセント(B形)Sタイプ', medc(d), y='2E', m=1, md='1連占有', rt=d['rating'],
                         pg='カタログ P.152・P.145', lm='接地分離形。プレート(3個用)はカタログの組合せ例(P.149・P.131)による推定(要確認)', q=1))
        continue
    cat = d.get('category', '')
    g = 'm' if '医用' in cat else 'e'
    c = medc(d) if d.get('colors') else {'ホワイト': d['hinban']}
    first = list(c.values())[0]
    pl = d.get('plate') or {}
    kw = dict(y=d.get('symbol'), rt=d.get('rating'), pg=pg(d['page']) + ('。' + price(d) if price(d) else ''))
    nt = []
    if d.get('jis'): nt.append(d['jis'])
    if d.get('wall') is False:
        kw['x'] = 1; kw['md'] = '機器組込用'; nt.append('機器組込用(壁用プレートなし)')
    elif s == 'ME2468':
        kw['x'] = 0; kw['md'] = '5個用スイッチボックス(カバー付)に取付'; kw['nd'] = '医用接地センター用ステンレスプレート 5個用 MF6753(カタログ P.136)'
    elif isinstance(pl, dict) and ('1コ用' in pl):
        kw['md'] = '1個'
    elif isinstance(pl, dict) and pl.get('elegant') == 'MLE1013':
        kw['m'] = 1; kw['md'] = '1連占有'
        if s in UNC_PL: kw['q'] = 1; nt.append('プレート(3個用)は寸法とカタログの組合せ例(P.131)による推定(要確認)')
    else:
        names = {'elegant': 'エレガント', 'shinkinzoku': '新金属', 'stainless': 'ステンレス'}
        ps = '・'.join(names[k] + ' ' + v for k, v in pl.items() if k in names)
        kw['md'] = '専用プレート'
        kw['nd'] = (ps + '(' + pl.get('src', '') + ')').replace('()', '')
        # プレートの種類ごとの専用プレート('-' = カタログに無い)。P.157 の適合表にその品番が載っているものだけ自動で付ける
        # (設備用の色品番 -1 は表に無いので、付けるプレートは要確認。丸形は pq=1(プレートだけ要確認)、ML1219/ML1224 は q=1)
        ROUND = ('MU2818', 'MU2821', 'MH2872', 'MH8724', 'MH2876', 'MH2878', 'MH2879')
        if s in ('ME2851', 'ML1219', 'ML1224') + ROUND: kw['pp'] = {v: pl.get(k) or '-' for k, v in names.items()}
        if s in ROUND: kw['pq'] = 1; nt.append('プレートの適合表は -1 の無い品番のみ記載(穴の寸法による対応。要確認)')
        if s in ('ML1224', 'ML1219'): kw['q'] = 1; nt.append('MLE1671-L の適合表は末尾 W の品番のみ記載(色品番への適合は要確認)')
    if g == 'e' and s in ('ML1224', 'ML1219'): nt.append(DISC + '(カタログ P.140 在庫◆)')
    if d.get('note'): nt.append(d['note'])
    if d.get('colorNote'): nt.append(d['colorNote'])
    kw['lm'] = '。'.join(x.rstrip('。') for x in nt)
    ML.append(it(first, g, d['name'], c, **kw))

# ---- 引掛形・平刃形(全品番) ----
MH = []
pair = {}
for d in mx['devices']:
    base = d['colorPair'] if d.get('colorPair') and d['color'] == '白' else d['code']  # colorPair = もう一方の色の品番。黒の品番でまとめる
    pair.setdefault(base, []).append(d)
GM = {'平刃 埋込コンセント': 'c1', '引掛 埋込コンセント(NEMA)': 'c2', '引掛 埋込コンセント': 'c2', '平刃 露出コンセント': 'c3', '引掛 露出コンセント(NEMA)': 'c3',
      '引掛 露出コンセント': 'c3', '露出スイッチ': 'c4', '引掛 機器用埋込コンセント(NEMA)': 'c5'}
PN = {'MLE1014': 'エレガント', 'MLE1760': '新金属', 'MLE1770': 'ステンレス', 'MLE1015': 'エレガント', 'MLE1761': '新金属', 'MLE1771': 'ステンレス', 'MLE1027': 'エレガント', 'MFE6785': '新金属'}
HOLE = {'MLE1014': 'φ35.5', 'MLE1015': 'φ41.5', 'MLE1027': 'φ58.5', 'MFE6785': 'ダブルコンセント用'}
for base, ds in pair.items():
    d0 = ds[0]
    c = {}
    for d in ds:
        col = '白' if d['color'] == '白' else '黒'
        c[col] = d['code']
    t = d0['type']; g = GM[t]
    f = 'l' if t.startswith('引掛') else 's' if t.startswith('平刃') else 'o'
    nema = (d0.get('nema') or '').replace('R', '')
    y = nema or (d0.get('poles', '') + ' ' + d0['a'] + 'A ' + d0['v'] + 'V')
    n = ('引掛形 ' if f == 'l' else '平刃形 ' if f == 's' else '') + d0['name'] + (' (NEMA ' + d0['nema'] + ')' if d0.get('nema') else '')
    kw = dict(y=y, rt=(d0.get('poles', '') + ' ' + d0['a'] + 'A ' + d0['v'] + 'V').strip(), f=f, a=d0['a'],
              sb=t, pg='カタログ ' + d0['page'] + ('。標準価格 ' + format(d0['price'], ',') + '円(税抜)' if d0.get('price') and len({x.get('price') for x in ds}) == 1 else ''))
    if d0['plates']:
        h = HOLE.get(d0['plates'][0], '')
        kw['nd'] = 'プレート ' + h + ': ' + '・'.join(PN[p] + ' ' + p for p in d0['plates'])
        kw['x'] = 0
    else:
        kw['x'] = 1
    nt = []
    if d0['mount'] == '露出' and d0.get('mounting'): nt.append(d0['mounting'])
    elif d0['mount'] == '埋込': nt.append('専用取付金具一体(連用枠なし)')
    if d0.get('screw'): nt.append('端子ねじ ' + d0['screw'])
    if d0.get('wall') is False: nt.append('機器組込用(市販の標準プレートは使用不可)')
    if len(ds) > 1 or d0['color'] in ('白', '黒'):
        pass
    if any('写真' in (d.get('colorSrc') or '') and 'W付き' not in (d.get('colorSrc') or '') for d in ds) or any((d.get('colorSrc') or '').startswith('写真') for d in ds):
        nt.append('色はカタログの写真による(文字の表記なし)')
    elif any(d.get('colorSrc') == '公式図面(白)' for d in ds): nt.append('色は公式図面で白')
    if d0.get('note'): nt.append(d0['note'].replace('在庫◆', DISC))
    if base in ('MU2808', 'MU2808-N'): nt.append('適合一覧(P.157)の表記は旧品番 MU2808')
    if any(x['code'] in ('MU2808WW-N', 'MH2872WW', 'MH2874WW', 'MH2875WW', 'MH2876WW', 'MH2878WW', 'MH2879WW', 'MH8724W', 'MU2804WW', 'MU2809WW', 'MU2818WW', 'MU2821WW', 'MU2814WW', 'MU2815WW') for x in ds):
        nt.append('白の品番のプレート適合は黒の品番と同じとした(適合一覧は黒の品番のみ記載)')
    kw['lm'] = '。'.join(nt)
    kw['cl'] = '・'.join(sorted({d['color'] for d in ds}))
    MH.append(it(d0['code'], g, n, c, **kw))
for p in mx['plates']:
    MH.append(it(p['code'], 'p1', p['name'] + '(' + p['material'] + ')', {'黒': p['code'], '白': p['code']}, x=1, y=HOLE.get(p['code']) or p['name'],
                 pg='カタログ ' + p['page'] + ('。標準価格 ' + format(p['price'], ',') + '円(税抜)' if p.get('price') else ''), lm=p.get('fitsNote', '')))

# 丸形・ダブルコンセント用の防滴プレート(カタログ P.160。色は公式図面でベージュ)
for grp, key in (('other', ''), ('otherKey', 'キー付 ')):
    for nm, code in wp[grp].items():
        h = 'φ35.5' if 'φ35.5' in nm else 'φ41.5' if 'φ41.5' in nm else 'ダブルコンセント用' if 'ダブル' in nm else ''
        if h: MH.append(it(code, 'p1', 'ML防滴プレート ' + key + h, {'黒': code, '白': code}, x=1, y=h, cl='ベージュ', pg=pg(wp['page']), lm='IPX2(カバーを閉じた状態)。取付金具付。適合は穴の大きさによる(要確認)'))

js = ('self.SPXD=self.SPXD||{};self.SPXD.ml=' + json.dumps(ML, ensure_ascii=False, separators=(',', ':')) +
      ';self.SPXD.mh=' + json.dumps(MH, ensure_ascii=False, separators=(',', ':')) +
      ';self.MKD=' + json.dumps(MKD, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(OUT, 'w', encoding='utf-8').write(js)
print('ml', len(ML), 'mh', len(MH), 'MKD', len(MKD))
