import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('downloads editable JSON, imports it, and keeps it after an invalid upload',async({page})=>{
 await page.goto('/?unit=time');
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'下載題目範本 JSON'}).click();
 const file=await download;
 expect(file.suggestedFilename()).toBe('question-template.json');
 const data=JSON.parse(await readFile(await file.path(),'utf8'));
 data.questions.forEach(q=>{q.prompt='猩猩自訂題目';});
 const upload=page.getByLabel('上傳題目範本 JSON');
 await upload.setInputFiles({name:'custom.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await expect(page.getByRole('status')).toContainText('已載入 100 題');
 await upload.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{')});
 await expect(page.getByRole('alert')).toHaveText('無法讀取 JSON 格式。');
 await page.getByRole('button',{name:'開始聖誕闖關'}).click();
 const prompt=page.getByRole('heading',{name:'猩猩自訂題目'});
 await expect(prompt).toBeVisible();
 await expect(prompt.locator('.bpmf-prompt')).toHaveCSS('font-family',/BpmfIansui/);
 expect(await page.evaluate(async()=>{
  await document.fonts.ready;
  return [...document.fonts].some(font=>font.family==='BpmfIansui'&&font.status==='loaded');
 })).toBe(true);
 const card=page.locator('main');
 const id=await card.getAttribute('data-question-id');
 const fields=card.locator('[data-field]');
 if(await fields.count())await fields.first().fill('1');
 else await card.getByRole('radio').first().check();
 await page.reload();
 await expect(card).toHaveAttribute('data-question-id',id);
 await expect(page.getByRole('heading',{name:'猩猩自訂題目'})).toBeVisible();
 if(await fields.count())await expect(fields.first()).toHaveValue('1');
 else await expect(card.getByRole('radio').first()).toBeChecked();
});
