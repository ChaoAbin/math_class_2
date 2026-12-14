import {defineComponent,h} from 'vue';
import {annotate} from './zhuyin.js';

// CSS-generated glyphs inside aria-hidden rt keep copied text and accessible
// control names in Chinese only; each syllable remains available in data-reading.
export default defineComponent({
 name:'ZhuyinText',
 props:{text:{type:[String,Number],default:''}},
 setup(props){return()=>h('span',{class:'zh-text','aria-label':String(props.text)},annotate(props.text).map(({char,reading})=>{
  if(!reading)return char;
  const tone=reading.match(/[˙ˊˇˋ]/)?.[0]||'';
  return h('ruby',{class:'zh-char'},[
   h('span',{class:'zh-base'},char),
   h('rt',{'aria-hidden':'true','data-reading':reading,class:{'zh-neutral':tone==='˙'}},[
    h('span',{class:'zh-symbols'},[...reading.replace(/[˙ˊˇˋ]/g,'')].map(symbol=>h('span',{class:'zh-symbol','data-symbol':symbol}))),
    tone?h('span',{class:'zh-tone','data-symbol':tone}):null
   ])
  ]);
 }));}
});
