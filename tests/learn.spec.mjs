import {test,expect} from '@playwright/test';



for(const [referrer,via] of [['/','site-home'],['/lessons','site-lessons'],['/lessons.html','site-lessons'],['/team','site-other'],['https://www.google.com/search?q=private','search'],['https://classroom.google.com/c/private','school'],['https://mail.google.com/mail/u/0/','email'],['https://www.instagram.com/private','social'],['https://example.org/private','other-site'],['','direct']])test(`fresh start categorizes ${via} from ${referrer || 'empty referrer'}`,async({page,baseURL})=>{
 const captured=await capture(page);
 await page.goto('/lesson/?from=NeWsLeTtEr',referrer?{referer:new URL(referrer,baseURL).href}:{});
 await expect.poll(()=>captured.events().length).toBeGreaterThan(0);
 const first=captured.events()[0];expect(first).toMatchObject({v:3,type:'attempt_start',from:'newsletter',via});
 for(const event of captured.events().slice(1)){expect(event.from).toBeNull();expect(event.via).toBeNull();}
 expect(JSON.stringify(captured.batches)).not.toContain('private');
 await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
});
test('invalid link tags are discarded before sending and continued runs have no sources',async({page})=>{
 const captured=await capture(page);
 await page.goto('/lesson/?from=child%40school.example');
 await expect.poll(()=>captured.events().length).toBeGreaterThan(0);
 expect(captured.events()[0]).toMatchObject({from:null,via:'direct'});
 await page.emulateMedia({reducedMotion:'reduce'});
 await click(page,'[data-action="story-skip"]');await next(page);
 await page.reload();
 await expect.poll(()=>captured.events().some(event=>event.type==='continue')).toBe(true);
 expect(captured.events().find(event=>event.type==='continue')).toMatchObject({from:null,via:null});
 expect(JSON.stringify(captured.batches)).not.toContain('school.example');
});

const fields=['v','lesson','build','attempt','seq','step','type','active_ms','device','from','via'];
const types=['attempt_start','continue','step_enter','step_done','wrong','leave','return','complete','restart'];
async function capture(page){const batches=[];await page.route('**/api/learn',async route=>{const body=route.request().postDataJSON();if(body)batches.push(body);await route.fulfill({status:204});});await page.exposeFunction('recordLearnBeacon',body=>batches.push(JSON.parse(body)));await page.addInitScript(()=>{navigator.sendBeacon=(_url,body)=>{void body.text().then(window.recordLearnBeacon);return true;};});return {batches,events:()=>[...new Map(batches.flatMap(batch=>batch.events||[]).map(event=>[event.attempt+':'+event.seq,event])).values()]};}
const click=(page,selector)=>page.locator(selector).click();
async function begin(page){await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/lesson/');await expect(page.locator('main')).toHaveAttribute('data-step','1');await click(page,'[data-action="story-skip"]');await click(page,'[data-action="next"]');}
const next=page=>click(page,'[data-action="next"]');
async function run(page){await click(page,'[data-predict="Sparkit"]');await click(page,'[data-action="run"]');}

test('full Lesson 1 payloads are anonymous and reload uses a new continued attempt',async({page,context})=>{
 test.setTimeout(90_000);
 const captured=await capture(page);await begin(page);await click(page,'[data-creature="G1"]');await click(page,'[data-home="Mallow"]');await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await expect.poll(()=>captured.events().some(event=>event.type==='leave'&&event.step===2)).toBe(true);const firstAttempt=captured.events()[0].attempt;
 await page.reload();await expect(page.locator('main')).toHaveAttribute('data-step','2');await expect.poll(()=>captured.events().some(event=>event.type==='continue'&&event.attempt!==firstAttempt)).toBe(true);const continued=captured.events().find(event=>event.type==='continue');expect(continued.attempt).not.toBe(firstAttempt);
 for(const [id,home] of [['G1','Sparkit'],['M1','Mallow']]){await click(page,`[data-creature="${id}"]`);await click(page,`[data-home="${home}"]`);}await next(page);await run(page);await next(page);await run(page);await next(page);await click(page,'[data-clue="color"]');await next(page);await click(page,'[data-creature="T"]');await click(page,'[data-home="Sparkit"]');await next(page);await run(page);for(let index=0;index<2;index++){await click(page,'[data-action="test-next"]');await run(page);}await next(page);await next(page);await click(page,'[data-action="grandma-start"]');await click(page,'[data-pick="mail"][data-value="game"]');await click(page,'[data-action="mail"]');await next(page);for(const id of ['photos','email','music','voice']){await click(page,`[data-app-open="${id}"]`);await page.locator('[data-action="app-close"]').first().click();}await click(page,'[data-app-answer="plays"]');await next(page);await click(page,'[data-real="real-clue"][data-value="grass"]');await click(page,'[data-real="real-fix"][data-value="places"]');await next(page);
 await expect(page.locator('main')).toHaveAttribute('data-step','12');await expect.poll(()=>captured.events().some(event=>event.type==='complete'&&event.step===12)).toBe(true);expect(captured.events().some(event=>event.type==='wrong')).toBe(true);
 for(const batch of captured.batches){expect(Object.keys(batch)).toEqual(['events']);expect(batch.events.length).toBeGreaterThan(0);expect(batch.events.length).toBeLessThanOrEqual(50);for(const event of batch.events){expect(Object.keys(event)).toEqual(fields);expect(event.v).toBe(3);if(event.type!=='attempt_start'){expect(event.from).toBeNull();expect(event.via).toBeNull();}expect(event.lesson).toBe('how-ai-learns');expect(event.build).toMatch(/^[a-f0-9]{12}$/);expect(event.attempt).toMatch(/^[a-f0-9]{16}$/);expect(types).toContain(event.type);expect(event.step).toBeGreaterThanOrEqual(1);expect(event.step).toBeLessThanOrEqual(12);expect(event.active_ms).toBeGreaterThanOrEqual(0);expect(['phone','desktop']).toContain(event.device);}}
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ml-attempt')))).toEqual([]);expect(await page.evaluate(()=>Object.keys(sessionStorage).filter(key=>key.startsWith('ml-attempt')))).toEqual([]);expect(await context.cookies()).toEqual([]);
});

for(const mode of ['nolog','gpc','dnt'])test(`${mode} disables lesson analytics`,async({page})=>{const captured=await capture(page);if(mode!=='nolog')await page.addInitScript(value=>Object.defineProperty(navigator,value==='gpc'?'globalPrivacyControl':'doNotTrack',{value:value==='gpc'?true:'1'}),mode);await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/lesson/?from=newsletter'+(mode==='nolog'?'&nolog':''));await page.waitForTimeout(100);expect(captured.batches).toEqual([]);expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith('ml-attempt')))).toEqual([]);});

test('private report page renders aggregates and keeps its token out of local storage',async({page})=>{const token='fixture-only-not-a-real-token';await page.route('**/api/learn-stats',async route=>{expect(route.request().headers().authorization).toBe('Bearer '+token);await route.fulfill({json:{dryRun:true,lessons:{'how-ai-learns':{fresh_starts:2,continued_sessions:1,completions:1,completion_rate:.5,completion_seconds:{median:40,p25:40,p75:40},device:{phone:1,desktop:2},steps:[{step:1,loads:2,avg_visible_seconds:10,wrong:1}],drop_off:{1:1},daily:[{day:'2026-01-01',starts:2,completions:1}]}}}});});await page.goto('/admin/learn');await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');await page.getByLabel('Report token').fill(token);await page.getByRole('button',{name:'Load reports'}).click();await expect(page.getByRole('status')).toContainText('dry-run');await expect(page.getByRole('table',{name:'Step funnel'})).toHaveCount(1);expect(await page.evaluate(()=>Object.values(localStorage).includes('fixture-only-not-a-real-token'))).toBe(false);expect(await page.evaluate(()=>sessionStorage.getItem('ml-report-token'))).toBe(token);await page.getByRole('button',{name:'Forget token'}).click();expect(await page.evaluate(()=>sessionStorage.getItem('ml-report-token'))).toBeNull();});
