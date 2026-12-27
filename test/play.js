// 使い方: node play.js [画像の置き場所]  … index.html を実際に操作して確かめる
const {chromium,devices}=require('playwright');const path=require('path'),fs=require('fs');
const out=process.argv[2]||'/tmp/fk';fs.mkdirSync(out,{recursive:true});
const url='file://'+path.resolve(__dirname,'../index.html');let bad=0;
const ok=(c,m)=>{console.log((c?'OK  ':'NG  ')+m);if(!c)bad++};
const mk=async(p,i)=>{const [w,k]=[['gara'],['slot','num'],['gara','num'],['gara','num'],['mikuji'],['wheel']][i];await p.click('#b-new');await p.click(`#ways [data-w=${w}]`);if(k)await p.click('#k-num');
 if(i===2){await p.click('#quick [data-n="50"]');await p.click('#more summary');for(const c of [1,3,5]){await p.click('#b-pz');await p.locator('.pz input[type=number]').last().fill(String(c))}}
 if(i===3){await p.click('#quick [data-n="75"]');await p.click('#e-go');await p.waitForTimeout(480)}if(i===1)await p.click('#more summary');if(i===0||i===4)await p.click('#b-bulk');if(i===5){await p.click('#b-ex');await p.click('#more summary');await p.uncheck('#e-uniq');await p.click('#e-go');await p.waitForTimeout(480)}};
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const store=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('fukubiki-v1')));
 const shot=n=>p.screenshot({path:`${out}/${n}.png`});
 const spin=async()=>{await p.click('#go');await p.waitForTimeout(250);await p.click('#go');await p.waitForFunction(()=>!['stop'].includes(document.getElementById('go').dataset.do),null,{timeout:8000});};
 await p.goto(url);await p.waitForTimeout(600);await shot('1-home');
 // 名前
 await mk(p,0);await p.fill('#e-list',' さくら\r\nたろう\n\nはなこ\n<b>x</b>\nたろう\n');ok((await p.textContent('#e-cnt')).startsWith('いま5件入っています。同じものが1件'),'名前5件・重複の案内');await shot('2-edit');
 await p.click('#e-go');await p.waitForTimeout(480);await p.click('#go');await p.waitForTimeout(400);await shot('3-spin');
 ok(await p.locator('#rows .note').count()===1,'止める前は結果が出ない');await p.click('#go');await p.waitForFunction(()=>document.getElementById('go').dataset.do==='spin',null,{timeout:8000});await shot('4-hit');
 for(let i=0;i<4;i++)await spin();
 ok(await p.textContent('#left')==='全部出ました','5回で全部出る');ok(await p.textContent('#go')==='はじめから','はじめからボタン');
 let e=(await store())[0];ok(e.res.map(r=>r.t).sort().join()===['<b>x</b>','さくら','たろう','たろう','はなこ'].sort().join(),'重複をふくめ1回ずつ出た');
 ok(await p.locator('#rows b b').count()===0,'タグが文字のまま表示');
 await p.click('#rows button >> nth=0');ok(await p.textContent('#left')==='のこり 1 / 5','取り消すと1つ戻る');await p.click('#toast button');ok(await p.textContent('#left')==='全部出ました','元にもどす');
 // 再読みこみ
 await p.waitForTimeout(300);await p.reload();ok((await p.textContent('#evs')).includes('のこり 0 / 5'),'開き直しても残る');
 // 賞品
 await mk(p,2);await p.fill('#e-ex','4、９, 42');ok((await p.textContent('#e-ncnt')).startsWith('47こ'),'抜く数字（全角も）');await p.click('#e-go');await p.waitForTimeout(480);
 await p.selectOption('#qty','all');for(const i of [1,2]){await p.click(`#chips button >> nth=${i}`);await spin()}await shot('5-prize');await spin();
 ok(await p.textContent('#left')==='賞品は全部出ました','賞品 1+3+5 で終わり');e=(await store()).at(-1);ok(e.res.length===9&&new Set(e.res.map(r=>r.t)).size===9&&!e.res.some(r=>['4','9','42'].includes(r.t)),'9件・重複なし・抜いた数字なし');
 await p.selectOption('#sort','asc');const ns=(await p.locator('#rows span').allTextContents()).map(Number);ok(ns.every((n,i)=>!i||ns[i-1]<=n),'小さい順');await p.evaluate(()=>scrollTo(0,9999));await shot('6-result');
 // ビンゴ・全部
 await p.click('#b-back');await mk(p,3);await p.selectOption('#qty','all');await spin();ok(await p.textContent('#rh')==='結果 75件','ビンゴ全部=75件');await shot('7-all');
 await p.click('#b-reset');await p.click('#ask-y');ok(await p.textContent('#left')==='のこり 75 / 75','はじめから');
 await p.click('#go');await p.waitForTimeout(200);await p.click('#b-back');await p.waitForTimeout(500);ok(await p.isVisible('#home'),'回している途中でもどれる');
 // ごはん 重複あり・10万・自動
 await mk(p,5);await p.selectOption('#qty','20');await spin();ok(await p.textContent('#rh')==='結果 20件','同じものも出る設定で20件');await shot('8-many');
 await p.click('#b-back');await mk(p,1);await p.fill('#e-from','1');await p.fill('#e-to','999999');ok((await p.textContent('#e-ncnt')).includes('100,000こまで'),'10万こまで');await p.check('#e-auto');await p.click('#e-go');await p.waitForTimeout(480);await p.click('#go');await p.waitForFunction(()=>document.getElementById('rh').textContent==='結果 1件',null,{timeout:9000});ok(true,'自動で止まる');await shot('9-num');
 // 消す・もどす
 await p.click('#b-edit');await p.click('#b-del');await p.click('#ask-y');const n=await p.locator('#evs li').count();await p.click('#toast button');ok(await p.locator('#evs li').count()===n+1,'消した抽選を元にもどせる');
 const [d]=await Promise.all([p.waitForEvent('download'),(async()=>{await p.click('#evs button >> nth=0');await p.click('#b-csv')})()]);const csv=fs.readFileSync(await d.path(),'utf8');ok(csv.startsWith('\ufeff"順番"')&&csv.split('\r\n').length===2,'CSV '+d.suggestedFilename());
 await p.click('#b-back');await p.click('#b-set');await p.click('#b-log');const lg=await p.inputValue('#logbox');ok(!/さくら|たろう|カレー/.test(lg)&&lg.includes('決まった'),'診断ログに名前が入らない');await shot('10-set');
 for(const [w,h] of [[320,568],[360,640],[375,667],[720,800],[1280,800],[844,390]]){const q=await b.newPage({viewport:{width:w,height:h}});await q.goto(url);const a=await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);await mk(q,2);const c=await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);await q.click('#e-go');const r=await q.evaluate(()=>{const g=document.getElementById('go').getBoundingClientRect();return {x:document.documentElement.scrollWidth<=innerWidth,b:g.bottom<=innerHeight}});ok(a&&c&&r.x,`横はみ出しなし ${w}x${h}`);console.log(`    ボタンが最初の画面に入る: ${r.b}`);await q.screenshot({path:`${out}/w${w}.png`});await q.close()}
 const dk=await b.newPage({viewport:{width:390,height:844},colorScheme:'dark'});await dk.goto(url);await dk.waitForTimeout(400);await dk.screenshot({path:out+'/dark.png'});
 ok(!errs.length,'エラーなし '+errs.join('|'));await b.close();console.log(bad?`${bad}件 NG`:'全部OK');process.exit(bad?1:0)})();
