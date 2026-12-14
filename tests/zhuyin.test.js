import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

test('every Han character in UI source and all 100 questions, options, units and explanations has a reading',async()=>{
 const {annotate}=await import('../src/zhuyin.js');
 const files=['src/App.vue','src/ClockFace.vue','src/quiz.js','src/data/questions.json','src/data/answers.json'];
 const unknown=new Set();
 for(const file of files)for(const char of readFileSync(new URL('../'+file,import.meta.url),'utf8').match(/\p{Script=Han}/gu)||[]){try{annotate(char)}catch{unknown.add(char)}}
 assert.deepEqual([...unknown],[],'unknown pronunciation coverage must be zero');
});
const moduleURL=new URL('../src/zhuyin.js',import.meta.url);
test('deterministic pronunciation tokens preserve text and contextual Taiwan readings',async()=>{
 assert.ok(existsSync(moduleURL),'local Zhuyin tokenizer exists');
 const {annotate}=await import(moduleURL);
 const readings=text=>annotate(text).map(t=>t.reading).filter(Boolean);
 assert.deepEqual(readings('重做重新分鐘得分還有長針答對正確'),['ㄔㄨㄥˊ','ㄗㄨㄛˋ','ㄔㄨㄥˊ','ㄒㄧㄣ','ㄈㄣ','ㄓㄨㄥ','ㄉㄜˊ','ㄈㄣ','ㄏㄞˊ','ㄧㄡˇ','ㄔㄤˊ','ㄓㄣ','ㄉㄚˊ','ㄉㄨㄟˋ','ㄓㄥˋ','ㄑㄩㄝˋ']);
 assert.deepEqual(readings('時分秒小時個和的'),['ㄕˊ','ㄈㄣ','ㄇㄧㄠˇ','ㄒㄧㄠˇ','ㄕˊ','ㄍㄜˋ','ㄏㄢˋ','˙ㄉㄜ']);
 assert.deepEqual(readings('步調調整成績休息'),['ㄅㄨˋ','ㄉㄧㄠˋ','ㄊㄧㄠˊ','ㄓㄥˇ','ㄔㄥˊ','ㄐㄧ','ㄒㄧㄡ','ㄒㄧˊ']);
 assert.equal(annotate('12 分，0！').map(t=>t.char).join(''),'12 分，0！');
 assert.equal(annotate('12，!').some(t=>t.reading),false);
 assert.throws(()=>annotate('龘'),/缺少注音.*龘/);
});
