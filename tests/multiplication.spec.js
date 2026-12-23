import {test,expect} from '@playwright/test';

test('乘法依所選乘法表、題型與比例出題',async({page})=>{
  await page.goto('/?unit=multiplication');
  await expect(page.getByRole('heading',{name:'我的出題配方'})).toBeVisible();
  await page.getByRole('button',{name:'取消全選'}).click();
  await page.getByRole('checkbox',{name:'7 的乘法',exact:true}).check();
  await page.getByLabel('總題數').fill('4');
  for(const type of ['選擇題','填填看','乘法圓盤'])await page.getByRole('checkbox',{name:type,exact:true}).uncheck();
  await page.getByLabel('算算看比例').fill('3');
  await page.getByRole('button',{name:'開始自由練習'}).click();
  const prompts=await page.locator('article h2').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')));
  expect(prompts).toHaveLength(4);
  expect(new Set(prompts).size).toBe(4);
  expect(prompts.filter(prompt=>/^7 ×/.test(prompt))).toHaveLength(3);
  expect(prompts.filter(prompt=>/^每盒有 7/.test(prompt))).toHaveLength(1);
});

test('乘法闖關可重試、恢復作答及領鑰匙',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?unit=multiplication');
  await page.getByLabel('總題數').fill('2');
  for(const type of ['選擇題','填填看','乘法圓盤','生活應用題'])await page.getByRole('checkbox',{name:type,exact:true}).uncheck();
  await page.getByRole('button',{name:'開始聖誕闖關'}).click();
  const answer=page.getByRole('spinbutton',{name:'計算結果'});
  async function solve(){
    const prompt=await page.locator('article h2').getAttribute('aria-label');
    const [a,b]=prompt.match(/\d+/g).map(Number);
    await answer.fill(String(a*b));
  }
  await answer.fill('0');
  await page.reload();
  await expect(answer).toHaveValue('0');
  await page.getByRole('button',{name:'交卷看結果'}).click();
  await expect(page.getByRole('button',{name:'領取鑰匙'})).toBeHidden();
  await page.getByRole('button',{name:'重試這一關'}).click();
  await expect(answer).toHaveValue('');
  await solve();
  await page.getByRole('button',{name:'交卷看結果'}).click();
  await page.getByRole('button',{name:'領取鑰匙'}).click();
  await page.getByRole('button',{name:'前往下一關'}).click();
  await solve();
  await page.getByRole('button',{name:'交卷看結果'}).click();
  await page.getByRole('button',{name:'領取鑰匙'}).click();
  await page.getByRole('button',{name:'打開寶箱'}).click();
  await expect(page.getByText('乘法小達人',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'回到前置設定'}).click();
  await page.getByRole('button',{name:'確認返回'}).click();
  await expect(page.getByRole('button',{name:'繼續上次闖關'})).toBeVisible();
  await page.reload();
  await expect(page.getByText('乘法小達人',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'回到前置設定'}).click();
  await page.getByRole('button',{name:'確認返回'}).click();
  await page.getByRole('button',{name:'清除闖關存檔'}).click();
  await page.getByRole('button',{name:'確認清除'}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'開始聖誕闖關'})).toBeEnabled();
});
