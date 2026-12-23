<script setup>
import {onBeforeUnmount,onMounted,ref,watch} from 'vue';
import Atrament,{MODE_DISABLED,MODE_DRAW,MODE_ERASE} from 'atrament';

const props=defineProps({label:{type:String,required:true},locked:Boolean});
const canvas=ref(null),tool=ref('pen');
const eraserDiameter=26;
const cursor=ref(null);
let board;

// Disable pointer smoothing so the stroke and eraser preview share the contact point.
class DirectAtrament extends Atrament{
  getSmoothingFactor(){return 0;}
}
function syncTool(){
  if(!board)return;
  board.mode=props.locked?MODE_DISABLED:tool.value==='eraser'?MODE_ERASE:MODE_DRAW;
  board.weight=tool.value==='eraser'?eraserDiameter:3;
  if(props.locked)cursor.value=null;
}
onMounted(()=>{
  board=new DirectAtrament(canvas.value,{
    color:'#24364b',adaptiveStroke:false,pressureLow:1,pressureHigh:1,
  });
  // Let the component stylesheet restore scrolling on the locked canvas.
  canvas.value.style.removeProperty('touch-action');
  syncTool();
});
watch([tool,()=>props.locked],syncTool,{flush:'sync'});
onBeforeUnmount(()=>board?.destroy());

function track(event){
  if(props.locked||!event.isPrimary)return;
  const el=canvas.value;
  const u=event.offsetX/el.offsetWidth,v=event.offsetY/el.offsetHeight;
  cursor.value=u>=0&&v>=0&&u<1&&v<1?{u,v}:null;
}
function finish(event){
  if(event.isPrimary&&(event.pointerType==='touch'||event.type==='pointercancel'))cursor.value=null;
}
</script>

<template>
  <div class="draft" role="group" :aria-label="label">
    <p class="caption">{{ label }}（選填，不計分）</p>
    <div class="tools">
      <button type="button" :aria-pressed="tool==='pen'" :disabled="locked" @click="tool='pen'">畫筆</button>
      <button type="button" :aria-pressed="tool==='eraser'" :disabled="locked" @click="tool='eraser'">橡皮擦</button>
    </div>
    <div class="surface">
    <canvas ref="canvas" width="1600" height="640" :class="{locked}"
      @pointerenter="track" @pointerleave="cursor=null"
      :aria-label="`${label}手寫區`" role="img" @pointerdown="track" @pointermove="track"
      @pointerup="finish" @pointercancel="finish">
      這個瀏覽器不支援手寫草稿，仍可在下方作答。
    </canvas>
    <span v-if="cursor&&!locked" class="tool-cursor" aria-hidden="true"
      :style="{left:`${cursor.u*100}%`,top:`${cursor.v*100}%`}">
      <svg v-if="tool==='pen'" data-testid="pen-cursor" class="pen-icon" width="24" height="24" viewBox="0 0 24 24">
        <path d="M1 23l2-7L17 2a3 3 0 0 1 4 4L7 20Z" fill="#245e52" stroke="white" stroke-width="1.5" />
        <path d="m4 16 4 4M15 4l4 4" stroke="white" stroke-width="1.5" />
      </svg>
      <template v-else>
        <span data-testid="eraser-range" class="eraser-range" :style="{width:`${eraserDiameter}px`,height:`${eraserDiameter}px`}" />
        <svg data-testid="eraser-cursor" class="eraser-icon" width="21" height="21" viewBox="0 0 24 24">
          <path d="m3 14 9-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-7 8H8Z" fill="#f3a2a8" stroke="#24364b" stroke-width="2" />
          <path d="m7 10 9 8" stroke="#24364b" stroke-width="2" />
        </svg>
      </template>
    </span>
    </div>
  </div>
</template>

<style scoped>
.draft{display:grid;gap:8px;margin-bottom:16px;min-width:0}
.caption{font-weight:700}
.tools{display:flex;flex-wrap:wrap;gap:8px}
.tools button{min-height:48px;padding:6px 14px}
.tools button[aria-pressed=true]{background:#deeee6;border-color:#578472;color:#184b40}
canvas{display:block;width:100%;height:auto;touch-action:none;cursor:none;background:repeating-linear-gradient(white 0 27px,#e6ede9 27px 28px)}
.surface{position:relative;outline:1px solid #8ba49a;border-radius:10px;overflow:hidden}
.tool-cursor{position:absolute;z-index:1;width:0;height:0;pointer-events:none}
.pen-icon,.eraser-icon,.eraser-range{position:absolute;display:block}
.pen-icon{left:0;top:0;transform:translate(-1px,-23px);filter:drop-shadow(0 1px 1px #24364b)}
.eraser-icon{left:9px;bottom:8px;filter:drop-shadow(0 0 1px white)}
.eraser-range{transform:translate(-50%,-50%);box-sizing:border-box;border:2px solid #24364b;border-radius:50%;background:#2885d62b;box-shadow:0 0 0 2px white}
canvas.locked{touch-action:auto;cursor:auto}
</style>
