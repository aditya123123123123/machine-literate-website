import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHandler} from '../api/go.js';
import {createHandler as createStatsHandler} from '../api/link-stats.js';
import {createHandler as createSendsHandler} from '../api/outreach-sends.js';
import {aggregateLinks,parseLinkPath,normalizeLink,clickKind,scannerPatterns} from '../lib/links.js';

const env={VERCEL_ENV:'production',DATABASE_URL:'fake-not-a-connection',ANALYTICS_TOKEN:'fixture-only-token-32-characters-long'};
const auth={authorization:'Bearer '+env.ANALYTICS_TOKEN};
async function call(handler,overrides={}){
 const req={method:'GET',url:'/api/go?person=oumar',headers:{'user-agent':'Mozilla/5.0'},...overrides};
 const res={headers:{},setHeader(key,value){this.headers[key.toLowerCase()]=value;},end(body){this.body=body;}};
 await handler(req,res);return res;
}
function setup(environment=env){const logs=[];return {logs,handler:createHandler({env:environment,log:async(...args)=>logs.push(args)})};}
function redirect(res){assert.equal(res.statusCode,302);assert.equal(res.headers.location,'/lesson/?from=email');assert.equal(res.headers['cache-control'],'no-store');assert.equal(res.headers['x-robots-tag'],'noindex, nofollow');assert.equal(res.headers['referrer-policy'],'no-referrer');assert.equal(res.body,undefined);}

test('one-segment links mean person; optional teacher and uppercase paths normalize',()=>{
 for(const [path,expected] of [['/go/oumar',{person:'oumar',slug:''}],['/go/OUmar/Smith-Dalton',{person:'oumar',slug:'smith-dalton'}],['/go/ajax',{person:'ajax',slug:''}]])assert.deepEqual(parseLinkPath(path),expected);
 assert.deepEqual(normalizeLink(' OUMAR ',' SMITH-Dalton '),{person:'oumar',slug:'smith-dalton'});
 for(const path of ['/go/','/go/bad_person','/go/-oumar','/go/oumar/','/go/oumar/two--names','/go/oumar/bad_slug','/go/oumar/%','/go/oumar/%2F','/go/'+ 'a'.repeat(25),'/go/oumar/'+ 's'.repeat(49),'/go/oumar/a/b'])assert.equal(parseLinkPath(path),null,path);
 assert.ok(parseLinkPath('/go/'+ 'a'.repeat(24)+'/'+ 's'.repeat(48)));
});
test('go logs only person, optional slug and kind',async()=>{
 const {handler,logs}=setup();redirect(await call(handler));redirect(await call(handler,{query:{person:'  OUMAR  ',slug:'SMITH-Dalton'}}));redirect(await call(handler,{url:'/go/Ajax'}));
 assert.deepEqual(logs,[['oumar','','person'],['oumar','smith-dalton','person'],['ajax','','person']]);
});
test('invalid people and slugs still redirect without logging',async()=>{
 const {handler,logs}=setup();
 for(const person of ['',null,[],['one','two'],'../x','-name','name-','two--names','name_here','a'.repeat(25),'é','name@example.com'])redirect(await call(handler,{query:{person}}));
 for(const slug of ['',null,[],['one','two'],'../x','-smith','smith-','two--names','name_here','a'.repeat(49),'é','name@example.com'])redirect(await call(handler,{query:{person:'oumar',slug}}));
 for(const url of ['/api/go?person=oumar&person=ajax','/api/go?person=oumar&slug=a&slug=b','/go/bad_name','/go/oumar/bad_slug'])redirect(await call(handler,{url}));
 assert.deepEqual(logs,[]);
});
test('HEAD, missing UA and all scanner patterns are classified separately',async()=>{
 const {handler,logs}=setup();redirect(await call(handler,{method:'HEAD'}));redirect(await call(handler,{headers:{}}));redirect(await call(handler,{headers:{'user-agent':'ProofPoint link scan'}}));
 assert.deepEqual(logs,[['oumar','','scanner'],['oumar','','scanner'],['oumar','','scanner']]);
 for(const pattern of scannerPatterns)assert.equal(clickKind('GET',pattern.replace('-?','-').toUpperCase()),'scanner');
 assert.equal(clickKind('GET','Mozilla/5.0 Safari/605.1.15'),'person');assert.equal(clickKind('GET','OutlookLink'),'scanner');
});
test('query presence and privacy headers suppress logging on both path shapes and methods',async()=>{
 const {handler,logs}=setup();for(const method of ['GET','HEAD'])for(const options of [{url:'/api/go?person=oumar&nolog'},{url:'/api/go?person=oumar&slug=smith&nolog=0'},{url:'/go/oumar?nolog=0'},{url:'/go/oumar/smith?nolog'},{query:{person:'oumar',nolog:''}},{headers:{dnt:'1'}},{headers:{'sec-gpc':'1'}}])redirect(await call(handler,{...options,method}));
 assert.deepEqual(logs,[]);
});
test('Vercel rewrite destinations carry person and optional slug; original nolog survives',async()=>{
 const {rewrites}=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url)));
 const {handler,logs}=setup();
 for(const source of ['/go/:person','/go/:person/:slug']){
  const rewrite=rewrites.find(row=>row.source===source);assert.ok(rewrite);
  const destination=rewrite.destination.replace(':person','oumar').replace(':slug','smith');
  const query=Object.fromEntries(new URL(destination,'http://localhost').searchParams);
  assert.equal(query.person,'oumar');assert.equal(query.slug,source.endsWith(':slug')?'smith':undefined);
  redirect(await call(handler,{url:destination+'&nolog=0',query}));
 }
 assert.deepEqual(logs,[]);
});
test('non-production and missing DB configuration never call log',async()=>{
 for(const environment of [{...env,VERCEL_ENV:'preview'},{...env,VERCEL_ENV:'development'},{...env,VERCEL_ENV:undefined},{...env,DATABASE_URL:''}]){const {handler,logs}=setup(environment);redirect(await call(handler));assert.deepEqual(logs,[]);}
});
test('DB errors cannot break the destination and unsupported methods are 405',async()=>{
 redirect(await call(createHandler({env,log:async()=>{throw Error('database unavailable');}})));
 const {handler,logs}=setup();for(const method of ['POST','PUT','DELETE','OPTIONS']){const res=await call(handler,{method});assert.equal(res.statusCode,405);assert.equal(res.headers.allow,'GET, HEAD');assert.equal(res.headers['cache-control'],'no-store');}assert.deepEqual(logs,[]);
});
test('aggregation counts repeats and scanners, and only lists optional teacher links',()=>{
 const rows=[{person:'oumar',slug:'smith',kind:'person',clicked_at:'2026-12-15T20:42:00Z'},{person:'ajax',slug:'lee',kind:'scanner',clicked_at:'2026-12-15T21:00:00Z'},{person:'oumar',slug:'smith',kind:'scanner',clicked_at:'2026-12-15T20:40:00Z'},{person:'oumar',slug:'smith',kind:'person',clicked_at:new Date('2026-12-15T20:45:00Z')},{person:'oumar',slug:'',kind:'person',clicked_at:'2026-12-15T21:05:00Z'}];
 const before=structuredClone(rows),result=aggregateLinks(rows,[{person:'oumar',emails:20},{person:'oumar',emails:20}]);
 assert.deepEqual(result.links,[{person:'ajax',slug:'lee',person_clicks:0,scanner_clicks:1,first_click:'2026-12-15T21:00:00.000Z',last_click:'2026-12-15T21:00:00.000Z',first_person_click:null},{person:'oumar',slug:'smith',person_clicks:2,scanner_clicks:1,first_click:'2026-12-15T20:40:00.000Z',last_click:'2026-12-15T20:45:00.000Z',first_person_click:'2026-12-15T20:42:00.000Z'}]);
 assert.deepEqual(result.people,[{person:'oumar',emails_sent:40,real_clicks:3,scanner_clicks:1,rate:3/40,last_click:'2026-12-15T21:05:00.000Z'},{person:'ajax',emails_sent:0,real_clicks:0,scanner_clicks:1,rate:null,last_click:'2026-12-15T21:00:00.000Z'}]);
 assert.deepEqual(rows,before);assert.deepEqual(aggregateLinks([]),{people:[],links:[]});
});
test('rates use sent counts, preserve sends-only and clicks-only people, and may exceed 100%',()=>{
 const events=[];for(const [person,n] of [['oumar',6],['ajax',2],['sam',3]])for(let i=0;i<n;i++)events.push({person,slug:'',kind:'person',clicked_at:'2026-12-15T20:00:00Z'});
 const sends=[{person:'oumar',emails:40},{person:'ajax',emails:25},{person:'lee',emails:10}];
 const {people,links}=aggregateLinks(events,sends);
 assert.deepEqual(people.map(({person,emails_sent,real_clicks,rate})=>({person,emails_sent,real_clicks,rate})),[{person:'oumar',emails_sent:40,real_clicks:6,rate:.15},{person:'ajax',emails_sent:25,real_clicks:2,rate:.08},{person:'lee',emails_sent:10,real_clicks:0,rate:0},{person:'sam',emails_sent:0,real_clicks:3,rate:null}]);
 assert.equal(people[2].last_click,null);assert.deepEqual(links,[]);
 assert.equal(aggregateLinks(events,[{person:'sam',emails:1}]).people[0].rate,3);
});
test('same teacher slug under different people never merges',()=>{
 const events=['oumar','ajax'].map(person=>({person,slug:'smith',kind:'person',clicked_at:'2026-12-15T20:00:00Z'}));
 assert.equal(aggregateLinks(events).links.length,2);
});
test('link stats authenticates before method, env and database checks',async()=>{
 const handler=createStatsHandler({env,read:async()=>{throw Error('must not read');}});
 for(const method of ['GET','POST']){const res=await call(handler,{method,headers:{}});assert.equal(res.statusCode,401);assert.equal(res.headers['cache-control'],'no-store');}
 assert.equal((await call(handler,{method:'POST',headers:auth})).statusCode,405);
});
test('link stats dry-run and production aggregation are isolated from real databases',async()=>{
 const dry=await call(createStatsHandler({env:{...env,VERCEL_ENV:'preview'},read:async()=>{throw Error('must not read');}}),{headers:auth});
 assert.equal(dry.statusCode,200);assert.deepEqual(JSON.parse(dry.body),{dryRun:true,people:[],links:[]});
 const res=await call(createStatsHandler({env,read:async()=>({events:[{person:'oumar',slug:'',kind:'person',clicked_at:'2026-12-15T20:40:00Z'}],sends:[{person:'oumar',emails:10}]})}),{headers:auth});
 assert.equal(res.statusCode,200);assert.equal(JSON.parse(res.body).dryRun,false);assert.equal(JSON.parse(res.body).people[0].rate,.1);assert.deepEqual(JSON.parse(res.body).links,[]);
 for(const handler of [createStatsHandler({env,read:async()=>{throw Error('private error');}}),createStatsHandler({env:{...env,DATABASE_URL:''}})]){const failed=await call(handler,{headers:auth});assert.equal(failed.statusCode,503);assert.equal(failed.body,undefined);}
});
test('sends authenticates before method, JSON parsing, env and database checks',async()=>{
 const handler=createSendsHandler({env,add:()=>assert.fail('no writes'),undo:()=>assert.fail('no writes')});
 for(const method of ['GET','POST','DELETE','PUT']){const res=await call(handler,{method,body:'invalid',headers:{}});assert.equal(res.statusCode,401);assert.equal(res.headers['cache-control'],'no-store');assert.equal(res.headers['x-robots-tag'],'noindex, nofollow');}
 for(const method of ['GET','PUT','OPTIONS']){const res=await call(handler,{method,headers:auth});assert.equal(res.statusCode,405);assert.equal(res.headers.allow,'POST, DELETE');}
});
test('sends POST validates person and integer counts from 1 through 500 before writing',async()=>{
 const writes=[],handler=createSendsHandler({env,add:async(...args)=>writes.push(args)});
 for(const emails of [0,501,-1,1.5,'40',null,undefined,true])assert.equal((await call(handler,{method:'POST',headers:auth,body:{person:'oumar',emails}})).statusCode,400);
 for(const person of ['',null,[],{},'bad_name','a'.repeat(25)])assert.equal((await call(handler,{method:'POST',headers:auth,body:{person,emails:1}})).statusCode,400);
 for(const body of ['bad JSON',null,'x'.repeat(8193)])assert.equal((await call(handler,{method:'POST',headers:auth,body})).statusCode,400);
 assert.deepEqual(writes,[]);
 for(const emails of [1,500]){const res=await call(handler,{method:'POST',headers:auth,body:{person:' OUMAR ',emails}});assert.equal(res.statusCode,200);assert.deepEqual(JSON.parse(res.body),{dryRun:false});}
 assert.deepEqual(writes,[['oumar',1],['oumar',500]]);
});
test('sends DELETE removes only the named person latest entry through its seam',async()=>{
 const entries=[['oumar',10],['ajax',25],['oumar',30]],handler=createSendsHandler({env,undo:async person=>{const index=entries.findLastIndex(row=>row[0]===person);if(index>=0)entries.splice(index,1);}});
 assert.equal((await call(handler,{method:'DELETE',headers:auth,body:{person:'bad_name'}})).statusCode,400);
 for(const person of ['OUMAR','nobody']){const res=await call(handler,{method:'DELETE',headers:auth,body:{person}});assert.equal(res.statusCode,200);}
 assert.deepEqual(entries,[['oumar',10],['ajax',25]]);
});
test('sends preview and local dry-runs write nothing for POST and DELETE',async()=>{
 for(const environment of ['preview','development',undefined])for(const method of ['POST','DELETE']){
  const handler=createSendsHandler({env:{...env,VERCEL_ENV:environment},add:()=>assert.fail('no writes'),undo:()=>assert.fail('no writes')});
  const res=await call(handler,{method,headers:auth,body:{person:'oumar',emails:40}});assert.equal(res.statusCode,200);assert.deepEqual(JSON.parse(res.body),{dryRun:true});
 }
});
test('sends DB failures return generic errors and missing configuration cannot write',async()=>{
 for(const method of ['POST','DELETE'])for(const environment of [env,{...env,DATABASE_URL:''}]){
  const fail=async()=>{throw Error('private database detail');},res=await call(createSendsHandler({env:environment,add:fail,undo:fail}),{method,headers:auth,body:{person:'oumar',emails:40}});
  assert.equal(res.statusCode,503);assert.equal(res.body,undefined);
 }
});
