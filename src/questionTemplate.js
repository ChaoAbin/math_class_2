import {categories,complete} from './quiz.js';

const text=value=>typeof value==='string'&&value.trim().length>0;
const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const clock=value=>record(value)&&integer(value.hour,0,23)&&integer(value.minute,0,59);
const categoryIds=new Set(categories.map(([id])=>id));
const types=new Set([...categoryIds,'reading','conversion','elapsed']);

export function parseQuestionTemplate(source){
 const data=JSON.parse(source);
 if(data?.version!==1||!Array.isArray(data.questions)||!data.questions.length||!record(data.answers))throw new Error('請使用下載的 JSON 範本格式。');
 const ids=new Set();
 for(const [i,q] of data.questions.entries()){
  const invalid=()=>{throw new Error(`第 ${i+1} 筆題目的格式、題號或答案有誤。`);};
  if(!record(q)||typeof q.id!=='string'||!/^[\w-]+$/.test(q.id)||Object.hasOwn(Object.prototype,q.id)||ids.has(q.id)||!categoryIds.has(q.category??'original')||!types.has(q.type)||!text(q.prompt))invalid();
  ids.add(q.id);
  const solution=Object.hasOwn(data.answers,q.id)&&data.answers[q.id];
  if(!record(solution)||!text(solution.explanation))invalid();
  if(q.fields!==undefined){
   if(!Array.isArray(q.fields)||!q.fields.length||q.fields.some(f=>!record(f)||typeof f.key!=='string'||!/^[\w-]+$/.test(f.key)||Object.hasOwn(Object.prototype,f.key)||!text(f.label)||!integer(f.min,0,Number.MAX_SAFE_INTEGER)||!integer(f.max,f.min,Number.MAX_SAFE_INTEGER))||new Set(q.fields.map(f=>f.key)).size!==q.fields.length||!record(solution.answer)||q.fields.some(f=>!Object.hasOwn(solution.answer,f.key)||!integer(solution.answer[f.key],f.min,f.max)))invalid();
  }else if(!Array.isArray(q.options)||q.options.length<2||q.options.length>4||!q.options.every(text)||new Set(q.options).size!==q.options.length)invalid();
  if(!complete(q,solution.answer)|| (q.clock!==undefined&&!clock(q.clock))|| (q.clocks!==undefined&&(!Array.isArray(q.clocks)||![0,2].includes(q.clocks.length)||!q.clocks.every(clock)))|| (q.optionClocks!==undefined&&(q.fields||!Array.isArray(q.optionClocks)||q.optionClocks.length!==q.options.length||!q.optionClocks.every(clock))))invalid();
 }
 return data;
}
