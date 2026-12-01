import { readdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const pages = readdirSync(new URL('../public/', import.meta.url)).filter(name => name.endsWith('.html')).sort();
const measurementId = 'G-VY51YYZ1TL';
const commands = page => page.evaluate(() => (window.dataLayer || []).map(entry => Array.from(entry)));
const banner = page => page.getByRole('region', { name: 'Analytics cookie choice' });
const choice = page => page.evaluate(() => localStorage.getItem('ml-analytics-consent'));
const updates = async page => (await commands(page)).filter(entry => entry[0] === 'consent' && entry[1] === 'update');

// Applies to every consent path, including signup and reload tests below.
test.afterEach(async ({ page }) => {
  for (const command of await commands(page)) {
    if (command[0] !== 'consent') continue;
    for (const key of ['ad_storage', 'ad_user_data', 'ad_personalization']) {
      if (key in command[2]) expect(command[2][key]).toBe('denied');
    }
  }
});

// All simulated production traffic is intercepted: never visit production or Google.
async function production(page, request, baseURL, hostname = 'machineliterate.org', result = { ok: true }, status = 200) {
  const external = [];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === hostname) {
      if (url.pathname === '/api/waitlist') {
        expect(route.request().method()).toBe('POST');
        return route.fulfill({ status, json: result });
      }
      const response = await request.get(`${baseURL}${url.pathname}${url.search}`);
      return route.fulfill({ response });
    }
    external.push(url.href);
    if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js') {
      return route.fulfill({ contentType: 'text/javascript', body: '// Harmless GA stub; inspect the real initialization queue.' });
    }
    return route.abort();
  });
  await page.goto(`https://${hostname}/`, { waitUntil: 'networkidle' });
  return external;
}

for (const hostname of ['machineliterate.org', 'www.machineliterate.org']) {
  test(`production consent precedes config, without cookies or GTM: ${hostname}`, async ({ page, context, request, baseURL }) => {
    const external = await production(page, request, baseURL, hostname);
    expect(external).toEqual([`https://www.googletagmanager.com/gtag/js?id=${measurementId}`]);
    const queue = await commands(page);
    await expect(banner(page)).toBeVisible();
    expect(await choice(page)).toBeNull();
    expect(await updates(page)).toEqual([]);
    expect(queue).toHaveLength(4);
    expect(queue[0]).toEqual(['consent', 'default', {
      ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }]);
    expect(queue[1][0]).toBe('js');
    expect(queue[2]).toEqual(['config', measurementId, { allow_google_signals: false, allow_ad_personalization_signals: false }]);
    expect(queue[3]).toEqual(['config', 'AW-18570894075', { allow_ad_personalization_signals: false }]);
    expect(await page.locator('script[src*="googletagmanager"]').evaluate(script => script.async)).toBe(true);
    expect(external.join(' ')).not.toMatch(/gtm\.js|GTM-WMD4BZZK/);
    expect(await context.cookies()).toEqual([]);
  });
}

for (const hostname of ['preview.vercel.app', 'machineliterate.org.example.com', 'machineliterate.com']) {
  test(`GA does nothing on non-production hostname ${hostname}`, async ({ page, request, baseURL, context }) => {
    const external = await production(page, request, baseURL, hostname);
    await page.evaluate(() => window.mlTrack?.('waitlist_signup', { role: 'parent' }));
    await expect(banner(page)).toHaveCount(0);
    await expect(page.locator('[data-cookie-settings]')).toBeHidden();
    expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined');
    expect(await page.evaluate(() => typeof window.dataLayer)).toBe('undefined');
    expect(external).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
}

for (const path of pages) {
  test(`GA is loaded once but inactive on localhost: ${path}`, async ({ page, context }) => {
    const googleRequests = [];
    page.on('request', request => { if (/google-analytics|googletagmanager/.test(request.url())) googleRequests.push(request.url()); });
    await page.goto(`/${path}`, { waitUntil: 'networkidle' });
    await expect(page.locator('footer [data-cookie-settings]')).toHaveCount(1);
    const scripts = page.locator('head script[src="assets/ga.js"]');
    await expect(scripts).toHaveCount(1);
    expect(await scripts.evaluate(script => script.defer)).toBe(true);
    await expect(banner(page)).toHaveCount(0);
    await expect(page.locator('[data-cookie-settings]')).toBeHidden();
    expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined');
    expect(await page.evaluate(() => typeof window.dataLayer)).toBe('undefined');
    await page.evaluate(() => window.mlTrack?.('waitlist_signup', { role: 'parent' }));
    expect(googleRequests).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
}

for (const hostname of ['machineliterate.org', 'www.machineliterate.org']) {
  test(`Allow persists and precedes the first page view on reload: ${hostname}`, async ({ page, request, baseURL }) => {
    await production(page, request, baseURL, hostname);
    await banner(page).getByRole('button', { name: 'Allow', exact: true }).click();
    expect(await choice(page)).toBe('granted');
    expect(await updates(page)).toEqual([['consent', 'update', { analytics_storage: 'granted' }]]);
    await expect(banner(page)).toBeHidden();
    await page.reload();
    await expect(banner(page)).toBeHidden();
    const queue = await commands(page);
    expect(queue).toHaveLength(5);
    expect(queue[0][1]).toBe('default');
    expect(queue[0][2].analytics_storage).toBe('denied');
    expect(queue[1]).toEqual(['consent', 'update', { analytics_storage: 'granted' }]);
    expect(queue[2][0]).toBe('js');
    expect(queue[3]).toEqual(['config', measurementId, { allow_google_signals: false, allow_ad_personalization_signals: false }]);
    expect(queue[4]).toEqual(['config', 'AW-18570894075', { allow_ad_personalization_signals: false }]);
  });

  test(`No thanks persists without a grant: ${hostname}`, async ({ page, context, request, baseURL }) => {
    await production(page, request, baseURL, hostname);
    await banner(page).getByRole('button', { name: 'No thanks' }).click();
    expect(await choice(page)).toBe('denied');
    expect(await updates(page)).toEqual([]);
    await expect(banner(page)).toBeHidden();
    await page.reload();
    await expect(banner(page)).toBeHidden();
    expect(await choice(page)).toBe('denied');
    expect(await commands(page)).toHaveLength(4);
    expect(await updates(page)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });

  test(`settings revoke immediately and clear both GA cookie scopes: ${hostname}`, async ({ page, context, request, baseURL }) => {
    await production(page, request, baseURL, hostname);
    await banner(page).getByRole('button', { name: 'Allow', exact: true }).click();
    await context.addCookies([
      { name: '_ga', value: 'host-test', url: `https://${hostname}/` },
      { name: '_ga_TEST', value: 'host-stream-test', url: `https://${hostname}/` },
      { name: '_ga', value: 'domain-test', domain: '.machineliterate.org', path: '/' },
      { name: '_ga_TEST', value: 'domain-stream-test', domain: '.machineliterate.org', path: '/' },
      { name: 'unrelated', value: 'keep', url: `https://${hostname}/` },
    ]);
    expect((await context.cookies()).filter(cookie => cookie.name.startsWith('_ga')).length).toBeGreaterThanOrEqual(2);
    const settings = page.getByRole('button', { name: 'Cookie settings' });
    await settings.click();
    expect(await choice(page)).toBeNull();
    await expect(banner(page)).toBeVisible();
    await expect(banner(page).getByRole('button', { name: 'Allow', exact: true })).toBeFocused();
    expect((await updates(page)).at(-1)).toEqual(['consent', 'update', { analytics_storage: 'denied' }]);
    expect((await context.cookies()).map(cookie => cookie.name)).toEqual(['unrelated']);
    await banner(page).getByRole('button', { name: 'No thanks' }).click();
    await expect(settings).toBeFocused();
    expect(await choice(page)).toBe('denied');
    await page.reload();
    await expect(banner(page)).toBeHidden();
    expect(await updates(page)).toEqual([]);
    expect((await context.cookies()).map(cookie => cookie.name)).toEqual(['unrelated']);
    // A prior decline can also be changed to an explicit grant.
    await settings.click();
    await banner(page).getByRole('button', { name: 'Allow', exact: true }).click();
    expect(await choice(page)).toBe('granted');
  });
}

for (const path of pages) {
  test(`production footer settings work on ${path}`, async ({ page, request, baseURL }) => {
    await production(page, request, baseURL);
    await banner(page).getByRole('button', { name: 'No thanks' }).click();
    await page.goto(`https://machineliterate.org/${path}`);
    await expect(banner(page)).toBeHidden();
    await page.getByRole('button', { name: 'Cookie settings' }).click();
    await expect(banner(page)).toBeVisible();
    await expect(banner(page).getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  });
}

