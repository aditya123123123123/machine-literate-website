import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {renderCatalog} from '../scripts/build-catalog.mjs';
const lessons=JSON.parse(readFileSync('public/assets/lessons.json','utf8'));
for(const route of ['/','/lessons'])test(`catalog matches single data source ${route}`,async({page})=>{
 await page.goto(route);
 await expect(page.locator('.lesson-card')).toHaveCount(lessons.length);
 for(const lesson of lessons){
  const card=page.locator(`[data-lesson-id="${lesson.id}"]`);
  await expect(card.getByRole('heading',{name:lesson.title,exact:true})).toBeVisible();
  await expect(card).toContainText(lesson.takeaway);
  if(lesson.status==='live')await expect(card.getByRole('link',{name:`Start Lesson ${lesson.number}`})).toHaveAttribute('href',lesson.href);
  else {await expect(card).toContainText('Coming soon');await expect(card.locator('a,button')).toHaveCount(0);}
 }
});
test('catalog works without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto(baseURL+'/lessons');
 await expect(page.locator('.lesson-card')).toHaveCount(lessons.length);await context.close();
});
test('adding data alone renders twelve cards without layout edits',async({page})=>{
 await page.goto('/lessons');
 const added=Array.from({length:12},(_,i)=>({...lessons[i%lessons.length],id:`test-${i}`,number:i+1}));
 await page.locator('.lesson-grid').evaluate((node,html)=>node.outerHTML=html,renderCatalog(added));
 await expect(page.locator('.lesson-card')).toHaveCount(12);
 for(const width of [390,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);}
});
test('numbered lesson alias redirects to hosted lesson',async({request,page})=>{
 const r=await request.get('/lessons/1',{maxRedirects:0});expect(r.status()).toBe(307);expect(r.headers().location).toBe('/lesson/');
 await page.goto('/lessons/1');await expect(page).toHaveURL(/\/lesson\/$/);await expect(page.getByRole('button',{name:'Next',exact:true})).toBeVisible();
});
test('home contains no characters or mascot images',async({page})=>{
 await page.goto('/');const images=await page.locator('img').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('src')));
 expect(images.every(src=>src.endsWith('/mark.svg'))).toBe(true);
 expect(await page.locator('main').innerText()).not.toMatch(/Sparkit|Mallow|Grandma|unlock the power/i);
});
