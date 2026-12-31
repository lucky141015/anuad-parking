'use strict';
// Browser tests use built-in synthetic records and a temporary browser profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const root=__dirname;
const assets=process.env.CAPTURE_DEMO==='1';
const contentTypes={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{const name=req.url==='/'?'index.html':String(req.url).slice(1).split('?')[0];if(!/^[a-z0-9.-]+$/i.test(name))throw Error('invalid path');res.setHeader('content-type',contentTypes[path.extname(name)]||'application/octet-stream');res.end(await fs.readFile(path.join(root,name)))}catch{res.statusCode=404;res.end('Not found')}});
const close=()=>new Promise(resolve=>server.close(resolve));
const checks=[];
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'anuad-ui-'));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const check=async(title,fn)=>{await fn();checks.push(title);console.log('PASS',title)};
  const occupied=async()=>Number(await page.locator('#occupied').innerText());
  const enter=async(tag,type='Bicycle')=>{await page.locator('#plate').fill(tag);await page.locator('#type').selectOption(type);await page.locator('#entry button').click()};
  await page.goto(url);
  await check('desktop initial render and accessible form',async()=>{assert.equal(await occupied(),0);assert.equal(await page.locator('#language').inputValue(),'en');assert.equal(await page.locator('#plate').isVisible(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)});
  if(assets)await page.screenshot({path:path.join(temp,'01-start.png')});
  await check('check-in, duplicate rejection, and search',async()=>{await enter('DEMO-01');await enter('DEMO-01');assert.equal(await occupied(),1);assert.match(await page.locator('#notice').innerText(),/already/);await enter('DEMO-02','Motorcycle');await enter('DEMO-03','Car');assert.equal(await occupied(),3);await page.locator('#search').fill('DEMO-02');assert.equal(await page.locator('#active tr').count(),1);await page.locator('#search').fill('')});
  if(assets)await page.screenshot({path:path.join(temp,'02-checkin.png')});
  await check('checkout fee, receipt, and completed history',async()=>{await page.locator('#active tr').filter({hasText:'DEMO-01'}).getByRole('button').click();assert.equal(await occupied(),2);assert.equal(await page.locator('#receipt-dialog').isVisible(),true);assert.match(await page.locator('#receipt').innerText(),/DEMO-01/);assert.match(await page.locator('#receipt').innerText(),/₹5\.00|₹5/);if(assets)await page.screenshot({path:path.join(temp,'03-receipt.png')});await page.locator('#close-receipt').click();assert.match(await page.locator('#history').innerText(),/DEMO-01/)});
  if(assets)await page.screenshot({path:path.join(root,'demo-desktop.png'),fullPage:true});
  let backup;
  await check('download and validate complete backup',async()=>{const d=page.waitForEvent('download');await page.locator('#backup').click();const saved=await d;const local=path.join(temp,await saved.suggestedFilename());await saved.saveAs(local);backup=await fs.readFile(local,'utf8');const P=require('./parking.js');assert.equal(P.parseBackup(backup).active.length,2);assert.equal(P.parseBackup(backup).history.length,1)});
  await check('reject invalid restore without modifying records',async()=>{await page.locator('#restore-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('not a valid'));assert.match(await page.locator('#notice').innerText(),/not a valid/);assert.equal(await occupied(),2)});
  await check('restore preview, explicit consent and persistence',async()=>{await enter('DEMO-04');assert.equal(await occupied(),3);await page.locator('#restore-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});await page.locator('#restore-dialog').waitFor({state:'visible'});assert.equal(await page.locator('#restore-dialog').isVisible(),true);assert.equal(await page.locator('#apply-restore').isEnabled(),false);await page.locator('#confirm-restore').check();await page.locator('#apply-restore').click();assert.equal(await occupied(),2);await page.reload();assert.equal(await occupied(),2);assert.match(await page.locator('#history').innerText(),/DEMO-01/)});
  await check('language switch, mobile layout and persistence',async()=>{await page.setViewportSize({width:390,height:844});await page.locator('#language').selectOption('te');assert.equal(await page.locator('html').getAttribute('lang'),'te');assert.match(await page.locator('#entry button').innerText(),/వాహనం/);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.reload();assert.equal(await page.locator('#language').inputValue(),'te');assert.equal(await occupied(),2);if(assets)await page.screenshot({path:path.join(root,'demo-telugu-mobile.png'),fullPage:true});await page.locator('#language').selectOption('en')});
  await check('mobile settings and receipt remain usable',async()=>{await page.locator('#settings-toggle').click();assert.equal(await page.locator('#settings').isVisible(),true);await page.locator('#cap').fill('55');await page.locator('#settings-form button').click();assert.match(await page.locator('#capacity').innerText(),/55/);await page.locator('#history button').first().click();assert.equal(await page.locator('#receipt-dialog').isVisible(),true);await page.locator('#close-receipt').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)});
  await check('two tabs cannot overwrite newer records',async()=>{const other=await ctx.newPage();await other.goto(url);await other.locator('#plate').fill('DEMO-05');await other.locator('#entry button').click();await page.locator('#notice').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#entry button').disabled);assert.match(await page.locator('#notice').innerText(),/another tab/);await other.close();await page.reload();assert.equal(await occupied(),3)});
  await check('damaged storage locks entry without destroying original data',async()=>{const p=await ctx.newPage();await p.goto(url);await p.evaluate(()=>localStorage.setItem('anuad-parking-v1','broken-data'));await p.reload();assert.equal(await p.locator('#entry button').isEnabled(),false);assert.equal(await p.locator('#recover').isVisible(),true);assert.equal(await p.evaluate(()=>localStorage.getItem('anuad-parking-v1')),'broken-data');await p.locator('#restore-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(backup)});await p.locator('#confirm-restore').check();await p.locator('#apply-restore').click();assert.equal(await p.locator('#entry button').isEnabled(),true);assert.equal(await p.locator('#occupied').innerText(),'2');await p.close()});
  await check('no client-side JavaScript errors',async()=>assert.deepEqual(errors,[]));
  if(assets){await page.reload();await page.setViewportSize({width:1280,height:800});await page.locator('#backup').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(temp,'04-backup.png')});const frames=path.join(root,'demo-frames');await fs.mkdir(frames,{recursive:true});for(const name of ['01-start.png','02-checkin.png','03-receipt.png','04-backup.png'])await fs.copyFile(path.join(temp,name),path.join(frames,name))}
  await ctx.close();
 }finally{if(browser)await browser.close();await fs.rm(temp,{recursive:true,force:true});await close()}
 console.log(checks.length+' browser checks passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
