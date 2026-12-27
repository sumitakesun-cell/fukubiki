// 使い方: node offline.js … GitHub のページと同じ置き方で、電波がないとき・遅いとき・新しい版が出たときを確かめる
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),http=require('http');const root=path.resolve(__dirname,'..');
let bad=0;const ok=(c,m,x)=>{console.log((c?'OK  ':'NG  ')+m+(c||x===undefined?'':' → '+JSON.stringify(x)));if(!c)bad++};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const T={html:'text/html; charset=utf-8',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};let mode='on',swap=s=>s;const miss=[];
const web=http.createServer((q,r)=>{if(mode==='off')return q.socket.destroy();const u=decodeURI(q.url.split('?')[0]).replace(/^\/fukubiki\//,'')||'index.html',f=path.join(root,u);
 if(!q.url.startsWith('/fukubiki/')||!fs.existsSync(f)){if(!/favicon/.test(q.url))miss.push(q.url);r.statusCode=404;return r.end()}
 r.setHeader('content-type',T[u.split('.').pop()]||'text/plain');const b=u==='index.html'?swap(fs.readFileSync(f,'utf8')):fs.readFileSync(f);mode==='slow'?setTimeout(()=>r.end(b),15000):r.end(b)});
(async()=>{await new Promise(r=>web.listen(0,'127.0.0.1',r));const url=`http://localhost:${web.address().port}/fukubiki/`;const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:760}}),p=await c.newPage();p.on('pageerror',e=>ok(false,'エラー '+e.message));
 await p.goto(url);await p.evaluate(()=>caches.open('koe-keyboard-v9').then(c=>c.put('/x',new Response('y')))); // となりのアプリの分
 await p.waitForFunction(async()=>(await (await caches.open('fukubiki-app-v1')).keys()).length>=6&&navigator.serviceWorker.controller,null,{timeout:15000});await zz(2500);
 const f=await p.evaluate(async()=>(await (await caches.open('fukubiki-font-v1')).keys()).length);console.log('    とっておいた文字のファイル',f);
 await p.click('#b-new');await p.click('#ways [data-w=gacha]');await p.fill('#e-add','あ');await p.press('#e-add','Enter');await p.fill('#e-add','い');await p.press('#e-add','Enter');await p.click('#e-go');await zz(600);
 mode='off';await c.setOffline(true);await p.reload();ok(await p.locator('#evs li').count()===1,'電波がなくても開き、保存した抽選が出る');
 await p.click('#evs button');await p.click('#go');await zz(300);await p.click('#go');await p.waitForFunction(()=>document.getElementById('rh').textContent==='結果 1件',null,{timeout:9000});ok(true,'電波がなくても引ける');
 if(f)ok(await p.evaluate(()=>document.fonts.ready.then(()=>[...document.fonts].some(x=>x.status==='loaded'))),'電波がなくても文字の形が同じ');
 await p.goto(url+'index.html');ok(await p.isVisible('#b-new'),'index.html のアドレスでも開く');
 await c.setOffline(false);mode='on';await zz(300);swap=s=>s.replace(/VERSION='[^']+'/,"VERSION='9.9.9'");await p.goto(url);await p.click('#b-set');ok((await p.textContent('#where')).includes('9.9.9'),'新しい版は、開き直すとすぐ届く');
 await zz(300);mode='slow';const t=Date.now();await p.goto(url);const d=Date.now()-t;ok(d<9000,'とても遅い電波でも、待たせすぎずに開く '+d+'ms');
 ok(await p.evaluate(()=>caches.has('koe-keyboard-v9')),'ほかのアプリの分は消さない');
 const m=await p.evaluate(async()=>{const m=await (await fetch(document.querySelector('[rel=manifest]').href)).json();const s=await Promise.all(m.icons.map(async i=>{const g=new Image();g.src=i.src;await g.decode();return g.naturalWidth+'x'+g.naturalHeight===i.sizes}));return s.every(Boolean)});ok(m,'アイコンの大きさが合っている');ok(!miss.length,'見つからないファイルなし',miss);
 await b.close();web.close();console.log(bad?`${bad}件 NG`:'全部OK');process.exit(bad?1:0)})();
