import {neon} from '@neondatabase/serverless';
import {createHash,timingSafeEqual} from 'node:crypto';
export const lessons={'how-ai-learns':12};
const types=new Set(['attempt_start','resume','step_enter','step_done','wrong','keeper_open','leave','complete','restart']);
const fields=['v','lesson','build','attempt','seq','step','type','active_ms','device'];
export function validate(q){
 if(!q||Object.keys(q).length!==1||!Array.isArray(q.events)||q.events.length<1||q.events.length>50)throw Error('batch');
 return q.events.map(e=>{
  if(!e||Object.keys(e).length!==fields.length||fields.some(k=>!Object.hasOwn(e,k))||e.v!==1||typeof e.lesson!=='string'||!Object.hasOwn(lessons,e.lesson)||typeof e.build!=='string'||!/^[a-f0-9]{7,12}$/.test(e.build)||typeof e.attempt!=='string'||!/^[a-f0-9]{16}$/.test(e.attempt)||!Number.isSafeInteger(e.seq)||e.seq<1||e.seq>1e9||!Number.isInteger(e.step)||e.step<1||e.step>lessons[e.lesson]||!types.has(e.type)||!Number.isFinite(e.active_ms)||!['phone','desktop'].includes(e.device)||e.type==='complete'&&e.step!==lessons[e.lesson]||e.type==='attempt_start'&&e.seq!==1)throw Error('event');
  return {...e,active_ms:Math.round(Math.max(0,Math.min(7_200_000,e.active_ms)))};
 });
}
export async function body(req){
 // Vercel may supply a pre-parsed body; enforce the same cap and schema there.
 if(req.body!==undefined){const raw=Buffer.isBuffer(req.body)?req.body.toString('utf8'):typeof req.body==='string'?req.body:JSON.stringify(req.body);if(Buffer.byteLength(raw)>8192)throw Error('size');return JSON.parse(raw);}
 let size=0;const chunks=[];for await(const c of req){const b=Buffer.from(c);size+=b.length;if(size>8192)throw Error('size');chunks.push(b);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function authorized(header,token){if(typeof token!=='string'||token.length<32||typeof header!=='string'||header.length>1024)return false;const hash=s=>createHash('sha256').update(s).digest();return timingSafeEqual(hash(header),hash('Bearer '+token));}
export function send(res,code,data){res.statusCode=code;res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');if(data!==undefined)res.setHeader('Content-Type','application/json');res.end(data===undefined?undefined:JSON.stringify(data));}
let ready;
export async function database(){
 const sql=neon(process.env.DATABASE_URL);
 try{ready ||= sql`CREATE TABLE IF NOT EXISTS lesson_events (attempt text NOT NULL, lesson text NOT NULL, build text NOT NULL, seq integer NOT NULL, step integer NOT NULL, type text NOT NULL, active_ms integer NOT NULL, device text NOT NULL, received_at timestamptz NOT NULL, PRIMARY KEY(attempt,seq))`;await ready;}catch(e){ready=undefined;throw e;}
 return sql;
}
export async function prune(sql){await sql`DELETE FROM lesson_events WHERE received_at < date_trunc('hour', now() - interval '12 months')`;}
// Fixtures and DB rows use the same pure reducer. No attempt-level records leave the stats API.
export function aggregate(events,now=Date.now()){
 const grouped=new Map(),seen=new Set();
 for(const e of events){const key=e.attempt+':'+e.seq;if(seen.has(key))continue;seen.add(key);const id=e.lesson+':'+e.attempt;if(!grouped.has(id))grouped.set(id,[]);grouped.get(id).push(e);}
 const result={};const pct=(xs,p)=>{if(!xs.length)return null;const n=(xs.length-1)*p,i=Math.floor(n);return xs[i]+(xs[Math.ceil(n)]-xs[i])*(n-i);};
 for(const [lesson,count] of Object.entries(lessons)){
  const attempts=[...grouped.values()].filter(es=>es[0].lesson===lesson).map(es=>es.sort((a,b)=>a.seq-b.seq));
  const r={attempts_started:0,completed:0,completion_rate:0,completion_seconds:{median:null,p25:null,p75:null},drop_off:Object.fromEntries(Array.from({length:count},(_,i)=>[i+1,0])),steps:Array.from({length:count},(_,i)=>({step:i+1,avg_active_seconds:0,wrong:0,attempts:0})),resume_rate:0,device:{phone:0,desktop:0},daily:[]};
  const times=[],days=new Map();let resumed=0;
  const daily=(at,key)=>{const day=new Date(at).toISOString().slice(0,10);if(!days.has(day))days.set(day,{day,starts:0,completions:0});days.get(day)[key]++;};
  for(const es of attempts){const start=es.find(e=>e.type==='attempt_start'),complete=es.find(e=>e.type==='complete'),last=es.at(-1);if(start){r.attempts_started++;r.device[start.device]++;daily(start.received_at,'starts');if(es.some(e=>e.type==='resume'))resumed++;}
   if(complete){r.completed++;times.push(complete.active_ms/1000);daily(complete.received_at,'completions');}
   // Hour-rounded receipt time: wait until the entire possible hour is >30m old.
   if(!complete&&Math.max(...es.map(e=>Date.parse(e.received_at)))+3_600_000<now-1_800_000)r.drop_off[last.step]++;
   for(const row of r.steps){const stepEvents=es.filter(e=>e.step===row.step);if(stepEvents.length){row.attempts++;row.avg_active_seconds+=Math.max(0,...stepEvents.filter(e=>e.type!=='complete').map(e=>e.active_ms))/1000;row.wrong+=stepEvents.filter(e=>e.type==='wrong').length;}}
  }
  for(const row of r.steps)if(row.attempts)row.avg_active_seconds/=row.attempts;
  times.sort((a,b)=>a-b);r.completion_seconds={median:pct(times,.5),p25:pct(times,.25),p75:pct(times,.75)};
  // Completion may survive a lost start batch; rate uses only observed starts and their completions.
  r.completion_rate=r.attempts_started?attempts.filter(es=>es.some(e=>e.type==='attempt_start')&&es.some(e=>e.type==='complete')).length/r.attempts_started:0;r.resume_rate=r.attempts_started?resumed/r.attempts_started:0;r.daily=[...days.values()].sort((a,b)=>a.day.localeCompare(b.day));result[lesson]=r;
 }
 return result;
}
