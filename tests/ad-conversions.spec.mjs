import { test, expect } from '@playwright/test';
const ADS_TAG = 'AW-18570894075';
const ADS_WAITLIST = 'AW-18570894075/BG0tCNbLksAdEPu1pZdF';
const commands = page => page.evaluate(() => (window.dataLayer || []).map(entry => Array.from(entry)));
async function setup(page, request, baseURL, { path = '/', hostname = 'machineliterate.org' } = {}) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === hostname) {
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true } });
      return route.fulfill({ response: await request.get(baseURL + url.pathname + url.search) });
    }
    if (url.hostname === 'www.googletagmanager.com') return route.fulfill({ contentType: 'text/javascript', body: '// No Google network access in tests.' });
    return route.abort();
  });
  await page.goto(`https://${hostname}${path}`);
}
test.afterEach(async ({ page }) => {
  for (const c of await commands(page)) if (c[0] === 'consent') for (const key of ['ad_storage', 'ad_personalization']) if (key in c[2]) expect(c[2][key]).toBe('denied');
});
for (const param of ['gclid', 'gbraid', 'wbraid']) test(`${param} grants only ad user data and persists a boolean within the tab`, async ({ page, context, request, baseURL }) => {
  await setup(page, request, baseURL, { path: `/?${param}=fake-click` });
  let q = await commands(page);
  expect(q[0][2]).toEqual({ ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  expect(q).toContainEqual(['consent', 'update', { ad_user_data: 'granted' }]);
  expect(q).toContainEqual(['set', 'url_passthrough', true]);
  expect(q).toContainEqual(['config', ADS_TAG, { allow_ad_personalization_signals: false }]);
  expect(q.some(c => c[1] === 'ads_data_redaction')).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem('ml-ad-visit'))).toBe('1');
  expect(await page.evaluate(() => localStorage.getItem('ml-ad-visit'))).toBeNull();
  await page.goto('https://machineliterate.org/get-involved');
  q = await commands(page);
  expect(q).toContainEqual(['consent', 'update', { ad_user_data: 'granted' }]);
  expect(q).toContainEqual(['set', 'url_passthrough', true]);
  await page.getByRole('button', { name: 'No thanks' }).click();
  expect(await context.cookies()).toEqual([]);
});
test('retired signup events are ignored; volunteer events contain role only', async ({ page, request, baseURL }) => {
 await setup(page,request,baseURL,{path:'/?gclid=fake-click'});
 await page.evaluate(()=>{mlTrack('waitlist_signup',{role:'parent'});mlTrack('volunteer_signup',{role:'tutor',email:'private@example.com',name:'Private Name'});});
 expect((await commands(page)).filter(c=>c[0]==='event')).toEqual([['event','volunteer_signup',{role:'tutor',send_to:'G-VY51YYZ1TL'}]]);
 expect(JSON.stringify(await commands(page))).not.toMatch(/private@example|Private Name|BG0tCNbLksAdEPu1pZdF/);
});
