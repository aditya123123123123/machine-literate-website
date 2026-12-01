import {webkit} from '@playwright/test';
import fs from 'node:fs/promises';
const out='/Users/openclaw/Documents/Machine-Literate/review/lesson-live-evidence/screens';await fs.mkdir(out,{recursive:true});
const base='https://openclaws-mac-mini.tail4ea4e2.ts.net:9495';
const browser=await webkit.launch();
const records=[];
for(const [name,route] of [['home','/'],['lessons','/lessons'],['impact','/impact'],['team','/team'],['get-involved','/get-involved'],['privacy','/privacy'],['lesson','/lesson/']]){
 for(const width of name==='home'?[390,768,1440]:[390,1440]){
 const context=await browser.newContext({viewport:{width,height:width===390?844:width===768?1024:900},ignoreHTTPSErrors:true,reducedMotion:'reduce'});const page=await context.newPage();
 const response=await page.goto(base+route);await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';await i.decode()}))});await page.waitForTimeout(1000);
 const path=`${out}/${name}-${width}.png`;console.log(name,width,await page.evaluate(()=>({h:document.documentElement.scrollHeight,w:document.documentElement.scrollWidth})));await page.screenshot({path,fullPage:true,timeout:60000});
 records.push({name,width,path,status:response.status(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)});await context.close();
 }
}
await fs.writeFile(`${out}/manifest.json`,JSON.stringify(records,null,2));console.log(JSON.stringify(records,null,2));await browser.close();
