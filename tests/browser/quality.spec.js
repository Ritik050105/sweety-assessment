import { test, expect } from '@playwright/test';
test('public notices, unknown-page recovery and keyboard skip link', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page.getByRole('heading',{name:'Privacy & cookies'})).toBeVisible();
  await expect(page.getByText('On the hosted demo, requests and stored data are processed by Render.',{exact:false})).toBeVisible();
  await page.getByRole('link',{name:'Demo terms',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Demo terms',exact:true})).toBeVisible();
  await page.goto('/not-a-page');
  await expect(page.getByRole('heading',{name:'A little off track.'})).toBeVisible();
  await page.getByRole('link',{name:'Return to Sweety'}).click();
  await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
test('reduced motion and core text contrast', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const login=page.getByRole('button',{name:'Log in',exact:true});
  await login.hover();
  expect(await login.evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  expect(await login.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
  const contrast=(hex1,hex2)=>{
    const lum=hex=>{const c=hex.match(/\w\w/g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
    const [a,b]=[lum(hex1),lum(hex2)].sort((a,b)=>b-a);return (a+.05)/(b+.05);
  };
  for(const pair of [['203b37','ffffff'],['566c62','f4f7f5'],['146b5d','ffffff'],['923d30','fff0ed']])expect(contrast(...pair)).toBeGreaterThanOrEqual(4.5);
});

