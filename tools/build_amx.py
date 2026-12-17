# python3 -I build_amx.py <out amx.js> <out photo dir>
# アメリカン電機の一覧表(lineup.json)と製品ページ(dt/<pid>.html)・写真(im/<pid>.jpg)から、アプリの一覧データ amx.js と写真(品番の名前)を作る
import sys,re,html,json,os,collections
from PIL import Image
import numpy as np
R='/tmp/claude-0/s/703546158173/scratchpad/am2/'
out_js,out_ph=sys.argv[1:3];os.makedirs(out_ph,exist_ok=True)
rows=json.load(open(R+'lineup.json'))
G={'埋込コンセント':'c1','耐熱耐寒埋込コンセント':'c1','埋込USB給電コンセント':'c1',
   'パネル用コンセント':'c2','機器用アウトレット':'c2','複式機器用アウトレット':'c2','フランジコンセント':'c2',
   '防水形機器用アウトレット':'c3','防水形露出コンセント':'c3','防水形パネルコンセント':'c3','防水形パネルコンセント(高容量タイプ)':'c3','防水形プレート専用コンセント':'c3',
   '露出コンセント(製造中止品)':'c4',
   'プラグ':'p1','L型プラグ/エルシェイププラグ':'p1','耐熱耐寒プラグ':'p1','防水形プラグ':'p2','プラグ付コードセット':'p3',
   'コードコネクタボディ':'b1','オーバーサイズコードコネクタボディ':'b1','耐熱耐寒コードコネクタボディ':'b1','ダブルコネクタボディ':'b1','防水形コードコネクタボディ':'b2',
   'フランジインレット':'f1','防水形フランジインレット':'f2','防水形フランジインレット(耐じん・防噴流形)':'f2','防水形フランジインレット(高容量タイプ)':'f2'}
txt=lambda x:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',x)).replace('\u3000',' ')).strip()
def detail(pid):
    f=R+'dt/%d.html'%pid
    if not os.path.exists(f) or os.path.getsize(f)<5000: return None
    t=open(f,encoding='utf-8',errors='replace').read()
    i=t.find('id="products-detail-text"');j=t.find('<!-- /products-detail-text -->',i)
    sp=dict((txt(a),txt(b)) for a,b in re.findall(r'<p class="heading">(.*?)</p>\s*<p class="data">(.*?)</p>',t[i:j] if i>0 and j>i else t,re.S))
    k=t.find('id="products-detail-same"');same=[]
    if k>0:
        e=t.find('</ul>',k)
        same=[(txt(a).replace('型番：','').replace('型番:',''),txt(b)) for a,b in re.findall(r'<p class="name3">(.*?)</p>\s*<p class="name1">(.*?)</p>',t[k:e],re.S)]
    return sp,same
def photo(pid,key):
    f=R+'im/%d.jpg'%pid
    if not os.path.exists(f) or os.path.getsize(f)<1500: return False
    try: im=Image.open(f).convert('RGB')
    except Exception: return False
    a=np.asarray(im).astype(np.int32);h,w,_=a.shape
    bg=np.median(np.concatenate([a[:3,:3].reshape(-1,3),a[:3,-3:].reshape(-1,3),a[-3:,:3].reshape(-1,3),a[-3:,-3:].reshape(-1,3)]),axis=0)
    ys,xs=np.where(np.sqrt(((a-bg)**2).sum(axis=2))>18)
    if len(ys)>30:
        x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;m=max(4,int(max(x1-x0,y1-y0)*.06))
        im=im.crop((max(0,x0-m),max(0,y0-m),min(w,x1+m),min(h,y1+m)))
    L=max(im.size)
    if L>300: im=im.resize((max(1,round(im.width*300/L)),max(1,round(im.height*300/L))),Image.LANCZOS)
    im.save(os.path.join(out_ph,key+'.jpg'),quality=82,optimize=True);return True
items=[];seen={};rep=collections.Counter();bad=[]
for r in rows:
    c=r['code']
    if c in seen:
        if r['subname'] not in seen[c]['_subs']: seen[c]['_subs'].append(r['subname'])
        continue
    d=detail(r['pid']);rep['detail' if d else 'no detail']+=1
    sp,same=d if d else ({},[])
    if d and sp.get('型番') and sp['型番']!=c: bad.append((c,sp.get('型番')))
    nema=re.search(r'NEMA ?([L]?\d+-\d+)',r['rate']+' '+sp.get('NEMA規格番号',''))
    rate=re.sub(r'\s*\(NEMA[^)]*\)','',r['rate']).strip()
    kd=r['kind'];fk='l' if kd.startswith('引掛') else 's' if kd.startswith('平刃') else 'z' if kd.startswith('抜止') else 'o'
    amp=re.sub(r'\D','',r['amp']) if re.fullmatch(r'\d+A',r['amp']) else ''
    by=collections.OrderedDict()
    for code2,nm in same: by.setdefault(re.sub(r'\s*\(.*','',nm),[]).append(code2)
    nd=' ／ '.join('%s: %s%s'%(k,'・'.join(v[:6]),' 他%d品番'%(len(v)-6) if len(v)>6 else '') for k,v in by.items())
    gg='c5' if c.startswith('AJ') else G[r['subname']]
    it={'i':'◇'+c,'g':gg,'y':(nema.group(1) if nema else rate or kd or ('ブランクチップ' if c=='AJ-BC' else 'USB')),'n':' '.join(x for x in [kd,r['name'],rate if nema else '',r['col']] if x),'c':{'黒':c},'x':0 if gg=='c1' else 1,
        'rt':r['rate'],'cl':r['col'],'nd':nd,'lm':r['note'],'pr':sp.get('価格',''),'wr':sp.get('適用電線',''),'f':fk,'a':amp,'_subs':[r['subname']],'_pid':r['pid']}
    key=re.sub(r'[^A-Za-z0-9.-]','_',c);rep['photo' if photo(r['pid'],key) else 'no photo']+=1
    seen[c]=it;items.append(it)
for it in items:
    s=it.pop('_subs');it.pop('_pid')
    it['sb']=s[0]
    if len(s)>1: it['lm']=(it['lm']+'。' if it['lm'] else '')+'「'+'」「'.join(s[1:])+'」の一覧にも掲載'
    if it['g']=='c4': it['lm']=(it['lm']+'。' if it['lm'] else '')+'製造中止品'
    for k in [k for k,v in it.items() if v=='' and k not in('a',)]: it.pop(k)
# 点検(2026-12-17)で見つかった、注文で迷いやすいところを直す
for it in items:
    c=it['i'][1:];lm=it.get('lm','')
    if c=='4220PW': it['g']='c3';it['lm']=lm.replace('「防水形パネルコンセント」の一覧にも','「パネル用コンセント」の一覧にも')
    if it['g']=='b1' and 'IP65' in open(R+'dt/%d.html'%[r['pid'] for r in rows if r['code']==c][0],encoding='utf-8',errors='replace').read() and '防水形/非防水形兼用' in lm: it['g']='b2';it['lm']=lm.replace('「防水形コードコネクタボディ」の一覧にも','「コードコネクタボディ」の一覧にも')
    m=re.search(r'\(NEMA ([^)]+)\)',it.get('rt',''))
    if m and not re.fullmatch(r'L?\d+[A-Z]*-\d+[RP]?|\d+[A-Z]+-\d+',it['y']): it['y']=m.group(1)
    if m and m.group(1) not in it['n'] and it.get('rt','').split(' (')[0] not in it['n']: it['n']+=' '+it['rt'].split(' (')[0]
    w=it['n'].split(' ')
    if len(w)>1 and w[1].startswith(w[0]): it['n']=' '.join(w[1:])
    if it['g']=='p3':
        rt=it.get('rt','').split(' (')[0]
        if rt and rt not in it['n']: it['n']+=' '+rt
        v=re.search(r'VCT[\d.]+mm²×[\d.]+M',lm)
        if v and v.group(0) not in it['n']: it['n']+=' '+v.group(0)
    if it['g']=='c4':
        if it.get('pr') in ('￥0','¥0'): it.pop('pr')
        if '製造中止' not in it['n']: it['n']+=' (製造中止品)'
open(out_js,'w',encoding='utf-8').write('self.SPXD=self.SPXD||{};self.SPXD.am='+json.dumps(items,ensure_ascii=False,separators=(',',':'))+';\n')
print('items',len(items),dict(rep),'型番ちがい',bad[:5],'bytes',os.path.getsize(out_js))
print(collections.Counter(i['g'] for i in items));print(collections.Counter(i['y'] for i in items).most_common(12))
for i in items[:3]+items[200:202]: print(json.dumps(i,ensure_ascii=False)[:420])
