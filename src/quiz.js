export const categories=[['original','原有綜合練習'],['true-false','是非判斷'],['clock-fill','看鐘填時間'],['hand-concepts','指針與刻度概念'],['elapsed-life','時間經過與生活應用']];
function shuffle(items,rng){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function makePaper(bank,weights,rng=Math.random,total=20,paperCategories=categories){
 const available=paperCategories.map(([category])=>bank.filter(q=>(q.category||'original')===category).length);
 if(total>available.reduce((sum,count,i)=>sum+(weights[i]>0?count:0),0))throw new Error('題庫容量不足');
 const counts=allocate(weights,total);
 if(counts.some((count,i)=>count>available[i]))throw new Error('題庫容量不足');
 return shuffle(paperCategories.flatMap(([category],i)=>shuffle(bank.filter(q=>(q.category||'original')===category),rng).slice(0,counts[i])),rng);
}
export function complete(q,value){
 if(!q.fields)return q.options.includes(value);
 return q.fields.every(f=>value?.[f.key]!==undefined&&/^\d+$/.test(String(value[f.key]))&&Number(value[f.key])>=f.min&&Number(value[f.key])<=f.max);
}
export function isCorrect(q,value,answer){return complete(q,value)&&(q.fields?q.fields.every(f=>Number(value[f.key])===answer[f.key]):value===answer);}
export function questionPoints(total){
 if(!Number.isInteger(total)||total<1)throw new Error('題數必須是正整數');
 const base=Math.floor(10000/total),remainder=10000-base*total;
 return Array.from({length:total},(_,i)=>base+(i<remainder?1:0));
}
export function scorePoints(total,correctAnswers){
 const points=questionPoints(total);
 if(correctAnswers.length!==total)throw new Error('invalid answer count');
 return points.reduce((score,pointsForQuestion,i)=>score+(correctAnswers[i]?pointsForQuestion:0),0);
}
export function formatScore(cents){
 if(!Number.isInteger(cents))throw new Error('分數必須是整數分');
 return (cents/100).toFixed(2).replace(/\.00$/,'').replace(/(\.\d)0$/,'$1');
}
export function allocate(weights,total=20){
 if(weights.length!==5||weights.some(w=>!Number.isFinite(w)||w<0)||!weights.some(w=>w>0))throw new Error('請至少啟用一個正數比例');
 if(!Number.isInteger(total)||total<1||total>100)throw new Error('題數必須介於 1 到 100');
 const max=Math.max(...weights), scaled=weights.map(w=>w/max),sum=scaled.reduce((s,w)=>s+w,0);
 const sized=scaled.map(w=>total*w/sum), sizedCounts=sized.map(Math.floor);
 const order=sized.map((v,i)=>({i,r:v-sizedCounts[i]})).filter(x=>weights[x.i]>0).sort((a,b)=>b.r-a.r||a.i-b.i);
 for(let n=total-sizedCounts.reduce((s,c)=>s+c,0),i=0;i<n;i++)sizedCounts[order[i].i]++;
 return sizedCounts;
}
