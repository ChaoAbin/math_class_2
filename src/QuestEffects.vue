<script setup>
import {ref,onUnmounted} from 'vue';
import clock from './assets/quest/clock.webp';
import closed from './assets/quest/closed.webp';
import opened from './assets/quest/open.webp';
import board from './assets/quest/board.webp';
import key from './assets/quest/key.webp';

const props=defineProps({embedded:Boolean,earned:{type:Number,default:0},keyTotal:{type:Number,default:5},initialCount:{type:Number,default:0},initialOpened:Boolean,awardLabel:{type:String,default:'時間小達人'}});
const emit=defineEmits(['claimed','opened']);
const count=ref(props.initialCount), landing=ref(0), phase=ref(props.initialOpened?'opened':'idle'), muted=ref(false);
let timer, audio, bus;
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sequence={
  key:[[0,880,.16],[.08,1318,.25],[.64,620,.07]],
  treasure:[
    [0,130.81,.48],[0,523.25,.22],[.10,659.25,.23],[.20,783.99,.26],[.31,1046.5,.34],
    [.44,1174.66,.28],[.56,1318.51,.38],[.72,130.81,1.1],[.72,261.63,.95],
    [.72,523.25,.92],[.72,659.25,.9],[.72,783.99,1],[.72,1567.98,.75],
    [.92,2093,.47],[1.07,2637.02,.53],[1.21,3135.96,.56],
  ],
};
function sound(kind,delay=0){
  if(muted.value||!window.AudioContext)return;
  try{
    if(!audio){audio=new AudioContext();bus=audio.createGain();bus.gain.value=.7;bus.connect(audio.destination);}
    audio.resume().catch(()=>{});
    for(const [offset,freq,length] of sequence[kind]){
      const start=audio.currentTime+delay+offset, tone=audio.createOscillator(), gain=audio.createGain();
      tone.type=kind==='treasure'&&freq<1050?'triangle':'sine';tone.frequency.value=freq;
      gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(kind==='treasure'?.085:.16,start+.015);
      gain.gain.exponentialRampToValueAtTime(.001,start+length);
      tone.connect(gain);gain.connect(bus);tone.start(start);tone.stop(start+length);
      tone.onended=()=>{tone.disconnect();gain.disconnect();};
    }
  }catch{/* Sound is optional. */}
}
function toggleMute(){muted.value=!muted.value;if(bus)bus.gain.value=muted.value?0:.7;}
function collect(){
  if(phase.value!=='idle'||count.value===props.keyTotal||(props.embedded&&count.value>=props.earned))return;
  landing.value=count.value+1;phase.value='collect';sound('key');
  const finish=()=>{count.value=landing.value;phase.value='idle';emit('claimed',count.value);};
  if(reduced())finish();else timer=setTimeout(finish,680);
}
function open(){
  if(phase.value!=='idle'||count.value!==props.keyTotal)return;
  const duration=reduced()?0:480;
  phase.value='unlock';sound('treasure',duration/1000);
  const finish=()=>{phase.value='opened';emit('opened');};
  if(duration)timer=setTimeout(finish,duration);else finish();
}
function reset(){clearTimeout(timer);count.value=0;phase.value='idle';if(audio){audio.close().catch(()=>{});audio=null;bus=null;}}
onUnmounted(reset);
</script>

<template>
  <component :is="embedded?'section':'main'" class="quest-preview">
    <div class="quest-top"><a v-if="!embedded" href="./">← 回到時間小學堂</a><button type="button" :aria-pressed="muted" @click="toggleMute">靜音</button></div>
    <img :src="clock" class="quest-clock" alt="">
    <p class="quest-kicker">{{ embedded?'聖誕任務 · 我的寶箱':'聖誕任務 · 動畫試玩' }}</p>
    <h1 v-if="!embedded">聖誕寶箱特效預覽</h1>
    <p v-if="!embedded" class="quest-help">模擬過關領取鑰匙，集滿五把就能打開寶箱。</p>
    <div class="quest-stage" :class="phase">
      <div class="quest-chamber" aria-hidden="true">
        <div v-if="phase==='opened'" class="quest-open-lock">
          <div class="quest-halo"></div>
          <div class="quest-rays"></div>
          <div class="quest-ring"></div>
        </div>
        <img class="quest-chest" :class="{'quest-hidden':phase==='opened'}" :src="closed" alt="">
        <img class="quest-chest" :class="{'quest-hidden':phase!=='opened','quest-reveal':phase==='opened'}" :src="opened" alt="">
        <div v-if="phase==='unlock'" class="quest-lock-overlay"><span class="quest-lock-spark">✦</span><span class="quest-seam"></span></div>
        <div v-if="phase==='opened'" class="quest-stars quest-open-lock">
          <span v-for="n in 32" :key="n" :style="{'--angle':n*137.5+'deg','--distance':(45+n%6*15)+'px','--delay':(n>19?380:0)+n%5*38+'ms','--spark-color':['#fff7cd','#ffd35c','#ffad38','#fff'][n%4]}">✦</span>
        </div>
      </div>
      <div class="quest-board" aria-hidden="true">
        <img :src="board" alt="">
        <div class="quest-slots">
          <div v-for="n in keyTotal" :key="n"><img v-if="n<=count" :src="key" alt=""></div>
        </div>
        <div v-if="phase==='collect'" class="quest-flying" :style="{'--destination':(15+(landing-1)*17.5)+'%'}"><img :src="key" alt=""><span>✦</span><span>✧</span></div>
      </div>
    </div>
    <p class="quest-progress" role="status">鑰匙 {{ count }} / {{ keyTotal }}<span v-if="phase==='opened'"> · 寶箱已開啟</span></p>
    <strong v-if="phase==='opened'" class="quest-award">{{ awardLabel }}</strong>
    <div class="quest-actions">
      <button type="button" :disabled="phase!=='idle'||count===keyTotal||(embedded&&count>=earned)" @click="collect">領取鑰匙</button>
      <button type="button" :disabled="phase!=='idle'||count!==keyTotal" @click="open">打開寶箱</button>
      <button v-if="!embedded" type="button" @click="reset">重設</button>
    </div>
  </component>
</template>

<style scoped>
.quest-preview{max-width:740px;margin:18px auto;padding:18px clamp(12px,4vw,32px) 28px;color:#fff2cc;background:radial-gradient(ellipse at 50% 46%,#346253,#122d28 70%);border:2px solid #97713c;border-radius:24px;text-align:center;box-shadow:0 12px 30px #122d2838}
.quest-top,.quest-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.quest-top{justify-content:space-between}.quest-top a{color:#fff2cc;padding:12px 0}.quest-actions{justify-content:center}
.quest-clock{width:clamp(96px,21vw,160px);display:block;margin:0 auto}.quest-kicker{margin:0;color:#ffd988;letter-spacing:.15em}.quest-preview h1{color:inherit;margin:.18em 0;font-size:clamp(1.55rem,5vw,2.5rem)}.quest-help{margin:0;color:#f3e1b8}
.quest-stage{position:relative;isolation:isolate;width:min(100%,390px);margin:0 auto}.quest-chamber{position:relative;height:clamp(170px,46vw,245px);isolation:isolate}.quest-chest{position:absolute;width:66%;height:auto;display:block;bottom:5%;left:17%;filter:drop-shadow(0 9px 10px #0008)}.quest-hidden{visibility:hidden}.quest-reveal{animation:quest-pop .55s ease-out both;transform-origin:50% 95%}
/* Slot centers measured on the artwork: x=15% + 17.5% per slot, y=53.8%. */
.quest-board{position:relative;--slot-y:53.8%}.quest-board>img{display:block;width:100%}.quest-slots{position:absolute;inset:var(--slot-y) 6.25% auto;display:grid;grid-template-columns:repeat(5,1fr)}.quest-slots>div{position:relative}.quest-slots img{position:absolute;display:block;left:50%;width:55%;transform:translate(-50%,-50%);filter:drop-shadow(0 0 5px #ffc75f)}
.quest-flying{position:absolute;z-index:3;width:9.625%;animation:quest-fly .68s ease-in-out both;filter:drop-shadow(0 0 14px #ffd071)}.quest-flying img{display:block;width:100%}.quest-flying span{position:absolute;top:5%;left:100%;font-size:.85rem;color:#fff4a7;animation:quest-trail .68s both}.quest-flying span+span{top:55%;left:-15%}
.quest-lock-overlay{position:absolute;z-index:2;width:66%;left:17%;bottom:5%;aspect-ratio:1432/1101;pointer-events:none}.quest-lock-spark{position:absolute;left:50%;top:62%;color:#fff8b7;text-shadow:0 0 12px #ffd34d;animation:quest-lock-flash .48s both}.quest-seam{position:absolute;inset:52% 10% 29%;background:radial-gradient(ellipse closest-side,#fff8bb 0%,#ffd250aa 35%,transparent 95%);animation:quest-shine .48s ease-in both}
.quest-rays{position:absolute;inset:-13% 0 -8%;background:repeating-conic-gradient(from -8deg,#ffc54580 0deg 9deg,transparent 14deg 29deg);mask-image:radial-gradient(ellipse,#000 8%,transparent 67%);animation:quest-pop .75s ease-out both}.quest-stars{position:absolute;inset:0;pointer-events:none}.quest-stars span{position:absolute;left:50%;top:62%;color:#fff4a0;text-shadow:0 0 12px #ffb326;font-size:1.2rem;animation:quest-star 1.2s ease-out var(--delay) both}
.quest-progress{margin:8px 0;color:#fff2cc;font-weight:700}.quest-award{display:block;margin:0 auto 12px;color:#ffdd7e;font-size:1.5rem;animation:quest-pop .5s ease-out both}.quest-preview button{min-height:48px;padding:8px 13px;border-radius:12px;border:1px solid #c89043;background:#ffe09a;color:#38260c;font-weight:700;cursor:pointer}.quest-preview button[aria-pressed='true']{background:#cfecdc}.quest-preview button:disabled{opacity:.55;cursor:default}
@keyframes quest-fly{0%{left:50%;top:-85%;transform:translate(-50%,-50%) scale(.8);opacity:0}30%,50%{left:50%;top:-85%;transform:translate(-50%,-50%) scale(2.4);opacity:1}100%{left:var(--destination);top:var(--slot-y);transform:translate(-50%,-50%) scale(1);opacity:1}}
@keyframes quest-trail{0%,65%{opacity:1}100%{opacity:0}}
@keyframes quest-lock-flash{0%,65%,100%{opacity:0;transform:translate(-50%,-50%) scale(.4)}32%{opacity:1;transform:translate(-50%,-50%) scale(1.5)}}
@keyframes quest-pop{from{opacity:.2;transform:scale(.86)}to{opacity:1;transform:scale(1)}}
@keyframes quest-shine{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1.5)}}
@keyframes quest-star{0%{opacity:0;transform:rotate(var(--angle))}22%{opacity:1}100%{opacity:0;transform:rotate(var(--angle)) translateY(calc(-1 * var(--distance))) rotate(70deg)}}
.quest-halo{position:absolute;inset:-16% 4% -8%;background:radial-gradient(ellipse at 50% 55%,#ffedaa 0%,#ffba4e99 27%,#e88b323c 48%,transparent 70%);animation:quest-halo 1.6s ease-out both}
.quest-rays{background:repeating-conic-gradient(from -8deg at 50% 53%,#ffcf5890 0deg 6deg,transparent 13deg 27deg);animation:quest-crown 2.2s ease-out both}
.quest-ring{position:absolute;left:50%;top:55%;width:58%;aspect-ratio:1;border:2px solid #ffdf8a;border-radius:50%;box-shadow:0 0 16px #ffb849,inset 0 0 10px #ffb849;animation:quest-ring 1s ease-out both}
.quest-stars span{color:var(--spark-color);animation-duration:1.45s}.quest-stars span:nth-child(3n){font-size:.8rem}.quest-stars span:nth-child(7n){font-size:1.65rem}
.quest-award{width:fit-content;padding:5px 18px;border:1px solid #eac575;border-radius:999px;background:#67461e;box-shadow:0 0 18px #ffc85855;animation:quest-pop .55s .56s ease-out both}
@keyframes quest-halo{0%{opacity:.15;transform:scale(.65)}28%{opacity:1;transform:scale(1.1)}100%{opacity:.73;transform:scale(1)}}
@keyframes quest-crown{0%{opacity:0;transform:rotate(-18deg) scale(.55)}28%{opacity:1}100%{opacity:.62;transform:rotate(8deg) scale(1)}}
@keyframes quest-ring{0%{opacity:.75;transform:translate(-50%,-50%) scale(.32)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.4)}}
/* The open artwork has a different aspect ratio and keyhole position. */
.quest-open-lock,.quest-stars.quest-open-lock{position:absolute;inset:auto auto 5% 17%;width:66%;aspect-ratio:840/781;--lock-x:49.9%;--lock-y:70.9%;pointer-events:none}
.quest-open-lock :is(.quest-halo,.quest-rays){inset:auto;left:var(--lock-x);top:var(--lock-y);width:150%;height:155%;translate:-50% -50%;}
.quest-open-lock .quest-halo{background:radial-gradient(ellipse,#ffedaa 0%,#ffba4e99 27%,#e88b323c 48%,transparent 70%)}
.quest-open-lock .quest-rays{background:repeating-conic-gradient(from -8deg,#ffcf5890 0deg 6deg,transparent 13deg 27deg)}
.quest-open-lock .quest-ring{left:var(--lock-x);top:var(--lock-y);width:88%}
.quest-stars.quest-open-lock span{left:var(--lock-x);top:var(--lock-y);translate:-50% -50%}
@media(prefers-reduced-motion:reduce){.quest-preview *{animation:none!important}.quest-stars,.quest-ring{display:none}}
</style>
