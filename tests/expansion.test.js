import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as engine from '../src/quiz.js';
const q=JSON.parse(readFileSync(new URL('../src/data/questions.json',import.meta.url)));
test('bank preserves original twenty and adds twenty per worksheet category',()=>{
 assert.equal(q.length,100);
 for(const category of ['true-false','clock-fill','hand-concepts','elapsed-life']) assert.equal(q.filter(x=>x.category===category).length,20);
 assert.equal(new Set(q.map(x=>x.id)).size,100);
});
test('paper sampling gives twenty unique proportional questions over many weights',()=>{
 assert.equal(typeof engine.makePaper,'function');
 for(let n=1;n<=300;n++){
 const w=[n%7,n%5,n%3,n%11,n%13];if(w.every(x=>x===0))continue;
 const counts=engine.allocate(w),paper=engine.makePaper(q,w);
 assert.equal(paper.length,20);assert.equal(new Set(paper.map(x=>x.id)).size,20);
 engine.categories.forEach(([c],i)=>assert.equal(paper.filter(x=>(x.category||'original')===c).length,counts[i]));
 }
 assert.equal(engine.makePaper(q,[0,0,1,0,0]).every(x=>x.category==='clock-fill'),true);
});
test('numeric grading requires every field, accepts zero and rejects invalid input',()=>{
 assert.equal(typeof engine.isCorrect,'function');
 const item=q.find(x=>x.category==='clock-fill'),answer={'0':8,'1':55};
 assert.equal(engine.isCorrect(item,{'0':'08','1':'55'},answer),true);
 for(const v of [undefined,{}, {'0':8}, {'0':'','1':55},{'0':8,'1':54},{'0':8,'1':'55.2'}])assert.equal(engine.isCorrect(item,v,answer),false);
 assert.equal(engine.complete(item,{'0':'12','1':'0'}),true);
 assert.equal(engine.complete(item,{'0':'12','1':''}),false);
});
test('all content has separate explanations and correct clock or absolute-minute arithmetic',()=>{
 const a=JSON.parse(readFileSync(new URL('../src/data/answers.json',import.meta.url)));
 assert.equal(Object.keys(a).length,100);
 for(const item of q){
 assert.ok(!('answer' in item));assert.ok(a[item.id].explanation.length>10);
 if(item.options)assert.ok(item.options.includes(a[item.id].answer));
 if(item.category==='clock-fill')assert.deepEqual(a[item.id].answer,{'0':item.clock.hour,'1':item.clock.minute});
 if(item.arithmetic){const {start,end,kind}=item.arithmetic;assert.ok(end>start);const total=kind==='elapsed'?end-start:(kind==='start'?start:end)%1440;const hour=Math.floor(total/60);assert.deepEqual(a[item.id].answer,{'0':kind==='elapsed'?hour:hour%12||12,'1':total%60});}
 if(item.fields)assert.ok(engine.isCorrect(item,a[item.id].answer,a[item.id].answer));
 for(const c of [item.clock,...(item.clocks||[]),...(item.optionClocks||[])].filter(Boolean)){assert.ok(c.hour>=1&&c.hour<=12);assert.ok(c.minute>=0&&c.minute<60);}
 }
 assert.equal(q.filter(x=>x.optionClocks).length,4);
 const step=q.filter(x=>x.fields?.length===4);assert.equal(step.length,2);
 for(const item of step){const total=item.clock.hour*60+item.clock.minute;assert.deepEqual(a[item.id].answer,{'0':Math.floor((total+2)/60)%12||12,'1':(total+2)%60,'2':Math.floor((total+7)/60)%12||12,'3':(total+7)%60});}
});
test('configurable totals allocate exact largest-remainder quotas and sample capacity',()=>{
 assert.deepEqual(engine.allocate([1,1,1,1,1],7),[2,2,1,1,1]);
 assert.deepEqual(engine.allocate([1,1,1,1,1],37).reduce((a,b)=>a+b,0),37);
 const paper=engine.makePaper(q,[1,1,1,1,1],()=>0.5,7);
 assert.equal(paper.length,7);
 assert.equal(new Set(paper.map(x=>x.id)).size,7);
 assert.throws(()=>engine.makePaper(q,[1,1,1,1,1],Math.random,101),/題庫容量/);
 assert.deepEqual(engine.allocate([1,1,0,0,0],7),[4,3,0,0,0]);
 assert.throws(()=>engine.allocate([0,0,0,0,0],7));
 assert.throws(()=>engine.allocate([1,1,1,1,1],0));
});
test('largest remainder quotas deterministically break ties and exclude zeros',()=>{
 assert.equal(typeof engine.allocate,'function');
 assert.deepEqual(engine.allocate([1,1,1,1,1]),[4,4,4,4,4]);
 assert.deepEqual(engine.allocate([1,1,1,0,0]),[7,7,6,0,0]);
 assert.deepEqual(engine.allocate([3,1,0,0,0]),[15,5,0,0,0]);
 for(const w of [[0,0,0,0,0],[-1,1,1,1,1],[NaN,1,1,1,1]])assert.throws(()=>engine.allocate(w));
});
