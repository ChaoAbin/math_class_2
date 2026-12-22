import {createApp} from 'vue';
import {defineAsyncComponent} from 'vue';
import QuizHome from './QuizHome.vue';
import './style.css';
import './zhuyin.css';
const params=new URLSearchParams(window.location.search);
const unit=params.get('unit');
if(params.has('effects')){
  import('./QuestEffects.vue').then(({default:QuestEffects})=>createApp(QuestEffects).mount('#app'));
}else{
  const view=unit==='time'?defineAsyncComponent(()=>import('./App.vue')):
    unit==='multiplication'?defineAsyncComponent(()=>import('./MultiplicationQuiz.vue')):null;
  createApp(QuizHome,{view}).mount('#app');
}
