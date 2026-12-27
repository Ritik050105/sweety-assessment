import { test, expect } from '@playwright/test';

test('an unreadable successful login response is shown as a recoverable error', async ({ page }) => {
  await page.goto('/');
  await page.route('**/api/auth/login', route => route.fulfill({status:200,contentType:'text/html',body:'<html>Temporary proxy page</html>'}));
  await page.getByLabel('Email',{exact:true}).fill('demo@sweety.example');
  await page.getByLabel('Password',{exact:true}).fill('SweetyDemo2026!');
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('server response');
  await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
});

test('network failure offers retry, and retry restores the login screen', async ({ page }) => {
  await page.route('**/api/auth/me', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Cannot reach Sweety');
  await page.unroute('**/api/auth/me');
  await page.getByRole('button',{name:'Retry connection'}).click();
  await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('native reading validation blocks bad input before any write request', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email',{exact:true}).fill('demo@sweety.example');
  await page.getByLabel('Password',{exact:true}).fill('SweetyDemo2026!');
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Hello, Demo User.'})).toBeVisible();
  let writes=0;
  await page.route('**/api/readings', route => { writes++; return route.abort(); });
  const value=page.getByLabel('Glucose value');
  for(const input of ['', '39', '601', '100.5']) {
    await value.fill(input);
    await page.getByRole('button',{name:'Add reading',exact:true}).click();
    expect(await value.evaluate(el=>el.validity.valid)).toBe(false);
  }
  await value.fill('100');
  const date=page.getByLabel('Reading date (UTC)',{exact:true});
  const tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10);
  await date.fill(tomorrow);
  await page.getByRole('button',{name:'Add reading',exact:true}).click();
  expect(await date.evaluate(el=>el.validity.rangeOverflow)).toBe(true);
  expect(writes).toBe(0);
});

