import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import bank from '../src/data/questions.json' with {type:'json'};
import answers from '../src/data/answers.json' with {type:'json'};
const categories=['original','true-false','clock-fill','hand-concepts','elapsed-life'];
async function start(page){await page.getByRole('button',{name:'開始答題',exact:true}).click();}
async function coverage(page,selector='main'){
 if(selector!=='main') { await expect(page.locator(selector+' .bpmf-prompt')).toHaveCount(0); return; }
 const prompt=page.locator('main h2 .bpmf-prompt');
 await expect(prompt).toHaveCSS('font-family',/BpmfIansui/);
 await expect(page.locator('.bpmf-prompt')).toHaveCount(1);
 await expect(page.locator('ruby, rt')).toHaveCount(0);
}
test('only the question prompt uses the loaded BpmfVS font and IVS changes a glyph',async({page})=>{
 await page.goto('/?unit=time');await start(page);await coverage(page);
 expect(await page.evaluate(async()=>{
  const [font]=await document.fonts.load('64px BpmfIansui','和');
  if(font?.status!=='loaded')return false;
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=120;
  const ctx=canvas.getContext('2d');ctx.font='64px BpmfIansui';
  function glyph(text){ctx.clearRect(0,0,96,120);ctx.fillText(text,0,88);return canvas.toDataURL();}
  return glyph('和')!==glyph('和\u{E01E1}');
 })).toBe(true);
});

test('prompt-only annotation, accessible names and both dialogs',async({page})=>{
 await page.goto('/?unit=time');await start(page);await coverage(page);
 await expect(page.getByRole('heading',{name:'時與分小探險',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'回到前置設定',exact:true})).toHaveAccessibleName('回到前置設定');
 await page.getByRole('button',{name:'完成作答'}).click();await coverage(page,'dialog[open]');await expect(page.getByRole('dialog')).toHaveAccessibleName(/還有 20 題等你探索/);await page.getByRole('button',{name:'仍要交卷'}).click();await coverage(page);await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await coverage(page,'dialog[open]');await page.getByRole('button',{name:'確認返回'}).click();
 for(const id of categories)await page.getByTestId(`enable-${id}`).uncheck();await coverage(page,'[role=alert]');
 expect((await page.locator('body').ariaSnapshot())).not.toMatch(/[ㄅ-ㄩ˙ˊˇˋ]/);
});
test('all 100 prompts render annotations while controls and explanations stay plain',async({page},testInfo)=>{
 test.setTimeout(600000);const seen=new Set();
 async function allWidths(){for(const width of [375,600,768,1024]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}}
 for(const category of categories){
  await page.goto('/?unit=time');for(const id of categories)await page.getByTestId(`enable-${id}`).setChecked(id===category);await start(page);
  for(let i=0;i<20;i++){
   const id=await page.locator('main').getAttribute('data-question-id');seen.add(id);const q=bank.find(q=>String(q.id)===id);
   await expect(page.locator('main h2')).toHaveAccessibleName(q.prompt);expect((await page.locator('main h2').textContent()).trim().replace(/\p{Variation_Selector}/gu,'')).toBe(q.prompt);await coverage(page,'main');await allWidths();
   if(q.fields){for(const [key,value] of Object.entries(answers[id].answer))await page.locator(`[data-field="${key}"]`).fill(String(value));}
   else await page.getByRole('radio',{name:answers[id].answer,exact:true}).check();
   if(i<19)await page.getByRole('button',{name:'下一題'}).click();
  }
  await page.getByRole('button',{name:'完成作答'}).click();await expect(page.locator('.score strong')).toHaveText('100');
  for(let i=19;i>=0;i--){const id=await page.locator('main').getAttribute('data-question-id');await expect(page.locator('.explanation')).toContainText(answers[id].explanation);await coverage(page,'.explanation');await allWidths();if(i>0)await page.getByRole('button',{name:'上一題'}).click();}
 }
 expect(seen.size).toBe(100);
 writeFileSync(testInfo.outputPath('zhuyin-coverage.json'),JSON.stringify({questionCount:seen.size,ids:[...seen].sort(),widths:[375,600,768,1024],states:['prompts only'],categoryScores:[100,100,100,100,100]},null,2));
});
for(const width of [375,600,768,1024])test(`annotated layout, review, dialogs and targets ${width}`,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await page.goto('/?unit=time');await start(page);
 async function layout(){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);for(const button of await page.getByRole('button').all()){const box=await button.boundingBox();if(box){expect(box.height).toBeGreaterThanOrEqual(64);expect(box.width).toBeGreaterThanOrEqual(44);}}}
 await layout();await page.getByRole('button',{name:'完成作答'}).click();await layout();await page.getByRole('button',{name:'仍要交卷'}).click();await layout();
 await page.screenshot({path:testInfo.outputPath(`zhuyin-${width}.png`),fullPage:true});
});
