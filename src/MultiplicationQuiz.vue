<script setup>
import {computed,nextTick,ref} from 'vue';
import {multiplicationQuestions as questions} from './data/multiplication.js';
import DraftCanvas from './DraftCanvas.vue';
import {withBpmfVariants} from './zhuyin.js';

const started=ref(false),submitted=ref(false),responses=ref({});
const attempt=ref(0);
const heading=ref(null),result=ref(null);
const answered=q=>q.choices?Boolean(responses.value[q.id]):q.fields.every(([label])=>Number.isInteger(responses.value[q.id]?.[label]));
const correct=q=>q.choices?responses.value[q.id]===q.answer:q.fields.every(([label,value])=>responses.value[q.id]?.[label]===value);
const complete=computed(()=>questions.every(answered));
const score=computed(()=>questions.filter(correct).length);
async function start(){
  responses.value=Object.fromEntries(questions.map(q=>[q.id,q.choices?'':{}]));
  attempt.value++;
  submitted.value=false;
  started.value=true;
  await nextTick();
  heading.value?.focus();
}
async function submit(){
  if(!complete.value||submitted.value)return;
  submitted.value=true;
  await nextTick();
  result.value?.focus();
}
</script>

<template>
  <main class="multiply-page">
    <p class="kicker">國小二年級 · 乘法試作</p>
    <h1 ref="heading" tabindex="-1">1～9 的乘法</h1>
    <template v-if="!started">
      <p>這份試卷有 {{ questions.length }} 道示範題：選擇、填空、計算、乘法圓盤和生活應用。完成後可以看解說。</p>
      <button class="primary" type="button" @click="start">開始乘法試作</button>
    </template>
    <form v-else @submit.prevent="submit">
      <p v-if="submitted" ref="result" class="score" role="status" tabindex="-1">答對 {{ score }} / {{ questions.length }} 題</p>
      <article v-for="(q,index) in questions" :key="q.id" class="exercise">
        <p class="kind">第 {{ index+1 }} 題 · {{ q.label }}</p>
        <h2 :id="`prompt-${q.id}`" class="bpmf-prompt" :aria-label="q.prompt">{{ withBpmfVariants(q.prompt) }}</h2>
        <DraftCanvas :key="attempt" :label="`第 ${index+1} 題算式草稿`" :locked="submitted" />
        <fieldset :aria-labelledby="`prompt-${q.id}`" :disabled="submitted" :class="['answers',q.id]">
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
      <button v-else class="primary" type="button" @click="start">重做這份試卷</button>
    </form>
  </main>
</template>

<style scoped>
.multiply-page{width:min(100% - 32px,850px);margin-inline:auto;padding:18px 0 56px}
.multiply-page h1{margin:0;font-size:clamp(1.9rem,6vw,3rem)}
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
