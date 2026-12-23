<script setup>
import {computed,defineAsyncComponent,nextTick,ref,watch} from 'vue';
import {multiplicationQuestions as samples,multiplicationBank,multiplicationTables,multiplicationTypes} from './data/multiplication.js';
import {allocate,makePaper,scorePoints,formatScore} from './quiz.js';
import {stageSizes} from './challengeSave.js';
import DraftCanvas from './DraftCanvas.vue';
import {withBpmfVariants} from './zhuyin.js';

const QuestEffects=defineAsyncComponent(()=>import('./QuestEffects.vue'));
const saveKey='math-class-2:multiplication-challenge:v1';
const tables=ref([...multiplicationTables]),enabled=ref(multiplicationTypes.map(()=>true));
const weights=ref(multiplicationTypes.map(()=>1)),total=ref(20);
const bank=computed(()=>multiplicationBank.filter(q=>tables.value.includes(q.base)));
const effective=computed(()=>weights.value.map((weight,i)=>enabled.value[i]?Number(weight):0));
const quotas=computed(()=>{try{return allocate(effective.value,Number(total.value));}catch{return null;}});
const valid=computed(()=>Boolean(quotas.value?.every(n=>n<=tables.value.length*9)));
const paper=ref([]),challenge=ref(false),sample=ref(false),stage=ref(1),earned=ref(0),claimed=ref(0),opened=ref(false);
const saved=ref(null),storageError=ref('');
const sizes=computed(()=>stageSizes(paper.value.length));
const stageItems=(items,current)=>{
  const lengths=stageSizes(items.length);
  const offset=lengths.slice(0,current-1).reduce((sum,n)=>sum+n,0);
  return items.slice(offset,offset+lengths[current-1]);
};
const questions=computed(()=>challenge.value?stageItems(paper.value,stage.value):paper.value);
const rewardVisible=computed(()=>challenge.value&&submitted.value&&earned.value===stage.value);

const started=ref(false),submitted=ref(false),responses=ref({});
const attempt=ref(0);
const heading=ref(null),result=ref(null),rewardHeading=ref(null),resetDialog=ref(null),clearDialog=ref(null);
const answered=q=>q.choices?Boolean(responses.value[q.id]):q.fields.every(([label])=>Number.isInteger(responses.value[q.id]?.[label]));
const correct=q=>q.choices?responses.value[q.id]===q.answer:q.fields.every(([label,value])=>responses.value[q.id]?.[label]===value);
const complete=computed(()=>questions.value.every(answered));
const score=computed(()=>questions.value.filter(correct).length);
const cents=computed(()=>scorePoints(questions.value.length,questions.value.map(correct)));
async function retry(){
  responses.value=Object.fromEntries(questions.value.map(q=>[q.id,q.choices?'':{}]));
  attempt.value++;
  submitted.value=false;
  await nextTick();
  heading.value?.focus();
}
function start(mode){
  if(mode!=='sample'&&!valid.value||mode==='challenge'&&saved.value)return;
  sample.value=mode==='sample';
  challenge.value=mode==='challenge';
  stage.value=1;earned.value=0;claimed.value=0;opened.value=false;
  paper.value=sample.value?samples:makePaper(bank.value,effective.value,Math.random,Number(total.value),multiplicationTypes);
  started.value=true;
  retry();
}
async function submit(){
  if(!complete.value||submitted.value)return;
  submitted.value=true;
  if(challenge.value&&cents.value>=8000)earned.value=stage.value;
  await nextTick();
  (rewardVisible.value?rewardHeading.value:result.value)?.focus();
}
function nextStage(){
  if(claimed.value!==stage.value||stage.value>=sizes.value.length)return;
  stage.value++;
  retry();
}
function persist(){
  const raw=JSON.stringify({version:1,ids:paper.value.map(q=>q.id),tables:tables.value,enabled:enabled.value,weights:weights.value,
    stage:stage.value,earned:earned.value,claimed:claimed.value,opened:opened.value,submitted:submitted.value,responses:responses.value});
  saved.value=JSON.parse(raw);
  try{localStorage.setItem(saveKey,raw);storageError.value='';}
  catch{storageError.value='無法儲存闖關進度，重新整理可能會失去進度。';}
}
function resume(){
  const data=saved.value;
  const byId=new Map(multiplicationBank.map(q=>[q.id,q]));
  const items=data.ids.map(id=>byId.get(id));
  const count=stageSizes(items.length).length;
  if(data.version!==1||!count||items.length>100||new Set(data.ids).size!==items.length||items.some(q=>!q)||
    !Array.isArray(data.tables)||!data.tables.length||new Set(data.tables).size!==data.tables.length||data.tables.some(n=>!multiplicationTables.includes(n))||
    !Array.isArray(data.enabled)||data.enabled.length!==multiplicationTypes.length||data.enabled.some(v=>typeof v!=='boolean')||
    !Array.isArray(data.weights)||data.weights.length!==multiplicationTypes.length||data.weights.some(w=>!Number.isFinite(Number(w))||Number(w)<0)||
    !Number.isInteger(data.stage)||data.stage<1||data.stage>count||![data.stage-1,data.stage].includes(data.earned)||
    ![data.stage-1,data.earned].includes(data.claimed)||typeof data.opened!=='boolean'||(data.opened&&data.claimed!==count)||
    typeof data.submitted!=='boolean'||(data.earned===data.stage&&!data.submitted))throw new Error('無效的闖關進度');
  const active=stageItems(items,data.stage);
  if(!data.responses||Object.keys(data.responses).length!==active.length||active.some(q=>{
    const value=data.responses[q.id];
    return q.choices?value!==''&&!q.choices.includes(value):!value||typeof value!=='object'||Array.isArray(value)||
      Object.entries(value).some(([label,n])=>!q.fields.some(([field])=>field===label)||(n!==''&&!Number.isInteger(n)));
  }))throw new Error('無效的作答資料');
  tables.value=[...data.tables];enabled.value=[...data.enabled];weights.value=[...data.weights];total.value=items.length;
  paper.value=items;stage.value=data.stage;earned.value=data.earned;claimed.value=data.claimed;opened.value=data.opened;
  responses.value=JSON.parse(JSON.stringify(data.responses));submitted.value=data.submitted;
  sample.value=false;challenge.value=true;started.value=true;
}
function leave(){
  if(challenge.value)persist();
  started.value=false;challenge.value=false;resetDialog.value.close();
  nextTick(()=>heading.value?.focus());
}
function clearSave(){
  try{localStorage.removeItem(saveKey);saved.value=null;storageError.value='';}
  catch{storageError.value='無法清除闖關存檔，請檢查瀏覽器設定。';}
  clearDialog.value.close();
}
try{
  saved.value=JSON.parse(localStorage.getItem(saveKey));
  if(saved.value)resume();
}catch{saved.value=null;}
watch([challenge,paper,stage,earned,claimed,opened,responses,submitted],()=>{if(challenge.value)persist();},{deep:true});
</script>

<template>
  <main class="multiply-page">
    <p class="kicker">國小二年級 · 乘法練習</p>
    <h1 ref="heading" tabindex="-1">1～9 的乘法</h1>
    <p v-if="storageError" role="alert">{{ storageError }}</p>
    <section v-if="!started" class="paper-setup" aria-labelledby="multiply-setup">
      <h2 id="multiply-setup">我的出題配方</h2>
      <p>可單選或多選乘法表。選好題型和比例後，自由練習與闖關都使用同一份設定。</p>
      <fieldset class="table-picker">
        <legend>乘法表（被乘數）</legend>
        <div class="multiply-actions">
          <button class="secondary" type="button" @click="tables=[...multiplicationTables]">全選</button>
          <button class="secondary" type="button" @click="tables=[]">取消全選</button>
        </div>
        <div class="table-options">
          <label v-for="n in multiplicationTables" :key="n"><input v-model="tables" type="checkbox" :value="n">{{ n }} 的乘法</label>
        </div>
      </fieldset>
      <label class="total-control">總題數 <input v-model="total" type="number" min="1" max="100" step="1" aria-label="總題數"></label>
      <div class="category-grid">
        <div v-for="([id,label],i) in multiplicationTypes" :key="id" class="category-row">
          <label class="category-toggle"><input v-model="enabled[i]" type="checkbox">{{ label }}</label>
          <label>比例 <input v-model="weights[i]" type="number" min="0" :disabled="!enabled[i]" :aria-label="`${label}比例`"></label>
          <strong>{{ quotas?.[i]??0 }} 題</strong>
        </div>
      </div>
      <p v-if="!tables.length" role="alert">請至少選一個乘法表。</p>
      <p v-else-if="!quotas" role="alert">請設定 1～100 題，並至少啟用一個正數比例。</p>
      <p v-else-if="!valid" role="alert">目前每種題型最多可出 {{ tables.length*9 }} 題，請減少題數、調整比例或多選乘法表。</p>
      <p>闖關最多分五關。每關滿 80 分可領一把鑰匙，集滿就能打開寶箱。</p>
      <div class="multiply-actions">
        <template v-if="saved">
          <button class="primary" type="button" @click="resume">繼續上次闖關</button>
          <button class="secondary" type="button" @click="clearDialog.showModal()">清除闖關存檔</button>
        </template>
        <button v-else class="primary" type="button" :disabled="!valid" @click="start('challenge')">開始聖誕闖關</button>
        <button class="secondary" type="button" :disabled="!valid" @click="start('practice')">開始自由練習</button>
        <button class="secondary" type="button" @click="start('sample')">開始乘法試作</button>
      </div>
      <p v-if="saved">若要用新配方開始闖關，請先清除原有存檔。</p>
      <dialog ref="clearDialog" aria-labelledby="multiply-clear-title">
        <h2 id="multiply-clear-title">清除乘法闖關存檔？</h2>
        <p>這不會影響「時與分」的闖關進度。</p>
        <div class="multiply-actions">
          <button class="secondary" type="button" @click="clearDialog.close()">取消</button>
          <button class="primary" type="button" @click="clearSave">確認清除</button>
        </div>
      </dialog>
    </section>
    <template v-else>
      <div class="multiply-actions"><button class="secondary" type="button" @click="resetDialog.showModal()">回到前置設定</button></div>
      <dialog ref="resetDialog" aria-labelledby="multiply-reset-title">
        <h2 id="multiply-reset-title">回到前置設定？</h2>
        <p>{{ challenge?'這次闖關進度會保留。':'這份試卷的作答不會保留。' }}</p>
        <div class="multiply-actions">
          <button class="secondary" type="button" @click="resetDialog.close()">繼續作答</button>
          <button class="primary" type="button" @click="leave">確認返回</button>
        </div>
      </dialog>
      <p v-if="challenge" class="kind">第 {{ stage }} / {{ sizes.length }} 關 · 已領取 {{ claimed }} 把鑰匙</p>
      <section v-if="challenge" v-show="rewardVisible" aria-labelledby="multiply-reward-title">
        <h2 id="multiply-reward-title" ref="rewardHeading" tabindex="-1">第 {{ stage }} 關通過！</h2>
        <QuestEffects embedded award-label="乘法小達人" :earned="earned" :key-total="sizes.length" :initial-count="claimed" :initial-opened="opened" @claimed="claimed=$event" @opened="opened=true" />
        <button v-if="stage<sizes.length" class="primary" type="button" :disabled="claimed!==stage" @click="nextStage">前往下一關</button>
      </section>
    <form @submit.prevent="submit">
      <p v-if="submitted" ref="result" class="score" role="status" tabindex="-1">答對 {{ score }} / {{ questions.length }} 題<template v-if="!sample">，得分 {{ formatScore(cents) }} / 100 分</template></p>
      <p v-if="challenge&&submitted&&!rewardVisible">本關未滿 80 分。看看解說，再試一次！</p>
      <article v-for="(q,index) in questions" :key="q.id" class="exercise">
        <p class="kind">第 {{ index+1 }} 題 · {{ q.label }}</p>
        <h2 :id="`prompt-${q.id}`" class="bpmf-prompt" :aria-label="q.prompt">{{ withBpmfVariants(q.prompt) }}</h2>
        <DraftCanvas :key="attempt" :label="`第 ${index+1} 題算式草稿`" :locked="submitted" />
        <fieldset :aria-labelledby="`prompt-${q.id}`" :disabled="submitted" :class="['answers',q.category||q.id]">
          <template v-if="q.choices">
            <label v-for="choice in q.choices" :key="choice" class="choice-option">
              <input v-model="responses[q.id]" type="radio" :name="q.id" :value="choice" required>{{ choice }}
            </label>
          </template>
          <template v-else-if="q.factors">
            <span class="center" :aria-label="`圓心 ${q.base}`">{{ q.base }}</span>
            <label v-for="([label],i) in q.fields" :key="label" class="spoke">
              <span>× {{ q.factors[i] }}</span>
              <input v-model.number="responses[q.id][label]" :aria-label="label" type="number" inputmode="numeric" min="0" step="1" required>
            </label>
          </template>
          <template v-else>
            <div v-for="([label],i) in q.fields" :key="label" class="equation-field">
              <span v-if="i" aria-hidden="true">{{ i===1 ? '×' : '＝' }}</span>
              <label>{{ label }}<input v-model.number="responses[q.id][label]" type="number" inputmode="numeric" min="0" step="1" required></label>
            </div>
            <span v-if="q.unit">{{ q.unit }}</span>
          </template>
        </fieldset>
        <p v-if="submitted" class="feedback"><strong>{{ correct(q) ? '答對了！' : '再想一想。' }}</strong> {{ q.explanation }}</p>
      </article>
      <button v-if="!submitted" class="primary" type="submit">交卷看結果</button>
      <button v-else-if="!rewardVisible" class="primary" type="button" @click="retry">{{ challenge?'重試這一關':'重做這份試卷' }}</button>
    </form>
    </template>
  </main>
</template>

<style scoped>
.multiply-page{width:min(100% - 32px,850px);margin-inline:auto;padding:18px 0 56px}
.multiply-page h1{margin:0;font-size:clamp(1.9rem,6vw,3rem)}
.table-picker{margin:0 0 16px;padding:12px;border:1px solid #bfcfc7;border-radius:12px}
.table-options,.multiply-actions{display:flex;flex-wrap:wrap;gap:8px 12px;margin-block:8px}
.table-options label{display:flex;align-items:center;gap:6px;min-height:44px;padding-inline:8px}
.kicker,.kind{color:#245e52;font-weight:700;margin:0}
.exercise{padding:clamp(14px,4vw,30px);margin:18px 0;border:1px solid #dce3dd;border-radius:20px;background:#fffefa}
.exercise h2{font-size:clamp(1.2rem,3vw,1.55rem);margin:.4em 0 .8em}
.answers{display:flex;flex-wrap:wrap;gap:10px;align-items:center;border:0;padding:0;margin:0}
.choice-option{display:flex;gap:8px;align-items:center;min-height:48px;padding:4px 14px;border:1px solid #bfcfc7;border-radius:12px;cursor:pointer}
.answers input[type=number]{display:block;width:4.2rem;min-height:46px;padding:4px 6px;border:1px solid #8ba49a;border-radius:8px;color:inherit;background:white;text-align:center}
.equation-field{display:flex;align-items:end;gap:8px}.equation-field>span{padding-bottom:8px}
.answers.wheel{position:relative;isolation:isolate;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:min(100%,300px);aspect-ratio:1;gap:0;margin-inline:auto;justify-items:center}
.wheel::before{content:'';position:absolute;inset:0;border:2px solid #e7c583;border-radius:50%;background:#fff4db;z-index:-1}
.center{grid-area:2/2;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#f5d69b;font-size:1.5rem;font-weight:700}
.spoke{display:grid;justify-items:center;line-height:1.4}
.spoke:nth-of-type(1){grid-area:1/2}.spoke:nth-of-type(2){grid-area:2/3}.spoke:nth-of-type(3){grid-area:3/2}.spoke:nth-of-type(4){grid-area:2/1}
.score,.feedback{padding:12px 16px;border-radius:12px;background:#e4f1ec}.score{font-size:1.3rem;font-weight:700}
</style>
