import {test,expect} from '@playwright/test';

test('collects five keys, unlocks the chest once and resets',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:375,height:812});
  await page.goto('/?effects');
  await expect(page.getByRole('heading',{name:'聖誕寶箱特效預覽'})).toBeVisible();
  const collect=page.getByRole('button',{name:'領取鑰匙'});
  const open=page.getByRole('button',{name:'打開寶箱'});
  await page.getByRole('button',{name:'靜音'}).click();
  await expect(open).toBeDisabled();
  for(let i=1;i<=5;i++){
    await collect.click();
    await expect(page.getByRole('status')).toContainText(`${i} / 5`);
  }
  const centers=await page.locator('.quest-board').evaluate(board=>{
    const frame=board.getBoundingClientRect();
    return [...board.querySelectorAll('.quest-slots img')].map(key=>{
      const box=key.getBoundingClientRect();
      return [(box.x+box.width/2-frame.x)/frame.width,(box.y+box.height/2-frame.y)/frame.height];
    });
  });
  expect(centers).toHaveLength(5);
  for(const [i,[x,y]] of centers.entries()){
    expect(Math.abs(x-(.15+i*.175))).toBeLessThan(.006);
    expect(Math.abs(y-.538)).toBeLessThan(.006);
  }
  await expect(collect).toBeDisabled();
  await open.click();
  await expect(page.getByText('時間小達人',{exact:true})).toBeVisible();
  await expect(page.locator('.quest-halo')).toBeVisible();
  await expect(page.locator('.quest-stars')).toBeHidden();
  await expect(open).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'重設'}).click();
  await expect(page.getByRole('status')).toContainText('0 / 5');
  await expect(open).toBeDisabled();
});
