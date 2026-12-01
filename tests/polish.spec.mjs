import {test,expect} from '@playwright/test';

for(const width of [320,390,768,1440]) test(`shape lab produces both guesses and keeps usable rows ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.goto('/');await page.evaluate(()=>document.fonts.ready);
 const lab=page.locator('[data-shape-lab]'),feedback=lab.locator('[data-lab-feedback]');
 await expect(feedback).toBeVisible();await expect(feedback).toHaveText('Pick examples, then test.');
 for(const label of await lab.locator('.example-set').all())expect((await label.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await lab.getByRole('button',{name:'Test it'}).click();
 await expect(feedback).toContainText('Circle (color shortcut)');await expect(feedback).toContainText('Every purple example was a circle');
 await lab.getByRole('radio',{name:'Mix up the colors'}).check();
 await expect(feedback).toHaveText('Examples changed. Test the purple triangle again.');
 await lab.getByRole('button',{name:'Test it'}).click();
 await expect(feedback).toContainText('Triangle (learned the shape)');await expect(feedback).toContainText('Mixed colors made shape the useful clue.');
 await lab.getByRole('radio',{name:'One color per shape'}).check();await lab.getByRole('button',{name:'Test it'}).click();
 await expect(feedback).toContainText('Circle (color shortcut)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
});
for(const route of ['/','/lessons'])test(`polished collection single links, contrast and motif clearance ${route}`,async({page,baseURL})=>{
 const external=[];page.on('request',r=>{if(new URL(r.url()).origin!==new URL(baseURL).origin)external.push(r.url())});
 for(const width of [320,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});await page.goto(route);await page.evaluate(()=>document.fonts.ready);
  const card=page.locator('.lesson-card[data-status=live]');await expect(card).toHaveAttribute('href','/lesson/');await expect(card.locator('a,button')).toHaveCount(0);await expect(card.locator('.btn')).toHaveText('Start →');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
  const overlaps=await page.locator('.lesson-motif').evaluateAll(nodes=>nodes.flatMap(n=>{const a=n.querySelector('span').getBoundingClientRect();return [...n.querySelectorAll('i')].filter(i=>getComputedStyle(i).display!=='none').filter(i=>{const b=i.getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}).map(()=>n.className)}));expect(overlaps).toEqual([]);
  if(width===1440){const live=await card.boundingBox(),soon=await page.locator('.upcoming-lessons').boundingBox();expect(soon.x).toBeGreaterThan(live.x+live.width);expect(Math.abs(live.y-soon.y)).toBeLessThan(2);}
 }
 expect(external).toEqual([]);
 await page.locator('.lesson-card[data-status=live]').click();await expect(page).toHaveURL(/\/lesson\/$/);
});
test('home keeps one recruitment path and a left-aligned full-width mission',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');
 await expect(page.locator('main a[href="/get-involved"]')).toHaveCount(1);
 await expect(page.locator('main').getByRole('link',{name:'Start Lesson 1'})).toHaveCount(1);
 await expect(page.getByRole('heading',{name:'Lessons',exact:true})).toBeVisible();
 await expect(page.locator('.home-faq details')).toHaveCount(3);
 const boxes=await page.locator('.mission-live').evaluate(n=>({width:n.getBoundingClientRect().width,xs:[...n.children].map(e=>e.getBoundingClientRect().left),background:getComputedStyle(n).backgroundColor}));
 expect(boxes.width).toBe(1440);expect(new Set(boxes.xs).size).toBe(1);expect(boxes.background).toBe('rgb(24, 89, 77)');
});
