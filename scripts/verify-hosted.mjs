import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
const origin = process.env.HOSTED_URL;
if (!origin || !origin.startsWith('https://')) throw new Error('Set HOSTED_URL to the approved HTTPS demo.');
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : undefined, headless:true });
const context = await browser.newContext({ viewport:{width:1440,height:1100} });
const page = await context.newPage();
page.setDefaultTimeout(30000);
const failures=[];page.on('pageerror',e=>failures.push(e.message));
const password = randomBytes(16).toString('hex');
const email = 'release-' + Date.now() + '@sweety.example';
const headers = { origin, 'x-sweety-request':'1' };
const request = async (ctx,path,method='GET',data,extra={}) => ctx.request.fetch(origin+'/api'+path,{method,data,headers:{...headers,...extra}});
let second;
const created=[];
const output={origin,revision:process.env.DEPLOY_REVISION,checkedAt:new Date().toISOString(),checks:[]};
const check=(name,value)=>{assert.ok(value,name);output.checks.push(name);};
try {
  const health=await request(context,'/health');check('HTTPS health 200',health.status()===200);
  const today=(await health.json()).today;
  await page.goto(origin,{waitUntil:'networkidle',timeout:120000});
  await page.getByRole('button',{name:'New to Sweety? Create an account'}).click();
  await page.getByLabel('Name',{exact:true}).fill('Release Check');
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await page.getByRole('heading',{name:'Hello, Release Check.'}).waitFor();
  check('HTTPS UI registration',true);
  const cookie=(await context.cookies()).find(c=>c.name==='sweety_session');
  check('Secure HttpOnly SameSite=Strict cookie',cookie?.secure && cookie.httpOnly && cookie.sameSite==='Strict');
  const value=page.getByLabel('Glucose value');
  await value.fill('95');
  await page.getByRole('button',{name:'Add reading',exact:true}).click();
  await page.getByText('95 mg/dL',{exact:true}).waitFor();
  await value.fill('105');
  await page.getByRole('button',{name:'Add reading',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'already have a reading'}).waitFor();
  check('UI create and duplicate-slot error',true);
  await page.getByRole('button',{name:'Edit Morning (fasting)',exact:true}).click();
  await value.fill('120');
  await page.getByRole('button',{name:'Save changes',exact:true}).click();
  await page.getByText('120 mg/dL',{exact:true}).waitFor();
  await page.reload();
  await page.getByText('120 mg/dL',{exact:true}).waitFor();
  check('UI update persists after reload',true);
  const list=await (await request(context,'/readings?date='+today)).json();
  const id=list.readings[0].id;
  second=await browser.newContext();
  const reg=await request(second,'/auth/register','POST',{name:'Other synthetic user',email:'other-'+email,password});
  check('Second isolated synthetic account',reg.status()===201);
  check('Other user cannot list reading',(await (await request(second,'/readings?date='+today)).json()).readings.length===0);
  check('Other user cannot report reading',(await (await request(second,'/reports?type=daily&date='+today)).json()).count===0);
  check('Other user cannot update reading',(await request(second,'/readings/'+id,'PUT',{date:today,slot:'Morning (fasting)',value:600})).status()===404);
  check('Other user cannot delete reading',(await request(second,'/readings/'+id,'DELETE')).status()===404);
  check('Cross-origin mutation rejected',(await request(context,'/readings','POST',{date:today,slot:'After breakfast',value:100},{origin:'https://untrusted.example'})).status()===403);
  const future=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
  for(const body of [{date:future,slot:'After lunch',value:100},{date:today,slot:'After lunch',value:39},{date:today,slot:'After lunch',value:600.5}]){
    check('Hosted input rejected: '+JSON.stringify(body),(await request(context,'/readings','POST',body)).status()===400);
  }
  const first=today.slice(0,7)+'-01';
  const previousEnd=new Date(Date.parse(first)-86400000).toISOString().slice(0,10);
  const previousStart=previousEnd.slice(0,7)+'-01';
  for(const [date,value] of [[first,80],[previousStart,70],[previousEnd,90]]){
    const r=await request(context,'/readings','POST',{date,slot:'After breakfast',value});
    assert.equal(r.status(),201);created.push((await r.json()).reading.id);
  }
  const mtd=await (await request(context,'/reports?type=month-to-date&date='+today)).json();
  check('Inclusive month-to-date aggregate',mtd.count===2 && mtd.average===100 && mtd.highest===120 && mtd.lowest===80);
  const prev=await (await request(context,'/reports?type=monthly&date='+today)).json();
  check('Previous calendar month boundaries and aggregate',prev.start===previousStart && prev.end===previousEnd && prev.count===2 && prev.average===80);
  await page.getByRole('button',{name:'Previous month',exact:true}).click();
  await page.getByText('80.0',{exact:true}).waitFor();
  check('UI previous-month report',true);
  const samples=[];
  for(let i=0;i<10;i++){const start=performance.now();const r=await request(context,'/reports?type=monthly&date='+today);assert.equal(r.status(),200);samples.push(performance.now()-start);}
  samples.sort((a,b)=>a-b);
  output.performance={description:'10 sequential warm HTTPS report requests from professor; includes network latency, not a load test',p50Ms:Math.round(samples[4]),p95Ms:Math.round(samples[9])};
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Delete Morning (fasting)',exact:true}).click();
  await page.getByRole('status').filter({hasText:'Reading deleted.'}).waitFor();
  for(const rid of created) assert.equal((await request(context,'/readings/'+rid,'DELETE')).status(),204);
  check('UI deletion and synthetic reading cleanup',true);
  await page.getByRole('button',{name:'Log out',exact:true}).click();
  await page.getByRole('heading',{name:'Welcome back'}).waitFor();
  check('Logged-out API rejects access',(await request(context,'/readings?date='+today)).status()===401);
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await page.getByRole('heading',{name:'Hello, Release Check.'}).waitFor();
  check('HTTPS UI login',true);
  await page.getByRole('button',{name:'Log out',exact:true}).click();
  await page.getByRole('heading',{name:'Welcome back'}).waitFor();
  await mkdir('docs/screenshots',{recursive:true});
  await page.screenshot({path:'docs/screenshots/hosted-login.png',fullPage:true});
  await page.getByLabel('Email',{exact:true}).fill('demo@sweety.example');
  await page.getByLabel('Password',{exact:true}).fill('SweetyDemo2026!');
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await page.getByRole('heading',{name:'Hello, Demo User.'}).waitFor();
  // Seed data is intentionally not rewritten each day. Find an existing sample date.
  let sampleDate, sampleCount;
  for (const candidate of [...new Set([process.env.DEMO_SAMPLE_DATE, today, first, previousStart].filter(Boolean))]) {
    const response = await request(context,'/readings?date='+candidate);
    assert.equal(response.status(),200);
    const rows = (await response.json()).readings;
    if (rows.length) { sampleDate=candidate; sampleCount=rows.length; break; }
  }
  assert.ok(sampleDate,'No demo sample found; set DEMO_SAMPLE_DATE to an existing seeded date.');
  await page.getByLabel('Selected date',{exact:true}).fill(sampleDate);
  await page.getByText(sampleCount+' / 4',{exact:true}).waitFor();
  output.demoSampleDate=sampleDate;
  check('Existing demo sample is visible without rewriting seed data',true);
  await page.screenshot({path:'docs/screenshots/hosted-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'docs/screenshots/hosted-mobile.png',fullPage:true});
  check('390px viewport has no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  check('No browser runtime errors',failures.length===0);
  for (const [path,status] of [['/privacy',200],['/terms',200],['/not-a-page',404]]) {
    const response=await context.request.get(origin+path,{headers:{Accept:'text/html'}});
    check('Hosted page status '+path,response.status()===status);
  }
  await page.goto(origin+'/privacy');
  await page.getByRole('heading',{name:'Privacy & cookies'}).waitFor();
  check('Hosted privacy notice renders',true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin);
  check('Reduced-motion transition disabled',await page.locator('button').first().evaluate(el=>getComputedStyle(el).transitionDuration==='0s'));
  output.note='Only synthetic accounts were created. Test readings were deleted. No real personal data was used. Browser timing is observational, not a zero-lag guarantee.';
  await writeFile('docs/hosted-verification.json',JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify(output,null,2));
} finally {await browser.close();}

