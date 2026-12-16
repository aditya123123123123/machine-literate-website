import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {arrivalCategory,linkTag,patchLessonSources} from '../scripts/lesson-sources.mjs';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import learn from '../api/learn.js';
import stats from '../api/learn-stats.js';
import {validate,authorized,aggregate} from '../lib/learn.js';



test('v3 sources normalize tags but keep cached v2 payloads unchanged',()=>{
 assert.deepEqual(validate({events:[event]})[0],event);
 const v3={...event,v:3,from:'newsletter',via:'site-home'};
 assert.deepEqual(validate({events:[v3]})[0],v3);
 for(const from of ['not-listed','a@school.example','', 'NEWSLETTER','__proto__'])assert.equal(validate({events:[{...v3,from}]})[0].from,'other');
 assert.equal(validate({events:[{...v3,from:null}]})[0].from,null);
 for(const value of [{...v3,via:'https://google.com/'},{...v3,from:123},{...v3,referrer:'secret'},{...v3,v:2}])assert.throws(()=>validate({events:[value]}));
 for(const key of ['from','via']){const value={...v3};delete value[key];assert.throws(()=>validate({events:[value]}));}
 for(const type of ['continue','step_enter','step_done','wrong','leave','return','complete','restart']){
  const value={...v3,type,step:type==='complete'?12:2};
  assert.throws(()=>validate({events:[value]}));
  assert.doesNotThrow(()=>validate({events:[{...value,from:null,via:null}]}));
 }
 // A saved step-one run is resumed, not another fresh start (v2 semantics unchanged).
 assert.doesNotThrow(()=>validate({events:[{...v3,type:'continue',from:null,via:null}]}));
});
test('source reports count only fresh starts and their own finishes, deduplicated',()=>{
 const base={...event,received_at:'2026-01-01T00:00:00Z'},rows=[];
 const add=(attempt,source_from,source_via,finish,type='attempt_start')=>{
  const first={...base,attempt,source_from,source_via,type,step:type==='continue'?2:1};rows.push(first);
  if(finish)rows.push({...first,seq:2,type:'complete',step:12,source_from:null,source_via:null});
 };
 add('a','newsletter','site-home',true);add('b','newsletter','search',false);add('c',null,'direct',true);add('d',null,null,false);add('e','unlisted','social',false);add('f',null,null,true,'continue');rows.push(rows[0]);
 const report=aggregate(rows)['how-ai-learns'];
 assert.deepEqual(report.sources.from,[{key:'newsletter',starts:2,completions:1},{key:'none',starts:2,completions:1},{key:'other',starts:1,completions:0}]);
 assert.deepEqual(Object.fromEntries(report.sources.via.map(row=>[row.key,[row.starts,row.completions]])),{direct:[1,1],none:[1,0],search:[1,0],'site-home':[1,1],social:[1,0]});
 assert.equal(report.fresh_starts,5);assert.equal(report.completions,3);
 assert.deepEqual(aggregate([])['how-ai-learns'].sources,{from:[],via:[]});
});


test('pure arrival categorizer uses domain boundaries and prioritizes school/email',()=>{
 const origin='https://machineliterate.org';
 const cases={
  '': 'direct', '/bad-relative':'other-site', 'not-a-url':'other-site',
  'https://machineliterate.org/?private=1':'site-home', 'https://machineliterate.org/lessons.html':'site-lessons', 'https://machineliterate.org/team':'site-other',
  'https://classroom.google.com/a':'school','https://district.k12.ny.us/a':'school','https://mit.edu/a':'school','https://district.instructure.com/a':'school','https://school.schoology.com/a':'school','https://clever.com/a':'school','https://app.seesaw.me/a':'school',
  'https://mail.google.com/a':'email','https://outlook.office.com/a':'email','https://outlook.live.com/a':'email','https://mail.yahoo.com/a':'email',
  'https://google.co.uk/a':'search','https://www.google.com.au/a':'search','https://bing.com/a':'search','https://duckduckgo.com/a':'search','https://search.yahoo.com/a':'search','https://ecosia.org/a':'search','https://search.brave.com/a':'search',
  'https://t.co/a':'social','https://fb.me/a':'social','https://lnkd.in/a':'social','https://www.reddit.com/a':'social','https://threads.net/a':'social','https://pinterest.com/a':'social','https://snapchat.com/a':'social',
  'https://google.com.evil.test/a':'other-site','https://notfacebook.com/a':'other-site','https://evil.test/google.com':'other-site','https://mail.google.com.evil.test':'other-site','https://school.edu.evil.test':'other-site'
 };
 for(const [url,category] of Object.entries(cases))assert.equal(arrivalCategory(url,origin),category,url);
 for(const value of ['','?from=','?from=a%40b.com','?from='+ 'a'.repeat(33),'?from=%E2%98%83'])assert.equal(linkTag(value),null);
 assert.equal(linkTag('?from=NEWSLETTER'),'newsletter');assert.equal(linkTag('?from=a-b'),'a-b');assert.equal(linkTag('?from='+ 'a'.repeat(32)),'a'.repeat(32));
});
test('checked-in bundle contains the tested source functions and reproducible patch',async()=>{
 const html=await readFile(new URL('../public/lesson/index.html',import.meta.url),'utf8');
 const name=html.match(/assets\/(index-[^" ]+\.js)/)[1];
 const code=await readFile(new URL('../public/lesson/assets/'+name,import.meta.url),'utf8');
 assert.ok(code.includes(arrivalCategory.toString()));assert.ok(code.includes(linkTag.toString()));
 assert.throws(()=>patchLessonSources(code));
 assert.throws(()=>patchLessonSources('unexpected source'));
});

const event={v:2,lesson:'how-ai-learns',build:'abcdef123456',attempt:'1234567890abcdef',seq:1,step:1,type:'attempt_start',active_ms:0,device:'phone'};
async function call(handler,payload={events:[event]},headers={},method=handler===stats?'GET':'POST',parsed=false){const req=Readable.from([Buffer.from(typeof payload==='string'?payload:JSON.stringify(payload))]);req.method=method;req.headers={'content-type':'application/json',...headers};if(parsed)req.body=payload;return new Promise(resolve=>{const res={statusCode:200,headers:{},setHeader(key,value){this.headers[key]=value;},end(data){resolve({status:this.statusCode,headers:this.headers,data:data?JSON.parse(data):null});}};handler(req,res);});}

test('learn validates and dry-runs stream and parsed bodies without a database',async()=>{delete process.env.VERCEL_ENV;for(const parsed of [false,true]){const response=await call(learn,undefined,{},'POST',parsed);assert.equal(response.status,204);assert.equal(response.headers['Cache-Control'],'no-store');}});
test('strict v2 event and batch validation rejects free text and unknown fields',()=>{for(const value of [null,[],{}, {events:[]},{events:Array(51).fill(event)},{events:[event],ip:'1'},...Object.entries({v:1,lesson:'unknown',build:'main',attempt:'user',seq:0,step:13,type:'click',active_ms:'100',device:'tablet',answer:'secret',ip:'secret',ua:'secret'}).map(([key,bad])=>({events:[{...event,[key]:bad}]}))])assert.throws(()=>validate(value));assert.throws(()=>validate({events:[{...event,type:'complete'}]}));assert.throws(()=>validate({events:[{...event,type:'continue'}]}));});
test('all allowed types validate with their required step semantics',()=>{for(const type of ['step_enter','step_done','wrong','leave','return','restart'])assert.equal(validate({events:[{...event,type}]})[0].type,type);assert.equal(validate({events:[{...event,type:'continue',step:4}]})[0].type,'continue');assert.equal(validate({events:[{...event,type:'complete',step:12}]})[0].type,'complete');});
test('privacy headers bypass storage and sibling or cross-site origins are refused',async()=>{for(const headers of [{'sec-gpc':'1'},{dnt:'1'}])assert.equal((await call(learn,{},headers)).status,204);for(const site of ['same-site','cross-site'])assert.equal((await call(learn,{}, {'sec-fetch-site':site})).status,403);});
test('numbers are bounded and precision is reduced',()=>{assert.equal(validate({events:[{...event,active_ms:1e12}]})[0].active_ms,7_200_000);assert.equal(validate({events:[{...event,active_ms:-1}]})[0].active_ms,0);assert.equal(validate({events:[{...event,active_ms:1.8}]})[0].active_ms,2);assert.throws(()=>validate({events:[{...event,active_ms:NaN}]}));});
test('method, JSON content type and 8KB body cap are enforced',async()=>{assert.equal((await call(learn,{}, {},'GET')).status,405);assert.equal((await call(learn,'{')).status,400);assert.equal((await call(learn,{}, {'content-type':'text/plain'})).status,415);for(const parsed of [false,true])assert.equal((await call(learn,'x'.repeat(8193),{},'POST',parsed)).status,413);});
test('stats refuses missing, wrong, malformed and absent configured tokens',async()=>{process.env.ANALYTICS_TOKEN='a'.repeat(64);for(const token of [undefined,'Bearer wrong','a'.repeat(64),'Bearer '+'a'.repeat(63)])assert.equal((await call(stats,{}, {authorization:token})).status,401);assert.equal(authorized('Bearer a','a'),false);assert.equal(authorized('Bearer '+'a'.repeat(64),undefined),false);});
test('authorized preview stats are empty, no-store and noindex',async()=>{process.env.ANALYTICS_TOKEN='a'.repeat(64);const response=await call(stats,{}, {authorization:'Bearer '+'a'.repeat(64)});assert.equal(response.status,200);assert.equal(response.data.dryRun,true);assert.equal(response.headers['Cache-Control'],'no-store');assert.equal(response.headers['X-Robots-Tag'],'noindex, nofollow');assert.equal(response.data.lessons['how-ai-learns'].fresh_starts,0);assert.equal((await call(stats,{}, {authorization:'Bearer '+'a'.repeat(64)},'POST')).status,405);delete process.env.ANALYTICS_TOKEN;});
test('aggregates dedupe, load types, percentiles, drop-offs, deltas, device and daily trends',()=>{
 const received='2026-01-01T10:00:00Z',now=Date.parse('2026-01-01T12:00:00Z');const rows=[];
 for(let index=0;index<4;index++){const first={...event,attempt:String(index).padStart(16,'0'),received_at:received,device:index===0?'phone':'desktop'};rows.push(first,{...first,seq:2,type:'step_enter',step:2,active_ms:1000},{...first,seq:3,type:'wrong',step:2,active_ms:2000},{...first,seq:4,type:'step_done',step:2,active_ms:5000},{...first,seq:5,type:'step_enter',step:12,active_ms:5000},{...first,seq:6,type:'complete',step:12,active_ms:(index+1)*10000});}
 const continued={...event,attempt:'eeeeeeeeeeeeeeee',type:'continue',step:4,received_at:received};rows.push(continued,{...continued,seq:2,type:'leave',active_ms:3000});const abandoned={...event,attempt:'ffffffffffffffff',received_at:received};rows.push(abandoned,{...abandoned,seq:2,type:'wrong',step:4,active_ms:1000},{...abandoned,seq:3,type:'leave',step:4,active_ms:3000},rows[0]);
 const report=aggregate(rows,now)['how-ai-learns'];assert.equal(report.fresh_starts,5);assert.equal(report.continued_sessions,1);assert.equal(report.completions,4);assert.equal(report.completion_rate,.8);assert.deepEqual(report.completion_seconds,{median:25,p25:17.5,p75:32.5});assert.equal(report.drop_off[4],2);assert.equal(report.steps[1].avg_visible_seconds,4);assert.equal(report.steps[1].wrong,4);assert.equal(report.steps[3].wrong,1);assert.deepEqual(report.device,{phone:3,desktop:3});assert.deepEqual(report.daily,[{day:'2026-01-01',starts:5,completions:4}]);assert.equal(aggregate(rows,Date.parse('2026-01-01T11:15:00Z'))['how-ai-learns'].drop_off[4],0);
});
test('completion rate is clamped and only fresh starts provide completion percentiles',()=>{const rows=[{...event,received_at:'2026-01-01T00:00:00Z'},{...event,attempt:'aaaaaaaaaaaaaaaa',type:'continue',step:11,received_at:'2026-01-01T00:00:00Z'},{...event,attempt:'aaaaaaaaaaaaaaaa',seq:2,type:'complete',step:12,active_ms:10000,received_at:'2026-01-01T00:00:00Z'},{...event,attempt:'bbbbbbbbbbbbbbbb',type:'continue',step:11,received_at:'2026-01-01T00:00:00Z'},{...event,attempt:'bbbbbbbbbbbbbbbb',seq:2,type:'complete',step:12,active_ms:20000,received_at:'2026-01-01T00:00:00Z'}];const report=aggregate(rows)['how-ai-learns'];assert.equal(report.completion_rate,1);assert.equal(report.completion_seconds.median,null);});
