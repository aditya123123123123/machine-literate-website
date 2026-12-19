import {test, expect} from '@playwright/test';
import {readFile, mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {liveSnapshot, emptyLesson} from './fixtures/learn-stats.mjs';
const require = createRequire(import.meta.url);
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');
import {linkSnapshot} from './fixtures/link-stats.mjs';
const fixtureToken = 'admin-dashboard-fixture-only';
test.beforeEach(async ({page}) => { await page.route('**/api/link-stats', route => route.fulfill({json:linkSnapshot})); });
async function signIn(page, payload = liveSnapshot) {
  await page.route('**/api/learn-stats', route => route.fulfill({json: payload}));
  await page.goto('/admin/learn');
  await page.getByLabel('Report token').fill(fixtureToken);
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect(page.getByRole('button', {name: 'Refresh'})).toBeVisible();
}
async function accessibility(page) {
  await page.evaluate(axeSource);
  const violations = await page.evaluate(async () => (await axe.run()).violations.filter(item => ['serious', 'critical'].includes(item.impact)));
  expect(violations).toEqual([]);
}


test('old reports and tied arrivals do not invent attribution or a top-source insight', async ({page}) => {
 const data=structuredClone(liveSnapshot);delete data.lessons['how-ai-learns'].sources;
 await signIn(page,data);
 await expect(page.locator('#source-via')).toContainText('Before tracking16 starts · — finishes');
 await expect(page.locator('#insights')).not.toContainText('Top arrival');
 data.lessons['how-ai-learns'].sources={from:[],via:[{key:'search',starts:5,completions:1},{key:'social',starts:5,completions:0}]};
 await page.unroute('**/api/learn-stats');
 await page.route('**/api/learn-stats',route=>route.fulfill({json:data}));
 await page.getByRole('button',{name:'Refresh'}).click();
 await expect(page.locator('#source-via')).toContainText('Search engine');
 await expect(page.locator('#insights')).not.toContainText('Top arrival');
});

const metric = (page, name) => page.locator('.metric').filter({has: page.getByText(name, {exact: true})}).locator('.metric-value');

for (const viewport of [{width: 1280, height: 900}, {width: 390, height: 844}]) {
  test(`snapshot dashboard is accurate, accessible and fits ${viewport.width}px`, async ({page, context}, testInfo) => {
    await page.setViewportSize(viewport);
    const requests = [], errors = [];
    page.on('request', request => requests.push(request.url()));
    page.on('pageerror', error => errors.push(error.message));
    await signIn(page);
    await expect(page.getByRole('heading', {name: 'Lesson analytics'})).toBeVisible();
    await expect(page.locator('#lesson-name')).toHaveText('Lesson 1 · How AI Learns');
    await expect(metric(page, 'Started')).toHaveText('16');
    await expect(metric(page, 'Finished')).toHaveText('2');
    await expect(metric(page, 'Finish rate')).toHaveText('13%');
    await expect(metric(page, 'Median finish time')).toHaveText('4:39');
    await expect(metric(page, 'Came back')).toHaveText('2');
    await expect(page.getByText('Based on 2 finishes')).toBeVisible();
    const table = page.getByRole('table', {name: 'Step funnel'});
    await expect(table.getByRole('row')).toHaveCount(13);
    await expect(table.getByRole('row').filter({has: page.getByRole('rowheader', {name: 'Step 1', exact: true})})).toContainText('10 stopped');
    await expect(page.locator('.biggest-leak')).toHaveCount(1);
    await expect(page.locator('#insights')).toContainText('10 of 16 runs (63%) stopped at step 1.');
    await expect(page.locator('#insights')).toContainText('Step 2 — 4 wrong answers across 7 runs.');
    await expect(page.locator('#insights')).toContainText('Step 10 (56s avg).');
    await expect(page.locator('#insights')).toContainText('71% desktop.');
    await expect(page.getByRole('heading', {name: 'Where starts come from'})).toBeVisible();
    const links = page.getByRole('table', {name: 'Email link clicks', exact:true});
    await expect(links.getByRole('columnheader')).toHaveText(['Link','Person','Real clicks','Scanners','First real click','Last click']);
    await expect(links.locator('tbody tr').first().locator('th,td')).toHaveText(['smith-dalton','Oumar','2','4','Dec 15, 3:42 PM','Dec 15, 3:45 PM']);
    await expect(links.locator('tbody tr').nth(1).locator('th,td')).toHaveText(['lee-school','Ajax','0','1','—','Dec 15, 3:30 PM']);
    const people = page.getByRole('table', {name:'Outreach by person', exact:true});
    await expect(people.getByRole('columnheader')).toHaveText(['Person','Emails sent','Real clicks','Click rate','Scanner clicks']);
    await expect(people.locator('tbody tr').nth(0).locator('th,td')).toHaveText(['Oumar','40','6','15%6 of 40','4']);
    await expect(people.locator('tbody tr').nth(1).locator('th,td')).toHaveText(['Ajax','25','2','8%2 of 25','1']);
    await expect(people.locator('tbody tr').nth(2).locator('th,td')).toHaveText(['Lee','10','0','0%0 of 10','0']);
    await expect(people.locator('tbody tr').nth(3).locator('th,td')).toHaveText(['Sam','0','1','—','0']);
    if (viewport.width === 390) for (const scroll of await page.locator('.links-scroll').all()) expect(await scroll.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    await expect(page.locator('#source-from li').first()).toHaveText('Newsletter8 starts · 1 finish');
    await expect(page.locator('#source-via li').first()).toHaveText('Our homepage9 starts · 1 finish');
    await expect(page.locator('#source-via')).toContainText('Before tracking');
    await expect(page.locator('#insights')).toContainText('Our homepage — 9 of 14 starts since source tracking began.');
    expect(await page.locator('#source-via .funnel-fill').first().getAttribute('width')).toBe('56.25');
    await expect(page.locator('#daily-chart [data-day]')).toHaveCount(4);
    await expect(page.locator('.chart-date')).toHaveText(['Dec 8', 'Dec 9', 'Dec 10', 'Dec 11']);
    await expect(page.locator('#sample-note')).toHaveText('Early data — 16 runs. Treat percentages as rough. ');
    await expect(page.locator('#reports')).not.toContainText(/\b0 stopped/);
    expect(await page.locator('#metrics').evaluate(node => node.nextElementSibling.classList.contains('insights-section'))).toBe(true);
    expect(await page.locator('.insights-section').evaluate(node => !!(node.compareDocumentPosition(document.querySelector('.funnel-panel')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await expect(page.locator('.hardest-step th')).toHaveText('Step 2');
    await expect(page.locator('.chart-value')).toHaveText(['7', '1', '4', '0', '3', '1', '2', '0']);
    if (viewport.width === 390) expect((await page.locator('.funnel-panel').boundingBox()).height).toBeLessThan(700);
    const ticks = await page.locator('#daily-chart > svg > .chart-label:not(.chart-date)').allTextContents();
    expect(ticks).toEqual(['0', '2', '4', '6', '8']);
    await expect(page.locator('#updated')).toHaveText(/^Updated [A-Z][a-z]{2} \d{1,2}(?:,| at) .+ (?:[A-Z]{2,5}|GMT[+-]\d+(?::\d+)?)$/);
    await expect(page.locator('#status')).toHaveClass('sr-only', {timeout: 5000});
    await expect(page.getByRole('status')).toHaveText('Reports loaded.');
    const values = await page.locator('.metric-value').evaluateAll(nodes => nodes.map(node => ({font: getComputedStyle(node).fontSize, y: node.getBoundingClientRect().y})));
    expect(new Set(values.map(value => value.font)).size).toBe(1);
    if (viewport.width === 1280) expect(new Set(values.map(value => value.y)).size).toBe(1);
    const day = page.locator('[data-day="2026-12-08"]');
    await expect(day).toHaveAttribute('aria-label', '2026-12-08: 7 started, 1 finished');
    await day.focus();
    await expect(day.locator('.day-tip')).toHaveCSS('visibility', 'visible');
    await page.locator('#dashboard-heading').focus();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(requests.every(url => new URL(url).origin === new URL(page.url()).origin)).toBe(true);
    expect(requests.some(url => /google|_vercel|insights\/script/.test(url))).toBe(false);
    expect(requests.some(url => url.includes(fixtureToken))).toBe(false);
    expect(await context.cookies()).toEqual([]);
    await accessibility(page);
    expect(errors).toEqual([]);
    if (process.env.ADMIN_SCREENSHOTS && testInfo.project.name === 'chromium') {
      await mkdir(process.env.ADMIN_SCREENSHOTS, {recursive: true});
      await page.screenshot({path: `${process.env.ADMIN_SCREENSHOTS}/${viewport.width === 1280 ? 'desktop' : 'mobile'}.png`, fullPage: true});
    }
  });
}

test('login, refresh, reload and forgetting preserve the token boundary', async ({page}, testInfo) => {
  await page.setViewportSize({width: 1280, height: 900});
  const requests = [];
  await page.route('**/api/learn-stats', route => {
    requests.push(route.request());
    return route.fulfill({json: liveSnapshot});
  });
  await page.goto('/admin/learn');
  await accessibility(page);
  if (process.env.ADMIN_SCREENSHOTS && testInfo.project.name === 'chromium') {
    await mkdir(process.env.ADMIN_SCREENSHOTS, {recursive: true});
    await page.screenshot({path: `${process.env.ADMIN_SCREENSHOTS}/login.png`, fullPage: true});
  }
  await page.getByLabel('Report token').fill(fixtureToken);
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect(page.locator('#updated')).toContainText('Updated');
  await page.getByRole('button', {name: 'Refresh'}).click();
  await expect.poll(() => requests.length).toBe(2);
  await expect(page.getByRole('status')).toHaveText('Reports loaded.');
  for (const request of requests) {
    expect(request.method()).toBe('GET');
    expect(request.headers().authorization).toBe(`Bearer ${fixtureToken}`);
    expect(request.headers().referer).toBeUndefined();
    expect(request.headers().cookie).toBeUndefined();
    expect(new URL(request.url()).search).toBe('');
  }
  await page.reload();
  await expect(page.getByLabel('Report token')).toHaveValue(fixtureToken);
  expect(requests).toHaveLength(2); // Reload does not silently send stored credentials.
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect(page.locator('#reports')).toBeVisible();
  await page.getByRole('button', {name: 'Forget token'}).click();
  await expect(page.locator('#reports')).toBeHidden();
  await expect(page.getByLabel('Report token')).toHaveValue('');
  expect(await page.evaluate(() => sessionStorage.getItem('ml-report-token'))).toBeNull();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(fixtureToken);
});

test('multiple lessons, missing UTC days and untrusted names render safely', async ({page}) => {
  const data = structuredClone(liveSnapshot);
  const other = '<img src=x onerror=alert(1)>';
  data.lessons[other] = {...structuredClone(emptyLesson), daily: [{day: '2026-03-07', starts: 1, completions: 0}, {day: '2026-03-09', starts: 2, completions: 1}], steps: [{step: 3, loads: 0, wrong: 0, avg_visible_seconds: null}]};
  await signIn(page, data);
  await page.getByLabel('Lesson', {exact: true}).selectOption(other);
  await expect(page.locator('#lesson-name')).toContainText('<Img');
  await expect(page.locator('#lesson-name img')).toHaveCount(0);
  await expect(page.locator('#daily-chart [data-day]')).toHaveCount(3);
  await expect(page.locator('[data-day="2026-03-08"]')).toHaveAttribute('aria-label', '2026-03-08: 0 started, 0 finished');
  await expect(page.getByRole('table', {name: 'Step funnel'}).getByRole('row')).toHaveCount(4);
  await expect(metric(page, 'Finish rate')).toHaveText('—');
});

for (const lessons of [{'how-ai-learns': emptyLesson}, {}]) test(`empty report handles ${Object.keys(lessons).length} lessons without bogus numbers`, async ({page}) => {
  await signIn(page, {dryRun: true, lessons});
  await expect(page.getByRole('status')).toContainText('dry-run');
  await expect(page.getByText('No daily activity yet.')).toBeVisible();
  await expect(page.locator('#source-from')).toHaveText('No tagged starts yet — share links like machineliterate.org/lesson/?from=newsletter');
  await expect(page.locator('#source-via')).toHaveText('No fresh starts yet.');
  await expect(page.getByText('No device activity yet.')).toBeVisible();
  await expect(page.locator('#insights')).toBeHidden();
  await expect(page.locator('#reports')).not.toContainText(/NaN|Infinity|undefined/);
  await expect(metric(page, 'Median finish time')).toHaveText('—');
  await accessibility(page);
});

test('authentication and refresh failures are recoverable without exposing server text', async ({page}) => {
  let response = {status: 401, body: 'sensitive server detail'};
  await page.route('**/api/learn-stats', route => route.fulfill(response));
  await page.goto('/admin/learn');
  await page.getByLabel('Report token').fill(fixtureToken);
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect(page.getByRole('status')).toContainText('Token not accepted');
  expect(await page.evaluate(() => sessionStorage.getItem('ml-report-token'))).toBeNull();
  response = {json: liveSnapshot};
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect(page.locator('#reports')).toBeVisible();
  response = {status: 500, body: 'sensitive server detail'};
  await page.getByRole('button', {name: 'Refresh'}).click();
  await expect(page.getByRole('status')).toContainText('Showing the last loaded report.');
  await expect(page.getByRole('status')).not.toContainText('sensitive');
  await expect(metric(page, 'Started')).toHaveText('16');
  response = {json: liveSnapshot};
  await page.getByRole('button', {name: 'Refresh'}).click();
  await expect(page.getByRole('status')).toHaveText('Reports loaded.');
});

test('forgetting during an in-flight request cannot restore the report or token', async ({page}) => {
  let release;
  await page.route('**/api/learn-stats', async route => { await new Promise(resolve => {release = resolve;}); await route.fulfill({json: liveSnapshot}); });
  await page.goto('/admin/learn');
  await page.getByLabel('Report token').fill(fixtureToken);
  await page.getByRole('button', {name: 'Load reports'}).click();
  await expect.poll(() => !!release).toBe(true);
  await page.getByRole('button', {name: 'Forget token'}).click();
  release();
  await expect(page.getByRole('status')).toHaveText('Token forgotten.');
  await expect(page.locator('#reports')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('ml-report-token'))).toBeNull();
});

for (const dryRun of [true,false]) test(`email link empty state (dryRun=${dryRun})`, async ({page}) => {
  await page.route('**/api/link-stats', route => route.fulfill({json:{dryRun,links:dryRun?linkSnapshot.links:[]}}));
  await signIn(page);
  await expect(page.locator('.links-panel')).toBeHidden();
  await expect(page.locator('#outreach-people')).toHaveText('No outreach links yet.');
});
test('email link failure cannot break lesson report and uses the same private request options', async ({page}) => {
  let request;
  await page.route('**/api/link-stats', route => {request=route.request();return route.fulfill({status:503,body:'private server details'});});
  await signIn(page);
  await expect(page.locator('#link-clicks')).toHaveText("Couldn't load link clicks");
  await expect(metric(page,'Started')).toHaveText('16');
  expect(request.headers().authorization).toBe(`Bearer ${fixtureToken}`);
  expect(request.headers().referer).toBeUndefined();expect(request.headers().cookie).toBeUndefined();
  await accessibility(page);
});
test('slow link requests do not delay lessons and cannot restore forgotten data', async ({page}) => {
  let release;
  await page.route('**/api/link-stats', async route => {await new Promise(resolve=>{release=resolve;});await route.fulfill({json:linkSnapshot});});
  await signIn(page);
  await expect(metric(page,'Started')).toHaveText('16');
  await expect.poll(()=>!!release).toBe(true);
  await page.getByRole('button',{name:'Forget token'}).click();release();
  await expect(page.locator('#link-clicks')).toBeEmpty();
  await expect(page.locator('#reports')).toBeHidden();
});

test('send-count form adds and undoes with private options, dry-run notice and stats refresh', async ({page}) => {
  const requests = []; let reads = 0;
  await page.route('**/api/link-stats', route => { reads++; return route.fulfill({json:linkSnapshot}); });
  await page.route('**/api/outreach-sends', route => { requests.push(route.request()); return route.fulfill({json:{dryRun:true}}); });
  await signIn(page);
  await expect(page.locator('#known-people option')).toHaveCount(4);
  await page.getByLabel('Person', {exact:true}).fill('oumar');
  await page.getByLabel('Emails sent', {exact:true}).fill('40');
  await page.getByRole('button', {name:'Add', exact:true}).click();
  await expect(page.locator('#sends-status')).toHaveText('Preview only: nothing saved');
  await expect.poll(()=>reads).toBe(2);
  expect(requests[0].method()).toBe('POST'); expect(requests[0].postDataJSON()).toEqual({person:'oumar',emails:40});
  await page.getByLabel('Emails sent', {exact:true}).fill('');
  await page.getByRole('button', {name:'Undo last', exact:true}).click();
  await expect.poll(()=>reads).toBe(3);
  expect(requests[1].method()).toBe('DELETE'); expect(requests[1].postDataJSON()).toEqual({person:'oumar'});
  for(const request of requests) { expect(request.headers().authorization).toBe(`Bearer ${fixtureToken}`); expect(request.headers().referer).toBeUndefined(); expect(request.headers().cookie).toBeUndefined(); expect(new URL(request.url()).search).toBe(''); }
  await accessibility(page);
});
test('send-count error stays inline and recovers without breaking reports', async ({page}) => {
  let fail = true;
  await page.route('**/api/outreach-sends', route => route.fulfill(fail ? {status:503,body:'private server detail'} : {json:{dryRun:false}}));
  await signIn(page);
  await page.getByLabel('Person', {exact:true}).fill('ajax'); await page.getByLabel('Emails sent', {exact:true}).fill('25');
  await page.getByRole('button', {name:'Add', exact:true}).click();
  await expect(page.locator('#sends-status')).toContainText("Couldn't save email counts");
  await expect(page.locator('#sends-status')).not.toContainText('private'); await expect(metric(page,'Started')).toHaveText('16');
  fail = false; await page.getByRole('button', {name:'Add', exact:true}).click();
  await expect(page.locator('#sends-status')).toHaveText('Emails added.'); await accessibility(page);
});
test('forgetting in-flight email counts clears the form and prevents late refresh', async ({page}) => {
  let release;
  await page.route('**/api/outreach-sends', async route => { await new Promise(resolve=>{release=resolve;}); await route.fulfill({json:{dryRun:true}}); });
  await signIn(page); await page.getByLabel('Person', {exact:true}).fill('oumar'); await page.getByLabel('Emails sent', {exact:true}).fill('40');
  await page.getByRole('button', {name:'Add', exact:true}).click(); await expect.poll(()=>!!release).toBe(true);
  await page.getByRole('button', {name:'Forget token'}).click(); release();
  await expect(page.locator('#outreach-people')).toBeEmpty(); await expect(page.locator('#sends-status')).toBeEmpty(); await expect(page.locator('#outreach-person')).toHaveValue(''); await expect(page.locator('#reports')).toBeHidden();
});
test('optional link panel stays hidden for person-only outreach', async ({page}) => {
  await page.route('**/api/link-stats', route=>route.fulfill({json:{...linkSnapshot,links:[]}}));
  await signIn(page); await expect(page.getByRole('table', {name:'Outreach by person',exact:true})).toBeVisible(); await expect(page.locator('.links-panel')).toBeHidden();
});

test('blocked session storage still allows reports without falling back to local storage', async ({page}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {throw new DOMException('Blocked', 'SecurityError');};
  });
  await signIn(page);
  await expect(page.getByRole('status')).toContainText('Tab storage is unavailable');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
