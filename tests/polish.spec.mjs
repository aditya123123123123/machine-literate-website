import {test,expect} from '@playwright/test';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
for(const width of [320,390,768,1440])test(`simple home keeps its text budget and tile geometry ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width===390?844:900});await page.goto('/');await page.evaluate(()=>document.fonts.ready);
 await expect(page.locator('main section')).toHaveCount(2);await expect(page.locator('main p,main aside,main img:not(.tile-art img),[data-shape-lab],script[src*="shape-lab"]')).toHaveCount(0);
 expect(existsSync('public/assets/shape-lab.js')).toBe(false);
 await expect(page.locator('h1')).toHaveText('Hands-on AI lessons for grades 5–12');await expect(page.locator('.simple-hero a,.simple-hero button')).toHaveCount(1);await expect(page.locator('.hero-start')).toHaveText('Start Lesson 1 →');await expect(page.locator('.hero-start')).toHaveAttribute('href','/lesson/');
 await expect(page.locator('meta[name="description"],meta[property="og:description"]')).toHaveCount(2);for(const meta of await page.locator('meta[name="description"],meta[property="og:description"]').all())await expect(meta).toHaveAttribute('content','Hands-on AI lessons for grades 5–12 from Machine Literate, a nonprofit. Start with Lesson 1: Teach the Sorter.');
 const text=await page.locator('main').evaluate(n=>{const c=n.cloneNode(true);c.querySelectorAll('.visually-hidden').forEach(e=>e.remove());return c.textContent.trim()});expect(text.split(/\s+/).length).toBeLessThanOrEqual(60);expect(text).not.toMatch(/free|no account|no sign-?up|minutes|coding|—/i);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
 await expect(page.locator('.all-lessons')).toHaveText('All lessons →');await expect(page.locator('.all-lessons')).toHaveAttribute('href','/lessons');
 const live=await page.locator('.lesson-tile[data-status=live]').boundingBox(),soon=await page.locator('.lesson-tile[data-status=soon]').first().boundingBox(),last=await page.locator('.lesson-tile').last().boundingBox();
 if(width>=768){expect(Math.abs(live.y-soon.y)).toBeLessThan(5);expect(soon.x).toBeGreaterThan(live.x+live.width)}else{expect(soon.y).toBeGreaterThan(live.y+live.height);expect(last.x).toBeGreaterThan(soon.x+soon.width);expect(Math.abs(last.y-soon.y)).toBeLessThan(5)}
 for(const tile of await page.locator('.lesson-tile').all()){const b=await tile.boundingBox(),h=await tile.locator('h3').boundingBox(),m=await tile.locator('.tile-motif').boundingBox();expect(h.x).toBeGreaterThan(b.x);expect(h.x+h.width).toBeLessThan(b.x+b.width);expect(h.y+h.height).toBeLessThan(b.y+b.height);expect(h.y).toBeGreaterThanOrEqual(m.y+m.height);expect(m.width).toBeGreaterThanOrEqual(b.width*.45)}
 if([390,1440].includes(width)){await expect(page.locator('h1')).toBeInViewport({ratio:1});await expect(page.locator('.hero-start')).toBeInViewport({ratio:1});await expect(page.locator('.lesson-tile[data-status=live]')).toBeInViewport()}
});
for(const route of ['/','/lessons'])test(`collection single links and motif clearance ${route}`,async({page,baseURL})=>{
 const external=[];page.on('request',r=>{if(new URL(r.url()).origin!==new URL(baseURL).origin)external.push(r.url())});
 for(const width of [320,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});await page.goto(route);await page.evaluate(()=>document.fonts.ready);
  const card=page.locator('[data-lesson-id][data-status=live]');await expect(card).toHaveAttribute('href','/lesson/');await expect(card.locator('a,button')).toHaveCount(0);await expect(card.locator(route==='/'?'.tile-status':'.btn')).toHaveText('Start →');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
  const overlaps=await page.locator('.lesson-motif').evaluateAll(nodes=>nodes.flatMap(n=>{const a=n.querySelector('span').getBoundingClientRect();return [...n.querySelectorAll('i')].filter(i=>getComputedStyle(i).display!=='none').filter(i=>{const b=i.getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}).map(()=>n.className)}));expect(overlaps).toEqual([]);
  if(route==='/lessons'&&width===1440){const live=await card.boundingBox(),soon=await page.locator('.upcoming-lessons').boundingBox();expect(soon.x).toBeGreaterThan(live.x+live.width);expect(Math.abs(live.y-soon.y)).toBeLessThan(2)}
 }
 expect(external).toEqual([]);await page.locator('[data-lesson-id][data-status=live]').click();await expect(page).toHaveURL(/\/lesson\/$/);
});
test('family section moves intact to lessons and shared nav is reduced',async({page})=>{
 await page.goto('/');await expect(page.locator('#for-families,#mission,#contact')).toHaveCount(0);await expect(page.locator('.site-nav a')).toHaveText(['Lessons','For teachers & parents','Get involved','Team','Start Lesson 1 →']);
 await page.goto('/lessons#for-families');await expect(page.locator('#for-families')).toBeInViewport();await expect(page.locator('.home-faq details')).toHaveCount(3);
 const before=execFileSync('git',['show','c2a7a01:public/index.html'],{encoding:'utf8'}).match(/<section id="for-families".*?<\/section>/s)[0];expect(readFileSync('public/lessons.html','utf8')).toContain(before);
});
test('tactile actions, restrained emphasis and reduced motion',async({page})=>{
 await page.goto('/');await expect(page.locator('h1 mark')).toHaveText('AI lessons');await expect(page.locator('h1 mark')).toHaveCount(1);
 for(const selector of ['.hero-start','.lesson-tile[data-status=live]']){const node=page.locator(selector);await page.mouse.move(0,0);await expect(node).toHaveCSS('border-top-width','3px');await expect(node).toHaveCSS('box-shadow','rgb(31, 35, 40) 4px 4px 0px 0px');await node.focus();await expect(node).toHaveCSS('translate','2px 2px');await expect(node).toHaveCSS('box-shadow','rgb(31, 35, 40) 2px 2px 0px 0px');await node.evaluate(n=>n.blur())}
 await expect(page.locator('.lesson-tile[data-status=live]')).toHaveCSS('rotate','none');await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.hero-start').focus();await expect(page.locator('.hero-start')).toHaveCSS('translate','none');await expect(page.locator('.hero-start')).toHaveCSS('transition-duration','0s');
});
