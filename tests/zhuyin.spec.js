import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {annotate} from '../src/zhuyin.js';
import bank from '../src/data/questions.json' with {type:'json'};
import answers from '../src/data/answers.json' with {type:'json'};
const categories=['original','true-false','clock-fill','hand-concepts','elapsed-life'];
async function start(page){await page.getByRole('button',{name:'開始答題',exact:true}).click();}
async function coverage(page,selector='main'){
 if(selector!=='main') { await expect(page.locator(selector+' ruby')).toHaveCount(0); return; }
 const prompt=page.locator('main h2').first();
 expect(await prompt.locator('ruby').count()).toBeGreaterThan(0);
 await expect(page.locator('main ruby:not(h2 ruby)')).toHaveCount(0);
 const text=await prompt.textContent();
 expect(text).toBeTruthy();
 const readings=await prompt.locator('rt[data-reading]').count();
 expect(readings).toBe(annotate(text).filter(t=>t.reading).length);
}
test('only the question prompt is annotated, while controls stay plain',async({page})=>{
 await page.goto('/');await start(page);
 expect(await page.locator('main h2 ruby').count()).toBeGreaterThan(0);
 await expect(page.locator('header ruby, .intro ruby, .paper-setup ruby, .card-top ruby, fieldset ruby, .paging ruby, aside ruby, footer ruby, dialog ruby')).toHaveCount(0);
});

test('prompt-only annotation, accessible names and both dialogs',async({page})=>{
 await page.goto('/');await start(page);await coverage(page);
 const collisions=await page.locator('main h2 ruby').evaluateAll(nodes=>nodes.filter(node=>{const r=node.getBoundingClientRect(),rt=node.querySelector('rt').getBoundingClientRect();return rt.right>r.right+1}).length);expect(collisions).toBe(0);
 await expect(page.getByRole('heading',{name:'時與分小探險',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'回到前置設定',exact:true})).toHaveAccessibleName('回到前置設定');
 const ruby=page.locator('main h2 ruby').first();expect(await ruby.count()).toBeGreaterThan(0);
 await page.getByRole('button',{name:'完成作答'}).click();await coverage(page,'dialog[open]');await expect(page.getByRole('dialog')).toHaveAccessibleName(/還有 20 題等你探索/);await page.getByRole('button',{name:'仍要交卷'}).click();await coverage(page);await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await coverage(page,'dialog[open]');await page.getByRole('button',{name:'確認重新產生'}).click();
 for(const id of categories)await page.getByTestId(`enable-${id}`).uncheck();await coverage(page,'[role=alert]');
 expect((await page.locator('body').ariaSnapshot())).not.toMatch(/[ㄅ-ㄩ˙ˊˇˋ]/);
});
test('all 100 prompts render annotations while controls and explanations stay plain',async({page})=>{
 test.setTimeout(600000);const seen=new Set();
 async function allWidths(){for(const width of [375,600,768,1024]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}}
 for(const category of categories){
  await page.goto('/');for(const id of categories)await page.getByTestId(`enable-${id}`).setChecked(id===category);await start(page);
  for(let i=0;i<20;i++){
   const id=await page.locator('main').getAttribute('data-question-id');seen.add(id);const q=bank.find(q=>String(q.id)===id);
   await expect(page.locator('main h2')).toHaveText(q.prompt);await coverage(page,'main');await allWidths();
   if(q.fields){for(const [key,value] of Object.entries(answers[id].answer))await page.locator(`[data-field="${key}"]`).fill(String(value));}
   else await page.getByRole('radio',{name:answers[id].answer,exact:true}).check();
   if(i<19)await page.getByRole('button',{name:'下一題'}).click();
  }
  await page.getByRole('button',{name:'完成作答'}).click();await expect(page.locator('.score strong')).toHaveText('100');
  for(let i=19;i>=0;i--){const id=await page.locator('main').getAttribute('data-question-id');await expect(page.locator('.explanation')).toContainText(answers[id].explanation);await coverage(page,'.explanation');await allWidths();if(i>0)await page.getByRole('button',{name:'上一題'}).click();}
 }
 expect(seen.size).toBe(100);
 writeFileSync('artifacts/zhuyin-coverage.json',JSON.stringify({questionCount:seen.size,ids:[...seen].sort(),unknown:0,widths:[375,600,768,1024],states:['prompts only'],categoryScores:[100,100,100,100,100]},null,2));
});
for(const width of [375,600,768,1024])test(`annotated layout, review, dialogs and targets ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/');await start(page);
 async function layout(){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);for(const button of await page.getByRole('button').all()){const box=await button.boundingBox();if(box){expect(box.height).toBeGreaterThanOrEqual(64);expect(box.width).toBeGreaterThanOrEqual(44);}}}
 await layout();await page.getByRole('button',{name:'完成作答'}).click();await layout();await page.getByRole('button',{name:'仍要交卷'}).click();await layout();
 await page.screenshot({path:`artifacts/zhuyin-${width}.png`,fullPage:true});
});
