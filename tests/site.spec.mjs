import {test,expect} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';
const routes=['/','/lessons','/impact','/team','/get-involved','/privacy','/lesson/'];
for(const path of routes) for(const width of [390,1440]) test(`layout and axe ${path} ${width}`,async({page,baseURL})=>{
 await page.setViewportSize({width,height:width===390?844:900});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
 await page.goto(path);await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';await i.decode();}));});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
 if(path!='/lesson/')await expect(page.locator('h1')).toHaveCount(1);expect(errors).toEqual([]);
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
 expect(await page.evaluate(async()=>(await axe.run()).violations)).toEqual([]);
});
for(const width of [320,768,1024]) test(`home responsive ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1024});await page.goto('/');await page.evaluate(()=>document.fonts.ready);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
test('home starts the hosted lesson without signup',async({page})=>{
 await page.goto('/');await page.locator('.hero-start').click();await expect(page).toHaveURL(/\/lesson\/$/);
 await expect(page.getByRole('heading',{name:'Teach the Sorter',exact:true})).toBeAttached();await expect(page.getByRole('button',{name:'Next',exact:true})).toBeVisible();
});
test('retired copy and UI absent in every marketing page and sitemap',async({page,request})=>{
 for(const path of routes){await page.goto(path);if(path!=='/lesson/')expect(await page.content()).not.toMatch(/no account|no sign-?up|without an account/i);expect(await page.locator('body').innerText()).not.toMatch(/waitlist|in development|not yet open|be first when lessons open/i);expect(await page.content()).not.toMatch(/waitlist\.js|joined\.js|id="waitlist"/);}
 const map=await(await request.get('/sitemap.xml')).text();expect(map).toContain('/lesson/');expect(map).not.toContain('/joined');
 for(const name of readdirSync('public').filter(n=>n.endsWith('.html')))expect(readFileSync(`public/${name}`,'utf8')).not.toMatch(/waitlist|in development|not yet open/i);
});
test('joined redirects home and removed assets 404',async({request,page})=>{
 for(const path of ['/joined','/joined.html','/joined/']){const r=await request.get(path,{maxRedirects:0});expect(r.status()).toBe(308);expect(r.headers().location).toBe('/');}
 await page.goto('/joined');await expect(page).toHaveURL(/\/$/);
 for(const path of ['/assets/waitlist.js','/assets/joined.js'])expect((await request.get(path)).status()).toBe(404);
});
test('lesson uses only its anonymous endpoint, with no marketing analytics, cookies or local telemetry',async({page,baseURL,context})=>{
 const external=[],analytics=[],learn=[];page.on('request',r=>{const u=new URL(r.url());if(!['data:','blob:'].includes(u.protocol)&&u.origin!==new URL(baseURL).origin)external.push(r.url());if(/google|insights|ga\.js|analytics/i.test(u.pathname))analytics.push(r.url());if(u.pathname==='/api/learn')learn.push(r.url());});
 await page.goto('/lesson/');await page.waitForTimeout(1600);await page.reload();await page.waitForTimeout(1200);
 expect(external).toEqual([]);expect(analytics).toEqual([]);expect(learn.length).toBeGreaterThanOrEqual(2);expect(await context.cookies()).toEqual([]);
 expect(await page.evaluate(()=>localStorage.getItem('ml-l1-telemetry-v1'))).toBeNull();expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('ml-attempt')))).toEqual([]);
 await page.goto('/lesson/?facilitator');await expect(page.locator('body')).toContainText('Logging disabled');
});
test('FAQ opens with keyboard and future lessons have no links',async({page})=>{
 await page.goto('/lessons#for-families');const q=page.getByText('What data is collected?',{exact:true});await q.focus();await page.keyboard.press('Enter');await expect(page.locator('details[open]')).toContainText('anonymous counts to help us improve it');
 await expect(page.locator('.lesson-card[data-status=soon] a')).toHaveCount(0);
});
