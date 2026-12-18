import {createApp} from 'vue';
import App from './App.vue';
import './style.css';
import './zhuyin.css';
if(new URLSearchParams(window.location.search).has('effects')){
  import('./QuestEffects.vue').then(({default:QuestEffects})=>createApp(QuestEffects).mount('#app'));
}else{
  createApp(App).mount('#app');
}
