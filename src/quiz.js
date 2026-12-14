export const categories=[['original','原有綜合練習'],['true-false','是非判斷'],['clock-fill','看鐘填時間'],['hand-concepts','指針與刻度概念'],['elapsed-life','時間經過與生活應用']];
function shuffle(items,rng){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function makePaper(bank,weights,rng=Math.random){
 const counts=allocate(weights);
 return shuffle(categories.flatMap(([category],i)=>shuffle(bank.filter(q=>(q.category||'original')===category),rng).slice(0,counts[i])),rng);
}
export function complete(q,value){
 if(!q.fields)return q.options.includes(value);
 return q.fields.every(f=>value?.[f.key]!==undefined&&/^\d+$/.test(String(value[f.key]))&&Number(value[f.key])>=f.min&&Number(value[f.key])<=f.max);
}
export function isCorrect(q,value,answer){return complete(q,value)&&(q.fields?q.fields.every(f=>Number(value[f.key])===answer[f.key]):value===answer);}
export function allocate(weights){
 if(weights.length!==5||weights.some(w=>!Number.isFinite(w)||w<0)||!weights.some(w=>w>0))throw new Error('請至少啟用一個正數比例');
 const max=Math.max(...weights), scaled=weights.map(w=>w/max),sum=scaled.reduce((s,w)=>s+w,0), raw=scaled.map(w=>20*w/sum),counts=raw.map(Math.floor);
 const order=raw.map((v,i)=>({i,r:v-counts[i]})).filter(x=>weights[x.i]>0).sort((a,b)=>b.r-a.r||a.i-b.i);
 for(let n=20-counts.reduce((s,c)=>s+c,0),i=0;i<n;i++)counts[order[i].i]++;
 return counts;
}
