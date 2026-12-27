// 使い方: node sync.js … 2台・2つのタブ・保存の失敗など、結果が消えないかを確かめる
const {chromium}=require('playwright');const path=require('path');let url; // file:// ではタブ同士で保存の届き方が不安定なので、本番と同じ http で開く
const web=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(require('fs').readFileSync(path.resolve(__dirname,'../index.html')))});
let bad=0;const ok=(c,m,x)=>{console.log((c?'OK  ':'NG  ')+m+(c||x===undefined?'':' → '+JSON.stringify(x)));if(!c)bad++};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const server=()=>{const docs=new Map(),subs=new Set(),S={docs,fail:null,sets:0,emit(){for(const f of subs)f()},subs};return S};
const EV={id:'e1',at:1000,name:'A',kind:'list',list:'a\nb\nc\nd\ne',uniq:true};
const res=(t,k)=>({i:(1700000000000+k).toString(36)+'-x-0',s:0,t,p:null,n:'',a:1700000000000+k});
const mk=async(p,i)=>{const [w,k]=[['gara'],['slot','num'],['gara','num'],['gara','num'],['mikuji'],['wheel']][i];await p.click('#b-new');await p.click(`#ways [data-w=${w}]`);if(k)await p.click('#k-num');
 if(i===2){await p.click('#quick [data-n="50"]');await p.click('#more summary');for(const c of [1,3,5]){await p.click('#b-pz');await p.locator('.pz input[type=number]').last().fill(String(c))}}
 if(i===3){await p.click('#quick [data-n="75"]');await p.click('#e-go');await p.waitForTimeout(480)}if(i===1)await p.click('#more summary');if(i===0||i===4)await p.click('#b-bulk');if(i===5){await p.click('#b-ex');await p.click('#more summary');await p.uncheck('#e-uniq');await p.click('#e-go');await p.waitForTimeout(480)}};
(async()=>{await new Promise(r=>web.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+web.address().port+'/';const b=await chromium.launch();
 const dev=async(S,seed,{delay=0,ctx}={})=>{const c=ctx||await b.newContext({viewport:{width:390,height:800}});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  if(S){await p.exposeFunction('__set',async(id,j)=>{S.sets++;if(S.fail)return S.fail;S.docs.set(id,j);S.emit();return ''});await p.exposeFunction('__all',()=>[...S.docs.values()]);
   await p.addInitScript(d=>{let cb;window.__go=async()=>{if(!cb)return;const a=(await __all()).map(j=>JSON.parse(j));cb({size:a.length,docs:a.map(o=>({id:o.id,exists:true,data:()=>Object.freeze(o)})),metadata:{fromCache:false,hasPendingWrites:false}})};
    const db={collection:()=>({doc:id=>({set:async o=>{const e=await __set(id,JSON.stringify(o));if(e)throw{code:e}}}),onSnapshot:f=>{cb=f;setTimeout(__go,d)}})};window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u1'}:null}},delay);
   S.subs.add(()=>p.evaluate(()=>window.__go?.()).catch(()=>{}))}
  if(seed)await p.addInitScript(s=>{if(!localStorage.getItem('fukubiki-v1')){localStorage.setItem('fukubiki-v1',s)}},typeof seed==='string'?seed:JSON.stringify(seed));
  await p.goto(url);await zz(300);return p};
 const open=p=>p.click('#evs button >> nth=0');
 const draw=async p=>{await p.click('#go');await zz(150);await p.click('#go');await p.waitForFunction(()=>document.getElementById('go').dataset.do!=='stop',null,{timeout:9000})};
 const loc=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('fukubiki-v1')));const n=async p=>(await loc(p)).find(e=>e.id==='e1')?.res?.length;const cl=S=>JSON.parse(S.docs.get('e1')||'{}');
 // 1 タブ2つ
 {const c=await b.newContext();const a=await dev(null,[EV],{ctx:c});const t=await c.newPage();await t.goto(url);await open(t);await draw(t);await zz(300);await a.reload();await zz(300);ok(await n(a)===1,'古いタブを読み直しても結果が残る',await n(a))}
 // 2 つながる前に数を変える
 {const S=server();S.docs.set('e1',JSON.stringify({...EV,res:[res('a',1),res('b',2),res('c',3)]}));const p=await dev(S,[EV],{delay:1500});await open(p);await p.selectOption('#qty','2');await zz(2600);ok(await n(p)===3&&cl(S).res.length===3,'古い端末で数を変えても結果3件が残る',[await n(p),cl(S).res.length]);ok(await p.inputValue('#qty')==='2','選んだ数はそのまま')}
 // 2b つながる前に引く
 {const S=server();S.docs.set('e1',JSON.stringify({...EV,res:[res('a',1)]}));const p=await dev(S,[{...EV,list:'z'}],{delay:3500});await open(p);await draw(p);await zz(3500);ok(cl(S).res?.length===2,'つながる前に引いた分と、前の分の両方が残る',cl(S).res)}
 // 3 失敗とやり直し
 {const S=server();S.docs.set('e1',JSON.stringify(EV));const A=await dev(S),B=await dev(S);await open(A);await open(B);S.fail='unavailable';await draw(B);await zz(1200);S.fail=null;await draw(A);await zz(7000);ok(cl(S).res.length===2&&await n(A)===2&&await n(B)===2,'失敗のやり直しのあと2台とも2件',[cl(S).res.length,await n(A),await n(B)]);const k=S.sets;await zz(3000);ok(S.sets===k,'送り合いが止まる',S.sets-k);
  S.docs.set('e1',JSON.stringify(EV));S.emit();await zz(2500);ok(cl(S).res.length===2,'クラウドが古くなったら直す',cl(S).res.length);
  await A.click('#b-reset');await A.click('#ask-y');await zz(2500);ok(await n(B)===0&&cl(S).res.length===0,'はじめからが2台に伝わる',[await n(B)]);await A.click('#toast button');await zz(2500);ok(await n(B)===2,'元にもどすも伝わる',await n(B));
  await A.click('#rows button >> nth=0');await zz(2500);ok(await n(B)===1,'取り消しも伝わる',await n(B));
  await B.click('#go');await zz(200);await A.click('#b-edit');await A.click('#b-del');await A.click('#ask-y');await zz(1500);await B.click('#go');await zz(800);ok(await B.isVisible('#home')&&await B.locator('#evs li').count()===0,'回している間に消されたら一覧へ');ok(!A.errs.length&&!B.errs.length,'エラーなし',[A.errs,B.errs])}
 // 3b 古い端末で「自動で止まる」を押しても、ほかの端末で直した中身・消した抽選は変わらない
 {const S=server(),O={...EV,at:5000};S.docs.set('e1',JSON.stringify({...O,at:9000,list:'新1\n新2'}));const p=await dev(S,[O],{delay:1500});await open(p);await p.click('#auto-l');await zz(3000);ok(cl(S).list==='新1\n新2'&&cl(S).auto===true,'自動の切り替えで、新しい中身を上書きしない',cl(S));
  const Q=server();Q.docs.set('e1',JSON.stringify({id:'e1',at:9000,del:true,rst:0}));const q=await dev(Q,[O],{delay:1500});await open(q);await q.click('#auto-l');await zz(3000);ok(cl(Q).del===true&&await q.isVisible('#home'),'自動の切り替えで、消した抽選がもどらない',cl(Q))}
 // 4 元にもどすの二重当選
 {const p=await dev(null,[EV]);await open(p);await p.selectOption('#qty','all');await draw(p);await p.click('#rows button >> nth=0');await p.click('#go');ok(!await p.isVisible('#toast'),'引き始めたら「元にもどす」は消える')}
 // 6 こわれた保存
 {const p=await dev(null,[{...EV,prizes:[null],res:[null,{t:'a'}]},{...EV,id:'e2'},null]);ok(await p.locator('#evs li').count()===2,'こわれた保存があっても開ける',await p.locator('#evs li').count());const q=await dev(null,'{こわれ');await mk(q,3);await zz(400);ok(await q.evaluate(()=>localStorage.getItem('fukubiki-v1-bak'))==='{こわれ','読めない保存は控えを残す')}
 // 8 保存できない
 {const c=await b.newContext();await c.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('x','QuotaExceededError')}});const p=await c.newPage();await p.goto(url);await mk(p,3);await zz(400);ok((await p.textContent('#toast')).includes('保存できません'),'保存できないと知らせる');await p.click('#b-back');await p.click('#b-set');ok((await p.textContent('#where')).includes('今は保存できていません'),'設定にも出る')}
 // 9 大きすぎ
 {const S=server(),big=Array.from({length:2000},(_,i)=>'とても長いなまえのひと'.repeat(5)+i);S.docs.set('e1',JSON.stringify(EV));const p=await dev(S,[{...EV,at:2000,list:big.join('\n'),res:big.slice(0,500).map((t,i)=>res(t,i))}]);await zz(800);S.docs.set('e1',JSON.stringify({...EV,at:3000,name:'B'}));S.emit();await zz(800);ok(await n(p)===500,'大きい抽選の結果が消えない',await n(p))}
 // 11 引き方：回している間・待っている間にほかのタブで変わる
 for(const [x,y] of [['card','gara'],['card','wheel'],['wheel','slot'],['gara','card'],['slot','mikuji']]){const c=await b.newContext();const a=await dev(null,[{...EV,way:x,wayAt:1}],{ctx:c}),t=await c.newPage();await t.goto(url);await open(a);await open(t);await a.click('#go');await zz(200);
  await t.click('#b-way');await t.click(`#ways [data-w=${y}]`);await zz(400);await a.click('#go');await a.waitForFunction(()=>document.getElementById('go').dataset.do==='spin',null,{timeout:8000}).catch(()=>{});await zz(100);ok(await a.textContent('#rh')==='結果 1件'&&!a.errs.length&&await a.textContent('#go')===({gara:'まわす',wheel:'まわす',slot:'まわす',card:'くばる',mikuji:'ふる'})[y],`回している間に ${x}→${y}`,[await a.textContent('#go'),a.errs]);
  await t.click('#b-way');await t.click('#ways [data-w=box]');await zz(400);ok(await a.textContent('#go')==='まぜる'&&(await a.innerHTML('#drum')).includes('M76 106h168v136'),'待っている間に変わると絵も変わる');await c.close()}
 // 12 引き方を選んだ抽選を消しても、送り続けない
 {const S=server();S.docs.set('e1',JSON.stringify({...EV,way:'card',wayAt:5}));const p=await dev(S);await open(p);await p.click('#b-edit');await p.click('#b-del');await p.click('#ask-y');await zz(1800);const k=S.sets;await zz(2500);ok(S.sets===k,'消したあと送り合いが止まる',S.sets-k)}
 // 13 カードより多い数
 {const p=await dev(null,[{...EV,list:'a\nb\nc',uniq:false,way:'card',wayAt:1,qty:5}]);await open(p);await p.click('#go');await zz(300);await p.click('.cards button >> nth=1');await zz(1500);ok(await p.textContent('#rh')==='結果 5件','カード3枚で5こ引く')}
 // 10 はんい
 {const p=await dev(null);await mk(p,1);for(const [v,want] of [['3-5',97],['10〜20',89],['１０～２０、４',88],['3, -5, 7',98],['ー',100]]){await p.fill('#e-ex',v);const t=await p.textContent('#e-ncnt');ok(t.startsWith(want+'こ'),`抜く数字「${v}」`,t)}}
 await b.close();console.log(bad?`${bad}件 NG`:'全部OK');process.exit(bad?1:0)})();
