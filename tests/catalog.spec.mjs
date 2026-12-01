import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {renderCatalog} from '../scripts/build-catalog.mjs';
const lessons=JSON.parse(readFileSync('public/assets/lessons.json','utf8'));
for(const route of ['/','/lessons'])test(`catalog matches single data source ${route}`,async({page})=>{
 await page.goto(route);
 await expect(page.locator('[data-lesson-id]')).toHaveCount(lessons.length);
 for(const lesson of lessons){
  const card=page.locator(`[data-lesson-id="${lesson.id}"]`);
  await expect(card.getByRole('heading',{name:lesson.title,exact:true})).toBeVisible();
  if(route==='/lessons')await expect(card).toContainText(lesson.takeaway);else await expect(card).not.toContainText(lesson.takeaway);
  if(lesson.status==='live')await expect(card).toHaveAttribute('href',lesson.href);
  else {
   await expect(card).toContainText('Soon');await expect(card.locator('a,button')).toHaveCount(0);
   const img=card.locator('img');await img.scrollIntoViewIfNeeded();
   await expect(img).toHaveAttribute('src',lesson.thumbnail);await expect(img).toHaveAttribute('alt','');
   await expect(img).toHaveAttribute('srcset',`${lesson.thumbnail.replace('.webp','-600.webp')} 600w, ${lesson.thumbnail} 1200w`);
   await expect.poll(()=>img.evaluate(n=>n.complete&&n.naturalWidth>0)).toBe(true);
   expect(await img.evaluate(n=>getComputedStyle(n).filter)).toContain('grayscale(0.55)');
  }
 }
});
test('catalog works without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto(baseURL+'/lessons');
 await expect(page.locator('[data-lesson-id]')).toHaveCount(lessons.length);await context.close();
});
for(const route of ['/','/lessons'])test(`adding data alone renders twelve cards without layout edits ${route}`,async({page})=>{
 await page.goto(route);
 const added=Array.from({length:12},(_,i)=>({...lessons[i%lessons.length],id:`test-${i}`,number:i+1}));
 await page.locator(route==='/'?'.home-tile-grid':'.lesson-grid').evaluate((node,html)=>node.outerHTML=html,renderCatalog(added,route==='/'?'home':'full'));
 await expect(page.locator('[data-lesson-id]')).toHaveCount(12);
 for(const width of [390,768,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);}
});
test('numbered lesson alias redirects to hosted lesson',async({request,page})=>{
 const r=await request.get('/lessons/1',{maxRedirects:0});expect(r.status()).toBe(307);expect(r.headers().location).toBe('/lesson/');
 await page.goto('/lessons/1');await expect(page).toHaveURL(/\/lesson\/$/);await expect(page.getByRole('button',{name:'Next',exact:true})).toBeVisible();
});
test('home images are only the logo and local painted lesson art',async({page})=>{
 await page.goto('/');const images=await page.locator('img').evaluateAll(nodes=>nodes.map(n=>({src:n.getAttribute('src'),alt:n.getAttribute('alt'),tile:!!n.closest('.tile-art')})));
 expect(images.every(i=>i.src.endsWith('/mark.svg')||(i.tile&&/^\/art\/tiles\/[a-z-]+\.webp$/.test(i.src)&&i.alt===''))).toBe(true);expect(images.filter(i=>i.tile)).toHaveLength(3);
 for(const img of await page.locator('.tile-art img').all()){await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate(n=>n.complete&&n.naturalWidth>0&&/\/art\/tiles\/[a-z-]+(-600)?\.webp$/.test(n.currentSrc))).toBe(true)}
 expect(await page.locator('main').innerText()).not.toMatch(/Sparkit|Mallow|Grandma|unlock the power/i);
});
