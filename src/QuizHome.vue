<script setup>
defineProps({view:Object});
</script>

<template>
  <nav v-if="view" class="unit-nav" aria-label="單元導覽"><a href="?"><span aria-hidden="true">←</span><span>返回首頁</span></a></nav>
  <component :is="view" v-if="view" />
  <main v-else class="unit-home">
    <p class="unit-kicker">國小二年級 · 數學練習</p>
    <h1>選擇測驗單元</h1>
    <p>今天想練習哪一個單元？</p>
    <div class="unit-cards">
      <a class="unit-card time" href="?unit=time">
        <span class="unit-icon" aria-hidden="true">◷</span>
        <h2>時與分</h2>
        <p>看鐘面、讀時間，也可以挑戰時光寶箱。</p>
        <span class="unit-action">進入測驗 →</span>
      </a>
      <a class="unit-card multiplication" href="?unit=multiplication">
        <span class="unit-icon" aria-hidden="true">×</span>
        <h2>1～9 的乘法</h2>
        <p>自選乘法表與題型，開始自由練習或挑戰寶箱。</p>
        <span class="unit-action">進入測驗 →</span>
      </a>
    </div>
  </main>
</template>

<style scoped>
.unit-home,.unit-nav{width:min(100% - 32px,1000px);margin-inline:auto}
.unit-home{padding-block:clamp(32px,8vw,88px)}
.unit-nav a{min-height:44px;display:inline-flex;gap:.4em;align-items:center;color:#245e52;font-weight:700}
.unit-kicker{color:#245e52;font-weight:700;letter-spacing:.12em}
.unit-home h1{font-size:clamp(2rem,6vw,3.5rem);margin:0}
.unit-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:20px;margin-top:30px}
.unit-card{display:grid;justify-items:start;align-content:start;gap:10px;color:inherit;text-decoration:none;border-radius:24px;border:2px solid transparent;padding:clamp(20px,4vw,38px)}
.unit-card:is(:hover,:focus-visible){border-color:currentColor}
.unit-card h2,.unit-card p{margin:0}
.time{background:#e4f1ec}.multiplication{background:#fff0d5}
.unit-icon{font-size:2rem;line-height:1;display:grid;place-items:center;width:56px;height:56px;border-radius:16px;background:#fff}
.unit-action{font-weight:700;margin-top:8px}
</style>
