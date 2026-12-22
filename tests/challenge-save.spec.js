import {test,expect} from '@playwright/test';
import answers from '../src/data/answers.json' with {type:'json'};

const start='開始聖誕闖關', back='回到前置設定';
async function setup(page,total){
 await page.goto('/?unit=time');
 await page.getByTestId('total-count').fill(String(total));
 for(const id of ['original','clock-fill','hand-concepts','elapsed-life'])await page.getByTestId(`enable-${id}`).uncheck();
 await page.getByRole('button',{name:start}).click();
}

test('challenge honors total and category, restores answers, and confirms going back or clearing',async({page})=>{
 await setup(page,6);
 await expect(page.getByText('第 1 / 5 關')).toBeVisible();
 const card=page.locator('main');
 const first=await card.getAttribute('data-question-id');
 expect(first).toMatch(/^true-false/);
 await page.getByRole('radio').first().check();
 await page.getByRole('button',{name:'下一題'}).click();
 const second=await card.getAttribute('data-question-id');
 expect(second).toMatch(/^true-false/);
 await page.reload();
 await expect(card).toHaveAttribute('data-question-id',second);
 await page.getByRole('button',{name:'上一題'}).click();
 await expect(card).toHaveAttribute('data-question-id',first);
 await expect(page.getByRole('radio').first()).toBeChecked();
 await page.getByRole('button',{name:back}).click();
 await page.getByRole('button',{name:'繼續闖關'}).click();
 await expect(page.getByRole('radio').first()).toBeChecked();
 await page.getByRole('button',{name:back}).click();
 await page.getByRole('button',{name:'確認返回'}).click();
 await expect(page.getByTestId('total-count')).toHaveValue('6');
 await page.reload();
 await expect(card).toHaveAttribute('data-question-id',first);
 await expect(page.getByRole('radio').first()).toBeChecked();
 await expect(page.getByTestId('total-count')).toHaveCount(0);
 await page.getByRole('button',{name:back}).click();
 await page.getByRole('button',{name:'確認返回'}).click();
 await page.getByRole('button',{name:'清除闖關存檔'}).click();
 await page.getByRole('button',{name:'取消清除'}).click();
 await page.getByRole('button',{name:'繼續上次闖關'}).click();
 await expect(page.getByRole('radio').first()).toBeChecked();
 await page.getByRole('button',{name:back}).click();
 await page.getByRole('button',{name:'確認返回'}).click();
 await page.evaluate(()=>localStorage.setItem('unrelated','keep'));
 await page.getByRole('button',{name:'清除闖關存檔'}).click();
 await page.getByRole('button',{name:'確認清除'}).click();
 await page.reload();
 await expect(page.getByRole('button',{name:'繼續上次闖關'})).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('unrelated'))).toBe('keep');
});

test('a short challenge restores passed stages and collected keys',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,2);
 const card=page.locator('main');
 for(let stage=1;stage<=2;stage++){
  await expect(page.getByText(`第 ${stage} / 2 關`)).toBeVisible();
  const id=await card.getAttribute('data-question-id');
  await card.getByRole('radio',{name:answers[id].answer,exact:true}).check();
  await page.getByRole('button',{name:'檢查本關答案'}).click();
  await page.reload();
  await expect(page.getByRole('heading',{name:`第 ${stage} 關通過！`})).toBeVisible();
  await page.getByRole('button',{name:'領取鑰匙'}).click();
  await page.reload();
  await expect(page.getByRole('status')).toContainText(`${stage} / 2`);
  if(stage===1)await page.getByRole('button',{name:'前往下一關'}).click();
 }
 await page.getByRole('button',{name:'打開寶箱'}).click();
 await page.reload();
 await expect(page.getByText('時間小達人',{exact:true})).toBeVisible();
});

test('leaving an untouched practice paper still requires confirmation',async({page})=>{
 await page.goto('/?unit=time');
 await page.getByRole('button',{name:'開始答題',exact:true}).click();
 await page.getByRole('button',{name:back}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'保留目前試卷'}).click();
 await expect(page.locator('main')).toBeVisible();
});
