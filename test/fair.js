// 使い方: node fair.js … index.html の乱数と引き方を取り出し、かたよりがないかを数える
const s=require('fs').readFileSync(__dirname+'/../index.html','utf8');
const src=s.match(/const rnd=.*\nconst pick=.*/)[0];const [rnd,pick]=new Function(src+';return [rnd,pick]')();
const N=600000,K=20,c=Array(K).fill(0),pos=Array(K).fill(0),a=[...Array(K).keys()];
for(let i=0;i<N;i++)c[pick(a,1,false)[0]]++;for(let i=0;i<N;i++)pos[pick(a,5,false)[4]]++;
const chi=v=>v.reduce((s,x)=>s+(x-N/K)**2/(N/K),0);
console.log('1つ引く',chi(c).toFixed(1),' 5つ引いた5番目',chi(pos).toFixed(1),' （自由度19。43.8未満なら偏りなし 有意水準0.1%）');
const u=pick(a,20,false);console.log('全部引くと重複なし',new Set(u).size===20);
