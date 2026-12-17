import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
test('20 age-appropriate questions have separate valid answers',()=>{
 assert.ok(existsSync(new URL('src/data/questions.json',root)),'question bank exists');
 const q=JSON.parse(readFileSync(new URL('src/data/questions.json',root)));
 const a=JSON.parse(readFileSync(new URL('src/data/answers.json',root)));
 assert.equal(q.length,100); assert.equal(Object.keys(a).length,100);
 for(const item of q.slice(0,20)){assert.equal(item.options.length,4);assert.ok(!('answer' in item));assert.ok(item.options.includes(a[item.id].answer));assert.ok(a[item.id].explanation.length>10);}
 assert.deepEqual([...new Set(q.slice(0,20).map(x=>x.type))].sort(),['conversion','elapsed','reading']);
});

test('every paper has exact 100 points with cent-safe per-question weights',async()=>{
 const {questionPoints,scorePoints,formatScore}=await import('../src/quiz.js');
 for(const total of [3,7,20,37]){
  const points=questionPoints(total);
  assert.equal(points.length,total);
  assert.equal(points.reduce((sum,cents)=>sum+cents,0),10000);
  assert.equal(scorePoints(total,Array.from({length:total},()=>true)),10000);
  assert.equal(formatScore(scorePoints(total,Array.from({length:total},()=>true))), '100');
  assert.equal(scorePoints(total,Array.from({length:total},(_,i)=>i%2===0)),points.filter((_,i)=>i%2===0).reduce((s,c)=>s+c,0));
 }
});
