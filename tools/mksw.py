# python3 tools/mksw.py : sw.js を作り直す(保存するファイルの一覧を最新にし、CACHE の番号を1つ上げる)。
# アプリを更新したら、コミットの前に必ず実行する(iPhoneのホーム画面アプリに新しい版を届けるため)。
import os,re,json,hashlib
D=os.path.dirname(os.path.abspath(__file__))+'/../'
old=open(D+'sw.js',encoding='utf-8').read() if os.path.exists(D+'sw.js') else ''
m=re.search(r'const CACHE = "kigu-(\d+)"',old);n=int(m.group(1))+1 if m else 1
top=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./fonts/num.woff2']
js=sorted([f for f in os.listdir(D) if f.endswith('.js') and f!='sw.js'],key=lambda f:(len(f),f))
ph=sorted('./ph/'+f for f in os.listdir(D+'ph') if f.endswith('.jpg'))
fb=sorted('./fb/'+f for f in os.listdir(D+'fb') if f.endswith('.js')) if os.path.isdir(D+'fb') else []  # クラウド保存の部品(Firebase)
files=top+['./'+f for f in js]+fb+ph
T=open(D+'tools/sw.template.js',encoding='utf-8').read()
open(D+'sw.js','w',encoding='utf-8').write(T.replace('__CACHE__','kigu-%d'%n).replace('__FILES__',json.dumps({f:hashlib.sha256(open(D+(f[2:] or 'index.html'),'rb').read()).hexdigest()[:10] for f in files},ensure_ascii=False,separators=(',',':'))))
print('kigu-%d'%n,len(files),'files')
