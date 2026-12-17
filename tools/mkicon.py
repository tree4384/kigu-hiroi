# python3 tools/mkicon.py : アプリのアイコン(icon-180/192/512.png)を作る。青緑の地に白いダブルコンセント。
from PIL import Image, ImageDraw
import os
D=os.path.dirname(os.path.abspath(__file__))+'/../'
def make(n,pad=0.0):
    S=n*4;im=Image.new('RGB',(S,S),'#0c7380');d=ImageDraw.Draw(im)
    u=S*(1-2*pad)/100;o=S*pad
    P=lambda x,y:(o+x*u,o+y*u)
    # プレート
    d.rounded_rectangle([P(30,14),P(70,86)],radius=7*u,fill='#ffffff')
    # 器具(ダブル)
    d.rounded_rectangle([P(38,24),P(62,76)],radius=4*u,fill='#e9eef0',outline='#9fb3b8',width=int(1.2*u))
    for y in (31,55):
        d.rounded_rectangle([P(43.5,y),P(46.5,y+9)],radius=1*u,fill='#24323a')
        d.rounded_rectangle([P(53.5,y),P(56.5,y+9)],radius=1*u,fill='#24323a')
        d.pieslice([P(47,y+10.5),P(53,y+16.5)],180,360,fill='#24323a')
        d.rectangle([P(47,y+13.5),P(53,y+15)],fill='#24323a')
    return im.resize((n,n),Image.LANCZOS)
make(180).save(D+'icon-180.png');make(192).save(D+'icon-192.png');make(512).save(D+'icon-512.png')
make(512,0.1).save(D+'icon-maskable-512.png')
print('ok')
