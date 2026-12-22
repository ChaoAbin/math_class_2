import {test,expect} from '@playwright/test';
import answers from '../src/data/answers.json' with {type:'json'};

test('five real stages grant five keys and unlock the chest, including a retry',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?unit=time');
  await page.getByTestId('total-count').fill('25');
  await page.getByTestId('weight-original').fill('2');
  await page.getByRole('button',{name:'開始聖誕闖關'}).click();
  const ids=new Set();
  async function answer(correct=true){
    const card=page.locator('.question-card');
    const id=await card.getAttribute('data-question-id');
    ids.add(id);
    const value=answers[id].answer;
    if(typeof value==='object'){
      for(const [key,v] of Object.entries(value)){
        const input=card.locator(`[data-field="${key}"]`);
        const max=Number(await input.getAttribute('max'));
        await input.fill(String(correct?v:v===max?v-1:v+1));
      }
    }else{
      const options=card.getByRole('radio');
      if(correct)await card.getByRole('radio',{name:value,exact:true}).check();
      else await options.and(card.getByRole('radio',{name:new RegExp(`^(?!${value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}$)`)})).first().check();
    }
  }
  for(let stage=1;stage<=5;stage++){
    const submit=page.getByRole('button',{name:'檢查本關答案'});
    await expect(submit).toBeDisabled();
    for(let i=0;i<5;i++){
      await answer(stage!==1||i<3);
      if(i<4)await page.getByRole('button',{name:'下一題'}).click();
    }
    await submit.click();
    if(stage===1){
      await expect(page.getByText('正確答案：',{exact:false})).toBeVisible();
      await expect(page.getByRole('status')).toContainText('60 分');
      await page.getByRole('button',{name:'重新挑戰本關'}).click();
      await expect(submit).toBeDisabled();
      for(let i=0;i<5;i++){
        await answer(i!==4);
        if(i<4)await page.getByRole('button',{name:'下一題'}).click();
      }
      await submit.click();
      await page.getByRole('button',{name:'靜音'}).click();
    }
    await page.getByRole('button',{name:'領取鑰匙'}).click();
    await expect(page.getByRole('status')).toContainText(`${stage} / 5`);
    if(stage<5){
      await expect(page.getByRole('button',{name:'打開寶箱'})).toBeDisabled();
      await page.getByRole('button',{name:'前往下一關'}).click();
    }
  }
  expect(ids.size).toBe(25);
  expect([...ids].filter(id=>/^\d+$/.test(id))).toHaveLength(9);
  for(const id of ['true-false','clock-fill','hand-concepts','elapsed-life'])expect([...ids].filter(q=>q.startsWith(id))).toHaveLength(4);
  await page.getByRole('button',{name:'打開寶箱'}).click();
  await expect(page.getByText('時間小達人',{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText('時間小達人',{exact:true})).toBeVisible();
});
