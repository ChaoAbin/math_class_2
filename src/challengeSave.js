import {categories} from './quiz.js';
import {parseQuestionTemplate} from './questionTemplate.js';

export const challengeSaveKey='time-explorer:challenge:v1';
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const record=value=>value&&typeof value==='object'&&!Array.isArray(value);

export function stageSizes(total){
 const count=Math.min(total,5);
 return Array.from({length:count},(_,i)=>Math.floor(total/count)+(i<total%count?1:0));
}

export function readChallengeSave(storage,defaultBank,defaultAnswers){
 try{
  const saved=JSON.parse(storage.getItem(challengeSaveKey));
  if(saved?.version!==1||!Array.isArray(saved.ids)||!integer(saved.ids.length,1,100))return null;
  const {ids,stage,index,earned,claimed,opened,selected,submitted,active,enabled,weights}=saved;
  const sizes=stageSizes(ids.length);
  if(!integer(stage,1,sizes.length)||!integer(index,0,sizes[stage-1]-1)||!integer(earned,stage-1,stage)||!integer(claimed,stage-1,earned)||
   [opened,submitted,active].some(v=>typeof v!=='boolean')||(opened&&claimed!==sizes.length)||(earned===stage&&!submitted)||!record(selected)||
   !Array.isArray(enabled)||enabled.length!==categories.length||enabled.some(v=>typeof v!=='boolean')||
   !Array.isArray(weights)||weights.length!==categories.length||weights.some(v=>typeof v!=='number'&&typeof v!=='string'))return null;
  const {questions,answers}=saved.customBank?parseQuestionTemplate(JSON.stringify(saved.customBank)):{questions:defaultBank,answers:defaultAnswers};
  const byId=new Map(questions.map(q=>[q.id,q]));
  if(new Set(ids).size!==ids.length||ids.some(id=>!byId.has(id)))return null;
  const offset=sizes.slice(0,stage-1).reduce((sum,n)=>sum+n,0);
  for(const [id,value] of Object.entries(selected)){
   if(!ids.slice(offset,offset+sizes[stage-1]).includes(id))return null;
   const q=byId.get(id);
   if(q.fields?(!record(value)||Object.entries(value).some(([key,v])=>typeof v!=='string'||!q.fields.some(field=>field.key===key))):!q.options.includes(value))return null;
  }
  return {...saved,bank:questions,answers,paper:ids.map(id=>byId.get(id))};
 }catch{return null;}
}
