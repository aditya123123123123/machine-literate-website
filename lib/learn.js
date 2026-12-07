import {neon} from '@neondatabase/serverless';
import {createHash,timingSafeEqual} from 'node:crypto';

export const lessons={'how-ai-learns':12};
export const eventTypes=['attempt_start','continue','step_enter','step_done','wrong','leave','return','complete','restart'];
export const eventFields=['v','lesson','build','attempt','seq','step','type','active_ms','device'];

export function validate(value){
 if(!value||Object.keys(value).length!==1||!Array.isArray(value.events)||value.events.length<1||value.events.length>50)throw Error('batch');
 return value.events.map(event=>{
  if(!event||Object.keys(event).length!==eventFields.length||eventFields.some(key=>!Object.hasOwn(event,key))||event.v!==2||typeof event.lesson!=='string'||!Object.hasOwn(lessons,event.lesson)||typeof event.build!=='string'||!/^[a-f0-9]{7,12}$/.test(event.build)||typeof event.attempt!=='string'||!/^[a-f0-9]{16}$/.test(event.attempt)||!Number.isSafeInteger(event.seq)||event.seq<1||event.seq>1e9||!Number.isInteger(event.step)||event.step<1||event.step>lessons[event.lesson]||!eventTypes.includes(event.type)||!Number.isFinite(event.active_ms)||!['phone','desktop'].includes(event.device)||event.type==='complete'&&event.step!==lessons[event.lesson]||['attempt_start','continue'].includes(event.type)&&event.seq!==1||event.type==='attempt_start'&&event.step!==1||event.type==='continue'&&event.step===1)throw Error('event');
  return {...event,active_ms:Math.round(Math.max(0,Math.min(7_200_000,event.active_ms)))};
 });
}

export async function body(req){
 if(req.body!==undefined){const raw=Buffer.isBuffer(req.body)?req.body.toString('utf8'):typeof req.body==='string'?req.body:JSON.stringify(req.body);if(Buffer.byteLength(raw)>8192)throw Error('size');return JSON.parse(raw);}
 let size=0;const chunks=[];for await(const chunk of req){const buffer=Buffer.from(chunk);size+=buffer.length;if(size>8192)throw Error('size');chunks.push(buffer);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function authorized(header,token){if(typeof token!=='string'||token.length<32||typeof header!=='string'||header.length>1024)return false;const hash=value=>createHash('sha256').update(value).digest();return timingSafeEqual(hash(header),hash('Bearer '+token));}
export function send(res,code,data){res.statusCode=code;res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');if(data!==undefined)res.setHeader('Content-Type','application/json');res.end(data===undefined?undefined:JSON.stringify(data));}

let ready;
export async function database(){
 const sql=neon(process.env.DATABASE_URL);
 try{ready ||= sql`CREATE TABLE IF NOT EXISTS lesson_events_v2 (attempt text NOT NULL, lesson text NOT NULL, build text NOT NULL, seq integer NOT NULL, step integer NOT NULL, type text NOT NULL, active_ms integer NOT NULL, device text NOT NULL, received_at timestamptz NOT NULL, PRIMARY KEY(attempt,seq))`;await ready;}catch(error){ready=undefined;throw error;}
 return sql;
}
export async function prune(sql){await sql`DELETE FROM lesson_events_v2 WHERE received_at < date_trunc('hour', now() - interval '12 months')`;}

const percentile=(values,p)=>{if(!values.length)return null;const index=(values.length-1)*p,lower=Math.floor(index),upper=Math.ceil(index);return values[lower]+(values[upper]-values[lower])*(index-lower);};
export function aggregate(events,now=Date.now()){
 const grouped=new Map(),seen=new Set();
 for(const event of events){const unique=event.attempt+':'+event.seq;if(seen.has(unique))continue;seen.add(unique);const key=event.lesson+':'+event.attempt;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(event);}
 const result={};
 for(const [lesson,stepCount] of Object.entries(lessons)){
  const loads=[...grouped.values()].filter(rows=>rows[0].lesson===lesson).map(rows=>rows.sort((a,b)=>a.seq-b.seq));
  const report={fresh_starts:0,continued_sessions:0,completions:0,completion_rate:0,completion_seconds:{median:null,p25:null,p75:null},drop_off:Object.fromEntries(Array.from({length:stepCount},(_,index)=>[index+1,0])),steps:Array.from({length:stepCount},(_,index)=>({step:index+1,loads:0,avg_visible_seconds:0,wrong:0})),device:{phone:0,desktop:0},daily:[]};
  const completionTimes=[],days=new Map();
  const daily=(received,key)=>{const day=new Date(received).toISOString().slice(0,10);if(!days.has(day))days.set(day,{day,starts:0,completions:0});days.get(day)[key]++;};
  for(const rows of loads){
   const fresh=rows.find(event=>event.type==='attempt_start'),continued=rows.find(event=>event.type==='continue'),complete=rows.find(event=>event.type==='complete'),first=fresh||continued||rows[0];
   if(fresh){report.fresh_starts++;daily(fresh.received_at,'starts');}
   if(continued)report.continued_sessions++;
   if(first)report.device[first.device]++;
   if(complete){report.completions++;daily(complete.received_at,'completions');if(fresh)completionTimes.push(complete.active_ms/1000);}
   const last=rows.at(-1),latest=Math.max(...rows.map(event=>Date.parse(event.received_at)));
   if(!complete&&latest<now-90*60*1000)report.drop_off[last.step]++;
   const visited=new Set(rows.map(event=>event.step));for(const step of visited)report.steps[step-1].loads++;
   for(const event of rows)if(event.type==='wrong')report.steps[event.step-1].wrong++;
   for(let index=1;index<rows.length;index++){const previous=rows[index-1],current=rows[index],delta=Math.max(0,current.active_ms-previous.active_ms);report.steps[previous.step-1].avg_visible_seconds+=delta/1000;}
  }
  for(const row of report.steps)if(row.loads)row.avg_visible_seconds/=row.loads;
  completionTimes.sort((a,b)=>a-b);report.completion_seconds={median:percentile(completionTimes,.5),p25:percentile(completionTimes,.25),p75:percentile(completionTimes,.75)};
  report.completion_rate=report.fresh_starts?Math.min(1,report.completions/report.fresh_starts):0;
  report.daily=[...days.values()].sort((a,b)=>a.day.localeCompare(b.day));result[lesson]=report;
 }
 return result;
}
