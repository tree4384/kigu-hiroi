# python3 tools/backup.py : Googleドライブ「00.アプリ › 配線器具拾い」に上げるバックアップ zip を作る(1つ 6MB 以下に分ける)。
# 出力: 作業用フォルダに 配線器具拾い_<日時>_<更新番号7桁>_<n>of<N>.zip と、各ファイルの sha256。
import os,sys,subprocess,zipfile,hashlib,tempfile,io
R=os.path.dirname(os.path.abspath(__file__))+'/..'
g=lambda *a:subprocess.check_output(['git','-C',R,*a],env={**os.environ,'TZ':'Asia/Tokyo'}).decode().strip()
sha=g('rev-parse','HEAD');when=g('log','-1','--date=format-local:%Y-%m-%d_%H%M','--format=%cd')
base=f'配線器具拾い_{when}_{sha[:7]}';out=sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp()
z=zipfile.ZipFile(io.BytesIO(subprocess.check_output(['git','-C',R,'archive','--format=zip','HEAD'])))
names=[n for n in z.namelist() if not n.endswith('/')]
core=[n for n in names if not (n.startswith('phx') or n.startswith('ph/'))]
rest=sorted((n for n in names if n not in core),key=lambda n:(n.startswith('ph/'),n))
G=[core];cur=[];sz=0
for n in rest:
    s=z.getinfo(n).file_size
    if cur and sz+s>6_000_000:G.append(cur);cur=[];sz=0
    cur.append(n);sz+=s
if cur:G.append(cur)
for i,grp in enumerate(G,1):
    p=f'{out}/{base}_{i}of{len(G)}.zip'
    with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as w:
        for n in grp:w.writestr('kigu-hiroi/'+n,z.read(n))
    print(hashlib.sha256(open(p,'rb').read()).hexdigest(),os.path.getsize(p),p)
