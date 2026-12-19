import {authorized,aggregate,database,prune,send} from '../lib/learn.js';

export default async function handler(req,res){
 if(!authorized(req.headers.authorization,process.env.ANALYTICS_TOKEN))return send(res,401);
 if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405);}
 if(process.env.VERCEL_ENV!=='production')return send(res,200,{dryRun:true,lessons:aggregate([])});
 if(!process.env.DATABASE_URL)return send(res,503);
 try{const sql=await database();await prune(sql);const rows=await sql`SELECT attempt,lesson,seq,step,type,active_ms,device,source_from,source_via,received_at FROM lesson_events_v2 WHERE received_at >= date_trunc('hour',now() - interval '12 months')`;return send(res,200,{dryRun:false,lessons:aggregate(rows)});}catch{return send(res,503);}
}
