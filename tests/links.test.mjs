import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../api/go.js';
import {createHandler as createStatsHandler} from '../api/link-stats.js';
import {aggregateLinks,clickKind,scannerPatterns} from '../lib/links.js';

const env={VERCEL_ENV:'production',DATABASE_URL:'fake-not-a-connection',ANALYTICS_TOKEN:'fixture-only-token-32-characters-long'};
async function call(handler,overrides={}){
 const req={method:'GET',url:'/api/go?slug=smith-dalton',headers:{'user-agent':'Mozilla/5.0'},...overrides};
 const res={headers:{},setHeader(key,value){this.headers[key.toLowerCase()]=value;},end(body){this.body=body;}};
 await handler(req,res);return res;
}
function setup(environment=env){const logs=[];return {logs,handler:createHandler({env:environment,log:async(...args)=>logs.push(args)})};}
function redirect(res){assert.equal(res.statusCode,302);assert.equal(res.headers.location,'/lesson/?from=email');assert.equal(res.headers['cache-control'],'no-store');assert.equal(res.headers['x-robots-tag'],'noindex, nofollow');assert.equal(res.headers['referrer-policy'],'no-referrer');assert.equal(res.body,undefined);}

test('go redirects and logs only normalized slug and kind',async()=>{
 const {handler,logs}=setup();redirect(await call(handler));redirect(await call(handler,{query:{slug:'  SMITH-Dalton  '}}));
 assert.deepEqual(logs,[['smith-dalton','person'],['smith-dalton','person']]);
});
test('invalid slugs still redirect without logging',async()=>{
 const {handler,logs}=setup();for(const slug of ['',null,undefined,[],['one','two'],'../x','-smith','smith-','two--names','name_here','a'.repeat(49),'é','name@example.com'])redirect(await call(handler,{query:{slug}}));
 assert.deepEqual(logs,[]);redirect(await call(handler,{query:{slug:'a'.repeat(48)}}));assert.equal(logs.length,1);
});
test('HEAD, missing UA and all scanner patterns are classified separately',async()=>{
 const {handler,logs}=setup();redirect(await call(handler,{method:'HEAD'}));redirect(await call(handler,{headers:{}}));redirect(await call(handler,{headers:{'user-agent':'ProofPoint link scan'}}));
 assert.deepEqual(logs,[['smith-dalton','scanner'],['smith-dalton','scanner'],['smith-dalton','scanner']]);
 for(const pattern of scannerPatterns)assert.equal(clickKind('GET',pattern.replace('-?','-').toUpperCase()),'scanner');
 assert.equal(clickKind('GET','Mozilla/5.0 Safari/605.1.15'),'person');assert.equal(clickKind('GET','OutlookLink'),'scanner');
});
test('query presence and privacy headers suppress logging on GET and HEAD',async()=>{
 const {handler,logs}=setup();for(const method of ['GET','HEAD'])for(const options of [{url:'/api/go?slug=smith-dalton&nolog'},{url:'/go/smith-dalton?nolog=0',query:{slug:'smith-dalton'}},{query:{slug:'smith-dalton',nolog:''}},{headers:{dnt:'1'}},{headers:{'sec-gpc':'1'}}])redirect(await call(handler,{...options,method}));
 assert.deepEqual(logs,[]);
});
test('non-production and missing DB configuration never call log',async()=>{
 for(const environment of [{...env,VERCEL_ENV:'preview'},{...env,VERCEL_ENV:'development'},{...env,VERCEL_ENV:undefined},{...env,DATABASE_URL:''}]){const {handler,logs}=setup(environment);redirect(await call(handler));assert.deepEqual(logs,[]);}
});
test('DB errors cannot break the destination and unsupported methods are 405',async()=>{
 redirect(await call(createHandler({env,log:async()=>{throw Error('database unavailable');}})));
 const {handler,logs}=setup();for(const method of ['POST','PUT','DELETE','OPTIONS']){const res=await call(handler,{method});assert.equal(res.statusCode,405);assert.equal(res.headers.allow,'GET, HEAD');assert.equal(res.headers['cache-control'],'no-store');}assert.deepEqual(logs,[]);
});
test('aggregation counts every click, orders by last click and handles scanner-only links',()=>{
 const rows=[{slug:'smith',kind:'person',clicked_at:'2026-12-15T20:42:00Z'},{slug:'lee',kind:'scanner',clicked_at:'2026-12-15T21:00:00Z'},{slug:'smith',kind:'scanner',clicked_at:'2026-12-15T20:40:00Z'},{slug:'smith',kind:'person',clicked_at:new Date('2026-12-15T20:45:00Z')}];
 const before=structuredClone(rows);
 assert.deepEqual(aggregateLinks(rows),[{slug:'lee',person_clicks:0,scanner_clicks:1,first_click:'2026-12-15T21:00:00.000Z',last_click:'2026-12-15T21:00:00.000Z',first_person_click:null},{slug:'smith',person_clicks:2,scanner_clicks:1,first_click:'2026-12-15T20:40:00.000Z',last_click:'2026-12-15T20:45:00.000Z',first_person_click:'2026-12-15T20:42:00.000Z'}]);
 assert.deepEqual(rows,before);assert.deepEqual(aggregateLinks([]),[]);
});
test('link stats authenticates before method, env and database checks',async()=>{
 const handler=createStatsHandler({env,read:async()=>{throw Error('must not read');}});
 for(const method of ['GET','POST']){const res=await call(handler,{method,headers:{}});assert.equal(res.statusCode,401);assert.equal(res.headers['cache-control'],'no-store');}
 assert.equal((await call(handler,{method:'POST',headers:{authorization:'Bearer '+env.ANALYTICS_TOKEN}})).statusCode,405);
});
test('link stats dry-run and production aggregation are isolated from real databases',async()=>{
 const headers={authorization:'Bearer '+env.ANALYTICS_TOKEN};
 const dry=await call(createStatsHandler({env:{...env,VERCEL_ENV:'preview'},read:async()=>{throw Error('must not read');}}),{headers});
 assert.equal(dry.statusCode,200);assert.deepEqual(JSON.parse(dry.body),{dryRun:true,links:[]});
 const res=await call(createStatsHandler({env,read:async()=>[{slug:'test-teacher',kind:'scanner',clicked_at:'2026-12-15T20:40:00Z'}]}),{headers});
 assert.equal(res.statusCode,200);assert.equal(JSON.parse(res.body).dryRun,false);assert.equal(JSON.parse(res.body).links[0].scanner_clicks,1);
 for(const handler of [createStatsHandler({env,read:async()=>{throw Error('private error');}}),createStatsHandler({env:{...env,DATABASE_URL:''}})]){const failed=await call(handler,{headers});assert.equal(failed.statusCode,503);assert.equal(failed.body,undefined);}
});
