import {neon} from '@neondatabase/serverless';

export const scannerPatterns=['bot','crawl','spider','preview','scan','python','curl','wget','go-http','java','okhttp','headless','phantom','proofpoint','mimecast','barracuda','safelinks','urldefense','libwww','httpclient','axios','node-fetch','facebookexternalhit','slack','outlook-?link'];
const scanner=new RegExp(scannerPatterns.join('|'),'i');
export function normalizeSlug(value,max=48){const slug=typeof value==='string'?value.trim().toLowerCase():'';return slug.length<=max&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)?slug:null;}
export function normalizeLink(person,slug){const name=normalizeSlug(person,24),key=slug===undefined?'':normalizeSlug(slug);return name&&key!==null?{person:name,slug:key}:null;}
export function parseLinkPath(path){
 try{const parts=path.split('/');if(parts[0]!==''||parts[1]!=='go'||![3,4].includes(parts.length))return null;return normalizeLink(decodeURIComponent(parts[2]),parts.length===4?decodeURIComponent(parts[3]):undefined);}catch{return null;}
}
export function clickKind(method,agent){return method==='HEAD'||typeof agent!=='string'||!agent.trim()||scanner.test(agent)?'scanner':'person';}

// Independent initialization: a link-table failure must never break lesson analytics.
let ready;
export async function linkDatabase(){
 const sql=neon(process.env.DATABASE_URL);
 try{ready ||= (async()=>{
  await sql`CREATE TABLE IF NOT EXISTS link_clicks (person text NOT NULL DEFAULT '', slug text NOT NULL, clicked_at timestamptz NOT NULL, kind text NOT NULL CHECK (kind IN ('person','scanner')))`;
  await sql`ALTER TABLE link_clicks ADD COLUMN IF NOT EXISTS person text NOT NULL DEFAULT ''`;
  await sql`CREATE TABLE IF NOT EXISTS outreach_sends (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, person text NOT NULL, sent_on date NOT NULL DEFAULT current_date, emails int NOT NULL CHECK (emails BETWEEN 1 AND 500))`;
 })();await ready;}catch(error){ready=undefined;throw error;}
 return sql;
}
export async function pruneLinks(sql){await sql`DELETE FROM link_clicks WHERE clicked_at < date_trunc('minute',now() - interval '12 months')`;await sql`DELETE FROM outreach_sends WHERE sent_on < (current_date - interval '12 months')::date`;}
export async function logClick(person,slug,kind){const sql=await linkDatabase();await pruneLinks(sql);await sql`INSERT INTO link_clicks (person,slug,clicked_at,kind) VALUES (${person},${slug},date_trunc('minute',now()),${kind})`;}
export async function readClicks(){const sql=await linkDatabase();await pruneLinks(sql);const events=await sql`SELECT person,slug,clicked_at,kind FROM link_clicks WHERE clicked_at >= date_trunc('minute',now() - interval '12 months')`;const sends=await sql`SELECT person,emails FROM outreach_sends WHERE sent_on >= (current_date - interval '12 months')::date`;return {events,sends};}
export async function logSends(person,emails){const sql=await linkDatabase();await pruneLinks(sql);await sql`INSERT INTO outreach_sends (person,emails) VALUES (${person},${emails})`;}
export async function undoSends(person){const sql=await linkDatabase();await pruneLinks(sql);await sql`DELETE FROM outreach_sends WHERE id=(SELECT id FROM outreach_sends WHERE person=${person} ORDER BY id DESC LIMIT 1)`;}
export function aggregateLinks(events,sends=[]){
 const links=new Map(),people=new Map();
 const getPerson=(person='')=>{if(!people.has(person))people.set(person,{person,emails_sent:0,real_clicks:0,scanner_clicks:0,rate:null,last_click:null});return people.get(person);};
 for(const send of sends)getPerson(send.person).emails_sent+=Number(send.emails);
 for(const event of events){
  const time=new Date(event.clicked_at).toISOString(),person=getPerson(event.person);
  if(event.kind==='person')person.real_clicks++;else if(event.kind==='scanner')person.scanner_clicks++;
  if(!person.last_click||time>person.last_click)person.last_click=time;
  if(!event.slug)continue; // The detail table is only for optional two-segment links.
  const key=JSON.stringify([person.person,event.slug]);
  if(!links.has(key))links.set(key,{person:person.person,slug:event.slug,person_clicks:0,scanner_clicks:0,first_click:time,last_click:time,first_person_click:null});
  const row=links.get(key);
  if(event.kind==='person'){row.person_clicks++;if(!row.first_person_click||time<row.first_person_click)row.first_person_click=time;}else if(event.kind==='scanner')row.scanner_clicks++;
  if(time<row.first_click)row.first_click=time;if(time>row.last_click)row.last_click=time;
 }
 for(const person of people.values())person.rate=person.emails_sent?person.real_clicks/person.emails_sent:null;
 return {people:[...people.values()].sort((a,b)=>b.emails_sent-a.emails_sent||a.person.localeCompare(b.person)),links:[...links.values()].sort((a,b)=>b.last_click.localeCompare(a.last_click)||a.person.localeCompare(b.person)||a.slug.localeCompare(b.slug))};
}
