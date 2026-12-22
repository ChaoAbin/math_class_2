<script setup>
import {ref,computed,nextTick,defineAsyncComponent,watch} from 'vue';
const QuestEffects=defineAsyncComponent(()=>import('./QuestEffects.vue'));
import defaultBank from './data/questions.json';
import defaultAnswers from './data/answers.json';
import {parseQuestionTemplate} from './questionTemplate.js';
import {withBpmfVariants} from './zhuyin.js';
import {challengeSaveKey,readChallengeSave,stageSizes} from './challengeSave.js';
const bank=ref(defaultBank), answers=ref(defaultAnswers), uploadError=ref(''), imported=ref(false);
function downloadTemplate(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,questions:defaultBank,answers:defaultAnswers},null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='question-template.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function uploadTemplate(event){
  const input=event.target,file=input.files[0];input.value='';
  if(!file)return;
  try{
    if(file.size>2*1024*1024)throw new Error('檔案不得超過 2 MB。');
    const data=parseQuestionTemplate(await file.text());
    if(!started.value)useBank(data.questions,data.answers,true);
  }catch(error){uploadError.value=error instanceof SyntaxError?'無法讀取 JSON 格式。':error.message;}
}
function useBank(items,solutions,custom=false){
  bank.value=items;answers.value=solutions;imported.value=custom;uploadError.value='';
  enabled.value=categories.map(([id])=>items.some(q=>(q.category||'original')===id));
  weights.value=categories.map(()=>1);total.value=Math.min(20,items.length);
}
import ClockFace from './ClockFace.vue';
import {categories,allocate,makePaper,complete,isCorrect,questionPoints,scorePoints,formatScore} from './quiz.js';
const enabled=ref(categories.map(()=>true)),weights=ref(categories.map(()=>1));
const total=ref(20);
const started=ref(false);
const effective=computed(()=>weights.value.map((w,i)=>enabled.value[i]?Number(w):0));
const capacity=computed(()=>effective.value.reduce((sum,w,i)=>sum+(w>0?bank.value.filter(q=>(q.category||'original')===categories[i][0]).length:0),0));
const quotas=computed(()=>{try{return allocate(effective.value,Number(total.value))}catch{return null}});
const fitsBank=counts=>counts?.every((count,i)=>count<=bank.value.filter(q=>(q.category||'original')===categories[i][0]).length)??false;
const validTotal=computed(()=>fitsBank(quotas.value));
const questions=ref(makePaper(bank.value,effective.value,Math.random,20));
const resetDialog=ref(null), clearDialog=ref(null);
const passScore=80;
const challenge=ref(false), questPaper=ref([]), stage=ref(1), earned=ref(0), claimed=ref(0), opened=ref(false), rewardHeading=ref(null);
const savedChallenge=ref(null), saveError=ref('');
const sizes=computed(()=>stageSizes(questPaper.value.length));
const stages=computed(()=>sizes.value.length);
const rewardVisible=computed(()=>challenge.value&&earned.value===stage.value);
const stageQuestions=computed(()=>{
 const offset=sizes.value.slice(0,stage.value-1).reduce((sum,n)=>sum+n,0);
 return questPaper.value.slice(offset,offset+sizes.value[stage.value-1]);
});
function startChallenge(){
  if(!validTotal.value||savedChallenge.value)return;
  questPaper.value=makePaper(bank.value,effective.value,Math.random,Number(total.value));
  challenge.value=true;stage.value=1;earned.value=0;claimed.value=0;opened.value=false;
  questions.value=stageQuestions.value;started.value=true;retry();
}
function checkStage(){
  if(!challenge.value||submitted.value||rewardVisible.value||done.value!==questions.value.length)return;
  submitted.value=true;
  if(scoreCents.value>=passScore*100){
    earned.value=stage.value;
    nextTick(()=>rewardHeading.value?.focus());
  }else go(questions.value.findIndex(item=>!right(item)));
}
function retryRound(){retry();}
function nextStage(){
  if(claimed.value!==stage.value||stage.value>=stages.value)return;
  stage.value++;questions.value=stageQuestions.value;retry();
}
function leaveQuiz(){
 if(challenge.value)saveChallenge(false);
 challenge.value=false;started.value=false;retry();resetDialog.value.close();
}
function startQuiz(){
 if(!validTotal.value)return;
 questions.value=makePaper(bank.value,effective.value,Math.random,Number(total.value));
 retry();started.value=true;
}
function openSetup(){resetDialog.value.showModal();}
function setField(key,value){selected.value[q.value.id]={...selected.value[q.value.id],[key]:value};}
function display(value,item){return item.fields?item.fields.map(f=>`${value?.[f.key]??'＿'} ${f.label}`).join('、'):value||'未作答';}
function right(item){return isCorrect(item,selected.value[item.id],answers.value[item.id].answer);}
const index=ref(0), selected=ref({}), submitted=ref(false), dialog=ref(null), heading=ref(null);
const q=computed(()=>questions.value[index.value]);
const done=computed(()=>questions.value.filter(item=>complete(item,selected.value[item.id])).length);
const correct=computed(()=>questions.value.filter(right).length);
const questionCents=computed(()=>questionPoints(questions.value.length));
const scoreCents=computed(()=>scorePoints(questions.value.length,questions.value.map(right)));
const score=computed(()=>formatScore(scoreCents.value));
const maxScore=computed(()=>formatScore(questionCents.value.reduce((sum,cents)=>sum+cents,0)));
const currentPoints=computed(()=>formatScore(questionCents.value[index.value]));
const labels={...Object.fromEntries(categories),reading:'讀懂時鐘',conversion:'時間換一換',elapsed:'時間過了多久'};
async function go(i){index.value=i;await nextTick();heading.value?.focus();}
function submit(){if(done.value<questions.value.length)dialog.value.showModal();else finish();}
async function finish(){dialog.value.close();submitted.value=true;await nextTick();heading.value?.focus();}
function retry(){selected.value={};submitted.value=false;go(0);}
function saveChallenge(active){
 const data={version:1,active,ids:questPaper.value.map(q=>q.id),stage:stage.value,index:index.value,
  earned:earned.value,claimed:claimed.value,opened:opened.value,selected:selected.value,submitted:submitted.value,
  enabled:enabled.value,weights:weights.value,
  customBank:imported.value?{version:1,questions:bank.value,answers:answers.value}:null};
 const raw=JSON.stringify(data);
 savedChallenge.value={...JSON.parse(raw),bank:bank.value,answers:answers.value,paper:questPaper.value};
 try{localStorage.setItem(challengeSaveKey,raw);saveError.value='';}
 catch{saveError.value='無法寫入瀏覽器存檔，重新整理可能會失去進度。';}
}
function restoreRecipe(saved){
 bank.value=saved.bank;answers.value=saved.answers;imported.value=Boolean(saved.customBank);
 enabled.value=[...saved.enabled];weights.value=[...saved.weights];total.value=saved.ids.length;uploadError.value='';
}
function resumeChallenge(){
 const saved=savedChallenge.value;
 if(!saved)return;
 restoreRecipe(saved);questPaper.value=saved.paper;stage.value=saved.stage;
 earned.value=saved.earned;claimed.value=saved.claimed;opened.value=saved.opened;
 questions.value=stageQuestions.value;index.value=saved.index;selected.value=saved.selected;submitted.value=saved.submitted;
 challenge.value=true;started.value=true;
}
function clearChallenge(){
 try{localStorage.removeItem(challengeSaveKey);savedChallenge.value=null;saveError.value='';}
 catch{saveError.value='無法清除瀏覽器存檔，請檢查瀏覽器設定。';}
 clearDialog.value.close();
}
try{savedChallenge.value=readChallengeSave(window.localStorage,defaultBank,defaultAnswers);}catch{/* Storage may be disabled. */}
if(savedChallenge.value)resumeChallenge();
watch([challenge,questPaper,stage,index,earned,claimed,opened,selected,submitted],()=>{
 if(challenge.value)saveChallenge(true);
},{deep:true});
</script>
<template>
 <div class="shell">
 <header>
<a class="brand" href="./" aria-label="時間小學堂首頁">
<span class="brand-icon" aria-hidden="true">◷</span>
 時間小學堂
</a>
<span class="grade">
數學・二年級
</span>
</header>
 <section class="intro">
<div>
<p class="eyebrow">
一起發現時間的祕密
</p>
<h1>
時與分小探險
</h1>
<p>
看一看、想一想，跟著時鐘慢慢走。
<br class="mobile-break">
準備好就開始吧！
</p>
</div>
<div class="intro-art" aria-hidden="true">
<span>✦</span>
<span class="mini-clock">◷</span>
<span>✧</span>
</div>
</section>
 <section v-if="started && submitted && !challenge" class="result" aria-live="polite">
<div>
<p class="eyebrow">
探險完成！
</p>
<h2>
每一次練習，都有新發現。
</h2>
<p>
{{ '答對 ' + (correct) + ' / ' + questions.length + ' 題，得分 ' + score + ' / ' + maxScore + ' 分，往下看看解說，一起學會吧！' }}
</p>
</div>
<div class="score">
<strong>
{{ score }}
</strong>
<span>
分
</span>
</div>
<button class="primary" @click="retry">
重做這份試卷
</button>
</section>
 <section v-if="!started" class="paper-setup">
<h2>聖誕寶箱闖關</h2>
<p>依下方題數與配方出題，平均分成最多五關。每關滿 80 分可領一把鑰匙，集滿就能打開寶箱！</p>
</section>
<section v-if="challenge" v-show="rewardVisible" aria-labelledby="stage-reward-title">
<h2 id="stage-reward-title" ref="rewardHeading" tabindex="-1">第 {{ stage }} 關通過！</h2>
<p>本輪 {{ score }} 分</p>
<QuestEffects embedded :earned="earned" :key-total="stages" :initial-count="claimed" :initial-opened="opened" @claimed="claimed=$event" @opened="opened=true" />
<button v-if="stage<stages" class="primary" style="margin-right: 10px;" :disabled="claimed!==stage" @click="nextStage">前往下一關</button>
<button class="secondary" @click="openSetup">回到前置設定</button>
</section>
 <section v-if="!started" class="paper-setup" aria-labelledby="setup-title">
<h2 id="setup-title">
我的出題配方
</h2>
<p>
每類題庫 20 題・共 100 題。設定總題數、勾選題型與比例；餘數相同依上到下優先分配。
</p>
<label class="total-control">總題數
<input type="number" min="1" max="100" step="1" v-model="total" aria-label="總題數" data-testid="total-count">
</label>
<div class="category-grid">
<div v-for="([id,label],i) in categories" :key="id" class="category-row">
<label class="category-toggle">
<input type="checkbox" v-model="enabled[i]" :data-testid="`enable-${id}`">
{{ label }}
</label>
<label>
比例 
<input type="number" min="0" max="100" step="1" v-model="weights[i]" :disabled="!enabled[i]" :aria-label="`${label}比例`" :data-testid="`weight-${id}`">
</label>
<strong data-quota>
{{ (quotas?quotas[i]:0) + ' 題' }}
</strong>
</div>
</div>
<p v-if="!quotas" role="alert">
請至少啟用一個有效的正數比例，且總題數必須介於 1 到 100。
</p>
<p v-else-if="!validTotal" role="alert">
目前題型合計 {{ capacity }} 題，請調整題數或比例。
</p>
<div>
<button class="secondary" style="margin-right: 10px; margin-bottom: 10px;" @click="downloadTemplate">下載題目範本 JSON</button>
<label>上傳題目範本 JSON <input type="file" accept=".json,application/json" class="question-bank-upload" @change="uploadTemplate"></label>
<button v-if="imported" class="secondary" @click="useBank(defaultBank,defaultAnswers)">恢復內建題庫</button>
<p v-if="uploadError" role="alert">{{ uploadError }}</p>
<p v-else-if="imported" role="status">已載入 {{ bank.length }} 題自訂題目</p>
</div>
<template v-if="savedChallenge">
<p>已有闖關存檔，可繼續作答；要依新設定開局，請先清除存檔。</p>
<button class="primary" @click="resumeChallenge">繼續上次闖關</button>
<button class="secondary" @click="clearDialog.showModal()">清除闖關存檔</button>
</template>
<button v-else class="primary" style="margin-right: 10px;" :disabled="!validTotal" @click="startChallenge">開始聖誕闖關</button>
<button class="secondary" :disabled="!quotas||!validTotal" @click="startQuiz">
開始答題
</button>
</section>
<p v-if="saveError" role="alert">{{ saveError }}</p>
<div v-if="started && !rewardVisible" class="workspace">
 <main class="question-card" :data-question-id="q.id">
 <div class="card-top">
<span class="tag">
{{ labels[q.type] }}
</span>
<span class="question-count">
{{ '第 ' + (index+1) + ' 題 ' }}
<span>/ {{ questions.length }}</span>
</span>
<span v-if="challenge" class="question-points">第 {{ stage }} / {{ stages }} 關 · 鑰匙 {{ claimed }} / {{ stages }}</span>
<span v-else class="question-points">本題 {{ currentPoints }} 分</span>
</div>
 <h2 ref="heading" tabindex="-1" :aria-label="q.prompt">
 <span class="bpmf-prompt" aria-hidden="true">{{ withBpmfVariants(q.prompt) }}</span>
 </h2>
 <div v-if="q.clock" class="clock-wrap">
<ClockFace :clock="q.clock" />
<p>
<span class="dot navy">
</span>
短短的是時針 
<span class="dot">
</span>
長長的是分針
</p>
</div>
 <div v-else-if="q.clocks?.length" class="paired-clocks">
<div v-for="(clock,i) in q.clocks" :key="i">
<p>
{{ i===0?'開始':'結束' }}
</p>
<ClockFace :clock="clock" />
</div>
</div>
<div v-else-if="!q.optionClocks" class="story-art" aria-hidden="true">
<span>
{{ q.type==='conversion'?'60':'◷' }}
</span>
<p>
{{ q.type==='conversion'?'小時與分鐘，好朋友！':'跟著時間，一步一步想。' }}
</p>
</div>
 <fieldset v-if="!q.fields">
<legend class="sr-only">
選擇你的答案
</legend>
<label v-for="(option,i) in q.options" :key="option" class="option" :class="{chosen:selected[q.id]===option,right:submitted&&answers[q.id].answer===option}">
<input type="radio" :aria-label="option" :name="q.id" :value="option" v-model="selected[q.id]" :disabled="submitted">
<span class="letter" aria-hidden="true">
{{ 'ABCD'[i] }}
</span>
<span>
{{ option }}
<ClockFace v-if="q.optionClocks" :clock="q.optionClocks[i]" />
</span>
<span v-if="selected[q.id]===option" class="check" aria-hidden="true">✓</span>
</label>
</fieldset>
<fieldset v-else class="numeric-fields">
<legend>
填入數字（每一格都要填，整點的分請填 0）
</legend>
<label v-for="field in q.fields" :key="field.key">
{{ field.label }}
<input type="number" inputmode="numeric" :min="field.min" :max="field.max" step="1" :aria-label="field.label" :data-field="field.key" :value="selected[q.id]?.[field.key]??''" @input="setField(field.key,$event.target.value)" :disabled="submitted">
</label>
</fieldset>
 <section v-if="submitted" class="explanation">
<h3>
{{ right(q)?'✓ 答對了！':'一起想一想' }}
</h3>
<p>
{{ '你的答案：' + display(selected[q.id],q) }}
</p>
<p>
<strong>
{{ '正確答案：' + display(answers[q.id].answer,q) }}
</strong>
</p>
<p>
{{ answers[q.id].explanation }}
</p>
</section>
 <div class="paging">
<button @click="go(index-1)" :disabled="index===0">
← 上一題
</button>
<span>
慢慢來，你可以的
</span>
<button @click="go(index+1)" :disabled="index===questions.length-1">
下一題 →
</button>
</div>
 </main>
 <aside>
<section class="journey">
<p class="eyebrow">
我的探險進度
</p>
<h2>
{{ submitted?'完成啦，真棒！':'一小步，一大進步' }}
</h2>
<p aria-live="polite">
{{ '已完成 ' + (done) + ' / ' + questions.length }}
</p>
<progress :value="done" :max="questions.length">
{{ done + ' / ' + questions.length }}
</progress>
<div class="legend">
<span>
<i class="filled">
</i>
已作答
</span>
<span>
<i>
</i>
還沒作答
</span>
</div>
<nav aria-label="題目導覽">
<button v-for="(item,i) in questions" :key="item.id" @click="go(i)" :aria-label="`第 ${i+1} 題，${complete(item,selected[item.id])?'已作答':'未作答'}`" :aria-current="index===i?'step':undefined" :class="{answered:complete(item,selected[item.id]),active:index===i,incorrect:submitted&&!right(item)}">
{{ i+1 }}
<span v-if="complete(item,selected[item.id])" class="sr-only">
 已作答
</span>
</button>
</nav>
<template v-if="challenge">
<button v-if="!submitted" class="primary submit" :disabled="done!==questions.length" @click="checkStage">檢查本關答案</button>
<template v-else>
<p role="status">本輪 {{ score }} 分，滿 {{ passScore }} 分才能領取鑰匙。看看解說，再試一次！</p>
<button class="primary submit" @click="retryRound">重新挑戰本關</button>
</template>
</template>
<button v-else-if="!submitted" class="primary submit" @click="submit">
完成作答 
<span aria-hidden="true">↗</span>
</button>
<button v-else class="primary submit" @click="retry">
重做這份試卷
</button>
<p class="aside-note">
不確定也沒關係，可以回來再想想。
</p>
<button class="secondary" @click="openSetup">回到前置設定</button>
</section>
<section class="tip">
<span aria-hidden="true">✦</span>
<div>
<h3>
給小小探險家的提醒
</h3>
<p>
先看短短的時針，再看長長的分針。每一個大格是 5 分鐘喔！
</p>
</div>
</section>
</aside>
 </div>
<footer>
用自己的步調，學會每一分每一秒。
<span aria-hidden="true"> ✦</span>
</footer>
 <dialog ref="dialog" aria-labelledby="dialog-title" @click="e=>{if(e.target===dialog)dialog.close()}">
<h2 id="dialog-title">
{{ '還有 ' + (questions.length-done) + ' 題等你探索' }}
</h2>
<p>
要回去完成，還是現在交卷？
<br>
沒有作答的題目不會得分。
</p>
<div class="dialog-actions">
<button autofocus @click="dialog.close()">
繼續作答
</button>
<button class="primary" @click="finish">
仍要交卷
</button>
</div>
</dialog>
<dialog ref="resetDialog" aria-labelledby="reset-title">
<h2 id="reset-title">要回到前置設定嗎？</h2>
<p>{{ challenge?'目前的闖關進度和鑰匙會保留，下次可以繼續。':'返回會清除這份練習的作答與成績。' }}</p>
<div class="dialog-actions">
<button autofocus @click="resetDialog.close()">{{ challenge?'繼續闖關':'保留目前試卷' }}</button>
<button class="primary" @click="leaveQuiz">確認返回</button>
</div>
</dialog>
<dialog ref="clearDialog" aria-labelledby="clear-title">
<h2 id="clear-title">要清除闖關存檔嗎？</h2>
<p>這會刪除本次闖關的作答、進度與鑰匙，無法復原。</p>
<div class="dialog-actions">
<button autofocus @click="clearDialog.close()">取消清除</button>
<button class="primary" @click="clearChallenge">確認清除</button>
</div>
</dialog>
 </div>
</template>
