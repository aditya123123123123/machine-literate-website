import {body,validate,database,prune,send} from '../lib/learn.js';
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return send(res,405);}
 // JSON beacons are non-simple cross-origin requests; no CORS is granted.
 if(['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return send(res,403);
 if(req.headers['sec-gpc']==='1'||req.headers.dnt==='1')return send(res,204);
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(res,415);
 let events;try{events=validate(await body(req));}catch(e){return send(res,e.message==='size'?413:400);}
 if(process.env.VERCEL_ENV!=='production')return send(res,204);
 if(!process.env.DATABASE_URL)return send(res,503);
 try{const sql=await database();await prune(sql);
  await sql`INSERT INTO lesson_events (attempt,lesson,build,seq,step,type,active_ms,device,received_at)
   SELECT attempt,lesson,build,seq,step,type,active_ms,device,date_trunc('hour',now()) FROM jsonb_to_recordset(${JSON.stringify(events)}::jsonb) AS e(attempt text,lesson text,build text,seq int,step int,type text,active_ms int,device text)
   ON CONFLICT (attempt,seq) DO NOTHING`;
  return send(res,204);
 }catch{return send(res,503);}
}
