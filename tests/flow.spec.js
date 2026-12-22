import {test,expect} from '@playwright/test';
import answers from '../src/data/answers.json' with {type:'json'};
async function only(page,id){for(const c of ['original','true-false','clock-fill','hand-concepts','elapsed-life'])await page.getByTestId(`enable-${c}`).setChecked(c===id);await page.getByRole('button',{name:'開始答題',exact:true}).click();}
test('setup gate hides quiz until setup is started and can return with confirmation',async({page})=>{
 await page.goto('/?unit=time');await expect(page.getByRole('heading',{name:'我的出題配方'})).toBeVisible();await expect(page.locator('main')).toHaveCount(0);await expect(page.getByRole('button',{name:'開始答題',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'開始答題',exact:true}).click();await expect(page.locator('main')).toBeVisible();await expect(page.getByRole('heading',{name:'我的出題配方'})).toHaveCount(0);await expect(page.getByRole('button',{name:'回到前置設定',exact:true})).toBeVisible();
  const answer=page.locator('input[type="radio"]');if(await answer.count())await answer.first().check();else await page.locator('[data-field]').first().fill('1');await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('清除');await page.getByRole('button',{name:'保留目前試卷'}).click();await expect(page.locator('main')).toBeVisible();
});
test('category ratios, invalid configuration and progress reset confirmation',async({page})=>{
 await page.goto('/?unit=time');await expect(page.locator('[data-quota]')).toHaveText(['4 題','4 題','4 題','4 題','4 題']);
 await page.getByTestId('weight-original').fill('3');await expect(page.locator('[data-quota]')).toHaveText(['8 題','3 題','3 題','3 題','3 題']);
 await only(page,'true-false');await page.getByRole('radio').first().check();
 await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('清除');await page.getByRole('button',{name:'保留目前試卷'}).click();await expect(page.getByText('已完成 1 / 20')).toBeVisible();
 await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await page.getByRole('button',{name:'確認返回'}).click();await expect(page.getByText('我的出題配方')).toBeVisible();await page.getByRole('button',{name:'開始答題',exact:true}).click();await expect(page.getByText('已完成 0 / 20')).toBeVisible();
 await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await page.getByRole('button',{name:'確認返回'}).click();await page.getByTestId('weight-true-false').fill('0');await expect(page.getByRole('button',{name:'開始答題',exact:true})).toBeDisabled();
});
test('numeric multi-field grading, missed submission, retry same versus new',async({page})=>{
 await page.goto('/?unit=time');await only(page,'clock-fill');
 await page.getByRole('spinbutton',{name:'時',exact:true}).fill('8');await expect(page.getByText('已完成 0 / 20')).toBeVisible();
 await page.getByRole('button',{name:'完成作答'}).click();await expect(page.getByRole('dialog')).toContainText('20 題');await page.getByRole('button',{name:'繼續作答'}).click();
 const ids=[];
 for(let i=0;i<20;i++){const id=await page.locator('main').getAttribute('data-question-id');ids.push(id);for(const [key,v] of Object.entries(answers[id].answer))await page.locator(`[data-field="${key}"]`).fill(String(v));if(i<19)await page.getByRole('button',{name:'下一題'}).click();}
 expect(new Set(ids).size).toBe(20);await page.getByRole('button',{name:'完成作答'}).click();await expect(page.getByText('100',{exact:true})).toBeVisible();await expect(page.locator('.explanation')).toBeVisible();
 await page.getByRole('button',{name:'重做這份試卷',exact:true}).first().click();await expect(page.getByText('已完成 0 / 20')).toBeVisible();expect(await page.locator('main').getAttribute('data-question-id')).toBe(ids[0]);
 await page.getByRole('button',{name:'完成作答'}).click();await page.getByRole('button',{name:'仍要交卷'}).click();await expect(page.getByText('0',{exact:true})).toBeVisible();
});
test('original full-score review and keyboard navigation preserved',async({page})=>{
 await page.goto('/?unit=time');await only(page,'original');
 for(let i=0;i<20;i++){const id=await page.locator('main').getAttribute('data-question-id');const radio=page.getByRole('radio',{name:answers[id].answer,exact:true});await radio.focus();await page.keyboard.press('Space');if(i<19)await page.getByRole('button',{name:'下一題'}).click();}
 await page.getByRole('button',{name:'完成作答'}).click();await expect(page.getByText('100',{exact:true})).toBeVisible();await page.getByRole('button',{name:'上一題'}).click();await expect(page.locator('main h2')).toBeFocused();
});
test('generated mixed paper reflects exact quotas and keeps unique ids',async({page})=>{
 await page.goto('/?unit=time');await page.getByTestId('weight-original').fill('3');await page.getByRole('button',{name:'開始答題',exact:true}).click();
 const ids=[];for(let i=0;i<20;i++){ids.push(await page.locator('main').getAttribute('data-question-id'));if(i<19)await page.getByRole('button',{name:'下一題'}).click();}
 expect(new Set(ids).size).toBe(20);expect(ids.filter(id=>/^\d+$/.test(id)).length).toBe(8);for(const cat of ['true-false','clock-fill','hand-concepts','elapsed-life'])expect(ids.filter(id=>id.startsWith(cat)).length).toBe(3);
});
test('elapsed multi-step fields and visual clock choices are usable without answer labels',async({page})=>{
 await page.goto('/?unit=time');await only(page,'elapsed-life');
 for(let i=0;i<20;i++){const id=await page.locator('main').getAttribute('data-question-id');if(Object.keys(answers[id].answer).length===4){const inputs=page.locator('[data-field]');expect(await inputs.count()).toBe(4);await inputs.nth(0).fill(String(answers[id].answer['0']));await expect(page.getByText('已完成 0 / 20')).toBeVisible();for(const [k,v] of Object.entries(answers[id].answer))await page.locator(`[data-field="${k}"]`).fill(String(v));break;}if(i<19)await page.getByRole('button',{name:'下一題'}).click();}
 await expect(page.getByText('已完成 1 / 20')).toBeVisible();
 await page.getByRole('button',{name:'回到前置設定',exact:true}).click();await page.getByRole('button',{name:'確認返回'}).click();await only(page,'hand-concepts');
 for(let i=0;i<20;i++){if(await page.locator('.option svg').count()){expect(await page.locator('.option svg').count()).toBe(3);await expect(page.locator('.option svg').first()).toHaveAttribute('aria-label','請觀察時針與分針，讀出時間');await page.getByRole('radio').first().check();break;}if(i<19)await page.getByRole('button',{name:'下一題'}).click();}
 await expect(page.getByText('已完成 1 / 20')).toBeVisible();
});
for(const [w,h] of [[768,1024],[1024,768],[600,800],[375,812]])test(`layout ${w}x${h}`,async({page},testInfo)=>{await page.setViewportSize({width:w,height:h});await page.goto('/?unit=time');await expect(page.getByRole('heading',{name:'我的出題配方'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);for(const b of await page.getByRole('button').all()){const r=await b.boundingBox();if(r)expect(r.height).toBeGreaterThanOrEqual(64);}await page.screenshot({path:testInfo.outputPath(`time-${w}x${h}.png`),fullPage:true});});
