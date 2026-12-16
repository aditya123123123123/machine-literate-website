import {neon} from '@neondatabase/serverless';

export const scannerPatterns=['bot','crawl','spider','preview','scan','python','curl','wget','go-http','java','okhttp','headless','phantom','proofpoint','mimecast','barracuda','safelinks','urldefense','libwww','httpclient','axios','node-fetch','facebookexternalhit','slack','outlook-?link'];
const scanner=new RegExp(scannerPatterns.join('|'),'i');
export function normalizeSlug(value){const slug=typeof value==='string'?value.trim().toLowerCase():'';return slug.length<=48&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)?slug:null;}
export function clickKind(method,agent){return method==='HEAD'||typeof agent!=='string'||!agent.trim()||scanner.test(agent)?'scanner':'person';}

// Independent initialization: a link-table failure must never break lesson analytics.
let ready;
export async function linkDatabase(){
 const sql=neon(process.env.DATABASE_URL);
 try{ready ||= sql`CREATE TABLE IF NOT EXISTS link_clicks (slug text NOT NULL, clicked_at timestamptz NOT NULL, kind text NOT NULL CHECK (kind IN ('person','scanner')))`;await ready;}catch(error){ready=undefined;throw error;}
 return sql;
}
export async function pruneLinks(sql){await sql`DELETE FROM link_clicks WHERE clicked_at < date_trunc('minute',now() - interval '12 months')`;}
export async function logClick(slug,kind){const sql=await linkDatabase();await pruneLinks(sql);await sql`INSERT INTO link_clicks (slug,clicked_at,kind) VALUES (${slug},date_trunc('minute',now()),${kind})`;}
export async function readClicks(){const sql=await linkDatabase();await pruneLinks(sql);return sql`SELECT slug,clicked_at,kind FROM link_clicks WHERE clicked_at >= date_trunc('minute',now() - interval '12 months')`;}
export function aggregateLinks(events){
 const links=new Map();
 for(const event of events){
  const time=new Date(event.clicked_at).toISOString();
  if(!links.has(event.slug))links.set(event.slug,{slug:event.slug,person_clicks:0,scanner_clicks:0,first_click:time,last_click:time,first_person_click:null});
  const row=links.get(event.slug);
  if(event.kind==='person'){row.person_clicks++;if(!row.first_person_click||time<row.first_person_click)row.first_person_click=time;}else if(event.kind==='scanner')row.scanner_clicks++;
  if(time<row.first_click)row.first_click=time;if(time>row.last_click)row.last_click=time;
 }
 return [...links.values()].sort((a,b)=>b.last_click.localeCompare(a.last_click)||a.slug.localeCompare(b.slug));
}
