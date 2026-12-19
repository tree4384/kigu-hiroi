// 年1回の総点検用: アプリが出す全部の品番と、その「メーカーの品番詳細」リンクを書き出す。
// 使い方: node tools/list_codes.js codes.json   (Playwright が要る。NODE_PATH に入っていなければ npm i -g playwright)
// 出力: [{maker,code,base,colSuffix,kind,series,slot,name,url,label,src}] → python3 tools/check_links.py codes.json で確認
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),OUT=process.argv[2]||'codes.json';
const ENUM=String.raw`const out=new Map(),seen=new Set();let calls=0,errs=0;const errS=new Set();
const kindOf=(x,k)=>{const s=ser(k),sl=x.slot;if(sl.startsWith('q:'))return '特殊';if(sl==='m1'||sl==='m2'||x.st==='misc')return '市販品';
 let base=sl[0]==='p'?'プレート':sl[0]==='h'?'ハンドル':/^f/.test(sl)?'取付枠':sl.startsWith('x:')?'露出本体':'本体';
 if(s.m==='アメリカン電機')return 'アメリカン('+base+')';if(s.m==='テラダ')return 'テラダ('+base+')';return base};
const put=(ps,r,src)=>{if(!ps)return;for(const x of ps){if(!x.code||x.st==='misc'||x.misc)continue;const s=ser(x.k),m=s.m,full=String(x.code).trim();const id=m+'|'+full;
  let e=out.get(id);if(!e){const tok=full.split(/\s+/),u=detailUrl(m,full);
   e={maker:m,code:full,base:tok[0],colSuffix:tok[1]||'',kind:kindOf(x,x.k),series:[],slot:x.slot,name:x.name,url:u,label:u?dtlL(u):'(リンクなし)',src};out.set(id,e)}
  if(!e.series.includes(x.k))e.series.push(x.k)}};
const run=(r,src)=>{calls++;try{put(partsR(r),r,src)}catch(e){errs++;errS.add(String(e).slice(0,80))}};
const SW=['●','●3','●4','●2P','●H','●3H','●4H','●L','●3L'];
for(const k of allSer()){const s=ser(k);const X=RX[s.rx||s.m];
 const singles=s.f==='set'?Object.keys(s.ne||NEMA):s.f==='floor'?['床2E']:Object.keys(SYM).filter(y=>!isSp(y)&&SYM[y][1]!=='f'&&!['ET単'].includes(y)||y==='ET単');
 const plV=['','none',...plcOf(k)],frV=['',...frsOf(k).map(f=>f.n)];
 for(const t of s.types)for(const c of s.cols){
  const R=(syms,extra={})=>({id:'z',k,t,c,s:syms,n:1,m:'',...extra});
  if(s.f==='set'||s.f==='floor'){for(const y of singles)run(R([y]),'body');for(const it of SPX[k]||[])run(R([it.i]),'sp');continue}
  if(isX(k)){for(const y of Object.keys(SYM).filter(y=>!isSp(y)))run(R([y],{m:'x'}),'x');for(const cc of Object.keys(X?.c||{}))run(R(cc.split(','),{m:'x'}),'xc');continue}
  // singles with all options
  for(const y of singles)for(const pl of plV)for(const fr of frV)for(const o of ['','k','r','d'])run(R([y],{pl,fr,o}),'single');
  // exposed for embed series
  if(RXok(k)&&X){for(const y of singles)run(R([y],{m:'x'}),'x');for(const cc of Object.keys(X.c||{}))run(R(cc.split(','),{m:'x'}),'xc')}
  // one gang sequences of switches (handles / nk switch sets) up to 3
  const sws=SW.filter(y=>SYM[y]);for(const a of sws){run(R([a]));for(const b of sws){run(R([a,b]));for(const d of sws)run(R([a,b,d]))}}
  // gang combos: kinds/sizes
  const rep={c1:'1',c2:'2',c3:'2E',s1:'●',s3:'●'};const big=Object.keys(SYM).find(y=>!isSp(y)&&SYM[y][1]==='c'&&SYM[y][2]===3&&!(s.z1||[]).includes(y))||'2E';
  const gangOpts=[];for(const kd of ['c','s'])for(const n of [1,2,3])gangOpts.push([kd,n]);
  const mk=seq=>{const syms=[],g=[];for(const [kd,n] of seq){const a=kd==='s'?Array(n).fill('●'):Array(n).fill('1');syms.push(...a);g.push(n)}return [syms,g]};
  const seqs=[];const rec=(acc,L)=>{if(acc.length===L){seqs.push(acc);return}for(const go of gangOpts)rec([...acc,go],L)};for(let L=1;L<=3;L++)rec([],L);
  const keys=new Set();for(const tt of s.types)for(const tb of [s.p,s.po,s.mu])for(const kk of Object.keys(tb?.[tt]||{}))keys.add(kk);
  for(const kk of keys){if(!/^[\d+]+$/.test(kk))continue;const ns=kk.split('+').map(Number);if(ns.length<=3)continue;seqs.push(ns.map(n=>['c',n]));seqs.push(ns.map(n=>['s',n]))}
  for(let L=4;L<=6;L++){seqs.push(Array(L).fill(['c',1]));seqs.push(Array(L).fill(['s',1]));seqs.push(Array(L).fill(['c',3]));seqs.push(Array(L).fill(['s',3]))}
  for(const seq of seqs){const [syms,g]=mk(seq);for(const pl of plV){run(R(syms,{g:g.length>1?g:undefined,pl}),'combo');if(g.length>1)run(R(syms,{pl}),'combo-ng')}
    // mixed one gang (switch+outlets) for mu
    }
  for(const a of [['●','1'],['●','1','1'],['●','●','1'],['●','2'],['●','2E'],['●','●','2E'],['●H','1'],['●','2','●']])for(const pl of plV){run(R(a,{pl}));run(R(a,{pl,g:[a.length]}));if(a.length>1)run(R(a,{pl,g:[1,a.length-1]}))}
  // big symbols in gangs, ps (plate shape) variants
  for(const y of singles)for(const z of singles){run(R([y,z]));run(R([y,z],{g:[1,1]}))}
  for(const ps of ['2','3','3+3','2+2','3+2','2+3','1+3','3+1'])for(const a of [['1'],['1','1'],['2'],['1','1','1','1'],['2','2']])run(R(a,{ps,g:a.length>1&&ps.includes('+')?a.map(()=>1).length===2?[1,1]:[2,2]:undefined}));
  // plate type o with combos
  for(const o of ['k','r','d'])for(const a of [['1','1'],['1','1','1'],['●','●'],['●','●','●'],['●','1'],['2','2']])run(R(a,{o}));
  // specials
  for(const it of SPX[k]||[]){run(R([it.i]),'sp');for(const y of ['●','1','2E'])run(R([it.i,y],{g:[1,1]}),'spc');run(R([it.i,'●']),'spc')}
 }}
const raw=new Set();const walk=(v,path)=>{if(typeof v==='string'){for(const p of v.split('/'))if(p&&p!=='-'&&/^[A-Za-z0-9]/.test(p)&&/\d/.test(p))raw.add(path+'\t'+p);return}if(Array.isArray(v))v.forEach((x,i)=>walk(x,path));else if(v&&typeof v==='object')for(const kk in v)if(!['n','note','nm','nt','snt','alt','sn','frameN','fcoN','md','nd','rt','lm','pg','pr','cl','wr','sb','g','y','i','types','cols','m'].includes(kk))walk(v[kk],path)};
for(const k of allSer()){const s=ser(k);walk(s,k);for(const it of SPX[k]||[])walk(it.c,k)}
const X2=RX;for(const kk in X2)walk(X2[kk],'RX:'+kk);for(const y in NEMA)walk(NEMA[y].slice(1),'am');
const arr=[...out.values()];const have=new Set(arr.map(e=>e.base));const miss=[...raw].filter(x=>!have.has(x.split('\t')[1]));return {calls,errs,errS:[...errS],n:arr.length,miss,arr};
`;
(async()=>{const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('http://kigu.local/**',async rt=>{const u=new URL(rt.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return rt.fulfill({status:404,body:''});
  let body=fs.readFileSync(f);const ct=/\.html$/.test(f)?'text/html; charset=utf-8':/\.js$/.test(f)?'text/javascript':/\.jpg$/.test(f)?'image/jpeg':/\.png$/.test(f)?'image/png':'application/octet-stream';
  if(/index\.html$/.test(f))body=String(body).replace('render();boot();\n','render();boot();window.__E=s=>eval(s);\n');
  rt.fulfill({status:200,body,contentType:ct})});
 await p.goto('http://kigu.local/index.html');await p.waitForFunction(()=>window.__E,null,{timeout:20000});
 const r=await p.evaluate(s=>window.__E('(()=>{'+s+'\n})()'),ENUM);
 fs.writeFileSync(OUT,JSON.stringify(r.arr,null,0).replace(/\},\{/g,'},\n{'));
 console.log('品番',r.n,'件 / 組み立てエラー',r.errs,r.errS.join(' | '),'/ リンクの無い品番',r.arr.filter(x=>!x.url).length);
 if(errs.length)console.error('JSエラー',errs.slice(0,5));await b.close()})();
